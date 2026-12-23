import { lazyPage, type LazyPage } from '../../lib/lazyPage';
import { HORSE_THEME } from '../../constants/themePages';
import type { ThemeTour } from './themeProducts';
import type { LandThemeContent } from './themeContent';

export type ThemeProps = { tours: ThemeTour[]; loading?: boolean; compact: boolean };

/** 언덕이 있는 테마: 화면은 하나(LandTheme)이고 문구·사진 자료만 다르다. */
const landTheme = (load: () => Promise<LandThemeContent>) => lazyPage<ThemeProps>(async () => {
    const [{ LandTheme }, theme] = await Promise.all([import('./LandTheme'), load()]);
    return { default: (props: ThemeProps) => <LandTheme theme={theme} {...props} /> };
});

/** 테마 소개 디자인을 쓰는 분류. 고른 테마의 자료만 받는다. */
export const THEMES: Record<string, LazyPage<ThemeProps>> = {
    khuvsgul: lazyPage<ThemeProps>(() => import('../theme-khuvsgul/KhuvsgulTheme').then((m) => ({ default: m.KhuvsgulTheme }))),
    gobi: landTheme(() => import('../theme-gobi/gobiContent').then((m) => m.GOBI)),
    central: landTheme(() => import('../theme-central/centralContent').then((m) => m.CENTRAL)),
    trekking: landTheme(() => import('../theme-trekking/trekkingContent').then((m) => m.TREKKING)),
    corporate: landTheme(() => import('../theme-corporate/corporateContent').then((m) => m.CORPORATE)),
    [HORSE_THEME.id]: landTheme(() => import('../theme-horse/horseContent').then((m) => m.HORSE)),
};
