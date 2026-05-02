export type LeadStage = 'cold' | 'scored' | 'viewed' | 'analyzed' | 'contacted' | 'interested' | 'proposal' | 'won' | 'lost';

export const STAGE_LABELS: Record<LeadStage, string> = {
  cold: 'Leads Fríos',
  scored: 'Scoring',
  viewed: 'Vistos',
  analyzed: 'Analizados',
  contacted: 'Contactados',
  interested: 'Interesados',
  proposal: 'Propuesta',
  won: 'Ganados',
  lost: 'Perdidos',
};

export const STAGE_ORDER: LeadStage[] = ['cold', 'scored', 'viewed', 'analyzed', 'contacted', 'interested', 'proposal', 'won', 'lost'];

export interface AnalysisDTO {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendation: string;
}

export interface ContactLogDTO {
  id: number;
  leadId: number;
  type: 'call' | 'email' | 'whatsapp' | 'visit' | 'note';
  notes: string;
  outcome?: string;
  contactedAt: string;
}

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

export interface Note {
  content: string;
  createdAt: string;
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
}

export interface LeadFilters {
  type?: string;
  region?: string;
  stage?: string;
  hasWebsite?: boolean;
  tags?: string[];
  ratingMin?: number;
  reviewCountMin?: number;
}

export interface Lead {
  id: number;
  name: string;
  address: string;
  phone?: string;
  rating?: number;
  type: string;
  region?: string;
  mapsUrl: string;
  websiteUrl?: string;
  hasWebsite: boolean;
  isWebsiteReachable: boolean;
  reviewCount?: number;
  photosCount?: number;
  websiteResponseTimeMs?: number;
  enrichedAt?: string;
  stage: LeadStage;
  tags: string[];
  notes: Note[];
  reminderAt?: string;
  socialLinks?: SocialLinks;
  email?: string;
  createdAt: string;
  scores?: LeadScoreDTO[];
  analysis?: AnalysisDTO;
  contactLogs?: ContactLogDTO[];
}
