import { useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SEO } from '../components/seo/SEO';
import { GUIDE_ALL_SEO } from '../constants/publicPageSeo';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { DesktopLayout } from '../components/layout-desktop/DesktopLayout';
import { MobileShell } from '../components/mobile/MobileShell';
import { isUsableImage } from '../components/desktop-primitives/mwTokens';
import { SD, SD_CONTAINER, SIcon } from '../components/site-seed/seed';
import { ALL, categoryLabel, categoryTabs } from '../components/magazine/magazineShared';
import { guideNeedles } from '../components/guide/guideMedia';
import { GUIDE_MINT, GUIDE_MINT_TEXT, articleView, type GuideArticle } from '../components/guide/guideShared';
import { useGuideArticles } from '../components/guide/useGuideArticles';
import { GuideCrumb } from '../components/guide/GuideCrumb';

type Sort = '최신순' | '오래된순' | '제목순';
const PAGE = 12;
const COVER: CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
const time = (m: GuideArticle) => (m.createdAt ? new Date(m.createdAt).getTime() || 0 : 0);

/**
 * 전체 가이드(Claude Design ‘전체 가이드 (PC)·(모바일)’, 2026-12-01) — `/travel-guide/all`.
 * 제목 검색 · 분류 탭(위에 붙음) · 정렬(최신순·오래된순·제목순) · 카드/목록 보기 · 12개씩 쪽 나눔. 글은 관리자 매거진(발행된 글).
 */
