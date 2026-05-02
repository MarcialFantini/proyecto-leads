import { Lead } from '../entities/Lead';
import { LeadScore } from '../entities/LeadScore';

export interface ScoringStrategy {
  readonly name: string;
  calculate(lead: Lead): LeadScore;
}
