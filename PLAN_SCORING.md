# LeadScout — Plan de Scoring y Enriquecimiento de Leads

## 1. Visión

Transformar LeadScout de un simple buscador a una **herramienta de calificación inteligente**. Cada lead se enriquece con datos adicionales y se le asignan múltiples scores que permiten priorizar, filtrar y tomar decisiones.

## 2. Concepto de Scoring

Un **Lead Score** es un valor entre 0 y 100 que califica un lead según una estrategia específica. Usamos el patrón **Strategy** del dominio para que cada scoring sea intercambiable y testeable.

### 2.1 Tipos de Score

| Score | Nombre | Qué mide | Lógica |
|-------|--------|----------|--------|
| **PROBLEMS** | Problemas detectados | Cuántos problemas tiene el lead | Sin web, sin teléfono, rating < 3.5, sin fotos, poca info. **100 = más problemas** (peor lead) |
| **NO_WEB** | Métricas sin página web | Potencial de leads que NO tienen web | Tiene teléfono + rating alto + muchas reseñas + mucho tráfico en Maps. **100 = muy buen lead sin web** |
| **WITH_WEB** | Métricas con página web | Calidad de leads que SÍ tienen web | Web responde + HTTPS + velocidad + teléfono + rating alto. **100 = muy buen lead con web** |
| **COMPOSITE** | Score compuesto | Ponderación global | Pondera los 3 anteriores con pesos configurables. **100 = lead ideal** |

## 3. Arquitectura — Cambios en Clean Architecture

### 3.1 Dominio Enriquecido

```
domain/
├── entities/
│   ├── Lead.ts                    # Enriquecida: websiteUrl, reviewCount, isWebsiteReachable, photosCount
│   ├── SearchQuery.ts             # (sin cambios)
│   └── LeadScore.ts               # NUEVO: value object
│       ├── strategy: 'problems' | 'no_web' | 'with_web' | 'composite'
│       ├── score: number (0-100)
│       ├── details: ScoreDetail[]
│       └── createdAt: Date
├── repositories/
│   ├── LeadRepository.ts          # Agrega: findById, update, findUnenriched
│   └── LeadScoreRepository.ts     # NUEVO: puerto para persistir scores
├── services/
│   ├── MapsSearchService.ts       # (sin cambios)
│   ├── ScoringStrategy.ts         # NUEVO: interfaz del patrón Strategy
│   ├── LeadEnrichmentService.ts   # NUEVO: puerto para enriquecer leads
│   └── WebsiteDetector.ts         # NUEVO: puerto para detectar webs
└── value-objects/
    └── ScoreDetail.ts             # NUEVO: { criterion, weight, rawValue, normalizedValue, contribution }
```

### 3.2 Aplicación

```
application/
├── ports/
│   ├── in/
│   │   ├── CreateSearchCommand.ts
│   │   ├── ListLeadsQuery.ts
│   │   ├── EnrichLeadCommand.ts      # NUEVO: { leadId }
│   │   └── RecalculateScoresCommand.ts # NUEVO: { leadId?, strategy? }
│   └── out/
│       ├── LeadDTO.ts                 # Agrega: scores[], enrichedAt
│       └── LeadScoreDTO.ts            # NUEVO
├── services/
│   ├── SearchLeadsUseCase.ts
│   ├── ListLeadsUseCase.ts
│   ├── DeleteLeadUseCase.ts
│   ├── EnrichLeadUseCase.ts          # NUEVO: orquesta enriquecimiento
│   └── ScoreLeadUseCase.ts           # NUEVO: ejecuta estrategias de scoring
├── mappers/
│   ├── LeadMapper.ts
│   └── LeadScoreMapper.ts            # NUEVO
└── strategies/                        # NUEVO: implementaciones concretas de ScoringStrategy
    ├── ProblemsScoringStrategy.ts
    ├── NoWebsiteMetricsStrategy.ts
    ├── WithWebsiteMetricsStrategy.ts
    └── CompositeScoringStrategy.ts
```

### 3.3 Infraestructura

```
infrastructure/
├── persistence/
│   ├── sqlite/
│   │   ├── db.ts
│   │   ├── SqliteLeadRepository.ts      # Agrega update, findUnenriched
│   │   └── SqliteLeadScoreRepository.ts # NUEVO
│   └── migrations/
│       ├── 001-create-leads.sql
│       └── 002-add-enrichment-and-scores.sql # NUEVO
├── web/
│   ├── controllers/
│   │   ├── LeadController.ts            # Agrega: enrich, score, recalculate
│   │   ├── SearchController.ts
│   │   └── ScoreController.ts           # NUEVO
│   ├── routes/
│   │   ├── leads.routes.ts
│   │   └── scores.routes.ts             # NUEVO
│   ├── middleware/
│   │   └── errorHandler.ts
│   └── server.ts                        # Inyección de nuevos deps
├── maps/
│   └── GoogleMapsAdapter.ts
└── enrichment/                          # NUEVO
    ├── WebsiteDetectorAdapter.ts        # Busca web por nombre + dirección (Google Search o inferencia)
    ├── WebsiteHealthAdapter.ts          # HTTP HEAD a la web → status, HTTPS, responseTime
    └── LeadEnrichmentAdapter.ts         # Orquesta todos los enriquecimientos
```

