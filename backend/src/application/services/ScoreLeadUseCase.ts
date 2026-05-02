import { LeadRepository } from '../../domain/repositories/LeadRepository';
import { LeadScoreRepository } from '../../domain/repositories/LeadScoreRepository';
import { ScoringStrategy } from '../../domain/services/ScoringStrategy';
import { RecalculateScoresCommand } from '../ports/in/RecalculateScoresCommand';
import { LeadDTO } from '../ports/out/LeadDTO';
import { LeadScoreDTO } from '../ports/out/LeadScoreDTO';
import { LeadMapper } from '../mappers/LeadMapper';
import { LeadScoreMapper } from '../mappers/LeadScoreMapper';

export class ScoreLeadUseCase {
  constructor(
    private readonly leadRepository: LeadRepository,
    private readonly scoreRepository: LeadScoreRepository,
    private readonly strategies: ScoringStrategy[]
  ) {}

  async execute(command: RecalculateScoresCommand): Promise<LeadDTO[]> {
    const leads = command.leadId
      ? [await this.leadRepository.findById(command.leadId)].filter(Boolean) as Awaited<ReturnType<LeadRepository['findById']>>[]
      : await this.leadRepository.findAll();

    const strategies = command.strategy
      ? this.strategies.filter((s) => s.name === command.strategy)
      : this.strategies;

    const results: LeadDTO[] = [];

    for (const lead of leads) {
      if (!lead) continue;

      const scores = strategies.map((strategy) => strategy.calculate(lead));
      await this.scoreRepository.saveAll(scores);

      const dto = LeadMapper.toDTO(lead);
      const scoreDTOs = scores.map(LeadScoreMapper.toDTO);
      dto.scores = scoreDTOs;
      results.push(dto);
    }

    return results;
  }
}
