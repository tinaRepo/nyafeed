// manifest.json を正しいMIME（application/manifest+json）で配信する。
// 静的配信だと application/json になり、iOSのPWAアイコン取得で
// manifestが無効判定される可能性を排除する。本文は静的ファイルをそのまま返す。
export async function onRequestGet(context) {
    const response = await context.next()
    const headers = new Headers(response.headers)
    headers.set('Content-Type', 'application/manifest+json')
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate')
    return new Response(response.body, { status: response.status, headers })
}
