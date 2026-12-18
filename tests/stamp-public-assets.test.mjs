import test from 'node:test';
import assert from 'node:assert/strict';
import { stampHtml } from '../scripts/stamp-public-assets.mjs';

test('빌드한 정적 문서의 공용 CSS·JS 주소에만 내용 버전을 붙인다', () => {
    const versionOf = name => ({ 'admin-tools.css': 'aaaa', 'presets.js': 'bbbb', 'quote-day-editor.js': 'cccc' })[name] || null;
    const html = ['<link rel="stylesheet" href="/admin-tools.css">', '<script src="presets.js"></script>', '<script src="/quote-day-editor.js" defer></script>',
        '<script src="/lodging.f3c00aad8ec7.js"></script>', '<link href="https://cdn.jsdelivr.net/x/pretendard.css">', '<script src="/missing.js"></script>',
        '<a href="/내견적?t=abc">링크</a>', '<script src="/admin-tools.css?v=old"></script>'].join('\n');
    const out = stampHtml(html, versionOf).split('\n');
    assert.equal(out[0], '<link rel="stylesheet" href="/admin-tools.css?v=aaaa">');
    assert.equal(out[1], '<script src="presets.js?v=bbbb"></script>');
    assert.equal(out[2], '<script src="/quote-day-editor.js?v=cccc" defer></script>');
    assert.deepEqual(out.slice(3), html.split('\n').slice(3), '해시 이름·외부 주소·없는 파일·고객 링크·이미 버전이 있는 주소는 그대로');
});

test('모듈 import 주소에도 버전을 붙여, 문서 안에서 부르는 JS가 예전 캐시로 남지 않는다', () => {
    const versionOf = name => ({ 'quote-vehicles.js': 'dddd', 'document-safe.js': 'eeee' })[name] || null;
    const html = ['import { loadQuoteVehicles } from "/quote-vehicles.js";', "import { esc } from './document-safe.js';",
        'const m = await import("/quote-vehicles.js");', 'import x from "/lodging.f3c00aad8ec7.js";', 'import y from "https://cdn.example.com/a.js";',
        'import z from "/missing.js";', 'import w from "dompurify.js";'].join('\n');
    const out = stampHtml(html, versionOf).split('\n');
    assert.equal(out[0], 'import { loadQuoteVehicles } from "/quote-vehicles.js?v=dddd";');
    assert.equal(out[1], "import { esc } from './document-safe.js?v=eeee';");
    assert.equal(out[2], 'const m = await import("/quote-vehicles.js?v=dddd");');
    assert.deepEqual(out.slice(3), html.split('\n').slice(3), '해시 이름·외부 주소·없는 파일·이름만 쓴 모듈은 그대로');
});
