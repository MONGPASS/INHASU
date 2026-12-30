import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { KAKAO_CHANNEL_CHAT_URL } from '../../constants/company';
import { useWishlist } from '../../hooks/useWishlist';
import { ResponsiveProductImage } from '../common/ResponsiveProductImage';
import { cleanTitle, won } from '../desktop-primitives/mwTokens';
import { ConnectSection } from '../home/ConnectSection';
import { MobileShell } from '../mobile/MobileShell';
import { useMobileShell } from '../mobile/mobileShellContext';
import { DetailBlocks, OverviewBody, PhotoOverlay, ProductComparisonBanner } from '../product/detail/DetailParts';
import { CommonCompare, CommonIntro, CommonMoments, useCommonTour } from '../product/commonDesign/CommonDetail';
import { usesCommonDesign } from '../product/commonDesign/usesCommonDesign';
import { DesignItinerary } from '../product/designTemplates/DesignItinerary';
import {
    detailFlags, detailTabs, summariseReviews, tourFacts, tourGallery, tourImageAlt, usePopularTours, useRelatedTours, useSectionTabs, useTourFaqItems, useTourPricing, useTourReviews,
    type ShareResult, type TourDetailViewProps, type TourPricing,
    hasIncludedLists,
} from '../product/detail/productDetailData';
import { CollapsibleDetail, DesignIncludedFolds, FaqFolds, IncludedFolds, RelatedRow, SectionTitle, photoShape } from '../product/detail/TourDetailSections';
import { NoticeSection, ReviewSection, TourPriceTable } from '../product/detail/TourDetailBlocks';
import { PriceIncludesNote } from '../product/detail/PriceIncludesNote';
import { SD, SIcon } from '../site-seed/seed';
import { TourTypeBadge } from '../tours-desktop/TourTypeBadge';
import { durationLabel } from '../tours-mobile/tourListFilters';

const TAB_ROW_H = 46;

/**
 * 휴대폰 투어 상품 상세(Claude Design ‘투어 상품 상세 — 모바일’, 2026-11-26). PC와 따로 그리는 휴대폰 전용 화면이다.
 * 뒤로 가기 줄(‘투어 상품 상세’ · 공유) → 넘기는 사진(1 / N) → 꼬리표 · 이름 → 2열 정보 → 붙는 목차
 * → 투어 소개 · 상세 정보(접기) · 일정 · 포함/불포함 · 후기(같은 지역 후기 포함) · FAQ → 함께 본 상품 · 비슷한 상품 → 문의 구역.
 * 아래 예약 줄은 조금 내리면 올라오고, 누르면 인원·결제 금액 시트가 펼쳐진다(하단 메뉴 자리를 대신한다).
 */
export function ProductDetailMobile(props: TourDetailViewProps) {
    const { product, onBook, onShare } = props;
    const pricing = useTourPricing(product);
    const wishlist = useWishlist();
    const fav = wishlist.has(product.id);
    const toggleFav = props.previewNotice ?? (() => wishlist.toggle(product));
    const [shared, setShared] = useState<ShareResult>(null);

    // 다른 투어 상세에서 넘어와도 맨 위에서 시작한다.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const share = async () => {
        const result = await onShare();
        if (result === 'copied') {
            setShared(result);
            window.setTimeout(() => setShared(null), 2000);
        }
    };

    return (
        <MobileShell title="투어 상품 상세" headerScrolls
            titleAction={(
                <button type="button" onClick={share} aria-label={shared === 'copied' ? '링크 복사됨' : '공유'}
                    style={{ width: 44, height: 44, border: 'none', background: 'transparent', color: shared ? SD.mint700 : SD.gray900, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}>
                    <SIcon name="share" size={22} stroke={1.7} />
                </button>
            )}
            bottomBar={<BookingBarMobile pricing={pricing} fav={fav} onFav={toggleFav} onBook={onBook} />}>
            <TourDetailBody {...props} pricing={pricing} />
        </MobileShell>
    );
}

