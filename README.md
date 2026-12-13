# Lumo

Lumo is a student-built study and wellbeing companion. It brings exam practice, course-aware study chat, and mood check-ins together in one small Next.js app.

> Built as a semester project and my first Next.js application.

## What it does

- **Practice exams:** Generate multiple-choice, short-answer, and long-answer questions from included course outlines. Submit answers for AI-assisted grading, review strengths and weak spots, then generate another practice set.
- **Study chat:** Ask questions in a general chat or choose a course so explanations can use its outline. Chat and study progress are kept in the browser.
- **Mood check-ins:** Record moods and notes, view recent patterns, and talk through a check-in with an AI companion. The companion is designed to listen and offer practical suggestions; it is not a therapist or medical service.
- **Course outlines:** Includes sample outlines for programming, calculus, discrete structures, ICT, and quantitative reasoning.

## Stack

Next.js 14 App Router · React 18 · Google Gemini API · browser local storage

## Run locally

Requirements: Node.js and npm.

1. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from the example and add a Gemini API key:

   ```bash
   cp .env.example .env.local
   ```

   Set `GEMINI_API_KEY` in `.env.local`. The key is used by server-side API routes; do not commit your `.env.local` file.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

The AI-powered features need a valid API key. Requests may be subject to Gemini usage limits.

## Add a course

1. Add an outline at `data/courses/<name>.txt`. Put each week on a line such as `Week 1`, followed by its topics.
2. Add an entry to `data/courses/courses.json` with an `id`, display `name`, and outline `file` name.

## Project structure

```text
app/              Pages and server API routes
  api/            Course, study, chat, and wellbeing endpoints
components/       Shared navigation and feature UI
data/courses/     Course catalog and sample outlines
lib/              Gemini, course, browser storage, and scoring helpers
```

## Data and privacy

Mood entries, notes, chat history, and study progress are stored in the browser's local storage. AI requests send the information needed for the selected feature to the configured Gemini API. Avoid entering sensitive personal information, especially in wellbeing check-ins. Clearing this browser's site data removes locally stored entries.

## Deploy

Deploy on a Node.js host that supports Next.js (for example, Vercel). Configure `GEMINI_API_KEY` in the host's environment settings before deploying. Keep the key server-side and out of source control.

## License

No license has been added yet. All rights are reserved unless the author adds a license; contact the author before reusing this project.
