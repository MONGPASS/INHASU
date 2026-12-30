import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

await import('../public/guide-picket.js');
const { GuidePicket } = globalThis;

test('가이드 피켓은 고객 이름(님)·여행 날짜·박/일·담당 가이드를 디자인 형식으로 만든다', () => {
    assert.deepEqual(GuidePicket.fields({ customerName: ' 전해영 ', startDate: '2026-09-20', endDate: '2026-09-23', guideName: 'Oyuka', guidePhone: '+976 8000-0000' }),
        { name: '전해영님', dateText: '2026.09.20 – 09.23', nightsText: '3박 4일', guideName: 'Oyuka', guidePhone: '+976 8000-0000' });
    assert.equal(GuidePicket.fields({ customerName: '이창도 님', startDate: '2026-12-31', endDate: '2027-01-03' }).dateText, '2026.12.31 – 2027.01.03', '해를 넘기면 끝 날짜에 연도를 붙인다');
    const empty = GuidePicket.fields({ customerName: '이창도 님', startDate: '2026-12-31', endDate: '2027-01-03', guidePhone: '+976 1' });
    assert.equal(empty.name, '이창도님'); assert.equal(empty.guideName, '가이드 배정 전'); assert.equal(empty.guidePhone, '', '가이드가 없으면 연락처도 넣지 않는다');
    assert.equal(GuidePicket.fileName({ customerName: '전 해영', startDate: '2026-09-20' }), '가이드피켓_전해영_20260920.png');
    assert.deepEqual([GuidePicket.PNG_W, GuidePicket.PNG_H], [3508, 2480], 'A4 가로 300dpi');
});

test('가이드 피켓 그리기는 3단 밴드(민트·흰 바탕·진녹)에 이름·날짜·가이드를 쓴다', () => {
    const texts = [], fills = [];
    const ctx = new Proxy({ letterSpacing: '0px', measureText: s => ({ width: String(s).length * 20 }), fillText: (s) => texts.push(s),
        fillRect: (x, y, w, h) => fills.push([ctx.fillStyle, y, h]) }, {
        get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; },
    });
    GuidePicket.draw(ctx, GuidePicket.fields({ customerName: '전해영', startDate: '2026-09-20', endDate: '2026-09-23', guideName: 'Oyuka', guidePhone: '+976 1' }), null);
    for (const value of ['WELCOME', '드디어 만났어요!', '전해영님', '2026.09.20 – 09.23', '3박 4일', '함께할 가이드', 'Oyuka', '+976 1', 'MONGOLIA-MILKYWAY.COM']) assert.ok(texts.includes(value), value);
    assert.ok(fills.some(([c, y, h]) => c === '#06C4A0' && y === 0 && h === 176), '위 민트 밴드');
    assert.ok(fills.some(([c, y, h]) => c === '#123B3A' && y === 698 && h === 96), '아래 진녹 밴드');
});

test('가이드 피켓은 가이드 배정 현황에서만 만들고, 가이드용 일정표 두 가지에는 넣지 않는다', () => {
    const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
    assert.match(read('src/components/admin/guides/GuideSchedule.tsx'), /useGuidePicketImage\(picketInput\)[\s\S]*picketAction\(saveGuidePicketPdf\)/);
    assert.doesNotMatch(read('src/components/document/GuideItineraryPrint.tsx'), /Picket/);
    const sheet = read('public/가이드시트.html');
    assert.doesNotMatch(sheet, /picket/i);
    assert.match(sheet, /root\.innerHTML = page1 \+ page2 \+ cashPage;/);
    assert.ok(fs.existsSync(new URL('../public/img/brand/guide-picket-logo.png', import.meta.url)));
});

test('저장한 피켓은 A4 가로 크기다: PDF는 297×210mm 한 쪽, PNG는 300dpi', () => {
    const text = Buffer.from(GuidePicket.pdfOf(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]))).toString('latin1');
    const [, w, h] = text.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/).map(Number);
    assert.ok(Math.abs(w / 72 * 25.4 - 297) < 0.01 && Math.abs(h / 72 * 25.4 - 210) < 0.01);
    assert.match(text, /\/Count 1 /);
    assert.equal(text.slice(Number(text.match(/startxref\n(\d+)/)[1])).slice(0, 4), 'xref');
    const png = GuidePicket.withDpi(fs.readFileSync(new URL('../public/img/brand/guide-picket-logo.png', import.meta.url)));
    const view = new DataView(png.buffer);
    assert.equal(Buffer.from(png.subarray(37, 41)).toString(), 'pHYs');
    assert.deepEqual([view.getUint32(41), view.getUint32(45), png[49]], [11811, 11811, 1]);
    assert.equal(view.getUint32(50), zlib.crc32(png.subarray(37, 50)));
    assert.equal(GuidePicket.fileName({ customerName: '샘플', startDate: '2026-09-20' }, 'pdf'), '가이드피켓_샘플_20260920.pdf');
});

test('긴 고객 이름과 가이드 이름도 A4 폭 안에 들어간다', () => {
    const drawn = [];
    const ctx = new Proxy({ letterSpacing: '0px', font: '', textAlign: '', measureText: s => ({ width: String(s).length * sizeOf() * 0.6 }), fillText: (s, x) => drawn.push([s, x, ctx.textAlign, String(s).length * sizeOf() * 0.6]) }, {
        get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; },
    });
    const sizeOf = () => Number(ctx.font.match(/ ([\d.]+)px/)[1]);
    for (const name of ['ALEXANDRIA MONTGOMERY WELLINGTON FAMILY GROUP', '가나다라마바사아자차카타파하가나다라마바사']) {
        drawn.length = 0;
        GuidePicket.draw(ctx, GuidePicket.fields({ customerName: name, guideName: 'SAMPLE GUIDE WITH A VERY LONG NAME INDEED', guidePhone: '+976 0000-0000' }), null);
        const parts = drawn.filter(([s, , align]) => align === 'center' && s !== '드디어 만났어요!');
        assert.equal(parts.map(p => p[0]).join(' '), `${name}님`);
        for (const [s, , , w] of parts) assert.ok(w <= GuidePicket.W - 90, `${s}: ${w}`);
        const site = drawn.find(([s]) => s === 'MONGOLIA-MILKYWAY.COM'), phone = drawn.find(([s]) => s === '+976 0000-0000');
        assert.ok(phone[1] + phone[3] < site[1] - site[3], '연락처가 사이트 주소에 닿지 않는다');
    }
});
