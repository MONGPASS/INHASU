import { useState, type CSSProperties } from 'react';
import { useGuideMedia } from '../hooks/useGuideMedia';
import { SEO } from '../components/seo/SEO';
import { GUIDE_VIDEOS_SEO } from '../constants/publicPageSeo';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { useSpotImages } from '../hooks/useSpotImages';
import { DesktopLayout } from '../components/layout-desktop/DesktopLayout';
import { MobileShell } from '../components/mobile/MobileShell';
import { isUsableImage } from '../components/desktop-primitives/mwTokens';
import { SD, SD_CONTAINER, SIcon } from '../components/site-seed/seed';
import { SHORT_TABS, VIDEO_TABS, YOUTUBE_CHANNEL_URL, shortLink, shortThumb, videoLink, videoThumb, type ShortKind, type VideoKind } from '../components/guide/guideMedia';
import { GUIDE_MINT_TEXT, chipStyle } from '../components/guide/guideShared';
import { PlayBadge } from '../components/guide/GuideParts';
import { GuideCrumb } from '../components/guide/GuideCrumb';

const COVER: CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
const BADGE: CSSProperties = { position: 'absolute', top: 12, left: 12, height: 24, padding: '0 10px', borderRadius: 9999, background: 'rgba(15,17,20,0.72)', color: SD.white, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center' };
const CHANNEL_BG = 'linear-gradient(180deg, #58DBB5 0%, #72E3C0 50%, #8BE9CB 100%)';
const fallbackThumb = (id: string) => (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.dataset.fallback) { img.dataset.fallback = '1'; img.src = videoThumb(id); }
};

/**
 * 영상으로 보는 몽골(Claude Design ‘영상으로 보는 몽골 (PC)·(모바일)’, 2026-12-01) — `/travel-guide/videos`.
 * 유튜브 채널 띠 → 재생목록(분류별 큰 영상 + 목록에서 고르기) → 전체 영상 → 쇼츠(전체·숙소 인증·몽골 팁). 영상은 유튜브에서 열린다.
 */
