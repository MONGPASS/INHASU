import { type CSSProperties } from 'react';
import { Experiences, HeroStrip, LastButtons, MapSpots, PhotoProvider, Places, Reasons, Story, Tours } from '../theme-shared/ThemeParts';
import { useReveal } from '../theme-shared/themeMotion';
import type { ThemeTour } from '../theme-shared/themeProducts';
import { EXPERIENCES, HERO, PHOTOS, PLACES, REASONS, STORIES, photoUrl } from './khuvsgulContent';
import { LETTER_NAME, LETTER_SEA, LETTER_WAVE, PLACE_CLIPS } from './khuvsgulShapes';

/**
 * 홉스굴 테마 소개 페이지(/category/khuvsgul) — Claude Design ‘홉스골 테마 소개’ PC(860 폭)·모바일(430 폭).
 * 첫 화면 → 찾는 이유 4가지 → 대표 여행지 지도 → 체험 6가지 → 판매 중인 투어 → 사진 두 묶음 → 단추 두 개.
 */
const TOURS_ID = 'khuvsgul-tours';

function Hero({ compact }: { compact: boolean }) {
    const [w1, w2] = compact ? [208, 284] : [404, 552];
    return (
        <section className="hero">
            <HeroStrip slides={HERO.slides} compact={compact} />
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
            <MapSpots places={PLACES} at={at} onPick={onPick} compact={compact} />
        </div>
    );
}

const Ripples = ({ style, d }: { style: CSSProperties; d: string }) => (
    <svg aria-hidden="true" className="kv-ripples" width="1" height="1" style={style}><path d={d} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
);
const RIPPLE = 'q9 -9 18 0 t18 0 t18 0';

const Sea = ({ compact }: { compact: boolean }) => (
    <>
        <svg className="sea" aria-hidden="true" viewBox={compact ? '0 0 430 816' : '0 0 860 836'} preserveAspectRatio="none">
            <path d={compact ? 'M0 324 C86 278 146 376 236 344 S366 266 430 300 V816 H0Z' : 'M0 572 C172 526 292 624 473 592 S731 514 860 548 V836 H0Z'} fill="#5FBFE3" />
        </svg>
        <div className="sea-rest" aria-hidden="true" />
    </>
);

const SeaRipples = ({ compact }: { compact: boolean }) => (
    compact
        ? <Ripples style={{ left: 0, top: -30 }} d={`M330 438 ${RIPPLE}M24 446 ${RIPPLE}`} />
        : <Ripples style={{ left: 0, top: 0 }} d={`M40 776 ${RIPPLE}M150 808 ${RIPPLE}M530 790 ${RIPPLE}`} />
);

const CREST = `M0 14 ${Array.from({ length: 8 }, () => 'q75 -22 150 0 t150 0').join(' ')} V40 H0Z`;
const Crest = () => (
    <div className="crest" aria-hidden="true">
        {[0, 1].map((i) => <svg key={i} viewBox="0 0 2400 40" preserveAspectRatio="none"><path d={CREST} fill="#2C8FBF" /></svg>)}
    </div>
);

export function KhuvsgulTheme({ tours, loading, compact }: { tours: ThemeTour[]; loading?: boolean; compact: boolean }) {
    const root = useReveal();
    return (
        <PhotoProvider value={PHOTOS}>
            <div ref={root} className={`kvt${compact ? '' : ' is-pc'}`}>
                <Hero compact={compact} />
                <Reasons items={REASONS} title="를 찾는 이유" subtitle="홉스골 프라이빗 일주 핵심 포인트" compact={compact} />
                <Places places={PLACES} en="Khuvsgul Lake" title="홉스골 대표 여행지" hint="여행지를 눌러 보세요" compact={compact}
                    backdrop={<Sea compact={compact} />} decor={<SeaRipples compact={compact} />}
                    map={(at, onPick) => <PlaceMap at={at} onPick={onPick} compact={compact} />} />
                <Experiences items={EXPERIENCES} eyebrow="숲과 호수, 하늘까지" title="홉스골에서 만나는 체험" region="홉스골" crest={<Crest />} compact={compact} />
                <Tours id={TOURS_ID} region="홉스골" pageSize={3} tours={tours} loading={loading} compact={compact} />
                {STORIES.map((s) => <Story key={s.eyebrow} story={s} compact={compact} />)}
                <section className="last" aria-label="상담과 투어 상품"><div className="col"><LastButtons toursId={TOURS_ID} /></div></section>
            </div>
        </PhotoProvider>
    );
}
