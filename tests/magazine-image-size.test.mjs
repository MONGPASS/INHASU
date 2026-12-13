import test from 'node:test';
import assert from 'node:assert/strict';

// 매거진 글쓰기 사진 크기(2026-12-01): 사진 폭은 본문 폭 대비 %(10~100)로 저장하고 보여 준다.
import { imageWidthPercent } from '../src/components/admin/magazine/imageSize.ts';

test('width가 %면 그 값, px면 본문 폭 대비, 없으면 보이는 폭으로 계산하고 10~100으로 자른다', () => {
    assert.equal(imageWidthPercent('50%', 300, 750), 50);
    assert.equal(imageWidthPercent('375', 375, 750), 50);
    assert.equal(imageWidthPercent('375px', 375, 750), 50);
    assert.equal(imageWidthPercent(null, 600, 750), 80);
    assert.equal(imageWidthPercent('3%', 20, 750), 10);
    assert.equal(imageWidthPercent('2000', 750, 750), 100);
    assert.equal(imageWidthPercent(null, 0, 0), 100);
});

test('글쓰기 화면이 사진 크기 도구를 끼우고, 고객 화면이 가운데 정렬 사진을 가운데에 둔다', async () => {
    const { readFileSync } = await import('node:fs');
    const page = readFileSync('src/pages/AdminMagazineManage.tsx', 'utf8');
    assert.match(page, /<MagazineImageSizer getQuill=\{getQuill\} find=\{findBlot\}/);
    // 사진은 줄 안에 놓여(display: inline) 그 줄의 가운데·오른쪽 정렬을 따른다 — 글쓰기와 고객 화면이 같은 규칙(magazineBody.css)
    const body = readFileSync('src/styles/magazineBody.css', 'utf8');
    assert.match(body, /\.ql-align-center \{ text-align: center; \}/);
    assert.match(body, /\) img \{\s*display: inline;/);
});
