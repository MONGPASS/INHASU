import { trackedDelivery, type DeliveryOutcome } from './adminDelivery.ts';
import { documentRevision, productDocumentRevisions, quoteDocumentRevisions } from './adminDocumentRevision.ts';
import { hasProductSchedule, loadProductDocument, parseDocumentJson, productItineraryPublished } from './productItinerary.ts';
import { isQuoteBooking, summarizeQuoteBooking } from './quoteBookings.ts';
import { productSignatureRecord } from '../../src/utils/productContractSignature.ts';
import { toTourDateKey } from '../../src/utils/formatDate.ts';
import { BRAND, DEPOSIT_ACCOUNT } from '../../src/constants/company.ts';
import { baseLayout } from './mailer.ts';
import { resolveMailFrom } from './mailConfig.ts';
// @ts-ignore Shared Solapi helper remains a JavaScript module.
import { sendKakaoAlimtalk, kakaoDeliveryResult, sendFailReason, customerPath, GUIDEBOOK_PATH } from '../api/_solapi.js';

export type CustomerNotificationKind = 'request_received' | 'quote' | 'change_requested' | 'reservation_requested' | 'deposit_requested' | 'travelers_requested' | 'contract' | 'contract_signed' | 'booking_confirmed' | 'itinerary' | 'travel_notice';
export type CustomerNotificationSource = 'product' | 'quote_booking';
export type CustomerNotificationEnv = { DB: any; [key: string]: any };
export interface CustomerNotificationInput { source: CustomerNotificationSource; bookingId: string; kind: CustomerNotificationKind; eventKey: string; forceManual?: boolean; }
export interface NotificationTemplate { id: string; name: string; variables: readonly string[]; linkPurpose: 'customer' | 'contract' | 'travelers' | 'itinerary' | 'guidebook'; }
type TemplateDefinition = Omit<NotificationTemplate, 'id'> & { id?: string; envKeys?: readonly string[]; sources?: readonly CustomerNotificationSource[] };
export const APPROVED_NOTIFICATION_PROFILE_ID = 'KA01PF260709023307591VCu6JTR2UNU';

