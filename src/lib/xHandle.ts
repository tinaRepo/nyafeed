// Xアカウント（任意入力）の正規化・検証・記憶
// 匿名が売りのため入力は任意。表示時は本人確認なしでそのまま表示される。

const STORAGE_KEY = 'nyafeed_x_handle'

export const X_HANDLE_PATTERN = /^[A-Za-z0-9_]{1,15}$/

// @あり/なし両対応。空入力は null（未入力）、形式不正は undefined を返す
export const normalizeXHandle = (value: string): string | null | undefined => {
    const trimmed = value.trim()
    if (!trimmed) return null
    const handle = trimmed.replace(/^@/, '')
    return X_HANDLE_PATTERN.test(handle) ? handle : undefined
}

// APIレスポンス等の表示用検証（不正値は表示しない）
export const sanitizeXHandle = (value: unknown): string | null => {
    if (typeof value !== 'string') return null
    const handle = value.trim().replace(/^@/, '')
    return X_HANDLE_PATTERN.test(handle) ? handle : null
}

// Webのみ localStorage に記憶し、次回自動入力する
export const loadSavedXHandle = (): string => {
    try {
        return (globalThis as any).localStorage?.getItem(STORAGE_KEY) ?? ''
    } catch {
        return ''
    }
}

export const saveXHandle = (handle: string | null) => {
    try {
        const storage = (globalThis as any).localStorage
        if (!storage) return
        if (handle) storage.setItem(STORAGE_KEY, handle)
        else storage.removeItem(STORAGE_KEY)
    } catch {
        // 記憶できなくても投稿は続行する
    }
}
