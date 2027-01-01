// Pages Functions共通: API接続先・HTMLエスケープ・共通head部品
export const apiBase = (env) =>
    env.API_BASE_URL || 'https://nyafeed-api.amukat0823.workers.dev'

export const escapeHtml = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')

// SEO: 「猫 掲示板」は里親募集系（ネコジルシ等）が強く検索意図も異なるため、
// 「猫の写真 掲示板」「猫画像 投稿」「匿名 猫写真」等の意図に合う語をtitle/descriptionへ自然に入れる。
export const SITE_TITLE = 'NyaFeed｜猫の写真だけの匿名掲示板'
export const SITE_DESCRIPTION =
    'NyaFeedは、かわいい猫の写真・猫画像だけが流れる匿名掲示板です。登録不要・フォロー・DMなしで、猫の写真を眺めてリアクションしたり、自分の猫の写真を匿名で投稿したりできます。ただ猫を眺めるための癒し空間です。'

// iOS共有シート/ホーム画面・Androidホーム画面で猫アイコンが出るためのリンク群。
// 実機で「再追加しても汎用コンパスのまま」だったため、キャッシュ説を棄却して以下を排除した:
// - hrefの ?v=2 クエリ（iOSがクエリ付きapple-touch-iconを拾わない可能性）→ クエリなし
// - RGBA（アルファチャンネル付き）PNG → RGB・不透過の180x180を新ファイル名で配信
//   （functions/apple-touch-icon-180.png.js、実体は functions/_icon.js）
// - 廃止済みの apple-touch-icon-precomposed 指定 → 削除（ルートprobe用ファイルはFunctionで応答）
// theme-colorは白いヘッダーに合わせ白（オレンジだとiOSの上部バー/ぼかし帯が色付く）。
// favicon.ico は Expo が assets/favicon.png から生成し 16/32px を含む。
export const ICON_TAGS = `
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="apple-touch-icon" sizes="120x120" href="/apple-touch-icon-120.png">
<link rel="apple-touch-icon" sizes="152x152" href="/apple-touch-icon-152.png">
<link rel="apple-touch-icon" sizes="167x167" href="/apple-touch-icon-167.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon-180.png">
<meta name="msapplication-TileImage" content="/icon-192.png">
<meta name="msapplication-TileColor" content="#ffffff">
<link rel="manifest" href="/manifest.json">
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

// Google Search Console 所有権確認（HTMLタグ方式）用。
// Pages環境変数 GOOGLE_SITE_VERIFICATION に確認コードを設定するとmetaを注入する。
// DNS TXT方式で確認済みの場合は未設定でよい。
export const googleSiteVerificationTag = (env) => {
    const code = env?.GOOGLE_SITE_VERIFICATION
    return code ? `<meta name="google-site-verification" content="${escapeHtml(code)}">` : ''
}
