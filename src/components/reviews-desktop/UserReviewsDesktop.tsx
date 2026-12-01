import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SEO } from '../seo/SEO';
import { SD, SD_CONTAINER } from '../site-seed/seed';
import { reviewsSeoProps, type DesktopReview } from './reviewsData';
import { HelpfulButton, RIcon, ReviewAvatar, ReviewStars, StarShape } from '../reviews-seed/ReviewSeedParts';
import { REVIEW_ACCENT, REVIEW_MINT, filterReviews, useHelpfulToggles, useReviewBoard, type ReviewSort } from '../reviews-seed/reviewSeed';

/** 디자인 ‘여행 후기’(PC): 첫 화면(통계·사진 묶음) → 포토 후기 6칸 → 전체 후기(정렬·투어 칩·카드 3열, 9개씩). */
const SORTS: [ReviewSort, string][] = [
    ['new', '최신순'],
    ['top', '평점 높은순'],
    ['photo', '사진 후기'],
];
const PAGE = 9;

export function UserReviewsDesktop() {
    const board = useReviewBoard();
    const helpful = useHelpfulToggles();
    const [params] = useSearchParams();
    const [tour, setTour] = useState(() => params.get('tour') || '');
    const [sort, setSort] = useState<ReviewSort>('new');
    const [more, setMore] = useState(false);

    const list = filterReviews(board.reviews, tour, sort, helpful.countOf);
    const shown = more ? list : list.slice(0, PAGE);
    const tours = tour && !board.tours.includes(tour) ? [...board.tours, tour] : board.tours;

    const showAllPhotos = () => {
        setSort('photo');
        setTour('');
        document.getElementById('r-all')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <main style={{ background: SD.white }}>
            <SEO {...reviewsSeoProps(board.count, board.average)} />
            <section aria-labelledby="r-title" style={{ ...SD_CONTAINER, paddingTop: 20 }}>
                <nav aria-label="현재 위치" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: SD.gray600 }}>
                    <Link to="/" style={{ color: SD.gray600, textDecoration: 'none' }}>홈</Link>
                    <span aria-hidden="true">›</span>
                    <span style={{ color: SD.gray900, fontWeight: 700 }}>여행 후기</span>
                </nav>
                <div style={{ marginTop: 24, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '40px 56px' }}>
                    <div style={{ flex: '1 1 420px', minWidth: 0 }}>
                        <p style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 700, color: SD.gray600 }}>여행 후기</p>
                        <h1 id="r-title" style={{ margin: '0 0 20px', fontSize: 52, lineHeight: 1.22, fontWeight: 700, letterSpacing: -1, color: SD.gray900 }}>
                            다녀온 분들이<br />직접 남긴<br /><span style={{ color: REVIEW_ACCENT }}>진짜</span> 몽골 이야기
                        </h1>
                        <p style={{ margin: '0 0 28px', maxWidth: 440, fontSize: 16, lineHeight: 1.75, color: SD.gray600 }}>한국어 가이드와 함께한 몽골 투어, 고객님들이 남긴 생생한 후기를 모았어요.</p>
                        <dl style={{ margin: '0 0 32px', display: 'flex', maxWidth: 460, borderTop: `1px solid ${SD.gray200}`, borderBottom: `1px solid ${SD.gray200}` }}>
                            <Stat label="평균 평점" first>
                                {board.average}
                                <StarShape size={20} fill={REVIEW_MINT} />
                            </Stat>
                            <Stat label="누적 후기">{board.count}<span style={{ fontSize: 16 }}>건</span></Stat>
                            <Stat label="등록된 사진">{board.photoCount}<span style={{ fontSize: 16 }}>장</span></Stat>
                        </dl>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                            <Link to="/reviews/write" style={{ height: 52, padding: '0 24px', borderRadius: 9999, background: REVIEW_MINT, color: SD.white, fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
                                <RIcon name="penLine" size={16} />후기 쓰기
                            </Link>
                            <Link to="/custom-estimate/intro" style={{ height: 52, padding: '0 22px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, color: SD.gray900, fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', boxSizing: 'border-box' }}>
                                맞춤 견적 받아 보기<RIcon name="arrowRight" size={16} />
                            </Link>
                        </div>
                    </div>
                    <div style={{ position: 'relative', flex: '1 1 440px', minWidth: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '140px 140px auto', gap: 14 }}>
                        <HeroPhoto src={board.heroPhotos[0]} style={{ gridColumn: 1, gridRow: '1 / 3', marginTop: 36 }} />
                        <HeroPhoto src={board.heroPhotos[1]} style={{ gridColumn: 2, gridRow: '1 / 2' }} />
                        <HeroPhoto src={board.heroPhotos[2]} style={{ gridColumn: 2, gridRow: '2 / 4' }} />
                        <HeroPhoto src={board.heroPhotos[3]} style={{ gridColumn: 1, gridRow: '3 / 4', marginTop: 36, minHeight: 180 }} />
                    </div>
                </div>
            </section>

            {board.photos.length > 0 && (
                <section aria-labelledby="r-photo" style={{ ...SD_CONTAINER, paddingTop: 104 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}>
                        <h2 id="r-photo" style={{ margin: 0, fontSize: 26, fontWeight: 700, color: SD.gray900 }}>포토 후기</h2>
                        <button type="button" onClick={showAllPhotos} style={{ padding: 0, border: 'none', background: 'none', fontFamily: 'inherit', cursor: 'pointer', fontSize: 14, fontWeight: 700, color: SD.gray900, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            사진 {board.photoCount}장 모두 보기<RIcon name="arrowRight" size={16} />
                        </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10 }}>
                        {board.photos.slice(0, 6).map((ph, i) => (
                            <Link key={`${ph.reviewId}-${i}`} to={`/reviews/${ph.reviewId}`} aria-label={`${ph.author} 님 후기 사진`} style={{ display: 'block', aspectRatio: '1 / 1', borderRadius: 14, overflow: 'hidden', background: SD.gray100 }}>
                                <img src={ph.img} alt={`${ph.author} 님의 여행 사진`} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            <section aria-labelledby="r-all" style={{ ...SD_CONTAINER, paddingTop: 88, paddingBottom: 104, scrollMarginTop: 120 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}>
                    <h2 id="r-all" style={{ margin: 0, fontSize: 26, fontWeight: 700, color: SD.gray900, scrollMarginTop: 140 }}>
                        전체 후기 <span style={{ fontSize: 18, fontWeight: 500, color: SD.gray500 }}>{list.length}</span>
                    </h2>
                    <div role="radiogroup" aria-label="정렬" style={{ display: 'flex', padding: 3, borderRadius: 9999, background: SD.gray100 }}>
                        {SORTS.map(([key, label]) => {
                            const on = sort === key;
                            return (
                                <button key={key} type="button" role="radio" aria-checked={on} onClick={() => setSort(key)} style={{ height: 38, padding: '0 16px', border: 'none', borderRadius: 9999, background: on ? SD.white : 'transparent', color: on ? SD.gray900 : SD.gray600, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: on ? '0 1px 4px rgba(0,0,0,0.12)' : 'none' }}>
                                    {label}
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div role="tablist" aria-label="투어 분류" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
                    {['', ...tours].map((name) => {
                        const on = tour === name;
                        return (
                            <button key={name || 'all'} type="button" role="tab" aria-selected={on} onClick={() => { setTour(name); setMore(false); }} style={{ height: 40, padding: '0 18px', borderRadius: 9999, border: `1px solid ${on ? SD.gray900 : SD.gray300}`, background: on ? SD.gray900 : SD.white, color: on ? SD.white : SD.gray800, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                                {name || '전체 투어'}
                            </button>
                        );
                    })}
                </div>
                {board.isLoading ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
                        {Array.from({ length: 6 }, (_, i) => <div key={i} style={{ height: 300, borderRadius: 20, background: SD.gray50 }} />)}
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
                        {shown.map((r) => (
                            <ReviewCard key={r.id} review={r} on={helpful.isOn(r)} count={helpful.countOf(r)} busy={helpful.busy === r.id} onHelpful={() => helpful.toggle(r)} />
                        ))}
                    </div>
                )}
                {!board.isLoading && list.length === 0 && (
                    <div style={{ padding: '56px 20px', borderRadius: 16, background: SD.gray50, textAlign: 'center' }}>
                        <p style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700, color: SD.gray900 }}>이 투어의 후기를 준비하고 있어요</p>
                        <button type="button" onClick={() => { setTour(''); setSort('new'); }} style={{ height: 44, padding: '0 18px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray900, cursor: 'pointer' }}>
                            전체 후기 보기
                        </button>
                    </div>
                )}
                {!more && list.length > PAGE && (
                    <div style={{ marginTop: 40, display: 'flex', justifyContent: 'center' }}>
                        <button type="button" onClick={() => setMore(true)} style={{ height: 52, padding: '0 40px', borderRadius: 12, border: `1px solid ${SD.gray900}`, background: SD.white, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: SD.gray900, cursor: 'pointer' }}>
                            후기 더 보기
                        </button>
                    </div>
                )}
            </section>
        </main>
    );
}

function Stat({ label, first, children }: { label: string; first?: boolean; children: ReactNode }) {
    return (
        <div style={{ flex: '1 1 0', padding: first ? '18px 0' : '18px 0 18px 20px', borderLeft: first ? undefined : `1px solid ${SD.gray200}`, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <dt style={{ order: 2, fontSize: 13, color: SD.gray600 }}>{label}</dt>
            <dd style={{ margin: 0, display: 'flex', alignItems: 'center', gap: first ? 6 : 0, fontSize: 26, fontWeight: 700, color: SD.gray900 }}>{children}</dd>
        </div>
    );
}

function HeroPhoto({ src, style }: { src?: string; style: CSSProperties }) {
    return (
        <span aria-hidden="true" style={{ display: 'block', ...style }}>
            {src ? <img src={src} alt="" style={{ width: '100%', height: '100%', minHeight: style.minHeight, objectFit: 'cover', display: 'block', borderRadius: 20 }} /> : <span style={{ display: 'block', width: '100%', height: '100%', borderRadius: 20, background: SD.gray100 }} />}
        </span>
    );
}

function ReviewCard({ review: r, on, count, busy, onHelpful }: { review: DesktopReview; on: boolean; count: number; busy: boolean; onHelpful: () => void }) {
    const img = r.images[0];
    return (
        <article style={{ padding: 22, borderRadius: 20, border: `1px solid ${SD.gray200}`, background: SD.white, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <header style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <ReviewAvatar index={r.order} size={44} />
                <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <strong style={{ fontSize: 15, color: SD.gray900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.author} 님</strong>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ReviewStars rating={r.rating} size={13} />
                        <span style={{ fontSize: 12, color: SD.gray500, fontVariantNumeric: 'tabular-nums' }}>{r.date}</span>
                    </span>
                </span>
                <span style={{ flex: 'none', height: 26, padding: '0 10px', borderRadius: 9999, background: SD.gray100, fontSize: 12, fontWeight: 700, color: SD.gray800, display: 'inline-flex', alignItems: 'center', maxWidth: 140, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.productName}</span>
            </header>
            <div style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {r.title && <strong style={{ fontSize: 16, lineHeight: 1.45, color: SD.gray900, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.title}</strong>}
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.75, color: SD.gray800, display: '-webkit-box', WebkitLineClamp: img ? 4 : 6, WebkitBoxOrient: 'vertical', overflow: 'hidden', whiteSpace: 'pre-line' }}>{r.content}</p>
            </div>
            {img && (
                <Link to={`/reviews/${r.id}`} style={{ display: 'block', height: 160, borderRadius: 14, overflow: 'hidden', background: SD.gray100 }}>
                    <img src={img} alt={`${r.author} 님의 여행 사진`} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </Link>
            )}
            <footer style={{ paddingTop: 14, borderTop: `1px solid ${SD.gray100}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <HelpfulButton on={on} count={count} busy={busy} onClick={onHelpful} height={34} fontSize={13} iconSize={16} gap={6} />
                <Link to={`/reviews/${r.id}`} style={{ fontSize: 13, fontWeight: 700, color: SD.gray900, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 34 }}>
                    자세히 보기<RIcon name="chevronRight" size={14} />
                </Link>
            </footer>
        </article>
    );
}
