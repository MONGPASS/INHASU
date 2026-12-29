import React, { useState } from 'react';
import { AdminBadge, AdminEmpty, AdminPickCard, AdminTextButton, IconChevronRight } from '../ui';
import type { CalcCheck } from './quoteCalc';

const FIRST = 5;
/** 확인할 것 — 누르면 그 상품의 계산 과정으로 간다 */
export const CalcChecks: React.FC<{ checks: CalcCheck[]; onOpen: (name: string) => void }> = ({ checks, onOpen }) => {
    const [open, setOpen] = useState<string[]>([]);
    if (!checks.length) return <AdminEmpty title="확인할 것이 없어요" description="승인가, 지금 금액, 원가가 모두 맞아요." />;
    return (
        <>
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
