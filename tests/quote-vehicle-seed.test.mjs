import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { applyQuoteVehicleSeed } from '../functions/lib/quoteVehicleSeed.mjs';

const I = n => `/api/img/${n}_resource.webp`;
// 2026-12-18 운영 등록 정보와 같은 모양(번호판은 모두 빈칸).
const prod = () => ({
  'Starex': { img: I(1), imgs: [I(1), I(2)], seats: '6인승', luggage: '6개', desc: '스타렉스', plate: '' },
  '토요타 벨파이어': { img: I(3), imgs: [I(3), I(4)], seats: '6인승', luggage: '5-6개', desc: '', plate: '' },
  '하이에스(8인승)': { img: I(5), imgs: [I(5), I(6)], seats: '8인승', luggage: '', desc: '8', plate: '' },
  '하이에스(6인승)': { img: I(7), imgs: [I(7)], seats: '6인승', luggage: '', desc: '6', plate: '' },
  '토요타 알파트': { img: I(8), imgs: [I(8), I(9)], seats: '6', luggage: '대형 캐리어 4개 적재 가능', desc: '', plate: '' },
  '소형버스': { img: I(10), imgs: [I(10), I(11)], seats: '12인승', region: '', desc: '', plate: '' },
  '대형버스': { img: I(12), imgs: [I(12), I(13)], seats: '45 인승', desc: '', plate: '' },
  '하이에스': { img: I(14), imgs: [I(14), I(15), I(16), I(17)], seats: '12인승', luggage: '12개', desc: '12', plate: '' },
});

test('견적서 차량 9대: 하이에스 합치기·이름 바꾸기, 새 차량 2대', () => {
  const out = applyQuoteVehicleSeed(prod());
  assert.deepEqual(Object.keys(out).sort(), ['Starex', '대형버스', '소형버스', '토요타 랜드크루저', '토요타 벨파이어', '토요타 알파트', '푸르공', '하이에스', '하이에스(12인승)'].sort());
  assert.equal(out['하이에스'].seats, '6~8인승');
  assert.equal(out['하이에스'].desc, '8');
  assert.deepEqual(out['하이에스'].imgs.slice(0, 2), [I(7), I(6)]);
  assert.equal(out['하이에스(12인승)'].desc, '12');
  assert.deepEqual(out['하이에스(12인승)'].imgs.slice(0, 2), ['/img/quote-vehicles/h12_o.webp', I(6)]);
  assert.ok(out['하이에스(12인승)'].imgs.includes(I(14)), '예전 사진은 남긴다');
  assert.deepEqual(out['토요타 벨파이어'].imgs, [I(3), I(4)], '벨파이어는 자기 사진 그대로');
  assert.equal(out['소형버스'].img, '/img/quote-vehicles/sbus_o.webp');
  assert.equal(out['소형버스'].seats, '15인승(최대 12인)');
  assert.equal(out['푸르공'].comfort, 1);
  assert.equal(out['푸르공'].recommendPlaces, '남고비');
  assert.equal(out['Starex'].desc, '스타렉스', '다른 칸은 그대로');
  assert.deepEqual(Object.entries(out).filter(([, v]) => v.standard).map(([k]) => k).sort(), ['토요타 알파트', '하이에스'].sort());
  for (const row of Object.values(out)) {
    assert.ok(row.comfort >= 1 && row.comfort <= 5);
    assert.ok(row.recommendFor && row.recommendPlaces);
    assert.equal(row.img, row.imgs[0]);
    for (const p of row.imgs.filter(p => p.startsWith('/img/'))) assert.ok(existsSync(new URL(`../public${p}`, import.meta.url)), p);
  }
});

test('견적서 차량 9대: 두 번 실행해도 같은 결과', () => {
  const once = applyQuoteVehicleSeed(prod());
  assert.deepEqual(Object.keys(applyQuoteVehicleSeed(once)).sort(), Object.keys(once).sort());
});
