import { EmailExtractorAdapter } from '../../domain/services/EmailExtractorAdapter';

export class StubEmailExtractorAdapter implements EmailExtractorAdapter {
  async extractEmail(_websiteUrl: string): Promise<string | null> {
    // Stub: returns null
    // En versión real, harías un HTTP GET a la web y buscar el email con regex
    return null;
  }
}