## 4. Esquema de Base de Datos (SQLite)

### 4.1 Tabla `leads` (migración 002)

```sql
ALTER TABLE leads ADD COLUMN website_url TEXT;
ALTER TABLE leads ADD COLUMN has_website INTEGER DEFAULT 0;
ALTER TABLE leads ADD COLUMN is_website_reachable INTEGER DEFAULT 0;
ALTER TABLE leads ADD COLUMN review_count INTEGER;
ALTER TABLE leads ADD COLUMN photos_count INTEGER;
ALTER TABLE leads ADD COLUMN enriched_at DATETIME;
ALTER TABLE leads ADD COLUMN website_response_time_ms INTEGER;
```

### 4.2 Tabla `lead_scores` (nueva)

```sql
CREATE TABLE lead_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL,
  strategy TEXT NOT NULL,           -- 'problems', 'no_web', 'with_web', 'composite'
  score REAL NOT NULL,              -- 0 a 100
  details TEXT,                     -- JSON con ScoreDetail[]
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
);

CREATE INDEX idx_scores_lead ON lead_scores(lead_id);
CREATE INDEX idx_scores_strategy ON lead_scores(strategy);
CREATE UNIQUE INDEX idx_scores_lead_strategy ON lead_scores(lead_id, strategy);
```

## 5. Lógica de Cada Estrategia

### 5.1 ProblemsScoringStrategy (0 = ningún problema, 100 = máximos problemas)

Cada criterio suma puntos al score de problemas:

| Criterio | Peso | Condición |
|----------|------|-----------|
| Sin web | +25 | `has_website === false` |
| Sin teléfono | +20 | `!phone` |
| Rating bajo | +20 | `rating < 3.5` |
| Poca info | +15 | `!reviewCount || reviewCount < 10` |
| Web no responde | +10 | `has_website && !is_website_reachable` |
| Sin fotos | +10 | `!photosCount || photosCount < 5` |

> **Interpretación**: Score alto = lead con muchos problemas (peor oportunidad, o mayor necesidad de ayuda según el negocio).

### 5.2 NoWebsiteMetricsStrategy (0 = malo, 100 = excelente lead sin web)

Solo aplica si `has_website === false`. Si tiene web, score = 0.

| Criterio | Peso | Fórmula |
|----------|------|---------|
| Tiene teléfono | +30 | `phone ? 30 : 0` |
| Rating alto | +25 | `min(rating / 5 * 25, 25)` |
| Muchas reseñas | +25 | `min(reviewCount / 100 * 25, 25)` |
| Alta actividad Maps | +20 | Basado en `photosCount`, `rating` combinado |

### 5.3 WithWebsiteMetricsStrategy (0 = malo, 100 = excelente lead con web)

Solo aplica si `has_website === true`. Si no tiene web, score = 0.

| Criterio | Peso | Fórmula |
|----------|------|---------|
| Web responde | +25 | `is_website_reachable ? 25 : 0` |
| Tiene HTTPS | +15 | `websiteUrl.startsWith('https') ? 15 : 0` |
| Velocidad web | +15 | `responseTime < 1000ms ? 15 : responseTime < 3000ms ? 7 : 0` |
| Tiene teléfono | +15 | `phone ? 15 : 0` |
| Rating alto | +15 | `min(rating / 5 * 15, 15)` |
| Muchas reseñas | +15 | `min(reviewCount / 100 * 15, 15)` |

### 5.4 CompositeScoringStrategy (0 = malo, 100 = ideal)

Pondera los 3 scores anteriores:

```
composite = (problemsScore * 0.2) + (noWebScore * 0.4) + (withWebScore * 0.4)
```

> Nota: `problemsScore` se invierte (100 - problems) para que un lead con pocos problemas sume más.

## 6. API REST — Nuevos Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/leads/:id/enrich` | Enriquece un lead (detecta web, verifica salud, cuenta reseñas) |
| POST | `/api/leads/enrich-all` | Enriquece todos los leads sin enriquecer |
| POST | `/api/leads/:id/score` | Calcula todos los scores para un lead |
| POST | `/api/scores/recalculate` | Recalcula scores (opcional: `leadId`, `strategy`) |
| GET | `/api/leads?sortBy=score&strategy=composite` | Lista leads ordenados por score |

## 7. Frontend — Nuevas Features

### 7.1 Feature `scoring/`

