import { useState, useCallback } from 'react';
import { Lead } from '../../../domain/entities/Lead';
import { enrichLead, enrichAllLeads } from '../api/enrichmentApi';

export function useEnrichment() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enrichOne = useCallback(async (leadId: number): Promise<Lead | null> => {
    setLoading(true);
    setError(null);
    try {
      return await enrichLead(leadId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enriquecer lead');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const enrichAll = useCallback(async (): Promise<number> => {
    setLoading(true);
    setError(null);
    try {
      const result = await enrichAllLeads();
      return result.enriched;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enriquecer leads');
      return 0;
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, error, enrichOne, enrichAll };
}
