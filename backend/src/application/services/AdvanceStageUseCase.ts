import { LeadRepository } from '../../domain/repositories/LeadRepository';
import { LeadStage, STAGE_ORDER } from '../../domain/value-objects/LeadStage';

export class AdvanceStageUseCase {
  constructor(private readonly leadRepository: LeadRepository) {}

  async execute(leadId: number, targetStage?: LeadStage): Promise<{ stage: string }> {
    const lead = await this.leadRepository.findById(leadId);
    if (!lead) throw new Error(`Lead ${leadId} not found`);

    const newStage = targetStage ?? this.nextStage(lead.stage);
    if (!newStage) throw new Error(`Cannot advance from ${lead.stage}`);

    lead.stage = newStage;
    await this.leadRepository.update(lead);

    return { stage: newStage };
  }

  private nextStage(current: LeadStage): LeadStage | null {
    const idx = STAGE_ORDER.indexOf(current);
    if (idx < 0 || idx >= STAGE_ORDER.length - 1) return null;
    // Skip LOST — only WON is the natural next
    const next = STAGE_ORDER[idx + 1];
    return next === LeadStage.LOST ? null : next;
  }
}
