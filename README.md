# Decoupled Revalidation with Vercel Workflows

A minimal PoC showing how to move heavy background work out of a CMS webhook's critical path using [Vercel Workflows](https://vercel.com/docs/workflow).

## The Problem

A typical CMS webhook handler does everything inline — cache invalidation, search reindexing, TTS generation — and returns only after all operations complete. One slow or failed operation means the entire webhook times out or returns 503.

```
POST /webhooks/revalidate
  ├── invalidateByTag()        ← fast
  ├── revalidateSearch()       ← slow, DB-heavy
  └── revalidateTts()          ← slow, many downstream ops
  └── Promise.allSettled → 503 if ANY fails
```

## The Solution

Decouple the critical path (cache invalidation) from the heavy background work (search reindexing, TTS generation). The webhook awaits only `invalidateByTag()` and then fires off durable workflows that run independently with automatic retries.

```
POST /webhooks/revalidate
  ├── invalidateByTag()           ← awaited
  ├── start(reindexSearch)        ← fire-and-forget workflow
  └── start(generateTts)          ← fire-and-forget workflow
  └── 201 immediately
```

## Project Structure

```
src/app/
  webhooks/revalidate/route.ts   — POST handler (the webhook endpoint)
  workflows/reindex-search.ts    — Durable workflow: search reindexing
  workflows/generate-tts.ts      — Durable workflow: TTS generation
  page.tsx                       — Demo landing page with trigger button
  layout.tsx                     — Root layout (Geist fonts, metadata)
  globals.css                    — Tailwind + CSS variables
next.config.mjs                  — withWorkflow() wrapper
tsconfig.json                    — TypeScript config + workflow plugin
```

## Key Concepts

### Workflow Directives

- **`'use workflow'`** — Marks an exported async function as a durable workflow. The `withWorkflow()` Next.js plugin compiles it so that calling it via `start()` dispatches it as a background job.
- **`'use step'`** — Marks a function as an individually retriable step within a workflow. Each step runs in isolation — if one fails, it retries without re-running previous steps.

### Starting Workflows

Workflows **cannot** be called directly — you must use `start()` from `workflow/api`:

```ts
import { start } from 'workflow/api'
import { reindexSearchWorkflow } from '@/app/workflows/reindex-search'

// start() enqueues the workflow and returns quickly
await start(reindexSearchWorkflow, [entries])
```

### Local Dev vs Vercel

- **`invalidateByTag()`** — No-op locally (wrapped in try/catch), works against Vercel CDN in production.
- **Workflows** — Run in-process locally via the Workflow DevKit. On Vercel, they compile into isolated API routes backed by durable queues with retry, persistence, and observability in the Workflow dashboard.

## Getting Started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see the demo page with a "Trigger Webhook" button.

### Test with curl

```bash
curl -X POST http://localhost:3000/webhooks/revalidate \
  -H "Content-Type: application/json" \
  -d '{"cacheTag":"blog-posts","entryId":"entry-123","entries":[{"id":"1","slug":"hello","title":"Hello World"}]}'
```

Expected response: `201` with `{"revalidated":true,"cacheTag":"blog-posts","entryId":"entry-123"}`

## Webhook Payload Shape

```json
{
  "cacheTag": "blog-posts",
  "entryId": "entry-123",
  "entries": [
    { "id": "1", "slug": "hello-world", "title": "Hello World" }
  ]
}
```

## Tech Stack

- **Next.js 14** (App Router)
- **Vercel Workflow DevKit** (`workflow` package) — `'use workflow'` / `'use step'` directives
- **@vercel/functions** — `invalidateByTag()` for CDN cache invalidation
- **Tailwind CSS** — Styling
- **TypeScript**

## Gotchas

- **`next.config.mjs` uses a CJS import workaround** — Next.js 14 doesn't support `next.config.ts`, and `workflow/next` is a CJS module, so we use `import pkg from "workflow/next"; const { withWorkflow } = pkg;`.
- **Step functions must live in the same file as their workflow** — The bundler discovers steps by tracing imports within the workflow file. Don't extract step functions to separate utility files.
- **Don't put client components (`'use client'` / `useState`) in files that the workflow bundler traces** — The workflow transform bundles all files it discovers into a server-side step route. Client-only React hooks will cause build failures.
- **The `.well-known/workflow/` directory is auto-generated** — Don't edit files in `src/app/.well-known/`. They're created by `withWorkflow()` during build/dev.
