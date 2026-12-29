import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// 우리 관리자 부품(components/admin/ui)은 이름 문자열 대역으로 바꾼다. 요소 트리에서 부품 이름(type)과 props로 칸을 찾는다.
// 대역 이름 목록은 이 화면이 실제로 가져오는 이름이다(페이지 + 표로 보기 + 방 수 칸).
const UI_USERS = ['../src/pages/AdminAccommodationOps.tsx', '../src/components/admin/accommodation/LodgeAssignBoard.tsx', '../src/components/admin/accommodation/RoomCountInput.tsx'];
const uiNames = [...new Set(UI_USERS.flatMap(file => [...readFileSync(new URL(file, import.meta.url), 'utf8').matchAll(/import\s*\{([^}]*)\}\s*from\s*'(?:\.\.\/)+(?:components\/admin\/)?ui'/g)]
    .flatMap(m => m[1].split(',').map(name => name.trim()).filter(name => name && !name.startsWith('type ')))))];
const uiStub = uiNames.map(name => name === 'cx' ? `export const cx=(...a)=>a.filter(Boolean).join(' ');` : `export const ${name}='${name}';`).join('');

// Exercise the real page event handlers and draft serializer. Only browser,
// authentication and network boundaries are mocked; selection helpers stay real.
const built = await build({
    entryPoints: [fileURLToPath(new URL('../src/pages/AdminAccommodationOps.tsx', import.meta.url))],
    bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', write: false,
    plugins: [{ name: 'accommodation-page-events', setup(builder) {
        builder.onResolve({ filter: /^react$|^react\/jsx-runtime$|^react-router-dom$/ }, args => ({ path: args.path, namespace: 'ops-events' }));
        for (const [filter, path] of [
            [/\/contexts\/UserContext$/, 'user'], [/\/admin\/AdminLayout$/, 'layout'],
            [/\/admin\/console\/Icon$/, 'icon'], [/\/lib\/api$/, 'api'],
            [/\/registeredAssignmentResources$/, 'resources'], [/\/ui\/adminFeedback$/, 'feedback'],
            // 배정 보드(LodgeAssignQueue)는 대역으로 둔다. 이 파일은 카드·표 보기의 편집 흐름을 검사한다.
            [/\/accommodation\/LodgeAssignQueue$/, 'queue'], [/\/components\/admin\/ui$|^(\.\.\/)+ui$/, 'ui'],
        ]) builder.onResolve({ filter }, () => ({ path, namespace: 'ops-events' }));
        builder.onLoad({ filter: /.*/, namespace: 'ops-events' }, ({ path }) => ({ loader: 'js', contents: {
            react: `export const useState=(...a)=>globalThis.h.useState(...a),useEffect=(...a)=>globalThis.h.useEffect(...a),useMemo=(...a)=>globalThis.h.useMemo(...a),useRef=(...a)=>globalThis.h.useRef(...a),useCallback=(f,d)=>useMemo(()=>f,d);export default {Fragment:'fragment'};`,
            'react/jsx-runtime': `export const Fragment='fragment';export const jsx=(type,props,key)=>({type,props,key});export const jsxs=jsx;`,
            'react-router-dom': `export const useBlocker=()=>({state:'unblocked',reset(){},proceed(){}});`,
            user: `export const useUser=()=>({user:{id:'admin-fixture',role:'admin'},loading:false});`,
            layout: `export const AdminLayout=()=>null;`, icon: `export const Icon=()=>null;`,
            queue: `export const LodgeAssignQueue=()=>null;`, ui: uiStub,
            api: `export const api=globalThis.api;`,
            resources: `export const loadRegisteredAssignmentResources=(...a)=>globalThis.loadResources(...a);`,
            // 공통 알림·확인 창은 화면 부품이라, 같은 약속(Promise<boolean>)의 대역으로 바꾼다.
            feedback: `export const adminNotify=()=>{};export const adminConfirm=async m=>(typeof window!=='undefined'&&window.confirm?!!window.confirm(typeof m==='string'?m:m.message):true);`,
        }[path] }));
        builder.onLoad({ filter: /\.css$/ }, () => ({ loader: 'js', contents: '' }));
    } }],
});
const bundle = built.outputFiles[0].text;
const plain = value => JSON.parse(JSON.stringify(value));
const tick = () => new Promise(setImmediate);
const deferred = () => { let resolve; const promise = new Promise(yes => { resolve = yes; }); return { promise, resolve }; };
const nodes = root => !root || typeof root !== 'object' ? [] : Array.isArray(root) ? root.flatMap(nodes)
    : [root, ...nodes(root.props?.children), ...nodes(root.props?.actions)];