function TourDetailBody({ product, reviews, pricing }: TourDetailViewProps & { pricing: TourPricing }) {
    const navigate = useNavigate();
    const { stickyTop } = useMobileShell();
    const tabs = useMemo(() => detailTabs(product), [product]);
    const { active, pick } = useSectionTabs(tabs, stickyTop + TAB_ROW_H + 14);
    const summary = useMemo(() => summariseReviews(reviews), [reviews]);
    const shownReviews = useTourReviews(product, summary.list);
    const tour = useCommonTour(product);
    const common = usesCommonDesign(product);
    const gallery = useMemo(() => tourGallery(product), [product]);
    const faq = useTourFaqItems(product);
    const flags = detailFlags(product);
    const facts = tourFacts(product, pricing.minPeople, false);
    const popular = usePopularTours(product.id, 10);
    const similar = useRelatedTours(product.id, product.category, 10);
    const [photosOpen, setPhotosOpen] = useState(false);
    const [detailOpen, setDetailOpen] = useState(false);
    const title = cleanTitle(product.name) || product.name;
    const chips = [product.category, durationLabel(product.duration)].filter(Boolean);


    return (
        <div style={{ background: SD.white, color: SD.gray900, paddingBottom: 40 }}>
            <PhotoCarousel images={gallery} name={product.name} onOpen={() => setPhotosOpen(true)} />

            <div style={{ padding: '20px 20px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(product.packageType || chips.length > 0) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        <TourTypeBadge type={product.packageType} inline />
                        {chips.map((c) => <span key={c} style={{ ...CHIP, background: SD.gray100, color: SD.gray700 }}>{c}</span>)}
                    </div>
                )}
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, lineHeight: 1.4, color: SD.gray900, wordBreak: 'keep-all' }}>{title}</h1>
            </div>

            {facts.length > 0 && (
                <ul style={{ margin: '16px 20px 0', padding: '16px 0 0', borderTop: `1px solid ${SD.gray100}`, listStyle: 'none', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 8px' }}>
                    {facts.map((f) => (
                        <li key={f.label} style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, fontSize: 13, color: SD.gray700 }}>
                            <span style={{ width: 32, height: 32, borderRadius: 9999, background: SD.gray50, color: SD.gray700, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={f.d} /></svg>
                            </span>
                            <span style={{ minWidth: 0, wordBreak: 'keep-all' }}>{f.label === '최소 인원' ? `최소 인원 ${f.value.replace('~', '')}부터` : f.value}</span>
                        </li>
                    ))}
                </ul>
            )}

            <nav aria-label="상품 정보 목차" data-noscroll=""
                style={{ position: 'sticky', top: stickyTop, zIndex: 15, marginTop: 24, background: SD.white, borderTop: `8px solid ${SD.gray50}`, borderBottom: `1px solid ${SD.gray200}`, display: 'flex', overflowX: 'auto', scrollbarWidth: 'none', padding: '0 12px' }}>
                {tabs.map((t) => {
                    const on = t.id === active;
                    return (
                        <a key={t.id} href={`#${t.id}`} aria-current={on ? 'location' : undefined} onClick={(e) => { e.preventDefault(); pick(t.id); }}
                            style={{ flex: 'none', height: TAB_ROW_H, padding: '0 10px', display: 'inline-flex', alignItems: 'center', fontSize: 14, fontWeight: on ? 700 : 400, color: on ? SD.gray900 : SD.gray600,
                                borderBottom: `2px solid ${on ? SD.gray900 : 'transparent'}`, textDecoration: 'none', boxSizing: 'border-box', whiteSpace: 'nowrap' }}>
                            {t.label}
                        </a>
                    );
                })}
            </nav>

            <section style={{ padding: '28px 0 0' }}>
                <div style={{ padding: '0 20px' }}>
                    <SectionTitle id="td-about" compact marginBottom={14}>투어 소개</SectionTitle>
                    <OverviewBody product={product} compact />
                </div>
                {/* 모든 상품 공통 디자인(commonDesign): 비교표 → 접히는 상품 소개. 관리자가 올린 상세 사진이 있으면 그 앞에 */}
                {common ? <div style={{ marginTop: 20 }}><CommonCompare compact /></div> : <ProductComparisonBanner compact />}
                {(common || flags.hasDetail) && <div style={{ marginTop: 20 }}>
                    <CollapsibleDetail compact open={detailOpen} onToggle={() => setDetailOpen(!detailOpen)}>
                        {/* 상세 그림은 화면 끝까지(DetailBlocks compact가 좌우 -16px로 넓히므로 그만큼 되돌린다) */}
                        {flags.hasDetail && <div style={{ padding: '0 16px' }}><DetailBlocks product={product} compact withItinerary={false} part="intro" /></div>}
                        {common && <CommonIntro product={product} tour={tour} reviews={shownReviews} compact />}
                    </CollapsibleDetail>
                </div>}
            </section>

            {flags.hasItinerary && (
                <section style={{ padding: '36px 20px 0' }}>
                    <SectionTitle id="td-plan" compact marginBottom={14}>일정</SectionTitle>
                    <div data-itinerary-design style={{ margin: '0 -20px' }}><DesignItinerary product={product} variant="mobile" collapsible /></div>
                    {common && <div style={{ margin: '20px -20px 0' }}><CommonMoments tour={tour} compact /></div>}
                </section>
            )}

            {flags.hasIncluded && (
                <section style={{ padding: '32px 20px 0' }}>
                    <SectionTitle id="td-incl" compact marginBottom={0}>포함 사항</SectionTitle>
                    {/* 상품 수정 ‘포함/불포함’ 탭의 목록이 있으면 그것을, 없을 때만 디자인 틀의 17 포함/불포함 값을 같은 접기 모양으로 */}
                    {flags.designIncluded && !hasIncludedLists(product) ? <DesignIncludedFolds product={product} compact /> : <IncludedFolds product={product} compact />}
                </section>
            )}

            {flags.hasPrice && (
                <section style={{ padding: '36px 20px 0' }}>
                    <SectionTitle id="td-price" compact marginBottom={0}>투어 가격</SectionTitle>
                    {/* 줄을 누르면 아래 예약 줄의 인원·금액이 바뀐다(같은 pricing) */}
                    <TourPriceTable pricing={pricing} compact note={common && <PriceIncludesNote product={product} compact />} />
                </section>
            )}

            <section style={{ padding: '36px 20px 0' }}>
                <SectionTitle id="td-rev" compact marginBottom={16}
                    right={<a href="/reviews" onClick={(e) => { e.preventDefault(); navigate('/reviews'); }} style={{ fontSize: 13, color: SD.gray700, textDecoration: 'none', whiteSpace: 'nowrap' }}>전체 보기 ›</a>}>
                    여행 후기
                </SectionTitle>
                <ReviewSection reviews={shownReviews} productId={product.id} compact />
            </section>

            {flags.hasNotice && (
                <section style={{ padding: '36px 20px 0' }}>
                    <SectionTitle id="td-notice" compact marginBottom={0}>유의 사항</SectionTitle>
                    {/* 모든 상품 공통 유의사항(상품 수정 ‘유의사항’ 탭) */}
                    <NoticeSection product={product} compact />
                </section>
            )}

            <section style={{ padding: '36px 20px 0' }}>
                <SectionTitle id="td-faq" compact marginBottom={4}>자주 묻는 질문</SectionTitle>
                {/* 이 상품 질문 → 모든 상품 공통 질문(상품 수정 ‘FAQ’ 탭) */}
                <FaqFolds items={faq} compact />
            </section>

            {popular.length > 0 && <div style={{ paddingTop: 40 }}><RelatedRow title="다른 여행자가 함께 본 상품" tours={popular} compact /></div>}
            {similar.length > 0 && <div style={{ paddingTop: 40 }}><RelatedRow title="비슷한 상품과 비교해보세요" tours={similar} compact /></div>}

            <div aria-hidden="true" style={{ height: 44 }} />
            <ConnectSection compact />

            {photosOpen && <PhotoOverlay title={title} images={gallery} onClose={() => setPhotosOpen(false)} />}
        </div>
    );
}

