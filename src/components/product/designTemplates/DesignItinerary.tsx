import React, { useMemo, useState } from 'react';
import { stripDayLabelReading } from '../../../utils/dayLabel';
import type { DayInfoContent, TimelineContent, TourProduct } from '../../../types/product';
import { ImageLightbox } from '../../common/ImageLightbox';
import { ResponsiveProductImage } from '../../common/ResponsiveProductImage';
import { ScaledDesign } from './DesignBlockView';
import { activityIcons } from './itineraryIcons';
import { buildDayViews, isNone, isWinterTour, joinShortLines, stayView, type DayGroup, type DayView, type ItineraryBlock } from './itineraryDayModel';
import { arrangeDayPhotos, cardRows, itineraryPhotoSet, type DayPhotos, type PhotoScene } from './itineraryPhotos';
import { shownInCommonDesign } from '../commonDesign/shownPhotos';
import { StayPopup } from './StayPopup';
import './DesignItinerary.css';

/**
 * 상품 일정표 — Claude Design ‘여행지별 일정표’(여행지 · 홉스골 호수 등, PC 860px / 모바일 430px).
 * 상품 「일정」 탭의 블록(dayInfo / timeline / image / slide)을 그대로 읽어 일차마다
 * [제목·한 줄 소개·소개 글] → [큰 사진 1 + 작은 사진 2] → [영문 지명·식사·숙소 | 그날 일정] → [활동 아이콘]
 * → [안내] → [큰 장면 → 사진 카드 → 밤하늘 장면] → [TIP] 순으로 그린다. 자료가 없는 구역은 빠진다.
 * 사진은 itineraryPhotos.ts가 여행지·활동에 맞는 고해상도 사진으로 고르고, 짧은 항목은 한 줄에 모은다(2026-12-24 오너 요청).
 * 새로 만들거나 불러온 일정도 같은 블록이라 손댈 것 없이 이 디자인으로 나온다. 값 계산은 itineraryDayModel.ts.
 * 색은 오너 디자인 값 그대로 쓴다(사이트 토큰으로 바꾸지 말 것).
 */

const MINT = '#06C4A0';
const TEAL = '#029F85';
const HEAD = '#1f1f1f';
const INK = '#2b2b2b';
const BODY = '#3a3a3a';
const SUB = '#6a6f6d';
const MUTED = '#9AA3A1';
const RULE = '#E6E8E7';
const PHOTO_BG = '#EEF0EF';
const DARK_BG = '#17332F';
const EN_FONT = '"Itinerary Montserrat", "Pretendard Variable", Pretendard, sans-serif';

