import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8');
const pc = read('확정일정표.html'), mobile = read('확정일정표-모바일.html');

test('공식 허가증과 은하수 팀 소개는 확정일정표에서 빼고 견적서에는 남긴다', () => {
  for (const html of [pc, mobile]) assert.doesNotMatch(html, /CERTIFICATE|pgCert|secCert|통신판매업신고증|MILKY WAY TEAM|pgTeam|secTeam/);
  for (const page of ['견적서.html', '견적서-모바일.html']) { assert.match(read(page), /통신판매업신고증/); assert.match(read(page), /MILKY WAY TEAM/); }
});

test('첫 장·배정·숙소·일정·명소를 실제 높이로 재서 나눈 뒤 쪽 번호를 매긴다', () => {
  const run = pc.match(/const finalizeSchedule = \(\) => \{([^}]*)\}/)[1];
  const order = ['fitQuotePage()', 'fitAssignPage()', 'paginateAssignmentLodges()', 'paginateSchedule()', 'paginateSpots()', 'paginateProductPages(', 'renumberPages()'].map(name => run.indexOf(name));
  assert.ok(order.every((at, i) => at >= 0 && (!i || at > order[i - 1])));
  // 예약금·잔금·결제·환불규정 네 구역은 넘치면 통째로 다음 장으로 옮길 수 있어야 한다
  const quote = pc.slice(pc.indexOf('const pgQuote = `'), pc.indexOf('const pageOverflow'));
  assert.equal((quote.match(/data-quote-tail/g) || []).length, 4);
  assert.match(quote.slice(quote.lastIndexOf('data-quote-tail')), /\[환불규정\]/);
});

test('몽골어와 몽골예절은 PC 마지막 장과 휴대폰 마지막 구역에 같은 문구로 들어간다', () => {
  assert.equal((pc.match(/ \+ pgArrival \+ pgGuide/g) || []).length, 2);
  assert.equal((mobile.match(/ \+ secArrival \+ secGuide/g) || []).length, 2);
  for (const html of [pc, mobile]) assert.match(html, /<script src="\/mongol-guide\.js"><\/script>/);
  const window = {};
  new Function('window', read('mongol-guide.js'))(window);
  const { WORDS, RULES, page, mobile: phone } = window.MongolGuide;
  assert.equal(WORDS.length, 12);
  assert.equal(RULES.length, 6);
  for (const html of [page('여행사'), phone()]) {
    for (const [ko, sound, mn] of WORDS) for (const text of [ko, sound, mn]) assert.ok(html.includes(text), text);
    for (const [title, body] of RULES) assert.ok(html.includes(title) && html.includes(body), title);
    assert.doesNotMatch(html, /undefined|NaN/);
    // 실물 사진은 파일이 있고, 늦게 떠도 장 높이가 바뀌지 않게 크기를 적는다
    const photos = [...html.matchAll(/<img src="\/([^"]+)" width="840" height="560" alt="[^"]+"/g)].map(m => m[1]);
    assert.equal(photos.length, 6);
    for (const file of photos) assert.ok(read(file).length > 0, file);
  }
});
