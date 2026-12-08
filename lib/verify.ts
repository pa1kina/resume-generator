import type { Bullet, Resume } from "./schema";

// lowercase, strip punctuation, collapse spaces
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function verifyResume(raw: Resume, masterDoc: string) {
  const master = ` ${norm(masterDoc)} `;
  const has = (s: string) => {
    const n = norm(s);
    return n.length > 0 && master.includes(` ${n} `);
  };
  const dropped: string[] = [];

  const keepBullets = (bullets: Bullet[], where: string) =>
    bullets.filter((b) => {
      const ok = b.evidence.trim().length >= 15 && has(b.evidence);
      if (!ok) dropped.push(`Bullet under ${where}: "${b.text}"`);
      return ok;
    });

  const experience = raw.experience
    .filter((e) => {
      const ok = has(e.organization);
      if (!ok) dropped.push(`Experience: ${e.organization}`);
      return ok;
    })
    .map((e) => ({ ...e, bullets: keepBullets(e.bullets, e.organization) }))
    .filter((e) => e.bullets.length > 0);

  const projects = raw.projects
    .filter((p) => {
      const ok = has(p.name);
      if (!ok) dropped.push(`Project: ${p.name}`);
      return ok;
    })
    .map((p) => ({ ...p, bullets: keepBullets(p.bullets, p.name) }))
    .filter((p) => p.bullets.length > 0);

  const skills = raw.skills
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => {
        const ok = has(item);
        if (!ok) dropped.push(`Skill: ${item}`);
        return ok;
      }),
    }))
    .filter((g) => g.items.length > 0);

  return { resume: { experience, projects, skills } as Resume, dropped };
}
