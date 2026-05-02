import { Lead } from '../../../domain/entities/Lead';
import { httpClient } from '../../../infrastructure/httpClient';

export interface SearchRequest {
  type: string;
  region?: string;
  maxResults?: number;
}

export async function searchLeads(request: SearchRequest): Promise<Lead[]> {
  return httpClient<Lead[]>('/search', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}