const text = root => typeof root === 'string' || typeof root === 'number' ? String(root)
    : Array.isArray(root) ? root.map(text).join('') : text(root?.props?.children ?? '');
// 생 요소와 같은 역할의 우리 부품(이름 문자열 대역)을 함께 찾는다.
const BUTTON_TYPES = new Set(['button', 'AdminButton', 'AdminIconButton', 'AdminTextButton', 'AdminChip']);
const isButton = node => BUTTON_TYPES.has(node?.type);
const isInput = node => node?.type === 'input' || node?.type === 'AdminTextInput';
const isSelect = node => node?.type === 'select' || node?.type === 'AdminSelect';
/** 버튼 툴팁 — AdminIconButton은 title이 없으면 label을 툴팁으로 쓴다 */
const titleOf = node => node.type === 'AdminIconButton' ? node.props.title ?? node.props.label : node.props.title;
const hasClass = (node, name) => String(node.props?.className || '').split(/\s+/).includes(name);
/** 고르기 칸의 선택지(생 <option>과 AdminSelect의 options 모두) */
const optionsOf = select => select.type === 'AdminSelect'
    ? select.props.options.map(o => ({ value: o.value, label: text(o.label), disabled: !!o.disabled }))
    : nodes(select).filter(n => n.type === 'option').map(n => ({ value: n.props.value, label: text(n), disabled: !!n.props.disabled }));
/** 고르기 칸의 묶음(생 <optgroup>과 AdminSelect options의 group 모두): [{ label, values }] */
const groupsOf = select => {
    if (select.type !== 'AdminSelect') return nodes(select).filter(n => n.type === 'optgroup').map(g => ({ label: g.props.label, values: nodes(g).filter(n => n.type === 'option').map(n => n.props.value) }));
    const groups = [];
    for (const option of select.props.options) {
        if (!option.group) continue;
        const last = groups[groups.length - 1];
        if (last && last.label === option.group) last.values.push(option.value); else groups.push({ label: option.group, values: [option.value] });
    }
    return groups;
};
/** 칸의 값을 바꾼다 — AdminSelect는 고른 값을 바로, 생 요소·AdminTextInput은 이벤트를 받는다 */
const change = (node, value) => node.type === 'AdminSelect' ? node.props.onChange(value) : node.props.onChange({ target: { value } });
const resourceFixture = () => ({
    guides: [{ id: 'resource-guide:등록 가이드 / #?', name: '등록 가이드 / #?', phone: '010-2222-3333', image: '/new-guide.webp', introduction: '가이드 소개', nameEn: 'Registered Guide', role: '전문 가이드', languages: ['한국어'], specialties: ['테를지'], qr: '/private-qr.webp', _fromResources: true }],
    lodges: [{ id: 'resource-lodge:등록 게르 / #?', name: '등록 게르 / #?', type: '고급게르', location: '중앙몽골', region: '중앙몽골', address: '저장된 주소', occupancy: '3인실', images: [], description: '', facilities: ['온수'], roomAmenities: ['수건'], sharedFacilities: ['식당'], _fromResources: true }],
    vehicles: [{ name: '등록 하이이스 / #?', type: '등록 하이이스 / #?', phone: '010-4444-5555', snapshot: { model: '등록 하이이스 / #?', img: '/new-car.webp', images: ['/new-car.webp'], description: '등록 차량 소개', seats: '6인', luggage: '캐리어 4개' } }],
    warnings: [],
});
const bookingFixture = source => ({
    key: `${source}:same / #?`, source, id: 'same / #?', version: 'a'.repeat(64),
    customerName: source === 'product' ? '상품 고객' : '견적 고객', productName: '운영 연결 투어',
    startDate: '2026-11-01', endDate: '2026-11-02', status: 'confirmed', depositStatus: 'paid', travelers: 2,
    accommodationsInitialized: true, contractData: { region: '중앙몽골', travelers: [] },
    assignment: { guide: { id: 'old-guide', name: '이전 가이드', phone: '010-1111-1111' },
        vehicle: { type: '이전 차량', phone: '010-1111-2222' },
        accommodations: [{ day: 1, date: '2026-11-01', accommodation: { id: 'old-lodge', name: '이전 숙소', type: '호텔', location: '이전 지역', images: ['/old-lodge.webp'], description: '이전 설명', facilities: ['이전 시설'], roomCount: 2, occupancy: '2 хүн/өрөө', bookingStatus: 'Баталгаажсан' } }],
    },
});

