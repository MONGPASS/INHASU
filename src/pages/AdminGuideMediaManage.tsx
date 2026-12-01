import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { uploadImage } from '../utils/upload';
import { AdminLayout } from '../components/admin/AdminLayout';
import { adminConfirm, adminNotify } from '../components/admin/ui/adminFeedback';
import {
    AdminButton, AdminFileButton, AdminIconButton, AdminLoading, AdminMessage, AdminSelect, AdminSwitch, AdminTextInput,
    IconArrowDown, IconArrowUp, IconExternal, IconPlus, IconRefresh, IconTrash, IconUpload,
} from '../components/admin/ui';
import {
    BLOG_KINDS, GUIDE_MEDIA_KEY, SHORT_TABS, VIDEO_TABS, defaultGuideMedia, parseGuideMedia, safeHttps, serializeGuideMedia, videoLink, shortLink, videoThumb, youtubeIdOf,
    type BlogEntry, type BlogKind, type GuideMediaSettings, type ShortEntry, type ShortKind, type VideoEntry, type VideoKind,
} from '../components/guide/guideMedia';
import './AdminHomeManage.css';
import './AdminGuideMediaManage.css';

type Sec = '블로그' | '영상' | '쇼츠';
const SECS: { key: Sec; label: string; desc: string }[] = [
    { key: '블로그', label: '블로그 여행기', desc: '여행 가이드 ‘은하수 NAVER 블로그’와 블로그 여행기 화면에 나와요. 위에 있을수록 먼저 보여요.' },
    { key: '영상', label: '영상', desc: '‘영상으로 보는 몽골’ 재생목록과 전체 영상에 나와요.' },
    { key: '쇼츠', label: '쇼츠', desc: '‘짧게 보는 쇼츠’에 나와요.' },
];
const listOf = (s: GuideMediaSettings, sec: Sec) => (sec === '블로그' ? s.blogs : sec === '영상' ? s.videos : s.shorts);
const newKey = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** 저장 전에 맞는지 본다(빈 제목·주소). 문제가 있는 첫 항목을 돌려준다. */
function firstProblem(s: GuideMediaSettings): { sec: Sec; index: number; text: string } | null {
    for (const [i, b] of s.blogs.entries()) {
        if (!safeHttps(b.href)) return { sec: '블로그', index: i, text: '블로그 글 주소(https://)를 넣어 주세요' };
        if (!b.title.trim()) return { sec: '블로그', index: i, text: '블로그 글 제목을 넣어 주세요' };
    }
    for (const [sec, items] of [['영상', s.videos], ['쇼츠', s.shorts]] as const) {
        const seen = new Set<string>();
        for (const [i, v] of items.entries()) {
            if (!youtubeIdOf(v.id)) return { sec, index: i, text: '유튜브 주소를 넣어 주세요' };
            if (!v.title.trim()) return { sec, index: i, text: '영상 제목을 넣어 주세요' };
            if (seen.has(youtubeIdOf(v.id))) return { sec, index: i, text: '같은 영상이 두 번 들어 있어요' };
            seen.add(youtubeIdOf(v.id));
        }
    }
    return null;
}

