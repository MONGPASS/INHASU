import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '../components/admin/AdminLayout';
import {
    AdminButton, AdminEmpty, AdminError, AdminLoading, AdminMessage, AdminSearch, AdminSelect, AdminTextArea, AdminTextInput,
    IconCopy, IconPencil, IconPlus,
} from '../components/admin/ui';
import { adminConfirm, adminNotify } from '../components/admin/ui/adminFeedback';
import { quoteDeskHref, quoteDeskPageId } from '../components/admin/quoteDesk';
import { loadFallbackCourses, loadFallbackSnippets, loadFallbackSpots } from '../components/admin/quoteLibrary';
import { readQuoteLibrary } from '../components/admin/quoteLibraryStore';
import { useQuoteLibrary } from '../components/admin/useQuoteLibrary';
import { readCats, readLibrary as readSnippets, type SnippetLibrary } from '../components/admin/itinerarySnippets';
import {
    EMPTY_FILTER, addBalance, blankDay, courseDayCount, courseFromForm, dayFormFromSnippet, duplicateCourse,
    filterChoices, filterCourses, formFromCourse, moveDay, putCourse, readCourses, removeCourse, snippetGroups, toggleHighlight,
    type CourseForm, type CourseLibrary, type DayForm,
} from '../components/admin/courseLibrary';
import './AdminProductDesign.css';
import './AdminCourseManage.css';

interface Editor { previousName: string | null; form: CourseForm; initial: string }
/** 편집 화면이 함께 쓰는 자료(읽기만): 여행지 이름·지역, 일정 관리의 하루 일정 */
interface Extras { spots: Array<{ name: string; region: string }>; snippets: SnippetLibrary; snippetCats: string[]; error: string }

const SHARE_KEY = 'leaders_course_share';
const OTHER_REGION = '체험·기타';

/* 디자인 ‘관리자 — 코스 관리’의 고르기 칸(일정·금액·이동 강도는 구간) */
const DAY_RANGES: Array<[string, string, (d: number) => boolean]> = [['s', '1–3일', (d) => d <= 3], ['m', '4–5일', (d) => d >= 4 && d <= 5], ['l', '6–9일', (d) => d >= 6 && d <= 9], ['xl', '10일 이상', (d) => d >= 10]];
const PRICE_BANDS: Array<[string, string, (p: number) => boolean]> = [['a', '100만원 미만', (p) => p < 1000000], ['b', '100–200만원', (p) => p >= 1000000 && p < 2000000], ['c', '200–300만원', (p) => p >= 2000000 && p < 3000000], ['d', '300만원 이상', (p) => p >= 3000000]];
const INTENSITY_WORD = ['여유', '여유', '보통', '강행', '강행'];
interface ListFilter { q: string; days: string; dest: string; spot: string; price: string; intensity: string }
const NO_FILTER: ListFilter = { q: '', days: '', dest: '', spot: '', price: '', intensity: '' };

const digits = (v: string) => v.replace(/[^\d]/g, '');
const money = (v: string | number) => { const d = digits(String(v ?? '')); return d && Number(d) ? Number(d).toLocaleString('ko-KR') : ''; };
const isZero = (v: string) => !Number(digits(v || ''));

