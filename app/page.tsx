"use client";

import { useState } from "react";
import type { Resume } from "@/lib/schema";
import ResumePreview from "@/components/ResumePreview";
import ScaledPage from "@/components/ScaledPage";
import Button from "@/components/Button";
import { SAMPLE_MASTER_DOC, SAMPLE_JOB_DESCRIPTION } from "@/lib/sample";
import { FONTS, type BulletKey, type FontKey } from "@/lib/format";

type Mode = "quick" | "detailed";

export default function Home() {
  const [masterDoc, setMasterDoc] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [resume, setResume] = useState<Resume | null>(null);
  const [dropped, setDropped] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode | null>(null); // which request is running
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [margin, setMargin] = useState(0.4);
  const [gen, setGen] = useState(0);
  const [font, setFont] = useState<FontKey>("default");
  const [bullet, setBullet] = useState<BulletKey>("disc");

  const busy = mode !== null;
  const ready = masterDoc.trim() && jobDescription.trim();

  async function generate(m: Mode) {
    setMode(m);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ masterDoc, jobDescription, mode: m }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setResume(data.resume);
      setDropped(data.dropped);
      setNotice(data.notice ?? "");
      setGen((g) => g + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setMode(null);
    }
  }

  const box = "w-full bg-white rounded border border-gray-300 p-2 text-sm";

  return (
    <main
      className={`mx-auto flex w-full max-w-[1500px] gap-6 p-6 print:block print:max-w-none print:p-0 ${
        resume
          ? "min-h-screen flex-col items-center lg:flex-row lg:items-start lg:justify-center"
          : "min-h-screen items-center justify-center"
      }`}
    >
      <style>{`@page { size: letter; margin: ${margin}in; }`}</style>
      <section
        className={`w-full space-y-3 print:hidden ${
          resume ? "lg:w-80 lg:shrink-0" : "max-w-2xl"
        }`}
      >
        <h1 className="flex items-center gap-2 text-4xl font-[handwriting]">
          <img
            src="/icon.png"
            alt=""
            aria-hidden="true"
            className="site-icon site-icon-left"
          />
          refine your resume!
        </h1>
        <input
          className={box}
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className={box}
          placeholder="Contact line (email · phone · links)"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
        />

        <label className="block text-xl mb-0 font-[handwriting]">master document</label>
        <textarea
          className={`${box} h-64`}
          value={masterDoc}
          onChange={(e) => setMasterDoc(e.target.value)}
          placeholder="Paste all your experience, projects, skills, courses…"
        />

        <label className="block text-xl mb-0 font-[handwriting]">job description</label>
        <textarea
          className={`${box} h-48`}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the job description…"
        />

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              setMasterDoc(SAMPLE_MASTER_DOC);
              setJobDescription(SAMPLE_JOB_DESCRIPTION);
              setName("Alex Rivera");
              setContact(
                "alex@example.com · (555) 123-4567 · github.com/alexrivera",
              );
            }}
          >
            Load sample
          </Button>
          <Button
            onClick={() => generate("quick")}
            disabled={busy || !ready}
          >
            {mode === "quick" ? "Generating…" : "Quick generate"}
          </Button>
          <Button
            onClick={() => generate("detailed")}
            disabled={busy || !ready}
          >
            {mode === "detailed" ? "Thinking…" : "Detailed generate (slower)"}
          </Button>
        </div>
        <p className="text-xs text-gray-500">
          Quick reorders your own lines as written. Detailed also rewrites
          bullets for the job, with checks that block anything not in your
          master doc.
        </p>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {dropped.length > 0 && (
          <details className="rounded border border-amber-300 bg-amber-50 p-2 text-sm">
            <summary>
              {dropped.length} item(s) removed because they weren&apos;t found
              in your master doc
            </summary>
            <ul className="mt-2 list-disc pl-5">
              {dropped.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </details>
        )}
      </section>
      {resume && (
        <>
          <section className="resume-panel-in w-full min-w-0 lg:w-[44rem] lg:shrink">
            <ScaledPage>
              <ResumePreview
                key={`${gen}-${margin}-${font}-${bullet}`}
                resume={resume}
                name={name}
                contact={contact}
                margin={margin}
                font={font}
                bullet={bullet}
              />
            </ScaledPage>
          </section>
          <section className="resume-panel-in w-full space-y-5 text-sm print:hidden lg:w-52 lg:shrink-0">
            {notice && (
              <p className="rounded border text-[#9c435c] border-[#db9eb0] bg-[#fcf2f5] p-2 text-sm">
                {notice}
              </p>
            )}
            <div>
              <h2 className="flex items-center gap-2 font-[handwriting] text-lg">
                <img
                  src="/icon.png"
                  alt=""
                  aria-hidden="true"
                  className="site-icon site-icon-right"
                />
                page margin
              </h2>
              <select
                className={box}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
              >
                {[0.3, 0.4, 0.5, 0.6, 0.75].map((m) => (
                  <option key={m} value={m}>
                    {m} in
                  </option>
                ))}
              </select>
            </div>

            <div>
              <h2 className="font-[handwriting] text-lg mb-0">font</h2>
              <div className="space-y-1">
                {(Object.keys(FONTS) as FontKey[]).map((key) => (
                  <label key={key} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="font"
                      checked={font === key}
                      onChange={() => setFont(key)}
                    />
                    <span style={{ fontFamily: FONTS[key].css }}>
                      {FONTS[key].label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-[handwriting] text-lg">bullets</h2>
              <div className="space-y-1">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="bullet"
                    checked={bullet === "disc"}
                    onChange={() => setBullet("disc")}
                  />
                  <span>● Dot</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="bullet"
                    checked={bullet === "star"}
                    onChange={() => setBullet("star")}
                  />
                  <span>✦ Star</span>
                </label>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => window.print()}
              className="w-full"
            >
              Save as PDF
              <img
                src="/icon.png"
                alt=""
                aria-hidden="true"
                className="site-icon site-icon-right ml-2"
              />
            </Button>
          </section>
        </>
      )}
    </main>
  );
}
