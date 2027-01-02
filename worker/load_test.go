package main

import (
	"bytes"
	"compress/gzip"
	"context"
	"database/sql"
	"encoding/csv"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
)

const (
	three     = "testdata/three_games.csv.gz"
	superBowl = "testdata/super_bowl.csv.gz"
)

// testDB gives each test its own empty schema, so it never touches real games.
func testDB(t *testing.T) *sql.DB {
	t.Helper()
	address, err := url.Parse(cmpEnv("DATABASE_URL", localDB))
	if err != nil {
		t.Fatal(err)
	}
	admin, err := sql.Open("postgres", address.String())
	if err != nil {
		t.Fatal(err)
	}
	schemaName := fmt.Sprintf("worker_test_%d", os.Getpid())
	drop := "DROP SCHEMA IF EXISTS " + schemaName + " CASCADE"
	for _, statement := range []string{drop, "CREATE SCHEMA " + schemaName} {
		if _, err := admin.Exec(statement); err != nil {
			t.Fatal(err)
		}
	}
	query := address.Query()
	query.Set("search_path", schemaName)
	address.RawQuery = query.Encode()
	t.Setenv("DATABASE_URL", address.String())
	db, err := openDB(context.Background(), address.String())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		db.Close()
		if _, err := admin.Exec(drop); err != nil {
			t.Error(err)
		}
		admin.Close()
	})
	return db
}

func cmpEnv(name, fallback string) string {
	if value := os.Getenv(name); value != "" {
		return value
	}
	return fallback
}

// saved lists each game as "id away-home plays", using the last play's score.
func saved(t *testing.T, db *sql.DB) []string {
	t.Helper()
	rows, err := db.Query(`
		SELECT g.id, last.away_score, last.home_score, (SELECT count(*) FROM plays WHERE game_id = g.id)
		FROM games g
		JOIN LATERAL (SELECT away_score, home_score FROM plays WHERE game_id = g.id ORDER BY seq DESC LIMIT 1) last ON true
		ORDER BY g.id`)
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	var games []string
	for rows.Next() {
		var id string
		var away, home, plays int
		if err := rows.Scan(&id, &away, &home, &plays); err != nil {
			t.Fatal(err)
		}
		games = append(games, fmt.Sprintf("%s %d-%d %d", id, away, home, plays))
	}
	if err := rows.Err(); err != nil {
		t.Fatal(err)
	}
	return games
}

// records reads a test file, header first.
func records(t *testing.T, path string) [][]string {
	t.Helper()
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	unzipped, err := gzip.NewReader(bytes.NewReader(data))
	if err != nil {
		t.Fatal(err)
	}
	all, err := csv.NewReader(unzipped).ReadAll()
	if err != nil {
		t.Fatal(err)
	}
	return all
}

// playsIn counts each game's rows in a test file.
func playsIn(t *testing.T, path string) map[string]int {
	all := records(t, path)
	column := slices.Index(all[0], "game_id")
	count := map[string]int{}
	for _, line := range all[1:] {
		count[line[column]]++
	}
	return count
}

// changed writes a copy of three_games with one field of one game's first row replaced.
func changed(t *testing.T, game, name, value string) string {
	t.Helper()
	all := records(t, three)
	id, column := slices.Index(all[0], "game_id"), slices.Index(all[0], name)
	for _, line := range all[1:] {
		if line[id] == game {
			line[column] = value
			break
		}
	}
	return write(t, all)
}

func write(t *testing.T, all [][]string) string {
	t.Helper()
	var data bytes.Buffer
	zipped := gzip.NewWriter(&data)
	if err := csv.NewWriter(zipped).WriteAll(all); err != nil {
		t.Fatal(err)
	}
	if err := zipped.Close(); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(t.TempDir(), "games.csv.gz")
	if err := os.WriteFile(path, data.Bytes(), 0o600); err != nil {
		t.Fatal(err)
	}
	return path
}

func loadArgs(t *testing.T, args ...string) (string, error) {
	var out bytes.Buffer
	err := run(context.Background(), args, &out)
	return out.String(), err
}

// want is the three games as saved should list them.
func want(t *testing.T) []string {
	plays := playsIn(t, three)
	return []string{
		fmt.Sprintf("2026_02_CLE_TB 23-19 %d", plays["2026_02_CLE_TB"]),
		fmt.Sprintf("2026_15_BAL_PIT 13-13 %d", plays["2026_15_BAL_PIT"]),
		fmt.Sprintf("2026_16_LA_SEA 13-20 %d", plays["2026_16_LA_SEA"]),
	}
}

func check(t *testing.T, got, want []string) {
	t.Helper()
	if !slices.Equal(got, want) {
		t.Errorf("saved games:\n got %q\nwant %q", got, want)
	}
}

