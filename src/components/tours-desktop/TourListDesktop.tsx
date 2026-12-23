import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ResponsiveProductImage } from '../common/ResponsiveProductImage';
import { useHomeData } from '../../hooks/useHomeData';
import { useHomeSettings } from '../../hooks/useHomeSettings';
import { isUsableImage, won } from '../desktop-primitives/mwTokens';
import { BenefitBandDesktop } from '../home-desktop/BenefitBand.desktop';
import { MagazineCardsDesktop } from '../home-desktop/MagazineCards.desktop';
import { HeartButton } from '../home-desktop/TourCard.desktop';
import { discountPct, isPublished, useHomeReviews, type HomeProduct } from '../home-desktop/homeDesktopData';
import { SD, SD_CONTAINER, SIcon } from '../site-seed/seed';
import { SORT_OPTIONS, durationLabel, sortTours, type Sort } from '../tours-mobile/tourListFilters';
import { TourTypeBadge } from './TourTypeBadge';
import { SortText } from './SortText';
import { TOUR_STAY, tourQuotePath } from './tourTypes';
import { firstGroups, groupByLength, tripLengths, type LengthGroup } from './tourSections';

/** 상품 구분(관리자에서 정한 여행 타입 packageType). */
const TRIP_TYPES = [
    { key: 'value', label: '실속형' },
    { key: 'full', label: '풀패키지' },
] as const;

/** 아래로 내리면 위에 붙는 일정 줄의 높이. */
const STUCK_BAR = 64;

const rank = (p: HomeProduct) => Number(p.isPopular) * 2 + Number(p.isFeatured);

/**
 * PC 투어 상품 목록. 일정 길이로만 정리한다(2026-12-23 오너 요청 — 여행지별 상품은 상단 ‘여행지별상품’ 메뉴에서 본다).
 * 일정 고르기(전체 · 1박 2일 · 2박 3일 …) → 일정마다 한 묶음(왼쪽 일정 이름, 오른쪽 투어 3열) → 혜택 띠 · 매거진.
 * ‘전체’는 짧은 일정부터 12~15개만 먼저 보여 주고 ‘더 보기’로 나머지를 연다. 고르는 칸이 화면 위로 지나가면 일정 줄이 맨 위에 붙는다.
 * 일정은 주소의 ?days=3-4(3박 4일), 검색어는 ?q=(상단 검색창)로 받는다. 검색 중에는 검색 결과만 보인다.
 */
