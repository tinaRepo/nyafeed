import { useState } from 'react';
import { Image, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Cat, ReactionKey, Reactions } from '../types/cat';
import ReactionBar from './ReactionBar';
import CatImageDetail from './CatImageDetail';
import ReportModal from './ReportModal';
import { ReactionMasterItem } from '../lib/api';
import { trackEvent } from '../lib/analytics';
import { sanitizeXHandle } from '../lib/xHandle';

type Props = {
    cat: Cat;
    reactionMaster: ReactionMasterItem[];
    onError?: (message: string) => void;
    rank?: number;  // ランキング表示時の順位
};

export default function CatCard({ cat, reactionMaster, onError, rank }: Props) {
    const [reactions, setReactions] = useState<Reactions>({ ...cat.reactions });
    const [activeKeys, setActiveKeys] = useState<Set<ReactionKey>>(new Set());
    const [detailVisible, setDetailVisible] = useState(false);
    const [reportVisible, setReportVisible] = useState(false);
    const [imgError, setImgError] = useState(false);
    const [isReported, setIsReported] = useState(false);  // 通報後に非表示
    const [copied, setCopied] = useState(false);

    const shareUrl = `https://nyafeed.app/p/${cat.id}`;
    const shareText = cat.comment ? `${cat.comment} 🐾` : 'かわいい猫を見つけた 🐾';
    const xHandle = sanitizeXHandle(cat.xHandle);

    // Xでシェア: #NyaFeed は text 内に入れ、url パラメータを末尾に置く。
    // hashtags パラメータを使うとURLが本文末尾でなくなり、XがURLをカードに
    // 置き換えて隠さず本文にURLが残ってしまうため使わない。
    // URL自体はOGPカード（猫写真）生成に必要なため残す。
    // （Web Share経由だとX側でtextが落ちることがあるため、明示ボタンで直接開く）
    const handleShareX = () => {
        trackEvent('share_x', { post_id: cat.id });
        const intent = 'https://x.com/intent/post'
            + `?text=${encodeURIComponent(`${shareText} #NyaFeed`)}`
            + `&url=${encodeURIComponent(shareUrl)}`;
        (globalThis as any).open?.(intent, '_blank');
    };

    const handleOpenXProfile = () => {
        if (!xHandle) return;
        const url = `https://x.com/${xHandle}`;
        if (Platform.OS === 'web') {
            (globalThis as any).open?.(url, '_blank', 'noopener,noreferrer');
        } else {
            Linking.openURL(url).catch(() => {});
        }
    };

    // 汎用シェア（Web Share API → クリップボードコピー → X投稿画面）
    const handleShare = async () => {
        trackEvent('share_generic', { post_id: cat.id });
        const text = `${shareText} #NyaFeed`;
        const nav = (globalThis as any).navigator;
        try {
            if (nav?.share) {
                await nav.share({ title: 'NyaFeed', text, url: shareUrl });
                return;
            }
            if (nav?.clipboard?.writeText) {
                await nav.clipboard.writeText(`${text} ${shareUrl}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
                return;
            }
            throw new Error('share not supported');
        } catch (e: any) {
            if (e?.name === 'AbortError') return;  // ユーザーがキャンセル
            handleShareX();
        }
    };

    // 通報済みは表示しない
    if (isReported) return null

    const handleReact = (key: ReactionKey, updatedReactions?: Reactions) => {
        if (updatedReactions) {
            setReactions(updatedReactions)
        } else {
            const isActive = activeKeys.has(key)
            setReactions((prev) => ({
                ...prev,
                [key]: isActive ? prev[key] - 1 : prev[key] + 1,
            }))
        }
        setActiveKeys((prev) => {
            const next = new Set(prev)
            activeKeys.has(key) ? next.delete(key) : next.add(key)
            return next
        })
    }

    return (
        <View style={styles.card}>
            {/* ランキング順位バッジ */}
            {rank !== undefined && (
                <View style={styles.rankBadge}>
                    <Text style={styles.rankBadgeText}>
                        {rank === 1 ? '👑 1位' : rank === 2 ? '🥈 2位' : rank === 3 ? '🥉 3位' : `${rank}位`}
                    </Text>
                </View>
            )}

            {/* 画像 */}
            <TouchableOpacity onPress={() => setDetailVisible(true)} activeOpacity={0.95}>
                {imgError ? (
                    <View style={styles.imageFallback}>
                        <Text style={styles.imageFallbackIcon}>🐱</Text>
                        <Text style={styles.imageFallbackText}>画像を表示できません</Text>
                    </View>
                ) : (
                    <Image
                        source={{ uri: cat.imageUrl }}
                        style={styles.image}
                        resizeMode="cover"
                        onError={() => setImgError(true)}
                    />
                )}
            </TouchableOpacity>

            {/* コメント + シェア/通報ボタン */}
            <View style={styles.commentRow}>
                <Text style={styles.comment}>{cat.comment || '🐱'}</Text>
                <TouchableOpacity style={styles.xShareBtn} onPress={handleShareX}>
                    <Text style={styles.xShareBtnText}>𝕏 シェア</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
                    <Text style={styles.shareBtnText}>{copied ? 'コピー済み✓' : '🔗'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.reportBtn}
                    onPress={() => setReportVisible(true)}
                >
                    <Text style={styles.reportBtnText}>🚩</Text>
                </TouchableOpacity>
            </View>

            {/* Xアカウント（任意入力・本人確認なしで表示） */}
            {xHandle && (
                <View style={styles.handleRow}>
                    <TouchableOpacity onPress={handleOpenXProfile}>
                        <Text style={styles.handleText}>@{xHandle}</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* リアクション */}
            <ReactionBar
                postId={cat.id}
                reactions={reactions}
                activeKeys={activeKeys}
                reactionMaster={reactionMaster}
                onReact={handleReact}
                onError={onError}
            />

            {/* 詳細モーダル */}
            <CatImageDetail
                uri={cat.imageUrl}
                visible={detailVisible}
                onClose={() => setDetailVisible(false)}
            />

            {/* 通報モーダル */}
            <ReportModal
                postId={cat.id}
                visible={reportVisible}
                onClose={() => setReportVisible(false)}
                onReported={() => setIsReported(true)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        marginHorizontal: 16,
        marginVertical: 8,
        overflow: 'hidden',
        boxShadow: '0px 2px 8px rgba(0,0,0,0.08)',  // Web
        elevation: 2,                                 // Android
    },
    image: {
        width: '100%',
        aspectRatio: 1,
        backgroundColor: '#f0f0f0',
    },
    imageFallback: {
        width: '100%',
        aspectRatio: 1,
        backgroundColor: '#f7f7f7',
        alignItems: 'center',
        justifyContent: 'center',
    },
    imageFallbackIcon: { fontSize: 40, marginBottom: 8 },
    imageFallbackText: { fontSize: 13, color: '#bbb' },
    commentRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingHorizontal: 14,
        paddingTop: 12,
        paddingBottom: 8,
        gap: 8,
    },
    comment: {
        flex: 1,
        fontSize: 14,
        color: '#333',
        lineHeight: 20,
    },
    handleRow: {
        paddingHorizontal: 14,
        paddingBottom: 8,
    },
    handleText: {
        fontSize: 13,
        color: '#f97316',
        fontWeight: '600',
    },
    rankBadge: {
        position: 'absolute',
        top: 10,
        left: 10,
        zIndex: 1,
        backgroundColor: 'rgba(249,115,22,0.92)',
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    rankBadgeText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: 'bold',
    },
    xShareBtn: {
        backgroundColor: '#000',
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 5,
    },
    xShareBtnText: {
        fontSize: 13,
        color: '#fff',
        fontWeight: '600',
    },
    shareBtn: {
        paddingTop: 4,
        paddingHorizontal: 6,
    },
    shareBtnText: {
        fontSize: 13,
        color: '#f97316',
        fontWeight: '600',
    },
    reportBtn: {
        paddingTop: 2,
    },
    reportBtnText: {
        fontSize: 16,
        opacity: 0.4,
    },
});