/** 디자인 파일의 치수 — [PC 860px, 모바일 430px] */
const SIZES = {
    desktop: {
        canvas: 860, side: 50, headPad: '80px 40px 0', dayLabel: 20, h2: 50, subTop: 24, sub: 21, introTop: 10, intro: 18,
        photosTop: 48, heroH: 360, smallH: 300, photoGap: 6,
        infoPad: '60px 50px 64px', cols: '0.8fr 1.2fr', colGap: 40, en: 30, enPad: 20, date: 16,
        mealPad: 18, mealGap: 22, meal: 21, mealLine: 1.85, stayPad: 20, stayGap: 10, stayIcon: 24, stayLabel: 16, stay: 21, chev: 18,
        planPad: 40, spineLeft: 9, spineTop: 26, dotTop: 14, dot: 20, dotBorder: 5, place: 40, move: 19, moveTop: 6, linesTop: 18, line: 21, lineH: 1.8, note: 17,
        iconsTop: 48, iconsGap: '22px 18px', iconW: 92, iconBox: 72, iconRadius: 22, iconBorder: 3, icon: 34, iconLabel: 16, iconGap: 10,
        boxTop: 30, boxPad: '30px 36px', boxRadius: 20, box: 19,
        sceneTop: 50, sceneH: 560, nightH: 500, sceneBottom: 44, sceneTitle: 34, sceneTextTop: 12, sceneText: 20,
        cardsPad: '36px 50px 0', cardsGap: 14, cardH: 380, cardSmallH: 270, cardLastH: 240, cardWideH: 420, cardRadius: 18, card: 22, cardNote: 17, noteRow: 2, cardBottom: 22, caution: 15, cautionTop: 16, nightGap: 36, end: 90,
        rowPad: '26px 30px', rowGap: 22, rowLabel: 22, rowTitle: 24, rowIcon: 26, allPad: '0 30px 14px', allFont: 17,
    },
    mobile: {
        canvas: 430, side: 20, headPad: '40px 20px 0', dayLabel: 13, h2: 28, subTop: 12, sub: 14, introTop: 6, intro: 13,
        photosTop: 24, heroH: 180, smallH: 150, photoGap: 3,
        infoPad: '24px 14px 26px', cols: '0.85fr 1.15fr', colGap: 14, en: 17, enPad: 12, date: 12,
        mealPad: 10, mealGap: 10, meal: 13, mealLine: 1.9, stayPad: 10, stayGap: 6, stayIcon: 17, stayLabel: 12, stay: 15, chev: 14,
        planPad: 22, spineLeft: 5, spineTop: 16, dotTop: 8, dot: 12, dotBorder: 3, place: 20, move: 12, moveTop: 2, linesTop: 10, line: 13, lineH: 1.85, note: 12,
        iconsTop: 22, iconsGap: '10px 6px', iconW: 60, iconBox: 42, iconRadius: 14, iconBorder: 2, icon: 20, iconLabel: 12, iconGap: 6,
        boxTop: 16, boxPad: '16px 18px', boxRadius: 12, box: 13,
        sceneTop: 24, sceneH: 308, nightH: 275, sceneBottom: 20, sceneTitle: 19, sceneTextTop: 6, sceneText: 13,
        cardsPad: '16px 14px 0', cardsGap: 8, cardH: 190, cardSmallH: 140, cardLastH: 130, cardWideH: 210, cardRadius: 12, card: 13, cardNote: 12, noteRow: 1, cardBottom: 12, caution: 12, cautionTop: 8, nightGap: 16, end: 44,
        rowPad: '18px 16px', rowGap: 12, rowLabel: 15, rowTitle: 16, rowIcon: 20, allPad: '0 16px 10px', allFont: 13,
    },
} as const;
type Sizes = typeof SIZES.desktop | typeof SIZES.mobile;
type OpenPhotos = (images: string[], startIndex: number) => void;

/** 관리자가 내용을 넣은 블록만 (productDetailData와 같은 기준) */
function isMeaningful(b: ItineraryBlock): boolean {
    if (b.type === 'image' || b.type === 'slide') return true;
    if (b.type === 'dayInfo') {
        const c = b.content as DayInfoContent | undefined;
        if (!c) return false;
        const hasMeals = !!(c.meals?.breakfast || c.meals?.lunch || c.meals?.dinner);
        return !!(c.title || c.description || c.accommodation || hasMeals);
    }
    if (b.type === 'timeline') {
        const c = b.content as TimelineContent | undefined;
        if (!c) return false;
        return !!(c.title || c.description || c.time || (Array.isArray(c.images) && c.images.length > 0));
    }
    return false;
}

function groupByDay(blocks: ItineraryBlock[]): { pre: ItineraryBlock[]; days: DayGroup[] } {
    const days: DayGroup[] = [];
    const pre: ItineraryBlock[] = [];
    let cur: DayGroup | null = null;
    for (const b of blocks) {
        if (b.type === 'dayInfo') {
            if (cur) days.push(cur);
            cur = { dayInfo: b.content as DayInfoContent, events: [] };
        } else if (cur) cur.events.push(b);
        else pre.push(b);
    }
    if (cur) days.push(cur);
    // dayInfo보다 앞에 만든 블록은 1일차 일정으로 본다
    if (pre.length > 0 && days.length > 0) {
        days[0] = { dayInfo: days[0].dayInfo, events: [...pre, ...days[0].events] };
        return { pre: [], days };
    }
    return { pre, days };
}

