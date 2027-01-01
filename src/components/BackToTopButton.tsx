import { StyleSheet, Text, TouchableOpacity } from 'react-native';

type Props = {
    visible: boolean;
    onPress: () => void;
};

// スクロールで下に行ったときだけ出る「トップへ戻る」フローティングボタン。
// フッター（フィード末尾・スクロール内）や投稿ボタン（ヘッダー）とは重ならない右下配置。
export default function BackToTopButton({ visible, onPress }: Props) {
    if (!visible) return null;
    return (
        <TouchableOpacity
            style={styles.button}
            onPress={onPress}
            accessibilityLabel="トップへ戻る"
            accessibilityRole="button"
        >
            <Text style={styles.paw}>🐾</Text>
            <Text style={styles.arrow}>↑</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        position: 'absolute',
        right: 16,
        // ホームインジケータ/フッターと重ならないよう下から余白を取る
        bottom: 28,
        // タップ領域は最低44px確保
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: '#f97316',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 4,
    },
    paw: {
        fontSize: 16,
        lineHeight: 18,
    },
    arrow: {
        fontSize: 13,
        lineHeight: 15,
        fontWeight: 'bold',
        color: '#fff',
    },
});
