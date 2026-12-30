import type { MarketData } from './market';

/** 타사 비교 자료(관리자 세션 전용) */
export interface MarketRecord { data: MarketData; version: string }
const URL = '/api/admin/quote-market';
async function send(path = '', init?: RequestInit): Promise<MarketRecord> {
    const response = await fetch(URL + path, { credentials: 'include', cache: 'no-store', ...init });
    const body = await response.json().catch(() => null) as (MarketRecord & { error?: string }) | null;
    if (!response.ok || !body) throw new Error(body?.error || '타사 금액에 연결하지 못했습니다. 다시 시도해 주세요.');
    return body;
}
const json = (method: string, value: unknown) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
export const readMarket = () => send();
export const saveMarket = (data: MarketData, version: string) => send('', json('PUT', { data, version }));
/** 다른 여행사 홈페이지를 다시 읽는다. ids가 없으면 자동으로 읽는 상품 모두 */
export const refreshMarket = (ids?: string[]) => send('/refresh', json('POST', { ids }));
