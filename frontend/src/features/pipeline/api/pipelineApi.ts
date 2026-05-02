import { httpClient } from '../../../infrastructure/httpClient';
import { ContactLogDTO, AnalysisDTO, LeadStage } from '../../../domain/entities/Lead';

export async function advanceStage(leadId: number, stage?: LeadStage): Promise<{ stage: string }> {
  return httpClient<{ stage: string }>(`/pipeline/leads/${leadId}/stage`, {
    method: 'PATCH',
    body: JSON.stringify({ stage }),
  });
}

export async function addContactLog(leadId: number, data: {
  type: 'call' | 'email' | 'whatsapp' | 'visit' | 'note';
  notes: string;
  outcome?: string;
}): Promise<ContactLogDTO> {
  return httpClient<ContactLogDTO>(`/pipeline/leads/${leadId}/contacts`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getContactLogs(leadId: number): Promise<ContactLogDTO[]> {
  return httpClient<ContactLogDTO[]>(`/pipeline/leads/${leadId}/contacts`);
}

export async function analyzeLead(leadId: number): Promise<AnalysisDTO> {
  return httpClient<AnalysisDTO>(`/pipeline/leads/${leadId}/analyze`, {
    method: 'POST',
  });
}

export function getExportCsvUrl(filters?: { type?: string; region?: string; stage?: string }): string {
  const params = new URLSearchParams();
  if (filters?.type) params.set('type', filters.type);
  if (filters?.region) params.set('region', filters.region);
  if (filters?.stage) params.set('stage', filters.stage);
  const qs = params.toString();
  return `/api/pipeline/export${qs ? `?${qs}` : ''}`;
}
