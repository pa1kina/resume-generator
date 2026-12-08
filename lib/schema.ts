export type Bullet = { text: string };

export type ExperienceEntry = {
  organization: string;
  title: string;
  dates: string;
  bullets: Bullet[];
};

export type ProjectEntry = {
  name: string;
  detail: string;
  tech: string;
  bullets: Bullet[];
};

export type SkillGroup = { category: string; items: string[] };

export type Resume = {
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
  skills: SkillGroup[];
};

// What the AI (or the keyword fallback) returns: line IDs, not text.
export type EntryChoice = { header: number; bullets: number[] };

export type Choices = {
  experience: EntryChoice[];
  projects: EntryChoice[];
  skills: SkillGroup[];
};

// What detailed mode's model returns: bullets plus the master-doc line each came from
export type DetailedBullet = { text: string; evidence: string };

export type DetailedResume = {
  experience: {
    organization: string;
    title: string;
    dates: string;
    bullets: DetailedBullet[];
  }[];
  projects: {
    name: string;
    detail: string;
    tech: string;
    bullets: DetailedBullet[];
  }[];
  skills: SkillGroup[];
};