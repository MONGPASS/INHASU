import { useMemo, type ReactNode } from 'react';
import { HeroHills } from './HeroHills';
import { Experiences, HeroStrip, LastButtons, MapSpots, PhotoProvider, Places, Reasons, Story, Tours } from './ThemeParts';
import type { LandThemeContent } from './themeContent';
import { useReveal } from './themeMotion';
import { dropDuration, type ThemeTour } from './themeProducts';

/**
 * 언덕이 있는 테마 소개 페이지(고비사막·중앙몽골·승마·트레킹·기업/단체) — Claude Design ‘테마 소개 화이트 버전’ PC(860 폭)·모바일(430 폭).
 * 첫 화면 → 핵심 포인트 4가지 → 대표 여행지 지도 → 체험 6가지 → 판매 중인 투어 → 낮 사진 → 저녁 사진과 단추 두 개.
 * 문구·사진은 테마 폴더의 자료(LandThemeContent)에서 받는다.
 */
function Hero({ hero, compact }: { hero: LandThemeContent['hero']; compact: boolean }) {
    const [w1, w2] = compact ? [232, 316] : [440, 620];
    const [first, second] = hero.letters || [];
    return (
        <section className="hero">
            <HeroStrip slides={hero.slides} compact={compact} />
            <div className="hero-shade" aria-hidden="true" />
            <div className="hero-text">
                <h1>
                    {first && second ? (
                        <>
                            <span className="sr">{hero.title}</span>
                            <svg aria-hidden="true" viewBox={`0 0 1000 ${first[0]}`} width={w1} height={w1 * first[0] / 1000} style={{ marginLeft: compact ? -76 : -172 }}><path d={first[1]} fill="#fff" fillRule="evenodd" /></svg>
                            <svg aria-hidden="true" viewBox={`0 0 1000 ${second[0]}`} width={w2} height={w2 * second[0] / 1000} style={{ marginTop: compact ? 12 : 24 }}><path d={second[1]} fill="#fff" fillRule="evenodd" /></svg>
                        </>
                    ) : hero.lines.map((line) => <span key={line}>{line}</span>)}
                </h1>
                <p>{hero.subtitle}</p>
            </div>
            <HeroHills herd={hero.herd} compact={compact} />
        </section>
    );
}

const Waves = () => (
    <svg className="hill-waves" aria-hidden="true" viewBox="0 0 860 903" preserveAspectRatio="none">
        <path d="M0 495 C172 358 309 421 464 516 S739 332 860 421 V903 H0Z" fill="#F4F6F8" />
        <path d="M0 759 C172 674 292 843 481 790 S739 685 860 727 V903 H0Z" fill="#ECEFF2" />
    </svg>
);

const Crest = ({ compact }: { compact: boolean }) => (
    <svg className="land-crest" aria-hidden="true" viewBox={compact ? '0 0 430 40' : '0 0 860 70'} preserveAspectRatio="none">
        <path d={compact ? 'M0 24 C68 4 129 8 197 26 S352 0 430 20 V40 H0Z' : 'M0 43 C137 7 258 14 395 46 S705 1 860 35 V70 H0Z'} fill="#fff" />
    </svg>
);

export function LandTheme({ theme, tours, loading, compact }: { theme: LandThemeContent; tours: ThemeTour[]; loading?: boolean; compact: boolean }) {
    const root = useReveal();
    const { photos, places, exps } = theme;
    const toursId = `${theme.key}-tours`;
    // 이름 끝에 붙은 기간은 카드의 꼬리표가 보여 주므로 이름에서는 뺀다.
    const shown = useMemo(() => {
        const named = tours.map((t) => ({ ...t, shortName: dropDuration(t.shortName, t.duration) }));
        return theme.tours.arrange ? theme.tours.arrange(named) : named;
    }, [tours, theme]);
    const mapPhoto = (name: string) => photos.url(places.mapDir ? `${places.mapDir}/${name}` : name, 1465);
    const map = (at: number, onPick: (i: number) => void, extra?: ReactNode) => (
        <div className="map">
            <img className="map-base" src={mapPhoto('map-base')} alt={places.mapAlt} width={1465} height={985} loading="lazy" decoding="async" />
            {places.clips.map((clip, i) => <img key={i} className={`map-lit${i === at ? ' on' : ''}`} src={mapPhoto('map-active')} alt="" loading="lazy" decoding="async" style={{ clipPath: clip }} />)}
            <MapSpots places={places.items} at={at} onPick={onPick} compact={compact} />
            {extra}
        </div>
    );
    return (
        <PhotoProvider value={photos}>
            <div ref={root} className={`kvt${compact ? '' : ' is-pc'}`}>
                <Hero hero={theme.hero} compact={compact} />
                <Reasons items={theme.reasons.items} title={theme.reasons.title} subtitle={theme.reasons.subtitle} compact={compact} />
                <Places places={places.items} en={places.en} title={places.title} hint="지도에서 여행지를 눌러 보세요" backdrop={<Waves />} map={map} compact={compact} />
                <Experiences items={exps.items} eyebrow={exps.eyebrow} title={exps.title} label={exps.label} crest={<Crest compact={compact} />} compact={compact} />
                <Tours id={toursId} title={theme.tours.title} empty={theme.tours.empty} tours={shown} loading={loading} compact={compact} />
                <Story story={theme.day} compact={compact} />
                <Story story={theme.evening} compact={compact} />
                <section className="last" aria-label="상담과 투어 상품"><div className="col"><LastButtons toursId={toursId} quote={!!theme.tours.empty && !loading && shown.length === 0} /></div></section>
            </div>
        </PhotoProvider>
    );
}
