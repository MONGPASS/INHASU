import { useEffect, useState } from 'react';
import type { DesignBlockContent, DetailContentBlock, ProductFAQ } from '../../types/product';
import { api } from '../../lib/api';
import { AdminLoading, AdminTextArea, AdminTextInput, IconPlus, adminConfirm, adminNotify } from './ui';
import { getDesignTemplate } from '../product/designTemplates/registry';
import { suffixOf, visibleInstances } from '../product/designTemplates/sections';
import { useAllDesignDefaults } from '../product/designTemplates/globalDefaults';
import { TOUR_FAQ_STARTER_ROWS } from './tourFaqStarter';
import './ProductFaqEditor.css';

/**
 * 상품 수정의 ‘FAQ’ 탭 — 상품 페이지 ‘자주 묻는 질문’(2026-11-27). 모양은 2026-11-30 디자인 ‘관리자 — 상품 수정 · FAQ’:
 * 고객 화면 노출 순서 띠(1 이 상품 질문 → 2 공통 질문) → 이 상품에만 보이는 질문(상품 저장과 함께, `product.faqs`)
 * → 모든 상품 공통 질문(접히는 Q 목록 · 저장됨/변경 있음/저장 전 꼬리표 · ‘공통 질문 저장’이 /api/tour-faqs에 바로 저장) + 오른쪽 미리보기.
 * 공통 질문을 아직 저장한 적이 없으면 지금 상품 페이지에 보이던 질문(디자인 블록 FAQ 칸)으로, 그것도 없으면 기본 질문으로 채워 보여 준다.
 * FAQ 관리의 ‘투어 공통 FAQ’ 탭(TourFAQEditor)과 같은 자료다.
 */

interface FAQRow { id?: string; question: string; answer: string }

/** 이 상품 디자인 블록의 FAQ 칸에 적혀 있던 질문·답변(공통 질문을 처음 채울 값) */
function useDesignFaqRows(blocks: DetailContentBlock[]): FAQRow[] {
    const all = useAllDesignDefaults();
    for (const block of blocks) {
        if (block.type !== 'design') continue;
        const content = block.content as DesignBlockContent;
        const def = getDesignTemplate(content?.templateId ?? '');
        const faqSections = Object.entries(def?.pageParts ?? {}).filter(([, part]) => part === 'faq').map(([id]) => id);
        if (!def || faqSections.length === 0) continue;
        const instance = visibleInstances(def, content.sections).find((i) => faqSections.includes(i.def));
        if (!instance) continue;
        const suffix = suffixOf(instance.id);
        const shared = all[def.id] || {};
        const value = (key: string) => content.values?.[key + suffix] || shared[key] || def.fields.find((f) => f.key === key)?.default || '';
        const rows: FAQRow[] = [];
        for (let n = 1; n <= 5; n++) {
            const question = value(`faq${n}_q`).trim(), answer = value(`faq${n}_a`).trim();
            if (question) rows.push({ question, answer });
        }
        return rows;
    }
    return [];
}

const Chevron = ({ open }: { open: boolean }) => <svg className={`pfe-chev${open ? ' is-open' : ''}`} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;
const Up = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>;
const Down = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;
const Trash = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" /></svg>;

/** 접히는 질문 한 개(공통·상품 질문 같은 모양) */
function FaqItem({ n, q, a, open, first, last, onToggle, onUp, onDown, onRemove, onQ, onA, label }: {
    n: number; q: string; a: string; open: boolean; first: boolean; last: boolean; label: string;
    onToggle: () => void; onUp: () => void; onDown: () => void; onRemove: () => void; onQ: (v: string) => void; onA: (v: string) => void;
}) {
    return (
        <article className={`pfe-item${open ? ' is-open' : ''}`}>
            <div className="pfe-item-head">
                <button type="button" className="adm-pfe-toggle" aria-expanded={open} onClick={onToggle}>
                    <span className="pfe-qno">Q{n}</span>
                    <span className="pfe-qtext">{q || '새 질문'}</span>
                    <Chevron open={open} />
                </button>
                <span className="pfe-rule" aria-hidden="true" />
                <button type="button" className="adm-pfe-icon" aria-label={`${label} ${n} 위로`} disabled={first} onClick={onUp}><Up /></button>
                <button type="button" className="adm-pfe-icon" aria-label={`${label} ${n} 아래로`} disabled={last} onClick={onDown}><Down /></button>
                <button type="button" className="adm-pfe-icon" aria-label={`${label} ${n} 삭제`} onClick={onRemove}><Trash /></button>
            </div>
            {open && (
                <div className="pfe-item-body">
                    <label className="pfe-field"><span>질문</span><AdminTextInput className="pfe-input" value={q} placeholder="예) 승마가 처음이어도 참가할 수 있나요?" onChange={(e) => onQ(e.target.value)} /></label>
                    <label className="pfe-field"><span>답변</span><AdminTextArea className="pfe-input" minRows={4} value={a} placeholder="답변을 적어 주세요." onChange={(e) => onA(e.target.value)} /></label>
                </div>
            )}
        </article>
    );
}

