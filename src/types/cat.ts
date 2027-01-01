export type ReactionKey =
    | 'cute'
    | 'sniff'
    | 'healing'
    | 'pressure'
    | 'fluffy';

export type Reactions = Record<ReactionKey, number>;

export type Cat = {
    id: string;
    imageUrl: string;
    comment: string;
    reactions: Reactions;
    // 任意入力のXアカウント（@なし）。未入力は null。匿名投稿が基本で、表示は本人確認なし
    xHandle?: string | null;
};