import { Lead } from '../entities/Lead';
import { Analysis } from '../entities/Analysis';

export interface LeadAnalysisService {
  analyze(lead: Lead): Promise<Omit<Analysis, 'id' | 'leadId'>>;
}
