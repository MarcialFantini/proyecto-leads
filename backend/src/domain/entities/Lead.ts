import { LeadStage } from '../value-objects/LeadStage';

export interface Note {
  content: string;
  createdAt: Date;
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
  linkedin?: string;
}

export interface AIAnalysis {
  webScore: number;
  socialScore: number;
  hasCTA: boolean;
  hasContactInfo: boolean;
  hasPricing: boolean;
  hasSocialLinks: boolean;
  designQuality: string;
  professionalism: number;
  mobileFriendly: boolean;
  reasoning: string;
  recommendations: string[];
  analyzedAt: Date;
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
  enrichedAt?: Date;
  stage: LeadStage;
  tags: string[];
  notes: Note[];
  reminderAt?: Date;
  socialLinks?: SocialLinks;
  email?: string;
  // Screenshot fields
  screenshotPath?: string;
  screenshotAt?: Date;
  visualScore?: number;
  // AI Analysis fields
  aiAnalysis?: AIAnalysis;
  aiWebScore?: number;
  aiSocialScore?: number;
  createdAt: Date;
}