// Pages Functions共通: API接続先とHTMLエスケープ
export const apiBase = (env) =>
    env.API_BASE_URL || 'https://nyafeed-api.amukat0823.workers.dev'

export const escapeHtml = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
