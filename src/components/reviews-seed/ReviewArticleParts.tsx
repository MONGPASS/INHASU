import { Link } from 'react-router-dom';
import { SD } from '../site-seed/seed';
import { formatDotDate, type DesktopReview, type ReviewComment } from '../reviews-desktop/reviewsData';
import { HelpfulButton, RIcon, ReviewAvatar, ReviewStars } from './ReviewSeedParts';
import { REVIEW_ACCENT, REVIEW_MINT, REVIEW_MINT_SOFT, REVIEW_MINT_TEXT, reviewsByTourHref, srOnly, type ReviewBody } from './reviewSeed';
import type { useReviewArticle } from './useReviewArticle';

type Article = ReturnType<typeof useReviewArticle>;

/** 디자인 ‘여행 후기 상세’ PC·모바일 공용 부품. compact는 휴대폰 크기. */

export function TourPill({ review }: { review: DesktopReview }) {
    return (
        <Link to={reviewsByTourHref(review.productName)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, padding: '0 12px', borderRadius: 9999, background: REVIEW_MINT_SOFT, color: REVIEW_MINT_TEXT, fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>
            {review.productName} 후기<RIcon name="chevronRight" size={14} stroke={2.2} />
        </Link>
    );
}

export function AuthorRow({ a, review, compact }: { a: Article; review: DesktopReview; compact?: boolean }) {
    return (
        <>
            <div style={{ display: 'flex', alignItems: 'center', gap: compact ? 10 : 14, paddingBottom: compact ? 22 : 28, borderBottom: `1px solid ${SD.gray200}` }}>
                <ReviewAvatar index={review.order} size={compact ? 44 : 52} />
                <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: compact ? 3 : 4 }}>
                    <strong style={{ fontSize: compact ? 15 : 16, color: SD.gray900 }}>{review.author} 님</strong>
                    <span style={{ display: 'flex', alignItems: 'center', gap: compact ? 6 : 8, whiteSpace: compact ? 'nowrap' : undefined }}>
                        <ReviewStars rating={review.rating} size={compact ? 13 : 15} />
                        <span style={{ flex: 'none', fontSize: compact ? 12 : 13, color: SD.gray500 }}>{a.view?.meta}</span>
                    </span>
                </span>
                <button type="button" aria-label="링크 복사" onClick={a.copyLink} style={{ flex: 'none', width: compact ? 40 : 44, height: compact ? 40 : 44, padding: 0, borderRadius: 9999, border: `1px solid ${SD.gray200}`, background: SD.white, color: SD.gray800, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                    <RIcon name="linkChain" size={18} stroke={1.8} />
                </button>
            </div>
            {a.copied && <p role="status" style={{ margin: '8px 0 0', fontSize: 13, color: REVIEW_ACCENT, textAlign: 'right' }}>링크를 복사했어요</p>}
        </>
    );
}

export function ArticleBody({ review, body, compact }: { review: DesktopReview; body: ReviewBody; compact?: boolean }) {
    const p = { margin: '0 0 20px', fontSize: compact ? 16 : 17, lineHeight: compact ? 1.85 : 1.9, color: SD.gray800, wordBreak: 'keep-all' as const, overflowWrap: 'anywhere' as const };
    return (
        <div style={{ marginTop: compact ? 24 : 32 }}>
            {body.before.map((t, i) => <p key={`b${i}`} style={p}>{t}</p>)}
            {body.quote && (
                <blockquote style={{ margin: '32px 0', padding: '4px 0 4px 20px', borderLeft: `3px solid ${REVIEW_MINT}`, fontSize: compact ? 17 : 20, lineHeight: 1.6, fontWeight: 700, color: SD.gray900, wordBreak: 'keep-all' }}>{body.quote}</blockquote>
            )}
            {review.images.length > 0 && (
                <figure style={{ margin: '32px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {review.images.map((src, i) => (
                        <img key={src + i} src={src} alt={`${review.author} 님이 올린 여행 사진 ${i + 1}`} loading={i ? 'lazy' : 'eager'} style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: 18, display: 'block' }} />
                    ))}
                    <figcaption style={{ marginTop: -2, fontSize: 13, color: SD.gray500 }}>{review.author} 님이 올린 사진 {review.images.length}장</figcaption>
                </figure>
            )}
            {body.after.map((t, i) => <p key={`a${i}`} style={p}>{t}</p>)}
        </div>
    );
}

