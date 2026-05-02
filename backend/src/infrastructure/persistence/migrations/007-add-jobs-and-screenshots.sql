-- F1: Job Queue System - Batch processing tracking
-- Sistema de cola de jobs para procesamiento en background

-- Tabla de jobs
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,                    -- 'enrich', 'score', 'search', 'screenshot'
  status TEXT NOT NULL DEFAULT 'pending',  -- 'pending', 'running', 'completed', 'failed'
  total INTEGER DEFAULT 0,
  processed INTEGER DEFAULT 0,
  failed INTEGER DEFAULT 0,
  progress REAL DEFAULT 0,
  config TEXT,                          -- JSON con configuración del job
  result TEXT,                         -- JSON con resultado final
  error TEXT,                         -- Mensaje de error si falló
  started_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_type ON jobs(type);
CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs(created_at);

-- F4: Web Screenshot - Agregar campos para captura de pantalla
ALTER TABLE leads ADD COLUMN screenshot_path TEXT;  -- Ruta al archivo de screenshot
ALTER TABLE leads ADD COLUMN screenshot_at TEXT;  -- Timestamp de cuándo se capturó
ALTER TABLE leads ADD COLUMN visual_score INTEGER; -- Score basado en análisis visual (0-100)

-- Indexes para screenshots
CREATE INDEX IF NOT EXISTS idx_leads_screenshot ON leads(screenshot_at);
CREATE INDEX IF NOT EXISTS idx_leads_visual_score ON leads(visual_score);