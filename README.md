# SecureDash

SecureDash is a full-stack cybersecurity learning dashboard built with Next.js, Tailwind CSS, Google Gemini, optional Supabase support, and client-generated PDF reports.

## Included tools

- Password strength checker (always local)
- Phishing email detector with optional Gemini explanation
- Suspicious URL scanner
- Privacy policy scanner with optional Gemini explanation
- Prompt injection detector with optional Gemini explanation
- Input validation and injection scanner
- Learning progress, cyber safety score, local scan history, and PDF reports

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Add a Gemini API key to `GEMINI_API_KEY`.
3. Run `npm install`.
4. Run `npm run dev`.

Supabase variables are optional. Without them, progress remains in browser `localStorage`.

Gemini integration follows the official [structured output](https://ai.google.dev/gemini-api/docs/structured-output) and [Gemini 2.5 Flash](https://ai.google.dev/gemini-api/docs/models/gemini-2.5-flash) documentation.
