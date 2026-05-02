import { ScoreDetail } from '../value-objects/ScoreDetail';

export type ScoringStrategyType = 'problems' | 'no_web' | 'with_web' | 'composite' | 'visual' | 'ai';

export interface LeadScore {
  id?: number;
  leadId: number;
  strategy: ScoringStrategyType;
  score: number;
  details: ScoreDetail[];
  createdAt: Date;
}
