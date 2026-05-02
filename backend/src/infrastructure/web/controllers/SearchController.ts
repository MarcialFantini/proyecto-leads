import { Request, Response } from 'express';
import { SearchLeadsUseCase } from '../../../application/services/SearchLeadsUseCase';

export class SearchController {
  constructor(private readonly searchUseCase: SearchLeadsUseCase) {}

  search = async (req: Request, res: Response): Promise<void> => {
    const { type, region, maxResults } = req.body;

    if (!type || typeof type !== 'string') {
      res.status(400).json({ error: 'El campo "type" es requerido' });
      return;
    }

    try {
      const leads = await this.searchUseCase.execute({
        type,
        region: typeof region === 'string' ? region : undefined,
        maxResults: typeof maxResults === 'number' ? maxResults : undefined,
      });
      res.json(leads);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      res.status(503).json({ error: 'Error al buscar en Google Maps', message });
    }
  };
}
