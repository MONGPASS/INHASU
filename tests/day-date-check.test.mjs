import test from 'node:test';
import assert from 'node:assert/strict';
import { dayDateMismatches, dayDateWarning, dayKeyFrom, dayLabel, typedMonthDay } from '../src/utils/dayDateCheck.ts';

test('출발일에서 일차 날짜를 계산하고 견적서와 같은 모양으로 적는다', () => {
    assert.equal(dayKeyFrom('2027-04-03', 1), '2027-04-04');
    assert.equal(dayKeyFrom('2027-12-31', 1), '2028-01-01');
    assert.equal(dayKeyFrom('', 1), '');
    assert.equal(dayLabel('2027-04-04'), '04.04(일)');
});

test('여러 모양으로 적힌 날짜 글에서 월·일을 읽고, 날짜가 아닌 글은 무시한다', () => {
    assert.deepEqual(typedMonthDay('04.05(월)'), { month: 4, day: 5 });
    assert.deepEqual(typedMonthDay('2027-04-05'), { month: 4, day: 5 });
    assert.deepEqual(typedMonthDay('4/5'), { month: 4, day: 5 });
    assert.deepEqual(typedMonthDay('4월 5일'), { month: 4, day: 5 });
    assert.equal(typedMonthDay('둘째 날'), null);
    assert.equal(typedMonthDay(''), null);
    assert.equal(typedMonthDay(undefined), null);
});

test('1박2일 예약의 2일차가 04.05로 적혀 있으면(운영 사례) 04.04(일)이라고 알려 준다', () => {
    const days = [{ day: 1, date: '04.03(토)' }, { day: 2, date: '04.05(월)' }];
    assert.deepEqual(dayDateMismatches('2027-04-03', days), [{ day: 2, typed: '04.05(월)', expected: '04.04(일)' }]);
    assert.match(dayDateWarning('2027-04-03', days), /^2일차 날짜가 ‘04\.05\(월\)’로 적혀 있는데 출발일 기준으로는 04\.04\(일\)이에요\./);
});

test('맞는 날짜·빈 날짜·출발일 없음은 경고하지 않고, 여러 일차가 틀리면 개수를 붙인다', () => {
    assert.equal(dayDateWarning('2027-04-03', [{ d: 1, date: '04.03(토)' }, { d: 2, date: '' }, { d: 3, date: '2027-04-05' }]), '');
    assert.equal(dayDateWarning('', [{ day: 2, date: '04.09' }]), '');
    const warn = dayDateWarning('2027-04-03', [{ date: '04.04' }, { date: '04.06' }, { date: '04.07' }]);
    assert.match(warn, /^1일차 .* 외 2개 일차\./);
});