const swap = <T,>(list: T[], i: number, j: number) => { if (j < 0 || j >= list.length) return list; const next = list.slice(); [next[i], next[j]] = [next[j], next[i]]; return next; };

export function ProductFaqEditor({ faqs, onChange, blocks }: { faqs: ProductFAQ[]; onChange: (next: ProductFAQ[]) => void; blocks: DetailContentBlock[] }) {
    const designRows = useDesignFaqRows(blocks);
    const starter: FAQRow[] = designRows.length > 0 ? designRows : TOUR_FAQ_STARTER_ROWS;
    // 공통 질문: null = 저장된 것이 없어 시작 질문을 그대로 보여 주는 중(아직 고치지 않음)
    const [stored, setStored] = useState<FAQRow[] | null>(null);
    const [edited, setEdited] = useState<FAQRow[] | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [openCommon, setOpenCommon] = useState<number[]>([0]);
    const [openProduct, setOpenProduct] = useState<number[]>([]);
    useEffect(() => {
        let active = true;
        api.tourFaqs.list().then((data) => {
            if (active && Array.isArray(data) && data.length > 0) setStored(data.map((d) => ({ id: d.id, question: d.question, answer: d.answer })));
        }).catch((e) => console.error('Tour FAQ load failed:', e)).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, []);
    const common = edited ?? stored ?? starter;
    const setCommon = (next: FAQRow[]) => setEdited(next);
    const neverSaved = !stored;
    const dirty = edited !== null || neverSaved;
    const badge = !dirty ? '저장됨' : stored ? '변경 있음' : '저장 전';

    const saveCommon = async () => {
        if (saving) return;
        const clean = common.map((r) => ({ id: r.id, question: r.question.trim(), answer: r.answer.trim() })).filter((r) => r.question || r.answer);
        if (!await adminConfirm({ title: '공통 질문 저장', confirmLabel: '모든 상품에 저장',
            message: clean.length ? '이 질문들을 모든 상품 페이지에 함께 보여 줄까요?\n저장하면 바로 반영돼요. 상품 저장은 따로 누르지 않아도 돼요.'
                : '공통 질문이 없어요. 빈 상태로 저장하면 상품 페이지에 기본 질문이 보여요. 계속할까요?' })) return;
        setSaving(true);
        try {
            await api.tourFaqs.saveBulk(clean);
            const refreshed = await api.tourFaqs.list();
            setStored(Array.isArray(refreshed) && refreshed.length ? refreshed.map((d) => ({ id: d.id, question: d.question, answer: d.answer })) : null);
            setEdited(null);
            adminNotify('공통 질문을 저장했어요. 모든 상품에 반영됐어요.', 'success');
        } catch (e) {
            adminNotify('저장하지 못했어요: ' + (e instanceof Error ? e.message : '알 수 없는 오류'), 'error');
        } finally { setSaving(false); }
    };
    const removeCommon = async (i: number) => {
        if (!await adminConfirm('이 공통 질문을 삭제할까요? ‘공통 질문 저장’을 눌러야 반영돼요.')) return;
        setCommon(common.filter((_, j) => j !== i)); setOpenCommon([]);
    };
    const preview = [...faqs.filter((f) => f.q.trim()).map((f) => f.q), ...common.filter((r) => r.question.trim() && !faqs.some((f) => f.q.trim() === r.question.trim())).map((r) => r.question)];

    return (
        <div className="pfe">
            <div className="pfe-main">
                <div className="pfe-order">
                    <b>고객 화면 노출 순서</b>
                    <span className="pfe-order-steps"><span className="is-dark">1 이 상품 질문</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg><span>2 공통 질문</span></span>
                    <span className="pfe-order-note">같은 질문이 두 곳에 있으면 이 상품의 답변만 보여요</span>
                </div>

                <section className="pfe-card" aria-label="이 상품에만 보이는 질문">
                    <div className="pfe-card-head">
                        <div><h2>이 상품에만 보이는 질문 <span>{faqs.length}</span></h2><p>이 상품에만 해당하는 내용이에요. ‘상품 저장’으로 저장돼요.</p></div>
                        <button type="button" className="adm-pa-sbtn" onClick={() => { onChange([...faqs, { q: '', a: '' }]); setOpenProduct([faqs.length]); }}><IconPlus />상품 질문 추가</button>
                    </div>
                    {faqs.length === 0 ? (
                        <div className="pfe-empty">
                            <span className="pfe-empty-ico" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01" /></svg></span>
                            <span><b>이 상품에만 보이는 질문이 없어요</b><span>없어도 괜찮아요. 고객 화면에는 공통 질문만 보여요.</span></span>
                        </div>
                    ) : (
                        <div className="pfe-items">
                            {faqs.map((f, i) => (
                                <FaqItem key={i} n={i + 1} q={f.q} a={f.a} label="상품 질문" open={openProduct.includes(i)} first={i === 0} last={i === faqs.length - 1}
                                    onToggle={() => setOpenProduct((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]))}
                                    onUp={() => { onChange(swap(faqs, i, i - 1)); setOpenProduct([]); }} onDown={() => { onChange(swap(faqs, i, i + 1)); setOpenProduct([]); }}
                                    onRemove={() => { onChange(faqs.filter((_, j) => j !== i)); setOpenProduct([]); }}
                                    onQ={(v) => onChange(faqs.map((x, j) => (j === i ? { ...x, q: v } : x)))} onA={(v) => onChange(faqs.map((x, j) => (j === i ? { ...x, a: v } : x)))} />
                            ))}
                        </div>
                    )}
                </section>

                <section className="pfe-card" aria-label="모든 상품 공통 질문">
                    <div className="pfe-card-head">
                        <div><h2>모든 상품 공통 질문 <span>{common.length}</span><em className="pfe-badge">{badge}</em></h2><p>한 번 저장하면 모든 상품 페이지에 같은 질문이 보여요. 상품 저장과 따로 저장돼요.</p></div>
                        <button type="button" className="adm-pfe-save" disabled={saving || loading || !dirty} onClick={() => void saveCommon()}>{saving ? '저장 중…' : '공통 질문 저장'}</button>
                    </div>
                    {loading ? <AdminLoading inline label="공통 질문을 불러오는 중…" /> : <>
                        {neverSaved && <p className="pfe-never"><b>아직 저장한 공통 질문이 없어요.</b> {designRows.length ? '지금 상품 페이지에 보이던 질문으로' : '자주 받는 질문으로'} 채워 두었어요. 확인하고 저장하면 모든 상품에 적용돼요.</p>}
                        <div className="pfe-items">
                            {common.map((r, i) => (
                                <FaqItem key={r.id || `n${i}`} n={i + 1} q={r.question} a={r.answer} label="공통 질문" open={openCommon.includes(i)} first={i === 0} last={i === common.length - 1}
                                    onToggle={() => setOpenCommon((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]))}
                                    onUp={() => { setCommon(swap(common, i, i - 1)); setOpenCommon([]); }} onDown={() => { setCommon(swap(common, i, i + 1)); setOpenCommon([]); }}
                                    onRemove={() => { void removeCommon(i); }}
                                    onQ={(v) => setCommon(common.map((x, j) => (j === i ? { ...x, question: v } : x)))} onA={(v) => setCommon(common.map((x, j) => (j === i ? { ...x, answer: v } : x)))} />
                            ))}
                        </div>
                        <button type="button" className="adm-pa-dashed is-block" onClick={() => { setCommon([...common, { question: '', answer: '' }]); setOpenCommon([common.length]); }}><IconPlus />공통 질문 추가</button>
                    </>}
                </section>
            </div>
            <aside className="pfe-aside" aria-label="고객 화면 미리보기">
                <p className="pfe-aside-eyebrow">고객 화면 미리보기</p>
                <p className="pfe-aside-title">자주 묻는 질문</p>
                <ol>{preview.map((q, i) => <li key={`${i}-${q}`}><b>Q</b><span>{q}</span></li>)}</ol>
                <p className="pfe-aside-note">{faqs.length ? '이 상품 질문이 목록 맨 위에 먼저 보여요.' : '이 상품 질문이 생기면 이 목록 맨 위에 먼저 보여요.'}</p>
            </aside>
        </div>
    );
}
