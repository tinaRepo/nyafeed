import { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Cat } from '../types/cat';

type Props = {
    cat: Cat;
    rank?: number;  // ランキング表示時の順位
    width: number;
    onPress: () => void;
};

// 横リスト（グリッド）のサムネイル。写真メイン＋コメント1行＋リアクション合計。
// タップで1画面モードの該当猫へ移動する（App側で制御）。
export default function CatGridItem({ cat, rank, width, onPress }: Props) {
    const [imgError, setImgError] = useState(false);
    const totalReactions = Object.values(cat.reactions).reduce((sum, n) => sum + n, 0);

    return (
        <TouchableOpacity
            style={[styles.item, { width }]}
            onPress={onPress}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={cat.comment ? `${cat.comment}を大きく表示` : '猫の写真を大きく表示'}
        >
            <View style={styles.thumbWrap}>
                {imgError ? (
                    <View style={styles.thumbFallback}>
                        <Text style={styles.thumbFallbackIcon}>🐱</Text>
                    </View>
                ) : (
                    <Image
                        source={{ uri: cat.imageUrl }}
                        style={styles.thumb}
                        resizeMode="cover"
                        onError={() => setImgError(true)}
                    />
                )}
                {rank !== undefined && (
                    <View style={styles.rankBadge}>
                        <Text style={styles.rankBadgeText}>
                            {rank === 1 ? '👑1位' : rank === 2 ? '🥈2位' : rank === 3 ? '🥉3位' : `${rank}位`}
                        </Text>
                    </View>
                )}
                {totalReactions > 0 && (
                    <View style={styles.reactionBadge}>
                        <Text style={styles.reactionBadgeText}>🐾 {totalReactions}</Text>
                    </View>
                )}
            </View>
            <Text style={styles.comment} numberOfLines={1}>
                {cat.comment || '🐱'}
            </Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    item: {
        backgroundColor: '#fff',
        borderRadius: 10,
        overflow: 'hidden',
        boxShadow: '0px 1px 4px rgba(0,0,0,0.08)',
        elevation: 1,
    },
    thumbWrap: {
        position: 'relative',
    },
    thumb: {
        width: '100%',
        aspectRatio: 1,
        backgroundColor: '#f0f0f0',
    },
    thumbFallback: {
        width: '100%',
        aspectRatio: 1,
        backgroundColor: '#f7f7f7',
        alignItems: 'center',
        justifyContent: 'center',
    },
    thumbFallbackIcon: { fontSize: 28 },
    rankBadge: {
        position: 'absolute',
        top: 4,
        left: 4,
        zIndex: 1,
        backgroundColor: 'rgba(249,115,22,0.92)',
        borderRadius: 999,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    rankBadgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    reactionBadge: {
        position: 'absolute',
        bottom: 4,
        right: 4,
        backgroundColor: 'rgba(0,0,0,0.55)',
        borderRadius: 999,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    reactionBadgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '600',
    },
    comment: {
        fontSize: 11,
        color: '#555',
        paddingHorizontal: 6,
        paddingVertical: 5,
    },
});
