import type { AdminPerformanceData, PerformanceMonth, PerformanceRecord, PerformanceYear } from '../../src/types/adminPerformance';
import { performancePlace, performanceSlot, validPerformanceRecord } from '../../src/utils/adminPerformance.ts';
import { toTourDateKey } from '../../src/utils/formatDate';
import { seoulDate } from './adminWorkspace';
import { isPersonalCustomerRequest } from './customerAccess';
import { isQuoteBooking, summarizeQuoteBooking } from './quoteBookings';
import { isTestName } from './quoteStatusFeed.mjs';

/**
 * 관리자 대시보드의 실적(상담·예약확정·매출). 지난해 실적은 관리자가 입력한 값을 kv에 두고, 그 뒤는 견적·예약에서 바로 센다.
 * kv의 이 key는 /api/data 허용 목록에 넣지 말 것 — 그 주소는 누구나 읽는다.
 */
export const PERFORMANCE_KEY = 'admin_performance';
/** 관리자 자료만으로 한 해를 셀 수 있는 첫 사업연도. 그 전 해는 입력한 실적만 보여 준다. */
const FIRST_LIVE_YEAR = 2027;
const FIRST_YEAR = 2023;

const text = (v: any) => typeof v === 'string' ? v.trim() : '';
const digits = (v: any) => text(v).replace(/\D/g, '');
const amount = (v: any): number | null => v == null || v === '' || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Number(v);
/** 같은 고객 묶기: 이름에서 ‘(2안)’·‘님’·빈칸을 뗀다. 이름이 없는 견적은 건마다 따로 센다. */
const customerKey = (name: string, id: string) => {
    const key = name.normalize('NFC').replace(/\([^)]*\)/g, '').replace(/\s+|님$/g, '').toLowerCase();
    return !key || key === '여행고객' ? `#${id}` : key;
};
const emptyMonths = (): PerformanceMonth[] => Array.from({ length: 12 }, () => ({ inquiries: 0, bookings: 0, people: 0, sales: 0 }));

async function readRecords(DB: any): Promise<{ records: Record<string, PerformanceRecord>; version: string }> {
    let row: any = null;
    try { row = await DB.prepare('SELECT v, updated_at FROM kv WHERE k = ?').bind(PERFORMANCE_KEY).first(); }
    catch (error) { if (!/no such table/i.test(String(error))) throw error; }
    if (!row?.v) return { records: {}, version: '' };
    const parsed = JSON.parse(row.v);
    return { records: Object.fromEntries(Object.entries(parsed).filter(([year, value]) => /^\d{4}$/.test(year) && validPerformanceRecord(value))) as any, version: text(row.updated_at) };
}