/** 코스 이름 머리·버튼 등에서 쓰는 작은 선 아이콘 */
const Svg = ({ d, size = 16 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const ICON = { x: 'M6 6l12 12M18 6L6 18', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', left: 'M15 6l-6 6 6 6', trash: 'M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13', send: 'M4 12l16-8-6 16-3-7z', bed: 'M3 18v-7h18v7M3 14h18M7 11V8h5v3', meal: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-1.7 1-2.5 3-2.5 6s1 4 2.5 4v8', info: 'M12 8v.01M12 11v6M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', check: 'M5 12.5l4.5 4.5L19 7.5', reset: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4', warn: 'M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z' };

/**
 * 코스 관리(/admin/quote-desk/courses) — 2026-11-30 디자인 ‘관리자 — 코스 관리’·‘코스 편집’.
 * 목록: 검색 + 고르기 칸 다섯(일정·여행지·명소·금액·이동 강도, 고르면 진한 테두리) → 걸린 조건 꼬리표·필터 초기화 → 표(코스·일정·기본 1인·대표 명소·이동 강도 막대·관리).
 * 편집: 같은 자리에서 열리는 화면(위에 붙는 머리 줄 · 기본 정보 → 요금 → 대표 명소 → 일자별 일정 + 오른쪽 바로가기·‘견적서에 채워지는 값’).
 * 저장은 옛 도구와 같은 `/api/data/courses`(충돌 확인 포함). 여기서 만든 코스가 견적서 만들기의 ‘코스 불러오기’와 상품의 코스 가져오기에 나타난다.
 */
export const AdminCourseManage: React.FC = () => {
    const navigate = useNavigate();
    const { phase, loadError, map: library, saving, load, persist, isSaving, token } = useQuoteLibrary<CourseLibrary>({
        mapKey: 'courses', readMap: readCourses, fallback: loadFallbackCourses,
    });
    const [filter, setFilter] = useState<ListFilter>(NO_FILTER);
    const [editor, setEditor] = useState<Editor | null>(null);
    const [extras, setExtras] = useState<Extras>({ spots: [], snippets: {}, snippetCats: [], error: '' });
    const [newOption, setNewOption] = useState({ label: '', calc: '' });
    const [openDays, setOpenDays] = useState<string[]>([]);
    const [spotRegion, setSpotRegion] = useState('전체');
    const [spotQuery, setSpotQuery] = useState('');
    const ready = phase === 'ready';

    useEffect(() => {
        if (!ready) return;
        let alive = true;
        (async () => {
            try {
                const value = token();
                const [spots, snippets, cats] = await Promise.all([
                    readQuoteLibrary('spots', value), readQuoteLibrary('snippets', value), readQuoteLibrary('snippet_cats', value),
                ]);
                const spotMap = spots.data == null ? await loadFallbackSpots().catch(() => ({})) : spots.data;
                const snippetMap = snippets.data == null ? await loadFallbackSnippets().catch(() => ({})) : snippets.data;
                if (!alive) return;
                const entries = spotMap && typeof spotMap === 'object' && !Array.isArray(spotMap) ? Object.entries(spotMap as Record<string, { region?: unknown }>) : [];
                setExtras({
                    spots: entries.map(([name, v]) => ({ name, region: typeof v?.region === 'string' && v.region.trim() ? v.region.trim() : OTHER_REGION })),
                    snippets: readSnippets(snippetMap), snippetCats: readCats(cats.data), error: '',
                });
            } catch (error) {
                if (alive) setExtras((current) => ({ ...current, error: error instanceof Error ? error.message : String(error) }));
            }
        })();
        return () => { alive = false; };
    }, [ready, token]);

    /* ── 목록 ── */
    const choices = useMemo(() => filterChoices(library), [library]);
    const rows = useMemo(() => {
        const base = filterCourses(library, { ...EMPTY_FILTER, query: filter.q, dest: filter.dest, highlight: filter.spot });
        const dayOk = DAY_RANGES.find(([k]) => k === filter.days)?.[2] ?? (() => true);
        const priceOk = PRICE_BANDS.find(([k]) => k === filter.price)?.[2] ?? (() => true);
        return base.filter(([, c]) => dayOk(courseDayCount(c)) && priceOk(Number(c.base) || 0) && (!filter.intensity || String(c.intensity || 3) === filter.intensity));
    }, [library, filter]);
    const total = Object.keys(library).length;
    const setF = (patch: Partial<ListFilter>) => setFilter((current) => ({ ...current, ...patch }));
    const FILTERS: Array<{ key: keyof ListFilter; label: string; all: string; options: Array<[string, string]> }> = [
        { key: 'days', label: '일정', all: '전체 일정', options: DAY_RANGES.map(([k, l]) => [k, l]) },
        { key: 'dest', label: '여행지', all: '전체 여행지', options: choices.dests.map((d) => [d, d]) },
        { key: 'spot', label: '명소', all: '전체 명소', options: choices.highlights.map((d) => [d, d]) },
        { key: 'price', label: '금액', all: '전체 금액', options: PRICE_BANDS.map(([k, l]) => [k, l]) },
        { key: 'intensity', label: '이동 강도', all: '전체 이동 강도', options: ['1', '2', '3', '4', '5'].map((n) => [n, `${n} / 5`]) },
    ];
    const active = [
        ...(filter.q.trim() ? [{ label: `‘${filter.q.trim()}’`, clear: () => setF({ q: '' }) }] : []),
        ...FILTERS.filter((f) => filter[f.key]).map((f) => ({ label: f.options.find(([v]) => v === filter[f.key])?.[1] || filter[f.key], clear: () => setF({ [f.key]: '' } as Partial<ListFilter>) })),
    ];

    const duplicate = async (name: string) => {
        const next = duplicateCourse(library, name);
        if (await persist({ map: next.library })) adminNotify(`‘${next.name}’ 코스를 만들었어요.`);
    };
    const share = (name: string) => {
        // 견적서 만들기가 열릴 때 이 값을 읽어 코스를 채우고 고객 정보 없이 공유 견적으로 연다(옛 도구와 같은 약속)
        try { window.sessionStorage.setItem(SHARE_KEY, JSON.stringify({ course: name, anonymous: true })); } catch { /* 저장소를 쓸 수 없으면 빈 견적서로 열린다 */ }
        navigate(quoteDeskHref('builder'));
    };

    /* ── 편집 ── */
    const openEditor = (name: string | null) => {
        const form = formFromCourse(name ?? '', name === null ? undefined : library[name]);
        form.deposit = money(form.deposit) || '0';
        form.balances = form.balances.map((b) => ({ ...b, economy: money(b.economy) || '0', full: money(b.full) || '0' }));
        setNewOption({ label: '', calc: '' });
        setOpenDays(form.days.length ? [form.days[0].key] : []);
        setSpotRegion('전체'); setSpotQuery('');
        setEditor({ previousName: name, form, initial: JSON.stringify(form) });
        window.scrollTo({ top: 0 });
    };
    const dirty = !!editor && JSON.stringify(editor.form) !== editor.initial;
    const setForm = (patch: Partial<CourseForm>) => setEditor((current) => (current ? { ...current, form: { ...current.form, ...patch } } : current));
    const setDay = (key: string, patch: Partial<DayForm>) => setEditor((current) => (current ? {
        ...current, form: { ...current.form, days: current.form.days.map((day) => (day.key === key ? { ...day, ...patch } : day)) },
    } : current));
    const closeEditor = async () => {
        if (isSaving()) return;
        if (dirty && !await adminConfirm({ title: '편집 취소', message: '저장하지 않은 내용이 있어요. 닫을까요?', confirmLabel: '닫기' })) return;
        setEditor(null);
    };
    const saveEditor = async () => {
        if (!editor) return;
        const name = editor.form.name.trim();
        if (!name) { adminNotify('코스 이름을 입력해 주세요.'); document.getElementById('cs-name')?.focus(); return; }
        if (name !== editor.previousName && library[name]) { adminNotify('같은 이름의 코스가 이미 있어요. 다른 이름을 입력해 주세요.'); return; }
        const original = editor.previousName === null ? undefined : library[editor.previousName];
        // 화면의 금액은 쉼표가 붙어 있다 — 저장 규칙(courseFromForm)은 숫자만 읽는다
        const plain = { ...editor.form, name, deposit: digits(editor.form.deposit), balances: editor.form.balances.map((b) => ({ ...b, economy: digits(b.economy), full: digits(b.full) })) };
        const course = courseFromForm(plain, original);
        if (!await persist({ map: putCourse(library, editor.previousName, name, course) })) return;
        setEditor(null);
        adminNotify(editor.previousName === null ? '코스를 추가했어요.' : '저장했어요.');
    };
    const deleteCourse = async (name: string) => {
        if (!await adminConfirm({ title: '코스 삭제', message: `‘${name}’ 코스를 삭제할까요? 이미 만든 견적서에 불러온 내용은 그대로예요.`, confirmLabel: '삭제', danger: true })) return;
        if (await persist({ map: removeCourse(library, name) })) { adminNotify('삭제했어요.'); setEditor(null); }
    };
    const loadSnippet = (key: string, snippetName: string) => {
        const snippet = extras.snippets[snippetName];
        if (!snippet || !editor) return;
        const next = dayFormFromSnippet(snippet);
        setEditor({ ...editor, form: { ...editor.form, days: editor.form.days.map((day) => (day.key === key ? { ...next, key } : day)) } });
        adminNotify(`‘${snippetName}’ 일정을 불러왔어요.`, 'success');
    };

    /* ─────────── 목록 화면 ─────────── */
    const listBody = phase === 'connecting' || phase === 'loading' ? <AdminLoading label="코스를 불러오는 중…" />
        : phase === 'unset' ? <AdminError title="견적 데스크가 연결되지 않았어요" reason="서버에 견적 관리자 값(ADMIN_TOKEN)이 설정되어 있어야 코스를 불러오고 저장할 수 있어요." />
        : phase === 'error' ? <AdminError reason={loadError} onRetry={() => void load()} />
        : !total ? <AdminEmpty title="등록된 코스가 없어요." description="‘새 코스 추가’로 자주 쓰는 일정을 코스로 만들어 두세요." />
        : <>
            <div className="csl-row is-head" role="row"><span>코스</span><span>일정</span><span className="is-right">기본 1인</span><span>대표 명소</span><span>이동 강도</span><span className="is-right">관리</span></div>
            {rows.map(([name, course]) => {
                const highlights = Array.isArray(course.highlights) ? course.highlights.map(String) : [];
                const level = Math.min(5, Math.max(1, Number(course.intensity) || 3));
                const price = Number(course.base) || 0;
                return (
                    <div key={name} className="csl-row" role="row">
                        <button type="button" className="adm-csl-name" onClick={() => openEditor(name)}>
                            <b>{name}</b><span>{[course.destination, course.nights, course.vehicle].filter(Boolean).join(' · ') || '여행지·기간 미입력'}</span>
                        </button>
                        <span className="csl-days">{courseDayCount(course) === 99 ? '—' : `${courseDayCount(course)}일`}</span>
                        <span className="csl-price">{price ? <b>{price.toLocaleString('ko-KR')}원</b> : <em><Svg d={ICON.warn} size={14} />미입력</em>}</span>
                        <span className="csl-spots"><b>{highlights.length}곳</b><span>{highlights.slice(0, 3).join(', ')}{highlights.length > 3 ? ' 외' : ''}</span></span>
                        <span className="csl-level" role="img" aria-label={`이동 강도 5단계 중 ${level}`}>
                            <span className="csl-bars">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= level ? 'is-on' : ''} />)}</span>{level}/5
                        </span>
                        <span className="csl-acts">
                            <button type="button" className="adm-csl-icon" aria-label={`${name} 수정`} title="수정" onClick={() => openEditor(name)}><IconPencil /></button>
                            <button type="button" className="adm-csl-icon" aria-label={`${name} 복제`} title="복제" disabled={saving} onClick={() => void duplicate(name)}><IconCopy /></button>
                            <button type="button" className="adm-csl-share" onClick={() => share(name)}><Svg d={ICON.send} size={14} />공유 견적</button>
                        </span>
                    </div>
                );
            })}
            {rows.length === 0 && <div className="csl-empty"><p>조건에 맞는 코스가 없어요.</p><button type="button" className="adm-pa-sbtn" onClick={() => setFilter(NO_FILTER)}>필터 초기화</button></div>}
        </>;

    const listView = (
        <section className="csl-card" aria-label="코스 목록">
            <div className="csl-tools">
                <div className="csl-filters">
                    <AdminSearch className="csl-search" value={filter.q} onChange={(q) => setF({ q })} placeholder="코스 · 여행지 · 명소 검색" aria-label="코스 검색" disabled={!ready} />
                    {FILTERS.map((f) => (
                        <AdminSelect key={f.key} aria-label={f.label} className={`csl-select${filter[f.key] ? ' is-on' : ''}`} value={filter[f.key]}
                            onChange={(value) => setF({ [f.key]: value } as Partial<ListFilter>)} options={[{ value: '', label: f.all }, ...f.options.map(([value, label]) => ({ value, label }))]} />
                    ))}
                </div>
                <div className="csl-status">
                    <span role="status">전체 {total}개 중 <b>{rows.length}개</b></span>
                    {active.length > 0 && <>
                        <span className="csl-sep" aria-hidden="true" />
                        <span className="csl-active">{active.map((a) => <button key={a.label} type="button" className="adm-csl-chip" aria-label={`${a.label} 필터 해제`} onClick={a.clear}>{a.label}<Svg d={ICON.x} size={12} /></button>)}</span>
                        <button type="button" className="adm-csl-reset" onClick={() => setFilter(NO_FILTER)}><Svg d={ICON.reset} size={14} />필터 초기화</button>
                    </>}
                </div>
            </div>
            {listBody}
            <p className="csl-note"><Svg d={ICON.info} size={14} />‘공유 견적’은 이 코스로 견적서 만들기를 열어 고객 정보 없이 공유용 견적서를 만들어요. 짧은 일정부터 보여요.</p>
        </section>
    );

    /* ─────────── 편집 화면 ─────────── */
    const form = editor?.form;
    let editView: React.ReactNode = null;
    if (editor && form) {
        const level = Math.min(5, Math.max(1, Number(form.intensity) || 3));
        const filledTiers = form.balances.filter((b) => !isZero(b.economy) || !isZero(b.full)).length;
        const depositOk = !isZero(form.deposit);
        const nextPax = form.balances.length ? Math.max(...form.balances.map((b) => b.pax)) + 1 : 2;
        const allSpots = [...extras.spots, ...form.highlights.filter((n) => !extras.spots.some((s) => s.name === n)).map((name) => ({ name, region: OTHER_REGION }))];
        const regionOrder = [...new Set(allSpots.map((s) => s.region).filter((r) => r !== OTHER_REGION)), ...(allSpots.some((s) => s.region === OTHER_REGION) ? [OTHER_REGION] : [])];
        const spotsShown = allSpots.filter((s) => (spotRegion === '전체' || s.region === spotRegion) && (!spotQuery.trim() || s.name.includes(spotQuery.trim())));
        const allOpen = form.days.length > 0 && form.days.every((d) => openDays.includes(d.key));
        const snippetOptions = snippetGroups(extras.snippets, extras.snippetCats).flatMap(({ group, names }) => names.map((name) => ({ value: name, label: name, group })));
        const nav = [
            { href: '#cs-basic', label: '기본 정보', ok: !!form.name.trim(), meta: '' },
            { href: '#cs-price', label: '요금', ok: depositOk && filledTiers > 0, meta: `${filledTiers}/${form.balances.length}` },
            { href: '#cs-spots', label: '대표 명소', ok: form.highlights.length > 0, meta: `${form.highlights.length}곳` },
            { href: '#cs-days', label: '일자별 일정', ok: form.days.length > 0, meta: `${form.days.length}일` },
        ];
        const secHead = (n: number, id: string, title: string, desc: string, aside?: React.ReactNode) => (
            <div className="cse-sec-head"><div><h2 id={id}><span>{n}</span>{title}</h2><p>{desc}</p></div>{aside}</div>
        );
        editView = (
            <div className="cse">
                <div className="cse-top">
                    <div><span>{editor.previousName === null ? '새 코스' : '코스 편집'}</span><h1>{form.name.trim() || '새 코스'}</h1></div>
                    <div className="cse-top-acts">
                        <button type="button" className="adm-cse-cancel" disabled={saving} onClick={() => void closeEditor()}>취소</button>
                        <AdminButton variant="primary" className="cse-save" loading={saving} onClick={() => void saveEditor()}>{editor.previousName === null ? '추가하기' : '저장하기'}</AdminButton>
                    </div>
                </div>
                <div className="cse-grid">
                    <div className="cse-main">
                        {extras.error && <AdminMessage tone="cautionary">여행지·일정 목록을 불러오지 못했어요: {extras.error}</AdminMessage>}
                        {/* 1 기본 정보 */}
                        <section id="cs-basic" className="cse-sec" aria-labelledby="cs-basic-t">
                            {secHead(1, 'cs-basic-t', '기본 정보', '견적서 만들기의 ‘코스 불러오기’ 목록에 이렇게 보여요.')}
                            <label className="cse-field"><span>코스 이름 <em>(필수)</em></span><AdminTextInput id="cs-name" className="cse-input is-name" placeholder="예: 고비 4박5일" value={form.name} onChange={(e) => setForm({ name: e.target.value })} /></label>
                            <div className="cse-cols is-3">
                                <label className="cse-field"><span>여행지</span><AdminTextInput className="cse-input" placeholder="예: 고비" value={form.destination} onChange={(e) => setForm({ destination: e.target.value })} /></label>
                                <label className="cse-field"><span>기간</span><AdminTextInput className="cse-input" placeholder="예: 4박 5일" value={form.nights} onChange={(e) => setForm({ nights: e.target.value })} /></label>
                                <label className="cse-field"><span>차량</span><AdminTextInput className="cse-input" placeholder="예: 하이에이스" value={form.vehicle} onChange={(e) => setForm({ vehicle: e.target.value })} /></label>
                            </div>
                            <div className="cse-field"><span>이동 강도</span>
                                <div className="cse-level">
                                    <div className="cse-level-steps" role="group" aria-label="이동 강도">
                                        {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={`adm-cse-step${n <= level ? ' is-on' : ''}`} aria-pressed={n === level} aria-label={`${n}단계`} onClick={() => setForm({ intensity: String(n) })}>{n}</button>)}
                                    </div>
                                    <b>{level} / 5 · {INTENSITY_WORD[level - 1]}</b>
                                </div>
                            </div>
                        </section>

                        {/* 2 요금 */}
                        <section id="cs-price" className="cse-sec" aria-labelledby="cs-price-t">
                            {secHead(2, 'cs-price-t', '요금 (1인 기준)', '이 코스를 고르면 견적서에 그대로 채워져요.')}
                            <div className="cse-price">
                                <label className="cse-field"><span>예약금 (1인)</span><AdminTextInput className="cse-money" inputMode="numeric" placeholder="0" trailing="원" value={form.deposit} onChange={(e) => setForm({ deposit: money(e.target.value) })} /></label>
                                <div className="cse-field">
                                    <div className="cse-field-row"><span>인원별 잔금 (1인)</span><small>실속형 = 일반 게르 · 풀패키지 = 고급 게르</small></div>
                                    <div className="cse-tiers">
                                        <div className="cse-tier is-head"><span>인원</span><span>실속형</span><span>풀패키지</span><span /></div>
                                        {form.balances.map((b, i) => (
                                            <div key={b.pax} className={`cse-tier${isZero(b.economy) && isZero(b.full) ? ' is-zero' : ''}`}>
                                                <b>{b.pax}인</b>
                                                <AdminTextInput className="cse-money" inputMode="numeric" aria-label={`${b.pax}인 실속형`} placeholder="0" trailing="원" value={b.economy}
                                                    onChange={(e) => setForm({ balances: form.balances.map((x, j) => (j === i ? { ...x, economy: money(e.target.value) } : x)) })} />
                                                <AdminTextInput className="cse-money" inputMode="numeric" aria-label={`${b.pax}인 풀패키지`} placeholder="0" trailing="원" value={b.full}
                                                    onChange={(e) => setForm({ balances: form.balances.map((x, j) => (j === i ? { ...x, full: money(e.target.value) } : x)) })} />
                                                <button type="button" className="adm-cse-del" aria-label={`${b.pax}인 줄 삭제`} onClick={() => setForm({ balances: form.balances.filter((_, j) => j !== i) })}><Svg d={ICON.x} /></button>
                                            </div>
                                        ))}
                                        <button type="button" className="adm-cse-addtier" onClick={() => setForm({ balances: addBalance(form.balances, nextPax, '0', '0') })}><IconPlus />{nextPax}인 추가</button>
                                    </div>
                                    {form.balances.some((b) => isZero(b.economy) && isZero(b.full)) && <small>흐리게 보이는 줄은 금액이 0원이라 저장되지 않아요.</small>}
                                </div>
                            </div>
                            <div className="cse-rule" />
                            <div className="cse-field">
                                <div className="cse-field-row is-left"><span>추가·할인 안내</span><small>견적서에 안내로만 보여요 (자동 계산 없음)</small></div>
                                {form.options.map((o, i) => (
                                    <div key={`${o.label}-${i}`} className="cse-extra"><span>{o.label}</span><b>{o.calc}</b>
                                        <button type="button" className="adm-cse-del" aria-label={`${o.label} 삭제`} onClick={() => setForm({ options: form.options.filter((_, j) => j !== i) })}><Svg d={ICON.x} /></button></div>
                                ))}
                                <div className="cse-extra-add">
                                    <AdminTextInput className="cse-input" aria-label="추가·할인 항목" placeholder="항목 (예: 게르 업그레이드)" value={newOption.label} onChange={(e) => setNewOption({ ...newOption, label: e.target.value })} />
                                    <AdminTextInput className="cse-input" aria-label="금액 안내" placeholder="금액 안내 (예: 1박 50,000원)" value={newOption.calc} onChange={(e) => setNewOption({ ...newOption, calc: e.target.value })} />
                                    <button type="button" className="adm-cse-outline" onClick={() => {
                                        if (!newOption.label.trim()) { adminNotify('항목 이름을 입력해 주세요.'); return; }
                                        setForm({ options: [...form.options, { label: newOption.label.trim(), calc: newOption.calc.trim() }] }); setNewOption({ label: '', calc: '' });
                                    }}><IconPlus />추가</button>
                                </div>
                            </div>
                        </section>

                        {/* 3 대표 명소 */}
                        <section id="cs-spots" className="cse-sec" aria-labelledby="cs-spots-t">
                            {secHead(3, 'cs-spots-t', '대표 명소', '고른 순서대로 견적서 명소 페이지에 나와요.')}
                            <div className="cse-picked">
                                <span>선택한 순서 <em>{form.highlights.length}곳</em></span>
                                {form.highlights.length ? (
                                    <ol>{form.highlights.map((name, i) => (
                                        <li key={name}><span className="cse-no">{i + 1}</span><b>{name}</b>
                                            <button type="button" className="adm-cse-mini" aria-label={`${name} 앞으로`} disabled={i === 0} onClick={() => { const l = [...form.highlights]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; setForm({ highlights: l }); }}><Svg d={ICON.left} size={14} /></button>
                                            <button type="button" className="adm-cse-mini" aria-label={`${name} 빼기`} onClick={() => setForm({ highlights: toggleHighlight(form.highlights, name) })}><Svg d={ICON.x} size={14} /></button>
                                        </li>
                                    ))}</ol>
                                ) : <small>아래에서 명소를 누르면 순서대로 들어가요.</small>}
                            </div>
                            <div className="cse-regions" role="tablist" aria-label="지역">
                                {['전체', ...regionOrder].map((r) => {
                                    const count = r === '전체' ? allSpots.length : allSpots.filter((s) => s.region === r).length;
                                    const picked = form.highlights.filter((n) => r === '전체' || allSpots.find((s) => s.name === n)?.region === r).length;
                                    return <button key={r} type="button" role="tab" aria-selected={spotRegion === r} className="adm-cse-region" onClick={() => setSpotRegion(r)}>{r}<span className={picked ? 'is-picked' : ''}>{count}</span></button>;
                                })}
                            </div>
                            <div className="cse-spot-search"><AdminSearch className="cse-search" aria-label="명소 검색" placeholder="명소 검색" value={spotQuery} onChange={setSpotQuery} /><small>눌러서 추가하고, 다시 누르면 빠져요. 검색은 고른 지역 안에서 해요.</small></div>
                            <div className="cse-spots">
                                {spotsShown.map((s) => {
                                    const k = form.highlights.indexOf(s.name);
                                    return <button key={s.name} type="button" className="adm-cse-spot" aria-pressed={k >= 0} onClick={() => setForm({ highlights: toggleHighlight(form.highlights, s.name) })}>{s.name}{k >= 0 && <span>{k + 1}</span>}</button>;
                                })}
                                {!spotsShown.length && <small>{allSpots.length ? '검색 결과가 없어요.' : '여행지 관리에서 먼저 여행지를 등록해 주세요.'}</small>}
                            </div>
                        </section>

                        {/* 4 일자별 일정 */}
                        <section id="cs-days" className="cse-sec" aria-labelledby="cs-days-t">
                            {secHead(4, 'cs-days-t', '일자별 일정', '일차를 눌러 펼치고 접을 수 있어요.',
                                <button type="button" className="adm-cse-outline is-sm" onClick={() => setOpenDays(allOpen ? [] : form.days.map((d) => d.key))}>{allOpen ? '모두 접기' : '모두 펼치기'}</button>)}
                            <ol className="cse-days">
                                {form.days.map((day, i) => {
                                    const open = openDays.includes(day.key);
                                    const lines = day.items.split('\n').filter((x) => x.trim());
                                    return (
                                        <li key={day.key} className={`cse-day${open ? ' is-open' : ''}`}>
                                            <div className="cse-day-head">
                                                <button type="button" className="adm-cse-day-toggle" aria-expanded={open} onClick={() => setOpenDays(open ? openDays.filter((k) => k !== day.key) : [...openDays, day.key])}>
                                                    <span className="cse-day-no">{i + 1}일차</span>
                                                    <span className="cse-day-title"><b>{day.dest || '제목 없음'}</b><span>항목 {lines.length}개 · {day.stay || '숙소 미정'} · 식사 {[day.breakfast, day.lunch, day.dinner].map((m) => m || '-').join(' / ')}</span></span>
                                                    <Svg d={ICON.down} />
                                                </button>
                                                <span className="cse-day-acts">
                                                    <button type="button" className="adm-cse-del" aria-label={`${i + 1}일차 위로`} disabled={i === 0} onClick={() => setForm({ days: moveDay(form.days, i, -1) })}><Svg d={ICON.up} /></button>
                                                    <button type="button" className="adm-cse-del" aria-label={`${i + 1}일차 아래로`} disabled={i === form.days.length - 1} onClick={() => setForm({ days: moveDay(form.days, i, 1) })}><Svg d={ICON.down} /></button>
                                                    <button type="button" className="adm-cse-del" aria-label={`${i + 1}일차 삭제`} disabled={form.days.length <= 1} onClick={() => setForm({ days: form.days.filter((d) => d.key !== day.key) })}><Svg d={ICON.trash} /></button>
                                                </span>
                                            </div>
                                            {open && (
                                                <div className="cse-day-body">
                                                    <div className="cse-cols is-day">
                                                        <label className="cse-field"><span>제목</span><AdminTextInput className="cse-input" placeholder="목적지 (여러 곳은 / 로 나눠요)" value={day.dest} onChange={(e) => setDay(day.key, { dest: e.target.value })} /></label>
                                                        <label className="cse-field"><span>이동</span><AdminTextInput className="cse-input" placeholder="예: 6시간 (300km)" value={day.move} onChange={(e) => setDay(day.key, { move: e.target.value })} /></label>
                                                        <label className="cse-field"><span>일정 관리에서 불러오기</span><AdminSelect className="cse-select" value="" onChange={(name) => { if (name) loadSnippet(day.key, name); }}
                                                            options={[{ value: '', label: '선택하면 아래 내용을 채워요' }, ...snippetOptions]} /></label>
                                                    </div>
                                                    <label className="cse-field"><span className="cse-field-row"><span>세부 일정</span><small>한 줄에 한 항목 · <code>*</code>로 시작하면 강조, <code>(</code>로 시작하면 회색</small></span>
                                                        <AdminTextArea className="cse-area" minRows={Math.max(4, lines.length + 1)} value={day.items} onChange={(e) => setDay(day.key, { items: e.target.value })} /></label>
                                                    <div className="cse-cols is-2">
                                                        <label className="cse-field"><span><Svg d={ICON.bed} size={14} />숙소</span><AdminTextInput className="cse-input" placeholder="예: 여행자 캠프" value={day.stay} onChange={(e) => setDay(day.key, { stay: e.target.value })} /></label>
                                                        <label className="cse-field"><span>숙소 태그</span><AdminTextInput className="cse-input" placeholder="쉼표로 구분 (예: 전기 O, 샤워 O)" value={day.tags} onChange={(e) => setDay(day.key, { tags: e.target.value })} /></label>
                                                    </div>
                                                    <div className="cse-field"><span><Svg d={ICON.meal} size={14} />식사</span>
                                                        <div className="cse-cols is-3">
                                                            {(['breakfast', 'lunch', 'dinner'] as const).map((k, j) => (
                                                                <AdminTextInput key={k} className="cse-input cse-meal" leading={['조식', '중식', '석식'][j]} aria-label={['조식', '중식', '석식'][j]} placeholder="없음" value={day[k]} onChange={(e) => setDay(day.key, { [k]: e.target.value } as Partial<DayForm>)} />
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </li>
                                    );
                                })}
                            </ol>
                            <button type="button" className="adm-cse-addday" onClick={() => { const d = blankDay(); setForm({ days: [...form.days, d] }); setOpenDays([...openDays, d.key]); }}><IconPlus />{form.days.length + 1}일차 추가</button>
                        </section>
                    </div>
                    <aside className="cse-aside">
                        <nav className="cse-nav" aria-label="편집 항목">
                            {nav.map((n) => (
                                <a key={n.href} href={n.href} onClick={(e) => { e.preventDefault(); document.querySelector(n.href)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
                                    <span className={`cse-nav-dot${n.ok ? ' is-ok' : ''}`}><Svg d={ICON.check} size={12} /></span><b>{n.label}</b><small>{n.meta}</small>
                                </a>
                            ))}
                        </nav>
                        <div className="cse-sum">
                            <b>견적서에 채워지는 값</b>
                            <div><span>예약금 (1인)</span><strong className={depositOk ? 'is-ok' : 'is-empty'}>{depositOk ? `${form.deposit}원` : '0원 (입력 필요)'}</strong></div>
                            <div><span>인원별 잔금</span><strong>{filledTiers ? `${filledTiers}개 인원 구간` : '입력 필요'}</strong></div>
                            <div><span>대표 명소</span><strong>{form.highlights.length}곳</strong></div>
                            <div><span>일자별 일정</span><strong>{form.days.length}일</strong></div>
                        </div>
                        {editor.previousName !== null && <button type="button" className="adm-cse-remove" disabled={saving} onClick={() => void deleteCourse(editor.previousName as string)}>이 코스 삭제</button>}
                    </aside>
                </div>
            </div>
        );
    }

    return (
        <AdminLayout
            activePage={quoteDeskPageId('courses')}
            title="코스 관리"
            description="여기서 만든 코스는 견적서 만들기의 ‘코스 불러오기’에 나와요. 고르면 일정·명소·기본가가 한 번에 채워져요."
            headingInBody={!!editor}
            actions={!editor && <AdminButton variant="primary" leading={<IconPlus />} disabled={!ready} onClick={() => openEditor(null)}>새 코스 추가</AdminButton>}
        >
            <div className="cs-page">{editView ?? listView}</div>
        </AdminLayout>
    );
};

export default AdminCourseManage;
