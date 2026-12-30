import React, { useState } from 'react';
import { AdminBadge, AdminButton, AdminEmpty, AdminPickCard, AdminTextButton, IconChevronRight } from '../ui';
import { CheckDialog } from './CheckDialog';
import { calcAsks, type CalcCheck, type CalcRow, type QuoteCalcData } from './quoteCalc';

const FIRST = 5;
/** 확인할 것 — 하나씩 띄워 정하거나, 상품을 눌러 계산 과정으로 간다 */
export const CalcChecks: React.FC<{ data: QuoteCalcData; rows: CalcRow[]; checks: CalcCheck[]; saving: boolean; onSave: (data: QuoteCalcData) => Promise<boolean>; onOpen: (name: string) => void }> = ({ data, rows, checks, saving, onSave, onOpen }) => {
    const [asking, setAsking] = useState(false);
    const [open, setOpen] = useState<string[]>([]);
    const left = calcAsks(data, rows).length;
    const dialog = asking && <CheckDialog data={data} rows={rows} saving={saving} onSave={onSave} onClose={() => setAsking(false)} />;
    if (!checks.length) return <>{dialog}<AdminEmpty title="확인할 것이 없어요" description="승인가, 지금 금액, 원가를 모두 확인했어요." /></>;
    return (
        <>
        {dialog}
        {left > 0 && <section className="qc-card qc-mixbar">
            <p><b>정할 것이 {left}개 있어요</b><span>같은 상품이 여러 묶음에 있으면 한 번만 물어요. 원가부터 묻고 금액은 맨 뒤에 물어요.</span></p>
            <AdminButton variant="primary" onClick={() => setAsking(true)}>하나씩 확인하기</AdminButton>
        </section>}
        <p className="qc-lead"><b>금액을 반영하기 전에 직접 봐 주셔야 하는 상품이에요.</b> 묶음마다 ‘무엇을 볼지’와 ‘어떻게 하면 되는지’를 적어 두었어요. 상품을 누르면 계산 과정이 열려요. 여기에 있어도 코스 관리의 금액은 저절로 바뀌지 않아요.</p>
        <div className="qc-checks">
            {checks.map((check) => {
                const items = open.includes(check.id) ? check.items : check.items.slice(0, FIRST);
                return <section key={check.id} className="qc-card">
                    <h3 className="qc-h3">{check.title} <AdminBadge>{check.items.length}</AdminBadge><small>{check.description}</small></h3>
                    <div className="qc-guide">
                        <p>{check.ask}</p>
                        <dl>{check.guide.map(([when, then]) => <div key={when}><dt>{when}</dt><dd>{then}</dd></div>)}</dl>
                    </div>
                    {items.map((item, i) => <AdminPickCard key={i} variant="nav" className="qc-check" onClick={() => onOpen(item.name)}><span><b>{item.name}</b><small>{item.text}</small></span><IconChevronRight /></AdminPickCard>)}
                    {check.items.length > items.length && <div className="qc-more"><AdminTextButton size="sm" onClick={() => setOpen([...open, check.id])}>{check.items.length - items.length}개 더 보기</AdminTextButton></div>}
                </section>;
            })}
        </div>
        </>
    );
};
