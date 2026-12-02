import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { isUsableImage } from '../desktop-primitives/mwTokens';
import { SD, SD_CONTAINER, SIcon } from '../site-seed/seed';
import { categoryLabel } from '../magazine/magazineShared';
import { GUIDE_MINT, GUIDE_MINT_TEXT, articleView } from '../guide/guideShared';
import { AUTHOR_BLURB, AUTHOR_FALLBACK, AUTHOR_ROLE, articleHead, articleTags, useArticleShare, useArticleToc } from '../guide/guideArticle';
import { KAKAO_CHANNEL_CHAT_URL } from '../../constants/company';
import type { MagazineListItem } from './MagazineListDesktop';

export interface ArticleData {
    id: string;
    title: string;
    description: string;
    content: string;
    category: string;
    image: string;
    tag?: string;
    author?: string;
    authorImage?: string;
    createdAt: string;
}

interface Props {
    magazine: ArticleData;
    /** Sanitised article body (sliders / location cards already expanded). */
    body: ReactNode;
    /** 함께 읽으면 좋은 가이드(같은 분류 먼저) */
    more: MagazineListItem[];
    prev?: { id: string; title: string };
    next?: { id: string; title: string };
    /** 표지의 ‘TRAVEL MAGAZINE n’ 호수 */
    issueNo?: number;
}

const STICKY = 24;
const COVER: CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
const ROUND: CSSProperties = { width: 40, height: 40, padding: 0, borderRadius: 9999, border: `1px solid ${SD.gray200}`, background: SD.white, color: SD.gray800, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };

/**
 * PC 여행 가이드 상세(Claude Design ‘여행 가이드 상세 (PC)’, 2026-12-01).
 * 표지(사진 위 제목·분류·저자) → 본문 + 오른쪽 목차·공유·맞춤 견적 → 태그 · 저자 · 이전/다음 기사 → NEXT READ(큰 칸 1 + 작은 칸 2, 이전·다음).
 * 제목은 디자인(48)보다 작게 38(2026-12-01 오너 요청).
 */
