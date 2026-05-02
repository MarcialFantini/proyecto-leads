import { LeadRepository } from '../../domain/repositories/LeadRepository';
import { LeadScoreRepository } from '../../domain/repositories/LeadScoreRepository';
import { ListLeadsQuery } from '../ports/in/ListLeadsQuery';
import { LeadDTO } from '../ports/out/LeadDTO';
import { LeadMapper } from '../mappers/LeadMapper';
import { LeadScoreMapper } from '../mappers/LeadScoreMapper';

export class ListLeadsUseCase {
  constructor(
    private readonly leadRepository: LeadRepository,
    private readonly scoreRepository?: LeadScoreRepository
  ) {}

  async execute(query: ListLeadsQuery): Promise<LeadDTO[]> {
    const leads = await this.leadRepository.findAll({
      type: query.type,
      region: query.region,
    });

    const dtos = LeadMapper.toDTOList(leads);

    if (this.scoreRepository) {
      for (let i = 0; i < leads.length; i++) {
        const scores = await this.scoreRepository.findByLeadId(leads[i].id);
        if (scores.length > 0) {
          dtos[i].scores = scores.map(LeadScoreMapper.toDTO);
        }
      }
    }

    return dtos;
  }
}
