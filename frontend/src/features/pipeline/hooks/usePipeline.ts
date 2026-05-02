import { useState, useCallback } from 'react';
import { advanceStage, addContactLog, getContactLogs, analyzeLead } from '../api/pipelineApi';
import { LeadStage, ContactLogDTO, AnalysisDTO } from '../../../domain/entities/Lead';

export function usePipeline() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const moveStage = useCallback(async (leadId: number, stage?: LeadStage) => {
    setLoading(true);
    setError(null);
    try {
      return await advanceStage(leadId, stage);
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const logContact = useCallback(async (leadId: number, data: {
    type: 'call' | 'email' | 'whatsapp' | 'visit' | 'note';
    notes: string;
    outcome?: string;
  }) => {
    setLoading(true);
    setError(null);
    try {
      return await addContactLog(leadId, data);
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchLogs = useCallback(async (leadId: number): Promise<ContactLogDTO[]> => {
    try {
      return await getContactLogs(leadId);
    } catch (e: any) {
      setError(e.message);
      return [];
    }
  }, []);

  const analyze = useCallback(async (leadId: number): Promise<AnalysisDTO | null> => {
    setLoading(true);
    setError(null);
    try {
      return await analyzeLead(leadId);
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, error, moveStage, logContact, fetchLogs, analyze };
}
