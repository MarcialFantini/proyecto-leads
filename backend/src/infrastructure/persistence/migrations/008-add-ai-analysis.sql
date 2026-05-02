-- F5: AI Analysis - Campos para análisis con Gemini Flash
-- Agrega campos para guardar resultados de IA sobre screenshots

ALTER TABLE leads ADD COLUMN ai_analysis TEXT;        -- JSON completo del análisis
ALTER TABLE leads ADD COLUMN ai_web_score INTEGER;    -- Score web 1-10
ALTER TABLE leads ADD COLUMN ai_social_score INTEGER; -- Score social 1-10

-- Indexes para búsqueda por score
CREATE INDEX IF NOT EXISTS idx_leads_ai_web ON leads(ai_web_score);
CREATE INDEX IF NOT EXISTS idx_leads_ai_social ON leads(ai_social_score);
