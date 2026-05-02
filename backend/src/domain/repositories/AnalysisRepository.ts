import { Analysis } from '../entities/Analysis';

export interface AnalysisRepository {
  findByLeadId(leadId: number): Promise<Analysis | undefined>;
  save(analysis: Omit<Analysis, 'id'>): Promise<Analysis>;
  deleteByLeadId(leadId: number): Promise<boolean>;
}
