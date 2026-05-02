import { getDb } from '../src/infrastructure/persistence/sqlite/db';
import { SqliteLeadRepository } from '../src/infrastructure/persistence/sqlite/SqliteLeadRepository';
import { SqliteLeadScoreRepository } from '../src/infrastructure/persistence/sqlite/SqliteLeadScoreRepository';
import { SqliteJobRepository } from '../src/infrastructure/persistence/sqlite/SqliteJobRepository';
import { LeadEnrichmentAdapter } from '../src/infrastructure/enrichment/LeadEnrichmentAdapter';
import { ProblemsScoringStrategy } from '../src/application/strategies/ProblemsScoringStrategy';
import { NoWebsiteMetricsStrategy } from '../src/application/strategies/NoWebsiteMetricsStrategy';
import { WithWebsiteMetricsStrategy } from '../src/application/strategies/WithWebsiteMetricsStrategy';
import { VisualScoringStrategy } from '../src/application/strategies/VisualScoringStrategy';
import { CompositeScoringStrategy } from '../src/application/strategies/CompositeScoringStrategy';
import { AIScoringStrategy } from '../src/application/strategies/AIScoringStrategy';
import { createJob } from '../src/domain/entities/Job';

// Async pool: runs tasks in parallel with concurrency limit
async function asyncPool<T>(
  concurrency: number,
  items: T[],
  fn: (item: T, index: number) => Promise<void>
): Promise<{ completed: number; failed: number }> {
  let completed = 0;
  let failed = 0;
  const executing = new Set<Promise<void>>();

  for (const [index, item] of items.entries()) {
    const task = fn(item, index)
      .then(() => { completed++; })
      .catch(() => { failed++; })
      .finally(() => { executing.delete(task); });

    executing.add(task);

    if (executing.size >= concurrency) {
      await Promise.race(executing);
    }
  }

  await Promise.all(executing);
  return { completed, failed };
}

const CONCURRENCY = {
  scoring: 10,      // CPU-bound, fast
  enrichment: 3,    // Puppeteer-heavy
  screenshots: 5,   // Now much faster — blocked images/fonts, domcontentloaded
  aiAnalysis: 2,    // API calls, rate limited
};

