import { Router, Request, Response } from 'express';
import { PipelineController } from '../controllers/PipelineController';

export function createPipelineRoutes(controller: PipelineController): Router {
  const router = Router();

  router.patch('/leads/:id/stage', (req: Request, res: Response) => controller.advanceStage(req, res));
  router.post('/leads/:id/contacts', (req: Request, res: Response) => controller.addContactLog(req, res));
  router.get('/leads/:id/contacts', (req: Request, res: Response) => controller.getContactLogs(req, res));
  router.post('/leads/:id/analyze', (req: Request, res: Response) => controller.analyze(req, res));
  router.get('/export', (req: Request, res: Response) => controller.exportCsv(req, res));

  return router;
}
