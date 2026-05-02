import { ContactLog } from '../../../domain/entities/ContactLog';
import { ContactLogRepository } from '../../../domain/repositories/ContactLogRepository';
import { getDb } from '../sqlite/db';

export class SqliteContactLogRepository implements ContactLogRepository {
  async findByLeadId(leadId: number): Promise<ContactLog[]> {
    const db = await getDb();
    const rows = await db.all(
      'SELECT * FROM contact_logs WHERE lead_id = ? ORDER BY contacted_at DESC',
      leadId
    );
    return rows.map(this.mapRow);
  }

  async save(log: Omit<ContactLog, 'id'>): Promise<ContactLog> {
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO contact_logs (lead_id, type, notes, outcome, contacted_at)
       VALUES (?, ?, ?, ?, ?)`,
      log.leadId,
      log.type,
      log.notes,
      log.outcome ?? null,
      log.contactedAt.toISOString()
    );
    return { ...log, id: result.lastID };
  }

  async delete(id: number): Promise<boolean> {
    const db = await getDb();
    const result = await db.run('DELETE FROM contact_logs WHERE id = ?', id);
    return (result.changes ?? 0) > 0;
  }

  private mapRow(row: any): ContactLog {
    return {
      id: row.id,
      leadId: row.lead_id,
      type: row.type,
      notes: row.notes,
      outcome: row.outcome ?? undefined,
      contactedAt: new Date(row.contacted_at),
    };
  }
}
