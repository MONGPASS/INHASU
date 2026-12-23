import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { pageCode } from '../src/lib/pageCode.ts';
import { onRequest as middleware } from '../functions/_middleware.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?__mwReopen[\s\S]*?)<\/script>/)[1];
function page(now = 0) {
    const store = new Map(), waits = [], heard = {};
    const win = { now, waits, heard, reloads: 0 };
    const context = vm.createContext({
        window: win, JSON, Date: { now: () => win.now }, location: { reload() { win.reloads += 1; } },
        sessionStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
        setTimeout: (run, ms) => { waits.push(ms); run(); }, addEventListener: (name, run) => { heard[name] = run; },
    });
    vm.runInContext(script, context);
    return win;
}

test('코드 파일을 못 받으면 간격을 늘려 여섯 번까지만 다시 열고, 2분이 지나면 다시 센다', () => {
    const win = page();
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(() => win.__mwReopen()), [true, true, true, true, true, true, false]);
    assert.deepEqual(win.waits, [1000, 2000, 4000, 7000, 12000, 20000]);
    assert.equal(win.reloads, 6);
    win.now = 120001;
    assert.equal(win.__mwReopen(), true);
});

test('첫 코드 파일이 실패해도 다시 열고, 사진이나 다른 스크립트 실패에는 다시 열지 않는다', () => {
    const win = page();
    win.heard.error({ target: { tagName: 'IMG' } });
    win.heard.error({ target: { tagName: 'SCRIPT', type: '' } });
    win.heard.error({ target: win });
    assert.equal(win.reloads, 0);
    win.heard.error({ target: { tagName: 'SCRIPT', type: 'module' } });
    assert.equal(win.reloads, 1);
    assert.ok(html.indexOf('__mwReopen') < html.indexOf('type="module"'), '코드 파일보다 먼저 듣기 시작해야 한다');
});

test('다시 여는 동안은 기다리고, 더 열 수 없으면 오류를 넘긴다', async () => {
    const fail = () => Promise.reject(new Error('Failed to fetch dynamically imported module'));
    globalThis.window = { __mwReopen: () => true };
    try {
        assert.equal(await pageCode(async () => 'ok'), 'ok');
        assert.equal(await Promise.race([pageCode(fail), new Promise(resolve => setTimeout(resolve, 20, 'waiting'))]), 'waiting');
        globalThis.window = { __mwReopen: () => false };
        await assert.rejects(pageCode(fail), /Failed to fetch/);
        globalThis.window = {};
        await assert.rejects(pageCode(fail), /Failed to fetch/);
    } finally { delete globalThis.window; }
});

test('없는 코드 파일 자리에 나가는 문서는 저장하지 않는다', async () => {
    const answer = await middleware({ request: new Request('https://mongolia-milkyway.com/assets/Old-AbCd1234.js'), next: async () => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }) });
    assert.equal(answer.headers.get('Cache-Control'), 'no-store');
});
