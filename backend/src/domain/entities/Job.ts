export type JobType = 'enrich' | 'score' | 'search' | 'screenshot';
export type JobStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface Job {
  id: string;
  type: JobType;
  status: JobStatus;
  total: number;
  processed: number;
  failed: number;
  progress: number;
  config: Record<string, unknown> | null;
  result: Record<string, unknown> | null;
  error: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function createJob(params: {
  id: string;
  type: JobType;
  config?: Record<string, unknown>;
}): Job {
  return {
    id: params.id,
    type: params.type,
    status: 'pending',
    total: 0,
    processed: 0,
    failed: 0,
    progress: 0,
    config: params.config ?? null,
    result: null,
    error: null,
    startedAt: null,
    completedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}