const CHIP: CSSProperties = { height: 24, padding: '0 8px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', boxSizing: 'border-box' };

/** 화면 너비 사진을 손가락으로 넘긴다(4:3). 오른쪽 아래 ‘1 / N’, 사진을 누르면 전체 사진. */
function PhotoCarousel({ images, name, onOpen }: { images: string[]; name: string; onOpen: () => void }) {
    const [index, setIndex] = useState(0);
    if (images.length === 0) {
        return <div style={{ aspectRatio: '4 / 3', background: SD.gray100, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: SD.gray600 }}>사진 준비 중입니다</div>;
    }
    return (
        <div role="region" aria-roledescription="carousel" aria-label="상품 사진" style={{ position: 'relative', background: SD.gray100 }}>
            <div data-noscroll=""
                onScroll={(e) => {
                    const el = e.currentTarget;
                    const i = Math.round(el.scrollLeft / (el.clientWidth || 1));
                    if (i !== index) setIndex(i);
                }}
                style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none' }}>
                {images.map((img, i) => (
                    <button key={i} type="button" onClick={onOpen} aria-label={`사진 ${i + 1} 크게 보기`}
                        style={{ position: 'relative', flex: '0 0 100%', aspectRatio: '4 / 3', padding: 0, border: 0, background: SD.gray100, scrollSnapAlign: 'start', cursor: 'pointer' }}>
                        <ResponsiveProductImage src={img} alt={tourImageAlt(name, i)} sizes={`${Math.ceil(Math.max(100, 75 * photoShape(img)))}vw`} loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'auto'} decoding="async"
                            onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </button>
                ))}
            </div>
            {images.length > 1 && (
                <span aria-live="polite" style={{ position: 'absolute', right: 12, bottom: 12, height: 24, padding: '0 10px', borderRadius: 9999, background: 'rgba(0,0,0,0.55)', color: SD.white, fontSize: 12, fontWeight: 500,
                    display: 'flex', alignItems: 'center', fontVariantNumeric: 'tabular-nums', pointerEvents: 'none' }}>
                    {Math.min(index, images.length - 1) + 1} / {images.length}
                </span>
            )}
        </div>
    );
}