```
features/scoring/
├── components/
│   ├── ScoreBadge.tsx          # Badge con color según score (rojo/amarillo/verde)
│   ├── ScoreBar.tsx            # Barra de progreso visual
│   ├── ScoreBreakdown.tsx      # Desglose de cada criterio
│   └── LeadScoresCard.tsx      # Card con todos los scores de un lead
├── containers/
│   └── ScoringPanel.tsx        # Panel de scoring global
└── hooks/
    └── useScoring.ts
```

### 7.2 Feature `enrichment/`

```
features/enrichment/
├── components/
│   └── EnrichButton.tsx        # Botón con estado de enriquecimiento
├── containers/
│   └── EnrichmentPanel.tsx     # Panel para enriquecer leads masivamente
└── hooks/
    └── useEnrichment.ts
```

### 7.3 Cambios en `leads/`

- `LeadCard.tsx`: muestra badges de scores (composite principal)
- `LeadsContainer.tsx`: filtros por rango de score, ordenamiento por score
- `leadsApi.ts`: agrega `enrichLead(id)`, `scoreLead(id)`

### 7.4 Cambios en `search/`

- `SearchResults.tsx`: muestra score provisional (solo basado en datos de Maps)
- `SearchContainer.tsx`: opción "Enriquecer automáticamente al buscar"

## 8. Flujo de Datos Completo

```
[User] → Busca "dentistas en Buenos Aires"
              ↓
[Backend] → GoogleMapsAdapter → Places API → Lead[]
              ↓
          → LeadRepository.saveAll(leads) → SQLite
              ↓
[User] → Click "Enriquecer todos"
              ↓
[Backend] → EnrichLeadUseCase
              ↓
          → WebsiteDetectorAdapter (por nombre + dirección)
          → WebsiteHealthAdapter (HTTP HEAD)
          → LeadEnrichmentAdapter (combina datos)
              ↓
          → LeadRepository.update(lead) con enrichedAt
              ↓
[User] → Click "Calcular Scores"
              ↓
[Backend] → ScoreLeadUseCase
              ↓
          → ProblemsScoringStrategy → Score
          → NoWebsiteMetricsStrategy → Score
          → WithWebsiteMetricsStrategy → Score
          → CompositeScoringStrategy → Score
              ↓
          → LeadScoreRepository.saveAll(scores)
              ↓
[Frontend] → Muestra leads ordenados por composite score
          → Colores: < 40 rojo, 40-70 amarillo, > 70 verde
          → Click en lead → desglose de cada score con criterios
```

## 9. Plan de Implementación (Fases)

### Fase S1: Dominio y DB
- Crear entidades `LeadScore`, `ScoreDetail`
- Crear puertos `LeadScoreRepository`, `ScoringStrategy`, `LeadEnrichmentService`
- Migración 002: agregar columnas de enriquecimiento a `leads`
- Crear tabla `lead_scores`

### Fase S2: Estrategias de Scoring (Backend)
- Implementar `ProblemsScoringStrategy`
- Implementar `NoWebsiteMetricsStrategy`
- Implementar `WithWebsiteMetricsStrategy`
- Implementar `CompositeScoringStrategy`
- Tests unitarios de cada estrategia con casos edge

### Fase S3: Enriquecimiento (Backend)
- Implementar `WebsiteDetectorAdapter`
- Implementar `WebsiteHealthAdapter`
- Implementar `LeadEnrichmentAdapter`
- Implementar `EnrichLeadUseCase`
- Tests de integración

### Fase S4: Persistencia y API
- `SqliteLeadScoreRepository`
- Actualizar `SqliteLeadRepository` (update, findUnenriched)
- Nuevos endpoints: enrich, score, recalculate
- Nuevos controllers y routes

### Fase S5: Frontend — Scoring UI
- `ScoreBadge`, `ScoreBar`, `ScoreBreakdown`
- Actualizar `LeadCard` con scores
- Filtros y ordenamiento en `LeadsContainer`
- Nueva ruta `/scores` o panel integrado

### Fase S6: Frontend — Enrichment UI
- Botón "Enriquecer" en lead individual
- Botón "Enriquecer todos" masivo
- Estados de loading/progress
- Feedback de enriquecimiento exitoso/fallido

### Fase S7: Polish
- Colores semánticos en scores
- Animaciones en barras de progreso
- Exportar leads con scores a CSV/JSON
- Filtros combinados (score + tipo + región)

## 10. Decisiones de Arquitectura