export function GuideVideosPage() {
    const { shorts: SHORTS, videos: VIDEOS } = useGuideMedia();

    const isDesktop = useIsDesktop();
    const { pick } = useSpotImages();
    const [list, setList] = useState<VideoKind>(VIDEO_TABS[0]);
    const [index, setIndex] = useState(0);
    const [shortTab, setShortTab] = useState<'전체' | ShortKind>('전체');
    const playlist = VIDEOS[list];
    const cur = playlist[Math.min(index, playlist.length - 1)];
    const all = VIDEO_TABS.flatMap((k) => VIDEOS[k]);
    const shorts = SHORT_TABS.flatMap((k) => SHORTS[k].map((v) => ({ ...v, cat: k }))).filter((v) => shortTab === '전체' || v.cat === shortTab);
    const avatarRaw = pick(['게르', '은하수']);
    const avatar = isUsableImage(avatarRaw) ? avatarRaw : videoThumb(all[0].id);
    const d = isDesktop;

    const subscribe = (style: CSSProperties) => (
        <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" style={{ background: SD.white, color: SD.gray900, fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', ...style }}>
            <SIcon name="youtube" size={18} />YouTube에서 구독하기
        </a>
    );
    const channel = (
        <div style={{ marginTop: d ? 24 : 0, padding: d ? '32px 36px' : '24px 20px', borderRadius: d ? 28 : 24, background: CHANNEL_BG, color: SD.gray900, display: 'flex', flexWrap: 'wrap',
            flexDirection: d ? 'row' : 'column', alignItems: d ? 'center' : 'flex-start', gap: d ? 24 : 6 }}>
            <span aria-hidden="true" style={{ flex: 'none', width: d ? 88 : 76, height: d ? 88 : 76, borderRadius: 9999, overflow: 'hidden', border: `3px solid ${SD.white}`, marginBottom: d ? 0 : 8 }}><img src={avatar} alt="" style={COVER} /></span>
            <div style={{ flex: d ? '1 1 360px' : undefined, minWidth: 0, display: 'flex', flexDirection: 'column', gap: d ? 6 : 4 }}>
                <span style={{ fontSize: d ? 13 : 12, fontWeight: 700, color: SD.mint800 }}>YouTube 채널</span>
                <h1 id="y-title" style={{ margin: 0, fontSize: d ? 32 : 24, fontWeight: 700, letterSpacing: '-0.4px' }}>몽골리아 은하수</h1>
                <span style={{ fontSize: d ? 14 : 13, color: SD.gray800 }}>@mongolia_inhasu · 가이드가 직접 찍은 몽골 여행 영상</span>
            </div>
            {subscribe(d ? { flex: 'none', height: 50, padding: '0 24px', borderRadius: 9999 } : { marginTop: 6, alignSelf: 'stretch', height: 48, borderRadius: 12 })}
        </div>
    );
    const chips = <T extends string>(items: T[], on: T, set: (k: T) => void, label: string) => (
        <div role="tablist" aria-label={label} style={d ? { display: 'flex', gap: 8, flexWrap: 'wrap' } : { display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', margin: '0 -20px', padding: '0 20px' }}>
            {items.map((k) => <button key={k} type="button" role="tab" aria-selected={on === k} onClick={() => set(k)} style={chipStyle(on === k, d ? 38 : 36)}>{k}</button>)}
        </div>
    );
    const H2: CSSProperties = { margin: 0, fontSize: d ? 26 : 22, fontWeight: 700, letterSpacing: '-0.3px' };

    const player = (
        <a href={videoLink(cur.id)} target="_blank" rel="noopener noreferrer" style={{ flex: d ? '1 1 600px' : undefined, minWidth: 0, marginTop: d ? 0 : 16, display: 'flex', flexDirection: 'column', gap: d ? 14 : 10, textDecoration: 'none', color: SD.gray900 }}>
            <span style={{ position: 'relative', display: 'block', aspectRatio: '16 / 9', borderRadius: d ? 20 : 16, overflow: 'hidden', background: SD.gray800 }}>
                <img src={videoThumb(cur.id)} alt="" style={COVER} />
                <span style={BADGE}>{cur.badge}</span>
                <PlayBadge size={d ? 76 : 60} />
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '0 2px' }}>
                <span style={{ fontSize: d ? 22 : 18, lineHeight: 1.4, fontWeight: 700 }}>{cur.title}</span>
                <span style={{ fontSize: d ? 14 : 13, color: SD.gray600 }}>몽골리아 은하수 · YouTube에서 재생돼요</span>
            </span>
        </a>
    );
    const queue = (
        <ol aria-label="재생목록" style={{ flex: d ? '1 1 320px' : undefined, minWidth: 0, margin: d ? 0 : '14px 0 0', padding: d ? 8 : 6, listStyle: 'none', borderRadius: d ? 20 : 16, background: SD.gray50, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {playlist.map((v, k) => {
                const on = v.id === cur.id;
                return (
                    <li key={v.id}>
                        <button type="button" aria-current={on ? 'true' : undefined} onClick={() => setIndex(k)}
                            style={{ width: '100%', padding: d ? 10 : 8, border: 'none', borderRadius: d ? 14 : 12, background: on ? SD.white : 'transparent', fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer', display: 'flex', gap: d ? 12 : 10, alignItems: 'center' }}>
                            <span style={{ flex: 'none', width: 20, fontSize: 13, fontWeight: 700, color: on ? GUIDE_MINT_TEXT : SD.gray500, textAlign: 'center' }}>{on ? '▶' : k + 1}</span>
                            <span style={{ flex: 'none', width: d ? 128 : 104, aspectRatio: '16 / 9', borderRadius: d ? 10 : 8, overflow: 'hidden', background: SD.gray800 }}><img src={videoThumb(v.id)} alt="" loading="lazy" style={COVER} /></span>
                            <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                                <span style={{ fontSize: d ? 14 : 13, lineHeight: 1.4, fontWeight: 700, color: SD.gray900, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                                {d && <span style={{ fontSize: 12, color: SD.gray600 }}>{v.badge}</span>}
                            </span>
                        </button>
                    </li>
                );
            })}
        </ol>
    );
    const videoCard = (v: (typeof all)[number]) => (
        <a key={v.id} href={videoLink(v.id)} target="_blank" rel="noopener noreferrer"
            style={{ ...(d ? {} : { flex: '0 0 280px', maxWidth: '82vw', scrollSnapAlign: 'start' }), display: 'flex', flexDirection: 'column', gap: d ? 12 : 8, textDecoration: 'none', color: SD.gray900 }}>
            <span style={{ position: 'relative', display: 'block', aspectRatio: '16 / 9', borderRadius: d ? 16 : 14, overflow: 'hidden', background: SD.gray800 }}>
                <img src={videoThumb(v.id)} alt="" loading="lazy" style={COVER} />
                <span style={BADGE}>{v.badge}</span>
                <PlayBadge size={d ? 52 : 48} />
            </span>
            <span style={{ fontSize: d ? 16 : 15, lineHeight: 1.45, fontWeight: 700, padding: '0 2px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
        </a>
    );
    const shortCard = (v: (typeof shorts)[number]) => (
        <a key={v.id} href={shortLink(v.id)} target="_blank" rel="noopener noreferrer" style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: d ? 10 : 8, textDecoration: 'none', color: SD.gray900 }}>
            <span style={{ position: 'relative', display: 'block', aspectRatio: '9 / 16', borderRadius: d ? 16 : 14, overflow: 'hidden', background: SD.gray800 }}>
                <img src={shortThumb(v.id)} onError={fallbackThumb(v.id)} alt="" loading="lazy" style={COVER} />
                <span style={BADGE}>{v.cat}</span>
                <PlayBadge size={d ? 48 : 40} />
            </span>
            <span style={{ fontSize: d ? 15 : 14, lineHeight: 1.45, fontWeight: 700, padding: '0 2px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
        </a>
    );
    const pickList = (k: VideoKind) => { setList(k); setIndex(0); };
    const seo = <SEO title={GUIDE_VIDEOS_SEO.title} description={GUIDE_VIDEOS_SEO.description} canonical={GUIDE_VIDEOS_SEO.path} />;

    if (d) {
        return (
            <>
                {seo}
                <DesktopLayout>
                    <div style={{ background: SD.white, color: SD.gray900 }}>
                        <section aria-labelledby="y-title" style={{ ...SD_CONTAINER, paddingTop: 20 }}><GuideCrumb here="영상으로 보는 몽골" />{channel}</section>
                        <section aria-labelledby="y-now" style={{ ...SD_CONTAINER, paddingTop: 64 }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}><h2 id="y-now" style={H2}>재생목록</h2>{chips(VIDEO_TABS, list, pickList, '재생목록 분류')}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>{player}{queue}</div>
                        </section>
                        <section aria-labelledby="y-all" style={{ ...SD_CONTAINER, paddingTop: 80 }}>
                            <h2 id="y-all" style={{ ...H2, marginBottom: 20 }}>전체 영상 <span style={{ fontSize: 18, fontWeight: 500, color: SD.gray500 }}>{all.length}</span></h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '32px 24px' }}>{all.map(videoCard)}</div>
                        </section>
                        <section aria-labelledby="y-shorts" style={{ ...SD_CONTAINER, paddingTop: 80, paddingBottom: 104 }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}><h2 id="y-shorts" style={H2}>쇼츠</h2>{chips(['전체', ...SHORT_TABS] as ('전체' | ShortKind)[], shortTab, setShortTab, '쇼츠 분류')}</div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '24px 16px' }}>{shorts.map(shortCard)}</div>
                        </section>
                    </div>
                </DesktopLayout>
            </>
        );
    }

    return (
        <>
            {seo}
            <MobileShell title="영상으로 보는 몽골">
                <div style={{ background: SD.white, color: SD.gray900 }}>
                    <section aria-labelledby="y-title" style={{ padding: '20px 20px 0' }}>{channel}</section>
                    <section aria-labelledby="y-now" style={{ padding: '40px 20px 0' }}>
                        <h2 id="y-now" style={{ ...H2, marginBottom: 16 }}>재생목록</h2>
                        {chips(VIDEO_TABS, list, pickList, '재생목록 분류')}
                        {player}
                        {queue}
                    </section>
                    <section aria-labelledby="y-all" style={{ padding: '48px 20px 0' }}>
                        <h2 id="y-all" style={{ ...H2, marginBottom: 16 }}>전체 영상</h2>
                        <div style={{ margin: '0 -20px', padding: '0 20px 4px', display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none' }}>{all.map(videoCard)}</div>
                    </section>
                    <section aria-labelledby="y-shorts" style={{ padding: '48px 20px 40px' }}>
                        <h2 id="y-shorts" style={{ ...H2, marginBottom: 16 }}>쇼츠</h2>
                        {chips(['전체', ...SHORT_TABS] as ('전체' | ShortKind)[], shortTab, setShortTab, '쇼츠 분류')}
                        <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 10px' }}>{shorts.map(shortCard)}</div>
                    </section>
                </div>
            </MobileShell>
        </>
    );
}

export default GuideVideosPage;
