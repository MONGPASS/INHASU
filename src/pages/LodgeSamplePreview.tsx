import { UserProvider } from '../contexts/UserContext';
import { AdminAccommodationOps } from './AdminAccommodationOps';

/** 임시 확인용(운영에 넣지 않는다): 예시 예약만 쓰고 서버를 부르지 않는다. */
const start = new Date(); start.setDate(start.getDate() + 20);
const key = (offset: number) => { const d = new Date(start); d.setDate(d.getDate() + offset); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const item = (id: string, name: string, days: Array<[string, string]>, extra: object = {}, accommodations: unknown[] = []) => ({
    key: `quote_booking:${id}`, source: 'quote_booking', id, version: 'v1', type: 'quote_booking', customerName: name, leadName: name, productName: '예시 투어',
    startDate: key(0), endDate: key(days.length), status: 'confirmed', depositStatus: 'paid', travelers: 4, reservationNumber: `예시-${id}`, createdAt: key(-30),
    packagePlan: null, contractPackageType: '', accommodationsInitialized: !!accommodations.length,
    schedule: { source: 'booking', warnings: [], days: days.map(([title, stay], i) => ({ day: i + 1, date: key(i), title, region: '', summary: '', ...(stay ? { stay: { name: stay } } : {}) })).concat([{ day: days.length + 1, date: key(days.length), title: '공항', region: '', summary: '' }]) },
    contractData: { region: '예시', travelers: [] }, assignment: { guide: {}, vehicle: { type: '', phone: '' }, accommodations }, ...extra,
});
const items = [
    item('1', '예시 고객 A (패키지 미정)', [['울란바타르', '3성급/4성급 호텔'], ['에르데네트', '호텔'], ['홉스굴', '일반/고급게르'], ['홉스굴', '일반/고급게르'], ['쳉헤르', '일반게르'], ['테를지', '일반/고급게르']]),
    item('2', '예시 고객 B (풀패키지)', [['바가가즈린촐로', ''], ['차강소브라가', ''], ['욜린암', ''], ['홍고린엘스', ''], ['울란바타르', '']], { contractPackageType: 'full' },
        [{ day: 1, date: key(0), accommodation: {} }, { day: 2, date: key(1), accommodation: { id: 'resource-lodge:예시 고비 캠프', name: '예시 고비 캠프', type: '일반 게르' } }, { day: 3, date: key(2), accommodation: { type: '디럭스 게르' } }, { day: 4, date: key(3), accommodation: {} }, { day: 5, date: key(4), accommodation: {} }]),
    item('3', '예시 고객 C (실속)', [['울란바타르', '호텔'], ['테를지', '일반/고급게르']], { contractPackageType: 'value' }),
    item('4', '예시 고객 D', [['울란바타르', '호텔'], ['고비', '게르'], ['고비', '게르']]),
    item('5', '예시 고객 E', [['홉스굴', '게르'], ['홉스굴', '게르']]),
];
const data: Record<string, object> = {
    '/api/data/lodges': { ok: true, data: { '예시 고비 캠프': { grade: '일반 게르', region: '차강소브라가' }, '예시 테를지 리조트': { grade: '고급 게르', region: '테를지' }, '예시 시내 호텔': { grade: '4성급호텔', region: '울란바타르' } } },
    '/api/data/guides': { ok: true, data: {} }, '/api/data/vehicles': { ok: true, data: {} },
    '/api/auth/me': { user: { id: 'sample', name: '예시 관리자', role: 'admin' } }, '/api/auth/quote-desk': { token: 'sample', userId: 'sample' },
};
const real = window.fetch.bind(window);
window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
    if (!url.pathname.startsWith('/api/')) return real(input, init);
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    if (url.pathname === '/api/admin/assignments') return json({ items, warnings: [], availability: { product: true, quote_booking: true } });
    const match = /^\/api\/admin\/assignments\/quote_booking\/(.+)$/.exec(url.pathname);
    if (match) {
        const row = items.find(i => i.id === match[1])!, { assignment } = JSON.parse(String(init?.body));
        if ('contractPackageType' in assignment) row.contractPackageType = assignment.contractPackageType; else { row.assignment = assignment; row.accommodationsInitialized = true; }
        (window as unknown as { lastSaved: unknown }).lastSaved = assignment;
        return json({ item: row });
    }
    return data[url.pathname] ? json(data[url.pathname]) : json({ error: '예시 화면' }, 404);
};
export default function LodgeSamplePreview() { return <UserProvider><AdminAccommodationOps /></UserProvider>; }
