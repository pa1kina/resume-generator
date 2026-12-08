import { tokens } from "./keywordFallback";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const NUMBER = /\d+(?:[.,]\d+)*/g;

export function makeGuard(masterDoc: string, jobDescription: string) {
  const masterTokens = new Set(tokens(masterDoc));
  // words the job description uses that your master doc never does
  const jdOnly = new Set(
    tokens(jobDescription).filter((t) => !masterTokens.has(t)),
  );

  return function accept(original: string, polished: string): boolean {
    const p = polished.trim();
    if (!p || p.length > original.length * 1.15 + 10) return false;

    // 1. no new numbers
    const origNumbers = new Set(original.match(NUMBER) ?? []);
    for (const n of p.match(NUMBER) ?? []) {
      if (!origNumbers.has(n)) return false;
    }

    // 2. names, acronyms, and tech-looking words must already be in the bullet
    const origNorm = ` ${norm(original)} `;
    const words = p.split(/\s+/);
    for (let i = 0; i < words.length; i++) {
      const w = words[i].replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9+#]+$/g, "");
      if (!w) continue;
      const risky =
        /\d/.test(w) ||
        /[A-Z]/.test(i === 0 ? w.slice(1) : w) ||
        /[A-Za-z0-9][+#./_][A-Za-z0-9]/.test(w);
      if (risky && !origNorm.includes(` ${norm(w)} `)) return false;
    }

    // 3. no words that exist only in the job description
    for (const t of tokens(p)) {
      if (jdOnly.has(t)) return false;
    }
    return true;
  };
}