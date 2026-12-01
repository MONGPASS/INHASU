import { useState, type CSSProperties, type FormEvent } from 'react';
import { useGuideMedia } from '../../hooks/useGuideMedia';
import { useNavigate } from 'react-router-dom';
import { useSpotImages } from '../../hooks/useSpotImages';
import { useHomeSettings } from '../../hooks/useHomeSettings';
import { BenefitBandMobile } from '../home-mobile/BenefitBand.mobile';
import { isUsableImage } from '../desktop-primitives/mwTokens';
import { SD, SIcon } from '../site-seed/seed';
import { ReviewCardsMobile } from '../home-mobile/ReviewCards.mobile';
import { useHomeReviews } from '../home-desktop/homeDesktopData';
import { BLOG_TABS, GUIDE_TOPICS, SHORT_TABS, VIDEO_TABS, shortLink, shortThumb, videoLink, videoThumb, type ShortKind, type VideoKind } from './guideMedia';
import { BLOG_TILE_BG, GUIDE_HERO_MOBILE, blogPhotos, GUIDE_MINT, GUIDE_MINT_TEXT, articleView, chipStyle, useGuideList, type GuideArticle } from './guideShared';
import { PlayBadge } from './GuideParts';
import { MilkyCalendarSection } from './MilkyCalendarSection';
import { GuideSearchResults } from './GuideSearchResults';

interface Props {
    magazines: GuideArticle[];
    categories: string[];
    loading?: boolean;
}

const SECTION: CSSProperties = { padding: '64px 20px 0' };
const H2: CSSProperties = { margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: '-0.3px', color: SD.gray900 };
const SUB: CSSProperties = { margin: '4px 0 0', fontSize: 14, lineHeight: 1.5, color: SD.gray600 };
const HEAD: CSSProperties = { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 16 };
const MORE: CSSProperties = { flex: 'none', fontSize: 14, fontWeight: 700, color: SD.gray900, display: 'inline-flex', alignItems: 'center', gap: 2, textDecoration: 'none', minHeight: 44,
    border: 'none', background: 'none', padding: 0, fontFamily: 'inherit', cursor: 'pointer' };
/** 옆으로 넘기는 줄(화면 끝까지) */
const HSCROLL: CSSProperties = { margin: '0 -20px', padding: '0 20px', display: 'flex', overflowX: 'auto', scrollbarWidth: 'none', scrollPadding: '0 20px' };
const COVER: CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
const WIDE_BUTTON: CSSProperties = { width: '100%', height: 48, borderRadius: 12, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray900, cursor: 'pointer' };

const fallbackThumb = (id: string) => (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.dataset.fallback) { img.dataset.fallback = '1'; img.src = videoThumb(id); }
};

/**
 * 모바일 여행 가이드(Claude Design ‘여행 가이드 (모바일)’, 2026-12-01). PC와 같은 자료·순서를 한 줄로 쌓는다.
 * 사진 첫 화면 + 떠 있는 검색 + 주제 동그라미 → 최신 가이드 → 블로그 여행기(3열) → 영상·쇼츠(옆으로 넘김) → 은하수 달력 → 후기 → 맞춤 견적 띠.
 */
