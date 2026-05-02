import { Lead } from '../../domain/entities/Lead';
import { LeadScore } from '../../domain/entities/LeadScore';
import { ScoringStrategy } from '../../domain/services/ScoringStrategy';
import { ScoreDetail } from '../../domain/value-objects/ScoreDetail';

export class ProblemsScoringStrategy implements ScoringStrategy {
  readonly name = 'problems';

  calculate(lead: Lead): LeadScore {
    const details: ScoreDetail[] = [];
    let totalScore = 0;

    // Sin web: +25
    const noWeb = !lead.hasWebsite;
    const webContribution = noWeb ? 25 : 0;
    details.push({
      criterion: 'Sin página web',
      weight: 25,
      rawValue: noWeb,
      normalizedValue: noWeb ? 1 : 0,
      contribution: webContribution,
    });
    totalScore += webContribution;

    // Sin teléfono: +20
    const noPhone = !lead.phone;
    const phoneContribution = noPhone ? 20 : 0;
    details.push({
      criterion: 'Sin teléfono',
      weight: 20,
      rawValue: noPhone,
      normalizedValue: noPhone ? 1 : 0,
      contribution: phoneContribution,
    });
    totalScore += phoneContribution;

    // Rating bajo (< 3.5): +20
    const lowRating = lead.rating !== undefined && lead.rating < 3.5;
    const ratingContribution = lowRating ? 20 : 0;
    details.push({
      criterion: 'Rating bajo (< 3.5)',
      weight: 20,
      rawValue: lead.rating ?? 'N/A',
      normalizedValue: lowRating ? 1 : 0,
      contribution: ratingContribution,
    });
    totalScore += ratingContribution;

    // Poca info (< 10 reseñas): +15
    const lowReviews = !lead.reviewCount || lead.reviewCount < 10;
    const reviewContribution = lowReviews ? 15 : 0;
    details.push({
      criterion: 'Poca información (< 10 reseñas)',
      weight: 15,
      rawValue: lead.reviewCount ?? 0,
      normalizedValue: lowReviews ? 1 : 0,
      contribution: reviewContribution,
    });
    totalScore += reviewContribution;

    // Web no responde: +10
    const webDown = lead.hasWebsite && !lead.isWebsiteReachable;
    const webDownContribution = webDown ? 10 : 0;
    details.push({
      criterion: 'Web no responde',
      weight: 10,
      rawValue: webDown,
      normalizedValue: webDown ? 1 : 0,
      contribution: webDownContribution,
    });
    totalScore += webDownContribution;

    // Sin fotos (< 5): +10
    const noPhotos = !lead.photosCount || lead.photosCount < 5;
    const photosContribution = noPhotos ? 10 : 0;
    details.push({
      criterion: 'Sin fotos (< 5)',
      weight: 10,
      rawValue: lead.photosCount ?? 0,
      normalizedValue: noPhotos ? 1 : 0,
      contribution: photosContribution,
    });
    totalScore += photosContribution;

    return {
      leadId: lead.id,
      strategy: 'problems',
      score: Math.min(Math.round(totalScore), 100),
      details,
      createdAt: new Date(),
    };
  }
}
