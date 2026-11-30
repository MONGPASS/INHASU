import { useState } from 'react';
import type { DesignBlockContent, DetailContentBlock } from '../../types/product';
import { AdminFileButton, AdminTextArea, AdminTextInput, IconPlus, adminConfirm, adminNotify } from './ui';
import { designTemplates, getDesignTemplate } from '../product/designTemplates/registry';
import { suffixOf, visibleInstances } from '../product/designTemplates/sections';
import { saveDesignDefaults, useAllDesignDefaults } from '../product/designTemplates/globalDefaults';
import { uploadImage } from '../../utils/upload';
import './ProductNoticeEditor.css';

/**
 * 상품 수정의 ‘유의사항’ 탭 — **모든 상품 공통** 유의사항(2026-11-27 오너 요청).
 * 모양은 2026-11-30 디자인 ‘관리자 — 상품 수정 · 유의사항’: 위에 붙는 공통 안내 띠(저장 단추) → 번호 붙은 접는 구역 6개
 * (머리 · 예약금 취소 규정 · 투어 안내 · 숙박 안내 · 동물 체험 안내 · 맺음 문구) + 오른쪽 섹션 바로가기.
 * 저장 자리는 사이트 공통값(settings `design_defaults`)이고 상품 저장과 따로다. 공통값이 없으면 이 상품의 값 → 디자인 원본 문구로 채워 보여 준다.
 * 숙박 타입 줄을 지우면 뒤 줄을 당기고 비운 칸에는 공백 한 칸을 저장한다(원본 문구가 되살아나지 않게 — 고객 화면은 이름·설비가 빈 줄을 뺀다).
 */
const NOTICE_SECTION = '19 예약 전 확인사항';
const STAY_ROWS = [1, 2, 3, 4];
const DEFAULT_SPEC_LABELS = ['전기', '샤워', '화장실', '난방'];

function findNoticeBlock(blocks: DetailContentBlock[]): { content: DesignBlockContent; suffix: string } | null {
    for (const block of blocks) {
        if (block.type !== 'design') continue;
        const content = block.content as DesignBlockContent;
        const def = getDesignTemplate(content?.templateId ?? '');
        if (!def) continue;
        const instance = visibleInstances(def, content.sections).find((i) => i.def === NOTICE_SECTION);
        if (instance) return { content, suffix: suffixOf(instance.id) };
    }
    return null;
}

const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean);
/** 설비 ‘이름: 내용’ 줄을 [이름, 내용]으로 */
const specPairs = (text: string): Array<[string, string]> => {
    const rows = lines(text).map((l) => { const i = l.indexOf(':'); return i < 0 ? [l, ''] as [string, string] : [l.slice(0, i).trim(), l.slice(i + 1).trim()] as [string, string]; });
    for (const label of DEFAULT_SPEC_LABELS) if (!rows.some(([k]) => k === label)) rows.push([label, '']);
    return rows;
};
const SECTIONS = [
    { id: 1, title: '머리', sub: '유의 사항 제목 아래 설명' },
    { id: 2, title: '예약금 취소 규정', sub: '본문 + 검은 강조 상자' },
    { id: 3, title: '투어 안내', sub: '점 목록 · 4개 이후 접힘' },
    { id: 4, title: '숙박 안내', sub: '강조 문구 + 숙박 타입별 설비 표' },
    { id: 5, title: '동물 체험 안내', sub: '점 목록' },
    { id: 6, title: '맺음 문구', sub: '맨 아래 회색 상자' },
];
const Chevron = ({ open }: { open: boolean }) => <svg className={`pne-chev${open ? ' is-open' : ''}`} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;
const Grip = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>;
const Xmark = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>;

