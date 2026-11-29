CREATE TABLE IF NOT EXISTS suggestion_reactions (
  id TEXT PRIMARY KEY,
  suggestion_id TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  emoji TEXT NOT NULL CHECK (emoji IN ('👍', '❤️', '🔥')),
  created_at INTEGER NOT NULL,
  FOREIGN KEY (suggestion_id) REFERENCES player_suggestions(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_suggestion_reaction_once
  ON suggestion_reactions(suggestion_id, visitor_hash, emoji);
CREATE INDEX IF NOT EXISTS idx_suggestion_reaction_counts
  ON suggestion_reactions(suggestion_id, emoji);
