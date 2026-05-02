export interface ScoringProfile {
  id: string;
  name: string;
  weights: {
    problems: number;   // 0-1, default 0.2
    noWeb: number;    // 0-1, default 0.4
    withWeb: number;  // 0-1, default 0.4
  };
  autoCalculate: boolean;  // Auto-calcular después de enriquecer
}

export const DEFAULT_SCORING_PROFILES: ScoringProfile[] = [
  {
    id: 'default',
    name: 'Default',
    weights: { problems: 0.2, noWeb: 0.4, withWeb: 0.4 },
    autoCalculate: false,
  },
  {
    id: 'high-volume',
    name: ' Alto volumen',
    weights: { problems: 0.1, noWeb: 0.6, withWeb: 0.3 },
    autoCalculate: true,
  },
  {
    id: 'quality',
    name: 'Calidad',
    weights: { problems: 0.3, noWeb: 0.3, withWeb: 0.4 },
    autoCalculate: true,
  },
];

export function calculateCompositeScore(
  problemsScore: number,
  noWebScore: number,
  withWebScore: number,
  weights: ScoringProfile['weights']
): number {
  const invertedProblems = 100 - problemsScore;
  return Math.round(
    invertedProblems * weights.problems +
    noWebScore * weights.noWeb +
    withWebScore * weights.withWeb
  );
}