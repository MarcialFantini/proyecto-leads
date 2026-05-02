import { LeadScore } from '../../domain/entities/LeadScore';
import { LeadScoreDTO } from '../ports/out/LeadScoreDTO';

export class LeadScoreMapper {
  static toDTO(score: LeadScore): LeadScoreDTO {
    return {
      id: score.id!,
      leadId: score.leadId,
      strategy: score.strategy,
      score: score.score,
      details: score.details,
      createdAt: score.createdAt.toISOString(),
    };
  }

  static toDTOList(scores: LeadScore[]): LeadScoreDTO[] {
    return scores.map(this.toDTO);
  }
}
