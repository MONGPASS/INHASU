import { useQuery } from '@tanstack/react-query';

/** 견적 진행 단계(순서대로). 값은 서버(functions/lib/quoteStatusFeed.mjs)의 QUOTE_STAGES와 같다. */
export const QUOTE_STAGE_LIST = [
    { key: 'received', label: '견적접수' },
    { key: 'quoted', label: '견적 발송완료' },
    { key: 'consulting', label: '투어상담중' },
] as const;
export type QuoteStageKey = typeof QUOTE_STAGE_LIST[number]['key'];

/** 공개 목록 한 줄. 서버가 이미 가린 값이며 고객을 알아볼 수 있는 칸은 오지 않는다. */
export interface QuoteStatusRow {
    stage: QuoteStageKey;
    region: string;
    travel: string;
    people: string;
    received: string;
}
export interface QuoteStatusFeed {
    counts: Record<QuoteStageKey, number>;
    items: QuoteStatusRow[];
    /** 미리보기 주소에서만 true — 지어낸 예시 */
    sample?: boolean;
}

/** 새 요청이 저절로 보이도록 창에 돌아올 때와 1분마다 다시 읽는다. */
export function useQuoteStatus() {
    return useQuery<QuoteStatusFeed>({
        queryKey: ['quoteStatus'],
        queryFn: async () => {
            const res = await fetch('/api/quote-status');
            const body = await res.json();
            if (!res.ok || body?.ok !== true || !Array.isArray(body.items)) throw new Error('quote status unavailable');
            return body as QuoteStatusFeed;
        },
        staleTime: 1000 * 60,
        refetchInterval: 60_000,
        retry: 1,
    });
}
