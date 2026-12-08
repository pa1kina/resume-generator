import { makeGuard } from "./polishGuard";
import type { DetailedBullet, DetailedResume, Resume } from "./schema";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function verifyDetailed(
  raw: DetailedResume,
  lines: string[],
  jobDescription: string,
) {
  const masterText = lines.join("\n");
  const master = ` ${norm(masterText)} `;
  const normLines = lines.map((l) => ` ${norm(l)} `);
  const accept = makeGuard(masterText, jobDescription);
  const dropped: string[] = [];
  let reverted = 0;

  const has = (s?: string) => {
    const n = norm(s ?? "");
    return n.length > 0 && master.includes(` ${n} `);
  };

  const keepBullets = (bullets: DetailedBullet[] | undefined, where: string) => {
    const out: { text: string }[] = [];
    for (const b of bullets ?? []) {
      const ev = norm(b?.evidence ?? "");
      // the quoted evidence must be found inside one real line of your master doc
      const idx =
        typeof b?.text === "string" && ev.length >= 15
          ? normLines.findIndex((l) => l.includes(` ${ev} `))
          : -1;
      if (idx === -1) {
        dropped.push(`Bullet under ${where}: "${b?.text}"`);
        continue;
      }
      const source = lines[idx];
      if (accept(source, b.text)) {
        out.push({ text: b.text.trim() });
      } else {
        reverted++; // the rewrite added something new: keep your own line
        out.push({ text: source });
      }
    }
    return out;
  };

  const experience = (raw.experience ?? [])
    .filter((e) => {
      const ok = has(e?.organization);
      if (!ok) dropped.push(`Experience: ${e?.organization}`);
      return ok;
    })
    .map((e) => ({
      organization: e.organization,
      title: e.title,
      dates: e.dates,
      bullets: keepBullets(e.bullets, e.organization),
    }))
    .filter((e) => e.bullets.length > 0);

  const projects = (raw.projects ?? [])
    .filter((p) => {
      const ok = has(p?.name);
      if (!ok) dropped.push(`Project: ${p?.name}`);
      return ok;
    })
    .map((p) => ({
      name: p.name,
      detail: p.detail,
      tech: p.tech,
      bullets: keepBullets(p.bullets, p.name),
    }))
    .filter((p) => p.bullets.length > 0);

  const skills = (raw.skills ?? [])
    .map((g) => ({
      category: g.category,
      items: (g.items ?? []).filter((item) => {
        const ok = has(item);
        if (!ok) dropped.push(`Skill not in master doc: ${item}`);
        return ok;
      }),
    }))
    .filter((g) => g.items.length > 0);

  const resume: Resume = { experience, projects, skills };
  return { resume, dropped, reverted };
}