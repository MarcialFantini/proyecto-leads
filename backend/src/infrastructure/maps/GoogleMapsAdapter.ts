import { Lead } from '../../domain/entities/Lead';
import { SearchQuery } from '../../domain/entities/SearchQuery';
import { MapsSearchService } from '../../domain/services/MapsSearchService';
import { LeadStage } from '../../domain/value-objects/LeadStage';

interface PlacesApiResponse {
  places?: Array<{
    displayName?: { text?: string };
    formattedAddress?: string;
    internationalPhoneNumber?: string;
    rating?: number;
    userRatingCount?: number;
    photos?: unknown[];
    websiteUri?: string;
    googleMapsUri?: string;
  }>;
}

export class GoogleMapsAdapter implements MapsSearchService {
  private readonly apiKey: string;
  private readonly baseUrl = 'https://places.googleapis.com/v1/places:searchText';

  constructor() {
    const key = process.env.GOOGLE_MAPS_API_KEY;
    if (!key) {
      throw new Error('GOOGLE_MAPS_API_KEY no está configurada en las variables de entorno');
    }
    this.apiKey = key;
  }

  async search(query: SearchQuery): Promise<Lead[]> {
    const textQuery = query.region
      ? `${query.type} en ${query.region}`
      : query.type;

    const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.internationalPhoneNumber,places.rating,places.userRatingCount,places.photos,places.websiteUri,places.googleMapsUri',
      },
      body: JSON.stringify({
        textQuery,
        pageSize: Math.min(query.maxResults ?? 20, 20),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Google Places API error: ${response.status} ${errorText}`);
    }

    const data = (await response.json()) as PlacesApiResponse;

    return (data.places ?? []).map((place, index) => ({
      id: -index, // placeholder, se reemplaza al guardar en DB
      name: place.displayName?.text ?? 'Sin nombre',
      address: place.formattedAddress ?? 'Sin dirección',
      phone: place.internationalPhoneNumber,
      rating: place.rating,
      type: query.type,
      region: query.region,
      mapsUrl: place.googleMapsUri ?? '',
      websiteUrl: place.websiteUri,
      hasWebsite: !!place.websiteUri,
      isWebsiteReachable: false, // se determina en enriquecimiento
      stage: LeadStage.COLD,
      reviewCount: place.userRatingCount,
      photosCount: place.photos?.length,
      websiteResponseTimeMs: undefined,
      enrichedAt: undefined,
      tags: [],
      notes: [],
      socialLinks: undefined,
      email: undefined,
      createdAt: new Date(),
    }));
  }
}
