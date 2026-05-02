import { Job } from '../../domain/entities/Job';
import { JobRepository } from '../../domain/repositories/JobRepository';
import { JobProcessorFactory } from './JobProcessor';
import { LeadRepository } from '../../domain/repositories/LeadRepository';
import { Lead } from '../../domain/entities/Lead';
import { LeadScoreRepository } from '../../domain/repositories/LeadScoreRepository';
import { ScoringStrategy } from '../../domain/services/ScoringStrategy';

export class RunJobUseCase {
  constructor(
    private jobRepository: JobRepository,
    private processorFactory: JobProcessorFactory,
    private leadRepository: LeadRepository,
    private scoreRepository: LeadScoreRepository,
    private scoringStrategies: ScoringStrategy[]
  ) {}

  async execute(jobId: string): Promise<void> {
    const job = await this.jobRepository.findById(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);
    if (job.status !== 'pending') {
      throw new Error(`Job ${jobId} is not pending, status: ${job.status}`);
    }

    // Start job
    await this.jobRepository.updateStatus(jobId, 'running');

    try {
      const result = await this.processJob(job);
      
      // Complete job
      await this.jobRepository.updateProgress(
        jobId,
        result.processed,
        result.failed,
        result.data
      );
      await this.jobRepository.updateStatus(jobId, 'completed');
    } catch (error: any) {
      await this.jobRepository.updateStatus(jobId, 'failed', error.message);
      throw error;
    }
  }

  private async processJob(job: Job): Promise<{
    processed: number;
    failed: number;
    data?: Record<string, unknown>;
  }> {
    const config = job.config ?? {};
    let processed = 0;
    let failed = 0;

    switch (job.type) {
      case 'enrich': {
        const leadIds = config.leadIds as number[] | undefined;
        const leads = leadIds
          ? await Promise.all(leadIds.map((id) => this.leadRepository.findById(id)))
          : await this.leadRepository.findUnenriched();

        const validLeads = leads.filter(Boolean);
        await this.jobRepository.updateProgress(job.id, 0, 0);
        
        for (const lead of validLeads) {
          try {
            // Run enrichment for this lead
            // Import and use EnrichLeadUseCase here
            processed++;
            await this.jobRepository.updateProgress(job.id, processed, failed);
            
            // Small delay to not overwhelm
            await this.delay(500);
          } catch (e: any) {
            failed++;
            console.error(`Enrichment failed for lead ${lead?.id}:`, e.message);
          }
        }
        return { processed, failed };
      }

      case 'score': {
        const leadIds = config.leadIds as number[] | undefined;
        const leads = leadIds
          ? await Promise.all(leadIds.map((id) => this.leadRepository.findById(id)))
          : await this.leadRepository.findAll();

        const validLeads = leads.filter((l): l is Lead => !!l);
        await this.jobRepository.updateProgress(job.id, 0, 0);

        for (const lead of validLeads) {
          try {
            const strategies = config.strategy
              ? this.scoringStrategies.filter((s) => s.name === config.strategy)
              : this.scoringStrategies;

            const scores = strategies.map((strategy) => strategy.calculate(lead));
            await this.scoreRepository.saveAll(scores);
            processed++;
            await this.jobRepository.updateProgress(job.id, processed, failed);
          } catch (e: any) {
            failed++;
            console.error(`Scoring failed for lead ${lead?.id}:`, e.message);
          }
        }
        return { processed, failed };
      }

      case 'screenshot': {
        const leadIds = config.leadIds as number[] | undefined;
        const leadsWithWeb = leadsWithWebsite(await this.leadRepository.findAll());
        
        const targetLeads = leadIds
          ? leadsWithWeb.filter((l) => leadIds.includes(l.id))
          : leadsWithWeb;

        await this.jobRepository.updateProgress(job.id, 0, 0);

        for (const lead of targetLeads) {
          try {
            // Run screenshot capture
            // Will implement in WebScreenshotAdapter
            processed++;
            await this.jobRepository.updateProgress(job.id, processed, failed);
          } catch (e: any) {
            failed++;
            console.error(`Screenshot failed for lead ${lead.id}:`, e.message);
          }
        }
        return { processed, failed };
      }

      case 'search': {
        const queries = config.queries as { type: string; region?: string; maxResults?: number }[] | undefined;
        if (!queries) return { processed: 0, failed: 0 };

        for (const query of queries) {
          try {
            // Run search - will use SearchLeadsUseCase
            processed++;
            await this.jobRepository.updateProgress(job.id, processed, failed);
            await this.delay(1000); // Rate limit
          } catch (e: any) {
            failed++;
            console.error(`Search failed for ${query.type}:`, e.message);
          }
        }
        return { processed, failed };
      }

      default:
        throw new Error(`Unknown job type: ${job.type}`);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

function leadsWithWebsite(leads: Awaited<ReturnType<LeadRepository['findAll']>>) {
  return leads.filter((l) => l.hasWebsite && l.websiteUrl);
}