-- F3: Extended Enrichment - Social Links y Email
-- Agrega columnas para enrichment extendido

ALTER TABLE leads ADD COLUMN social_links TEXT DEFAULT '{}';  -- JSON: { facebook, instagram, twitter }
ALTER TABLE leads ADD COLUMN email TEXT;                           -- Email encontrado

-- Indexes
CREATE INDEX IF NOT EXISTS idx_leads_social ON leads(social_links);