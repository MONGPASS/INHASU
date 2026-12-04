/**
 * 고객 사이트를 휴대폰 홈 화면에 앱처럼 추가하기(2026-12-02 오너 요청).
 * - Android Chrome·삼성 인터넷: 브라우저가 주는 설치 신호(beforeinstallprompt)를 받아 두었다가 ‘앱으로 받기’에서 띄운다.
 *   이 신호는 화면이 그려지기 전에 올 수 있어 main.tsx에서 가장 먼저 듣는다.
 * - iPhone Safari: 설치 신호가 없어 공유 → 홈 화면에 추가 방법을 보여 준다.
 * - 카카오톡 등 앱 안 브라우저: 홈 화면에 추가할 수 없어 바깥 브라우저로 연다.
 */

export interface InstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: string }>;
}

let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

export const getInstallPrompt = () => deferred;
export const wasInstalled = () => installed;

export function subscribeInstall(fn: () => void): () => void {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
}

/** 이미 홈 화면 앱으로 열려 있는가. */
export function isStandalone(): boolean {
    if (typeof window === 'undefined') return false;
    const nav = window.navigator as Navigator & { standalone?: boolean };
    return nav.standalone === true || !!window.matchMedia?.('(display-mode: standalone)').matches;
}

/** 브라우저 설치 창을 띄운다. 설치했으면 true. */
export async function runInstallPrompt(): Promise<boolean> {
    const ev = deferred;
    if (!ev) return false;
    deferred = null;
    notify();
    try {
        await ev.prompt();
        const choice = await ev.userChoice;
        return choice.outcome === 'accepted';
    } catch {
        return false;
    }
}

let started = false;

/** 앱 시작 때 한 번: 설치 신호를 받아 두고, 서비스 워커(요청을 가로채지 않음)를 등록한다. */
export function initAppInstall(): void {
    if (started || typeof window === 'undefined') return;
    started = true;
    window.addEventListener('beforeinstallprompt', (e) => {
        // 관리자 화면에는 ‘앱으로 받기’ 단추가 없으므로 브라우저의 설치 안내를 막지 않는다(2026-12-04).
        const path = window.location.pathname;
        if (path === '/admin' || path.startsWith('/admin/')) return;
        e.preventDefault();
        deferred = e as InstallPromptEvent;
        notify();
    });
    window.addEventListener('appinstalled', () => {
        installed = true;
        deferred = null;
        notify();
    });
    if ('serviceWorker' in navigator && window.isSecureContext) {
        const register = () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* 설치 제안만 못 할 뿐 사이트는 그대로 */ }); };
        if (document.readyState === 'complete') register();
        else window.addEventListener('load', register, { once: true });
    }
}
