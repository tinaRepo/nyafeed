import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';

type Props = {
    onTerms: () => void;
    onPrivacy: () => void;
    onAdmin: () => void;
    onContact: () => void;
};

export default function Footer({ onTerms, onPrivacy, onAdmin, onContact }: Props) {
    // 本番環境では管理者リンクを非表示
    const isProduction = process.env.EXPO_PUBLIC_NODE_ENV === 'production'
    // SPではフッターの縦幅を圧縮する（説明文が複数行になり太く見えるため）
    const { width } = useWindowDimensions()
    const compact = width < 600

    return (
        <View style={[styles.footer, compact && styles.footerCompact]}>
            <Text style={[styles.description, compact && styles.descriptionCompact]}>
                NyaFeedは、かわいい猫の写真・猫画像だけが流れる匿名掲示板です。登録不要で、猫の写真を眺めたり匿名で投稿したりできます。
            </Text>
            <Text style={styles.copy}>© 2026 NyaFeed v1.0.2</Text>
            <View style={styles.links}>
                <TouchableOpacity style={styles.linkButton} onPress={onTerms}>
                    <Text style={styles.link}>利用規約</Text>
                </TouchableOpacity>
                <Text style={styles.separator}>|</Text>
                <TouchableOpacity style={styles.linkButton} onPress={onPrivacy}>
                    <Text style={styles.link}>プライバシーポリシー</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.linkButton} onPress={onContact}>
                    <Text style={styles.link}>お問い合わせ</Text>
                </TouchableOpacity>
                {/* 本番環境では非表示 */}
                {!isProduction && (
                    <>
                        <Text style={styles.separator}>|</Text>
                        <TouchableOpacity style={styles.linkButton} onPress={onAdmin}>
                            <Text style={[styles.link, { color: '#ccc' }]}>管理</Text>
                        </TouchableOpacity>
                    </>
                )}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    footer: {
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderTopWidth: 1,
        borderTopColor: '#eee',
        backgroundColor: '#fafafa',
        alignItems: 'center',
        gap: 6,
    },
    footerCompact: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        gap: 2,
    },
    descriptionCompact: {
        fontSize: 11,
        lineHeight: 15,
    },
    linkButton: {
        paddingVertical: 6,
        paddingHorizontal: 4,
    },
    description: {
        fontSize: 12,
        color: '#999',
        lineHeight: 18,
        textAlign: 'center',
    },
    copy: {
        fontSize: 11,
        color: '#bbb',
    },
    links: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    link: {
        fontSize: 12,
        color: '#f97316',
    },
    separator: {
        fontSize: 12,
        color: '#ddd',
    },
})