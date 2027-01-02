package main

import (
	"cmp"
	"encoding/csv"
	"errors"
	"fmt"
	"io"
	"slices"
	"strconv"
	"time"
)

// Game is one game and everything that happened in it.
type Game struct {
	ID, Away, Home, Date string
	Season, Week         int
	Plays                []Play
}

// Play is one thing that happened. A nil field means it doesn't apply.
type Play struct {
	order                float64 // the file's own order, only used for sorting
	Quarter, ToGo        int
	Clock, Spot, Kind    string
	Team                 *string
	Down                 *int
	AwayScore, HomeScore int
	Description          string
	At                   *time.Time
}

// readGames reads a season's CSV file once and returns its games, or only the one
// called only. A game with a broken row is left out and reported in broken. err
// means the file itself can't be read.
func readGames(r io.Reader, only string) (games []*Game, broken []brokenGame, err error) {
	file := csv.NewReader(r)
	header, err := file.Read()
	if err != nil {
		return nil, nil, fmt.Errorf("read header: %w", err)
	}
	column := map[string]int{}
	for i, name := range header {
		column[name] = i
	}
	idColumn, ok := column["game_id"]
	if !ok {
		return nil, nil, errors.New("the file has no column game_id")
	}

	byID := map[string]*Game{}
	bad := map[string]bool{}
	var order []string // ids, in the order the file first mentions them
	for {
		line, err := file.Read()
		if errors.Is(err, io.EOF) {
			break
		}
		// A row with too few or too many fields only spoils its own game.
		if err != nil && (!errors.Is(err, csv.ErrFieldCount) || idColumn >= len(line)) {
			return nil, nil, err
		}
		id := line[idColumn]
		if (only != "" && id != only) || bad[id] {
			continue
		}
		game := byID[id]
		if game == nil {
			game = &Game{ID: id}
			byID[id] = game
			order = append(order, id)
		}
		if err == nil {
			row := row{column: column, line: line}
			game.Away, game.Home, game.Date = row.text("away_team"), row.text("home_team"), row.text("game_date")
			game.Season, game.Week = row.number("season"), row.number("week")
			game.Plays = append(game.Plays, row.play())
			if row.err != nil {
				err = fmt.Errorf("play %s: %w", row.text("play_id"), row.err)
			}
		}
		if err != nil {
			bad[id] = true
			broken = append(broken, brokenGame{id, err})
		}
	}
	if len(order) == 0 {
		if only != "" {
			return nil, nil, fmt.Errorf("no game called %s", only)
		}
		return nil, nil, errors.New("the file has no games")
	}

	for _, id := range order {
		if bad[id] {
			continue
		}
		// The file isn't in the order things happened, and play_id isn't either.
		slices.SortStableFunc(byID[id].Plays, func(a, b Play) int { return cmp.Compare(a.order, b.order) })
		games = append(games, byID[id])
	}
	return games, broken, nil
}

// brokenGame is a game that couldn't be saved, and why.
type brokenGame struct {
	id  string
	err error
}

// row reads fields by name. It remembers the first problem, so callers check once.
type row struct {
	column map[string]int
	line   []string
	err    error
}

func (r *row) text(name string) string {
	i, ok := r.column[name]
	if !ok {
		r.fail(fmt.Errorf("the file has no column %s", name))
		return ""
	}
	return r.line[i]
}

func (r *row) decimal(name string) float64 {
	n, err := strconv.ParseFloat(r.text(name), 64) // some files write 1 as 1.0
	if err != nil {
		r.fail(fmt.Errorf("%s: %w", name, err))
	}
	return n
}

func (r *row) number(name string) int { return int(r.decimal(name)) }

func (r *row) fail(err error) {
	if r.err == nil {
		r.err = err
	}
}

func (r *row) play() Play {
	p := Play{
		order:       r.decimal("order_sequence"),
		Quarter:     r.number("qtr"),
		Clock:       r.text("time"),
		ToGo:        r.number("ydstogo"),
		Spot:        r.text("yrdln"),
		Kind:        r.text("play_type"),
		AwayScore:   r.number("total_away_score"),
		HomeScore:   r.number("total_home_score"),
		Description: r.text("desc"),
	}
	if team := r.text("posteam"); team != "" {
		p.Team = &team
	}
	if r.text("down") != "" {
		down := r.number("down")
		p.Down = &down
	}
	if text := r.text("time_of_day"); text != "" {
		at, err := time.Parse(time.RFC3339, text)
		if err != nil {
			r.fail(err)
		}
		p.At = &at
	}
	return p
}
