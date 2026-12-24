// 투어 카드의 숙소 줄·공항 픽업 줄(src/utils/tourStay.ts)과 목록 API가 쓰는 SQL(functions/lib/productStay.ts)을 실제 코드로 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { hasAirportRide, nightStay, stayLine } from '../src/utils/tourStay.ts';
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
    const day = (accommodation, accommodationType, title) => ({ type: 'dayInfo', content: { title, accommodation, accommodationType } });
    add.run('a', 'full', '["픽업 & 샌딩"]', JSON.stringify([day('4성급 호텔'), { type: 'timeline', content: { title: '울란바타르 가이드 미팅' } }, 'x', { type: 'image', content: '/a.webp' }, day('Terelj', '고급게르'), day('일반 게르', '', '홉스골 호수'), day('숙소x')]));
    add.run('b', 'value', null, '{깨짐');
    add.run('c', null, '["픽업 & 샌딩"]', null);
    const rows = db.prepare(`SELECT id, package_type, ${STAY_COLUMNS} FROM products ORDER BY id`).all();
    assert.deepEqual(rows.map(productStay), [{ stayLine: '4성급 호텔 · 고급게르', airportRide: false }, { stayLine: '', airportRide: false }, { stayLine: '', airportRide: true }]);
});

test('지역별 실제 숙소(오너가 알려 준 값)가 저장된 숙소 글보다 먼저다', () => {
    const night = (title, name, type = 'full') => nightStay({ title, name }, type);
    for (const place of ['신이데르', '테르힝차강 호수', '테르힌차간노르', '볼간', '오랑터거', '바양작 · 바그가즈린촐로', '이흐가즈린 촐로']) assert.equal(night(place, '고급 게르'), '일반게르', place);
    for (const place of ['차강소브라가', '욜린암', '욜린암 · 헝고린 엘스', '바양작', '에르덴트 · 홉스골', '홉스골 호수']) {
        assert.equal(night(place, 'Bayankhad Star Lodge(일반게르)'), '고급게르', place);
        assert.equal(night(place, '일반 게르', 'value'), '일반게르', place);
    }
    // 4성급은 울란바타르 호텔뿐 — 지방은 풀패키지도 3성급, 등급을 듣지 못한 볼간은 「호텔」
    assert.equal(night('홉스골 · 에르덴트', '4성급'), '3성급 호텔');
    assert.equal(night('므릉', '므릉 여행자 숙소 (겨울 운영 확인)'), '3성급 호텔');
    assert.equal(night('에르덴트', '3성급', 'value'), '3성급 호텔');
    assert.equal(night('볼간', '3성급 호텔'), '호텔');
    // 정하지 않은 지역·묵지 않는 날은 그대로
    assert.equal(night('바그가즈린촐로 · 테를지', '일반 게르'), '일반게르');
    assert.equal(night('울란바타르', '3성급 호텔'), '4성급 호텔');
    assert.equal(night('테를지>울란바타르', 'Grand Hill 호텔'), '4성급 호텔');
    assert.equal(night('울란바타르', '3성급', 'value'), '3성급 호텔');
    assert.equal(night('홉스골', '목조형 숙소'), '목조형 숙소');
    assert.equal(night('바양작 · 공항', '숙소x'), '');
});

test('실제 상품 일정의 카드 줄', () => {
    const tour = (days, type) => stayLine(days.map(([title, name]) => ({ title, name })), type);
    assert.equal(tour([['차강소브라가', '일반 게르'], ['바그가즈린촐로', '일반 게르'], ['테를지', '일반 게르'], ['울란바타르', '3성급 호텔']], 'full'), '4성급 호텔 · 고급게르 + 일반게르');
    assert.equal(tour([['테를지', '고급 게르'], ['에르덴트', '3성급 호텔'], ['홉스골 호수', '일반게르'], ['울란바타르', '4성급 호텔']], 'full'), '4성급 호텔 + 3성급 호텔 · 고급게르');
    assert.equal(tour([['공항 · 에르덴트', '4성급'], ['에르덴트 · 홉스골', '고급 게르'], ['에르덴트 · 테를지국립공원', '고급 게르']], 'full'), '3성급 호텔 · 고급게르');
});
