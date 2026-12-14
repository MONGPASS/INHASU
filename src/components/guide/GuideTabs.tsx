import { useLocation, useNavigate } from 'react-router-dom';
import { SD, SD_CONTAINER } from '../site-seed/seed';
import { GUIDE_TABS } from './guideTabs';

/** 여행 가이드 세 화면(여행 매거진 · 여행 숙소 미리보기 · 은하수·날씨·준비물) 맨 위의 밑줄 탭 줄. */
export function GuideTabs({ mobile = false }: { mobile?: boolean }) {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    return (
        <nav aria-label="여행 가이드 메뉴" style={{ background: SD.white, borderBottom: `1px solid ${SD.gray200}` }}>
            <div style={mobile
                ? { display: 'flex', gap: 20, padding: '0 16px', overflowX: 'auto', scrollbarWidth: 'none' }
                : { ...SD_CONTAINER, display: 'flex', gap: 32 }}>
                {GUIDE_TABS.map((t) => {
                    const on = t.match(pathname);
                    return (
                        <a key={t.path} href={t.path} aria-current={on ? 'page' : undefined}
                            onClick={(e) => { e.preventDefault(); if (!on || pathname !== t.path) navigate(t.path); }}
                            style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', height: mobile ? 48 : 56, marginBottom: -1,
                                borderBottom: `2px solid ${on ? SD.gray900 : 'transparent'}`, color: on ? SD.gray900 : SD.gray600,
                                fontSize: mobile ? 15 : 16, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                            {t.label}
                        </a>
                    );
                })}
            </div>
        </nav>
    );
}
