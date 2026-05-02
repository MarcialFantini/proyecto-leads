import { useState } from 'react';
import { Lead } from '../../../domain/entities/Lead';
import { useLeads } from '../../leads/hooks/useLeads';
import { KanbanBoard } from '../components/KanbanBoard';
import { CrmPanel } from '../components/CrmPanel';
import { Button } from '../../../shared/components/Button';
import { Card } from '../../../shared/components/Card';
import { Kanban, Download, List } from 'lucide-react';
import { getExportCsvUrl } from '../api/pipelineApi';

type ViewMode = 'kanban' | 'list';

export function PipelineContainer() {
  const { leads, loading, refetch } = useLeads();
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');

  const handleExport = () => {
    window.open(getExportCsvUrl(), '_blank');
  };

  return (
    <div>
      <Card className="mb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">Pipeline</h2>
          <div className="flex gap-2">
            <Button
              variant={viewMode === 'kanban' ? 'primary' : 'secondary'}
              onClick={() => setViewMode('kanban')}
              className="px-3 py-1.5 text-xs"
            >
              <Kanban className="w-3.5 h-3.5 mr-1" />
              Kanban
            </Button>
            <Button
              variant={viewMode === 'list' ? 'primary' : 'secondary'}
              onClick={() => setViewMode('list')}
              className="px-3 py-1.5 text-xs"
            >
              <List className="w-3.5 h-3.5 mr-1" />
              Lista
            </Button>
            <Button variant="secondary" onClick={handleExport} className="px-3 py-1.5 text-xs">
              <Download className="w-3.5 h-3.5 mr-1" />
              CSV
            </Button>
            <Button variant="secondary" onClick={refetch} disabled={loading} className="px-3 py-1.5 text-xs">
              Actualizar
            </Button>
          </div>
        </div>
      </Card>

      {viewMode === 'kanban' ? (
        <KanbanBoard leads={leads} onLeadClick={setSelectedLead} />
      ) : (
        <div className="text-center py-8 text-slate-500">
          Vista de lista con filtros próximamente
        </div>
      )}

      {selectedLead && (
        <CrmPanel lead={selectedLead} onClose={() => setSelectedLead(null)} />
      )}
    </div>
  );
}
