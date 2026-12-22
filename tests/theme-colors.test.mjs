import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(`src/components/${path}`, 'utf8').toLowerCase();
const shared = read('theme-shared/ThemePage.css');
const gobi = read('theme-gobi/GobiTheme.css');

// 오너 지정(2026-12-22): 테마 소개 페이지는 보내 준 디자인의 색 그대로 나와야 한다.
test('테마 소개 페이지는 디자인의 색을 쓴다', () => {
    for (const c of ['#0b2e4f', '#4a6170', '#3c5566', '#5a6b76', '#24465c', '#01796a', '#029f85', '#a9e6da', '#ddf1ec', '#01695a', '#f3f7f8', '#cfe3ec', '#dce8ee', '#8fa6b3']) assert.ok(shared.includes(c), `홉스굴 ${c}`);
    for (const c of ['#3a2114', '#6a4c38', '#b8431a', '#d2501f', '#e0622f', '#ffd79a', '#fadfc0', '#8a3110', '#a53c16', '#fffcf6', '#7a2f12', '#fffbf3', '#fff5e3', '#f1cd97', '#d9a66a', '#f9e3bf', '#ffc65c', '#e3cdb9']) assert.ok(gobi.includes(c), `고비 ${c}`);
});

test('테마 소개 페이지에 사이트 네이비·민트가 섞이지 않는다', () => {
    const parts = [shared, gobi, ...['theme-shared/ThemeParts.tsx', 'theme-gobi/GobiTheme.tsx', 'theme-khuvsgul/KhuvsgulTheme.tsx'].map(read)].join('\n');
    for (const c of ['#0a1f2e', '#4d5159', '#067661', '#12b28c', '#d2f9e9', '#a8f2d7', '#f7f8fa', '#032b25']) assert.ok(!parts.includes(c), c);
});

test('고비는 홉스굴이 정한 색 이름을 모두 덮는다', () => {
    const names = (css, start) => [...css.slice(css.indexOf(start)).split('}')[0].matchAll(/(--[\w-]+):/g)].map((m) => m[1]);
    const base = names(shared, '.kvt,.kvt-dialog{');
    assert.ok(base.length > 10);
    assert.deepEqual(names(gobi, '.kvt-gobi:is(.kvt,.kvt-dialog){').sort(), base.sort());
});