/** 옛 일본어 자동 일차 라벨(「1日目」)을 한국어(「1일차」)로 바꾼다 — 그 밖의 라벨은 그대로 */
const koDayLabel = (label: string) => label.replace(/^\s*(\d+)\s*日目\s*$/, '$1일차');

/**
 * collapsible: 일차마다 「N일차 · 제목 ⌄」 줄을 두고 눌러서 펼친다 (첫 일차만 펼친 채로 시작).
 * 펼친 일차는 바로 아래에 디자인의 큰 제목이 나오므로 접기 줄에는 「N일차」만 남긴다.
 * 디자인 템플릿 안에 끼워 넣을 때는 모두 펼쳐 두고, 큰 제목 위에 「N일차」를 적는다.
 */
export function DesignItinerary({ product, variant = 'desktop', collapsible = false }: { product: TourProduct; variant?: 'desktop' | 'mobile'; collapsible?: boolean }) {
    const S: Sizes = SIZES[variant];
    const [openDays, setOpenDays] = useState<Set<number>>(() => new Set([0]));
    const toggleDay = (index: number) => setOpenDays(prev => { const next = new Set(prev); if (next.has(index)) next.delete(index); else next.add(index); return next; });
    const [lightbox, setLightbox] = useState<{ images: string[]; startIndex: number } | null>(null);
    const open: OpenPhotos = (images, startIndex) => setLightbox({ images, startIndex });

    const { groups, views, photos, legacy } = useMemo(() => {
        const blocks = ((product.itineraryBlocks ?? []) as ItineraryBlock[]).filter(isMeaningful);
        const { days, pre } = groupByDay(blocks);
        // dayInfo 없이 사진/일정만 있는 상품 → 하나의 일정으로 묶어서 같은 디자인으로
        const all: DayGroup[] = days.length > 0 ? days : pre.length > 0 ? [{ dayInfo: { id: 'all', dayLabel: '', title: product.name }, events: pre }] : [];
        const dayViews = buildDayViews(all, { spots: product.representativeSpots, winter: isWinterTour(product.name), packageType: product.packageType });
        return {
            groups: all,
            views: dayViews,
            photos: arrangeDayPhotos(dayViews, shownInCommonDesign(product, all), undefined, isWinterTour(product.name)),
            legacy: blocks.length === 0 ? (product.itineraryImages ?? []) : [],
        };
    }, [product]);

    if (groups.length === 0 && legacy.length === 0) return null;

    return (
        <ScaledDesign canvasWidth={S.canvas}>
            <div className="dit-design" style={{ width: S.canvas, margin: '0 auto', background: '#fff', color: INK, overflow: 'hidden' }}>
                {/* 레거시(사진만 올린 상품) — 세로로 이어 붙인다 */}
                {groups.length === 0 && legacy.map((src, i) => (
                    <ResponsiveProductImage key={i} src={src} alt={`${product.name} 일정 ${i + 1}`} loading="lazy" decoding="async" style={{ width: '100%', height: 'auto', display: 'block' }} />
                ))}

                {collapsible && groups.length > 1 && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', padding: S.allPad }}>
                        <button type="button" data-itinerary-all onClick={() => setOpenDays(openDays.size === groups.length ? new Set() : new Set(groups.map((_, i) => i)))}
                            style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: S.allFont, fontWeight: 700, color: TEAL, letterSpacing: '-0.02em' }}>
                            {openDays.size === groups.length ? '모두 접기' : '모두 펼치기'}
                        </button>
                    </div>
                )}
                {groups.map((day, i) => {
                    const isOpen = !collapsible || openDays.has(i);
                    const label = koDayLabel(stripDayLabelReading(day.dayInfo.dayLabel)) || `${i + 1}일차`;
                    return (
                        <div key={day.dayInfo.id || i} data-itinerary-day={isOpen ? 'open' : 'closed'}>
                            {collapsible && (
                                <button type="button" data-itinerary-toggle={i} aria-expanded={isOpen} aria-label={[label, day.dayInfo.title].filter(Boolean).join(' ')} onClick={() => toggleDay(i)}
                                    style={{ display: 'flex', alignItems: 'center', gap: S.rowGap, width: '100%', padding: S.rowPad, border: 'none', borderTop: `1px solid ${RULE}`, borderBottom: i === groups.length - 1 && !isOpen ? `1px solid ${RULE}` : 'none', background: '#fff', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', color: INK }}>
                                    <span style={{ flex: 'none', fontSize: S.rowLabel, fontWeight: 800, letterSpacing: '-0.03em' }}>{label}</span>
                                    <span style={{ flex: 1, minWidth: 0, fontSize: S.rowTitle, fontWeight: 800, letterSpacing: '-0.03em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{isOpen ? '' : day.dayInfo.title}</span>
                                    <Chevron size={S.rowIcon} color={MUTED} open={isOpen} />
                                </button>
                            )}
                            {isOpen && <DaySection d={day.dayInfo} packageType={product.packageType} view={views[i]} photos={photos[i]} label={label} showLabel={!collapsible} S={S} onOpen={open} />}
                        </div>
                    );
                })}
            </div>
            {lightbox && <ImageLightbox images={lightbox.images} startIndex={lightbox.startIndex} onClose={() => setLightbox(null)} />}
        </ScaledDesign>
    );
}

function Chevron({ size, color, open, side }: { size: number; color: string; open?: boolean; side?: boolean }) {
    return <svg className="dit-chev" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', transform: side ? 'rotate(-90deg)' : open ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }}><path d="M6 9l6 6 6-6" /></svg>;
}

/** 누르면 크게 보는 사진 */
function Photo({ src, alt, group, onOpen, style, pos, share = 1, children }: { src: string; alt: string; group: string[]; onOpen: OpenPhotos; style: React.CSSProperties; pos?: string; share?: number; children?: React.ReactNode }) {
    const srcSet = itineraryPhotoSet(src);
    const fill: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos };
    return (
        <button type="button" className="dit-photo" aria-label={`${alt} 사진 크게 보기`} onClick={() => onOpen(group, Math.max(0, group.indexOf(src)))}
            style={{ position: 'relative', display: 'block', width: '100%', padding: 0, border: 0, overflow: 'hidden', background: PHOTO_BG, textAlign: 'left', fontFamily: 'inherit', cursor: 'zoom-in', ...style }}>
            {srcSet
                ? <img src={src} srcSet={srcSet} sizes={`(max-width: 1023px) ${Math.round(100 * share)}vw, ${Math.round(660 * share)}px`} alt={alt} loading="lazy" decoding="async" style={fill} />
                : <ResponsiveProductImage src={src} alt={alt} loading="lazy" decoding="async" style={fill} />}
            {children}
        </button>
    );
}

/** 화면 폭을 채우는 어두운 장면 사진 — 아래쪽에 제목과 설명 */
function SceneBand({ scene, height, S, onOpen }: { scene: PhotoScene; height: number; S: Sizes; onOpen: OpenPhotos }) {
    return (
        <Photo src={scene.image} alt={scene.title} group={scene.images} pos={scene.pos} onOpen={onOpen} style={{ height, background: DARK_BG }}>
            <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,0.45) 62%, rgba(0,0,0,0.85) 100%)' }} />
            <span style={{ position: 'absolute', left: S.side, right: S.side, bottom: S.sceneBottom, color: '#fff' }}>
                <span style={{ display: 'block', fontSize: S.sceneTitle, lineHeight: 1.35, fontWeight: 900, letterSpacing: '-0.03em', textShadow: '0 2px 14px rgba(0,0,0,0.4)' }}>{scene.title}</span>
                {scene.description && <span style={{ display: 'block', marginTop: S.sceneTextTop, fontSize: S.sceneText, lineHeight: 1.7, fontWeight: 500, color: 'rgba(255,255,255,0.92)', whiteSpace: 'pre-line' }}>{scene.description}</span>}
            </span>
        </Photo>
    );
}

