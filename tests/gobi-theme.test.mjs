import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { buildSync } from 'esbuild';

const load = async (entry) => {
    const out = buildSync({ entryPoints: [entry], bundle: true, format: 'esm', write: false, platform: 'neutral', jsx: 'automatic' });
    return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);
};
const { dropDuration } = await load('src/components/theme-shared/themeProducts.ts');
const content = await load('src/components/theme-gobi/gobiContent.ts');
const shapes = await load('src/components/theme-gobi/gobiShapes.ts');

test('상품 이름 끝의 기간은 상품 기간과 같을 때만 뗀다', () => {
    assert.equal(dropDuration('남고비 사막앤초원 5박 6일 ', '5박 6일'), '남고비 사막앤초원');
    assert.equal(dropDuration('은하수 그랜드캐년 투어 5박6일', '5박 6일'), '은하수 그랜드캐년 투어');
    assert.equal(dropDuration('남고비 사막앤초원 5박 6일', '6박 7일'), '남고비 사막앤초원 5박 6일');
    assert.equal(dropDuration('고비 투어', ''), '고비 투어');
});

test('고비 소개 페이지가 쓰는 사진 파일이 모두 있다', () => {
    const { HERO, REASONS, PLACES, EXPERIENCES, DAY_STORY, NIGHT_STORY } = content;
    const photos = [...HERO.slides, ...REASONS, ...PLACES, ...EXPERIENCES, ...[DAY_STORY, NIGHT_STORY].flatMap((s) => s.columns.flat())];
    for (const { photo } of photos) for (const w of content.photoWidths(photo)) assert.ok(existsSync(`public${content.photoUrl(photo, w)}`), `${photo}-${w}`);
    const share = readFileSync('src/constants/gobiTheme.ts', 'utf8').match(/'(\/img\/[^']+)'/)[1];
    for (const path of [share, content.photoUrl('map-base', 1465), content.photoUrl('map-active', 1465)]) assert.ok(existsSync(`public${path}`), path);
    assert.equal(shapes.PLACE_CLIPS.length, PLACES.length);
});

test('고비만의 모양 규칙은 고비 소개 페이지 안에만 적용된다', () => {
    const css = readFileSync('src/components/theme-gobi/GobiTheme.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*\}/g, '').replace(/@media[^{]+\{/g, '');
    for (const [, selector] of css.matchAll(/([^{}]+)\{[^}]*\}/g)) assert.match(selector.trim(), /^(?:\.kvt)?\.kvt-gobi\b/, selector);
});
