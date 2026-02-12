# CLAUDE.md — Context for AI Agents

## What This Project Is

A customer-facing PoC demonstrating **Vercel Queues** for decoupling CMS webhook handlers. The core idea: a CMS webhook should return 201 immediately after cache invalidation, while slow background work (search reindexing, TTS generation) fans out as independent queue messages with automatic retries.

## Architecture

```
CMS → POST /webhooks/revalidate
        ├── await invalidateByTag(cacheTag)       ← critical path, fast
        ├── send("reindex-search", entry) × N     ← one message per entry
        └── send("generate-tts", entry) × N       ← one message per entry
        └── return 201

Queue consumers (triggered automatically by Vercel):
  POST /api/queue
    ├── "reindex-search" → indexer consumer
    └── "generate-tts"   → synthesizer consumer
```

## File Map

| File | Purpose |
|------|---------|
| `src/app/webhooks/revalidate/route.ts` | The webhook POST handler. Awaits cache invalidation, then fans out entries as queue messages via `send()` from `@vercel/queue`. |
| `src/app/api/queue/route.ts` | Queue consumer route using `handleCallback()` from `@vercel/queue`. Handles both `reindex-search` (indexer) and `generate-tts` (synthesizer) consumers. |
| `src/app/page.tsx` | Demo landing page. Server Component with a Server Action (`'use server'`) that triggers the webhook via fetch. Uses searchParams for displaying results after redirect. |
| `vercel.json` | Configures `experimentalTriggers` to bind queue topics/consumers to the API route. |
| `next.config.mjs` | Standard Next.js config — no special wrappers needed. |
| `tsconfig.json` | Standard Next.js TypeScript config. |
| `src/app/globals.css` | Tailwind directives + light-mode-only CSS variables. No dark mode. |

## Critical Constraints — Read Before Changing

1. **`send()` is fire-and-forget** — `send(topic, payload)` enqueues a message and returns a `messageId`. The consumer route processes it asynchronously when Vercel triggers the callback.

2. **Consumer route must match `vercel.json`** — The `experimentalTriggers` in `vercel.json` bind topic+consumer pairs to a specific API route. If you rename the route or add new topics, update both files.

3. **Throwing retries the message** — If a consumer handler throws an error, the message is automatically retried after `retryAfterSeconds` (configured in `vercel.json`).

4. **No client components needed** — The landing page uses a Server Action + `<form>` instead of a client component. No special bundler constraints like with Workflows.

5. **Local dev works automatically** — `@vercel/queue` reads `vercel.json`, discovers handlers, and triggers them locally when `send()` is called. Requires `vc link` and `vc env pull` for environment setup.

## Commands

```bash
pnpm dev          # Start dev server (http://localhost:3000)
pnpm build        # Production build
pnpm lint         # ESLint
```

## Testing the Webhook

```bash
curl -X POST http://localhost:3000/webhooks/revalidate \
  -H "Content-Type: application/json" \
  -d '{"cacheTag":"blog-posts","entryId":"entry-123","entries":[{"id":"1","slug":"hello","title":"Hello World"}]}'
```

Expected: `201` with `{"revalidated":true,"cacheTag":"blog-posts","entryId":"entry-123"}`

Check the terminal — you should see console logs from both queue consumers processing each entry.

## Common Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| Queue messages not processing locally | Project not linked to Vercel | Run `vc link` then `vc env pull` |
| Consumer handler not found | Topic/consumer mismatch | Ensure `vercel.json` trigger names match `handleCallback()` keys exactly |
| `UnauthorizedError` on send | Missing or invalid auth token | Run `vc env pull` to refresh environment variables |
