import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutBlocks, isLineStyle } from '../src/components/magazine/articleLayout.ts';

// 매거진 본문 정리(2026-12-01): 한 줄씩·가운데 정렬로 쓴 글을 잡지 글(문단·번호 제목·목록·체크리스트·인용)로 다시 짠다.
const c = 'ql-align-center';
const block = (tag, text, { cls = c, media = false, image = false, html } = {}) => {
    const inner = html ?? text;
    return { tag, cls, html: inner, text, media, image, outer: `<${tag}${cls ? ` class="${cls}"` : ''}>${inner}</${tag}>` };
};
const line = (text, opts) => block('p', text, opts);
const bold = (text) => line(text, { html: `<strong>${text}</strong>` });
const gap = () => line('');
const img = (src = '/a.webp') => block('p', '', { media: true, image: true, html: `<img src="${src}">` });
/** 가운데 정렬 줄 12개 + 빈 줄 3개 — 한 줄씩 쓰는 글로 보이게 하는 바탕 */
const filler = () => [gap(), ...Array.from({ length: 12 }, (_, i) => line(`바탕 줄 ${i}`)), gap(), gap()];
const tags = (html) => [...html.matchAll(/<(h2|h3|p|ol|ul|div|figure|blockquote)(?: class="([^"]*)")?>/g)].map((m) => m[2] ? `${m[1]}.${m[2]}` : m[1]);

test('한 줄씩 쓰는 글 알아보기: h3가 많은 글, 또는 가운데 정렬 줄이 대부분인 긴 글', () => {
    const h3s = Array.from({ length: 6 }, (_, i) => block('h3', `줄 ${i}`));
    assert.equal(isLineStyle(h3s), true);
    assert.equal(isLineStyle(h3s.slice(0, 5)), false, '소제목 몇 개는 그대로 소제목');
    assert.equal(isLineStyle(filler()), true);
    assert.equal(isLineStyle(filler().map((b) => ({ ...b, cls: '' }))), false, '왼쪽 정렬 일반 글');
});

test('빈 줄 사이의 줄은 왼쪽 정렬 문단 하나로 — 첫 문단은 도입 문단, 큰 글자·글자색은 뺀다', () => {
    const html = layoutBlocks([
        line('안녕하세요, 볼라입니다! 오늘은 겨울 몽골 여행을 준비하는 방법을 알아볼게요.', { html: '<span class="ql-size-large">안녕하세요, 볼라입니다! 오늘은 겨울 몽골 여행을 준비하는 방법을 알아볼게요.</span>' }),
        gap(),
        line('첫 줄', { html: '<span class="ql-size-large" style="color: rgb(107, 91, 214);">첫 줄</span>' }), line('둘째 줄'), gap(),
        line('다음 문단'), ...filler(),
    ]);
    assert.match(html, /^<p class="mw-lead"><span>안녕하세요, 볼라입니다! [^<]*<\/span><\/p><div class="mw-prose"><p><span>첫 줄<\/span> 둘째 줄<\/p><p>다음 문단<\/p>/);
    assert.doesNotMatch(html, /ql-align-center|ql-size-large|style=/);
});

test('구역 제목은 앞 이모지를 빼고 번호 제목으로, 느낌표로 끝나는 제목은 강조 문단으로, 굵은 한 줄은 소제목으로', () => {
    const html = layoutBlocks([
        ...filler(),
        block('h1', '🌡️ 몽골의 겨울은 얼마나 추울까요?', { html: '<strong style="color: red;">🌡️ 몽골의 겨울은 얼마나 추울까요?</strong>' }),
        gap(), bold('🧥 겨울 옷차림'), gap(), line('본문'),
        block('h1', '올겨울, 몽골을 만나세요!! ✨', { html: '<strong>올겨울, 몽골을 만나세요!! ✨</strong>' }),
    ]);
    assert.match(html, /<h2><strong>몽골의 겨울은 얼마나 추울까요\?<\/strong><\/h2>/);
    assert.match(html, /<h3><strong>겨울 옷차림<\/strong><\/h3>/);
    assert.match(html, /<p class="mw-emph"><strong>올겨울, 몽골을 만나세요!! ✨<\/strong><\/p>/);
});

test('글에 있는 패턴을 번호 목록·이름표·체크리스트·주의·인용·아이콘 목록으로', () => {
    const html = layoutBlocks([
        ...filler(),
        bold('👕 01 BASE LAYER · 기능성 내복'), line('땀을 배출해요.'),
        bold('🧶 02 MID LAYER · 플리스'), line('열을 지켜요.'), gap(),
        bold('🔋 보조배터리 : 빨리 닳아요'), bold('💄 립밤 : 건조해요'), gap(),
        bold('🧥 방한 의류'), line('☐ 기능성 내복'), line('☐ 방한 바지'), gap(),
        line('⚠️ 무리한 이동은 피하기'), gap(),
        line('"추위는 준비하면 견딜 수 있어요" 🥶', { html: '<strong>"추위는 준비하면 견딜 수 있어요"</strong> 🥶' }), gap(),
        bold('🍯 짐 싸기 꿀팁'), bold('🔦 손전등은 가까이!'), bold('🔋 배터리는 완충!'), bold('🧥 겉옷은 맨 위에!'),
    ]);
    assert.deepEqual(tags(html).filter((t) => !t.startsWith('p') && t !== 'div.mw-prose'), [
        'ol.mw-steps', 'ul.mw-kv', 'div.mw-check', 'ul', 'ul.mw-warn', 'blockquote.mw-quote', 'h2', 'ul.mw-icons',
    ]);
    assert.match(html, /<li><p class="mw-step-t"><strong>BASE LAYER · 기능성 내복<\/strong><\/p><p class="mw-step-d">땀을 배출해요.<\/p><\/li>/);
    assert.match(html, /<li><span class="mw-kv-k">보조배터리<\/span><span class="mw-kv-v">빨리 닳아요<\/span><\/li>/);
    assert.match(html, /<div class="mw-check"><p class="mw-check-t">방한 의류<\/p><ul><li>기능성 내복<\/li><li>방한 바지<\/li><\/ul><\/div>/);
    assert.match(html, /<blockquote class="mw-quote"><p>"추위는 준비하면 견딜 수 있어요"<\/p><\/blockquote>/);
    assert.match(html, /<li><span class="mw-ico" aria-hidden="true">🔦<\/span><span><strong>손전등은 가까이!<\/strong><\/span><\/li>/);
});

test('사진은 figure로, 📷 줄은 옆 사진의 설명으로, 출처 아래는 출처 상자로, 주소는 링크로', () => {
    const html = layoutBlocks([
        ...filler(),
        img('/a.webp'), line('📷 눈 덮인 초원'), gap(),
        line('📷 다음 사진 설명'), gap(), img('/b.webp'), gap(),
        line('👉 http://pf.kakao.com/chat'), gap(),
        bold('출처'), line('미 국무부 여행정보'), line('WHO 자료'),
    ]);
    assert.match(html, /<figure class="mw-figure"><img src="\/a.webp"><figcaption>눈 덮인 초원<\/figcaption><\/figure>/);
    assert.match(html, /<figure class="mw-figure"><img src="\/b.webp"><figcaption>다음 사진 설명<\/figcaption><\/figure>/);
    assert.match(html, /<p class="mw-link">👉 <a href="http:\/\/pf.kakao.com\/chat" rel="noopener">http:\/\/pf.kakao.com\/chat<\/a><\/p>/);
    assert.match(html, /<div class="mw-sources"><p class="mw-sources-t">출처<\/p><ul><li>미 국무부 여행정보<\/li><li>WHO 자료<\/li><\/ul><\/div>$/);
});

test('슬라이더·목록 같은 블록은 그대로, 일반 글은 빈 문단만 빼고 h1을 h2로', () => {
    const slider = { ...block('div', '', { cls: 'magazine-slider', media: true }), outer: '<div class="magazine-slider" data-images="a,b"></div>' };
    assert.match(layoutBlocks([...filler(), slider]), /<div class="magazine-slider" data-images="a,b"><\/div>$/);
    const plain = [block('h1', '제목', { cls: '' }), block('h3', '소제목', { cls: '' }), block('p', '본문입니다.', { cls: '' }), block('p', ' ', { cls: '' }), block('p', '다음 문단.', { cls: '' })];
    assert.equal(layoutBlocks(plain), '<h2>제목</h2><h3>소제목</h3><p>본문입니다.</p><p>다음 문단.</p>');
});
