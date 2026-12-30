import { validQuoteCalc, type QuoteCalcData } from '../../src/components/admin/quoteCalc/quoteCalc.ts';

/** 원가·마진율이 든 자료다. kv의 이 key는 누구나 읽는 /api/data 허용 목록에 넣지 말 것. */
export const QUOTE_CALC_KEY = 'quote_calc';

/** kv 한 칸을 읽는다. 표나 값이 없으면 null */
export async function readKv(DB: any, key: string): Promise<{ value: unknown; version: string }> {
    let row: any = null;
    try { row = await DB.prepare('SELECT v, updated_at FROM kv WHERE k = ?').bind(key).first(); }
    catch (error) { if (!/no such table/i.test(String(error))) throw error; }
    return row?.v ? { value: JSON.parse(row.v), version: String(row.updated_at || '') } : { value: null, version: '' };
}
/** 저장하고 새 version을 돌려준다. 다른 화면이 먼저 저장했으면 null. */
export async function writeKv(DB: any, key: string, value: unknown, version: string, now = new Date()): Promise<string | null> {
    await DB.prepare('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT, updated_at TEXT)').run();
    const next = now.toISOString();
    const result = await DB.prepare(`INSERT INTO kv (k, v, updated_at) SELECT ?, ?, ? WHERE ? = '' OR EXISTS (SELECT 1 FROM kv WHERE k = ?)
        ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at WHERE kv.updated_at = ?`)
        .bind(key, JSON.stringify(value), next, version, key, version).run();
    return result.meta?.changes ? next : null;
}

export async function readQuoteCalc(DB: any): Promise<{ data: QuoteCalcData | null; version: string }> {
    const { value, version } = await readKv(DB, QUOTE_CALC_KEY);
    if (value !== null && !validQuoteCalc(value)) throw new Error('견적산출 자료 형식이 잘못됐습니다.');
    return { data: value as QuoteCalcData | null, version };
}
export const saveQuoteCalc = (DB: any, data: QuoteCalcData, version: string, now?: Date) => writeKv(DB, QUOTE_CALC_KEY, data, version, now);
