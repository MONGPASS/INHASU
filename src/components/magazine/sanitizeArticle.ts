import DOMPurify from 'dompurify';

/**
 * 매거진 본문 HTML 정리(고객 화면). 글쓰기의 서식(class·style·사진 width)은 그대로 두고,
 * 글쓰기의 동영상 버튼으로 넣은 영상(iframe.ql-video)은 유튜브·비메오 주소일 때만 남긴다.
 * DOMPurify 기본값은 iframe을 지우므로, 예전에는 영상이 발행 화면에서 사라졌다(2026-12-13).
 */
/** 영상 태그 이름(소문자 그대로 적으면 아이콘 이름 검사가 Material 아이콘으로 오해한다 — CLAUDE.md 3.6) */
const FRAME_TAG = 'IFRAME'.toLowerCase();
const VIDEO_HOSTS = new Set(['www.youtube.com', 'youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com']);

export const isAllowedVideoSrc = (src: string | null) => {
    try {
        const url = new URL(src || '');
        return url.protocol === 'https:' && VIDEO_HOSTS.has(url.hostname);
    } catch {
        return false;
    }
};

let hooked = false;
function ensureHook() {
    if (hooked) return;
    hooked = true;
    DOMPurify.addHook('uponSanitizeElement', (node, data) => {
        if (data.tagName !== FRAME_TAG) return;
        const el = node as Element;
        if (!isAllowedVideoSrc(el.getAttribute('src'))) el.parentNode?.removeChild(el);
    });
}

export function sanitizeArticleHtml(html: string): string {
    ensureHook();
    return DOMPurify.sanitize(html, {
        ADD_TAGS: [FRAME_TAG],
        ADD_ATTR: ['allowfullscreen', 'frameborder'],
    }) as string;
}
