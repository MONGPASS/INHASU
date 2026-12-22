import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { KAKAO_CHANNEL_CHAT_URL } from '../../constants/company';
import { lockBodyScroll } from '../../utils/bodyScrollLock';
import { isUsableImage, MW_STICKY_TOP } from '../desktop-primitives/mwTokens';
import { useMobileShell } from '../mobile/mobileShellContext';
import { MPhoto } from '../mobile/mobileUi';
import { durationLabel } from '../tours-mobile/tourListFilters';
import { EXPERIENCES, HERO, PLACES, REASONS, STORIES, photoUrl, photoWidths, type ThemePhoto } from './khuvsgulContent';
import type { ThemeTour } from './khuvsgulProducts';
import { LETTER_NAME, LETTER_SEA, LETTER_WAVE, PLACE_CLIPS } from './khuvsgulShapes';
import './KhuvsgulTheme.css';

/**
 * 홉스굴 테마 소개 페이지(/category/khuvsgul) — Claude Design ‘홉스골 테마 소개’ PC(860 폭)·모바일(430 폭).
 * 첫 화면 → 찾는 이유 4가지 → 대표 여행지 지도 → 체험 6가지 → 판매 중인 투어 → 사진 두 묶음 → 단추 두 개.
 */
const TOURS_ID = 'khuvsgul-tours';

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Photo({ item, compact, sizes, eager }: { item: ThemePhoto; compact: boolean; sizes: string; eager?: boolean }) {
    const widths = photoWidths(item.photo);
    return (
        <img className="ph" src={photoUrl(item.photo, widths[Math.min(1, widths.length - 1)])} srcSet={widths.map((w) => `${photoUrl(item.photo, w)} ${w}w`).join(', ')} sizes={sizes}
            alt={item.alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" draggable={false}
            style={{ objectPosition: (compact && item.mpos) || item.pos || 'center' }} />
    );
}

const LineIcon = ({ d, size = 20, stroke = 2.6 }: { d: string; size?: number; stroke?: number }) => (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const PREV = 'M15 5l-7 7 7 7';
const NEXT = 'M9 5l7 7-7 7';

const TwoLines = ({ lines }: { lines: [string, string] }) => <>{lines[0]}<br />{lines[1]}</>;

/** 화면 아래쪽 묶음([data-kv])은 스크롤해 보일 때 하나씩 올라온다. ‘동작 줄이기’ 설정이면 처음부터 보인다. */
function useReveal() {
    const root = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = root.current;
        if (!el || calm() || !('IntersectionObserver' in window)) return;
        const groups = [...el.querySelectorAll<HTMLElement>('[data-kv]')].filter((g) => g.getBoundingClientRect().top > window.innerHeight * 0.9);
        const io = new IntersectionObserver((entries) => entries.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.replace('kv-wait', 'kv-show');
            io.unobserve(e.target);
        }), { threshold: 0.08 });
        groups.forEach((g) => { g.classList.add('kv-wait'); io.observe(g); });
        return () => { io.disconnect(); groups.forEach((g) => g.classList.remove('kv-wait', 'kv-show')); };
    }, []);
    return root;
}

function Hero({ compact }: { compact: boolean }) {
    // 첫 사진이 뜬 뒤에 나머지 세 장을 받는다
    const [rest, setRest] = useState(false);
    useEffect(() => {
        const t = window.setTimeout(() => setRest(true), 1200);
        return () => window.clearTimeout(t);
    }, []);
    const slides = [...HERO.slides, { ...HERO.slides[0], alt: '' }];
    const [w1, w2] = compact ? [208, 284] : [404, 552];
    return (
        <section className="hero">
            <div className="hero-strip">
                {slides.map((s, i) => <div key={i}>{(i === 0 || rest) && <Photo item={s} compact={compact} sizes={compact ? '(max-width: 640px) 200vw, 100vw' : '100vw'} eager={i === 0} />}</div>)}
            </div>
            <div className="hero-shade" aria-hidden="true" />
            <div className="birds" aria-hidden="true">
                <svg viewBox="-4 -4 92 48" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round">
                    {['translate(0 18)', 'translate(34 4) scale(0.75)', 'translate(58 24) scale(0.62)'].map((t, i) => (
                        <g key={t} transform={t}><path d="M0 9 Q8 0 15 8 Q22 0 30 9" style={{ animationDelay: `${i * 0.25}s` }} /></g>
                    ))}
                </svg>
            </div>
            <div className="hero-text">
                <h1>
                    <span className="sr">{HERO.title}</span>
                    <svg aria-hidden="true" viewBox="0 0 1000 218.8" width={w1} height={w1 * 0.2188} style={{ marginLeft: compact ? -72 : -142 }}><path d={LETTER_SEA} fill="#8FE6F2" fillRule="evenodd" /></svg>
                    <svg aria-hidden="true" viewBox="0 0 1000 343.9" width={w2} height={w2 * 0.3439} style={{ marginTop: compact ? 12 : 22 }}>
                        <path d={LETTER_NAME} fill="#fff" fillRule="evenodd" />
                        <path className="wave-letter" d={LETTER_WAVE} fill="#8FE6F2" />
                    </svg>
                </h1>
                <p>{HERO.subtitle}</p>
            </div>
        </section>
    );
}

