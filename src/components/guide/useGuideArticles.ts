import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { isPublishedMagazine } from '../../constants/seo';
import type { GuideArticle } from './guideShared';

/** Rows as returned by /api/categories and /api/magazines (snake_case). */
interface RawCategory { name: string; type?: string; is_active?: boolean | number | null; order?: number }
interface RawMagazine {
    id: string; title: string; subtitle?: string; description?: string; category: string;
    thumbnail?: string; image?: string; tag?: string; is_featured?: boolean | number; is_active?: boolean | number; is_published?: boolean | number;
    order?: number; author?: string; created_at?: string;
}

export interface GuideData { articles: GuideArticle[]; categories: string[] }

/** 발행된 매거진(관리자 순서, 본문 없음) + 노출 중인 매거진 분류. 여행 가이드 첫 화면·전체 가이드가 함께 쓴다. */
export function useGuideArticles() {
    const { data, isLoading } = useQuery<GuideData>({
        queryKey: ['guideArticles'],
        staleTime: 1000 * 60 * 5,
        queryFn: async () => {
            const [cats, mags] = await Promise.all([api.categories.list('magazine').catch(() => []), api.magazines.summary()]);
            const categories = (Array.isArray(cats) ? (cats as RawCategory[]) : [])
                .filter((c) => c.type === 'magazine' && (c.is_active ?? true))
                .sort((a, b) => (a.order || 0) - (b.order || 0))
                .map((c) => c.name);
            const articles = (Array.isArray(mags) ? (mags as RawMagazine[]) : [])
                .filter(isPublishedMagazine)
                .sort((a, b) => (a.order || 0) - (b.order || 0))
                .map((m) => ({
                    id: m.id,
                    title: m.title,
                    description: m.subtitle || m.description || '',
                    category: m.category,
                    image: m.thumbnail || m.image || '',
                    isFeatured: m.is_featured === true || m.is_featured === 1,
                    author: (m.author || '').trim(),
                    createdAt: m.created_at || '',
                }));
            return { articles, categories };
        },
    });
    return { articles: data?.articles ?? [], categories: data?.categories ?? [], loading: isLoading };
}

/** 검색할 때만 받는 본문 글자(글 id → 글자). 못 받아도 제목·요약으로는 찾는다. */
export function useGuideSearchText() {
    const { data, isLoading } = useQuery<Map<string, string>>({
        queryKey: ['guideSearchText'],
        staleTime: 1000 * 60 * 5,
        retry: 1,
        queryFn: async () => {
            const rows = await api.magazines.searchText();
            return new Map((Array.isArray(rows) ? rows as { id: string; text: string }[] : []).map((row) => [row.id, row.text]));
        },
    });
    return { texts: data, loading: isLoading };
}
