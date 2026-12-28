import { useMemo, useState } from 'react';
import '../styles/adminShell';
import { QuoteBookingEditor } from '../components/admin/QuoteBookingEditorPanel';
import { AdminButton, AdminCard } from '../components/admin/ui';

// 임시 예시 화면: 꾸며 낸 예약만 이 브라우저에 두고 서버를 부르지 않는다.
const KEY = 'traveler_sample_record';
const ID = 'sample-traveler';
const seed = () => ({
    id: ID, name: '홍예시', token: 'sample', status: '예약확정', destination: '중앙몽골', depart: '2027-05-10', return_: '2027-05-13', adult: 3, child: 0, infant: 0,
    decision: { status: 'accepted' }, quote: { customer: '홍예시', pax: 3, days: [], price: {} },
    booking: {
        days: [], contractInfo: { depositStatus: '입금완료', depositAmount: 100000 }, contract: { signedAt: '2026-12-01T00:00:00Z', signerName: '홍예시' },
        travelers: [
            { type: '성인', nameKo: '홍예시', passportName: 'HONG YESI', birth: '1990-01-01', phone: '01000000000', gender: '여', passportNo: 'M00000001' },
            { type: '성인', nameKo: '김견본', passportName: 'KIM GYEONBON', birth: '1991-02-02', phone: '01000000000', gender: '남', passportNo: 'M00000002' },
        ],
        travelerSubmission: { status: 'submitted', submittedAt: '2026-12-02T00:00:00Z', expectedCount: 2, submittedCount: 2 },
    },
});
type Rec = ReturnType<typeof seed> & Record<string, any>;
const load = (): Rec => { try { return JSON.parse(localStorage.getItem(KEY) || '') || seed(); } catch { return seed(); } };
const store = (rec: Rec) => localStorage.setItem(KEY, JSON.stringify(rec));

let mocked = false;
function mock() {
    if (mocked) return; mocked = true;
    if (!localStorage.getItem(KEY)) store(seed());
    const real = window.fetch.bind(window), json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } }));
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input instanceof Request ? input.url : input);
        if (url.includes(`/api/requests/${ID}`)) {
            if (init?.method !== 'PATCH') return json({ ok: true, item: load() });
            const { notifyTravelers, ...patch } = JSON.parse(String(init.body)), rec = { ...load(), ...patch };
            if (notifyTravelers) rec.booking.travelerSubmission = { ...rec.booking.travelerSubmission, status: 'requested' };
            store(rec); return json({ ok: true, status: rec.status, travelerSubmission: rec.booking.travelerSubmission, notifications: [], activities: [] });
        }
        if (url.includes('/api/')) return json({ ok: true, data: {} });
        return real(input as RequestInfo, init);
    };
}

export default function TravelerSample() {
    useMemo(mock, []);
    const [version, setVersion] = useState(0);
    const [people, setPeople] = useState(() => load().adult);
    const change = (n: number) => { store({ ...load(), adult: n }); setPeople(n); setVersion(v => v + 1); };
    const reset = () => { Object.keys(localStorage).filter(k => k.includes(ID)).forEach(k => localStorage.removeItem(k)); store(seed()); setPeople(3); setVersion(v => v + 1); };
    return <div className="app" style={{ display: 'block' }}><div className="main"><div className="content"><div className="content-in">
        <AdminCard title="예시 예약으로 써 보기" description={`꾸며 낸 예약이에요. 지금 예약 인원은 ${people}명이고, 여기서 누른 것은 이 기기에만 남아요.`}><div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--adm-space-2)' }}>
                {[2, 3, 4].map(n => <AdminButton key={n} size="sm" variant="secondary" aria-pressed={people === n} onClick={() => change(n)}>인원 {n}명으로</AdminButton>)}
                <AdminButton size="sm" variant="secondary" onClick={reset}>처음으로</AdminButton>
                <AdminButton size="sm" variant="primary" onClick={() => window.open('/traveler-sample.html', '_blank')}>고객 화면 보기</AdminButton>
            </div></AdminCard>
        <QuoteBookingEditor key={version} requestId={ID} token="sample" accountId="sample" section="info" onState={() => undefined} onSaved={() => undefined} />
    </div></div></div></div>;
}
