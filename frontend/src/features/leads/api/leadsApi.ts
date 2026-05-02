import { Lead, LeadFilters } from '../../../domain/entities/Lead';
import { httpClient } from '../../../infrastructure/httpClient';

export async function getLeads(filters?: LeadFilters): Promise<Lead[]> {
  const params = new URLSearchParams();
  if (filters?.type) params.set('type', filters.type);
  if (filters?.region) params.set('region', filters.region);
  if (filters?.stage) params.set('stage', filters.stage);
  if (filters?.hasWebsite !== undefined) params.set('hasWebsite', String(filters.hasWebsite));
  if (filters?.tags?.length) params.set('tags', filters.tags.join(','));
  if (filters?.ratingMin !== undefined) params.set('ratingMin', String(filters.ratingMin));
  if (filters?.reviewCountMin !== undefined) params.set('reviewCountMin', String(filters.reviewCountMin));
  return httpClient<Lead[]>(`/leads?${params.toString()}`);
}

export async function deleteLead(id: number): Promise<void> {
  await httpClient(`/leads/${id}`, { method: 'DELETE' });
}

export async function updateLeadStage(id: number, stage: string): Promise<Lead> {
  return httpClient<Lead>(`/leads/${id}/stage`, {
    method: 'PUT',
    body: JSON.stringify({ stage }),
  });
}

export async function addLeadTag(id: number, tag: string): Promise<Lead> {
  return httpClient<Lead>(`/leads/${id}/tags`, {
    method: 'POST',
    body: JSON.stringify({ tag }),
  });
}

export async function removeLeadTag(id: number, tag: string): Promise<Lead> {
  return httpClient<Lead>(`/leads/${id}/tags?tag=${encodeURIComponent(tag)}`, {
    method: 'DELETE',
  });
}

export async function addLeadNote(id: number, note: string): Promise<Lead> {
  return httpClient<Lead>(`/leads/${id}/notes`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  });
}

export async function setLeadReminder(id: number, date: string): Promise<Lead> {
  return httpClient<Lead>(`/leads/${id}/reminder`, {
    method: 'POST',
    body: JSON.stringify({ date }),
  });
}