// Entries without an approved template ID fail closed. Environment settings take
// precedence; no provider template discovery or mutation is performed at runtime.
export const NOTIFICATION_TEMPLATE_REGISTRY: Partial<Record<CustomerNotificationKind, TemplateDefinition>> = {
    request_received: { id: 'KA01TP2607130715542944mHt7DCfdl6', name: '맞춤 여행 견적 요청 접수', variables: ['#{고객명}', '#{회사명}', '#{링크}'], linkPurpose: 'customer', sources: ['quote_booking'] },
    reservation_requested: { id: 'KA01TP260713071911685KZAkkwcrS9q', name: '선택 견적 예약 진행 요청 접수', variables: ['#{고객명}', '#{회사명}', '#{링크}'], linkPurpose: 'customer', sources: ['quote_booking'] },
    deposit_requested: { id: 'KA01TP2607130720577712Kt4V9ywVK3', name: '예약금 입금 안내', variables: ['#{고객명}', '#{회사명}', '#{링크}'], linkPurpose: 'customer' },
    change_requested: { id: 'KA01TP260713071753441oFcWkUwDsqw', name: '일정 변경 요청 접수', variables: ['#{고객명}', '#{회사명}', '#{링크}'], linkPurpose: 'customer', sources: ['quote_booking'] },
    travelers_requested: { id: 'KA01TP260713072146949PhEo09o6Hx6', name: '여행자 정보 입력 요청', variables: ['#{고객명}', '#{회사명}', '#{링크}'], linkPurpose: 'travelers' },
    contract_signed: { id: 'KA01TP260713072305355gT1HCnc32cr', name: '계약서 서명 접수', variables: ['#{고객명}', '#{회사명}', '#{링크}'], linkPurpose: 'customer' },
    booking_confirmed: { id: 'KA01TP260713072344844VSbYqd8dAAu', name: '여행 예약 확정', variables: ['#{고객명}', '#{회사명}', '#{링크}'], linkPurpose: 'customer' },
    quote: { id: 'KA01TP260713071649273oEGvOPMTakg', name: '견적서 도착 안내', variables: ['#{고객명}', '#{회사명}', '#{링크}'], linkPurpose: 'customer', envKeys: ['SOLAPI_TEMPLATE_QUOTE_ID', 'SOLAPI_KAKAO_QUOTE_TEMPLATE_ID'] },
    contract: { id: 'KA01TP260818040134973vh8mMoMR2gq', name: '계약서·여행자 정보 요청', variables: ['#{고객명}', '#{회사명}', '#{링크}'], linkPurpose: 'contract', envKeys: ['SOLAPI_TEMPLATE_CONTRACT_ID', 'SOLAPI_KAKAO_CONTRACT_TEMPLATE_ID'] },
    itinerary: { id: 'KA01TP260713072507314ax4oJkW3a5K', name: '확정 일정표 안내', variables: ['#{고객명}', '#{회사명}', '#{링크}'], linkPurpose: 'itinerary', envKeys: ['SOLAPI_TEMPLATE_ITINERARY_ID', 'SOLAPI_KAKAO_ITINERARY_TEMPLATE_ID'] },
    // The old D7 guidebook message is deliberately excluded. This approved body
    // confirms completed signing and must never be sent before a saved signature.
    travel_notice: { id: 'KA01TP260820081146181ADPL9Ew1eIN', name: '여행 준비 안내', variables: ['#{고객명}', '#{출발일}', '#{회사명}', '#{링크}'], linkPurpose: 'guidebook', envKeys: ['SOLAPI_TEMPLATE_TRAVEL_NOTICE_ID'] },
};
const KINDS: CustomerNotificationKind[] = ['request_received', 'quote', 'change_requested', 'reservation_requested', 'deposit_requested', 'travelers_requested', 'contract', 'contract_signed', 'booking_confirmed', 'itinerary', 'travel_notice'];
const DOCUMENT_KINDS = new Set<CustomerNotificationKind>(['quote', 'contract', 'itinerary']);
const text = (value: any) => typeof value === 'string' ? value.trim() : '';
const object = (value: any) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const number = (value: any) => Number.isFinite(Number(value)) ? Number(value) : 0;
const failed = (error: string): DeliveryOutcome => ({ ok: false, state: 'failed', error });
const validEmail = (value: any) => { const v = text(value).toLowerCase(); return v.length <= 254 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i.test(v) ? v : ''; };
const safeReason = (value: unknown) => String(value || '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);

function templateId(env: CustomerNotificationEnv, kind: CustomerNotificationKind) {
    const definition = NOTIFICATION_TEMPLATE_REGISTRY[kind];
    if (!definition) return '';
    const keys = definition.envKeys || [`SOLAPI_TEMPLATE_${kind.toUpperCase()}_ID`];
    const configured = keys.map(key => text(env[key])).find(Boolean);
    if (configured) return configured;
    const profile = text(env.SOLAPI_PF_ID || env.SOLAPI_KAKAO_PF_ID);
    return !profile || profile === APPROVED_NOTIFICATION_PROFILE_ID ? text(definition.id) : '';
}
export function resolveNotificationTemplate(env: CustomerNotificationEnv, kind: CustomerNotificationKind): NotificationTemplate | null {
    const definition = NOTIFICATION_TEMPLATE_REGISTRY[kind], id = templateId(env, kind);
    if (!definition || !id) return null;
    // A configuration copy/paste must not send one event's body for another event.
    if (KINDS.some(other => other !== kind && templateId(env, other) === id)) return null;
    return { id, name: definition.name, variables: definition.variables, linkPurpose: definition.linkPurpose };
}

async function loadCustomer(db: any, input: CustomerNotificationInput) {
    if (input.source === 'product') {
        const row = await db.prepare('SELECT * FROM reservations WHERE id=?').bind(input.bookingId).first();
        if (!row) return null;
        const contract = object(parseDocumentJson(row.contract_data, {}));
        const days = input.kind === 'itinerary' ? (await loadProductDocument(db, row)).days : [];
        return { row, name: text(row.customer_name), phone: String(row.customer_phone || '').replace(/\D/g, ''), email: validEmail(row.customer_email), token: '',
            depart: toTourDateKey(row.start_date), returning: toTourDateKey(row.end_date), productName: text(row.product_name),
            pax: number(row.travelers), total: number(row.total_price), deposit: number(row.deposit_amount), balance: number(row.balance_amount),
            bank: DEPOSIT_ACCOUNT.bank, account: DEPOSIT_ACCOUNT.number, accountHolder: DEPOSIT_ACCOUNT.holder,
            booking: true, paid: row.deposit_status === 'paid', signed: !!productSignatureRecord(contract),
            confirmed: ['confirmed', 'paid', 'completed'].includes(row.status), published: productItineraryPublished(row),
            schedule: hasProductSchedule(days), quote: false, changeRequested: false };
    }
    const native = await db.prepare('SELECT * FROM requests WHERE id=?').bind(input.bookingId).first();
    if (!native) return null;
    const data = parseDocumentJson(native.data, null);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Invalid request record');
    const row = { ...data, id: native.id, status: native.status || data.status, name: native.name ?? data.name, phone: native.phone ?? data.phone, token: native.token ?? data.token };
    const summary = summarizeQuoteBooking(row), ci = object(row.booking?.contractInfo), days = Array.isArray(row.booking?.days) ? row.booking.days : [];
    return { row, name: text(row.name), phone: String(row.phone || '').replace(/\D/g, ''), email: validEmail(native.email ?? data.email), token: text(row.token),
        depart: toTourDateKey(row.depart), returning: toTourDateKey(row.return_), productName: text(ci.productName) || text(row.destination) || text(row.quote?.name),
        pax: summary.totalPeople, total: summary.totalAmount, deposit: summary.deposit, balance: summary.balance,
        bank: text(ci.bankName) || DEPOSIT_ACCOUNT.bank, account: text(ci.accountNumber) || DEPOSIT_ACCOUNT.number, accountHolder: text(ci.accountHolder) || DEPOSIT_ACCOUNT.holder,
        booking: isQuoteBooking(row), paid: summary.depositStatus === 'paid', signed: summary.quoteBooking.signed,
        confirmed: ['confirmed', 'completed'].includes(summary.status), published: summary.quoteBooking.published,
        schedule: days.some((day: any) => text(day?.dest) || text(day?.title) || text(day?.summary) || (Array.isArray(day?.items) && day.items.some((item: any) => text(item)))),
        quote: Object.keys(object(row.quote)).length > 0, changeRequested: Array.isArray(row.changeRequests) && row.changeRequests.length > 0 };
}
type Customer = NonNullable<Awaited<ReturnType<typeof loadCustomer>>>;
type NoticeChannel = 'kakao' | 'email';

/**
 * 안내 경로(2026-12-04): 휴대폰 번호가 있으면 카카오 알림톡, 없고 이메일만 있으면 이메일로 보낸다.
 * 예전에는 알림톡만 있어서 휴대폰 번호 없이 이메일로 견적을 받은 고객에게는 모든 안내가 실패했다(운영에서 10건 연속 실패).
 */
export function customerNoticeChannel(contact: { phone?: string; email?: string }): NoticeChannel | null {
    if (/^0\d{8,10}$/.test(String(contact.phone || ''))) return 'kakao';
    return contact.email ? 'email' : null;
}

function eligibility(input: CustomerNotificationInput, customer: Customer, channel: NoticeChannel): string | null {
    const row = customer.row;
    const allowedSources = NOTIFICATION_TEMPLATE_REGISTRY[input.kind]?.sources;
    if (allowedSources && !allowedSources.includes(input.source)) return '해당 알림 문구는 이 예약 종류에 사용할 수 없습니다.';
    if (/^(cancelled|canceled|deleted|취소|예약취소|삭제)$/i.test(text(row.status)) || row.progress === '예약취소' || row.deletedAt || row.deleted_at) return '취소되거나 삭제된 예약에는 자동 알림을 보내지 않습니다.';
    if (channel === 'kakao' ? !/^0\d{8,10}$/.test(customer.phone) : !customer.email) return '고객 연락처를 확인해 주세요.';
    if (input.source === 'quote_booking' && !customer.token) return '고객 전용 링크가 없습니다.';
    if (input.kind === 'quote' && (input.source !== 'quote_booking' || !customer.quote)) return '저장된 맞춤 견적서가 없습니다.';
    if (input.kind === 'change_requested' && !customer.changeRequested) return '저장된 견적 수정 요청이 없습니다.';
    if (['deposit_requested', 'travelers_requested', 'contract', 'contract_signed', 'booking_confirmed', 'travel_notice'].includes(input.kind) && !customer.booking) return '예약 관리가 시작되지 않았습니다.';
    if (input.kind === 'contract' && !customer.paid) return '예약금 확인 후 계약서 안내를 보낼 수 있습니다.';
    if (input.kind === 'contract_signed' && !customer.signed) return '저장된 고객 서명이 없습니다.';
    if (input.kind === 'booking_confirmed' && !customer.confirmed) return '예약이 아직 확정되지 않았습니다.';
    if (input.kind === 'itinerary' && (!customer.published || !customer.schedule)) return '저장하고 공개한 확정 일정표가 없습니다.';
    if (input.kind === 'travel_notice' && (!customer.signed || !customer.depart)) return '고객 서명과 여행 출발일을 먼저 확인해 주세요.';
    if (input.kind === 'deposit_requested' && !(customer.deposit > 0)) return '저장된 예약금이 없습니다.';
    return null;
}

function customerLink(input: CustomerNotificationInput, customer: Customer, purpose: NotificationTemplate['linkPurpose']) {
    if (purpose === 'guidebook') return GUIDEBOOK_PATH;
    if (input.source === 'quote_booking') return purpose === 'itinerary' ? `${encodeURI('확정일정표.html')}?t=${encodeURIComponent(customer.token)}` : purpose === 'travelers' ? `${encodeURI('여행자정보.html')}?t=${encodeURIComponent(customer.token)}` : customerPath(customer.token);
    const id = encodeURIComponent(input.bookingId);
    return purpose === 'contract' || purpose === 'travelers' ? `documents/contract/${id}` : purpose === 'itinerary' ? `documents/itinerary/${id}` : `mypage/reservations/${id}`;
}

function templateVariables(env: CustomerNotificationEnv, input: CustomerNotificationInput, customer: Customer, template: NotificationTemplate) {
    const won = (value: number) => Math.round(value).toLocaleString('ko-KR');
    const values: Record<string, string> = {
        '#{고객명}': customer.name || '고객', '#{회사명}': text(env.NOTIFY_COMPANY) || '몽골리아 은하수 여행사',
        '#{링크}': customerLink(input, customer, template.linkPurpose), '#{출발일}': customer.depart, '#{도착일}': customer.returning,
        '#{여행명}': customer.productName, '#{상품명}': customer.productName, '#{여행상품명}': customer.productName,
        '#{예약번호}': text(customer.row.reservation_number || customer.row.reservationNumber) || input.bookingId,
        '#{인원}': String(customer.pax), '#{예약금}': won(customer.deposit), '#{예약금액}': won(customer.deposit), '#{총금액}': won(customer.total), '#{잔금}': won(customer.balance),
        '#{은행명}': customer.bank, '#{은행}': customer.bank, '#{계좌번호}': customer.account, '#{예금주}': customer.accountHolder,
    };
    if (template.variables.some(variable => values[variable] === undefined || values[variable] === '')) return null;
    return Object.fromEntries(template.variables.map(variable => [variable, values[variable]]));
}

const escapeHtml = (value: unknown) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const NOTICE_EMAIL_BODY: Record<CustomerNotificationKind, { lines: (customer: Customer) => string[]; button: string }> = {
    request_received: { lines: () => ['맞춤 여행 견적 요청이 접수되었습니다.', '담당자가 일정과 요청 사항을 확인한 뒤 견적서를 준비해 안내해 드리겠습니다.'], button: '내 견적 보기' },
    quote: { lines: () => ['요청하신 맞춤 여행 견적서가 도착했습니다.', '아래 단추를 눌러 일정과 금액을 확인해 주세요.'], button: '견적서 보기' },
    change_requested: { lines: () => ['일정 변경 요청이 접수되었습니다.', '담당자가 확인한 뒤 수정한 견적을 안내해 드리겠습니다.'], button: '내 견적 보기' },
    reservation_requested: { lines: () => ['선택하신 견적으로 예약 진행 요청이 접수되었습니다.', '담당자가 확인한 뒤 예약금 입금 방법을 안내해 드리겠습니다.'], button: '내 견적 보기' },
    deposit_requested: { lines: () => ['예약금 입금을 안내해 드립니다.', '아래 계좌로 입금해 주시면 확인 후 다음 절차를 안내해 드리겠습니다.'], button: '예약 내용 보기' },
    travelers_requested: { lines: () => ['여행 준비를 위해 여행자 정보를 입력해 주세요.', '여행자 이름과 연락처 등은 아래 단추를 눌러 안전하게 입력하실 수 있습니다. 여권번호는 받지 않습니다.'], button: '여행자 정보 입력' },
    contract: { lines: () => ['예약금 입금이 확인되었습니다.', '해외여행 계약서를 확인하시고 서명해 주세요.'], button: '계약서 보기' },
    contract_signed: { lines: () => ['계약서 서명이 접수되었습니다. 감사합니다.', '여행 준비 과정은 아래 단추에서 언제든 확인하실 수 있습니다.'], button: '예약 내용 보기' },
    booking_confirmed: { lines: () => ['여행 예약이 확정되었습니다.', '확정된 예약 내용은 아래 단추에서 확인하실 수 있습니다.'], button: '예약 내용 보기' },
    itinerary: { lines: () => ['확정 일정표가 준비되었습니다.', '집합 시간, 숙소, 일정을 확인해 주세요.'], button: '일정표 보기' },
    travel_notice: { lines: customer => [`${customer.depart} 출발 여행을 앞두고 준비 안내를 드립니다.`, '준비물과 현지 정보를 담은 안내서를 확인해 주세요.'], button: '여행 안내서 보기' },
};

/** 알림톡과 같은 내용·같은 고객 링크를 담은 이메일. 민감정보(여권·서명)는 넣지 않는다. */
export function customerNoticeEmail(env: CustomerNotificationEnv, input: CustomerNotificationInput, customer: Customer) {
    const definition = NOTIFICATION_TEMPLATE_REGISTRY[input.kind];
    if (!definition) return null;
    const company = text(env.NOTIFY_COMPANY) || '몽골리아 은하수 여행사';
    const url = `${BRAND.siteUrl}/${customerLink(input, customer, definition.linkPurpose)}`;
    const body = NOTICE_EMAIL_BODY[input.kind];
    const won = (value: number) => `${Math.round(value).toLocaleString('ko-KR')}원`;
    const deposit = input.kind === 'deposit_requested' ? `<div class="card">${[['예약금', won(customer.deposit)], ['은행', customer.bank], ['계좌번호', customer.account], ['예금주', customer.accountHolder]]
        .filter(([, value]) => value).map(([label, value]) => `<div class="card-row"><span class="label">${escapeHtml(label)}</span><span class="value">${escapeHtml(value)}</span></div>`).join('')}</div>` : '';
    const html = baseLayout(`<div class="header"><h1>${escapeHtml(company)}</h1><p>${escapeHtml(definition.name)}</p></div>
<div class="body"><p class="greeting">${escapeHtml(customer.name || '고객')}님, 안녕하세요.</p>
${body.lines(customer).map(line => `<p>${escapeHtml(line)}</p>`).join('\n')}
${deposit}
<p style="text-align:center"><a class="btn" href="${escapeHtml(url)}">${escapeHtml(body.button)}</a></p>
<p style="font-size:12px;color:#6b8f88">단추가 열리지 않으면 이 주소를 복사해 주세요: ${escapeHtml(url)}</p></div>
<div class="footer">이 메일은 휴대폰 번호가 등록되지 않아 카카오 알림톡 대신 보내 드렸습니다.</div>`);
    return { subject: `[${company}] ${definition.name}`, html };
}

async function sendNoticeEmail(env: CustomerNotificationEnv, to: string, subject: string, html: string) {
    let from: string;
    try { from = resolveMailFrom(env); } catch { return { ok: false, skipped: true, error: '메일 발신 주소(MAIL_FROM) 설정을 확인해 주세요.' }; }
    const res = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject, html }) });
    const receipt = await res.json().catch(() => ({})) as any;
    const id = typeof receipt?.id === 'string' && receipt.id ? receipt.id : undefined;
    // 200인데 접수 번호가 없으면 접수 여부를 알 수 없으므로 '확인 필요'로 남긴다.
    return { ok: res.ok && !!id, httpStatus: res.ok && !id ? 502 : res.status, id, error: res.ok ? '' : safeReason(receipt?.message) || `메일 발송에 실패했습니다(HTTP ${res.status}).` };
}