export function GuideAllPage() {
    const isDesktop = useIsDesktop();
    const navigate = useNavigate();
    const { articles, categories, loading } = useGuideArticles();
    const [cat, setCat] = useState(ALL);
    // 상세 화면의 태그(#겨울여행)를 누르면 ?q=겨울여행 으로 온다
    const [params] = useSearchParams();
    const [query, setQuery] = useState(() => params.get('q') || '');
    const [sort, setSort] = useState<Sort>('최신순');
    const [view, setView] = useState<'card' | 'line'>('card');
    const [page, setPage] = useState(0);

    const needles = guideNeedles(query);
    const searched = articles.filter((m) => !needles.length || needles.some((n) => `${m.title} ${m.description}`.toLowerCase().includes(n)));
    const filtered = searched.filter((m) => cat === ALL || categoryLabel(m.category) === cat);
    const sorted = [...filtered].sort((a, b) => sort === '제목순' ? articleView(a).title.localeCompare(articleView(b).title, 'ko')
        : sort === '오래된순' ? time(a) - time(b) : time(b) - time(a));
    const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
    const current = Math.min(page, pages - 1);
    const items = sorted.slice(current * PAGE, current * PAGE + PAGE);
    const tabs = [ALL, ...categoryTabs(categories)].map((label) => ({ label, count: label === ALL ? searched.length : searched.filter((m) => categoryLabel(m.category) === label).length }));
    const open = (id: string) => navigate(`/travel-guide/${id}`);
    const pick = (fn: () => void) => { fn(); setPage(0); };
    const reset = () => pick(() => { setCat(ALL); setQuery(''); });

    const link = (m: GuideArticle, style: CSSProperties, children: ReactNode) => (
        <a href={`/travel-guide/${m.id}`} onClick={(e) => { e.preventDefault(); open(m.id); }} style={style}>{children}</a>
    );

    const searchBox = (
        <label style={{ flex: '0 1 380px', height: 48, padding: '0 16px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, display: 'flex', alignItems: 'center', gap: 10, color: SD.gray500, boxSizing: 'border-box', background: SD.white }}>
            <SIcon name="search" size={20} />
            <input type="search" value={query} onChange={(e) => pick(() => setQuery(e.target.value))} aria-label="가이드 검색" placeholder="제목으로 가이드 찾기"
                style={{ flex: '1 1 auto', minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'inherit', fontSize: isDesktop ? 15 : 16, color: SD.gray900 }} />
        </label>
    );
    const tabRow = (
        <div role="tablist" aria-label="가이드 분류" style={{ display: 'flex', gap: isDesktop ? 28 : 22, overflowX: 'auto', scrollbarWidth: 'none', ...(isDesktop ? {} : { margin: '0 -20px', padding: '0 20px' }) }}>
            {tabs.map((t) => {
                const on = t.label === cat;
                return (
                    <button key={t.label} type="button" role="tab" aria-selected={on} onClick={() => pick(() => setCat(t.label))}
                        style={{ flex: 'none', height: isDesktop ? 56 : 46, padding: 0, border: 'none', borderBottom: `2px solid ${on ? GUIDE_MINT : 'transparent'}`, marginBottom: -1, background: 'transparent',
                            fontFamily: 'inherit', fontSize: 15, fontWeight: on ? 700 : 500, color: on ? SD.gray900 : (t.count ? SD.gray600 : SD.gray400), cursor: 'pointer', whiteSpace: 'nowrap' }}>
                        {t.label}<span style={{ marginLeft: 5, fontSize: isDesktop ? 13 : 12, fontWeight: 500, color: on ? GUIDE_MINT_TEXT : SD.gray400 }}>{t.count}</span>
                    </button>
                );
            })}
        </div>
    );
    const viewBtn = (v: 'card' | 'line', label: string, icon: string) => (
        <button type="button" aria-label={label} aria-pressed={view === v} onClick={() => setView(v)}
            style={{ width: isDesktop ? 40 : 44, height: 36, padding: 0, border: 'none', borderRadius: 8, background: view === v ? SD.white : 'transparent', color: view === v ? SD.gray900 : SD.gray500,
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: view === v ? '0 1px 2px rgba(0,0,0,0.08)' : 'none' }}>
            <SIcon name={icon} size={18} />
        </button>
    );
    const tools = (
        <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: isDesktop ? 12 : 8 }}>
            <select aria-label="정렬" value={sort} onChange={(e) => pick(() => setSort(e.target.value as Sort))}
                style={{ height: 36, padding: '0 10px', borderRadius: 8, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 14, color: SD.gray900 }}>
                <option>최신순</option><option>오래된순</option><option>제목순</option>
            </select>
            <span style={{ display: 'flex', padding: 2, borderRadius: 10, background: SD.gray100 }}>{viewBtn('card', '카드로 보기', 'gridFour')}{viewBtn('line', '목록으로 보기', 'menu')}</span>
        </div>
    );

    const empty = (
        <div style={{ padding: isDesktop ? '72px 20px' : '48px 16px', borderRadius: isDesktop ? 20 : 16, background: SD.gray50, textAlign: 'center' }}>
            <p style={{ margin: '0 0 6px', fontSize: isDesktop ? 17 : 15, fontWeight: 700 }}>{query ? `‘${query}’에 맞는 가이드가 없어요` : `‘${cat}’ 가이드를 준비하고 있어요`}</p>
            <p style={{ margin: '0 0 18px', fontSize: 14, color: SD.gray600 }}>다른 분류나 검색어로 찾아보세요.</p>
            <button type="button" onClick={reset} style={{ height: 44, padding: '0 18px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray900, cursor: 'pointer' }}>전체 가이드 보기</button>
        </div>
    );

    const cardsPc = (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '40px 24px' }}>
            {items.map((m) => {
                const v = articleView(m);
                return link(m, { display: 'flex', flexDirection: 'column', gap: 8, textDecoration: 'none', color: SD.gray900 }, <>
                    <span style={{ position: 'relative', display: 'block', aspectRatio: '4 / 3', borderRadius: 20, overflow: 'hidden', background: SD.gray100, marginBottom: 8 }}>
                        {isUsableImage(m.image) && <img src={m.image} alt={v.title} loading="lazy" style={COVER} />}
                        <span style={{ position: 'absolute', top: 14, left: 14, height: 26, padding: '0 10px', borderRadius: 9999, background: 'rgba(255,255,255,0.94)', fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>{v.cat}</span>
                    </span>
                    <span style={{ fontSize: 19, lineHeight: 1.4, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                    {v.sub && <span style={{ fontSize: 15, lineHeight: 1.5, color: SD.gray600 }}>{v.sub}</span>}
                    <span style={{ marginTop: 4, fontSize: 13, color: SD.gray500 }}>{[v.date, v.author].filter(Boolean).join(' · ')}</span>
                </>);
            })}
        </div>
    );
    const linesPc = (
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', borderTop: `1px solid ${SD.gray200}` }}>
            {items.map((m) => {
                const v = articleView(m);
                return (
                    <li key={m.id} style={{ borderBottom: `1px solid ${SD.gray200}` }}>
                        {link(m, { display: 'flex', alignItems: 'center', gap: 28, padding: '24px 0', textDecoration: 'none', color: SD.gray900 }, <>
                            <span style={{ flex: 'none', width: 240, aspectRatio: '16 / 10', borderRadius: 16, overflow: 'hidden', background: SD.gray100 }}>{isUsableImage(m.image) && <img src={m.image} alt={v.title} loading="lazy" style={COVER} />}</span>
                            <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <span style={{ fontSize: 13, fontWeight: 700, color: GUIDE_MINT_TEXT }}>{v.cat}</span>
                                <span style={{ fontSize: 21, lineHeight: 1.4, fontWeight: 700 }}>{v.title}</span>
                                {v.sub && <span style={{ fontSize: 15, lineHeight: 1.6, color: SD.gray600 }}>{v.sub}</span>}
                                <span style={{ fontSize: 13, color: SD.gray500 }}>{[v.date, v.author].filter(Boolean).join(' · ')}</span>
                            </span>
                            <span aria-hidden="true" style={{ flex: 'none', width: 44, height: 44, borderRadius: 9999, border: `1px solid ${SD.gray300}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><SIcon name="chevronRight" size={18} stroke={2} /></span>
                        </>)}
                    </li>
                );
            })}
        </ul>
    );
    const cardsMo = (
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 22 }}>
            {items.map((m) => {
                const v = articleView(m);
                return (
                    <li key={m.id}>
                        {link(m, { display: 'flex', gap: 14, alignItems: 'flex-start', textDecoration: 'none', color: SD.gray900 }, <>
                            <span style={{ flex: 'none', width: 116, height: 116, borderRadius: 10, overflow: 'hidden', background: SD.gray100 }}>{isUsableImage(m.image) && <img src={m.image} alt={v.title} loading="lazy" style={COVER} />}</span>
                            <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <span style={{ fontSize: 14, fontWeight: 700 }}>{v.cat}</span>
                                <span style={{ fontSize: 14, lineHeight: 1.45, color: SD.gray800, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                                {v.sub && <span style={{ fontSize: 15, lineHeight: 1.4, fontWeight: 700, color: GUIDE_MINT_TEXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.sub}</span>}
                                <span style={{ fontSize: 12, color: SD.gray500 }}>{[v.date, v.author].filter(Boolean).join(' · ')}</span>
                                <span style={{ marginTop: 2, alignSelf: 'flex-start', height: 24, padding: '0 8px', borderRadius: 6, border: `1px solid ${SD.gray300}`, fontSize: 12, color: SD.gray700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <SIcon name="bookOpen" size={13} />{v.cat} 가이드
                                </span>
                            </span>
                        </>)}
                    </li>
                );
            })}
        </ul>
    );
    const linesMo = (
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', borderTop: `1px solid ${SD.gray200}` }}>
            {items.map((m) => {
                const v = articleView(m);
                return (
                    <li key={m.id} style={{ borderBottom: `1px solid ${SD.gray200}` }}>
                        {link(m, { display: 'flex', alignItems: 'center', gap: 14, padding: '16px 0', textDecoration: 'none', color: SD.gray900 }, <>
                            <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <span style={{ fontSize: 12, fontWeight: 700, color: GUIDE_MINT_TEXT }}>{v.cat}</span>
                                <span style={{ fontSize: 15, lineHeight: 1.4, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                                <span style={{ fontSize: 12, color: SD.gray500 }}>{v.date}</span>
                            </span>
                            <span style={{ flex: 'none', width: 96, height: 72, borderRadius: 12, overflow: 'hidden', background: SD.gray100 }}>{isUsableImage(m.image) && <img src={m.image} alt={v.title} loading="lazy" style={COVER} />}</span>
                        </>)}
                    </li>
                );
            })}
        </ul>
    );

    const pager = pages > 1 && (
        <nav aria-label="쪽" style={{ marginTop: isDesktop ? 56 : 32, display: 'flex', justifyContent: 'center', gap: 6 }}>
            <button type="button" aria-label="이전 쪽" disabled={current === 0} onClick={() => setPage(current - 1)} style={pageBtn(false, current === 0)}><SIcon name="chevronLeft" size={18} stroke={2} /></button>
            {Array.from({ length: pages }, (_, i) => (
                <button key={i} type="button" aria-current={i === current ? 'page' : undefined} onClick={() => setPage(i)} style={pageBtn(i === current, false)}>{i + 1}</button>
            ))}
            <button type="button" aria-label="다음 쪽" disabled={current === pages - 1} onClick={() => setPage(current + 1)} style={pageBtn(false, current === pages - 1)}><SIcon name="chevronRight" size={18} stroke={2} /></button>
        </nav>
    );

    const body = loading && !articles.length
        ? <div aria-busy="true" style={{ height: 320, borderRadius: 20, background: SD.gray50 }} />
        : items.length === 0 ? empty
            : isDesktop ? (view === 'card' ? cardsPc : linesPc) : (view === 'card' ? cardsMo : linesMo);

    const seo = <SEO title={GUIDE_ALL_SEO.title} description={GUIDE_ALL_SEO.description} canonical={GUIDE_ALL_SEO.path} />;

    if (isDesktop) {
        return (
            <>
                {seo}
                <DesktopLayout>
                    <div style={{ background: SD.white, color: SD.gray900 }}>
                        <section aria-labelledby="l-title" style={{ ...SD_CONTAINER, paddingTop: 20 }}>
                            <GuideCrumb here="전체 가이드" />
                            <div style={{ marginTop: 32, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24 }}>
                                <div>
                                    <h1 id="l-title" style={{ margin: '0 0 8px', fontSize: 40, fontWeight: 700, letterSpacing: '-0.6px' }}>전체 가이드</h1>
                                    <p style={{ margin: 0, fontSize: 15, color: SD.gray600 }}>몽골 여행 전에 알아 두면 좋은 정보를 모두 모았어요.</p>
                                </div>
                                {searchBox}
                            </div>
                        </section>
                        <div style={{ position: 'sticky', top: 0, zIndex: 5, marginTop: 32, background: 'rgba(255,255,255,0.96)', borderBottom: `1px solid ${SD.gray200}` }}>
                            <div style={{ ...SD_CONTAINER, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>{tabRow}{tools}</div>
                        </div>
                        <section aria-label="가이드 목록" style={{ ...SD_CONTAINER, paddingTop: 32, paddingBottom: 104 }}>
                            <p style={{ margin: '0 0 20px', fontSize: 14, color: SD.gray600 }}><strong style={{ color: SD.gray900 }}>{sorted.length}</strong>개의 가이드</p>
                            {body}
                            {pager}
                        </section>
                    </div>
                </DesktopLayout>
            </>
        );
    }

    return (
        <>
            {seo}
            <MobileShell title="전체 가이드">
                <div style={{ background: SD.white, color: SD.gray900 }}>
                    <section aria-labelledby="l-title" style={{ padding: '24px 20px 0' }}>
                        <h1 id="l-title" style={{ margin: '0 0 6px', fontSize: 28, fontWeight: 700, letterSpacing: '-0.5px' }}>전체 가이드</h1>
                        <p style={{ margin: '0 0 16px', fontSize: 14, color: SD.gray600 }}>몽골 여행 전에 알아 두면 좋은 정보를 모두 모았어요.</p>
                        {searchBox}
                    </section>
                    <div style={{ marginTop: 16, padding: '0 20px', borderBottom: `1px solid ${SD.gray200}` }}>{tabRow}</div>
                    <section aria-label="가이드 목록" style={{ padding: '16px 20px 48px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
                            <span style={{ fontSize: 14, color: SD.gray600 }}><strong style={{ color: SD.gray900 }}>{sorted.length}</strong>개</span>
                            {tools}
                        </div>
                        {body}
                        {pager}
                    </section>
                </div>
            </MobileShell>
        </>
    );
}

const pageBtn = (on: boolean, disabled: boolean): CSSProperties => ({
    width: 40, height: 40, borderRadius: 9999, border: on ? 'none' : `1px solid ${SD.gray200}`, background: on ? SD.gray900 : SD.white, color: on ? SD.white : SD.gray900,
    fontFamily: 'inherit', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.4 : 1, padding: 0,
});

export default GuideAllPage;
