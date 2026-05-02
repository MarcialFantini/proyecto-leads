export interface WebsiteDetectionResult {
  url: string;
  detected: boolean;
}

export class WebsiteDetectorAdapter {
  private readonly timeout = 5000;

  async detectWebsite(name: string, address: string): Promise<WebsiteDetectionResult> {
    // Normalizar nombre para URL
    const normalized = this.normalizeName(name);
    const candidates = [
      `https://www.${normalized}.com`,
      `https://${normalized}.com`,
      `https://www.${normalized}.com.ar`,
      `https://${normalized}.com.ar`,
    ];

    for (const url of candidates) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);
        const response = await fetch(url, {
          method: 'HEAD',
          signal: controller.signal,
          redirect: 'follow',
        });
        clearTimeout(timeoutId);
        if (response.ok || response.status < 400) {
          return { url, detected: true };
        }
      } catch {
        // Continue to next candidate
      }
    }

    return { url: '', detected: false };
  }

  private normalizeName(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 30);
  }
}