// 보드는 오늘 이후 투어만 보여 주므로 고정된 '오늘'(픽스처 출발일 전)에서 실행한다.
const FIXTURE_TODAY = '2026-10-15T09:00:00';
class FixtureDate extends Date {
    constructor(...args) { super(...(args.length ? args : [FIXTURE_TODAY])); }
    static now() { return new Date(FIXTURE_TODAY).getTime(); }
}
function mount({ resources = async () => resourceFixture(), failPatch = false, items, search = '' } = {}) {
    const server = plain(items || [bookingFixture('product'), bookingFixture('quote_booking')]), requests = [], resourceCalls = [];
    const storage = new Map(), windowListeners = new Map(), documentListeners = new Map();
    const module = { exports: {} };
    const listeners = map => ({ addEventListener(name, fn) { if (!map.has(name)) map.set(name, new Set()); map.get(name).add(fn); }, removeEventListener(name, fn) { map.get(name)?.delete(fn); } });
    const browser = { ...listeners(windowListeners), location: { search }, confirm: () => true,
        localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
        setTimeout: () => 1, clearTimeout() {},
    };
    const response = (body, status = 200) => ({ ok: status < 400, status, json: async () => plain(body) });
    const context = vm.createContext({ module, exports: module.exports, console, AbortController, URLSearchParams, crypto: { randomUUID }, Date: FixtureDate,
        window: browser, document: { ...listeners(documentListeners), getElementById: () => null },
        Element: class Element {}, setTimeout: () => 1, clearTimeout() {},
        api: { hotels: { list: async () => { throw new Error('공통 자원 대신 이전 호텔 목록을 조회했습니다.'); } } },
        loadResources: (...args) => { resourceCalls.push(args); return resources(...args); },
        fetch: async (url, options = {}) => {
            requests.push({ url: String(url), options, body: options.body ? JSON.parse(options.body) : null });
            if (!options.method || options.method === 'GET') return response({ items: server, warnings: [], availability: { product: true, quote_booking: true } });
            assert.equal(options.method, 'PATCH');
            const match = /^\/api\/admin\/assignments\/(product|quote_booking)\/(.+)$/.exec(String(url));
            assert.ok(match, String(url));
            const item = server.find(row => row.source === match[1] && row.id === decodeURIComponent(match[2]));
            assert.ok(item, String(url));
            const body = JSON.parse(options.body);
            if (failPatch || item.version !== body.expectedVersion) return response({ error: '다른 곳에서 예약이 변경되었습니다.' }, 409);
            if ('contractPackageType' in body.assignment) item.contractPackageType = body.assignment.contractPackageType;
            else item.assignment = plain(body.assignment);
            item.version = 'b'.repeat(64);
            return response({ item });
        },
    });
    vm.runInContext(bundle, context);
    const values = [], effects = new Map(); let cursor = 0, pendingEffects = [];
    const sameDeps = (a, b) => a && b && a.length === b.length && a.every((item, index) => Object.is(item, b[index]));
    const h = { tree: null, server, requests, resourceCalls, storage,
        useState(initial) { const key = cursor++; if (!(key in values)) values[key] = typeof initial === 'function' ? initial() : initial; return [values[key], change => { values[key] = typeof change === 'function' ? change(values[key]) : change; }]; },
        useRef(initial) { const key = cursor++; if (!(key in values)) values[key] = { current: initial }; return values[key]; },
        useMemo(fn, deps) { const key = cursor++; const before = values[key]; if (!before || !sameDeps(before.deps, deps)) values[key] = { value: fn(), deps }; return values[key].value; },
        useEffect(fn, deps) { const key = cursor++, before = effects.get(key); if (!before || !sameDeps(before.deps, deps)) pendingEffects.push(() => { before?.cleanup?.(); effects.set(key, { deps, cleanup: fn() }); }); },
        render() { cursor = 0; pendingEffects = []; context.h = h; const root = module.exports.AdminAccommodationOps({}); h.tree = typeof root.type === 'function' ? root.type(root.props) : root; pendingEffects.forEach(run => run()); return h.tree; },
        async settle() { await tick(); h.render(); await tick(); h.render(); },
        row(source) { const row = nodes(h.tree).find(node => node.props?.id === `acc-row-${source}:same / #?`); assert.ok(row, `${source} 예약 행`); return row; },
        async open(source = 'quote_booking') { h.row(source).props.onClick(); h.render(); await h.settle(); },
        select(value) { const select = nodes(h.tree).find(node => isSelect(node) && optionsOf(node).some(option => option.value === value)); assert.ok(select, `선택 항목 ${value}`); assert.ok(!select.props.disabled, `${value} 선택 가능`); change(select, value); h.render(); },
        button(label) { const button = nodes(h.tree).find(node => isButton(node) && text(node).includes(label)); assert.ok(button, label); return button; },
        /** 페이지 새로고침: 화면 상태를 버리고 같은 서버·저장소로 다시 연다(머리의 새로고침 버튼은 운영 요청으로 뺐다). */
        async reload() { h.unmount(); for (const key of Object.keys(values)) delete values[key]; effects.clear(); h.render(); await h.settle(); },
        /** 다른 창에 갔다가 돌아온다 */
        async refocus() { for (const listener of documentListeners.get('visibilitychange') || []) listener(); await tick(); await h.settle(); },
        flushDraft() { for (const listener of windowListeners.get('pagehide') || []) listener(); },
        unmount() { for (const entry of effects.values()) entry.cleanup?.(); },
    };
    h.render(); return h;
}

