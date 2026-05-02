import { LeadRepository } from '../../domain/repositories/LeadRepository';

export class DeleteLeadUseCase {
  constructor(private readonly leadRepository: LeadRepository) {}

  async execute(id: number): Promise<boolean> {
    return this.leadRepository.delete(id);
  }
}
