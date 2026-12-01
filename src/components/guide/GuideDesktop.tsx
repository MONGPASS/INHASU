import { useState, type CSSProperties, type FormEvent } from 'react';
import { useGuideMedia } from '../../hooks/useGuideMedia';
import { useNavigate } from 'react-router-dom';
import { useSpotImages } from '../../hooks/useSpotImages';
import { useHomeSettings } from '../../hooks/useHomeSettings';
import { BenefitBandDesktop } from '../home-desktop/BenefitBand.desktop';
import { isUsableImage } from '../desktop-primitives/mwTokens';
import { SD, SD_CONTAINER, SIcon } from '../site-seed/seed';
import { ReviewCardsDesktop } from '../home-desktop/ReviewCards.desktop';
import { useHomeReviews } from '../home-desktop/homeDesktopData';
import { BLOG_TABS, GUIDE_TOPICS, NAVER_BLOG_URL, SHORT_TABS, VIDEO_TABS, YOUTUBE_CHANNEL_URL, shortLink, shortThumb, videoLink, videoThumb, type ShortKind, type VideoKind } from './guideMedia';
import { BLOG_TILE_BG, GUIDE_HERO_IMAGES, blogPhotos, GUIDE_MINT, GUIDE_MINT_TEXT, articleView, chipStyle, useGuideList, type GuideArticle } from './guideShared';
import { PlayBadge } from './GuideParts';
import { MilkyCalendarSection } from './MilkyCalendarSection';
import { GuideSearchResults } from './GuideSearchResults';

interface Props {
    magazines: GuideArticle[];
    categories: string[];
}

const SECTION: CSSProperties = { ...SD_CONTAINER, paddingTop: 104 };
const H2: CSSProperties = { margin: 0, fontSize: 30, fontWeight: 700, letterSpacing: '-0.4px', color: SD.gray900 };
const SUB: CSSProperties = { margin: '6px 0 0', fontSize: 15, color: SD.gray600 };
const PILL_LINK: CSSProperties = { flex: 'none', height: 40, padding: '0 16px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 14,
    fontWeight: 700, color: SD.gray900, display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', cursor: 'pointer' };
const HEAD: CSSProperties = { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 24 };
const COVER: CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };

/** 유튜브 쇼츠 세로 썸네일이 없으면 보통 썸네일로 바꾼다 */
const fallbackThumb = (id: string) => (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.dataset.fallback) { img.dataset.fallback = '1'; img.src = videoThumb(id); }
};

/**
 * PC 여행 가이드(Claude Design ‘여행 가이드 (PC)’, 2026-12-01).
 * 첫 화면(제목·검색·많이 찾는 주제·사진 네 장) → 최신 가이드(분류 탭 · 큰 글 1 + 작은 글 3) → 네이버 블로그 → 유튜브 영상·쇼츠
 * → 실시간 은하수 달력 → 여행 후기 → 맞춤 견적 띠. 가이드 글은 관리자 매거진, 블로그·영상은 guideMedia.ts, 후기는 실제 후기다.
 */
