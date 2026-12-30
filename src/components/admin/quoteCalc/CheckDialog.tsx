import React, { useEffect, useState } from 'react';
import { AdminButton, AdminDialog, AdminEmpty, AdminPickCard, AdminSelect, AdminTable, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr } from '../ui';
import { FeedbackField, NumberInput, comma } from './CalcParts';
import { PAX, TIERS, answerAsk, answerDriver, answerRates, answerSelling, answerSheet, borrowSheet, calcAsks, calcChecks, calcRows, isOnePersonOnly, leaveFeedback, man, marginOf, marginRule, multiplyOnePerson, nameWithDays, priceSteps, releaseFixed, setProduct, setRules, type AskKind, type CalcRow, type FiveNumbers, type QuoteCalcData } from './quoteCalc';

const KIND: Record<AskKind, string> = { oneperson: '숙박비', nocost: '원가 없음', sheet: '원가 시트', rate: '마진율', driver: '가이드와 기사', fixedcalc: '승인가', price: '판매가' };
interface Choice { id: string; label: string; hint: string; apply?: () => QuoteCalcData }

/** 1인 금액 견주기(만원). 두 줄의 값이 다른 칸만 진하게 */
const Compare: React.FC<{ lines: Array<{ label: string; from: FiveNumbers; to: FiveNumbers }>; names: [string, string] }> = ({ lines, names }) => (
    <AdminTable label="1인 금액 비교" className="qc-ask-table" cardOff>
        <AdminThead><AdminTr><AdminTh>1인, 만원</AdminTh>{PAX.map((pax) => <AdminTh key={pax} align="right">{pax}인</AdminTh>)}</AdminTr></AdminThead>
        <AdminTbody>{lines.flatMap(({ label, from, to }) => [from, to].map((values, k) => <AdminTr key={`${label}${k}`}><AdminTd nowrap>{label} {names[k]}</AdminTd>
            {values.map((value, i) => <AdminTd key={i} align="right" nowrap className={k ? (from[i] === value ? 'is-same' : 'is-new') : ''}>{value ? man(value) : '없음'}</AdminTd>)}</AdminTr>))}</AdminTbody>
    </AdminTable>
);