1. **Strategy Pattern**: cada scoring es una estrategia intercambiable. Se pueden agregar nuevos scorings sin tocar los existentes.
2. **Separación Enriquecimiento vs Scoring**: primero enriquecés (recolectás datos), después calculás scores. No están acoplados.
3. **Historial de Scores**: la tabla `lead_scores` permite ver cómo evolucionó un lead con el tiempo.
4. **Uniqueness lead+strategy**: un lead solo tiene un score activo por estrategia. Recalcular actualiza.
5. **LeadRepository.update**: necesitamos mutar leads existentes, no solo crearlos.
6. **WebsiteDetector**: versión 1 puede ser simple (fetch a `https://www.<nombre-normalizado>.com` o búsqueda en Google). Versión 2 puede usar una API de búsqueda.

## 11. Estructura de Archivos Final (Solo Cambios)

```
backend/src/
├── domain/
│   ├── entities/
│   │   ├── Lead.ts                  # ENRIQUECIDA
│   │   ├── LeadScore.ts             # NUEVO
│   │   └── SearchQuery.ts
│   ├── repositories/
│   │   ├── LeadRepository.ts        # AGREGAS update, findUnenriched
│   │   └── LeadScoreRepository.ts   # NUEVO
│   ├── services/
│   │   ├── MapsSearchService.ts
│   │   ├── ScoringStrategy.ts       # NUEVO (interfaz)
│   │   └── LeadEnrichmentService.ts # NUEVO (interfaz)
│   └── value-objects/
│       └── ScoreDetail.ts           # NUEVO
├── application/
│   ├── ports/
│   │   ├── in/
│   │   │   ├── EnrichLeadCommand.ts      # NUEVO
│   │   │   └── RecalculateScoresCommand.ts # NUEVO
│   │   └── out/
│   │       ├── LeadDTO.ts             # AGREGAS scores
│   │       └── LeadScoreDTO.ts        # NUEVO
│   ├── services/
│   │   ├── SearchLeadsUseCase.ts
│   │   ├── ListLeadsUseCase.ts
│   │   ├── DeleteLeadUseCase.ts
│   │   ├── EnrichLeadUseCase.ts       # NUEVO
│   │   └── ScoreLeadUseCase.ts        # NUEVO
│   ├── strategies/                    # NUEVO
│   │   ├── ProblemsScoringStrategy.ts
│   │   ├── NoWebsiteMetricsStrategy.ts
│   │   ├── WithWebsiteMetricsStrategy.ts
│   │   └── CompositeScoringStrategy.ts
│   └── mappers/
│       ├── LeadMapper.ts
│       └── LeadScoreMapper.ts         # NUEVO
└── infrastructure/
    ├── persistence/
    │   └── sqlite/
    │       ├── SqliteLeadRepository.ts      # ACTUALIZADO
    │       └── SqliteLeadScoreRepository.ts # NUEVO
    │   └── migrations/
    │       ├── 001-create-leads.sql
    │       └── 002-add-enrichment-and-scores.sql # NUEVO
    ├── enrichment/                      # NUEVO
    │   ├── WebsiteDetectorAdapter.ts
    │   ├── WebsiteHealthAdapter.ts
    │   └── LeadEnrichmentAdapter.ts
    └── web/
        ├── controllers/
        │   ├── LeadController.ts        # AGREGAS enrich, score
        │   └── ScoreController.ts       # NUEVO
        └── routes/
            ├── leads.routes.ts          # AGREGAS endpoints
            └── scores.routes.ts         # NUEVO

frontend/src/
├── domain/
│   └── entities/
│       ├── Lead.ts                  # AGREGAS scores
│       └── LeadScore.ts             # NUEVO
├── features/
│   ├── scoring/                     # NUEVA FEATURE
│   │   ├── components/
│   │   │   ├── ScoreBadge.tsx
│   │   │   ├── ScoreBar.tsx
│   │   │   ├── ScoreBreakdown.tsx
│   │   │   └── LeadScoresCard.tsx
│   │   ├── containers/
│   │   │   └── ScoringPanel.tsx
│   │   ├── hooks/
│   │   │   └── useScoring.ts
│   │   └── api/
│   │       └── scoringApi.ts
│   ├── enrichment/                  # NUEVA FEATURE
│   │   ├── components/
│   │   │   └── EnrichButton.tsx
│   │   ├── containers/
│   │   │   └── EnrichmentPanel.tsx
│   │   ├── hooks/
│   │   │   └── useEnrichment.ts
│   │   └── api/
│   │       └── enrichmentApi.ts
│   ├── search/
│   │   └── components/
│   │       └── SearchResults.tsx    # AGREGAS score preview
│   └── leads/
│       ├── components/
│       │   └── LeadCard.tsx         # AGREGAS ScoreBadge
│       └── containers/
│           └── LeadsContainer.tsx   # AGREGAS filtros de score
└── shared/
    └── components/
        └── ProgressBar.tsx          # NUEVO (reutilizable)
```

---

¿Aprobás este plan de scoring? Si querés ajustar los pesos de los criterios, agregar más tipos de score, o cambiar algo de la arquitectura, decime. Una vez aprobado, arranco con la implementación completa.
