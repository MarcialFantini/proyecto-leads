import { Lead } from '../../domain/entities/Lead';
import { LeadAnalysisService } from '../../domain/services/LeadAnalysisService';
import { Analysis } from '../../domain/entities/Analysis';

/**
 * Stub implementation — returns placeholder analysis.
 * Swap this with OpenAI/Gemini/Ollama adapter when ready.
 */
export class StubAnalysisAdapter implements LeadAnalysisService {
  async analyze(lead: Lead): Promise<Omit<Analysis, 'id' | 'leadId'>> {
    return {
      summary: `Análisis pendiente para ${lead.name}. El módulo de IA será habilitado próximamente.`,
      strengths: ['Información pendiente de análisis con IA'],
      weaknesses: ['Información pendiente de análisis con IA'],
      recommendation: 'Habilitá el módulo de IA para obtener un análisis detallado de este lead.',
      analyzedAt: new Date(),
    };
  }
}
