import { type GoogleGenAI, type GenerateContentParameters } from "@google/genai";

const MODELS = [
  process.env.GEMINI_MODEL ?? "gemini-3.5-flash",
  "gemini-3.5-flash-lite", // fallback if the main model is overloaded
];

export const statusOf = (err: unknown) =>
  (err as { status?: number; code?: number })?.status ??
  (err as { code?: number })?.code;

export async function generateWithRetry(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, "model">,
) {
  let lastErr: unknown;
  for (const model of MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await ai.models.generateContent({ ...params, model });
      } catch (err) {
        lastErr = err;
        const code = statusOf(err);
        if (code !== 503 && code !== 500) throw err; // only retry overload errors
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}