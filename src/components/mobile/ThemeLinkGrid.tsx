import { THEME_LINKS } from '../../constants/themePages';
import { SD } from '../site-seed/seed';

/** 휴대폰 ‘지역별 투어’ 칸 — 메뉴 줄 아래 펼침과 전체 메뉴가 함께 쓴다(테마 소개 페이지 6개, 3열). */
export function ThemeLinkGrid({ go, current }: { go: (path: string) => void; current?: string }) {
    return (
        <div style={{ margin: '0 20px', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1, background: SD.gray200, border: `1px solid ${SD.gray200}`, borderRadius: 14, overflow: 'hidden' }}>
            {THEME_LINKS.map((t) => {
                const on = t.path === current;
                return (
                    <a key={t.path} href={t.path} aria-current={on ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go(t.path); }}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 56, minWidth: 0, background: SD.white, color: on ? SD.mint700 : SD.gray900, fontSize: 13, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                        {t.label}
                    </a>
                );
            })}
        </div>
    );
}
