import { Job, JobStatus, JobType } from '../entities/Job';

export interface JobRepository {
  findById(id: string): Promise<Job | undefined>;
  findAll(status?: JobStatus, type?: JobType, limit?: number): Promise<Job[]>;
  findActive(): Promise<Job[]>;
  save(job: Job): Promise<Job>;
  updateStatus(id: string, status: JobStatus, error?: string): Promise<Job>;
  updateProgress(id: string, processed: number, failed: number, result?: Record<string, unknown>): Promise<Job>;
  delete(id: string): Promise<boolean>;
}