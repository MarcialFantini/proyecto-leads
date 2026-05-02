import { Request, Response } from 'express';
import { ScoreLeadUseCase } from '../../../application/services/ScoreLeadUseCase';

export class ScoreController {
  constructor(private readonly scoreUseCase: ScoreLeadUseCase) {}

  recalculate = async (req: Request, res: Response): Promise<void> => {
    const { leadId, strategy } = req.body as { leadId?: number; strategy?: string };

    try {
      const results = await this.scoreUseCase.execute({
        leadId,
        strategy,
      });
      res.json(results);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al recalcular scores';
      res.status(500).json({ error: message });
    }
  };
}
