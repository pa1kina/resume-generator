import { Type } from "@google/genai";

const str = { type: Type.STRING };

const bullet = {
  type: Type.OBJECT,
  properties: { text: str, evidence: str },
  required: ["text", "evidence"],
};

export const RESUME_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    experience: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          organization: str,
          title: str,
          dates: str,
          bullets: { type: Type.ARRAY, items: bullet },
        },
        required: ["organization", "title", "dates", "bullets"],
      },
    },
    projects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: str,
          detail: str,
          tech: str,
          bullets: { type: Type.ARRAY, items: bullet },
        },
        required: ["name", "detail", "tech", "bullets"],
      },
    },
    skills: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: str,
          items: { type: Type.ARRAY, items: str },
        },
        required: ["category", "items"],
      },
    },
  },
  required: ["experience", "projects", "skills"],
};