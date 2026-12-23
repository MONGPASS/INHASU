import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { buildSync } from 'esbuild';

const load = async (entry) => {
    const out = buildSync({ entryPoints: [entry], bundle: true, format: 'esm', write: false, platform: 'neutral', jsx: 'automatic' });
    return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);
};
const { dropDuration } = await load('src/components/theme-shared/themeProducts.ts');
const { HORSE_THEME, HORSE_TOURS, THEME_LINKS, THEME_MENU_LABEL, THEME_SHARE_IMAGES, horseTours, isThemePath } = await load('src/constants/themePages.ts');
const THEMES = await Promise.all(['gobi', 'central', 'horse', 'trekking', 'corporate'].map(async (name) => Object.values(await load(`src/components/theme-${name}/${name}Content.ts`)).find((v) => v.photos && v.hero)));

test('상품 이름 끝의 기간은 상품 기간과 같을 때만 뗀다', () => {
    assert.equal(dropDuration('남고비 사막앤초원 5박 6일 ', '5박 6일'), '남고비 사막앤초원');
    assert.equal(dropDuration('은하수 그랜드캐년 투어 5박6일', '5박 6일'), '은하수 그랜드캐년 투어');
    assert.equal(dropDuration('은하수 체체궁산+야마트산+열트산(3박4일)', '3박 4일'), '은하수 체체궁산+야마트산+열트산');
    assert.equal(dropDuration('남고비 사막앤초원 5박 6일', '6박 7일'), '남고비 사막앤초원 5박 6일');
    assert.equal(dropDuration('고비 투어', ''), '고비 투어');
});

test('테마 소개 페이지가 쓰는 사진 파일이 모두 있고 구역마다 개수가 맞다', () => {
    for (const { key, photos, hero, reasons, places, exps, day, evening } of THEMES) {
        assert.deepEqual([hero.slides, reasons.items, places.items, places.clips, exps.items].map((x) => x.length), [4, 4, 6, 6, 6], key);
        const used = [...hero.slides, ...reasons.items, ...places.items, ...exps.items, ...[day, evening].flatMap((s) => s.columns.flat())];
        for (const { photo, alt } of used) {
            assert.ok(alt, `${key} ${photo} 설명`);
            for (const w of photos.widths(photo)) assert.ok(existsSync(`public${photos.url(photo, w)}`), `${key} ${photo}-${w}`);
        }
        for (const name of ['map-base', 'map-active']) assert.ok(existsSync(`public${photos.url(places.mapDir ? `${places.mapDir}/${name}` : name, 1465)}`), `${key} ${name}`);
    }
    for (const path of Object.values(THEME_SHARE_IMAGES)) assert.ok(existsSync(`public${path}`), path);
});

test('검색에 내보내는 테마 소개 글은 화면에 보이는 문구와 같다', async () => {
    const { THEME_SEO, QUOTE_INTRO_SEO } = await load('src/constants/publicPageSeo.ts');
    const khuvsgul = await load('src/components/theme-khuvsgul/khuvsgulContent.ts');
    const screens = {
        khuvsgul: { title: khuvsgul.HERO.title, items: khuvsgul.PLACES },
        ...Object.fromEntries(THEMES.map((t) => [t.key === 'horse' ? HORSE_THEME.id : t.key, { title: t.hero.title, items: t.key === 'corporate' ? t.exps.items : t.places.items }])),
    };
    assert.deepEqual(Object.keys(screens).sort(), Object.keys(THEME_SEO).sort());
    for (const [id, { title, items }] of Object.entries(screens)) {
        assert.equal(THEME_SEO[id].heading, title, id);
        assert.deepEqual(THEME_SEO[id].list, items.map((x) => [x.name, x.lines.filter(Boolean).join(' ')]), id);
    }
    const intro = readFileSync('src/components/estimate-intro/quoteIntroContent.ts', 'utf8');
    assert.ok(intro.includes(`QUOTE_INTRO_PATH = '${QUOTE_INTRO_SEO.path}'`));
    for (const [label, desc] of QUOTE_INTRO_SEO.reasons) assert.ok(intro.includes(`label: '${label}', desc: '${desc}'`), label);
    for (const step of QUOTE_INTRO_SEO.steps) assert.ok(intro.includes(`title: '${step}'`), step);
});

