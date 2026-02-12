import { handleCallback } from '@vercel/queue'

interface Entry {
  id: string
  slug: string
  title: string
}

export const POST = handleCallback({
  'reindex-search': {
    indexer: async (message) => {
      const entry = message as Entry

      console.log(`[reindex-search] Indexing entry: ${entry.id} — ${entry.title}`)

      // Simulate calling a search indexing API (e.g. Algolia, Elasticsearch)
      const response = await fetch('https://httpbin.org/post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objectID: entry.id,
          slug: entry.slug,
          title: entry.title,
          updatedAt: new Date().toISOString(),
        }),
      })

      if (!response.ok) {
        // Throwing triggers automatic retry
        throw new Error(`Failed to index entry ${entry.id}: ${response.status}`)
      }

      console.log(`[reindex-search] Indexed entry: ${entry.id}`)
    },
  },

  'generate-tts': {
    synthesizer: async (message) => {
      const entry = message as Entry

      console.log(`[generate-tts] Generating TTS for entry: ${entry.id} — ${entry.title}`)

      // Simulate TTS API call (e.g. ElevenLabs, Google Cloud TTS)
      const response = await fetch('https://httpbin.org/post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryId: entry.id,
          text: entry.title,
          voice: 'en-US-default',
          requestedAt: new Date().toISOString(),
        }),
      })

      if (!response.ok) {
        throw new Error(`Failed to generate TTS for entry ${entry.id}: ${response.status}`)
      }

      const audioUrl = `https://cdn.example.com/tts/${entry.id}.mp3`
      console.log(`[generate-tts] Audio ready: ${audioUrl}`)
    },
  },
})