export function MagazineArticleDesktop({ magazine, body, more, prev, next, issueNo }: Props) {
    const navigate = useNavigate();
    const bodyRef = useRef<HTMLDivElement>(null);
    const head = articleHead(magazine.title, magazine.description, magazine.createdAt);
    const cat = categoryLabel(magazine.category) || '여행 가이드';
    const author = magazine.author?.trim() || AUTHOR_FALLBACK;
    const tags = articleTags(magazine.tag);
    const toc = useArticleToc(bodyRef, magazine.id, STICKY);
    const share = useArticleShare(magazine.id, head.title);
    const [mi, setMi] = useState(0);
    const go = (to: string) => (e: React.MouseEvent) => { e.preventDefault(); navigate(to); };

    const picks = more.length ? [0, 1, 2].slice(0, Math.min(3, more.length)).map((k) => more[(mi + k) % more.length]) : [];
    const card = [
        { w: 'calc(44% - 15px)', h: 320, mt: 0, pad: 0, ir: 22, sh: 'none', lr: 18 },
        { w: 'calc(27% - 15px)', h: 230, mt: 104, pad: 7, ir: 16, sh: '0 10px 30px rgba(0,0,0,0.12)', lr: 20 },
        { w: 'calc(29% - 14px)', h: 200, mt: 56, pad: 7, ir: 16, sh: '0 10px 30px rgba(0,0,0,0.12)', lr: 20 },
    ];

    return (
        <div style={{ background: SD.white, color: SD.gray900 }}>
            <article>
                <header style={{ ...SD_CONTAINER, paddingTop: 20 }}>
                    <nav aria-label="현재 위치" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: SD.gray600 }}>
                        <a href="/" onClick={go('/')} style={{ color: SD.gray600, textDecoration: 'none' }}>홈</a><span aria-hidden="true">›</span>
                        <a href="/travel-guide" onClick={go('/travel-guide')} style={{ color: SD.gray600, textDecoration: 'none' }}>여행 가이드</a><span aria-hidden="true">›</span>
                        <span style={{ color: SD.gray900, fontWeight: 700 }}>{cat}</span>
                    </nav>
                    <div style={{ position: 'relative', marginTop: 20, borderRadius: 28, overflow: 'hidden', minHeight: 520, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: SD.gray900 }}>
                        {isUsableImage(magazine.image) && <img src={magazine.image} alt={`${head.title} | 몽골 여행 가이드`} fetchPriority="high" style={{ position: 'absolute', inset: 0, ...COVER }} />}
                        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,15,0.35) 0%, rgba(10,12,15,0) 30%, rgba(10,12,15,0.15) 50%, rgba(10,12,15,0.8) 100%)' }} />
                        <div style={{ position: 'relative', padding: '32px 44px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: SD.white }}>
                            <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: 1 }}>MILKYWAY MONGOLIA</span>
                                <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, color: 'rgba(255,255,255,0.75)' }}>TRAVEL MAGAZINE{issueNo ? ` ${issueNo}` : ''}</span>
                            </span>
                            {head.date && <time dateTime={magazine.createdAt} style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.85)' }}>{head.date}</time>}
                        </div>
                        <div style={{ position: 'relative', padding: '120px 44px 40px', display: 'flex', flexDirection: 'column', gap: 14, color: SD.white, maxWidth: 820 }}>
                            <span style={{ alignSelf: 'flex-start', height: 28, padding: '0 12px', borderRadius: 9999, background: GUIDE_MINT_TEXT, fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>{cat}</span>
                            <h1 style={{ margin: 0, fontSize: 38, lineHeight: 1.3, fontWeight: 700, letterSpacing: '-0.8px', wordBreak: 'keep-all' }}>{head.title}</h1>
                            {head.sub && <p style={{ margin: 0, fontSize: 18, lineHeight: 1.5, color: 'rgba(255,255,255,0.85)' }}>{head.sub}</p>}
                            <div style={{ marginTop: 8, paddingTop: 20, borderTop: '1px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
                                <span aria-hidden="true" style={{ flex: 'none', width: 36, height: 36, borderRadius: 9999, background: 'rgba(255,255,255,0.2)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {isUsableImage(magazine.authorImage) ? <img src={magazine.authorImage} alt="" style={COVER} /> : <SIcon name="user" size={18} />}
                                </span>
                                <strong style={{ fontWeight: 700 }}>{author}</strong>
                                <span aria-hidden="true" style={{ width: 3, height: 3, borderRadius: 9999, background: 'rgba(255,255,255,0.6)' }} />
                                <span style={{ color: 'rgba(255,255,255,0.8)' }}>{AUTHOR_ROLE}</span>
                            </div>
                        </div>
                    </div>
                </header>

                <div style={{ ...SD_CONTAINER, paddingTop: 64, display: 'flex', flexWrap: 'wrap', gap: '40px 64px', alignItems: 'flex-start' }}>
                    <div style={{ flex: '1 1 560px', minWidth: 0, maxWidth: 700 }}>
                        <div ref={bodyRef} className="mw-article mw-guide">{body}</div>

                        <a href={KAKAO_CHANNEL_CHAT_URL} target="_blank" rel="noopener noreferrer"
                            style={{ marginTop: 40, display: 'flex', alignItems: 'center', gap: 16, padding: '20px 24px', borderRadius: 16, background: SD.gray900, color: SD.white, textDecoration: 'none' }}>
                            <span aria-hidden="true" style={{ flex: 'none', width: 44, height: 44, borderRadius: 9999, background: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><SIcon name="kakao" size={22} /></span>
                            <span style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: 2 }}><strong style={{ fontSize: 16 }}>카카오톡으로 상담하기</strong><span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>몽골리아 은하수 채널 · 한국어 상담</span></span>
                            <SIcon name="chevronRight" size={20} stroke={2} />
                        </a>

                        {tags.length > 0 && (
                            <div style={{ marginTop: 40, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                {tags.map((t) => (
                                    <a key={t} href={`/travel-guide/all?q=${encodeURIComponent(t)}`} onClick={go(`/travel-guide/all?q=${encodeURIComponent(t)}`)}
                                        style={{ height: 32, padding: '0 12px', borderRadius: 9999, background: SD.gray100, fontSize: 13, color: SD.gray700, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>#{t}</a>
                                ))}
                            </div>
                        )}

                        <section aria-label="저자" style={{ marginTop: 56, padding: 24, borderRadius: 20, background: SD.gray50, display: 'flex', gap: 16, alignItems: 'center' }}>
                            <span aria-hidden="true" style={{ flex: 'none', width: 64, height: 64, borderRadius: 9999, background: SD.gray900, color: SD.white, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700 }}>
                                {isUsableImage(magazine.authorImage) ? <img src={magazine.authorImage} alt="" style={COVER} /> : author.slice(0, 1)}
                            </span>
                            <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: GUIDE_MINT_TEXT }}><SIcon name="checkMark" size={14} stroke={2.2} />이 기사의 집필 · 감수</span>
                                <strong style={{ fontSize: 17 }}>{author}</strong>
                                <span style={{ fontSize: 14, lineHeight: 1.6, color: SD.gray600 }}>{AUTHOR_BLURB}</span>
                            </span>
                        </section>

                        {(prev || next) && (
                            <nav aria-label="이전·다음 기사" style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                {prev ? (
                                    <a href={`/travel-guide/${prev.id}`} onClick={go(`/travel-guide/${prev.id}`)} style={{ padding: 20, borderRadius: 16, border: `1px solid ${SD.gray200}`, display: 'flex', flexDirection: 'column', gap: 6, textDecoration: 'none', color: SD.gray900 }}>
                                        <span style={{ fontSize: 13, fontWeight: 700, color: SD.gray600, display: 'inline-flex', alignItems: 'center', gap: 4 }}><SIcon name="chevronLeft" size={14} stroke={2} />이전 기사</span>
                                        <span style={{ fontSize: 15, lineHeight: 1.45, fontWeight: 700 }}>{articleHead(prev.title, '', '').title}</span>
                                    </a>
                                ) : <span />}
                                {next && (
                                    <a href={`/travel-guide/${next.id}`} onClick={go(`/travel-guide/${next.id}`)} style={{ padding: 20, borderRadius: 16, border: `1px solid ${SD.gray200}`, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', textAlign: 'right', gap: 6, textDecoration: 'none', color: SD.gray900 }}>
                                        <span style={{ fontSize: 13, fontWeight: 700, color: SD.gray600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>다음 기사<SIcon name="chevronRight" size={14} stroke={2} /></span>
                                        <span style={{ fontSize: 15, lineHeight: 1.45, fontWeight: 700 }}>{articleHead(next.title, '', '').title}</span>
                                    </a>
                                )}
                            </nav>
                        )}
                    </div>

                    <aside style={{ flex: '0 1 330px', minWidth: 300, position: 'sticky', top: STICKY, display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {toc.items.length >= 2 && (
                            <nav aria-label="목차" style={{ padding: 24, borderRadius: 20, border: `1px solid ${SD.gray200}` }}>
                                <p style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 700, color: SD.gray600 }}>목차</p>
                                <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 2, borderLeft: `2px solid ${SD.gray100}` }}>
                                    {toc.items.map((t, i) => {
                                        const on = i === toc.active;
                                        return (
                                            <li key={`${i}-${t}`}>
                                                <a href={`#s${i + 1}`} aria-current={on ? 'true' : undefined} onClick={(e) => { e.preventDefault(); toc.jump(i); }}
                                                    style={{ display: 'flex', gap: 10, marginLeft: -2, padding: '9px 0 9px 14px', borderLeft: `2px solid ${on ? GUIDE_MINT : 'transparent'}`, fontSize: 14, lineHeight: 1.45, fontWeight: on ? 700 : 500, color: on ? SD.gray900 : SD.gray600, textDecoration: 'none' }}>
                                                    <span style={{ fontVariantNumeric: 'tabular-nums', color: on ? GUIDE_MINT_TEXT : SD.gray400 }}>{String(i + 1).padStart(2, '0')}</span>{t}
                                                </a>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </nav>
                        )}
                        <div style={{ padding: '20px 24px', borderRadius: 20, border: `1px solid ${SD.gray200}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: 14, fontWeight: 700 }}>공유하기</span>
                            <span style={{ display: 'flex', gap: 8 }}>
                                <button type="button" aria-label="카카오톡으로 공유" onClick={share.kakao} style={ROUND}><SIcon name="kakao" size={19} /></button>
                                <button type="button" aria-label="링크 복사" onClick={share.copy} style={ROUND}><SIcon name="copyBox" size={18} /></button>
                            </span>
                        </div>
                        {share.copied && <p role="status" style={{ margin: '-8px 0 0', fontSize: 13, color: GUIDE_MINT_TEXT, textAlign: 'right' }}>{share.copied}</p>}
                        <div style={{ padding: 24, borderRadius: 20, background: '#EEF8F4', display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: GUIDE_MINT_TEXT }}>맞춤 견적</p>
                            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.45, fontWeight: 700, whiteSpace: 'nowrap' }}>몽골 일정, 1분이면 요청 끝</p>
                            <p style={{ margin: '0 0 6px', fontSize: 13, lineHeight: 1.6, color: SD.gray600, whiteSpace: 'nowrap' }}>한국어로 24시간 안에 답해요. 견적은 무료!</p>
                            <a href="/custom-estimate/intro" onClick={go('/custom-estimate/intro')} style={{ height: 48, borderRadius: 12, background: GUIDE_MINT, color: SD.white, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none' }}>
                                맞춤 견적 요청하기<SIcon name="arrowRight" size={16} stroke={2} />
                            </a>
                        </div>
                    </aside>
                </div>
            </article>

            {picks.length > 0 ? (
                <section aria-labelledby="d-more" style={{ ...SD_CONTAINER, padding: '120px 32px', display: 'flex', flexWrap: 'wrap', gap: '40px 56px', alignItems: 'center' }}>
                    <div style={{ flex: '0 1 300px', minWidth: 260, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 18 }}>
                        <span style={{ height: 28, padding: '0 12px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, fontSize: 12, fontWeight: 700, color: SD.gray800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 9999, background: GUIDE_MINT }} />NEXT READ
                        </span>
                        <h2 id="d-more" style={{ margin: 0, fontSize: 36, lineHeight: 1.3, fontWeight: 700, letterSpacing: '-0.6px' }}>함께 읽으면<br />좋은 가이드</h2>
                        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: SD.gray600 }}>{cat} 글을 읽고 있다면 이 글들도 도움이 될 거예요.</p>
                        <a href="/travel-guide/all" onClick={go('/travel-guide/all')} style={{ marginTop: 6, height: 48, padding: '0 22px', borderRadius: 9999, background: SD.gray900, color: SD.white, fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
                            가이드 모두 보기<SIcon name="arrowRight" size={16} stroke={2} />
                        </a>
                    </div>
                    <div style={{ flex: '1 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 22, minHeight: 420 }}>
                            {picks.map((m, k) => {
                                const v = articleView(m);
                                const c = card[k];
                                return (
                                    <a key={`${mi}-${m.id}`} href={`/travel-guide/${m.id}`} onClick={go(`/travel-guide/${m.id}`)}
                                        style={{ flex: `0 0 ${c.w}`, marginTop: c.mt, display: 'flex', flexDirection: 'column', gap: 14, textDecoration: 'none', color: SD.gray900, minWidth: 0 }}>
                                        <span style={{ position: 'relative', display: 'block', height: c.h, padding: c.pad, borderRadius: 22, background: SD.white, boxShadow: c.sh, boxSizing: 'border-box' }}>
                                            <span style={{ display: 'block', width: '100%', height: '100%', borderRadius: c.ir, overflow: 'hidden', background: SD.gray100 }}>
                                                {isUsableImage(m.image) && <img src={m.image} alt={v.title} loading="lazy" style={COVER} />}
                                            </span>
                                            <span style={{ position: 'absolute', right: c.lr, bottom: c.lr, fontSize: 12, fontWeight: 700, color: SD.white, textShadow: '0 1px 4px rgba(0,0,0,0.45)' }}>{v.cat}</span>
                                        </span>
                                        {k === 0 && (
                                            <span style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '0 2px' }}>
                                                <span style={{ fontSize: 18, lineHeight: 1.4, fontWeight: 700 }}>{v.title}</span>
                                                {v.sub && <span style={{ fontSize: 14, lineHeight: 1.5, color: SD.gray600 }}>{v.sub}</span>}
                                            </span>
                                        )}
                                    </a>
                                );
                            })}
                        </div>
                        {more.length > 1 && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                                <button type="button" onClick={() => setMi((mi + more.length - 1) % more.length)} style={PAGER}><SIcon name="chevronLeft" size={16} stroke={2} />이전</button>
                                <button type="button" onClick={() => setMi((mi + 1) % more.length)} style={PAGER}>다음<SIcon name="chevronRight" size={16} stroke={2} /></button>
                            </div>
                        )}
                    </div>
                </section>
            ) : <div aria-hidden="true" style={{ height: 104 }} />}
        </div>
    );
}

const PAGER: CSSProperties = { height: 36, padding: '0 14px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, color: SD.gray900, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' };
