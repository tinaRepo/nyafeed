import { apiBase, escapeHtml } from '../_lib.js'

// 個別投稿ページ: 猫写真をOGPに出してX等でシェアできるようにする。
// アプリ本体（SPA）とは別に、クローラーとリンク先訪問者向けの軽量ページを返す。
export async function onRequestGet(context) {
    const { params, env } = context
    const id = params.id
    let post = null
    try {
        const res = await fetch(`${apiBase(env)}/posts/${encodeURIComponent(id)}`)
        if (res.ok) post = await res.json()
    } catch {
        post = null
    }

    if (!post) {
        return new Response(notFoundHtml(), {
            status: 404,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
        })
    }

    const pageUrl = `https://nyafeed.app/p/${post.id}`
    const comment = post.comment?.trim() || 'かわいい猫の投稿'
    const title = `${comment} | NyaFeed`
    const description = 'NyaFeedは、猫画像だけが流れる匿名掲示板です。フォローなし、DMなし、ただ猫を眺めるための癒し空間。'
    const reactionTotal = Object.values(post.reactions || {}).reduce((a, b) => a + b, 0)
    const shareText = encodeURIComponent(`${comment} 🐾`)
    const shareUrl = encodeURIComponent(pageUrl)
    const jsonLd = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ImageObject',
        contentUrl: post.image_url,
        caption: comment,
        uploadDate: post.created_at,
        url: pageUrl,
    })

    const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${pageUrl}">
<meta property="og:site_name" content="NyaFeed">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:image" content="${escapeHtml(post.image_url)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${pageUrl}">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(title)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
<meta name="twitter:image" content="${escapeHtml(post.image_url)}">
<meta name="theme-color" content="#f97316">
<link rel="icon" href="/favicon.ico">
<script type="application/ld+json">${jsonLd}</script>
<style>
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif;background:#fff7ed;color:#333}
  .wrap{max-width:560px;margin:0 auto;padding:16px}
  header{font-weight:700;font-size:20px;padding:8px 0 16px}
  header a{color:#f97316;text-decoration:none}
  .card{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.08)}
  .card img{width:100%;display:block;aspect-ratio:1;object-fit:cover;background:#f0f0f0}
  .body{padding:16px}
  .comment{font-size:16px;line-height:1.6;margin:0 0 8px}
  .meta{font-size:13px;color:#999;margin:0 0 16px}
  .actions{display:flex;gap:10px;flex-wrap:wrap}
  .btn{display:inline-block;padding:10px 18px;border-radius:999px;text-decoration:none;font-size:14px;font-weight:600}
  .primary{background:#f97316;color:#fff}
  .ghost{background:#fff;color:#f97316;border:1px solid #f97316}
  footer{text-align:center;color:#bbb;font-size:12px;padding:24px 0}
</style>
</head>
<body>
<div class="wrap">
  <header><a href="/">🐾 NyaFeed</a></header>
  <main class="card">
    <img src="${escapeHtml(post.image_url)}" alt="${escapeHtml(comment)}">
    <div class="body">
      <p class="comment">${escapeHtml(comment)}</p>
      <p class="meta">リアクション ${reactionTotal}件</p>
      <div class="actions">
        <a class="btn primary" href="/">もっと猫を見る</a>
        <a class="btn ghost" href="https://x.com/intent/post?text=${shareText}&hashtags=NyaFeed&url=${shareUrl}" target="_blank" rel="noopener">Xでシェア</a>
      </div>
    </div>
  </main>
  <footer>© NyaFeed｜猫しか投稿できない匿名掲示板</footer>
</div>
</body>
</html>`

    return new Response(html, {
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
        },
    })
}

function notFoundHtml() {
    return `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>投稿が見つかりません | NyaFeed</title>
<meta name="robots" content="noindex">
</head><body style="font-family:sans-serif;text-align:center;padding:48px 16px">
<p style="font-size:40px">😿</p>
<p>この投稿は見つかりませんでした。</p>
<p><a href="/" style="color:#f97316">🐾 NyaFeedのフィードへ</a></p>
</body></html>`
}