export function GuideDesktop({ magazines, categories }: Props) {
    const { blogs: BLOG_POSTS, shorts: SHORTS, videos: VIDEOS } = useGuideMedia();

    const navigate = useNavigate();
    const { pick } = useSpotImages();
    const { reviews } = useHomeReviews();
    const { settings } = useHomeSettings();
    const list = useGuideList(magazines, categories);
    const [blogTab, setBlogTab] = useState<string>('전체');
    const [videoTab, setVideoTab] = useState<VideoKind>(VIDEO_TABS[0]);
    const [shortTab, setShortTab] = useState<ShortKind>(SHORT_TABS[0]);
    const [text, setText] = useState('');

    const open = (id: string) => navigate(`/travel-guide/${id}`);
    // 검색어(검색 단추·Enter·주제를 누를 때 정한다). 결과는 첫 화면 바로 아래에 가이드·블로그·영상을 함께 보여 준다
    const [searched, setSearched] = useState('');
    const search = (q: string) => {
        const v = q.trim();
        setText(v);
        setSearched(v);
        // 위에 붙는 메뉴에 가리지 않게 결과 상자 위로 여유를 두고 내려간다
        if (v) window.setTimeout(() => {
            const box = document.getElementById('g-search-box');
            if (box) window.scrollTo({ top: box.getBoundingClientRect().top + window.scrollY - 140, behavior: 'smooth' });
        }, 50);
    };
    const clearSearch = () => { setText(''); setSearched(''); };
    const submit = (e: FormEvent) => { e.preventDefault(); search(text.trim()); };

    // 첫 화면 사진 네 장(오너가 고른 사진, public/img/guide)
    const heroImages = GUIDE_HERO_IMAGES;

    const blogPhotoList = blogPhotos(pick, BLOG_POSTS);
    const blogAll = BLOG_POSTS.filter((b) => blogTab === '전체' || b.kind === blogTab);
    const blogShown = blogAll.slice(0, 12);
    const shorts = SHORTS[shortTab];
    const shortShown = shorts.slice(0, 4);

    const articleLink = (m: GuideArticle, style: CSSProperties, children: React.ReactNode) => (
        <a href={`/travel-guide/${m.id}`} onClick={(e) => { e.preventDefault(); open(m.id); }} style={style}>{children}</a>
    );
    const sideRow = (m: GuideArticle) => {
        const v = articleView(m);
        return (
            <li key={m.id}>
                {articleLink(m, { display: 'flex', gap: 18, alignItems: 'center', textDecoration: 'none', color: SD.gray900 }, <>
                    <span style={{ flex: 'none', width: 148, height: 112, borderRadius: 16, overflow: 'hidden', background: SD.gray100 }}>
                        {isUsableImage(m.image) && <img src={m.image} alt={v.title} loading="lazy" style={COVER} />}
                    </span>
                    <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: SD.gray600 }}>{v.cat}</span>
                        <span style={{ fontSize: 16, lineHeight: 1.45, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                        {v.sub && <span style={{ fontSize: 13, lineHeight: 1.5, color: SD.gray600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.sub}</span>}
                    </span>
                </>)}
            </li>
        );
    };

    return (
        <div style={{ background: SD.white, color: SD.gray900 }}>
            {/* 첫 화면 */}
            <section aria-labelledby="g-title" style={{ ...SD_CONTAINER, paddingTop: 20 }}>
                <nav aria-label="현재 위치" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: SD.gray600 }}>
                    <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} style={{ color: SD.gray600, textDecoration: 'none' }}>홈</a>
                    <span aria-hidden="true">›</span>
                    <span style={{ color: SD.gray900, fontWeight: 700 }}>여행 가이드</span>
                </nav>
                <div style={{ marginTop: 24, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '40px 56px' }}>
                    <div style={{ flex: '1 1 420px', minWidth: 0 }}>
                        <h1 id="g-title" style={{ margin: '0 0 20px', fontSize: 52, lineHeight: 1.22, fontWeight: 700, letterSpacing: '-1px' }}>
                            아직 모르는<br /><span style={{ color: GUIDE_MINT_TEXT }}>몽골</span>을 만나는<br />가장 쉬운 방법
                        </h1>
                        <p style={{ margin: '0 0 28px', maxWidth: 440, fontSize: 16, lineHeight: 1.75, color: SD.gray600 }}>
                            대자연과 유목 문화, 계절별 준비물과 날씨까지. 여행 전에 알아 두면 좋은 정보를 현지 여행사가 직접 정리했어요.
                        </p>
                        <form role="search" onSubmit={submit}>
                            <label style={{ maxWidth: 440, height: 56, padding: '0 6px 0 20px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, display: 'flex', alignItems: 'center',
                                gap: 10, color: SD.gray500, boxSizing: 'border-box' }}>
                                <SIcon name="search" size={20} />
                                <input type="search" value={text} onChange={(e) => { setText(e.target.value); if (!e.target.value) setSearched(''); }} aria-label="여행 정보 검색" placeholder="궁금한 여행 정보를 검색해 보세요"
                                    style={{ flex: '1 1 auto', minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'inherit', fontSize: 15, color: SD.gray900 }} />
                                <button type="submit" style={{ flex: 'none', height: 44, padding: '0 20px', border: 'none', borderRadius: 9999, background: GUIDE_MINT, color: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>검색</button>
                            </label>
                        </form>
                        <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: '6px 14px', flexWrap: 'wrap', fontSize: 14 }}>
                            <span style={{ fontWeight: 700 }}>많이 찾는 주제</span>
                            {GUIDE_TOPICS.slice(0, 4).map((t) => (
                                <button key={t.label} type="button" onClick={() => search(t.q)} aria-pressed={searched === t.q}
                                    style={{ border: 'none', background: 'none', padding: '6px 0', fontFamily: 'inherit', fontSize: 14, cursor: 'pointer', color: searched === t.q ? GUIDE_MINT_TEXT : SD.gray600, fontWeight: searched === t.q ? 700 : 400 }}>
                                    #{t.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div aria-hidden="true" style={{ flex: '1 1 440px', minWidth: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '140px 140px 140px', gap: 14 }}>
                        {[{ col: 1, row: '1 / 3', top: 36 }, { col: 2, row: '1 / 2', top: 0 }, { col: 2, row: '2 / 4', top: 0 }, { col: 1, row: '3 / 4', top: 36 }].map((p, i) => (
                            <span key={i} style={{ gridColumn: p.col, gridRow: p.row, marginTop: p.top, borderRadius: 20, overflow: 'hidden', background: SD.gray100 }}>
                                {isUsableImage(heroImages[i]) && <img src={heroImages[i]} alt="" style={COVER} />}
                            </span>
                        ))}
                    </div>
                </div>
            </section>

            {searched && (
                <GuideSearchResults query={searched} articles={magazines} blogPhotoList={blogPhotoList} onClear={clearSearch} onSearch={search} />
            )}

            {/* 최신 가이드 */}
            <section aria-labelledby="g-list" style={SECTION}>
                <div style={HEAD}>
                    <h2 id="g-list" style={{ ...H2, scrollMarginTop: 120 }}>{list.query ? `‘${list.query}’ 가이드` : '최신 가이드'}</h2>
                    <a href="/travel-guide/all" onClick={(e) => { e.preventDefault(); navigate('/travel-guide/all'); }} style={PILL_LINK}>가이드 모두 보기<SIcon name="arrowRight" size={16} stroke={2} /></a>
                </div>
                <div role="tablist" aria-label="가이드 분류" style={{ display: 'flex', gap: 28, overflowX: 'auto', borderBottom: `1px solid ${SD.gray200}`, marginBottom: 32, scrollbarWidth: 'none' }}>
                    {list.tabs.map((t) => {
                        const on = t.label === list.cat;
                        return (
                            <button key={t.label} type="button" role="tab" aria-selected={on} onClick={() => list.setCat(t.label)}
                                style={{ flex: 'none', height: 48, padding: 0, border: 'none', borderBottom: `2px solid ${on ? GUIDE_MINT : 'transparent'}`, marginBottom: -1, background: 'transparent',
                                    fontFamily: 'inherit', fontSize: 15, fontWeight: on ? 700 : 500, color: on ? SD.gray900 : (t.count ? SD.gray600 : SD.gray400), cursor: 'pointer', whiteSpace: 'nowrap' }}>
                                {t.label}<span style={{ marginLeft: 5, fontSize: 13, fontWeight: 500, color: on ? GUIDE_MINT_TEXT : SD.gray400 }}>{t.count}</span>
                            </button>
                        );
                    })}
                </div>
                {list.feature ? (
                    <>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '32px 40px', alignItems: 'flex-start' }}>
                            {(() => {
                                const v = articleView(list.feature);
                                return articleLink(list.feature, { flex: '1 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14, textDecoration: 'none', color: SD.gray900 }, <>
                                    <span style={{ display: 'block', aspectRatio: '16 / 10', borderRadius: 20, overflow: 'hidden', background: SD.gray100 }}>
                                        {isUsableImage(list.feature.image) && <img src={list.feature.image} alt={v.title} style={COVER} />}
                                    </span>
                                    <span style={{ marginTop: 6, fontSize: 13, fontWeight: 700, color: GUIDE_MINT_TEXT }}>{v.cat}</span>
                                    <span style={{ fontSize: 26, lineHeight: 1.35, fontWeight: 700, letterSpacing: '-0.3px' }}>{v.title}</span>
                                    {v.sub && <span style={{ fontSize: 16, lineHeight: 1.6, color: SD.gray600 }}>{v.sub}</span>}
                                </>);
                            })()}
                            {list.side.length > 0 && (
                                <ul style={{ flex: '1 1 360px', minWidth: 0, margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 20 }}>
                                    {list.side.map(sideRow)}
                                </ul>
                            )}
                        </div>
                    </>
                ) : (
                    <div style={{ padding: '56px 20px', borderRadius: 20, background: SD.gray50, textAlign: 'center' }}>
                        <p style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>{list.query ? `‘${list.query}’ 가이드를 찾지 못했어요` : `‘${list.cat}’ 가이드를 준비하고 있어요`}</p>
                        <p style={{ margin: '0 0 18px', fontSize: 14, color: SD.gray600 }}>곧 새 글이 올라와요. 그동안 다른 가이드를 읽어 보세요.</p>
                        <button type="button" onClick={() => { list.reset(); setText(''); }} style={{ ...PILL_LINK, height: 44, padding: '0 18px' }}>전체 가이드 보기</button>
                    </div>
                )}
            </section>

            {/* 네이버 블로그 */}
            <section aria-labelledby="g-blog" style={SECTION}>
                <div style={HEAD}>
                    <div><h2 id="g-blog" style={H2}>은하수 NAVER 블로그</h2><p style={SUB}>몽골리아 은하수 네이버 블로그에 올라온 생생한 여행 이야기예요.</p></div>
                    <a href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer" style={PILL_LINK}>네이버 블로그 바로가기<SIcon name="arrowRight" size={16} stroke={2} /></a>
                </div>
                <div role="tablist" aria-label="블로그 분류" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
                    {BLOG_TABS.map((k) => (
                        <button key={k} type="button" role="tab" aria-selected={blogTab === k} onClick={() => setBlogTab(k)} style={chipStyle(blogTab === k)}>{k}</button>
                    ))}
                </div>
                {/* 배경은 글자 없는 여행지 사진(블로그 썸네일은 제목 글자가 박혀 있어 쓰지 않는다), 이름은 사진 아래쪽 */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
                    {blogShown.map((b) => {
                        const photo = blogPhotoList[BLOG_POSTS.indexOf(b)];
                        return (
                            <a key={`${b.href}-${b.title}`} href={b.href} target="_blank" rel="noopener noreferrer" aria-label={`${b.series} ${b.title}`}
                                style={{ position: 'relative', display: 'block', aspectRatio: '1 / 1', borderRadius: 14, overflow: 'hidden', background: BLOG_TILE_BG, textDecoration: 'none', color: SD.white }}>
                                {isUsableImage(photo) && <img src={photo} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, ...COVER }} />}
                                <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(15,17,20,0.25) 0%, rgba(15,17,20,0.05) 35%, rgba(15,17,20,0.8) 100%)' }} />
                                <span style={{ position: 'absolute', top: 14, left: 14, height: 24, padding: '0 10px', borderRadius: 9999, background: 'rgba(255,255,255,0.22)', fontSize: 11, fontWeight: 700,
                                    display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', maxWidth: 'calc(100% - 28px)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.series}</span>
                                <span style={{ position: 'absolute', left: 14, right: 14, bottom: 16, fontSize: 17, lineHeight: 1.4, fontWeight: 700, wordBreak: 'keep-all', display: '-webkit-box', WebkitLineClamp: 3,
                                    WebkitBoxOrient: 'vertical', overflow: 'hidden', textShadow: '0 1px 3px rgba(0,0,0,0.35)' }}>{b.title}</span>
                            </a>
                        );
                    })}
                </div>
                <div style={{ marginTop: 32, display: 'flex', justifyContent: 'center' }}>
                    <a href="/travel-guide/blog" onClick={(e) => { e.preventDefault(); navigate('/travel-guide/blog'); }} style={{ ...PILL_LINK, height: 48, padding: '0 28px' }}>블로그 여행기 모두 보기<SIcon name="arrowRight" size={16} stroke={2} /></a>
                </div>
            </section>

            {/* 유튜브 */}
            <section aria-labelledby="g-video" style={SECTION}>
                <div style={HEAD}>
                    <div><h2 id="g-video" style={H2}>영상으로 보는 몽골</h2><p style={SUB}>가이드가 직접 찍은 몽골리아 은하수 유튜브 영상이에요.</p></div>
                    <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <a href="/travel-guide/videos" onClick={(e) => { e.preventDefault(); navigate('/travel-guide/videos'); }} style={PILL_LINK}>영상 모두 보기<SIcon name="arrowRight" size={16} stroke={2} /></a>
                        <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" style={PILL_LINK}><SIcon name="youtube" size={18} />유튜브 채널 바로가기</a>
                    </span>
                </div>
                <div role="tablist" aria-label="영상 분류" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
                    {VIDEO_TABS.map((k) => <button key={k} type="button" role="tab" aria-selected={videoTab === k} onClick={() => setVideoTab(k)} style={chipStyle(videoTab === k)}>{k}</button>)}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '32px 24px' }}>
                    {VIDEOS[videoTab].map((v) => (
                        <a key={v.id} href={videoLink(v.id)} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', flexDirection: 'column', gap: 12, textDecoration: 'none', color: SD.gray900 }}>
                            <span style={{ position: 'relative', display: 'block', aspectRatio: '16 / 9', borderRadius: 16, overflow: 'hidden', background: SD.gray800 }}>
                                <img src={videoThumb(v.id)} alt="" loading="lazy" style={COVER} />
                                <span style={{ position: 'absolute', top: 12, left: 12, height: 24, padding: '0 10px', borderRadius: 9999, background: 'rgba(15,17,20,0.72)', color: SD.white, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>{v.badge}</span>
                                <PlayBadge size={56} />
                            </span>
                            <span style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '0 2px' }}>
                                <span style={{ fontSize: 17, lineHeight: 1.45, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                                <span style={{ fontSize: 13, color: SD.gray600 }}>몽골리아 은하수 · YouTube</span>
                            </span>
                        </a>
                    ))}
                </div>
                <div style={{ marginTop: 64, marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>짧게 보는 쇼츠</h3>
                    <div role="tablist" aria-label="쇼츠 분류" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {SHORT_TABS.map((k) => <button key={k} type="button" role="tab" aria-selected={shortTab === k} onClick={() => setShortTab(k)} style={chipStyle(shortTab === k)}>{k}</button>)}
                    </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '24px 16px' }}>
                    {shortShown.map((v) => (
                        <a key={v.id} href={shortLink(v.id)} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', flexDirection: 'column', gap: 10, textDecoration: 'none', color: SD.gray900 }}>
                            <span style={{ position: 'relative', display: 'block', aspectRatio: '9 / 16', borderRadius: 16, overflow: 'hidden', background: SD.gray800 }}>
                                <img src={shortThumb(v.id)} onError={fallbackThumb(v.id)} alt="" loading="lazy" style={COVER} />
                                <span style={{ position: 'absolute', top: 12, left: 12, height: 24, padding: '0 10px', borderRadius: 9999, background: 'rgba(15,17,20,0.72)', color: SD.white, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>Shorts</span>
                                <PlayBadge size={48} />
                            </span>
                            <span style={{ fontSize: 15, lineHeight: 1.45, fontWeight: 700, padding: '0 2px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                        </a>
                    ))}
                </div>
                {shorts.length > 4 && (
                    <div style={{ marginTop: 28, display: 'flex', justifyContent: 'center' }}>
                        <a href="/travel-guide/videos" onClick={(e) => { e.preventDefault(); navigate('/travel-guide/videos'); }} style={{ ...PILL_LINK, height: 48, padding: '0 28px' }}>쇼츠 모두 보기<SIcon name="arrowRight" size={16} stroke={2} /></a>
                    </div>
                )}
            </section>

            {/* 실시간 은하수 달력 */}
            <MilkyCalendarSection />

            {/* 여행 후기(홈과 같은 실제 후기) */}
            {reviews.length > 0 ? <ReviewCardsDesktop reviews={reviews} products={[]} /> : <div aria-hidden="true" style={{ height: 104 }} />}

            {/* 홈과 같은 혜택 배너(관리자 ‘홈 화면 관리 → 혜택 배너’) */}
            {settings.bands.length > 0 && <BenefitBandDesktop bands={settings.bands} />}
        </div>
    );
}

