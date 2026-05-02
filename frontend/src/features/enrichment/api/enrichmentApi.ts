import { Lead } from '../../../domain/entities/Lead';
import { httpClient } from '../../../infrastructure/httpClient';

export async function enrichLead(leadId: number): Promise<Lead> {
  return httpClient<Lead>(`/leads/${leadId}/enrich`, { method: 'POST' });
}

export async function enrichAllLeads(): Promise<{ enriched: number }> {
  return httpClient<{ enriched: number }>('/leads/enrich-all', { method: 'POST' });
}
