import { Lead } from '../../domain/entities/Lead';
import { LeadScore } from '../../domain/entities/LeadScore';
import { ScoringStrategy } from '../../domain/services/ScoringStrategy';
import { ScoreDetail } from '../../domain/value-objects/ScoreDetail';

export class WithWebsiteMetricsStrategy implements ScoringStrategy {
  readonly name = 'with_web';

  calculate(lead: Lead): LeadScore {
    const details: ScoreDetail[] = [];
    let totalScore = 0;

    // Solo aplica si TIENE web
    if (!lead.hasWebsite) {
      return {
        leadId: lead.id,
        strategy: 'with_web',
        score: 0,
        details: [{
          criterion: 'No tiene página web',
          weight: 100,
          rawValue: false,
          normalizedValue: 0,
          contribution: 0,
        }],
        createdAt: new Date(),
      };
    }

    // Web responde: +25
    const webUp = lead.isWebsiteReachable;
    const webUpNormalized = webUp ? 1 : 0;
    const webUpContribution = webUpNormalized * 25;
    details.push({
      criterion: 'Web responde',
      weight: 25,
      rawValue: webUp,
      normalizedValue: webUpNormalized,
      contribution: webUpContribution,
    });
    totalScore += webUpContribution;

    // Tiene HTTPS: +15
    const hasHttps = lead.websiteUrl?.startsWith('https') ?? false;
    const httpsNormalized = hasHttps ? 1 : 0;
    const httpsContribution = httpsNormalized * 15;
    details.push({
      criterion: 'Tiene HTTPS',
      weight: 15,
      rawValue: hasHttps,
      normalizedValue: httpsNormalized,
      contribution: httpsContribution,
    });
    totalScore += httpsContribution;

    // Velocidad web: +15
    const responseTime = lead.websiteResponseTimeMs ?? 9999;
    let speedNormalized = 0;
    if (responseTime < 1000) speedNormalized = 1;
    else if (responseTime < 3000) speedNormalized = 0.5;
    const speedContribution = Math.round(speedNormalized * 15);
    details.push({
      criterion: 'Velocidad web',
      weight: 15,
      rawValue: responseTime,
      normalizedValue: speedNormalized,
      contribution: speedContribution,
    });
    totalScore += speedContribution;

    // Tiene teléfono: +15
    const hasPhone = !!lead.phone;
    const phoneNormalized = hasPhone ? 1 : 0;
    const phoneContribution = phoneNormalized * 15;
    details.push({
      criterion: 'Tiene teléfono',
      weight: 15,
      rawValue: hasPhone,
      normalizedValue: phoneNormalized,
      contribution: phoneContribution,
    });
    totalScore += phoneContribution;

    // Rating alto: +15
    const rating = lead.rating ?? 0;
    const ratingNormalized = Math.min(rating / 5, 1);
    const ratingContribution = Math.round(ratingNormalized * 15);
    details.push({
      criterion: 'Rating alto',
      weight: 15,
      rawValue: rating,
      normalizedValue: ratingNormalized,
      contribution: ratingContribution,
    });
    totalScore += ratingContribution;

    // Muchas reseñas: +15
    const reviews = lead.reviewCount ?? 0;
    const reviewsNormalized = Math.min(reviews / 100, 1);
    const reviewsContribution = Math.round(reviewsNormalized * 15);
    details.push({
      criterion: 'Muchas reseñas',
      weight: 15,
      rawValue: reviews,
      normalizedValue: reviewsNormalized,
      contribution: reviewsContribution,
    });
    totalScore += reviewsContribution;

    return {
      leadId: lead.id,
      strategy: 'with_web',
      score: Math.min(Math.round(totalScore), 100),
      details,
      createdAt: new Date(),
    };
  }
}
