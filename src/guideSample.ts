// 임시 미리보기(지어낸 고객). 반영 전에 지운다. 모든 /api 요청을 이 파일이 대신 답하므로 운영 자료를 읽거나 바꾸지 않는다.
const FLAG = 'mw_guide_sample';
if (location.pathname === '/admin/guide-sample') { sessionStorage.setItem(FLAG, '1'); history.replaceState(null, '', '/admin/quote-desk/resources'); }
if (sessionStorage.getItem(FLAG) && location.pathname.startsWith('/admin')) {
    const day = (n: number) => { const d = new Date(Date.now() + 9 * 3600e3 + n * 864e5); return d.toISOString().slice(0, 10); };
    const G = [{ id: 'g1', name: '가이드 가' }, { id: 'g2', name: '가이드 나' }, { id: 'g3', name: '가이드 다' }];
    const V = [{ id: 'v1', name: '스타렉스' }, { id: 'v2', name: '푸르공' }];
    const items = ([['샘플 고객 1', 1, 3, 0, 0], ['ALEXANDRIA MONTGOMERY FAMILY', 9, 5, 0, null], ['샘플 고객 3', 20, 2, 1, null], ['샘플 고객 4', 38, 3, null, 1], ['샘플 고객 5', 60, 4, null, null]] as const)
        .map(([customerName, s, n, g, v], i) => ({ key: `quote_booking:s${i}`, id: `s${i}`, source: 'quote_booking', status: 'confirmed', version: '1', customerName, productName: '중앙몽골', region: '중앙몽골', travelers: 2 + i,
            startDate: day(s), endDate: day(s + n), assignment: { guide: g === null ? { id: '', name: '', phone: '' } : { ...G[g], phone: '+976 0000-0000' }, vehicle: { type: v === null ? '' : V[v].name, phone: '' }, accommodations: [] } }));
    const map = (list: Array<{ id: string; name: string }>) => Object.fromEntries(list.map(x => [x.name, x]));
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
        const url = new URL(input instanceof Request ? input.url : String(input), location.href), path = url.pathname;
        if (!path.startsWith('/api/')) return real(input, init);
        const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
        if (path === '/api/auth/me') return json({ user: { id: 'sample', name: '미리보기', email: 'sample@example.invalid', role: 'admin' } });
        if (path === '/api/auth/quote-desk') return json({ token: 'sample', userId: 'sample' });
        if (path.startsWith('/api/admin/assignments/')) {
            const item = items.find(x => path.endsWith(`/${x.id}`))!; Object.assign(item, { assignment: JSON.parse(String(init?.body)).assignment }); return json({ item });
        }
        if (path === '/api/admin/assignments') return json({ items, warnings: [] });
        if (path === '/api/data/guides') return json({ ok: true, data: map(G) });
        if (path === '/api/data/vehicles') return json({ ok: true, data: map(V) });
        if (path.startsWith('/api/data/')) return json({ ok: true, data: path.endsWith('_cats') ? [] : {} });
        return json({ error: '미리보기에서는 이 화면을 열 수 없습니다.' }, 503);
    };
    const open = window.open.bind(window);
    window.open = (href, target, features) => {
        const id = String(href || '').match(/^\/가이드시트\?id=(s\d)$/)?.[1], b = items.find(x => x.id === id);
        if (!b) return open(href, target, features);
        const days = Math.round((+new Date(b.endDate) - +new Date(b.startDate)) / 864e5) + 1;
        sessionStorage.setItem('leaders_guide_sheet_print', JSON.stringify({ id, name: b.customerName, destination: '중앙몽골', depart: b.startDate, return_: b.endDate, adult: b.travelers, quote: { pax: b.travelers, intensity: 2 },
            booking: { assign: { guide: { name: b.assignment.guide.name, phone: '+976 0000-0000' }, vehicle: { type: b.assignment.vehicle.type } }, travelers: [{ nameKo: '샘플 여행자', phone: '010-0000-0000' }], contractPackageType: 'value',
                days: Array.from({ length: days }, (_, i) => ({ day: i + 1, dest: ['울란바타르', '테를지', '엘승타사르하이', '하르허린'][i % 4], items: ['샘플 일정', '샘플 체험'], stay: '게르', meals: { b: 'O', l: 'O', d: 'O' } })) } }));
        const w = open(`/가이드시트?adminPrint=1&id=${id}`, target, features);
        sessionStorage.removeItem('leaders_guide_sheet_print');
        return w;
    };
}
