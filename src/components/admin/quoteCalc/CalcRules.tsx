import React from 'react';
import { AdminSegmented, AdminSwitch, AdminTable, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr } from '../ui';
import { EnteredOn, NumberInput, comma } from './CalcParts';
import { PAX, STAFF, TIERS, man, setBasic, setRules, staffInUse, type BasicKey, type CalcRules as Rules, type MarginRule, type QuoteCalcData } from './quoteCalc';

const Section: React.FC<{ title: string; description?: string; wide?: boolean; children: React.ReactNode }> = ({ title, description, wide, children }) => (
    <section className={`qc-card qc-pad${wide ? ' is-wide' : ''}`}><h3 className="qc-h3 is-bare">{title}{description && <small>{description}</small>}</h3>{children}</section>
);
const pct = (value: number) => Math.round(value * 1000) / 10;
const SCALE = 0.35;

/** 계산 규칙 — 위는 계산에 바로 쓰는 값, 아래는 원가를 적을 때 보는 기준표 */
export const CalcRules: React.FC<{ data: QuoteCalcData; onChange: (data: QuoteCalcData) => void }> = ({ data, onChange }) => {
    const { rules } = data;
    const set = (patch: Partial<Rules>) => onChange(setRules(data, patch));
    const basic = <K extends BasicKey>(key: K, value: Rules[K]) => onChange(setBasic(data, key, value));
    const entered = (key: BasicKey, label: string) => <EnteredOn label={label} date={rules.dates?.[key]} onChange={(date) => set({ dates: { ...rules.dates, [key]: date } })} />;
    const setMargin = (id: string, patch: Partial<MarginRule>) => set({ margins: rules.margins.map((m) => (m.id === id ? { ...m, ...patch } : m)) });
    const staff = staffInUse(data);
    const used = (id: string) => Object.values(data.products).filter((p) => p.margin === id).length;
    const fixed = Object.entries(data.products).flatMap(([name, p]) => TIERS.filter((t) => p.fixed?.[t.id]).map((t) => ({ name, tier: t.label, prices: p.fixed![t.id]! })));
    const rate = ({ id, label, per }: (typeof STAFF)[number]['items'][number]) => {
        const { values, own } = staff[id], value = rules.staff?.[id] ?? (values.length === 1 ? values[0] : 0);
        const note = values.length > 1 ? `지금은 상품마다 ${comma(values[0])}~${comma(values[values.length - 1])}` : id === 'sWater' && !values.length ? '지금은 상품마다 적힌 총액을 써요' : !values.length && !own.length ? '지금 상품에는 쓰지 않아요' : '';
        return <div key={id}><dt>{label}<small>{per}</small>{note && <small>{note}</small>}{own.length > 0 && <small>상품 {own.length}개는 따로 정했어요</small>}</dt>
            <dd><NumberInput label={label} value={value} unit="₮" min={1} placeholder={values.length > 1 ? '하나로 맞추기' : '금액'} onCommit={(next) => set({ staff: { ...rules.staff, [id]: next } })} /></dd></div>;
    };
    return (
        <div className="qc-rules">
            <Section title="계산 순서" wide>
                <ol className="qc-order">
                    {[['여행 원가', '숙박, 식사, 입장, 체험, 픽업'], ['인건비, 기타 비용 더하기', '가이드, 기사, 유류비, 생수'], ['마진 더하기', '원가 전체 × 마진율'], [`환율 ${rules.rate}로 나누기`, '투그릭을 원으로'], ['인원으로 나누기', '1인 금액'], [`만원 단위 ${rules.round === 'up' ? '올림' : '반올림'}`, `예약금 ${man(rules.deposit)}만원, 나머지는 잔금`]]
                        .map(([title, text], i) => <li key={title}><i>{i + 1}</i><b>{title}</b><span>{text}</span></li>)}
                </ol>
            </Section>
            <Section title="기본값" description="바꾸면 모든 상품이 다시 계산돼요">
                <dl className="qc-basic is-dated">
                    <div><dt>환율<small>1원에 몇 투그릭</small></dt><dd><NumberInput label="환율" value={rules.rate} unit="₮" decimal min={0.1} max={99} onCommit={(rate) => basic('rate', rate)} />{entered('rate', '환율')}</dd></div>
                    <div><dt>예약금<small>1인, 부가세 포함</small></dt><dd><NumberInput label="예약금" value={rules.deposit} unit="원" onCommit={(deposit) => basic('deposit', deposit)} />{entered('deposit', '예약금')}</dd></div>
                    <div><dt>만원 단위</dt><dd><AdminSegmented label="만원 단위 정리" items={[{ value: 'near', label: '반올림' }, { value: 'up', label: '올림' }]} value={rules.round} onChange={(round) => basic('round', round)} />{entered('round', '만원 단위')}</dd></div>
                    <div><dt>가이드 겸 기사<small>한 명이 함께 맡는 인원. 4인은 중앙몽골 4박 5일까지만</small></dt><dd><AdminSegmented label="가이드 겸 기사 인원" items={[{ value: '3', label: '2~3인' }, { value: '4', label: '2~4인' }]} value={String(rules.soloMax)} onChange={(value) => basic('soloMax', Number(value))} />{entered('soloMax', '가이드 겸 기사')}</dd></div>
                    <div><dt>고비·홉스골은 기사 따로<small>2인부터 가이드와 기사가 따로 가요</small></dt><dd><AdminSwitch aria-label="고비·홉스골은 기사 따로" checked={rules.farDriver} onChange={(farDriver) => basic('farDriver', farDriver)} />{entered('farDriver', '고비·홉스골은 기사 따로')}</dd></div>
                </dl>
            </Section>
            <Section title="마진율" description="옅은 막대는 규칙에 적힌 범위예요">
                <ul className="qc-margins">
                    {rules.margins.map((m) => <li key={m.id}>
                        <span><b>{m.label}</b><small>{[m.note, used(m.id) ? `상품 ${used(m.id)}개` : ''].filter(Boolean).join(' · ')}</small></span>
                        <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect className="qc-track" width="100" height="8" rx="1" />{m.high && <rect className="qc-range" width={m.high / SCALE * 100} height="8" rx="1" />}<rect className="qc-value" width={Math.min(100, m.rate / SCALE * 100)} height="8" rx="1" /></svg>
                        <NumberInput label={`${m.label} 마진율`} value={pct(m.rate)} unit="%" decimal max={99} onCommit={(value) => setMargin(m.id, { rate: value / 100 })} />
                    </li>)}
                </ul>
            </Section>
            <Section title="인건비" description="투그릭(₮). 차량은 기사와 함께 빌려서 기사 인건비에 들어 있어요" wide>
                <div className="qc-staff">{STAFF.slice(0, -1).map((group) => <div key={group.title}><h4>{group.title}</h4><dl className="qc-basic">{group.items.map(rate)}
                    {rules.special.filter((row) => row[3] === '인건비').map(([k, v, note]) => (group.title === '기사' ? <div key={k}><dt>{k}<small>{note}</small></dt><dd className="qc-fact">{v}</dd></div> : null))}</dl></div>)}</div>
                <div className="qc-bands">{rules.bands.map((b) => <article key={b.people}><h4>{b.people}</h4><p><b>{b.vehicle}</b>{b.staff}</p></article>)}</div>
            </Section>
            <Section title="기타 비용" description="유류비는 ‘유류비’ 탭에서 고쳐요"><dl className="qc-basic">{STAFF[STAFF.length - 1].items.map(rate)}</dl><dl className="qc-facts">{rules.special.filter((row) => row[3] !== '인건비').map(([k, v, note]) => <div key={k}><dt>{k}<small>{note}</small></dt><dd>{v}</dd></div>)}</dl></Section>
            <Section title="인원과 방 세는 법"><dl className="qc-facts">{rules.rooms.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}<div><dt>최소 금액</dt><dd>{rules.floor}</dd></div></dl></Section>
            <Section title="승인한 판매가" description="1인, 만원. 계산보다 먼저 써요" wide>
                <AdminTable label="승인한 판매가" cardOff className="qc-plain">
                    <AdminThead><AdminTr><AdminTh>상품</AdminTh>{PAX.map((n) => <AdminTh key={n} align="right">{n}인</AdminTh>)}</AdminTr></AdminThead>
                    <AdminTbody>{fixed.map((f) => <AdminTr key={f.name + f.tier}><AdminTd><b>{f.name}</b><small>{f.tier}</small></AdminTd>{f.prices.map((v, i) => <AdminTd key={i} align="right">{v ? man(v) : '·'}</AdminTd>)}</AdminTr>)}</AdminTbody>
                </AdminTable>
            </Section>
        </div>
    );
};
