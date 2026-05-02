import { LeadScoreDTO } from './LeadScoreDTO';

export interface NoteDTO {
  content: string;
  createdAt: string;
}

export interface SocialLinksDTO {
  facebook?: string;
  instagram?: string;
  twitter?: string;
}

export interface LeadDTO {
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
  stage: string;
  tags: string[];
  notes: NoteDTO[];
  reminderAt?: string;
  socialLinks?: SocialLinksDTO;
  email?: string;
  createdAt: string;
  scores?: LeadScoreDTO[];
}
