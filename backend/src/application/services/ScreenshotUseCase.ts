import { LeadRepository } from '../../domain/repositories/LeadRepository';
import { Lead } from '../../domain/entities/Lead';
import { WebScreenshotAdapter, ScreenshotResult } from '../../infrastructure/enrichment/WebScreenshotAdapter';

export interface ScreenshotCommand {
  leadId: number;
}

export interface ScreenshotDTO {
  id: number;
  screenshotPath: string;
  screenshotAt: string;
  visualScore: number;
  loadedAt: number;
  hasCTA: boolean;
  hasForm: boolean;
  hasPricing: boolean;
}

export class CaptureScreenshotUseCase {
  constructor(
    private leadRepository: LeadRepository,
    private screenshotAdapter: WebScreenshotAdapter
  ) {}

  async execute(command: ScreenshotCommand): Promise<ScreenshotDTO> {
    const lead = await this.leadRepository.findById(command.leadId);
    if (!lead) {
      throw new Error(`Lead ${command.leadId} not found`);
    }

    if (!lead.websiteUrl) {
      throw new Error(`Lead ${command.leadId} has no website`);
    }

    const result = await this.screenshotAdapter.screenshot(lead.websiteUrl, lead.name);

    // Update lead with screenshot data
    const updatedLead = await this.updateLeadScreenshot(
      command.leadId,
      result.path,
      result.visualScore
    );

    return {
      id: updatedLead.id,
      screenshotPath: result.path,
      screenshotAt: new Date().toISOString(),
      visualScore: result.visualScore,
      loadedAt: result.loadedAt,
      hasCTA: result.hasCTA,
      hasForm: result.hasForm,
      hasPricing: result.hasPricing,
    };
  }

  private async updateLeadScreenshot(
    id: number,
    screenshotPath: string,
    visualScore: number
  ): Promise<Lead> {
    const lead = await this.leadRepository.findById(id);
    if (!lead) throw new Error(`Lead ${id} not found`);

    return this.leadRepository.updateScreenshot(id, screenshotPath, visualScore);
  }
}

export class BatchScreenshotUseCase {
  constructor(
    private leadRepository: LeadRepository,
    private screenshotAdapter: WebScreenshotAdapter
  ) {}

  async execute(leadIds?: number[]): Promise<ScreenshotDTO[]> {
    const leads = leadIds
      ? await Promise.all(leadIds.map((id) => this.leadRepository.findById(id)))
      : await this.leadRepository.findAll();

    const results: ScreenshotDTO[] = [];
    const leadsWithWeb = leads.filter((l) => l && l.websiteUrl);

    for (const lead of leadsWithWeb) {
      if (!lead) continue;

      try {
        const result = await this.screenshotAdapter.screenshot(lead.websiteUrl!, lead.name);
        await this.leadRepository.updateScreenshot(lead.id, result.path, result.visualScore);

        results.push({
          id: lead.id,
          screenshotPath: result.path,
          screenshotAt: new Date().toISOString(),
          visualScore: result.visualScore,
          loadedAt: result.loadedAt,
          hasCTA: result.hasCTA,
          hasForm: result.hasForm,
          hasPricing: result.hasPricing,
        });

        // Minimal delay — pages load fast now
        await new Promise((r) => setTimeout(r, 500));
      } catch (e) {
        console.error(`Screenshot failed for lead ${lead.id}:`, e);
      }
    }

    return results;
  }
}