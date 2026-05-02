# LeadScout — Plan de Arquitectura e Implementación

## 1. Visión del Producto

Sistema para buscar leads en Google Maps por tipo de negocio y región, persistirlos en SQLite, y administrarlos desde una UI moderna.

## 2. Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS |
| Backend | Express + TypeScript + tsx |
| DB | SQLite3 |
| HTTP Client | Fetch nativo (sin axios de más) |
| Routing | React Router DOM |
| Icons | Lucide React |
| Package Manager | pnpm (monorepo con workspace) |

## 3. Arquitectura Limpia — Backend (Clean Architecture / Ports & Adapters)

```
backend/
├── src/
│   ├── domain/               # Capa de Dominio (no depende de nada externo)
│   │   ├── entities/
│   │   │   ├── Lead.ts       # Entidad pura: id, name, address, phone, rating, type, region, mapsUrl, createdAt
│   │   │   └── SearchQuery.ts # Entidad: tipo, region?, cantidadMax?
│   │   ├── repositories/
│   │   │   └── LeadRepository.ts  # Puerto (interfaz)
│   │   └── services/
│   │       └── MapsSearchService.ts # Puerto (interfaz)
│   ├── application/          # Casos de Uso (orquestan dominio)
│   │   ├── ports/
│   │   │   ├── in/           # DTOs de entrada (commands/queries)
│   │   │   │   ├── CreateSearchCommand.ts
│   │   │   │   └── ListLeadsQuery.ts
│   │   │   └── out/          # DTOs de salida
│   │   │       └── LeadDTO.ts
│   │   ├── services/
│   │   │   ├── SearchLeadsUseCase.ts
│   │   │   ├── ListLeadsUseCase.ts
│   │   │   └── DeleteLeadUseCase.ts
│   │   └── mappers/
│   │       └── LeadMapper.ts
│   ├── infrastructure/       # Adaptadores (dependen de librerías externas)
│   │   ├── persistence/
│   │   │   ├── sqlite/
│   │   │   │   ├── SqliteLeadRepository.ts   # Adaptador: implementa LeadRepository
│   │   │   │   └── db.ts                      # Conexión SQLite
│   │   │   └── migrations/
│   │   │       └── 001_create_leads.sql
│   │   ├── web/
│   │   │   ├── controllers/
│   │   │   │   ├── LeadController.ts
│   │   │   │   └── SearchController.ts
│   │   │   ├── routes/
│   │   │   │   ├── leads.routes.ts
│   │   │   │   └── search.routes.ts
│   │   │   ├── middleware/
│   │   │   │   └── errorHandler.ts
│   │   │   └── server.ts
│   │   └── maps/
│   │       └── GoogleMapsAdapter.ts  # Adaptador: implementa MapsSearchService
│   └── index.ts              # Entry point: inyección de dependencias + startup
├── tests/
│   ├── unit/                 # Tests de dominio y casos de uso
│   └── integration/          # Tests de adaptadores
├── package.json
├── tsconfig.json
└── .env.example
```

### Reglas de Dependencia (SOLID + Clean)
- `domain/` → NO importa nada de `application/` ni `infrastructure/`
- `application/` → Solo importa de `domain/`
- `infrastructure/` → Importa de `domain/` y `application/`
- Las interfaces (puertos) viven en `domain/` o `application/`
- Las implementaciones (adaptadores) viven en `infrastructure/`

## 4. Arquitectura Frontend (Feature-Based + Container/Presentational)

```
frontend/
├── src/
│   ├── domain/               # Tipos y contratos compartidos (copia ligera del dominio)
│   │   ├── entities/
│   │   │   └── Lead.ts
│   │   └── repositories/
│   │       └── LeadRepository.ts
│   ├── features/
│   │   ├── search/           # Feature: Buscar leads
│   │   │   ├── components/
│   │   │   │   ├── SearchForm.tsx      # Presentational
│   │   │   │   └── SearchResults.tsx   # Presentational
│   │   │   ├── containers/
│   │   │   │   └── SearchContainer.tsx # Lógica + estado
│   │   │   ├── hooks/
│   │   │   │   └── useSearch.ts
│   │   │   └── api/
│   │   │       └── searchApi.ts
│   │   └── leads/            # Feature: Listar/Administrar leads
│   │       ├── components/
│   │       │   ├── LeadCard.tsx
│   │       │   └── LeadList.tsx
│   │       ├── containers/
│   │       │   └── LeadsContainer.tsx
│   │       ├── hooks/
│   │       │   └── useLeads.ts
│   │       └── api/
│   │           └── leadsApi.ts
│   ├── shared/
│   │   ├── components/       # UI genérica: Button, Input, Card, Layout
│   │   ├── hooks/            # useFetch, useDebounce
│   │   └── lib/              # utilidades, formatters
│   ├── infrastructure/
│   │   └── httpClient.ts     # Fetch wrapper con tipos
│   ├── App.tsx
│   └── main.tsx
├── public/
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 5. API REST — Endpoints

| Método | Ruta | Descripción | Request | Response |
|--------|------|-------------|---------|----------|
| POST | `/api/search` | Buscar leads en Maps | `{ type: string, region?: string, maxResults?: number }` | `Lead[]` (y guarda en DB) |
| GET | `/api/leads` | Listar todos los leads guardados | Query: `?type=&region=` | `Lead[]` |
| GET | `/api/leads/:id` | Obtener un lead por ID | — | `Lead` |
| DELETE | `/api/leads/:id` | Eliminar un lead | — | `{ success: true }` |

## 6. Flujo de Datos (Search)

```
[User] → SearchForm → SearchContainer → searchApi → POST /api/search
                                                                    ↓
