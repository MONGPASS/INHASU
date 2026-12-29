import React, { useMemo, useState } from 'react';
import { AdminChip, AdminChipGroup, AdminDialog, AdminField, AdminTable, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr } from '../ui';
import { NumberInput, comma } from './CalcParts';
import { TIERS, changeUnit, unitRows, type QuoteCalcData, type UnitPrice, type UnitRow } from './quoteCalc';

const REGIONS = ['울란바타르', '테를지', '중앙몽골', '남고비', '홉스골'];
const GROUPS: Array<{ label: string; cats: string[] }> = [{ label: '숙박', cats: ['숙박'] }, { label: '식사', cats: ['식사'] }, { label: '입장·활동', cats: ['입장', '활동', '이동'] }];

/** 단가표 — 상품 원가에 들어 있는 단가를 지역별로 모으고, 누르면 그 단가를 쓰는 모든 상품에서 한 번에 바꾼다 */
export const CalcUnits: React.FC<{ data: QuoteCalcData; onChange: (data: QuoteCalcData, message: string) => void }> = ({ data, onChange }) => {
    const [region, setRegion] = useState(REGIONS[1]);
    const [edit, setEdit] = useState<{ row: UnitRow; price: UnitPrice; to: number } | null>(null);
    const rows = useMemo(() => unitRows(data), [data]);
    const regions = REGIONS.map((value) => ({ value, label: value, count: rows.filter((row) => row.region === value).length }));
    const chips = (row: UnitRow, tier: UnitPrice['tier']) => {
        const prices = row.prices.filter((price) => price.tier === tier);
        return prices.length ? <span className="qc-units">{prices.map((price) => <AdminChip key={price.unit} count={`${price.products.length}개`} onClick={() => setEdit({ row, price, to: price.unit })}>{comma(price.unit)}</AdminChip>)}</span> : <span className="qc-nounit">없음</span>;
    };
    return (
        <>
            <AdminChipGroup label="지역" items={regions} value={region} onChange={setRegion} />
            {GROUPS.map((group) => {
                const list = rows.filter((row) => row.region === region && group.cats.includes(row.cat)).sort((a, b) => a.place.localeCompare(b.place, 'ko') || a.name.localeCompare(b.name, 'ko'));
                const refs = data.rules.refs.filter(([r, cat]) => r === region && cat === group.label);
                if (!list.length && !refs.length) return null;
                return (
                    <section key={group.label} className="qc-card">
                        <h3 className="qc-h3">{group.label} <small>투그릭(₮). 금액을 누르면 그 단가를 쓰는 상품을 한 번에 바꿔요.</small></h3>
                        <div className="qc-unit-grid">
                            <AdminTable label={`${region} ${group.label} 단가`} className="qc-plain">
                                <AdminThead><AdminTr><AdminTh>항목</AdminTh><AdminTh>실속</AdminTh><AdminTh>풀패키지</AdminTh></AdminTr></AdminThead>
                                <AdminTbody>{list.map((row) => <AdminTr key={row.place + row.name}><AdminTd><b>{row.name}</b><small>{row.place}</small></AdminTd><AdminTd>{chips(row, 'economy')}</AdminTd><AdminTd>{chips(row, 'full')}</AdminTd></AdminTr>)}</AdminTbody>
                            </AdminTable>
                            {refs.length > 0 && <div className="qc-refs"><h4>규칙 기준 단가</h4><dl>{refs.map(([, , name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></div>}
                        </div>
                    </section>
                );
            })}
            <AdminDialog open={!!edit} onClose={() => setEdit(null)} size="sm" title="단가 한 번에 바꾸기" submitLabel="바꾸기" submitDisabled={!edit || edit.to === edit.price.unit}
                onSubmit={() => { if (!edit) return; onChange(changeUnit(data, edit.row, edit.price.tier, edit.price.unit, edit.to), `${edit.row.name} 단가를 상품 ${edit.price.products.length}개에서 바꿨어요.`); setEdit(null); }}>
                {edit && <>
                    <p className="qc-dlg-lead"><b>{edit.row.place} {edit.row.name}</b> {TIERS.find((t) => t.id === edit.price.tier)!.label} · 지금 {comma(edit.price.unit)}₮</p>
                    <AdminField label="새 단가"><NumberInput label="새 단가" value={edit.to} unit="₮" min={1} onCommit={(to) => setEdit({ ...edit, to })} /></AdminField>
                    <div className="qc-dlg-list"><b>이 단가를 쓰는 상품 {edit.price.products.length}개</b><ul>{edit.price.products.map((name) => <li key={name}>{name}</li>)}</ul></div>
                </>}
            </AdminDialog>
        </>
    );
};