async function main() {
  console.log('🚀 Iniciando jobs batch PARALELO con IA...\n');
  console.log(`   Concurrencia: scoring=${CONCURRENCY.scoring}, enrichment=${CONCURRENCY.enrichment}, screenshots=${CONCURRENCY.screenshots}, ai=${CONCURRENCY.aiAnalysis}\n`);

  const leadRepo = new SqliteLeadRepository();
  const scoreRepo = new SqliteLeadScoreRepository();
  const jobRepo = new SqliteJobRepository();

  const strategies = [
    new ProblemsScoringStrategy(),
    new NoWebsiteMetricsStrategy(),
    new WithWebsiteMetricsStrategy(),
    new CompositeScoringStrategy(),
    new VisualScoringStrategy(),
    new AIScoringStrategy(),
  ];

  // 1. BATCH SCORING (paralelo)
  console.log('📊 1. SCORING BATCH - Procesando todos los leads en paralelo...');
  const scoreJob = createJob({ id: `score-batch-${Date.now()}`, type: 'score' });
  const allLeads = await leadRepo.findAll();
  scoreJob.total = allLeads.length;
  await jobRepo.save(scoreJob);
  await jobRepo.updateStatus(scoreJob.id, 'running');

  const scoreResult = await asyncPool(
    CONCURRENCY.scoring,
    allLeads,
    async (lead) => {
      const scores = strategies.map((s) => s.calculate(lead));
      await scoreRepo.saveAll(scores);
    }
  );

  await jobRepo.updateProgress(scoreJob.id, scoreResult.completed, scoreResult.failed);
  await jobRepo.updateStatus(scoreJob.id, 'completed');
  console.log(`   🎉 Scoring completado: ${scoreResult.completed} ok, ${scoreResult.failed} fallidos\n`);

  // 2. BATCH ENRICHMENT (paralelo)
  console.log('🔍 2. ENRICHMENT BATCH - Enriqueciendo leads en paralelo...');
  const unenriched = await leadRepo.findUnenriched();

  if (unenriched.length === 0) {
    console.log('   ℹ️  No hay leads sin enriquecer. Saltando.\n');
  } else {
    const enrichJob = createJob({ id: `enrich-batch-${Date.now()}`, type: 'enrich' });
    enrichJob.total = unenriched.length;
    await jobRepo.save(enrichJob);
    await jobRepo.updateStatus(enrichJob.id, 'running');

    const enrichResult = await asyncPool(
      CONCURRENCY.enrichment,
      unenriched,
      async (lead) => {
        const enrichment = new LeadEnrichmentAdapter();
        try {
          const enrichedLead = await enrichment.enrich(lead);
          await leadRepo.update(enrichedLead);
          console.log(`   ✅ ${lead.name}`);
        } finally {
          await enrichment.close();
        }
      }
    );

    await jobRepo.updateProgress(enrichJob.id, enrichResult.completed, enrichResult.failed);
    await jobRepo.updateStatus(enrichJob.id, 'completed');
    console.log(`   🎉 Enrichment: ${enrichResult.completed} ok, ${enrichResult.failed} fallidos\n`);
  }

  // 3. BATCH SCREENSHOTS (paralelo)
  console.log('📸 3. SCREENSHOT BATCH - Capturando screenshots en paralelo...');
  const leadsWithWeb = await leadRepo.findWithWebsite();
  const leadsNeedingScreenshot = leadsWithWeb.filter((l) => !l.screenshotPath);

  if (leadsNeedingScreenshot.length === 0) {
    console.log('   ℹ️  No hay leads que necesiten screenshot. Saltando.\n');
  } else {
    const screenshotJob = createJob({ id: `screenshot-batch-${Date.now()}`, type: 'screenshot' });
    screenshotJob.total = leadsNeedingScreenshot.length;
    await jobRepo.save(screenshotJob);
    await jobRepo.updateStatus(screenshotJob.id, 'running');

    const { WebScreenshotAdapter } = await import('../src/infrastructure/enrichment/WebScreenshotAdapter');

    // Reuse a single adapter (and its browser) across all screenshots
    const adapter = new WebScreenshotAdapter();
    try {
      const screenshotResult = await asyncPool(
        CONCURRENCY.screenshots,
        leadsNeedingScreenshot,
        async (lead) => {
          try {
            const result = await adapter.screenshot(lead.websiteUrl!, lead.name);
            await leadRepo.updateScreenshot(lead.id, result.path, result.visualScore);
            console.log(`   📸 ${lead.name} (score: ${result.visualScore})`);
          } catch (e: any) {
            console.error(`   ❌ ${lead.name}: ${e.message}`);
            throw e;
          }
        }
      );

      await jobRepo.updateProgress(screenshotJob.id, screenshotResult.completed, screenshotResult.failed);
      await jobRepo.updateStatus(screenshotJob.id, 'completed');
      console.log(`   🎉 Screenshots: ${screenshotResult.completed} ok, ${screenshotResult.failed} fallidos\n`);
    } finally {
      await adapter.close();
    }
  }

  // 4. BATCH AI ANALYSIS (paralelo)
  console.log('🤖 4. AI ANALYSIS BATCH - Analizando screenshots con Gemini Flash...');
  const leadsWithScreenshot = await leadRepo.findWithWebsite();
  const leadsNeedingAI = leadsWithScreenshot.filter((l) => !l.aiWebScore && l.screenshotPath);

  if (leadsNeedingAI.length === 0) {
    console.log('   ℹ️  No hay leads que necesiten análisis IA. Saltando.\n');
  } else {
    const aiJob = createJob({ id: `ai-batch-${Date.now()}`, type: 'screenshot' });
    aiJob.total = leadsNeedingAI.length;
    await jobRepo.save(aiJob);
    await jobRepo.updateStatus(aiJob.id, 'running');

    const { GeminiFlashAdapter } = await import('../src/infrastructure/ai/GeminiFlashAdapter');

    const aiResult = await asyncPool(
      CONCURRENCY.aiAnalysis,
      leadsNeedingAI,
      async (lead) => {
        if (!lead.screenshotPath) return;

        const gemini = new GeminiFlashAdapter();
        try {
          const analysis = await gemini.analyzeImage(lead.screenshotPath, `Negocio: ${lead.name}, Tipo: ${lead.type}`);
          await leadRepo.updateAIAnalysis(lead.id, {
            ...analysis,
            analyzedAt: new Date().toISOString(),
          }, analysis.webScore, analysis.socialScore);

          // Recalculate scores with new AI data
          const updatedLead = await leadRepo.findById(lead.id);
          if (updatedLead) {
            const scores = strategies.map((s) => s.calculate(updatedLead));
            await scoreRepo.saveAll(scores);
          }

          console.log(`   🤖 ${lead.name} (web: ${analysis.webScore}/10, social: ${analysis.socialScore}/10)`);
        } catch (e: any) {
          console.error(`   ❌ AI failed for ${lead.name}:`, e.message);
          throw e;
        }
      }
    );

    await jobRepo.updateProgress(aiJob.id, aiResult.completed, aiResult.failed);
    await jobRepo.updateStatus(aiJob.id, 'completed');
    console.log(`   🎉 AI Analysis: ${aiResult.completed} ok, ${aiResult.failed} fallidos\n`);
  }

  // Summary
  const jobs = await jobRepo.findAll();
  console.log('📋 RESUMEN FINAL:');
  console.log(`   Total leads en DB: ${allLeads.length}`);
  console.log(`   Leads scored: ${scoreResult.completed}`);
  console.log(`   Jobs registrados: ${jobs.length}`);
  for (const job of jobs.slice(0, 5)) {
    console.log(`   - ${job.type} (${job.status}): ${job.processed}/${job.total}`);
  }

  console.log('\n✅ Todo completado!');
  process.exit(0);
}

main().catch((e) => {
  console.error('Error fatal:', e);
  process.exit(1);
});