/** 유튜브 제목(브라우저에서 유튜브 oEmbed로 읽는다) */
async function youtubeTitle(id: string): Promise<string> {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(videoLink(id))}`);
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json() as { title?: string };
    return (data.title || '').replace(/\s*#\S+/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * 관리자 ‘여행 가이드 관리’(2026-12-01): 여행 가이드 화면의 블로그 여행기·영상·쇼츠 목록.
 * 설정 `guide_media_v1`에 통째로 저장한다(홈 화면 관리와 같은 방식, DB 구조 변경 없음). 저장 전에는 고객 화면에 안 보인다.
 * 블로그는 네이버 주소를 붙여 넣고 ‘제목 불러오기’(서버 /api/link-preview), 영상·쇼츠는 유튜브 주소에서 제목·썸네일을 가져온다.
 * 블로그 칸 배경은 올린 사진이 없으면 분류에 맞는 여행지 사진이 자동으로 들어간다(블로그 썸네일은 제목 글자가 박혀 있어 쓰지 않는다).
 */
export function AdminGuideMediaManage() {
    const [saved, setSaved] = useState<GuideMediaSettings | null>(null);
    const [draft, setDraft] = useState<GuideMediaSettings | null>(null);
    const [loadError, setLoadError] = useState('');
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [sec, setSec] = useState<Sec>('블로그');
    const [at, setAt] = useState(0);
    const [busy, setBusy] = useState<'' | 'save' | 'fetch' | 'upload'>('');
    const [problem, setProblem] = useState('');

    useEffect(() => {
        let alive = true;
        setLoadError('');
        api.settings.get(GUIDE_MEDIA_KEY)
            .then((row) => { if (!alive) return; const s = parseGuideMedia(row?.value); setSaved(s); setDraft(s); })
            .catch(() => { if (alive) setLoadError('목록을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'); });
        return () => { alive = false; };
    }, [loadAttempt]);

    const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);

    if (!draft) {
        return (
            <AdminLayout activePage="guide-media" title="여행 가이드 관리">
                {loadError
                    ? <AdminMessage tone="negative" role="alert" actions={<AdminButton size="sm" variant="secondary" onClick={() => setLoadAttempt((n) => n + 1)}>다시 불러오기</AdminButton>}>{loadError}</AdminMessage>
                    : <AdminLoading />}
            </AdminLayout>
        );
    }

    const items = listOf(draft, sec);
    const index = Math.min(at, Math.max(0, items.length - 1));
    const update = (fn: (s: GuideMediaSettings) => GuideMediaSettings) => { setDraft((d) => (d ? fn(d) : d)); setProblem(''); };
    const setList = <T,>(list: T[]) => update((s) => (sec === '블로그' ? { ...s, blogs: list as BlogEntry[] } : sec === '영상' ? { ...s, videos: list as VideoEntry[] } : { ...s, shorts: list as ShortEntry[] }));
    const patch = (i: number, fields: Record<string, unknown>) => setList(items.map((x, k) => (k === i ? { ...x, ...fields } : x)));
    const move = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= items.length) return; const next = [...items]; [next[i], next[j]] = [next[j], next[i]]; setList(next); setAt(j); };
    const add = () => {
        const entry = sec === '블로그' ? { key: newKey(), kind: BLOG_KINDS[0], series: '', title: '', href: '' } as BlogEntry
            : sec === '영상' ? { id: '', kind: VIDEO_TABS[0], badge: '', title: '' } as VideoEntry
                : { id: '', kind: SHORT_TABS[0], badge: 'Shorts', title: '' } as ShortEntry;
        setList([entry, ...items]);
        setAt(0);
    };
    const remove = async (i: number) => {
        if (!await adminConfirm({ title: '목록에서 뺄까요?', message: '‘변경사항 저장’을 눌러야 고객 화면에서도 빠져요. 블로그 글·유튜브 영상 자체는 지워지지 않아요.', confirmLabel: '빼기', danger: true })) return;
        setList(items.filter((_, k) => k !== i));
        setAt(Math.max(0, i - 1));
    };
    const pickSec = (s: Sec) => { setSec(s); setAt(0); };

    const save = async () => {
        const bad = firstProblem(draft);
        if (bad) { setSec(bad.sec); setAt(bad.index); setProblem(bad.text); adminNotify(bad.text, 'error'); return; }
        setBusy('save');
        try {
            const clean = parseGuideMedia(JSON.parse(serializeGuideMedia(draft)));
            await api.settings.save(GUIDE_MEDIA_KEY, JSON.stringify(clean));
            setSaved(clean); setDraft(clean);
            adminNotify('저장했어요. 여행 가이드 화면에 바로 반영돼요.', 'success');
        } catch {
            adminNotify('저장하지 못했어요. 다시 시도해 주세요.', 'error');
        } finally { setBusy(''); }
    };
    const revert = () => { if (saved) { setDraft(saved); setProblem(''); setAt(0); } };
    const resetDefaults = async () => {
        if (!await adminConfirm({ title: '처음 목록으로 되돌릴까요?', message: '옛 홈페이지에서 옮겨 온 블로그 18개·영상·쇼츠 목록으로 바뀌어요. ‘변경사항 저장’을 눌러야 공개돼요.', confirmLabel: '되돌리기' })) return;
        update(() => defaultGuideMedia()); setAt(0);
    };

    const fetchTitle = async (i: number) => {
        const item = items[i];
        setBusy('fetch');
        try {
            if (sec === '블로그') {
                const b = item as BlogEntry;
                if (!safeHttps(b.href)) throw new Error('주소');
                const r = await api.settings.linkPreview(b.href);
                patch(i, { title: r.title.slice(0, 80) });
            } else {
                const id = youtubeIdOf((item as VideoEntry).id);
                if (!id) throw new Error('주소');
                patch(i, { id, title: (await youtubeTitle(id)).slice(0, 100) });
            }
            adminNotify('제목을 불러왔어요. 필요하면 짧게 고쳐 주세요.', 'success');
        } catch {
            adminNotify(sec === '블로그' ? '네이버 블로그 글 주소(https://blog.naver.com/아이디/글번호)를 확인해 주세요.' : '유튜브 주소를 확인해 주세요.', 'error');
        } finally { setBusy(''); }
    };
    const upload = async (i: number, file?: File) => {
        if (!file) return;
        setBusy('upload');
        try { patch(i, { image: await uploadImage(file, 'guide-blog') }); }
        catch { adminNotify('사진을 올리지 못했어요.', 'error'); }
        finally { setBusy(''); }
    };

    const counts: Record<Sec, number> = { 블로그: draft.blogs.length, 영상: draft.videos.length, 쇼츠: draft.shorts.length };
    const secInfo = SECS.find((s) => s.key === sec)!;
    const current = items[index];
    const thumbOf = (x: BlogEntry | VideoEntry | ShortEntry) => {
        if (sec === '블로그') { const b = x as BlogEntry; return b.image ? <img src={b.image} alt="" loading="lazy" /> : <span>{b.kind}</span>; }
        const id = youtubeIdOf((x as VideoEntry).id);
        return id ? <img src={videoThumb(id)} alt="" loading="lazy" /> : <span>주소 없음</span>;
    };
    const statusText = busy === 'save' ? '저장 중…' : dirty ? '저장하지 않은 변경이 있어요' : '저장됨';

    return (
        <AdminLayout activePage="guide-media" title="여행 가이드 관리" headingInBody>
            <div className="hmx gmx">
                <div className="hmx-head">
                    <div className="hmx-head-row">
                        <div className="hmx-head-text"><h1>여행 가이드 관리</h1><p>블로그 여행기·영상·쇼츠 목록이에요. 고친 내용은 ‘변경사항 저장’을 눌러야 여행 가이드 화면에 공개돼요.</p></div>
                        <div className="hmx-head-acts">
                            <span className={`hmx-status${dirty ? ' is-dirty' : ''}`} role="status" aria-live="polite"><span className="hmx-dot" />{statusText}</span>
                            <AdminButton variant="secondary" className="hmx-revert" leading={<IconRefresh />} disabled={!!busy} onClick={resetDefaults}>처음 목록</AdminButton>
                            {dirty && <AdminButton variant="secondary" className="hmx-revert" disabled={!!busy} onClick={revert}>되돌리기</AdminButton>}
                            <AdminButton variant="primary" className="hmx-save" loading={busy === 'save'} disabled={!dirty || !!busy} onClick={save}>{busy === 'save' ? '저장 중…' : '변경사항 저장'}</AdminButton>
                        </div>
                    </div>
                    <div className="hmx-tabs" role="tablist" aria-label="여행 가이드 목록">
                        {SECS.map((t) => (
                            <button key={t.key} type="button" role="tab" data-sec={t.key} aria-selected={sec === t.key} className="adm-hmx-tab" onClick={() => pickSec(t.key)}>
                                {t.label}<span className="hmx-tab-count">{counts[t.key]}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {problem && <AdminMessage tone="negative" role="alert">{problem}</AdminMessage>}

                <div className="hmx-grid">
                    <section className="hmx-list" aria-label={`${secInfo.label} 목록`}>
                        <div className="hmx-list-head"><h2>{secInfo.label}</h2><p>{secInfo.desc}</p></div>
                        <button type="button" className="adm-hmx-add gmx-add-top" onClick={add}><IconPlus />새로 추가</button>
                        <ul>
                            {items.map((x, i) => {
                                const hidden = !!x.hidden;
                                const label = x.title || '(제목 없음)';
                                return (
                                    <li key={sec === '블로그' ? (x as BlogEntry).key : `${(x as VideoEntry).id}-${i}`} className={i === index ? 'is-on' : undefined}>
                                        <button type="button" className="adm-hmx-item" data-item={`${sec}-${i}`} aria-pressed={i === index} onClick={() => setAt(i)}>
                                            <span className={`hmx-thumb${sec === '쇼츠' ? ' gmx-thumb-tall' : ''}`}>{thumbOf(x)}</span>
                                            <span className="hmx-item-text"><b>{label}</b><span className={hidden ? 'is-strong' : undefined}>{hidden ? '숨김 · ' : ''}{x.kind}</span></span>
                                        </button>
                                        <span className="hmx-move">
                                            <AdminIconButton size="sm" className="hmx-move-btn" label={`${label} 위로`} disabled={i === 0} onClick={() => move(i, -1)}><IconArrowUp /></AdminIconButton>
                                            <AdminIconButton size="sm" className="hmx-move-btn" label={`${label} 아래로`} disabled={i === items.length - 1} onClick={() => move(i, 1)}><IconArrowDown /></AdminIconButton>
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                        {!items.length && <p className="gmx-empty">아직 없어요. ‘새로 추가’를 눌러 주세요.</p>}
                    </section>

                    {current ? (
                        <section className="hmx-edit" aria-label={`${secInfo.label} 편집`}>
                            <div className="hmx-edit-head">
                                <div><span>{secInfo.label} #{index + 1}</span><h2>{current.title || '새 항목'}</h2></div>
                                <AdminButton variant="secondary" className="hmx-del" leading={<IconTrash />} onClick={() => remove(index)}>목록에서 빼기</AdminButton>
                            </div>
                            {sec === '블로그'
                                ? <BlogEditor b={current as BlogEntry} busy={busy} onPatch={(f) => patch(index, f)} onFetch={() => fetchTitle(index)} onUpload={(file) => upload(index, file)} />
                                : <VideoEditor v={current as VideoEntry | ShortEntry} short={sec === '쇼츠'} busy={busy} onPatch={(f) => patch(index, f)} onFetch={() => fetchTitle(index)} />}
                            <div className="gmx-visible">
                                <AdminSwitch checked={!current.hidden} onChange={(on) => patch(index, { hidden: !on })} label="여행 가이드 화면에 보이기" description="끄면 목록에는 남고 고객 화면에서만 숨겨요." />
                            </div>
                        </section>
                    ) : <section className="hmx-edit"><p className="gmx-empty">왼쪽에서 항목을 고르거나 새로 추가해 주세요.</p></section>}
                </div>
            </div>
        </AdminLayout>
    );
}

function BlogEditor({ b, busy, onPatch, onFetch, onUpload }: { b: BlogEntry; busy: string; onPatch: (f: Partial<BlogEntry>) => void; onFetch: () => void; onUpload: (file?: File) => void }) {
    const link = safeHttps(b.href);
    return (
        <div className="gmx-edit-grid">
            <div className="hmx-shot">
                <span className="hmx-shot-label">칸 배경 사진<em>{b.image ? '직접 올린 사진' : '여행지 사진 자동'}</em></span>
                <div className="hmx-img gmx-square">
                    {b.image ? <img src={b.image} alt="" /> : <span className="gmx-auto">분류({b.kind})에 맞는<br />여행지 사진이 들어가요</span>}
                    <span className="hmx-img-tools">
                        <AdminFileButton size="sm" accept="image/*" className="hmx-up" aria-label="칸 배경 사진 올리기" leading={<IconUpload />} loading={busy === 'upload'} onFiles={(files) => onUpload(files[0])}>바꾸기</AdminFileButton>
                    </span>
                </div>
                {b.image && <button type="button" className="adm-hmx-plain is-start" onClick={() => onPatch({ image: undefined })}>여행지 사진으로 되돌리기</button>}
                <span className="hmx-help">블로그 썸네일에는 제목 글자가 박혀 있어 쓰지 않아요. 글자 없는 사진을 올려 주세요.</span>
            </div>
            <div className="hmx-fields">
                <label className="hmx-field"><span className="hmx-label"><span>네이버 블로그 글 주소 <em>(필수)</em></span></span>
                    <span className="gmx-row">
                        <AdminTextInput className="hmx-input" value={b.href} invalid={!!b.href && !link} placeholder="https://blog.naver.com/tulgabolor2/글번호" onChange={(e) => onPatch({ href: e.target.value.trim() })} />
                        <AdminButton variant="secondary" className="gmx-fetch" loading={busy === 'fetch'} disabled={!link || !!busy} onClick={onFetch}>제목 불러오기</AdminButton>
                    </span>
                    <span className="hmx-help">주소를 붙여 넣고 ‘제목 불러오기’를 누르면 글 제목이 채워져요.{link && <> · <a href={link} target="_blank" rel="noopener noreferrer" className="gmx-open">글 열어 보기 <IconExternal /></a></>}</span></label>
                <label className="hmx-field"><span className="hmx-label"><span>분류</span></span>
                    <AdminSelect className="hmx-select" value={b.kind} options={BLOG_KINDS.map((k) => ({ value: k, label: k }))} onChange={(v) => onPatch({ kind: v as BlogKind })} /></label>
                <label className="hmx-field"><span className="hmx-label"><span>시리즈 이름 <em>(칸 위 작은 꼬리표)</em></span></span>
                    <AdminTextInput className="hmx-input" value={b.series} maxLength={30} placeholder={`예: 홉스골투어 #04 (비우면 ‘${b.kind}’)`} onChange={(e) => onPatch({ series: e.target.value })} /></label>
                <label className="hmx-field"><span className="hmx-label"><span>제목 <em>(필수 · 짧을수록 보기 좋아요)</em></span></span>
                    <AdminTextInput className="hmx-input" value={b.title} maxLength={80} placeholder="예: 홉스골호수 여행후기" onChange={(e) => onPatch({ title: e.target.value })} /></label>
            </div>
        </div>
    );
}

