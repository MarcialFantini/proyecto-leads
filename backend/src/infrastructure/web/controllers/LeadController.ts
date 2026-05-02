import { Request, Response } from 'express';
import { ListLeadsUseCase } from '../../../application/services/ListLeadsUseCase';
import { DeleteLeadUseCase } from '../../../application/services/DeleteLeadUseCase';
import { EnrichLeadUseCase } from '../../../application/services/EnrichLeadUseCase';
import { ScoreLeadUseCase } from '../../../application/services/ScoreLeadUseCase';
import { RecalculateScoresCommand } from '../../../application/ports/in/RecalculateScoresCommand';
import { LeadRepository } from '../../../domain/repositories/LeadRepository';

export class LeadController {
  constructor(
    private readonly listUseCase: ListLeadsUseCase,
    private readonly deleteUseCase: DeleteLeadUseCase,
    private readonly enrichUseCase: EnrichLeadUseCase,
    private readonly scoreUseCase: ScoreLeadUseCase,
    private readonly leadRepository: LeadRepository
  ) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const { type, region, stage, hasWebsite, tags, ratingMin, reviewCountMin, sortBy, strategy } = req.query;
    
    const filters: any = {};
    if (typeof type === 'string') filters.type = type;
    if (typeof region === 'string') filters.region = region;
    if (typeof stage === 'string') filters.stage = stage;
    if (hasWebsite !== undefined) filters.hasWebsite = hasWebsite === 'true';
    if (typeof tags === 'string') filters.tags = tags.split(',');
    if (ratingMin !== undefined) filters.ratingMin = parseFloat(ratingMin as string);
    if (reviewCountMin !== undefined) filters.reviewCountMin = parseInt(reviewCountMin as string);
    
    const leads = await this.listUseCase.execute(filters);

    if (sortBy === 'score' && typeof strategy === 'string') {
      leads.sort((a, b) => {
        const aScore = a.scores?.find((s) => s.strategy === strategy)?.score ?? -1;
        const bScore = b.scores?.find((s) => s.strategy === strategy)?.score ?? -1;
        return bScore - aScore;
      });
    }

    res.json(leads);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'ID inválido' });
      return;
    }
    const success = await this.deleteUseCase.execute(id);
    if (!success) {
      res.status(404).json({ error: 'Lead no encontrado' });
      return;
    }
    res.json({ success: true });
  };

  enrich = async (req: Request, res: Response): Promise<void> => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'ID inválido' });
      return;
    }
    try {
      const lead = await this.enrichUseCase.execute({ leadId: id });
      res.json(lead);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al enriquecer lead';
      res.status(404).json({ error: message });
    }
  };

  enrichAll = async (_req: Request, res: Response): Promise<void> => {
    try {
      const count = await this.enrichUseCase.enrichAll();
      res.json({ enriched: count });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al enriquecer leads';
      res.status(500).json({ error: message });
    }
  };

  score = async (req: Request, res: Response): Promise<void> => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'ID inválido' });
      return;
    }
    try {
      const results = await this.scoreUseCase.execute({ leadId: id });
      res.json(results);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al calcular score';
      res.status(500).json({ error: message });
    }
  };

  updateStage = async (req: Request, res: Response): Promise<void> => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'ID inválido' });
      return;
    }
    const { stage } = req.body;
    if (!stage) {
      res.status(400).json({ error: 'Stage requerido' });
      return;
    }
    try {
      const lead = await this.leadRepository.updateStage(id, stage);
      res.json(lead);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al actualizar stage';
      res.status(500).json({ error: message });
    }
  };

  addTag = async (req: Request, res: Response): Promise<void> => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'ID inválido' });
      return;
    }
    const { tag } = req.body;
    if (!tag) {
      res.status(400).json({ error: 'Tag requerido' });
      return;
    }
    try {
      const lead = await this.leadRepository.addTag(id, tag);
      res.json(lead);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al agregar tag';
      res.status(500).json({ error: message });
    }
  };

  removeTag = async (req: Request, res: Response): Promise<void> => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'ID inválido' });
      return;
    }
    const { tag } = req.query;
    if (!tag || typeof tag !== 'string') {
      res.status(400).json({ error: 'Tag requerido' });
      return;
    }
    try {
      const lead = await this.leadRepository.removeTag(id, tag);
      res.json(lead);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al remover tag';
      res.status(500).json({ error: message });
    }
  };

  addNote = async (req: Request, res: Response): Promise<void> => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'ID inválido' });
      return;
    }
    const { note } = req.body;
    if (!note) {
      res.status(400).json({ error: 'Nota requerida' });
      return;
    }
    try {
      const lead = await this.leadRepository.addNote(id, note);
      res.json(lead);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al agregar nota';
      res.status(500).json({ error: message });
    }
  };

  setReminder = async (req: Request, res: Response): Promise<void> => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'ID inválido' });
      return;
    }
    const { date } = req.body;
    if (!date) {
      res.status(400).json({ error: 'Fecha requerida' });
      return;
    }
    try {
      const reminderDate = new Date(date);
      const lead = await this.leadRepository.setReminder(id, reminderDate);
      res.json(lead);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al configurar recordatorio';
      res.status(500).json({ error: message });
    }
  };
}
