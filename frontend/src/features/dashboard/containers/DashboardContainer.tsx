import { useState, useEffect } from 'react';
import { Card } from '../../../shared/components/Card';
import { httpClient } from '../../../infrastructure/httpClient';
import { Users, TrendingUp, AlertCircle, Globe, BarChart3, Star } from 'lucide-react';

interface DashboardMetrics {
  total: number;
  byStage: Record<string, number>;
  byType: Array<{ type: string; count: number }>;
  website: { total: number; withWebsite: number };
  scores: Record<string, number>;
  timeline: Array<{ date: string; count: number }>;
  remindersDue: number;
}

export function DashboardContainer() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const data = await httpClient<DashboardMetrics>('/dashboard/metrics');
      setMetrics(data);
    } catch (err) {
      console.error('Error fetching metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <div className="text-center py-8 text-slate-500">Cargando métricas...</div>
      </Card>
    );
  }

  if (!metrics) {
    return (
      <Card>
        <div className="text-center py-8 text-slate-500">No hay datos</div>
      </Card>
    );
  }

  const total = metrics.total || 1;
  const websitePct = metrics.website.withWebsite > 0 
    ? Math.round((metrics.website.withWebsite / metrics.website.total) * 100) 
    : 0;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-800">Dashboard</h2>

      {/* Top metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="flex items-center gap-3">
          <Users className="w-8 h-8 text-blue-500" />
          <div>
            <div className="text-2xl font-bold text-slate-800">{metrics.total}</div>
            <div className="text-xs text-slate-500">Leads totales</div>
          </div>
        </Card>

        <Card className="flex items-center gap-3">
          <TrendingUp className="w-8 h-8 text-emerald-500" />
          <div>
            <div className="text-2xl font-bold text-slate-800">
              {metrics.scores.composite ? Math.round(metrics.scores.composite) : '—'}
            </div>
            <div className="text-xs text-slate-500">Score promedio</div>
          </div>
        </Card>

        <Card className="flex items-center gap-3">
          <Globe className="w-8 h-8 text-purple-500" />
          <div>
            <div className="text-2xl font-bold text-slate-800">{websitePct}%</div>
            <div className="text-xs text-slate-500">Con website</div>
          </div>
        </Card>

        <Card className="flex items-center gap-3">
          <AlertCircle className="w-8 h-8 text-amber-500" />
          <div>
            <div className="text-2xl font-bold text-slate-800">{metrics.remindersDue}</div>
            <div className="text-xs text-slate-500">Recordatorios</div>
          </div>
        </Card>
      </div>

      {/* By stage */}
      <Card>
        <h3 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
          <BarChart3 className="w-4 h-4" />
          Leads por Stage
        </h3>
        <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
          {[
            ['cold', 'Fríos'],
            ['scored', 'Scoring'],
            ['viewed', 'Vistos'],
            ['analyzed', 'Analizados'],
            ['contacted', 'Contactados'],
            ['interested', 'Interesados'],
            ['proposal', 'Propuesta'],
            ['won', 'Ganados'],
            ['lost', 'Perdidos'],
          ].map(([stage, label]) => {
            const count = metrics.byStage[stage] || 0;
            const pct = count > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={stage} className="text-center p-2 bg-slate-50 rounded">
                <div className="text-lg font-bold text-slate-800">{count}</div>
                <div className="text-xs text-slate-500">{label}</div>
                <div className="text-xs text-slate-400">{pct}%</div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* By type */}
      {metrics.byType.length > 0 && (
        <Card>
          <h3 className="font-medium text-slate-800 mb-3">Leads por Tipo</h3>
          <div className="space-y-2">
            {metrics.byType.slice(0, 5).map(({ type, count }) => (
              <div key={type} className="flex items-center gap-2">
                <span className="w-24 text-sm text-slate-600 truncate">{type}</span>
                <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${(count / total) * 100}%` }}
                  />
                </div>
                <span className="w-8 text-sm text-slate-600 text-right">{count}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}