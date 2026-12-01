import { useMemo, useState } from 'react';
import { useReviewOptions } from '../../hooks/useReviewOptions';
import { useReviewTour } from '../reviews-desktop/reviewsData';
import { useReviewDetail } from '../reviews-mobile/useReviewDetail';
import { REVIEW_HERO_IMAGES, reviewBody, reviewHeadline, useGoLogin } from './reviewSeed';

/**
 * 후기 상세(PC·모바일 공용): 자료·도움이 돼요·댓글·링크 복사와 디자인 본문 순서(문단 → 인용 → 사진 → 문단).
 * 서버 호출은 예전 상세와 같은 useReviewDetail이다.
 */
export function useReviewArticle(id: string) {
    const detail = useReviewDetail(id);
    const { review } = detail;
    const options = useReviewOptions();
    const tour = useReviewTour(review?.productId ?? '', review?.productName ?? '');
    const goLogin = useGoLogin();
    const [comment, setComment] = useState('');
    const [copied, setCopied] = useState(false);

    const view = useMemo(() => {
        if (!review) return null;
        const headline = reviewHeadline(review);
        const companion = options.companions.find((o) => o.id === review.companion)?.label || '';
        return {
            headline,
            body: reviewBody(review, headline),
            meta: [review.date, companion].filter(Boolean).join(' · '),
        };
    }, [review, options.companions]);

    const sameTour = review ? detail.more.filter((r) => r.productName === review.productName) : [];

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        } catch (e) {
            console.error('Copy failed:', e);
        }
    };

    const like = async () => {
        if (!detail.me) return goLogin();
        await detail.toggleHelpful();
    };

    const submitComment = async () => {
        if (!comment.trim()) return;
        if (!detail.me) return goLogin();
        if (await detail.postComment(comment)) setComment('');
    };

    return {
        ...detail,
        view,
        tour: review
            ? {
                  name: tour?.name || review.productName,
                  image: tour?.image || review.images[0] || REVIEW_HERO_IMAGES[0],
                  href: tour ? `/products/${tour.id}` : '/products',
              }
            : null,
        sameTour,
        comment,
        setComment,
        submitComment,
        copied,
        copyLink,
        like,
    };
}
