-- F2: Búsqueda Avanzada - Search Profiles
-- Guardar búsquedas frecuentes

CREATE TABLE IF NOT EXISTS search_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  query_type TEXT NOT NULL,
  query_region TEXT,
  filters TEXT DEFAULT '{}',        -- JSON: { ratingMin, reviewCountMin, hasWeb }
  radius_km REAL,                -- Radio en km (null = sin límite)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Index para búsquedas frecuentes
CREATE INDEX IF NOT EXISTS idx_search_profiles_type_region ON search_profiles(query_type, query_region);