export function TourListDesktop() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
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

    const items = useMemo(() => {
        const words = query.toLowerCase().split(/\s+/).filter(Boolean);
        const list = products.filter((p) => {
            if (!words.length) return true;
            // 기간은 DB 원본 표기와 한국어 표기("3박 4일", "3박4일")를 모두 검색 대상에 넣는다.
            const days = durationLabel(p.duration);
            const hay = `${p.name} ${p.tags.join(' ')} ${p.category} ${p.duration} ${days} ${days.replace(/\s+/g, '')}`.toLowerCase();
            return words.every((w) => hay.includes(w));
        });
        return sortTours(list, sort, stats);
    }, [products, query, sort, stats]);

    const lengths = useMemo(() => tripLengths(products), [products]);
    const picked = lengths.find((l) => l.key === params.get('days'));
    const pickDays = (key: string) => setParam('days', key);
    const { groups, hidden } = useMemo((): { groups: LengthGroup<HomeProduct>[]; hidden: number } => {
        if (query) return { groups: [], hidden: 0 };
        const all = groupByLength(items);
        if (picked) return { groups: all.filter((g) => g.key === picked.key), hidden: 0 };
        return showRest ? { groups: all, hidden: 0 } : firstGroups(all);
    }, [query, items, picked, showRest]);
    const tabs = [{ key: '', label: '전체' }, ...lengths];
    // 빈 화면의 ‘이런 투어는 어떠세요?’: 투어가 없는 일정(1박 2일)이면 가장 짧은 투어부터, 검색이면 추천 순서.
    const suggest = useMemo(
        () => (query ? [...products].sort((a, b) => rank(b) - rank(a)) : groupByLength(products).flatMap((g) => g.items)).slice(0, 3),
        [query, products],
    );

    const emptyTitle = query ? `‘${query}’에 맞는 투어를 찾지 못했어요` : `${picked?.label || '은하수'} 투어를 준비하고 있어요`;
    const showAll = () => setParams({}, { replace: true });

    // 일정 고르는 칸이 화면 위로 지나가면 위에 붙는 줄을 보이고, 목록이 끝나면 감춘다.
    const pickRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const [stuck, setStuck] = useState(false);
    useEffect(() => {
        const onScroll = () => {
            const pick = pickRef.current?.getBoundingClientRect(), list = listRef.current?.getBoundingClientRect();
            setStuck(!!pick && !!list && pick.bottom < STUCK_BAR && list.bottom > STUCK_BAR);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    // 붙은 줄에서 고르면 목록 길이가 달라지므로 목록 처음으로 옮긴다.
    const pickStuck = (key: string) => {
        pickDays(key);
        if (pickRef.current) window.scrollTo({ top: window.scrollY + pickRef.current.getBoundingClientRect().bottom - STUCK_BAR + 8 });
    };

    const loaded = !isLoading;

    return (
        <>
            {stuck && !query && <StuckBar tabs={tabs} picked={picked?.key || ''} onPick={pickStuck} sort={sort} onSort={setSort} />}

            <div style={{ ...SD_CONTAINER, paddingTop: 32, paddingBottom: 72, display: 'flex', flexDirection: 'column', gap: 40 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <nav aria-label="현재 위치" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: SD.gray600 }}>
                        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} style={{ color: SD.gray600, textDecoration: 'none' }}>홈</a>
                        <span aria-hidden="true">/</span>
                        <span style={{ color: SD.gray900 }}>은하수 투어</span>
                    </nav>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                        <h1 style={{ margin: 0, minWidth: 0, fontSize: 32, fontWeight: 700, lineHeight: 1.3, color: SD.gray900 }}>{query ? `‘${query}’ 검색 결과` : '일자별 은하수 투어'}</h1>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                            {loaded && (query ? items : groups).length > 0 && <SortText value={sort} options={SORT_OPTIONS} onChange={setSort} />}
                            {query && (
                                <button type="button" onClick={() => setParam('q', '')}
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 44, padding: 0, border: 0, background: 'transparent', fontFamily: 'inherit', fontSize: 14, color: SD.gray700, cursor: 'pointer' }}>
                                    검색어 지우기<SIcon name="close" size={16} />
                                </button>
                            )}
                        </div>
                    </div>
                    {!query && <div ref={pickRef} style={{ minHeight: 60, marginTop: 12 }}>{loaded && <DayPicker tabs={tabs} picked={picked?.key || ''} onPick={pickDays} />}</div>}
                </div>

                {loaded && (
                    <div ref={listRef} style={{ display: 'flex', flexDirection: 'column', gap: 56 }}>
                        {groups.map((g, i) => (
                            <section key={g.key || 'other'} aria-label={`${g.label} 은하수 투어`}
                                style={{ display: 'grid', gridTemplateColumns: '176px minmax(0, 1fr)', gap: 40, paddingTop: i === 0 ? 0 : 56, borderTop: i === 0 ? 0 : `1px solid ${SD.gray200}` }}>
                                <h2 style={{ position: 'sticky', top: STUCK_BAR + 24, alignSelf: 'start', margin: 0, fontSize: 26, fontWeight: 700, lineHeight: 1.35, color: SD.gray900 }}>{g.label}</h2>
                                <TourGrid items={g.items} min={220} />
                            </section>
                        ))}
                        {query && items.length > 0 && <TourGrid items={items} min={240} />}

                        {hidden > 0 && (
                            <button type="button" onClick={() => setShowRest(true)}
                                style={{ ...BOX_BUTTON, alignSelf: 'center', gap: 6, height: 48, padding: '0 28px', background: SD.white, color: SD.gray900, border: `1px solid ${SD.gray300}` }}>
                                긴 일정 투어 {hidden}개 더 보기<SIcon name="chevronDown" size={18} />
                            </button>
                        )}

                        {(query ? items : groups).length === 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
                                <EmptyCard title={emptyTitle} onAll={showAll} />
                                {suggest.length > 0 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                        <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: SD.gray900 }}>이런 투어는 어떠세요?</p>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 24 }}>
                                            {suggest.map((p) => <SuggestCard key={p.id} p={p} />)}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* 혜택 배너를 모두 지웠으면 띠가 빠지므로 그 자리의 여백만 둔다 */}
            {!settingsPending && (settings.bands.length > 0 ? <BenefitBandDesktop bands={settings.bands} /> : <div aria-hidden="true" style={{ height: 96 }} />)}
            <div style={{ paddingTop: 80 }}>
                <MagazineCardsDesktop magazines={magazines} />
            </div>
        </>
    );
}

