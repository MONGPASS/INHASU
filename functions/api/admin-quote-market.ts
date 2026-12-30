import { Hono } from 'hono';
import { requireAdmin } from '../lib/adminAuth';
import { readMarket, refreshOffers, saveMarket } from '../lib/quoteMarket';
import { validMarket } from '../../src/components/admin/quoteCalc/market.ts';

/** 견적산출 ‘타사 비교’ — 다른 여행사 금액. 관리자 세션으로만 읽고 쓴다. */
const app = new Hono<{ Bindings: { DB: any } }>();
const TAKEN = '다른 화면에서 먼저 저장했습니다. 새로고침한 뒤 다시 고쳐 주세요.';
app.use('*', requireAdmin, async (c, next) => { c.header('Cache-Control', 'private, no-store'); await next(); });
app.get('/', async c => {
    try { return c.json(await readMarket(c.env.DB)); }
    catch { return c.json({ error: '타사 금액을 불러오지 못했습니다. 다시 시도해 주세요.' }, 503); }
});
app.put('/', async c => {
    const body = await c.req.json().catch(() => null);
    if (typeof body?.version !== 'string' || !validMarket(body.data)) return c.json({ error: '여행사, 상품 이름, 주소(https), 금액을 확인해 주세요.' }, 400);
    try {
        const version = await saveMarket(c.env.DB, body.data, body.version);
        return version ? c.json({ data: body.data, version }) : c.json({ error: TAKEN }, 409);
    } catch { return c.json({ error: '타사 금액을 저장하지 못했습니다. 다시 시도해 주세요.' }, 503); }
});
app.post('/refresh', async c => {
    const body = await c.req.json().catch(() => null);
    const ids: unknown = body?.ids;
    if (ids !== undefined && !(Array.isArray(ids) && ids.every((id) => typeof id === 'string'))) return c.json({ error: '확인할 상품을 다시 골라 주세요.' }, 400);
    try {
        const { data, version } = await readMarket(c.env.DB);
        const next = await refreshOffers(data, ids as string[] | undefined);
        const saved = await saveMarket(c.env.DB, next, version);
        return saved ? c.json({ data: next, version: saved }) : c.json({ error: TAKEN }, 409);
    } catch { return c.json({ error: '다른 여행사 금액을 다시 읽지 못했습니다. 잠시 뒤 다시 시도해 주세요.' }, 503); }
});
export default app;
