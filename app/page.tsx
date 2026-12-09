"use client";

import { useState } from "react";
import type { Resume } from "@/lib/schema";
import ResumePreview from "@/components/ResumePreview";
import ScaledPage from "@/components/ScaledPage";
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

  const box = "w-full rounded border border-gray-300 p-2 text-sm";

  return (
    <main className="mx-auto grid w-full max-w-[1400px] gap-6 p-6 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[20rem_minmax(0,1fr)_11rem] print:block print:max-w-none print:p-0">
      {" "}
      <style>{`@page { size: letter; margin: ${margin}in; }`}</style>
      <section className="space-y-3 print:hidden">
        <h1 className="text-4xl font-[handwriting]">refine your resume!</h1>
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

        <label className="block text-lg font-[handwriting]">master document</label>
        <p></p>
        <textarea
          className={`${box} h-64`}
          value={masterDoc}
          onChange={(e) => setMasterDoc(e.target.value)}
          placeholder="Paste all your experience, projects, skills, courses…"
        />

        <label className="block text-lg font-[handwriting]">job description</label>
        <textarea
          className={`${box} h-48`}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the job description…"
        />

        <label className="block text-lg font-[handwriting]">page margin</label>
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

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setMasterDoc(SAMPLE_MASTER_DOC);
              setJobDescription(SAMPLE_JOB_DESCRIPTION);
              setName("Alex Rivera");
              setContact(
                "alex@example.com · (555) 123-4567 · github.com/alexrivera",
              );
            }}
            className="rounded border px-4 py-2"
          >
            Load sample
          </button>
          <button
            onClick={() => generate("quick")}
            disabled={busy || !ready}
            className="rounded bg-black px-4 py-2 text-white disabled:opacity-40"
          >
            {mode === "quick" ? "Generating…" : "Quick generate"}
          </button>
          <button
            onClick={() => generate("detailed")}
            disabled={busy || !ready}
            className="rounded bg-black px-4 py-2 text-white disabled:opacity-40"
          >
            {mode === "detailed" ? "Thinking…" : "Detailed generate (slower)"}
          </button>
          {resume && (
            <aside className="space-y-5 text-sm print:hidden lg:col-start-2 xl:col-start-3 xl:row-start-1">
              <div>
                <h2 className="mb-2 font-semibold">Font</h2>
                <div className="space-y-1">
                  {(Object.keys(FONTS) as FontKey[]).map((key) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2"
                    >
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
                <h2 className="mb-2 font-semibold">Bullets</h2>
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
            </aside>
          )}
        </div>
        <p className="text-xs text-gray-500">
          Quick reorders your own lines as written. Detailed also rewrites
          bullets for the job, with checks that block anything not in your
          master doc.
        </p>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {notice && (
          <p className="rounded border border-blue-300 bg-blue-50 p-2 text-sm">
            {notice}
          </p>
        )}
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
      <section>
        {resume ? (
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
        ) : (
          <p className="text-sm text-gray-500 print:hidden">
            Your resume preview will appear here.
          </p>
        )}
      </section>
    </main>
  );
}
