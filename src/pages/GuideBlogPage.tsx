import { useState, type CSSProperties } from 'react';
import { useGuideMedia } from '../hooks/useGuideMedia';
import { SEO } from '../components/seo/SEO';
import { GUIDE_BLOG_SEO } from '../constants/publicPageSeo';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { useSpotImages } from '../hooks/useSpotImages';
import { DesktopLayout } from '../components/layout-desktop/DesktopLayout';
import { MobileShell } from '../components/mobile/MobileShell';
import { isUsableImage } from '../components/desktop-primitives/mwTokens';
import { SD, SD_CONTAINER, SIcon } from '../components/site-seed/seed';
import { BLOG_TABS, NAVER_BLOG_URL, blogPhotos, type BlogKind } from '../components/guide/guideMedia';
import { BLOG_TILE_BG, GUIDE_CTA_BG, GUIDE_MINT, GUIDE_MINT_TEXT, chipStyle } from '../components/guide/guideShared';
import { GuideCrumb } from '../components/guide/GuideCrumb';

const COVER: CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
const SERIES: { kind: BlogKind; name: string; desc: string }[] = [
    { kind: '홉스골', name: '홉스골투어', desc: '미니사막부터 홉스골호수까지' },
    { kind: '단기선교', name: '몽골단기선교', desc: '항공부터 사역, 숙소와 식사까지' },
    { kind: '울란바토르·테를지', name: '울란바토르·테를지 자유여행', desc: '코스, 맛집, 호텔 추천' },
];

/**
 * 블로그 여행기(Claude Design ‘블로그 여행기 (PC)·(모바일)’, 2026-12-01) — `/travel-guide/blog`.
 * 사진 첫 화면 → 시리즈로 읽기(누르면 그 분류로 거름) → 전체 글(분류 칩) → 블로그 이웃 추가 띠.
 * 글 목록은 guideMedia.ts, 칸 배경은 글자 없는 여행지 사진(blogPhotos).
 */
