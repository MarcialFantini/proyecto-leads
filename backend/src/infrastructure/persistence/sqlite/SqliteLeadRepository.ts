import { Lead } from '../../../domain/entities/Lead';
import { LeadRepository, LeadFilters } from '../../../domain/repositories/LeadRepository';
import { LeadStage } from '../../../domain/value-objects/LeadStage';
import { getDb } from './db';

export class SqliteLeadRepository implements LeadRepository {
  async findAll(filters?: LeadFilters): Promise<Lead[]> {
    const db = await getDb();

    let sql = 'SELECT * FROM leads WHERE 1=1';
    const params: (string | number | undefined)[] = [];

    if (filters?.type) {
      sql += ' AND type = ?';
      params.push(filters.type);
    }
    if (filters?.region) {
      sql += ' AND region = ?';
      params.push(filters.region);
    }
    if (filters?.stage) {
      sql += ' AND stage = ?';
      params.push(filters.stage);
    }
    if (filters?.hasWebsite !== undefined) {
      sql += ' AND has_website = ?';
      params.push(filters.hasWebsite ? 1 : 0);
    }
    if (filters?.tags && filters.tags.length > 0) {
      // Filter by any of the tags
      const tagsJson = JSON.stringify(filters.tags);
      sql += ' AND EXISTS (SELECT 1 FROM json_each(tags) WHERE json_each.value IN (' + filters.tags.map(() => '?').join(',') + '))';
      params.push(...filters.tags);
    }
    if (filters?.reminderDue) {
      sql += ' AND reminder_at IS NOT NULL AND reminder_at <= datetime("now")';
    }
    if (filters?.ratingMin !== undefined) {
      sql += ' AND rating >= ?';
      params.push(filters.ratingMin);
    }
    if (filters?.reviewCountMin !== undefined) {
      sql += ' AND review_count >= ?';
      params.push(filters.reviewCountMin);
    }

    sql += ' ORDER BY created_at DESC';

    const rows = await db.all(sql, params);
    return rows.map(this.mapRowToLead);
  }

  async findById(id: number): Promise<Lead | undefined> {
    const db = await getDb();
    const row = await db.get('SELECT * FROM leads WHERE id = ?', id);
    return row ? this.mapRowToLead(row) : undefined;
  }

async findUnenriched(): Promise<Lead[]> {
    const db = await getDb();
    const rows = await db.all('SELECT * FROM leads WHERE enriched_at IS NULL');
    return rows.map(this.mapRowToLead);
  }

  async findByReminderDue(): Promise<Lead[]> {
    const db = await getDb();
    const rows = await db.all(
      'SELECT * FROM leads WHERE reminder_at IS NOT NULL AND reminder_at <= datetime("now") ORDER BY reminder_at ASC'
    );
    return rows.map(this.mapRowToLead);
  }

  async findWithWebsite(): Promise<Lead[]> {
    const db = await getDb();
    const rows = await db.all(
      'SELECT * FROM leads WHERE has_website = 1 AND website_url IS NOT NULL'
    );
    return rows.map(this.mapRowToLead);
  }

  async findWithoutAIAnalysis(): Promise<Lead[]> {
    const db = await getDb();
    const rows = await db.all(
      'SELECT * FROM leads WHERE ai_web_score IS NULL AND has_website = 1 AND website_url IS NOT NULL'
    );
    return rows.map(this.mapRowToLead);
  }

  async updateAIAnalysis(
    id: number,
    analysis: any,
    webScore: number,
    socialScore: number
  ): Promise<Lead> {
    const db = await getDb();
    await db.run(
      'UPDATE leads SET ai_analysis = ?, ai_web_score = ?, ai_social_score = ? WHERE id = ?',
      JSON.stringify(analysis),
      webScore,
      socialScore,
      id
    );
    const updated = await this.findById(id);
    if (!updated) throw new Error('Failed to update AI analysis');
    return updated;
  }

