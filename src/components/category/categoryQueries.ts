import { queryOptions } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { HORSE_THEME } from '../../constants/themePages';
import type { Category } from '../../types/category';
import type { RawProduct } from './categoryContent';

/** Row of /api/categories/:slug. */
export type CategoryRow = Category & { image?: string };

export const categoryQuery = (slug?: string) => queryOptions<CategoryRow | null>({
    queryKey: ['category', slug],
    queryFn: async () => {
        if (!slug) return null;
        try {
            return await api.categories.get(slug);
        } catch {
            // 승마는 관리자 카테고리가 아니라 코드에 있는 테마다
            return slug === HORSE_THEME.id ? (HORSE_THEME as CategoryRow) : null;
        }
    },
    staleTime: 1000 * 60 * 5,
});

export const categoryToursQuery = (slug?: string) => queryOptions<RawProduct[]>({
    queryKey: ['products-by-category', slug],
    enabled: !!slug,
    queryFn: async () => {
        const data: unknown = await api.products.tours();
        return Array.isArray(data) ? data as RawProduct[] : [];
    },
    staleTime: 1000 * 60 * 5,
});
