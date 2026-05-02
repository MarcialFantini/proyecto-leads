import { Lead, LeadScoreDTO, SocialLinks } from '../../../domain/entities/Lead';
import { Button } from '../../../shared/components/Button';
import { ScoreBadge } from '../../scoring/components/ScoreBadge';
import { EnrichButton } from '../../enrichment/components/EnrichButton';
import { LeadTags } from './LeadTags';
import { LeadNotes } from './LeadNotes';
import { Star, MapPin, Phone, ExternalLink, Trash2, Globe, Wifi, WifiOff, BarChart3, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

interface LeadCardProps {
  lead: Lead;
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

function getCompositeScore(scores?: LeadScoreDTO[]): number | null {
  if (!scores || scores.length === 0) return null;
  const composite = scores.find((s) => s.strategy === 'composite');
  return composite ? composite.score : null;
}

function getStrategyScore(scores: LeadScoreDTO[], strategy: string): number | null {
  const s = scores.find((sc) => sc.strategy === strategy);
  return s ? s.score : null;
}

export function LeadCard({
  lead,
  onDelete,
  onEnrich,
  onScore,
  onAddTag,
  onRemoveTag,
  onAddNote,
  onSetReminder,
  enrichingId,
  scoringId,
}: LeadCardProps) {
  const compositeScore = getCompositeScore(lead.scores);
  const problemsScore = lead.scores ? getStrategyScore(lead.scores, 'problems') : null;
  const noWebScore = lead.scores ? getStrategyScore(lead.scores, 'no_web') : null;
  const withWebScore = lead.scores ? getStrategyScore(lead.scores, 'with_web') : null;
  const isEnriching = enrichingId === lead.id;
  const isScoring = scoringId === lead.id;
  const [expanded, setExpanded] = useState(false);

  // Default values for new fields
  const tags = lead.tags || [];
  const notes = lead.notes || [];
  const reminderAt = lead.reminderAt;
  const socialLinks = lead.socialLinks as SocialLinks | undefined;
  const email = lead.email;

  return (
    <div className="flex flex-col gap-3 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-800">{lead.name}</h3>
            {compositeScore !== null && (
              <ScoreBadge score={compositeScore} label="Score" />
            )}
          </div>
          <div className="flex items-center gap-1 text-sm text-slate-500 mt-1">
            <MapPin className="w-3.5 h-3.5" />
            {lead.address}
          </div>
          <div className="flex flex-wrap gap-3 mt-2 text-sm">
            {lead.phone && (
              <span className="flex items-center gap-1 text-slate-600">
                <Phone className="w-3.5 h-3.5" />
                {lead.phone}
              </span>
            )}
            {lead.rating && (
              <span className="flex items-center gap-1 text-amber-600">
                <Star className="w-3.5 h-3.5 fill-current" />
                {lead.rating}
              </span>
            )}
            {lead.reviewCount !== undefined && (
              <span className="text-xs text-slate-500">
                {lead.reviewCount} reseñas
              </span>
            )}
            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
              {lead.type}
            </span>
            {lead.region && (
              <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs">
                {lead.region}
              </span>
            )}
            {/* Tags inline */}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="px-1.5 py-0.5 bg-purple-50 text-purple-700 rounded text-xs"
                  >
                    {tag}
                  </span>
                ))}
                {tags.length > 3 && (
                  <button
                    onClick={() => setExpanded(!expanded)}
                    className="text-xs text-purple-600 flex items-center"
                  >
                    +{tags.length - 3} {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {lead.websiteUrl && (
            <a
              href={lead.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-500 hover:text-slate-700"
              title={lead.websiteUrl}
            >
              <Globe className="w-4 h-4" />
            </a>
          )}
          {lead.enrichedAt && (
            lead.isWebsiteReachable
              ? <span title="Web responde"><Wifi className="w-4 h-4 text-emerald-500" /></span>
              : lead.websiteUrl
                ? <span title="Web no responde"><WifiOff className="w-4 h-4 text-red-400" /></span>
                : null
          )}
          {lead.mapsUrl && (
            <a
              href={lead.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1"
            >
              <ExternalLink className="w-4 h-4" />
              Maps
            </a>
          )}
          <Button
            variant="danger"
            onClick={() => onDelete(lead.id)}
            className="px-2 py-1.5"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <EnrichButton
          loading={isEnriching}
          enriched={!!lead.enrichedAt}
          onClick={() => onEnrich(lead.id)}
        />

        {lead.enrichedAt && !lead.scores?.length && (
          <Button
            variant="secondary"
            onClick={() => onScore(lead.id)}
            disabled={isScoring}
            className="px-2 py-1.5 text-xs"
          >
            {isScoring ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <BarChart3 className="w-3.5 h-3.5" />
            )}
            Calcular Score
          </Button>
        )}

        {problemsScore !== null && (
          <ScoreBadge score={problemsScore} label="Problemas" />
        )}
        {noWebScore !== null && noWebScore > 0 && (
          <ScoreBadge score={noWebScore} label="Sin web" />
        )}
        {withWebScore !== null && withWebScore > 0 && (
          <ScoreBadge score={withWebScore} label="Con web" />
        )}
      </div>

      {/* Tags y Notes expandidos */}
      {(expanded || tags.length > 0 || reminderAt) && (
        <div className="border-t border-slate-100 pt-3 flex flex-col gap-3">
          <LeadTags
            tags={tags}
            onAddTag={(tag) => onAddTag(lead.id, tag)}
            onRemoveTag={(tag) => onRemoveTag(lead.id, tag)}
          />
          <LeadNotes
            notes={notes}
            onAddNote={(note) => onAddNote(lead.id, note)}
            reminderAt={reminderAt}
            onSetReminder={(date) => onSetReminder(lead.id, date)}
          />
        </div>
      )}

      {lead.scores && lead.scores.length > 0 && (
        <details className="group">
          <summary className="text-xs text-blue-600 cursor-pointer hover:text-blue-800">
            Ver desglose de scores
          </summary>
          <div className="mt-2 space-y-2 border-t border-slate-100 pt-2">
            {lead.scores.map((s) => (
              <div key={s.strategy} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">
                    {s.strategy === 'problems' ? 'Problemas' :
                     s.strategy === 'no_web' ? 'Métricas sin web' :
                     s.strategy === 'with_web' ? 'Métricas con web' :
                     'Compuesto'}
                  </span>
                  <span className="text-xs font-bold text-slate-800">{Math.round(s.score)}</span>
                </div>
                <div className="space-y-0.5">
                  {s.details.map((d, i) => {
                    const maxPossible = d.weight;
                    const pct = maxPossible > 0 ? (d.contribution / maxPossible) * 100 : 0;
                    return (
                      <div key={i} className="flex items-center gap-1 text-xs">
                        <span className="w-28 text-slate-500 truncate" title={d.criterion}>
                          {d.criterion}
                        </span>
                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pct >= 70 ? 'bg-emerald-400' : pct >= 40 ? 'bg-amber-400' : 'bg-red-400'
                            }`}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                        <span className="w-6 text-right text-slate-600">{d.contribution}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
