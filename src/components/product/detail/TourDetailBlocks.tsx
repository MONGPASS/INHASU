import { useMemo, useState, type AriaRole, type CSSProperties, type ReactNode } from 'react';
import type { TourProduct } from '../../../types/product';
import { useReviewOptions } from '../../../hooks/useReviewOptions';
import { ResponsiveProductImage } from '../../common/ResponsiveProductImage';
import { isUsableImage, won } from '../../desktop-primitives/mwTokens';
import { roParticle, summariseReviewTags } from '../../review/reviewOptions';
import type { DesktopReview } from '../../reviews-desktop/reviewsData';
import { SD } from '../../site-seed/seed';
import { activeTier, averageRating, designLines, sortReviews, useNoticeValues, type ReviewSort, type TourPricing } from './productDetailData';
import { ReviewList } from './TourDetailSections';

/**
 * 투어 상세의 새 구역(디자인 ‘투어 상품 상세’ · ‘… — 모바일’ 2026-11-27 갱신): 투어 가격 표 · 여행 후기 요약 · 유의 사항.
 * PC(product-desktop)와 휴대폰(product-mobile)이 함께 쓰고 `compact`면 휴대폰 크기로 그린다.
 */

const NUM: CSSProperties = { fontVariantNumeric: 'tabular-nums' };

/** 작은 펼침 화살표(열리면 뒤집힌다) */
function Chevron({ open, size }: { open: boolean; size: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
            style={{ transform: open ? 'rotate(180deg)' : 'none' }}>
            <path d="M6 9l6 6 6-6" />
        </svg>
    );
}

