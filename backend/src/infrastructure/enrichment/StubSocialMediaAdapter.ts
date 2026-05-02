import { SocialMediaAdapter } from '../../domain/services/SocialMediaAdapter';
import { SocialLinks } from '../../domain/entities/Lead';

export class StubSocialMediaAdapter implements SocialMediaAdapter {
  async searchSocialLinks(name: string, _address: string): Promise<SocialLinks | null> {
    // Stub: búsqueda básica por nombre
    // En versión real, usaría scraping de Google o API externa
    const normalizedName = name.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 20);
    
    // Generar URLs tentativas (en producción, verificar con HTTP)
    return {
      facebook: `https://facebook.com/${normalizedName}`,
      instagram: `https://instagram.com/${normalizedName}`,
    };
  }
}