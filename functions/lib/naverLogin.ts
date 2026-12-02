/**
 * 네이버 로그인(2026-12-02 오너 요청 — Google·카카오와 나란히).
 * - 네이버 앱: NAVER Developers 애플리케이션(Client ID = NAVER_CLIENT_ID, Client Secret = NAVER_CLIENT_SECRET),
 *   Callback URL `https://mongolia-milkyway.com/api/auth/login/naver/callback`.
 * - 회원 번호는 카카오와 같이 `oauth_accounts`(provider='naver')에 둔다(lib/kakaoLogin.ts 참고).
 * - 토큰 교환은 직접 한다: arctic의 Naver는 state를 보내지 않는데, 네이버는 인가·토큰 요청 모두 state를 받는다.
 * - 이메일: 네이버가 주는 값은 회원이 적어 둔 ‘연락처 이메일’이라 소유 확인이 되어 있지 않다. 그래서
 *   네이버 계정 자체인 `@naver.com` 주소만 저장한다(견적·예약 자동 연결에 쓰이므로). 다른 주소는 저장하지 않는다.
 */

export const NAVER_PROVIDER = 'naver';
export const NAVER_AUTHORIZE = 'https://nid.naver.com/oauth2.0/authorize';
export const NAVER_TOKEN = 'https://nid.naver.com/oauth2.0/token';
export const NAVER_USER_ME = 'https://openapi.naver.com/v1/nid/me';

export interface NaverProfile {
    /** 네이버 회원 번호(앱마다 다른 고유 문자열) */
    id: string;
    /** `@naver.com` 이메일(소문자), 없으면 null */
    email: string | null;
    name: string;
    avatarUrl: string | null;
}

/** 네이버 `GET /v1/nid/me` 응답 중 쓰는 칸만. */
interface NaverUserMe {
    resultcode?: string;
    response?: { id?: string; email?: string; nickname?: string; name?: string; profile_image?: string };
}

const NAVER_ID = /^[A-Za-z0-9_-]{1,128}$/;
const NAVER_EMAIL = /^[a-z0-9._%+-]+@naver\.com$/;

/** `GET /v1/nid/me` 응답 → 우리 회원 정보. 성공 응답이 아니거나 회원 번호가 없으면 null. */
export function naverProfileOf(raw: unknown): NaverProfile | null {
    const body = (raw ?? {}) as NaverUserMe;
    if (body.resultcode !== '00') return null;
    const res = body.response ?? {};
    const id = String(res.id ?? '').trim();
    if (!NAVER_ID.test(id)) return null;
    const rawEmail = String(res.email ?? '').trim().toLowerCase();
    const email = NAVER_EMAIL.test(rawEmail) ? rawEmail : null;
    const name = String(res.nickname ?? '').trim() || String(res.name ?? '').trim();
    const image = String(res.profile_image ?? '').trim();
    return { id, email, name: name.slice(0, 60) || '네이버 회원', avatarUrl: image.startsWith('https://') ? image : null };
}

/** 인가 코드 → 접근 토큰. 실패하면 오류를 던진다(네이버는 실패도 200으로 `error`를 준다). */
export async function naverAccessToken(input: { clientId: string; clientSecret: string; code: string; state: string }) {
    const body = new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: input.clientId,
        client_secret: input.clientSecret,
        code: input.code,
        state: input.state,
    });
    const response = await fetch(NAVER_TOKEN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: body.toString(),
    });
    const data = await response.json().catch(() => ({})) as { access_token?: string; error?: string };
    if (!response.ok || !data.access_token) throw new Error(`Naver token exchange failed: ${data.error || response.status}`);
    return data.access_token;
}
