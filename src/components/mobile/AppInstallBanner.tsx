import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getInstallPrompt, isStandalone, runInstallPrompt, subscribeInstall, wasInstalled } from '../../lib/appInstall';
import { externalBrowserUrl, inAppBrowser } from '../mypage-mobile/googleLogin';
import { SD } from '../site-seed/seed';

/**
 * 휴대폰 화면 맨 위 ‘홈 화면에 추가’ 띠(2026-12-02 오너 요청).
 * 닫기 · 앱 아이콘 · ‘홈 화면에 추가하면 / 앱처럼 바로 열려요’ · ‘앱으로 받기’.
 * 오너 요청으로 설명 창 없이 누르면 바로 설치되는 곳에서만 띠를 보인다:
 * - 브라우저가 설치 신호를 준 곳(Android Chrome·삼성 인터넷·Edge, PC Chrome 등): 누르면 브라우저 설치 창.
 * - 카카오톡·Android 앱 안 브라우저: 그 안에서는 설치가 안 되므로 누르면 바깥 브라우저(기본 브라우저/Chrome)로 열고, 거기서 다시 띠가 뜬다.
 * - iPhone·iPad 브라우저: Apple이 웹의 설치 창을 막아 두어 한 번에 설치는 불가능하다. 누르면 설명 창 대신
 *   화면 아래에 ‘공유 → 홈 화면에 추가’ 한 줄과 화살표만 잠깐 보여 준다(오너 요청 2026-12-02).
 * - 그 밖에 설치할 수 없는 곳(iPhone의 카카오톡 외 앱 안 브라우저 등)은 띠를 보이지 않는다.
 * 닫으면 이 기기에서 14일 동안 숨기고, 이미 홈 화면 앱으로 열었으면 보이지 않는다.
 */

const HIDE_KEY = 'mw_app_banner_until';
const HIDE_DAYS = 14;
const ICON = '/img/brand/site-app-192.png';

const hiddenNow = () => {
    try {
        return Number(localStorage.getItem(HIDE_KEY) || 0) > Date.now();
    } catch {
        return false;
    }
};
const hideForAWhile = () => {
    try {
        localStorage.setItem(HIDE_KEY, String(Date.now() + HIDE_DAYS * 86_400_000));
    } catch {
        /* 저장소를 못 쓰면 이번 화면에서만 숨긴다 */
    }
};

/**
 * iPhone·iPad의 Safari(와 iOS 16.4 이후 Chrome·Edge·Firefox): 웹이 설치 창을 띄울 수 없지만 공유 → 홈 화면에 추가로 설치된다.
 * 앱 안 브라우저는 제외(카카오톡은 바깥 브라우저로 넘기고, 그 밖은 추가할 수 없다).
 */
const isIosBrowser = () => {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    return ios && !inAppBrowser(ua);
};

/** 앱 안 브라우저에서 바깥 브라우저로 여는 주소(열 수 없으면 null). */
const outsideUrl = () => {
    if (typeof window === 'undefined') return null;
    const kind = inAppBrowser(navigator.userAgent || '');
    return kind ? externalBrowserUrl(window.location.href, kind) : null;
};

export function AppInstallBanner() {
    const [hidden, setHidden] = useState(() => typeof window === 'undefined' || isStandalone() || hiddenNow() || wasInstalled());
    const [canPrompt, setCanPrompt] = useState(() => !!getInstallPrompt());
    const [iosHint, setIosHint] = useState(false);

    useEffect(() => subscribeInstall(() => {
        setCanPrompt(!!getInstallPrompt());
        if (wasInstalled()) setHidden(true);
    }), []);

    const outside = canPrompt ? null : outsideUrl();
    const ios = !canPrompt && !outside && isIosBrowser();
    if (hidden || (!canPrompt && !outside && !ios)) return null;

    const close = () => {
        hideForAWhile();
        setHidden(true);
    };

    const install = async () => {
        if (canPrompt) {
            if (await runInstallPrompt()) setHidden(true);
            return;
        }
        if (outside) window.location.href = outside;
        else if (ios) setIosHint(true);
    };

    return (
        <>
        {iosHint && <IosAddHint onClose={() => setIosHint(false)} />}
        <div role="region" aria-label="앱 설치 안내" style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 60, padding: '8px 14px 8px 6px', background: SD.gray900, color: SD.white }}>
            <button type="button" onClick={close} aria-label="앱 설치 안내 닫기"
                style={{ flex: 'none', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', color: SD.gray500, padding: 0, cursor: 'pointer' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
            <img src={ICON} alt="" width={40} height={40} style={{ flex: 'none', width: 40, height: 40, borderRadius: 10, background: SD.white, objectFit: 'cover' }} />
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 12, color: SD.gray500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>홈 화면에 추가하면</span>
                <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>앱처럼 바로 열려요</span>
            </span>
            <button type="button" onClick={() => { void install(); }}
                style={{ flex: 'none', height: 36, padding: '0 16px', borderRadius: 9999, border: 'none', background: SD.white, color: SD.gray900, fontSize: 14, fontWeight: 700, letterSpacing: '-0.02em', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                앱으로 받기
            </button>
        </div>
        </>
    );
}

const MARK = { display: 'inline-block', verticalAlign: '-4px', flex: 'none' } as const;

/**
 * iPhone: 설명 창 대신 화면 아래에 한 줄 — ‘공유 → 홈 화면에 추가’ + 아래(Safari 도구 막대)를 가리키는 화살표.
 * 아무 데나 누르면 닫히고, 8초 뒤 저절로 닫힌다.
 */
function IosAddHint({ onClose }: { onClose: () => void }) {
    useEffect(() => {
        const t = window.setTimeout(onClose, 8000);
        return () => window.clearTimeout(t);
    }, [onClose]);
    return createPortal(
        <div data-mw-overlay="" onClick={onClose} role="status"
            style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.35)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', padding: '0 16px calc(18px + env(safe-area-inset-bottom))' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 18px', borderRadius: 16, background: SD.white, color: SD.gray900, fontSize: 15, fontWeight: 700, letterSpacing: '-0.02em', whiteSpace: 'nowrap', boxShadow: '0 8px 24px rgba(0,0,0,0.18)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={SD.mint700} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={MARK}>
                        <path d="M12 3v12M8 7l4-4 4 4" /><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
                    </svg>
                    공유
                </span>
                <span aria-hidden="true" style={{ color: SD.gray500 }}>→</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={SD.mint700} strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={MARK}>
                        <rect x="4" y="4" width="16" height="16" rx="3.5" /><path d="M12 8.5v7M8.5 12h7" />
                    </svg>
                    홈 화면에 추가
                </span>
            </div>
            <svg className="mw-ios-hint-arrow" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={SD.white} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'block', marginTop: 10 }}>
                <path d="M12 4v15M6 13l6 6 6-6" />
            </svg>
            <style>{'@keyframes mwIosHint{0%,100%{transform:translateY(0)}50%{transform:translateY(6px)}}.mw-ios-hint-arrow{animation:mwIosHint 1s ease-in-out infinite}@media (prefers-reduced-motion: reduce){.mw-ios-hint-arrow{animation:none}}'}</style>
        </div>,
        document.body,
    );
}
