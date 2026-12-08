"use client";

import { useState } from "react";
import type { Resume } from "@/lib/schema";
import ResumePreview from "@/components/ResumePreview";
import { SAMPLE_MASTER_DOC, SAMPLE_JOB_DESCRIPTION } from "@/lib/sample";

export default function Home() {
  const [masterDoc, setMasterDoc] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [resume, setResume] = useState<Resume | null>(null);
  const [dropped, setDropped] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [margin, setMargin] = useState(0.4);
  const [gen, setGen] = useState(0);

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ masterDoc, jobDescription }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setResume(data.resume);
      setDropped(data.dropped);
      setGen((g) => g + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const box = "w-full rounded border border-gray-300 p-2 text-sm";

  return (
    <main className="mx-auto grid w-fit gap-6 p-6 lg:grid-cols-[22rem_auto] print:block print:w-auto print:p-0">
      <style>{`@page { size: letter; margin: ${margin}in; }`}</style>
      <section className="space-y-3 print:hidden">
        <h1 className="text-2xl font-bold">Resume Tailor</h1>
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
        <label className="block text-sm font-semibold">Master document</label>
        <textarea
          className={`${box} h-64`}
          value={masterDoc}
          onChange={(e) => setMasterDoc(e.target.value)}
          placeholder="Paste all your experience, projects, skills, courses…"
        />
        <label className="block text-sm font-semibold">Job description</label>
        <textarea
          className={`${box} h-48`}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the job description…"
        />
        <label className="block text-sm font-semibold">Page margin</label>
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
        <div className="flex gap-2">
          <button
            onClick={generate}
            disabled={loading || !masterDoc.trim() || !jobDescription.trim()}
            className="rounded bg-black px-4 py-2 text-white disabled:opacity-40"
          >
            {loading ? "Generating…" : "Generate resume"}
          </button>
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
          {resume && (
            <button
              onClick={() => window.print()}
              className="rounded border px-4 py-2"
            >
              Print / Save PDF
            </button>
          )}
        </div>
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

      <section className="overflow-x-auto print:overflow-visible">
        {resume ? (
          <ResumePreview
            key={`${gen}-${margin}`}
            resume={resume}
            name={name}
            contact={contact}
            margin={margin}
          />
        ) : (
          <p className="text-sm text-gray-500 print:hidden">
            Your resume preview will appear here.
          </p>
        )}
      </section>
    </main>
  );
}
