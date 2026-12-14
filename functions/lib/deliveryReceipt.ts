/**
 * 카카오 알림톡 실제 수신 결과 (2026-12-14).
 * 발송 기록의 '접수'는 Solapi가 받았다는 뜻일 뿐이라, 접수 번호로 Solapi 메시지 목록을 읽어
 * 고객 휴대폰에 도착했는지(카톡·대체 문자) 또는 왜 못 갔는지를 옆 표 admin_delivery_receipts에 둔다.
 * 조회만 하고 다시 보내지 않는다. 결과가 정해진(도착·실패) 기록은 다시 묻지 않는다.
 */
import { ADMIN_DELIVERY_RECEIPT_TABLE } from './siteSchema.ts';
// @ts-ignore Shared Solapi helper remains a JavaScript module.
import { solapiMessageList } from '../api/_solapi.js';

export type ReceiptStatus = 'delivered' | 'pending' | 'failed';
export interface DeliveryReceipt { status: ReceiptStatus; via?: 'kakao' | 'sms'; code?: string; reason?: string; receivedAt?: string; checkedAt: string; }

/** Solapi 상태 코드 중 관리자가 자주 보게 될 것 — 나머지는 Solapi 사유 문구를 그대로 쓴다. */
const CODE_REASONS: Record<string, string> = {
    '3102': '카카오톡 채널 친구가 아니어서 받을 수 없는 번호',
    '3103': '보낸 내용이 승인 템플릿과 달라요',
    '3104': '카카오톡을 쓰지 않는 번호',
    '3105': '등록되지 않은 템플릿',
    '3107': '최근 카카오톡을 쓰지 않았거나 알림톡을 막은 번호',
    '3108': '알림톡을 보낼 수 없는 시간(오전 8시~오후 8시 50분 밖)',
    '3040': '전송 시간 초과',
    '3042': '전파가 닿지 않는 곳',
    '3043': '휴대폰 전원이 꺼져 있음',
    '3063': '같은 내용이 반복되어 막힘',
    '1030': '발송 잔액 부족',
    '2230': '발송 잔액 부족',
};
const PENDING_CODES = new Set(['2000', '3000']);
const KAKAO_TYPES = new Set(['ATA', 'CTA', 'CTI', 'BMS']);
const clean = (value: unknown, max = 160) => String(value ?? '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const isoOrUndefined = (value: unknown) => { const t = Date.parse(String(value || '')); return Number.isFinite(t) ? new Date(t).toISOString() : undefined; };

export function receiptReason(code?: string, providerReason?: string) {
    if (code && CODE_REASONS[code]) return CODE_REASONS[code];
    const text = clean(providerReason);
    return text || (code ? `발송 실패 (코드 ${code})` : '발송 실패');
}

/** 한 발송(원래 알림톡 + 대체 문자)의 메시지들을 하나의 결과로 묶는다. 메시지가 없으면 null. */
export function receiptFromMessages(messages: any[]): Omit<DeliveryReceipt, 'checkedAt'> | null {
    const list = (Array.isArray(messages) ? messages : []).filter(m => m && typeof m === 'object');
    if (!list.length) return null;
    const code = (m: any) => clean(m.statusCode, 20);
    const via = (m: any): 'kakao' | 'sms' => KAKAO_TYPES.has(clean(m.type, 10).toUpperCase()) ? 'kakao' : 'sms';
    const delivered = list.filter(m => code(m) === '4000').sort((a, b) => (via(a) === 'kakao' ? 0 : 1) - (via(b) === 'kakao' ? 0 : 1))[0];
    if (delivered) return { status: 'delivered', via: via(delivered), code: '4000', receivedAt: isoOrUndefined(delivered.dateReceived || delivered.dateReported || delivered.dateUpdated) };
    const pending = list.find(m => PENDING_CODES.has(code(m)) || /^(PENDING|SENDING|PROCESSING)$/i.test(clean(m.status, 20)));
    if (pending) return { status: 'pending', via: via(pending), code: code(pending) || undefined };
    // 실패면 원래 알림톡의 사유를 먼저 보여 준다(대체 문자 실패는 그 다음).
    const primary = list.find(m => !m.replacement && via(m) === 'kakao') || list[0];
    const c = code(primary) || undefined;
    return { status: 'failed', via: via(primary), code: c, reason: receiptReason(c, primary.reason || primary.statusMessage) };
}

let tableReady: Promise<void> | null = null;
async function ensureReceiptTable(db: any) {
    if (!tableReady) tableReady = (async () => {
        const d = ADMIN_DELIVERY_RECEIPT_TABLE;
        await db.prepare(`CREATE TABLE IF NOT EXISTS ${d.name} (${d.columns.join(', ')})`).run();
    })().catch(error => { tableReady = null; throw error; });
    return tableReady;
}

const rowReceipt = (row: any): DeliveryReceipt | undefined => row && row.status ? {
    status: row.status, ...(row.via ? { via: row.via } : {}), ...(row.code ? { code: row.code } : {}), ...(row.reason ? { reason: row.reason } : {}),
    ...(row.received_at ? { receivedAt: row.received_at } : {}), checkedAt: row.checked_at,
} : undefined;

/** 발송 기록 id → 수신 결과. 표가 아직 없거나 읽지 못하면 빈 결과(이력 화면은 그대로 보인다). */
export async function readDeliveryReceipts(db: any, attemptIds: string[]): Promise<Map<string, DeliveryReceipt>> {
    const found = new Map<string, DeliveryReceipt>();
    const ids = [...new Set(attemptIds.filter(id => typeof id === 'string' && id))].slice(0, 200);
    if (!ids.length) return found;
    try {
        const rows = await db.prepare(`SELECT attempt_id,status,via,code,reason,received_at,checked_at FROM admin_delivery_receipts WHERE attempt_id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
        for (const row of rows.results || []) { const receipt = rowReceipt(row); if (receipt) found.set(row.attempt_id, receipt); }
    } catch { /* 표가 아직 없음 */ }
    return found;
}

const RECHECK_MS = 30_000;
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * 한 예약의 카카오 접수 기록 중 결과가 아직 정해지지 않은 것을 Solapi에서 다시 읽는다(최근 것부터 10건).
 * 30초 안에 확인한 기록과 30일이 지난 기록은 건너뛴다. 키가 없으면 아무것도 하지 않는다.
 */
export async function refreshDeliveryReceipts(env: { DB: any; [key: string]: any }, source: string, bookingId: string, now = Date.now()) {
    if (!env.SOLAPI_API_KEY || !env.SOLAPI_API_SECRET) return { available: false, checked: 0, changed: 0 };
    await ensureReceiptTable(env.DB);
    const rows = await env.DB.prepare(`SELECT a.id,a.provider_id,a.created_at,r.status,r.checked_at FROM admin_delivery_attempts a
        LEFT JOIN admin_delivery_receipts r ON r.attempt_id=a.id
        WHERE a.source=? AND a.booking_id=? AND a.channel='kakao' AND a.state='accepted' AND COALESCE(a.provider_id,'')<>''
          AND (r.status IS NULL OR r.status='pending')
        ORDER BY a.created_at DESC LIMIT 10`).bind(source, bookingId).all();
    let checked = 0, changed = 0;
    for (const row of rows.results || []) {
        if (now - (Date.parse(row.created_at) || 0) > MAX_AGE_MS) continue;
        if (row.checked_at && now - (Date.parse(row.checked_at) || 0) < RECHECK_MS) continue;
        const id = String(row.provider_id);
        const first = await solapiMessageList(env, id.startsWith('G') ? { groupId: id } : { messageId: id });
        if (!first?.ok) continue;
        let messages: any[] = first.messages || [];
        // 알림톡이 실패해 문자로 대신 보낸 경우 그 문자는 같은 그룹의 다른 메시지다.
        const groupId = messages.find(m => m?.groupId)?.groupId;
        if (!id.startsWith('G') && groupId && !messages.some(m => String(m?.statusCode) === '4000')) {
            const group = await solapiMessageList(env, { groupId });
            if (group?.ok && group.messages?.length) messages = group.messages;
        }
        checked++;
        const receipt = receiptFromMessages(messages) || { status: 'pending' as const };
        const at = new Date(now).toISOString();
        await env.DB.prepare(`INSERT INTO admin_delivery_receipts (attempt_id,status,via,code,reason,received_at,checked_at) VALUES (?,?,?,?,?,?,?)
            ON CONFLICT(attempt_id) DO UPDATE SET status=excluded.status,via=excluded.via,code=excluded.code,reason=excluded.reason,received_at=excluded.received_at,checked_at=excluded.checked_at`)
            .bind(row.id, receipt.status, (receipt as any).via || null, (receipt as any).code || null, (receipt as any).reason || null, (receipt as any).receivedAt || null, at).run();
        if (receipt.status !== (row.status || '')) changed++;
    }
    return { available: true, checked, changed };
}
