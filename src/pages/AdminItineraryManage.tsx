import React, { useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '../components/admin/AdminLayout';
import {
    AdminButton, AdminDialog, AdminEmpty, AdminError, AdminField, AdminLoading, AdminSearch, AdminSelect, AdminTextArea, AdminTextInput,
    IconPencil, IconPlus, IconTrash,
} from '../components/admin/ui';
import { adminConfirm, adminNotify } from '../components/admin/ui/adminFeedback';
import { quoteDeskPageId } from '../components/admin/quoteDesk';
import { loadFallbackSnippets } from '../components/admin/quoteLibrary';
import { useQuoteLibrary } from '../components/admin/useQuoteLibrary';
import {
    ALL, NONE, UNCAT, catOf, categoryNameProblem, countIn, countNone, deleteCategory, filterSnippets, formFromSnippet, mergeCats,
    putSnippet, readLibrary, removeSnippet, renameCategory, snippetFromForm, stripBr,
    type Snippet, type SnippetForm, type SnippetLibrary,
} from '../components/admin/itinerarySnippets';
import './AdminProductDesign.css';
import './AdminItineraryManage.css';

/** 지역 고르기의 ‘새 지역’ 값(지역 이름과 겹치지 않게) */
const NEW_CAT = '__new';
const PREVIEW_LINES = 3;

interface Editor { previousName: string | null; form: SnippetForm; newCat: string; initial: string }
interface CatEditor { from: string | null; value: string }

const problemText = (problem: ReturnType<typeof categoryNameProblem>) =>
    problem === 'empty' ? '지역 이름을 입력해 주세요.'
    : problem === 'reserved' ? `‘${UNCAT}’은(는) 쓸 수 없는 이름이에요.`
    : problem === 'duplicate' ? '이미 있는 지역이에요.' : '';

const Svg = ({ d, size = 16 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const ICON = {
    pin: 'M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    car: 'M5 16h14M6 16l1.5-5h9L18 16M7 16v2M17 16v2M8.5 13.5h.01M15.5 13.5h.01',
    bed: 'M3 18v-7h18v7M3 14h18M7 11V8h5v3',
    down: 'M6 9l6 6 6-6', x: 'M6 6l12 12M18 6L6 18', info: 'M12 8v.01M12 11v6M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
};

/** 세부 일정 한 줄: `*`로 시작하면 강조, `(`로 시작하면 회색(견적서와 같은 규칙). 앞에 점 */
const ItemLine: React.FC<{ text: string }> = ({ text }) => {
    const strong = text.startsWith('*'), sub = text.startsWith('(');
    return <li className={strong ? 'is-strong' : sub ? 'is-sub' : undefined}><span aria-hidden="true" />{strong ? text.slice(1).trim() : text}</li>;
};
/** 숙소 태그: ‘전기 O’처럼 O로 끝나면 실선, 아니면 점선 */
const TagChip: React.FC<{ tag: string; split?: boolean }> = ({ tag, split }) => {
    const [k, ...rest] = tag.split(' ');
    return <span className={`itp-tag${/O$/.test(tag) ? ' is-ok' : ''}`}>{split ? <>{k} <i>{rest.join(' ')}</i></> : tag}</span>;
};

/**
 * 일정 관리(/admin/quote-desk/itinerary) — 2026-11-30 디자인 ‘관리자 — 일정 관리’(상품·코스 관리와 같은 새 기준).
 * 지역 밑줄 탭(+ 지역 추가) · 검색 → 표(이름·지역 꼬리표 / 목적지·이동 / 세부 일정 3줄 + ‘N줄 더 보기’ / 숙소·태그 / 조·중·석 / 관리).
 * 일정을 누르거나 ‘새 일정 추가’를 누르면 목록이 간단한 줄로 바뀌고 오른쪽에 편집판이 열린다(디자인 ‘일정 편집’).
 * 저장은 옛 도구와 같은 `/api/data/snippets`·`snippet_cats`(충돌 확인 포함). 견적서 만들기·예약 일정표의 ‘일정 불러오기’가 같은 자료를 읽는다.
 */
export const AdminItineraryManage: React.FC = () => {
    const { phase, loadError, map: library, cats, saving, load, persist, isSaving } = useQuoteLibrary<SnippetLibrary>({
        mapKey: 'snippets', catsKey: 'snippet_cats', readMap: readLibrary, mergeCats, fallback: loadFallbackSnippets,
    });
    const [active, setActive] = useState(ALL);
    const [query, setQuery] = useState('');
    const [editor, setEditor] = useState<Editor | null>(null);
    const [catEditor, setCatEditor] = useState<CatEditor | null>(null);
    const [openRows, setOpenRows] = useState<string[]>([]);
    useEffect(() => { if (active !== ALL && active !== NONE && !cats.includes(active)) setActive(ALL); }, [cats, active]);

    /* ── 일정 추가·편집 ── */
    const dirty = !!editor && JSON.stringify(editor.form) !== editor.initial;
    const openEditor = async (name: string | null) => {
        if (editor && dirty && !await adminConfirm({ title: '다른 일정 열기', message: '저장하지 않은 내용이 있어요. 버리고 열까요?', confirmLabel: '버리고 열기' })) return;
        const defaultCat = name === null && active !== ALL && active !== NONE ? active : '';
        const form = formFromSnippet(name ?? '', name === null ? undefined : library[name], defaultCat);
        setEditor({ previousName: name, form, newCat: '', initial: JSON.stringify(form) });
    };
    const setForm = (patch: Partial<SnippetForm>) => setEditor((current) => (current ? { ...current, form: { ...current.form, ...patch } } : current));
    const closeEditor = async () => {
        if (isSaving()) return;
        if (dirty && !await adminConfirm({ title: '편집 닫기', message: '저장하지 않은 내용이 있어요. 닫을까요?', confirmLabel: '닫기' })) return;
        setEditor(null);
    };

    const saveEditor = async () => {
        if (!editor) return;
        const name = editor.form.name.trim();
        if (!name) { adminNotify('일정 이름을 입력해 주세요.'); document.getElementById('it-name')?.focus(); return; }
        if (name !== editor.previousName && library[name]) { adminNotify('같은 이름의 일정이 이미 있어요. 다른 이름을 입력해 주세요.'); return; }
        let cat = editor.form.cat;
        let nextCats: string[] | undefined;
        if (cat === NEW_CAT) {
            const problem = categoryNameProblem(editor.newCat, cats);
            if (problem && problem !== 'duplicate') { adminNotify(problemText(problem)); return; }
            cat = editor.newCat.trim();
            if (!cats.includes(cat)) nextCats = [...cats, cat];
        }
        const original = editor.previousName === null ? undefined : library[editor.previousName];
        const snippet: Snippet = snippetFromForm({ ...editor.form, name, cat }, original);
        const ok = await persist({ map: putSnippet(library, editor.previousName, name, snippet), cats: nextCats });
        if (!ok) return;
        const form = formFromSnippet(name, snippet);
        setEditor({ previousName: name, form, newCat: '', initial: JSON.stringify(form) });
        if (editor.previousName === null && cat && active !== ALL) setActive(cat);
        adminNotify(editor.previousName === null ? '일정을 추가했어요.' : '저장했어요.');
    };

    const deleteSnippet = async (name: string) => {
        if (!await adminConfirm({ title: '일정 삭제', message: `‘${name}’ 일정을 삭제할까요? 이미 만든 견적서에 불러온 내용은 그대로예요.`, confirmLabel: '삭제', danger: true })) return;
        if (!await persist({ map: removeSnippet(library, name) })) return;
        if (editor?.previousName === name) setEditor(null);
        adminNotify('삭제했어요.');
    };

    /* ── 지역 ── */
    const saveCategory = async () => {
        if (!catEditor) return;
        const problem = categoryNameProblem(catEditor.value, cats, catEditor.from ?? undefined);
        if (problem) { adminNotify(problemText(problem)); return; }
        const name = catEditor.value.trim();
        if (catEditor.from === null) {
            if (!await persist({ cats: [...cats, name] })) return;
            setActive(name);
            adminNotify(`‘${name}’ 지역을 추가했어요.`);
        } else if (name !== catEditor.from) {
            const next = renameCategory(library, cats, catEditor.from, name);
            const moved = countIn(library, catEditor.from) > 0;
            if (!await persist({ map: moved ? next.library : undefined, cats: next.cats })) return;
            if (active === catEditor.from) setActive(name);
            adminNotify('지역 이름을 바꿨어요.');
        }
        setCatEditor(null);
    };
    const removeCategory = async (cat: string) => {
        const count = countIn(library, cat);
        const message = count
            ? `‘${cat}’ 지역을 삭제할까요? 이 지역의 일정 ${count}개는 ‘${UNCAT}’로 옮겨지고, 일정은 지워지지 않아요.`
            : `‘${cat}’ 지역을 삭제할까요?`;
        if (!await adminConfirm({ title: '지역 삭제', message, confirmLabel: '삭제', danger: true })) return;
        const next = deleteCategory(library, cats, cat);
        if (!await persist({ map: count ? next.library : undefined, cats: next.cats })) return;
        if (active === cat) setActive(ALL);
        adminNotify('지역을 삭제했어요.');
    };

    const rows = useMemo(() => filterSnippets(library, active, query), [library, active, query]);
    const total = Object.keys(library).length;
    const noneCount = countNone(library);
    const tabs = [
        { value: ALL, label: '전체', count: total },
        ...cats.map((cat) => ({ value: cat, label: cat, count: countIn(library, cat) })),
        ...(noneCount ? [{ value: NONE, label: UNCAT, count: noneCount }] : []),
    ];
    const activeCat = active !== ALL && active !== NONE ? active : '';
    const ready = phase === 'ready';
    const split = !!editor;

    const itemsOf = (s: Snippet) => (Array.isArray(s.items) ? s.items.map(String) : []);
    const tagsOf = (s: Snippet) => (Array.isArray(s.stay?.tags) ? s.stay!.tags!.map(String) : []);
    const mealsOf = (s: Snippet) => (Array.isArray(s.meals) ? s.meals.map(String) : []);

    const body = phase === 'connecting' || phase === 'loading' ? <AdminLoading label="일정을 불러오는 중…" />
        : phase === 'unset' ? <AdminError title="견적 데스크가 연결되지 않았어요" reason="서버에 견적 관리자 값(ADMIN_TOKEN)이 설정되어 있어야 일정을 불러오고 저장할 수 있어요." />
        : phase === 'error' ? <AdminError reason={loadError} onRetry={() => void load()} />
        : !total ? <AdminEmpty title="등록된 일정이 없어요." description="‘새 일정 추가’로 자주 쓰는 하루 일정을 만들어 두세요." />
        : split ? (
            <ul className="itp-slim">
                {rows.map(([name, s]) => {
                    const on = editor?.previousName === name;
                    return (
                        <li key={name}>
                            <button type="button" className={`adm-itp-slim${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => void openEditor(name)}>
                                <span className="itp-slim-top"><b>{name}</b><span className="itp-region">{catOf(s) || UNCAT}</span></span>
                                <span className="itp-slim-meta"><Svg d={ICON.pin} size={13} />{stripBr(s.dest).trim() || '목적지 미정'}{s.move ? ` · ${String(s.move)}` : ''}<i />세부 {itemsOf(s).length}줄<i />{stripBr(s.stay?.name).trim() || '숙소 미정'}</span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        ) : (
            <>
                <div className="itp-row is-head" role="row"><span>일정 이름</span><span>목적지 · 이동</span><span>세부 일정</span><span>숙소</span><span>식사</span><span className="is-right">관리</span></div>
                {rows.map(([name, s]) => {
                    const items = itemsOf(s), tags = tagsOf(s), meals = mealsOf(s);
                    const open = openRows.includes(name);
                    const more = Math.max(0, items.length - PREVIEW_LINES);
                    const stay = stripBr(s.stay?.name).trim();
                    return (
                        <div key={name} className="itp-row" role="row">
                            <span className="itp-name"><button type="button" className="adm-itp-name" onClick={() => void openEditor(name)}>{name}</button><span className="itp-region">{catOf(s) || UNCAT}</span></span>
                            <span className="itp-dest"><b><Svg d={ICON.pin} size={14} />{stripBr(s.dest).trim() || '목적지 미정'}</b>{(s.move || s.dist) && <span><Svg d={ICON.car} size={14} />{[s.move, s.dist].filter(Boolean).join(' ')}</span>}</span>
                            <div className="itp-items">
                                {items.length ? <ol>{(open ? items : items.slice(0, PREVIEW_LINES)).map((line, i) => <ItemLine key={i} text={line} />)}</ol> : <span className="itp-none">—</span>}
                                {more > 0 && <button type="button" className="adm-itp-more" aria-expanded={open} onClick={() => setOpenRows(open ? openRows.filter((n) => n !== name) : [...openRows, name])}>{open ? '접기' : `${more}줄 더 보기`}<Svg d={ICON.down} size={14} /></button>}
                            </div>
                            <span className="itp-stay"><b className={tags.length ? '' : 'is-empty'}><Svg d={ICON.bed} size={14} />{stay || '숙소 미정'}</b>{tags.length > 0 && <span className="itp-tags">{tags.map((t) => <TagChip key={t} tag={t} split />)}</span>}</span>
                            <dl className="itp-meals">{['조', '중', '석'].map((k, j) => <React.Fragment key={k}><dt>{k}</dt><dd className={meals[j]?.trim() ? '' : 'is-empty'}>{meals[j]?.trim() || '없음'}</dd></React.Fragment>)}</dl>
                            <span className="itp-acts">
                                <button type="button" className="adm-itp-icon" aria-label={`${name} 수정`} title="수정" onClick={() => void openEditor(name)}><IconPencil /></button>
                                <button type="button" className="adm-itp-icon" aria-label={`${name} 삭제`} title="삭제" disabled={saving} onClick={() => void deleteSnippet(name)}><IconTrash /></button>
                            </span>
                        </div>
                    );
                })}
            </>
        );

    const catOptions = [
        { value: '', label: `${UNCAT} (지역 미지정)` },
        ...cats.map((cat) => ({ value: cat, label: cat })),
        { value: NEW_CAT, label: '＋ 새 지역 만들기' },
    ];
    const form = editor?.form;
    const editTags = form ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];

    return (
        <AdminLayout
            activePage={quoteDeskPageId('itinerary')}
            title="일정 관리"
            description="자주 쓰는 하루 일정을 만들어 두면, 견적서 만들기의 일자별 일정에서 ‘일정 불러오기’로 한 번에 채워져요."
            actions={<AdminButton variant="primary" leading={<IconPlus />} disabled={!ready} onClick={() => void openEditor(null)}>새 일정 추가</AdminButton>}
        >
            <div className={`itp${split ? ' is-split' : ''}`}>
                <section className="itp-card" aria-label="일정 목록">
                    <div className="itp-tools">
                        <div className="itp-tabs" role="tablist" aria-label="지역">
                            {tabs.map((t) => (
                                <button key={t.value} type="button" role="tab" aria-selected={active === t.value} className="adm-itp-tab" onClick={() => setActive(t.value)}>{t.label}<span>{t.count}</span></button>
                            ))}
                            {!split && <button type="button" className="adm-itp-addcat" disabled={!ready || saving} onClick={() => setCatEditor({ from: null, value: '' })}><IconPlus />지역 추가</button>}
                        </div>
                        <AdminSearch className="itp-search" value={query} onChange={setQuery} placeholder="일정 이름 · 목적지 · 숙소 검색" aria-label="일정 검색" disabled={!ready} />
                    </div>
                    {body}
                    {ready && total > 0 && rows.length === 0 && <p className="itp-empty">조건에 맞는 일정이 없어요.</p>}
                    <div className="itp-foot">
                        <span>전체 {total}개 중 <b>{rows.length}개</b> 표시</span>
                        {activeCat && !split && <span className="itp-cat-tools">
                            <button type="button" className="adm-itp-link" disabled={saving} onClick={() => setCatEditor({ from: activeCat, value: activeCat })}>‘{activeCat}’ 이름 바꾸기</button>
                            <button type="button" className="adm-itp-link" disabled={saving} onClick={() => void removeCategory(activeCat)}>지역 삭제</button>
                        </span>}
                        {!split && <span className="itp-hint"><Svg d={ICON.info} size={14} />세부 일정에서 괄호로 시작하는 줄은 선택 일정으로 회색 표시돼요.</span>}
                    </div>
                </section>

                {editor && form && (
                    <section className="itp-edit" aria-label="일정 편집">
                        <div className="itp-edit-head">
                            <div><span>{editor.previousName === null ? '새 일정' : '일정 편집'}</span><h2>{form.name.trim() || '이름 없음'}</h2></div>
                            <button type="button" className="adm-itp-close" aria-label="닫기" onClick={() => void closeEditor()}><Svg d={ICON.x} /></button>
                        </div>
                        <div className="itp-edit-body">
                            <label className="itp-field"><span>일정 이름 <em>(필수)</em></span>
                                <AdminTextInput id="it-name" className="itp-input" placeholder="예: 홍고린엘스 사막투어" value={form.name} onChange={(e) => setForm({ name: e.target.value })} />
                                <small>견적서 만들기의 ‘일정 불러오기’ 목록에 이 이름으로 보여요.</small></label>
                            <div className="itp-cols is-3">
                                <label className="itp-field"><span>지역</span><AdminSelect className="itp-select" value={form.cat} options={catOptions} onChange={(value) => setForm({ cat: value })} /></label>
                                <label className="itp-field"><span>목적지</span><AdminTextInput className="itp-input" placeholder="예: 홍고린엘스" value={form.dest} onChange={(e) => setForm({ dest: e.target.value })} /></label>
                                <label className="itp-field"><span>이동 (시간·거리)</span><AdminTextInput className="itp-input" placeholder="예: 3–4시간 (300km)" value={form.move} onChange={(e) => setForm({ move: e.target.value })} /><small>거리는 괄호 안에 적어요.</small></label>
                            </div>
                            {form.cat === NEW_CAT && (
                                <label className="itp-field"><span>새 지역 이름 <em>(필수)</em></span><AdminTextInput className="itp-input" placeholder="예: 고비" value={editor.newCat} onChange={(e) => setEditor({ ...editor, newCat: e.target.value })} /></label>
                            )}
                            <div className="itp-rule" />
                            <label className="itp-field"><span className="itp-field-row"><span>세부 일정</span><small>한 줄에 한 항목 · <b>*</b> 강조 · <b>(</b> 회색</small></span>
                                <AdminTextArea className="itp-area" aria-label="세부 일정" minRows={8} placeholder={'예:\n아침식사 후 출발\n*캠프파이어 (현지 상황에 따라 진행)\n(선셋투어, 모래썰매)'} value={form.items} onChange={(e) => setForm({ items: e.target.value })} /></label>
                            <div className="itp-rule" />
                            <div className="itp-cols is-2">
                                <label className="itp-field"><span>숙소</span><AdminTextInput className="itp-input" placeholder="예: 일반/고급게르" value={form.stay} onChange={(e) => setForm({ stay: e.target.value })} /></label>
                                <label className="itp-field"><span>숙소 태그</span><AdminTextInput className="itp-input" placeholder="쉼표로 나눠요 (예: 전기 O, 샤워 O)" value={form.tags} onChange={(e) => setForm({ tags: e.target.value })} />
                                    <span className="itp-tags is-edit">{editTags.map((t) => <TagChip key={t} tag={t} />)}</span></label>
                            </div>
                            <div className="itp-field"><span>식사</span>
                                <div className="itp-cols is-3">
                                    {(['breakfast', 'lunch', 'dinner'] as const).map((k, j) => (
                                        <AdminTextInput key={k} className="itp-input itp-meal" leading={['조식', '중식', '석식'][j]} aria-label={['조식', '중식', '석식'][j]} placeholder="없음" value={form[k]} onChange={(e) => setForm({ [k]: e.target.value } as Partial<SnippetForm>)} />
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="itp-edit-foot">
                            {editor.previousName !== null && <button type="button" className="adm-itp-link" disabled={saving} onClick={() => void deleteSnippet(editor.previousName as string)}>일정 삭제</button>}
                            <button type="button" className="adm-itp-cancel" disabled={saving} onClick={() => void closeEditor()}>취소</button>
                            <AdminButton variant="primary" className="itp-save" loading={saving} disabled={!form.name.trim() || (form.cat === NEW_CAT && !editor.newCat.trim())} onClick={() => void saveEditor()}>{editor.previousName === null ? '추가하기' : '저장하기'}</AdminButton>
                        </div>
                    </section>
                )}
            </div>

            <AdminDialog
                open={!!catEditor}
                onClose={() => { if (!isSaving()) setCatEditor(null); }}
                title={catEditor?.from ? '지역 이름 바꾸기' : '지역 추가'}
                size="sm"
                dirty={!!catEditor && catEditor.value.trim() !== (catEditor.from ?? '')}
                onSubmit={() => void saveCategory()}
                submitLabel={catEditor?.from ? '바꾸기' : '추가하기'}
                submitting={saving}
                submitDisabled={!catEditor?.value.trim()}
            >
                {catEditor && (
                    <AdminField id="it-cat-name" label="지역 이름" required
                        hint={catEditor.from && countIn(library, catEditor.from) ? `이 지역의 일정 ${countIn(library, catEditor.from)}개도 새 이름으로 옮겨져요.` : '일정을 지역별로 묶어 볼 수 있어요.'}>
                        <AdminTextInput id="it-cat-name" placeholder="예: 중앙몽골" value={catEditor.value} onChange={(e) => setCatEditor({ ...catEditor, value: e.target.value })} />
                    </AdminField>
                )}
            </AdminDialog>
        </AdminLayout>
    );
};

export default AdminItineraryManage;
