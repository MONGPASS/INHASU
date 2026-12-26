/** 오늘 · 어제(지난 하루) · 최근 7일 · 최근 30일 · 최근 90일. 비교는 바로 앞의 같은 길이 기간. */
export type AdminTrafficPeriod = 'today' | 'yesterday' | '7d' | '30d' | '90d';

export interface AdminTrafficSite { visitors: number; sessions: number; sources: { name: string; sessions: number }[] }
/** 하루의 새·구 홈페이지 방문. oldSite가 null이면 그날은 구 홈페이지를 아직 재지 않았다(0이 아니다). */
export interface AdminTrafficSiteDay { date: string; newSite: AdminTrafficSite; oldSite: AdminTrafficSite | null }
export interface AdminTrafficTotals { visitors: number; sessions: number; pageViews: number; leads: number }
export type AdminTrafficData =
    | { configured: false; period: AdminTrafficPeriod }
    | {
        configured: true; period: AdminTrafficPeriod; generatedAt: string;
        /** GA4 figures for the new site; `leads` counts generate_lead events sent after a confirmed quote request. */
        current: AdminTrafficTotals; previous: AdminTrafficTotals;
        channels: { name: string; sessions: number; leads: number }[];
        /** 전날 비교: 하루가 끝난 어제와 그제. 고른 기간과 관계없이 같다(오늘은 아직 덜 모여 늘 줄어 보이므로 쓰지 않는다). */
        daily?: { visitors: [number, number]; channels: Partial<Record<string, [number, number]>> };
        /** 오늘까지 14일의 새·구 홈페이지 날짜별 방문(YYYY-MM-DD, 오래된 날 먼저). 고른 기간과 관계없다. 읽지 못하면 없다. */
        sites?: AdminTrafficSiteDay[];
    };
