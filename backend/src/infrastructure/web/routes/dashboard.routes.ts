import { Router } from 'express';
import { DashboardController } from '../controllers/DashboardController';

export function createDashboardRoutes(controller: DashboardController): Router {
  const router = Router();
  router.get('/metrics', controller.getMetrics);
  return router;
}