  async updateScreenshot(id: number, screenshotPath: string, visualScore: number): Promise<Lead> {
    const db = await getDb();
    await db.run(
      'UPDATE leads SET screenshot_path = ?, screenshot_at = ?, visual_score = ? WHERE id = ?',
      screenshotPath,
      new Date().toISOString(),
      visualScore,
      id
    );
    const updated = await this.findById(id);
    if (!updated) throw new Error('Failed to update screenshot');
    return updated;
  }

async save(lead: Omit<Lead, 'id' | 'createdAt'>): Promise<Lead> {
    const db = await getDb();
    const tagsJson = JSON.stringify(lead.tags || []);
    const notesJson = JSON.stringify(lead.notes || []);
    const socialJson = JSON.stringify(lead.socialLinks || {});
    const result = await db.run(
      `INSERT INTO leads (name, address, phone, rating, type, region, maps_url, website_url, has_website, is_website_reachable, review_count, photos_count, website_response_time_ms, enriched_at, stage, tags, notes, reminder_at, social_links, email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      lead.name,
      lead.address,
      lead.phone ?? null,
      lead.rating ?? null,
      lead.type,
      lead.region ?? null,
      lead.mapsUrl,
      lead.websiteUrl ?? null,
      lead.hasWebsite ? 1 : 0,
      lead.isWebsiteReachable ? 1 : 0,
      lead.reviewCount ?? null,
      lead.photosCount ?? null,
      lead.websiteResponseTimeMs ?? null,
      lead.enrichedAt?.toISOString() ?? null,
      lead.stage ?? LeadStage.COLD,
      tagsJson,
      notesJson,
      lead.reminderAt?.toISOString() ?? null,
      socialJson,
      lead.email ?? null
    );

const inserted = await this.findById(result.lastID!);
    if (!inserted) throw new Error('Failed to insert lead');
    return inserted;
  }

  async saveAll(leads: Omit<Lead, 'id' | 'createdAt'>[]): Promise<Lead[]> {
    const saved: Lead[] = [];
    for (const lead of leads) {
      saved.push(await this.save(lead));
    }
    return saved;
  }

  async update(lead: Lead): Promise<Lead> {
    const db = await getDb();
    const tagsJson = JSON.stringify(lead.tags || []);
    const notesJson = JSON.stringify(lead.notes || []);
    const socialJson = JSON.stringify(lead.socialLinks || {});
    await db.run(
      `UPDATE leads SET
        name = ?, address = ?, phone = ?, rating = ?, type = ?, region = ?,
        maps_url = ?, website_url = ?, has_website = ?, is_website_reachable = ?,
        review_count = ?, photos_count = ?, website_response_time_ms = ?, enriched_at = ?,
        stage = ?, tags = ?, notes = ?, reminder_at = ?, social_links = ?, email = ?
       WHERE id = ?`,
      lead.name,
      lead.address,
      lead.phone ?? null,
      lead.rating ?? null,
      lead.type,
      lead.region ?? null,
      lead.mapsUrl,
      lead.websiteUrl ?? null,
      lead.hasWebsite ? 1 : 0,
      lead.isWebsiteReachable ? 1 : 0,
      lead.reviewCount ?? null,
      lead.photosCount ?? null,
      lead.websiteResponseTimeMs ?? null,
      lead.enrichedAt?.toISOString() ?? null,
      lead.stage,
      tagsJson,
      notesJson,
      lead.reminderAt?.toISOString() ?? null,
      socialJson,
      lead.email ?? null,
      lead.id
    );

    const updated = await this.findById(lead.id);
    if (!updated) throw new Error('Failed to update lead');
    return updated;
  }

  async updateStage(id: number, stage: string): Promise<Lead> {
    const db = await getDb();
    await db.run('UPDATE leads SET stage = ? WHERE id = ?', stage, id);
    const updated = await this.findById(id);
    if (!updated) throw new Error('Failed to update stage');
    return updated;
  }

  async addTag(id: number, tag: string): Promise<Lead> {
    const lead = await this.findById(id);
    if (!lead) throw new Error('Lead not found');
    const tags = [...lead.tags, tag];
    const db = await getDb();
    await db.run('UPDATE leads SET tags = ? WHERE id = ?', JSON.stringify(tags), id);
    return (await this.findById(id))!;
  }

  async removeTag(id: number, tag: string): Promise<Lead> {
    const lead = await this.findById(id);
    if (!lead) throw new Error('Lead not found');
    const tags = lead.tags.filter(t => t !== tag);
    const db = await getDb();
    await db.run('UPDATE leads SET tags = ? WHERE id = ?', JSON.stringify(tags), id);
    return (await this.findById(id))!;
  }

  async addNote(id: number, content: string): Promise<Lead> {
    const lead = await this.findById(id);
    if (!lead) throw new Error('Lead not found');
    const newNote = { content, createdAt: new Date() };
    const notes = [...lead.notes, newNote];
    const db = await getDb();
    await db.run('UPDATE leads SET notes = ? WHERE id = ?', JSON.stringify(notes), id);
    return (await this.findById(id))!;
  }

  async setReminder(id: number, date: Date): Promise<Lead> {
    const db = await getDb();
    await db.run('UPDATE leads SET reminder_at = ? WHERE id = ?', date.toISOString(), id);
    const updated = await this.findById(id);
    if (!updated) throw new Error('Failed to set reminder');
    return updated;
  }

  async delete(id: number): Promise<boolean> {
    const db = await getDb();
    const result = await db.run('DELETE FROM leads WHERE id = ?', id);
    return (result.changes ?? 0) > 0;
  }

  private mapRowToLead(row: any): Lead {
    const tags = row.tags ? JSON.parse(row.tags) : [];
    const notes = row.notes ? JSON.parse(row.notes) : [];
    const socialLinks = row.social_links ? JSON.parse(row.social_links) : {};
    const aiAnalysis = row.ai_analysis ? JSON.parse(row.ai_analysis) : undefined;
    return {
      id: row.id,
      name: row.name,
      address: row.address,
      phone: row.phone ?? undefined,
      rating: row.rating ?? undefined,
      type: row.type,
      region: row.region ?? undefined,
      mapsUrl: row.maps_url,
      websiteUrl: row.website_url ?? undefined,
      hasWebsite: !!row.has_website,
      isWebsiteReachable: !!row.is_website_reachable,
      reviewCount: row.review_count ?? undefined,
      photosCount: row.photos_count ?? undefined,
      websiteResponseTimeMs: row.website_response_time_ms ?? undefined,
      enrichedAt: row.enriched_at ? new Date(row.enriched_at) : undefined,
      stage: (row.stage as LeadStage) ?? LeadStage.COLD,
      tags,
      notes,
      reminderAt: row.reminder_at ? new Date(row.reminder_at) : undefined,
      socialLinks: Object.keys(socialLinks).length > 0 ? socialLinks : undefined,
      email: row.email ?? undefined,
      screenshotPath: row.screenshot_path ?? undefined,
      screenshotAt: row.screenshot_at ? new Date(row.screenshot_at) : undefined,
      visualScore: row.visual_score ?? undefined,
      aiAnalysis: aiAnalysis ? { ...aiAnalysis, analyzedAt: new Date(aiAnalysis.analyzedAt) } : undefined,
      aiWebScore: row.ai_web_score ?? undefined,
      aiSocialScore: row.ai_social_score ?? undefined,
      createdAt: new Date(row.created_at),
    };
  }
}
