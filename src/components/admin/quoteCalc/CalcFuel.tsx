import React, { useState } from 'react';
import { AdminEmpty, AdminSegmented, AdminSelect, AdminTable, AdminTbody, AdminTd, AdminTextButton, AdminTh, AdminThead, AdminTr } from '../ui';
import { EnteredOn, NumberInput, comma } from './CalcParts';
import { PAX, carFor, fuelCost, isFuel, nameWithDays, opsFor, setFuel, setProduct, todayInKorea, type CalcRow, type FuelPlan, type QuoteCalcData } from './quoteCalc';

const people = (car: FuelPlan['cars'][number]) => (car.from == null ? '상품에서 직접 고를 때' : `${car.from}~${car.to}인`);

/** 유류비 — 상품별 이동거리 × 차종별 연비 × 기름값을 인원수별로 계산한다 */
export const CalcFuel: React.FC<{ data: QuoteCalcData; rows: CalcRow[]; onChange: (data: QuoteCalcData) => void; onOpen: (name: string) => void }> = ({ data, rows, onChange, onOpen }) => {
    const [unit, setUnit] = useState('each');
    const [group, setGroup] = useState(8);
    const plan = data.fuel;
    if (!plan) return <section className="qc-card qc-pad"><AdminEmpty title="유류비 자료가 없어요" description="상품에 적힌 유류비로 계산하고 있어요." /></section>;
    const set = (patch: Partial<FuelPlan>) => onChange(setFuel(data, patch));
    const setOil = (id: string, patch: Partial<FuelPlan['oils'][number]>) => set({ oils: plan.oils.map((oil) => (oil.id === id ? { ...oil, ...patch } : oil)) });
    const columns: number[] = [...PAX, group];
    const tours = rows.flatMap(({ name, course, product }) => {
        if (!product?.sheet) return [];
        const sheet = data.sheets[product.sheet];
        const costs = columns.map((pax) => {
            const used = opsFor(data, product, sheet, pax).items.find(isFuel), byKm = fuelCost(plan, product, pax);
            return { total: used?.own ? used.total : byKm ?? used?.total ?? 0, written: !!used?.own || byKm == null };
        });
        return [{ name, title: nameWithDays(name, course), product, costs, cars: [...new Set(columns.map((pax) => carFor(plan, product, pax)?.label ?? '차종 없음'))].join(', ') }];
    });
    const done = tours.filter((tour) => tour.product.km).length;
    return (
        <div className="qc-rules">
            <section className="qc-card qc-pad">
                <h3 className="qc-h3 is-bare">기름값<small>바꾸면 모든 투어의 유류비가 다시 계산돼요</small></h3>
                <dl className="qc-basic">
                    {plan.oils.map((oil) => <div key={oil.id} className="is-dated"><dt>{oil.label}<small>1L · {plan.cars.filter((car) => car.oil === oil.id).map((car) => car.label).join(', ') || '쓰는 차 없음'}</small></dt>
                        <dd><NumberInput label={`${oil.label} 1L 값`} value={oil.price} unit="₮" min={1} placeholder="금액" onCommit={(price) => setOil(oil.id, { price, date: todayInKorea() })} /><EnteredOn label={oil.label} date={oil.date} onChange={(date) => setOil(oil.id, { date })} /></dd></div>)}
                </dl>
                <p className="qc-help">유류비 = 이동거리 × 100km당 기름 × 기름값. 이동거리에는 현지 이동과 여유 거리가 이미 들어 있어요.</p>
            </section>
            <section className="qc-card qc-pad">
                <h3 className="qc-h3 is-bare">차종별 기름과 연비<small>100km를 달릴 때 드는 기름</small></h3>
                <dl className="qc-basic qc-cars">{plan.cars.map((car) => <div key={car.id}><dt>{car.label}<small>{people(car)}{car.note ? ` · ${car.note}` : ''}{car.liters ? ` · 1L로 ${(100 / car.liters).toFixed(1)}km` : ''}</small></dt>
                    <dd><AdminSelect aria-label={`${car.label} 기름 종류`} value={car.oil} options={plan.oils.map((oil) => ({ value: oil.id, label: oil.label }))} onChange={(oil) => set({ cars: plan.cars.map((c) => (c.id === car.id ? { ...c, oil } : c)) })} />
                        <NumberInput label={`${car.label} 연비`} value={car.liters} unit="L" decimal max={200} placeholder="연비" onCommit={(liters) => set({ cars: plan.cars.map((c) => (c.id === car.id ? { ...c, liters } : c)) })} /></dd></div>)}</dl>
            </section>
            <section className="qc-card is-wide">
                <h3 className="qc-h3">상품별 유류비<small>투그릭(₮). {tours.length}개 중 {done}개를 거리로 계산했어요. 흐린 금액은 상품에 적혀 있던 유류비예요</small></h3>
                <div className="qc-tools">
                    <AdminSegmented label="금액 기준" size="md" value={unit} onChange={setUnit} items={[{ value: 'each', label: '1인 몫' }, { value: 'total', label: '여행 전체' }]} />
                    <div className="qc-group"><span>마지막 칸 인원</span><NumberInput label="마지막 칸 인원" value={group} unit="인" min={2} max={45} onCommit={(value) => setGroup(Math.round(value))} /></div>
                </div>
                <AdminTable label="상품별 유류비" cardOff className="qc-plain qc-km">
                    <AdminThead><AdminTr><AdminTh>상품</AdminTh><AdminTh align="right">이동거리</AdminTh>{columns.map((pax, i) => <AdminTh key={i} align="right">{pax}인</AdminTh>)}</AdminTr></AdminThead>
                    <AdminTbody>{tours.map((tour) => <AdminTr key={tour.name}>
                        <AdminTd><AdminTextButton size="sm" onClick={() => onOpen(tour.name)}>{tour.title}</AdminTextButton><small>{tour.cars}{tour.product.kmNote ? ` · ${tour.product.kmNote}` : ''}</small></AdminTd>
                        <AdminTd align="right"><NumberInput label={`${tour.name} 이동거리`} value={tour.product.km ?? 0} unit="km" decimal max={20000} placeholder="거리" onCommit={(km) => onChange(setProduct(data, tour.name, { km, kmNote: undefined }))} /></AdminTd>
                        {tour.costs.map((cost, i) => <AdminTd key={i} align="right" nowrap className={cost.written ? 'is-dim' : ''}>{comma(Math.round(unit === 'each' ? cost.total / columns[i] : cost.total))}</AdminTd>)}</AdminTr>)}</AdminTbody>
                </AdminTable>
            </section>
            <section className="qc-card qc-pad is-wide">
                <h3 className="qc-h3 is-bare">규칙표에 적혀 있던 유류비<small>계산한 값과 견줘 보세요. 투그릭(₮), 여행 전체</small></h3>
                <AdminTable label="규칙표 유류비" cardOff className="qc-plain">
                    <AdminThead><AdminTr><AdminTh>인원</AdminTh>{data.rules.fuel.routes.map((r) => <AdminTh key={r} align="right">{r}</AdminTh>)}</AdminTr></AdminThead>
                    <AdminTbody>{data.rules.fuel.rows.map(([label, ...values]) => <AdminTr key={label}><AdminTd nowrap><b>{label}</b></AdminTd>{values.map((v, i) => <AdminTd key={i} align="right" nowrap>{comma(Number(v))}</AdminTd>)}</AdminTr>)}</AdminTbody>
                </AdminTable>
            </section>
        </div>
    );
};
