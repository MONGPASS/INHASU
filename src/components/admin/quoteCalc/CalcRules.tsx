import React from 'react';
import { AdminFileButton, AdminSegmented, AdminSwitch, AdminTable, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr } from '../ui';
import { EnteredOn, NumberInput, comma } from './CalcParts';
import { MARGIN_LENGTHS, STAFF, man, setRules, staffInUse, todayInKorea, type CalcRules as Rules, type MarginRow, type QuoteCalcData } from './quoteCalc';

const Section: React.FC<{ title: string; description?: string; wide?: boolean; children: React.ReactNode }> = ({ title, description, wide, children }) => (
    <section className={`qc-card qc-pad${wide ? ' is-wide' : ''}`}><h3 className="qc-h3 is-bare">{title}{description && <small>{description}</small>}</h3>{children}</section>
);
const pct = (value: number) => Math.round(value * 1000) / 10;
const people = ({ from, to }: MarginRow) => (from === to ? `${from}인` : `${from}~${to}인`);

/** 계산 규칙 — 위는 계산에 바로 쓰는 값, 아래는 원가를 적을 때 보는 기준표 */
export const CalcRules: React.FC<{ data: QuoteCalcData; onChange: (data: QuoteCalcData) => void; onImport: (files: File[]) => void }> = ({ data, onChange, onImport }) => {
    const { rules } = data;
    const set = (patch: Partial<Rules>) => onChange(setRules(data, patch));
    const { margin } = rules;
    const setRow = (index: number, patch: Partial<MarginRow>) => set({ margin: { ...margin, rows: margin.rows.map((row, i) => (i === index ? { ...row, ...patch } : row)) } });
    const staff = staffInUse(data);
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
                    {[['여행 원가', '숙박, 식사, 입장, 체험, 픽업'], ['인건비, 기타 비용 더하기', '가이드, 기사, 직원 숙박, 유류비, 생수'], ['마진 더하기', '원가 전체 × 인원과 숙박 수에 맞는 마진율'], ...(rules.reserve ? [['예비비 더하기', '마진을 붙이지 않는 금액']] : []), [`환율 ${rules.rate}로 나누기`, '투그릭을 원으로'], ['인원으로 나누기', '1인 금액'], [`만원 단위 ${rules.round === 'up' ? '올림' : '반올림'}`, `예약금 ${man(rules.deposit)}만원, 나머지는 잔금`]]
                        .map(([title, text], i) => <li key={title}><i>{i + 1}</i><b>{title}</b><span>{text}</span></li>)}
                </ol>
            </Section>
            <Section title="기본값" description="바꾸면 모든 상품이 다시 계산돼요" wide>
                <div className="qc-base"><dl className="qc-basic">
                    <div className="is-dated"><dt>환율<small>1원에 몇 투그릭</small></dt><dd><NumberInput label="환율" value={rules.rate} unit="₮" decimal min={0.1} max={99} onCommit={(rate) => set({ rate, rateDate: todayInKorea() })} /><EnteredOn label="환율" date={rules.rateDate} onChange={(rateDate) => set({ rateDate })} /></dd></div>
                    <div><dt>예약금<small>1인, 부가세 포함</small></dt><dd><NumberInput label="예약금" value={rules.deposit} unit="원" onCommit={(deposit) => set({ deposit })} /></dd></div>
                    <div><dt>예비비<small>한 팀, 마진은 붙이지 않아요</small></dt><dd><NumberInput label="예비비" value={rules.reserve ?? 0} unit="₮" onCommit={(reserve) => set({ reserve })} /></dd></div>
                </dl><dl className="qc-basic">
                    <div><dt>만원 단위</dt><dd><AdminSegmented label="만원 단위 정리" items={[{ value: 'near', label: '반올림' }, { value: 'up', label: '올림' }]} value={rules.round} onChange={(round) => set({ round })} /></dd></div>
                    <div><dt>가이드 겸 기사<small>한 명이 함께 맡는 인원. 4인은 중앙몽골 4박 5일까지만</small></dt><dd><AdminSegmented label="가이드 겸 기사 인원" items={[{ value: '3', label: '2~3인' }, { value: '4', label: '2~4인' }]} value={String(rules.soloMax)} onChange={(value) => set({ soloMax: Number(value) })} /></dd></div>
                    <div><dt>고비·홉스골은 기사 따로<small>2인부터 가이드와 기사가 따로 가요</small></dt><dd><AdminSwitch aria-label="고비·홉스골은 기사 따로" checked={rules.farDriver} onChange={(farDriver) => set({ farDriver })} /></dd></div>
                    {rules.raise !== undefined && <div><dt>인상 상한<small>바꾸기 전 금액보다 이만큼까지만 올려요. 내려가는 금액은 바꾸기 전 그대로 둬요</small></dt><dd><NumberInput label="인상 상한" value={pct(rules.raise)} unit="%" decimal max={99} onCommit={(value) => set({ raise: value / 100 })} /></dd></div>}
                </dl></div>
            </Section>
            <Section title="인건비" description="투그릭(₮). 차량은 기사와 함께 빌려서 기사 인건비에 들어 있어요" wide>
                <div className="qc-staff">{STAFF.slice(0, -1).map((group) => <div key={group.title}><h4>{group.title}</h4><dl className="qc-basic">{group.items.map(rate)}</dl></div>)}</div>
                <div className="qc-bands">{rules.bands.map((b) => <article key={b.people}><h4>{b.people}</h4><p><b>{b.vehicle}</b>{b.staff}</p></article>)}</div>
            </Section>
            <Section title="기타 비용" description="유류비는 ‘유류비’ 탭에서 고쳐요"><dl className="qc-basic">{STAFF[STAFF.length - 1].items.map(rate)}</dl><dl className="qc-facts">{rules.special.map(([k, v, note]) => <div key={k}><dt>{k}<small>{note}</small></dt><dd>{v}</dd></div>)}</dl></Section>
            <Section title="인원과 방 세는 법"><dl className="qc-facts">{rules.rooms.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}<div><dt>최소 금액</dt><dd>{rules.floor}</dd></div></dl></Section>
            <Section title="마진율" description="인원과 숙박 수로 정해요. 바꾸면 모든 상품이 다시 계산돼요" wide>
                <dl className="qc-basic qc-cap"><div><dt>한 팀 마진 상한<small>상한을 켠 인원은 마진이 이 금액에서 멈춰요. 약 {man(Math.round(margin.cap / rules.rate / 10000) * 10000)}만원</small></dt><dd><NumberInput label="한 팀 마진 상한" value={margin.cap} unit="₮" onCommit={(cap) => set({ margin: { ...margin, cap } })} /></dd></div></dl>
                <AdminTable label="인원과 숙박 수별 마진율" cardOff className="qc-plain qc-margin">
                    <AdminThead><AdminTr><AdminTh>인원</AdminTh>{MARGIN_LENGTHS.map((length) => <AdminTh key={length.label} align="right">{length.label} {length.note}</AdminTh>)}<AdminTh>상한</AdminTh><AdminTh>구분</AdminTh></AdminTr></AdminThead>
                    <AdminTbody>{margin.rows.map((row, i) => <AdminTr key={row.from}>
                        <AdminTd nowrap><b>{people(row)}</b></AdminTd>
                        {MARGIN_LENGTHS.map((length, k) => <AdminTd key={length.label} align="right"><NumberInput label={`${people(row)} ${length.label} 마진율`} value={pct(row.rates[k])} unit="%" decimal max={99} onCommit={(value) => setRow(i, { rates: row.rates.map((rate, n) => (n === k ? value / 100 : rate)) as MarginRow['rates'] })} /></AdminTd>)}
                        <AdminTd><AdminSwitch aria-label={`${people(row)} 마진 상한 쓰기`} checked={row.capped} onChange={(capped) => setRow(i, { capped })} /></AdminTd>
                        <AdminTd className="qc-c-kind">{row.note}</AdminTd>
                    </AdminTr>)}</AdminTbody>
                </AdminTable>
                <p className="qc-help">상품별 견적은 2~6인을 계산해요. 7인부터의 마진율은 기준표로만 두었어요. 상품마다 더하거나 뺀 마진은 ‘상품별 견적’에서 상품을 누르면 보여요.</p>
            </Section>
            <Section title="자료 파일" description="규칙과 원가를 파일로 한 번에 바꿔요. 저장을 눌러야 남아요" wide><AdminFileButton variant="secondary" accept="application/json,.json" onFiles={onImport}>자료 파일 불러오기</AdminFileButton></Section>
        </div>
    );
};
