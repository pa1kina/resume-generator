import type { Choices, EntryChoice, Resume } from "./schema";

const norm = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// "Org | Title | Dates" -> [a, b, c]
function splitHeader(header: string): [string, string, string] {
  const parts = header.split("|").map((p) => p.trim());
  return [parts[0] ?? "", parts[1] ?? "", parts.slice(2).join(" | ")];
}

export function resolveChoices(choices: Choices, lines: string[]) {
  const dropped: string[] = [];
  const used = new Set<number>();

  const isFreeLine = (id: unknown) =>
    Number.isInteger(id) &&
    (id as number) >= 1 &&
    (id as number) <= lines.length &&
    !used.has(id as number);

  const resolveEntries = (entries: EntryChoice[] | undefined, kind: string) => {
    const out: { header: string; bullets: { text: string }[] }[] = [];
    for (const e of entries ?? []) {
      if (!isFreeLine(e?.header)) {
        dropped.push(`${kind}: invalid header line (${e?.header})`);
        continue;
      }
      used.add(e.header);
      const header = lines[e.header - 1];

      const bullets: { text: string }[] = [];
      for (const id of e.bullets ?? []) {
        if (isFreeLine(id)) {
          used.add(id);
          bullets.push({ text: lines[id - 1] });
        } else {
          dropped.push(`Invalid or repeated line (${id}) under "${header}"`);
        }
      }
      if (bullets.length === 0) {
        dropped.push(`${kind}: no valid bullets for "${header}"`);
        continue;
      }
      out.push({ header, bullets });
    }
    return out;
  };

  const experience = resolveEntries(choices.experience, "Experience").map(
    ({ header, bullets }) => {
      const [organization, title, dates] = splitHeader(header);
      return { organization, title, dates, bullets };
    },
  );

  const projects = resolveEntries(choices.projects, "Project").map(
    ({ header, bullets }) => {
      const [name, detail, tech] = splitHeader(header);
      return { name, detail, tech, bullets };
    },
  );

  // Skills are terms, so each must appear somewhere in the master doc.
  const master = ` ${norm(lines.join("\n"))} `;
  const skills = (choices.skills ?? [])
    .map((g) => ({
      category: g.category,
      items: (g.items ?? []).filter((item) => {
        const n = norm(item);
        const ok = n.length > 0 && master.includes(` ${n} `);
        if (!ok) dropped.push(`Skill not in master doc: ${item}`);
        return ok;
      }),
    }))
    .filter((g) => g.items.length > 0);

  const resume: Resume = { experience, projects, skills };
  return { resume, dropped };
}