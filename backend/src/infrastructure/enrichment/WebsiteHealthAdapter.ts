export interface WebsiteHealthResult {
  reachable: boolean;
  hasHttps: boolean;
  responseTimeMs: number;
  statusCode?: number;
}

export class WebsiteHealthAdapter {
  private readonly timeout = 8000;

  async checkHealth(url: string): Promise<WebsiteHealthResult> {
    const start = Date.now();

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);
      const response = await fetch(url, {
        method: 'HEAD',
        signal: controller.signal,
        redirect: 'follow',
      });
      clearTimeout(timeoutId);

      const responseTimeMs = Date.now() - start;

      return {
        reachable: response.ok || response.status < 400,
        hasHttps: url.startsWith('https'),
        responseTimeMs,
        statusCode: response.status,
      };
    } catch {
      return {
        reachable: false,
        hasHttps: url.startsWith('https'),
        responseTimeMs: Date.now() - start,
      };
    }
  }
}
