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

// readGame finds one game in a season's CSV file.
func readGame(r io.Reader, id string) (*Game, error) {
	file := csv.NewReader(r)
	header, err := file.Read()
	if err != nil {
		return nil, fmt.Errorf("read header: %w", err)
	}
	column := map[string]int{}
	for i, name := range header {
		column[name] = i
	}

	game := &Game{ID: id}
	for {
		line, err := file.Read()
		if errors.Is(err, io.EOF) {
			break
		}
		if err != nil {
			return nil, err
		}
		row := row{column: column, line: line}
		if row.text("game_id") != id {
			continue
		}
		game.Away, game.Home, game.Date = row.text("away_team"), row.text("home_team"), row.text("game_date")
		game.Season, game.Week = row.number("season"), row.number("week")
		game.Plays = append(game.Plays, row.play())
		if row.err != nil {
			return nil, fmt.Errorf("play %s: %w", row.text("play_id"), row.err)
		}
	}
	if len(game.Plays) == 0 {
		return nil, fmt.Errorf("no game called %s", id)
	}

	// The file isn't in the order things happened, and play_id isn't either.
	slices.SortStableFunc(game.Plays, func(a, b Play) int { return cmp.Compare(a.order, b.order) })
	return game, nil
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
