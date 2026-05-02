import { LeadScoreDTO } from '../../../domain/entities/Lead';
import { ScoreBar } from './ScoreBar';

interface ScoreBreakdownProps {
  score: LeadScoreDTO;
}

const strategyLabels: Record<string, string> = {
  problems: 'Problemas',
  no_web: 'Sin web',
  with_web: 'Con web',
  composite: 'Compuesto',
};

export function ScoreBreakdown({ score }: ScoreBreakdownProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-slate-700">
          {strategyLabels[score.strategy] ?? score.strategy}
        </span>
        <span className="text-xs font-bold text-slate-800">{Math.round(score.score)}</span>
      </div>
      {score.details.map((d, i) => (
        <ScoreBar
          key={i}
          label={d.criterion}
          score={d.contribution}
          showValue
        />
      ))}
    </div>
  );
}
