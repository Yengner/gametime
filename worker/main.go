// Command worker puts game data into the database.
package main

import (
	"cmp"
	"compress/gzip"
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strings"
	"time"
)

const (
	localDB     = "postgres://gametime:local-only@127.0.0.1:5434/gametime?sslmode=disable"
	defaultFile = "../data/play_by_play_2025.csv.gz"
)

// releases is where nflverse keeps its seasons. Tests point it at a local server.
var releases = "https://github.com/nflverse/nflverse-data/releases/download/pbp"

func seasonURL(season int) string {
	return fmt.Sprintf("%s/play_by_play_%d.csv.gz", releases, season)
}

func main() {
	if err := run(context.Background(), os.Args[1:], os.Stdout); err != nil {
		log.Fatal(err)
	}
}

func run(ctx context.Context, args []string, out io.Writer) error {
	flags := flag.NewFlagSet("worker", flag.ContinueOnError)
	file := flags.String("file", "", "a season from nflverse (default "+defaultFile+")")
	season := flags.Int("season", 0, "download this season from nflverse, like 2026")
	only := flags.String("game", "", "load only this game")
	if err := flags.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if *file != "" && *season != 0 {
		return errors.New("use -file or -season, not both")
	}

	var source io.ReadCloser
	var err error
	if *season != 0 {
		source, err = download(ctx, seasonURL(*season))
	} else {
		source, err = os.Open(cmp.Or(*file, defaultFile))
	}
	if err != nil {
		return err
	}
	defer source.Close()
	return load(ctx, source, *only, out)
}

func download(ctx context.Context, url string) (io.ReadCloser, error) {
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	client := http.Client{Timeout: 5 * time.Minute} // covers reading the body too
	response, err := client.Do(request)
	if err != nil {
		return nil, err
	}
	if response.StatusCode != http.StatusOK {
		response.Body.Close()
		return nil, fmt.Errorf("download %s: %s", url, response.Status)
	}
	return response.Body, nil
}

// load reads the whole file before it touches the database, so a file or download
// that stops halfway changes nothing.
func load(ctx context.Context, source io.Reader, only string, out io.Writer) error {
	unzipped, err := gzip.NewReader(source)
	if err != nil {
		return err
	}
	games, broken, err := readGames(unzipped, only)
	if err != nil {
		return err
	}

	db, err := openDB(ctx, cmp.Or(os.Getenv("DATABASE_URL"), localDB))
	if err != nil {
		return err
	}
	defer db.Close()
	saved, plays := 0, 0
	for _, game := range games {
		if err := saveGame(ctx, db, game); err != nil {
			broken = append(broken, brokenGame{game.ID, err})
			continue
		}
		last := game.Plays[len(game.Plays)-1]
		fmt.Fprintf(out, "saved %d plays: %s %d, %s %d\n", len(game.Plays), game.Away, last.AwayScore, game.Home, last.HomeScore)
		saved++
		plays += len(game.Plays)
	}
	fmt.Fprintf(out, "saved %d games, %d plays\n", saved, plays)

	if len(broken) == 0 {
		return nil
	}
	var list strings.Builder
	for _, game := range broken {
		fmt.Fprintf(&list, "\n  %s: %v", game.id, game.err)
	}
	return fmt.Errorf("games not saved: %d%s", len(broken), list.String())
}
