import { ContactLogRepository } from '../../domain/repositories/ContactLogRepository';
import { ContactLog, ContactType } from '../../domain/entities/ContactLog';

export interface AddContactLogCommand {
  leadId: number;
  type: ContactType;
  notes: string;
  outcome?: string;
}

export class AddContactLogUseCase {
  constructor(private readonly contactLogRepository: ContactLogRepository) {}

  async execute(command: AddContactLogCommand): Promise<ContactLog> {
    return this.contactLogRepository.save({
      leadId: command.leadId,
      type: command.type,
      notes: command.notes,
      outcome: command.outcome,
      contactedAt: new Date(),
    });
  }
}
