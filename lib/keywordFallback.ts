import type { Choices } from "./schema";
import type { ParsedDoc } from "./masterDoc";

const STOP = new Set(
  (
    "a an and are as at be by for from in is it of on or that the to with we you your our will can " +
    "this these those their they have has had not but if into over such than then there who what " +
    "which while about across within using use used built work working experience strong ability able"
  ).split(" "),
);

export function tokens(s: string): string[] {
  return (s.toLowerCase().match(/[a-z0-9][a-z0-9+#.]*/g) ?? [])
    .map((t) => t.replace(/\.+$/, ""))
    .map((t) => (t.length > 3 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t))
    .filter((t) => t.length > 1 && !STOP.has(t));
}

// "Programming: Python (Pandas, NumPy), SQL" -> category + items text
function skillMatch(line: string) {
  const m = line.match(/^([A-Za-z&/ ]{2,40}):\s+(.+)$/);
  if (!m) return null;
  if (m[1].trim().split(/\s+/).length > 4 || !m[2].includes(",")) return null;
  return { category: m[1].trim(), rest: m[2].replace(/\.$/, "") };
}

// split on commas that are not inside parentheses
function splitItems(s: string): string[] {
  const items: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      items.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) items.push(cur.trim());
  return items.filter(Boolean);
}

type Entry = { header: number; bullets: number[]; score: number; job: boolean };

export function keywordChoices(jobDescription: string, doc: ParsedDoc): Choices {
  const { lines, blocks } = doc;

  // Job keywords (repeated words count more, capped at 3)
  const jd = new Map<string, number>();
  for (const t of tokens(jobDescription)) jd.set(t, Math.min(3, (jd.get(t) ?? 0) + 1));

  // Words that appear on many lines of your master doc matter less
  const df = new Map<string, number>();
  for (const line of lines)
    for (const t of new Set(tokens(line))) df.set(t, (df.get(t) ?? 0) + 1);
  const idf = (t: string) => Math.log(1 + lines.length / (1 + (df.get(t) ?? 0)));

  const score = (text: string) => {
    let s = 0;
    for (const t of new Set(tokens(text))) s += (jd.get(t) ?? 0) * idf(t);
    return s;
  };

  // Entries start at a "A | B | C" header line; the lines after it (in the
  // same blank-line-separated block) are its bullets.
  const entries: Entry[] = [];
  const skillLines: number[] = [];
  const isHeader = (l: string) => /\|.*\|/.test(l);
  // third part has a year or "Present" -> job; otherwise it's a project
  const isJob = (l: string) => /\b(19|20)\d{2}\b|present/i.test(l.split("|")[2] ?? "");

  for (const block of blocks) {
    let cur: Entry | null = null;
    for (const id of block) {
      const line = lines[id - 1];
      if (isHeader(line)) {
        cur = { header: id, bullets: [], score: 0, job: isJob(line) };
        entries.push(cur);
      } else if (skillMatch(line)) {
        skillLines.push(id);
      } else if (cur) {
        cur.bullets.push(id);
      }
    }
  }

  for (const e of entries) {
    const ranked = e.bullets
      .map((id) => ({ id, s: score(lines[id - 1]) }))
      .sort((a, b) => b.s - a.s);
    e.bullets = ranked.slice(0, 5).map((r) => r.id);
    e.score =
      score(lines[e.header - 1]) +
      ranked.slice(0, 3).reduce((sum, r) => sum + r.s, 0);
  }
  entries.sort((a, b) => b.score - a.score);

  const toChoice = ({ header, bullets }: Entry) => ({ header, bullets });

  const skills = skillLines
    .map((id) => {
      const m = skillMatch(lines[id - 1])!;
      const items = splitItems(m.rest)
        .map((item, i) => ({ item, s: score(item), i }))
        .sort((a, b) => b.s - a.s || a.i - b.i);
      return {
        category: m.category,
        items: items.map((x) => x.item),
        total: items.reduce((sum, x) => sum + x.s, 0),
      };
    })
    .sort((a, b) => b.total - a.total)
    .map(({ category, items }) => ({ category, items }));

  return {
    experience: entries.filter((e) => e.job).map(toChoice),
    projects: entries.filter((e) => !e.job).map(toChoice),
    skills,
  };
}