async function fulfilledNotice(db: any, input: CustomerNotificationInput, revision: string) {
    if (DOCUMENT_KINDS.has(input.kind) && !input.forceManual) return db.prepare("SELECT id,provider_id FROM admin_delivery_attempts WHERE source=? AND booking_id=? AND kind=? AND channel IN ('kakao','email') AND state='accepted' AND document_revision=? ORDER BY created_at DESC LIMIT 1")
        .bind(input.source, input.bookingId, input.kind, revision).first();
    // Automatic signing and an administrator's explicit travel notice share one
    // short cooldown so finishing concurrently cannot notify the customer twice.
    if (input.forceManual || input.kind === 'travel_notice') {
        const accepted = await db.prepare("SELECT id,provider_id FROM admin_delivery_attempts WHERE source=? AND booking_id=? AND kind=? AND channel IN ('kakao','email') AND state='accepted' AND created_at>? ORDER BY created_at DESC LIMIT 1")
            .bind(input.source, input.bookingId, input.kind, new Date(Date.now() - 60_000).toISOString()).first();
        return accepted ? { ...accepted, cooldown: true } : null;
    }
    return null;
}
const fulfilledOutcome = (accepted: { id: string; provider_id?: string; cooldown?: boolean }): DeliveryOutcome => ({ ok: true, state: 'accepted', duplicate: true, id: accepted.id, providerId: accepted.provider_id || undefined,
    ...(accepted.cooldown ? { error: '방금 접수된 알림입니다. 중복 발송하지 않았으며 1분 후 다시 보낼 수 있습니다.' } : {}) });

