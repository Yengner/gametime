CREATE TABLE
    IF NOT EXISTS games (
        id TEXT PRIMARY KEY, -- like 2025_22_SEA_NE
        season INTEGER NOT NULL,
        week INTEGER NOT NULL,
        away TEXT NOT NULL,
        home TEXT NOT NULL,
        played_on DATE NOT NULL
    );

-- One row per thing that happened. seq counts 1, 2, 3 in the order it happened.
CREATE TABLE
    IF NOT EXISTS plays (
        game_id TEXT NOT NULL REFERENCES games (id) ON DELETE CASCADE,
        seq INTEGER NOT NULL,
        quarter INTEGER NOT NULL,
        clock TEXT NOT NULL,
        team TEXT, -- who had the ball, empty at the end of a quarter
        down INTEGER, -- empty on kickoffs
        to_go INTEGER NOT NULL,
        spot TEXT NOT NULL,
        kind TEXT NOT NULL,
        away_score INTEGER NOT NULL, -- after the play
        home_score INTEGER NOT NULL,
        description TEXT NOT NULL,
        happened_at TIMESTAMPTZ,
        PRIMARY KEY (game_id, seq)
    );

-- Call it "details" from now on.
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'plays' AND column_name = 'description') THEN
        ALTER TABLE plays RENAME COLUMN description TO details;
    END IF;
END $$;