test('승마 테마는 판매 중인 승마 투어를 정한 순서대로 보여 준다', () => {
    const [first, second] = Object.keys(HORSE_TOURS);
    assert.deepEqual(horseTours([{ id: second }, { id: 'other' }, { id: first }]).map((p) => p.id), [first, second]);
    const horse = THEMES.find((t) => t.key === 'horse');
    const [tour] = horse.tours.arrange([{ id: first, shortName: '겨울 투어', stay: '고급 게르 숙박' }]);
    assert.equal(tour.stay, `승마 · ${HORSE_TOURS[first]}`);
    assert.equal(tour.tag, '겨울');
    assert.ok(THEME_LINKS.some((t) => t.path === `/category/${HORSE_THEME.id}`));
});

test('트레킹 테마는 골프 상품을 뒤에 둔다', () => {
    const tours = THEMES.find((t) => t.key === 'trekking').tours.arrange([{ id: 'g', shortName: '은하수 골프 36홀', stay: 's' }, { id: 'prod-1797260316881', shortName: '열트산', stay: 's' }]);
    assert.deepEqual(tours.map((t) => [t.tag, t.stay]), [['트레킹', '트레킹 3회 · 14시간'], ['골프', 's']]);
});

test('모양 규칙은 소개 페이지 안에만 적용된다', () => {
    const css = readFileSync('src/components/theme-shared/ThemePage.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\{[^}]*\}/g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*\}/g, '').replace(/@media[^{]+\{/g, '');
    for (const [, selector] of css.matchAll(/([^{}]+)\{[^}]*\}/g)) for (const one of selector.trim().split(/,(?![^(]*\))/)) assert.match(one.trim(), /^\.kvt(?:-lake|-dialog)?\b/, selector);
});

test('PC·휴대폰 하단 ‘여행 상품’에 테마 소개 페이지가 모두 있고 주소가 실제 페이지와 같다', () => {
    const page = readFileSync('src/components/theme-shared/themeViews.tsx', 'utf8');
    const footer = readFileSync('src/components/layout-desktop/DesktopFooter.tsx', 'utf8');
    const map = page.slice(page.indexOf('const THEMES'), page.indexOf('};', page.indexOf('const THEMES')));
    const themes = [...map.matchAll(/^    (?:(\w+)|\[HORSE_THEME\.id\]): /gm)].map((m) => m[1] || 'horse-riding-tour').sort();
    const links = THEME_LINKS.map((t) => t.path.replace('/category/', '')).sort();
    assert.equal(themes.length, 6);
    assert.deepEqual(links, themes);
    assert.match(footer, /\.\.\.THEME_LINKS/, 'PC 바닥'); assert.match(footer, /THEME_LINKS\.map/, '휴대폰 바닥');
});

test('상단 ‘여행지별상품’은 PC·휴대폰·견적 고객 페이지가 같은 여섯 링크를 쓴다', () => {
    assert.equal(THEME_MENU_LABEL, '여행지별상품');
    assert.ok(isThemePath('/category/gobi') && !isThemePath('/category/other') && !isThemePath('/products'));
    const read = (path) => readFileSync(path, 'utf8');
    assert.match(read('src/components/layout-desktop/DesktopHeader.tsx'), /\{THEME_MENU_LABEL\}[\s\S]*THEME_LINKS\.map/);
    assert.match(read('src/components/mobile/ThemeLinkGrid.tsx'), /THEME_LINKS\.map/);
    for (const file of ['MobileShell', 'MobileMenuSheet']) assert.match(read(`src/components/mobile/${file}.tsx`), /<ThemeLinkGrid /, file);
    const chrome = read('public/site-chrome.js');
    assert.ok(chrome.includes(`var THEME_LINKS = [${THEME_LINKS.map((t) => `["${t.label}", "${t.path}"]`).join(', ')}];`));
    assert.match(chrome, /data-sc="themes"[^>]*>여행지별상품</);
});