func TestEveryGameIsSavedAndReplaced(t *testing.T) {
	db := testDB(t)
	// The file CI loads still works, and its game stays when other files are loaded.
	if _, err := loadArgs(t, "-file", superBowl); err != nil {
		t.Fatal(err)
	}
	bowl := saved(t, db)
	if len(bowl) != 1 || !strings.HasPrefix(bowl[0], "2025_22_SEA_NE 29-13 ") {
		t.Fatalf("super bowl: %q", bowl)
	}
	all := append(bowl, want(t)...)

	total := 0
	for _, n := range playsIn(t, three) {
		total += n
	}
	for range 2 {
		out, err := loadArgs(t, "-file", three)
		if err != nil {
			t.Fatal(err)
		}
		lines := strings.Split(strings.TrimSpace(out), "\n")
		if len(lines) != 4 || lines[3] != fmt.Sprintf("saved 3 games, %d plays", total) {
			t.Errorf("output:\n%s", out)
		}
		line := fmt.Sprintf("saved %d plays: BAL 13, PIT 13", playsIn(t, three)["2026_15_BAL_PIT"])
		if !slices.Contains(lines, line) {
			t.Errorf("no line %q in:\n%s", line, out)
		}
		check(t, saved(t, db), all)
	}
}

func TestOneGame(t *testing.T) {
	db := testDB(t)
	if _, err := loadArgs(t, "-file", three, "-game", "2026_16_LA_SEA"); err != nil {
		t.Fatal(err)
	}
	check(t, saved(t, db), want(t)[2:])
	if _, err := loadArgs(t, "-file", three, "-game", "nope"); err == nil || !strings.Contains(err.Error(), "no game called nope") {
		t.Errorf("error: %v", err)
	}
}

func TestBrokenGameDoesNotStopTheOthers(t *testing.T) {
	const broken = "2026_15_BAL_PIT"
	shortRow := func(t *testing.T) string {
		all := records(t, three)
		id := slices.Index(all[0], "game_id")
		i := slices.IndexFunc(all, func(line []string) bool { return line[id] == broken })
		all[i] = all[i][:id+1]
		return write(t, all)
	}
	for name, file := range map[string]func(*testing.T) string{
		"unreadable number":       func(t *testing.T) string { return changed(t, broken, "qtr", "x") },
		"row with missing fields": shortRow,
		"refused by the database": func(t *testing.T) string { return changed(t, broken, "desc", "\x00") },
	} {
		t.Run(name, func(t *testing.T) {
			db := testDB(t)
			if _, err := loadArgs(t, "-file", three); err != nil {
				t.Fatal(err)
			}
			if _, err := db.Exec(`DELETE FROM games WHERE id <> $1`, broken); err != nil {
				t.Fatal(err)
			}

			out, err := loadArgs(t, "-file", file(t))
			if err == nil || !strings.Contains(err.Error(), broken) {
				t.Errorf("the error should name %s: %v", broken, err)
			}
			if !strings.Contains(out, "saved 2 games, ") {
				t.Errorf("output:\n%s", out)
			}
			check(t, saved(t, db), want(t)) // the broken game keeps what it had
		})
	}
}

func TestSeasonDownload(t *testing.T) {
	if got := seasonURL(2026); got != "https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_2026.csv.gz" {
		t.Fatalf("address: %s", got)
	}
	data, err := os.ReadFile(three)
	if err != nil {
		t.Fatal(err)
	}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/play_by_play_2026.csv.gz":
			w.Write(data)
		case "/play_by_play_2001.csv.gz": // stops halfway
			w.Header().Set("Content-Length", fmt.Sprint(len(data)))
			w.Write(data[:len(data)/2])
		case "/play_by_play_2002.csv.gz": // not a 200, though the body is a good file
			w.WriteHeader(http.StatusAccepted)
			w.Write(data)
		default:
			http.NotFound(w, r)
		}
	}))
	defer server.Close()
	real := releases
	releases = server.URL
	defer func() { releases = real }()

	db := testDB(t)
	if _, err := loadArgs(t, "-file", superBowl); err != nil {
		t.Fatal(err)
	}
	before := saved(t, db)
	for _, season := range []string{"2000", "2001", "2002"} {
		if out, err := loadArgs(t, "-season", season); err == nil {
			t.Errorf("season %s should fail:\n%s", season, out)
		}
		check(t, saved(t, db), before)
	}

	if _, err := loadArgs(t, "-season", "2026", "-game", "2026_02_CLE_TB"); err != nil {
		t.Fatal(err)
	}
	check(t, saved(t, db), append(slices.Clone(before), want(t)[0]))
	if _, err := loadArgs(t, "-season", "2026"); err != nil {
		t.Fatal(err)
	}
	check(t, saved(t, db), append(slices.Clone(before), want(t)...))

	if _, err := loadArgs(t, "-season", "2026", "-file", three); err == nil {
		t.Error("-season with -file should fail")
	}
}
