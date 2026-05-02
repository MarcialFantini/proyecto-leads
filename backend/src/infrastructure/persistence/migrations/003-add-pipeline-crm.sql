-- Add stage column to leads
ALTER TABLE leads ADD COLUMN stage TEXT NOT NULL DEFAULT 'cold';

-- Create analysis table
CREATE TABLE IF NOT EXISTS analyses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL,
  summary TEXT NOT NULL,
  strengths TEXT NOT NULL DEFAULT '[]',
  weaknesses TEXT NOT NULL DEFAULT '[]',
  recommendation TEXT NOT NULL DEFAULT '',
  analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_analyses_lead ON analyses(lead_id);

-- Create contact logs table
CREATE TABLE IF NOT EXISTS contact_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL,
  type TEXT NOT NULL DEFAULT 'note',
  notes TEXT NOT NULL,
  outcome TEXT,
  contacted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_contact_logs_lead ON contact_logs(lead_id);
