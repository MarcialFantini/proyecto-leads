export interface Analysis {
  id?: number;
  leadId: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendation: string;
  analyzedAt: Date;
}
