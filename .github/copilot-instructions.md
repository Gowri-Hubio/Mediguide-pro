## Quick orientation for AI coding agents

This repo is a Next.js app (app-router) with Firebase for auth/firestore and Genkit-based AI flows under `src/ai`.

- App entry: `src/app` (client + server components). See `src/app/layout.tsx` and `src/app/page.tsx` for UI entry points.
- Firebase: client/provider and server helpers live in `src/firebase/*` (e.g. `src/firebase/config.ts`, `src/firebase/provider.tsx`).
- AI: Genkit instance is `src/ai/genkit.ts`. Flows live in `src/ai/flows/*.ts` and are registered for local Genkit dev by `src/ai/dev.ts`.

Key patterns you must follow when editing or adding AI flows

- Every flow is a Genkit flow using `ai.defineFlow`/`ai.definePrompt`/`ai.defineTool` and Zod schemas for input/output validation. Examples:
  - `src/ai/flows/symptom-to-medicine-recommendation.ts`
  - `src/ai/flows/bilingual-medicine-info.ts` (shows `defineTool` usage)
  - `src/ai/flows/voice-assisted-symptom-input.ts` (shows `ai.generate` usage)
- Flows are server-only (files include the `"use server"` directive). Do not move these to client bundles.
- Language convention: use `language: 'en' | 'ta'` across flows. Responses must be returned in the same language as the input.
- Output shapes are enforced by Zod schemas — return JSON that matches the schema exactly. The UI expects those fields.

Development & common commands

Run the app:

```powershell
npm run dev    # starts Next dev on port 9002 (turbopack)
```

Run Genkit flows locally (hot-reloads flows imported from `src/ai/dev.ts`):

```powershell
npm run genkit:dev      # run genkit locally and load flows
npm run genkit:watch    # genkit with --watch
```

Build & typechecks:

```powershell
npm run build
npm run typecheck
```

Notes about repository conventions and gotchas

- `next.config.ts` disables strict build-time TypeScript and ESLint checks (see `typescript.ignoreBuildErrors` and `eslint.ignoreDuringBuilds`). CI or maintainers may still require fixes locally before PRs.
- `src/ai/genkit.ts` initializes Genkit with Google GenAI (`googleai/gemini-2.5-flash`). If you change the model or plugin, update this file and ensure `package.json` has compatible packages.
- `src/ai/dev.ts` is the local dev entry — add new flow files there so `genkit` picks them up when running `npm run genkit:dev`.
- Some tool resolvers are placeholders (see `bilingual-medicine-info.ts` — `getMedicineInfo` and `getAlternativeMedicines` have TODOs). Implement DB lookups in `src/firebase/firestore/*` or keep them behind tools.
- Firebase config is checked into `src/firebase/config.ts` for the Studio environment. For other environments, prefer environment variables and `dotenv` (the AI dev entry calls `dotenv.config()`).

How to add a new AI flow (minimal checklist)

1. Create `src/ai/flows/<your-flow>.ts` with `"use server"` at top.
2. Import `ai` from `@/ai/genkit` and `z` from `genkit`.
3. Define Zod `input`/`output` schemas and `ai.definePrompt`/`ai.defineFlow` (use `ai.defineTool` if external data is needed).
4. Export a thin wrapper function that calls the flow (pattern: `export async function foo(input){ return fooFlow(input) }`).
5. Add an import for your new flow to `src/ai/dev.ts` so genkit picks it up in dev.

Files to inspect when you need examples

- `src/ai/flows/symptom-to-medicine-recommendation.ts` — full prompt + Zod schema example.
- `src/ai/flows/bilingual-medicine-info.ts` — tools + todo placeholders demonstrating DB-tooling pattern.
- `src/ai/genkit.ts` and `src/ai/dev.ts` — model and local dev wiring.
- `src/firebase/*` and `src/firebase/firestore/*` — implement persistent tool resolvers here if you need DB access.

If anything here is unclear or you'd like examples for adding tests or CI hooks, tell me which area to expand (flows, genkit setup, or Firebase tooling) and I will update this file.
