import { Lead } from '../../../domain/entities/Lead';
import { Card } from '../../../shared/components/Card';
import { Star, MapPin, Phone, ExternalLink } from 'lucide-react';

interface SearchResultsProps {
  leads: Lead[];
}

export function SearchResults({ leads }: SearchResultsProps) {
  if (leads.length === 0) return null;

  return (
    <div className="mt-6">
      <h2 className="text-lg font-semibold text-slate-800 mb-3">
        Resultados ({leads.length})
      </h2>
      <div className="grid gap-3">
        {leads.map((lead) => (
          <Card key={lead.id} className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <h3 className="font-semibold text-slate-800">{lead.name}</h3>
              <div className="flex items-center gap-1 text-sm text-slate-500 mt-1">
                <MapPin className="w-3.5 h-3.5" />
                {lead.address}
              </div>
              <div className="flex flex-wrap gap-3 mt-2 text-sm">
                {lead.phone && (
                  <span className="flex items-center gap-1 text-slate-600">
                    <Phone className="w-3.5 h-3.5" />
                    {lead.phone}
                  </span>
                )}
                {lead.rating && (
                  <span className="flex items-center gap-1 text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {lead.rating}
                  </span>
                )}
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                  {lead.type}
                </span>
                {lead.region && (
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs">
                    {lead.region}
                  </span>
                )}
              </div>
            </div>
            {lead.mapsUrl && (
              <a
                href={lead.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1 shrink-0"
              >
                <ExternalLink className="w-4 h-4" />
                Ver en Maps
              </a>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
