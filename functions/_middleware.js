// トップページのheadへOGP/アイコン/GA4/JSON-LDを注入し、title・descriptionを整える。
// Expo Webの生成HTMLにはog:*やmanifestリンク等が出力されないため補う。
// _routes.json の include（/ , /p/*, /sitemap.xml）の範囲でのみ実行される。
// /p/:id は functions/p/[id].js が自前でheadを組み立てるため、ここではトップのみ対象。
import { ICON_TAGS, SITE_DESCRIPTION, SITE_TITLE, apiBase, escapeHtml, gaTags, googleSiteVerificationTag } from './_lib.js'

const JSON_LD = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'WebSite',
            '@id': 'https://nyafeed.app/#website',
            url: 'https://nyafeed.app/',
            name: 'NyaFeed',
            alternateName: SITE_TITLE,
            description: SITE_DESCRIPTION,
            inLanguage: 'ja',
            publisher: { '@id': 'https://nyafeed.app/#organization' },
        },
        {
            '@type': 'Organization',
            '@id': 'https://nyafeed.app/#organization',
            name: 'NyaFeed',
            url: 'https://nyafeed.app/',
            logo: 'https://nyafeed.app/icon-512.png',
        },
    ],
})

const headTags = (hostname, env) => `
<meta name="description" content="${SITE_DESCRIPTION}">
<meta name="keywords" content="猫,猫画像,猫写真,猫の写真,猫掲示板,猫写真掲示板,匿名掲示板,猫投稿,猫好き,癒し">
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://nyafeed.app/">
<meta property="og:site_name" content="NyaFeed">
<meta property="og:title" content="${SITE_TITLE}">
<meta property="og:description" content="${SITE_DESCRIPTION}">
<meta property="og:image" content="https://nyafeed.app/ogp-square.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="1200">
<meta property="og:image:alt" content="${SITE_TITLE}">
<meta property="og:image" content="https://nyafeed.app/ogp.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${SITE_TITLE}">
<meta property="og:type" content="website">
<meta property="og:url" content="https://nyafeed.app/">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${SITE_TITLE}">
<meta name="twitter:description" content="${SITE_DESCRIPTION}">
<meta name="twitter:image" content="https://nyafeed.app/ogp.jpg">
<meta name="twitter:image:alt" content="${SITE_TITLE}">
${ICON_TAGS}
<style>html,body{background:#fff}</style>
<script type="application/ld+json">${JSON_LD}</script>
${gaTags(hostname)}
${googleSiteVerificationTag(env)}
`

// JS無効環境・クローラー向けの可視説明文（アプリ内フッターの説明と同内容。隠しテキストにはしない）
// 最近の猫写真投稿への内部リンクも載せ、個別投稿ページがクロールされやすくする。
const noscriptHtml = (recentPosts) => `
<noscript>
  <main style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Sans','Noto Sans JP',sans-serif;color:#333;line-height:1.8">
    <h1 style="font-size:22px">🐾 NyaFeed｜猫の写真だけの匿名掲示板</h1>
    <p>${SITE_DESCRIPTION}</p>
    <h2 style="font-size:17px">猫の写真を匿名で投稿できる掲示板</h2>
    <p>新着・リアクションランキング・今日の猫の3つのフィードで、かわいい猫の写真・猫画像を楽しめます。投稿は登録不要の匿名で、任意でXアカウントを表示することもできます。猫しか投稿できない仕組みなので、猫画像だけを眺めたいときにどうぞ。</p>
    ${recentPosts.length ? `<h2 style="font-size:17px">最近の猫の写真</h2><ul>${recentPosts.map((p) => `<li><a href="/p/${escapeHtml(p.id)}">${escapeHtml(p.comment?.trim() || 'かわいい猫の写真')}</a></li>`).join('')}</ul>` : ''}
    <p>NyaFeedの表示にはJavaScriptが必要です。JavaScriptを有効にして再読み込みしてください。</p>
  </main>
</noscript>
`

export async function onRequest(context) {
    const response = await context.next()
    const url = new URL(context.request.url)
    if (url.pathname !== '/') return response
    const contentType = response.headers.get('Content-Type') || ''
    if (!contentType.includes('text/html')) return response
    // noscript内の内部リンク用に最近の投稿を取得（失敗してもページ表示は止めない）
    let recentPosts = []
    try {
        const res = await fetch(`${apiBase(context.env)}/posts`)
        if (res.ok) recentPosts = (await res.json()).slice(0, 10)
    } catch {
        recentPosts = []
    }
    return new HTMLRewriter()
        // Expo生成HTMLのtitle/description/theme-color/faviconを正しい値へ書き換える
        // （append側のmeta descriptionと重複しないよう、既存のものは除去する）
        .on('title', {
            element(element) {
                element.setInnerContent(SITE_TITLE)
            },
        })
        // viewport-fit=cover で env(safe-area-inset-*) を有効化し、
        // PWA(standalone)でヘッダーがステータスバー領域へ食い込まないようにする。
        // 既存metaの書き換えのみ（重複させない）。
        .on('meta[name="viewport"]', {
            element(element) {
                element.setAttribute(
                    'content',
                    'width=device-width, initial-scale=1, viewport-fit=cover',
                )
            },
        })
        .on('meta[name="description"]', {
            element(element) {
                element.remove()
            },
        })
        .on('meta[name="theme-color"]', {
            element(element) {
                element.remove()
            },
        })
        .on('link[rel="icon"]', {
            element(element) {
                element.remove()
            },
        })
        .on('head', {
            element(element) {
                element.append(headTags(url.hostname, context.env), { html: true })
            },
        })
        .on('body', {
            element(element) {
                element.append(noscriptHtml(recentPosts), { html: true })
            },
        })
        .transform(response)
}
