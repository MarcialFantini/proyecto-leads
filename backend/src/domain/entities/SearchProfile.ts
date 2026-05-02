export interface SearchFilters {
  ratingMin?: number;
  reviewCountMin?: number;
  hasWeb?: boolean;
}

export interface SearchProfile {
  id: number;
  name: string;
  queryType: string;
  queryRegion?: string;
  filters: SearchFilters;
  radiusKm?: number;
  createdAt: Date;
}