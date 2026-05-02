export interface LeadScoreDTO {
  id: number;
  leadId: number;
  strategy: string;
  score: number;
  details: Array<{
    criterion: string;
    weight: number;
    rawValue: string | number | boolean;
    normalizedValue: number;
    contribution: number;
  }>;
  createdAt: string;
}
