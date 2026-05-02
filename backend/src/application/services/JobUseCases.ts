import { Job, createJob, JobType } from '../../domain/entities/Job';
import { JobRepository } from '../../domain/repositories/JobRepository';
import { JobProcessorFactory, getJobProcessorName } from './JobProcessor';

export interface CreateJobCommand {
  type: JobType;
  config?: Record<string, unknown>;
}

export interface JobDTO {
  id: string;
  type: JobType;
  typeLabel: string;
  status: string;
  total: number;
  processed: number;
  failed: number;
  progress: number;
  config: Record<string, unknown> | null;
  result: Record<string, unknown> | null;
  error: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function jobToDTO(job: Job): JobDTO {
  return {
    id: job.id,
    type: job.type,
    typeLabel: getJobProcessorName(job.type),
    status: job.status,
    total: job.total,
    processed: job.processed,
    failed: job.failed,
    progress: job.progress,
    config: job.config,
    result: job.result,
    error: job.error ?? null,
    startedAt: job.startedAt?.toISOString() ?? null,
    completedAt: job.completedAt?.toISOString() ?? null,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}

export class CreateJobUseCase {
  constructor(
    private jobRepository: JobRepository,
    private processorFactory: JobProcessorFactory
  ) {}

  async execute(command: CreateJobCommand): Promise<JobDTO> {
    const id = `${command.type}-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const job = createJob({
      id,
      type: command.type,
      config: command.config,
    });

    // Determine total items based on job type
    if (command.type === 'enrich' || command.type === 'score' || command.type === 'screenshot') {
      // These process existing leads - will be counted when running
      job.total = (command.config?.leadIds as number[])?.length ?? 0;
    } else if (command.type === 'search') {
      job.total = (command.config?.queries as string[])?.length ?? 0;
    }

    await this.jobRepository.save(job);
    return jobToDTO(job);
  }
}

export class ListJobsUseCase {
  constructor(private jobRepository: JobRepository) {}

  async execute(options?: {
    status?: string;
    type?: string;
    limit?: number;
  }): Promise<JobDTO[]> {
    const jobs = await this.jobRepository.findAll(
      options?.status as any,
      options?.type as any,
      options?.limit ?? 50
    );
    return jobs.map(jobToDTO);
  }
}

export class GetJobUseCase {
  constructor(private jobRepository: JobRepository) {}

  async execute(id: string): Promise<JobDTO | null> {
    const job = await this.jobRepository.findById(id);
    return job ? jobToDTO(job) : null;
  }
}

export class CancelJobUseCase {
  constructor(private jobRepository: JobRepository) {}

  async execute(id: string): Promise<JobDTO | null> {
    const job = await this.jobRepository.findById(id);
    if (!job) return null;

    if (job.status === 'pending') {
      await this.jobRepository.updateStatus(id, 'failed', 'Cancelled by user');
      const updated = await this.jobRepository.findById(id);
      return updated ? jobToDTO(updated) : null;
    }

    return jobToDTO(job);
  }
}