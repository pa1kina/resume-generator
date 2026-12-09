# Resume Tailor

Feel free to paste an unorganized mess of all of your achievements, all of the projects you've ever done, and any skill of yours you can think of. This tool will organize it for you.

**Live app:** https://pv-resume-refiner.vercel.app/ · **Source code:** https://github.com/pa1kina/resume-generator

## What it is

More formally, this is a web app that turns a master document of work (all your jobs, projects, skills, and course descriptions) and a job description into a one-page resume for that specific job.

**The problem it solves:** A lot of cs / ds students (including me) are hearing more and more advice saying that landing an internship is "a numbers game", meaning that to get an offer we need to be applying to hundreds of different postings. My hope was to create a tool that can make this process a bit easier by automatically generating a resume for a specific job posting, strictly enforcing the resume to contain items from the master doc, NOT from the job description itself. 


## How to use

1. Paste your master document into the first box. Put each job or project in its own block, starting with a header line like `Company | Role | Dates` (or `Project | Detail | Technologies`), followed by one bullet per line.
2. Paste the job description into the second box.
3. Click **Quick generate** (fast: reorders your own bullets by relevance) or **Detailed generate (slower)** (also rewrites bullets for the job).
4. Pick a font (default serif, Helvetica, or Times New Roman) and a bullet style (dots or ✦) in the panel beside the preview, and choose a page margin.
5. Click into the preview to edit any text, then use **Print / Save PDF**.

Click **Load sample** to try it with example data.

Example master document:

```
BrightLeaf Cafe | Web Developer (Part-time) | Jan 2025 – Present
Built and maintain the cafe's ordering website using React and TypeScript.
Used Git and GitHub to manage changes and review pull requests with two other developers.
```

## Screenshots

![The app with the sample data loaded](images/app-overview.png)

![Detailed generate result](images/detailed-mode.png)

![Font and bullet options](images/formatting.png)

![One-page PDF output](images/pdf-output.png)

## Notes
- Skill terms are checked against your master document, and anything not found is dropped.
- Always one page: The app measures the rendered page and trims the least relevant bullets, or enlarges the text slightly if there's room.
- If the AI service is busy or out of free quota, the app falls back to a local keyword-matching ranker and tells you so.

## Limitations

- Headers need the `Name | Role | Dates` format.
- Quick mode never rewords your bullets, and the keyword fallback doesn't understand synonyms.
- Detailed mode's checks block new facts but can't catch every subtle change in meaning, so skim the result before sending it.

## Built with

Next.js, React, TypeScript, Tailwind CSS, the Google Gemini API, Vercel, with assistance from Claude LLM & Codex Agent. 
