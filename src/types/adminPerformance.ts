/** 한 달의 실적. null은 ‘자료 없음’이며 0건과 다르다. */
export interface PerformanceMonth { inquiries: number | null; bookings: number | null; people: number | null; sales: number | null }
export interface PerformanceYear {
    /** 사업연도(전년 11월 ~ 그해 10월) */
    year: number;
    people: number | null;
    /** 11월부터 10월까지 12칸 */
    months: PerformanceMonth[];
    /** stored: 관리자가 입력한 지난 실적 / live: 관리자 견적·예약에서 계산 */
    source: 'stored' | 'live' | 'none';
}
/** 저장하는 지난 실적. 진행 중인 해는 inquiries만 적으며, 관리자에 없는 상담을 더하는 데 쓴다. */
export interface PerformanceRecord {
    people: number | null;
    inquiries: (number | null)[];
    bookings: (number | null)[];
    /** 월별 확정 인원수. 이 칸이 생기기 전(2026-12-29)에 저장한 해에는 없다. */
    travelers?: (number | null)[];
    sales: (number | null)[];
    /** 자료가 없다고 확인한 칸(‘-’로 적은 칸) — 'sales-9'처럼 항목-몇 번째 달. 아직 안 적은 빈칸과 구분한다. */
    none?: string[];
}
export interface AdminPerformanceData {
    today: string;
    currentYear: number;
    years: PerformanceYear[];
    /** 견적은 보냈지만 예약금이 확인되지 않은 고객(오늘 기준) */
    pending: number;
    records: Record<string, PerformanceRecord>;
    /** 저장 충돌 확인용 */
    version: string;
    /** 읽지 못한 견적 수 */
    skipped: number;
}
