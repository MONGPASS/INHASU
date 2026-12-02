import { D1Database, R2Bucket } from '@cloudflare/workers-types';

declare global {
    interface Env {
        DB: D1Database;
        BUCKET: R2Bucket;
        GOOGLE_CLIENT_ID: string;
        GOOGLE_CLIENT_SECRET: string;
        /** 카카오 로그인: REST API 키 · ‘카카오 로그인’ 클라이언트 시크릿(회사 계정 비즈 앱 ‘몽골리아 은하수’). 없으면 카카오 로그인 단추가 안내만 한다. */
        KAKAO_CLIENT_ID?: string;
        KAKAO_CLIENT_SECRET?: string;
        /** 네이버 로그인: NAVER Developers 애플리케이션의 Client ID · Client Secret. 없으면 네이버 로그인 단추가 안내만 한다. */
        NAVER_CLIENT_ID?: string;
        NAVER_CLIENT_SECRET?: string;
        ENVIRONMENT: string;
        /** 맞춤 견적 도구의 공유 관리자 비밀번호(x-admin-token). 미설정일 수 있다. */
        ADMIN_TOKEN?: string;
        /** 'true'일 때만 예약 생성 시 PayPal 인보이스를 보낸다. 기본은 꺼짐(예약금은 계좌이체 + 입금 신고). */
        PAYPAL_ENABLED?: string;
        /** 관리자 대시보드 유입 경로: GA4 속성 ID(숫자). */
        GA4_PROPERTY_ID?: string;
        /** GA4 속성 뷰어 권한을 받은 서비스 계정 JSON 키(비밀로 등록). */
        GA4_SERVICE_ACCOUNT_JSON?: string;
    }
}
