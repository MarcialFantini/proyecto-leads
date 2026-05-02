import { Lead } from '../../domain/entities/Lead';
import { LeadScore } from '../../domain/entities/LeadScore';
import { ScoringStrategy } from '../../domain/services/ScoringStrategy';
import { ScoreDetail } from '../../domain/value-objects/ScoreDetail';

export class NoWebsiteMetricsStrategy implements ScoringStrategy {
  readonly name = 'no_web';

  calculate(lead: Lead): LeadScore {
    const details: ScoreDetail[] = [];
    let totalScore = 0;

    // Solo aplica si NO tiene web
    if (lead.hasWebsite) {
      return {
        leadId: lead.id,
        strategy: 'no_web',
        score: 0,
        details: [{
          criterion: 'Tiene página web',
          weight: 100,
          rawValue: true,
          normalizedValue: 0,
          contribution: 0,
        }],
        createdAt: new Date(),
      };
    }

    // Tiene teléfono: +30
    const hasPhone = !!lead.phone;
    const phoneNormalized = hasPhone ? 1 : 0;
    const phoneContribution = phoneNormalized * 30;
    details.push({
      criterion: 'Tiene teléfono',
      weight: 30,
      rawValue: hasPhone,
      normalizedValue: phoneNormalized,
      contribution: phoneContribution,
    });
    totalScore += phoneContribution;

    // Rating alto: +25
    const rating = lead.rating ?? 0;
    const ratingNormalized = Math.min(rating / 5, 1);
    const ratingContribution = Math.round(ratingNormalized * 25);
    details.push({
      criterion: 'Rating alto',
      weight: 25,
      rawValue: rating,
      normalizedValue: ratingNormalized,
      contribution: ratingContribution,
    });
    totalScore += ratingContribution;

    // Muchas reseñas: +25
    const reviews = lead.reviewCount ?? 0;
    const reviewsNormalized = Math.min(reviews / 100, 1);
    const reviewsContribution = Math.round(reviewsNormalized * 25);
    details.push({
      criterion: 'Muchas reseñas',
      weight: 25,
      rawValue: reviews,
      normalizedValue: reviewsNormalized,
      contribution: reviewsContribution,
    });
    totalScore += reviewsContribution;

    // Alta actividad Maps: +20
    const photos = lead.photosCount ?? 0;
    const activityNormalized = Math.min((photos + (lead.rating ?? 0) * 10) / 100, 1);
    const activityContribution = Math.round(activityNormalized * 20);
    details.push({
      criterion: 'Alta actividad en Maps',
      weight: 20,
      rawValue: `${photos} fotos, rating ${lead.rating ?? 'N/A'}`,
      normalizedValue: activityNormalized,
      contribution: activityContribution,
    });
    totalScore += activityContribution;

    return {
      leadId: lead.id,
      strategy: 'no_web',
      score: Math.min(Math.round(totalScore), 100),
      details,
      createdAt: new Date(),
    };
  }
}
