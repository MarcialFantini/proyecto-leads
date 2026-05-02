interface ScoreBadgeProps {
  score: number;
  label?: string;
  size?: 'sm' | 'md';
}

function getColor(score: number): string {
  if (score >= 70) return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  if (score >= 40) return 'bg-amber-100 text-amber-700 border-amber-200';
  return 'bg-red-100 text-red-700 border-red-200';
}

function getDotColor(score: number): string {
  if (score >= 70) return 'bg-emerald-500';
  if (score >= 40) return 'bg-amber-500';
  return 'bg-red-500';
}

export function ScoreBadge({ score, label, size = 'sm' }: ScoreBadgeProps) {
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm';
  const rounded = Math.round(score);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium ${getColor(score)} ${sizeClass}`}
      title={label ? `${label}: ${rounded}` : undefined}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${getDotColor(score)}`} />
      {label ? `${label} ${rounded}` : rounded}
    </span>
  );
}