[Backend] → SearchController → SearchLeadsUseCase → MapsSearchService (puerto)
                                                                    ↓
                                    GoogleMapsAdapter → Places API (scraping HTTP)
                                                                    ↓
                                    LeadRepository.saveAll(leads) → SQLite
                                                                    ↓
[Response] → LeadDTO[] → Frontend → SearchResults / LeadsContainer
```

## 7. Plan de Implementación (Fases)

### Fase 0: Setup de Proyecto
- Migrar a pnpm workspace (monorepo)
- Configurar tsconfig estricto en ambos
- Setup de scripts dev concurrente

### Fase 1: Backend — Dominio y Persistencia
- Entidades: `Lead`, `SearchQuery`
- Puertos: `LeadRepository`, `MapsSearchService`
- Adaptador SQLite: `SqliteLeadRepository`
- Migración inicial de DB
- Seed/test de conexión

### Fase 2: Backend — Lógica de Negocio
- Casos de uso: `SearchLeadsUseCase`, `ListLeadsUseCase`, `DeleteLeadUseCase`
- Mappers entre entidades y DTOs
- Tests unitarios de casos de uso

### Fase 3: Backend — Infraestructura Web y Maps
- Express server + middleware CORS + error handler
- Controllers y routes
- GoogleMapsAdapter (HTTP a Places API / scraping)
- Inyección de dependencias en `index.ts`
- Tests de integración

### Fase 4: Frontend — Setup y Shared
- Migrar a pnpm
- httpClient con fetch tipado
- Componentes compartidos: Layout, Button, Input, Card
- Hooks: `useFetch`, `useDebounce`

### Fase 5: Frontend — Features
- Feature `search`: formulario con región opcional + tipo, resultados
- Feature `leads`: listado, filtro, eliminar
- Routing: `/` → Search, `/leads` → Leads
- Conexión con API real

### Fase 6: Polish
- Validaciones (Zod en backend y frontend)
- Loading states y errores
- Responsive con Tailwind
- Documentación de uso

## 8. Buenas Prácticas Aplicadas

1. **Clean Architecture**: dominio independiente, inversión de dependencias
2. **DTOs**: nunca exponer entidades directamente en la API
3. **Inyección de Dependencias**: sin `new` en casos de uso, todo por constructor
4. **Feature-Based**: frontend organizado por funcionalidad, no por tipo de archivo
5. **TypeScript estricto**: `strict: true`, tipado de API con DTOs compartidos
6. **Manejo de errores**: errorHandler centralizado en Express, boundaries en React
7. **Sin any**: tipado explícito en todo el stack
8. **pnpm workspace**: un solo `pnpm install` en raíz, scripts unificados
9. **SQLite file-based**: sin servidor de DB, perfecto para local/desktop app
10. **Fetch nativo**: sin librerías HTTP innecesarias

## 9. Estructura de Archivos Final

```
proyecto leads/
├── pnpm-workspace.yaml
├── package.json                  # Root scripts (dev, build, lint)
├── backend/
│   ├── src/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   └── index.ts
│   ├── tests/
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── domain/
    │   ├── features/
    │   ├── shared/
    │   ├── infrastructure/
    │   ├── App.tsx
    │   └── main.tsx
    ├── package.json
    ├── tsconfig.json
    └── vite.config.ts
```

---

¿Aprobás este plan? Si querés ajustar algo (por ejemplo, agregar Zod, cambiar algo de la estructura, o priorizar una fase), decime. Una vez aprobado, arranco con la implementación completa usando **TypeScript + pnpm + Express + SQLite + Vite**.
