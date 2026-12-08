import { Type } from "@google/genai";

const int = { type: Type.INTEGER };
const str = { type: Type.STRING };

const skillGroups = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      category: str,
      items: { type: Type.ARRAY, items: str },
    },
    required: ["category", "items"],
  },
};

// ---- Quick mode: the model returns line IDs ----
const choiceEntry = {
  type: Type.OBJECT,
  properties: { header: int, bullets: { type: Type.ARRAY, items: int } },
  required: ["header", "bullets"],
};

export const CHOICES_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    experience: { type: Type.ARRAY, items: choiceEntry },
    projects: { type: Type.ARRAY, items: choiceEntry },
    skills: skillGroups,
  },
  required: ["experience", "projects", "skills"],
};

// ---- Detailed mode: the model writes bullets and quotes its source line ----
const bullet = {
  type: Type.OBJECT,
  properties: { text: str, evidence: str },
  required: ["text", "evidence"],
};

export const DETAILED_RESPONSE_SCHEMA = {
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
    skills: skillGroups,
  },
  required: ["experience", "projects", "skills"],
};