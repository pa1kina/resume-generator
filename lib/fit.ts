import type { Resume } from "./schema";

// Removes one low-priority item. Later entries/bullets are less relevant.
// Returns null when there is nothing left to trim.
export function trimOnce(r: Resume): Resume | null {
  const next: Resume = structuredClone(r);
  const entries = [...next.experience, ...next.projects];

  const cutFromLast = (keep: number) => {
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i].bullets.length > keep) {
        entries[i].bullets.pop();
        return true;
      }
    }
    return false;
  };

  if (cutFromLast(3)) return next;
  if (cutFromLast(2)) return next;
  if (cutFromLast(1)) return next;
  if (next.projects.length > 0) {
    next.projects.pop();
    return next;
  }
  if (next.experience.length > 1) {
    next.experience.pop();
    return next;
  }
  return null;
}