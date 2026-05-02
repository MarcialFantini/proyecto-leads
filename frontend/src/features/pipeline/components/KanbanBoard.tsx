import { Lead, LeadStage, STAGE_LABELS } from '../../../domain/entities/Lead';
import { usePipeline } from '../hooks/usePipeline';

interface KanbanBoardProps {
  leads: Lead[];
  onLeadClick: (lead: Lead) => void;
}

const KANBAN_STAGES: LeadStage[] = ['cold', 'scored', 'viewed', 'analyzed', 'contacted', 'interested', 'proposal', 'won', 'lost'];

export function KanbanBoard({ leads, onLeadClick }: KanbanBoardProps) {
  const { moveStage, loading } = usePipeline();

  const handleDrop = async (e: React.DragEvent, targetStage: LeadStage) => {
    e.preventDefault();
    const leadId = Number(e.dataTransfer.getData('leadId'));
    if (leadId && targetStage) {
      await moveStage(leadId, targetStage);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return (
    <div className="flex gap-3 overflow-x-auto pb-4">
      {KANBAN_STAGES.map((stage) => {
        const stageLeads = leads.filter((l) => l.stage === stage);
        return (
          <div
            key={stage}
            className="min-w-[240px] w-[240px] bg-slate-100 rounded-xl p-3 flex-shrink-0"
            onDrop={(e) => handleDrop(e, stage)}
            onDragOver={handleDragOver}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-700">{STAGE_LABELS[stage]}</h3>
              <span className="text-xs bg-slate-200 text-slate-600 rounded-full px-2 py-0.5">
                {stageLeads.length}
              </span>
            </div>

            <div className="space-y-2">
              {stageLeads.map((lead) => (
                <div
                  key={lead.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('leadId', String(lead.id))}
                  onClick={() => onLeadClick(lead)}
                  className={`bg-white rounded-lg p-3 shadow-sm border border-slate-200 cursor-pointer hover:shadow-md transition-shadow ${
                    loading ? 'opacity-50' : ''
                  }`}
                >
                  <p className="text-sm font-medium text-slate-800 truncate">{lead.name}</p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{lead.type}</p>
                  <div className="flex items-center gap-2 mt-2 text-xs">
                    {lead.rating && (
                      <span className="text-amber-600">★ {lead.rating}</span>
                    )}
                    {lead.hasWebsite && (
                      <span className="text-emerald-600">🌐</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
