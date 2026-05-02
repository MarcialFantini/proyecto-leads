import { SearchProfile } from '../entities/SearchProfile';

export interface SearchProfileRepository {
  findAll(): Promise<SearchProfile[]>;
  findById(id: number): Promise<SearchProfile | undefined>;
  save(profile: Omit<SearchProfile, 'id' | 'createdAt'>): Promise<SearchProfile>;
  delete(id: number): Promise<boolean>;
}