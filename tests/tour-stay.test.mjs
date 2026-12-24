// 투어 카드의 숙소 줄·공항 픽업 줄(src/utils/tourStay.ts)과 목록 API가 쓰는 SQL(functions/lib/productStay.ts)을 실제 코드로 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { hasAirportRide, stayLine } from '../src/utils/tourStay.ts';
import { STAY_COLUMNS, productStay } from '../functions/lib/productStay.ts';

const line = (names, type) => stayLine(names.map((name) => ({ name })), type);

test('숙소 줄은 묵는 밤에서 만든다 — 호텔 등급은 상품 구분, 게르 등급은 저장된 값', () => {
    assert.equal(line(['4성급 호텔', '고급 게르', '고급 게르', '숙소x'], 'full'), '4성급 호텔 · 고급게르');
    assert.equal(line(['3성급', '일반 게르', '일반 게르', ''], 'value'), '3성급 호텔 · 일반게르');
    // 풀패키지 호텔은 저장이 3성급이어도 4성급, 실속은 3성급(오너 확정)
    assert.equal(line(['일반 게르', '일반 게르', '3성급 호텔', '숙소x'], 'full'), '4성급 호텔 · 일반게르');
    // 호텔에 묵지 않는 상품에는 호텔을 적지 않는다
    assert.equal(line(['일반 게르', '일반 게르', '숙소x'], 'value'), '일반게르');
    assert.equal(line(['게르x', '호텔x', '숙박 없음', null], 'full'), '');
});

test('게르 등급이 섞이면 많고 적음과 관계없이 ‘고급게르 + 일반게르’다', () => {
    assert.equal(line(['4성급 호텔', 'Bayankhad Star Lodge(일반게르)', '고급 게르', '고급 게르'], 'full'), '4성급 호텔 · 고급게르 + 일반게르');
    assert.equal(line(['고급 게르', '3성급 호텔', '일반 게르', '일반 게르'], 'full'), '4성급 호텔 · 고급게르 + 일반게르');
    assert.equal(line(['고급 게르', '일반 게르'], 'full'), '고급게르 + 일반게르');
});

test('등록 숙소는 종류로 읽고, 등급을 모르는 숙소는 저장된 말 그대로 둔다', () => {
    assert.equal(stayLine([{ name: '테를지 롯지 (Terelj Lodge)', type: '고급게르' }, { name: 'Grand Hill Mongolia', type: '호텔' }], 'full'), '4성급 호텔 · 고급게르');
    assert.equal(line(['3성급 호텔 2인1실', '현대식게르 4인1실'], 'full'), '4성급 호텔 · 현대식게르');
    assert.equal(line(['4성급 호텔', '고급 게르 (겨울 운영 확인)', '므릉 여행자 숙소 (겨울 운영 확인)', '고급 캠프 (겨울 운영 확인)'], 'full'), '4성급 호텔 · 고급게르 · 여행자 숙소');
    assert.equal(line(['5성급 호텔'], null), '5성급 호텔');
});

test('공항 픽업·샌딩 줄은 포함 사항에 있고 시내 미팅으로 시작하지 않는 투어만', () => {
    assert.equal(hasAirportRide(['픽업 & 샌딩'], ['가이드미팅 미팅 후 울란바타르 이동']), true);
    assert.equal(hasAirportRide(['픽업 & 샌딩'], ['울란바타르 시내에서 가이드 미팅']), false);
    assert.equal(hasAirportRide(['픽업 & 샌딩'], ['울란바타르 가이드 미팅']), false);
    assert.equal(hasAirportRide(['전일정 숙박'], []), false);
});

test('목록 SQL이 일정에서 숙소와 미팅 항목을 꺼내고, 깨진 일정은 빈칸으로 둔다', () => {
    const db = new DatabaseSync(':memory:');
    db.exec('CREATE TABLE products (id TEXT, package_type TEXT, included TEXT, itinerary_blocks TEXT)');
    const add = db.prepare('INSERT INTO products VALUES (?, ?, ?, ?)');
    const day = (accommodation, accommodationType) => ({ type: 'dayInfo', content: { accommodation, accommodationType } });
    add.run('a', 'full', '["픽업 & 샌딩"]', JSON.stringify([day('4성급 호텔'), { type: 'timeline', content: { title: '울란바타르 가이드 미팅' } }, 'x', { type: 'image', content: '/a.webp' }, day('Terelj', '고급게르'), day('숙소x')]));
    add.run('b', 'value', null, '{깨짐');
    add.run('c', null, '["픽업 & 샌딩"]', null);
    const rows = db.prepare(`SELECT id, package_type, ${STAY_COLUMNS} FROM products ORDER BY id`).all();
    assert.deepEqual(rows.map(productStay), [{ stayLine: '4성급 호텔 · 고급게르', airportRide: false }, { stayLine: '', airportRide: false }, { stayLine: '', airportRide: true }]);
});
