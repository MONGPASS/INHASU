import { Link } from 'react-router-dom';
import { SEO } from '../seo/SEO';
import { SD } from '../site-seed/seed';
import { MobileShell } from '../mobile/MobileShell';
import { ArticleBody, AuthorRow, Comments, HelpfulBox, PrevNext, SameTourCard, TourCard, TourPill } from '../reviews-seed/ReviewArticleParts';
import { useReviewArticle } from '../reviews-seed/useReviewArticle';

/** 디자인 ‘여행 후기 상세 — 모바일’: 본문 → 이 후기의 투어 → 같은 투어 다른 후기. */
export function ReviewDetailMobile({ id }: { id: string }) {
    const a = useReviewArticle(id);
    const { review, view } = a;

    return (
        <MobileShell navRow>
            {!review || !view ? (
                <div style={{ padding: '80px 20px', textAlign: 'center', color: SD.gray600, fontSize: 15 }}>
                    {a.loading ? '후기를 불러오고 있어요…' : (
                        <>
                            <p style={{ margin: '0 0 16px' }}>후기를 찾을 수 없어요.</p>
                            <Link to="/reviews" style={{ color: SD.gray900, fontWeight: 700 }}>여행 후기로 돌아가기</Link>
                        </>
                    )}
                </div>
            ) : (
                <>
                    <SEO title={`${review.author} 님의 ${review.productName} 후기`} description={review.content.slice(0, 120)} canonical={`/reviews/${review.id}`} />
                    <article style={{ padding: '20px 20px 0' }}>
                        <TourPill review={review} />
                        <h1 style={{ margin: '14px 0 20px', fontSize: 24, lineHeight: 1.4, fontWeight: 700, letterSpacing: -0.6, color: SD.gray900, wordBreak: 'keep-all' }}>“{view.headline}”</h1>
                        <AuthorRow a={a} review={review} compact />
                        <ArticleBody review={review} body={view.body} compact />
                        <HelpfulBox a={a} review={review} compact />
                        <Comments a={a} />
                        <PrevNext a={a} compact />
                    </article>
                    <div style={{ padding: '32px 20px 0' }}>
                        <TourCard a={a} review={review} />
                    </div>
                    <div style={{ padding: '16px 20px 40px' }}>
                        <SameTourCard a={a} review={review} />
                    </div>
                </>
            )}
        </MobileShell>
    );
}
