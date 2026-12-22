import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(`src/components/${path}`, 'utf8').toLowerCase();
const files = ['theme-shared/ThemePage.css', 'theme-shared/ThemeParts.tsx', 'theme-shared/LandTheme.tsx', 'theme-shared/HeroHills.tsx', 'theme-khuvsgul/KhuvsgulTheme.tsx'];
const all = files.map(read).join('\n');

// 오너 지정(2026-12-22): 테마 소개 페이지는 보내 준 디자인(화이트 버전)의 색 그대로 나와야 한다.
const DESIGN = ['#fff', '#16191d', '#5d646b', '#12b28c', '#f4f6f8', '#eceff2', '#e9edf0', '#e4e7ea', '#dde2e6', '#2a2f35', '#4a5159',
    // 홉스굴 지도 위의 배와 호수 이름, 모닥불 불티
    '#dce8ee', '#ff8a57', '#e8703e', '#0b4f78', '#ffb45c'];

test('테마 소개 페이지는 디자인의 색만 쓴다', () => {
    const used = new Set(all.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/g));
    assert.deepEqual([...used].sort(), [...DESIGN].sort());
});

test('글자·강조·바탕 색이 디자인 값이다', () => {
    const css = read(files[0]);
    for (const [name, value] of Object.entries({ text: '#16191d', sub: '#5d646b', accent: '#12b28c', page: '#fff', soft: '#f4f6f8', line: '#e4e7ea' })) assert.match(css, new RegExp(`--${name}:${value}\\b`), name);
});
