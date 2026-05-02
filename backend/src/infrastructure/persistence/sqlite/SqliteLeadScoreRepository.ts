import { LeadScore } from '../../../domain/entities/LeadScore';
import { LeadScoreRepository } from '../../../domain/repositories/LeadScoreRepository';
import { getDb } from './db';

export class SqliteLeadScoreRepository implements LeadScoreRepository {
  async findByLeadId(leadId: number): Promise<LeadScore[]> {
    const db = await getDb();
    const rows = await db.all('SELECT * FROM lead_scores WHERE lead_id = ?', leadId);
    return rows.map(this.mapRowToScore);
  }

  async findByLeadIdAndStrategy(leadId: number, strategy: string): Promise<LeadScore | undefined> {
    const db = await getDb();
    const row = await db.get(
      'SELECT * FROM lead_scores WHERE lead_id = ? AND strategy = ?',
      leadId,
      strategy
    );
    return row ? this.mapRowToScore(row) : undefined;
  }

  async save(score: LeadScore): Promise<LeadScore> {
    const db = await getDb();

    // Upsert: delete existing then insert
    await db.run(
      'DELETE FROM lead_scores WHERE lead_id = ? AND strategy = ?',
      score.leadId,
      score.strategy
    );

    const result = await db.run(
      `INSERT INTO lead_scores (lead_id, strategy, score, details, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      score.leadId,
      score.strategy,
      score.score,
      JSON.stringify(score.details),
      score.createdAt.toISOString()
    );

    const saved = await db.get('SELECT * FROM lead_scores WHERE id = ?', result.lastID!);
    return this.mapRowToScore(saved);
  }

  async saveAll(scores: LeadScore[]): Promise<LeadScore[]> {
    const saved: LeadScore[] = [];
    for (const score of scores) {
      saved.push(await this.save(score));
    }
    return saved;
  }

  async deleteByLeadId(leadId: number): Promise<void> {
    const db = await getDb();
    await db.run('DELETE FROM lead_scores WHERE lead_id = ?', leadId);
  }

  private mapRowToScore(row: any): LeadScore {
    return {
      id: row.id,
      leadId: row.lead_id,
      strategy: row.strategy,
      score: row.score,
      details: JSON.parse(row.details || '[]'),
      createdAt: new Date(row.created_at),
    };
  }
}
