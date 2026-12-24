// 상품명 한 줄 표시(src/utils/tourName.ts): 카드의 이름과 출발일, 고르는 목록의 이름
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardName, optionName, splitDeparture } from '../src/utils/tourName.ts';

test('카드는 이름 끝의 출발일을 떼어 따로 보여 준다', () => {
    assert.deepEqual(splitDeparture('은하수 겨울왕국 투어(2027년 2월 21일출발)'), { name: '은하수 겨울왕국 투어', departure: '2027년 2월 21일 출발' });
    assert.deepEqual(splitDeparture('은하수 골프 36홀'), { name: '은하수 골프 36홀', departure: '' });
    assert.equal(cardName('체체궁산+야마트산+열트산'), '체체궁산+야마트산+열트산');
});

test('고르는 목록은 같은 이름의 상품을 기간과 상품 구분으로 나눈다', () => {
    const name = '남고비 사막앤초원';
    assert.equal(optionName({ name, duration: '6박 7일', packageType: 'value' }), '남고비 사막앤초원 · 6박 7일 · 실속');
    assert.equal(optionName({ name, duration: '7박 8일', packageType: 'full' }), '남고비 사막앤초원 · 7박 8일 · 풀패키지');
    assert.equal(optionName({ name, duration: null, packageType: null }), name);
});

test('안내 줄이 출발일을 보여 주는 카드는 이름에서 출발일을 뗀다(두 번 나오지 않게)', () => {
    for (const file of ['home-mobile/TourCard.mobile', 'home-desktop/TourCard.desktop', 'tours-mobile/TourCardMobile', 'tours-mobile/TourListMobile', 'tours-desktop/TourCardDesktop', 'tours-desktop/TourListDesktop', 'estimate-desktop/QuoteDoneBody', 'mypage-desktop/MyLists.desktop']) {
        const source = readFileSync(new URL(`../src/components/${file}.tsx`, import.meta.url), 'utf8');
        assert.match(source, /<TourInfoLines /, file);
        assert.match(source, /cardName\(/, file);
        assert.doesNotMatch(source, />\{p\.name\}<\/(?:h3|span)>/, file);
    }
});
