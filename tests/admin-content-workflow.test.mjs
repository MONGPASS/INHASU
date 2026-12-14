import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';

// Exercise the shipped component event handlers with deterministic hooks. The
// HTTP/upload adapters are deferred; no DOM, browser or external service is used.
// 우리 관리자 부품·아이콘(components/admin/ui)은 이름 문자열로 바꿔 얕게 그린다(부품 안쪽은 그리지 않는다).
const PAGES = ['src/pages/AdminBannerManage.tsx', 'src/pages/AdminCategoryManage.tsx'];
// 홈 화면 관리가 끼워 쓰는 새 홈 편집 부품(테마 줄·PICK·혜택 배너)도 같은 부품 모음을 '../ui'로 가져온다.
const HOME_PARTS = ['src/components/admin/home/HomeThemeSlotsEditor.tsx', 'src/components/admin/home/HomeBandsEditor.tsx', 'src/components/admin/home/HomeVideosEditor.tsx', 'src/components/admin/home/SlotProductPicker.tsx', 'src/components/admin/category/CategoryQuickPanel.tsx'];
const namedImports = (from, files = PAGES) => [...new Set(files.flatMap(file => [...readFileSync(file, 'utf8').matchAll(new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*'${from}'`, 'g'))]
    .flatMap(m => m[1].split(',').map(name => name.trim()).filter(name => name && !name.startsWith('type ')))))];
const stubModule = names => names.map(name => name === 'cx' ? `export const cx=(...a)=>a.filter(Boolean).join(' ');` : `export const ${name}='${name}';`).join('');
const result = await build({ stdin: { contents: `
    export { AdminBannerManage } from './src/pages/AdminBannerManage';
    export { AdminCategoryManage, CategoryModal } from './src/pages/AdminCategoryManage';
`, resolveDir: process.cwd(), loader: 'tsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', write: false, loader: { '.css': 'empty' },
    plugins: [{ name: 'content-event-fixture', setup(builder) {
        builder.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-router-dom$/ }, args => ({ path: args.path, namespace: 'fixture' }));
        builder.onResolve({ filter: /\/(AdminLayout|Icon|api|upload|adminFeedback)$/ }, args => ({ path: args.path.split('/').at(-1), namespace: 'fixture' }));
        builder.onResolve({ filter: /\/components\/admin\/ui$|^\.\.\/ui$/ }, () => ({ path: 'admin-ui', namespace: 'fixture' }));
        builder.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({ loader: 'js', contents:
            path === 'react' ? `export const useState=(...a)=>globalThis.h.useState(...a),useRef=(...a)=>globalThis.h.useRef(...a),useEffect=(...a)=>globalThis.h.useEffect(...a),useCallback=(...a)=>globalThis.h.useCallback(...a),useMemo=(f)=>f();export default {useState,useRef,useEffect,useCallback,useMemo};`
            : path === 'react/jsx-runtime' ? `export const Fragment='fragment';export const jsx=(type,props,key)=>({type,props,key});export const jsxs=jsx;`
            : path === 'react-router-dom' ? `export const useBlocker=predicate=>{globalThis.h.predicate=predicate;return globalThis.h.blocker};`
            : path === 'AdminLayout' ? `export const AdminLayout='layout';`
            : path === 'admin-ui' ? stubModule([...new Set([...namedImports('../components/admin/ui'), ...namedImports('../ui', HOME_PARTS)])])
            : path === 'Icon' ? `export const Icon='icon';export const MaterialIcon='icon';`
            : path === 'adminFeedback' ? `export const adminNotify=()=>{};export const adminConfirm=async m=>(typeof window!=='undefined'&&window.confirm?!!window.confirm(typeof m==='string'?m:m.message):true);`
            : path === 'api' ? `export const api=new Proxy({}, {get:(_,key)=>globalThis.adapters.api[key]});`
            : `export const uploadImage=(...args)=>globalThis.adapters.upload(...args);` }));
    } }],
});
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
const tick = () => new Promise(setImmediate);
// 안내 상자의 버튼(actions)도 찾을 수 있게 그 칸까지 내려간다.
const nodes = root => !root || typeof root !== 'object' ? [] : Array.isArray(root) ? root.flatMap(nodes) : [root, ...nodes(root.props?.children), ...nodes(root.props?.actions)];
const find = (root, predicate) => { const node = nodes(root).find(predicate); assert.ok(node, 'requested control is rendered'); return node; };
// 홈 화면 관리의 '변경사항 저장'은 본문 상단 고정 줄에 있다(우리 관리자 부품 AdminButton).
const saveButton = root => find(root, n => n.type === 'AdminButton' && ['변경사항 저장', '저장 중…'].includes(n.props.children));
const mobilePicker = root => find(root, n => n.type === 'AdminFileButton' && n.props['aria-label'] === '모바일 이미지 변경');
const titleArea = (root, value) => find(root, n => n.type === 'AdminTextArea' && n.props.value === value);
const initialBanner = () => ({ banners: [
    { id: 'a', image: '/img/a.webp', title: '첫 배너', subtitle: '', tag: '' },
    { id: 'b', image: '/img/b.webp', title: '둘째 배너', subtitle: '', tag: '' },
], quickLinks: [], eventBanners: [], categoryTabs: [] });
// 홈 화면 관리는 배너와 함께 새 홈 설정(home_v2)·상품·카테고리를 읽는다. 테스트가 따로 주지 않으면 빈 자료로 응답한다.
const HOME_DEFAULTS = { settings: { get: async () => ({ key: 'home_v2', value: null }), save: async () => ({ success: true }) }, products: { list: async () => [] } };
function setup(adapters) {
    adapters = { ...adapters, api: { ...HOME_DEFAULTS, categories: { list: async () => [] }, ...(adapters.api || {}) } };
    const listeners = new Map(), module = { exports: {} };
    const context = vm.createContext({ module, exports: module.exports, adapters, structuredClone,
        setTimeout: () => 1, window: { confirm: () => false, addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: name => listeners.delete(name) },
        confirm: (...args) => context.window.confirm(...args), alert: () => {} });
    vm.runInContext(result.outputFiles[0].text, context);
    function mount(Component, props = {}) {
        const values = [], memo = []; let cursor = 0, effects = [];
        const harness = { predicate: null, blocker: { state: 'unblocked' }, tree: null,
            useState(initial) { const key = cursor++; if (!(key in values)) values[key] = typeof initial === 'function' ? initial() : initial;
                return [values[key], change => { values[key] = typeof change === 'function' ? change(values[key]) : change; }]; },
            useRef(initial) { const key = cursor++; if (!(key in values)) values[key] = { current: initial }; return values[key]; },
            useCallback(fn, deps) { const key = cursor++; if (!memo[key] || deps.some((value, i) => value !== memo[key].deps[i])) memo[key] = { deps, fn }; return memo[key].fn; },
            useEffect(fn, deps) { const key = cursor++, old = memo[key];
                if (!old || !deps || deps.some((value, i) => value !== old.deps?.[i])) { memo[key] = { deps, cleanup: old?.cleanup }; effects.push(() => { old?.cleanup?.(); memo[key].cleanup = fn(); }); } },
            render() { cursor = 0; effects = []; context.h = harness; harness.tree = Component(props); effects.forEach(run => run()); return harness.tree; },
            unmount() { memo.forEach(entry => entry?.cleanup?.()); },
        };
        harness.render(); return harness;
    }
    return { ...module.exports, context, listeners, mount };
}
const readBusy = h => h.predicate({ currentLocation: { pathname: '/admin/current', search: '' }, nextLocation: { pathname: '/admin/elsewhere', search: '' } });

test('실제 배너 업로드·저장 handler는 동기 잠금과 최신 상태 병합으로 입력·사진을 보존한다', async () => {
    const upload = deferred(), save = deferred(); let uploads = 0, saves = 0, sent;
    const app = setup({ api: { banners: { get: async () => initialBanner(), save: data => { saves++; sent = structuredClone(data); return save.promise; } } },
        upload: () => { uploads++; return upload.promise; } });
    const h = app.mount(app.AdminBannerManage); await tick(); h.render();
    const picker = mobilePicker(h.tree);
    const request = picker.props.onFiles([{ name: 'new.jpg' }]);
    assert.equal(uploads, 1); assert.equal(readBusy(h), true);
    await picker.props.onFiles([{ name: 'duplicate.jpg' }]);
    assert.equal(uploads, 1); h.render();
    assert.equal(find(h.tree, n => n.type === 'fieldset').props.disabled, true);
    await saveButton(h.tree).props.onClick(); assert.equal(saves, 0);
    // Defensive late merge: an intervening state update must survive as well.
    titleArea(h.tree, '첫 배너').props.onChange({ target: { value: '업로드 중 최신 문구' } });
    upload.resolve('/img/new.webp'); await request; h.render();
    assert.ok(nodes(h.tree).some(n => n.props?.value === '업로드 중 최신 문구'));
    const firstSave = saveButton(h.tree).props.onClick();
    await saveButton(h.tree).props.onClick(); assert.equal(saves, 1);
    assert.equal(sent.banners[0].image, '/img/new.webp'); assert.equal(sent.banners[0].title, '업로드 중 최신 문구');
    save.reject(new Error('로컬 저장 실패')); await firstSave; h.render();
    assert.ok(nodes(h.tree).some(n => n.props?.role === 'alert'));
    assert.equal(readBusy(h), true, 'failed save leaves dirty navigation protection');
    app.context.adapters.api.banners.save = async () => { saves++; };
    await saveButton(h.tree).props.onClick(); h.render(); assert.equal(readBusy(h), false);
});

test('메인 배너 순서가 저장 payload에 반영되고 업로드 실패 시 기존 사진을 유지한다', async () => {
    let sent;
    const app = setup({ api: { banners: { get: async () => initialBanner(), save: async data => { sent = structuredClone(data); } } }, upload: async () => { throw new Error('로컬 업로드 실패'); } });
    const h = app.mount(app.AdminBannerManage); await tick(); h.render();
    find(h.tree, n => n.type === 'AdminIconButton' && n.props.label === '메인 배너 아래로').props.onClick(); h.render();
    await mobilePicker(h.tree).props.onFiles([{ name: 'fail.jpg' }]);
    h.render(); await saveButton(h.tree).props.onClick();
    assert.deepEqual(Array.from(sent.banners, row => row.id), ['b', 'a']); assert.equal(sent.banners[0].image, '/img/b.webp');
});

test('되돌리기는 서버 호출 없이 마지막으로 불러온 내용으로 돌아가고 목록에서 고른 줄은 저장 payload에 들어가지 않는다', async () => {
    let saves = 0, sent;
    const app = setup({ api: { banners: { get: async () => initialBanner(), save: async data => { saves++; sent = structuredClone(data); } } } });
    const h = app.mount(app.AdminBannerManage); await tick(); h.render();
    titleArea(h.tree, '첫 배너').props.onChange({ target: { value: '되돌릴 문구' } }); h.render();
    app.context.window.confirm = () => true;
    find(h.tree, n => n.type === 'AdminButton' && n.props.children === '되돌리기').props.onClick(); await tick(); h.render();
    assert.equal(saves, 0); assert.equal(readBusy(h), false);
    assert.ok(nodes(h.tree).some(n => n.type === 'AdminTextArea' && n.props.value === '첫 배너'));
    assert.equal(saveButton(h.tree).props.disabled, true);
    // 홈 화면 관리(2026-11-30 디자인): 왼쪽 목록에서 다른 배너를 고르면 오른쪽 편집판이 그 배너로 바뀐다
    find(h.tree, n => n.type === 'button' && n.props['data-item'] === 'banner-1').props.onClick(); h.render();
    assert.ok(!nodes(h.tree).some(n => n.type === 'AdminTextArea' && n.props.value === '첫 배너'), 'only the picked banner is in the editor');
    assert.ok(nodes(h.tree).some(n => n.type === 'AdminTextArea' && n.props.value === '둘째 배너'));
    find(h.tree, n => n.type === 'AdminIconButton' && n.props.label === '메인 배너 아래로').props.onClick(); h.render();
    await saveButton(h.tree).props.onClick();
    assert.equal(saves, 1); assert.deepEqual(Array.from(sent.banners, row => row.id), ['b', 'a']);
    assert.deepEqual(Object.keys(sent.banners[1]).sort(), ['id', 'image', 'link', 'pcImage', 'pcSubtitle', 'pcTag', 'pcTitle', 'subtitle', 'tag', 'title']);
});

test('배너 읽기 실패에는 빈 자료를 저장하지 못하며 다시 읽은 뒤 편집한다', async () => {
    let saves = 0;
    const app = setup({ api: { banners: { get: async () => { throw new Error('read failed'); }, save: async () => { saves++; } } } });
    const h = app.mount(app.AdminBannerManage); await tick(); h.render();
    assert.equal(find(h.tree, n => n.type === 'fieldset').props.disabled, true);
    await saveButton(h.tree).props.onClick(); assert.equal(saves, 0);
    app.context.adapters.api.banners.get = async () => initialBanner();
    find(h.tree, n => n.type === 'AdminButton' && n.props.children === '다시 불러오기').props.onClick(); h.render(); await tick(); h.render();
    assert.equal(find(h.tree, n => n.type === 'fieldset').props.disabled, false);
});

test('카테고리 모달은 실제 저장 성공 후에만 닫고 실패하면 최신 입력과 업로드 사진을 유지한다', async () => {
    let closes = 0, calls = 0, sent; const first = deferred();
    const app = setup({ upload: async () => '/img/new-icon.webp' });
    const props = { category: { id: 'central', name: '중앙몽골', icon: 'landscape', description: '', isActive: true, order: 0 }, type: 'product',
        onClose: () => { closes++; }, onSave: value => { calls++; sent = structuredClone(value); return first.promise; } };
    const h = app.mount(app.CategoryModal, props);
    assert.equal(h.tree.type, 'AdminDialog');
    find(h.tree, n => n.type === 'AdminTextInput' && n.props.value === '중앙몽골').props.onChange({ target: { value: '수정한 카테고리' } }); h.render();
    assert.equal(h.tree.props.dirty, true, 'dialog asks before closing edited input');
    await find(h.tree, n => n.type === 'AdminFileButton').props.onFiles([{ name: 'icon.jpg' }]);
    await tick(); h.render();
    const request = h.tree.props.onSubmit();
    await h.tree.props.onSubmit(); assert.equal(calls, 1); assert.equal(closes, 0);
    h.tree.props.onClose(); assert.equal(closes, 0, 'busy dialog cannot close');
    assert.equal(sent.name, '수정한 카테고리'); assert.equal(sent.icon, '/img/new-icon.webp');
    first.reject(new Error('로컬 저장 실패')); await request; h.render();
    assert.equal(closes, 0); assert.ok(nodes(h.tree).some(n => n.props?.value === '수정한 카테고리'));
    assert.ok(nodes(h.tree).some(n => n.props?.src === '/img/new-icon.webp'));
    props.onSave = async () => true; h.render(); await h.tree.props.onSubmit(); assert.equal(closes, 1);
});

test('카테고리 업로드 중 저장·닫기·중복 업로드가 차단되고 실패 입력은 남는다', async () => {
    const upload = deferred(); let uploads = 0, saves = 0, closes = 0, editorState;
    const app = setup({ upload: () => { uploads++; return upload.promise; } });
    const h = app.mount(app.CategoryModal, { category: null, type: 'product', onClose: () => { closes++; },
        onSave: async () => { saves++; return true; }, onEditorState: state => { editorState = state; } });
    find(h.tree, n => n.type === 'AdminTextInput' && n.props.placeholder === '예: 서부몽골').props.onChange({ target: { value: '서부몽골' } }); h.render();
    const picker = find(h.tree, n => n.type === 'AdminFileButton');
    picker.props.onFiles([{ name: 'first.jpg' }]);
    picker.props.onFiles([{ name: 'second.jpg' }]);
    assert.equal(uploads, 1); assert.equal(editorState.busy, true);
    h.render(); assert.equal(h.tree.props.submitDisabled, true); assert.equal(h.tree.props.dirty, false, 'busy close goes to the in-dialog notice');
    assert.equal(find(h.tree, n => n.type === 'fieldset').props.disabled, true);
    await h.tree.props.onSubmit(); h.tree.props.onClose();
    assert.equal(saves, 0); assert.equal(closes, 0);
    upload.reject(new Error('로컬 업로드 실패')); await tick(); h.render();
    assert.equal(editorState.busy, false); assert.equal(editorState.dirty, true);
    assert.ok(nodes(h.tree).some(n => n.props?.value === '서부몽골'));
});

test('카테고리 순서 버튼의 연속 클릭은 실제 reorder 요청 하나만 만들고 실패 순서를 유지한다', async () => {
    const update = deferred(); let calls = 0;
    const categories = [{ id: 'central', name: '중앙', icon: 'category', sort_order: 0, is_active: 1, type: 'product' }, { id: 'gobi', name: '고비', icon: 'category', sort_order: 1, is_active: 1, type: 'product' }];
    const app = setup({ api: { categories: { list: async () => categories, reorder: () => { calls++; return update.promise; } } } });
    const h = app.mount(app.AdminCategoryManage); await tick(); h.render();
    const down = nodes(h.tree).filter(n => n.type === 'button' && String(n.props['aria-label']).endsWith(' 아래로') && !n.props.disabled)[0];
    const ev = { stopPropagation() {} };
    const first = down.props.onClick(ev); await down.props.onClick(ev); assert.equal(calls, 1); assert.equal(readBusy(h), true);
    update.reject(new Error('로컬 순서 저장 실패')); await first; h.render();
    assert.equal(readBusy(h), false); assert.ok(nodes(h.tree).some(n => n.props?.role === 'alert'));
    const names = nodes(h.tree).filter(n => n.type === 'span' && n.props.className === 'cgl-name').map(n => [].concat(n.props.children)[0].props.children);
    assert.deepEqual(names, ['전체', '중앙', '고비'], '맨 위 고정 ‘전체’ 줄 + 실패 전 순서 그대로');
});

test('카테고리 히어로 다중 업로드는 중간 실패 후 멈추며 성공한 사진과 저장 가능 상태를 유지한다', async () => {
    const first = deferred(), second = deferred(); let calls = 0, saved, editorState;
    const app = setup({ upload: () => { calls++; return calls === 1 ? first.promise : second.promise; } });
    const modal = app.mount(app.CategoryModal, { category: { id: 'central', name: '중앙', icon: 'landscape', landing_hero_images: [] }, type: 'product',
        onClose() {}, onSave: async value => { saved = structuredClone(value); return true; }, onEditorState: value => { editorState = value; } });
    const landingNode = find(modal.tree, n => n.props?.formData && n.props.uploadImageTo);
    const landing = app.mount(landingNode.type, landingNode.props);
    find(landing.tree, n => n.type === 'AdminTextButton' && 'aria-expanded' in n.props).props.onClick(); landing.render();
    const heroNode = find(landing.tree, n => Array.isArray(n.props?.images) && n.props.uploadImageTo);
    const hero = app.mount(heroNode.type, heroNode.props);
    find(hero.tree, n => n.type === 'AdminFileButton' && n.props.multiple).props.onFiles([{ name: 'one.jpg' }, { name: 'two.jpg' }, { name: 'three.jpg' }]);
    assert.equal(editorState.busy, true); first.resolve('/img/success.webp'); await tick(); assert.equal(calls, 2);
    second.reject(new Error('로컬 두 번째 업로드 실패')); await tick();
    assert.equal(calls, 2); assert.equal(editorState.busy, false);
    modal.render(); await modal.tree.props.onSubmit();
    assert.deepEqual(Array.from(saved.landing_hero_images), ['/img/success.webp']);
    assert.equal(saved.landing_hero_image, '/img/success.webp');
});

test('닫힌 배너 편집기의 늦은 업로드는 다시 열린 새 화면을 변경하지 않는다', async () => {
    const upload = deferred();
    const app = setup({ api: { banners: { get: async () => initialBanner() } }, upload: () => upload.promise });
    const previous = app.mount(app.AdminBannerManage); await tick(); previous.render();
    const request = mobilePicker(previous.tree).props.onFiles([{ name: 'late.jpg' }]);
    previous.unmount();
    const current = app.mount(app.AdminBannerManage); await tick(); current.render();
    upload.resolve('/img/late.webp'); await request; current.render();
    assert.equal(readBusy(current), false);
    assert.ok(!nodes(current.tree).some(n => String(n.props?.src || '').includes('/img/late.webp')));
});

test('실제 이동 guard는 미저장 배너의 Back·메뉴 이동과 새로고침을 확인한다', async () => {
    const app = setup({ api: { banners: { get: async () => initialBanner() } } });
    const h = app.mount(app.AdminBannerManage); await tick(); h.render();
    titleArea(h.tree, '첫 배너').props.onChange({ target: { value: '미저장' } });
    assert.equal(readBusy(h), true);
    let prevented = 0; app.listeners.get('beforeunload')({ preventDefault() { prevented++; } }); assert.equal(prevented, 1);
    let resets = 0, proceeds = 0;
    h.blocker = { state: 'blocked', location: { key: 'back-1' }, reset() { resets++; }, proceed() { proceeds++; } };
    h.render(); await tick(); assert.equal(resets, 1); assert.equal(proceeds, 0); // 공통 확인 창은 답을 기다린다
    app.context.window.confirm = () => true;
    h.blocker = { ...h.blocker, location: { key: 'menu-2' } }; h.render(); await tick(); assert.equal(proceeds, 1);
});

test('홈 화면 관리의 테마 줄·혜택 배너는 설정(home_v2)으로만 저장하고 배너 표는 건드리지 않는다', async () => {
    let bannerSaves = 0; const settingSaves = [];
    const saved = JSON.stringify({ themeRows: [{ title: '겨울 줄', sub: '', image: '/img/w.jpg', categoryId: '' }, { title: '승마 줄', sub: '설명', image: '/img/r.jpg', categoryId: '' }],
        pickTabs: [{ label: '탭1', categoryId: '' }], bands: [{ id: 'band-1', title: '첫 혜택\n둘째 줄', link: '/custom-estimate' }] });
    const app = setup({ api: {
        banners: { get: async () => initialBanner(), save: async () => { bannerSaves++; } },
        settings: { get: async key => ({ key, value: key === 'home_v2' ? saved : null }), save: async (key, value) => { settingSaves.push([key, value]); } },
        categories: { list: async () => [{ id: 'horse-riding-tour', name: '승마 여행', is_active: 1, type: 'product' }, { id: 'mag', name: '매거진', type: 'magazine' }] },
        products: { list: async () => [{ id: 'p1', name: '승마 3박', category: '승마 여행', status: 'active' }, { id: 'p2', name: '내린 상품', category: '승마 여행', status: 'inactive' }] },
    } });
    const h = app.mount(app.AdminBannerManage); await tick(); h.render();
    // 테마 줄 · PICK 편집판은 그 구역 탭을 고르면 나온다
    find(h.tree, n => n.type === 'button' && n.props['data-sec'] === 'theme').props.onClick(); h.render();
    const slots = find(h.tree, n => typeof n.props?.onRow === 'function');
    assert.deepEqual(Array.from(slots.props.categories, c => c.id), ['horse-riding-tour'], '상품 카테고리만 고를 수 있다');
    assert.deepEqual(Array.from(slots.props.products, p => p.id), ['p1'], '판매 중 상품만 센다');
    assert.equal(slots.props.rows[1].title, '승마 줄');
    slots.props.onRow(1, 'categoryId', 'horse-riding-tour'); h.render();
    find(h.tree, n => typeof n.props?.onRowIds === 'function').props.onRowIds(0, ['p1']); h.render();
    find(h.tree, n => typeof n.props?.onAddTab === 'function').props.onAddTab(); h.render();
    find(h.tree, n => typeof n.props?.onTab === 'function').props.onTab(1, 'label', '새 탭'); h.render();
    find(h.tree, n => typeof n.props?.onTabIds === 'function').props.onTabIds(1, ['p1']); h.render();
    assert.equal(saveButton(h.tree).props.disabled, false);
    await saveButton(h.tree).props.onClick(); h.render();
    assert.equal(bannerSaves, 0, '바뀌지 않은 배너 표는 다시 저장하지 않는다');
    assert.equal(settingSaves.length, 1); assert.equal(settingSaves[0][0], 'home_v2');
    const sent = JSON.parse(settingSaves[0][1]);
    assert.equal(sent.themeRows[1].categoryId, 'horse-riding-tour'); assert.equal(sent.themeRows[0].title, '겨울 줄');
    assert.deepEqual(sent.themeRows[0].productIds, ['p1'], '직접 고른 투어를 저장한다');
    assert.deepEqual(sent.pickTabs.map(t => t.label), ['탭1', '새 탭'], '더한 PICK 탭도 저장한다'); assert.deepEqual(sent.pickTabs[1].productIds, ['p1']);
    assert.equal(sent.bands[0].title, '첫 혜택\n둘째 줄');
    // 제목 없는 테마 줄은 저장하지 않는다
    find(h.tree, n => typeof n.props?.onRow === 'function').props.onRow(0, 'title', '  '); h.render();
    await saveButton(h.tree).props.onClick();
    assert.equal(settingSaves.length, 1);
});

test('홈 설정을 읽지 못하면 편집을 막아 저장된 테마 줄을 기본값으로 덮어쓰지 않는다', async () => {
    let saves = 0;
    const app = setup({ api: { banners: { get: async () => initialBanner(), save: async () => { saves++; } }, settings: { get: async () => { throw new Error('settings down'); }, save: async () => { saves++; } } } });
    const h = app.mount(app.AdminBannerManage); await tick(); h.render();
    assert.equal(saveButton(h.tree).props.disabled, true);
    await saveButton(h.tree).props.onClick();
    assert.equal(saves, 0);
});
