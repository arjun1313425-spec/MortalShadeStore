CREATE TABLE IF NOT EXISTS player_suggestions (
  id TEXT PRIMARY KEY,
  player_name TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL,
  source_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_player_suggestions_created ON player_suggestions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_player_suggestions_source ON player_suggestions(source_hash, created_at);