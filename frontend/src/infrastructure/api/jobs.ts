const API_BASE = '/api';

export interface Job {
  id: string;
  type: 'enrich' | 'score' | 'search' | 'screenshot';
  typeLabel: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  total: number;
  processed: number;
  failed: number;
  progress: number;
  error: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface AutomationConfig {
  enrichEnabled: boolean;
  scoreEnabled: boolean;
  screenshotEnabled: boolean;
  scheduleEnrich: string;
  scheduleScore: string;
  scheduleScreenshot: string;
}

export const jobsApi = {
  async create(type: string, config?: Record<string, unknown>): Promise<Job> {
    const res = await fetch(`${API_BASE}/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, config }),
    });
    if (!res.ok) throw new Error('Failed to create job');
    return res.json();
  },

  async list(status?: string, type?: string, limit?: number): Promise<Job[]> {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (type) params.set('type', type);
    if (limit) params.set('limit', limit.toString());
    const res = await fetch(`${API_BASE}/jobs?${params}`);
    if (!res.ok) throw new Error('Failed to list jobs');
    return res.json();
  },

  async get(id: string): Promise<Job> {
    const res = await fetch(`${API_BASE}/jobs/${id}`);
    if (!res.ok) throw new Error('Failed to get job');
    return res.json();
  },

  async cancel(id: string): Promise<Job> {
    const res = await fetch(`${API_BASE}/jobs/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to cancel job');
    return res.json();
  },

  async run(id: string): Promise<Job> {
    const res = await fetch(`${API_BASE}/jobs/${id}/run`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to run job');
    return res.json();
  },
};

export const automationApi = {
  async getConfig(): Promise<AutomationConfig> {
    const res = await fetch(`${API_BASE}/automation/config`);
    if (!res.ok) throw new Error('Failed to get config');
    return res.json();
  },

  async updateConfig(config: Partial<AutomationConfig>): Promise<AutomationConfig> {
    const res = await fetch(`${API_BASE}/automation/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error('Failed to update config');
    return res.json();
  },

  async runEnrich(leadIds?: number[]): Promise<{ jobId: string }> {
    const params = leadIds ? `?leadIds=${leadIds.join(',')}` : '';
    const res = await fetch(`${API_BASE}/automation/enrich${params}`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to run enrich');
    return res.json();
  },

  async runScore(leadIds?: number[], strategy?: string): Promise<{ jobId: string }> {
    const params = new URLSearchParams();
    if (leadIds) params.set('leadIds', leadIds.join(','));
    if (strategy) params.set('strategy', strategy);
    const res = await fetch(`${API_BASE}/automation/score?${params}`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to run score');
    return res.json();
  },

  async runScreenshot(leadIds?: number[]): Promise<{ jobId: string }> {
    const params = leadIds ? `?leadIds=${leadIds.join(',')}` : '';
    const res = await fetch(`${API_BASE}/automation/screenshot${params}`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to run screenshot');
    return res.json();
  },

  async runAll(): Promise<{ automation: AutomationConfig; jobs: { type: string; jobId: string; status: string }[] }> {
    const res = await fetch(`${API_BASE}/automation/run-all`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to run all');
    return res.json();
  },

  async getStatus(): Promise<{ config: AutomationConfig; activeJobs: number }> {
    const res = await fetch(`${API_BASE}/automation/status`);
    if (!res.ok) throw new Error('Failed to get status');
    return res.json();
  },
};