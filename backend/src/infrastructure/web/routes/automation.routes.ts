import { Router, Request, Response } from 'express';
import { JobRepository } from '../../../domain/repositories/JobRepository';
import { RunJobUseCase } from '../../../application/services/RunJobUseCase';
import { createJob } from '../../../domain/entities/Job';

export interface AutomationConfig {
  enrichEnabled: boolean;
  scoreEnabled: boolean;
  screenshotEnabled: boolean;
  scheduleEnrich: string; // cron expression
  scheduleScore: string;
  scheduleScreenshot: string;
}

const DEFAULT_CONFIG: AutomationConfig = {
  enrichEnabled: false,
  scoreEnabled: false,
  screenshotEnabled: false,
  scheduleEnrich: '0 2 * * *', // 2 AM daily
  scheduleScore: '0 3 * * *', // 3 AM daily
  scheduleScreenshot: '0 4 * * *', // 4 AM daily
};

let automationConfig: AutomationConfig = { ...DEFAULT_CONFIG };

export function createAutomationRouter(
  jobRepository: JobRepository,
  runJobUseCase: RunJobUseCase
): Router {
  const router = Router();

  // GET /api/automation/config - Get automation config
  router.get('/config', async (_req: Request, res: Response) => {
    res.json(automationConfig);
  });

  // PUT /api/automation/config - Update automation config
  router.put('/config', async (req: Request, res: Response) => {
    try {
      automationConfig = { ...automationConfig, ...req.body };
      res.json(automationConfig);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // POST /api/automation/enrich - Run enrichment job immediately
  router.post('/enrich', async (req: Request, res: Response) => {
    try {
      const { leadIds, batchSize = 50 } = req.query;
      const config: Record<string, unknown> = {};
      
      if (leadIds) {
        config.leadIds = (leadIds as string).split(',').map(Number);
      }
      config.batchSize = batchSize;
      config.delayMs = 500;

      const jobId = `enrich-${Date.now()}`;
      const job = createJob({ id: jobId, type: 'enrich', config });
      await jobRepository.save(job);

      // Start in background
      runJobInBackground(job.id, runJobUseCase, jobRepository).catch(console.error);

      res.json({ jobId: job.id, message: 'Enrichment job started' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/automation/score - Run scoring job immediately
  router.post('/score', async (req: Request, res: Response) => {
    try {
      const { leadIds, strategy } = req.query;
      const config: Record<string, unknown> = {};
      
      if (leadIds) {
        config.leadIds = (leadIds as string).split(',').map(Number);
      }
      if (strategy) {
        config.strategy = strategy;
      }

      const jobId = `score-${Date.now()}`;
      const job = createJob({ id: jobId, type: 'score', config });
      await jobRepository.save(job);

      runJobInBackground(job.id, runJobUseCase, jobRepository).catch(console.error);

      res.json({ jobId: job.id, message: 'Scoring job started' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/automation/screenshot - Run screenshot job immediately
  router.post('/screenshot', async (req: Request, res: Response) => {
    try {
      const { leadIds } = req.query;
      const config: Record<string, unknown> = {};
      
      if (leadIds) {
        config.leadIds = (leadIds as string).split(',').map(Number);
      }

      const jobId = `screenshot-${Date.now()}`;
      const job = createJob({ id: jobId, type: 'screenshot', config });
      await jobRepository.save(job);

      runJobInBackground(job.id, runJobUseCase, jobRepository).catch(console.error);

      res.json({ jobId: job.id, message: 'Screenshot job started' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/automation/run-all - Run all enabled automation jobs
  router.post('/run-all', async (_req: Request, res: Response) => {
    const results: { type: string; jobId: string; status: string }[] = [];

    if (automationConfig.enrichEnabled) {
      const jobId = `enrich-auto-${Date.now()}`;
      const job = createJob({ id: jobId, type: 'enrich' });
      await jobRepository.save(job);
      results.push({ type: 'enrich', jobId: job.id, status: 'started' });
      runJobInBackground(job.id, runJobUseCase, jobRepository).catch(console.error);
    }

    if (automationConfig.scoreEnabled) {
      const jobId = `score-auto-${Date.now()}`;
      const job = createJob({ id: jobId, type: 'score' });
      await jobRepository.save(job);
      results.push({ type: 'score', jobId: job.id, status: 'started' });
      runJobInBackground(job.id, runJobUseCase, jobRepository).catch(console.error);
    }

    if (automationConfig.screenshotEnabled) {
      const jobId = `screenshot-auto-${Date.now()}`;
      const job = createJob({ id: jobId, type: 'screenshot' });
      await jobRepository.save(job);
      results.push({ type: 'screenshot', jobId: job.id, status: 'started' });
      runJobInBackground(job.id, runJobUseCase, jobRepository).catch(console.error);
    }

    res.json({ automation: automationConfig, jobs: results });
  });

  // GET /api/automation/status - Get automation system status
  router.get('/status', async (_req: Request, res: Response) => {
    try {
      const activeJobs = await jobRepository.findActive();
      res.json({
        config: automationConfig,
        activeJobs: activeJobs.length,
        enrichEnabled: automationConfig.enrichEnabled,
        scoreEnabled: automationConfig.scoreEnabled,
        screenshotEnabled: automationConfig.screenshotEnabled,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
}

async function runJobInBackground(
  jobId: string,
  runJobUseCase: RunJobUseCase,
  jobRepository: JobRepository
): Promise<void> {
  try {
    await runJobUseCase.execute(jobId);
  } catch (error: any) {
    console.error(`Automation job ${jobId} failed:`, error.message);
    await jobRepository.updateStatus(jobId, 'failed', error.message);
  }
}

export function getAutomationConfig(): AutomationConfig {
  return automationConfig;
}

export function setAutomationConfig(config: Partial<AutomationConfig>): void {
  automationConfig = { ...automationConfig, ...config };
}