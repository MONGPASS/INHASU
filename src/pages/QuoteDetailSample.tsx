import React, { useEffect, useState } from 'react';
import { AdminButton, AdminLoading } from '../components/admin/ui';
import { PriceSection } from '../components/admin/QuoteBuilderSections';
import { loadQuoteBase } from '../components/admin/quoteLibrary';
import { buildQuote, emptyQuoteState, type Json, type QuoteState } from '../components/admin/quoteBuilder';
import '../styles/adminShell';
import './AdminQuoteBuilder.css';

/** 임시 미리보기(예시 자료만, 저장하지 않는다) — 확인 뒤 지운다 */
export const QuoteDetailSample: React.FC = () => {
    const [base, setBase] = useState<Json | null>(null);
    const [st, setSt] = useState<QuoteState | null>(null);
    useEffect(() => { void loadQuoteBase().then((b: Json) => {
        setBase(b);
        setSt({ ...emptyQuoteState(b), docType: 'corporate', customer: '예시 단체 워크숍', destination: '중앙몽골', depart: '2027-07-05', return_: '2027-07-09', pax: 20, vehicle: '대형버스',
            days: b.days || [], costPerEco: 1450000, costPerFull: 1750000, costVat: 'exclude', costDetail: new URLSearchParams(location.search).get('detail') === '1',
            costItems: new URLSearchParams(location.search).get('detail') === '1' ? [{ name: '대형버스 렌트', qty: 5, unit: 900000, note: '기사 포함' }, { name: '호텔 숙박', qty: 20, unit: 180000, note: '2인 1실' },
                { name: '게르 숙박', qty: 60, unit: 90000, note: '3박' }, { name: '식사', qty: 20, unit: 420000, note: '전 일정' }, { name: '가이드', qty: 10, unit: 250000, note: '2명 · 5일' }] : [] });
    }); }, []);
    if (!st || !base) return <AdminLoading label="준비하는 중…" />;
    const open = () => {
        sessionStorage.setItem('mw_quote_sample', JSON.stringify(buildQuote(st, base, { quoteNo: '예시-001', reqProfile: {}, reqSpots: [], spotLib: {} })));
        window.location.assign('/견적서예시');
    };
    return (
        <div className="adm-ui-page qbd-page">
            <p className="adm-msg">예시 자료로 만든 미리보기예요. 여기서 바꾼 내용은 저장되지 않아요. ‘세부견적서 넣기’를 켜고 끈 뒤 맨 아래 버튼으로 견적서를 열어 보세요.</p>
            <PriceSection st={st} patch={next => setSt(s => s && ({ ...s, ...next }))} />
            <div><AdminButton variant="primary" onClick={open}>이 내용으로 견적서 보기</AdminButton></div>
        </div>
    );
};
