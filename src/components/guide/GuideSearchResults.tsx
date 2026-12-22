import type { CSSProperties } from 'react';
import { useGuideMedia } from '../../hooks/useGuideMedia';
import { useNavigate } from 'react-router-dom';
import { isUsableImage } from '../desktop-primitives/mwTokens';
import { SD, SD_CONTAINER, SIcon } from '../site-seed/seed';
import { GUIDE_TOPICS, searchMedia, shortLink, videoLink, videoThumb } from './guideMedia';
import { BLOG_TILE_BG, GUIDE_MINT_TEXT, articleView, searchArticles, type GuideArticle } from './guideShared';
import { PlayBadge } from './GuideParts';
import { useGuideSearchText } from './useGuideArticles';

interface Props {
    query: string;
    articles: GuideArticle[];
    blogPhotoList: string[];
    onClear: () => void;
    onSearch: (q: string) => void;
    mobile?: boolean;
}

const COVER: CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
const SHOW = 6;


/**
 * 여행 가이드 첫 화면 검색 결과(검색창·많이 찾는 주제). 가이드 글 · 블로그 여행기 · 영상/쇼츠를 함께 찾아 첫 화면 바로 아래에 보여 준다.
 * 묶음마다 6개까지, 더 있으면 하위 화면(전체 가이드·블로그 여행기·영상)으로 간다.
 */
