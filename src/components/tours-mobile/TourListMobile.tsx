import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useHomeData } from '../../hooks/useHomeData';
import { useHomeSettings } from '../../hooks/useHomeSettings';
import { isUsableImage, won } from '../desktop-primitives/mwTokens';
import { HeartButton } from '../home-desktop/TourCard.desktop';
import { discountPct, isPublished, useHomeReviews, type HomeProduct } from '../home-desktop/homeDesktopData';
import { ConnectSection } from '../home/ConnectSection';
import { BenefitBandMobile } from '../home-mobile/BenefitBand.mobile';
import { MagazineCardsMobile } from '../home-mobile/MagazineCards.mobile';
import { linkTo, useGo } from '../home-mobile/homeMobileData';
import { useMobileShell } from '../mobile/mobileShellContext';
import { MLoading, MPhoto } from '../mobile/mobileUi';
import { SD, SIcon } from '../site-seed/seed';
import { TourTypeBadge } from '../tours-desktop/TourTypeBadge';
import { cardName } from '../../utils/tourName';
import { TourInfoLines } from '../tours-desktop/TourInfoLines';
import { SortText } from '../tours-desktop/SortText';
import { tourQuotePath } from '../tours-desktop/tourTypes';
import { firstGroups, groupByLength, tripLengths, type LengthGroup } from '../tours-desktop/tourSections';
import { SORT_OPTIONS, durationLabel, matchQuery, sortTours, type Sort } from './tourListFilters';

/**
 * 휴대폰 투어 상품 목록. 머리·메뉴 줄·바닥·하단 메뉴는 MobileShell이 그린다. PC(TourListDesktop)와 같이 일정 길이로만 정리한다(2026-12-23 오너 요청).
 * 제목 → 위에 붙는 일정 칩(전체 · 1박 2일 · 2박 3일 …) → 일정마다 2열 목록 → 혜택 띠 · 매거진 · 문의(홈과 같은 부품).
 * 일정은 주소의 ?days=3-4(3박 4일), 검색어는 ?q=(머리 검색창)로 받는다.
 */
