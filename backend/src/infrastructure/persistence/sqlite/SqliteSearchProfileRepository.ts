import { SearchProfile } from '../../../domain/entities/SearchProfile';
import { SearchProfileRepository } from '../../../domain/repositories/SearchProfileRepository';
import { getDb } from './db';

export class SqliteSearchProfileRepository implements SearchProfileRepository {
  async findAll(): Promise<SearchProfile[]> {
    const db = await getDb();
    const rows = await db.all('SELECT * FROM search_profiles ORDER BY created_at DESC');
    return rows.map(this.mapRowToProfile);
  }

  async findById(id: number): Promise<SearchProfile | undefined> {
    const db = await getDb();
    const row = await db.get('SELECT * FROM search_profiles WHERE id = ?', id);
    return row ? this.mapRowToProfile(row) : undefined;
  }

  async save(profile: Omit<SearchProfile, 'id' | 'createdAt'>): Promise<SearchProfile> {
    const db = await getDb();
    const filtersJson = JSON.stringify(profile.filters);
    const result = await db.run(
      `INSERT INTO search_profiles (name, query_type, query_region, filters, radius_km)
       VALUES (?, ?, ?, ?, ?)`,
      profile.name,
      profile.queryType,
      profile.queryRegion ?? null,
      filtersJson,
      profile.radiusKm ?? null
    );

    const inserted = await this.findById(result.lastID!);
    if (!inserted) throw new Error('Failed to insert search profile');
    return inserted;
  }

  async delete(id: number): Promise<boolean> {
    const db = await getDb();
    const result = await db.run('DELETE FROM search_profiles WHERE id = ?', id);
    return (result.changes ?? 0) > 0;
  }

  private mapRowToProfile(row: any): SearchProfile {
    const filters = row.filters ? JSON.parse(row.filters) : {};
    return {
      id: row.id,
      name: row.name,
      queryType: row.query_type,
      queryRegion: row.query_region ?? undefined,
      filters,
      radiusKm: row.radius_km ?? undefined,
      createdAt: new Date(row.created_at),
    };
  }
}