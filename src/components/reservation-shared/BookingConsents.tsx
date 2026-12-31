import type { ReactNode } from 'react';
import { SD } from '../site-seed/seed';
import { PRIVACY_NOTICE } from '../../constants/privacyNotice';
import type { PaymentStepProps } from './bookingShared';

type Props = Pick<PaymentStepProps, 'agreeToTerms' | 'setAgreeToTerms' | 'agreeToPrivacy' | 'setAgreeToPrivacy' | 'fieldError' | 'onFieldEdit'> & { compact?: boolean };

/** 예약 신청 전 필수 동의 두 칸 — 취소 규정 동의와 개인정보 동의를 따로 받는다(PC·휴대폰 공용). */
export function BookingConsents({ agreeToTerms, setAgreeToTerms, agreeToPrivacy, setAgreeToPrivacy, fieldError, onFieldEdit, compact = false }: Props) {
    const row = (field: 'terms' | 'privacyConsent', checked: boolean, change: (value: boolean) => void, title: string, link: { href: string; text: string }, detail?: ReactNode) => {
        const error = fieldError?.field === field ? fieldError.msg : '', size = compact ? 22 : 24;
        return (
            <div data-payment-field={field} style={{ background: SD.white, border: `1px solid ${checked ? SD.gray900 : error ? SD.red : SD.gray200}`, borderRadius: compact ? 12 : 16, padding: compact ? 14 : '22px 32px' }}>
                <label className="bk-agree" style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', gap: compact ? 12 : 14, cursor: 'pointer' }}>
                    <input type="checkbox" checked={checked} onChange={() => { change(!checked); onFieldEdit(field); }}
                        style={{ position: 'absolute', width: 1, height: 1, margin: 0, opacity: 0, pointerEvents: 'none' }} />
                    <span aria-hidden="true" style={{ flex: 'none', width: size, height: size, borderRadius: 6, boxSizing: 'border-box', border: checked ? 'none' : `1.5px solid ${SD.gray300}`, background: checked ? SD.gray900 : SD.white,
                        color: SD.white, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {checked && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>}
                    </span>
                    <span style={{ fontSize: compact ? 13 : 14, lineHeight: 1.7, color: SD.gray700, wordBreak: 'keep-all' }}>
                        <strong style={{ color: SD.gray900 }}>{title}</strong>{' '}
                        <a href={link.href} target="_blank" rel="noreferrer" style={{ color: SD.gray700 }}>{link.text}</a>
                    </span>
                </label>
                {detail}
                {error && <p role="alert" style={{ margin: '8px 0 0', paddingLeft: compact ? 34 : 38, fontSize: 12, fontWeight: 700, color: SD.red }}>{error}</p>}
            </div>
        );
    };
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: compact ? 18 : 0 }}>
            <style>{'.bk-agree:focus-within{outline:2px solid #12B28C;outline-offset:4px;border-radius:8px}'}</style>
            {row('terms', agreeToTerms, setAgreeToTerms, '[필수] 예약 내용과 예약금 입금 안내를 확인했으며, 취소 규정에 동의합니다.', { href: '/terms-of-service', text: '이용약관' })}
            {row('privacyConsent', agreeToPrivacy, setAgreeToPrivacy, '[필수] 개인정보 수집·이용에 동의합니다.', { href: '/privacy-policy', text: '개인정보처리방침' },
                <ul style={{ margin: '8px 0 0', paddingLeft: compact ? 50 : 54, fontSize: 12, lineHeight: 1.8, color: SD.gray600, wordBreak: 'keep-all' }}>
                    <li>받는 정보: 이름, 전화번호, 이메일 (요청·특이 사항은 적어 주신 경우에만)</li>
                    <li>쓰는 곳: 예약 확인, 예약 안내, 현지 연락</li>
                    <li>{PRIVACY_NOTICE.retention}</li>
                    <li>동의하지 않으셔도 되지만, 그러면 예약을 신청할 수 없어요.</li>
                    <li>{PRIVACY_NOTICE.contact}</li>
                    <li>여권번호는 받지 않아요. 요청·특이 사항에 적지 말아 주세요.</li>
                </ul>)}
        </div>
    );
}
