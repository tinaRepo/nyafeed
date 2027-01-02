// import 'react-native-reanimated'; // EAS Build移行時に有効化
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
// NOTE: EAS Build移行時にコメントを外す
// import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import Header from './src/components/Header';
import CatCard from './src/components/CatCard';
import CatGridItem from './src/components/CatGridItem';
import PostModal from './src/components/PostModal';
import Toast from './src/components/Toast';
import BackToTopButton from './src/components/BackToTopButton';
import EmptyFeed from './src/components/EmptyFeed';
import { usePosts, FeedMode } from './src/hooks/usePosts';
import { Cat } from './src/types/cat';
import { useReactionMaster } from './src/hooks/useReactionMaster';
import Footer from './src/components/Footer';
import TermsScreen from './src/screens/TermsScreen';
import PrivacyScreen from './src/screens/PrivacyScreen';
import AdminScreen from './src/screens/AdminScreen';
import ContactScreen from './src/screens/ContactScreen'
import { trackEvent } from './src/lib/analytics'

const LOAD_MORE_THRESHOLD = 300

type Screen = 'feed' | 'terms' | 'privacy' | 'admin' | 'contact'

// スマホ表示モード: snap=1画面1猫の縦スワイプ、list=従来の縦リスト、grid=横リスト（グリッド）
type ViewMode = 'snap' | 'list' | 'grid'
const VIEW_MODES: { key: ViewMode; label: string }[] = [
  { key: 'snap', label: '📱 1画面' },
  { key: 'list', label: '☰ 縦リスト' },
  { key: 'grid', label: '▦ 横リスト' },
]
const VIEW_MODE_KEY = 'nyafeed:viewMode'
const SNAP_MAX_WIDTH = 600

