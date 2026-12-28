// Vercel Serverless Function: Live AI & hiring placement signals
// Used by the frontend when Supabase placement_trends is empty or stale.
// No secrets required — queries public Hacker News Algolia API with a short cache header.

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    const query = encodeURIComponent('AI OR hiring OR software engineer')
    const url = `https://hn.algolia.com/api/v1/search_by_date?query=${query}&tags=story&hitsPerPage=8`
    const upstream = await fetch(url, { signal: controller.signal })
    clearTimeout(timer)

    if (!upstream.ok) {
      return res.status(502).json({ error: `Upstream feed failed (${upstream.status})` })
    }

    const data = await upstream.json()
    const nowIso = new Date().toISOString()
    const items = (data.hits || [])
      .filter((h) => h && h.title && h.objectID)
      .slice(0, 6)
      .map((h) => ({
        id: `live-hn-${h.objectID}`,
        title: String(h.title).slice(0, 120),
        category: 'Live Feed',
        summary: `Trending engineering & hiring signal (${h.points || 0} points, ${h.num_comments || 0} comments). Good context for tech interviews and HR rounds.`,
        source_name: 'Hacker News',
        source_url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
        metric_label: 'Signals',
        metric_value: `${h.points || 0} pts`,
        published_at: h.created_at || nowIso,
        updated_at: nowIso,
      }))

    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800')
    return res.status(200).json({ items, fetchedAt: nowIso, source: 'live-api' })
  } catch (err) {
    const msg = err && err.name === 'AbortError' ? 'Live feed timed out' : 'Could not reach live feed'
    return res.status(502).json({ error: msg })
  }
}
