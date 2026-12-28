import { AdminLayout } from '../components/admin/AdminLayout';
import { CustomerWorkspaceOverview, type CustomerWorkspaceOverviewModel } from '../components/admin/CustomerWorkspaceOverview';
import { CustomerKakaoActions } from '../components/admin/CustomerKakaoActions';
import { AdminButton, AdminTextArea } from '../components/admin/ui';
import type { V7Source } from '../utils/reservationV7';

const model: CustomerWorkspaceOverviewModel = {
    customerName: '홍길동(예시)', sourceLabel: '맞춤 견적', bookingNumber: 'sample-1', statusLabel: '예약 확정', period: '2027-07-10 ~ 2027-07-14', partyLabel: '성인 3명', placeLabel: '중앙몽골',
    facts: [{ label: '연락처', value: '010-0000-0000' }, { label: '이메일', value: 'sample@example.com' }], preferences: [], notes: [],
    days: ['인천 → 울란바타르', '울란바타르 → 테를지', '테를지 → 엘승타사르하이', '엘승타사르하이 → 울란바타르', '울란바타르 → 인천'].map((title, i) => ({ id: `d${i}`, day: i + 1, title, stayRequired: i < 4 })),
    documents: [{ id: 'quote', label: '견적서', status: '발행 완료', editAction: 'quote-edit' }, { id: 'contract', label: '계약서', status: '서명 전' }, { id: 'itinerary', label: '확정일정표', status: '공개 전' }],
    agreement: { label: '서명 전' },
    payment: { total: 3870000, deposit: 900000, balance: 2970000, depositPaid: false, balancePaid: false },
    assignments: [{ id: 'guide', label: '가이드', value: '미배정', statusLabel: '배정 필요', state: 'pending' }, { id: 'vehicle', label: '차량', value: '미배정', statusLabel: '배정 필요', state: 'pending' }, { id: 'stay', label: '숙소', value: '숙소 미배정', statusLabel: '배정 필요', state: 'pending' }],
    steps: [], flow: { steps: ['견적서', '고객 답변', '예약금', '계약서 서명', '예약 확정', '배정', '일정표 공개'].map((label, i) => ({ id: `s${i}`, label, done: i < 2 })), current: 2,
        next: { title: '예약금 입금을 확인해 주세요', detail: '입금을 확인하면 계약서 서명 안내가 나갑니다.', primary: { label: '입금 확인했어요', action: 'sample' } } },
    tasks: [], recentHistory: [{ id: 'h1', at: '2026-12-28T05:06:00Z', title: '견적서 도착 안내를 보냈어요', kind: 'quote' }, { id: 'h2', at: '2026-12-27T02:00:00Z', title: '견적 문의 접수', kind: 'inquiry' }],
};
const source: V7Source = { id: 'sample-1', type: 'quote_booking', status: 'confirmed', customerName: '홍길동(예시)', productName: '중앙몽골', startDate: '2027-07-10', endDate: '2027-07-14', totalPeople: 3,
    totalAmount: 3870000, deposit: 900000, balance: 2970000, depositStatus: 'unpaid', balanceStatus: 'unpaid' };

export default function BookingSample() {
    return <AdminLayout title="예약 상세(예시)" activePage="reservations" headingInBody>
        <CustomerWorkspaceOverview model={model} onAction={() => {}} links={{ source, userId: 'sample-admin' }}
            noteComposer={<div className="cw-memo-composer"><AdminTextArea aria-label="운영 메모" defaultValue="" minRows={3} placeholder="고객 요청, 현지 연락 내용, 인수인계 사항을 남겨 두세요" /><AdminButton variant="weak" size="sm" disabled>메모 저장</AdminButton></div>}
            notificationActions={<CustomerKakaoActions source="quote_booking" bookingId="sample-1" onHistory={() => {}} />} />
    </AdminLayout>;
}
