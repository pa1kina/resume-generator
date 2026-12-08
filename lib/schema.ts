export type Bullet = { text: string; evidence: string };

export type ExperienceEntry = {
  organization: string;
  title: string;
  dates: string;
  bullets: Bullet[];
};

export type ProjectEntry = {
  name: string;
  detail: string; // e.g. "DataHacks 2026 (Zenpower Challenge Winner)"
  tech: string;
  bullets: Bullet[];
};

export type SkillGroup = { category: string; items: string[] };

export type Resume = {
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
  skills: SkillGroup[];
};