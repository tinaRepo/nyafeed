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
    variant?: 'list' | 'snap';  // snap = スマホ1画面1猫（縦スワイプ）試作
};

export default function CatCard({ cat, reactionMaster, onError, rank, variant = 'list' }: Props) {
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

    // 1画面1猫（snap）: 写真エリアが伸縮し、下部パネル（コメント・シェア・
    // リアクション）は画面下に固定位置で収まる。縦長・横長写真でも
    // ボタン位置がずれないよう、コメント行とXアカウント行は高さを予約する。
    if (variant === 'snap') {
        return (
            <View style={styles.snapCard}>
                <TouchableOpacity
                    style={styles.snapImageArea}
                    onPress={() => setDetailVisible(true)}
                    activeOpacity={0.95}
                >
                    {imgError ? (
                        <View style={styles.snapImageFallback}>
                            <Text style={styles.imageFallbackIcon}>🐱</Text>
                            <Text style={styles.imageFallbackText}>画像を表示できません</Text>
                        </View>
                    ) : (
                        <>
                            {/* 背景: 同じ写真をぼかして敷き、containの余白を埋める */}
                            <Image
                                source={{ uri: cat.imageUrl }}
                                style={styles.snapImageBg}
                                resizeMode="cover"
                                blurRadius={24}
                            />
                            <Image
                                source={{ uri: cat.imageUrl }}
                                style={styles.snapImage}
                                resizeMode="contain"
                                onError={() => setImgError(true)}
                            />
                        </>
                    )}
                    {rank !== undefined && (
                        <View style={styles.rankBadge}>
                            <Text style={styles.rankBadgeText}>
                                {rank === 1 ? '👑 1位' : rank === 2 ? '🥈 2位' : rank === 3 ? '🥉 3位' : `${rank}位`}
                            </Text>
                        </View>
                    )}
                </TouchableOpacity>

                <View style={styles.snapPanel}>
                    <Text style={styles.snapComment} numberOfLines={2}>
                        {cat.comment || '🐱'}
                    </Text>
                    <View style={styles.snapHandleRow}>
                        {xHandle && (
                            <TouchableOpacity onPress={handleOpenXProfile}>
                                <Text style={styles.handleText}>@{xHandle}</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                    <View style={styles.snapActionRow}>
                        <TouchableOpacity style={styles.snapXShareBtn} onPress={handleShareX}>
                            <Text style={styles.xShareBtnText}>𝕏 シェア</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.snapShareBtn} onPress={handleShare}>
                            <Text style={styles.snapShareBtnText}>{copied ? 'コピー済み✓' : '🔗 シェア'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.snapReportBtn}
                            onPress={() => setReportVisible(true)}
                            accessibilityLabel="通報"
                        >
                            <Text style={styles.reportBtnText}>🚩</Text>
                        </TouchableOpacity>
                    </View>
                    <ReactionBar
                        postId={cat.id}
                        reactions={reactions}
                        activeKeys={activeKeys}
                        reactionMaster={reactionMaster}
                        onReact={handleReact}
                        onError={onError}
                    />
                </View>

                <CatImageDetail
                    uri={cat.imageUrl}
                    visible={detailVisible}
                    onClose={() => setDetailVisible(false)}
                />
                <ReportModal
                    postId={cat.id}
                    visible={reportVisible}
                    onClose={() => setReportVisible(false)}
                    onReported={() => setIsReported(true)}
                />
            </View>
        );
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
    // --- snap（1画面1猫）用 ---
    snapCard: {
        flex: 1,
        backgroundColor: '#fff',
        overflow: 'hidden',
    },
    snapImageArea: {
        flex: 1,
        backgroundColor: '#fff7ed',
        position: 'relative',
    },
    snapImageBg: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        opacity: 0.35,
    },
    snapImage: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    snapImageFallback: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    snapPanel: {
        backgroundColor: '#fff',
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#f3f4f6',
    },
    snapComment: {
        paddingHorizontal: 14,
        fontSize: 15,
        color: '#333',
        lineHeight: 21,
        // 2行分を予約してボタン位置を固定する
        minHeight: 42,
    },
    snapHandleRow: {
        paddingHorizontal: 14,
        // Xアカウントの有無で高さが変わらないよう予約
        height: 20,
        justifyContent: 'center',
    },
    snapActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    snapXShareBtn: {
        flex: 1,
        backgroundColor: '#000',
        borderRadius: 999,
        paddingVertical: 10,
        alignItems: 'center',
    },
    snapShareBtn: {
        borderRadius: 999,
        borderWidth: 1,
        borderColor: '#fed7aa',
        backgroundColor: '#fff7ed',
        paddingHorizontal: 14,
        paddingVertical: 9,
    },
    snapShareBtnText: {
        fontSize: 13,
        color: '#ea580c',
        fontWeight: '600',
    },
    snapReportBtn: {
        paddingHorizontal: 6,
        paddingVertical: 8,
    },
});