test('숙소 운영 화면을 벗어난 뒤 도착한 공통 자료는 선택·초안·외부 저장을 만들지 않는다', async () => {
    const pending = deferred(), h = mount({ resources: () => pending.promise }); await h.settle();
    assert.equal(h.resourceCalls.length, 1); const options = h.resourceCalls[0][0];
    h.unmount(); pending.resolve(resourceFixture()); await tick();
    assert.equal(options.signal.aborted, true);
    assert.equal(h.requests.filter(call => call.options.method === 'PATCH').length, 0); assert.equal(h.storage.size, 0);
});

const twoNightFixture = (source = 'quote_booking', scheduleSource = 'booking') => {
    const row = bookingFixture(source);
    row.endDate = '2026-11-03';
    row.schedule = { source: scheduleSource, warnings: [], days: [
        { day: 1, date: '2026-11-01', title: '초원 도착과 첫날 투어', region: '중앙몽골', summary: '공항 픽업 · 초원 산책' },
        { day: 2, date: '2026-11-02', title: '고비 사막 이동', region: '고비사막', summary: '사막 체험 · 모래 언덕' },
        { day: 3, date: '2026-11-03', title: '울란바토르 귀국', region: '울란바토르', summary: '공항 이동' },
    ] };
    return row;
};

// 숙소 배정 시트(LodgeAssignBoard)는 별도 컴포넌트라 직접 그려서 칸을 찾고, 칸을 누르면 뜨는 고르기 창에서 값을 고른다.
const boardEl = h => { const el = nodes(h.tree).find(node => typeof node.type === 'function' && Array.isArray(node.props?.tours)); assert.ok(el, '시트 보기'); return el; };
// 보드도 hook을 쓰므로 페이지를 먼저 다시 그려 hook 순서를 맞춘 뒤 보드를 그린다.
const boardNodes = h => { h.render(); const el = boardEl(h); return nodes(el.type(el.props)); };
const fakeClick = { stopPropagation() {}, preventDefault() {}, currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0 }) } };
// AdminIconButton은 이름(label)을 aria-label로 붙인다.
const boardField = (h, label) => { const node = boardNodes(h).find(n => n.props?.['aria-label'] === label || (n.type === 'AdminIconButton' && n.props.label === label)); assert.ok(node, label); return node; };
const boardPick = (h, label, value) => {
    boardField(h, label).props.onClick(fakeClick); h.render();
    const item = boardNodes(h).find(n => isButton(n) && hasClass(n, 'la-pop-item') && text(nodes(n).find(c => c.type === 'b')) === value);
    assert.ok(item, `${label} → ${value}`); item.props.onClick(); h.render();
};
const boardButton = (h, label) => { const node = boardNodes(h).find(n => isButton(n) && text(n).includes(label)); assert.ok(node, label); return node; };

