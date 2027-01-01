// GA4イベント送信（最小実装）
// gtag.js は functions/_middleware.js が本番ホスト nyafeed.app のみに注入する。
// devプレビュー等では window.gtag が無いため何もしない。
export const trackEvent = (
    name: 'share_x' | 'share_generic' | 'post_create',
    params?: Record<string, string | number | boolean>,
) => {
    try {
        const gtag = (globalThis as any).gtag
        if (typeof gtag === 'function') {
            gtag('event', name, params ?? {})
        }
    } catch {
        // 計測失敗でアプリの動作を止めない
    }
}