function NoteBox({ label, text, S }: { label: string; text: string; S: Sizes }) {
    return (
        <div style={{ margin: `${S.boxTop}px ${S.side}px 0`, padding: S.boxPad, borderRadius: S.boxRadius, background: '#F7F7F5', textAlign: 'center', fontSize: S.box, lineHeight: 1.7, color: BODY, whiteSpace: 'pre-line' }}>
            <b style={{ color: TEAL }}>{label}</b> · {text}
        </div>
    );
}

/** 일정에는 숙소 종류만(고급게르·4성급 호텔 …, stayView) — 사진·소개·시설은 누르면 뜨는 창(StayPopup)에 있다 */
function Stay({ d, packageType, S }: { d: DayInfoContent; packageType: TourProduct['packageType']; S: Sizes }) {
    const [open, setOpen] = useState(false);
    const stay = stayView(d, packageType);
    const hasMore = stay.images.length > 0 || !!stay.description || !!stay.subtitle || !!stay.address || stay.tags.length > 0;
    const name: React.CSSProperties = { fontSize: S.stay, fontWeight: 800, color: HEAD, lineHeight: 1.35 };
    return (
        <div style={{ padding: `${S.stayPad}px 0`, borderBottom: `1px solid ${RULE}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: S.stayGap, flexWrap: 'wrap' }}>
                <svg width={S.stayIcon} height={S.stayIcon} viewBox="0 0 24 24" fill="none" stroke={MINT} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6" /></svg>
                <span style={{ fontSize: S.stayLabel, fontWeight: 700, color: MUTED }}>숙소</span>
                {hasMore ? (
                    <button type="button" aria-haspopup="dialog" aria-label={`${stay.label} 숙소 정보 보기`} onClick={() => setOpen(true)}
                        style={{ ...name, display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, minWidth: 0, padding: 0, border: 0, background: 'transparent', textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer' }}>
                        {stay.label}<Chevron size={S.chev} color={TEAL} side />
                    </button>
                ) : <span style={{ ...name, minWidth: 0 }}>{stay.label}</span>}
            </div>
            {open && <StayPopup stay={stay} images={stay.images} onClose={() => setOpen(false)} />}
        </div>
    );
}

function DaySection({ d, packageType, view, photos, label, showLabel, S, onOpen }: { d: DayInfoContent; packageType: TourProduct['packageType']; view: DayView; photos: DayPhotos; label: string; showLabel: boolean; S: Sizes; onOpen: OpenPhotos }) {
    const title = d.title || label;
    const place = view.place || title;
    const meals = [['조식', d.meals?.breakfast], ['중식', d.meals?.lunch], ['석식', d.meals?.dinner]].filter(([, value]) => value?.trim()) as [string, string][];
    const icons = activityIcons(view.lines.map(line => line.text));
    const hasStay = !!d.accommodation?.trim() && !isNone(d.accommodation);
    const hasLeft = !!(view.placeEn || d.dayDate || meals.length > 0 || hasStay);
    const hasPlan = view.lines.length > 0 || !!view.move;
    const [hero, ...small] = photos.top;
    const topImages = photos.top.map(photo => photo.image);
    const { main, cards, night } = photos;
    // 사진 카드는 디자인처럼 2장 · 3장 · 2장 줄로 놓고, 한 장이 남으면 넓게 (빈칸을 두지 않는다)
    let at = 0;
    const rows = cardRows(cards.length).map(size => cards.slice(at, at += size));
    // 좁은 사진에는 설명을 얹지 않고 일정 목록의 그 항목 아래에 둔다
    const under = new Map(rows.filter(row => row.length > S.noteRow).flat().filter(card => card.note).map(card => [card.caption[0], card.note as string]));
    const lines = joinShortLines(view.lines.map(line => under.has(line.text) ? { ...line, note: under.get(line.text) as string } : line));

    return (
        <section data-itinerary-place={view.placeEn || undefined} style={{ background: '#fff' }}>
            <div style={{ padding: S.headPad, textAlign: 'center' }}>
                {showLabel && <div style={{ marginBottom: S.subTop / 2, fontSize: S.dayLabel, fontWeight: 800, color: TEAL }}>{label}</div>}
                <h3 style={{ margin: 0, fontSize: S.h2, lineHeight: 1.25, fontWeight: 900, letterSpacing: '-0.045em', color: HEAD }}>{title}</h3>
                {view.subtitle && <div style={{ marginTop: S.subTop, fontSize: S.sub, fontWeight: 800, color: HEAD }}>{view.subtitle}</div>}
                {view.intro && <div style={{ marginTop: view.subtitle ? S.introTop : S.subTop, fontSize: S.intro, lineHeight: 1.75, color: SUB, whiteSpace: 'pre-line' }}>{view.intro}</div>}
            </div>

            {hero && (
                <div style={{ marginTop: S.photosTop }}>
                    <Photo src={hero.image} alt={place} group={topImages} pos={hero.pos} onOpen={onOpen} style={{ height: S.heroH }} />
                    {small.length > 0 && (
                        <div style={{ marginTop: S.photoGap, display: 'grid', gridTemplateColumns: `repeat(${small.length}, minmax(0, 1fr))`, gap: S.photoGap }}>
                            {small.map(photo => <Photo key={photo.image} src={photo.image} alt={place} group={topImages} pos={photo.pos} share={1 / small.length} onOpen={onOpen} style={{ height: S.smallH }} />)}
                        </div>
                    )}
                </div>
            )}

            {(hasLeft || hasPlan) && (
                <div style={{ padding: S.infoPad }}>
                    <div style={{ display: 'grid', gridTemplateColumns: hasLeft && hasPlan ? S.cols : '1fr', gap: S.colGap, alignItems: 'start' }}>
                        {hasLeft && (
                            <div style={{ minWidth: 0 }}>
                                {(view.placeEn || d.dayDate) && (
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: S.stayGap, flexWrap: 'wrap', paddingBottom: S.enPad, borderBottom: `1px solid ${RULE}` }}>
                                        {view.placeEn && <span lang="en" style={{ fontFamily: EN_FONT, fontSize: S.en, lineHeight: 1.2, fontWeight: 800, color: MINT, letterSpacing: '-0.01em' }}>{view.placeEn}</span>}
                                        {d.dayDate && <span style={{ fontSize: S.date, fontWeight: 700, color: MUTED }}>{d.dayDate}</span>}
                                    </div>
                                )}
                                {meals.length > 0 && (
                                    <div style={{ padding: `${S.mealPad}px 0`, borderBottom: `1px solid ${RULE}` }}>
                                        {meals.map(([name, value]) => (
                                            <div key={name} style={{ display: 'flex', gap: S.mealGap, fontSize: S.meal, lineHeight: S.mealLine }}>
                                                <span style={{ flex: 'none', fontWeight: 800, color: HEAD }}>{name}</span><span style={{ color: BODY }}>{isNone(value) ? '불포함' : value === name ? '포함' : value}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {hasStay && <Stay d={d} packageType={packageType} S={S} />}
                            </div>
                        )}
                        {hasPlan && (
                            <div style={{ position: 'relative', minWidth: 0, paddingLeft: S.planPad }}>
                                <div aria-hidden="true" style={{ position: 'absolute', left: S.spineLeft, top: S.spineTop, bottom: 0, width: 1.5, background: '#D5D9D8' }} />
                                <div aria-hidden="true" style={{ position: 'absolute', left: 0, top: S.dotTop, width: S.dot, height: S.dot, boxSizing: 'border-box', borderRadius: '50%', border: `${S.dotBorder}px solid ${MINT}`, background: '#fff' }} />
                                <div style={{ fontSize: S.place, lineHeight: 1.25, fontWeight: 900, letterSpacing: '-0.04em', color: HEAD }}>{place}</div>
                                {view.move && <div style={{ marginTop: S.moveTop, fontSize: S.move, fontWeight: 700, color: SUB }}>{view.move}</div>}
                                <div style={{ marginTop: S.linesTop, fontSize: S.line, lineHeight: S.lineH, color: INK }}>
                                    {lines.map((line, i) => (
                                        <div key={i}>{line.text}{line.note && <div style={{ marginBottom: S.moveTop, fontSize: S.note, lineHeight: 1.6, color: SUB, whiteSpace: 'pre-line' }}>{line.note}</div>}</div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                    {icons.length > 0 && (
                        <div data-itinerary-icons style={{ marginTop: S.iconsTop, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: S.iconsGap }}>
                            {icons.map(item => (
                                <div key={item.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: S.iconGap, width: S.iconW }}>
                                    <div style={{ width: S.iconBox, height: S.iconBox, boxSizing: 'border-box', borderRadius: S.iconRadius, border: `${S.iconBorder}px solid ${MINT}`, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: MINT }}>
                                        <svg width={S.icon} height={S.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: item.draw }} />
                                    </div>
                                    <span style={{ fontSize: S.iconLabel, fontWeight: 600, color: SUB, textAlign: 'center', lineHeight: 1.3, letterSpacing: '-0.03em' }}>{item.label}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {view.notices.map((notice, i) => <NoteBox key={i} label={notice.label} text={notice.text} S={S} />)}

            {main && <div style={{ paddingTop: view.notices.length > 0 ? S.sceneTop : 0 }}><SceneBand scene={main} height={S.sceneH} S={S} onOpen={onOpen} /></div>}

            {rows.length > 0 && (
                <div data-itinerary-cards={cards.length} style={{ padding: S.cardsPad, display: 'grid', gap: S.cardsGap }}>
                    {rows.map((row, r) => (
                        <div key={r} style={{ display: 'grid', gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))`, gap: S.cardsGap }}>
                            {row.map(card => {
                                const height = row.length === 1 ? S.cardWideH : row.length === 3 ? S.cardSmallH : r > 1 ? S.cardLastH : S.cardH;
                                const [first, second] = card.caption;
                                const line: React.CSSProperties = { position: 'absolute', left: 0, right: 0, padding: `0 ${S.cardBottom / 2}px`, textAlign: 'center', color: '#fff', fontSize: S.card, lineHeight: 1.3, fontWeight: 800, letterSpacing: '-0.02em', textShadow: '0 2px 8px rgba(0,0,0,0.6)' };
                                return (
                                    <Photo key={card.image} src={card.image} alt={card.caption.join(' ')} group={card.images} pos={card.pos} share={1 / row.length} onOpen={onOpen} style={{ height, borderRadius: S.cardRadius }}>
                                        <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 65%, rgba(0,0,0,0.35) 100%)' }} />
                                        {second && <span style={{ ...line, top: S.cardBottom }}>{first}</span>}
                                        <span style={{ ...line, bottom: S.cardBottom }}>
                                            {second ?? first}
                                            {card.note && row.length <= S.noteRow && <span style={{ display: 'block', marginTop: S.moveTop, fontSize: S.cardNote, lineHeight: 1.45, fontWeight: 500 }}>{card.note}</span>}
                                        </span>
                                    </Photo>
                                );
                            })}
                        </div>
                    ))}
                </div>
            )}

            {(main || rows.length > 0) && <div style={{ margin: `${S.cautionTop}px ${S.side}px 0`, fontSize: S.caution, lineHeight: 1.6, color: '#8A8F8D' }}>※ 사진은 이해를 돕기 위한 이미지예요.</div>}

            {night && <div style={{ paddingTop: S.nightGap }}><SceneBand scene={night} height={S.nightH} S={S} onOpen={onOpen} /></div>}

            {view.tip && <NoteBox label="TIP" text={view.tip} S={S} />}
            <div style={{ height: S.end }} />
        </section>
    );
}

export default DesignItinerary;
