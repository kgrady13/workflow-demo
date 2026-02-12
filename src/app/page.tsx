import Link from 'next/link'
import { redirect } from 'next/navigation'

const SAMPLE_PAYLOAD = {
  cacheTag: 'blog-posts',
  entryId: 'entry-123',
  entries: [
    { id: '1', slug: 'hello-world', title: 'Hello World' },
    { id: '2', slug: 'getting-started', title: 'Getting Started' },
    { id: '3', slug: 'advanced-guide', title: 'Advanced Guide' },
  ],
}

export default async function Home({
  searchParams,
}: {
  searchParams: { triggered?: string; status?: string; elapsed?: string }
}) {
  const triggered = searchParams.triggered === 'true'
  const status = searchParams.status
  const elapsed = searchParams.elapsed

  async function triggerWebhook() {
    'use server'

    const start = Date.now()
    const res = await fetch(
      `${process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000'}/webhooks/revalidate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(SAMPLE_PAYLOAD),
      }
    )
    const ms = Date.now() - start

    redirect(`/?triggered=true&status=${res.status}&elapsed=${ms}`)
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-16 font-[family-name:var(--font-geist-sans)]">
      <header className="mb-16">
        <p className="mb-2 text-sm font-medium uppercase tracking-wider text-neutral-400">
          Vercel Queues PoC
        </p>
        <h1 className="text-balance text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
          Decoupled Revalidation
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-neutral-500">
          Move heavy background work out of the webhook critical path. Cache
          invalidation returns immediately &mdash; search reindexing and TTS
          generation fan out as independent queue messages with automatic retries.
        </p>
      </header>

      {/* Before / After */}
      <section className="mb-16 grid gap-6 sm:grid-cols-2">
        {/* Before */}
        <div className="rounded-xl border border-red-200 bg-red-50/60 p-6">
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wider text-red-600">
            Before
          </h2>
          <p className="mb-4 text-xs text-neutral-500">
            Coupled &mdash; slow, fragile
          </p>
          <pre className="overflow-auto font-[family-name:var(--font-geist-mono)] text-xs leading-relaxed text-neutral-700">
            {`POST /webhooks/revalidate
 ├─ invalidateByTag()    ← fast
 ├─ revalidateSearch()   ← slow, DB-heavy
 └─ revalidateTts()      ← slow, many ops
 │
 └─ Promise.allSettled
    → 503 if ANY fails`}</pre>
          <div className="mt-4 flex items-center gap-2 text-xs text-red-600">
            <span className="inline-block h-2 w-2 rounded-full bg-red-500" />
            ~15s response &middot; single point of failure
          </div>
        </div>

        {/* After */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-6">
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wider text-emerald-600">
            After
          </h2>
          <p className="mb-4 text-xs text-neutral-500">
            Decoupled &mdash; fast, durable
          </p>
          <pre className="overflow-auto font-[family-name:var(--font-geist-mono)] text-xs leading-relaxed text-neutral-700">
            {`POST /webhooks/revalidate
 ├─ invalidateByTag()      ← awaited
 ├─ send("reindex-search") ← queued
 └─ send("generate-tts")   ← queued
 │
 └─ 201 immediately`}</pre>
          <div className="mt-4 flex items-center gap-2 text-xs text-emerald-600">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            ~200ms response &middot; auto-retry per message
          </div>
        </div>
      </section>

      {/* Key benefits */}
      <section className="mb-16">
        <h2 className="mb-6 text-lg font-semibold text-neutral-900">Why this matters</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {[
            {
              title: 'Instant cache invalidation',
              desc: 'Your CMS gets a 201 — no more timeouts.',
            },
            {
              title: 'Per-message isolation',
              desc: 'Each entry is its own queue message — failures don\u2019t block other entries.',
            },
            {
              title: 'Automatic retries',
              desc: 'Transient failures recover automatically without re-triggering the webhook.',
            },
            {
              title: 'Parallel fan-out',
              desc: 'Every entry processes independently — no sequential bottleneck.',
            },
          ].map((item) => (
            <li
              key={item.title}
              className="rounded-lg border border-neutral-200 p-4"
            >
              <p className="text-sm font-medium text-neutral-900">{item.title}</p>
              <p className="mt-1 text-sm text-neutral-500">{item.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Demo trigger */}
      <section className="mb-16">
        <h2 className="mb-2 text-lg font-semibold text-neutral-900">Try it</h2>
        <p className="mb-6 text-sm text-neutral-500">
          POST to{' '}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-[family-name:var(--font-geist-mono)] text-xs text-neutral-700">
            /webhooks/revalidate
          </code>{' '}
          with a sample CMS payload and see the fast 201.
        </p>

        <form action={triggerWebhook}>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
          >
            Trigger Webhook
          </button>
        </form>

        {triggered && (
          <div className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4 font-mono text-sm">
            <div className="mb-3 flex items-center gap-3">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  status === '201'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {status}
              </span>
              <span className="text-neutral-500">{elapsed}ms</span>
            </div>
            <pre className="overflow-auto text-neutral-700">
              {JSON.stringify(
                { revalidated: true, cacheTag: 'blog-posts', entryId: 'entry-123' },
                null,
                2
              )}
            </pre>
          </div>
        )}

        <div className="mt-4">
          <Link
            href="/cached"
            className="text-sm text-neutral-500 underline underline-offset-2 transition-colors hover:text-neutral-700"
          >
            View the cached page &rarr;
          </Link>
        </div>

        <details className="mt-4 group">
          <summary className="cursor-pointer text-sm text-neutral-500 hover:text-neutral-700">
            Sample payload
          </summary>
          <pre className="mt-2 overflow-auto rounded-lg border border-neutral-200 bg-neutral-50 p-4 font-mono text-xs text-neutral-600">
            {JSON.stringify(SAMPLE_PAYLOAD, null, 2)}
          </pre>
        </details>
      </section>

      {/* Code */}
      <section>
        <h2 className="mb-6 text-lg font-semibold text-neutral-900">How it works</h2>
        <div className="space-y-6">
          <CodeBlock
            filename="app/webhooks/revalidate/route.ts"
            code={`export async function POST(request: Request) {
  const payload = await request.json()

  // Critical path — await cache invalidation
  await invalidateByTag(payload.cacheTag)

  // Fan out each entry as its own message
  await Promise.all(
    payload.entries.flatMap((entry) => [
      send('reindex-search', entry),
      send('generate-tts', entry),
    ])
  )

  return NextResponse.json(
    { revalidated: true },
    { status: 201 }
  )
}`}
          />
          <CodeBlock
            filename="app/api/queue/route.ts"
            code={`export const POST = handleCallback({
  'reindex-search': {
    indexer: async (entry, metadata) => {
      // upsert to search index
      // throwing triggers automatic retry
    },
  },
  'generate-tts': {
    synthesizer: async (entry, metadata) => {
      // call TTS API
    },
  },
})`}
          />
        </div>
      </section>
    </main>
  )
}

function CodeBlock({ filename, code }: { filename: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-lg border border-neutral-200">
      <div className="border-b border-neutral-200 bg-neutral-50 px-4 py-2">
        <span className="font-[family-name:var(--font-geist-mono)] text-xs text-neutral-500">
          {filename}
        </span>
      </div>
      <pre className="overflow-auto bg-white p-4 font-[family-name:var(--font-geist-mono)] text-xs leading-relaxed text-neutral-800">
        {code}
      </pre>
    </div>
  )
}
