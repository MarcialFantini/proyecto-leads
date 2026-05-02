interface ScoreBarProps {
  score: number;
  label: string;
  showValue?: boolean;
}

function getBarColor(score: number): string {
  if (score >= 70) return 'bg-emerald-500';
  if (score >= 40) return 'bg-amber-500';
  return 'bg-red-500';
}

export function ScoreBar({ score, label, showValue = true }: ScoreBarProps) {
  const rounded = Math.round(score);

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-28 text-slate-600 truncate text-xs" title={label}>
        {label}
      </span>
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${getBarColor(score)}`}
          style={{ width: `${Math.min(rounded, 100)}%` }}
        />
      </div>
      {showValue && (
        <span className="w-8 text-right text-xs font-medium text-slate-700">{rounded}</span>
      )}
    </div>
  );
}
