import { Lead } from '../entities/Lead';
import { SearchQuery } from '../entities/SearchQuery';

export interface MapsSearchService {
  search(query: SearchQuery): Promise<Lead[]>;
}
