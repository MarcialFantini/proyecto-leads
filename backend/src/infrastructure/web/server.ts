import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler';
import { createLeadRoutes } from './routes/leads.routes';
import { createSearchRoutes } from './routes/search.routes';
import { createScoreRoutes } from './routes/scores.routes';
import { LeadController } from './controllers/LeadController';
import { SearchController } from './controllers/SearchController';
import { ScoreController } from './controllers/ScoreController';
import { ListLeadsUseCase } from '../../application/services/ListLeadsUseCase';
import { DeleteLeadUseCase } from '../../application/services/DeleteLeadUseCase';
import { SearchLeadsUseCase } from '../../application/services/SearchLeadsUseCase';
import { EnrichLeadUseCase } from '../../application/services/EnrichLeadUseCase';
import { ScoreLeadUseCase } from '../../application/services/ScoreLeadUseCase';
import { SqliteLeadRepository } from '../persistence/sqlite/SqliteLeadRepository';
import { SqliteLeadScoreRepository } from '../persistence/sqlite/SqliteLeadScoreRepository';
import { SqliteJobRepository } from '../persistence/sqlite/SqliteJobRepository';
import { GoogleMapsAdapter } from '../maps/GoogleMapsAdapter';
import { GoogleMapsScraper } from '../maps/GoogleMapsScraper';
import { LeadEnrichmentAdapter } from '../enrichment/LeadEnrichmentAdapter';
import { ProblemsScoringStrategy } from '../../application/strategies/ProblemsScoringStrategy';
import { NoWebsiteMetricsStrategy } from '../../application/strategies/NoWebsiteMetricsStrategy';
import { WithWebsiteMetricsStrategy } from '../../application/strategies/WithWebsiteMetricsStrategy';
import { VisualScoringStrategy } from '../../application/strategies/VisualScoringStrategy';
import { createPipelineRoutes } from './routes/pipeline.routes';
import { createDashboardRoutes } from './routes/dashboard.routes';
import { PipelineController } from './controllers/PipelineController';
import { DashboardController } from './controllers/DashboardController';
import { AdvanceStageUseCase } from '../../application/services/AdvanceStageUseCase';
import { AddContactLogUseCase } from '../../application/services/AddContactLogUseCase';
import { AnalyzeLeadUseCase } from '../../application/services/AnalyzeLeadUseCase';
import { ExportLeadsUseCase } from '../../application/services/ExportLeadsUseCase';
import { SqliteAnalysisRepository } from '../persistence/sqlite/SqliteAnalysisRepository';
import { SqliteContactLogRepository } from '../persistence/sqlite/SqliteContactLogRepository';
import { StubAnalysisAdapter } from '../analysis/StubAnalysisAdapter';
import { LeadStage } from '../../domain/value-objects/LeadStage';
import { CompositeScoringStrategy } from '../../application/strategies/CompositeScoringStrategy';
import { CreateJobUseCase, ListJobsUseCase, GetJobUseCase, CancelJobUseCase } from '../../application/services/JobUseCases';
import { RunJobUseCase } from '../../application/services/RunJobUseCase';
import { createJobsRouter } from './controllers/JobsController';
import { createAutomationRouter } from './routes/automation.routes';

export function createServer(): express.Application {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const leadRepository = new SqliteLeadRepository();
  const scoreRepository = new SqliteLeadScoreRepository();
  const mapsService = process.env.MAPS_MODE === 'scraper'
    ? new GoogleMapsScraper()
    : new GoogleMapsAdapter();
  console.log(`[Maps] Modo: ${process.env.MAPS_MODE === 'scraper' ? 'Scraper (Puppeteer)' : 'API (Google Places)'}`);
  const enrichmentService = new LeadEnrichmentAdapter();
  const analysisRepository = new SqliteAnalysisRepository();
  const contactLogRepository = new SqliteContactLogRepository();
  const analysisService = new StubAnalysisAdapter();

  const strategies = [
    new ProblemsScoringStrategy(),
    new NoWebsiteMetricsStrategy(),
    new WithWebsiteMetricsStrategy(),
    new CompositeScoringStrategy(),
    new VisualScoringStrategy(),
  ];

  const listLeadsUseCase = new ListLeadsUseCase(leadRepository, scoreRepository);
  const deleteLeadUseCase = new DeleteLeadUseCase(leadRepository);
  const searchLeadsUseCase = new SearchLeadsUseCase(mapsService, leadRepository);
  const enrichLeadUseCase = new EnrichLeadUseCase(leadRepository, enrichmentService);
  const scoreLeadUseCase = new ScoreLeadUseCase(leadRepository, scoreRepository, strategies);
  const advanceStageUseCase = new AdvanceStageUseCase(leadRepository);
  const addContactLogUseCase = new AddContactLogUseCase(contactLogRepository);
  const analyzeLeadUseCase = new AnalyzeLeadUseCase(leadRepository, analysisService, analysisRepository);
  const exportLeadsUseCase = new ExportLeadsUseCase(leadRepository);

  // Job system
  const jobRepository = new SqliteJobRepository();
  const createJobUseCase = new CreateJobUseCase(jobRepository, {} as any);
  const listJobsUseCase = new ListJobsUseCase(jobRepository);
  const getJobUseCase = new GetJobUseCase(jobRepository);
  const cancelJobUseCase = new CancelJobUseCase(jobRepository);
  const runJobUseCase = new RunJobUseCase(jobRepository, {} as any, leadRepository, scoreRepository, strategies);

  const leadController = new LeadController(
    listLeadsUseCase,
    deleteLeadUseCase,
    enrichLeadUseCase,
    scoreLeadUseCase,
    leadRepository
  );
  const searchController = new SearchController(searchLeadsUseCase);
  const scoreController = new ScoreController(scoreLeadUseCase);
  const pipelineController = new PipelineController(
    advanceStageUseCase,
    addContactLogUseCase,
    analyzeLeadUseCase,
    exportLeadsUseCase,
    contactLogRepository
  );
  const dashboardController = new DashboardController();

  app.use('/api/leads', createLeadRoutes(leadController));
  app.use('/api/search', createSearchRoutes(searchController));
  app.use('/api/scores', createScoreRoutes(scoreController));
  app.use('/api/pipeline', createPipelineRoutes(pipelineController));
  app.use('/api/dashboard', createDashboardRoutes(dashboardController));
  app.use('/api/jobs', createJobsRouter(
    createJobUseCase,
    listJobsUseCase,
    getJobUseCase,
    cancelJobUseCase,
    runJobUseCase,
    jobRepository
  ));
  app.use('/api/automation', createAutomationRouter(jobRepository, runJobUseCase));

  app.use(errorHandler);

  return app;
}