export function HelpfulBox({ a, review, compact }: { a: Article; review: DesktopReview; compact?: boolean }) {
    return (
        <div style={{ marginTop: compact ? 32 : 40, padding: compact ? 22 : 28, borderRadius: 20, background: SD.gray50, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: SD.gray900 }}>이 후기가 여행 준비에 도움이 됐나요?</p>
            <HelpfulButton on={a.helpful} count={review.helpful} busy={a.helpfulBusy} onClick={a.like} height={48} fontSize={15} iconSize={18} gap={8} padding="0 22px" offColor={SD.gray800} />
        </div>
    );
}

const nameIndex = (name: string) => [...name].reduce((n, ch) => n + ch.charCodeAt(0), 0);

export function Comments({ a }: { a: Article }) {
    const ready = a.comment.trim().length > 0;
    return (
        <section aria-labelledby="c-title" style={{ marginTop: 56 }}>
            <h2 id="c-title" style={{ margin: '0 0 16px', fontSize: 20, fontWeight: 700, color: SD.gray900 }}>
                댓글 <span style={{ color: SD.gray500, fontWeight: 500 }}>{a.comments.length}</span>
            </h2>
            <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <ReviewAvatar index={a.me ? nameIndex(a.me.name) : 0} size={40} ring={false} />
                <span style={{ flex: '1 1 auto', position: 'relative', display: 'block', minWidth: 0 }}>
                    <span style={srOnly}>댓글 입력</span>
                    <textarea
                        rows={3}
                        value={a.comment}
                        maxLength={1000}
                        onChange={(e) => a.setComment(e.target.value)}
                        placeholder="후기에 대한 소감이나 궁금한 점을 남겨 보세요"
                        style={{ width: '100%', boxSizing: 'border-box', padding: '14px 16px 56px', borderRadius: 16, border: `1px solid ${SD.gray300}`, fontFamily: 'inherit', fontSize: 15, lineHeight: 1.6, color: SD.gray900, resize: 'vertical', outline: 'none', display: 'block' }}
                    />
                    <button type="button" onClick={a.submitComment} disabled={a.posting} aria-disabled={!ready} style={{ position: 'absolute', right: 10, bottom: 12, height: 36, padding: '0 16px', border: 'none', borderRadius: 9999, background: ready ? REVIEW_MINT : SD.gray100, color: ready ? SD.white : SD.gray500, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: ready ? 'pointer' : 'default' }}>
                        등록
                    </button>
                </span>
            </label>
            {a.comments.length === 0 ? (
                <p style={{ margin: '16px 0 0 52px', fontSize: 14, color: SD.gray500 }}>아직 댓글이 없어요. 첫 댓글을 남겨 보세요.</p>
            ) : (
                <ul style={{ margin: '20px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column' }}>
                    {a.comments.map((c: ReviewComment) => (
                        <li key={c.id} style={{ display: 'flex', gap: 12, padding: '16px 0', borderTop: `1px solid ${SD.gray100}` }}>
                            <ReviewAvatar index={nameIndex(c.author)} size={40} ring={false} />
                            <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <strong style={{ fontSize: 14, color: SD.gray900 }}>{c.author} 님</strong>
                                    <span style={{ fontSize: 12, color: SD.gray500 }}>{formatDotDate(c.date)}</span>
                                </span>
                                <span style={{ fontSize: 15, lineHeight: 1.6, color: SD.gray800, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{c.content}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export function PrevNext({ a, compact }: { a: Article; compact?: boolean }) {
    const box = { padding: '18px 20px', borderRadius: 16, border: `1px solid ${SD.gray200}`, display: 'flex', flexDirection: 'column' as const, gap: 6, textDecoration: 'none', color: SD.gray900, minWidth: 0 };
    const label = { fontSize: 13, fontWeight: 700, color: SD.gray600, display: 'inline-flex', alignItems: 'center', gap: 4 };
    const title = { fontSize: 15, fontWeight: 700, maxWidth: '100%', whiteSpace: 'nowrap' as const, overflow: 'hidden', textOverflow: 'ellipsis' };
    if (!a.prev && !a.next) return null;
    return (
        <nav aria-label="이전·다음 후기" style={{ marginTop: 48, display: 'grid', gridTemplateColumns: compact ? '1fr' : '1fr 1fr', gap: compact ? 10 : 12 }}>
            {a.prev ? (
                <Link to={`/reviews/${a.prev.id}`} style={box}>
                    <span style={label}><RIcon name="arrowLeft" size={16} />이전 후기</span>
                    <span style={title}>{a.prev.heading}</span>
                </Link>
            ) : !compact && <span />}
            {a.next && (
                <Link to={`/reviews/${a.next.id}`} style={{ ...box, alignItems: 'flex-end', textAlign: 'right' }}>
                    <span style={label}>다음 후기<RIcon name="arrowRight" size={16} /></span>
                    <span style={title}>{a.next.heading}</span>
                </Link>
            )}
        </nav>
    );
}

export function TourCard({ a, review }: { a: Article; review: DesktopReview }) {
    if (!a.tour) return null;
    return (
        <div style={{ borderRadius: 22, border: `1px solid ${SD.gray200}`, background: SD.white, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ position: 'relative', aspectRatio: '16 / 10', background: SD.gray800 }}>
                <img src={a.tour.image} alt={`${a.tour.name} 사진`} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                <span style={{ position: 'absolute', top: 14, left: 14, height: 26, padding: '0 10px', borderRadius: 9999, background: 'rgba(15,17,20,0.72)', color: SD.white, fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>이 후기의 투어</span>
            </div>
            <div style={{ padding: '20px 22px 22px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <strong style={{ fontSize: 20, lineHeight: 1.35, color: SD.gray900 }}>{a.tour.name}</strong>
                <span style={{ fontSize: 13, lineHeight: 1.6, color: SD.gray600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{review.author} 님 일정 그대로 견적을 받아 보세요.</span>
                <Link to="/custom-estimate" style={{ marginTop: 14, height: 50, borderRadius: 12, background: REVIEW_MINT, color: SD.gray900, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none' }}>
                    같은 일정으로 견적 받기<RIcon name="arrowRight" size={16} />
                </Link>
                <Link to={a.tour.href} style={{ height: 44, borderRadius: 12, color: SD.gray900, fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, textDecoration: 'none' }}>
                    투어 상세 보기<RIcon name="chevronRight" size={14} />
                </Link>
            </div>
        </div>
    );
}

export function SameTourCard({ a, review }: { a: Article; review: DesktopReview }) {
    if (a.sameTour.length === 0) return null;
    return (
        <div style={{ padding: '22px 22px 8px', borderRadius: 22, border: `1px solid ${SD.gray200}` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <strong style={{ fontSize: 16, color: SD.gray900 }}>같은 투어 다른 후기</strong>
                <Link to={reviewsByTourHref(review.productName)} style={{ fontSize: 13, fontWeight: 700, color: SD.gray900, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 2, minHeight: 32 }}>
                    전체 보기<RIcon name="chevronRight" size={14} />
                </Link>
            </div>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                {a.sameTour.map((r) => (
                    <li key={r.id} style={{ borderTop: `1px solid ${SD.gray100}` }}>
                        <Link to={`/reviews/${r.id}`} style={{ display: 'flex', gap: 12, padding: '16px 0', textDecoration: 'none', color: SD.gray900 }}>
                            <ReviewAvatar index={r.order} size={36} ring={false} />
                            <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <strong style={{ fontSize: 13 }}>{r.author} 님</strong>
                                    <ReviewStars rating={r.rating} size={11} gap={0} />
                                </span>
                                <span style={{ fontSize: 14, lineHeight: 1.5, color: SD.gray800, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.content}</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
