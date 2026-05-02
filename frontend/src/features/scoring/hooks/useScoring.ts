import { useState, useCallback } from 'react';
import { Lead } from '../../../domain/entities/Lead';
import { scoreLead, recalculateScores } from '../api/scoringApi';

export function useScoring() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scoreOne = useCallback(async (leadId: number): Promise<Lead[] | null> => {
    setLoading(true);
    setError(null);
    try {
      return await scoreLead(leadId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al calcular score');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const recalculateAll = useCallback(
    async (params?: { leadId?: number; strategy?: string }): Promise<Lead[] | null> => {
      setLoading(true);
      setError(null);
      try {
        return await recalculateScores(params);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al recalcular scores');
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { loading, error, scoreOne, recalculateAll };
}
