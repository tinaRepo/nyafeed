// トップページのheadへOGP/manifestを注入する。
// Expo Webの生成HTMLにはog:*やmanifestリンクが出力されないため補う。
const HEAD_TAGS = `
<meta property="og:site_name" content="NyaFeed">
<meta property="og:title" content="NyaFeed｜猫だけ匿名掲示板">
<meta property="og:description" content="かわいい猫だけが流れる匿名掲示板。フォローなし、DMなし、ただ猫を眺めるための癒し空間。">
<meta property="og:image" content="https://nyafeed.app/ogp.jpg">
<meta property="og:type" content="website">
<meta property="og:url" content="https://nyafeed.app/">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="NyaFeed｜猫だけ匿名掲示板">
<meta name="twitter:description" content="かわいい猫だけが流れる匿名掲示板">
<meta name="twitter:image" content="https://nyafeed.app/ogp.jpg">
<link rel="canonical" href="https://nyafeed.app/">
<link rel="manifest" href="/manifest.json">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
`

export async function onRequest(context) {
    const response = await context.next()
    const url = new URL(context.request.url)
    if (url.pathname !== '/') return response
    const contentType = response.headers.get('Content-Type') || ''
    if (!contentType.includes('text/html')) return response
    return new HTMLRewriter()
        .on('head', {
            element(element) {
                element.append(HEAD_TAGS, { html: true })
            },
        })
        .transform(response)
}
