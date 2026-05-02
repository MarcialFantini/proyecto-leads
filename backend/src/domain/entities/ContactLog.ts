export type ContactType = 'call' | 'email' | 'whatsapp' | 'visit' | 'note';

export interface ContactLog {
  id?: number;
  leadId: number;
  type: ContactType;
  notes: string;
  outcome?: string;
  contactedAt: Date;
}
