import React from 'react';
import type { TourProduct, DetailContentBlock, DayInfoContent, DesignBlockContent, TimelineContent } from '../../../types/product';
import { getOptimizedImageUrl } from '../../../utils/cloudflareImage';
import { designTemplates } from '../../product/designTemplates/registry';
import { IconCheck, IconImage, IconTrash, AdminIconButton } from '../ui';
import { ProductTypeMark } from './ProductTypeMark';
import './ProductEditorAside.css';

/* 상품 수정 오른쪽 안내판 — 디자인 ‘관리자 — 상품 수정’ 탭마다 다른 카드(2026-11-30).
   기본 정보: 고객 화면 미리보기 + 필수 항목 / 상세 정보: 블록 순서 + 작성 팁 / 일정: 일차 바로가기
   가격/옵션: 인원별 1인 요금 미리보기 / 대표 명소: 고른 명소 순서 / 포함/불포함: 고객 화면 미리보기.
   유의사항·FAQ는 편집기 안에 자기 안내판이 있어 이 판을 쓰지 않는다. */

export type ProductEditorAsideTab = 'basic' | 'details' | 'itinerary' | 'spots' | 'options' | 'includes';

interface Props {
    tab: ProductEditorAsideTab;
    form: Partial<TourProduct>;
    requiredChecks: Array<[string, boolean]>;
    /** 일차 바로가기 — 그 일차를 펼치고 그 자리로 옮긴다 */
    onFocusDay?: (blockId: string | undefined, index: number) => void;
    onRemoveSpot?: (index: number) => void;
}

