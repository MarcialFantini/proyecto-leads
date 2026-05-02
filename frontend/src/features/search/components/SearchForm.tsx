import { useState, FormEvent } from 'react';
import { Input } from '../../../shared/components/Input';
import { Button } from '../../../shared/components/Button';
import { Search } from 'lucide-react';

interface SearchFormProps {
  onSubmit: (data: { type: string; region: string }) => void;
  loading: boolean;
}

export function SearchForm({ onSubmit, loading }: SearchFormProps) {
  const [type, setType] = useState('');
  const [region, setRegion] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!type.trim()) return;
    onSubmit({ type: type.trim(), region: region.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 items-end">
      <div className="flex-1 w-full">
        <Input
          label="Tipo de negocio *"
          placeholder="Ej: restaurantes, dentistas, gimnasios..."
          value={type}
          onChange={(e) => setType(e.target.value)}
          required
        />
      </div>
      <div className="flex-1 w-full">
        <Input
          label="Región (opcional)"
          placeholder="Ej: Buenos Aires, Madrid..."
          value={region}
          onChange={(e) => setRegion(e.target.value)}
        />
      </div>
      <Button type="submit" disabled={loading} className="w-full sm:w-auto">
        <Search className="w-4 h-4 inline mr-1" />
        {loading ? 'Buscando...' : 'Buscar'}
      </Button>
    </form>
  );
}
