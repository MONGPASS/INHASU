/** 후기 구역: 홈페이지에 실제로 올라온 후기에서만 고른다. 문장은 고치지 않고 그대로 잘라 쓴다. */
export interface SiteReview { id: string; author: string; rating: number; createdAt: number; content: string }
export interface ReviewWall {
    columns: { id: string; name: string; date: string; rating: number; text: string }[][];
    quotes: { id: string; name: string; rating: number; parts: { text: string; strong?: boolean }[] }[];
    source: string;
}

/** 오너 디자인에서 고른 문장(중앙몽골). 후기에 그 문장이 그대로 있을 때만 먼저 보여 준다. ‘*’ 사이가 진한 글자다. */
const CHOSEN = [
    '*우리 가족만 단독으로 움직이는 맞춤 일정* 덕분에 정말 *편리하게 다녀왔습니다.*',
    '지냈던 *숙소들도 다 깨끗하고 위치가 좋았고,* 타고다닌 차도 *너무나 편했습니다.*',
    '*쏟아질 듯한 별빛 아래*에서 진행된 캠프파이어는 몽골을 느끼게 해 준 *최고의 순간*이었습니다.',
    '특별하고 *좋은 추억 만들었습니다!* 다음에도 *또 몽골여행을 하고 싶어요!*',
];
const plain = (text: string) => text.replace(/[\s*]/g, '');
const partsOf = (text: string) => text.split('*').map((part, i) => ({ text: part, strong: i % 2 === 1 })).filter((part) => part.text);

const GOOD = /최고|추천|감사|행복|친절|편안|편했|편하게|완벽|잊지\s*못|만족|추억|아름다|감동|깨끗|좋았|맛있/g;
const DOUBT = /아쉬|불편|다만|걱정|부족|힘들|실망|춥|추웠|멀미|단점|하지만|그러나|지만|으면|하면|것임|못\s*했|못했|않았|없었|늦|[ㅠㅜㅎㅋ]|대체|\d{2,}/;

export const maskName = (author: string) => {
    const name = (author || '').replace(/[*＊]+.*/, '').trim();
    if (!name) return '고객';
    return /^[가-힣]/.test(name) ? `${name[0]}**` : `${name.slice(0, 3)}***`;
};
const shortDate = (at: number) => {
    const d = new Date(at);
    return at && !Number.isNaN(d.getTime()) ? `${String(d.getFullYear()).slice(2)}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}.` : '';
};
const textOf = (content: string) => content.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/** 칭찬이 담긴 한 문장(18~62자) — 아쉬운 점·조건이 붙은 문장은 고르지 않는다 */
function praise(text: string): { text: string; score: number } | null {
    const sentences = text.match(/[^.!?~]+[.!?~]*/g) ?? [];
    let best: { text: string; score: number } | null = null;
    for (const raw of sentences) {
        const line = raw.trim();
        if (line.length < 18 || line.length > 62 || DOUBT.test(line)) continue;
        const score = (line.match(GOOD) ?? []).length;
        if (score && (!best || score > best.score)) best = { text: line, score };
    }
    return best;
}
/** 문장의 뒷부분을 진하게 — 디자인처럼 핵심이 눈에 들어오게 */
function emphasise(line: string) {
    const words = line.split(' ');
    let size = 0;
    let at = words.length;
    // 「수·것·때」 같은 말에서 끊기지 않게 앞 낱말까지 함께 진하게
    const loose = (word: string) => /^(?:수|것|때|데|줄|더|잘|또|있|없)/.test(word);
    while (at > 1 && (size < line.length * 0.45 || loose(words[at]))) { at -= 1; size += words[at].length + 1; }
    return [{ text: `${words.slice(0, at).join(' ')} ` }, { text: words.slice(at).join(' '), strong: true }].filter((part) => part.text.trim());
}

export function pickReviews(own: SiteReview[], all: SiteReview[], label: string): ReviewWall | null {
    const usable = (list: SiteReview[]) => list.filter((r) => r.rating >= 4 && textOf(r.content).length >= 40);
    const near = usable(own);
    const list = near.length >= 4 ? near : usable(all);
    if (list.length < 4) return null;
    const wall = [...list].sort((a, b) => Math.min(400, textOf(b.content).length) - Math.min(400, textOf(a.content).length) || b.createdAt - a.createdAt).slice(0, 8);
    const quotes: ReviewWall['quotes'] = [];
    const taken = new Set<string>();
    const add = (r: SiteReview, parts: ReviewWall['quotes'][number]['parts']) => { taken.add(r.id); quotes.push({ id: r.id, name: maskName(r.author), rating: Math.round(r.rating), parts }); };
    for (const line of CHOSEN) {
        const found = list.find((r) => !taken.has(r.id) && plain(textOf(r.content)).includes(plain(line)));
        if (found) add(found, partsOf(line));
    }
    const rest = list.filter((r) => !taken.has(r.id)).map((r) => ({ r, best: praise(textOf(r.content)) })).filter((x) => x.best).sort((a, b) => b.best!.score - a.best!.score || b.r.createdAt - a.r.createdAt);
    for (const { r, best } of rest) if (quotes.length < 4) add(r, emphasise(best!.text));
    if (quotes.length < 2) return null;
    const entry = (r: SiteReview) => ({ id: r.id, name: maskName(r.author), date: shortDate(r.createdAt), rating: Math.round(r.rating), text: textOf(r.content).slice(0, 700) });
    return {
        columns: [wall.filter((_, i) => i % 2 === 0).map(entry), wall.filter((_, i) => i % 2 === 1).map(entry)],
        quotes: quotes.slice(0, 4),
        source: near.length >= 4 && label ? `홈페이지에 남겨 주신 ${label} 투어 고객 후기예요.` : '홈페이지에 남겨 주신 몽골 투어 고객 후기예요.',
    };
}
