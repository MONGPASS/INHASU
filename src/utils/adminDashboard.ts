import type { AdminWorkBooking, AdminWorkInquiry, AdminWorkspaceData, AdminWorkTask } from '../types/adminWorkspace';

const numbers = new Intl.NumberFormat('ko-KR');
/** Null means unavailable, not zero; amounts are already team totals in won. */
export const dashboardNumber = (value: number | null | undefined): string =>
    typeof value === 'number' && Number.isFinite(value) ? numbers.format(value) : '—';

export function dashboardDate(value: string): string {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return '';
    const date = new Date(`${value}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return '';
    return `${Number(match[2])}월 ${Number(match[3])}일 (${['일', '월', '화', '수', '목', '금', '토'][date.getUTCDay()]})`;
}

/** Dates are normalized calendar keys by the server, never browser-local dates. */
export function dashboardPeriod(start: string, end: string): string {
    const short = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && dashboardDate(value) ? value.replaceAll('-', '.') : '';
    const from = short(start), to = short(end);
    if (from && to) return from === to ? from : `${from} ~ ${to}`;
    return from || to || '일정 미정';
}

const kstTime = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
});
/** SQLite creation timestamps without an offset are UTC, like its datetime('now'). */
export function dashboardTimestamp(value: string): string {
    if (!value) return '접수일 미정';
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return dashboardDate(value) || '접수일 미정';
    const timestamp = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(value) ? `${value.replace(' ', 'T')}Z` : value;
    const date = new Date(timestamp);
    return Number.isFinite(date.getTime()) ? kstTime.format(date) : '접수일 미정';
}

export function dashboardAvailability(data: AdminWorkspaceData | null) {
    return {
        bookings: !!data && data.availability.reservations && data.availability.requests,
        inquiries: !!data && data.availability.quotes && data.availability.requests,
        tasks: !!data && data.availability.reservations && data.availability.requests && data.availability.quotes,
    };
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const kstDateParts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
/** Same rule as the workspace server: offset-less SQLite timestamps are UTC, date-only values keep their day. */
export function dashboardSeoulDate(value: string): string {
    const raw = (value || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    const iso = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(raw) ? `${raw.replace(' ', 'T')}Z` : raw;
    const date = new Date(iso);
    if (!raw || !Number.isFinite(date.getTime())) return '';
    const parts = kstDateParts.formatToParts(date);
    const part = (type: string) => parts.find(p => p.type === type)?.value || '';
    return `${part('year')}-${part('month')}-${part('day')}`;
}
const dayMs = 86400000;
const isDateKey = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);
const keyTime = (key: string) => Date.parse(`${key}T00:00:00Z`);
export const dashboardAddDays = (key: string, days: number): string => new Date(keyTime(key) + days * dayMs).toISOString().slice(0, 10);
/** Whole calendar days from `from` to `to`; null when either key is missing. */
export const dashboardDayDiff = (from: string, to: string): number | null =>
    isDateKey(from) && isDateKey(to) ? Math.round((keyTime(to) - keyTime(from)) / dayMs) : null;

export const dashboardWon = (value: number | null | undefined): string =>
    typeof value === 'number' && Number.isFinite(value) ? `₩${numbers.format(Math.round(value))}` : '—';

/** "26.09.12 – 09.15" and "3박 4일", the compact form of the dashboard rows. */
export function dashboardShortRange(start: string, end: string): { range: string; nights: string } {
    const valid = (value: string) => isDateKey(value) && !!dashboardDate(value);
    if (!valid(start)) return { range: valid(end) ? end.slice(2).replaceAll('-', '.') : '일정 미정', nights: '' };
    const from = start.slice(2).replaceAll('-', '.');
    if (!valid(end)) return { range: from, nights: '' };
    if (end === start) return { range: from, nights: '당일' };
    const to = end.slice(0, 4) === start.slice(0, 4) ? end.slice(5).replace('-', '.') : end.slice(2).replaceAll('-', '.');
    const nights = dashboardDayDiff(start, end) ?? 0;
    return { range: `${from} – ${to}`, nights: nights > 0 ? `${nights}박 ${nights + 1}일` : '' };
}

export const dashboardPhone = (value: string): string => {
    const digits = (value || '').replace(/\D/g, '');
    return digits.length === 11 ? digits.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3') : value || '';
};

export type DashboardBookingGroup = 'confirmed' | 'waiting' | 'other';
/** Confirmed is the server's sales rule (confirmed·paid·completed); cancelled stays out of both groups. */
export const dashboardBookingGroup = (status: string): DashboardBookingGroup =>
    ['confirmed', 'paid', 'completed'].includes(status) ? 'confirmed'
        : ['pending', 'pending_payment', 'reservation_requested', 'on_hold'].includes(status) ? 'waiting' : 'other';

export const REVENUE_PERIODS = ['전체 기간', '이번 달', '지난 30일', '최근 3개월', '올해'] as const;
export type RevenuePeriod = typeof REVENUE_PERIODS[number];
/**
 * 전체 기간 is the server total as received. Shorter periods sum the same confirmed bookings by their
 * Korean-time reception date, and stay unavailable when any amount in that period is unknown.
 */
export function dashboardRevenue(data: AdminWorkspaceData | null, period: RevenuePeriod): { value: number | null; range: string } {
    if (!data || !isDateKey(data.today)) return { value: null, range: '' };
    const today = data.today, short = (key: string) => key.slice(5).replace('-', '.');
    if (period === '전체 기간') return { value: data.metrics.confirmedSales, range: '전체' };
    const from = period === '이번 달' ? `${today.slice(0, 8)}01` : period === '지난 30일' ? dashboardAddDays(today, -30)
        : period === '최근 3개월' ? dashboardAddDays(today, -92) : `${today.slice(0, 4)}-01-01`;
    const range = period === '올해' ? `${today.slice(0, 4)}.01.01 –` : `${short(from)} – ${short(today)}`;
    if (!dashboardAvailability(data).bookings) return { value: null, range };
    const sold = data.bookings.filter(b => {
        const key = dashboardSeoulDate(b.createdAt);
        return dashboardBookingGroup(b.status) === 'confirmed' && !!key && key >= from && key <= today;
    });
    if (sold.some(b => b.totalAmount === null)) return { value: null, range };
    return { value: sold.reduce((total, b) => total + (b.totalAmount ?? 0), 0), range };
}

/** New bookings per Korean-time reception day for the 7 days ending today, oldest first. */
export function dashboardDailyNew(data: AdminWorkspaceData | null): { key: string; label: string; count: number; today: boolean }[] {
    if (!data || !isDateKey(data.today)) return [];
    const counts = new Map<string, number>();
    data.bookings.forEach(b => { const key = dashboardSeoulDate(b.createdAt); if (key) counts.set(key, (counts.get(key) || 0) + 1); });
    return Array.from({ length: 7 }, (_, index) => {
        const key = dashboardAddDays(data.today, index - 6);
        return { key, label: `${key.slice(5).replace('-', '.')} (${WEEKDAYS[new Date(keyTime(key)).getUTCDay()]})`, count: counts.get(key) || 0, today: index === 6 };
    });
}

/** This month's inquiries by Korean-time reception, and how many no longer wait for a reply. */
export function dashboardAnswerRate(data: AdminWorkspaceData | null): { month: number; received: number; answered: number } | null {
    if (!data || !isDateKey(data.today) || !dashboardAvailability(data).inquiries) return null;
    const month = data.today.slice(0, 7);
    const list = data.inquiries.filter(inquiry => dashboardSeoulDate(inquiry.createdAt).startsWith(month));
    return { month: Number(data.today.slice(5, 7)), received: list.length, answered: list.filter(inquiry => !inquiry.pending).length };
}

export type DashboardTaskKind = Exclude<AdminWorkTask['kind'], 'quote'>;
export interface DashboardTaskCard { task: AdminWorkTask; name: string; product: string; start: string; end: string; dday: number | null }
/**
 * Booking tasks grouped by kind, nearest departure first. A task joins back to its booking through
 * the server key (`kind:bookingKey`); the task's own text is used when that booking is not loaded.
 */
export function dashboardTaskCards(data: AdminWorkspaceData | null): Record<DashboardTaskKind, DashboardTaskCard[]> {
    const groups: Record<DashboardTaskKind, DashboardTaskCard[]> = { assignment: [], deposit_report: [], contract: [] };
    if (!data) return groups;
    const byKey = new Map(data.bookings.map(b => [b.key, b]));
    data.tasks.forEach(task => {
        if (task.kind === 'quote') return;
        const booking = byKey.get(task.key.slice(task.kind.length + 1));
        groups[task.kind].push({ task, name: booking?.customerName || task.description.split(' · ')[0] || '이름 미정',
            product: booking?.productName || '', start: booking?.startDate || '', end: booking?.endDate || '',
            dday: booking ? dashboardDayDiff(data.today, booking.startDate) : null });
    });
    const order = (card: DashboardTaskCard) => card.dday ?? Number.MAX_SAFE_INTEGER;
    (Object.keys(groups) as DashboardTaskKind[]).forEach(kind => groups[kind].sort((a, b) => order(a) - order(b)));
    return groups;
}

/** "11.27 – 11.28": the work-queue period. The year is kept only when it is not this year. */
export function dashboardMonthRange(start: string, end: string, today: string): string {
    const valid = (value: string) => isDateKey(value) && !!dashboardDate(value);
    const short = (value: string) => value.slice(0, 4) === today.slice(0, 4) ? value.slice(5).replace('-', '.') : value.slice(2).replaceAll('-', '.');
    if (!valid(start)) return valid(end) ? short(end) : '일정 미정';
    if (!valid(end) || end === start) return short(start);
    return `${short(start)} – ${end.slice(0, 4) === start.slice(0, 4) ? end.slice(5).replace('-', '.') : end.slice(2).replaceAll('-', '.')}`;
}

export interface DashboardDeparture {
    key: string; bookingKey: string; href: string; name: string; product: string; start: string; dday: number;
    /** "10.16 출발" */
    date: string; step: string; percent: number;
    /** 끝난 단계와 바로 다음 단계 이름, 출발까지 남은 단계 */
    done: string; nextStep: string; left: string[];
    next: 'deposit' | 'contract' | 'confirm' | 'depart';
}
/**
 * 다가오는 투어: the next departures (today included, cancelled left out) and how far each booking has come —
 * 예약 접수 → 예약금 확인 → 계약 서명 → 예약 확정 → 출발, one fifth per step, from the booking's own flags.
 */
export function dashboardDepartures(data: AdminWorkspaceData | null, limit = 3): DashboardDeparture[] {
    if (!data || !isDateKey(data.today)) return [];
    const labels = { deposit: '예약금 확인', contract: '계약 서명', confirm: '예약 확정', depart: '출발' } as const;
    const steps = ['deposit', 'contract', 'confirm', 'depart'] as const;
    return data.bookings
        .filter(b => dashboardBookingGroup(b.status) !== 'other' && isDateKey(b.startDate) && b.startDate >= data.today)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .slice(0, limit)
        .map(b => {
            const flags = [b.depositPaid, b.contractSigned, dashboardBookingGroup(b.status) === 'confirmed'];
            const open = flags.indexOf(false), at = open < 0 ? 3 : open;
            const done = `${at === 0 ? '예약 접수' : labels[steps[at - 1]]} 완료`;
            const left = steps.filter((_, i) => !flags[i]).map(step => `${labels[step]} 대기`);
            return { key: `departure:${b.key}`, bookingKey: b.key, href: b.href, name: b.customerName || '이름 미정', product: b.productName || '상품 미정',
                start: b.startDate, dday: dashboardDayDiff(data.today, b.startDate) ?? 0, date: `${dashboardMonthRange(b.startDate, b.startDate, data.today)} 출발`,
                step: `${done} → ${labels[steps[at]]} 대기`, percent: (1 + flags.filter(Boolean).length) * 20, done, nextStep: `${labels[steps[at]]} 대기`, left, next: steps[at] };
        });
}

/* ── 할 일 · 업무 알림 ── */
/** 오래 기다린 문의로 보는 날 수, 곧 출발하는 투어로 보는 날 수 */
export const LATE_DAYS = 7;
export type DashboardTone = 'mint' | 'gray' | 'amber' | 'red';
export type TodoGroup = 'soon' | 'deposit' | 'overdue' | 'late';
export type TodoTab = 'urgent' | 'trips' | 'bookings' | 'inquiries' | 'contracts';
export interface TodoRow {
    key: string; href: string; name: string; note: string; tone: DashboardTone;
    /** 왼쪽 칸 두 줄: 'D-3' / '출발' */
    top: string; bottom: string; action: string;
    tag?: string; percent?: number; amount?: number | null; group?: TodoGroup;
}
export const TODO_GROUPS: Record<TodoGroup, { title: string; tone: DashboardTone }> = {
    soon: { title: `${LATE_DAYS}일 안에 출발하는 투어`, tone: 'mint' },
    deposit: { title: '입금 신고가 들어온 예약', tone: 'red' },
    overdue: { title: '출발일이 지났는데 입금 전인 예약', tone: 'red' },
    late: { title: `${LATE_DAYS}일 넘게 답하지 않은 문의`, tone: 'amber' },
};
const shortDate = (key: string) => isDateKey(key) ? `${Number(key.slice(5, 7))}/${Number(key.slice(8))}` : '';
const joined = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' · ');
const waitingDays = (inquiry: AdminWorkInquiry, today: string) => dashboardDayDiff(dashboardSeoulDate(inquiry.createdAt), today);

function departChip(start: string, today: string): Pick<TodoRow, 'top' | 'bottom'> {
    const days = dashboardDayDiff(today, start);
    if (days === null) return { top: '미정', bottom: '출발' };
    return days === 0 ? { top: '오늘', bottom: '출발' } : days > 0 ? { top: `D-${days}`, bottom: '출발' } : { top: `${-days}일`, bottom: '지남' };
}
/** 답을 기다리는 문의 한 줄. 접수일을 모르면 날 수를 지어내지 않고 ‘신규 문의’로 적는다. */
function inquiryRow(inquiry: AdminWorkInquiry, today: string): TodoRow {
    const days = waitingDays(inquiry, today);
    return { key: inquiry.key, href: inquiry.href, name: inquiry.name || '이름 미정', action: '답변하기',
        note: joined(inquiry.type === 'quote_request' ? '맞춤 견적' : '기존 견적', inquiry.destination || '희망 여행 미정', days !== null && `${shortDate(dashboardSeoulDate(inquiry.createdAt))} 접수`),
        tone: days !== null && days >= LATE_DAYS ? 'amber' : 'gray', top: days === null ? '신규' : days <= 0 ? '오늘' : `${days}일`, bottom: days === null ? '문의' : days <= 0 ? '접수' : '대기' };
}
const oldestFirst = (today: string) => (a: AdminWorkInquiry, b: AdminWorkInquiry) => (waitingDays(b, today) ?? -1) - (waitingDays(a, today) ?? -1);

/** 할 일 카드의 다섯 탭. 받은 자료만으로 만들고, 급한 일은 출발 → 입금 → 오래 기다린 문의 순서다. */
export function dashboardTodo(data: AdminWorkspaceData | null): Record<TodoTab, TodoRow[]> {
    const lists: Record<TodoTab, TodoRow[]> = { urgent: [], trips: [], bookings: [], inquiries: [], contracts: [] };
    if (!data) return lists;
    const today = data.today, byKey = new Map(data.bookings.map(b => [b.key, b]));
    const taskKeys = (kind: AdminWorkTask['kind']) => new Set(data.tasks.filter(t => t.kind === kind).map(t => t.key.slice(kind.length + 1)));
    const unassigned = taskKeys('assignment'), reported = taskKeys('deposit_report');
    lists.trips = dashboardDepartures(data, Infinity).map(d => ({ key: d.key, href: d.href, name: d.name, action: '일정 보기', percent: d.percent,
        note: joined(d.product, d.step, `${shortDate(d.start)} 출발`, unassigned.has(d.bookingKey) && '가이드·차량·숙소 배정 확인'),
        tone: d.dday === 0 ? 'mint' : 'gray', ...departChip(d.start, today) }));
    const bookingRow = (b: AdminWorkBooking): TodoRow => {
        const waiting = dashboardBookingGroup(b.status) === 'waiting', late = waiting && isDateKey(b.startDate) && b.startDate < today;
        return { key: b.key, href: b.href, name: b.customerName || '이름 미정', amount: b.totalAmount, action: waiting && !b.depositPaid ? '입금 확인' : '예약 보기',
            tag: late ? '출발일 지남' : b.statusLabel || b.status || '상태 미정',
            note: joined(b.type === 'quote_booking' ? '견적 예약' : '상품 예약', b.productName || '상품 미정', isDateKey(b.startDate) ? `${shortDate(b.startDate)} 출발` : '출발일 미정', late && b.statusLabel),
            tone: late ? 'red' : waiting ? 'amber' : dashboardBookingGroup(b.status) === 'confirmed' ? 'mint' : 'gray', ...departChip(b.startDate, today) };
    };
    lists.bookings = data.bookings.slice(0, 5).map(bookingRow);
    const pending = data.inquiries.filter(i => i.pending).sort(oldestFirst(today));
    lists.inquiries = pending.map(i => inquiryRow(i, today));
    lists.contracts = data.tasks.filter(t => t.kind === 'contract').map(t => {
        const b = byKey.get(t.key.slice('contract:'.length));
        return { key: t.key, href: t.href, name: b?.customerName || t.description.split(' · ')[0] || '이름 미정', note: joined('계약 동의 확인', b?.productName),
            tone: 'amber' as const, top: '동의', bottom: '확인', action: '계약 확인' };
    });
    const soon = new Set(dashboardDepartures(data, Infinity).filter(d => d.dday <= LATE_DAYS).map(d => d.key));
    const overdue = data.bookings.filter(b => dashboardBookingGroup(b.status) === 'waiting' && b.status !== 'on_hold' && !b.depositPaid && !reported.has(b.key) && isDateKey(b.startDate) && b.startDate < today);
    lists.urgent = [
        ...lists.trips.filter(row => soon.has(row.key)).map(row => ({ ...row, group: 'soon' as const })),
        ...data.bookings.filter(b => reported.has(b.key)).map(b => ({ ...bookingRow(b), action: '입금 확인', group: 'deposit' as const })),
        ...overdue.map(b => ({ ...bookingRow(b), group: 'overdue' as const })),
        ...pending.filter(i => (waitingDays(i, today) ?? 0) >= LATE_DAYS).map(i => ({ ...inquiryRow(i, today), group: 'late' as const })),
    ];
    return lists;
}

export type AlertGroup = 'deposit' | 'assignment' | 'late' | 'fresh' | 'contract';
export type AlertTab = 'all' | 'quote' | 'contract' | 'deposit_report' | 'assignment';
export interface AlertRow { key: string; href: string; kind: AdminWorkTask['kind']; group: AlertGroup; name: string; note: string; top: string; bottom: string }
export const ALERT_GROUPS: Record<AlertGroup, { title: string; tone: DashboardTone }> = {
    deposit: { title: '확인할 입금 신고', tone: 'red' }, assignment: { title: '출발 전에 배정할 투어', tone: 'red' },
    late: { title: `${LATE_DAYS}일 넘게 답하지 않은 문의`, tone: 'amber' }, fresh: { title: '새로 들어온 문의', tone: 'gray' }, contract: { title: '확인할 계약 동의', tone: 'mint' },
};
const ALERT_ORDER: AlertGroup[] = ['deposit', 'assignment', 'late', 'fresh', 'contract'];
/** 업무 알림: 서버가 준 할 일(tasks)을 하나도 빼지 않고 급한 묶음부터 늘어놓는다. */
export function workAlerts(data: AdminWorkspaceData | null): AlertRow[] {
    if (!data) return [];
    const bookings = new Map(data.bookings.map(b => [b.key, b])), inquiries = new Map(data.inquiries.map(i => [i.key, i]));
    const rows = data.tasks.map((task): AlertRow & { days: number } => {
        const id = task.key.slice(task.kind.length + 1), [name, ...rest] = task.description.split(' · ');
        const base = { key: task.key, href: task.href, kind: task.kind };
        if (task.kind === 'quote') {
            const inquiry = inquiries.get(id), days = inquiry ? waitingDays(inquiry, data.today) : null;
            const row = inquiry ? inquiryRow(inquiry, data.today) : null;
            return { ...base, days: days ?? -1, group: days !== null && days >= LATE_DAYS ? 'late' : 'fresh', name: row?.name || name || '이름 미정',
                note: inquiry ? joined(inquiry.destination || '희망 여행 미정', days !== null && `${shortDate(dashboardSeoulDate(inquiry.createdAt))} 접수`) : rest.join(' · '), top: row?.top ?? '신규', bottom: row?.bottom ?? '문의' };
        }
        const b = bookings.get(id), start = b?.startDate || '';
        const common = { ...base, days: -(dashboardDayDiff(data.today, start) ?? 9999), name: b?.customerName || name || '이름 미정', note: b?.productName || rest.join(' · ') };
        if (task.kind === 'contract') return { ...common, group: 'contract', top: '동의', bottom: '확인' };
        if (task.kind === 'assignment') return { ...common, group: 'assignment', note: joined(common.note, '가이드·차량·숙소'), ...departChip(start, data.today) };
        return { ...common, group: 'deposit', top: '입금', bottom: '신고' };
    });
    return rows.sort((a, b) => ALERT_ORDER.indexOf(a.group) - ALERT_ORDER.indexOf(b.group) || b.days - a.days).map(({ days: _days, ...row }) => row);
}
