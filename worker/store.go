package main

import (
	"context"
	"database/sql"
	_ "embed"
	"fmt"

	_ "github.com/lib/pq" // registers the "postgres" driver
)

//go:embed schema.sql
var schema string

func openDB(ctx context.Context, url string) (*sql.DB, error) {
	db, err := sql.Open("postgres", url)
	if err != nil {
		return nil, err
	}
	if _, err := db.ExecContext(ctx, schema); err != nil {
		db.Close()
		return nil, fmt.Errorf("set up the database: %w", err)
	}
	return db, nil
}

// saveGame replaces a game and all its plays, or changes nothing.
func saveGame(ctx context.Context, db *sql.DB, g *Game) error {
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback() // does nothing after a commit

	if _, err := tx.ExecContext(ctx, `DELETE FROM games WHERE id = $1`, g.ID); err != nil {
		return err
	}
	_, err = tx.ExecContext(ctx, `
		INSERT INTO games (id, season, week, away, home, played_on) VALUES ($1, $2, $3, $4, $5, $6)`,
		g.ID, g.Season, g.Week, g.Away, g.Home, g.Date)
	if err != nil {
		return err
	}
	for i, p := range g.Plays {
		_, err := tx.ExecContext(ctx, `
			INSERT INTO plays (game_id, seq, quarter, clock, team, down, to_go, spot, kind,
				away_score, home_score, description, happened_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
			g.ID, i+1, p.Quarter, p.Clock, p.Team, p.Down, p.ToGo, p.Spot, p.Kind,
			p.AwayScore, p.HomeScore, p.Description, p.At)
		if err != nil {
			return fmt.Errorf("play %d: %w", i+1, err)
		}
	}
	return tx.Commit()
}
