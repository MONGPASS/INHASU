import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SEO } from '../seo/SEO';
import { SD } from '../site-seed/seed';
import { MobileShell } from '../mobile/MobileShell';
import { MPhoto } from '../mobile/mobileUi';
import { reviewsSeoProps, type DesktopReview } from '../reviews-desktop/reviewsData';
import { HelpfulButton, RIcon, ReviewAvatar, ReviewStars, StarShape} from '../reviews-seed/ReviewSeedParts';
import { REVIEW_MINT, filterReviews, srOnly, useHelpfulToggles, useReviewBoard, type ReviewSort } from '../reviews-seed/reviewSeed';

/** 디자인 ‘여행 후기 — 모바일’: 사진 첫 화면 → 통계 3칸 → 단추 2개 → 포토 후기(옆으로) → 전체 후기(정렬 고르기·투어 칩·카드, 6개씩). */
const PAGE = 6;
const HSCROLL = 'mw-review-hscroll';

export function UserReviewsMobile() {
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
        <MobileShell navRow>
            <SEO {...reviewsSeoProps(board.count, board.average)} />
            <style>{`.${HSCROLL}{scrollbar-width:none;-ms-overflow-style:none}.${HSCROLL}::-webkit-scrollbar{display:none}`}</style>
            <section aria-labelledby="r-title" style={{ padding: '12px 16px 0' }}>
                <div style={{ position: 'relative', height: 280, borderRadius: 22, overflow: 'hidden', background: SD.gray900 }}>
                    <MPhoto src={board.heroPhotos[0]} priority sizes="100vw" />
                    <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,15,0.1) 0%, rgba(10,12,15,0.25) 45%, rgba(10,12,15,0.82) 100%)' }} />
                    <div style={{ position: 'absolute', left: 20, right: 20, bottom: 22, color: SD.white, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <span style={{ alignSelf: 'flex-start', height: 24, padding: '0 10px', borderRadius: 9999, background: 'rgba(255,255,255,0.2)', fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>여행 후기</span>
                        <h1 id="r-title" style={{ margin: 0, fontSize: 25, lineHeight: 1.3, fontWeight: 700, letterSpacing: -0.5 }}>다녀온 분들이 직접 남긴<br />진짜 몽골 이야기</h1>
                    </div>
                </div>
                <dl style={{ margin: '16px 4px 0', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderRadius: 16, background: SD.gray50 }}>
                    <Stat label="평균 평점" first>
                        {board.average}
                        <StarShape size={15} fill={REVIEW_MINT} />
                    </Stat>
                    <Stat label="누적 후기">{board.count}<span style={{ fontSize: 13 }}>건</span></Stat>
                    <Stat label="등록된 사진">{board.photoCount}<span style={{ fontSize: 13 }}>장</span></Stat>
                </dl>
                <div style={{ margin: '14px 4px 0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <Link to="/reviews/write" style={{ height: 48, borderRadius: 12, background: REVIEW_MINT, color: SD.white, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none' }}>
                        <RIcon name="penLine" size={16} />후기 쓰기
                    </Link>
                    <Link to="/custom-estimate/intro" style={{ height: 48, borderRadius: 12, border: `1px solid ${SD.gray300}`, color: SD.gray900, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', boxSizing: 'border-box' }}>
                        맞춤 견적 받기
                    </Link>
                </div>
            </section>

            {board.photos.length > 0 && (
                <section aria-labelledby="r-photo" style={{ padding: '48px 20px 0' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
                        <h2 id="r-photo" style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: -0.3, color: SD.gray900 }}>포토 후기</h2>
                        <button type="button" onClick={showAllPhotos} style={{ flex: 'none', padding: 0, border: 'none', background: 'none', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray900, display: 'inline-flex', alignItems: 'center', gap: 2, minHeight: 44, cursor: 'pointer' }}>
                            {board.photoCount}장 보기<RIcon name="chevronRight" size={16} />
                        </button>
                    </div>
                    <div className={HSCROLL} style={{ margin: '0 -20px', padding: '0 20px', display: 'flex', gap: 8, overflowX: 'auto' }}>
                        {board.photos.slice(0, 6).map((ph, i) => (
                            <Link key={`${ph.reviewId}-${i}`} to={`/reviews/${ph.reviewId}`} aria-label={`${ph.author} 님 후기 사진`} style={{ position: 'relative', flex: '0 0 112px', height: 112, borderRadius: 14, overflow: 'hidden', background: SD.gray100 }}>
                                <MPhoto src={ph.img} alt={`${ph.author} 님의 여행 사진`} sizes="112px" />
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            <section aria-labelledby="r-all" style={{ padding: '48px 20px 40px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, height: 40, marginBottom: 14 }}>
                    <h2 id="r-all" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6, fontSize: 22, lineHeight: 1, fontWeight: 700, color: SD.gray900, scrollMarginTop: 120 }}>
                        전체 후기<span style={{ fontSize: 16, lineHeight: 1, fontWeight: 500, color: SD.gray500 }}>{list.length}</span>
                    </h2>
                    <label style={{ position: 'relative', display: 'flex', alignItems: 'center', height: 40 }}>
                        <span style={srOnly}>정렬</span>
                        <select value={sort} onChange={(e) => setSort(e.target.value as ReviewSort)} style={{ WebkitAppearance: 'none', appearance: 'none', height: 40, padding: '0 30px 0 14px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, lineHeight: '40px', color: SD.gray900, cursor: 'pointer' }}>
                            <option value="new">최신순</option>
                            <option value="helpful">도움 많은순</option>
                            <option value="photo">사진 후기</option>
                        </select>
                        <RIcon name="chevronDown" size={14} stroke={2.2} style={{ position: 'absolute', right: 12, pointerEvents: 'none', color: SD.gray700 }} />
                    </label>
                </div>
                <div role="tablist" aria-label="투어 분류" className={HSCROLL} style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '0 -20px', padding: '0 20px' }}>
                    {['', ...tours].map((name) => {
                        const on = tour === name;
                        return (
                            <button key={name || 'all'} type="button" role="tab" aria-selected={on} onClick={() => { setTour(name); setMore(false); }} style={{ flex: 'none', height: 36, padding: '0 14px', borderRadius: 9999, border: `1px solid ${on ? SD.gray900 : SD.gray300}`, background: on ? SD.gray900 : SD.white, color: on ? SD.white : SD.gray800, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                                {name || '전체 투어'}
                            </button>
                        );
                    })}
                </div>
                <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {board.isLoading
                        ? Array.from({ length: 3 }, (_, i) => <div key={i} style={{ height: 200, borderRadius: 18, background: SD.gray50 }} />)
                        : shown.map((r) => <ReviewCard key={r.id} review={r} on={helpful.isOn(r)} count={helpful.countOf(r)} busy={helpful.busy === r.id} onHelpful={() => helpful.toggle(r)} />)}
                </div>
                {!board.isLoading && list.length === 0 && (
                    <div style={{ padding: '40px 16px', borderRadius: 16, background: SD.gray50, textAlign: 'center' }}>
                        <p style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: SD.gray900 }}>이 투어의 후기를 준비하고 있어요</p>
                        <button type="button" onClick={() => { setTour(''); setSort('new'); }} style={{ height: 44, padding: '0 18px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray900 }}>
                            전체 후기 보기
                        </button>
                    </div>
                )}
                {!more && list.length > PAGE && (
                    <button type="button" onClick={() => setMore(true)} style={{ marginTop: 16, width: '100%', height: 48, borderRadius: 12, border: `1px solid ${SD.gray900}`, background: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray900 }}>
                        후기 더 보기
                    </button>
                )}
            </section>
        </MobileShell>
    );
}

function Stat({ label, first, children }: { label: string; first?: boolean; children: ReactNode }) {
    return (
        <div style={{ padding: '14px 0', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 2, borderLeft: first ? undefined : `1px solid ${SD.gray200}` }}>
            <dt style={{ order: 2, fontSize: 12, color: SD.gray600 }}>{label}</dt>
            <dd style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: first ? 4 : 0, fontSize: 20, fontWeight: 700, color: SD.gray900 }}>{children}</dd>
        </div>
    );
}

function ReviewCard({ review: r, on, count, busy, onHelpful }: { review: DesktopReview; on: boolean; count: number; busy: boolean; onHelpful: () => void }) {
    const img = r.images[0];
    return (
        <article style={{ padding: 16, borderRadius: 18, border: `1px solid ${SD.gray200}`, background: SD.white, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <header style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ReviewAvatar index={r.order} size={40} />
                <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <strong style={{ fontSize: 14, color: SD.gray900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.author} 님</strong>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <ReviewStars rating={r.rating} size={11} gap={0} />
                        <span style={{ fontSize: 11, color: SD.gray500 }}>{r.date}</span>
                    </span>
                </span>
                <span style={{ flex: 'none', height: 24, padding: '0 8px', borderRadius: 9999, background: SD.gray100, fontSize: 11, fontWeight: 700, color: SD.gray800, display: 'inline-flex', alignItems: 'center', maxWidth: 120, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.productName}</span>
            </header>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {r.title && <strong style={{ fontSize: 15, lineHeight: 1.4, color: SD.gray900, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.title}</strong>}
                    <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: SD.gray800, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden', whiteSpace: 'pre-line' }}>{r.content}</p>
                </div>
                {img && (
                    <Link to={`/reviews/${r.id}`} aria-label={`${r.author} 님 후기 보기`} style={{ position: 'relative', flex: 'none', width: 84, height: 84, borderRadius: 12, overflow: 'hidden', background: SD.gray100 }}>
                        <MPhoto src={img} alt={`${r.author} 님의 여행 사진`} sizes="84px" />
                    </Link>
                )}
            </div>
            <footer style={{ paddingTop: 10, borderTop: `1px solid ${SD.gray100}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <HelpfulButton on={on} count={count} busy={busy} onClick={onHelpful} height={36} fontSize={12} iconSize={15} gap={5} />
                <Link to={`/reviews/${r.id}`} style={{ fontSize: 13, fontWeight: 700, color: SD.gray900, textDecoration: 'none', minHeight: 36, display: 'inline-flex', alignItems: 'center' }}>자세히 보기</Link>
            </footer>
        </article>
    );
}
