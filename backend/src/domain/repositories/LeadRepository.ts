import { Lead } from '../entities/Lead';

export interface LeadFilters {
  type?: string;
  region?: string;
  stage?: string;
  hasWebsite?: boolean;
  tags?: string[];
  reminderDue?: boolean;
  ratingMin?: number;
  reviewCountMin?: number;
}

export interface LeadRepository {
  findAll(filters?: LeadFilters): Promise<Lead[]>;
  findById(id: number): Promise<Lead | undefined>;
  findUnenriched(): Promise<Lead[]>;
  findByReminderDue(): Promise<Lead[]>;
  findWithWebsite(): Promise<Lead[]>;
  findWithoutAIAnalysis(): Promise<Lead[]>;
  save(lead: Omit<Lead, 'id' | 'createdAt'>): Promise<Lead>;
  saveAll(leads: Omit<Lead, 'id' | 'createdAt'>[]): Promise<Lead[]>;
  update(lead: Lead): Promise<Lead>;
  updateStage(id: number, stage: string): Promise<Lead>;
  updateScreenshot(id: number, screenshotPath: string, visualScore: number): Promise<Lead>;
  updateAIAnalysis(id: number, analysis: any, webScore: number, socialScore: number): Promise<Lead>;
  addTag(id: number, tag: string): Promise<Lead>;
  removeTag(id: number, tag: string): Promise<Lead>;
  addNote(id: number, content: string): Promise<Lead>;
  setReminder(id: number, date: Date): Promise<Lead>;
  delete(id: number): Promise<boolean>;
}
