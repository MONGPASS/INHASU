import React, { useRef, useState } from 'react';
import { AdminButton, AdminCellInput, AdminDialog, adminNotify, AdminPasteArea, AdminTable, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr, LineIcon } from '../ui';
import { api } from '../../../lib/api';
import type { AdminPerformanceData } from '../../../types/adminPerformance';
import { PERFORMANCE_MONTHS, performanceSlot, performanceTotal } from '../../../utils/adminPerformance';
import { cellNumber, cleanCell, columnSum, formGaps, formOf, INPUT_KEYS, monthlyPeople, pasteFrom, readPastedTable, recordOf, type InputCell, type InputForm, type InputKey } from '../../../utils/adminPerformanceInput';
import { dashboardNumber, dashboardWon } from '../../../utils/adminDashboard';

const COLUMNS: Record<InputKey, { label: string; unit: string }> = {
    inquiries: { label: '상담건수', unit: '건' }, bookings: { label: '예약확정 건수', unit: '건' }, travelers: { label: '확정 인원수', unit: '명' }, sales: { label: '달성액', unit: '원' },
};
const same = (a: InputForm, b: InputForm) => JSON.stringify(a) === JSON.stringify(b);
type Note = { text: string; bad?: boolean; undo?: InputForm };

/** 지난 실적 입력: 해마다 열두 달 × 네 칸. 주문서 ‘실적’ 탭을 통째로 붙여 넣거나 칸마다 적는다. 올해는 저절로 세므로 따로 받은 상담만 더한다. */
export function PerformanceDialog({ data, onClose, onSaved }: { data: AdminPerformanceData; onClose: () => void; onSaved: (data: AdminPerformanceData) => void }) {
    const saved = (year: number) => formOf(data.records[year]);
    const past = data.years.filter(y => y.year !== data.currentYear).map(y => y.year).reverse();
    const [year, setYear] = useState(() => past.find(y => formGaps(saved(y))) ?? past[0] ?? data.currentYear);
    const [drafts, setDrafts] = useState<Record<number, InputForm>>({});
    const [marks, setMarks] = useState<Set<string>>(new Set());
    const [note, setNote] = useState<Note | null>(null);
    const [saving, setSaving] = useState(false);
    const table = useRef<HTMLDivElement>(null);

    const running = year === data.currentYear, thisMonth = performanceSlot(data.today)?.month ?? 11;
    const formFor = (y: number) => drafts[y] ?? saved(y), form = formFor(year), first = saved(year);
    const changed = Object.keys(drafts).map(Number).filter(y => !same(drafts[y], saved(y)));
    const gaps = running ? 0 : formGaps(form), monthly = monthlyPeople(form);

    const open = (y: number) => { setYear(y); setMarks(new Set()); setNote(null); };
    const setForm = (next: InputForm) => setDrafts(current => ({ ...current, [year]: next }));
    const write = (cells: InputCell[], pasted = false) => {
        if (!cells.length) { setNote({ bad: true, text: '숫자를 찾지 못했어요. 실적 탭에서 숫자 칸을 골라 다시 복사해 주세요.' }); return; }
        const next = { ...form };
        INPUT_KEYS.forEach(key => { next[key] = [...form[key]]; });
        cells.forEach(([key, month, text]) => { next[key][month] = text; });
        setForm(next);
        setMarks(new Set(pasted ? cells.map(([key, month]) => `${key}-${month}`) : []));
        if (pasted) setNote({ text: `${cells.length}칸을 채웠어요. 색이 칠해진 칸을 확인해 주세요.`, undo: form });
    };
    const move = (event: React.KeyboardEvent<HTMLInputElement>, key: InputKey, month: number) => {
        const by = event.key === 'Enter' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
        if (!by || event.nativeEvent.isComposing) return;
        event.preventDefault(); event.stopPropagation();
        const next = table.current?.querySelector<HTMLInputElement>(`[data-cell="${key}-${month + by}"]`);
        next?.focus(); next?.select();
    };
    const cell = (key: InputKey, month: number, label: string, placeholder: string, state?: 'filled' | 'missing') =>
        <AdminCellInput data-cell={`${key}-${month}`} aria-label={label} placeholder={placeholder} value={form[key][month]} state={state} disabled={saving}
            onChange={event => write([[key, month, event.target.value]])} onKeyDown={event => move(event, key, month)}
            onBlur={event => { const text = cleanCell(event.target.value) ?? ''; if (text !== form[key][month]) write([[key, month, text]]); }}
            onPaste={event => { const cells = pasteFrom(event.clipboardData.getData('text'), key, month)?.filter(([k, m]) => !running || (k === 'inquiries' && m <= thisMonth)); if (cells) { event.preventDefault(); write(cells, true); } }} />;

    const save = async () => {
        if (saving || !changed.length) return;
        setSaving(true);
        let latest = data;
        const done: number[] = [];
        try {
            for (const y of changed) {
                const record = recordOf(drafts[y]);
                latest = await api.adminPerformance.save(y, y === data.currentYear ? { ...record, people: null, bookings: Array(12).fill(null), travelers: Array(12).fill(null), sales: Array(12).fill(null) } : record, latest.version);
                done.push(y);
            }
            adminNotify(`${done.sort((a, b) => a - b).map(y => `${y}년`).join('·')} 실적을 저장했습니다.`);
            onSaved(latest);
            onClose();
        } catch (error) {
            // 먼저 저장된 해는 저장된 값으로 바꾸고, 저장하지 못한 해의 입력은 그대로 둔다
            if (done.length) { setDrafts(current => Object.fromEntries(Object.entries(current).filter(([y]) => !done.includes(Number(y))))); onSaved(latest); }
            adminNotify(error instanceof Error ? error.message : '실적을 저장하지 못했습니다.', 'error');
            setSaving(false);
        }
    };

    const extras = (month: number) => cellNumber(form.inquiries[month]) ?? 0;
    // 저절로 센 상담 = 지금 보이는 합계에서 이미 저장해 더한 상담을 뺀 수
    const counted = (month: number) => (data.years.find(y => y.year === year)?.months[month].inquiries ?? 0) - (data.records[year]?.inquiries[month] ?? 0);
    const open12 = PERFORMANCE_MONTHS.slice(0, Math.min(12, thisMonth + 2));

    const total = (key: InputKey) => {
        const sum = columnSum(form, key), before = columnSum(first, key);
        if (key === 'travelers' && !monthly) return <AdminTd key={key} align="right"><AdminCellInput aria-label="한 해 여행객 수" value={form.people} disabled={saving} onChange={event => setForm({ ...form, people: event.target.value })}
            onBlur={event => setForm({ ...form, people: (cleanCell(event.target.value) ?? '').replace('-', '') })} /><small>한 해 합계만 적어도 돼요</small></AdminTd>;
        return <AdminTd key={key} align="right"><b className="adm-dash-num">{sum === null ? '—' : `${dashboardNumber(sum)}${COLUMNS[key].unit}`}</b>
            <small className="adm-dash-num">{sum !== before && before !== null ? `전에는 ${dashboardNumber(before)}${COLUMNS[key].unit}` : ''}</small></AdminTd>;
    };

    return <AdminDialog open size="lg" flush className="adm-dash-input" title={`${year}년 실적`} onClose={onClose} dirty={!!changed.length} submitting={saving} submitDisabled={!changed.length}
        submitLabel={changed.length > 1 ? `${changed.length}개 연도 저장` : '저장'} onSubmit={() => { void save(); }}
        description={running ? '견적과 예약에서 저절로 세요. 관리자에 등록하지 않은 상담만 더 적어 주세요.' : `${year - 1}년 11월부터 ${year}년 10월까지`}
        footStart={running ? <span className="adm-dash-sub">이번 달까지 적을 수 있어요</span> : gaps ? <>
            <b className="adm-dash-gaps">빈칸 <span className="adm-dash-num">{gaps}</span>개</b>
            <AdminButton variant="weak" disabled={saving} onClick={() => write(INPUT_KEYS.filter(key => key !== 'travelers' || monthly).flatMap(key => form[key].flatMap((text, i): InputCell[] => text === '' ? [[key, i, '-']] : [])), true)}>자료 없음(-)으로 채우기</AdminButton>
        </> : <span className="adm-dash-sub">빈칸이 없어요</span>}>
        <nav className="adm-dash-input-years" aria-label="연도 고르기">
            <b>연도</b>
            {[...data.years].reverse().map(item => {
                const live = item.year === data.currentYear, missing = live ? 0 : formGaps(formFor(item.year)), edited = changed.includes(item.year);
                return <button key={item.year} type="button" className={`adm-dash-input-year ${item.year === year ? 'is-on' : ''}`} aria-pressed={item.year === year} disabled={saving} onClick={() => open(item.year)}>
                    <span><b className="adm-dash-num">{item.year}년</b><em className={edited ? 'is-edited' : missing ? 'is-missing' : live ? undefined : 'is-done'}>{edited ? '저장 전' : live ? '올해' : missing ? `${missing}칸 비었어요` : '다 적었어요'}</em></span>
                    <small className="adm-dash-num">{live ? '저절로 세요' : dashboardWon(performanceTotal(item, 'sales'))}</small>
                </button>;
            })}
        </nav>
        <div className="adm-dash-input-body" ref={table}>
            {running ? <AdminTable label={`${year}년 따로 받은 상담`} cardOff className="adm-dash-input-table is-year">
                <AdminThead><AdminTr><AdminTh>월</AdminTh><AdminTh align="right">저절로 센 상담</AdminTh><AdminTh align="right">따로 받은 상담</AdminTh><AdminTh align="right">합계</AdminTh></AdminTr></AdminThead>
                <AdminTbody>
                    {open12.map((m, i) => <AdminTr key={m}><AdminTd nowrap><b>{m}월</b></AdminTd>{i > thisMonth ? <AdminTd colSpan={3} align="right"><small>새달이 되면 열려요</small></AdminTd> : <>
                        <AdminTd align="right"><span className="adm-dash-num">{dashboardNumber(counted(i))}건</span></AdminTd><AdminTd>{cell('inquiries', i, `${m}월 따로 받은 상담`, '0')}</AdminTd>
                        <AdminTd align="right"><b className="adm-dash-num">{dashboardNumber(counted(i) + extras(i))}건</b></AdminTd></>}</AdminTr>)}
                    <AdminTr className="is-total"><AdminTd nowrap><b>합계</b></AdminTd><AdminTd colSpan={3} align="right"><b className="adm-dash-num">{dashboardNumber(PERFORMANCE_MONTHS.reduce((sum, _, i) => i > thisMonth ? sum : sum + counted(i) + extras(i), 0))}건</b></AdminTd></AdminTr>
                </AdminTbody>
            </AdminTable> : <>
                {note ? <div className={`adm-dash-input-note ${note.bad ? 'is-bad' : ''}`} role="status"><b>{note.text}</b>
                    {note.undo && <AdminButton onClick={() => { setForm(note.undo!); setMarks(new Set()); setNote(null); }}>되돌리기</AdminButton>}
                    <AdminButton onClick={() => { setNote(null); setMarks(new Set()); }}>다시 붙여 넣기</AdminButton></div>
                    : <AdminPasteArea label="실적 표 붙여 넣기" onText={text => write(readPastedTable(text), true)}>
                        <span className="adm-dash-input-paste"><LineIcon name="copies" /></span>
                        <span><b>주문서 실적 탭을 통째로 복사해 여기에 붙여 넣으세요</b><small>상담, 확정, 인원, 달성액을 알아서 나눠 넣어요. 한 줄만 붙여도 돼요.</small></span><kbd>Ctrl + V</kbd>
                    </AdminPasteArea>}
                <p className="adm-dash-sub">직접 적을 때는 Enter로 아래 칸으로 내려가요. 금액은 <b>4618만</b>처럼, 자료가 없는 달은 <b>-</b>로 적으면 돼요.</p>
                <AdminTable label={`${year}년 월별 실적`} cardOff className="adm-dash-input-table">
                    <AdminThead><AdminTr><AdminTh>월</AdminTh>{INPUT_KEYS.map(key => <AdminTh key={key} align="right">{COLUMNS[key].label} <small>{COLUMNS[key].unit}</small></AdminTh>)}</AdminTr></AdminThead>
                    <AdminTbody>
                        {PERFORMANCE_MONTHS.map((m, i) => <AdminTr key={m}><AdminTd nowrap><b>{m}월</b></AdminTd>{INPUT_KEYS.map(key => {
                            const missing = form[key][i] === '' && (key !== 'travelers' || monthly);
                            return <AdminTd key={key}>{cell(key, i, `${m}월 ${COLUMNS[key].label}`, missing ? '비었어요' : '', marks.has(`${key}-${i}`) ? 'filled' : missing ? 'missing' : undefined)}</AdminTd>;
                        })}</AdminTr>)}
                        <AdminTr className="is-total"><AdminTd nowrap><b>합계</b></AdminTd>{INPUT_KEYS.map(total)}</AdminTr>
                    </AdminTbody>
                </AdminTable>
            </>}
        </div>
    </AdminDialog>;
}