interface Tab { key: string; label: string }

/** 일정 고르기: 짧은 일정부터 같은 폭으로 늘어놓은 칸. 고른 칸만 진하게. */
function DayPicker({ tabs, picked, onPick }: { tabs: Tab[]; picked: string; onPick: (key: string) => void }) {
    return (
        <div role="radiogroup" aria-label="여행 일정" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(104px, 1fr))', gap: 10 }}>
            {tabs.map((l) => {
                const on = l.key === picked;
                return (
                    <button key={l.key} type="button" role="radio" aria-checked={on} onClick={() => onPick(l.key)}
                        style={{ height: 60, padding: 0, borderRadius: 12, border: `1px solid ${on ? SD.gray900 : SD.gray200}`, background: on ? SD.gray900 : SD.white, boxSizing: 'border-box',
                            fontFamily: 'inherit', fontSize: 18, fontWeight: on ? 700 : 400, color: on ? SD.white : SD.gray900, whiteSpace: 'nowrap', cursor: 'pointer' }}>
                        {l.label}
                    </button>
                );
            })}
        </div>
    );
}

/** 투어 카드 격자. */
function TourGrid({ items, min }: { items: HomeProduct[]; min: number }) {
    return (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${min}px), 1fr))`, gap: '40px 24px', minWidth: 0 }}>
            {items.map((p) => <TourGridCard key={p.id} p={p} />)}
        </div>
    );
}

/** 맞는 투어가 없을 때: 안내 + 전체 투어 보기 · 맞춤 견적 요청. */
function EmptyCard({ title, onAll }: { title: string; onAll: () => void }) {
    const navigate = useNavigate();
    const quotePath = tourQuotePath('');
    return (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24, padding: 32, borderRadius: 16, background: SD.gray50 }}>
            <span style={{ flex: 'none', width: 64, height: 64, borderRadius: 9999, background: SD.white, color: SD.gray700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <SIcon name="mapFold" size={28} stroke={1.6} />
            </span>
            <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: SD.gray900 }}>{title}</p>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: SD.gray600 }}>원하는 일정과 인원을 알려주시면 맞춤 일정을 짜 드려요. 견적은 무료예요.</p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={onAll} style={{ ...BOX_BUTTON, background: SD.white, color: SD.gray900, border: `1px solid ${SD.gray300}` }}>전체 투어 보기</button>
                <a href={quotePath} onClick={(e) => { e.preventDefault(); navigate(quotePath); }} style={{ ...BOX_BUTTON, background: SD.mint700, color: SD.white }}>맞춤 견적 요청</a>
            </div>
        </div>
    );
}

/** 화면 맨 위에 붙는 줄: 일정 글자 탭 · 정렬. */
function StuckBar({ tabs, picked, onPick, sort, onSort }: { tabs: Tab[]; picked: string; onPick: (key: string) => void; sort: Sort; onSort: (s: Sort) => void }) {
    return (
        <nav aria-label="여행 일정 바로가기"
            style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 60, background: SD.white, borderBottom: `1px solid ${SD.gray200}`, boxShadow: '0 2px 6px rgba(0,0,0,0.06)' }}>
            <div style={{ ...SD_CONTAINER, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
                <div style={{ display: 'flex', alignItems: 'stretch', gap: 36, minWidth: 0, overflowX: 'auto', scrollbarWidth: 'none' }}>
                    {tabs.map((r) => {
                        const on = r.key === picked;
                        return (
                            <button key={r.key} type="button" aria-pressed={on} onClick={() => onPick(r.key)}
                                style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', height: STUCK_BAR, padding: '3px 4px 0', border: 'none',
                                    borderBottom: `3px solid ${on ? SD.mint500 : 'transparent'}`, background: 'transparent', fontFamily: 'inherit', fontSize: 16, lineHeight: 1,
                                    fontWeight: on ? 700 : 400, color: on ? SD.gray900 : SD.gray600, cursor: 'pointer', whiteSpace: 'nowrap', boxSizing: 'border-box' }}>
                                {r.label}
                            </button>
                        );
                    })}
                </div>
                <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <SortSelect sort={sort} onSort={onSort} small />
                </div>
            </div>
        </nav>
    );
}

function SortSelect({ sort, onSort, small = false }: { sort: Sort; onSort: (s: Sort) => void; small?: boolean }) {
    const h = small ? 36 : 40;
    return (
        <select aria-label="정렬" value={sort} onChange={(e) => onSort(e.target.value as Sort)}
            style={{ height: h, padding: small ? '0 30px 0 12px' : '0 36px 0 14px', border: `1px solid ${SD.gray200}`, borderRadius: 9999, backgroundColor: SD.white,
                fontFamily: 'inherit', fontSize: small ? 13 : 14, color: SD.gray900, cursor: 'pointer', appearance: 'none',
                backgroundImage: `linear-gradient(45deg,transparent 50%,${SD.gray700} 50%),linear-gradient(135deg,${SD.gray700} 50%,transparent 50%)`,
                backgroundPosition: `calc(100% - ${small ? 17 : 20}px) ${h / 2 - 2}px,calc(100% - ${small ? 12 : 15}px) ${h / 2 - 2}px`, backgroundSize: '5px 5px', backgroundRepeat: 'no-repeat' }}>
            {SORT_OPTIONS.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
    );
}

function Price({ p, size }: { p: HomeProduct; size: number }) {
    const off = discountPct(p);
    return (
        <span style={{ fontSize: size, fontWeight: 700, color: SD.gray900 }}>
            {off > 0 && <span style={{ marginRight: 6, color: SD.red }}>{off}%</span>}
            {won(p.price)}<span style={{ fontSize: 14, fontWeight: 400, color: SD.gray600 }}> ~</span>
        </span>
    );
}

const productHref = (p: HomeProduct) => `/products/${p.id}`;

function useOpen(p: HomeProduct) {
    const navigate = useNavigate();
    const href = productHref(p);
    return { href, onClick: (e: MouseEvent) => { e.preventDefault(); navigate(href); } };
}

/** 목록 카드: 4:3 사진(상품 구분 · 찜) · 지역 · 기간 · 이름(두 줄) · 숙박 · 가격. */
function TourGridCard({ p }: { p: HomeProduct }) {
    const open = useOpen(p);
    const img = p.mainImages[0];
    const stay = p.packageType ? `${TOUR_STAY[p.packageType]} 숙박` : '';
    return (
        <a {...open} style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0, color: SD.gray900, textDecoration: 'none' }}>
            <div style={{ position: 'relative', aspectRatio: '4 / 3', borderRadius: 12, overflow: 'hidden', background: SD.gray100 }}>
                {isUsableImage(img) && (
                    <ResponsiveProductImage src={img} sizes="(max-width: 700px) 50vw, 260px" alt={`${p.name} | ${p.category}`} loading="lazy" decoding="async"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                )}
                <TourTypeBadge type={p.packageType} />
                <HeartButton product={p} inset={12} />
            </div>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: SD.gray600 }}>{[p.category, durationLabel(p.duration)].filter(Boolean).join(' · ')}</p>
            <h3 style={{ ...CLAMP2, margin: 0, minHeight: 48, fontSize: 17, fontWeight: 400, lineHeight: 1.4 }}>{p.name}</h3>
            {stay && <p style={{ margin: 0, fontSize: 13, color: SD.gray700 }}>{stay}</p>}
            <p style={{ margin: '6px 0 0' }}><Price p={p} size={20} /></p>
        </a>
    );
}

/** 빈 목록 아래 ‘이런 투어는 어떠세요?’ 작은 카드. */
function SuggestCard({ p }: { p: HomeProduct }) {
    const open = useOpen(p);
    const img = p.mainImages[0];
    const type = TRIP_TYPES.find((t) => t.key === p.packageType)?.label || p.category;
    return (
        <a {...open} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 12, border: `1px solid ${SD.gray200}`, borderRadius: 12, minWidth: 0, color: SD.gray900, textDecoration: 'none' }}>
            <span style={{ flex: 'none', width: 72, height: 72, borderRadius: 8, overflow: 'hidden', background: SD.gray100 }}>
                {isUsableImage(img) && (
                    <ResponsiveProductImage src={img} sizes="72px" alt={`${p.name} | ${p.category}`} loading="lazy" decoding="async"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                )}
            </span>
            <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {type && <span style={{ fontSize: 12, color: SD.gray600 }}>{type}</span>}
                <span style={{ ...CLAMP2, fontSize: 14, fontWeight: 400, lineHeight: 1.4 }}>{p.name}</span>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{won(p.price)}~</span>
            </span>
        </a>
    );
}

const CLAMP2: CSSProperties = { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };
const BOX_BUTTON: CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 44, padding: '0 18px', borderRadius: 8, boxSizing: 'border-box',
    fontFamily: 'inherit', fontSize: 15, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap', cursor: 'pointer' };
