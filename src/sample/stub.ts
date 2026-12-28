// 임시 예시 화면 전용: 모든 /api 요청을 브라우저 안에서 가짜 응답으로 막는다(운영 자료·발송 없음).
if (location.pathname.startsWith('/admin/booking-sample')) {
    const real = window.fetch.bind(window);
    const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
    const at = '2026-12-28T05:06:00Z';
    window.fetch = (input, init) => {
        const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
        if (!url.pathname.startsWith('/api/')) return real(input, init);
        const method = (init?.method || 'GET').toUpperCase();
        if (url.pathname === '/api/auth/me') return json({ user: { id: 'sample-admin', name: '예시 관리자', role: 'admin' }, id: 'sample-admin', name: '예시 관리자', role: 'admin' });
        if (method !== 'GET') return json({ ok: false, state: 'failed', error: '예시 화면이라 보내지 않습니다.' });
        if (url.pathname.startsWith('/api/admin/customer-notices/')) return json({
            source: 'quote_booking', bookingId: 'sample-1', recipient: { name: '홍길동(예시)', phone: '***-****-0000' },
            notices: [
                { kind: 'quote', label: '견적서 도착 안내', available: true, lastAttempt: { state: 'accepted', at } },
                { kind: 'contract', label: '계약서·여행자 정보 요청', available: true, description: '입금 확인 후 여행 계약서 확인·서명과 여행자 정보 입력을 안내합니다.' },
                { kind: 'itinerary', label: '확정 일정표 안내', available: false, reason: '여행 일정을 저장하고 고객에게 공개한 뒤 보내 주세요.' },
                { kind: 'travel_notice', label: '여행 준비 안내', available: true, description: '몽골 여행 주의사항과 준비물 안내 PDF를 보냅니다.' },
            ],
            automation: { enabled: true, notices: [{ kind: 'a', label: '예약금 입금 확인', trigger: '입금 확인을 저장하면', state: 'not_triggered' }, { kind: 'b', label: '계약서 서명 접수', trigger: '고객이 서명하면', state: 'not_triggered' }] },
        });
        if (url.pathname === '/api/admin/assignments') return json({ items: [] });
        return json({ error: 'sample' }, 404);
    };
}
export {};
