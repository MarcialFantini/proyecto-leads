import { SocialMediaAdapter } from '../../domain/services/SocialMediaAdapter';
import { SocialLinks } from '../../domain/entities/Lead';
import puppeteer, { Browser, Page } from 'puppeteer';

export interface VerifiedSocialLinks {
  facebook?: { url: string; verified: boolean; exists: boolean; followerCount?: number };
  instagram?: { url: string; verified: boolean; exists: boolean; followerCount?: number };
  linkedin?: { url: string; verified: boolean; exists: boolean; followerCount?: number };
  twitter?: { url: string; verified: boolean; exists: boolean; followerCount?: number };
}

export class RealSocialMediaAdapter implements SocialMediaAdapter {
  private browser: Browser | null = null;
  private verifiedLinks: Map<string, VerifiedSocialLinks> = new Map();

  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      });
    }
    return this.browser;
  }

  async searchSocialLinks(name: string, _address: string): Promise<SocialLinks | null> {
    const verified = await this.verifySocialMedia(name);
    this.verifiedLinks.set(name, verified);

    const result: SocialLinks = {};

    if (verified.facebook?.exists) result.facebook = verified.facebook.url;
    if (verified.instagram?.exists) result.instagram = verified.instagram.url;
    if (verified.linkedin?.exists) result.linkedin = verified.linkedin.url;
    if (verified.twitter?.exists) result.twitter = verified.twitter.url;

    return Object.keys(result).length > 0 ? result : null;
  }

  async getVerification(name: string): Promise<VerifiedSocialLinks | undefined> {
    return this.verifiedLinks.get(name);
  }

  private async verifySocialMedia(name: string): Promise<VerifiedSocialLinks> {
    const browser = await this.getBrowser();
    const normalizedName = name.replace(/[^a-zA-Z0-9]/g, '').substring(0, 50);
    
    const results: VerifiedSocialLinks = {};

    // Verify Facebook
    results.facebook = await this.verifyPage(
      browser,
      `https://www.facebook.com/${normalizedName}`,
      'facebook'
    );

    // Verify Instagram
    results.instagram = await this.verifyPage(
      browser,
      `https://www.instagram.com/${normalizedName}`,
      'instagram'
    );

    // Verify LinkedIn (company search)
    results.linkedin = await this.verifyPage(
      browser,
      `https://www.linkedin.com/company/${normalizedName}`,
      'linkedin'
    );

    // Verify Twitter
    results.twitter = await this.verifyPage(
      browser,
      `https://twitter.com/${normalizedName}`,
      'twitter'
    );

    return results;
  }

  private async verifyPage(
    browser: Browser,
    url: string,
    platform: string
  ): Promise<{ url: string; verified: boolean; exists: boolean; followerCount?: number }> {
    const page = await browser.newPage();
    
    try {
      // Navigate and check if page exists
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 });
      
      // Wait a bit for content to load
      await new Promise(r => setTimeout(r, 2000));

      // Check for "Page not found" or similar
      const pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
      const notFound = pageText.includes('page not found') || 
                     pageText.includes('this page isn\'t available') ||
                     pageText.includes('no se encontró');

      return {
        url,
        verified: true,
        exists: !notFound,
        followerCount: await this.extractFollowerCount(page, platform),
      };
    } catch {
      return { url, verified: true, exists: false };
    } finally {
      await page.close();
    }
  }

  private async extractFollowerCount(page: Page, platform: string): Promise<number | undefined> {
    try {
      return page.evaluate((p) => {
        const text = document.body.innerText;
        
        // Try to find follower count patterns
        const patterns = [
          /([\d,]+)\s*followers?/i,
          /([\d,]+)\s*seguidores?/i,
          /([\d,]+)\s*me gusta/i,
        ];
        
        for (const pattern of patterns) {
          const match = text.match(pattern);
          if (match) {
            return parseInt(match[1].replace(/,/g, ''));
          }
        }
        return undefined;
      }, platform);
    } catch {
      return undefined;
    }
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}