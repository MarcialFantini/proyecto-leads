import { useState, useCallback } from 'react';
import { Card } from '../../../shared/components/Card';
import { Button } from '../../../shared/components/Button';
import { LeadList } from '../components/LeadList';
import { AdvancedFilters } from '../components/AdvancedFilters';
import { useLeads } from '../hooks/useLeads';
import { useEnrichment } from '../../enrichment/hooks/useEnrichment';
import { useScoring } from '../../scoring/hooks/useScoring';
import { RefreshCw, Zap, BarChart3, Loader2, ArrowUpDown } from 'lucide-react';
import * as leadsApi from '../api/leadsApi';
import { LeadFilters } from '../../../domain/entities/Lead';

type SortMode = 'date' | 'composite' | 'problems' | 'no_web' | 'with_web';

export function LeadsContainer() {
  const [filters, setFilters] = useState<LeadFilters>({});
  const { leads, setLeads, loading, error, refetch, remove } = useLeads(filters);
  const { loading: enriching, enrichOne, enrichAll } = useEnrichment();
  const { loading: scoring, scoreOne, recalculateAll } = useScoring();
  const [enrichingId, setEnrichingId] = useState<number | null>(null);
  const [scoringId, setScoringId] = useState<number | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('date');

  const sortedLeads = [...leads].sort((a, b) => {
    if (sortMode === 'date') return 0;
    const getScore = (lead: typeof a, strategy: string) =>
      lead.scores?.find((s) => s.strategy === strategy)?.score ?? -1;
    return getScore(b, sortMode) - getScore(a, sortMode);
  });

  const handleEnrich = useCallback(async (id: number) => {
    setEnrichingId(id);
    const result = await enrichOne(id);
    if (result) {
      setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...result } : l)));
    }
    setEnrichingId(null);
  }, [enrichOne, setLeads]);

  const handleEnrichAll = useCallback(async () => {
    const count = await enrichAll();
    if (count > 0) {
      await refetch();
    }
  }, [enrichAll, refetch]);

  const handleScore = useCallback(async (id: number) => {
    setScoringId(id);
    const result = await scoreOne(id);
    if (result && result.length > 0) {
      const scored = result[0];
      setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...scored } : l)));
    }
    setScoringId(null);
  }, [scoreOne, setLeads]);

  const handleRecalculateAll = useCallback(async () => {
    const result = await recalculateAll();
    if (result) {
      await refetch();
    }
  }, [recalculateAll, refetch]);

  const handleAddTag = useCallback(async (id: number, tag: string) => {
    try {
      const updated = await leadsApi.addLeadTag(id, tag);
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
    } catch (err) {
      console.error('Error adding tag:', err);
    }
  }, [setLeads]);

  const handleRemoveTag = useCallback(async (id: number, tag: string) => {
    try {
      const updated = await leadsApi.removeLeadTag(id, tag);
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
    } catch (err) {
      console.error('Error removing tag:', err);
    }
  }, [setLeads]);

  const handleAddNote = useCallback(async (id: number, note: string) => {
    try {
      const updated = await leadsApi.addLeadNote(id, note);
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
    } catch (err) {
      console.error('Error adding note:', err);
    }
  }, [setLeads]);

  const handleSetReminder = useCallback(async (id: number, date: string) => {
    try {
      const updated = await leadsApi.setLeadReminder(id, date);
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
    } catch (err) {
      console.error('Error setting reminder:', err);
    }
  }, [setLeads]);

  const hasLeads = leads.length > 0;
  const unenrichedCount = leads.filter((l) => !l.enrichedAt).length;
  const unscoredCount = leads.filter((l) => !l.scores || l.scores.length === 0).length;

  return (
    <div>
      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-800">
            Mis Leads ({leads.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={refetch} disabled={loading}>
              <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </Button>
            {hasLeads && unenrichedCount > 0 && (
              <Button variant="secondary" onClick={handleEnrichAll} disabled={enriching}>
                {enriching ? (
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                ) : (
                  <Zap className="w-4 h-4 mr-1" />
                )}
                Enriquecer todos ({unenrichedCount})
              </Button>
            )}
            {hasLeads && unscoredCount < leads.length && (
              <Button variant="secondary" onClick={handleRecalculateAll} disabled={scoring}>
                {scoring ? (
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                ) : (
                  <BarChart3 className="w-4 h-4 mr-1" />
                )}
                Recalcular scores
              </Button>
            )}
            <AdvancedFilters
              filters={filters}
              onApply={(f) => {
                setFilters(f);
                refetch();
              }}
              onClear={() => {
                setFilters({});
                refetch();
              }}
            />
          </div>
        </div>

        {hasLeads && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500">Ordenar:</span>
            {([
              ['date', 'Fecha'],
              ['composite', 'Compuesto'],
              ['problems', 'Problemas'],
              ['no_web', 'Sin web'],
              ['with_web', 'Con web'],
            ] as const).map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => setSortMode(mode)}
                className={`px-2 py-0.5 rounded text-xs font-medium transition-colors ${
                  sortMode === mode
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </Card>

      {error && (
        <div className="mb-4 p-4 bg-red-50 text-red-700 rounded-lg border border-red-200">
          {error}
        </div>
      )}

      <LeadList
        leads={sortedLeads}
        onDelete={remove}
        onEnrich={handleEnrich}
        onScore={handleScore}
        onAddTag={handleAddTag}
        onRemoveTag={handleRemoveTag}
        onAddNote={handleAddNote}
        onSetReminder={handleSetReminder}
        enrichingId={enrichingId}
        scoringId={scoringId}
      />
    </div>
  );
}
