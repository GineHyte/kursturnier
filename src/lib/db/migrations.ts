/** Append new migrations at the end; never edit one that has been released. */
export const MIGRATIONS: string[] = [
  `
  CREATE TABLE courses (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    label TEXT NOT NULL,
    color TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE UNIQUE INDEX courses_label ON courses (label COLLATE NOCASE);

  CREATE TABLE games (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'idea' CHECK (status IN ('idea', 'selected', 'played')),
    created_at TEXT NOT NULL
  );

  CREATE TABLE point_entries (
    id INTEGER PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES courses (id) ON DELETE RESTRICT,
    amount INTEGER NOT NULL CHECK (amount <> 0),
    reason TEXT NOT NULL,
    game_id INTEGER REFERENCES games (id) ON DELETE RESTRICT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX point_entries_course ON point_entries (course_id);
  CREATE INDEX point_entries_game ON point_entries (game_id);

  CREATE TABLE rounds (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    max_choices INTEGER NOT NULL CHECK (max_choices >= 1),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed')),
    created_at TEXT NOT NULL,
    closed_at TEXT
  );
  CREATE UNIQUE INDEX rounds_single_open ON rounds (status) WHERE status = 'open';

  CREATE TABLE round_options (
    round_id INTEGER NOT NULL REFERENCES rounds (id) ON DELETE CASCADE,
    game_id INTEGER NOT NULL REFERENCES games (id) ON DELETE RESTRICT,
    PRIMARY KEY (round_id, game_id)
  );
  CREATE INDEX round_options_game ON round_options (game_id);

  CREATE TABLE ballots (
    id INTEGER PRIMARY KEY,
    round_id INTEGER NOT NULL REFERENCES rounds (id) ON DELETE CASCADE,
    voter_hash TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (round_id, voter_hash)
  );

  CREATE TABLE ballot_choices (
    ballot_id INTEGER NOT NULL REFERENCES ballots (id) ON DELETE CASCADE,
    round_id INTEGER NOT NULL,
    game_id INTEGER NOT NULL,
    PRIMARY KEY (ballot_id, game_id),
    FOREIGN KEY (round_id, game_id) REFERENCES round_options (round_id, game_id) ON DELETE CASCADE
  );
  CREATE INDEX ballot_choices_option ON ballot_choices (round_id, game_id);
  `,
  `
  DROP INDEX courses_label;
  ALTER TABLE courses DROP COLUMN label;
  `,
]
