-- F1: Flexible CRM - Tags, Notes, Reminders
-- Agrega columnas para CRM flexible

-- Tags: array de strings JSON
ALTER TABLE leads ADD COLUMN tags TEXT DEFAULT '[]';

-- Notes: array de objects JSON { content, createdAt }
ALTER TABLE leads ADD COLUMN notes TEXT DEFAULT '[]';

-- Reminder: fecha para follow-up
ALTER TABLE leads ADD COLUMN reminder_at DATETIME;

-- Indexes para performance
CREATE INDEX IF NOT EXISTS idx_leads_tags ON leads(tags);
CREATE INDEX IF NOT EXISTS idx_leads_reminder ON leads(reminder_at);
CREATE INDEX IF NOT EXISTS idx_leads_stage ON leads(stage);