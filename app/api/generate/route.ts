import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { NextResponse } from "next/server";
import {
  CHOICES_RESPONSE_SCHEMA,
  DETAILED_RESPONSE_SCHEMA,
} from "@/lib/geminiSchema";
import { generateWithRetry, statusOf } from "@/lib/gemini";
import { numberedText, parseMasterDoc } from "@/lib/masterDoc";
import { resolveChoices } from "@/lib/resolve";
import { keywordChoices } from "@/lib/keywordFallback";
import { verifyDetailed } from "@/lib/verifyDetailed";
import type { Choices, DetailedResume, Resume } from "@/lib/schema";

export const maxDuration = 60;

function reasonFor(err: unknown) {
  const code = statusOf(err);
  const msg = String((err as { message?: string })?.message ?? "");
  if (code === 429 || msg.includes("RESOURCE_EXHAUSTED"))
    return "the free AI quota is used up for now";
  if (code === 503) return "the AI service is busy right now";
  return "the AI service had a problem";
}

const QUICK_PROMPT = `You select content for a tailored resume from a numbered MASTER DOC. Every line starts with an ID like [12]. You never write resume text yourself: you only return line IDs (and skill terms).

RULES:
1. Return only IDs that appear in the MASTER DOC. Never invent IDs. Use each line at most once.
2. Each entry (a job, role, or activity) starts with a header line such as "Organization | Title | Dates". For each entry return "header" = that header line's ID, and "bullets" = the IDs of the lines listed under that header, ordered from most to least relevant to the JOB DESCRIPTION. Only use lines that belong to that entry.
3. Put jobs, internships, roles, and leadership in "experience"; personal, class, and hackathon projects in "projects".
4. Include EVERY experience and project entry, ordered from most to least relevant to the job, with up to 5 bullets each. Entries and bullets that don't match the job still go last, since real experience should fill the page.
5. Skills: return exact terms copied from the MASTER DOC, grouped by category, most relevant first. You may use the skills lines and the topics a course description says it teaches. Do NOT use prerequisites, enrollment restrictions, or course codes. Never add a skill that appears only in the JOB DESCRIPTION.
6. Never use course description lines as bullets.`;

const DETAILED_PROMPT = `You tailor a resume for a specific job using ONLY the candidate's MASTER DOC.

ABSOLUTE RULES:
1. Use only facts explicitly stated in the MASTER DOC. The JOB DESCRIPTION is used ONLY to decide which master-doc content to include, in what order, and how to word it.
2. NEVER add any skill, tool, technology, responsibility, metric, or outcome that is not in the MASTER DOC, even if the job asks for it and even if it seems implied or "close enough". If the master doc has nothing strictly related to a job requirement, leave that requirement unaddressed.
3. Rewrite each bullet for clarity and impact: one concise sentence starting with a strong past-tense action verb. You may use the job's terminology only when the master doc explicitly describes the same thing (e.g. "React" vs "React.js"). Never invent numbers.
4. For every bullet, set "evidence" to a verbatim copy of ONE master-doc line the bullet is based on.
5. Course descriptions may be used as a source of skills. You may add a skill taken from the topics a course description says it teaches, using the exact term as written, and only when it is relevant to the job. Do NOT use course prerequisites, enrollment restrictions, or course codes as skills, and never turn course topics into experience or project bullets.
6. Include EVERY experience and project entry from the master doc, with up to 5 bullets under each, ordered from most to least relevant to the job. Content that does not match the job still goes last, because real experience should fill the page, but never reword it to make it look like a match.
7. Skills: include the exact skills from the master doc (including those from course descriptions, per rule 5), with the groups and items most relevant to the job first. If the master doc has little content, return only what it contains, and never pad with invented material.`;

const isEmpty = (r: Resume) => r.experience.length + r.projects.length === 0;

const hits = new Map<string, number[]>();
function tooMany(ip: string, limit = 20, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > limit;
}

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (tooMany(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 },
    );
  }
  let body: { masterDoc?: unknown; jobDescription?: unknown; mode?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { masterDoc, jobDescription } = body;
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

  const mode = body.mode === "detailed" ? "detailed" : "quick";
  const doc = parseMasterDoc(masterDoc);

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    if (mode === "detailed") {
      const response = await generateWithRetry(ai, {
        contents: `MASTER DOC:\n<<<\n${masterDoc}\n>>>\n\nJOB DESCRIPTION:\n<<<\n${jobDescription}\n>>>`,
        config: {
          systemInstruction: DETAILED_PROMPT,
          responseMimeType: "application/json",
          responseSchema: DETAILED_RESPONSE_SCHEMA,
          // default thinking level: slower, but better rewording
        },
      });
      const raw = JSON.parse(response.text ?? "{}") as DetailedResume;
      const { resume, dropped, reverted } = verifyDetailed(
        raw,
        doc.lines,
        jobDescription,
      );
      if (isEmpty(resume)) throw new Error("AI returned no usable entries");
      return NextResponse.json({
        resume,
        dropped,
        source: "ai",
        notice: reverted
          ? `${reverted} rewritten bullet(s) added something that isn't in your master doc, so they were kept as you wrote them.`
          : undefined,
      });
    }

    const response = await generateWithRetry(ai, {
      contents: `MASTER DOC (numbered lines):\n<<<\n${numberedText(doc)}\n>>>\n\nJOB DESCRIPTION:\n<<<\n${jobDescription}\n>>>`,
      config: {
        systemInstruction: QUICK_PROMPT,
        responseMimeType: "application/json",
        responseSchema: CHOICES_RESPONSE_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const choices = JSON.parse(response.text ?? "{}") as Choices;
    const { resume, dropped } = resolveChoices(choices, doc.lines);
    if (isEmpty(resume)) throw new Error("AI returned no usable entries");
    return NextResponse.json({ resume, dropped, source: "ai" });
  } catch (err) {
    console.error(err);

    // Fallback: rank your own lines locally by keyword overlap.
    const { resume, dropped } = resolveChoices(
      keywordChoices(jobDescription, doc),
      doc.lines,
    );
    if (isEmpty(resume)) {
      return NextResponse.json(
        {
          error:
            'Couldn\'t generate a resume. Make sure each job or project starts with a header line like "Name | Role | Dates".',
        },
        { status: 422 },
      );
    }
    return NextResponse.json({
      resume,
      dropped,
      source: "keyword",
      notice: `AI unavailable (${reasonFor(err)}), so keyword matching was used instead. Your bullets are copied as written and ranked by keyword overlap with the job description.`,
    });
  }
}
