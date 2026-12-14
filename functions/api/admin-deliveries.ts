import { Hono } from 'hono';
import { requireAdmin } from '../lib/adminAuth';
import { readAdminDeliveries } from '../lib/adminDeliveryRead';
import { refreshDeliveryReceipts } from '../lib/deliveryReceipt';

const app = new Hono<{ Bindings: { DB: any; [key: string]: any } }>();
app.use('*', async (c, next) => { c.header('Cache-Control', 'private, no-store'); return requireAdmin(c, next); });
const validScope = (source: unknown, id: unknown) => ['product', 'quote_booking'].includes(String(source || '')) && typeof id === 'string' && !!id && id.length <= 150;
app.get('/', async c => {
    c.header('Cache-Control', 'private, no-store');
    const source = c.req.query('source'), id = c.req.query('id');
    if (!validScope(source, id)) return c.json({ error: '예약 종류와 ID를 확인해 주세요.' }, 400);
    try {
        const data = await readAdminDeliveries(c.env.DB, source as 'product' | 'quote_booking', id as string);
        return data ? c.json(data) : c.json({ error: '예약을 찾을 수 없습니다.' }, 404);
    } catch { return c.json({ error: '발송 이력을 불러오지 못했습니다. 다시 시도해 주세요.' }, 503); }
});
/** 카카오 접수 기록의 실제 수신 결과를 Solapi에서 읽어 둔다(조회만, 발송 없음). */
app.post('/receipts', async c => {
    let body: any;
    try { body = await c.req.json(); } catch { return c.json({ error: '예약 종류와 ID를 확인해 주세요.' }, 400); }
    if (!body || typeof body !== 'object' || !validScope(body.source, body.id)) return c.json({ error: '예약 종류와 ID를 확인해 주세요.' }, 400);
    try { return c.json(await refreshDeliveryReceipts(c.env, body.source, body.id)); }
    catch { return c.json({ error: '수신 결과를 확인하지 못했습니다. 잠시 후 다시 확인해 주세요.' }, 503); }
});
export default app;
