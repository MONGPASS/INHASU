import React, { useState } from 'react';
import { AdminEmpty, AdminSegmented, AdminTable, AdminTbody, AdminTd, AdminTextButton, AdminTh, AdminThead, AdminTr } from '../ui';
import { NumberInput, comma } from './CalcParts';
import { carFor, fuelCost, fuelLegs, isFuel, opsFor, routeKm, setFuel, type FuelPlan, type QuoteCalcData } from './quoteCalc';

const people = (car: FuelPlan['cars'][number]) => (car.from == null ? '상품에서 직접 고를 때' : `${car.from}~${car.to}인`);
/** 원가 시트에 적힌 유류비. 가이드 겸 기사와 따로 갈 때가 다르면 둘 다 */
const written = (data: QuoteCalcData, key: string) => [...new Set(Object.values(data.sheets[key].ops).flatMap((items) => items.filter(isFuel).map((item) => item.total)))].map(comma).join(' / ');

/** 유류비 — 기름값과 차종별 연비, 여행지 사이 거리로 모든 투어의 유류비를 한 번에 계산한다 */
export const CalcFuel: React.FC<{ data: QuoteCalcData; onChange: (data: QuoteCalcData) => void; onOpen: (name: string) => void }> = ({ data, onChange, onOpen }) => {
    const [pick, setPick] = useState('auto');
    const plan = data.fuel;
    if (!plan) return <section className="qc-card qc-pad"><AdminEmpty title="유류비 자료가 없어요" description="상품에 적힌 유류비로 계산하고 있어요." /></section>;
    const set = (patch: Partial<FuelPlan>) => onChange(setFuel(data, patch));
    const legs = fuelLegs(data), known = legs.filter((leg) => plan.legs[leg.key]).length;
    const tours = Object.entries(data.products).flatMap(([name, product]) => {
        if (!product.sheet) return [];
        const sheet = data.sheets[product.sheet], key = product.sheet, way = routeKm(plan, key), car = pick === 'auto' ? carFor(plan, key, 4) : plan.cars.find((c) => c.id === pick);
        const own = pick === 'auto' && opsFor(data, product, sheet, 4).items.some((item) => isFuel(item) && item.own);
        return [{ name, days: sheet.days, way, car, own, now: written(data, key), next: fuelCost(plan, key, car) }];
    });
    const done = tours.filter((tour) => tour.next != null).length;
    return (
        <div className="qc-rules">
            <section className="qc-card qc-pad">
                <h3 className="qc-h3 is-bare">기름값과 여유 거리<small>바꾸면 모든 투어의 유류비가 다시 계산돼요</small></h3>
                <dl className="qc-basic">
                    <div><dt>기름값<small>1L</small></dt><dd><NumberInput label="기름값" value={plan.price} unit="₮" min={1} placeholder="금액" onCommit={(price) => set({ price })} /></dd></div>
                    <div><dt>여유 거리<small>돌아가는 길, 근처 이동</small></dt><dd><NumberInput label="여유 거리" value={Math.round(plan.extra * 1000) / 10} unit="%" decimal max={99} onCommit={(value) => set({ extra: value / 100 })} /></dd></div>
                </dl>
                <p className="qc-help">유류비 = 이동거리 × (100% + 여유) × 100km당 기름 × 기름값</p>
            </section>
            <section className="qc-card qc-pad">
                <h3 className="qc-h3 is-bare">차종별 연비<small>100km를 달릴 때 드는 기름</small></h3>
                <dl className="qc-basic">{plan.cars.map((car) => <div key={car.id}><dt>{car.label}<small>{people(car)}{car.liters ? ` · 1L로 ${(100 / car.liters).toFixed(1)}km` : ''}</small></dt>
                    <dd><NumberInput label={`${car.label} 연비`} value={car.liters} unit="L" decimal max={200} placeholder="연비" onCommit={(liters) => set({ cars: plan.cars.map((c) => (c.id === car.id ? { ...c, liters } : c)) })} /></dd></div>)}</dl>
            </section>
            <section className="qc-card qc-pad is-wide">
                <h3 className="qc-h3 is-bare">여행지 사이 거리<small>{legs.length}구간 중 {known}구간을 적었어요. 한 번 적으면 그 길을 지나는 모든 투어에 쓰여요</small></h3>
                <dl className="qc-basic qc-legs">{legs.map(({ key, products }) => <div key={key}><dt>{key.replace('|', ' ↔ ')}<small>상품 {products}개</small></dt>
                    <dd><NumberInput label={`${key.replace('|', '에서 ')} 거리`} value={plan.legs[key] ?? 0} unit="km" decimal max={5000} placeholder="거리" onCommit={(km) => set({ legs: { ...plan.legs, [key]: km } })} /></dd></div>)}</dl>
            </section>
            <section className="qc-card is-wide">
                <h3 className="qc-h3">투어별 유류비<small>투그릭(₮), 여행 전체. {tours.length}개 중 {done}개를 거리로 계산했어요. 나머지는 지금 유류비를 그대로 써요</small></h3>
                <div className="qc-tools"><AdminSegmented label="차종" size="md" value={pick} onChange={setPick} items={[{ value: 'auto', label: '실제 견적(2~6인)' }, ...plan.cars.filter((car) => car.liters).map((car) => ({ value: car.id, label: car.label }))]} /></div>
                <AdminTable label="투어별 유류비" cardOff className="qc-plain">
                    <AdminThead><AdminTr><AdminTh>투어</AdminTh><AdminTh align="right">이동거리</AdminTh><AdminTh>차종</AdminTh><AdminTh align="right">지금 유류비</AdminTh><AdminTh align="right">거리로 계산</AdminTh></AdminTr></AdminThead>
                    <AdminTbody>{tours.map((tour) => <AdminTr key={tour.name}>
                        <AdminTd><AdminTextButton size="sm" onClick={() => onOpen(tour.name)}>{tour.name}</AdminTextButton></AdminTd>
                        <AdminTd align="right" nowrap>{!tour.way.legs ? '경로 없음' : !tour.way.missing.length ? `${comma(tour.way.km)}km` : `${tour.way.missing.length}구간 남음`}</AdminTd>
                        <AdminTd nowrap>{tour.car?.label ?? '없음'}</AdminTd><AdminTd align="right" nowrap>{tour.now}</AdminTd>
                        <AdminTd align="right" nowrap>{tour.own ? '직접 정함' : tour.next == null ? '·' : <b>{comma(tour.next)}</b>}</AdminTd></AdminTr>)}</AdminTbody>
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
