import { Request, Response } from 'express';
import { getDb } from '../../../infrastructure/persistence/sqlite/db';

export class DashboardController {
  getMetrics = async (_req: Request, res: Response): Promise<void> => {
    try {
      const db = await getDb();
      
      // Basic stats
      const totalResult = await db.get('SELECT COUNT(*) as count FROM leads');
      const total = totalResult?.count ?? 0;
      
      // By stage
      const stageResult = await db.all(`
        SELECT stage, COUNT(*) as count 
        FROM leads 
        GROUP BY stage
      `);
      
      // By type (top 10)
      const typeResult = await db.all(`
        SELECT type, COUNT(*) as count 
        FROM leads 
        GROUP BY type 
        ORDER BY count DESC 
        LIMIT 10
      `);
      
      // With website
      const websiteResult = await db.get(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN has_website = 1 THEN 1 ELSE 0 END) as withWebsite
        FROM leads
      `);
      
      // Average scores
      const scoresResult = await db.all(`
        SELECT strategy, AVG(score) as avgScore
        FROM lead_scores
        GROUP BY strategy
      `);
      
      // Timeline (last 30 days)
      const timelineResult = await db.all(`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as count
        FROM leads
        WHERE created_at >= DATE('now', '-30 days')
        GROUP BY DATE(created_at)
        ORDER BY date
      `);

      // Reminder due
      const reminderDue = await db.get(`
        SELECT COUNT(*) as count
        FROM leads
        WHERE reminder_at IS NOT NULL AND reminder_at <= datetime('now')
      `);

      res.json({
        total,
        byStage: stageResult.reduce((acc: any, r: any) => {
          acc[r.stage] = r.count;
          return acc;
        }, {}),
        byType: typeResult,
        website: {
          total: websiteResult?.total ?? 0,
          withWebsite: websiteResult?.withWebsite ?? 0,
        },
        scores: scoresResult.reduce((acc: any, r: any) => {
          acc[r.strategy] = Math.round(r.avgScore * 10) / 10;
          return acc;
        }, {}),
        timeline: timelineResult,
        remindersDue: reminderDue?.count ?? 0,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al obtener métricas';
      res.status(500).json({ error: message });
    }
  };
}