import { Link } from 'react-router-dom';
import { SEO } from '../seo/SEO';
import { SD, SD_CONTAINER } from '../site-seed/seed';
import { ArticleBody, AuthorRow, Comments, HelpfulBox, PrevNext, SameTourCard, TourCard, TourPill } from '../reviews-seed/ReviewArticleParts';
import { useReviewArticle } from '../reviews-seed/useReviewArticle';

/** 디자인 ‘여행 후기 상세’(PC): 본문(최대 720) + 오른쪽 붙는 칸(이 후기의 투어 · 같은 투어 다른 후기). */
export function ReviewDetailDesktop({ id }: { id: string }) {
    const a = useReviewArticle(id);
    const { review, view } = a;

    if (!review || !view) {
        return (
            <main style={{ ...SD_CONTAINER, padding: '120px 32px', textAlign: 'center', color: SD.gray600, fontSize: 15 }}>
                {a.loading ? '후기를 불러오고 있어요…' : (
                    <>
                        <p style={{ margin: '0 0 16px' }}>후기를 찾을 수 없어요.</p>
                        <Link to="/reviews" style={{ color: SD.gray900, fontWeight: 700 }}>여행 후기로 돌아가기</Link>
                    </>
                )}
            </main>
        );
    }

    return (
        <main style={{ background: SD.white }}>
            <SEO title={`${review.author} 님의 ${review.productName} 후기`} description={review.content.slice(0, 120)} canonical={`/reviews/${review.id}`} />
            <div style={{ ...SD_CONTAINER, paddingTop: 20, paddingBottom: 104 }}>
                <nav aria-label="현재 위치" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: SD.gray600 }}>
                    <Link to="/" style={{ color: SD.gray600, textDecoration: 'none' }}>홈</Link>
                    <span aria-hidden="true">›</span>
                    <Link to="/reviews" style={{ color: SD.gray600, textDecoration: 'none' }}>여행 후기</Link>
                    <span aria-hidden="true">›</span>
                    <span style={{ color: SD.gray900, fontWeight: 700 }}>{review.author} 님의 후기</span>
                </nav>
                <div style={{ marginTop: 32, display: 'flex', flexWrap: 'wrap', gap: '48px 64px', alignItems: 'flex-start' }}>
                    <article style={{ flex: '1 1 560px', minWidth: 0, maxWidth: 720 }}>
                        <TourPill review={review} />
                        <h1 style={{ margin: '18px 0 24px', fontSize: 36, lineHeight: 1.35, fontWeight: 700, letterSpacing: -0.6, color: SD.gray900, wordBreak: 'keep-all' }}>“{view.headline}”</h1>
                        <AuthorRow a={a} review={review} />
                        <ArticleBody review={review} body={view.body} />
                        <HelpfulBox a={a} review={review} />
                        <Comments a={a} />
                        <PrevNext a={a} />
                    </article>
                    <aside style={{ flex: '0 1 320px', minWidth: 280, position: 'sticky', top: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <TourCard a={a} review={review} />
                        <SameTourCard a={a} review={review} />
                    </aside>
                </div>
            </div>
        </main>
    );
}
