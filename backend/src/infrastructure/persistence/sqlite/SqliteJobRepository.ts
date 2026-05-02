import { Job, JobStatus, JobType } from '../../../domain/entities/Job';
import { JobRepository } from '../../../domain/repositories/JobRepository';
import { getDb } from './db';

export class SqliteJobRepository implements JobRepository {
  async findById(id: string): Promise<Job | undefined> {
    const db = await getDb();
    const row = await db.get('SELECT * FROM jobs WHERE id = ?', id);
    return row ? this.mapRowToJob(row) : undefined;
  }

  async findAll(status?: JobStatus, type?: JobType, limit = 50): Promise<Job[]> {
    const db = await getDb();
    let sql = 'SELECT * FROM jobs WHERE 1=1';
    const params: (string | number)[] = [];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (type) {
      sql += ' AND type = ?';
      params.push(type);
    }

    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    const rows = await db.all(sql, params);
    return rows.map(this.mapRowToJob);
  }

  async findActive(): Promise<Job[]> {
    const db = await getDb();
    const rows = await db.all(
      "SELECT * FROM jobs WHERE status IN ('pending', 'running') ORDER BY created_at ASC"
    );
    return rows.map(this.mapRowToJob);
  }

  async save(job: Job): Promise<Job> {
    const db = await getDb();
    await db.run(
      `INSERT OR REPLACE INTO jobs (id, type, status, total, processed, failed, progress, config, result, error, started_at, completed_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      job.id,
      job.type,
      job.status,
      job.total,
      job.processed,
      job.failed,
      job.progress,
      job.config ? JSON.stringify(job.config) : null,
      job.result ? JSON.stringify(job.result) : null,
      job.error,
      job.startedAt?.toISOString() ?? null,
      job.completedAt?.toISOString() ?? null,
      job.createdAt.toISOString(),
      job.updatedAt.toISOString()
    );
    return job;
  }

  async updateStatus(id: string, status: JobStatus, error?: string): Promise<Job> {
    const db = await getDb();
    const now = new Date().toISOString();
    
    let sql = 'UPDATE jobs SET status = ?, updated_at = ?';
    const params: (string | null)[] = [status, now];

    if (status === 'running' && !error) {
      sql += ', started_at = ?';
      params.push(now);
    }
    if ((status === 'completed' || status === 'failed') && !error) {
      sql += ', completed_at = ?';
      params.push(now);
    }
    if (error) {
      sql += ', error = ?';
      params.push(error);
    }

    sql += ' WHERE id = ?';
    params.push(id);

    await db.run(sql, params);
    return (await this.findById(id))!;
  }

  async updateProgress(
    id: string,
    processed: number,
    failed: number,
    result?: Record<string, unknown>
  ): Promise<Job> {
    const db = await getDb();
    const job = await this.findById(id);
    if (!job) throw new Error(`Job ${id} not found`);

    const total = job.total;
    const progress = total > 0 ? (processed / total) * 100 : 0;

    await db.run(
      `UPDATE jobs SET processed = ?, failed = ?, progress = ?, result = ?, updated_at = ? WHERE id = ?`,
      processed,
      failed,
      progress,
      result ? JSON.stringify(result) : null,
      new Date().toISOString(),
      id
    );

    return (await this.findById(id))!;
  }

  async delete(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.run('DELETE FROM jobs WHERE id = ?', id);
    return (result.changes ?? 0) > 0;
  }

  private mapRowToJob(row: any): Job {
    return {
      id: row.id,
      type: row.type as JobType,
      status: row.status as JobStatus,
      total: row.total,
      processed: row.processed,
      failed: row.failed,
      progress: row.progress,
      config: row.config ? JSON.parse(row.config) : null,
      result: row.result ? JSON.parse(row.result) : null,
      error: row.error ?? undefined,
      startedAt: row.started_at ? new Date(row.started_at) : null,
      completedAt: row.completed_at ? new Date(row.completed_at) : null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}