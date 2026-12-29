import React, { useState } from 'react';
import { AdminBadge, AdminEmpty, AdminPickCard, AdminTextButton, IconChevronRight } from '../ui';
import type { CalcCheck } from './quoteCalc';

const FIRST = 5;
/** 확인할 것 — 누르면 그 상품의 계산 과정으로 간다 */
export const CalcChecks: React.FC<{ checks: CalcCheck[]; onOpen: (name: string) => void }> = ({ checks, onOpen }) => {
    const [open, setOpen] = useState<string[]>([]);
    if (!checks.length) return <AdminEmpty title="확인할 것이 없어요" description="승인가, 지금 금액, 원가가 모두 맞아요." />;
    return (
        <div className="qc-checks">
            {checks.map((check) => {
                const items = open.includes(check.id) ? check.items : check.items.slice(0, FIRST);
                return <section key={check.id} className="qc-card">
                    <h3 className="qc-h3">{check.title} <AdminBadge>{check.items.length}</AdminBadge><small>{check.description}</small></h3>
                    {items.map((item, i) => <AdminPickCard key={i} variant="nav" className="qc-check" onClick={() => onOpen(item.name)}><span><b>{item.name}</b><small>{item.text}</small></span><IconChevronRight /></AdminPickCard>)}
                    {check.items.length > items.length && <div className="qc-more"><AdminTextButton size="sm" onClick={() => setOpen([...open, check.id])}>{check.items.length - items.length}개 더 보기</AdminTextButton></div>}
                </section>;
            })}
        </div>
    );
};
