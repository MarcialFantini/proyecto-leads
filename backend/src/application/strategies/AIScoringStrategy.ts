import { Lead } from '../../domain/entities/Lead';
import { LeadScore } from '../../domain/entities/LeadScore';
import { ScoringStrategy } from '../../domain/services/ScoringStrategy';
import { ScoreDetail } from '../../domain/value-objects/ScoreDetail';

export class AIScoringStrategy implements ScoringStrategy {
  readonly name = 'ai';

  calculate(lead: Lead): LeadScore {
    const hasAI = !!lead.aiAnalysis;
    const webScore = lead.aiWebScore ?? 0;
    const socialScore = lead.aiSocialScore ?? 0;

    const details: ScoreDetail[] = [];

    if (!hasAI) {
      details.push({
        criterion: 'Análisis IA web',
        weight: 60,
        rawValue: 0,
        normalizedValue: 0,
        contribution: 0,
      });
      details.push({
        criterion: 'Análisis IA social',
        weight: 40,
        rawValue: 0,
        normalizedValue: 0,
        contribution: 0,
      });
    } else {
      const webContribution = Math.round((webScore / 10) * 60);
      const socialContribution = Math.round((socialScore / 10) * 40);

      details.push({
        criterion: 'Análisis IA web',
        weight: 60,
        rawValue: webScore,
        normalizedValue: webScore / 10,
        contribution: webContribution,
      });
      details.push({
        criterion: 'Análisis IA social',
        weight: 40,
        rawValue: socialScore,
        normalizedValue: socialScore / 10,
        contribution: socialContribution,
      });
    }

    const totalScore = hasAI
      ? Math.round((webScore * 0.6) + (socialScore * 0.4))
      : 50; // Default si no hay análisis

    return {
      leadId: lead.id,
      strategy: 'ai',
      score: Math.min(100, Math.max(0, totalScore)),
      details,
      createdAt: new Date(),
    };
  }
}
