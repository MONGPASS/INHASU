import { Hono } from 'hono';
import { requireAdmin } from '../lib/adminAuth';
import { readAdminPerformance, saveAdminPerformance } from '../lib/adminPerformance';
import { validPerformanceRecord } from '../../src/utils/adminPerformance.ts';

const app = new Hono<{ Bindings: { DB: any } }>();
app.use('*', requireAdmin, async (c, next) => { c.header('Cache-Control', 'private, no-store'); await next(); });
app.get('/', async c => {
    try { return c.json(await readAdminPerformance(c.env.DB)); }
    catch { return c.json({ error: '실적을 불러오지 못했습니다. 다시 시도해 주세요.' }, 503); }
});
app.put('/:year', async c => {
    const year = Number(c.req.param('year'));
    const body = await c.req.json().catch(() => null);
    if (!Number.isInteger(year) || year < 2023 || year > 2100 || typeof body?.version !== 'string' || !validPerformanceRecord(body.record))
        return c.json({ error: '입력한 실적을 확인해 주세요.' }, 400);
    try {
        if (!await saveAdminPerformance(c.env.DB, year, body.record, body.version))
            return c.json({ error: '다른 화면에서 실적을 먼저 고쳤습니다. 새로고침한 뒤 다시 입력해 주세요.' }, 409);
        return c.json(await readAdminPerformance(c.env.DB));
    } catch { return c.json({ error: '실적을 저장하지 못했습니다. 다시 시도해 주세요.' }, 503); }
});
export default app;
