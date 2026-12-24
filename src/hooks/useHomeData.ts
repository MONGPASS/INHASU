import { queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Category } from '../types/category';
import { isPublishedMagazine } from '../constants/seo';
import { categoryLabel } from '../components/magazine/magazineShared';

/**
 * Safely ensures a value is always a string array.
 * Handles: parsed arrays, JSON strings, single strings, undefined/null.
 */
function ensureStringArray(val: any): string[] {
    if (!val) return [];
    if (Array.isArray(val)) return val.filter((v: any) => typeof v === 'string' && v.length > 0);
    if (typeof val === 'string') {
        try {
            const parsed = JSON.parse(val);
            if (Array.isArray(parsed)) return parsed.filter((v: any) => typeof v === 'string' && v.length > 0);
        } catch {
            // Not valid JSON, treat as single URL if it looks like one
            if (val.startsWith('/') || val.startsWith('http')) return [val];
        }
    }
    return [];
}

interface CategoryTab {
    id: string;
    name: string;
    title: string;
    subtitle: string;
    bannerImage: string;
}

interface Product {
    id: string;
    name: string;
    category: string;
    price: number;
    originalPrice?: number;
    isPopular: boolean;
    isFeatured: boolean;
    status?: string;
    packageType: 'full' | 'value' | null;
    mainImages: string[];
    duration: string;
    tags: string[];
    /** 일정에서 읽은 숙소 줄(「4성급 호텔 · 고급 게르」, utils/tourStay.ts). 일정이 없으면 빈칸 */
    stayLine?: string;
    /** 공항 픽업·샌딩이 포함된 투어 */
    airportRide?: boolean;
}

interface Magazine {
    id: string;
    title: string;
    description: string;
    category: string;
    image: string;
    isActive: boolean;
}

export interface HomeData {
    products: Product[];
    tabs: CategoryTab[];
    magazines: Magazine[];
    categories: Category[];
}

const REFRESH = {
    staleTime: 1000 * 30, // 30 seconds
    gcTime: 1000 * 60 * 30,   // 30 minutes
    refetchOnWindowFocus: 'always',
    refetchInterval: 60_000,
} as const;
// 받기 전에도 같은 배열을 넘겨 useMemo가 매번 다시 돌지 않게 한다
const EMPTY: never[] = [];

/** 첫 화면을 그리기 전에 담겨 온 자료로 채울 수 있게 훅 밖에 둔다(lib/pageQueries.ts). */
export const homeDataQuery = queryOptions({
    queryKey: ['homeData'],
    queryFn: async () => {
        // 매거진은 상품과 따로 받는다(아래 homeMagazines) — 매거진이 늦거나 실패해도 상품·지역은 먼저 보인다
        const [productsData, bannersData, categoriesData] = await Promise.all([
            api.products.summary(),
            api.banners.get(),
            api.categories.list()
        ]);

        const products: Product[] = (Array.isArray(productsData) ? productsData : []).map((p: any) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            price: p.price,
            originalPrice: p.originalPrice ?? p.original_price ?? undefined,
            isPopular: !!(p.isPopular ?? p.is_popular),
            isFeatured: !!(p.isFeatured ?? p.is_featured),
            status: p.status,
            packageType: p.packageType === 'full' || p.packageType === 'value' ? p.packageType : null,
            mainImages: ensureStringArray(p.mainImages || p.main_images),
            duration: p.duration,
            tags: p.tags || [],
            stayLine: p.stayLine || '',
            airportRide: !!p.airportRide
        }));

        const tabsArray = Array.isArray(bannersData?.categoryTabs) ? bannersData.categoryTabs : [];
        const tabs: CategoryTab[] = tabsArray.map((t: any) => ({
            id: t.id,
            name: t.name,
            title: t.title,
            subtitle: t.subtitle,
            bannerImage: t.image_url || t.bannerImage || ''
        }));

        // Process categories (filter out magazines or 'all')
        const categories: Category[] = (Array.isArray(categoriesData) ? categoriesData : [])
            .filter((c: any) => c.is_active !== false && c.is_active !== 0 && c.id !== 'all' && (!c.type || c.type === 'product'))
            .sort((a: any, b: any) => (a.sort_order ?? a.order ?? 0) - (b.sort_order ?? b.order ?? 0))
            .map((c: any) => ({
                id: c.id,
                name: c.name,
                icon: c.icon,
                description: c.description || '',
                order: c.sort_order ?? c.order ?? 0,
                isActive: c.is_active !== false && c.is_active !== 0,
                type: c.type || 'product',
                landing_hero_images: ensureStringArray(c.landing_hero_images),
                landing_hero_image: c.landing_hero_image || undefined
            }));

        return { products, tabs, categories };
    },
    ...REFRESH,
});

export const homeMagazinesQuery = queryOptions({
    queryKey: ['homeMagazines'],
    queryFn: async (): Promise<Magazine[]> => {
        const rows = await api.magazines.summary();
        return (Array.isArray(rows) ? rows.filter(isPublishedMagazine) : []).map((m: any) => ({
            id: m.id,
            title: m.title,
            description: m.subtitle || m.description || '', // mapped from subtitle
            // 일본어 시절 분류(観光 등)도 한국어로 보인다(매거진 목록과 같은 categoryLabel, CLAUDE.md 3.5)
            category: categoryLabel(m.category),
            image: m.thumbnail || m.image || '', // mapped from thumbnail
            isActive: isPublishedMagazine(m)
        }));
    },
    ...REFRESH,
});

export const useHomeData = () => {
    const { data: queryData, isLoading, error } = useQuery(homeDataQuery);
    const { data: magazines } = useQuery(homeMagazinesQuery);

    // Provide default empty values to match previous interface
    const data: HomeData = {
        products: queryData?.products ?? EMPTY,
        tabs: queryData?.tabs ?? EMPTY,
        magazines: magazines ?? EMPTY,
        categories: queryData?.categories ?? EMPTY
    };

    return { data, isLoading, error };
};
