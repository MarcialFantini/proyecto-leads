ALTER TABLE leads ADD COLUMN website_url TEXT;
ALTER TABLE leads ADD COLUMN has_website INTEGER DEFAULT 0;
ALTER TABLE leads ADD COLUMN is_website_reachable INTEGER DEFAULT 0;
ALTER TABLE leads ADD COLUMN review_count INTEGER;
ALTER TABLE leads ADD COLUMN photos_count INTEGER;
ALTER TABLE leads ADD COLUMN enriched_at DATETIME;
ALTER TABLE leads ADD COLUMN website_response_time_ms INTEGER;

CREATE TABLE lead_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL,
  strategy TEXT NOT NULL,
  score REAL NOT NULL,
  details TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
);

CREATE INDEX idx_scores_lead ON lead_scores(lead_id);
CREATE INDEX idx_scores_strategy ON lead_scores(strategy);
CREATE UNIQUE INDEX idx_scores_lead_strategy ON lead_scores(lead_id, strategy);