test('예약 정보는 선택한 상품·견적 계약서 한 건을 미리 보고 같은 문서를 새 창에서 연다', async () => {
    const h = mount();
    await h.settle();
    const frames = () => boardNodes(h).filter(n => n.type === 'iframe');
    assert.equal(frames().length, 0);
    const id = encodeURIComponent('same / #?');
    for (const [name, href] of [['상품 고객', `/documents/contract/${id}?preview=1`], ['견적 고객', `/계약서.html?adminId=${id}&preview=1`]]) {
        boardField(h, name + ' 예약 정보 보기').props.onClick(fakeClick);
        assert.equal(frames().length, 1);
        assert.equal(frames()[0].props.src, href);
        assert.equal(frames()[0].props.title, name + ' 여행계약서 미리보기');
        const link = boardField(h, name + ' 여행계약서 새 창에서 열기');
        assert.equal(link.props.href, href);
        assert.equal(link.props.target, '_blank');
        assert.match(link.props.rel, /noopener/);
    }
    boardField(h, '예약 정보 닫기').props.onClick();
    assert.equal(frames().length, 0);
});

test('숙소 배정은 늘 표로 보기로 열리고, 예약 링크로 들어와도 표에서 그 예약을 연다', async () => {
    const isBoard = node => typeof node.type === 'function' && node.type.name === 'LodgeAssignQueue';
    const views = h => nodes(h.tree).find(node => node.type === 'AdminSegmented') || nodes({ props: h.tree.props }).find(node => node.type === 'AdminSegmented');
    const h = mount();
    await h.settle();
    assert.ok(boardEl(h)); assert.ok(!nodes(h.tree).some(isBoard));
    views(h).props.onChange('board-view'); h.render();
    assert.ok(nodes(h.tree).some(isBoard), '배정 보드로 바꿀 수 있다');
    await h.reload();
    assert.ok(boardEl(h)); assert.ok(!nodes(h.tree).some(isBoard), '다시 들어오면 표로 보기');
    h.unmount();
    const past = { ...bookingFixture('product'), key: 'product:past-tour', id: 'past-tour', customerName: '지난 고객', startDate: '2026-09-01', endDate: '2026-09-03' };
    const linked = mount({ items: [bookingFixture('product'), past], search: '?open=past-tour&source=product' });
    await linked.settle();
    assert.equal(boardEl(linked).props.openId, 'product:past-tour');
    const opened = boardNodes(linked).filter(n => hasClass(n, 'is-opened'));
    assert.deepEqual(plain(opened.map(n => n.props.id)), ['acc-row-product:past-tour'], '지난 투어라도 링크로 연 예약은 표에 보이고 표시된다');
    linked.unmount();
});

