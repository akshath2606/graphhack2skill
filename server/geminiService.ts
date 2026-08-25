import { GoogleGenAI, Type } from '@google/genai';
import { Extraction, SourceType } from '../src/types';
import { fallbackEntityExtraction, generateHeuristicEmbedding, parseExtractionJSON } from '../src/lib/similarity';

// Lazy client initialization to avoid crashes if GEMINI_API_KEY is unset
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('[Gemini Service] GEMINI_API_KEY is not set in environment. Running in heuristic/offline mode.');
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

/**
 * Extracts structured entities from research abstract or source text using Gemini 3.7 Flash
 */
export async function extractPaperMetadata(
  title: string,
  text: string,
  userDepartment?: string,
  sourceType: SourceType = 'paper'
): Promise<Extraction> {
  const ai = getGeminiClient();
  if (!ai) {
    return fallbackEntityExtraction(title, text, userDepartment, sourceType);
  }

  const prompt = `You are an academic knowledge extraction AI for a University Research Knowledge Graph.
Analyze the following research material (${sourceType}):

TITLE: "${title}"
USER SPECIFIED DEPARTMENT: "${userDepartment || 'None provided'}"
CONTENT:
"""
${text.slice(0, 10000)}
"""

Task: Extract structured academic metadata strictly according to the schema.
- If department is not provided or unclear, deduce the most accurate university academic department (e.g., "Computer Science & AI", "Biotechnology & Molecular Medicine", "Sociology & Network Science", "Physics & Applied Mathematics", "Computational Chemistry & Pharmacology", "Environmental & Earth Sciences").
- Extract 3 to 6 high-level academic research topics / concepts.
- Extract lead authors / contributors.
- Extract specific methodologies, models, or laboratory techniques used.
- Extract specific benchmark datasets, databases, or corpora mentioned (or specify standard benchmark type).
- Provide a clear, one-sentence executive summary highlighting the core research contribution.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        systemInstruction: 'You are an expert research bibliographer. Return strictly valid JSON conforming to the requested schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            department: {
              type: Type.STRING,
              description: 'Academic department or research division.',
            },
            authors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'List of authors, researchers, or contributors.',
            },
            topics: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 6 key research topics, concepts, or subfields.',
            },
            methods: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Methodologies, algorithms, assays, or mathematical models.',
            },
            datasets: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Datasets, repositories, or databases referenced.',
            },
            summary: {
              type: Type.STRING,
              description: 'A crisp one-sentence summary of the research finding or contribution.',
            },
          },
          required: ['department', 'authors', 'topics', 'methods', 'datasets', 'summary'],
        },
      },
    });

    const rawOutput = response.text || '';
    return parseExtractionJSON(rawOutput, title, text, userDepartment);
  } catch (error) {
    console.error('[Gemini Service] Extraction attempt 1 failed:', error);
    // Retry once with simplified prompt
    try {
      const retryResponse = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: `Extract JSON metadata with department, authors (array), topics (array of 3-5 strings), methods (array), datasets (array), and summary (string) for: Title: ${title}\nContent: ${text.slice(0, 4000)}`,
        config: {
          responseMimeType: 'application/json',
        }
      });
      const textOut = retryResponse.text || '';
      return parseExtractionJSON(textOut, title, text, userDepartment);
    } catch (retryError) {
      console.warn('[Gemini Service] Extraction retry failed. Using heuristic fallback.', retryError);
      return fallbackEntityExtraction(title, text, userDepartment, sourceType);
    }
  }
}

/**
 * Generates dense semantic text embedding via Gemini API
 */
export async function generateEmbedding(text: string, title?: string): Promise<number[]> {
  const combined = `${title ? title + ' — ' : ''}${text}`.slice(0, 8000);
  const ai = getGeminiClient();

  if (!ai) {
    return generateHeuristicEmbedding(combined, 128);
  }

  try {
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2-preview',
      contents: combined,
    });

    const resAny = result as any;
    if (resAny.embedding?.values && Array.isArray(resAny.embedding.values)) {
      return resAny.embedding.values;
    }
    if (resAny.embeddings?.[0]?.values && Array.isArray(resAny.embeddings[0].values)) {
      return resAny.embeddings[0].values;
    }
    
    return generateHeuristicEmbedding(combined, 128);
  } catch (error) {
    console.warn('[Gemini Service] Embedding model call failed, trying text-embedding-004 fallback:', error);
    try {
      const fallbackResult = await ai.models.embedContent({
        model: 'text-embedding-004',
        contents: combined,
      });
      const fbAny = fallbackResult as any;
      if (fbAny.embedding?.values && Array.isArray(fbAny.embedding.values)) {
        return fbAny.embedding.values;
      }
      if (fbAny.embeddings?.[0]?.values && Array.isArray(fbAny.embeddings[0].values)) {
        return fbAny.embeddings[0].values;
      }
      return generateHeuristicEmbedding(combined, 128);
    } catch (e2) {
      console.warn('[Gemini Service] Using heuristic embedding vector fallback:', e2);
      return generateHeuristicEmbedding(combined, 128);
    }
  }
}
