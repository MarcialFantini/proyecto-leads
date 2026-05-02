import { Lead } from '../../domain/entities/Lead';
import { LeadDTO } from '../ports/out/LeadDTO';

export class LeadMapper {
  static toDTO(lead: Lead): LeadDTO {
    return {
      id: lead.id,
      name: lead.name,
      address: lead.address,
      phone: lead.phone,
      rating: lead.rating,
      type: lead.type,
      region: lead.region,
      mapsUrl: lead.mapsUrl,
      websiteUrl: lead.websiteUrl,
      hasWebsite: lead.hasWebsite,
      isWebsiteReachable: lead.isWebsiteReachable,
      reviewCount: lead.reviewCount,
      photosCount: lead.photosCount,
      websiteResponseTimeMs: lead.websiteResponseTimeMs,
      enrichedAt: lead.enrichedAt?.toISOString(),
      stage: lead.stage,
      tags: lead.tags,
      notes: lead.notes.map((n) => ({
        content: n.content,
        createdAt: n.createdAt instanceof Date ? n.createdAt.toISOString() : n.createdAt,
      })),
      reminderAt: lead.reminderAt?.toISOString(),
      socialLinks: lead.socialLinks,
      email: lead.email,
      createdAt: lead.createdAt.toISOString(),
    };
  }

  static toDTOList(leads: Lead[]): LeadDTO[] {
    return leads.map(this.toDTO);
  }
}