function VideoEditor({ v, short, busy, onPatch, onFetch }: { v: VideoEntry | ShortEntry; short: boolean; busy: string; onPatch: (f: Partial<VideoEntry>) => void; onFetch: () => void }) {
    const id = youtubeIdOf(v.id);
    const kinds: string[] = short ? SHORT_TABS : VIDEO_TABS;
    return (
        <div className="gmx-edit-grid">
            <div className="hmx-shot">
                <span className="hmx-shot-label">썸네일<em>{id ? '유튜브에서 자동' : '주소를 넣으면 나와요'}</em></span>
                <div className={`hmx-img is-video${short ? ' gmx-tall' : ''}`}>{id ? <img src={videoThumb(id)} alt="" /> : <span className="gmx-auto">유튜브 주소를 넣어 주세요</span>}</div>
            </div>
            <div className="hmx-fields">
                <label className="hmx-field"><span className="hmx-label"><span>유튜브 주소 <em>(필수)</em></span></span>
                    <span className="gmx-row">
                        <AdminTextInput className="hmx-input" value={v.id} invalid={!!v.id && !id} placeholder={short ? 'https://www.youtube.com/shorts/...' : 'https://www.youtube.com/watch?v=...'} onChange={(e) => onPatch({ id: e.target.value.trim() })} />
                        <AdminButton variant="secondary" className="gmx-fetch" loading={busy === 'fetch'} disabled={!id || !!busy} onClick={onFetch}>제목 불러오기</AdminButton>
                    </span>
                    <span className="hmx-help">{id ? <>영상 연결됨 · <a href={short ? shortLink(id) : videoLink(id)} target="_blank" rel="noopener noreferrer" className="gmx-open">유튜브에서 보기 <IconExternal /></a></> : '유튜브 영상·쇼츠 주소를 붙여 넣으면 썸네일이 자동으로 나와요.'}</span></label>
                <label className="hmx-field"><span className="hmx-label"><span>분류</span></span>
                    <AdminSelect className="hmx-select" value={v.kind} options={kinds.map((k) => ({ value: k, label: k }))} onChange={(k) => onPatch({ kind: k as VideoKind & ShortKind })} /></label>
                {!short && (
                    <label className="hmx-field"><span className="hmx-label"><span>꼬리표 <em>(썸네일 위 · 비우면 분류 이름)</em></span></span>
                        <AdminTextInput className="hmx-input" value={v.badge} maxLength={30} placeholder="예: 홉스골편 #03" onChange={(e) => onPatch({ badge: e.target.value })} /></label>
                )}
                <label className="hmx-field"><span className="hmx-label"><span>제목 <em>(필수)</em></span></span>
                    <AdminTextInput className="hmx-input" value={v.title} maxLength={100} placeholder="예: 홉스골 호숫가 고급 게르 숙소 인증" onChange={(e) => onPatch({ title: e.target.value })} /></label>
            </div>
        </div>
    );
}
