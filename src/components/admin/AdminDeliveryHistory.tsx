import { useEffect, useRef, useState } from 'react';
import { useUser } from '../../contexts/UserContext';
import type { AdminDeliveryData, AdminDeliveryKind } from '../../types/adminDelivery';
import { ADMIN_DELIVERY_NAMES } from '../../types/adminDelivery';
import { AdminButton } from './ui';
import './AdminDeliveryHistory.css';
import { needsReceipt, receiptView, useDeliveryReceiptRefresh } from './deliveryReceiptView';

const names = ADMIN_DELIVERY_NAMES;
const states: Record<string, string> = { accepted: '서비스 접수', failed: '발송 실패', unknown: '결과 확인 필요', sending: '발송 중', queued: '발송 요청 · 결과 미확인', legacy: '기존 발송 기록' };
const steps = [{ key: 'accepted', label: '예약 접수' }, { key: 'deposit', label: '예약금 확인' }, { key: 'contract', label: '계약 동의' },
    { key: 'schedule', label: '일정 준비' }, { key: 'published', label: '일정표 공개' }] as const;

/** The same workflow and delivery receipts accompany both product and quote bookings. */
export function AdminDeliveryHistory({ source, bookingId, revision = 0, busy = false, onOpenDocument, onData }: {
    source: 'product' | 'quote_booking'; bookingId: string; revision?: number | string; busy?: boolean;
    onOpenDocument?: (kind: AdminDeliveryKind) => void;
    onData?: (data: AdminDeliveryData) => void;
}) {
    const { user } = useUser();
    const account = user?.role === 'admin' ? user.id : '';
    const [snapshot, setSnapshot] = useState<{ scope: string; data: AdminDeliveryData } | null>(null);
    const [error, setError] = useState(''), [loading, setLoading] = useState(false), [attempt, setAttempt] = useState(0);
    const scope = `${account}:${source}:${bookingId}`;
    const current = useRef(scope); current.current = scope;
    const report = useRef(onData); report.current = onData;
    const data = snapshot?.scope === scope ? snapshot.data : null;
    // 카카오 접수 뒤 실제 도착 결과를 서버가 Solapi에서 읽게 한다(조회만). 결과가 바뀌면 다시 읽는다.
    useDeliveryReceiptRefresh(source, bookingId, !!data?.items.slice(0, 20).some(needsReceipt), () => setAttempt(v => v + 1), snapshot);
    useEffect(() => {
        if (!account) { setSnapshot(null); return; }
        const controller = new AbortController();
        let pending = false;
        const read = async () => {
            if (pending || controller.signal.aborted) return;
            pending = true; setLoading(true);
            try {
                const response = await fetch(`/api/admin/deliveries?source=${source}&id=${encodeURIComponent(bookingId)}`, { credentials: 'include', cache: 'no-store', signal: controller.signal });
                const payload = await response.json();
                if (!response.ok) throw new Error(payload.error || '발송 이력을 확인하지 못했습니다.');
                if (!Array.isArray(payload.items) || !Array.isArray(payload.warnings) || !payload.workflow || payload.bookingId !== bookingId || payload.source !== source) throw new Error('발송 이력 응답을 확인해 주세요.');
                if (!controller.signal.aborted && current.current === scope) { setSnapshot({ scope, data: payload }); setError(''); report.current?.(payload); }
            } catch (reason: any) { if (!controller.signal.aborted && current.current === scope) setError(reason?.message || '이력을 불러오지 못했습니다.'); }
            finally { if (!controller.signal.aborted && current.current === scope) { pending = false; setLoading(false); } }
        };
        void read();
        const focus = () => { if (!document.hidden) void read(); };
        const timer = window.setInterval(focus, 15000);
        window.addEventListener('focus', focus);
        return () => { controller.abort(); window.clearInterval(timer); window.removeEventListener('focus', focus); };
    }, [account, bookingId, source, scope, revision, attempt]);
    return <section className="delivery-history" aria-label="문서 발송 이력">
        <header><div><h3>문서 발송 이력</h3><p>공개·발송·고객 동의를 각각 확인하세요.</p></div><AdminButton variant="secondary" size="sm" disabled={loading} onClick={() => setAttempt(v => v + 1)}>{loading ? '확인 중…' : '새로고침'}</AdminButton></header>
        {error && <p role="alert" className="delivery-error">{error}{data ? ' 마지막 확인한 자료입니다.' : ''}</p>}
        {data?.warnings.map(warning => <p key={warning} role="status" className="delivery-error">{warning}</p>)}
        {data && <>
            {Object.entries(data.documents || {}).map(([kind, state]) => state.needsResend ? <p key={kind} role="status" className="delivery-error">{names[kind as AdminDeliveryKind] || '문서'}: 마지막 발송 뒤 내용이 변경되었습니다. 수정본을 확인하고 다시 안내하세요.</p> : null)}
            {Object.entries(data.documents || {}).map(([kind, state]) => state.hasPriorDelivery && !state.verified && !state.needsResend ? <p key={kind} className="delivery-hint">{names[kind as AdminDeliveryKind] || '문서'}: 기존 발송에는 문서 버전 정보가 없어 현재 내용까지 안내됐는지 확인이 필요합니다.</p> : null)}
            <ol className="delivery-workflow" aria-label="공통 예약 진행 순서">{steps.map(step => <li key={step.key} className={data.workflow[step.key] ? 'is-done' : ''}><span>{data.workflow[step.key] ? '✓' : '○'}</span>{step.label}</li>)}</ol>
            <p className="delivery-hint">카카오 알림톡은 발송 서비스 접수 뒤 고객 휴대폰에 실제로 도착했는지(카톡·대체 문자)를 함께 보여 줍니다.</p>
            {!data.items.length ? <p className="delivery-empty">발송 이력이 없습니다.</p> : <ul className="delivery-list">{data.items.slice(0, 20).map(item => <li key={item.id}>
                <div><strong>{names[item.kind]}</strong><span className={`delivery-state is-${['failed', 'unknown', 'sending'].includes(item.state) ? item.state : 'normal'}`}>{states[item.state] || '결과 확인 필요'}</span>
                    {item.state === 'accepted' && item.channel === 'kakao' && (() => { const view = receiptView(item.receipt); return <span className={`delivery-receipt-state is-${view.tone}`}>{view.label}</span>; })()}</div>
                <p>{item.channel === 'email' ? '이메일' : item.channel === 'message' ? '메시지' : '카카오 알림톡'} · {Number.isFinite(Date.parse(item.at)) ? new Date(item.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }) : '일시 미확인'}</p>
                {item.error && <p className="delivery-error">{item.error}</p>}
                {item.state === 'accepted' && item.channel === 'kakao' && receiptView(item.receipt).detail && <p className={receiptView(item.receipt).tone === 'failed' ? 'delivery-error' : 'delivery-receipt'}>{receiptView(item.receipt).tone === 'failed' ? `도착하지 않은 이유: ${receiptView(item.receipt).detail}` : `도착: ${receiptView(item.receipt).detail}`}</p>}
                {item.providerId && <p className="delivery-receipt">접수 번호: {item.providerId}</p>}
                {onOpenDocument && ['quote', 'contract', 'itinerary', 'travel_notice'].includes(item.kind) && ['failed', 'accepted', 'legacy'].includes(item.state) && <AdminButton variant="secondary" size="sm" className="delivery-open" disabled={busy} onClick={() => onOpenDocument(item.kind)}>{item.state === 'failed' ? '확인·재시도' : '문서·재발송 확인'}</AdminButton>}
            </li>)}</ul>}
        </>}
        {!data && !error && <p role="status" className="delivery-empty">{account ? '발송 이력을 불러오고 있습니다…' : '관리자 계정을 확인해 주세요.'}</p>}
    </section>;
}