const SPARK = 'M12 0c1 7.5 4.5 11 12 12-7.5 1-11 4.5-12 12-1-7.5-4.5-11-12-12 7.5-1 11-4.5 12-12Z';
const TWINKLES = [[24, 34, 3, 0], [40, 18, 2, 0.8], [62, 30, 3, 1.5], [76, 20, 2, 0.4], [50, 48, 2, 1.1], [84, 46, 3, 2]];

function Reasons({ compact }: { compact: boolean }) {
    const [open, setOpen] = useState(0);
    // 펼친 카드의 글 폭(접힌 세 장과 사이 간격을 뺀 나머지)
    const openWidth = compact ? 'calc(min(100vw, 556px) - 36px - 3 * (var(--w) + 7px))' : '458px';
    return (
        <section className="reasons">
            <div className="col">
                <div data-kv="">
                    <h2><b>몽골리아 은하수
                        <svg aria-hidden="true" viewBox="0 0 24 24" width={compact ? 15 : 20} height={compact ? 15 : 20} style={{ right: -6, top: compact ? -9 : -12 }}><path d={SPARK} fill="#12B28C" /></svg>
                        <svg aria-hidden="true" viewBox="0 0 24 24" width={compact ? 9 : 11} height={compact ? 9 : 11} style={{ right: compact ? 14 : 20, top: compact ? -14 : -20, animationDelay: '1.2s' }}><path d={SPARK} fill="#12B28C" /></svg>
                    </b>를 찾는 이유</h2>
                    <p className="sub">홉스골 프라이빗 일주 핵심 포인트</p>
                </div>
                <div className="pills" data-kv="" style={{ '--open': openWidth } as CSSProperties}>
                    {REASONS.map((r, i) => (
                        <button key={r.short} type="button" className="kv-pill" aria-expanded={open === i} aria-label={`${r.lines.join(' ')}. ${r.note}`} onClick={() => setOpen(i)}>
                            <span className="pill-photo">
                                <Photo item={r} compact={compact} sizes="480px" />
                                {r.stars && TWINKLES.map(([x, y, s, d]) => <span key={x} aria-hidden="true" className="twinkle" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${d}s` }} />)}
                            </span>
                            <span className="pill-dim" />
                            <span className="pill-short">{r.short}</span>
                            <span className="pill-cap"><b><TwoLines lines={r.lines} /></b><small>{r.note}</small></span>
                            <span className="pill-go"><LineIcon d="M4 12h16M13 5l7 7-7 7" stroke={2.4} /></span>
                        </button>
                    ))}
                </div>
            </div>
        </section>
    );
}

const CLOUD = 'M18 42a15 15 0 0 1-2-29.8A20 20 0 0 1 52 9a14 14 0 0 1 23 7.4A13 13 0 0 1 84 42Z';

function PlaceMap({ at, onPick, compact }: { at: number; onPick: (i: number) => void; compact: boolean }) {
    return (
        <div className="map">
            <img className="map-base" src={photoUrl('map-base', 1450)} alt="홉스골 호수와 대표 여행지 6곳을 그린 입체 지도" width={1450} height={1027} loading="lazy" decoding="async" />
            {PLACE_CLIPS.map((clip, i) => <img key={i} className={`map-lit${i === at ? ' on' : ''}`} src={photoUrl('map-active', 1450)} alt="" loading="lazy" decoding="async" style={{ clipPath: clip }} />)}
            {[[57, 37.5, 0], [71.5, 36, 1.6], [40, 54.5, 2.9]].map(([x, y, d]) => (
                <svg key={x} aria-hidden="true" className="map-ripple" viewBox="0 0 58 14" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }}><path d="M2 9q9-7 18 0t18 0t18 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></svg>
            ))}
            <div className="sail" aria-hidden="true"><div>
                <svg viewBox="0 0 64 44">
                    <path d="M4 38q10-5 20 0t20 0t18 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
                    <path d="M4 23H62L52 36H11Z" fill="#fff" /><path d="M9 31H56L52 36H11Z" fill="#DCE8EE" />
                    <path d="M17 10H36L42 23H17Z" fill="#FF8A57" /><path d="M17 10H36L38 14H17Z" fill="#E8703E" />
                </svg>
            </div></div>
            <svg aria-hidden="true" className="kv-cloud" viewBox="0 0 100 44" style={{ left: '70%', top: compact ? '3%' : '5%', width: '13%' }}><path d={CLOUD} fill="#fff" /></svg>
            <svg aria-hidden="true" className="kv-cloud" viewBox="0 0 100 44" style={{ left: compact ? '6%' : '3%', top: compact ? '8%' : '24%', width: '10%', animationDuration: '12s' }}><path d={CLOUD} fill="#fff" /></svg>
            <div className="lake-name" aria-hidden="true">홉스골 호수</div>
            {PLACES.map((p, i) => {
                const pin = compact ? p.mpin : p.pin;
                return (
                    <button key={p.name} type="button" className="spot" aria-pressed={i === at} aria-label={`${p.name} 보기`} onClick={() => onPick(i)}
                        style={{ left: `${p.box[0]}%`, top: `${p.box[1]}%`, width: `${p.box[2]}%`, height: `${p.box[3]}%` }}>
                        <span style={{ left: `${pin[0]}%`, top: `${pin[1]}%` }}><i>{i + 1}</i>{p.name}</span>
                    </button>
                );
            })}
        </div>
    );
}

function PlaceDialog({ index, onClose }: { index: number; onClose: () => void }) {
    const shut = useRef<HTMLButtonElement>(null);
    const place = PLACES[index];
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

const Ripples = ({ style, d }: { style: CSSProperties; d: string }) => (
    <svg aria-hidden="true" className="kv-ripples" width="1" height="1" style={style}><path d={d} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
);
const RIPPLE = 'q9 -9 18 0 t18 0 t18 0';

function Places({ compact }: { compact: boolean }) {
    const [at, setAt] = useState(0);
    const [open, setOpen] = useState(false);
    const go = (step: number) => setAt((i) => (i + step + PLACES.length) % PLACES.length);
    const photos = PLACES.map((p, i) => (
        <div key={p.name} className={`fade${i === at ? ' on' : ''}`} aria-hidden={i !== at} style={{ position: 'absolute', inset: 0 }}>
            <Photo item={p} compact={compact} sizes={compact ? '100vw' : '620px'} />
        </div>
    ));
    return (
        <section className="places">
            <svg className="sea" aria-hidden="true" viewBox={compact ? '0 0 430 816' : '0 0 860 836'} preserveAspectRatio="none">
                <path d={compact ? 'M0 324 C86 278 146 376 236 344 S366 266 430 300 V816 H0Z' : 'M0 572 C172 526 292 624 473 592 S731 514 860 548 V836 H0Z'} fill="#5FBFE3" />
            </svg>
            <div className="sea-rest" aria-hidden="true" />
            <div className="col" style={compact ? undefined : { height: '100%' }}>
                {compact
                    ? <Ripples style={{ left: 0, top: -30 }} d={`M330 438 ${RIPPLE}M24 446 ${RIPPLE}`} />
                    : <Ripples style={{ left: 0, top: 0 }} d={`M40 776 ${RIPPLE}M150 808 ${RIPPLE}M530 790 ${RIPPLE}`} />}
                <div className="places-head">
                    {!compact && <p className="en" lang="en">Khuvsgul Lake</p>}
                    <h2>홉스골 대표 여행지</h2>
                    {compact && <p>지도에서 여행지를 눌러 보세요</p>}
                </div>
                {!compact && (
                    <div className="place-info stack" aria-live="polite">
                        {PLACES.map((p, i) => <div key={p.name} className={i === at ? 'on' : undefined}><b>{p.name}</b><p><TwoLines lines={p.lines} /></p></div>)}
                    </div>
                )}
                <PlaceMap at={at} onPick={setAt} compact={compact} />
                {compact ? (
                    <div className="place-card">
                        <div className="place-card-photo">{photos}</div>
                        <button type="button" className="kv-step" style={{ right: 58 }} aria-label="이전 여행지" onClick={() => go(-1)}><LineIcon d={PREV} /></button>
                        <button type="button" className="kv-step" style={{ right: 12 }} aria-label="다음 여행지" onClick={() => go(1)}><LineIcon d={NEXT} /></button>
                        <div className="stack" aria-live="polite">
                            {PLACES.map((p, i) => (
                                <div key={p.name} className={i === at ? 'on' : undefined}>
                                    <div className="row"><b>{p.name}</b><span>{i + 1} / {PLACES.length}</span></div>
                                    <p><TwoLines lines={p.lines} /></p><p>{p.detail}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="round">
                            <div className="round-photo">{photos}</div>
                            <button type="button" className="round-step" style={{ left: -50 }} aria-label="이전 여행지" onClick={() => go(-1)}><LineIcon d="M15 4 7 12l8 8" size={34} stroke={2.4} /></button>
                            <button type="button" className="round-step" style={{ right: -38 }} aria-label="다음 여행지" onClick={() => go(1)}><LineIcon d="M9 4l8 8-8 8" size={34} stroke={2.4} /></button>
                            <button type="button" className="round-more" aria-label={`${PLACES[at].name} 사진 크게 보기`} aria-haspopup="dialog" onClick={() => setOpen(true)}><LineIcon d="M12 5v14M5 12h14" size={24} /></button>
                        </div>
                        <div className="places-hint">여행지를 눌러 보세요</div>
                    </>
                )}
            </div>
            {open && <PlaceDialog index={at} onClose={() => setOpen(false)} />}
        </section>
    );
}

/** 옆으로 넘기는 줄과 이전/다음 단추(휴대폰). */
function useTrack() {
    const track = useRef<HTMLDivElement>(null);
    const move = (dir: 1 | -1) => {
        const el = track.current;
        const first = el?.firstElementChild as HTMLElement | null;
        if (el && first) el.scrollBy({ left: dir * (first.offsetWidth + 12), behavior: calm() ? 'auto' : 'smooth' });
    };
    const arrows = (name: string, className = 'arrows') => (
        <div className={className}>
            <button type="button" aria-label={`${name} 이전`} onClick={() => move(-1)}><LineIcon d={PREV} /></button>
            <button type="button" aria-label={`${name} 다음`} onClick={() => move(1)}><LineIcon d={NEXT} /></button>
        </div>
    );
    return { track, arrows };
}

const CREST = `M0 14 ${Array.from({ length: 8 }, () => 'q75 -22 150 0 t150 0').join(' ')} V40 H0Z`;
const EMBERS: [number, number, number, number, number][] = [[36, 66, 3, -14, 0], [44, 60, 2, 18, 0.7], [50, 68, 3, 30, 1.3], [41, 70, 2, -24, 1.9], [55, 62, 2, 42, 2.4]];

function Experiences({ compact }: { compact: boolean }) {
    const { track, arrows } = useTrack();
    return (
        <section className="exps">
            <div className="crest" aria-hidden="true">
                {[0, 1].map((i) => <svg key={i} viewBox="0 0 2400 40" preserveAspectRatio="none"><path d={CREST} fill="#2C8FBF" /></svg>)}
            </div>
            <div className="col">
                <div className="slide-head">
                    <div data-kv=""><p className="eyebrow">숲과 호수, 하늘까지</p><h2>홉스골에서 만나는 체험</h2></div>
                    {compact && arrows('홉스골 체험')}
                </div>
                <div ref={track} className={compact ? 'track exp-list' : 'exp-list'} data-kv="" {...(compact ? { role: 'group', 'aria-label': '홉스골 체험', tabIndex: 0 } : {})}>
                    {EXPERIENCES.map((e) => (
                        <div key={e.name} className="exp zoomable">
                            <div className="exp-photo">
                                <Photo item={e} compact={compact} sizes="240px" />
                                {e.embers && EMBERS.map(([x, y, s, dx, d]) => <span key={x} aria-hidden="true" className="ember" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${d}s`, '--dx': `${dx}px` } as CSSProperties} />)}
                            </div>
                            <div className="exp-text"><b>{e.name}</b><p><TwoLines lines={e.lines} /></p>{e.varies && <small>상품에 따라 달라요</small>}</div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function TourRow({ tour, no }: { tour: ThemeTour; no?: number }) {
    const chips = [tour.category, tour.packageType === 'full' ? '풀패키지' : tour.packageType === 'value' ? '실속 패키지' : '', durationLabel(tour.duration)].filter(Boolean);
    return (
        <Link to={`/products/${tour.id}`} className="tour zoomable">
            {no !== undefined && <span className="tour-no" aria-hidden="true">{no}</span>}
            <div className="tour-photo"><MPhoto src={tour.mainImages.find(isUsableImage)} alt="" sizes="128px" /></div>
            <div className="tour-text">
                <div className="kv-chips">{chips.map((c) => <span key={c}>{c}</span>)}</div>
                <div className="tour-name">{tour.shortName}</div>
                {tour.route && <div className="tour-route">{tour.route}</div>}
                {tour.stay && <div className="tour-stay">{tour.stay}</div>}
                <div className="tour-price">{Math.round(tour.price).toLocaleString('ko-KR')}<small>원~</small></div>
            </div>
        </Link>
    );
}

const KakaoButton = ({ children }: { children: ReactNode }) => (
    <a className="cta" href={KAKAO_CHANNEL_CHAT_URL} target="_blank" rel="noopener noreferrer">{children}</a>
);

const PAGE_SIZE = 3;

function Tours({ tours, loading, compact }: { tours: ThemeTour[]; loading?: boolean; compact: boolean }) {
    const { track, arrows } = useTrack();
    const { stickyTop } = useMobileShell();
    const pages = Array.from({ length: Math.ceil(tours.length / PAGE_SIZE) }, (_, i) => tours.slice(i * PAGE_SIZE, (i + 1) * PAGE_SIZE));
    return (
        <section id={TOURS_ID} className="tours" style={{ scrollMarginTop: compact ? stickyTop : MW_STICKY_TOP }}>
            <div className="col">
                <div className="tours-head"><div>지금 예약 가능한</div><h2>홉스골 투어 상품</h2></div>
                {tours.length === 0 ? (
                    <p className="tour-empty" role="status">{loading ? '투어 상품을 불러오는 중이에요.' : '지금 판매 중인 투어가 없어요. 카카오톡으로 문의해 주세요.'}</p>
                ) : compact ? (
                    <>
                        <div ref={track} className="track tour-pages" role="group" aria-label="홉스골 투어 상품" tabIndex={0}>
                            {pages.map((page, p) => <div key={p} className="tour-page">{page.map((t, i) => <TourRow key={t.id} tour={t} no={p * PAGE_SIZE + i + 1} />)}</div>)}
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

function Stories({ compact }: { compact: boolean }) {
    return <>{STORIES.map((s) => (
        <section key={s.eyebrow} className="story">
            <div className="col">
                <div data-kv="">
                    <p className="eyebrow">{s.eyebrow}</p>
                    <h2><TwoLines lines={s.heading} /></h2>
                    <p><TwoLines lines={s.text} /></p>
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
            </div>
        </section>
    ))}</>;
}

export function KhuvsgulTheme({ tours, loading, compact }: { tours: ThemeTour[]; loading?: boolean; compact: boolean }) {
    const root = useReveal();
    const toTours = (e: MouseEvent) => {
        e.preventDefault();
        document.getElementById(TOURS_ID)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
    };
    return (
        <div ref={root} className={`kvt${compact ? '' : ' is-pc'}`}>
            <Hero compact={compact} />
            <Reasons compact={compact} />
            <Places compact={compact} />
            <Experiences compact={compact} />
            <Tours tours={tours} loading={loading} compact={compact} />
            <Stories compact={compact} />
            <section className="last" aria-label="상담과 투어 상품">
                <div className="col">
                    <a className="cta line" href={`#${TOURS_ID}`} onClick={toTours}>투어 상품 보기<LineIcon d="M12 19V5M6 11l6-6 6 6" size={18} stroke={2.8} /></a>
                    <KakaoButton>카카오톡으로 상담하기</KakaoButton>
                </div>
            </section>
        </div>
    );
}