export function ProductNoticeEditor({ blocks }: { blocks: DetailContentBlock[] }) {
    const found = findNoticeBlock(blocks);
    const def = (found && getDesignTemplate(found.content.templateId)) || designTemplates.find((t) => t.sharedSections?.includes(NOTICE_SECTION));
    const all = useAllDesignDefaults();
    const [draft, setDraft] = useState<Record<string, string>>({});
    const [uploading, setUploading] = useState('');
    const [saving, setSaving] = useState(false);
    const [open, setOpen] = useState<number[]>(SECTIONS.map((s) => s.id));
    const [drag, setDrag] = useState<{ key: string; from: number; over: number } | null>(null);
    const [adding, setAdding] = useState<Record<string, string>>({});
    const [extraRows, setExtraRows] = useState(0);
    if (!def) return null;
    const shared = all[def.id] || {};
    const fields = def.fields.filter((f) => f.section === NOTICE_SECTION);
    const defaults: Record<string, string> = {};
    for (const field of def.fields) defaults[field.key] = field.default ?? '';
    const productValue = (key: string) => (found ? found.content.values?.[key + found.suffix] || '' : '');
    const initial = (key: string) => shared[key] || productValue(key) || defaults[key] || '';
    const value = (key: string) => (key in draft ? draft[key] : initial(key));
    const set = (key: string, next: string) => setDraft((d) => ({ ...d, [key]: next }));
    const hasShared = fields.some((f) => !!shared[f.key]);
    const dirty = Object.keys(draft).some((key) => draft[key] !== initial(key)) || !hasShared;
    const busy = saving || !!uploading;

    const upload = async (key: string, file: File | undefined) => {
        if (!file) return;
        setUploading(key);
        try { set(key, await uploadImage(file, 'product-details')); }
        catch (error) { console.error('Notice image upload failed:', error); adminNotify('사진을 올리지 못했어요. 다시 시도해 주세요.', 'error'); }
        finally { setUploading(''); }
    };
    const save = async () => {
        if (!await adminConfirm({ title: '공통 유의사항 저장', confirmLabel: '모든 상품에 저장',
            message: '이 유의사항을 모든 상품에 함께 보여 줄까요?\n저장하면 바로 상품 페이지에 반영돼요. 상품 저장은 따로 누르지 않아도 돼요.' })) return;
        const next = { ...shared };
        for (const field of fields) {
            const v = value(field.key);
            // 공백 한 칸 = 일부러 비운 칸(지운 숙박 줄) — 원본 문구로 돌아가지 않게 그대로 남긴다. 그 밖의 빈 칸은 공통값을 지운다
            if (v === ' ') next[field.key] = ' ';
            else if (!v.trim()) delete next[field.key];
            else next[field.key] = v;
        }
        setSaving(true);
        try {
            await saveDesignDefaults({ ...all, [def.id]: next });
            setDraft({});
            adminNotify('공통 유의사항을 저장했어요. 모든 상품에 반영됐어요.', 'success');
        } catch (error) {
            console.error('Shared notice save failed:', error);
            adminNotify('저장하지 못했어요. 다시 시도해 주세요.', 'error');
        } finally { setSaving(false); }
    };

    const toggle = (id: number) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
    const jump = (id: number) => {
        setOpen((o) => (o.includes(id) ? o : [...o, id]));
        requestAnimationFrame(() => document.getElementById(`pne-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    };
    const field = (key: string, label: string, hint?: string, opts: { area?: boolean; rows?: number; className?: string } = {}) => (
        <label className="pne-field">
            <span className="pne-label"><b>{label}</b>{hint && <span>{hint}</span>}</span>
            {opts.area
                ? <AdminTextArea className="pne-input" minRows={opts.rows ?? 3} value={value(key)} onChange={(e) => set(key, e.target.value)} />
                : <AdminTextInput className={`pne-input${opts.className ? ` ${opts.className}` : ''}`} value={value(key)} onChange={(e) => set(key, e.target.value)} />}
        </label>
    );
    /** 점 목록(투어 안내·동물 체험): 한 줄 = 한 항목 */
    const list = (key: string, hint: string, foldAfter?: number) => {
        const items = lines(value(key));
        const write = (next: string[]) => set(key, next.join('\n'));
        return (
            <div className="pne-field">
                <span className="pne-label"><b>항목</b><span>{hint}</span></span>
                <ol className="pne-list">
                    {items.map((t, i) => (
                        <li key={`${i}-${t}`}>
                            <div className={`pne-item${drag?.key === key && drag.over === i && drag.from !== i ? ' is-drop' : ''}${drag?.key === key && drag.from === i ? ' is-dragging' : ''}`}
                                draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); setDrag({ key, from: i, over: i }); }}
                                onDragOver={(e) => { if (drag?.key !== key) return; e.preventDefault(); if (drag.over !== i) setDrag({ ...drag, over: i }); }}
                                onDrop={(e) => { e.preventDefault(); if (drag?.key === key && drag.from !== i) { const next = [...items]; const [m] = next.splice(drag.from, 1); next.splice(i, 0, m); write(next); } setDrag(null); }}
                                onDragEnd={() => setDrag(null)}>
                                <span className="pne-grip"><Grip /></span>
                                <span className="pne-no">{i + 1}</span>
                                <AdminTextInput className="pne-item-text" aria-label={`${i + 1}번 항목`} value={t} onChange={(e) => write(items.map((x, j) => (j === i ? e.target.value : x)))} />
                                <button type="button" className="adm-pne-x" aria-label={`${i + 1}번 항목 삭제`} onClick={() => write(items.filter((_, j) => j !== i))}><Xmark /></button>
                            </div>
                            {foldAfter && i === foldAfter - 1 && items.length > foldAfter && <div className="pne-fold"><span />여기까지 먼저 보이고, 아래는 ‘전체 보기’로 펼쳐져요<span /></div>}
                        </li>
                    ))}
                </ol>
                <AdminTextInput className="pne-add" leading={<IconPlus />} aria-label="항목 추가" placeholder="새 항목 입력 후 Enter" value={adding[key] || ''}
                    onChange={(e) => setAdding((a) => ({ ...a, [key]: e.target.value }))}
                    onKeyDown={(e) => {
                        if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                        e.preventDefault();
                        const v = (adding[key] || '').trim();
                        if (v) { write([...items, v]); setAdding((a) => ({ ...a, [key]: '' })); }
                    }} />
            </div>
        );
    };

    // 숙박 표
    const head = value('gt_head').split('|');
    const setHead = (i: number, next: string) => set('gt_head', [0, 1, 2].map((n) => (n === i ? next : head[n] || '').replace(/\|/g, '')).join('|'));
    const rowFilled = (n: number) => !!(value(`gt${n}_name`).trim() || value(`gt${n}_spec`).trim() || value(`gt${n}_img`).trim());
    const filledCount = STAY_ROWS.filter(rowFilled).length;
    const rowCount = Math.min(4, Math.max(filledCount, STAY_ROWS.reduce((m, n) => (rowFilled(n) ? n : m), 0)) + extraRows);
    const removeRow = (n: number) => {
        setDraft((d) => {
            const next = { ...d };
            const val = (k: string) => (k in next ? next[k] : initial(k));
            for (let r = n; r < 4; r += 1) for (const f of ['name', 'img', 'spec']) next[`gt${r}_${f}`] = val(`gt${r + 1}_${f}`) || ' ';
            for (const f of ['name', 'img', 'spec']) next[`gt4_${f}`] = ' ';
            return next;
        });
        if (extraRows > 0) setExtraRows(extraRows - 1);
    };
    const nameParts = (n: number) => { const [main = '', ...rest] = value(`gt${n}_name`).split('\n'); return [main.trim(), rest.join(' ').trim()]; };
    const setName = (n: number, i: number, v: string) => { const p = nameParts(n); p[i] = v; set(`gt${n}_name`, p[1] ? `${p[0]}\n${p[1]}` : p[0] || ' '); };
    const setSpec = (n: number, label: string, v: string) => set(`gt${n}_spec`, specPairs(value(`gt${n}_spec`)).map(([k, x]) => `${k}: ${k === label ? v : x}`).join('\n'));

    const body = (id: number) => {
        if (id === 1) return field('terms_title', '설명 문구', '‘유의 사항’ 제목 아래 회색 설명으로 보여요');
        if (id === 2) return <>
            {field('cancel_title', '제목')}
            {field('cancel_body', '본문', '줄바꿈한 그대로 문단으로 보여요', { area: true, rows: 3 })}
            {field('cancel_box', '강조 상자', '검은 상자 안에 흰 굵은 글자로 보여요', { className: 'is-dark' })}
        </>;
        if (id === 3) return <>{field('tour_title', '제목')}{list('tour_body', '상품 페이지에서 앞의 4개만 먼저 보여요', 4)}</>;
        if (id === 4) return <>
            {field('gerstay_title', '제목')}
            {field('gerstay_lead', '강조 문구', '설명 맨 앞에 굵은 글자로 보여요', { className: 'is-bold' })}
            {field('gerstay_body', '설명', '강조 문구 뒤에 이어서 보여요', { area: true, rows: 3 })}
            <div className="pne-field">
                <span className="pne-label"><b>숙박 타입별 설비 표</b><span>‘숙박 타입별 설비 보기’를 누르면 펼쳐져요</span></span>
                <div className="pne-table">
                    <div className="pne-trow is-head">
                        <span />
                        <AdminTextInput className="pne-cell" aria-label="표 머리 2" value={head[1] || ''} onChange={(e) => setHead(1, e.target.value)} />
                        <AdminTextInput className="pne-cell" aria-label="표 머리 1" value={head[0] || ''} onChange={(e) => setHead(0, e.target.value)} />
                        <AdminTextInput className="pne-cell" aria-label="표 머리 3" value={head[2] || ''} onChange={(e) => setHead(2, e.target.value)} />
                        <span />
                    </div>
                    {STAY_ROWS.slice(0, rowCount).map((n) => {
                        const imgKey = `gt${n}_img`;
                        const img = value(imgKey).trim();
                        const [main, sub] = nameParts(n);
                        return (
                            <div key={n} className="pne-trow">
                                <span className="pne-rowno">{n}</span>
                                <div className="pne-photo">
                                    {img ? <img src={img} alt={`${main || n} 참고 사진`} /> : <span className="pne-photo-empty">사진 없음</span>}
                                    <AdminFileButton size="sm" className="pne-photo-btn" accept="image/*" disabled={busy} onFiles={(files) => upload(imgKey, files[0])}>
                                        {uploading === imgKey ? '올리는 중…' : img ? '사진 바꾸기' : '사진 올리기'}
                                    </AdminFileButton>
                                </div>
                                <div className="pne-col">
                                    <span className="pne-col-label">이름</span>
                                    <AdminTextInput className="pne-cell is-bold" aria-label="숙박 타입 이름" value={main} onChange={(e) => setName(n, 0, e.target.value)} />
                                    <AdminTextInput className="pne-cell" aria-label="부가 표기" placeholder="예) (실속)" value={sub} onChange={(e) => setName(n, 1, e.target.value)} />
                                </div>
                                <div className="pne-col">
                                    <span className="pne-col-label">설비</span>
                                    <div className="pne-spec">
                                        {specPairs(value(`gt${n}_spec`)).map(([label, v]) => (
                                            <label key={label} className="pne-spec-row"><span>{label}</span><AdminTextInput className="pne-cell" aria-label={label} value={v} onChange={(e) => setSpec(n, label, e.target.value)} /></label>
                                        ))}
                                    </div>
                                </div>
                                <button type="button" className="adm-pne-x is-row" aria-label={`${n}번 숙박 타입 삭제`} onClick={() => removeRow(n)}><Xmark /></button>
                            </div>
                        );
                    })}
                </div>
                {rowCount < 4 && <button type="button" className="adm-pne-add" onClick={() => setExtraRows(extraRows + 1)}><IconPlus />숙박 타입 추가</button>}
            </div>
        </>;
        if (id === 5) return <>{field('animal_title', '제목')}{list('animal_body', '상품 페이지에서 점 목록으로 보여요')}</>;
        return field('tour_banner', '맺음 문구', '유의 사항 맨 아래 회색 상자에 굵게 보여요');
    };

    return (
        <div className="pne">
            <div className="pne-bar">
                <div className="pne-bar-in">
                    <span className="pne-bar-ico" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.5" /></svg></span>
                    <span className="pne-bar-text"><b>모든 상품에 함께 들어가는 공통 유의사항이에요</b><span>한 번 저장하면 모든 상품 페이지 ‘유의 사항’에 같은 내용이 나와요. 상품마다 다시 올리지 않아도 돼요.{!hasShared && ' 아직 저장한 공통 유의사항이 없어 지금 상품의 내용으로 채워 두었어요.'}</span></span>
                    <span className="pne-bar-status">{dirty ? '저장하지 않은 변경이 있어요' : '공통 유의사항이 저장된 상태예요'}</span>
                    <button type="button" className="adm-pne-save" disabled={busy || !dirty} onClick={() => void save()}>{saving ? '저장 중…' : '공통 유의사항 저장'}</button>
                </div>
            </div>
            <div className="pne-grid">
                <div className="pne-sections">
                    {SECTIONS.map((s) => {
                        const isOpen = open.includes(s.id);
                        return (
                            <section key={s.id} id={`pne-${s.id}`} className="pne-sec">
                                <button type="button" className="adm-pne-sec-head" aria-expanded={isOpen} onClick={() => toggle(s.id)}>
                                    <span className="pne-sec-no">{s.id}</span>
                                    <span className="pne-sec-title"><b>{s.title}</b><span>{s.sub}</span></span>
                                    <Chevron open={isOpen} />
                                </button>
                                {isOpen && <div className="pne-sec-body">{body(s.id)}</div>}
                            </section>
                        );
                    })}
                </div>
                <aside className="pne-aside" aria-label="섹션">
                    <p>섹션</p>
                    <ol>{SECTIONS.map((s) => <li key={s.id}><a href={`#pne-${s.id}`} onClick={(e) => { e.preventDefault(); jump(s.id); }}><span>{s.id}</span>{s.title}</a></li>)}</ol>
                    <div className="pne-aside-acts">
                        <button type="button" className="adm-pa-sbtn is-sm" onClick={() => setOpen(SECTIONS.map((s) => s.id))}>모두 펼치기</button>
                        <button type="button" className="adm-pa-sbtn is-sm" onClick={() => setOpen([])}>모두 접기</button>
                    </div>
                </aside>
            </div>
        </div>
    );
}
