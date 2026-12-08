import {
  GoogleGenAI,
  ThinkingLevel,
  type GenerateContentParameters,
} from "@google/genai";
import { NextResponse } from "next/server";
import { RESUME_RESPONSE_SCHEMA } from "@/lib/geminiSchema";
import { verifyResume } from "@/lib/verify";
import type { Resume } from "@/lib/schema";

const MODELS = [
  process.env.GEMINI_MODEL ?? "gemini-3.5-flash",
  "gemini-3.5-flash-lite", // fallback if the main model is overloaded
];


const statusOf = (err: unknown) =>
  (err as { status?: number; code?: number })?.status ??
  (err as { code?: number })?.code;

async function generateWithRetry(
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

const SYSTEM_PROMPT = `You tailor a resume for a specific job using ONLY the candidate's MASTER DOC.

ABSOLUTE RULES:
1. Use only facts explicitly stated in the MASTER DOC. The JOB DESCRIPTION is used ONLY to decide which master-doc content to include and in what order.
2. NEVER add any skill, tool, technology, responsibility, metric, or outcome that is not in the MASTER DOC, even if the job asks for it and even if it seems implied or "close enough". If the master doc has nothing strictly related to a job requirement, leave that requirement unaddressed.
3. You may reword a bullet for clarity and impact, and use the job's terminology only when the master doc explicitly describes the same thing (e.g. "React" vs "React.js"). Never invent numbers.
4. For every bullet, set "evidence" to a verbatim copy of the master-doc line it is based on.
5. Course descriptions may be used as a source of skills. You may add a skill taken from the topics a course description says it teaches (for example a method or technique it names), using the exact term as written, and only when it is relevant to the job. Do NOT use course prerequisites, enrollment restrictions, or course codes as skills, and never turn course topics into experience or project bullets, since those must come from work or projects.
6. Include EVERY experience and project entry from the master doc, with up to 5 bullets under each, ordered from most to least relevant to the job.
7. Skills: include the exact skills from the master doc (including those from course descriptions, per rule 5), with the groups and items most relevant to the job first. If the master doc has little content, return only what it contains, and never pad with invented material.`;

export async function POST(req: Request) {
  try {
    const { masterDoc, jobDescription } = await req.json();

    if (
      typeof masterDoc !== "string" ||
      typeof jobDescription !== "string" ||
      !masterDoc.trim() ||
      !jobDescription.trim() ||
      masterDoc.length > 40000 ||
      jobDescription.length > 15000
    ) {
      return NextResponse.json(
        { error: "Provide a master doc and a job description (not too long)." },
        { status: 400 },
      );
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await generateWithRetry(ai, {
      contents: `MASTER DOC:\n<<<\n${masterDoc}\n>>>\n\nJOB DESCRIPTION:\n<<<\n${jobDescription}\n>>>`,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: RESUME_RESPONSE_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const raw = JSON.parse(response.text ?? "{}") as Resume;
    const { resume, dropped } = verifyResume(raw, masterDoc);
    return NextResponse.json({ resume, dropped });
  } catch (err) {
    console.error(err);
    const code = statusOf(err);
    const msg = String((err as { message?: string })?.message ?? "");

    if (code === 429 || msg.includes("RESOURCE_EXHAUSTED")) {
      return NextResponse.json(
        {
          error:
            "The free AI quota is used up for now. Please wait a minute (or until tomorrow) and try again.",
        },
        { status: 429 },
      );
    }
    if (code === 503) {
      return NextResponse.json(
        {
          error:
            "The AI service is busy right now. Please try again in a minute.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Generation failed. Please try again." },
      { status: 500 },
    );
  }
}
