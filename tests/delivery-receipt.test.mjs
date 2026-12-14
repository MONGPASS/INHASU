// 카카오 알림톡 실제 도착 결과(Solapi 조회)를 화면 상태로 바꾸는 규칙을 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mod = await import(pathToFileURL(path.join(root, 'functions/lib/deliveryReceipt.ts')).href);

test('카톡 도착(4000)은 도착으로 본다', () => {
    const r = mod.receiptFromMessages([{ type: 'ATA', statusCode: '4000', dateReceived: '2026-12-14 14:29:10' }]);
    assert.equal(r.status, 'delivered');
    assert.equal(r.via, 'kakao');
});

test('카톡 실패 뒤 대체 문자가 도착하면 문자로 도착', () => {
    const r = mod.receiptFromMessages([
        { type: 'ATA', statusCode: '3104' },
        { type: 'LMS', statusCode: '4000', replacement: true },
    ]);
    assert.equal(r.status, 'delivered');
    assert.equal(r.via, 'sms');
});

test('대기 중이면 확인 중, 실패면 이유를 남긴다', () => {
    assert.equal(mod.receiptFromMessages([{ type: 'ATA', statusCode: '3000' }]).status, 'pending');
    const failed = mod.receiptFromMessages([{ type: 'ATA', statusCode: '3104', reason: 'x' }]);
    assert.equal(failed.status, 'failed');
    assert.equal(failed.code, '3104');
    assert.match(failed.reason, /카카오톡/);
});

test('알 수 없는 실패 코드는 서비스 사유를 쓴다', () => {
    assert.equal(mod.receiptReason('9999', '서비스 사유'), '서비스 사유');
});
