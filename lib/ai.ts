import { GoogleGenAI } from "@google/genai";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Candidate models in order of priority and reliability
const CANDIDATE_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.8-flash",
];

export async function generateContentWithFallback({
  prompt,
  jsonMode = true,
}: {
  prompt: string;
  jsonMode?: boolean;
}): Promise<string> {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  let lastError: unknown = null;

  for (const model of CANDIDATE_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: jsonMode
          ? {
              responseMimeType: "application/json",
            }
          : undefined,
      });

      if (response && response.text) {
        return response.text;
      }
    } catch (err: unknown) {
      console.warn(`[AI] Model ${model} failed: ${err instanceof Error ? err.message : err}. Retrying fallback model...`);
      lastError = err;
    }
  }

  throw new Error(
    (lastError instanceof Error && lastError.message) || "All Gemini candidate models failed to generate content."
  );
}