export function GuideSearchResults({ query, articles, blogPhotoList, onClear, onSearch, mobile = false }: Props) {
    const media = useGuideMedia();
    const BLOG_POSTS = media.blogs;

    const navigate = useNavigate();
    const m = mobile;
    const { texts, loading: textsLoading } = useGuideSearchText();
    const guides = searchArticles(articles, query, texts);
    const { blogs, videos } = searchMedia(query, media);
    const total = guides.length + blogs.length + videos.length;
    const go = (to: string) => (e: React.MouseEvent) => { e.preventDefault(); navigate(to); };

    const groupHead = (title: string, count: number, more?: { to: string; label: string }) => (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, margin: m ? '28px 0 12px' : '36px 0 16px' }}>
            <h3 style={{ margin: 0, fontSize: m ? 17 : 20, fontWeight: 700 }}>{title} <span style={{ fontSize: m ? 14 : 15, fontWeight: 500, color: GUIDE_MINT_TEXT }}>{count}</span></h3>
            {more && count > SHOW && (
                <a href={more.to} onClick={go(more.to)} style={{ fontSize: 14, fontWeight: 700, color: SD.gray900, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                    {more.label}<SIcon name="chevronRight" size={16} stroke={2} />
                </a>
            )}
        </div>
    );

    return (
        <section aria-labelledby="g-search" aria-live="polite" style={m ? { padding: '32px 20px 0' } : { ...SD_CONTAINER, paddingTop: 72 }}>
            <div style={{ padding: m ? 20 : 32, borderRadius: m ? 20 : 24, background: SD.gray50, scrollMarginTop: 120 }} id="g-search-box">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <h2 id="g-search" style={{ margin: 0, fontSize: m ? 20 : 26, fontWeight: 700, letterSpacing: '-0.3px' }}>
                        ‘{query}’ 검색 결과 <span style={{ fontSize: m ? 15 : 18, fontWeight: 500, color: SD.gray500 }}>{total}건</span>
                    </h2>
                    <button type="button" onClick={onClear}
                        style={{ height: 40, padding: '0 16px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray900, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <SIcon name="close" size={16} stroke={2} />검색 지우기
                    </button>
                </div>

                {total === 0 && !textsLoading && (
                    <div style={{ marginTop: 20 }}>
                        <p style={{ margin: '0 0 12px', fontSize: 15, color: SD.gray700 }}>찾는 내용이 없어요. 이런 주제로 찾아보세요.</p>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            {GUIDE_TOPICS.map((t) => (
                                <button key={t.label} type="button" onClick={() => onSearch(t.q)}
                                    style={{ height: 36, padding: '0 14px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray800, cursor: 'pointer' }}>
                                    #{t.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {guides.length > 0 && (
                    <>
                        {groupHead('가이드', guides.length, { to: '/travel-guide/all', label: '전체 가이드' })}
                        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: m ? '1fr' : 'repeat(auto-fill, minmax(320px, 1fr))', gap: m ? 12 : '16px 24px' }}>
                            {guides.slice(0, SHOW).map((a) => {
                                const v = articleView(a);
                                return (
                                    <li key={a.id}>
                                        <a href={`/travel-guide/${a.id}`} onClick={go(`/travel-guide/${a.id}`)} style={{ display: 'flex', gap: 14, alignItems: 'center', textDecoration: 'none', color: SD.gray900 }}>
                                            <span style={{ flex: 'none', width: m ? 96 : 120, height: m ? 72 : 90, borderRadius: 12, overflow: 'hidden', background: SD.gray200 }}>
                                                {isUsableImage(a.image) && <img src={a.image} alt={v.title} loading="lazy" style={COVER} />}
                                            </span>
                                            <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                                <span style={{ fontSize: 12, fontWeight: 700, color: GUIDE_MINT_TEXT }}>{v.cat}</span>
                                                <span style={{ fontSize: m ? 15 : 16, lineHeight: 1.4, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                                            </span>
                                        </a>
                                    </li>
                                );
                            })}
                        </ul>
                    </>
                )}

                {blogs.length > 0 && (
                    <>
                        {groupHead('블로그 여행기', blogs.length, { to: '/travel-guide/blog', label: '블로그 여행기' })}
                        <div style={{ display: 'grid', gridTemplateColumns: m ? 'repeat(3, 1fr)' : 'repeat(6, minmax(0, 1fr))', gap: m ? 8 : 12 }}>
                            {blogs.slice(0, SHOW).map((b) => {
                                const photo = blogPhotoList[BLOG_POSTS.indexOf(b)];
                                return (
                                    <a key={`${b.href}-${b.title}`} href={b.href} target="_blank" rel="noopener noreferrer" aria-label={`${b.series} ${b.title}`}
                                        style={{ position: 'relative', display: 'block', aspectRatio: '1 / 1', borderRadius: 12, overflow: 'hidden', background: BLOG_TILE_BG, color: SD.white, textDecoration: 'none' }}>
                                        {isUsableImage(photo) && <img src={photo} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, ...COVER }} />}
                                        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(15,17,20,0.05) 30%, rgba(15,17,20,0.8) 100%)' }} />
                                        <span style={{ position: 'absolute', left: 8, right: 8, bottom: 8, fontSize: m ? 12 : 13, lineHeight: 1.35, fontWeight: 700, wordBreak: 'keep-all', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{b.title}</span>
                                    </a>
                                );
                            })}
                        </div>
                    </>
                )}

                {videos.length > 0 && (
                    <>
                        {groupHead('영상', videos.length, { to: '/travel-guide/videos', label: '영상으로 보는 몽골' })}
                        <div style={{ display: 'grid', gridTemplateColumns: m ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fill, minmax(220px, 1fr))', gap: m ? '14px 10px' : '20px 16px' }}>
                            {videos.slice(0, SHOW).map((v) => (
                                <a key={v.id} href={v.short ? shortLink(v.id) : videoLink(v.id)} target="_blank" rel="noopener noreferrer" style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8, textDecoration: 'none', color: SD.gray900 }}>
                                    <span style={{ position: 'relative', display: 'block', aspectRatio: '16 / 9', borderRadius: 12, overflow: 'hidden', background: SD.gray800 }}>
                                        <img src={videoThumb(v.id)} alt="" loading="lazy" style={COVER} />
                                        <PlayBadge size={36} />
                                    </span>
                                    <span style={{ fontSize: m ? 13 : 14, lineHeight: 1.4, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                        {v.short && <span style={{ color: GUIDE_MINT_TEXT }}>쇼츠 · </span>}{v.title}
                                    </span>
                                </a>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}
