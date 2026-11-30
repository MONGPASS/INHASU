import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdminLayout } from '../components/admin/AdminLayout';
import {
    AdminButton, AdminCheckbox, AdminDialog, AdminEmpty, AdminError, AdminField, AdminLoading, AdminSearch, AdminSelect, AdminTextArea, AdminTextInput,
    IconImage, IconPencil, IconPlus, IconTrash,
} from '../components/admin/ui';
import { adminConfirm, adminNotify } from '../components/admin/ui/adminFeedback';
import { quoteDeskPageId } from '../components/admin/quoteDesk';
import { loadFallbackSpots } from '../components/admin/quoteLibrary';
import { uploadQuoteImage } from '../components/admin/quoteLibraryStore';
import { useQuoteLibrary } from '../components/admin/useQuoteLibrary';
import { ALL, NONE, UNCAT, categoryNameProblem } from '../components/admin/itinerarySnippets';
import {
    PHOTO, aliasList, applyCopyChanges, copyChanges, countNeedsPhoto, countNoRegion, countRegion, deleteRegion, filterSpots,
    formFromSpot, mergeRegions, needsPhoto, photoCount, putSpot, readSpots, regionOf, removeSpot, renameRegion, spotFromForm,
    type CopyChange, type SpotForm, type SpotLibrary,
} from '../components/admin/spotLibrary';
import './AdminProductDesign.css';
import './AdminItineraryManage.css';
import './AdminSpotManage.css';

const NEW_REGION = '__new';
/** 옛 도구와 같은 크기·화질로 줄여 올린다(대표 1000px, 추가 500px) */
const MAIN_PHOTO = { maxPixels: 1000, quality: 0.82 };
const SUB_PHOTO = { maxPixels: 500, quality: 0.72 };

interface Editor { previousName: string | null; form: SpotForm; newRegion: string; initial: string }
interface RegionEditor { from: string | null; value: string }
interface CopyImport { loading: boolean; error: string; changes: CopyChange[]; picked: boolean[] }

const problemText = (problem: ReturnType<typeof categoryNameProblem>) =>
    problem === 'empty' ? '지역 이름을 입력해 주세요.'
    : problem === 'reserved' ? `‘${UNCAT}’은(는) 쓸 수 없는 이름이에요.`
    : problem === 'duplicate' ? '이미 있는 지역이에요.' : '';

const changeTitle = (change: CopyChange) =>
    change.kind === 'new' ? `새 여행지 · ${change.region || UNCAT}` : change.kind === 'short' ? (change.before ? '한 줄 소개 바꾸기' : '한 줄 소개 채우기') : '다른 이름 추가';

