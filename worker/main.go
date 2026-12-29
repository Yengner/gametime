// Command worker puts game data into the database.
package main

import (
	"cmp"
	"compress/gzip"
	"context"
	"flag"
	"fmt"
	"log"
	"os"
)

const localDB = "postgres://gametime:local-only@127.0.0.1:5434/gametime?sslmode=disable"

func main() {
	file := flag.String("file", "../data/play_by_play_2025.csv.gz", "a season from nflverse")
	id := flag.String("game", "2025_22_SEA_NE", "which game to load")
	flag.Parse()
	if err := load(context.Background(), *file, *id); err != nil {
		log.Fatal(err)
	}
}

func load(ctx context.Context, file, id string) error {
	f, err := os.Open(file)
	if err != nil {
		return err
	}
	defer f.Close()
	unzipped, err := gzip.NewReader(f)
	if err != nil {
		return err
	}
	game, err := readGame(unzipped, id)
	if err != nil {
		return err
	}

	db, err := openDB(ctx, cmp.Or(os.Getenv("DATABASE_URL"), localDB))
	if err != nil {
		return err
	}
	defer db.Close()
	if err := saveGame(ctx, db, game); err != nil {
		return err
	}
	last := game.Plays[len(game.Plays)-1]
	fmt.Printf("saved %d plays: %s %d, %s %d\n", len(game.Plays), game.Away, last.AwayScore, game.Home, last.HomeScore)
	return nil
}
