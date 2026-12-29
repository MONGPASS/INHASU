import React, { useState } from 'react';
import { AdminDialog, AdminField, AdminSelect, AdminTextInput, adminNotify } from '../ui';
import { api } from '../../../lib/api';
import type { AdminPerformanceData } from '../../../types/adminPerformance';
import { formatPerformanceRow, parsePerformanceRow } from '../../../utils/adminPerformance';

type RowKey = 'inquiries' | 'bookings' | 'travelers' | 'sales';
const ROWS: { key: RowKey; label: string; unit: string }[] = [
    { key: 'inquiries', label: '상담건수', unit: '건' }, { key: 'bookings', label: '예약확정 건수', unit: '건' },
    { key: 'travelers', label: '확정 인원수', unit: '명' }, { key: 'sales', label: '달성액', unit: '원' },
];
type Draft = Record<RowKey | 'people', string>;

/** 지난 실적 입력: 주문서 ‘실적’ 탭의 한 줄(11월~10월)을 그대로 붙여 넣는다. */
export function PerformanceDialog({ data, onClose, onSaved }: { data: AdminPerformanceData; onClose: () => void; onSaved: (data: AdminPerformanceData) => void }) {
    const draftOf = (year: number): Draft => {
        const record = data.records[year];
        return { people: record?.people?.toString() ?? '', inquiries: formatPerformanceRow(record?.inquiries), bookings: formatPerformanceRow(record?.bookings), travelers: formatPerformanceRow(record?.travelers), sales: formatPerformanceRow(record?.sales) };
    };
    const [year, setYear] = useState(data.currentYear - 1);
    const [draft, setDraft] = useState<Draft>(() => draftOf(year));
    const [saving, setSaving] = useState(false);
    const running = year === data.currentYear;
    const rows = Object.fromEntries(ROWS.map(row => [row.key, parsePerformanceRow(draft[row.key])])) as Record<RowKey, (number | null)[] | 'invalid'>;
    // 월별 인원을 적으면 한 해 여행객 수는 그 합계다.
    const travelers = rows.travelers === 'invalid' || rows.travelers.every(v => v === null) ? null : rows.travelers.reduce<number>((a, b) => a + (b ?? 0), 0);
    const people = travelers !== null ? String(travelers) : draft.people.replace(/[명,\s]/g, '');
    const peopleError = /^\d*$/.test(people) ? null : '숫자로 적어 주세요.';
    const shown = running ? ROWS.slice(0, 1) : ROWS;
    const invalid = !!peopleError || shown.some(row => rows[row.key] === 'invalid');
    const original = draftOf(year);
    const dirty = (Object.keys(draft) as (keyof Draft)[]).some(key => draft[key] !== original[key]);

    const save = async () => {
        if (invalid || saving) return;
        setSaving(true);
        const values = (key: RowKey) => rows[key] === 'invalid' ? Array(12).fill(null) : rows[key] as (number | null)[];
        try {
            onSaved(await api.adminPerformance.save(year, { people: people ? Number(people) : null, inquiries: values('inquiries'), bookings: values('bookings'), travelers: values('travelers'), sales: values('sales') }, data.version));
            adminNotify(`${year}년 실적을 저장했습니다.`);
        } catch (error) { adminNotify(error instanceof Error ? error.message : '실적을 저장하지 못했습니다.', 'error'); setSaving(false); }
    };
    return <AdminDialog open size="md" title="지난 실적 입력" onClose={onClose} dirty={dirty} submitting={saving} submitDisabled={invalid || !dirty} onSubmit={() => { void save(); }}
        description={running ? '올해 실적은 관리자 견적·예약에서 저절로 세요. 관리자에 등록하지 않은 상담이 있으면 그 건수만 적어 주세요.'
            : '주문서 실적 탭에서 11월부터 10월까지 12칸을 복사해 붙여 넣으세요. 자료가 없는 달은 -로 적으면 돼요. 확정 인원수를 달마다 적으면 여행객 수는 저절로 더해요.'}>
        <AdminField label="연도">{id => <AdminSelect id={id} value={String(year)} options={data.years.slice().reverse().map(y => ({ value: String(y.year), label: `${y.year}년` }))}
            disabled={dirty || saving} onChange={value => { const next = Number(value); setYear(next); setDraft(draftOf(next)); }} />}</AdminField>
        {shown.map(row => {
            const value = rows[row.key];
            const total = value === 'invalid' || value.every(v => v === null) ? '' : `합계 ${value.reduce<number>((a, b) => a + (b ?? 0), 0).toLocaleString('ko-KR')}${row.unit}`;
            return <AdminField key={row.key} label={row.label} aside={total} error={value === 'invalid' ? '11월부터 10월까지 12칸을 숫자로 적어 주세요.' : null}>
                {id => <AdminTextInput id={id} value={draft[row.key]} invalid={value === 'invalid'} disabled={saving} onChange={event => setDraft({ ...draft, [row.key]: event.target.value })} />}
            </AdminField>;
        })}
        {!running && <AdminField label="여행객 수" error={peopleError}>
            {id => <AdminTextInput id={id} inputMode="numeric" trailing="명" value={travelers !== null ? people : draft.people} invalid={!!peopleError} disabled={saving || travelers !== null} onChange={event => setDraft({ ...draft, people: event.target.value })} />}
        </AdminField>}
    </AdminDialog>;
}
