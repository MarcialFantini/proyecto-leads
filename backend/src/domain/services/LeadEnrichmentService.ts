import { Lead } from '../entities/Lead';

export interface LeadEnrichmentService {
  enrich(lead: Lead): Promise<Lead>;
}
