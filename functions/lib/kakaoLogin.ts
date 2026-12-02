/**
 * 카카오 로그인(2026-12-02 오너 요청 — Google 로그인과 나란히).
 * - 카카오 앱: Kakao Developers 회사 계정의 비즈 앱 ‘몽골리아 은하수’(REST API 키 = KAKAO_CLIENT_ID,
 *   ‘카카오 로그인’ 클라이언트 시크릿 = KAKAO_CLIENT_SECRET), Redirect URI `https://mongolia-milkyway.com/api/auth/login/kakao/callback`.
 *   동의 항목: 닉네임·이메일 필수, 프로필 사진·채널 추가(몽골리아 은하수 여행사) 선택 — 콘솔에서 정하며 코드는 scope를 보내지 않는다.
 * - 카카오 회원 번호는 `users`가 아니라 `oauth_accounts`(provider='kakao')에 둔다. users 표에 칸을 더하면 회원 정보를
 *   읽는 모든 코드(Lucia)가 그 칸을 찾게 되어, 칸이 아직 없는 DB에서 기존 로그인까지 깨질 수 있기 때문이다.
 * - 이메일은 카카오가 ‘유효하고 인증된’ 이메일이라고 알려 줄 때만 쓴다. 그래야 Google이 확인한 이메일과 같은 수준으로
 *   견적·예약 자동 연결(claim…ByGoogleEmail)에 쓸 수 있다. 아니면 이메일 없이 가입한다(인증번호로 연결).
 */

export const KAKAO_PROVIDER = 'kakao';
export const KAKAO_USER_ME = 'https://kapi.kakao.com/v2/user/me';

export interface KakaoProfile {
    /** 카카오 회원 번호(앱마다 같은 사람은 같은 번호) */
    id: string;
    /** 유효·인증된 카카오계정 이메일(소문자), 없으면 null */
    email: string | null;
    name: string;
    avatarUrl: string | null;
}

/** 카카오 `GET /v2/user/me` 응답 중 쓰는 칸만. */
interface KakaoUserMe {
    id?: number | string | null;
    properties?: { nickname?: string };
    kakao_account?: {
        email?: string;
        is_email_valid?: boolean;
        is_email_verified?: boolean;
        profile?: { nickname?: string; profile_image_url?: string; is_default_image?: boolean };
    };
}

const VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** `GET /v2/user/me` 응답 → 우리 회원 정보. 회원 번호가 없으면 null. */
export function kakaoProfileOf(raw: unknown): KakaoProfile | null {
    const body = (raw ?? {}) as KakaoUserMe;
    const id = body.id === undefined || body.id === null ? '' : String(body.id).trim();
    if (!/^\d+$/.test(id)) return null;
    const account = body.kakao_account ?? {};
    const profile = account.profile ?? {};
    const rawEmail = String(account.email ?? '').trim().toLowerCase();
    const email = account.is_email_valid === true && account.is_email_verified === true && VALID_EMAIL.test(rawEmail) ? rawEmail : null;
    const nickname = String(profile.nickname ?? body.properties?.nickname ?? '').trim().slice(0, 60);
    const image = String(profile.profile_image_url ?? '').trim();
    // 카카오 기본 프로필 그림은 사진이 아니므로 저장하지 않는다.
    const avatarUrl = image.startsWith('https://') && profile.is_default_image !== true ? image : null;
    return { id, email, name: nickname || '카카오 회원', avatarUrl };
}
