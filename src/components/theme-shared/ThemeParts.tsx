import { Fragment, createContext, useContext, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { KAKAO_CHANNEL_CHAT_URL } from '../../constants/company';
import { lockBodyScroll } from '../../utils/bodyScrollLock';
import { isUsableImage, MW_STICKY_TOP } from '../desktop-primitives/mwTokens';
import { useMobileShell } from '../mobile/mobileShellContext';
import { MPhoto } from '../mobile/mobileUi';
import { TourTypeBadge } from '../tours-desktop/TourTypeBadge';
import { StayText } from '../tours-desktop/TourInfoLines';
import { durationLabel } from '../tours-mobile/tourListFilters';
import { calm } from './themeMotion';
import type { ThemeTour } from './themeProducts';
import { photoSource, type Experience, type PhotoStory, type Place, type Reason, type ThemePhoto } from './themeContent';
import './ThemePage.css';

/**
 * 테마 소개 페이지가 함께 쓰는 부품. 테마마다 다른 문구·사진·그림은 각 폴더에서 넘긴다.
 * 사진 주소는 PhotoContext로 받는다.
 */
const PhotoContext = createContext(photoSource(''));
export const PhotoProvider = PhotoContext.Provider;

export function Photo({ item, compact, sizes, eager, ahead }: { item: ThemePhoto; compact: boolean; sizes: string; eager?: boolean; ahead?: boolean }) {
    const source = useContext(PhotoContext);
    const widths = source.widths(item.photo);
    return (
        <img className="ph" src={source.url(item.photo, widths[Math.min(1, widths.length - 1)])} srcSet={widths.map((w) => `${source.url(item.photo, w)} ${w}w`).join(', ')} sizes={sizes}
            alt={item.alt} loading={eager || ahead ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : ahead ? 'low' : undefined} decoding="async" draggable={false}
            style={{ objectPosition: (compact && item.mpos) || item.pos || 'center' }} />
    );
}

export const LineIcon = ({ d, size = 20, stroke = 2.6 }: { d: string; size?: number; stroke?: number }) => (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const PREV = 'M15 5l-7 7 7 7';
const NEXT = 'M9 5l7 7-7 7';

const Lines = ({ lines }: { lines: (string | undefined)[] }) => <>{lines.map((line, i) => line !== undefined && <Fragment key={i}>{i > 0 && <br />}{line}</Fragment>)}</>;

/** 첫 화면 사진 줄: 네 장이 돌아가고, 끝에 첫 장을 한 번 더 두어 이어 보이게 한다. */
export function HeroStrip({ slides: photos, compact }: { slides: ThemePhoto[]; compact: boolean }) {
    // 첫 사진이 뜬 뒤에 나머지 세 장을 받는다. 밀려 들어올 때 빈 칸이 보이지 않게 화면 밖에 있을 때 미리 받는다(ahead).
    const [rest, setRest] = useState(false);
    useEffect(() => {
        const t = window.setTimeout(() => setRest(true), 1200);
        return () => window.clearTimeout(t);
    }, []);
    const slides = [...photos, { ...photos[0], alt: '' }];
    return (
        <div className="hero-strip">
            {slides.map((s, i) => <div key={i}>{(i === 0 || rest) && <Photo item={s} compact={compact} sizes={compact ? '(max-width: 640px) 200vw, 100vw' : '100vw'} eager={i === 0} ahead />}</div>)}
        </div>
    );
}

const SPARK = 'M12 0c1 7.5 4.5 11 12 12-7.5 1-11 4.5-12 12-1-7.5-4.5-11-12-12 7.5-1 11-4.5 12-12Z';
const TWINKLES = [[24, 34, 3, 0], [40, 18, 2, 0.8], [62, 30, 3, 1.5], [76, 20, 2, 0.4], [50, 48, 2, 1.1], [84, 46, 3, 2]];

/** 핵심 포인트 네 장: 누른 카드만 넓게 펼쳐진다. title은 앞에 붙는 회사 이름 뒤의 글. */
export function Reasons({ items, title, subtitle, compact }: { items: Reason[]; title: string; subtitle: string; compact: boolean }) {
    const [open, setOpen] = useState(0);
    // 펼친 카드의 글 폭(접힌 세 장과 사이 간격을 뺀 나머지)
    const openWidth = compact ? 'calc(min(100vw, 556px) - 36px - 3 * (var(--w) + 7px))' : '458px';
    return (
        <section className="reasons">
            <div className="col">
                <div data-kv="">
                    <h2><b>몽골리아 은하수
                        <svg aria-hidden="true" viewBox="0 0 24 24" width={compact ? 15 : 20} height={compact ? 15 : 20} style={{ right: -6, top: compact ? -9 : -12 }}><path d={SPARK} fill="currentColor" /></svg>
                        <svg aria-hidden="true" viewBox="0 0 24 24" width={compact ? 9 : 11} height={compact ? 9 : 11} style={{ right: compact ? 14 : 20, top: compact ? -14 : -20, animationDelay: '1.2s' }}><path d={SPARK} fill="currentColor" /></svg>
                    </b>{title}</h2>
                    <p className="sub">{subtitle}</p>
                </div>
                <div className="pills" data-kv="" style={{ '--open': openWidth } as CSSProperties}>
                    {items.map((r, i) => (
                        <button key={r.short} type="button" className="kv-pill" aria-expanded={open === i} aria-label={`${r.lines.join(' ')}. ${r.note}`} onClick={() => setOpen(i)}>
                            <span className="pill-photo">
                                <Photo item={r} compact={compact} sizes="480px" />
                                {r.stars && TWINKLES.map(([x, y, s, d]) => <span key={x} aria-hidden="true" className="twinkle" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${d}s` }} />)}
                            </span>
                            <span className="pill-dim" />
                            <span className="pill-short">{r.short}</span>
                            <span className="pill-cap"><b><Lines lines={r.lines} /></b><small>{r.note}</small></span>
                            <span className="pill-go"><LineIcon d="M4 12h16M13 5l7 7-7 7" stroke={2.5} /></span>
                        </button>
                    ))}
                </div>
            </div>
        </section>
    );
}

/** 지도 위의 여행지 단추: PC는 이름표, 휴대폰은 번호. 자리는 지도 크기 대비 %다. */
export function MapSpots({ places, at, onPick, compact }: { places: Place[]; at: number; onPick: (i: number) => void; compact: boolean }) {
    return <>{places.map((p, i) => compact ? (
        <button key={p.name} type="button" className="dot" aria-pressed={i === at} aria-label={`${p.name} 보기`} onClick={() => onPick(i)} style={{ left: `${p.dot[0]}%`, top: `${p.dot[1]}%` }}><i>{i + 1}</i></button>
    ) : (
        <button key={p.name} type="button" className="spot" aria-pressed={i === at} aria-label={`${p.name} 보기`} onClick={() => onPick(i)}
            style={{ left: `${p.box[0]}%`, top: `${p.box[1]}%`, width: `${p.box[2]}%`, height: `${p.box[3]}%` }}>
            <span style={{ left: `${p.pin[0]}%`, top: `${p.pin[1]}%` }}><i>{i + 1}</i>{p.name}</span>
        </button>
    ))}</>;
}

function PlaceDialog({ place, onClose }: { place: Place; onClose: () => void }) {
    const shut = useRef<HTMLButtonElement>(null);
    useEffect(() => lockBodyScroll(), []);
    useEffect(() => {
        const before = document.activeElement as HTMLElement | null;
        shut.current?.focus();
        return () => before?.focus();
    }, []);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
            // 누를 것이 닫기 하나뿐이라 초점을 창 안에 붙잡아 둔다
            if (e.key === 'Tab') { e.preventDefault(); shut.current?.focus(); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    return createPortal(
        <div className="kvt-dialog" data-mw-overlay="" onClick={onClose}>
            <div role="dialog" aria-modal="true" aria-label={`${place.name} 자세히 보기`} onClick={(e) => e.stopPropagation()}>
                <div className="photo"><Photo item={place} compact={false} sizes="700px" eager /></div>
                <div className="text"><h3>{place.name}</h3><p>{place.detail}</p></div>
                <button ref={shut} type="button" className="shut" aria-label="닫기" onClick={onClose}><LineIcon d="M5 5l14 14M19 5 5 19" /></button>
            </div>
        </div>,
        document.body,
    );
}

interface PlacesProps {
    places: Place[];
    /** 제목 위의 영문 이름(PC만) */
    en: string;
    title: string;
    /** PC에서 지도 누르는 법을 알려 주는 한 줄 */
    hint: string;
    /** 구역 바탕 그림(PC만) */
    backdrop: ReactNode;
    /** 지도 그림. children은 지도 위에 올릴 단추다. */
    map: (at: number, onPick: (i: number) => void, children?: ReactNode) => ReactNode;
    compact: boolean;
}

/** 대표 여행지: 지도에서 고른 곳의 글과 사진을 보여 준다. */
export function Places(props: PlacesProps) {
    return props.compact ? <PlacesCompact {...props} /> : <PlacesWide {...props} />;
}

function PlacesWide({ places, en, title, hint, backdrop, map }: PlacesProps) {
    const [at, setAt] = useState(0);
    const [open, setOpen] = useState(false);
    const go = (step: number) => setAt((i) => (i + step + places.length) % places.length);
    return (
        <section className="places">
            {backdrop}
            <div className="col" style={{ height: '100%' }}>
                <div className="places-head"><p className="en" lang="en">{en}</p><h2>{title}</h2></div>
                <div className="place-info stack" aria-live="polite">
                    {places.map((p, i) => <div key={p.name} className={i === at ? 'on' : undefined}><b>{p.name}</b><p><Lines lines={p.lines} /></p></div>)}
                </div>
                {map(at, setAt)}
                <div className="round">
                    <div className="round-photo">
                        {places.map((p, i) => (
                            <div key={p.name} className={`fade${i === at ? ' on' : ''}`} aria-hidden={i !== at} style={{ position: 'absolute', inset: 0 }}><Photo item={p} compact={false} sizes="620px" /></div>
                        ))}
                    </div>
                    <button type="button" className="round-step" style={{ left: -50 }} aria-label="이전 여행지" onClick={() => go(-1)}><LineIcon d="M15 4 7 12l8 8" size={34} /></button>
                    <button type="button" className="round-step" style={{ right: -39 }} aria-label="다음 여행지" onClick={() => go(1)}><LineIcon d="M9 4l8 8-8 8" size={34} /></button>
                    <button type="button" className="round-more" aria-label={`${places[at].name} 사진 크게 보기`} aria-haspopup="dialog" onClick={() => setOpen(true)}><LineIcon d="M12 5v14M5 12h14" size={24} /></button>
                </div>
                <div className="places-hint">{hint}</div>
            </div>
            {open && <PlaceDialog place={places[at]} onClose={() => setOpen(false)} />}
        </section>
    );
}

/** 휴대폰: 지도의 번호와 아래 사진 카드 줄이 함께 움직인다. */
function PlacesCompact({ places, title, map }: PlacesProps) {
    const [at, setAt] = useState(0);
    const track = useRef<HTMLDivElement>(null);
    // 번호·화살표로 옮기는 동안에는 넘김 위치로 다시 고르지 않는다
    const quietUntil = useRef(0);
    const left = (i: number) => {
        const cards = track.current?.children as HTMLCollectionOf<HTMLElement> | undefined;
        return cards?.[i] ? cards[i].offsetLeft - cards[0].offsetLeft : 0;
    };
    const pick = (i: number) => {
        const to = (i + places.length) % places.length;
        setAt(to);
        quietUntil.current = Date.now() + 900;
        track.current?.scrollTo({ left: left(to), behavior: calm() ? 'auto' : 'smooth' });
    };
    const onScroll = () => {
        const el = track.current;
        const step = left(1);
        if (!el || !step || Date.now() < quietUntil.current) return;
        const now = Math.min(places.length - 1, Math.round(el.scrollLeft / step));
        // 끝까지 넘기면 마지막 카드들은 맨 앞에 오지 못한다. 그 안의 카드를 골랐다면 그대로 둔다.
        const last = Math.round((el.scrollWidth - el.clientWidth) / step);
        setAt((i) => (now >= last && i >= last ? i : now));
    };
    return (
        <section className="places">
            <div className="col">
                <div className="places-head"><h2>{title}</h2><p>지도에서 번호를 눌러 보세요</p></div>
                {/* eslint-disable-next-line react-hooks/refs -- pick은 누를 때만 부른다(그리는 중에는 ref를 읽지 않는다) */}
                {map(at, pick, (
                    <div className="arrows">
                        <button type="button" aria-label="이전 여행지" onClick={() => pick(at - 1)}><LineIcon d={PREV} /></button>
                        <button type="button" aria-label="다음 여행지" onClick={() => pick(at + 1)}><LineIcon d={NEXT} /></button>
                    </div>
                ))}
                <div ref={track} className="track place-track" role="group" aria-label={title} onScroll={onScroll}>
                    {places.map((p, i) => (
                        <button key={p.name} type="button" className="place-card" aria-pressed={i === at} onClick={() => pick(i)}>
                            <span><Photo item={p} compact sizes="240px" /><i aria-hidden="true">{i + 1}</i></span>
                            <span><b>{p.name}</b><small>{p.lines.filter(Boolean).join(' ')}</small></span>
                        </button>
                    ))}
                </div>
            </div>
        </section>
    );
}

/** 옆으로 넘기는 줄과 이전/다음 단추(휴대폰). */
function useTrack() {
    const track = useRef<HTMLDivElement>(null);
    const move = (dir: 1 | -1) => {
        const el = track.current;
        const first = el?.firstElementChild as HTMLElement | null;
        if (el && first) el.scrollBy({ left: dir * (first.offsetWidth + 10), behavior: calm() ? 'auto' : 'smooth' });
    };
    const arrows = (name: string, className = 'arrows') => (
        <div className={className}>
            <button type="button" aria-label={`${name} 이전`} onClick={() => move(-1)}><LineIcon d={PREV} /></button>
            <button type="button" aria-label={`${name} 다음`} onClick={() => move(1)}><LineIcon d={NEXT} /></button>
        </div>
    );
    return { track, arrows };
}

const EMBERS: [number, number, number, number, number][] = [[36, 66, 3, -14, 0], [44, 60, 2, 18, 0.7], [50, 68, 3, 30, 1.3], [41, 70, 2, -24, 1.9], [55, 62, 2, 42, 2.4]];

/** 체험 카드. label은 화면 낭독기가 읽는 줄 이름(‘홉스골 체험’)이다. */
export function Experiences({ items, eyebrow, title, label, crest, compact }: { items: Experience[]; eyebrow: string; title: string; label: string; crest: ReactNode; compact: boolean }) {
    const { track, arrows } = useTrack();
    return (
        <section className="exps">
            {crest}
            <div className="col">
                <div className="slide-head">
                    <div data-kv=""><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>
                    {compact && arrows(label)}
                </div>
                <div ref={track} className={compact ? 'track exp-list' : 'exp-list'} data-kv="" {...(compact ? { role: 'group', 'aria-label': label, tabIndex: 0 } : {})}>
                    {items.map((e) => (
                        <div key={e.name} className="exp zoomable">
                            <div className="exp-photo">
                                <Photo item={e} compact={compact} sizes="240px" />
                                {e.embers && EMBERS.map(([x, y, s, dx, d]) => <span key={x} aria-hidden="true" className="ember" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${d}s`, '--dx': `${dx}px` } as CSSProperties} />)}
                            </div>
                            <div className="exp-text"><b>{e.name}</b><p><Lines lines={e.lines} /></p>{e.varies && <small>상품에 따라 달라요</small>}</div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function TourRow({ tour, no }: { tour: ThemeTour; no?: number }) {
    const chips = [tour.tag, durationLabel(tour.duration)].filter(Boolean);
    return (
        <Link to={`/products/${tour.id}`} className="tour zoomable">
            {no !== undefined && <span className="tour-no" aria-hidden="true">{no}</span>}
            <div className="tour-photo"><MPhoto src={tour.mainImages.find(isUsableImage)} alt="" sizes="128px" style={{ background: 'transparent' }} /><TourTypeBadge type={tour.packageType} size="sm" /></div>
            <div className="tour-text">
                <div className="kv-chips">{chips.map((c) => <span key={c}>{c}</span>)}</div>
                <div className="tour-name">{tour.shortName}</div>
                {tour.route && <div className="tour-route">{tour.route}</div>}
                {tour.stay && <div className="tour-stay"><StayText line={tour.stay} /></div>}
                <div className="tour-price">{Math.round(tour.price).toLocaleString('ko-KR')}<small>원~</small></div>
            </div>
        </Link>
    );
}

const KakaoButton = ({ children }: { children: ReactNode }) => (
    <a className="cta" href={KAKAO_CHANNEL_CHAT_URL} target="_blank" rel="noopener noreferrer">{children}</a>
);

/** 판매 중인 투어. PC는 두 줄 칸, 휴대폰은 두세 개씩 넘긴다. */
export function Tours({ id, title, empty, tours, loading, compact }: { id: string; title: string; empty?: { eyebrow: string; title: string; text: string }; tours: ThemeTour[]; loading?: boolean; compact: boolean }) {
    const { track, arrows } = useTrack();
    const { stickyTop } = useMobileShell();
    const none = !loading && tours.length === 0 ? empty : undefined;
    const pageSize = tours.length > 4 ? 3 : 2;
    const pages = Array.from({ length: Math.ceil(tours.length / pageSize) }, (_, i) => tours.slice(i * pageSize, (i + 1) * pageSize));
    return (
        <section id={id} className="tours" style={{ scrollMarginTop: compact ? stickyTop : MW_STICKY_TOP }}>
            <div className="col">
                <div className="tours-head"><div>{none?.eyebrow || '지금 예약 가능한'}</div><h2>{none?.title || title}</h2></div>
                {tours.length === 0 ? (
                    <p className="tour-empty" role="status">{loading ? '투어 상품을 불러오는 중이에요.' : none?.text || '지금 판매 중인 투어가 없어요. 카카오톡으로 문의해 주세요.'}</p>
                ) : compact ? (
                    <>
                        <div ref={track} className="track tour-pages" role="group" aria-label={title} tabIndex={0}>
                            {pages.map((page, p) => <div key={p} className="tour-page">{page.map((t, i) => <TourRow key={t.id} tour={t} no={p * pageSize + i + 1} />)}</div>)}
                        </div>
                        {pages.length > 1 && arrows('투어 상품', 'arrows tour-arrows')}
                    </>
                ) : (
                    <div className="tour-grid">{tours.map((t) => <TourRow key={t.id} tour={t} />)}</div>
                )}
                <div className="tours-cta"><KakaoButton>카카오톡으로 상담하기</KakaoButton></div>
            </div>
        </section>
    );
}

/** 글과 크기가 다른 사진 두 줄. 넓은 줄은 story.wideFirst로 왼쪽·오른쪽을 정한다. */
export function Story({ story: s, compact, className = 'story', backdrop, children }: { story: PhotoStory; compact: boolean; className?: string; backdrop?: ReactNode; children?: ReactNode }) {
    return (
        <section className={className}>
            {backdrop}
            <div className="col">
                <div data-kv="">
                    <p className="eyebrow">{s.eyebrow}</p>
                    <h2><Lines lines={s.heading} /></h2>
                    <p><Lines lines={s.text} /></p>
                </div>
                <div className="tiles">
                    {s.columns.map((col, c) => {
                        const wide = (c === 0) === s.wideFirst;
                        return (
                            <div key={c} className={`tile-col zoom${wide ? ' wide' : ''}`} data-kv="">
                                {col.map((t) => (
                                    <div key={t.photo} className="tile zoomable" style={{ height: t.h[compact ? 1 : 0] }}>
                                        <Photo item={t} compact={compact} sizes={compact ? '60vw' : wide ? '640px' : '480px'} />
                                    </div>
                                ))}
                            </div>
                        );
                    })}
                </div>
                {children}
            </div>
        </section>
    );
}

/** 마지막 단추 두 개: 투어 상품으로 올라가기(상품이 없는 테마는 맞춤 견적 소개로) · 카카오톡 상담 */
export function LastButtons({ toursId, quote }: { toursId: string; quote?: boolean }) {
    const toTours = (e: MouseEvent) => {
        e.preventDefault();
        document.getElementById(toursId)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
    };
    return (
        <>
            {quote
                ? <a className="cta line" href="/custom-estimate/intro">맞춤 견적 보기</a>
                : <a className="cta line" href={`#${toursId}`} onClick={toTours}>투어 상품 보기<LineIcon d="M12 19V5M6 11l6-6 6 6" size={18} stroke={2.8} /></a>}
            <KakaoButton>카카오톡으로 상담하기</KakaoButton>
        </>
    );
}
