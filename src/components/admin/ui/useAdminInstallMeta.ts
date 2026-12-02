import { useEffect } from 'react';

/**
 * 관리자 화면에서는 홈 화면에 추가할 때 관리자 앱(게르 아이콘 · ‘은하수 관리자’ · 시작 주소 /admin)이 되게 한다.
 * - Android Chrome: 메뉴 → 홈 화면에 추가 / 앱 설치
 * - iPhone Safari: 공유 → 홈 화면에 추가
 * 고객 사이트의 값(index.html의 data-app-* 표시, 2026-12-02)을 관리자 값으로 바꿔 끼우고, 관리자 화면을 벗어나면 되돌린다.
 * 주소창 없이 앱처럼 열리지만, 인터넷 연결 없이 쓰는 기능(오프라인 저장)은 없다.
 */
const ADMIN: { selector: string; attr: string; value: string; tag: string }[] = [
    { selector: 'link[data-app-manifest]', attr: 'href', value: '/admin.webmanifest', tag: '<link data-app-manifest rel="manifest">' },
    { selector: 'link[data-app-icon]', attr: 'href', value: '/img/brand/admin-app-180.png', tag: '<link data-app-icon rel="apple-touch-icon">' },
    { selector: 'meta[data-app-title]', attr: 'content', value: '은하수 관리자', tag: '<meta data-app-title name="apple-mobile-web-app-title">' },
];

let mounted = 0;
const saved = new Map<string, string | null>();

export function useAdminInstallMeta(): void {
    useEffect(() => {
        if (typeof document === 'undefined') return;
        if (mounted++ === 0) {
            for (const item of ADMIN) {
                let node = document.head.querySelector(item.selector);
                if (!node) {
                    document.head.insertAdjacentHTML('beforeend', item.tag);
                    node = document.head.querySelector(item.selector);
                    saved.set(item.selector, null);
                } else {
                    saved.set(item.selector, node.getAttribute(item.attr));
                }
                node?.setAttribute(item.attr, item.value);
            }
        }
        return () => {
            if (--mounted !== 0) return;
            for (const item of ADMIN) {
                const node = document.head.querySelector(item.selector);
                const before = saved.get(item.selector);
                if (!node) continue;
                if (before == null) node.remove();
                else node.setAttribute(item.attr, before);
            }
            saved.clear();
        };
    }, []);
}
