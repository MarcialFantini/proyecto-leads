import { Lead } from '../../../domain/entities/Lead';
import { httpClient } from '../../../infrastructure/httpClient';

export async function scoreLead(leadId: number): Promise<Lead[]> {
  return httpClient<Lead[]>(`/leads/${leadId}/score`, { method: 'POST' });
}

export async function recalculateScores(params?: {
  leadId?: number;
  strategy?: string;
}): Promise<Lead[]> {
  return httpClient<Lead[]>('/scores/recalculate', {
    method: 'POST',
    body: JSON.stringify(params ?? {}),
  });
}
