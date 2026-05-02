import { ContactLog } from '../entities/ContactLog';

export interface ContactLogRepository {
  findByLeadId(leadId: number): Promise<ContactLog[]>;
  save(log: Omit<ContactLog, 'id'>): Promise<ContactLog>;
  delete(id: number): Promise<boolean>;
}
