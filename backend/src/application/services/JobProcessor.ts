import { Job } from '../../domain/entities/Job';
import { JobType } from '../../domain/entities/Job';

export interface JobProcessor {
  process(job: Job): Promise<Record<string, unknown>>;
  estimate(itemCount: number): number; // Estimated minutes
}

export interface JobProcessorFactory {
  getProcessor(type: JobType): JobProcessor;
}

export function getJobProcessorName(type: JobType): string {
  const names: Record<JobType, string> = {
    enrich: 'Enriquecimiento de leads',
    score: 'Scoring de leads',
    search: 'Búsqueda en Google Maps',
    screenshot: 'Captura de pantallas',
  };
  return names[type] || type;
}