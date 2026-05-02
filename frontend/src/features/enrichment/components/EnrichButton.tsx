import { Button } from '../../../shared/components/Button';
import { Zap, Loader2, CheckCircle } from 'lucide-react';

interface EnrichButtonProps {
  loading?: boolean;
  enriched?: boolean;
  onClick: () => void;
}

export function EnrichButton({ loading, enriched, onClick }: EnrichButtonProps) {
  if (enriched) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
        <CheckCircle className="w-3.5 h-3.5" />
        Enriquecido
      </span>
    );
  }

  return (
    <Button
      variant="secondary"
      onClick={onClick}
      disabled={loading}
      className="px-2 py-1.5 text-xs"
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <Zap className="w-3.5 h-3.5" />
      )}
      Enriquecer
    </Button>
  );
}
