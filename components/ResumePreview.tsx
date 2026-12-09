"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Resume } from "@/lib/schema";
import { trimOnce } from "@/lib/fit";
import { FONTS, type BulletKey, type FontKey } from "@/lib/format";

const BASE_PX = 11; // smallest text size
const MAX_PX = 13; // largest text size when there's room to spare

const edit = {
  contentEditable: true,
  suppressContentEditableWarning: true,
} as const;

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mt-3 mb-1 border-b border-black font-bold uppercase tracking-wide">
      {children}
    </h2>
  );
}

export default function ResumePreview({
  resume,
  name,
  contact,
  margin,
  font,
  bullet,
}: {
  resume: Resume;
  name: string;
  contact: string;
  margin: number; // inches
  font: FontKey;
  bullet: BulletKey;
}) {
  const pageRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(resume);

  // Fit to one Letter page: trim if too long, grow the font if there's room.
  useLayoutEffect(() => {
    const page = pageRef.current;
    const content = contentRef.current;
    if (!page || !content) return;

    const available = (11 - 2 * margin) * 96 - 6; // px of usable height

    page.style.fontSize = `${BASE_PX}px`;
    if (content.offsetHeight > available) {
      const next = trimOnce(shown);
      if (next) setShown(next); // re-runs this effect with less content
      return;
    }

    let px = BASE_PX;
    while (px + 0.25 <= MAX_PX) {
      page.style.fontSize = `${px + 0.25}px`;
      if (content.offsetHeight > available) {
        page.style.fontSize = `${px}px`;
        break;
      }
      px += 0.25;
    }
  }, [shown, margin]);

  const ulClass = bullet === "star" ? "list-none" : "list-disc pl-5";
  const liClass =
    bullet === "star"
      ? "pl-4 before:-ml-4 before:inline-block before:w-4 before:align-[0.12em] before:text-[0.75em] before:content-['✦']"
      : "";

  return (
    <div
      ref={pageRef}
      className="resume-page mx-auto min-h-[11in] w-[8.5in] bg-white text-[11px] leading-snug text-black shadow print:min-h-0 print:w-auto print:shadow-none"
      style={{ padding: `${margin}in`, fontFamily: FONTS[font].css }}
    >
      <div ref={contentRef}>
        <div className="text-center">
          <div {...edit} className="text-[1.8em] font-bold">
            {name || "Your Name"}
          </div>
          <div {...edit} className="text-[0.9em]">
            {contact || "email · phone · linkedin · github"}
          </div>
        </div>

        {shown.experience.length > 0 && (
          <>
            <Heading>Experience</Heading>
            {shown.experience.map((e, i) => (
              <div key={i} className="mb-1.5">
                <div className="flex justify-between font-semibold">
                  <span {...edit}>
                    {e.organization} — {e.title}
                  </span>
                  <span {...edit} className="font-normal">
                    {e.dates}
                  </span>
                </div>
                <ul className={ulClass}>
                  {" "}
                  {e.bullets.map((b, j) => (
                    <li key={j} {...edit} className={liClass}>
                      {b.text}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </>
        )}

        {shown.projects.length > 0 && (
          <>
            <Heading>Projects</Heading>
            {shown.projects.map((p, i) => (
              <div key={i} className="mb-1.5">
                <div {...edit} className="font-semibold">
                  {p.name}
                  {p.detail && ` | ${p.detail}`}
                  {p.tech && (
                    <span className="font-normal italic"> | {p.tech}</span>
                  )}
                </div>
                <ul className={ulClass}>
                  {" "}
                  {p.bullets.map((b, j) => (
                    <li key={j} {...edit} className={liClass}>
                      {b.text}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </>
        )}

        {shown.skills.length > 0 && (
          <>
            <Heading>Skills</Heading>
            {shown.skills.map((g, i) => (
              <div key={i} {...edit}>
                <span className="font-semibold">{g.category}:</span>{" "}
                {g.items.join(", ")}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
