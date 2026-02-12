import { invalidateByTag } from '@vercel/functions'
import { send } from '@vercel/queue'
import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'

interface Entry {
  id: string
  slug: string
  title: string
}

interface WebhookPayload {
  cacheTag: string
  entryId: string
  entries: Entry[]
}

export async function POST(request: Request) {
  const payload: WebhookPayload = await request.json()

  // Critical path — await cache invalidation
  revalidateTag(payload.cacheTag)
  try {
    await invalidateByTag(payload.cacheTag)
  } catch {
    // invalidateByTag is a no-op outside of Vercel
    console.log(`[webhook] invalidateByTag skipped (local dev): ${payload.cacheTag}`)
  }

  // Background work — fan out each entry as its own message
  // send() enqueues and returns quickly
  // Each message is independently processed and retried
  await Promise.all(
    payload.entries.flatMap((entry) => [
      send('reindex-search', entry),
      send('generate-tts', entry),
    ])
  )

  return NextResponse.json(
    {
      revalidated: true,
      cacheTag: payload.cacheTag,
      entryId: payload.entryId,
    },
    { status: 201 }
  )
}
