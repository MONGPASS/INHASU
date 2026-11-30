import type { DesignBlockContent, DetailContentBlock, ProductFAQ } from '../../types/product';
import { AdminButton, AdminCard, AdminEmpty, AdminField, AdminIconButton, AdminMessage, AdminTextArea, AdminTextInput, IconArrowDown, IconArrowUp, IconPlus, IconTrash } from './ui';
import { getDesignTemplate } from '../product/designTemplates/registry';
import { suffixOf, visibleInstances } from '../product/designTemplates/sections';
import { useAllDesignDefaults } from '../product/designTemplates/globalDefaults';
import { TourFAQEditor } from './TourFAQEditor';
import './ProductFaqEditor.css';

/**
 * 상품 수정의 ‘FAQ’ 탭(2026-11-27) — 상품 페이지 ‘자주 묻는 질문’을 고친다.
 * ① 이 상품에만 보이는 질문: 상품과 함께 저장한다(`product.faqs`). 상품 페이지에서 공통 질문보다 먼저 나온다.
 * ② 모든 상품 공통 질문: 이 탭의 ‘공통 질문 저장’이 바로 저장하고(/api/tour-faqs) 상품 저장과 따로다.
 * 공통 질문을 아직 저장한 적이 없으면 지금 상품 페이지에 보이던 질문(디자인 블록 ‘FAQ’ 칸: 상품 값 → 사이트 공통값 → 원본 문구)으로
 * 채워 보여 주므로, 그대로 저장하면 지금 내용이 공통 질문이 된다.
 */

/** 이 상품 디자인 블록의 FAQ 칸에 적혀 있던 질문·답변(공통 질문을 처음 채울 값) */
function useDesignFaqRows(blocks: DetailContentBlock[]): { question: string; answer: string }[] {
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
        const rows: { question: string; answer: string }[] = [];
        for (let n = 1; n <= 5; n++) {
            const question = value(`faq${n}_q`).trim(), answer = value(`faq${n}_a`).trim();
            if (question) rows.push({ question, answer });
        }
        return rows;
    }
    return [];
}

export function ProductFaqEditor({ faqs, onChange, blocks }: { faqs: ProductFAQ[]; onChange: (next: ProductFAQ[]) => void; blocks: DetailContentBlock[] }) {
    const designRows = useDesignFaqRows(blocks);
    const update = (i: number, patch: Partial<ProductFAQ>) => onChange(faqs.map((f, n) => (n === i ? { ...f, ...patch } : f)));
    const move = (i: number, dir: -1 | 1) => {
        const j = i + dir;
        if (j < 0 || j >= faqs.length) return;
        const next = faqs.slice();
        [next[i], next[j]] = [next[j], next[i]];
        onChange(next);
    };

    return (
        <div className="pfe">
            <AdminMessage tone="info" title="상품 페이지 ‘자주 묻는 질문’에 이 순서로 보여요">
                이 상품에만 보이는 질문이 먼저 나오고, 그 아래에 모든 상품 공통 질문이 이어져요. 같은 질문이 두 곳에 있으면 이 상품의 답변만 보여요.
            </AdminMessage>

            <AdminCard title="이 상품에만 보이는 질문" description="이 상품에만 해당하는 내용을 적어요. 아래 ‘상품 저장’을 눌러야 저장돼요.">
                <div className="pfe-rows">
                    {faqs.length === 0 && <AdminEmpty title="이 상품에만 보이는 질문이 없어요." description="없어도 괜찮아요. 공통 질문만 보여요." />}
                    {faqs.map((faq, i) => (
                        <section key={i} className="pfe-row" aria-label={`상품 질문 ${i + 1}`}>
                            <div className="pfe-row-head">
                                <span className="pfe-no">Q{i + 1}.</span>
                                <span className="pfe-row-actions">
                                    <AdminIconButton size="sm" label={`상품 질문 ${i + 1} 위로`} disabled={i === 0} onClick={() => move(i, -1)}><IconArrowUp /></AdminIconButton>
                                    <AdminIconButton size="sm" label={`상품 질문 ${i + 1} 아래로`} disabled={i === faqs.length - 1} onClick={() => move(i, 1)}><IconArrowDown /></AdminIconButton>
                                    <AdminIconButton size="sm" label={`상품 질문 ${i + 1} 삭제`} className="pfe-danger" onClick={() => onChange(faqs.filter((_, n) => n !== i))}><IconTrash /></AdminIconButton>
                                </span>
                            </div>
                            <AdminField label="질문">
                                {(id) => <AdminTextInput id={id} value={faq.q} placeholder="예) 승마가 처음이어도 참가할 수 있나요?" onChange={(e) => update(i, { q: e.target.value })} />}
                            </AdminField>
                            <AdminField label="답변">
                                {(id) => <AdminTextArea id={id} minRows={3} value={faq.a} placeholder="답변을 적어 주세요." onChange={(e) => update(i, { a: e.target.value })} />}
                            </AdminField>
                        </section>
                    ))}
                    <AdminButton variant="weak" fullWidth leading={<IconPlus />} onClick={() => onChange([...faqs, { q: '', a: '' }])}>상품 질문 추가</AdminButton>
                </div>
            </AdminCard>

            <AdminCard title="모든 상품 공통 질문" description="한 번 저장하면 모든 상품 페이지에 같은 질문이 보여요. 상품 저장과 따로, 아래 ‘공통 질문 저장’으로 바로 저장돼요.">
                <TourFAQEditor embedded starterRows={designRows.length > 0 ? designRows : undefined} />
            </AdminCard>
        </div>
    );
}
