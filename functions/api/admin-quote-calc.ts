import { Hono } from 'hono';
import { requireAdmin } from '../lib/adminAuth';
import { readQuoteCalc, saveQuoteCalc } from '../lib/quoteCalcStore';
import { validQuoteCalc } from '../../src/components/admin/quoteCalc/quoteCalc.ts';

/** 견적산출의 규칙·원가. 관리자 세션으로만 읽고 쓴다. */
const app = new Hono<{ Bindings: { DB: any } }>();
app.use('*', requireAdmin, async (c, next) => { c.header('Cache-Control', 'private, no-store'); await next(); });
app.get('/', async c => {
    try { return c.json(await readQuoteCalc(c.env.DB)); }
    catch { return c.json({ error: '견적산출 자료를 불러오지 못했습니다. 다시 시도해 주세요.' }, 503); }
});
app.put('/', async c => {
    const body = await c.req.json().catch(() => null);
    if (typeof body?.version !== 'string' || !validQuoteCalc(body.data)) return c.json({ error: '견적산출 자료의 숫자를 확인해 주세요.' }, 400);
    try {
        const version = await saveQuoteCalc(c.env.DB, body.data, body.version);
        if (!version) return c.json({ error: '다른 화면에서 먼저 저장했습니다. 새로고침한 뒤 다시 고쳐 주세요.' }, 409);
        return c.json({ data: body.data, version });
    } catch { return c.json({ error: '견적산출 자료를 저장하지 못했습니다. 다시 시도해 주세요.' }, 503); }
});
export default app;
