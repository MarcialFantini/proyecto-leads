import { useState } from 'react';
import { LeadFilters } from '../../../domain/entities/Lead';
import { Button } from '../../../shared/components/Button';
import { Filter, X } from 'lucide-react';

interface AdvancedFiltersProps {
  filters: LeadFilters;
  onApply: (filters: LeadFilters) => void;
  onClear: () => void;
}

const STAGE_OPTIONS = [
  ['cold', 'Frío'],
  ['scored', 'Scoring'],
  ['viewed', 'Visto'],
  ['analyzed', 'Analizado'],
  ['contacted', 'Contactado'],
  ['interested', 'Interesado'],
  ['proposal', 'Propuesta'],
  ['won', 'Ganado'],
  ['lost', 'Perdido'],
];

const TAG_OPTIONS = ['urgente', 'seguimiento', 'competidor', 'prioritario', 'no-contactar'];

export function AdvancedFilters({ filters, onApply, onClear }: AdvancedFiltersProps) {
  const [show, setShow] = useState(false);
  const [localFilters, setLocalFilters] = useState<LeadFilters>(filters);

  const hasFilters = Object.values(filters).some((v) => v !== undefined && (Array.isArray(v) ? v.length > 0 : true));

  const handleApply = () => {
    onApply(localFilters);
    setShow(false);
  };

  const handleClear = () => {
    setLocalFilters({});
    onClear();
    setShow(false);
  };

  return (
    <div className="relative">
      <Button
        variant={hasFilters ? 'primary' : 'secondary'}
        onClick={() => setShow(!show)}
        className="flex items-center gap-1"
      >
        <Filter className="w-4 h-4" />
        Filtros
        {hasFilters && <span className="w-2 h-2 bg-blue-500 rounded-full" />}
      </Button>

      {show && (
        <div className="absolute right-0 top-full mt-2 p-4 bg-white rounded-lg shadow-lg border border-slate-200 z-20 w-72">
          <div className="flex items-center justify-between mb-3">
            <span className="font-medium text-slate-800">Filtros avanzados</span>
            <button onClick={() => setShow(false)}>
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          <div className="space-y-3">
            {/* Stage */}
            <div>
              <label className="text-xs text-slate-600">Stage</label>
              <select
                value={localFilters.stage || ''}
                onChange={(e) => setLocalFilters({ ...localFilters, stage: e.target.value || undefined })}
                className="w-full mt-1 px-2 py-1.5 text-sm border border-slate-300 rounded"
              >
                <option value="">Todos</option>
                {STAGE_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            {/* Rating mínimo */}
            <div>
              <label className="text-xs text-slate-600">Rating mínimo</label>
              <select
                value={localFilters.ratingMin ?? ''}
                onChange={(e) => setLocalFilters({ ...localFilters, ratingMin: e.target.value ? parseFloat(e.target.value) : undefined })}
                className="w-full mt-1 px-2 py-1.5 text-sm border border-slate-300 rounded"
              >
                <option value="">Cualquiera</option>
                <option value="4">4+ ★</option>
                <option value="4.5">4.5+ ★</option>
                <option value="5">5 ★</option>
              </select>
            </div>

            {/* Reseñas mínimas */}
            <div>
              <label className="text-xs text-slate-600">Reseñas mínimas</label>
              <select
                value={localFilters.reviewCountMin ?? ''}
                onChange={(e) => setLocalFilters({ ...localFilters, reviewCountMin: e.target.value ? parseInt(e.target.value) : undefined })}
                className="w-full mt-1 px-2 py-1.5 text-sm border border-slate-300 rounded"
              >
                <option value="">Cualquiera</option>
                <option value="10">10+</option>
                <option value="50">50+</option>
                <option value="100">100+</option>
                <option value="500">500+</option>
              </select>
            </div>

            {/* Con website */}
            <div>
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={localFilters.hasWebsite ?? false}
                  onChange={(e) => setLocalFilters({ ...localFilters, hasWebsite: e.target.checked ? true : undefined })}
                  className="rounded"
                />
                Solo con sitio web
              </label>
            </div>

            {/* Tags */}
            <div>
              <label className="text-xs text-slate-600">Tags</label>
              <div className="flex flex-wrap gap-1 mt-1">
                {TAG_OPTIONS.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => {
                      const current = localFilters.tags || [];
                      const updated = current.includes(tag)
                        ? current.filter((t) => t !== tag)
                        : [...current, tag];
                      setLocalFilters({ ...localFilters, tags: updated.length > 0 ? updated : undefined });
                    }}
                    className={`px-2 py-0.5 text-xs rounded ${
                      localFilters.tags?.includes(tag)
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <Button variant="secondary" onClick={handleClear} className="flex-1">
              Limpiar
            </Button>
            <Button variant="primary" onClick={handleApply} className="flex-1">
              Aplicar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}