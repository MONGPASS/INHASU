import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { isUsableImage } from '../desktop-primitives/mwTokens';
import { SD, SIcon } from '../site-seed/seed';
import { categoryLabel } from '../magazine/magazineShared';
import type { ArticleData } from '../magazine-desktop/MagazineArticleDesktop';
import type { MagazineListItem } from '../magazine-desktop/MagazineListDesktop';
import { useMobileShell } from '../mobile/mobileShellContext';
import { GUIDE_MINT, GUIDE_MINT_TEXT, articleView } from '../guide/guideShared';
import { AUTHOR_BLURB, AUTHOR_FALLBACK, AUTHOR_ROLE, articleHead, articleTags, useArticleShare, useArticleToc } from '../guide/guideArticle';
import { KAKAO_CHANNEL_CHAT_URL } from '../../constants/company';

interface Props {
    magazine: ArticleData;
    /** Sanitised article body (sliders / location cards already expanded). */
    body: ReactNode;
    more: MagazineListItem[];
    prev?: { id: string; title: string };
    next?: { id: string; title: string };
    issueNo?: number;
}

const COVER: CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
const ROUND: CSSProperties = { width: 44, height: 44, padding: 0, borderRadius: 9999, border: `1px solid ${SD.gray200}`, background: SD.white, color: SD.gray800, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };

/**
 * 모바일 여행 가이드 상세(Claude Design ‘여행 가이드 상세 (모바일)’, 2026-12-01).
 * 사진 표지(제목·분류·저자) → 접는 목차 → 본문 → 카카오톡 상담 → 관련 태그 → 저자 카드(다른 가이드 보기) → 공유 → 이전·다음 기사
 * → NEXT READ(옆으로 넘기는 카드) → 맞춤 견적 단추. 제목은 디자인(29)보다 작게 24(오너 요청).
 */
