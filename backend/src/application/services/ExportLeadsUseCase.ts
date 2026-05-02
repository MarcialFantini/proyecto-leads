import { LeadRepository } from '../../domain/repositories/LeadRepository';
import { Lead } from '../../domain/entities/Lead';

export class ExportLeadsUseCase {
  constructor(private readonly leadRepository: LeadRepository) {}

  async execute(filters?: { type?: string; region?: string; stage?: string }): Promise<string> {
    const leads = await this.leadRepository.findAll(filters);

    const headers = ['ID', 'Nombre', 'Dirección', 'Teléfono', 'Rating', 'Tipo', 'Región', 'Website', 'Stage', 'Score Compuesto', 'Reviews', 'Creado'];
    const rows = leads.map((lead: Lead) => [
      lead.id,
      this.escapeCsv(lead.name),
      this.escapeCsv(lead.address),
      this.escapeCsv(lead.phone ?? ''),
      lead.rating?.toString() ?? '',
      this.escapeCsv(lead.type),
      this.escapeCsv(lead.region ?? ''),
      this.escapeCsv(lead.websiteUrl ?? ''),
      lead.stage,
      '',
      lead.reviewCount?.toString() ?? '',
      lead.createdAt.toISOString(),
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }

  private escapeCsv(value: string): string {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }
}
