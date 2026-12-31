import type { QuoteCalcData } from './quoteCalc';

/** 견적산출 자료 읽기·저장(관리자 세션 전용). 공개 주소 /api/data에는 두지 않는다. */
export interface QuoteCalcRecord { data: QuoteCalcData | null; version: string }
const URL = '/api/admin/quote-calc';

async function send(init?: RequestInit): Promise<QuoteCalcRecord> {
    const response = await fetch(URL, { credentials: 'include', cache: 'no-store', ...init });
    const body = await response.json().catch(() => null) as (QuoteCalcRecord & { error?: string }) | null;
    if (!response.ok || !body) throw new Error(body?.error || '견적산출 자료에 연결하지 못했습니다. 다시 시도해 주세요.');
    return body;
}
export const readQuoteCalc = () => send();
export const saveQuoteCalc = (data: QuoteCalcData, version: string) =>
    send({ method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data, version }) });
