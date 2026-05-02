import { Lead } from '../../domain/entities/Lead';
import { LeadScore } from '../../domain/entities/LeadScore';
import { ScoringStrategy } from '../../domain/services/ScoringStrategy';
import { ScoreDetail } from '../../domain/value-objects/ScoreDetail';

export class VisualScoringStrategy implements ScoringStrategy {
  readonly name = 'visual';

  calculate(lead: Lead): LeadScore {
    const hasScreenshot = !!lead.screenshotPath;
    const visualScore = lead.visualScore ?? 0;

    const details: ScoreDetail[] = [];

    if (!hasScreenshot) {
      details.push({
        criterion: 'Screenshot disponible',
        weight: 50,
        rawValue: 0,
        normalizedValue: 0,
        contribution: 0,
      });
    } else {
      details.push({
        criterion: 'Screenshot disponible',
        weight: 20,
        rawValue: 1,
        normalizedValue: 1,
        contribution: 20,
      });
      details.push({
        criterion: 'CTA detectado',
        weight: 30,
        rawValue: visualScore >= 65 ? 1 : 0,
        normalizedValue: visualScore >= 65 ? 1 : 0,
        contribution: visualScore >= 65 ? 30 : 0,
      });
      details.push({
        criterion: 'Formulario detectado',
        weight: 25,
        rawValue: visualScore >= 60 ? 1 : 0,
        normalizedValue: visualScore >= 60 ? 1 : 0,
        contribution: visualScore >= 60 ? 25 : 0,
      });
      details.push({
        criterion: 'Precios visible',
        weight: 25,
        rawValue: visualScore >= 70 ? 1 : 0,
        normalizedValue: visualScore >= 70 ? 1 : 0,
        contribution: visualScore >= 70 ? 25 : 0,
      });
    }

    const score = hasScreenshot ? visualScore : 50;

    return {
      leadId: lead.id,
      strategy: 'visual',
      score,
      details,
      createdAt: new Date(),
    };
  }
}