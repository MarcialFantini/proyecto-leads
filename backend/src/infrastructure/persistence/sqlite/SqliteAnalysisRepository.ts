import { Analysis } from '../../../domain/entities/Analysis';
import { AnalysisRepository } from '../../../domain/repositories/AnalysisRepository';
import { getDb } from '../sqlite/db';

export class SqliteAnalysisRepository implements AnalysisRepository {
  async findByLeadId(leadId: number): Promise<Analysis | undefined> {
    const db = await getDb();
    const row = await db.get('SELECT * FROM analyses WHERE lead_id = ?', leadId);
    if (!row) return undefined;
    return this.mapRow(row);
  }

  async save(analysis: Omit<Analysis, 'id'>): Promise<Analysis> {
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO analyses (lead_id, summary, strengths, weaknesses, recommendation, analyzed_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      analysis.leadId,
      analysis.summary,
      JSON.stringify(analysis.strengths),
      JSON.stringify(analysis.weaknesses),
      analysis.recommendation,
      analysis.analyzedAt.toISOString()
    );
    return { ...analysis, id: result.lastID };
  }

  async deleteByLeadId(leadId: number): Promise<boolean> {
    const db = await getDb();
    const result = await db.run('DELETE FROM analyses WHERE lead_id = ?', leadId);
    return (result.changes ?? 0) > 0;
  }

  private mapRow(row: any): Analysis {
    return {
      id: row.id,
      leadId: row.lead_id,
      summary: row.summary,
      strengths: JSON.parse(row.strengths ?? '[]'),
      weaknesses: JSON.parse(row.weaknesses ?? '[]'),
      recommendation: row.recommendation,
      analyzedAt: new Date(row.analyzed_at),
    };
  }
}
