import { unstable_cache } from 'next/cache'
import Link from 'next/link'
import { CacheTimer } from './cache-timer'

const getCachedTimestamp = unstable_cache(
  async () => ({ timestamp: Date.now() }),
  ['blog-posts-timestamp'],
  { tags: ['blog-posts'] }
)

export default async function CachedPage() {
  const { timestamp } = await getCachedTimestamp()
  const date = new Date(timestamp)

  return (
    <main className="mx-auto max-w-4xl px-6 py-16 font-[family-name:var(--font-geist-sans)]">
      <header className="mb-12">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1 text-sm text-neutral-400 transition-colors hover:text-neutral-600"
        >
          &larr; Back to demo
        </Link>
        <p className="mb-2 text-sm font-medium uppercase tracking-wider text-neutral-400">
          Cache tag: blog-posts
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
          Cached Page
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-neutral-500">
          This page is cached with the{' '}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-[family-name:var(--font-geist-mono)] text-xs text-neutral-700">
            blog-posts
          </code>{' '}
          tag. Trigger the webhook to invalidate it, then refresh to see a new
          timestamp.
        </p>
      </header>

      <section className="mb-12">
        <div className="rounded-xl border border-neutral-200 bg-white p-8">
          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-neutral-400">
            Rendered at
          </p>
          <p className="font-[family-name:var(--font-geist-mono)] text-2xl font-semibold tabular-nums text-neutral-900">
            {date.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: true,
            })}
          </p>
          <p className="mt-1 font-[family-name:var(--font-geist-mono)] text-sm tabular-nums text-neutral-400">
            {date.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            <CacheTimer timestamp={timestamp} />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-blue-200 bg-blue-50/60 p-6">
        <h2 className="mb-3 text-sm font-semibold text-blue-900">
          How to test
        </h2>
        <ol className="space-y-2 text-sm text-blue-800">
          <li>
            1. Note the timestamp above.
          </li>
          <li>
            2.{' '}
            <Link href="/" className="underline underline-offset-2 hover:text-blue-600">
              Go to the demo page
            </Link>{' '}
            and click <strong>Trigger Webhook</strong>.
          </li>
          <li>
            3. Come back here and refresh &mdash; the timestamp will be new.
          </li>
        </ol>
      </section>
    </main>
  )
}
