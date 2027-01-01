// トップページのheadへOGP/アイコン/GA4/JSON-LDを注入し、title・descriptionを整える。
// Expo Webの生成HTMLにはog:*やmanifestリンク等が出力されないため補う。
// _routes.json の include（/ , /p/*, /sitemap.xml）の範囲でのみ実行される。
// /p/:id は functions/p/[id].js が自前でheadを組み立てるため、ここではトップのみ対象。
import { ICON_TAGS, SITE_DESCRIPTION, SITE_TITLE, gaTags } from './_lib.js'

const JSON_LD = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'WebSite',
            '@id': 'https://nyafeed.app/#website',
            url: 'https://nyafeed.app/',
            name: 'NyaFeed',
            alternateName: 'NyaFeed｜猫だけ匿名掲示板',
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

const headTags = (hostname) => `
<meta name="description" content="${SITE_DESCRIPTION}">
<meta name="keywords" content="猫,猫画像,猫写真,猫掲示板,匿名掲示板,猫好き,癒し,cat,cats">
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://nyafeed.app/">
<meta property="og:site_name" content="NyaFeed">
<meta property="og:title" content="${SITE_TITLE}">
<meta property="og:description" content="${SITE_DESCRIPTION}">
<meta property="og:image" content="https://nyafeed.app/ogp.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="NyaFeed｜猫だけ匿名掲示板">
<meta property="og:type" content="website">
<meta property="og:url" content="https://nyafeed.app/">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${SITE_TITLE}">
<meta name="twitter:description" content="${SITE_DESCRIPTION}">
<meta name="twitter:image" content="https://nyafeed.app/ogp.jpg">
<meta name="twitter:image:alt" content="NyaFeed｜猫だけ匿名掲示板">
${ICON_TAGS}
<style>html,body{background:#fff}</style>
<script type="application/ld+json">${JSON_LD}</script>
${gaTags(hostname)}
`

// JS無効環境・クローラー向けの可視説明文（アプリ内フッターの説明と同内容。隠しテキストにはしない）
const NOSCRIPT_HTML = `
<noscript>
  <main style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Sans','Noto Sans JP',sans-serif;color:#333;line-height:1.8">
    <h1 style="font-size:22px">🐾 NyaFeed｜猫だけ匿名掲示板</h1>
    <p>${SITE_DESCRIPTION}</p>
    <p>新着・リアクションランキング・今日の猫の3つのフィードで、かわいい猫の写真を楽しめます。投稿は匿名で、任意でXアカウントを表示することもできます。</p>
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
                element.append(headTags(url.hostname), { html: true })
            },
        })
        .on('body', {
            element(element) {
                element.append(NOSCRIPT_HTML, { html: true })
            },
        })
        .transform(response)
}