/** Server-only event dispatcher. Calling sites persist their business action first;
 * this function never changes payment, publication, signatures, or customer data. */
export async function dispatchCustomerNotification(env: CustomerNotificationEnv, input: CustomerNotificationInput): Promise<DeliveryOutcome> {
    if (!input || !['product', 'quote_booking'].includes(input.source) || !text(input.bookingId) || input.bookingId.length > 150 || !KINDS.includes(input.kind) || !text(input.eventKey) || input.eventKey.length > 300 || (input.forceManual !== undefined && typeof input.forceManual !== 'boolean')) return failed('자동 알림 이벤트 정보를 확인해 주세요.');
    let providerStarted = false;
    try {
        const customer = await loadCustomer(env.DB, input);
        if (!customer) return failed('예약이 삭제되었거나 없습니다.');
        const template = resolveNotificationTemplate(env, input.kind);
        const revisions: Record<string, string> = DOCUMENT_KINDS.has(input.kind)
            ? input.source === 'product' ? await productDocumentRevisions(env.DB, customer.row) : await quoteDocumentRevisions(customer.row) : {};
        const revision = revisions[input.kind] || await documentRevision({ kind: input.kind, event: input.eventKey });
        const key = await documentRevision({ source: input.source, bookingId: input.bookingId, kind: input.kind, event: input.eventKey });
        // A manual send of this exact document already fulfils its automatic notice.
        if ((DOCUMENT_KINDS.has(input.kind) || input.forceManual || input.kind === 'travel_notice') && await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='admin_delivery_attempts'").first()) {
            const pending = await env.DB.prepare("SELECT id,state FROM admin_delivery_attempts WHERE source=? AND booking_id=? AND kind=? AND state IN ('sending','unknown') LIMIT 1").bind(input.source, input.bookingId, input.kind).first();
            if (pending) return { ok: false, state: pending.state, duplicate: true, id: pending.id, error: '이전 발송 결과를 확인해야 합니다. 중복 발송을 막기 위해 다시 보내지 않았습니다.' };
            if (input.source === 'quote_booking' && input.kind === 'itinerary' && await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='itinerary_notice_dispatches'").first()) {
                const legacyName = 'itinerary_notice_dispatches';
                const unresolved = await env.DB.prepare(`SELECT state FROM ${legacyName} WHERE request_id=? AND state IN ('sending','unknown') LIMIT 1`).bind(input.bookingId).first();
                if (unresolved) return { ok: false, state: unresolved.state, duplicate: true, error: '이전 일정표 발송 결과를 확인해야 합니다. 중복 발송하지 않았습니다.' };
            }
            const accepted = await fulfilledNotice(env.DB, input, revision);
            if (accepted) return fulfilledOutcome(accepted);
        }
        let fulfilled: { id: string; provider_id?: string; cooldown?: boolean } | undefined, attemptError = '';
        // 같은 이벤트는 경로와 상관없이 한 번만 보낸다(dispatch key가 같다).
        const channel: NoticeChannel = customerNoticeChannel(customer) || 'kakao';
        const delivery = await trackedDelivery(env.DB, { source: input.source, bookingId: input.bookingId, kind: input.kind, channel, key, revision }, async () => {
            // The earlier receipt check may race with a send finishing in another tab.
            if (DOCUMENT_KINDS.has(input.kind) || input.forceManual || input.kind === 'travel_notice') {
                fulfilled = await fulfilledNotice(env.DB, input, revision) || undefined;
                if (fulfilled) return { ok: false, skipped: true };
            }
            // Read again after claiming: a cancellation, token rotation or customer edit
            // occurring during an asynchronous request must not use stale recipients.
            const current = await loadCustomer(env.DB, input);
            if (!current) { attemptError = '예약이 삭제되었거나 없습니다.'; return { ok: false, skipped: true }; }
            const blocked = eligibility(input, current, channel);
            if (channel === 'email') {
                attemptError = blocked || (!env.RESEND_API_KEY ? '메일 발송 설정이 필요합니다.' : '');
                if (attemptError) return { ok: false, skipped: true };
            } else {
                attemptError = blocked || (!template ? '해당 알림의 전용 카카오 템플릿 설정을 확인해 주세요.' : !env.SOLAPI_API_KEY || !env.SOLAPI_API_SECRET ? '카카오 알림톡 발송 설정이 필요합니다.' : '');
                if (attemptError || !template) return { ok: false, skipped: true };
            }
            const variables = channel === 'kakao' && template ? templateVariables(env, input, current, template) : null;
            if (channel === 'kakao' && !variables) { attemptError = '카카오 알림 템플릿에 필요한 고객 정보를 확인해 주세요.'; return { ok: false, skipped: true }; }
            if (DOCUMENT_KINDS.has(input.kind)) {
                const currentVersions: Record<string, string> = input.source === 'product' ? await productDocumentRevisions(env.DB, current.row) : await quoteDocumentRevisions(current.row);
                if (currentVersions[input.kind] !== revision) { attemptError = '문서가 변경되어 이전 버전의 자동 발송을 중지했습니다.'; return { ok: false, skipped: true }; }
            }
            if (channel === 'email') {
                const mail = customerNoticeEmail(env, input, current);
                if (!mail) { attemptError = '이메일 안내 문구를 만들지 못했습니다.'; return { ok: false, skipped: true }; }
                providerStarted = true;
                const sent = await sendNoticeEmail(env, current.email, mail.subject, mail.html);
                if (!sent.ok) attemptError = sent.error || '메일 발송 결과를 확인해야 합니다.';
                return sent;
            }
            if (!template || !variables) return { ok: false, skipped: true };
            providerStarted = true;
            const response = await sendKakaoAlimtalk({ ...env, SOLAPI_PF_ID: env.SOLAPI_PF_ID || env.SOLAPI_KAKAO_PF_ID || APPROVED_NOTIFICATION_PROFILE_ID }, { phone: current.phone, templateId: template.id, variables, disableSms: true });
            const result = kakaoDeliveryResult(response);
            if (!result.ok) attemptError = safeReason(sendFailReason(response));
            return result;
        });
        if (fulfilled) {
            if (delivery.id) await env.DB.prepare('UPDATE admin_delivery_attempts SET error=? WHERE id=?').bind('동일한 고객 안내가 이미 접수되어 중복 발송하지 않았습니다.', delivery.id).run();
            return fulfilledOutcome(fulfilled);
        }
        if (!delivery.ok && attemptError) {
            const error = delivery.state === 'unknown' ? `${delivery.error || '발송 결과를 확인해야 합니다.'} (${attemptError})` : attemptError;
            if (delivery.id) await env.DB.prepare('UPDATE admin_delivery_attempts SET error=? WHERE id=?').bind(error, delivery.id).run();
            return { ...delivery, error };
        }
        return delivery;
    } catch {
        return { ok: false, state: providerStarted ? 'unknown' : 'failed', error: providerStarted
            ? '자동 알림 발송 결과 기록을 확인하지 못했습니다. 이력 확인 전에는 다시 발송하지 마세요.'
            : '자동 알림 발송 이력을 준비하지 못해 발송하지 않았습니다.' };
    }
}
