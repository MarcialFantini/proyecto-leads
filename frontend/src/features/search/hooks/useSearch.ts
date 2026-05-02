import { useState, useCallback } from 'react';
import { Lead } from '../../../domain/entities/Lead';
import { searchLeads, SearchRequest } from '../api/searchApi';

interface UseSearchState {
  leads: Lead[];
  loading: boolean;
  error: string | null;
}

export function useSearch() {
  const [state, setState] = useState<UseSearchState>({
    leads: [],
    loading: false,
    error: null,
  });

  const execute = useCallback(async (request: SearchRequest) => {
    setState({ leads: [], loading: true, error: null });
    try {
      const leads = await searchLeads(request);
      setState({ leads, loading: false, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      setState({ leads: [], loading: false, error: message });
    }
  }, []);

  return { ...state, execute };
}
