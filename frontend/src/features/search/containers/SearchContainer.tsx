import { Card } from '../../../shared/components/Card';
import { SearchForm } from '../components/SearchForm';
import { SearchResults } from '../components/SearchResults';
import { useSearch } from '../hooks/useSearch';

export function SearchContainer() {
  const { leads, loading, error, execute } = useSearch();

  const handleSearch = (data: { type: string; region: string }) => {
    execute({
      type: data.type,
      region: data.region || undefined,
      maxResults: 20,
    });
  };

  return (
    <div>
      <Card>
        <h2 className="text-lg font-semibold text-slate-800 mb-4">
          Buscar leads en Google Maps
        </h2>
        <SearchForm onSubmit={handleSearch} loading={loading} />
      </Card>

      {error && (
        <div className="mt-4 p-4 bg-red-50 text-red-700 rounded-lg border border-red-200">
          {error}
        </div>
      )}

      <SearchResults leads={leads} />
    </div>
  );
}
