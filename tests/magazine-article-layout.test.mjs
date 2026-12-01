import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutBlocks, isLineStyle } from '../src/components/magazine/articleLayout.ts';

// 매거진 본문 정리(2026-12-01): 한 줄씩 ‘제목 3’으로 쓴 글을 문단으로 묶고, 빈 줄·소제목 점이 줄마다 붙지 않게 한다.
const block = (tag, text, { cls = '', media = false, html } = {}) => {
    const inner = html ?? text;
    return { tag, cls, html: inner, text, media, outer: `<${tag}${cls ? ` class="${cls}"` : ''}>${inner}</${tag}>` };
};
const c = 'ql-align-center';
const lines = (n, start = 1) => Array.from({ length: n }, (_, i) => block('h3', `줄 ${start + i}`, { cls: c }));

test('본문 h3가 6줄 이상이고 문단보다 많으면 한 줄씩 쓰는 글로 본다', () => {
    assert.equal(isLineStyle(lines(6)), true);
    assert.equal(isLineStyle(lines(5)), false, '소제목 몇 개는 그대로 소제목');
    assert.equal(isLineStyle([...lines(6), ...Array.from({ length: 7 }, (_, i) => block('p', `문단 ${i}`))]), false, '문단이 더 많으면 일반 글');
});

test('빈 줄 사이의 줄은 한 문단(mw-para)으로 묶이고 빈 줄은 사라진다', () => {
    const html = layoutBlocks([...lines(2), block('h3', ' ', { cls: c }), ...lines(4, 3), block('p', ' ')]);
    assert.equal((html.match(/class="mw-para ql-align-center"/g) || []).length, 2);
    assert.equal((html.match(/class="mw-line ql-align-center"/g) || []).length, 6);
    assert.doesNotMatch(html, /<h3/, '줄은 더 이상 소제목(점·목차)이 아니다');
    assert.match(html, /^<div class="mw-para ql-align-center"><span class="mw-line ql-align-center">줄 1<\/span><span class="mw-line ql-align-center">줄 2<\/span><\/div>/);
});

test('h1은 번호 붙는 구역 제목 h2로, 사진만 든 줄은 사진 문단으로, 슬라이더·목록은 그대로', () => {
    const img = block('h3', '', { cls: c, media: true, html: '<img src="/a.webp">' });
    const slider = { ...block('div', '', { cls: 'magazine-slider', media: true }), outer: '<div class="magazine-slider" data-images="a,b"></div>' };
    const list = block('ol', '항목', { html: '<li>항목</li>' });
    const html = layoutBlocks([img, ...lines(6), block('h1', '구역 제목', { cls: c, html: '<strong>구역 제목</strong>' }), slider, list]);
    assert.match(html, /^<p class="ql-align-center"><img src="\/a.webp"><\/p>/);
    assert.match(html, /<h2 class="ql-align-center"><strong>구역 제목<\/strong><\/h2>/);
    assert.match(html, /<div class="magazine-slider" data-images="a,b"><\/div>/);
    assert.match(html, /<ol><li>항목<\/li><\/ol>$/);
});

test('일반 글의 소제목 h3와 문단은 그대로 두고 빈 문단만 뺀다', () => {
    const blocks = [block('h3', '소제목'), block('p', '본문입니다.'), block('p', ' '), block('p', '다음 문단.')];
    assert.equal(layoutBlocks(blocks), '<h3>소제목</h3><p>본문입니다.</p><p>다음 문단.</p>');
});
