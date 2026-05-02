import { Lead } from '../../domain/entities/Lead';
import { LeadScore } from '../../domain/entities/LeadScore';
import { ScoringStrategy } from '../../domain/services/ScoringStrategy';
import { ScoreDetail } from '../../domain/value-objects/ScoreDetail';
import { ProblemsScoringStrategy } from './ProblemsScoringStrategy';
import { NoWebsiteMetricsStrategy } from './NoWebsiteMetricsStrategy';
import { WithWebsiteMetricsStrategy } from './WithWebsiteMetricsStrategy';

interface Weights {
  problems: number;
  noWeb: number;
  withWeb: number;
}

const DEFAULT_WEIGHTS: Weights = { problems: 0.2, noWeb: 0.4, withWeb: 0.4 };

export class CompositeScoringStrategy implements ScoringStrategy {
  readonly name = 'composite';

  private readonly problemsStrategy = new ProblemsScoringStrategy();
  private readonly noWebStrategy = new NoWebsiteMetricsStrategy();
  private readonly withWebStrategy = new WithWebsiteMetricsStrategy();

  calculate(lead: Lead, weights: Weights = DEFAULT_WEIGHTS): LeadScore {
    const problemsScore = this.problemsStrategy.calculate(lead);
    const noWebScore = this.noWebStrategy.calculate(lead);
    const withWebScore = this.withWebStrategy.calculate(lead);

    // Invertimos problems: menos problemas = mejor
    const invertedProblems = 100 - problemsScore.score;

    // Pesos configurables
    const composite = Math.round(
      invertedProblems * weights.problems +
      noWebScore.score * weights.noWeb +
      withWebScore.score * weights.withWeb
    );

    const maxWeight = weights.problems + weights.noWeb + weights.withWeb;

    const details: ScoreDetail[] = [
      {
        criterion: 'Problemas (invertido)',
        weight: Math.round(weights.problems * 100),
        rawValue: problemsScore.score,
        normalizedValue: invertedProblems / 100,
        contribution: Math.round(invertedProblems * weights.problems * 100 / maxWeight),
      },
      {
        criterion: 'Métricas sin web',
        weight: Math.round(weights.noWeb * 100),
        rawValue: noWebScore.score,
        normalizedValue: noWebScore.score / 100,
        contribution: Math.round(noWebScore.score * weights.noWeb * 100 / maxWeight),
      },
      {
        criterion: 'Métricas con web',
        weight: Math.round(weights.withWeb * 100),
        rawValue: withWebScore.score,
        normalizedValue: withWebScore.score / 100,
        contribution: Math.round(withWebScore.score * weights.withWeb * 100 / maxWeight),
      },
    ];

    return {
      leadId: lead.id,
      strategy: 'composite',
      score: Math.min(composite, 100),
      details,
      createdAt: new Date(),
    };
  }
}
