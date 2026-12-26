import type { CSSProperties, ReactNode } from 'react';
import type { HomeProduct } from '../home-desktop/homeDesktopData';
import { splitDeparture } from '../../utils/tourName';

// 색·크기·그림은 오너가 보낸 디자인(‘투어 상품 풀패키지 배지 · C. 상품 아래 안내’) 값 그대로다.
const BED = <><path d="M2.500 19V6M2.500 16h19M21.500 19v-5.500a3 3 0 0 0-3-3h-8V16M2.500 11h8" /><circle cx="6.300" cy="8.300" r="1.800" /></>;
const VAN = <><path d="M4.500 17H3a1 1 0 0 1-1-1V7.500A1.500 1.500 0 0 1 3.500 6H17c1.300 0 2.300.8 2.800 2l2 4.500c.1.300.2.600.2.900V16a1 1 0 0 1-1 1h-1.500M9 17h6M2 12h19.500M8 6v6M14 6v6" /><circle cx="6.800" cy="17.300" r="2" /><circle cx="17.200" cy="17.300" r="2" /></>;
// 출발일이 정해진 상품에만 쓰는 달력 그림(디자인에 없어 같은 선 굵기로 그림)
const DAY = <path d="M5 5.500h14a1.500 1.500 0 0 1 1.500 1.500v11.500A1.500 1.500 0 0 1 19 20H5a1.500 1.500 0 0 1-1.500-1.500V7A1.500 1.500 0 0 1 5 5.500zM3.500 10h17M8 3v4.500M16 3v4.500" />;

function Line({ icon, compact, children }: { icon: ReactNode; compact: boolean; children: ReactNode }) {
    return (
        <span style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: compact ? 12 : 13, lineHeight: '18px', letterSpacing: '-0.03em', color: '#374151', fontWeight: 400, wordBreak: 'keep-all' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" stroke="#4B5563" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>{icon}</svg>
            <span style={{ minWidth: 0 }}>{children}</span>
        </span>
    );
}

/** 「4성급 호텔 + 3성급 호텔 · 고급게르」 — 줄이 넘치면 ‘·’에서 먼저, 그래도 길면 ‘+’에서 나눈다 */
export function StayText({ line }: { line: string }) {
    const parts = line.split(' · ');
    return <>{parts.map((part, i) => <span key={part}>{i > 0 && ' '}<span style={{ display: 'inline-block' }}>{part.replace(/(\S) (?=호텔|숙소)/g, '$1\u00a0')}{i < parts.length - 1 && '\u00a0·'}</span></span>)}</>;
}

/**
 * 투어 카드 이름 아래 안내(2026-12-24 오너 디자인): (출발일이 정해진 상품만 출발일) · 숙소 종류 · 공항 픽업·샌딩.
 * 값은 서버가 상품 일정과 포함 사항에서 계산해 보낸다(utils/tourStay.ts). 알 수 없는 줄은 뺀다.
 * `compact`는 휴대폰의 좁은 카드 — 글자 12px, 픽업 줄은 짧게.
 */
export function TourInfoLines({ p, compact = false, style }: { p: HomeProduct; compact?: boolean; style?: CSSProperties }) {
    const { departure } = splitDeparture(p.name);
    if (!departure && !p.stayLine && !p.airportRide) return null;
    return (
        <span style={{ display: 'flex', flexDirection: 'column', gap: compact ? 3 : 5, ...style }}>
            {departure && <Line icon={DAY} compact={compact}>{departure}</Line>}
            {p.stayLine && <Line icon={BED} compact={compact}><StayText line={p.stayLine} /></Line>}
            {p.airportRide && <Line icon={VAN} compact={compact}>공항 픽업·샌딩{!compact && ' (항공편에 맞춤)'}</Line>}
        </span>
    );
}
