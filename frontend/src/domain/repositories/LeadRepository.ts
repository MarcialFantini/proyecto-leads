import { Lead } from '../entities/Lead';

export interface LeadRepository {
  findAll(filters?: { type?: string; region?: string }): Promise<Lead[]>;
  delete(id: number): Promise<void>;
}
