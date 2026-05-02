import { Router } from 'express';
import { ScoreController } from '../controllers/ScoreController';

export function createScoreRoutes(controller: ScoreController): Router {
  const router = Router();
  router.post('/recalculate', controller.recalculate);
  return router;
}
