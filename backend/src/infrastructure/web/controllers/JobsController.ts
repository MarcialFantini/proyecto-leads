import { Router, Request, Response } from 'express';
import { z } from 'zod';
import {
  CreateJobUseCase,
  ListJobsUseCase,
  GetJobUseCase,
  CancelJobUseCase,
  CreateJobCommand,
} from '../../../application/services/JobUseCases';
import { RunJobUseCase } from '../../../application/services/RunJobUseCase';
import { JobRepository } from '../../../domain/repositories/JobRepository';

export function createJobsRouter(
  createJobUseCase: CreateJobUseCase,
  listJobsUseCase: ListJobsUseCase,
  getJobUseCase: GetJobUseCase,
  cancelJobUseCase: CancelJobUseCase,
  runJobUseCase: RunJobUseCase,
  jobRepository: JobRepository
): Router {
  const router = Router();

  const createJobSchema = z.object({
    type: z.enum(['enrich', 'score', 'search', 'screenshot']),
    config: z.record(z.unknown()).optional(),
  });

  // POST /api/jobs - Create a new job
  router.post('/', async (req: Request, res: Response) => {
    try {
      const input = createJobSchema.parse(req.body);
      const job = await createJobUseCase.execute(input);
      
      // Immediately start the job in background
      runJobInBackground(job.id, runJobUseCase, jobRepository).catch(console.error);
      
      res.status(201).json(job);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // GET /api/jobs - List all jobs
  router.get('/', async (req: Request, res: Response) => {
    try {
      const { status, type, limit } = req.query;
      const jobs = await listJobsUseCase.execute({
        status: status as string,
        type: type as string,
        limit: limit ? parseInt(limit as string) : undefined,
      });
      res.json(jobs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET /api/jobs/:id - Get job status
  router.get('/:id', async (req: Request, res: Response) => {
    try {
      const job = await getJobUseCase.execute(req.params.id);
      if (!job) {
        res.status(404).json({ error: 'Job not found' });
        return;
      }
      res.json(job);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // DELETE /api/jobs/:id - Cancel job
  router.delete('/:id', async (req: Request, res: Response) => {
    try {
      const job = await cancelJobUseCase.execute(req.params.id);
      if (!job) {
        res.status(404).json({ error: 'Job not found' });
        return;
      }
      res.json(job);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/jobs/:id/run - Manually run a job
  router.post('/:id/run', async (req: Request, res: Response) => {
    try {
      await runJobUseCase.execute(req.params.id);
      const job = await getJobUseCase.execute(req.params.id);
      res.json(job);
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
    console.error(`Job ${jobId} failed:`, error.message);
    await jobRepository.updateStatus(jobId, 'failed', error.message);
  }
}