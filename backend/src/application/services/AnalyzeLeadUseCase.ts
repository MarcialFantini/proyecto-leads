import { LeadRepository } from '../../domain/repositories/LeadRepository';
import { LeadAnalysisService } from '../../domain/services/LeadAnalysisService';
import { AnalysisRepository } from '../../domain/repositories/AnalysisRepository';
import { LeadStage, STAGE_ORDER } from '../../domain/value-objects/LeadStage';

export class AnalyzeLeadUseCase {
  constructor(
    private readonly leadRepository: LeadRepository,
    private readonly analysisService: LeadAnalysisService,
    private readonly analysisRepository: AnalysisRepository
  ) {}

  async execute(leadId: number): Promise<{ summary: string; strengths: string[]; weaknesses: string[]; recommendation: string }> {
    const lead = await this.leadRepository.findById(leadId);
    if (!lead) throw new Error(`Lead ${leadId} not found`);

    const analysisData = await this.analysisService.analyze(lead);

    await this.analysisRepository.deleteByLeadId(leadId);

    const analysis = await this.analysisRepository.save({
      ...analysisData,
      leadId,
    });

    if (STAGE_ORDER.indexOf(lead.stage) < STAGE_ORDER.indexOf(LeadStage.ANALYZED)) {
      lead.stage = LeadStage.ANALYZED;
      await this.leadRepository.update(lead);
    }

    return {
      summary: analysis.summary,
      strengths: analysis.strengths,
      weaknesses: analysis.weaknesses,
      recommendation: analysis.recommendation,
    };
  }
}