/** 확인할 것을 하나씩 띄워 답을 고르게 한다. 고를 때마다 저장하고, 판매가는 ‘코스 관리에 반영’을 눌러야 바뀐다. */
export const CheckDialog: React.FC<{ data: QuoteCalcData; rows: CalcRow[]; saving: boolean; onSave: (data: QuoteCalcData) => Promise<boolean>; onClose: () => void }> = ({ data, rows, saving, onSave, onClose }) => {
    const [skipped, setSkipped] = useState<string[]>([]);
    /** 답하기 전 자료 — ‘이전’으로 돌아갈 때 쓴다 */
    const [past, setPast] = useState<QuoteCalcData[]>([]);
    const [picked, setPicked] = useState('');
    const [source, setSource] = useState('');
    const [text, setText] = useState('');
    const [rates, setRates] = useState<Record<string, number>>({});
    const asks = calcAsks(data, rows);
    const left = asks.filter((ask) => !skipped.includes(ask.key));
    const ask = left[0], key = ask?.key;
    useEffect(() => { setPicked(''); setSource(''); setText(''); setRates({}); }, [key]);
    const back = past.length > 0 && <AdminButton variant="weak" disabled={saving} onClick={async () => { if (await onSave(past[past.length - 1])) setPast(past.slice(0, -1)); }}>방금 답 되돌리기</AdminButton>;
    if (!ask) {
        const later = asks.length;
        return <AdminDialog open onClose={onClose} title="하나씩 확인하기" size="sm" footer={<div className="adm-ui-dialog-foot"><div className="adm-ui-dialog-foot-start">{back}</div><div className="adm-ui-dialog-foot-end">
            {later > 0 && <AdminButton variant="secondary" onClick={() => setSkipped([])}>넘긴 {later}개 다시 보기</AdminButton>}<AdminButton variant="primary" onClick={onClose}>마치기</AdminButton></div></div>}>
            <AdminEmpty title={later ? `나중에 보려고 넘긴 것이 ${later}개 있어요` : '모두 확인했어요'} description="답은 저장돼 있어요. 판매가는 코스 관리에 반영할 때 바뀌어요." />
        </AdminDialog>;
    }
    const name = ask.names[0], row = rows.find((entry) => entry.name === name)!, product = row.product;
    const why = calcChecks(data, [row]);
    const full = (each: string) => nameWithDays(each, rows.find((entry) => entry.name === each)?.course);
    let title = full(name), question = '', body: React.ReactNode = null, choices: Choice[] = [];
    if (ask.kind === 'oneperson') {
        question = '적힌 숙박비가 한 사람 값인가요, 방 전체 값인가요?';
        body = <ul className="qc-ask-why">{data.sheets[product!.sheet!].lines.flatMap((line, i) => TIERS.filter((t) => isOnePersonOnly(line, t.id)).map((t) => <li key={`${i}${t.id}`}>{line.d}일차 {line.place} {line.name}, {t.label} {comma(line[t.id]!.unit!)}₮</li>))}</ul>;
        choices = [{ id: 'multiply', label: '한 사람 값이에요', hint: '인원수만큼 곱해요. 금액이 올라가요.', apply: () => multiplyOnePerson(data, name) }, { id: 'ok', label: '방 전체 값이에요', hint: '지금 계산을 그대로 써요.', apply: () => answerAsk(data, ask) }];
    } else if (ask.kind === 'nocost') {
        question = '원가가 없는 상품이에요. 어떻게 할까요?';
        choices = [{ id: 'ok', label: '지금 금액 그대로 쓰기', hint: '계산하지 않고 코스 관리의 금액을 그대로 둬요.', apply: () => answerAsk(data, ask) },
            { id: 'borrow', label: '비슷한 상품의 원가 가져오기', hint: '일정에 맞게 원가를 고칠 때까지는 반영하지 않아요.', apply: source ? () => borrowSheet(data, name, source) : undefined }];
    } else if (ask.kind === 'sheet') {
        question = '이 원가로 계산해도 되나요?';
        body = <ul className="qc-ask-why"><li>{product!.note}</li></ul>;
        choices = [{ id: 'ok', label: '이대로 계산해도 돼요', hint: '새 금액을 반영할 수 있게 해요.', apply: () => answerSheet(data, name, true) }, { id: 'hold', label: '원가를 고칠 때까지 반영하지 않기', hint: '확인할 것에 남겨 두고, 지금 금액을 그대로 둬요.', apply: () => answerSheet(data, name, false) }];
    } else if (ask.kind === 'rate') {
        title = `${marginRule(data, product!)?.label ?? ''} 마진율`;
        question = '이 마진율로 팔아도 되나요?';
        body = <div className="qc-ask-rates">{ask.names.map((each) => <div key={each}><span>{full(each)}</span><NumberInput label={`${each} 마진율`} unit="%" decimal max={99} value={Math.round((rates[each] ?? marginOf(data, data.products[each])) * 1000) / 10} onCommit={(value) => setRates((now) => ({ ...now, [each]: value / 100 }))} /></div>)}</div>;
    } else if (ask.kind === 'driver') {
        title = '4인 여행의 가이드와 기사';
        question = '4인일 때 가이드가 운전도 하나요?';
        body = <ul className="qc-ask-why"><li>기사가 따로 가기 시작하는 인원에서 1인 금액이 올라요. 지금은 {data.rules.soloMax}인까지 가이드가 운전하고, 상품 {ask.names.length}개가 그래요.</li>{data.rules.farDriver && <li>고비와 홉스골은 인원과 관계없이 기사가 따로 가요.</li>}<li>4인도 겸한다고 하면 중앙몽골 4박 5일까지만 쓰고, 더 긴 일정과 트레킹은 기사가 따로 가요.</li></ul>;
        choices = [...new Set([3, 4, data.rules.soloMax])].map((max) => {
            const prices = calcRows(setRules(data, { soloMax: max }), Object.fromEntries(rows.map((r) => [r.name, r.course]))).flatMap((r) => (r.product?.far ? [] : TIERS.flatMap(({ id }) => r.next[id][2] ?? [])));
            const average = prices.reduce((sum, value) => sum + value, 0) / (prices.length || 1);
            return { id: String(max), label: max === 3 ? '4인은 기사가 따로 가요' : `${max}인까지 가이드가 운전해요`, hint: `4인 1인 금액이 평균 ${man(Math.round(average / 10000) * 10000)}만원이에요.`, apply: () => answerDriver(data, max) };
        });
    } else if (ask.kind === 'fixedcalc') {
        question = '승인가와 계산한 금액 중 어느 쪽으로 팔까요?';
        const lines = TIERS.flatMap(({ id, label }) => { const steps = priceSteps(data, name, id); return steps?.some((s) => s.fixed) ? [{ label, from: steps.map((s) => s.price), to: steps.map((s) => s.calculated) }] : []; });
        body = <Compare lines={lines} names={['승인가', '계산']} />;
        choices = [{ id: 'ok', label: '승인가로 팔기', hint: '계산한 금액과 달라도 승인가를 써요.', apply: () => answerSelling(answerAsk(data, ask), row) }, { id: 'calc', label: '계산한 금액으로 팔기', hint: '이 상품의 승인가를 풀어요.', apply: () => answerSelling(releaseFixed(data, name), row) }];
    } else {
        question = '새 금액으로 바꿀까요?';
        const lower = PAX.filter((_, i) => row.next.economy[i] && row.next.full[i] && row.next.full[i]! < row.next.economy[i]!);
        body = <><ul className="qc-ask-why">{why.filter((check) => ['typo', 'fixed', 'cheaper'].includes(check.id)).map((check) => <li key={check.id}>{check.title}</li>)}{lower.length > 0 && <li>새 금액도 {lower.join(', ')}인은 풀패키지가 실속보다 싸요</li>}</ul>
            <Compare names={['지금', '새 금액']} lines={TIERS.filter(({ id }) => row.next[id].some(Boolean)).map(({ id, label }) => ({ label, from: row.now[id], to: row.next[id] }))} /></>;
        choices = [{ id: 'new', label: '새 금액으로 바꾸기', hint: '‘코스 관리에 반영’을 누를 때 바뀌어요.', apply: () => answerAsk(data, ask) }, { id: 'asis', label: '지금 금액 그대로 두기', hint: '계산과 달라도 이 상품은 바꾸지 않아요.', apply: () => setProduct(data, name, { keepNow: true }) }];
    }
    const apply = ask.kind === 'rate' ? () => answerRates(data, Object.fromEntries(ask.names.map((each) => [each, rates[each] ?? marginOf(data, data.products[each])]))) : choices.find((choice) => choice.id === picked)?.apply;
    const label = `${title} (${KIND[ask.kind]})`;
    const keep = async (next: QuoteCalcData) => { const before = data; if (await onSave(next)) setPast((list) => [...list, before]); };
    // 마진율은 고를 것이 없으니 의견을 적으면 의견만 남기는 버튼을 따로 둔다
    const onlyText = !!text.trim() && (ask.kind === 'rate' || !apply);
    const done = past.length + asks.length - left.length;
    return (
        <AdminDialog open onClose={onClose} title={title} description={`${KIND[ask.kind]} · ${done + 1}번째 / ${done + left.length}개`}
            footer={<div className="adm-ui-dialog-foot">
                <div className="adm-ui-dialog-foot-start"><AdminButton variant="weak" disabled={saving} onClick={() => setSkipped([...skipped, ask.key])}>나중에</AdminButton>{back}</div>
                <div className="adm-ui-dialog-foot-end">{onlyText && <AdminButton variant={apply ? 'secondary' : 'primary'} loading={saving} onClick={() => { void keep(leaveFeedback(data, ask.key, label, text, true)); }}>의견만 남기고 다음</AdminButton>}
                    {(apply || !onlyText) && <AdminButton variant="primary" disabled={!apply} loading={saving} onClick={() => { void keep(leaveFeedback(apply!(), ask.key, label, text, false)); }}>{ask.kind === 'rate' ? '이 마진율로 정하기' : apply || !picked ? '이렇게 정하기' : '상품을 골라 주세요'}</AdminButton>}</div>
            </div>}>
            <p className="qc-dlg-lead"><b>{question}</b></p>
            {body}
            {choices.length > 0 && <div className="qc-mix" role="group" aria-label="답">
                {choices.map((choice) => <AdminPickCard key={choice.id} variant="row" className="qc-mix-pick" selected={picked === choice.id} onClick={() => setPicked(choice.id)}><span><strong>{choice.label}</strong><small>{choice.hint}</small></span></AdminPickCard>)}
            </div>}
            {picked === 'borrow' && <AdminSelect className="qc-copy" aria-label="원가를 가져올 상품" value={source} placeholder="원가를 가져올 상품" onChange={setSource}
                options={rows.filter((other) => other.product?.sheet && other.name !== name).map((other) => ({ value: other.name, label: full(other.name) }))} />}
            <FeedbackField value={text} onChange={setText} />
        </AdminDialog>
    );
};