export function GuideBlogPage() {
    const { blogs: BLOG_POSTS } = useGuideMedia();

    const isDesktop = useIsDesktop();
    const { pick } = useSpotImages();
    const [tab, setTab] = useState<string>('전체');
    const photos = blogPhotos(pick, BLOG_POSTS);
    const photoOf = (i: number) => photos[i] || '';
    const heroRaw = pick(['은하수']);
    const hero = isUsableImage(heroRaw) ? heroRaw : '';
    const posts = BLOG_POSTS.map((p, i) => ({ ...p, photo: photoOf(i) })).filter((p) => tab === '전체' || p.kind === tab);
    const toAll = () => document.getElementById('b-all')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const tile = (p: (typeof posts)[number], small: boolean) => (
        <a key={`${p.href}-${p.title}`} href={p.href} target="_blank" rel="noopener noreferrer" aria-label={`${p.series} ${p.title}`}
            style={{ position: 'relative', display: 'block', aspectRatio: '1 / 1', borderRadius: small ? 14 : 16, overflow: 'hidden', background: BLOG_TILE_BG, textDecoration: 'none', color: SD.white }}>
            {isUsableImage(p.photo) && <img src={p.photo} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, ...COVER }} />}
            <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(15,17,20,0.25) 0%, rgba(15,17,20,0.05) 35%, rgba(15,17,20,0.8) 100%)' }} />
            <span style={{ position: 'absolute', top: small ? 10 : 14, left: small ? 10 : 14, height: small ? 22 : 24, padding: small ? '0 8px' : '0 10px', borderRadius: 9999, background: 'rgba(255,255,255,0.22)',
                fontSize: small ? 10 : 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', maxWidth: 'calc(100% - 20px)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.series}</span>
            <span style={{ position: 'absolute', left: small ? 10 : 14, right: small ? 10 : 14, bottom: small ? 12 : 16, fontSize: small ? 14 : 17, lineHeight: 1.4, fontWeight: 700, wordBreak: 'keep-all',
                display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', textShadow: '0 1px 3px rgba(0,0,0,0.35)' }}>{p.title}</span>
        </a>
    );

    const seriesCard = (s: (typeof SERIES)[number]) => {
        const idx = BLOG_POSTS.map((p, i) => (p.kind === s.kind ? i : -1)).filter((i) => i >= 0);
        const imgs = [0, 1, 2].map((k) => photoOf(idx[k] ?? idx[0]));
        const on = tab === s.kind;
        return (
            <button key={s.kind} type="button" aria-pressed={on} onClick={() => { setTab(on ? '전체' : s.kind); if (!on) toAll(); }}
                style={{ flex: isDesktop ? undefined : '0 0 260px', padding: 0, border: `1px solid ${on ? SD.gray900 : SD.gray200}`, borderRadius: isDesktop ? 20 : 18, background: SD.white, color: SD.gray900,
                    fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <span style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gridTemplateRows: '1fr 1fr', gap: 3, height: isDesktop ? 180 : 140, width: '100%', background: BLOG_TILE_BG }}>
                    {imgs.map((src, k) => (
                        <span key={k} style={{ gridRow: k === 0 ? '1 / 3' : undefined, overflow: 'hidden', background: k ? SD.gray700 : 'transparent' }}>{isUsableImage(src) && <img src={src} alt="" loading="lazy" style={COVER} />}</span>
                    ))}
                </span>
                <span style={{ padding: isDesktop ? '20px 22px 22px' : '14px 16px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, width: '100%', boxSizing: 'border-box' }}>
                    <span style={{ display: 'flex', flexDirection: 'column', gap: isDesktop ? 6 : 4, minWidth: 0 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: GUIDE_MINT_TEXT }}>시리즈</span>
                        <strong style={{ fontSize: isDesktop ? 19 : 16, lineHeight: 1.35, fontWeight: 700 }}>{s.name}</strong>
                        <span style={{ fontSize: isDesktop ? 14 : 13, lineHeight: 1.5, color: SD.gray700 }}>{s.desc}</span>
                    </span>
                    <span style={{ flex: 'none', height: 32, padding: '0 12px', borderRadius: 9999, background: on ? '#E3F6F0' : SD.gray900, color: on ? SD.mint800 : SD.white, fontSize: 14, fontWeight: 700,
                        display: 'inline-flex', alignItems: 'center' }}>{idx.length}편</span>
                </span>
            </button>
        );
    };

    const chips = (
        <div role="tablist" aria-label="블로그 분류" style={isDesktop ? { display: 'flex', gap: 8, flexWrap: 'wrap' } : { display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', margin: '0 -20px', padding: '0 20px' }}>
            {BLOG_TABS.map((k) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={chipStyle(tab === k, isDesktop ? 38 : 36)}>{k}</button>)}
        </div>
    );

    const follow = (
        <a href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer"
            style={{ marginTop: isDesktop ? 56 : 32, minHeight: isDesktop ? 190 : undefined, padding: isDesktop ? '32px 48px' : 20, borderRadius: isDesktop ? 24 : 20, background: GUIDE_CTA_BG,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, textDecoration: 'none', color: SD.gray900, boxSizing: 'border-box' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: isDesktop ? 12 : 8 }}>
                <span style={{ fontSize: isDesktop ? 24 : 16, lineHeight: 1.45, fontWeight: 700, letterSpacing: '-0.3px' }}>{isDesktop ? <>새 여행기가 올라오면 가장 먼저<br />블로그 이웃 추가하고 받아 보세요</> : <>새 여행기가 올라오면<br />가장 먼저 받아 보세요</>}</span>
                {isDesktop && <span style={{ fontSize: 14, color: SD.gray600 }}>#홉스골 #단기선교 #자유여행 #여행 팁</span>}
                <span style={{ alignSelf: 'flex-start', marginTop: 4, fontSize: isDesktop ? 14 : 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>블로그 이웃 추가하기<SIcon name="arrowRight" size={16} stroke={2} /></span>
            </span>
            <span aria-hidden="true" style={{ position: 'relative', flex: 'none', width: isDesktop ? 230 : 104, height: isDesktop ? 150 : 84 }}>
                <span style={{ position: 'absolute', left: 0, top: 0, width: isDesktop ? 150 : 80, height: isDesktop ? 150 : 80, borderRadius: 9999, overflow: 'hidden', border: `${isDesktop ? 4 : 3}px solid ${SD.white}`, boxSizing: 'border-box', background: BLOG_TILE_BG }}>
                    {hero && <img src={hero} alt="" style={COVER} />}
                </span>
                <span style={{ position: 'absolute', left: isDesktop ? 122 : 58, top: isDesktop ? 58 : 34, width: isDesktop ? 88 : 48, height: isDesktop ? 88 : 48, borderRadius: 9999, background: GUIDE_MINT, border: `${isDesktop ? 4 : 3}px solid ${SD.white}`,
                    boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', color: SD.white }}><SIcon name="bell" size={isDesktop ? 36 : 22} stroke={1.6} /></span>
            </span>
        </a>
    );

    const seo = <SEO title={GUIDE_BLOG_SEO.title} description={GUIDE_BLOG_SEO.description} canonical={GUIDE_BLOG_SEO.path} />;
    const heroBlock = (
        <>
            {hero && <img src={hero} alt="" style={{ position: 'absolute', inset: 0, ...COVER }} />}
            <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: isDesktop ? 'linear-gradient(90deg, rgba(10,12,15,0.82) 0%, rgba(10,12,15,0.55) 50%, rgba(10,12,15,0.15) 100%)' : 'linear-gradient(180deg, rgba(10,12,15,0.2) 0%, rgba(10,12,15,0.85) 100%)' }} />
        </>
    );
    const blogLink = (style: CSSProperties) => (
        <a href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer" style={{ background: SD.white, color: SD.gray900, fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', ...style }}>
            네이버 블로그에서 보기<SIcon name="arrowRight" size={16} stroke={2} />
        </a>
    );

    if (isDesktop) {
        return (
            <>
                {seo}
                <DesktopLayout>
                    <div style={{ background: SD.white, color: SD.gray900 }}>
                        <section aria-labelledby="b-title" style={{ ...SD_CONTAINER, paddingTop: 20 }}>
                            <GuideCrumb here="블로그 여행기" />
                            <div style={{ marginTop: 24, position: 'relative', borderRadius: 28, overflow: 'hidden', minHeight: 320, display: 'flex', alignItems: 'flex-end', background: SD.gray900 }}>
                                {heroBlock}
                                <div style={{ position: 'relative', width: '100%', padding: 44, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24, color: SD.white }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 560 }}>
                                        <span style={{ alignSelf: 'flex-start', height: 28, padding: '0 12px', borderRadius: 9999, background: 'rgba(255,255,255,0.18)', fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>NAVER BLOG</span>
                                        <h1 id="b-title" style={{ margin: 0, fontSize: 40, lineHeight: 1.3, fontWeight: 700, letterSpacing: '-0.6px' }}>몽골리아 은하수<br />블로그 여행기</h1>
                                        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: 'rgba(255,255,255,0.85)' }}>현지 여행사가 직접 다녀온 투어 후기와 여행 팁, 몽골 단기선교 이야기를 모았어요.</p>
                                    </div>
                                    {blogLink({ flex: 'none', height: 52, padding: '0 24px', borderRadius: 9999 })}
                                </div>
                            </div>
                        </section>
                        <section aria-labelledby="b-series" style={{ ...SD_CONTAINER, paddingTop: 80 }}>
                            <h2 id="b-series" style={{ margin: '0 0 24px', fontSize: 26, fontWeight: 700 }}>시리즈로 읽기</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>{SERIES.map(seriesCard)}</div>
                        </section>
                        <section aria-labelledby="b-all" style={{ ...SD_CONTAINER, paddingTop: 80, paddingBottom: 104 }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 24 }}>
                                <h2 id="b-all" style={{ margin: 0, fontSize: 26, fontWeight: 700, scrollMarginTop: 120 }}>전체 글 <span style={{ fontSize: 18, fontWeight: 500, color: SD.gray500 }}>{posts.length}</span></h2>
                                {chips}
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 16 }}>{posts.map((p) => tile(p, false))}</div>
                            {follow}
                        </section>
                    </div>
                </DesktopLayout>
            </>
        );
    }

    return (
        <>
            {seo}
            <MobileShell title="블로그 여행기">
                <div style={{ background: SD.white, color: SD.gray900 }}>
                    <section aria-labelledby="b-title" style={{ position: 'relative', minHeight: 340, display: 'flex', alignItems: 'flex-end', background: SD.gray900 }}>
                        {heroBlock}
                        <div style={{ position: 'relative', width: '100%', padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 10, color: SD.white, boxSizing: 'border-box' }}>
                            <span style={{ alignSelf: 'flex-start', height: 24, padding: '0 10px', borderRadius: 9999, background: 'rgba(255,255,255,0.18)', fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>NAVER BLOG</span>
                            <h1 id="b-title" style={{ margin: 0, fontSize: 28, lineHeight: 1.3, fontWeight: 700 }}>몽골리아 은하수<br />블로그 여행기</h1>
                            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'rgba(255,255,255,0.85)' }}>투어 후기와 여행 팁, 단기선교 이야기를 모았어요.</p>
                            {blogLink({ marginTop: 6, height: 48, borderRadius: 12 })}
                        </div>
                    </section>
                    <section aria-labelledby="b-series" style={{ padding: '48px 20px 0' }}>
                        <h2 id="b-series" style={{ margin: '0 0 16px', fontSize: 22, fontWeight: 700, letterSpacing: '-0.3px' }}>시리즈로 읽기</h2>
                        <div style={{ margin: '0 -20px', padding: '0 20px', display: 'flex', gap: 12, overflowX: 'auto', scrollbarWidth: 'none' }}>{SERIES.map(seriesCard)}</div>
                    </section>
                    <section aria-labelledby="b-all" style={{ padding: '48px 20px 40px' }}>
                        <h2 id="b-all" style={{ margin: '0 0 16px', fontSize: 22, fontWeight: 700, letterSpacing: '-0.3px', scrollMarginTop: 120 }}>전체 글 <span style={{ fontSize: 16, fontWeight: 500, color: SD.gray500 }}>{posts.length}</span></h2>
                        {chips}
                        <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>{posts.map((p) => tile(p, true))}</div>
                        {follow}
                    </section>
                </div>
            </MobileShell>
        </>
    );
}

export default GuideBlogPage;
