import { Lead } from '../../../domain/entities/Lead';
import { LeadCard } from './LeadCard';

interface LeadListProps {
  leads: Lead[];
  onDelete: (id: number) => void;
  onEnrich: (id: number) => void;
  onScore: (id: number) => void;
  onAddTag: (id: number, tag: string) => void;
  onRemoveTag: (id: number, tag: string) => void;
  onAddNote: (id: number, note: string) => void;
  onSetReminder: (id: number, date: string) => void;
  enrichingId?: number | null;
  scoringId?: number | null;
}

export function LeadList({
  leads,
  onDelete,
  onEnrich,
  onScore,
  onAddTag,
  onRemoveTag,
  onAddNote,
  onSetReminder,
  enrichingId,
  scoringId,
}: LeadListProps) {
  if (leads.length === 0) {
    return (
      <div className="text-center py-12 text-slate-500">
        No hay leads guardados todavía.
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {leads.map((lead) => (
        <LeadCard
          key={lead.id}
          lead={lead}
          onDelete={onDelete}
          onEnrich={onEnrich}
          onScore={onScore}
          onAddTag={onAddTag}
          onRemoveTag={onRemoveTag}
          onAddNote={onAddNote}
          onSetReminder={onSetReminder}
          enrichingId={enrichingId}
          scoringId={scoringId}
        />
      ))}
    </div>
  );
}
