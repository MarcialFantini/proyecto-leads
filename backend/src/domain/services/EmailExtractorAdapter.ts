import { SocialLinks } from '../../domain/entities/Lead';

export interface EmailExtractorAdapter {
  extractEmail(websiteUrl: string): Promise<string | null>;
}