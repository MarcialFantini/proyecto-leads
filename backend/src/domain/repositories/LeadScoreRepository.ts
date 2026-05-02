import { LeadScore } from '../entities/LeadScore';

export interface LeadScoreRepository {
  findByLeadId(leadId: number): Promise<LeadScore[]>;
  findByLeadIdAndStrategy(leadId: number, strategy: string): Promise<LeadScore | undefined>;
  save(score: LeadScore): Promise<LeadScore>;
  saveAll(scores: LeadScore[]): Promise<LeadScore[]>;
  deleteByLeadId(leadId: number): Promise<void>;
}