const Svg = ({ d, size = 16 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const ICON = {
    doc: 'M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20zM14 3.5V8h4M10 12h5M10 15.5h5',
    x: 'M6 6l12 12M18 6L6 18', plus: 'M12 6v12M6 12h12',
    info: 'M12 8v.01M12 11v6M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
};

/** 사진 칸의 작은 표시(사진 수) */
const PhotoBadge: React.FC<{ count: number; warn?: boolean }> = ({ count, warn }) => (
    <span className={`spt-count${warn ? ' is-warn' : ''}`}><IconImage />{count}</span>
);

/**
 * 여행지 관리(/admin/quote-desk/spots) — 2026-11-30 디자인 ‘관리자 — 여행지 관리’·‘여행지 관리 · 추가’(일정 관리와 같은 새 기준).
 * 지역 밑줄 탭(+ 지역 추가) · 검색 → 표(사진·이름·지역·몽골어 지명 / 한 줄 소개 / 다른 이름 / 관리).
 * 여행지를 누르거나 ‘새 여행지 추가’를 누르면 목록이 간단한 줄로 바뀌고 오른쪽에 편집판(사진 대표 1 + 추가 4)이 열린다.
 * 저장은 옛 도구와 같은 `/api/data/spots`·`spot_cats`, 사진은 같은 `/api/upload?folder=images`(WebP).
 */
export const AdminSpotManage: React.FC = () => {
    const { phase, loadError, map: library, cats, saving, load, persist, isSaving, token } = useQuoteLibrary<SpotLibrary>({
        mapKey: 'spots', catsKey: 'spot_cats', readMap: readSpots, mergeCats: mergeRegions, fallback: loadFallbackSpots,
    });
    const [active, setActive] = useState(ALL);
    const [query, setQuery] = useState('');
    const [editor, setEditor] = useState<Editor | null>(null);
    const [uploading, setUploading] = useState<string | null>(null);
    const [regionEditor, setRegionEditor] = useState<RegionEditor | null>(null);
    const [copyImport, setCopyImport] = useState<CopyImport | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const fileSlot = useRef<'main' | number>('main');
    useEffect(() => { if (active !== ALL && active !== NONE && active !== PHOTO && !cats.includes(active)) setActive(ALL); }, [cats, active]);

    /* ── 여행지 추가·편집 ── */
    const dirty = !!editor && JSON.stringify(editor.form) !== editor.initial;
    const openEditor = async (name: string | null) => {
        if (uploading) { adminNotify('사진을 다 올린 뒤 열어 주세요.'); return; }
        if (editor && dirty && !await adminConfirm({ title: '다른 여행지 열기', message: '저장하지 않은 내용이 있어요. 버리고 열까요?', confirmLabel: '버리고 열기' })) return;
        const defaultRegion = name === null && active !== ALL && active !== NONE && active !== PHOTO ? active : '';
        const form = formFromSpot(name ?? '', name === null ? undefined : library[name], defaultRegion);
        setEditor({ previousName: name, form, newRegion: '', initial: JSON.stringify(form) });
    };
    const setForm = (patch: Partial<SpotForm>) => setEditor((current) => (current ? { ...current, form: { ...current.form, ...patch } } : current));
    const closeEditor = async () => {
        if (isSaving()) return;
        if (uploading) { adminNotify('사진을 다 올린 뒤 닫아 주세요.'); return; }
        if (dirty && !await adminConfirm({ title: '편집 닫기', message: '저장하지 않은 내용이 있어요. 닫을까요?', confirmLabel: '닫기' })) return;
        setEditor(null);
    };

    /** slot: 'main' 또는 추가 사진 번호 */
    const pickPhoto = (slot: 'main' | number) => {
        if (uploading) return;
        fileSlot.current = slot;
        fileInput.current?.click();
    };
    const upload = async (files: FileList | null) => {
        const file = files?.[0];
        const slot = fileSlot.current;
        if (fileInput.current) fileInput.current.value = '';
        if (!file || uploading) return;
        setUploading(String(slot));
        try {
            const size = slot === 'main' ? MAIN_PHOTO : SUB_PHOTO;
            const url = await uploadQuoteImage(file, token(), size.maxPixels, size.quality);
            setEditor((current) => {
                if (!current) return current;
                if (slot === 'main') return { ...current, form: { ...current.form, img: url } };
                const subImgs = [...current.form.subImgs]; subImgs[slot] = url;
                return { ...current, form: { ...current.form, subImgs } };
            });
        } catch (error) {
            adminNotify(error instanceof Error ? error.message : '사진을 올리지 못했어요.');
        } finally {
            setUploading(null);
        }
    };
    const clearSub = (index: number) => setEditor((current) => {
        if (!current) return current;
        const subImgs = [...current.form.subImgs]; subImgs[index] = '';
        return { ...current, form: { ...current.form, subImgs } };
    });

    const saveEditor = async () => {
        if (!editor || uploading) return;
        const name = editor.form.name.trim();
        if (!name) { adminNotify('여행지 이름을 입력해 주세요.'); document.getElementById('sp-name')?.focus(); return; }
        if (name !== editor.previousName && library[name]) { adminNotify('같은 이름의 여행지가 이미 있어요. 다른 이름을 입력해 주세요.'); return; }
        let region = editor.form.region;
        let nextCats: string[] | undefined;
        if (region === NEW_REGION) {
            const problem = categoryNameProblem(editor.newRegion, cats);
            if (problem && problem !== 'duplicate') { adminNotify(problemText(problem)); return; }
            region = editor.newRegion.trim();
            if (!cats.includes(region)) nextCats = [...cats, region];
        }
        const original = editor.previousName === null ? undefined : library[editor.previousName];
        const spot = spotFromForm({ ...editor.form, name, region }, original);
        if (!await persist({ map: putSpot(library, editor.previousName, name, spot), cats: nextCats })) return;
        const form = formFromSpot(name, spot);
        setEditor({ previousName: name, form, newRegion: '', initial: JSON.stringify(form) });
        if (editor.previousName === null && region && active !== ALL) setActive(region);
        adminNotify(editor.previousName === null ? '여행지를 추가했어요.' : '저장했어요.');
    };

    const deleteSpot = async (name: string) => {
        if (!await adminConfirm({ title: '여행지 삭제', message: `‘${name}’ 여행지를 삭제할까요? 이미 저장된 견적서·상품 일정표에 담긴 사진과 소개는 그대로예요.`, confirmLabel: '삭제', danger: true })) return;
        if (!await persist({ map: removeSpot(library, name) })) return;
        if (editor?.previousName === name) setEditor(null);
        adminNotify('삭제했어요.');
    };

    /* ── 지역 ── */
    const saveRegion = async () => {
        if (!regionEditor) return;
        const problem = categoryNameProblem(regionEditor.value, cats, regionEditor.from ?? undefined);
        if (problem) { adminNotify(problemText(problem)); return; }
        const name = regionEditor.value.trim();
        if (regionEditor.from === null) {
            if (!await persist({ cats: [...cats, name] })) return;
            setActive(name);
            adminNotify(`‘${name}’ 지역을 추가했어요.`);
        } else if (name !== regionEditor.from) {
            const next = renameRegion(library, cats, regionEditor.from, name);
            const moved = countRegion(library, regionEditor.from) > 0;
            if (!await persist({ map: moved ? next.library : undefined, cats: next.cats })) return;
            if (active === regionEditor.from) setActive(name);
            adminNotify('지역 이름을 바꿨어요.');
        }
        setRegionEditor(null);
    };
    const removeRegion = async (region: string) => {
        const count = countRegion(library, region);
        const message = count
            ? `‘${region}’ 지역을 삭제할까요? 이 지역의 여행지 ${count}곳은 ‘${UNCAT}’로 옮겨지고, 여행지는 지워지지 않아요.`
            : `‘${region}’ 지역을 삭제할까요?`;
        if (!await adminConfirm({ title: '지역 삭제', message, confirmLabel: '삭제', danger: true })) return;
        const next = deleteRegion(library, cats, region);
        if (!await persist({ map: count ? next.library : undefined, cats: next.cats })) return;
        if (active === region) setActive(ALL);
        adminNotify('지역을 삭제했어요.');
    };

    /* ── 문구 초안 가져오기 ── */
    const openCopyImport = async () => {
        setCopyImport({ loading: true, error: '', changes: [], picked: [] });
        try {
            const res = await fetch('/spot-copy-draft.json', { cache: 'no-store' });
            if (!res.ok) throw new Error(`(${res.status})`);
            const changes = copyChanges(await res.json(), library);
            setCopyImport({ loading: false, error: '', changes, picked: changes.map(() => true) });
        } catch (error) {
            setCopyImport({ loading: false, error: `문구 초안 파일을 읽지 못했어요 ${error instanceof Error ? error.message : ''}`.trim(), changes: [], picked: [] });
        }
    };
    const applyCopy = async () => {
        if (!copyImport) return;
        const picked = copyImport.changes.filter((_, i) => copyImport.picked[i]);
        if (!picked.length) return;
        const next = applyCopyChanges(library, cats, picked);
        if (!await persist({ map: next.library, cats: next.cats.length !== cats.length ? next.cats : undefined })) return;
        setCopyImport(null);
        if (Object.values(next.library).some(needsPhoto)) setActive(PHOTO);
        adminNotify(`${picked.length}건을 반영했어요.`);
    };

    const rows = useMemo(() => filterSpots(library, active, query), [library, active, query]);
    const total = Object.keys(library).length;
    const noneCount = countNoRegion(library);
    const photoNeeded = countNeedsPhoto(library);
    const tabs = [
        { value: ALL, label: '전체', count: total },
        ...cats.map((cat) => ({ value: cat, label: cat, count: countRegion(library, cat) })),
        ...(noneCount ? [{ value: NONE, label: UNCAT, count: noneCount }] : []),
        ...(photoNeeded || active === PHOTO ? [{ value: PHOTO, label: '사진 필요', count: photoNeeded }] : []),
    ];
    const activeRegion = active !== ALL && active !== NONE && active !== PHOTO ? active : '';
    const ready = phase === 'ready';
    const split = !!editor;

    const body = phase === 'connecting' || phase === 'loading' ? <AdminLoading label="여행지를 불러오는 중…" />
        : phase === 'unset' ? <AdminError title="견적 데스크가 연결되지 않았어요" reason="서버에 견적 관리자 값(ADMIN_TOKEN)이 설정되어 있어야 여행지를 불러오고 저장할 수 있어요." />
        : phase === 'error' ? <AdminError reason={loadError} onRetry={() => void load()} />
        : !total ? <AdminEmpty title="등록된 여행지가 없어요." description="‘새 여행지 추가’로 여행지 사진과 소개를 등록하세요." />
        : split ? (
            <ul className="itp-slim">
                {rows.map(([name, spot]) => {
                    const on = editor?.previousName === name;
                    return (
                        <li key={name}>
                            <button type="button" className={`adm-itp-slim spt-slim${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => void openEditor(name)}>
                                {spot.img ? <img className="spt-slim-img" src={String(spot.img)} alt="" loading="lazy" /> : <span className="spt-slim-img is-empty" aria-hidden="true"><IconImage /></span>}
                                <span className="spt-slim-text">
                                    <span className="itp-slim-top"><b>{name}</b><span className="itp-region">{regionOf(spot) || UNCAT}</span></span>
                                    <span className="spt-slim-intro">{String(spot.short || '') || '한 줄 소개 없음'}</span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        ) : (
            <>
                <div className="spt-row is-head" role="row"><span>여행지</span><span>한 줄 소개</span><span>다른 이름</span><span className="is-right">관리</span></div>
                {rows.map(([name, spot]) => {
                    const aliases = aliasList(spot.aliases);
                    const short = String(spot.short || '');
                    return (
                        <div key={name} className="spt-row" role="row">
                            <span className="spt-who">
                                <span className="spt-thumb">
                                    {spot.img ? <img src={String(spot.img)} alt="" loading="lazy" /> : <span className="spt-thumb-empty" aria-hidden="true"><IconImage /></span>}
                                    <PhotoBadge count={photoCount(spot)} warn={needsPhoto(spot)} />
                                </span>
                                <span className="spt-who-text">
                                    <span className="spt-who-top"><button type="button" className="adm-itp-name" onClick={() => void openEditor(name)}>{name}</button><span className="itp-region">{regionOf(spot) || UNCAT}</span></span>
                                    {spot.nameMn ? <span className="spt-local">{String(spot.nameMn)}</span> : null}
                                </span>
                            </span>
                            <span className={`spt-intro${short ? '' : ' is-empty'}`}>{short || (spot.desc ? String(spot.desc).slice(0, 60) : '한 줄 소개를 적어 주세요')}</span>
                            <span className="spt-alias">{aliases.length ? aliases.map((a) => <span key={a} className="spt-chip">{a}</span>) : <span className="itp-none">—</span>}</span>
                            <span className="itp-acts">
                                <button type="button" className="adm-itp-icon" aria-label={`${name} 수정`} title="수정" onClick={() => void openEditor(name)}><IconPencil /></button>
                                <button type="button" className="adm-itp-icon" aria-label={`${name} 삭제`} title="삭제" disabled={saving} onClick={() => void deleteSpot(name)}><IconTrash /></button>
                            </span>
                        </div>
                    );
                })}
            </>
        );

    const regionOptions = [
        { value: '', label: `${UNCAT} (지역 미지정)` },
        ...cats.map((cat) => ({ value: cat, label: cat })),
        { value: NEW_REGION, label: '＋ 새 지역 만들기' },
    ];
    const form = editor?.form;
    const editAliases = form ? aliasList(form.aliases) : [];
    const pickedCount = copyImport ? copyImport.picked.filter(Boolean).length : 0;

    return (
        <AdminLayout
            activePage={quoteDeskPageId('spots')}
            title="여행지 관리"
            description="상품·예약 일정표와 견적에서 함께 쓰는 여행지 사진과 설명을 관리해요."
            actions={(
                <>
                    <AdminButton variant="secondary" leading={<Svg d={ICON.doc} />} disabled={!ready || saving} onClick={() => void openCopyImport()}>문구 초안 가져오기</AdminButton>
                    <AdminButton variant="primary" leading={<IconPlus />} disabled={!ready} onClick={() => void openEditor(null)}>새 여행지 추가</AdminButton>
                </>
            )}
        >
            <div className={`itp spt${split ? ' is-split' : ''}`}>
                <section className="itp-card" aria-label="여행지 목록">
                    <div className="itp-tools">
                        <div className="itp-tabs" role="tablist" aria-label="지역">
                            {tabs.map((t) => (
                                <button key={t.value} type="button" role="tab" aria-selected={active === t.value} className="adm-itp-tab" onClick={() => setActive(t.value)}>{t.label}<span>{t.count}</span></button>
                            ))}
                            {!split && <button type="button" className="adm-itp-addcat" disabled={!ready || saving} onClick={() => setRegionEditor({ from: null, value: '' })}><IconPlus />지역 추가</button>}
                        </div>
                        <AdminSearch className="itp-search" value={query} onChange={setQuery} placeholder="여행지 · 몽골어 지명 · 다른 이름" aria-label="여행지 검색" disabled={!ready} />
                    </div>
                    {body}
                    {ready && total > 0 && rows.length === 0 && (
                        <p className="itp-empty">{active === PHOTO ? '사진이 필요한 여행지가 없어요.' : '조건에 맞는 여행지가 없어요.'}</p>
                    )}
                    <div className="itp-foot">
                        <span>전체 {total}곳 중 <b>{rows.length}곳</b> 표시</span>
                        {activeRegion && !split && <span className="itp-cat-tools">
                            <button type="button" className="adm-itp-link" disabled={saving} onClick={() => setRegionEditor({ from: activeRegion, value: activeRegion })}>‘{activeRegion}’ 이름 바꾸기</button>
                            <button type="button" className="adm-itp-link" disabled={saving} onClick={() => void removeRegion(activeRegion)}>지역 삭제</button>
                        </span>}
                        {!split && <span className="itp-hint"><Svg d={ICON.info} size={14} />일정표에는 여행지마다 사진 두 장이 나와요. 두 장보다 적으면 ‘사진 필요’에 모여요.</span>}
                    </div>
                </section>

                {editor && form && (
                    <section className="itp-edit" aria-label="여행지 편집">
                        <div className="itp-edit-head">
                            <div><span>{editor.previousName === null ? '새 여행지 추가' : '여행지 수정'}</span><h2>{form.name.trim() || (editor.previousName === null ? '새 여행지' : '이름 없음')}</h2></div>
                            <button type="button" className="adm-itp-close" aria-label="닫기" onClick={() => void closeEditor()}><Svg d={ICON.x} size={18} /></button>
                        </div>
                        <div className="itp-edit-body">
                            <div className="itp-field">
                                <span className="itp-field-row"><span>사진</span><small>대표 1장 + 추가 4장(선택)</small></span>
                                <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => void upload(e.target.files)} />
                                <div className="spt-photos">
                                    <button type="button" className={`adm-spt-main${form.img ? ' has-img' : ''}`} disabled={!!uploading} onClick={() => pickPhoto('main')}
                                        aria-label={form.img ? '대표 사진 바꾸기' : '대표 사진 올리기'}>
                                        {form.img ? (
                                            <>
                                                <img src={form.img} alt="" />
                                                <span className="spt-main-tag">대표</span>
                                                <span className="spt-main-change">{uploading === 'main' ? '올리는 중…' : '사진 바꾸기'}</span>
                                            </>
                                        ) : (
                                            <span className="spt-main-empty">
                                                <IconImage />
                                                <b>{uploading === 'main' ? '올리는 중…' : '대표 사진 올리기'}</b>
                                                <small>가로 사진 권장</small>
                                            </span>
                                        )}
                                    </button>
                                    {form.subImgs.map((url, index) => (
                                        url ? (
                                            <span key={index} className="spt-sub">
                                                <img src={url} alt={`추가 사진 ${index + 1}`} />
                                                <button type="button" className="adm-spt-subdel" aria-label={`추가 사진 ${index + 1} 빼기`} disabled={!!uploading} onClick={() => clearSub(index)}><Svg d={ICON.x} size={12} /></button>
                                            </span>
                                        ) : (
                                            <button key={index} type="button" className="adm-spt-sub" disabled={!!uploading} onClick={() => pickPhoto(index)}>
                                                <Svg d={ICON.plus} size={18} />{uploading === String(index) ? '올리는 중…' : `추가 ${index + 1}`}
                                            </button>
                                        )
                                    ))}
                                </div>
                                <small>큰 사진은 가로 1000px WebP로 줄여 올려요. 추가 사진은 견적서 대표 명소의 작은 사진으로 쓰이고, 일정표에는 대표 사진 다음 한 장이 함께 나와요.</small>
                                {form.img && <button type="button" className="adm-itp-link spt-main-clear" disabled={!!uploading} onClick={() => setForm({ img: '' })}>대표 사진 빼기</button>}
                            </div>
                            <div className="itp-rule" />
                            <label className="itp-field"><span>여행지 이름 (한글) <em>(필수)</em></span>
                                <AdminTextInput id="sp-name" className="itp-input" placeholder="예: 차강소브라가" value={form.name} onChange={(e) => setForm({ name: e.target.value })} /></label>
                            <div className="itp-cols is-2">
                                <label className="itp-field"><span>몽골어 지명</span><AdminTextInput className="itp-input" placeholder="예: Цагаан суварга" value={form.nameMn} onChange={(e) => setForm({ nameMn: e.target.value })} /></label>
                                <label className="itp-field"><span>지역</span><AdminSelect className="itp-select" value={form.region} options={regionOptions} onChange={(value) => setForm({ region: value })} /></label>
                            </div>
                            {form.region === NEW_REGION && (
                                <label className="itp-field"><span>새 지역 이름 <em>(필수)</em></span><AdminTextInput className="itp-input" placeholder="예: 고비" value={editor.newRegion} onChange={(e) => setEditor({ ...editor, newRegion: e.target.value })} /></label>
                            )}
                            <label className="itp-field"><span>한 줄 소개</span>
                                <AdminTextInput className="itp-input" placeholder="예: ‘하얀 탑’ 침식지형" value={form.short} onChange={(e) => setForm({ short: e.target.value })} />
                                <small>카드·지도와 상품 일정표의 항목 설명에 나와요.</small></label>
                            <label className="itp-field"><span>다른 이름</span>
                                <AdminTextInput className="itp-input" placeholder="예: 미니사막, 미니고비" value={form.aliases} onChange={(e) => setForm({ aliases: e.target.value })} />
                                {editAliases.length > 0 && <span className="spt-alias">{editAliases.map((a) => <span key={a} className="spt-chip">{a}</span>)}</span>}
                                <small>쉼표로 나눠요. 코스 일정에 이렇게 적혀 있어도 이 여행지의 사진·소개가 붙어요.</small></label>
                            <label className="itp-field"><span>상세 설명</span>
                                <AdminTextArea className="itp-area" aria-label="상세 설명" minRows={5} placeholder="여행지에 대한 설명을 적어 주세요." value={form.desc} onChange={(e) => setForm({ desc: e.target.value })} />
                                <small>견적서에 나와요.</small></label>
                            <div className="itp-field"><span>지도 위치 <em>(선택)</em></span>
                                <div className="itp-cols is-2">
                                    <AdminTextInput className="itp-input spt-geo" leading="위도" aria-label="위도" inputMode="decimal" placeholder="44.7086" value={form.lat} onChange={(e) => setForm({ lat: e.target.value })} />
                                    <AdminTextInput className="itp-input spt-geo" leading="경도" aria-label="경도" inputMode="decimal" placeholder="105.7469" value={form.lng} onChange={(e) => setForm({ lng: e.target.value })} />
                                </div>
                            </div>
                        </div>
                        <div className="itp-edit-foot">
                            {editor.previousName !== null && <button type="button" className="adm-itp-link" disabled={saving} onClick={() => void deleteSpot(editor.previousName as string)}>여행지 삭제</button>}
                            <button type="button" className="adm-itp-cancel" disabled={saving} onClick={() => void closeEditor()}>취소</button>
                            <AdminButton variant="primary" className="itp-save" loading={saving} disabled={!!uploading || !form.name.trim() || (form.region === NEW_REGION && !editor.newRegion.trim())} onClick={() => void saveEditor()}>{editor.previousName === null ? '추가하기' : '저장하기'}</AdminButton>
                        </div>
                    </section>
                )}
            </div>

            <AdminDialog
                open={!!regionEditor}
                onClose={() => { if (!isSaving()) setRegionEditor(null); }}
                title={regionEditor?.from ? '지역 이름 바꾸기' : '지역 추가'}
                size="sm"
                dirty={!!regionEditor && regionEditor.value.trim() !== (regionEditor.from ?? '')}
                onSubmit={() => void saveRegion()}
                submitLabel={regionEditor?.from ? '바꾸기' : '추가하기'}
                submitting={saving}
                submitDisabled={!regionEditor?.value.trim()}
            >
                {regionEditor && (
                    <AdminField id="sp-region-name" label="지역 이름" required
                        hint={regionEditor.from && countRegion(library, regionEditor.from) ? `이 지역의 여행지 ${countRegion(library, regionEditor.from)}곳도 새 이름으로 옮겨져요.` : '여행지를 지역별로 묶어 볼 수 있어요.'}>
                        <AdminTextInput id="sp-region-name" placeholder="예: 중앙몽골" value={regionEditor.value} onChange={(e) => setRegionEditor({ ...regionEditor, value: e.target.value })} />
                    </AdminField>
                )}
            </AdminDialog>

            <AdminDialog
                open={!!copyImport}
                onClose={() => { if (!isSaving()) setCopyImport(null); }}
                title="문구 초안 가져오기"
                description="반영할 항목만 고르세요. 사진과 상세 설명은 바뀌지 않아요. 새 여행지는 사진 없이 만들어지고 ‘사진 필요’에 모여요."
                onSubmit={copyImport?.changes.length ? () => void applyCopy() : undefined}
                submitLabel={`선택한 ${pickedCount}건 반영하기`}
                submitting={saving}
                submitDisabled={!pickedCount}
            >
                {copyImport?.loading ? <AdminLoading label="문구 초안을 읽는 중…" />
                    : copyImport?.error ? <AdminError reason={copyImport.error} onRetry={() => void openCopyImport()} />
                    : copyImport && !copyImport.changes.length ? <AdminEmpty title="반영할 내용이 없어요." description="문구 초안이 이미 모두 적용되어 있어요." />
                    : copyImport && (
                        <div className="spt-copy">
                            <AdminCheckbox
                                label={`전체 선택 (${copyImport.changes.length}건)`}
                                checked={pickedCount === copyImport.changes.length}
                                indeterminate={pickedCount > 0 && pickedCount < copyImport.changes.length}
                                onChange={(checked) => setCopyImport({ ...copyImport, picked: copyImport.changes.map(() => checked) })}
                            />
                            <ul className="spt-copy-list">
                                {copyImport.changes.map((change, i) => (
                                    <li key={`${change.name}-${change.kind}`} className="spt-copy-item">
                                        <AdminCheckbox
                                            aria-label={`${change.name} ${changeTitle(change)}`}
                                            checked={copyImport.picked[i]}
                                            onChange={(checked) => setCopyImport({ ...copyImport, picked: copyImport.picked.map((value, j) => (j === i ? checked : value)) })}
                                        />
                                        <span className="spt-copy-text">
                                            <b>{change.name}</b>
                                            <span className="spt-copy-kind">{changeTitle(change)}</span>
                                            {change.kind === 'aliases' ? <span>{change.aliases.join(', ')}</span> : <span>{change.short}</span>}
                                            {change.kind === 'short' && change.before && <s className="spt-copy-sub">{change.before}</s>}
                                            {change.kind === 'new' && change.aliases.length > 0 && <span className="spt-copy-sub">다른 이름: {change.aliases.join(', ')}</span>}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
            </AdminDialog>
        </AdminLayout>
    );
};

export default AdminSpotManage;
