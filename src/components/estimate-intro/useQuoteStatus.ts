import { useQuery } from '@tanstack/react-query';

/** 견적 진행 단계(순서대로). 값은 서버(functions/lib/quoteStatusFeed.mjs)의 QUOTE_STAGES와 같다. */
export const QUOTE_STAGE_LIST = [
    { key: 'received', label: '견적 작성중' },
    { key: 'quoted', label: '견적 발송완료' },
    { key: 'consulting', label: '투어상담중' },
] as const;
/** 상담이 끝난 요청의 결과. 세 단계를 모두 지난 줄이라 마지막 칸에 이 이름을 보여 준다. */
export const QUOTE_RESULT_LABELS = { booked: '예약확정', completed: '여행완료', closed: '상담완료' } as const;
export type QuoteStageKey = typeof QUOTE_STAGE_LIST[number]['key'] | keyof typeof QUOTE_RESULT_LABELS;

/** 공개 목록 한 줄. 서버가 이미 가린 값이며 고객을 알아볼 수 있는 칸은 오지 않는다. */
export interface QuoteStatusRow {
    stage: QuoteStageKey;
    /** 첫 글자만 남긴 이름(예: 김**) */
    name: string;
    region: string;
    travel: string;
    people: string;
}
export interface QuoteStatusFeed {
    items: QuoteStatusRow[];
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
