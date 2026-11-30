import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { DEFAULT_REVIEW_OPTIONS, REVIEW_OPTIONS_KEY, parseReviewOptions, type ReviewOptions } from '../components/review/reviewOptions';

export const REVIEW_OPTIONS_QUERY_KEY = ['reviewOptions'] as const;

/**
 * 후기의 동행 유형·좋았던 점 고르기 항목(관리자 ‘후기 관리 → 고르기 항목’에서 저장, 설정 `review_options`).
 * 후기 작성·상품 상세 후기 요약·후기 관리가 함께 쓴다. 읽는 동안이나 못 읽었을 때는 기본 목록.
 */
export function useReviewOptions(): ReviewOptions {
    const { data } = useQuery<ReviewOptions>({
        queryKey: REVIEW_OPTIONS_QUERY_KEY,
        queryFn: async () => parseReviewOptions((await api.settings.get(REVIEW_OPTIONS_KEY))?.value),
        staleTime: 1000 * 60 * 5,
        retry: 1,
    });
    return data ?? DEFAULT_REVIEW_OPTIONS;
}
