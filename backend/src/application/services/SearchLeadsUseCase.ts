import { LeadRepository } from '../../domain/repositories/LeadRepository';
import { MapsSearchService } from '../../domain/services/MapsSearchService';
import { CreateSearchCommand } from '../ports/in/CreateSearchCommand';
import { LeadDTO } from '../ports/out/LeadDTO';
import { LeadMapper } from '../mappers/LeadMapper';

export class SearchLeadsUseCase {
  constructor(
    private readonly mapsService: MapsSearchService,
    private readonly leadRepository: LeadRepository
  ) {}

  async execute(command: CreateSearchCommand): Promise<LeadDTO[]> {
    const searchQuery = {
      type: command.type,
      region: command.region,
      maxResults: command.maxResults ?? 20,
    };

    const leads = await this.mapsService.search(searchQuery);

    const saved = await this.leadRepository.saveAll(
      leads.map((l) => ({
        name: l.name,
        address: l.address,
        phone: l.phone,
        rating: l.rating,
        type: l.type,
        region: l.region,
        mapsUrl: l.mapsUrl,
        websiteUrl: l.websiteUrl,
        hasWebsite: l.hasWebsite,
        isWebsiteReachable: l.isWebsiteReachable,
        reviewCount: l.reviewCount,
        photosCount: l.photosCount,
        websiteResponseTimeMs: l.websiteResponseTimeMs,
        enrichedAt: l.enrichedAt,
        stage: l.stage,
        tags: l.tags,
        notes: l.notes,
      }))
    );

    return LeadMapper.toDTOList(saved);
  }
}