/**
 * 아래 예약 줄(디자인 ‘투어 상품 상세 — 모바일’ 2026-11-27 갱신): 조금 내리면 올라온다.
 * 줄에는 카카오톡 상담 · 찜 · 예약하기(알약 모양 민트) 세 단추만 있고, 위 가운데의 작은 손잡이를 누르면 예약 인원·금액 판이 펼쳐진다
 * (성인 n명 기준 1인 가격 · −/+ · ‘인원별 요금’ 말풍선 · 지금 결제할 예약금 · 총 여행 금액 · 잔금). 예약하기는 바로 예약 화면으로 간다.
 */
function BookingBarMobile({ pricing, fav, onFav, onBook }: { pricing: TourPricing; fav: boolean; onFav: () => void; onBook: () => void }) {
    const { options, people, unit, total, depositPer, localPer } = pricing;
    const [show, setShow] = useState(false);
    const [sheet, setSheet] = useState(false);
    const [rates, setRates] = useState(false);
    const deposit = depositPer * people;
    const balance = localPer > 0 ? localPer * people : Math.max(0, total - deposit);
    const visible = show || sheet;

    useEffect(() => {
        const onScroll = () => setShow(window.scrollY > 380);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        if (!sheet) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [sheet]);

    const toggleSheet = () => { setSheet(!sheet); setRates(false); };

    return (
        <div aria-hidden={!visible} style={{ position: 'sticky', bottom: 0, zIndex: 30, transform: visible ? 'translateY(0)' : 'translateY(110%)', opacity: visible ? 1 : 0, pointerEvents: visible ? 'auto' : 'none',
            visibility: visible ? 'visible' : 'hidden', transition: 'transform 0.3s ease, opacity 0.3s ease, visibility 0.3s' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: -1, position: 'relative', zIndex: 2 }}>
                <button type="button" onClick={toggleSheet} aria-expanded={sheet} aria-label="예약 인원·금액 보기"
                    style={{ width: 56, height: 20, padding: 0, border: `1px solid ${SD.gray200}`, borderBottom: 'none', borderRadius: '10px 10px 0 0', background: SD.white, color: SD.gray600,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: sheet ? 'rotate(180deg)' : 'none' }}>
                        <path d="M6 15l6-6 6 6" />
                    </svg>
                </button>
            </div>
            <div style={{ background: SD.white, borderTop: `1px solid ${SD.gray200}`, boxShadow: '0 -8px 24px rgba(0,0,0,0.06)' }}>
                {sheet && (
                    <div style={{ padding: '18px 20px 4px' }}>
                        <p style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700, color: SD.gray900 }}>예약 인원</p>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                            <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                <span style={{ fontSize: 12, color: SD.gray600 }}>성인 · {people}명 기준 1인</span>
                                <strong style={{ fontSize: 18, color: SD.gray900, fontVariantNumeric: 'tabular-nums' }}>{won(unit)}</strong>
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                <button type="button" aria-label="인원 줄이기" onClick={pricing.dec} disabled={!pricing.canDec} style={{ ...STEP, color: pricing.canDec ? SD.gray900 : SD.gray400 }}>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 12h12" /></svg>
                                </button>
                                <strong aria-live="polite" aria-label={`${people}명`} style={{ minWidth: 20, textAlign: 'center', fontSize: 18, color: SD.gray900, fontVariantNumeric: 'tabular-nums' }}>{people}</strong>
                                <button type="button" aria-label="인원 늘리기" onClick={pricing.inc} disabled={!pricing.canInc} style={{ ...STEP, color: pricing.canInc ? SD.gray900 : SD.gray400 }}>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 6v12M6 12h12" /></svg>
                                </button>
                            </span>
                        </div>
                        {options.length > 1 && (
                            <div style={{ position: 'relative', marginTop: 10 }}>
                                <button type="button" onClick={() => setRates(!rates)} aria-expanded={rates}
                                    style={{ height: 28, padding: '0 10px', borderRadius: 9999, border: `1px solid ${SD.gray200}`, background: SD.white, fontFamily: 'inherit', fontSize: 12, fontWeight: 700, color: SD.gray700,
                                        display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
                                    인원별 요금
                                </button>
                                {rates && (
                                    <div role="dialog" aria-label="인원별 1인 요금"
                                        style={{ position: 'absolute', left: 0, bottom: 36, zIndex: 5, width: 260, padding: '14px 14px 10px', borderRadius: 14, background: SD.white, border: `1px solid ${SD.gray200}`, boxShadow: '0 12px 28px rgba(0,0,0,0.14)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                                            <strong style={{ fontSize: 13, color: SD.gray900 }}>인원별 1인 요금</strong>
                                            <button type="button" aria-label="닫기" onClick={() => setRates(false)}
                                                style={{ width: 28, height: 28, marginRight: -6, border: 'none', background: 'transparent', color: SD.gray500, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}>
                                                <SIcon name="close" size={14} stroke={2} />
                                            </button>
                                        </div>
                                        {options.map((o) => {
                                            const on = o.people === people;
                                            return (
                                                <button key={o.people} type="button" onClick={() => pricing.setPeople(o.people)} aria-pressed={on}
                                                    style={{ width: '100%', height: 34, padding: '0 8px', margin: '0 -8px', boxSizing: 'content-box', border: 'none', borderRadius: 8, background: on ? SD.gray100 : 'transparent', fontFamily: 'inherit',
                                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', fontSize: 13, fontWeight: on ? 700 : 500, color: on ? SD.gray900 : SD.gray700 }}>
                                                    <span>{o.people}명 시 1인 요금</span>
                                                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>{won(o.pricePerPerson)}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                        <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${SD.gray100}` }}>
                            {depositPer > 0 ? (
                                <>
                                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                                        <span style={{ fontSize: 15, fontWeight: 700, color: SD.gray900 }}>지금 결제할 예약금</span>
                                        <strong style={{ fontSize: 22, color: SD.mint600, fontVariantNumeric: 'tabular-nums' }}>{won(deposit)}</strong>
                                    </div>
                                    <div style={{ marginTop: 12, padding: '12px 14px', borderRadius: 10, background: SD.gray50, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                                            <span style={{ color: SD.gray600 }}>총 여행 금액</span>
                                            <span style={{ color: SD.gray800, fontVariantNumeric: 'tabular-nums' }}>{won(total)}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                                            <span style={{ color: SD.gray600 }}>잔금 · 현지에서 현금 결제</span>
                                            <span style={{ color: SD.gray800, fontVariantNumeric: 'tabular-nums' }}>{won(balance)}</span>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                // 예약금·잔금을 넣지 않은 상품은 총액만
                                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                                    <span style={{ fontSize: 15, fontWeight: 700, color: SD.gray900 }}>총 여행 금액</span>
                                    <strong style={{ fontSize: 22, color: SD.gray900, fontVariantNumeric: 'tabular-nums' }}>{won(total)}</strong>
                                </div>
                            )}
                        </div>
                    </div>
                )}
                <div style={{ padding: '10px 16px calc(14px + env(safe-area-inset-bottom))', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <a href={KAKAO_CHANNEL_CHAT_URL} target="_blank" rel="noopener noreferrer" aria-label="카카오톡 상담" style={{ ...ROUND, textDecoration: 'none' }}>
                        <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: 8, background: '#FEE500', color: '#3C1E1E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M12 4C7 4 3 7.1 3 11c0 2.4 1.6 4.6 4 5.9L6.3 20l3.9-2.3c.6.1 1.2.1 1.8.1 5 0 9-3.1 9-7s-4-6.8-9-6.8z" /></svg>
                        </span>
                    </a>
                    <button type="button" onClick={onFav} aria-pressed={fav} aria-label={fav ? '찜 목록에서 삭제' : '찜하기'} style={{ ...ROUND, padding: 0, cursor: 'pointer' }}>
                        <HeartIcon on={fav} />
                    </button>
                    <button type="button" onClick={onBook}
                        style={{ flex: '1 1 auto', height: 52, border: 'none', borderRadius: 9999, background: SD.mint500, color: SD.white, fontFamily: 'inherit', fontSize: 16, fontWeight: 700,
                            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                        예약하기
                    </button>
                </div>
            </div>
        </div>
    );
}

function HeartIcon({ on }: { on: boolean }) {
    return (
        <span style={{ display: 'flex', color: on ? SD.red : SD.gray900 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" />
            </svg>
        </span>
    );
}

/** 예약 판의 −/+ 동그라미 */
const STEP: CSSProperties = { width: 36, height: 36, borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, cursor: 'pointer' };
/** 예약 줄의 동그란 단추(카카오톡 상담 · 찜) */
const ROUND: CSSProperties = { flex: 'none', width: 48, height: 48, boxSizing: 'border-box', borderRadius: 9999, border: `1px solid ${SD.gray200}`, background: SD.white, display: 'flex', alignItems: 'center', justifyContent: 'center' };

/** 불러오는 동안 화면 모양대로 보이는 자리. */
export function ProductDetailMobileSkeleton() {
    const bar = (w: string | number, h: number, r = 8): CSSProperties => ({ width: w, height: h, borderRadius: r, background: SD.gray100, flexShrink: 0 });
    return (
        <div aria-busy="true" aria-label="불러오는 중" style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 40 }}>
            <span style={{ aspectRatio: '4 / 3', background: SD.gray100 }} />
            <div style={{ padding: '8px 20px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                    <span style={bar(56, 24, 6)} />
                    <span style={bar(72, 24, 6)} />
                    <span style={bar(56, 24, 6)} />
                </div>
                <span style={bar('88%', 24)} />
                <span style={bar('56%', 24)} />
                <span style={bar('100%', 80, 12)} />
            </div>
        </div>
    );
}