export default function App() {
  const [screen, setScreen] = useState<Screen>('feed')
  const [feedMode, setFeedMode] = useState<FeedMode>('new')
  const [modalVisible, setModalVisible] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('投稿しました 🐾')
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  // 投稿完了トーストから𝕏シェアを誘導するための直近投稿
  const [lastPostedCat, setLastPostedCat] = useState<Cat | null>(null);
  // スクロール位置が下がったら「トップへ戻る」ボタンを表示する
  const [showBackToTop, setShowBackToTop] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null)
  // 表示モード（スマホ初期表示はsnap、選択はlocalStorage記憶）
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = (globalThis as any).localStorage?.getItem(VIEW_MODE_KEY)
      return saved === 'list' || saved === 'grid' ? saved : 'snap'
    } catch {
      return 'snap'
    }
  });
  // snap時の1画面の高さ（フィード領域の実測値）
  const [feedHeight, setFeedHeight] = useState(0);
  const { width: windowWidth } = useWindowDimensions();
  const isMobileWidth = windowWidth < SNAP_MAX_WIDTH;
  // 今日の猫は1匹だけなので従来表示のまま。PC幅も従来リストのまま。
  const snapActive = isMobileWidth && viewMode === 'snap' && feedMode !== 'daily';
  const gridActive = isMobileWidth && viewMode === 'grid' && feedMode !== 'daily';
  // グリッドのセル幅（3列、左右padding 12＋gap 8×2）
  const gridItemWidth = Math.floor((Math.min(windowWidth, 480) - 24 - 16) / 3);
  // グリッドのタップから1画面モードの該当位置へ移動するための予約
  const [pendingSnapIndex, setPendingSnapIndex] = useState<number | null>(null)
  const pendingSnapIndexRef = useRef<number | null>(null)
  // タップ時点のフィード領域の高さ。grid時はフッターが領域外にある分だけ
  // 低く、snapへ切り替えるとフッターが消えて領域が高くなる。
  // 切替前の高さでスクロール位置を計算すると、下の猫ほど手前にずれて
  // 別の猫に吸着してしまうため、高さが変わってからスクロールする。
  const heightAtTapRef = useRef(0)
  const feedHeightRef = useRef(0)
  feedHeightRef.current = feedHeight

  const clearPendingSnap = useCallback(() => {
    pendingSnapIndexRef.current = null
    setPendingSnapIndex(null)
  }, [])

  const changeViewMode = useCallback((next: ViewMode) => {
    if (next !== 'snap') clearPendingSnap()
    setViewMode(next)
    try {
      (globalThis as any).localStorage?.setItem(VIEW_MODE_KEY, next)
    } catch {}
  }, [clearPendingSnap])

  // グリッドでタップした猫を1画面モードで大きく表示する
  const openCatInSnap = useCallback((index: number) => {
    heightAtTapRef.current = feedHeightRef.current
    pendingSnapIndexRef.current = index
    setPendingSnapIndex(index)
    changeViewMode('snap')
  }, [changeViewMode])

  // タブ・表示モード切替時は先頭に戻す（snapの位置ずれ防止）。
  // グリッドからの遷移予約中は先頭に戻さない。
  useEffect(() => {
    if (pendingSnapIndexRef.current !== null) return
    scrollViewRef.current?.scrollTo({ y: 0, animated: false })
    setShowBackToTop(false)
  }, [feedMode, viewMode])

  // グリッドから予約した猫の位置へスクロールする。
  // snap切替後のレイアウトでフィード領域の高さが確定してから、
  // その高さ×indexへ移動する（切替前の高さで計算しない）。
  useEffect(() => {
    if (pendingSnapIndex === null || !snapActive || feedHeight <= 0) return
    let cancelled = false
    const scrollToPending = () => {
      if (cancelled) return
      scrollViewRef.current?.scrollTo({ y: pendingSnapIndex * feedHeight, animated: false })
      clearPendingSnap()
      setShowBackToTop(false)
    }
    if (feedHeight !== heightAtTapRef.current) {
      // 高さ確定後のレイアウト完了を待ってからスクロール
      let raf2 = 0
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(scrollToPending)
      })
      return () => {
        cancelled = true
        cancelAnimationFrame(raf1)
        cancelAnimationFrame(raf2)
      }
    }
    // 高さが変わらない環境（フッター高さが0等）向けフォールバック。
    // 切替直後は旧高さのままこの分岐に入るが、高さが変われば
    // cleanupでキャンセルされ、確定後の高さで実行し直される。
    const t = setTimeout(scrollToPending, 350)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [pendingSnapIndex, snapActive, feedHeight, clearPendingSnap])
  // エラーToastを表示する共通関数
  const showErrorToast = useCallback((message: string) => {
    setToastMessage(message)
    setToastType('error')
    setToastVisible(true)
  }, [])
  const {
    cats,
    fetchState,
    hasMore,
    fetchPosts,
    fetchMore,
    refreshPosts,
  } = usePosts({ onError: showErrorToast, mode: feedMode })
  const { reactionMaster } = useReactionMaster()
  const isRefreshing = fetchState.status === 'refreshing'

  const handleRefresh = async () => {
    await refreshPosts()
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: false })
    }, 100)
  }

  const handleSubmit = async (newCat: Cat, toastMsg: string) => {
    setModalVisible(false)
    setLastPostedCat(newCat)
    if (feedMode !== 'new') setFeedMode('new')
    await refreshPosts()
    scrollViewRef.current?.scrollTo({ y: 0, animated: true })
    setToastMessage(toastMsg)
    setToastType('success')
    setToastVisible(true)
  }

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent
    setShowBackToTop(contentOffset.y > 600)
    const distanceFromBottom =
      contentSize.height - contentOffset.y - layoutMeasurement.height
    if (distanceFromBottom < LOAD_MORE_THRESHOLD) fetchMore()
  }

  const renderFooter = () => {
    if (fetchState.status === 'loadingMore') {
      return (
        <View style={styles.footer}>
          <ActivityIndicator size="small" color="#f97316" />
          <Text style={styles.footerText}>読み込み中…</Text>
        </View>
      )
    }
    if (!hasMore && cats.length > 0) {
      return (
        <View style={styles.footer}>
          <Text style={styles.footerText}>🐾 全部見たにゃ！</Text>
        </View>
      )
    }
    return null
  }

  const renderContent = () => {
    if (fetchState.status === 'loading') {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#f97316" />
          <Text style={styles.loadingText}>投稿を読み込み中…</Text>
        </View>
      )
    }
    if (fetchState.status === 'error' && cats.length === 0) {
      return (
        <View style={styles.centered}>
          <Text style={styles.errorIcon}>😿</Text>
          <Text style={styles.errorText}>{fetchState.message}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchPosts}>
            <Text style={styles.retryBtnText}>再読み込み</Text>
          </TouchableOpacity>
        </View>
      )
    }
    if (fetchState.status === 'success' && cats.length === 0) {
      return (
        <EmptyFeed onPost={() => setModalVisible(true)} />
      )
    }
    return (
      <ScrollView
        ref={scrollViewRef}
        style={styles.feed}
        contentContainerStyle={snapActive ? styles.feedContentSnap : styles.feedContent}
        onScroll={handleScroll}
        scrollEventThrottle={100}
        // snap時は1画面ごとに止まる（Webでは scroll-snap-type: y mandatory）
        pagingEnabled={snapActive}
        showsVerticalScrollIndicator={!snapActive}
        refreshControl={
          snapActive ? undefined : (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor="#f97316"
              colors={['#f97316']}
            />
          )
        }
      >
        {feedMode === 'daily' && cats.length > 0 && (
          <View style={styles.dailyBanner}>
            <Text style={styles.dailyBannerTitle}>🌅 今日の猫</Text>
            <Text style={styles.dailyBannerSub}>毎日0時に別の猫に入れ替わります。明日も見に来てにゃ🐾</Text>
          </View>
        )}
        {/* snap時はバナーが1画面の区切りをずらすため出さない（順位バッジで代替） */}
        {feedMode === 'ranking' && cats.length > 0 && !snapActive && (
          <View style={styles.dailyBanner}>
            <Text style={styles.dailyBannerTitle}>🏆 リアクションランキング</Text>
            <Text style={styles.dailyBannerSub}>みんなに愛された猫たちです</Text>
          </View>
        )}
        {gridActive ? (
          <View style={styles.gridWrap}>
            {cats.map((cat, index) => (
              <CatGridItem
                key={cat.id}
                cat={cat}
                rank={feedMode === 'ranking' ? index + 1 : undefined}
                width={gridItemWidth}
                onPress={() => openCatInSnap(index)}
              />
            ))}
          </View>
        ) : cats.map((cat, index) => (
          snapActive ? (
            <View key={cat.id} style={{ height: feedHeight || undefined }}>
              <CatCard
                cat={cat}
                reactionMaster={reactionMaster}
                onError={showErrorToast}
                rank={feedMode === 'ranking' ? index + 1 : undefined}
                variant="snap"
              />
            </View>
          ) : (
            <CatCard
              key={cat.id}
              cat={cat}
              reactionMaster={reactionMaster}
              onError={showErrorToast}
              rank={feedMode === 'ranking' ? index + 1 : undefined}
            />
          )
        ))}
        {snapActive ? (
          // 最後の画面: 終端メッセージ＋通常フッター（規約等への導線）
          <View style={[styles.snapEndScreen, { height: feedHeight || undefined }]}>
            {renderFooter()}
            <Footer
              onTerms={() => setScreen('terms')}
              onPrivacy={() => setScreen('privacy')}
              onAdmin={() => setScreen('admin')}
              onContact={() => setScreen('contact')}
            />
          </View>
        ) : (
          renderFooter()
        )}
      </ScrollView>
    )
  }

  // 利用規約画面
  if (screen === 'terms') {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <TermsScreen onBack={() => setScreen('feed')} />
        </SafeAreaView>
      </SafeAreaProvider>
    )
  }

  // プライバシーポリシー画面
  if (screen === 'privacy') {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <PrivacyScreen onBack={() => setScreen('feed')} />
        </SafeAreaView>
      </SafeAreaProvider>
    )
  }

  // 管理画面
  if (screen === 'admin') {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <AdminScreen onBack={() => setScreen('feed')} />
        </SafeAreaView>
      </SafeAreaProvider>
    )
  }

  // お問い合わせ画面
  if (screen === 'contact') {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <ContactScreen onBack={() => setScreen('feed')} />
        </SafeAreaView>
      </SafeAreaProvider>
    )
  }

  // フッターを含む通常のフィード画面
  return (
    // NOTE: EAS Build移行時は GestureHandlerRootView でラップする
    // <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {/* Web: 中央寄せコンテナ */}
        <View style={styles.webWrapper}>
          <View style={styles.container}>
            <Header
              onPost={() => setModalVisible(true)}
              onRefresh={handleRefresh}
              isRefreshing={isRefreshing}
            />
            <View style={styles.tabBar}>
              {([
                { key: 'new', label: '🆕 新着' },
                { key: 'ranking', label: '🏆 ランキング' },
                { key: 'daily', label: '🌅 今日の猫' },
              ] as { key: FeedMode; label: string }[]).map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.tab, feedMode === tab.key && styles.tabActive]}
                  onPress={() => { clearPendingSnap(); setFeedMode(tab.key) }}
                >
                  <Text style={[styles.tabText, feedMode === tab.key && styles.tabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {/* 表示切替（スマホのみ。今日の猫は対象外） */}
            {isMobileWidth && feedMode !== 'daily' && (
              <View style={styles.viewSwitcher}>
                {VIEW_MODES.map((mode) => (
                  <TouchableOpacity
                    key={mode.key}
                    style={[styles.viewOption, viewMode === mode.key && styles.viewOptionActive]}
                    onPress={() => changeViewMode(mode.key)}
                    accessibilityLabel={`${mode.label}表示に切替`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: viewMode === mode.key }}
                  >
                    <Text style={[styles.viewOptionText, viewMode === mode.key && styles.viewOptionTextActive]}>
                      {mode.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <View
              style={styles.feedArea}
              onLayout={(e) => setFeedHeight(e.nativeEvent.layout.height)}
            >
              {renderContent()}
            </View>
            {/* フッター（snap時は最後の画面の中に置くためここでは出さない） */}
            {!snapActive && (
              <Footer
                onTerms={() => setScreen('terms')}
                onPrivacy={() => setScreen('privacy')}
                onAdmin={() => setScreen('admin')}
                onContact={() => setScreen('contact')}
              />
            )}
            {/* snap時は下部ボタンと重なるため出さない */}
            <BackToTopButton
              visible={showBackToTop && !snapActive}
              onPress={() => scrollViewRef.current?.scrollTo({ y: 0, animated: true })}
            />
            <PostModal
              visible={modalVisible}
              onClose={() => setModalVisible(false)}
              onSubmit={handleSubmit}
            />
            <Toast
              message={toastMessage}
              visible={toastVisible}
              onHide={() => setToastVisible(false)}
              duration={toastType === 'error' ? 4000 : 8000}
              type={toastType}
              actionLabel={toastType === 'success' && lastPostedCat ? '𝕏 シェア' : undefined}
              onAction={lastPostedCat ? () => {
                // CatCardと同じ形式: #NyaFeedはtext内、urlは末尾（カード化してURLを隠すため）
                trackEvent('share_x', { post_id: lastPostedCat.id, source: 'post_toast' })
                const text = lastPostedCat.comment
                  ? `${lastPostedCat.comment} 🐾 #NyaFeed`
                  : 'かわいい猫を投稿した 🐾 #NyaFeed'
                const intent = 'https://x.com/intent/post'
                  + `?text=${encodeURIComponent(text)}`
                  + `&url=${encodeURIComponent(`https://nyafeed.app/p/${lastPostedCat.id}`)}`
                ;(globalThis as any).open?.(intent, '_blank')
              } : undefined}
            />
          </View>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
    // NOTE: EAS Build移行時は閉じタグも戻す
    // </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    // PWA(standalone)のステータスバー直下(inset領域)がグレーの帯になって
    // ぼかし/グラデーションのように見えないよう、ヘッダーと同じ白にする。
    // デスクトップの左右グレーは webWrapper 側で維持される。
    backgroundColor: '#fff',
  },
  webWrapper: {
    flex: 1,
    alignItems: Platform.OS === 'web' ? 'center' : 'stretch',
    backgroundColor: Platform.OS === 'web' ? '#e5e5e5' : 'transparent',
  },
  container: {
    flex: 1,
    backgroundColor: '#f7f7f7',
    width: '100%',
    // Web: 最大幅を設定して中央寄せ
    ...(Platform.OS === 'web' ? {
      maxWidth: 480,
      boxShadow: '0 0 20px rgba(0,0,0,0.1)',
    } : {}),
  },
  tabBar: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  tab: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#f3f4f6',
  },
  tabActive: {
    backgroundColor: '#f97316',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
  },
  tabTextActive: {
    color: '#fff',
  },
  dailyBanner: {
    marginHorizontal: 16,
    marginBottom: 4,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#ffedd5',
  },
  dailyBannerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#9a3412',
    marginBottom: 4,
  },
  dailyBannerSub: {
    fontSize: 13,
    color: '#c2410c',
  },
  viewSwitcher: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  viewOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#fed7aa',
    backgroundColor: '#fff7ed',
  },
  viewOptionActive: {
    backgroundColor: '#f97316',
    borderColor: '#f97316',
  },
  viewOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ea580c',
  },
  viewOptionTextActive: {
    color: '#fff',
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 12,
  },
  feedArea: {
    flex: 1,
  },
  feed: {
    flex: 1,
  },
  feedContent: {
    paddingVertical: 12,
  },
  feedContentSnap: {
    paddingVertical: 0,
  },
  snapEndScreen: {
    justifyContent: 'center',
    backgroundColor: '#f7f7f7',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#888',
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 14,
    color: '#ef4444',
    marginBottom: 16,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#f97316',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
  },
  retryBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#555',
    marginBottom: 6,
  },
  emptySubText: {
    fontSize: 13,
    color: '#aaa',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 20,
  },
  footerText: {
    fontSize: 13,
    color: '#aaa',
  },
});