export function GuideMobile({ magazines, categories, loading }: Props) {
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

    const hero = GUIDE_HERO_MOBILE;
    const blogPhotoList = blogPhotos(pick, BLOG_POSTS);
    const blogAll = BLOG_POSTS.filter((b) => blogTab === '전체' || b.kind === blogTab);
    const blogShown = blogAll.slice(0, 9);

    const articleLink = (m: GuideArticle, style: CSSProperties, children: React.ReactNode) => (
        <a href={`/travel-guide/${m.id}`} onClick={(e) => { e.preventDefault(); open(m.id); }} style={style}>{children}</a>
    );
    const row = (m: GuideArticle) => {
        const v = articleView(m);
        return (
            <li key={m.id}>
                {articleLink(m, { display: 'flex', gap: 14, alignItems: 'center', textDecoration: 'none', color: SD.gray900 }, <>
                    <span style={{ flex: 'none', width: 104, height: 78, borderRadius: 12, overflow: 'hidden', background: SD.gray100 }}>
                        {isUsableImage(m.image) && <img src={m.image} alt={v.title} loading="lazy" style={COVER} />}
                    </span>
                    <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: SD.gray600 }}>{v.cat}</span>
                        <span style={{ fontSize: 15, lineHeight: 1.4, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                    </span>
                </>)}
            </li>
        );
    };

    return (
        <div style={{ background: SD.white, color: SD.gray900, paddingBottom: 0 }}>
            {/* 첫 화면 */}
            <section aria-labelledby="g-title" style={{ padding: '12px 16px 0' }}>
                <div style={{ position: 'relative', height: 300, borderRadius: 22, overflow: 'hidden', background: SD.gray900 }}>
                    {isUsableImage(hero) && <img src={hero} alt="" style={{ position: 'absolute', inset: 0, ...COVER }} />}
                    <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,15,0.1) 0%, rgba(10,12,15,0.25) 45%, rgba(10,12,15,0.8) 100%)' }} />
                    <div style={{ position: 'absolute', left: 20, right: 20, bottom: 44, color: SD.white, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <span style={{ alignSelf: 'flex-start', height: 24, padding: '0 10px', borderRadius: 9999, background: 'rgba(255,255,255,0.2)', fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>몽골 여행 가이드</span>
                        <h1 id="g-title" style={{ margin: 0, fontSize: 26, lineHeight: 1.3, fontWeight: 700, letterSpacing: '-0.5px' }}>아직 모르는 몽골을<br />만나는 가장 쉬운 방법</h1>
                    </div>
                </div>
                <form role="search" onSubmit={submit}>
                    <label style={{ position: 'relative', margin: '-26px 12px 0', height: 52, padding: '0 6px 0 16px', borderRadius: 9999, background: SD.white, boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
                        display: 'flex', alignItems: 'center', gap: 8, color: SD.gray500, boxSizing: 'border-box' }}>
                        <SIcon name="search" size={20} />
                        <input type="search" value={text} onChange={(e) => { setText(e.target.value); if (!e.target.value) setSearched(''); }} aria-label="여행 정보 검색" placeholder="궁금한 여행 정보 검색"
                            style={{ flex: '1 1 auto', minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'inherit', fontSize: 16, color: SD.gray900 }} />
                        <button type="submit" style={{ flex: 'none', height: 40, padding: '0 16px', border: 'none', borderRadius: 9999, background: GUIDE_MINT, color: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700 }}>검색</button>
                    </label>
                </form>
                <nav aria-label="많이 찾는 주제" style={{ ...HSCROLL, margin: '20px -16px 0', padding: '0 16px', gap: 10 }}>
                    {GUIDE_TOPICS.map((t) => {
                        const src = t.image || pick(t.keys);
                        const on = searched === t.q;
                        return (
                            <button key={t.label} type="button" onClick={() => search(on ? '' : t.q)} aria-pressed={on}
                                style={{ flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, width: 64, border: 'none', background: 'none', padding: 0, fontFamily: 'inherit', color: SD.gray800, cursor: 'pointer' }}>
                                <span style={{ width: 56, height: 56, borderRadius: 9999, overflow: 'hidden', background: SD.gray100, border: `2px solid ${SD.white}`, boxShadow: `0 0 0 ${on ? 2 : 1}px ${on ? GUIDE_MINT : SD.gray200}` }}>
                                    {isUsableImage(src) && <img src={src} alt="" loading="lazy" style={COVER} />}
                                </span>
                                <span style={{ fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', color: on ? GUIDE_MINT_TEXT : SD.gray800 }}>{t.label}</span>
                            </button>
                        );
                    })}
                </nav>
            </section>

            {searched && (
                <GuideSearchResults query={searched} articles={magazines} blogPhotoList={blogPhotoList} onClear={clearSearch} onSearch={search} mobile />
            )}

            {/* 최신 가이드 */}
            <section aria-labelledby="g-list" style={{ ...SECTION, paddingTop: 44 }}>
                <div style={HEAD}>
                    <h2 id="g-list" style={{ ...H2, scrollMarginTop: 120 }}>{list.query ? `‘${list.query}’ 가이드` : '최신 가이드'}</h2>
                    <a href="/travel-guide/all" onClick={(e) => { e.preventDefault(); navigate('/travel-guide/all'); }} style={MORE}>모두 보기<SIcon name="chevronRight" size={18} stroke={2} /></a>
                </div>
                <div role="tablist" aria-label="가이드 분류" style={{ ...HSCROLL, gap: 22, borderBottom: `1px solid ${SD.gray200}` }}>
                    {list.tabs.map((t) => {
                        const on = t.label === list.cat;
                        return (
                            <button key={t.label} type="button" role="tab" aria-selected={on} onClick={() => list.setCat(t.label)}
                                style={{ flex: 'none', height: 46, padding: 0, border: 'none', borderBottom: `2px solid ${on ? GUIDE_MINT : 'transparent'}`, marginBottom: -1, background: 'transparent',
                                    fontFamily: 'inherit', fontSize: 15, fontWeight: on ? 700 : 500, color: on ? SD.gray900 : (t.count ? SD.gray600 : SD.gray400), cursor: 'pointer', whiteSpace: 'nowrap' }}>
                                {t.label}<span style={{ marginLeft: 4, fontSize: 12, fontWeight: 500, color: on ? GUIDE_MINT_TEXT : SD.gray400 }}>{t.count}</span>
                            </button>
                        );
                    })}
                </div>
                {loading && !magazines.length ? (
                    <div aria-busy="true" style={{ marginTop: 20, aspectRatio: '16 / 10', borderRadius: 16, background: SD.gray100 }} />
                ) : list.feature ? (
                    <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {(() => {
                            const v = articleView(list.feature);
                            return articleLink(list.feature, { display: 'flex', flexDirection: 'column', gap: 8, textDecoration: 'none', color: SD.gray900 }, <>
                                <span style={{ display: 'block', aspectRatio: '16 / 10', borderRadius: 16, overflow: 'hidden', background: SD.gray100, marginBottom: 4 }}>
                                    {isUsableImage(list.feature.image) && <img src={list.feature.image} alt={v.title} style={COVER} />}
                                </span>
                                <span style={{ fontSize: 12, fontWeight: 700, color: GUIDE_MINT_TEXT }}>{v.cat}</span>
                                <span style={{ fontSize: 20, lineHeight: 1.4, fontWeight: 700 }}>{v.title}</span>
                                {v.sub && <span style={{ fontSize: 14, lineHeight: 1.5, color: SD.gray600 }}>{v.sub}</span>}
                            </>);
                        })()}
                        {list.side.length > 0 && <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>{list.side.map(row)}</ul>}
                    </div>
                ) : (
                    <div style={{ marginTop: 20, padding: '40px 16px', borderRadius: 16, background: SD.gray50, textAlign: 'center' }}>
                        <p style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700 }}>{list.query ? `‘${list.query}’ 가이드를 찾지 못했어요` : `‘${list.cat}’ 가이드를 준비하고 있어요`}</p>
                        <button type="button" onClick={() => { list.reset(); setText(''); }}
                            style={{ height: 44, padding: '0 18px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray900 }}>전체 가이드 보기</button>
                    </div>
                )}
            </section>

            {/* 블로그 */}
            <section aria-labelledby="g-blog" style={SECTION}>
                <div style={HEAD}>
                    <div><h2 id="g-blog" style={H2}>블로그 여행기</h2><p style={SUB}>네이버 블로그에 올라온 생생한 여행 이야기</p></div>
                    <a href="/travel-guide/blog" onClick={(e) => { e.preventDefault(); navigate('/travel-guide/blog'); }} style={MORE}>모두 보기<SIcon name="chevronRight" size={18} stroke={2} /></a>
                </div>
                <div role="tablist" aria-label="블로그 분류" style={{ ...HSCROLL, gap: 8 }}>
                    {BLOG_TABS.map((k) => <button key={k} type="button" role="tab" aria-selected={blogTab === k} onClick={() => setBlogTab(k)} style={chipStyle(blogTab === k, 36)}>{k}</button>)}
                </div>
                {/* 배경은 글자 없는 여행지 사진(블로그 썸네일은 제목 글자가 박혀 있어 쓰지 않는다), 이름은 사진 아래쪽 */}
                <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {blogShown.map((b) => {
                        const photo = blogPhotoList[BLOG_POSTS.indexOf(b)];
                        return (
                            <a key={`${b.href}-${b.title}`} href={b.href} target="_blank" rel="noopener noreferrer" aria-label={`${b.series} ${b.title}`}
                                style={{ position: 'relative', display: 'block', aspectRatio: '1 / 1', borderRadius: 12, overflow: 'hidden', background: BLOG_TILE_BG, textDecoration: 'none', color: SD.white }}>
                                {isUsableImage(photo) && <img src={photo} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, ...COVER }} />}
                                <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(15,17,20,0.25) 0%, rgba(15,17,20,0.05) 35%, rgba(15,17,20,0.8) 100%)' }} />
                                <span style={{ position: 'absolute', top: 6, left: 6, height: 18, padding: '0 6px', borderRadius: 9999, background: 'rgba(255,255,255,0.22)', fontSize: 9, fontWeight: 700, lineHeight: '18px',
                                    whiteSpace: 'nowrap', maxWidth: 'calc(100% - 12px)', boxSizing: 'border-box', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.series}</span>
                                <span style={{ position: 'absolute', left: 8, right: 8, bottom: 8, fontSize: 12, lineHeight: 1.35, fontWeight: 700, wordBreak: 'keep-all', display: '-webkit-box', WebkitLineClamp: 3,
                                    WebkitBoxOrient: 'vertical', overflow: 'hidden', textShadow: '0 1px 3px rgba(0,0,0,0.35)' }}>{b.title}</span>
                            </a>
                        );
                    })}
                </div>
                <a href="/travel-guide/blog" onClick={(e) => { e.preventDefault(); navigate('/travel-guide/blog'); }} style={{ ...WIDE_BUTTON, marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', boxSizing: 'border-box' }}>블로그 여행기 모두 보기</a>
            </section>

            {/* 영상 */}
            <section aria-labelledby="g-video" style={SECTION}>
                <div style={HEAD}>
                    <div><h2 id="g-video" style={H2}>영상으로 보는 몽골</h2><p style={SUB}>가이드가 직접 찍은 유튜브 영상</p></div>
                    <a href="/travel-guide/videos" onClick={(e) => { e.preventDefault(); navigate('/travel-guide/videos'); }} style={MORE}>모두 보기<SIcon name="chevronRight" size={18} stroke={2} /></a>
                </div>
                <div role="tablist" aria-label="영상 분류" style={{ ...HSCROLL, gap: 8 }}>
                    {VIDEO_TABS.map((k) => <button key={k} type="button" role="tab" aria-selected={videoTab === k} onClick={() => setVideoTab(k)} style={chipStyle(videoTab === k, 36)}>{k}</button>)}
                </div>
                <div style={{ ...HSCROLL, marginTop: 16, gap: 12 }}>
                    {VIDEOS[videoTab].map((v) => (
                        <a key={v.id} href={videoLink(v.id)} target="_blank" rel="noopener noreferrer" style={{ flex: '0 0 290px', maxWidth: '82vw', display: 'flex', flexDirection: 'column', gap: 10, textDecoration: 'none', color: SD.gray900 }}>
                            <span style={{ position: 'relative', display: 'block', aspectRatio: '16 / 9', borderRadius: 14, overflow: 'hidden', background: SD.gray800 }}>
                                <img src={videoThumb(v.id)} alt="" loading="lazy" style={COVER} />
                                <span style={{ position: 'absolute', top: 10, left: 10, height: 22, padding: '0 8px', borderRadius: 9999, background: 'rgba(15,17,20,0.72)', color: SD.white, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>{v.badge}</span>
                                <PlayBadge size={48} />
                            </span>
                            <span style={{ fontSize: 15, lineHeight: 1.4, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                        </a>
                    ))}
                </div>
                <h3 style={{ margin: '32px 0 12px', fontSize: 18, fontWeight: 700 }}>짧게 보는 쇼츠</h3>
                <div role="tablist" aria-label="쇼츠 분류" style={{ ...HSCROLL, gap: 8 }}>
                    {SHORT_TABS.map((k) => <button key={k} type="button" role="tab" aria-selected={shortTab === k} onClick={() => setShortTab(k)} style={chipStyle(shortTab === k, 36)}>{k}</button>)}
                </div>
                <div style={{ ...HSCROLL, marginTop: 14, gap: 10 }}>
                    {SHORTS[shortTab].map((v) => (
                        <a key={v.id} href={shortLink(v.id)} target="_blank" rel="noopener noreferrer" style={{ flex: '0 0 150px', display: 'flex', flexDirection: 'column', gap: 8, textDecoration: 'none', color: SD.gray900 }}>
                            <span style={{ position: 'relative', display: 'block', aspectRatio: '9 / 16', borderRadius: 14, overflow: 'hidden', background: SD.gray800 }}>
                                <img src={shortThumb(v.id)} onError={fallbackThumb(v.id)} alt="" loading="lazy" style={COVER} />
                                <PlayBadge size={40} />
                            </span>
                            <span style={{ fontSize: 14, lineHeight: 1.4, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                        </a>
                    ))}
                </div>
            </section>

            {/* 실시간 은하수 달력 */}
            <MilkyCalendarSection mobile />

            {/* 후기 */}
            {reviews.length > 0 ? <div style={{ paddingTop: 24 }}><ReviewCardsMobile reviews={reviews} products={[]} /></div> : <div aria-hidden="true" style={{ height: 64 }} />}

            {/* 홈과 같은 혜택 배너(관리자 ‘홈 화면 관리 → 혜택 배너’) */}
            {settings.bands.length > 0 && <BenefitBandMobile bands={settings.bands} />}
        </div>
    );
}