test('시트 보기: 오늘 이후 투어만 보여 주고 분류·배정 구분·예약메모를 모두 저장으로 보낸다', async () => {
    const past = { ...bookingFixture('product'), key: 'product:past-tour', id: 'past-tour', customerName: '지난 고객', startDate: '2026-09-01', endDate: '2026-09-03' };
    const h = mount({ items: [bookingFixture('product'), bookingFixture('quote_booking'), past] });
    await h.settle();
    assert.deepEqual(plain(boardEl(h).props.tours.map(t => t.customerName)).sort(), ['견적 고객', '상품 고객'], '지난 투어는 목록에 없다');
    assert.ok(!nodes(h.tree).some(node => node.props?.id === 'acc-row-product:same / #?'), '시트 보기에서는 카드 목록을 그리지 않는다');
    // 들어오면 달을 고르지 않고 전체 기간의 예약을 모두 보여 준다.
    assert.ok(boardNodes(h).some(n => n.type === 'b' && text(n) === '전체 기간'), '처음에는 전체 기간');

    boardField(h, '상품 고객 예약 정보 보기').props.onClick(fakeClick); h.render();
    boardPick(h, '상품 고객 분류', '골프투어');
    boardPick(h, '상품 고객 1박 배정 구분', '2인1실');
    const roomCount = boardField(h, '상품 고객 1박 방수');
    assert.equal(roomCount.props.value, 2);
    const input = roomCount.type(roomCount.props);
    assert.deepEqual([input.props.type, input.props.min, input.props.max, input.props.step], ['number', 1, 10, 1]);
    input.props.onChange({ currentTarget: { value: '10', valueAsNumber: 10, reportValidity: () => true } });
    change(boardField(h, '상품 고객 1박 예약메모'), '늦은 체크인'); h.render();
    await h.settle();
    assert.equal(h.requests.filter(r => r.options.method === 'PATCH').length, 0, '저장 전에는 서버를 바꾸지 않는다');
    boardButton(h, '모두 저장').props.onClick(); await h.settle(); await h.settle();
    const patches = h.requests.filter(r => r.options.method === 'PATCH');
    assert.equal(patches.length, 1, '바꾼 예약만 저장한다');
    assert.match(patches[0].url, /\/api\/admin\/assignments\/product\//);
    assert.equal(patches[0].body.assignment.category, '골프투어');
    const night = patches[0].body.assignment.accommodations[0];
    assert.deepEqual(plain([night.day, night.date, night.accommodation.name, night.accommodation.roomCount, night.accommodation.assignType, night.accommodation.occupancy, night.accommodation.adminMemo]),
        [1, '2026-11-01', '이전 숙소', 10, '2인1실', '2 хүн/өрөө', '늦은 체크인']);
    await h.reload();
    assert.equal(boardField(h, '상품 고객 1박 방수').props.value, 10);
    h.unmount();
});

test('시트 보기: 숙소지역은 계약 일정의 그날 지역을 불러오고 고객명은 대표 이름·패키지로 보여 준다', async () => {
    const quote = { ...bookingFixture('quote_booking'), leadName: '대표 고객', packagePlan: 'value', startDate: '2026-11-01', endDate: '2026-11-03',
        schedule: { source: 'quote', warnings: [], days: [
            { day: 1, date: '2026-11-01', title: '울란바타르 → 테를지 국립공원', region: '' },
            { day: 2, date: '2026-11-02', title: '엘승타사르해', region: '' },
            { day: 3, date: '2026-11-03', title: '귀국', region: '' }] } };
    quote.assignment.accommodations = [{ day: 1, date: '2026-11-01', accommodation: {} }, { day: 2, date: '2026-11-02', accommodation: { region: 'UB', location: 'UB' } }];
    const h = mount({ items: [quote] });
    await h.settle();
    const plan = () => text(boardNodes(h).find(n => n.props?.className === 'la-pkg'));
    assert.ok(boardNodes(h).some(n => n.type === 'b' && text(n) === '대표 고객'), '대표 이름');
    assert.equal(plan(), '실속패키지', '등급을 고르기 전에는 고객 선택');
    assert.equal(text(boardField(h, '대표 고객 1박 숙소지역')), 'Terelj', '저장된 지역이 없으면 계약 일정의 지역');
    assert.match(boardField(h, '대표 고객 1박 숙소지역').props.className, /is-planned/);
    assert.equal(text(boardField(h, '대표 고객 2박 숙소지역')), 'UB', '저장된 지역이 우선');
    assert.match(text(boardField(h, '대표 고객 1박 숙소정보')), /미배정/, '숙소가 없으면 미배정');
    // 그 숙박일을 고치면 불러온 지역이 함께 저장된다.
    boardPick(h, '대표 고객 1박 등급', '고급 게르');
    assert.equal(plan(), '풀패키지', '배정한 등급으로 다시 판단');
    boardPick(h, '대표 고객 2박 등급', '일반 게르');
    assert.equal(plan(), '혼합');
    boardButton(h, '모두 저장').props.onClick(); await h.settle(); await h.settle();
    const saved = h.requests.filter(r => r.options.method === 'PATCH').at(-1).body.assignment.accommodations;
    assert.deepEqual(plain(saved.map(n => [n.day, n.accommodation.region || '', n.accommodation.type])), [[1, 'Terelj', '고급 게르'], [2, 'UB', '일반 게르']]);
    h.unmount();
});

test('다른 창에서 고객 이름을 바꾸고 돌아오면 이름만 새로 보이고 편집 중인 배정과 버전은 그대로다', async () => {
    const quote = { ...bookingFixture('quote_booking'), leadName: '바꾸기 전', otherNames: ['계약 서명자'] };
    const h = mount({ items: [quote] });
    await h.settle();
    const shows = name => boardNodes(h).some(n => n.type === 'b' && text(n) === name);
    assert.ok(shows('바꾸기 전'));
    boardPick(h, '바꾸기 전 1박 등급', '고급 게르');
    Object.assign(h.server[0], { leadName: '바꾼 이름(3인)', customerName: '바꾼 이름(3인)', version: 'c'.repeat(64) });
    await h.refocus();
    assert.ok(shows('바꾼 이름(3인)')); assert.ok(!shows('바꾸기 전'));
    assert.equal(text(boardField(h, '바꾼 이름(3인) 1박 등급')), '고급 게르', '저장하지 않은 편집은 남는다');
    boardButton(h, '모두 저장').props.onClick(); await h.settle();
    assert.equal(h.requests.filter(r => r.options.method === 'PATCH').at(-1).body.expectedVersion, 'a'.repeat(64), '다른 곳의 변경을 덮어쓰지 않게 읽은 버전으로 저장한다');
    h.unmount();
});

test('시트의 패키지를 바로 저장하고 숙소 등급·미저장 편집과 별도로 다시 표시한다', async () => {
    const quote = { ...bookingFixture('quote_booking'), contractPackageType: 'value' };
    quote.assignment.accommodations[0].accommodation.type = '고급 게르';
    const h = mount({ items: [quote] });
    await h.settle();
    const plan = () => text(boardNodes(h).find(n => n.props?.className === 'la-pkg'));
    assert.equal(plan(), '실속패키지', '계약에서 고른 유형이 숙소 등급보다 우선');
    change(boardField(h, '견적 고객 1박 예약메모'), '편집 중');
    boardPick(h, '견적 고객 계약 패키지 변경 · 실속', '풀패키지');
    await h.settle();
    const patches = () => h.requests.filter(r => r.options.method === 'PATCH');
    assert.deepEqual(plain(patches()[0].body.assignment), { contractPackageType: 'full' });
    assert.equal(plan(), '풀패키지');
    assert.equal(boardField(h, '견적 고객 1박 예약메모').props.value, '편집 중');
    assert.notEqual(h.server[0].assignment.accommodations[0].accommodation.adminMemo, '편집 중');
    boardButton(h, '모두 저장').props.onClick(); await h.settle();
    assert.equal(h.server[0].assignment.accommodations[0].accommodation.adminMemo, '편집 중');
    await h.reload();
    assert.equal(plan(), '풀패키지');
    boardPick(h, '견적 고객 계약 패키지 변경 · 풀패키지', '자동 표시');
    await h.settle();
    assert.equal(h.server[0].contractPackageType, '');
    assert.equal(plan(), '풀패키지', '해제하면 배정한 등급으로 돌아간다');
    h.unmount();
});

test('시트 보기: 숙박 행을 저장한 적 없는 예약도 계약 일정의 지역을 시트 지명으로 보여 주고 한 칸을 고치면 모든 숙박일 지역을 함께 저장한다', async () => {
    const quote = { ...bookingFixture('quote_booking'), startDate: '2026-11-01', endDate: '2026-11-03', accommodationsInitialized: false,
        schedule: { source: 'quote', warnings: [], days: [
            { day: 1, date: '2026-11-01', title: '울란바타르 → 테를지 국립공원', region: '' },
            { day: 2, date: '2026-11-02', title: '카라코룸', region: '' },
            { day: 3, date: '2026-11-03', title: '귀국', region: '' }] } };
    quote.assignment.accommodations = [];
    const h = mount({ items: [quote] });
    await h.settle();
    assert.deepEqual(plain([text(boardField(h, '견적 고객 1박 숙소지역')), text(boardField(h, '견적 고객 2박 숙소지역'))]), ['Terelj', 'Kharkhorin']);
    assert.match(boardField(h, '견적 고객 2박 숙소지역').props.className, /is-planned/);
    assert.equal(h.requests.filter(r => r.options.method === 'PATCH').length, 0, '보기만 해서는 저장하지 않는다');
    boardPick(h, '견적 고객 2박 배정 구분', '3인1실');
    boardButton(h, '모두 저장').props.onClick(); await h.settle(); await h.settle();
    const saved = h.requests.filter(r => r.options.method === 'PATCH').at(-1).body.assignment.accommodations;
    assert.deepEqual(plain(saved.map(n => [n.day, n.accommodation.region || '', n.accommodation.assignType || ''])), [[1, 'Terelj', ''], [2, 'Kharkhorin', '3인1실']]);
    h.unmount();
});

test('시트 보기: 숙소를 배정하기 전에도 등급·1실 인원·방수를 정해 저장한다', async () => {
    const quote = bookingFixture('quote_booking');
    quote.assignment.accommodations = [{ day: 1, date: '2026-11-01', accommodation: {} }];
    const h = mount({ items: [quote] });
    await h.settle();
    const cells = () => plain([text(boardField(h, '견적 고객 1박 등급')), text(boardField(h, '견적 고객 1박 1실 인원')), boardField(h, '견적 고객 1박 방수').props.value]);
    assert.deepEqual(cells(), ['미정', '미정', null]);
    boardPick(h, '견적 고객 1박 등급', '일반 게르');
    assert.deepEqual(cells(), ['일반 게르', '4인1실', 1], '등급을 고르면 나머지는 기준대로 보인다');
    boardPick(h, '견적 고객 1박 1실 인원', '1인1실');
    assert.deepEqual(cells(), ['일반 게르', '1인1실', 2]);
    boardField(h, '견적 고객 1박 방수').props.onChange(3); h.render();
    boardButton(h, '모두 저장').props.onClick(); await h.settle(); await h.settle();
    const { accommodation } = h.requests.filter(r => r.options.method === 'PATCH').at(-1).body.assignment.accommodations[0];
    assert.deepEqual(plain([accommodation.name || '', accommodation.type, accommodation.occupancy, accommodation.roomCount]), ['', '일반 게르', '1 хүн/өрөө', 3]);
    await h.reload();
    assert.deepEqual(cells(), ['일반 게르', '1인1실', 3], '다시 열어도 정한 값 그대로다');
    h.unmount();
});

test('시트 보기: 숙소를 고르면 지역을 함께 넣고, 숙박 추가는 마지막 숙박 다음 날로 만들며 추가한 숙박만 지울 수 있다', async () => {
    const h = mount({ items: [bookingFixture('product')] });
    await h.settle();
    assert.equal(boardNodes(h).filter(n => n.props?.className === 'la-remove').length, 0, '계약 일정 숙박은 지울 수 없다');
    boardButton(h, '숙박 추가').props.onClick(); h.render();
    assert.equal(boardNodes(h).filter(n => n.props?.className === 'la-remove').length, 1, '추가한 숙박만 지울 수 있다');
    assert.ok(boardNodes(h).some(n => n.props?.className === 'la-date' && text(n).startsWith('2026-11-02')), '마지막 숙박 다음 날');
    boardPick(h, '상품 고객 2박 숙소지역', '중앙몽골');
    boardPick(h, '상품 고객 2박 숙소정보', '등록 게르 / #?');
    assert.match(text(boardField(h, '상품 고객 2박 메일발송')), /발송전/);
    assert.match(text(boardField(h, '상품 고객 2박 예약상태')), /미정/);
    boardPick(h, '상품 고객 2박 메일발송', '2메일완료');
    change(boardField(h, '상품 고객 2박 메일발송일자'), '2026-10-28');
    boardPick(h, '상품 고객 2박 예약상태', '변경요청');
    boardButton(h, '모두 저장').props.onClick(); await h.settle(); await h.settle();
    const saved = h.requests.filter(r => r.options.method === 'PATCH').at(-1).body.assignment.accommodations;
    assert.deepEqual(plain(saved.map(n => [n.day, n.date, n.accommodation.name || '', n.accommodation.region || '', n.accommodation.bookingStatus || ''])),
        [[1, '2026-11-01', '이전 숙소', '', 'Баталгаажсан'], [2, '2026-11-02', '등록 게르 / #?', '중앙몽골', '변경요청']]);
    assert.equal(saved[1].accommodation.mailStatus, '2메일완료');
    assert.equal(saved[1].accommodation.mailSentDate, '2026-10-28');
    h.unmount();
});

