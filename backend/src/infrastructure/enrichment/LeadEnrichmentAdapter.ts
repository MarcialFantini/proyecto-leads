import { Lead } from '../../domain/entities/Lead';
import { LeadEnrichmentService } from '../../domain/services/LeadEnrichmentService';
import { WebsiteDetectorAdapter } from './WebsiteDetectorAdapter';
import { WebsiteHealthAdapter } from './WebsiteHealthAdapter';
import { RealSocialMediaAdapter } from './RealSocialMediaAdapter';
import { StubEmailExtractorAdapter } from './StubEmailExtractorAdapter';
import { WebScreenshotAdapter } from './WebScreenshotAdapter';

export class LeadEnrichmentAdapter implements LeadEnrichmentService {
  private readonly detector = new WebsiteDetectorAdapter();
  private readonly healthChecker = new WebsiteHealthAdapter();
  private readonly socialMedia = new RealSocialMediaAdapter();
  private readonly emailExtractor = new StubEmailExtractorAdapter();
  private readonly screenshotAdapter = new WebScreenshotAdapter();

  async enrich(lead: Lead): Promise<Lead> {
    let websiteUrl = lead.websiteUrl;
    let hasWebsite = lead.hasWebsite;

    // Detect website if Google Places didn't provide one
    if (!websiteUrl) {
      const detection = await this.detector.detectWebsite(lead.name, lead.address);
      if (detection.detected) {
        websiteUrl = detection.url;
        hasWebsite = true;
      }
    }

    let isWebsiteReachable = false;
    let websiteResponseTimeMs: number | undefined;

    if (websiteUrl) {
      const health = await this.healthChecker.checkHealth(websiteUrl);
      isWebsiteReachable = health.reachable;
      websiteResponseTimeMs = health.responseTimeMs;
    }

    // Social media verification (real scraping)
    const socialLinks = await this.socialMedia.searchSocialLinks(lead.name, lead.address);

    // Email extracted from website
    const email = websiteUrl ? await this.emailExtractor.extractEmail(websiteUrl) : null;

    let screenshotPath: string | undefined;
    let visualScore: number | undefined;

    // Capture screenshot if website is reachable
    if (websiteUrl && isWebsiteReachable) {
      try {
        const screenshotResult = await this.screenshotAdapter.screenshot(websiteUrl, lead.name);
        screenshotPath = screenshotResult.path;
        visualScore = screenshotResult.visualScore;
      } catch (e) {
        console.error(`Screenshot failed for ${lead.name}:`, e);
      }
    }

    // Clean up browsers
    await this.socialMedia.close();

    return {
      ...lead,
      websiteUrl,
      hasWebsite,
      isWebsiteReachable,
      websiteResponseTimeMs,
      enrichedAt: new Date(),
      socialLinks: socialLinks || undefined,
      email: email || undefined,
      screenshotPath,
      screenshotAt: screenshotPath ? new Date() : undefined,
      visualScore,
    };
  }

  async close(): Promise<void> {
    await this.socialMedia.close();
  }
}