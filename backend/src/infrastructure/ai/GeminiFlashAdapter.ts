import fs from 'fs';
import path from 'path';

export interface GeminiAnalysisResult {
  webScore: number;        // 1-10
  socialScore: number;     // 1-10
  hasCTA: boolean;
  hasContactInfo: boolean;
  hasPricing: boolean;
  hasSocialLinks: boolean;
  designQuality: 'poor' | 'fair' | 'good' | 'excellent';
  professionalism: number; // 1-10
  mobileFriendly: boolean;
  reasoning: string;       // Explicación del análisis
  recommendations: string[]; // Sugerencias de mejora
}

export interface GeminiImageAdapter {
  analyzeImage(imagePath: string, context?: string): Promise<GeminiAnalysisResult>;
  analyzeImageUrl(imageUrl: string, context?: string): Promise<GeminiAnalysisResult>;
}

export class GeminiFlashAdapter implements GeminiImageAdapter {
  private readonly apiKey: string;
  private readonly baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

  constructor() {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY no está configurada. Obtenela gratis en https://aistudio.google.com');
    }
    this.apiKey = key;
  }

  async analyzeImage(imagePath: string, context = ''): Promise<GeminiAnalysisResult> {
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');
    const mimeType = this.getMimeType(imagePath);

    return this.callGemini(base64Image, mimeType, context);
  }

  async analyzeImageUrl(imageUrl: string, context = ''): Promise<GeminiAnalysisResult> {
    // Download image first
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    const base64Image = buffer.toString('base64');
    const mimeType = response.headers.get('content-type') || 'image/png';

    return this.callGemini(base64Image, mimeType, context);
  }

  private async callGemini(
    base64Image: string,
    mimeType: string,
    context: string
  ): Promise<GeminiAnalysisResult> {
    const prompt = this.buildPrompt(context);

    const body = {
      contents: [
        {
          parts: [
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Image,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1024,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'object',
          properties: {
            webScore: { type: 'integer', description: 'Score del 1 al 10 para la página web' },
            socialScore: { type: 'integer', description: 'Score del 1 al 10 para la presencia en redes sociales' },
            hasCTA: { type: 'boolean', description: 'Tiene un call-to-action claro' },
            hasContactInfo: { type: 'boolean', description: 'Muestra información de contacto' },
            hasPricing: { type: 'boolean', description: 'Muestra precios o tarifas' },
            hasSocialLinks: { type: 'boolean', description: 'Tiene links a redes sociales' },
            designQuality: {
              type: 'string',
              enum: ['poor', 'fair', 'good', 'excellent'],
              description: 'Calidad del diseño visual',
            },
            professionalism: { type: 'integer', description: 'Nivel de profesionalismo del 1 al 10' },
            mobileFriendly: { type: 'boolean', description: 'Parece optimizado para móvil' },
            reasoning: { type: 'string', description: 'Explicación detallada del análisis' },
            recommendations: {
              type: 'array',
              items: { type: 'string' },
              description: 'Lista de sugerencias de mejora',
            },
          },
          required: [
            'webScore',
            'socialScore',
            'hasCTA',
            'hasContactInfo',
            'hasPricing',
            'hasSocialLinks',
            'designQuality',
            'professionalism',
            'mobileFriendly',
            'reasoning',
            'recommendations',
          ],
        },
      },
    };

    const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      throw new Error('Gemini returned empty response');
    }

    try {
      const result = JSON.parse(text) as GeminiAnalysisResult;
      return this.validateResult(result);
    } catch (e) {
      // Fallback if JSON parsing fails
      return this.parseFallback(text);
    }
  }

  private buildPrompt(context: string): string {
    return `Analizá esta captura de pantalla de una página web de negocio.

${context ? `Contexto adicional: ${context}` : ''}

Evaluá los siguientes aspectos y devolvé un JSON con:
- webScore (1-10): Qué tan profesional y completa es la página web
- socialScore (1-10): Qué tan buena es la presencia en redes sociales (si se ven links, logos, etc)
- hasCTA: Si hay un call-to-action claro (botón de contacto, comprar, etc)
- hasContactInfo: Si muestra teléfono, email, dirección
- hasPricing: Si muestra precios o tarifas
- hasSocialLinks: Si tiene links a redes sociales (Facebook, Instagram, LinkedIn)
- designQuality: Calidad del diseño (poor/fair/good/excellent)
- professionalism: Nivel de profesionalismo general (1-10)
- mobileFriendly: Si parece optimizado para móvil
- reasoning: Explicación detallada de tu análisis en español
- recommendations: Lista de 2-4 sugerencias concretas de mejora

Sé objetivo y consistente. Un score de 1 es terrible, 10 es excelente.`;
  }

  private validateResult(result: GeminiAnalysisResult): GeminiAnalysisResult {
    // Clamp scores to 1-10
    result.webScore = Math.max(1, Math.min(10, result.webScore));
    result.socialScore = Math.max(1, Math.min(10, result.socialScore));
    result.professionalism = Math.max(1, Math.min(10, result.professionalism));

    // Ensure arrays
    if (!Array.isArray(result.recommendations)) {
      result.recommendations = [];
    }

    return result;
  }

  private parseFallback(text: string): GeminiAnalysisResult {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1]);
      } catch {
        // ignore
      }
    }

    // Last resort: return defaults
    return {
      webScore: 5,
      socialScore: 5,
      hasCTA: false,
      hasContactInfo: false,
      hasPricing: false,
      hasSocialLinks: false,
      designQuality: 'fair',
      professionalism: 5,
      mobileFriendly: false,
      reasoning: text.substring(0, 500),
      recommendations: [],
    };
  }

  private getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
    };
    return mimeTypes[ext] || 'image/png';
  }
}
