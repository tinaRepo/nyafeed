import { apiBase } from './_lib.js'

// 動的sitemap: トップ + 全投稿の個別URL（/p/:id）
export async function onRequestGet(context) {
    const base = apiBase(context.env)
    const posts = []
    try {
        for (let offset = 0; offset < 500; offset += 50) {
            const res = await fetch(`${base}/posts?offset=${offset}&limit=50`)
            if (!res.ok) break
            const page = await res.json()
            posts.push(...page)
            if (page.length < 50) break
        }
    } catch {
        // API障害時はトップのみ返す
    }
    const urls = [
        '  <url><loc>https://nyafeed.app/</loc></url>',
        ...posts.map((p) => {
            const lastmod = (p.created_at || '').slice(0, 10)
            return `  <url><loc>https://nyafeed.app/p/${p.id}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`
        }),
    ]
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`
    return new Response(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
        },
    })
}
