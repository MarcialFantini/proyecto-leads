import { useState, useEffect } from 'react';
import { jobsApi, automationApi, Job, AutomationConfig } from '../../../infrastructure/api/jobs';
import { Card } from '../../../shared/components/Card';
import { Button } from '../../../shared/components/Button';

export function JobsContainer() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [config, setConfig] = useState<AutomationConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [jobsList, automationStatus] = await Promise.all([
        jobsApi.list(),
        automationApi.getStatus(),
      ]);
      setJobs(jobsList);
      setConfig(automationStatus.config);
    } catch (e) {
      console.error('Failed to load:', e);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateJob(type: string) {
    setRunning(type);
    try {
      const job = await jobsApi.create(type);
      // Poll for completion
      await pollJob(job.id);
      await loadData();
    } catch (e) {
      console.error('Failed to create job:', e);
    } finally {
      setRunning(null);
    }
  }

  async function handleToggleAutomation(type: 'enrich' | 'score' | 'screenshot', enabled: boolean) {
    if (!config) return;
    try {
      const newConfig = await automationApi.updateConfig({
        [`${type}Enabled`]: enabled,
      });
      setConfig(newConfig);
    } catch (e) {
      console.error('Failed to update config:', e);
    }
  }

  async function pollJob(jobId: string) {
    while (true) {
      const job = await jobsApi.get(jobId);
      if (job.status !== 'pending' && job.status !== 'running') break;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  if (loading) {
    return <Card><div className="p-4">Cargando...</div></Card>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-lg font-semibold mb-4">Automatizaciones</h2>
        
        {config && (
          <div className="space-y-3">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={config.enrichEnabled}
                onChange={(e) => handleToggleAutomation('enrich', e.target.checked)}
                className="w-4 h-4"
              />
              <span>Enriquecimiento automático</span>
            </label>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={config.scoreEnabled}
                onChange={(e) => handleToggleAutomation('score', e.target.checked)}
                className="w-4 h-4"
              />
              <span>Scoring automático</span>
            </label>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={config.screenshotEnabled}
                onChange={(e) => handleToggleAutomation('screenshot', e.target.checked)}
                className="w-4 h-4"
              />
              <span>Screenshots automáticos</span>
            </label>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="text-lg font-semibold mb-4">Ejecutar Jobs</h2>
        
        <div className="flex gap-3 flex-wrap">
          <Button
            onClick={() => handleCreateJob('enrich')}
            disabled={!!running}
            variant={running === 'enrich' ? 'secondary' : 'primary'}
          >
            {running === 'enrich' ? 'Ejecutando...' : 'Enriquecer Todos'}
          </Button>
          <Button
            onClick={() => handleCreateJob('score')}
            disabled={!!running}
            variant={running === 'score' ? 'secondary' : 'primary'}
          >
            {running === 'score' ? 'Ejecutando...' : 'Scoring Todos'}
          </Button>
          <Button
            onClick={() => handleCreateJob('screenshot')}
            disabled={!!running}
            variant={running === 'screenshot' ? 'secondary' : 'primary'}
          >
            {running === 'screenshot' ? 'Ejecutando...' : 'Capturar Screenshots'}
          </Button>
        </div>
      </Card>

      <Card>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Jobs Recientes</h2>
          <Button onClick={loadData} variant="secondary">Actualizar</Button>
        </div>
        
        {jobs.length === 0 ? (
          <p className="text-gray-500">No hay jobs ejecutados</p>
        ) : (
          <div className="space-y-2">
            {jobs.slice(0, 10).map((job) => (
              <div
                key={job.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded"
              >
                <div>
                  <span className="font-medium">{job.typeLabel}</span>
                  <span className="text-gray-500 text-sm ml-2">
                    {new Date(job.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2 py-1 rounded text-sm ${
                      job.status === 'completed'
                        ? 'bg-green-100 text-green-800'
                        : job.status === 'failed'
                        ? 'bg-red-100 text-red-800'
                        : job.status === 'running'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {job.status === 'running' ? `${Math.round(job.progress)}%` : job.status}
                  </span>
                  {job.status === 'running' && (
                    <div className="w-24 h-2 bg-gray-200 rounded overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all"
                        style={{ width: `${job.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}