import { LeadRepository } from '../../domain/repositories/LeadRepository';
import { LeadEnrichmentService } from '../../domain/services/LeadEnrichmentService';
import { EnrichLeadCommand } from '../ports/in/EnrichLeadCommand';
import { LeadDTO } from '../ports/out/LeadDTO';
import { LeadMapper } from '../mappers/LeadMapper';

export class EnrichLeadUseCase {
  constructor(
    private readonly leadRepository: LeadRepository,
    private readonly enrichmentService: LeadEnrichmentService
  ) {}

  async execute(command: EnrichLeadCommand): Promise<LeadDTO> {
    const lead = await this.leadRepository.findById(command.leadId);
    if (!lead) {
      throw new Error(`Lead ${command.leadId} no encontrado`);
    }

    const enriched = await this.enrichmentService.enrich(lead);
    const saved = await this.leadRepository.update(enriched);

    return LeadMapper.toDTO(saved);
  }

  async enrichAll(): Promise<number> {
    const leads = await this.leadRepository.findUnenriched();
    let count = 0;

    for (const lead of leads) {
      try {
        const enriched = await this.enrichmentService.enrich(lead);
        await this.leadRepository.update(enriched);
        count++;
      } catch {
        // Skip failed enrichments
      }
    }

    return count;
  }
}
