// 고객 사이트 ‘홈 화면에 추가’(2026-12-02): 앱 정보·아이콘·서비스 워커·관리자 앱과의 구분.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const pngSize = path => {
    const buf = fs.readFileSync(new URL('../public' + path, import.meta.url));
    assert.equal(buf.subarray(1, 4).toString('latin1'), 'PNG', `${path}는 PNG`);
    return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
};

test('고객 앱 정보: 이름·시작 주소·앱처럼 열기·아이콘 크기', () => {
    const m = JSON.parse(read('public/site.webmanifest'));
    assert.equal(m.name, '몽골리아 은하수');
    assert.equal(m.start_url, '/');
    assert.equal(m.scope, '/');
    assert.equal(m.display, 'standalone');
    for (const icon of m.icons) assert.equal(pngSize(icon.src), icon.sizes, icon.src);
    const sizes = m.icons.filter(i => i.purpose === 'any').map(i => i.sizes);
    assert.ok(sizes.includes('192x192') && sizes.includes('512x512'), '설치에 필요한 192·512 아이콘');
    assert.ok(m.icons.some(i => i.purpose === 'maskable'), 'Android 둥근 아이콘용');
    assert.equal(pngSize('/img/brand/site-app-180.png'), '180x180', 'iPhone 아이콘');
});

test('index.html은 고객 앱 정보를 걸고, 관리자 화면은 같은 자리를 관리자 값으로 바꾼다', () => {
    const html = read('index.html');
    assert.match(html, /<link rel="manifest" href="\/site\.webmanifest" data-app-manifest/);
    assert.match(html, /<link rel="apple-touch-icon" href="\/img\/brand\/site-app-180\.png" data-app-icon/);
    assert.match(html, /name="apple-mobile-web-app-title" content="몽골리아 은하수" data-app-title/);
    const hook = read('src/components/admin/ui/useAdminInstallMeta.ts');
    for (const mark of ['data-app-manifest', 'data-app-icon', 'data-app-title']) assert.ok(hook.includes(mark), mark);
    assert.ok(hook.includes('/admin.webmanifest'));
    assert.equal(JSON.parse(read('public/admin.webmanifest')).start_url, '/admin');
});

test('서비스 워커는 요청을 가로채거나 저장하지 않는다', () => {
    const sw = read('public/sw.js');
    assert.doesNotMatch(sw, /addEventListener\(\s*['"]fetch['"]/, 'fetch 처리 없음(고객 문서·API·관리자는 늘 네트워크)');
    assert.doesNotMatch(sw, /caches\./, '캐시 저장 없음');
    const main = read('src/main.tsx');
    assert.ok(main.includes('initAppInstall()'), '설치 신호를 앱 시작 때 듣는다');
});

test('설치 안내 띠는 로고 머리가 있는 휴대폰 화면에 붙는다', () => {
    const shell = read('src/components/mobile/MobileShell.tsx');
    assert.match(shell, /\{brandHeader && <AppInstallBanner \/>\}/);
    const banner = read('src/components/mobile/AppInstallBanner.tsx');
    assert.ok(banner.includes('앱으로 받기'));
    assert.ok(banner.includes('isStandalone()'), '이미 앱으로 열었으면 숨김');
});