export async function readAdminPerformance(DB: any, now = new Date()): Promise<AdminPerformanceData> {
    const [requests, reservations, { records, version }] = await Promise.all([
        DB.prepare('SELECT id, received_at, name, phone, status, data FROM requests ORDER BY received_at').all(),
        DB.prepare('SELECT id, customer_name, customer_phone, status, total_price, travelers, start_date, created_at, deposit_status FROM reservations').all(),
        readRecords(DB),
    ]);
    const today = seoulDate(now.toISOString());
    const current = performanceSlot(today)!;

    // 시험 이름과 같은 연락처를 쓴 견적·예약도 시험으로 본다. 010-0000-0000처럼 임시로 적은 번호는 근거로 쓰지 않는다.
    const people = [...requests.results.map((r: any) => [r.name, r.phone]), ...reservations.results.map((r: any) => [r.customer_name, r.customer_phone])];
    const testPhones = new Set(people.filter(([name]) => isTestName(name)).map(([, phone]) => digits(phone)).filter(p => p.length >= 9 && !/0{7}$/.test(p)));
    const isTest = (name: any, phone: any) => isTestName(name) || testPhones.has(digits(phone));

    const live = new Map<number, { months: PerformanceMonth[]; people: number }>();
    const yearOf = (year: number) => {
        if (!live.has(year)) live.set(year, { months: emptyMonths(), people: 0 });
        return live.get(year)!;
    };
    const addBooking = (date: string, depart: string, total: number | null, count: number) => {
        const at = performancePlace(date, depart);
        if (!at) return;
        const year = yearOf(at.year), month = year.months[at.month];
        month.bookings! += 1;
        month.sales = month.sales === null || total === null ? null : month.sales + total;
        // 인원을 모르는 확정 예약이 있는 달은 적게 적지 않고 비운다.
        month.people = month.people === null || count <= 0 ? null : month.people + count;
        year.people += count;
    };

    let skipped = 0;
    const seen = new Set<string>(), booked = new Set<string>(), waiting = new Set<string>();
    for (const row of requests.results) {
        let data: any;
        try { data = JSON.parse(row.data || '{}'); if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(); }
        catch { skipped++; continue; }
        const rec = { ...data, id: row.id, name: row.name ?? data.name, phone: row.phone ?? data.phone, status: row.status || data.status, receivedAt: row.received_at || data.receivedAt };
        // 코스 공유 견적은 고객 이름을 적었거나 예약이 된 것만 고객 상담이다(이름이 ‘여행 고객’이거나 ‘… 3박 4일’ 같은 상품명이면 뺀다).
        // 관리자 계정에 연결된 견적은 뺀다는 규칙을 두지 말 것 — 대신 접수하거나 링크를 열어 본 실제 고객도 연결돼 있다.
        const shared = rec.source === 'course-share' && !isQuoteBooking(rec) && (!isPersonalCustomerRequest(rec.source, rec.name) || /\d\s*박/.test(text(rec.name)));
        if (shared || isTest(rec.name, rec.phone)) continue;
        const depart = toTourDateKey(rec.depart || rec.booking?.flight?.inDate);
        const at = performancePlace(seoulDate(rec.receivedAt), depart);
        if (!at) continue;
        const key = `${at.year}:${customerKey(text(rec.name), String(row.id))}`;
        if (!seen.has(key)) { seen.add(key); yearOf(at.year).months[at.month].inquiries! += 1; }

        const booking = isQuoteBooking(rec) ? summarizeQuoteBooking(rec) : null;
        const paid = booking?.depositStatus === 'paid';
        if (paid && booking!.status !== 'cancelled') { booked.add(key); addBooking(seoulDate(booking!.createdAt), depart, booking!.totalAmount, booking!.totalPeople); }
        const sent = !!booking || rec.decision?.status === 'accepted' || !!text(rec.notify?.quoteSentAt)
            || (Array.isArray(rec.activities) && rec.activities.some((a: any) => text(a?.type).startsWith('quote_notification_')));
        const closed = ['취소', '예약취소', 'cancelled', '완료', '보류'].includes(rec.status) || rec.progress === '예약취소' || (!!depart && depart < today);
        if (!paid && sent && !closed && at.year >= current.year) waiting.add(key);
    }
    for (const r of reservations.results) {
        if (isTest(r.customer_name, r.customer_phone) || r.status === 'cancelled') continue;
        const depart = toTourDateKey(r.start_date), date = seoulDate(r.created_at);
        if (r.deposit_status === 'paid') addBooking(date, depart, amount(r.total_price), Number(r.travelers) || 0);
        else if (!['completed', 'on_hold'].includes(r.status) && (!depart || depart >= today) && (performancePlace(date, depart)?.year ?? 0) >= current.year) waiting.add(`product:${r.id}`);
    }

    const years: PerformanceYear[] = [];
    for (let year = FIRST_YEAR; year <= current.year; year++) {
        const saved = records[year];
        if (saved?.bookings.some(v => v !== null) || (saved && year < FIRST_LIVE_YEAR)) {
            years.push({ year, people: saved.people, source: 'stored', months: saved.inquiries.map((inquiries, i) => ({ inquiries, bookings: saved.bookings[i], people: saved.travelers?.[i] ?? null, sales: saved.sales[i] })) });
        } else if (year >= FIRST_LIVE_YEAR) {
            const { months, people: total } = yearOf(year);
            years.push({ year, people: total, source: 'live', months: months.map((m, i) => year === current.year && i > current.month
                ? { inquiries: null, bookings: null, people: null, sales: null } : { ...m, inquiries: m.inquiries! + (saved?.inquiries[i] ?? 0) }) });
        } else years.push({ year, people: null, source: 'none', months: Array.from({ length: 12 }, () => ({ inquiries: null, bookings: null, people: null, sales: null })) });
    }
    return { today, currentYear: current.year, years, pending: [...waiting].filter(key => !booked.has(key)).length, records, version, skipped };
}

/** 한 해의 실적을 저장한다. 다른 화면이 먼저 저장했으면 false. */
export async function saveAdminPerformance(DB: any, year: number, record: PerformanceRecord, version: string, now = new Date()): Promise<boolean> {
    await DB.prepare('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT, updated_at TEXT)').run();
    const current = await readRecords(DB);
    if (current.version !== version) return false;
    const { people, inquiries, bookings, travelers, sales, none } = record;
    const value = JSON.stringify({ ...current.records, [year]: { people, inquiries, bookings, travelers, sales, ...(none?.length ? { none } : {}) } });
    const result = await DB.prepare(`INSERT INTO kv (k, v, updated_at) VALUES (?, ?, ?)
        ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at WHERE kv.updated_at = ?`)
        .bind(PERFORMANCE_KEY, value, now.toISOString(), version).run();
    return !!result.meta?.changes;
}
