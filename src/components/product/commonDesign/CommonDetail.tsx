import { useMemo, useRef, type ReactNode } from 'react';
import type { TourProduct } from '../../../types/product';
import { useDesktopReviews, type DesktopReview } from '../../reviews-desktop/reviewsData';
import { ScaledDesign } from '../designTemplates/DesignBlockView';
import type { ItineraryBlock } from '../designTemplates/itineraryDayModel';
import { groupItinerary } from '../detail/productDetailData';
import { AndSection, EndingSection, ExperienceSection, MomentSection, NightSection, PerkSection, PlaceSection, ReviewWallSection } from './ClosingSections';
import { CompareSection } from './CompareSection';
import { CourseSection } from './CourseSection';
import { BrandSection, CoverSection, PillarSection, ReasonSection, WorrySection } from './IntroSections';
import { PC_KIT, PHONE_KIT } from './kit';
import { useReveal } from './motion';
import { pickReviews } from './reviewPicks';
import { CarSection, MealSection, StaySection } from './StaySections';
import { buildCommonTour, hasSeparateDriver, type CommonTour } from './tourModel';
import './commonDesign.css';

/**
 * 모든 상품이 함께 쓰는 상세 디자인(2026-12-24 오너 요청, Claude Design ‘상품 상세’).
 * 비교표 → [상품 소개 접기 안] 표지·이유·숙소·차량·식사·코스·여행지·체험·후기·특전 → 일정표 아래 ‘특별한 순간’.
 * 상품마다 다른 제목·여행지·사진·숙소는 저장된 일정으로 tourModel.ts가 만든다. 새로 등록한 상품도 그대로 적용된다.
 */
function Frame({ compact, children }: { compact: boolean; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    useReveal(ref);
    return <ScaledDesign canvasWidth={compact ? 430 : 860}><div ref={ref} className={`ctd${compact ? ' is-phone' : ''}`}>{children}</div></ScaledDesign>;
}

export function useCommonTour(product: TourProduct): CommonTour {
    return useMemo(() => {
        const { days } = groupItinerary(product);
        return buildCommonTour(product, days.map((day) => ({ dayInfo: day.info, events: day.events as ItineraryBlock[] })));
    }, [product]);
}

/** 여행의 품질 비교표 */
export function CommonCompare({ compact = false }: { compact?: boolean }) {
    const { reviews } = useDesktopReviews();
    return <Frame compact={compact}><CompareSection k={compact ? PHONE_KIT : PC_KIT} reviewCount={reviews.length} /></Frame>;
}

const REVIEW_LABEL = { gobi: '고비사막', central: '중앙몽골', khuvsgul: '홉스골', trekking: '트레킹', golf: '골프' };

/** 상품 소개 접기 안의 디자인 */
export function CommonIntro({ product, tour, reviews, compact = false }: { product: TourProduct; tour: CommonTour; reviews: DesktopReview[]; compact?: boolean }) {
    const { reviews: all } = useDesktopReviews();
    const k = compact ? PHONE_KIT : PC_KIT;
    const wall = useMemo(() => pickReviews(reviews, all, REVIEW_LABEL[tour.region]), [reviews, all, tour.region]);
    const stayWord = tour.stay.kind === 'luxury' || tour.stay.kind === 'standard' ? '게르' : '숙소';
    return (
        <Frame compact={compact}>
            <CoverSection k={k} cover={tour.cover} />
            <ReasonSection k={k} reasons={tour.reasons} worries={tour.worries} stayWord={stayWord} />
            <BrandSection k={k} brand={tour.brand} />
            <WorrySection k={k} />
            <PillarSection k={k} stayWord={stayWord} road={tour.road} />
            <StaySection k={k} stay={tour.stay} />
            <CarSection k={k} separateDriver={hasSeparateDriver(tour.region)} />
            <MealSection k={k} meals={tour.meals} />
            {tour.course.days.length > 0 && <CourseSection k={k} course={tour.course} />}
            <AndSection k={k} />
            {tour.night && <NightSection k={k} />}
            {tour.places.tiles.length > 0 && <PlaceSection k={k} places={tour.places} />}
            <EndingSection k={k} ending={tour.ending} />
            {tour.experiences.items.length > 0 && <ExperienceSection k={k} experiences={tour.experiences} />}
            {wall && <ReviewWallSection k={k} wall={wall} />}
            {tour.perks.length > 1 && <PerkSection k={k} perks={tour.perks} count={tour.perkCount} />}
        </Frame>
    );
}

/** 일정표 아래 사진 모음 ‘특별한 순간’ */
export function CommonMoments({ tour, compact = false }: { tour: CommonTour; compact?: boolean }) {
    if (tour.moments.left.length < 3) return null;
    return <Frame compact={compact}><MomentSection k={compact ? PHONE_KIT : PC_KIT} moments={tour.moments} /></Frame>;
}
