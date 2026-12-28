// 확인용 임시 화면(합성 예시만). 운영에 올리기 전에 지운다.
import { AdminLayout } from '../components/admin/AdminLayout';
import { ReservationListV7 } from '../components/admin/v7/ReservationListV7';
import { summarizeQuoteBooking } from '../../functions/lib/quoteBookings';
import { customerProductReference, productContractPackage } from '../utils/customerProductReference';
import type { V7Source } from '../utils/reservationV7';

const realFetch = window.fetch.bind(window);
window.fetch = (input, init) => String(input instanceof Request ? input.url : input).includes('/api/')
    ? Promise.resolve(new Response(JSON.stringify({ items: [], warnings: [] }), { headers: { 'Content-Type': 'application/json' } })) : realFetch(input, init);

const quote = (id: string, name: string, destination: string, depart: string, return_: string, adult: number, extra: object, booking: object = {}) => summarizeQuoteBooking({
    id, name, destination, depart, return_, adult, status: '예약확정', phone: '010-0000-0000', receivedAt: '2026-12-01T00:00:00Z', ...extra,
    booking: { contractInfo: { totalAmount: adult * 900000, depositAmount: adult * 200000, balanceAmount: adult * 700000, depositStatus: '입금완료' }, contract: { signedAt: '2026-12-10' }, ...booking } }) as V7Source;
const products = [{ id: 'p1', name: '예시 상품 가', packageType: 'full' }, { id: 'p2', name: '예시 상품 나', packageType: 'value' }];
const product = (id: string, customerName: string, productId: string, startDate: string, endDate: string): V7Source => {
    const productName = products.find(p => p.id === productId)!.name;
    return { id, type: 'product', status: 'confirmed', customerName, productName, startDate, endDate, phone: '010-0000-0000', totalPeople: 4, totalAmount: 5200000, deposit: 800000, balance: 4400000,
        depositStatus: 'paid', balanceStatus: 'unpaid', packageTier: productContractPackage('', customerProductReference({ productId, productName }, products)) };
};
const rows = [
    quote('s1', '예시 고객 하나(2월투어)', '중앙몽골', '2027-02-27', '2027-03-01', 6, { pkgTier: '실속' }),
    quote('s2', '예시 고객 둘', '중앙몽골', '2027-04-03', '2027-04-04', 2, { gerStay: '고급 여행자 게르' }),
    quote('s3', '예시 고객 셋', '중앙몽골', '2026-12-31', '2027-01-03', 4, { pkgTier: '실속' }, { contractPackageType: 'full' }),
    quote('s4', '예시 고객 넷(3인)', '중앙몽골', '2027-02-06', '2027-02-09', 3, {}),
    product('s5', '예시 고객 다섯', 'p1', '2027-08-03', '2027-08-10'),
    product('s6', '예시 고객 여섯', 'p2', '2027-06-12', '2027-06-16'),
];
const nothing = async () => {};
export default function TempListPreview() {
    return <AdminLayout activePage="reservations" eyebrow="예약 관리" title="통합 예약 목록" description="확인용 예시 화면입니다. 실제 고객 자료가 아닙니다." showSearch={false}>
        <ReservationListV7 reservations={rows} loading={false} loadedOnce onOpen={() => {}} onStatus={nothing} onPayment={async () => false} onExport={() => {}} />
    </AdminLayout>;
}
