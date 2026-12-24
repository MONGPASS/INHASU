// 빌드 뒤 dist/index.html에 ‘주소 → 그 화면이 쓰는 코드·모양 파일’ 표를 적는다(2026-12-23 속도 개선).
// 서버(functions/lib/pageBoot.ts)가 이 표로 첫 문서에 modulepreload를 넣어, 화면 코드를 차례로가 아니라 한꺼번에 받게 한다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const page = name => `src/pages/${name}.tsx`;
const theme = (folder, file) => [page('CategoryPage'), 'src/components/theme-shared/LandTheme.tsx', `src/components/theme-${folder}/${file}.ts`];
export const ROUTES = {
    '/products': [page('TourProducts')],
    '/products/:id': [page('ProductDetail')],
    '/category/khuvsgul': [page('CategoryPage'), 'src/components/theme-khuvsgul/KhuvsgulTheme.tsx'],
    '/category/gobi': theme('gobi', 'gobiContent'),
    '/category/central': theme('central', 'centralContent'),
    '/category/trekking': theme('trekking', 'trekkingContent'),
    '/category/corporate': theme('corporate', 'corporateContent'),
    '/category/horse-riding-tour': theme('horse', 'horseContent'),
    '/category/:slug': [page('CategoryPage')],
    '/travel-guide': [page('TravelGuide')],
    '/travel-guide/all': [page('GuideAllPage')],
    '/travel-guide/blog': [page('GuideBlogPage')],
    '/travel-guide/videos': [page('GuideVideosPage')],
    '/travel-guide/lodging': [page('GuideLodgingPage')],
    '/travel-guide/:id': [page('TravelGuideDetail')],
    '/calendar-2027': [page('Calendar2027')],
    '/reviews': [page('UserReviews')],
    '/reviews/:id': [page('ReviewDetail')],
    '/custom-estimate/intro': [page('CustomEstimateIntro')],
    '/faq': [page('FAQ')],
    '/about': [page('About')],
    '/promotions': [page('Promotions')],
};

/** 정적 import를 끝까지 따라가 모은 파일(첫 화면 묶음이 이미 부르는 것은 뺀다) */
export function routeAssets(manifest, routes = ROUTES, entry = 'index.html') {
    const collect = (key, seen = new Set(), out = new Set()) => {
        const item = manifest[key];
        if (!item) throw new Error(`빌드 결과에 ${key} 가 없습니다`);
        if (seen.has(key)) return out;
        seen.add(key);
        out.add(`/${item.file}`);
        for (const css of item.css || []) out.add(`/${css}`);
        for (const next of item.imports || []) collect(next, seen, out);
        return out;
    };
    const base = collect(entry), files = [], table = {};
    for (const [route, sources] of Object.entries(routes)) {
        const own = new Set(sources.flatMap(source => [...collect(source)]).filter(file => !base.has(file)));
        table[route] = [...own].map(file => {
            if (!files.includes(file)) files.push(file);
            return files.indexOf(file);
        });
    }
    return { files, routes: table };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
    const dist = fileURLToPath(new URL('../dist/', import.meta.url));
    const manifestFile = path.join(dist, '.vite', 'manifest.json');
    const table = routeAssets(JSON.parse(fs.readFileSync(manifestFile, 'utf8')));
    const file = path.join(dist, 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    const tag = `<script id="mw-route-assets" type="application/json">${JSON.stringify(table)}</script>`;
    const after = html.replace('</head>', () => `${tag}\n</head>`);
    if (after === html) throw new Error('dist/index.html에 </head>가 없습니다');
    fs.writeFileSync(file, after);
    fs.unlinkSync(manifestFile);
    fs.rmdirSync(path.dirname(manifestFile));
    console.log(`route-assets: 화면 ${Object.keys(table.routes).length}개의 파일 ${table.files.length}개를 적었습니다.`);
}