const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`;

const BLOCK_TYPE: Record<string, string> = { image: 'IMAGE', slide: 'SLIDE', divider: 'DIVIDER', timeline: 'TIMELINE', dayInfo: 'DAY', design: 'DESIGN' };

function blockName(block: DetailContentBlock): string {
    const c = block.content as unknown;
    if (block.type === 'design') {
        const id = (c as DesignBlockContent)?.templateId;
        return designTemplates.find((t) => t.id === id)?.name || '디자인 템플릿';
    }
    if (block.type === 'dayInfo') {
        const d = c as DayInfoContent;
        return [d?.dayLabel, d?.title].filter(Boolean).join(' · ') || '일차';
    }
    if (block.type === 'timeline') return (c as TimelineContent)?.title || '타임라인';
    if (block.type === 'slide') return (c as { title?: string })?.title || '슬라이드';
    if (block.type === 'image') return '이미지';
    return '구분선·여백';
}

function scrollToBlock(index: number) {
    const el = document.querySelector(`[data-detail-block="${index}"]`);
    if (el instanceof HTMLElement) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** 일정 블록을 일차로 묶는다 — 일차 머리(dayInfo) 다음의 타임라인 수를 센다 */
function itineraryDays(blocks: DetailContentBlock[]) {
    const days: Array<{ id: string | undefined; label: string; title: string; count: number }> = [];
    for (const b of blocks) {
        if (b.type === 'dayInfo') {
            const d = b.content as DayInfoContent;
            days.push({ id: b.id, label: d?.dayLabel || `${days.length + 1}일차`, title: d?.title || '', count: 0 });
        } else if (b.type === 'timeline' && days.length) days[days.length - 1].count += 1;
    }
    return days;
}

export const ProductEditorAside: React.FC<Props> = ({ tab, form, requiredChecks, onFocusDay, onRemoveSpot }) => {
    if (tab === 'basic') {
        const done = requiredChecks.filter(([, ok]) => ok).length;
        const pct = requiredChecks.length ? Math.round(done / requiredChecks.length * 100) : 0;
        const img = form.mainImages?.[0];
        return (
            <aside className="pea" aria-label="상품 미리보기와 필수 항목">
                <section className="pea-card is-preview">
                    <p className="pea-card-head">고객 화면 미리보기</p>
                    <div className="pea-card-body">
                    <div className="pea-photo">
                        {img ? <img src={getOptimizedImageUrl(img, 'productThumbnail')} alt="" /> : <span className="pea-photo-empty"><IconImage /></span>}
                        {form.packageType && <ProductTypeMark type={form.packageType} className="pea-photo-mark" />}
                    </div>
                    <p className="pea-name">{form.name?.trim() || '상품명을 입력하세요'}</p>
                    <p className="pea-meta">{[form.category, form.duration].filter(Boolean).join(' · ') || '카테고리 · 기간'}</p>
                    <p className="pea-price">{won(Number(form.price) || 0)}<span>~</span></p>
                    </div>
                </section>
                <section className="pea-card is-checks">
                    <div className="pea-head"><h2>필수 항목</h2><span className="pea-count">{done} / {requiredChecks.length}</span></div>
                    <progress className="pea-progress" max={100} value={pct} aria-label={`필수 항목 ${done}/${requiredChecks.length}`} />
                    <ul className="pea-checks">
                        {requiredChecks.map(([label, ok]) => (
                            <li key={label} className={ok ? 'is-done' : ''}><span aria-hidden="true"><IconCheck /></span>{label}</li>
                        ))}
                    </ul>
                </section>
            </aside>
        );
    }

    if (tab === 'details') {
        const blocks = form.detailBlocks || [];
        return (
            <aside className="pea" aria-label="블록 순서와 작성 팁">
                <section className="pea-card">
                    <div className="pea-head"><h2>블록 순서</h2><span className="pea-count">{blocks.length}개</span></div>
                    {blocks.length ? (
                        <ol className="pea-list is-blocks">
                            {blocks.map((b, i) => (
                                <li key={b.id ?? i}>
                                    <a href={`#block-${i + 1}`} onClick={(e) => { e.preventDefault(); scrollToBlock(i); }}>
                                        <span className="pea-grip" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg></span>
                                        <span className="pea-no is-square">{i + 1}</span>
                                        <span className="pea-text"><b>{blockName(b)}</b><small>{BLOCK_TYPE[b.type] || b.type}</small></span>
                                    </a>
                                </li>
                            ))}
                        </ol>
                    ) : <p className="pea-empty">아직 블록이 없어요. 왼쪽 ‘블록 추가’에서 쌓아 보세요.</p>}
                </section>
                <section className="pea-card">
                    <h2 className="pea-title">작성 팁</h2>
                    <ul className="pea-tips">
                        <li>첫 블록은 가장 눈에 띄는 사진으로 시작해요.</li>
                        <li>모바일 미리보기에서 글자가 잘리지 않는지 확인해요.</li>
                        <li>일정은 ‘일정’ 탭에서 고치면 상세 페이지 일정에 함께 반영돼요.</li>
                    </ul>
                </section>
            </aside>
        );
    }

    if (tab === 'itinerary') {
        const days = itineraryDays(form.itineraryBlocks || []);
        return (
            <aside className="pea" aria-label="일차 바로가기">
                <section className="pea-card">
                    <h2 className="pea-title">일차 바로가기</h2>
                    {days.length ? (
                        <ol className="pea-list">
                            {days.map((d, i) => (
                                <li key={d.id ?? i}>
                                    <a href={`#day-${i + 1}`} onClick={(e) => { e.preventDefault(); onFocusDay?.(d.id, i); }}>
                                        <span className="pea-day">{d.label}</span>
                                        <span className="pea-text"><span>{d.title || '제목 없음'}</span></span>
                                        <span className="pea-badge">{d.count}</span>
                                    </a>
                                </li>
                            ))}
                        </ol>
                    ) : <p className="pea-empty">아직 일차가 없어요. 왼쪽에서 일정표를 만들어 보세요.</p>}
                </section>
            </aside>
        );
    }

    if (tab === 'options') {
        const tiers = [...(form.pricingOptions || [])].filter((t) => t.people > 0).sort((a, b) => a.people - b.people);
        const min = tiers.length ? Math.min(...tiers.map((t) => t.pricePerPerson || Infinity)) : Number(form.price) || 0;
        return (
            <aside className="pea" aria-label="가격 미리보기">
                <section className="pea-card is-price">
                    <p className="pea-eyebrow">고객 화면 미리보기</p>
                    <p className="pea-meta">1인 요금</p>
                    <p className="pea-price is-large">{won(Number.isFinite(min) ? min : 0)}<span>~</span></p>
                    {tiers.length > 0 && (
                        <div className="pea-tiers">
                            <p>인원별 1인 요금</p>
                            {tiers.map((t) => <div key={t.people} className={t.pricePerPerson === min ? 'is-min' : ''}><span>{t.people}명 시 1인</span><b>{won(t.pricePerPerson || 0)}</b></div>)}
                        </div>
                    )}
                    <p className="pea-note">예약금은 지금 결제, 잔금은 현지에서 현금 결제로 안내돼요.</p>
                </section>
            </aside>
        );
    }

    if (tab === 'spots') {
        const spots = form.representativeSpots || [];
        return (
            <aside className="pea" aria-label="선택한 명소">
                <section className="pea-card">
                    <div className="pea-head"><h2>선택한 명소 <span className="pea-count">{spots.length}</span></h2></div>
                    <p className="pea-note">이 순서대로 예약 일정표에 들어가요.</p>
                    {spots.length ? (
                        <ol className="pea-list">
                            {spots.map((s, i) => (
                                <li key={`${s.name}-${i}`} className="pea-row">
                                    <span className="pea-no is-dark">{i + 1}</span>
                                    <span className="pea-text"><span>{s.name}</span>{s.region && <small>{s.region}</small>}</span>
                                    {onRemoveSpot && <AdminIconButton size="sm" label={`${s.name} 선택 해제`} onClick={() => onRemoveSpot(i)}><IconTrash /></AdminIconButton>}
                                </li>
                            ))}
                        </ol>
                    ) : <p className="pea-empty">왼쪽 목록에서 명소를 누르면 순서대로 들어가요.</p>}
                </section>
            </aside>
        );
    }

    // includes
    const inc = (form.included || []).filter(Boolean);
    const exc = (form.excluded || []).filter(Boolean);
    return (
        <aside className="pea" aria-label="포함·불포함 미리보기">
            <section className="pea-card is-terms">
                <p className="pea-eyebrow">고객 화면 미리보기</p>
                <p className="pea-title">포함사항</p>
                {inc.length ? <ul className="pea-bullets is-inc">{inc.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="pea-empty">고른 항목이 없어요.</p>}
                <p className="pea-title is-split">불포함사항</p>
                {exc.length ? <ul className="pea-bullets is-exc">{exc.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="pea-empty">고른 항목이 없어요.</p>}
            </section>
        </aside>
    );
};
