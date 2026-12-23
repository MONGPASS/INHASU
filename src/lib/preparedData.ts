import { pageData } from '../constants/pageData';

/**
 * 화면이 부르기 전에 미리 받아 둔 공개 자료(2026-12-23 속도 개선).
 * ① 첫 문서가 담아 온 것(#mw-page-data)과 문서가 도착하자마자 받기 시작한 것(window.__mwEarly) — functions/lib/pageBoot.ts
 * ② 링크에 마우스를 올리거나 손가락을 댔을 때 받기 시작한 것 — lib/pagePreload.ts
 * 그 화면에 막 들어왔을 때만 쓴다: 다른 주소로 옮기거나, 시간이 지나거나, 무엇이든 저장하면 버리고 서버에서 새로 받는다.
 * 관리자 화면 자료에는 쓰지 않는다(담겨 오는 자료는 로그인하지 않은 손님이 보는 내용이다).
 */
const BOOT_LIFETIME = 10_000;
const HOVER_LIFETIME = 20_000;
/** 미리 부른 자료가 이만큼 안 오면 기다리지 않고 화면이 직접 다시 받는다(답이 끊긴 요청에 화면이 묶이지 않게). */
const LATE = 4_000;

interface Entry { path: string; until: number; value: Promise<unknown> }
const entries = new Map<string, Entry>();
const MISS = Symbol('miss');
const trim = (pathname: string) => pathname.replace(/\/+$/, '') || '/';

const quiet = (value: Promise<unknown>) => value.catch(() => MISS);

export function readBoot(doc: Document = document, win: Window & { __mwEarly?: Record<string, Promise<unknown>> } = window): void {
    const path = trim(win.location.pathname);
    const until = Date.now() + BOOT_LIFETIME;
    try {
        const seed: unknown = JSON.parse(doc.getElementById('mw-page-data')?.textContent || '{}');
        for (const [url, value] of Object.entries(seed as Record<string, unknown>)) entries.set(url, { path, until, value: Promise.resolve(value) });
    } catch { /* 담겨 온 자료를 못 읽으면 예전처럼 서버에서 받는다. */ }
    for (const [url, value] of Object.entries(win.__mwEarly || {})) entries.set(url, { path, until, value: quiet(value) });
}

/** 지금 화면에 쓸 수 있는 준비된 자료. 없거나 받지 못했으면 undefined. 받는 쪽이 고쳐도 되게 사본을 준다. */
export function takePrepared(url: string): Promise<unknown> | undefined {
    const entry = entries.get(url);
    if (!entry || entry.path !== trim(window.location.pathname)) return undefined;
    if (Date.now() > entry.until) { entries.delete(url); return undefined; }
    const late = new Promise<unknown>((resolve) => { setTimeout(resolve, LATE, MISS); });
    return Promise.race([entry.value, late]).then((value) => (value === MISS || entries.get(url) !== entry ? undefined : structuredClone(value)));
}

/** 이 화면에 담겨 와야 할 자료가 모두 와 있는지 */
export function hasSeed(pathname: string): boolean {
    const path = trim(pathname), { seed } = pageData(path), now = Date.now();
    return seed.length > 0 && seed.every((url) => { const entry = entries.get(url); return !!entry && entry.path === path && now <= entry.until; });
}

export function clearPrepared(): void { entries.clear(); }

/** 곧 열 화면의 자료를 미리 받는다(같은 화면은 한동안 한 번만). */
export function prepareData(pathname: string): void {
    const path = trim(pathname);
    const { seed, early } = pageData(path);
    for (const url of [...seed, ...early]) {
        const known = entries.get(url);
        if (known && known.path === path && Date.now() < known.until) continue;
        entries.set(url, {
            path, until: Date.now() + HOVER_LIFETIME,
            value: quiet(fetch(url, { credentials: 'include' }).then((res) => { if (!res.ok) throw new Error(String(res.status)); return res.json(); })),
        });
    }
}
