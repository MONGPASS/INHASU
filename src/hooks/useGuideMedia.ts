import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { DEFAULT_GUIDE_MEDIA, GUIDE_MEDIA_KEY, parseGuideMedia, visibleGuideMedia, type GuideMedia } from '../components/guide/guideMedia';

/**
 * 여행 가이드의 블로그 여행기·영상·쇼츠 목록(관리자 ‘여행 가이드 관리’에서 저장, 설정 `guide_media_v1`).
 * 읽기 전이나 읽지 못했으면 처음 목록(guideMedia.ts)으로 그린다. 숨긴 것은 빠진다.
 */
export function useGuideMedia(): GuideMedia {
    const query = useQuery({
        queryKey: ['guideMedia'],
        queryFn: async () => parseGuideMedia((await api.settings.get(GUIDE_MEDIA_KEY))?.value),
        staleTime: 1000 * 60,
        retry: 1,
    });
    return useMemo(() => (query.data ? visibleGuideMedia(query.data) : DEFAULT_GUIDE_MEDIA), [query.data]);
}
