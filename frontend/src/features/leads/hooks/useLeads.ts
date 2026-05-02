import { useState, useEffect, useCallback } from 'react';
import { Lead, LeadFilters } from '../../../domain/entities/Lead';
import { getLeads, deleteLead } from '../api/leadsApi';

export function useLeads(filters?: LeadFilters) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getLeads(filters);
      setLeads(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar leads');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const remove = useCallback(async (id: number) => {
    try {
      await deleteLead(id);
      setLeads((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar lead');
    }
  }, []);

  return { leads, setLeads, loading, error, refetch: fetchLeads, remove };
}
