// Automated daily placement trend sync script (Node 22 native fetch)
// Run locally: npm run sync:trends
// Runs automatically via .github/workflows/sync-placement-trends.yml

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

// Fetch top fresher / hiring / AI engineering signals from public HN Algolia API
async function fetchLiveTechSignals() {
  const query = encodeURIComponent('hiring')
  const url = `https://hn.algolia.com/api/v1/search_by_date?query=${query}&tags=story&hitsPerPage=6`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Feed fetch failed: ${res.status}`)
  const data = await res.json()

  return (data.hits || [])
    .filter((h) => h.title && h.objectID)
    .slice(0, 4)
    .map((h) => ({
      id: `live-hn-${h.objectID}`,
      title: h.title.slice(0, 120),
      category: 'Live Feed',
      summary: `Trending engineering & hiring discussion (${h.points || 0} points, ${h.num_comments || 0} comments). Review for interview awareness.`,
      source_name: 'Hacker News',
      source_url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
      metric_label: 'Signals',
      metric_value: `${h.points || 0} pts`,
      published_at: h.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))
}

async function main() {
  console.log(`[sync-trends] Starting sync at ${new Date().toISOString()}`)
  const items = await fetchLiveTechSignals()
  console.log(`[sync-trends] Fetched ${items.length} live trend items.`)

  if (items.length === 0) {
    console.log('[sync-trends] No new items returned — exiting cleanly.')
    return
  }

  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.log('[sync-trends] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — dry-run preview:')
    for (const it of items) console.log(`  - ${it.title} (${it.metric_value})`)
    return
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY)
  const { error } = await supabase
    .from('placement_trends')
    .upsert(items, { onConflict: 'id' })

  if (error) {
    console.error('[sync-trends] Upsert error:', error.message)
    process.exit(1)
  }

  console.log('[sync-trends] Successfully upserted live trends into Supabase.')
}

main().catch((err) => {
  console.error('[sync-trends] Fatal error:', err)
  process.exit(1)
})