export function MagazineArticleMobile({ magazine, body, more, prev, next, issueNo }: Props) {
    const navigate = useNavigate();
    const { stickyTop } = useMobileShell();
    const bodyRef = useRef<HTMLDivElement>(null);
    const head = articleHead(magazine.title, magazine.description, magazine.createdAt);
    const cat = categoryLabel(magazine.category) || '여행 가이드';
    const author = magazine.author?.trim() || AUTHOR_FALLBACK;
    const tags = articleTags(magazine.tag);
    const toc = useArticleToc(bodyRef, magazine.id, stickyTop);
    const share = useArticleShare(magazine.id, head.title);
    const go = (to: string) => (e: React.MouseEvent) => { e.preventDefault(); navigate(to); };

    return (
        <div style={{ background: SD.white, color: SD.gray900 }}>
            <article>
                <div style={{ position: 'relative', minHeight: 480, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: SD.gray900 }}>
                    {isUsableImage(magazine.image) && <img src={magazine.image} alt={`${head.title} | 몽골 여행 가이드`} fetchPriority="high" style={{ position: 'absolute', inset: 0, ...COVER }} />}
                    <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,15,0.35) 0%, rgba(10,12,15,0) 30%, rgba(10,12,15,0.2) 50%, rgba(10,12,15,0.85) 100%)' }} />
                    <div style={{ position: 'relative', padding: '20px 20px 0', display: 'flex', justifyContent: 'space-between', color: SD.white }}>
                        <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>MILKYWAY MONGOLIA</span>
                            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: 'rgba(255,255,255,0.75)' }}>TRAVEL MAGAZINE{issueNo ? ` ${issueNo}` : ''}</span>
                        </span>
                        {head.date && <time dateTime={magazine.createdAt} style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,0.85)' }}>{head.date}</time>}
                    </div>
                    <div style={{ position: 'relative', padding: '96px 20px 28px', display: 'flex', flexDirection: 'column', gap: 12, color: SD.white }}>
                        <span style={{ alignSelf: 'flex-start', height: 26, padding: '0 10px', borderRadius: 9999, background: GUIDE_MINT_TEXT, fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>{cat}</span>
                        <h1 style={{ margin: 0, fontSize: 24, lineHeight: 1.35, fontWeight: 700, letterSpacing: '-0.5px', wordBreak: 'keep-all' }}>{head.title}</h1>
                        {head.sub && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: 'rgba(255,255,255,0.85)' }}>{head.sub}</p>}
                        <div style={{ marginTop: 4, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                            <strong>{author}</strong><span style={{ color: 'rgba(255,255,255,0.8)' }}>· {AUTHOR_ROLE}</span>
                        </div>
                    </div>
                </div>

                <div style={{ padding: '24px 20px 0' }}>
                    {toc.items.length >= 2 && (
                        <details style={{ borderRadius: 16, border: `1px solid ${SD.gray200}`, padding: '0 16px' }}>
                            <summary style={{ listStyle: 'none', minHeight: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
                                목차 · {toc.items.length}개 소제목<SIcon name="chevronDown" size={18} stroke={2} />
                            </summary>
                            <ol style={{ margin: '0 0 12px', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column' }}>
                                {toc.items.map((t, i) => {
                                    const on = i === toc.active;
                                    return (
                                        <li key={`${i}-${t}`}>
                                            <a href={`#s${i + 1}`} onClick={(e) => { e.preventDefault(); toc.jump(i); }}
                                                style={{ display: 'flex', gap: 10, minHeight: 44, alignItems: 'center', borderTop: `1px solid ${SD.gray100}`, fontSize: 14, fontWeight: on ? 700 : 500, color: on ? SD.gray900 : SD.gray700, textDecoration: 'none' }}>
                                                <span style={{ color: on ? GUIDE_MINT_TEXT : SD.gray400, fontVariantNumeric: 'tabular-nums' }}>{String(i + 1).padStart(2, '0')}</span>{t}
                                            </a>
                                        </li>
                                    );
                                })}
                            </ol>
                        </details>
                    )}

                    <div ref={bodyRef} className="mw-article mw-article-m mw-guide" style={{ marginTop: 28 }}>{body}</div>

                    <a href={KAKAO_CHANNEL_CHAT_URL} target="_blank" rel="noopener noreferrer"
                        style={{ marginTop: 32, display: 'flex', alignItems: 'center', gap: 14, padding: '18px 20px', borderRadius: 16, background: SD.gray900, color: SD.white, textDecoration: 'none' }}>
                        <span aria-hidden="true" style={{ flex: 'none', width: 40, height: 40, borderRadius: 9999, background: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><SIcon name="kakao" size={20} /></span>
                        <span style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: 2 }}><strong style={{ fontSize: 15 }}>카카오톡으로 상담하기</strong><span style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>몽골리아 은하수 채널 · 한국어 상담</span></span>
                        <SIcon name="chevronRight" size={18} stroke={2} />
                    </a>

                    {tags.length > 0 && (
                        <div style={{ marginTop: 44, paddingTop: 24, borderTop: `1px solid ${SD.gray200}` }}>
                            <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: SD.gray600 }}>관련 태그</p>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                {tags.map((t) => (
                                    <a key={t} href={`/travel-guide/all?q=${encodeURIComponent(t)}`} onClick={go(`/travel-guide/all?q=${encodeURIComponent(t)}`)}
                                        style={{ height: 34, padding: '0 14px', borderRadius: 9999, border: `1px solid ${SD.gray200}`, background: SD.white, fontSize: 13, fontWeight: 600, color: SD.gray800, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>#{t}</a>
                                ))}
                            </div>
                        </div>
                    )}

                    <section aria-label="저자" style={{ marginTop: 32, borderRadius: 20, border: `1px solid ${SD.gray200}`, background: SD.white, overflow: 'hidden' }}>
                        <div style={{ padding: '22px 20px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                <span aria-hidden="true" style={{ flex: 'none', width: 56, height: 56, borderRadius: 9999, background: SD.gray900, color: SD.white, overflow: 'hidden', fontSize: 22, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {isUsableImage(magazine.authorImage) ? <img src={magazine.authorImage} alt="" style={COVER} /> : author.slice(0, 1)}
                                </span>
                                <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: GUIDE_MINT_TEXT }}><SIcon name="checkMark" size={13} stroke={2.2} />이 기사의 집필 · 감수</span>
                                    <strong style={{ fontSize: 18, lineHeight: 1.3 }}>{author}</strong>
                                    <span style={{ fontSize: 13, color: SD.gray600 }}>몽골 현지 가이드 · 몽골리아 은하수</span>
                                </span>
                            </div>
                            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.75, color: SD.gray700, wordBreak: 'keep-all' }}>{AUTHOR_BLURB}</p>
                        </div>
                        <a href="/travel-guide/all" onClick={go('/travel-guide/all')} style={{ height: 52, padding: '0 20px', borderTop: `1px solid ${SD.gray200}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, color: SD.gray900, textDecoration: 'none' }}>
                            {author}의 다른 가이드 보기<SIcon name="chevronRight" size={18} stroke={2} />
                        </a>
                    </section>

                    <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderTop: `1px solid ${SD.gray200}` }}>
                        <span style={{ fontSize: 14, fontWeight: 700 }}>이 기사 공유하기</span>
                        <span style={{ display: 'flex', gap: 8 }}>
                            <button type="button" aria-label="카카오톡으로 공유" onClick={share.kakao} style={ROUND}><SIcon name="kakao" size={19} /></button>
                            <button type="button" aria-label="링크 복사" onClick={share.copy} style={ROUND}><SIcon name="copyBox" size={18} /></button>
                        </span>
                    </div>
                    {share.copied && <p role="status" style={{ margin: '8px 0 0', fontSize: 13, color: GUIDE_MINT_TEXT, textAlign: 'right' }}>{share.copied}</p>}

                    {(prev || next) && (
                        <nav aria-label="이전·다음 기사" style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {[{ a: prev, label: '이전 기사' }, { a: next, label: '다음 기사' }].map(({ a, label }) => a && (
                                <a key={label} href={`/travel-guide/${a.id}`} onClick={go(`/travel-guide/${a.id}`)} style={{ padding: 16, borderRadius: 14, border: `1px solid ${SD.gray200}`, display: 'flex', flexDirection: 'column', gap: 4, textDecoration: 'none', color: SD.gray900 }}>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: SD.gray600 }}>{label}</span>
                                    <span style={{ fontSize: 15, fontWeight: 700 }}>{articleHead(a.title, '', '').title}</span>
                                </a>
                            ))}
                        </nav>
                    )}
                </div>
            </article>

            {more.length > 0 && (
                <section aria-labelledby="d-more" style={{ padding: '56px 20px 24px' }}>
                    <span style={{ height: 26, padding: '0 10px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, fontSize: 11, fontWeight: 700, color: SD.gray800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 9999, background: GUIDE_MINT }} />NEXT READ
                    </span>
                    <h2 id="d-more" style={{ margin: '12px 0 16px', fontSize: 24, lineHeight: 1.3, fontWeight: 700 }}>함께 읽으면 좋은 가이드</h2>
                    <div style={{ margin: '0 -20px', padding: '0 20px 12px', display: 'flex', alignItems: 'flex-start', gap: 14, overflowX: 'auto', scrollbarWidth: 'none' }}>
                        {more.map((m) => {
                            const v = articleView(m);
                            return (
                                <a key={m.id} href={`/travel-guide/${m.id}`} onClick={go(`/travel-guide/${m.id}`)} style={{ flex: '0 0 230px', display: 'flex', flexDirection: 'column', gap: 10, textDecoration: 'none', color: SD.gray900 }}>
                                    <span style={{ position: 'relative', display: 'block', height: 280, borderRadius: 20, overflow: 'hidden', background: SD.gray100 }}>
                                        {isUsableImage(m.image) && <img src={m.image} alt={v.title} loading="lazy" style={COVER} />}
                                        <span style={{ position: 'absolute', right: 14, bottom: 14, fontSize: 12, fontWeight: 700, color: SD.white, textShadow: '0 1px 4px rgba(0,0,0,0.45)' }}>{v.cat}</span>
                                    </span>
                                    <span style={{ fontSize: 16, lineHeight: 1.4, fontWeight: 700 }}>{v.title}</span>
                                    {v.sub && <span style={{ fontSize: 13, color: SD.gray600 }}>{v.sub}</span>}
                                </a>
                            );
                        })}
                    </div>
                </section>
            )}
            <div style={{ padding: more.length ? '0 20px 32px' : '40px 20px 32px' }}>
                <a href="/custom-estimate/intro" onClick={go('/custom-estimate/intro')} style={{ height: 52, borderRadius: 12, background: GUIDE_MINT, color: SD.white, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none' }}>
                    나만의 몽골 일정, 맞춤 견적 요청하기<SIcon name="arrowRight" size={16} stroke={2} />
                </a>
            </div>
        </div>
    );
}
