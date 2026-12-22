import { useMemo } from 'react';
import { Experiences, HeroStrip, LastButtons, MapSpots, PhotoProvider, Places, Reasons, Story, Tours } from '../theme-shared/ThemeParts';
import { useReveal } from '../theme-shared/themeMotion';
import { dropDuration, type ThemeTour } from '../theme-shared/themeProducts';
import { DAY_STORY, EXPERIENCES, HERO, NIGHT_STORY, PHOTOS, PLACES, REASONS, photoUrl } from './gobiContent';
import { CAMEL, LETTER_NAME, LETTER_RIDGE, LETTER_SAND, PLACE_CLIPS, STARS } from './gobiShapes';
import './GobiTheme.css';

/**
 * 고비사막 테마 소개 페이지(/category/gobi) — Claude Design ‘고비사막 테마 소개’ PC(860 폭)·모바일(430 폭).
 * 첫 화면(모래언덕과 낙타 행렬) → 핵심 포인트 4가지 → 대표 여행지 지도 → 체험 6가지 → 판매 중인 투어 → 낮 사진 → 밤 사진과 단추 두 개.
 * 부품은 홉스굴 소개와 함께 쓰고(theme-shared), 고비만의 색과 그림은 GobiTheme.css에 둔다.
 */
const TOURS_ID = 'gobi-tours';

function Hero({ compact }: { compact: boolean }) {
    const [w1, w2] = compact ? [232, 316] : [440, 620];
    const view = compact ? '0 0 430 90' : '0 0 860 150';
    return (
        <section className="hero">
            <HeroStrip slides={HERO.slides} compact={compact} />
            <div className="hero-shade" aria-hidden="true" />
            <div className="hero-text">
                <h1>
                    <span className="sr">{HERO.title}</span>
                    <svg aria-hidden="true" viewBox="0 0 1000 150.2" width={w1} height={w1 * 0.1502} style={{ marginLeft: compact ? -76 : -172 }}><path d={LETTER_SAND} fill="#FFC65C" fillRule="evenodd" /></svg>
                    <svg aria-hidden="true" viewBox="0 0 1000 268.2" width={w2} height={w2 * 0.2682} style={{ marginTop: compact ? 12 : 24 }}><path d={LETTER_NAME} fill="#fff" fillRule="evenodd" /></svg>
                    <svg aria-hidden="true" viewBox="0 0 1000 56" width={w2} height={w2 * 0.056} style={{ marginTop: compact ? 4 : 8 }}><path d={LETTER_RIDGE} fill="#FFC65C" /></svg>
                </h1>
                <p>{HERO.subtitle}</p>
            </div>
            <div className="dunes" aria-hidden="true">
                <svg viewBox={view} preserveAspectRatio="none"><path d={compact ? 'M0 55 C68 9 129 18 197 59 S352 1 430 45 V90 H0Z' : 'M0 93 C137 15 258 30 395 99 S705 3 860 75 V150 H0Z'} fill="#C9702F" /></svg>
                <div className="caravan"><div>
                    {[0, 1, 2, 3, 4].map((i) => <svg key={i} viewBox="4 2 62 46" style={{ animationDelay: `${i * 0.3}s` }}><path d={CAMEL} fill="#4A2411" /></svg>)}
                </div></div>
                <svg className="near" viewBox={view} preserveAspectRatio="none"><path d={compact ? 'M0 27 C86 81 154 67 240 36 S369 76 430 18 V90 H0Z' : 'M0 45 C172 135 309 112 481 60 S739 127 860 30 V150 H0Z'} fill="#FBE9CB" /></svg>
            </div>
        </section>
    );
}

function PlaceMap({ at, onPick, compact }: { at: number; onPick: (i: number) => void; compact: boolean }) {
    return (
        <div className="map">
            <img className="map-base" src={photoUrl('map-base', 1465)} alt="고비사막의 대표 여행지 6곳을 그린 입체 지도" width={1465} height={985} loading="lazy" decoding="async" />
            {PLACE_CLIPS.map((clip, i) => <img key={i} className={`map-lit${i === at ? ' on' : ''}`} src={photoUrl('map-active', 1465)} alt="" loading="lazy" decoding="async" style={{ clipPath: clip }} />)}
            <MapSpots places={PLACES} at={at} onPick={onPick} compact={compact} />
        </div>
    );
}

const Dunes = ({ compact }: { compact: boolean }) => (
    <svg className="sea" aria-hidden="true" viewBox={compact ? '0 0 430 764' : '0 0 860 903'} preserveAspectRatio="none">
        <path d={compact ? 'M0 215 C86 136 154 172 232 227 S369 121 430 172 V764 H0Z' : 'M0 495 C172 358 309 421 464 516 S739 332 860 421 V903 H0Z'} fill="#F0BE7C" />
        <path d={compact ? 'M0 367 C86 318 146 416 240 385 S369 324 430 349 V764 H0Z' : 'M0 759 C172 674 292 843 481 790 S739 685 860 727 V903 H0Z'} fill="#E7A35B" />
    </svg>
);

const Crest = ({ compact }: { compact: boolean }) => (
    <svg className="dune-crest" aria-hidden="true" viewBox={compact ? '0 0 430 40' : '0 0 860 70'} preserveAspectRatio="none">
        <path d={compact ? 'M0 24 C68 4 129 8 197 26 S352 0 430 20 V40 H0Z' : 'M0 43 C137 7 258 14 395 46 S705 1 860 35 V70 H0Z'} fill="#B8431A" />
    </svg>
);

const NightSky = ({ compact }: { compact: boolean }) => (
    <div className="night-sky" aria-hidden="true">
        {STARS.slice(0, compact ? 26 : STARS.length).map(([x, y, size, every, start], i) => (
            <span key={i} style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDuration: `${every}s`, animationDelay: `${start}s` }} />
        ))}
    </div>
);

export function GobiTheme({ tours, loading, compact }: { tours: ThemeTour[]; loading?: boolean; compact: boolean }) {
    const root = useReveal();
    // 고비 상품은 이름 끝에 기간이 붙어 있다. 기간은 카드의 꼬리표가 보여 주므로 이름에서는 뺀다.
    const shown = useMemo(() => tours.map((t) => ({ ...t, shortName: dropDuration(t.shortName, t.duration) })), [tours]);
    return (
        <PhotoProvider value={PHOTOS}>
            <div ref={root} className={`kvt kvt-gobi${compact ? '' : ' is-pc'}`}>
                <Hero compact={compact} />
                <Reasons items={REASONS} title="와 가는 고비" subtitle="고비사막 프라이빗 투어 핵심 포인트" compact={compact} />
                <Places places={PLACES} tone="kvt-gobi" en="Gobi Desert" title="고비사막 대표 여행지" hint="지도에서 여행지를 눌러 보세요" compact={compact}
                    backdrop={<Dunes compact={compact} />} map={(at, onPick) => <PlaceMap at={at} onPick={onPick} compact={compact} />} />
                <Experiences items={EXPERIENCES} eyebrow="모래 위에서, 별 아래에서" title="고비에서 만나는 체험" region="고비사막" crest={<Crest compact={compact} />} compact={compact} />
                <Tours id={TOURS_ID} region="고비사막" pageSize={2} tours={shown} loading={loading} compact={compact} />
                <Story story={DAY_STORY} compact={compact} />
                <Story story={NIGHT_STORY} compact={compact} className="story night" backdrop={<NightSky compact={compact} />}>
                    <div className="night-buttons"><LastButtons toursId={TOURS_ID} /></div>
                </Story>
            </div>
        </PhotoProvider>
    );
}
