import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeSpaces } from '../src/components/magazine/articleHtml.ts';
import { isAllowedVideoSrc } from '../src/components/magazine/sanitizeArticle.ts';

// 매거진 글 서식 그대로 발행(2026-12-13): 글쓰기에서 보이는 글씨 크기·정렬·빈 줄이 고객 화면에도 그대로 나온다.
const read = (p) => readFileSync(p, 'utf8');

test('글쓰기 편집기와 고객 상세가 같은 본문 서식 파일 하나를 쓴다', () => {
    const css = read('src/styles/magazineBody.css');
    assert.match(read('src/pages/AdminMagazineManage.tsx'), /import '\.\.\/styles\/magazineBody\.css';/);
    assert.match(read('src/pages/TravelGuideDetail.tsx'), /import '\.\.\/styles\/magazineBody\.css';/);
    // 규칙 하나가 편집기(.ql-editor)와 고객 화면(.mw-rich)을 함께 가리킨다
    for (const tag of ['h1', 'h2', 'h3']) {
        assert.match(css, new RegExp(`:is\\(\\.mw-rich, \\.mgx-quill \\.ql-container \\.ql-editor\\) ${tag} \\{ font-size: \\d+px; \\}`));
    }
    assert.match(css, /font-family: 'Pretendard'/);
    // 편집기 본문 폭 = PC 고객 화면 본문 폭(700px)
    assert.match(css, /max-width: calc\(700px \+ 64px\)/);
    assert.match(read('src/components/magazine-desktop/MagazineArticleDesktop.tsx'), /maxWidth: 700 \}\}>\s*<div ref=\{bodyRef\} className="mw-article-body">/);
});

test('고객 화면은 글을 다시 짜지 않고, 예전 잡지 글 규칙(번호 제목 등)도 남아 있지 않다', () => {
    const page = read('src/pages/TravelGuideDetail.tsx');
    assert.doesNotMatch(page, /layoutArticleHtml|articleLayout/);
    assert.match(page, /prepareArticleHtml\(magData\.content/);
    assert.match(page, /className="mw-rich" dangerouslySetInnerHTML=\{\{ __html: sanitizeArticleHtml\(htmlBuffer\)/);
    const site = read('src/index.css');
    assert.doesNotMatch(site, /\.mw-article|\.mw-guide|counter\(mwsec/);
});

test('저장 때 &nbsp;가 된 띄어쓰기는 보통 띄어쓰기로 — 연달아 친 공백 개수는 지킨다', () => {
    assert.equal(normalizeSpaces('몽골\u00a0여행\u00a0준비'), '몽골 여행 준비');
    assert.equal(normalizeSpaces('a\u00a0\u00a0\u00a0b'), 'a\u00a0\u00a0 b');
    assert.equal(normalizeSpaces('공백 없음'), '공백 없음');
});

test('글쓰기의 동영상(유튜브·비메오)만 고객 화면에 남긴다', () => {
    assert.equal(isAllowedVideoSrc('https://www.youtube.com/embed/abc'), true);
    assert.equal(isAllowedVideoSrc('https://player.vimeo.com/video/1'), true);
    assert.equal(isAllowedVideoSrc('http://www.youtube.com/embed/abc'), false);
    assert.equal(isAllowedVideoSrc('https://evil.example/embed'), false);
    assert.equal(isAllowedVideoSrc(null), false);
});
