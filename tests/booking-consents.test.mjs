// 취소 규정과 개인정보 동의는 따로 받는다(상품 예약·상품 계약서·견적 계약서).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('예약 신청은 취소 규정과 개인정보 동의를 각각 받아야 켜진다', () => {
    const consents = read('src/components/reservation-shared/BookingConsents.tsx');
    assert.match(consents, /row\('terms'/); assert.match(consents, /row\('privacyConsent'/);
    assert.doesNotMatch(consents, /취소 규정과 개인정보/);
    for (const path of ['src/components/reservation-desktop/PaymentDesktop.tsx', 'src/components/reservation-mobile/PaymentMobile.tsx']) {
        const source = read(path);
        assert.match(source, /<BookingConsents/); assert.match(source, /const agreed = agreeToTerms && agreeToPrivacy;/);
        assert.match(source, /!agreed \|\| isProcessing/);
    }
    const payment = read('src/pages/Payment.tsx');
    assert.match(payment, /if \(!agreeToTerms\)/); assert.match(payment, /if \(!agreeToPrivacy\)/);
});
test('계약서도 개인정보 동의 칸을 따로 둔다', () => {
    const contract = read('src/pages/DocumentContract.tsx');
    assert.doesNotMatch(contract, /환불 규정과 개인정보/); assert.match(contract, /'-privacy'/);
    assert.match(read('public/계약서.html'), /id="agree_privacy"/);
});
