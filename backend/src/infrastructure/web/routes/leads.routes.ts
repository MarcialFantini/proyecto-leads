import { Router } from 'express';
import { LeadController } from '../controllers/LeadController';

export function createLeadRoutes(controller: LeadController): Router {
  const router = Router();
  router.get('/', controller.list);
  router.post('/enrich-all', controller.enrichAll);
  router.post('/:id/enrich', controller.enrich);
  router.post('/:id/score', controller.score);
  router.put('/:id/stage', controller.updateStage);
  router.post('/:id/tags', controller.addTag);
  router.delete('/:id/tags', controller.removeTag);
  router.post('/:id/notes', controller.addNote);
  router.post('/:id/reminder', controller.setReminder);
  router.delete('/:id', controller.remove);
  return router;
}
