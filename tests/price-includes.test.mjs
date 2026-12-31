import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({ entryPoints: ['src/components/product/detail/priceIncludes.ts'], bundle: true, write: false, format: 'esm', platform: 'node' });
const { priceIncludes } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);

const included = ['전일정 숙박', '전일정 현지 맛집 식사', '픽업 & 샌딩', '전일정 차량', '전문 가이드', '여행지 입장료', '액티비티 비용', '모카포트 커피'];
const excluded = ['왕복 항공권', '개인경비', '선택관광 비용', '여행자 보험', '휴대폰 유심비'];
const night = (title, accommodation) => ({ id: title, type: 'dayInfo', content: { title, accommodation } });
const event = (title) => ({ id: title, type: 'timeline', content: { title } });
const tiers = [6, 2, 4].map((people) => ({ people, pricePerPerson: 1 }));
const base = { included, excluded, packageType: 'full', pricingOptions: tiers, itineraryBlocks: [night('욜링암', '고급게르'), event('공항 가이드 미팅'), night('울란바토르', '4성급 호텔')] };
const text = (p, title) => priceIncludes(p).rows.find((r) => r.title.startsWith(title))?.text;

test('포함 안내는 오너 문구 그대로, 상품에 저장된 자료로 만든다', () => {
    assert.deepEqual(priceIncludes(base), {
        summary: '숙박, 식사, 차량, 가이드, 입장료 포함',
        rows: [
            { title: '여행에 필요한 것을 모두 담았어요', text: '숙박, 식사, 차량, 가이드, 입장료, 체험, 공항 픽업과 샌딩까지 들어 있어요.' },
            { title: '숙소 등급을 미리 알려 드려요', text: '4성급 호텔 · 고급게르' },
            { title: '현지에서 드는 추가 요금이 하나도 없어요', text: '가이드, 기사 팁을 받지 않아요. 일정에 있는 식사, 입장료, 체험도 더 내지 않아요.' },
            { title: '따로 드는 돈도 미리 알려 드려요', text: '왕복\u00a0항공권, 개인경비, 선택관광, 여행자\u00a0보험, 휴대폰\u00a0유심비만 따로예요.\n하단의 불포함 사항을 체크해 주세요.' },
            { title: '현지 여행사가 직접 운영해요', text: '예약부터 현지 일정까지 저희가 맡아요.' },
            { title: '불편함 없는 프리미엄 여행사예요', text: '숙소부터 식사, 이동까지 하나하나 세심하게 챙겨요.' },
            { title: '인원별 금액을 모두 보여 드려요', text: '2명부터 6명까지 1인 금액을 미리 비교할 수 있어요.' },
        ],
    });
});

test('울란바타르 시내에서 만나는 상품은 픽업을 빼고, 실속은 4성급이 되지 않는다', () => {
    const city = { ...base, packageType: 'value', itineraryBlocks: [night('울란바토르', '시내 호텔'), event('울란바타르 가이드 미팅')] };
    assert.equal(text(city, '여행에'), '숙박, 식사, 차량, 가이드, 입장료, 체험까지 들어 있어요.');
    assert.equal(text(city, '숙소'), '3성급 호텔');
});

test('자료가 없는 항목은 뺀다', () => {
    const none = priceIncludes({ included: [], excluded: [], packageType: null, pricingOptions: [], itineraryBlocks: [] });
    assert.equal(none.summary, '');
    assert.deepEqual(none.rows.map((r) => r.title), ['현지 여행사가 직접 운영해요', '불편함 없는 프리미엄 여행사예요']);
    assert.equal(priceIncludes({ ...base, included: ['전일정 숙박'] }).summary, '숙박 포함');
});

test('현지에서 따로 내는 것이 있는 상품에는 추가 요금이 없다고 적지 않는다', () => {
    const title = '현지에서 드는 추가 요금';
    assert.ok(text(base, title));
    assert.equal(text({ ...base, excluded: [...excluded, '가이드·기사 팁'] }, title), undefined);
    assert.equal(text({ ...base, included: included.filter((v) => !v.includes('입장료')) }, title), undefined);
    const day = (breakfast) => ({ id: 'd', type: 'dayInfo', content: { title: '바양작', meals: { breakfast } } });
    const trip = (middle) => ({ ...base, itineraryBlocks: [day('조식x'), day(middle), day('캠프식')] });
    assert.ok(text(trip('캠프식'), title));
    assert.equal(text(trip('조식x'), title), undefined);
});
