import { SocialLinks } from '../../domain/entities/Lead';

export interface SocialMediaAdapter {
  searchSocialLinks(name: string, address: string): Promise<SocialLinks | null>;
}