/** 알약 모양 펼치기 단추(유의 사항의 ‘전체 보기’ · ‘설비 보기’) */
function MorePill({ open, onToggle, children }: { open: boolean; onToggle: () => void; children: ReactNode }) {
    return (
        <button type="button" onClick={onToggle} aria-expanded={open}
            style={{ marginTop: 12, alignSelf: 'flex-start', height: 36, padding: '0 14px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 13, fontWeight: 700,
                color: SD.gray800, display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
            {open ? '접기' : children}<Chevron open={open} size={14} />
        </button>
    );
}

// ───────────────────────── 투어 가격 ─────────────────────────

const PAY_TERMS = [
    { label: '예약금', text: '무통장입금 · 예약 신청 후 안내해 드리는 계좌로 입금', filled: true },
    { label: '잔금', text: '현지에서 현금 결제', filled: false },
];

/**
 * 인원별 요금 표. 값은 상품 수정 ‘가격/옵션’의 인원 단계(1인 금액 · 1인 예약금 · 1인 현지 잔금)이고,
 * 줄을 누르면 그 인원이 예약 상자(PC 오른쪽 · 휴대폰 아래 줄)에 바로 반영된다. 인원 단계가 없으면 그리지 않는다.
 */
export function TourPriceTable({ pricing, compact = false }: { pricing: TourPricing; compact?: boolean }) {
    const { options, people, setPeople } = pricing;
    if (options.length === 0) return null;
    const active = activeTier(options, people);
    // 예약금·잔금을 넣지 않은 상품은 합계만 보여 준다
    const split = options.some((o) => Number(o.depositPerPerson) > 0 || Number(o.localPaymentPerPerson) > 0);
    const cols = compact ? '72px 1fr' : split ? '1fr 1fr 1fr 1.2fr' : '1fr 1.2fr';
    const head: CSSProperties = { padding: compact ? 0 : '14px 20px', fontSize: compact ? 12 : 13, fontWeight: 700, color: SD.gray600 };
    const cell: CSSProperties = { padding: '18px 20px', fontSize: 15, color: SD.gray700, ...NUM };
    return (
        <>
            <p style={{ margin: compact ? '4px 0 16px' : '6px 0 20px', fontSize: compact ? 13 : 14, color: SD.gray600 }}>
                {compact ? '모일수록 1인 요금이 내려가요.' : '모일수록 1인 요금이 내려가요. 인원을 누르면 오른쪽 예약 금액에 바로 반영돼요.'}
            </p>
            <div style={{ border: `1px solid ${SD.gray200}`, borderRadius: compact ? 14 : 16, overflow: 'hidden' }}>
                <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: cols, gap: compact ? 12 : 0, padding: compact ? '10px 16px' : 0, background: SD.gray50, borderBottom: `1px solid ${SD.gray200}` }}>
                    <span style={head}>참가 인원</span>
                    {!compact && split && <span style={{ ...head, textAlign: 'right' }}>예약금</span>}
                    {!compact && split && <span style={{ ...head, textAlign: 'right' }}>잔금</span>}
                    <span style={{ ...head, textAlign: 'right' }}>1인당 합계 금액</span>
                </div>
                <ul aria-label="인원별 투어 요금" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                    {options.map((o, i) => {
                        const on = o === active;
                        const dep = won(Number(o.depositPerPerson) || 0), bal = won(Number(o.localPaymentPerPerson) || 0), total = won(o.pricePerPerson);
                        return (
                            <li key={o.people}>
                                <button type="button" onClick={() => setPeople(o.people)} aria-pressed={on}
                                    aria-label={`${o.people}명일 때 1인당 ${total}${split ? `, 예약금 ${dep}, 잔금 ${bal}` : ''}`}
                                    style={{ width: '100%', padding: compact ? '14px 16px' : 0, border: 'none', borderBottom: i === options.length - 1 ? 'none' : `1px solid ${SD.gray100}`, background: on ? SD.gray50 : SD.white,
                                        fontFamily: 'inherit', cursor: 'pointer', display: 'grid', gridTemplateColumns: cols, alignItems: 'center', gap: compact ? 12 : 0, textAlign: compact ? 'left' : 'right' }}>
                                    <span style={{ padding: compact ? 0 : '18px 20px', textAlign: 'left', fontSize: 15, fontWeight: 700, color: SD.gray900 }}>{o.people}명일 때</span>
                                    {compact ? (
                                        <span style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 2 }}>
                                            <strong style={{ fontSize: 17, color: SD.gray900, ...NUM }}>{total}</strong>
                                            {split && <span style={{ fontSize: 12, color: SD.gray500, ...NUM }}>예약금 {dep} + 잔금 {bal}</span>}
                                        </span>
                                    ) : (
                                        <>
                                            {split && <span style={cell}>{dep}</span>}
                                            {split && <span style={cell}>{bal}</span>}
                                            <span style={{ ...cell, fontSize: 17, fontWeight: 700, color: SD.gray900 }}>{total}</span>
                                        </>
                                    )}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </div>
            <dl style={{ margin: compact ? '16px 0 0' : '18px 0 0', display: 'flex', flexDirection: compact ? 'column' : 'row', flexWrap: 'wrap', alignItems: compact ? 'stretch' : 'center', gap: compact ? 10 : '10px 28px' }}>
                {PAY_TERMS.map((t, i) => (
                    <div key={t.label} style={{ display: 'flex', gap: compact ? 10 : 12, alignItems: compact ? 'flex-start' : 'center',
                        ...(compact || i === 0 ? null : { paddingLeft: 28, borderLeft: `1px solid ${SD.gray200}` }) }}>
                        <dt style={{ flex: 'none', height: compact ? 24 : 26, padding: compact ? '0 10px' : '0 12px', borderRadius: 9999, boxSizing: 'border-box', fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center',
                            ...(t.filled ? { background: SD.gray900, color: SD.white } : { border: `1px solid ${SD.gray300}`, color: SD.gray900 }) }}>{t.label}</dt>
                        <dd style={{ margin: 0, fontSize: compact ? 13 : 14, lineHeight: compact ? '24px' : undefined, color: SD.gray700 }}>{t.text}</dd>
                    </div>
                ))}
            </dl>
        </>
    );
}

// ───────────────────────── 여행 후기 ─────────────────────────

const STAR_PATH = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';

/** 좋았던 점 그림(기본 다섯 항목). 관리자가 더한 항목은 체크 동그라미. */
const POINT_ICONS: Record<string, ReactNode> = {
    food: <path d="M6 3v8a2 2 0 0 0 2 2v8M10 3v8M8 3v6M16 3c-1.7 1.5-2.5 3.5-2.5 6s1 3.5 2.5 4v8" />,
    price: <><circle cx="12" cy="12" r="8.5" /><path d="M8 9l1.6 6L12 10l2.4 5L16 9M7.5 12h9" /></>,
    schedule: <><rect x="4" y="5.5" width="16" height="14" rx="2" /><path d="M4 10h16M8 3.5v4M16 3.5v4" /></>,
    stay: <path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 15h18M3 18v2M21 18v2M7 9V7h4v2" />,
    guide: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></>,
};
const POINT_ICON_FALLBACK = <><circle cx="12" cy="12" r="8.5" /><path d="M8 12.5l2.7 2.7L16 9.5" /></>;

const SORTS: { id: ReviewSort; label: string }[] = [
    { id: 'recent', label: '최신순' },
    { id: 'rating', label: '평점순' },
    { id: 'photo', label: '사진 후기' },
];
const PAGE = 5;

/**
 * 여행 후기: 요약 상자(평점 · 후기 수 · 가장 많이 고른 동행 유형 · 좋았던 점별 언급 수) → ‘여행후기 N건 보기’로 펼치면
 * 정렬(최신순 · 평점순 · 사진 후기)과 후기 5개씩(‘후기 더 보기’). 동행 유형·좋았던 점은 후기 작성 때 고른 값을 세고,
 * 아직 고른 후기가 없으면 그 칸은 빼고 평점만 보여 준다.
 */
export function ReviewSection({ reviews, productId, compact = false }: { reviews: DesktopReview[]; productId: string; compact?: boolean }) {
    const options = useReviewOptions();
    const [open, setOpen] = useState(false);
    const [sort, setSort] = useState<ReviewSort>('recent');
    const [shown, setShown] = useState(PAGE);
    const tags = useMemo(() => summariseReviewTags(reviews, options), [reviews, options]);
    const sorted = useMemo(() => sortReviews(reviews, sort), [reviews, sort]);
    const count = reviews.length;

    if (count === 0) {
        return <p style={{ margin: 0, padding: compact ? '24px 0' : '32px 0', textAlign: 'center', fontSize: compact ? 14 : 15, color: SD.gray600, borderRadius: 12, background: SD.gray50 }}>아직 이 투어의 후기가 없어요</p>;
    }

    const avg = averageRating(reviews).toFixed(1);
    const rating = (star: number, num: number, of: number) => (
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width={star} height={star} viewBox="0 0 24 24" fill={SD.gray900} aria-hidden="true"><path d={STAR_PATH} /></svg>
            <strong aria-label={`평점 5점 만점에 ${avg}점`} style={{ fontSize: num, color: SD.gray900, ...NUM }}>{avg}</strong>
            <span aria-hidden="true" style={{ fontSize: of, color: SD.gray400 }}>/ 5</span>
        </span>
    );
    const companion = tags.companion && <><strong style={{ color: SD.gray900 }}>“{tags.companion}”</strong>{roParticle(tags.companion)} 좋아요</>;
    const points = tags.points.length > 0 && (
        <ul aria-label="좋았던 점" style={{ margin: compact ? '12px 0 0' : 0, padding: compact ? 0 : '16px 28px', listStyle: 'none', alignSelf: 'center', width: '100%', boxSizing: 'border-box' }}>
            {tags.points.map((p) => (
                <li key={p.id} style={{ display: 'flex', alignItems: 'center', gap: compact ? 10 : 12, padding: compact ? '7px 0' : '8px 0' }}>
                    <span aria-hidden="true" style={{ flex: 'none', color: SD.gray700, display: 'flex' }}>
                        <svg width={compact ? 18 : 20} height={compact ? 18 : 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{POINT_ICONS[p.id] ?? POINT_ICON_FALLBACK}</svg>
                    </span>
                    <span style={{ flex: '1 1 auto', fontSize: compact ? 14 : 15, color: SD.gray900 }}>{p.label}</span>
                    <span style={{ flex: 'none', fontSize: compact ? 12 : 13, color: SD.gray500, ...NUM }}>{p.count}</span>
                </li>
            ))}
        </ul>
    );

    const pick = (id: ReviewSort) => { setSort(id); setShown(PAGE); };

    return (
        <div>
            {compact ? (
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        {rating(22, 24, 16)}
                        <span style={{ marginLeft: 6, fontSize: 13, color: SD.gray600 }}>{count}명의 여행 후기</span>
                    </div>
                    {companion && <p style={{ margin: '14px 0 0', padding: '10px 12px', borderRadius: 10, background: SD.gray50, textAlign: 'center', fontSize: 13, color: SD.gray700 }}>{companion}</p>}
                    {points}
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: points ? '240px 1fr' : '1fr', border: `1px solid ${SD.gray200}`, borderRadius: 16, overflow: 'hidden' }}>
                    <div style={{ padding: '28px 20px', background: SD.gray50, borderRight: points ? `1px solid ${SD.gray200}` : 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, textAlign: 'center' }}>
                        {rating(26, 34, 18)}
                        <span style={{ fontSize: 13, color: SD.gray600 }}>{count}명의 여행 후기</span>
                        {companion && <span style={{ marginTop: 12, padding: '8px 12px', borderRadius: 9999, background: SD.white, border: `1px solid ${SD.gray200}`, fontSize: 13, color: SD.gray700 }}>{companion}</span>}
                    </div>
                    {points}
                </div>
            )}

            {open && (
                <div style={{ marginTop: 8 }}>
                    <div aria-label="후기 정렬" style={{ display: 'flex', gap: 6, padding: '16px 0 4px' }}>
                        {SORTS.map((s) => {
                            const on = s.id === sort;
                            return (
                                <button key={s.id} type="button" aria-pressed={on} onClick={() => pick(s.id)}
                                    style={{ height: 34, padding: '0 14px', borderRadius: 9999, border: `1px solid ${on ? SD.gray900 : SD.gray300}`, background: on ? SD.gray900 : SD.white, color: on ? SD.white : SD.gray700,
                                        fontFamily: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>{s.label}</button>
                            );
                        })}
                    </div>
                    {sorted.length === 0
                        ? <p style={{ margin: 0, padding: compact ? '28px 0' : '36px 0', textAlign: 'center', fontSize: compact ? 14 : 15, color: SD.gray600 }}>사진이 있는 후기가 아직 없어요</p>
                        : <ReviewList reviews={sorted.slice(0, shown)} productId={productId} compact={compact} />}
                    {sorted.length > shown && (
                        <button type="button" onClick={() => setShown(shown + PAGE)}
                            style={{ width: '100%', height: compact ? 44 : 48, marginTop: compact ? 4 : 0, border: 'none', borderTop: `1px solid ${SD.gray100}`, background: 'transparent', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray700, cursor: 'pointer' }}>
                            후기 더 보기 ({Math.min(shown, sorted.length)}/{sorted.length})
                        </button>
                    )}
                </div>
            )}

            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
                style={{ marginTop: 16, width: '100%', height: 52, borderRadius: compact ? 9999 : 12, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: SD.gray900,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer' }}>
                {open ? '후기 접기' : `여행후기 ${count}건 보기`}<Chevron open={open} size={16} />
            </button>
        </div>
    );
}

// ───────────────────────── 유의 사항 ─────────────────────────

// 화면 읽기 역할 이름(따옴표 낱말이 아이콘 이름 검사에 걸리지 않게 나눠 적는다 — CLAUDE.md 3.6)
const ROLE_TABLE = ['ta', 'ble'].join('') as AriaRole;
/** 투어 안내는 처음에 이만큼만 보이고 나머지는 ‘전체 보기’로 */
const TOUR_LINES_SHOWN = 4;

/** 점 목록(4px 점) */
function Bullets({ items, compact, top = 0 }: { items: string[]; compact: boolean; top?: number }) {
    return (
        <ul style={{ margin: `${top}px 0 0`, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {items.map((x, i) => (
                <li key={i} style={{ position: 'relative', paddingLeft: 12, fontSize: compact ? 14 : 15, lineHeight: 1.7, color: SD.gray700 }}>
                    <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: '0.8em', width: 4, height: 4, borderRadius: 9999, background: SD.gray500 }} />{x}
                </li>
            ))}
        </ul>
    );
}

/** 설비 글(‘전기: 사용 가능’ 한 줄에 하나) → 이름·값 줄. 쌍점이 없는 줄은 값만. */
function specRows(spec: string): { name: string; value: string }[] {
    return spec.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
        const at = line.search(/[:：]/);
        return at > 0 ? { name: line.slice(0, at).trim(), value: line.slice(at + 1).trim() } : { name: '', value: line };
    });
}

function SpecList({ spec, compact }: { spec: string; compact: boolean }) {
    return (
        <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: compact ? 'auto 1fr' : '56px 1fr', gap: compact ? '2px 8px' : '4px 8px', fontSize: compact ? 12 : 14, lineHeight: compact ? 1.5 : undefined }}>
            {specRows(spec).map((row, i) => row.name ? (
                <div key={i} style={{ display: 'contents' }}>
                    <dt style={{ color: SD.gray500 }}>{row.name}</dt>
                    <dd style={{ margin: 0, color: SD.gray800 }}>{row.value}</dd>
                </div>
            ) : <dd key={i} style={{ margin: 0, gridColumn: '1 / -1', color: SD.gray800 }}>{row.value}</dd>)}
        </dl>
    );
}

/**
 * 유의 사항(모든 상품 공통 — 상품 수정 ‘유의사항’ 탭에서 고친다): 예약금 취소 규정(검은 강조 상자) · 투어 안내(앞 4줄 + 전체 보기)
 * · 숙박 안내(설명 + ‘숙박 타입별 설비 보기’ 표) · 동물 체험 안내 · 맺음 문구. 값은 디자인 틀 ‘19 예약 전 확인사항’ 칸이고,
 * 디자인 블록이 없는 상품에도 사이트 공통값(없으면 원본 문구)으로 보여 준다.
 * 제목(h2)은 화면이 그리고 여기는 그 아래 내용만 그린다.
 */
export function NoticeSection({ product, compact = false }: { product: TourProduct; compact?: boolean }) {
    const v = useNoticeValues(product);
    const [tourOpen, setTourOpen] = useState(false);
    const [stayOpen, setStayOpen] = useState(false);
    if (!v) return null;
    const body: CSSProperties = { margin: 0, fontSize: compact ? 14 : 15, lineHeight: 1.7, color: SD.gray700, whiteSpace: 'pre-line' };
    const gap = compact ? 28 : 36;
    let first = true;
    const h3 = (title: string) => {
        const top = first ? 0 : gap;
        first = false;
        return <h3 style={{ margin: `${top}px 0 12px`, fontSize: compact ? 16 : 18, fontWeight: 700, color: SD.gray900 }}>{title}</h3>;
    };
    // 강조 상자는 앞에 느낌표 그림이 붙으므로 예전 문구 앞의 별표(★ ※)는 뗀다
    const cancel = designLines(v('cancel_body')), cancelBox = designLines(v('cancel_box')).map((line) => line.replace(/^[★☆※]\s*/, ''));
    const tour = designLines(v('tour_body')), animal = designLines(v('animal_body'));
    const head = v('gt_head').split('|').map((x) => x.trim());
    const stays = [1, 2, 3, 4].map((n) => ({ name: v(`gt${n}_name`).trim(), img: v(`gt${n}_img`).trim(), spec: v(`gt${n}_spec`).trim() })).filter((r) => r.name || r.spec);
    const lead = v('gerstay_lead').trim(), stayBody = v('gerstay_body').trim();
    const closing = v('tour_banner').trim();
    const sub = v('terms_title').replace(/[!！]+$/, '').trim() || '예약 전에 꼭 확인해 주세요';
    const stayName = (name: string) => {
        const [main, ...rest] = name.split('\n').map((x) => x.trim()).filter(Boolean);
        return { main: main || '', sub: rest.join(' ') };
    };
    const photo = (r: { name: string; img: string }, w: number, h: number) => (
        <span style={{ flex: 'none', display: 'block', width: w, height: h, borderRadius: 8, overflow: 'hidden', background: SD.gray100 }}>
            {isUsableImage(r.img) && <ResponsiveProductImage src={r.img} sizes={`${w}px`} alt={r.name.replace(/\s+/g, ' ')} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
        </span>
    );
    const cols = '140px 200px 1fr';
    return (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
            <p style={{ margin: compact ? '4px 0 14px' : '6px 0 20px', fontSize: compact ? 13 : 14, color: SD.gray600 }}>{/[.!?。]$/.test(sub) ? sub : `${sub}.`}</p>

            {(cancel.length > 0 || cancelBox.length > 0) && (
                <>
                    {h3(v('cancel_title') || '예약금 취소 규정')}
                    {cancel.length > 0 && <p style={body}>{cancel.join('\n')}</p>}
                    {cancelBox.length > 0 && (
                        <p style={{ margin: cancel.length > 0 ? '12px 0 0' : 0, padding: '14px 16px', borderRadius: 10, background: SD.gray900, color: SD.white, fontSize: compact ? 14 : 15, fontWeight: 700, lineHeight: 1.6, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ flex: 'none', marginTop: compact ? 3 : 4 }}><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg>
                            <span style={{ whiteSpace: 'pre-line' }}>{cancelBox.join('\n')}</span>
                        </p>
                    )}
                </>
            )}

            {tour.length > 0 && (
                <>
                    {h3(v('tour_title') || '투어 안내')}
                    <Bullets items={tourOpen ? tour : tour.slice(0, TOUR_LINES_SHOWN)} compact={compact} />
                    {tour.length > TOUR_LINES_SHOWN && <MorePill open={tourOpen} onToggle={() => setTourOpen(!tourOpen)}>{(v('tour_title') || '투어 안내')} 전체 보기 ({tour.length})</MorePill>}
                </>
            )}

            {(lead || stayBody || stays.length > 0) && (
                <>
                    {h3(v('gerstay_title') || '숙박 안내')}
                    {(lead || stayBody) && <p style={body}>{lead && <strong style={{ color: SD.gray900 }}>{lead}</strong>}{lead && stayBody ? ' ' : ''}{stayBody}</p>}
                    {stayOpen && stays.length > 0 && (compact ? (
                        <div style={{ marginTop: 14, padding: '0 14px', border: `1px solid ${SD.gray200}`, borderRadius: 12 }}>
                            {stays.map((r, i) => {
                                const name = stayName(r.name);
                                return (
                                    <div key={i} style={{ display: 'flex', gap: 12, padding: '14px 0', borderTop: i === 0 ? 'none' : `1px solid ${SD.gray200}` }}>
                                        {photo(r, 112, 80)}
                                        <div style={{ minWidth: 0 }}>
                                            <p style={{ margin: '0 0 6px', fontSize: 14, fontWeight: 700, color: SD.gray900 }}>{name.main} {name.sub && <span style={{ fontWeight: 500, color: SD.gray500 }}>{name.sub}</span>}</p>
                                            <SpecList spec={r.spec} compact />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div role={ROLE_TABLE} aria-label={v('gerstay_title') || '숙박 타입별 설비'} style={{ marginTop: 16, border: `1px solid ${SD.gray200}`, borderRadius: 14, overflow: 'hidden' }}>
                            <div role="row" style={{ display: 'grid', gridTemplateColumns: cols, background: SD.gray50, borderBottom: `1px solid ${SD.gray200}` }}>
                                {[0, 1, 2].map((i) => <span key={i} role="columnheader" style={{ padding: '12px 16px', fontSize: 13, fontWeight: 700, color: SD.gray600, textAlign: i === 0 ? 'center' : 'left' }}>{head[i] || ''}</span>)}
                            </div>
                            {stays.map((r, i) => {
                                const name = stayName(r.name);
                                return (
                                    <div key={i} role="row" style={{ display: 'grid', gridTemplateColumns: cols, alignItems: 'center', borderTop: i === 0 ? 'none' : `1px solid ${SD.gray100}` }}>
                                        <span role="cell" style={{ padding: 16, fontSize: 15, fontWeight: 700, color: SD.gray900, textAlign: 'center' }}>
                                            {name.main}{name.sub && <><br /><span style={{ fontSize: 13, fontWeight: 500, color: SD.gray500 }}>{name.sub}</span></>}
                                        </span>
                                        <span role="cell" style={{ padding: '12px 16px' }}>{photo(r, 168, 96)}</span>
                                        <span role="cell" style={{ padding: '12px 16px' }}><SpecList spec={r.spec} compact={false} /></span>
                                    </div>
                                );
                            })}
                        </div>
                    ))}
                    {stays.length > 0 && <MorePill open={stayOpen} onToggle={() => setStayOpen(!stayOpen)}>숙박 타입별 설비 보기 ({stays.length})</MorePill>}
                </>
            )}

            {animal.length > 0 && (
                <>
                    {h3(v('animal_title') || '동물 체험 안내')}
                    <Bullets items={animal} compact={compact} />
                </>
            )}

            {closing && <p style={{ margin: `${compact ? 24 : 32}px 0 0`, padding: 16, borderRadius: 12, background: SD.gray50, textAlign: 'center', fontSize: compact ? 14 : 15, fontWeight: 700, color: SD.gray800 }}>{closing}</p>}
        </div>
    );
}
