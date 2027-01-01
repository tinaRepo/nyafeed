// Pages Functions共通: API接続先・HTMLエスケープ・共通head部品
export const apiBase = (env) =>
    env.API_BASE_URL || 'https://nyafeed-api.amukat0823.workers.dev'

export const escapeHtml = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')

export const SITE_TITLE = 'NyaFeed｜猫だけ匿名掲示板'
export const SITE_DESCRIPTION =
    'NyaFeedは、かわいい猫の写真だけが流れる匿名掲示板です。登録・フォロー・DMなしで、猫を眺めてリアクションしたり、自分の猫を匿名で投稿したりできます。ただ猫を眺めるための癒し空間です。'

// iOS共有シート/ホーム画面・Androidホーム画面で猫アイコンが出るためのリンク群。
// ?v=2 は、アイコン設置前にPWA追加/共有した端末の古いアイコンキャッシュ（汎用コンパス）を
// 回避するためのキャッシュバスター。theme-colorは白いヘッダーに合わせ白（オレンジだと
// iOSの上部バー/ぼかし帯がオレンジに色付き、ヘッダーに被って見える）。
// favicon.ico は Expo が assets/favicon.png から生成し 16/32px を含む。
// （32px PNG単体はバイナリのため push-files で追加できず、icoで代替）
export const ICON_TAGS = `
<link rel="icon" href="/favicon.ico?v=2" sizes="32x32">
<link rel="shortcut icon" href="/favicon.ico?v=2">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png?v=2">
<link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png?v=2">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
<link rel="apple-touch-icon-precomposed" sizes="180x180" href="/apple-touch-icon.png?v=2">
<link rel="manifest" href="/manifest.json?v=2">
<meta name="theme-color" content="#ffffff">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="NyaFeed">
<meta name="application-name" content="NyaFeed">
`

const GA_MEASUREMENT_ID = 'G-87Y6HYNMVJ'

// GA4: 本番ホスト nyafeed.app のみ計測する。
// devプレビュー（*.nyafeed.pages.dev 等）ではタグ自体を注入しない。
export const gaTags = (hostname) => {
    if (hostname !== 'nyafeed.app') return ''
    return `
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', '${GA_MEASUREMENT_ID}', { send_page_view: true });
</script>
`
}

// Xハンドルの検証（表示・リンク生成前に必ず通す。APIレスポンスも信用しない）
export const sanitizeXHandle = (value) => {
    if (typeof value !== 'string') return null
    const handle = value.trim().replace(/^@/, '')
    return /^[A-Za-z0-9_]{1,15}$/.test(handle) ? handle : null
}
