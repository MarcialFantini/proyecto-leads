import { LeadScoreDTO } from '../../../domain/entities/Lead';
import { ScoreBadge } from './ScoreBadge';
import { ScoreBreakdown } from './ScoreBreakdown';

interface LeadScoresCardProps {
  scores: LeadScoreDTO[];
}

const strategyOrder = ['composite', 'problems', 'no_web', 'with_web'];
const strategyLabels: Record<string, string> = {
  problems: 'Problemas',
  no_web: 'Sin web',
  with_web: 'Con web',
  composite: 'Compuesto',
};

export function LeadScoresCard({ scores }: LeadScoresCardProps) {
  const sorted = [...scores].sort(
    (a, b) => strategyOrder.indexOf(a.strategy) - strategyOrder.indexOf(b.strategy)
  );
  const composite = scores.find((s) => s.strategy === 'composite');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {sorted.map((s) => (
          <ScoreBadge
            key={s.strategy}
            score={s.score}
            label={strategyLabels[s.strategy] ?? s.strategy}
            size="md"
          />
        ))}
      </div>

      {composite && (
        <div>
          <h4 className="text-xs font-semibold text-slate-600 mb-2">Desglose compuesto</h4>
          <ScoreBreakdown score={composite} />
        </div>
      )}

      <details className="group">
        <summary className="text-xs text-blue-600 cursor-pointer hover:text-blue-800">
          Ver desglose por estrategia
        </summary>
        <div className="mt-2 space-y-3">
          {sorted
            .filter((s) => s.strategy !== 'composite')
            .map((s) => (
              <div key={s.strategy}>
                <ScoreBreakdown score={s} />
              </div>
            ))}
        </div>
      </details>
    </div>
  );
}
