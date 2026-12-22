import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { buildSync } from 'esbuild';

const load = async (entry) => {
    const out = buildSync({ entryPoints: [entry], bundle: true, format: 'esm', write: false, platform: 'neutral', jsx: 'automatic' });
    return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);
};
const { routeLabel, toThemeTour } = await load('src/components/theme-khuvsgul/khuvsgulProducts.ts');
const content = await load('src/components/theme-khuvsgul/khuvsgulContent.ts');

test('홉스굴 소개 페이지의 투어는 등록된 상품 값으로 만든다', () => {
    const stops = '칭기스칸공항|칭기스칸공항\n테를지 국립공원|테를지 국립공원\n에르데넷|에르데넷\n홉스굴 호수|홉스굴 호수|/a.jpg|50,100\n에르데넷|\n칭기스칸 국제공항|';
    assert.equal(routeLabel(stops), '테를지 - 에르데넷 - 홉스굴 - 에르데넷');
    assert.equal(routeLabel('어기 호수|\n무릉|\n홉스골 호수|'), '어기 호수 - 무릉 - 홉스골');
    const raw = { id: 'a', name: '훕스골 호수앤 테를지 투어', category: '홉스굴', price: 1390000, packageType: 'full', duration: '6박 7일', mainImages: [], tags: [],
        detailBlocks: [{ type: 'image', content: '/x.webp' }, { type: 'design', content: { templateId: 'horse-trek', values: { map_stops: stops } } }] };
    const tour = toThemeTour(raw);
    assert.equal(tour.route, '테를지 - 에르데넷 - 홉스굴 - 에르데넷');
    assert.equal(tour.stay, '고급 게르 숙박');
    assert.equal(tour.price, 1390000);
    assert.equal(toThemeTour({ ...raw, packageType: 'value' }).stay, '일반 게르 숙박');
    const winter = toThemeTour({ ...raw, name: '은하수 겨울왕국 투어(2027년 2월 21일출발)', detailBlocks: null });
    assert.deepEqual([winter.shortName, winter.stay, winter.route], ['은하수 겨울왕국 투어', '2027년 2월 21일 출발', '']);
});

test('소개 페이지가 쓰는 사진 파일이 모두 있다', () => {
    const photos = [...content.HERO.slides, ...content.REASONS, ...content.PLACES, ...content.EXPERIENCES, ...content.STORIES.flatMap((s) => s.columns.flat())];
    for (const { photo } of photos) for (const w of content.photoWidths(photo)) assert.ok(existsSync(`public${content.photoUrl(photo, w)}`), `${photo}-${w}`);
    const share = readFileSync('src/constants/khuvsgulTheme.ts', 'utf8').match(/'(\/img\/[^']+)'/)[1];
    for (const path of [share, content.photoUrl('map-base', 1450), content.photoUrl('map-active', 1450)]) assert.ok(existsSync(`public${path}`), path);
});

test('모양 규칙은 소개 페이지 안에만 적용된다', () => {
    const css = readFileSync('src/components/theme-khuvsgul/KhuvsgulTheme.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*\}/g, '').replace(/@media[^{]+\{/g, '');
    for (const [, selector] of css.matchAll(/([^{}]+)\{[^}]*\}/g)) assert.match(selector.trim(), /^\.kvt(?:-dialog)?\b/, selector);
});