export function TourListMobile() {
    const [params, setParams] = useSearchParams();
    const go = useGo();
    const { stickyTop } = useMobileShell();
    const { data, isLoading } = useHomeData();
    const { settings, isPending: settingsPending } = useHomeSettings();
    const { stats } = useHomeReviews();
    const { magazines } = data;
    const products = useMemo(() => data.products.filter(isPublished), [data.products]);

    const query = (params.get('q') || '').trim();
    const [sort, setSort] = useState<Sort>('rec');
    const [showRest, setShowRest] = useState(false);

    const setParam = (key: string, value: string) => {
        const next = new URLSearchParams(params);
        if (value) next.set(key, value);
        else next.delete(key);
        setParams(next, { replace: true });
    };

    const items = useMemo(() => sortTours(products.filter((p) => matchQuery(p, query)), sort, stats), [products, query, sort, stats]);
    const lengths = useMemo(() => tripLengths(products), [products]);
    const picked = lengths.find((l) => l.key === params.get('days'));
    const { groups, hidden } = useMemo((): { groups: LengthGroup<HomeProduct>[]; hidden: number } => {
        if (query) return { groups: [], hidden: 0 };
        const all = groupByLength(items);
        if (picked) return { groups: all.filter((g) => g.key === picked.key), hidden: 0 };
        return showRest ? { groups: all, hidden: 0 } : firstGroups(all);
    }, [query, items, picked, showRest]);
    const tabs = [{ key: '', label: '전체' }, ...lengths];
    const emptyTitle = query ? `‘${query}’에 맞는 투어를 찾지 못했어요` : `${picked?.label || '은하수'} 투어를 준비하고 있어요`;
    const quotePath = tourQuotePath('');
    const loaded = !isLoading;

    // 칩 줄이 위에 붙었으면 아래 선을 보이고, 붙은 채로 고르면 목록 길이가 달라지므로 목록 처음으로 옮긴다.
    const headRef = useRef<HTMLDivElement>(null);
    const chipsRef = useRef<HTMLDivElement>(null);
    const [stuck, setStuck] = useState(false);
    useEffect(() => {
        const onScroll = () => {
            const el = headRef.current;
            if (el) setStuck(el.getBoundingClientRect().bottom < stickyTop);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, [stickyTop]);
    const pickDays = (key: string) => {
        setParam('days', key);
        if (stuck && headRef.current) window.scrollTo({ top: window.scrollY + headRef.current.getBoundingClientRect().bottom - stickyTop + 1 });
    };
    // 고른 칩이 옆으로 가려져 있으면 보이게 옮긴다.
    useEffect(() => {
        const row = chipsRef.current;
        const chip = row?.querySelector<HTMLElement>('[aria-checked="true"]');
        if (row && chip) row.scrollTo({ left: chip.offsetLeft - row.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' });
    }, [picked?.key, loaded]);

    return (
        <div style={{ background: SD.white, color: SD.gray900 }}>
            <div ref={headRef} style={{ padding: '16px 20px 4px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <nav aria-label="현재 위치" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: SD.gray600 }}>
                    <a {...linkTo(go, '/')} style={{ color: SD.gray600, textDecoration: 'none' }}>홈</a>
                    <span aria-hidden="true">/</span>
                    <span style={{ color: SD.gray900 }}>은하수 투어</span>
                </nav>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <h1 style={{ margin: 0, minWidth: 0, fontSize: query ? 20 : 24, fontWeight: 700, lineHeight: 1.35, color: SD.gray900, wordBreak: 'keep-all' }}>{query ? `‘${query}’ 검색 결과` : '일자별 은하수 투어'}</h1>
                    <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
                        {loaded && (query ? items : groups).length > 0 && <SortText value={sort} options={SORT_OPTIONS} onChange={setSort} size={13} />}
                        {query && (
                            <button type="button" onClick={() => setParam('q', '')} aria-label={`검색어 ‘${query}’ 지우기`}
                                style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', gap: 2, minHeight: 44, padding: 0, border: 0, background: 'transparent', fontFamily: 'inherit', fontSize: 13, color: SD.gray700, cursor: 'pointer' }}>
                                지우기<SIcon name="close" size={14} />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {loaded && !query && (
                <div style={{ position: 'sticky', top: stickyTop, zIndex: 8, background: SD.white, borderBottom: `1px solid ${stuck ? SD.gray200 : 'transparent'}` }}>
                    <div ref={chipsRef} role="radiogroup" aria-label="여행 일정" data-noscroll="" style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', padding: '8px 20px' }}>
                        {tabs.map((l) => {
                            const on = l.key === (picked?.key || '');
                            return (
                                <button key={l.key} type="button" role="radio" aria-checked={on} onClick={() => pickDays(l.key)}
                                    style={{ flex: 'none', height: 44, padding: '0 16px', borderRadius: 9999, border: `1px solid ${on ? SD.gray900 : SD.gray200}`, background: on ? SD.gray900 : SD.white, boxSizing: 'border-box',
                                        fontFamily: 'inherit', fontSize: 14, fontWeight: on ? 700 : 400, color: on ? SD.white : SD.gray900, whiteSpace: 'nowrap', cursor: 'pointer' }}>
                                    {l.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {isLoading && <MLoading />}

            {loaded && groups.map((g, i) => (
                <section key={g.key || 'other'} aria-label={`${g.label} 은하수 투어`} style={{ padding: i === 0 ? '20px 20px 0' : '40px 20px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, lineHeight: 1.4, color: SD.gray900 }}>{g.label}</h2>
                    <TourGrid items={g.items} />
                </section>
            ))}
            {loaded && query && items.length > 0 && <div style={{ padding: '16px 20px 0' }}><TourGrid items={items} /></div>}

            {hidden > 0 && (
                <div style={{ padding: '32px 20px 0' }}>
                    <button type="button" onClick={() => setShowRest(true)}
                        style={{ ...SMALL_BUTTON, width: '100%', height: 48, gap: 6, background: SD.white, color: SD.gray900, border: `1px solid ${SD.gray300}` }}>
                        긴 일정 투어 {hidden}개 더 보기<SIcon name="chevronDown" size={16} />
                    </button>
                </div>
            )}

            {loaded && (query ? items : groups).length === 0 && (
                <div style={{ padding: '20px 20px 0' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '28px 20px', borderRadius: 14, background: SD.gray50, textAlign: 'center' }}>
                        <span style={{ width: 52, height: 52, borderRadius: 9999, background: SD.white, color: SD.gray700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <SIcon name="mapFold" size={24} stroke={1.6} />
                        </span>
                        <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: SD.gray900, wordBreak: 'keep-all' }}>{emptyTitle}</p>
                        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: SD.gray600 }}>원하는 일정과 인원을 알려주시면<br />맞춤 일정을 짜 드려요. 견적은 무료예요.</p>
                        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                            <button type="button" onClick={() => setParams({}, { replace: true })} style={{ ...SMALL_BUTTON, background: SD.white, color: SD.gray900, border: `1px solid ${SD.gray300}` }}>전체 투어 보기</button>
                            <a {...linkTo(go, quotePath)} style={{ ...SMALL_BUTTON, background: SD.mint700, color: SD.white }}>맞춤 견적 요청</a>
                        </div>
                    </div>
                </div>
            )}

            {/* 혜택 배너를 모두 지웠으면 띠가 빠지므로 그 자리의 여백만 둔다 */}
            {!settingsPending && (settings.bands.length > 0 ? <BenefitBandMobile bands={settings.bands} /> : <div aria-hidden="true" style={{ height: 44 }} />)}
            <MagazineCardsMobile magazines={magazines} />
            <ConnectSection compact />
        </div>
    );
}

function Price({ p, size }: { p: HomeProduct; size: number }) {
    const off = discountPct(p);
    return (
        <span style={{ fontSize: size, fontWeight: 700, color: SD.gray900 }}>
            {off > 0 && <span style={{ marginRight: 5, color: SD.red }}>{off}%</span>}
            {won(p.price)}<span style={{ fontSize: 12, fontWeight: 400, color: SD.gray600 }}> ~</span>
        </span>
    );
}

function TourGrid({ items }: { items: HomeProduct[] }) {
    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '24px 12px' }}>
            {items.map((p) => <GridCard key={p.id} p={p} />)}
        </div>
    );
}

/** 2열 목록 카드: 정사각 사진(상품 구분 · 찜) · 지역 · 기간 · 이름 · 가격. */
function GridCard({ p }: { p: HomeProduct }) {
    const go = useGo();
    const img = p.mainImages[0];
    return (
        <a {...linkTo(go, `/products/${p.id}`)} style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0, color: SD.gray900, textDecoration: 'none' }}>
            <div style={{ position: 'relative', aspectRatio: '1 / 1', borderRadius: 10, overflow: 'hidden', background: SD.gray100 }}>
                <MPhoto src={isUsableImage(img) ? img : undefined} alt={`${p.name} | ${p.category}`} sizes="50vw" />
                <TourTypeBadge type={p.packageType} size="sm" />
                <HeartButton product={p} inset={8} small />
            </div>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: SD.gray600 }}>{[p.category, durationLabel(p.duration)].filter(Boolean).join(' · ')}</p>
            <h3 style={{ ...CLAMP2, margin: 0, fontSize: 14, fontWeight: 400, lineHeight: 1.4, wordBreak: 'keep-all' }}>{cardName(p.name)}</h3>
            <TourInfoLines p={p} compact />
            <p style={{ margin: 0 }}><Price p={p} size={16} /></p>
        </a>
    );
}

const CLAMP2: CSSProperties = { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };
const SMALL_BUTTON: CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 40, padding: '0 14px', borderRadius: 8, boxSizing: 'border-box',
    fontFamily: 'inherit', fontSize: 14, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap', cursor: 'pointer' };
