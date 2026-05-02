import { Request, Response } from 'express';
import { AdvanceStageUseCase } from '../../../application/services/AdvanceStageUseCase';
import { AddContactLogUseCase } from '../../../application/services/AddContactLogUseCase';
import { AnalyzeLeadUseCase } from '../../../application/services/AnalyzeLeadUseCase';
import { ExportLeadsUseCase } from '../../../application/services/ExportLeadsUseCase';
import { ContactLogRepository } from '../../../domain/repositories/ContactLogRepository';

export class PipelineController {
  constructor(
    private readonly advanceStageUseCase: AdvanceStageUseCase,
    private readonly addContactLogUseCase: AddContactLogUseCase,
    private readonly analyzeLeadUseCase: AnalyzeLeadUseCase,
    private readonly exportLeadsUseCase: ExportLeadsUseCase,
    private readonly contactLogRepo: ContactLogRepository,
  ) {}

  async advanceStage(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { stage } = req.body;
    const result = await this.advanceStageUseCase.execute(Number(id), stage);
    res.json(result);
  }

  async addContactLog(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const result = await this.addContactLogUseCase.execute({
      leadId: Number(id),
      ...req.body,
    });
    res.status(201).json(result);
  }

  async getContactLogs(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const logs = await this.contactLogRepo.findByLeadId(Number(id));
    res.json(logs);
  }

  async analyze(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const result = await this.analyzeLeadUseCase.execute(Number(id));
    res.json(result);
  }

  async exportCsv(req: Request, res: Response): Promise<void> {
    const { type, region, stage } = req.query;
    const csv = await this.exportLeadsUseCase.execute({
      type: type as string | undefined,
      region: region as string | undefined,
      stage: stage as string | undefined,
    });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=leads.csv');
    res.send(csv);
  }
}
