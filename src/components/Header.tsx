import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// PWA(standalone)かどうか。iOSはstandalone時に画面上端へぼかしグラデーション帯を
// 重ねるため、その分ヘッダー内容を下げる（通常ブラウザでは余白を足さない）。
const useIsStandalone = () => {
    const [standalone, setStandalone] = useState(false);
    useEffect(() => {
        if (Platform.OS !== 'web') return;
        const mq = (globalThis as any).matchMedia?.('(display-mode: standalone)');
        const update = () =>
            setStandalone(Boolean(mq?.matches || (globalThis as any).navigator?.standalone));
        update();
        mq?.addEventListener?.('change', update);
        return () => mq?.removeEventListener?.('change', update);
    }, []);
    return standalone;
};

type Props = {
    onPost: () => void;
    onRefresh: () => void;
    isRefreshing?: boolean;
};

export default function Header({ onPost, onRefresh, isRefreshing }: Props) {
    const isStandalone = useIsStandalone();
    return (
        <View style={[styles.header, isStandalone && styles.headerStandalone]}>
            <Text style={styles.title}>🐾 NyaFeed</Text>

            <View style={styles.actions}>
                {/* 更新ボタン */}
                <TouchableOpacity
                    style={styles.refreshBtn}
                    onPress={onRefresh}
                    disabled={isRefreshing}
                >
                    {isRefreshing ? (
                        <ActivityIndicator size="small" color="#f97316" />
                    ) : (
                        <Text style={styles.refreshBtnText}>↺</Text>
                    )}
                </TouchableOpacity>

                {/* 投稿ボタン */}
                <TouchableOpacity style={styles.postBtn} onPress={onPost}>
                    <Text style={styles.postBtnText}>+ 投稿</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        width: '100%',
        // PWA(standalone)で上部のぼかし/オーバーレイに埋もれないよう前面に置く
        position: 'relative',
        zIndex: 10,
        paddingVertical: 10,
        paddingHorizontal: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    headerStandalone: {
        // iOS PWAの上部ぼかし帯を避ける追加余白（safe-area-inset-topに加算される）
        paddingTop: 34,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    refreshBtn: {
        // タップ領域は最低44px確保（PWAで押しにくい対策）
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fafafa',
    },
    refreshBtnText: {
        fontSize: 18,
        color: '#f97316',
    },
    postBtn: {
        backgroundColor: '#f97316',
        minHeight: 44,
        justifyContent: 'center',
        paddingVertical: 7,
        paddingHorizontal: 16,
        borderRadius: 22,
    },
    postBtnText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: 'bold',
    },
});