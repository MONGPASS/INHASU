import { useEffect, useRef } from 'react';
import type { AdminDeliveryReceipt } from '../../types/adminDelivery';

/**
 * 카카오 알림톡 실제 수신 결과 표시(2026-12-14). ‘접수’는 Solapi가 받았다는 뜻이고,
 * 고객 휴대폰에 도착했는지는 이 결과로 본다. 카톡이 안 돼 문자로 대신 간 경우도 구분한다.
 */
export type ReceiptTone = 'delivered' | 'pending' | 'failed';
const clock = (at?: string) => at && Number.isFinite(Date.parse(at))
    ? new Date(at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '';

export function receiptView(receipt?: AdminDeliveryReceipt | null): { label: string; tone: ReceiptTone; detail?: string } {
    if (!receipt || receipt.status === 'pending') return { label: '도착 확인 중', tone: 'pending' };
    if (receipt.status === 'delivered') {
        const when = clock(receipt.receivedAt);
        return { label: receipt.via === 'sms' ? '문자로 도착' : '카톡 도착', tone: 'delivered', ...(when ? { detail: when } : {}) };
    }
    return { label: '도착 안 함', tone: 'failed', detail: receipt.reason || (receipt.code ? `코드 ${receipt.code}` : undefined) };
}

/** 카카오로 접수됐고 아직 결과가 정해지지 않은(없음·확인 중) 발송인지. 30일 지난 기록은 묻지 않는다. */
export function needsReceipt(attempt?: { state?: string; channel?: string; at?: string; receipt?: AdminDeliveryReceipt | null } | null) {
    if (!attempt || attempt.state !== 'accepted' || (attempt.channel && attempt.channel !== 'kakao')) return false;
    if (Date.now() - (Date.parse(attempt.at || '') || 0) > 30 * 24 * 60 * 60 * 1000) return false;
    return !attempt.receipt || attempt.receipt.status === 'pending';
}

/**
 * 결과가 정해지지 않은 카카오 발송이 보이면 서버에 수신 결과 확인을 한 번 요청한다(조회만, 발송 없음).
 * 같은 예약은 1분에 한 번까지(화면을 다시 읽을 때마다 version이 바뀌어 다시 판단한다). 결과가 바뀌면 onChanged로 화면을 다시 읽게 한다.
 */
export function useDeliveryReceiptRefresh(source: string, bookingId: string, needed: boolean, onChanged: () => void, version: unknown = 0) {
    const last = useRef<{ key: string; at: number }>({ key: '', at: 0 });
    const changed = useRef(onChanged); changed.current = onChanged;
    useEffect(() => {
        if (!needed || !bookingId) return;
        const key = `${source}:${bookingId}`;
        if (last.current.key === key && Date.now() - last.current.at < 60_000) return;
        last.current = { key, at: Date.now() };
        const controller = new AbortController();
        void (async () => {
            try {
                const response = await fetch('/api/admin/deliveries/receipts', { method: 'POST', credentials: 'include', cache: 'no-store', signal: controller.signal,
                    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source, id: bookingId }) });
                const body = await response.json().catch(() => ({}));
                if (response.ok && Number(body.changed) > 0 && !controller.signal.aborted) changed.current();
            } catch { /* 다음에 다시 확인 */ }
        })();
        return () => controller.abort();
    }, [source, bookingId, needed, version]);
}
