import puppeteer, { Browser, Page } from 'puppeteer';
import path from 'path';
import fs from 'fs';
import { cwd } from 'process';

// Use process.cwd() instead of import.meta
const DATA_DIR = cwd() + '/data';

export interface ScreenshotResult {
  path: string;
  width: number;
  height: number;
  loadedAt: number; // ms
  hasCTA: boolean;
  hasForm: boolean;
  hasPricing: boolean;
  visualScore: number;
}

export interface WebsiteAnalyzer {
  screenshot(url: string, leadName: string): Promise<ScreenshotResult>;
  close(): Promise<void>;
}

export class WebScreenshotAdapter implements WebsiteAnalyzer {
  private browser: Browser | null = null;
  private screenshotDir: string;

  constructor(screenshotDir?: string) {
    this.screenshotDir = screenshotDir ?? path.resolve(DATA_DIR, 'screenshots');
    this.ensureDir();
  }

  private ensureDir(): void {
    if (!fs.existsSync(this.screenshotDir)) {
      fs.mkdirSync(this.screenshotDir, { recursive: true });
    }
  }

  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-extensions',
          '--disable-cloud-import',
          '--disable-background-networking',
          '--disable-default-apps',
          '--disable-sync',
          '--disable-translate',
          '--metrics-recording-only',
          '--mute-audio',
          '--no-first-run',
        ],
      });
    }
    return this.browser;
  }

  async screenshot(url: string, leadName: string): Promise<ScreenshotResult> {
    const browser = await this.getBrowser();
    const page = await browser.newPage();

    // Set viewport for consistent screenshots
    await page.setViewport({ width: 1280, height: 720 });

    // Block unnecessary resources for faster loads (keep images/styles for visual accuracy)
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const type = req.resourceType();
      if (type === 'font' || type === 'media' || type === 'websocket') {
        req.abort();
      } else {
        req.continue();
      }
    });

    const startTime = Date.now();
    let loadedAt = 0;

    try {
      // Navigate with timeout — domcontentloaded is MUCH faster than networkidle2
      const response = await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: 15000,
      });

      loadedAt = Date.now() - startTime;

      if (!response || !response.ok()) {
        throw new Error(`Failed to load: ${response?.status()}`);
      }

      // Short wait for critical dynamic content only
      await new Promise(r => setTimeout(r, 500));

      // Analyze the page for visual elements
      const analysis = await this.analyzePage(page);

      // Generate filename
      const safeName = leadName.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
      const timestamp = Date.now();
      const filename = `${safeName}_${timestamp}.png`;
      const filepath = path.join(this.screenshotDir, filename);

      // Take screenshot
      await page.screenshot({
        path: filepath,
        fullPage: false,
      });

      return {
        path: filepath,
        width: 1280,
        height: 720,
        loadedAt,
        hasCTA: analysis.hasCTA,
        hasForm: analysis.hasForm,
        hasPricing: analysis.hasPricing,
        visualScore: analysis.visualScore,
      };
    } finally {
      await page.close();
    }
  }

  private async analyzePage(page: Page): Promise<{
    hasCTA: boolean;
    hasForm: boolean;
    hasPricing: boolean;
    visualScore: number;
  }> {
    return page.evaluate(() => {
      // Use querySelector for faster checks instead of reading full text
      const hasForm = document.querySelector('form') !== null ||
        document.querySelector('input[type="email"], input[type="text"], textarea') !== null;

      // Check for CTA by looking at button/link text (limited to visible elements)
      const ctaPatterns = [
        /comprar|buy\s*now|order\s*now|shop\s*now/i,
        /contact(ar| us)|get\s*started/i,
        /iniciar|registrar|reservar|book\s*now/i,
        /suscrib(ir|e)|pedir|agendar|schedule/i,
        /cotizar|quote|presupuest/i,
      ];
      const links = document.querySelectorAll('a, button, [role="button"]');
      let hasCTA = false;
      for (let i = 0; i < Math.min(links.length, 50); i++) {
        const text = links[i].textContent || '';
        if (ctaPatterns.some((p) => p.test(text))) {
          hasCTA = true;
          break;
        }
      }

      // Check for pricing — look for common price indicators
      const priceElements = document.querySelectorAll('[class*="price"], [class*="pricing"], [class*="plan"], [class*="cost"]');
      const hasPricing = priceElements.length > 0 ||
        /\$\s*\d+|\d+\s*(?:ARS|USD|EUR|€|£)/i.test(document.body.innerText.substring(0, 5000));

      // Calculate visual score (0-100)
      let visualScore = 50;
      if (hasCTA) visualScore += 15;
      if (hasForm) visualScore += 15;
      if (hasPricing) visualScore += 20;

      return {
        hasCTA,
        hasForm,
        hasPricing,
        visualScore: Math.min(100, visualScore),
      };
    });
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

// Helper to batch capture screenshots
export async function captureScreenshots(
  adapter: WebScreenshotAdapter,
  urls: { url: string; name: string; id: number }[]
): Promise<{ id: number; result: ScreenshotResult }[]> {
  const results: { id: number; result: ScreenshotResult }[] = [];

  for (const { url, name, id } of urls) {
    try {
      const result = await adapter.screenshot(url, name);
      results.push({ id, result });
      // Delay between captures (minimal — pages load fast now)
      await new Promise((r) => setTimeout(r, 500));
    } catch (e) {
      console.error(`Screenshot failed for ${name}:`, e);
    }
  }

  return results;
}