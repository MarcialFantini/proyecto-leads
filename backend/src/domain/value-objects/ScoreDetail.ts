export interface ScoreDetail {
  criterion: string;
  weight: number;
  rawValue: string | number | boolean;
  normalizedValue: number;
  contribution: number;
}
