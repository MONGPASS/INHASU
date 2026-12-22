import test from 'node:test';
import assert from 'node:assert/strict';
import { embeddedImageCount, embeddedImageFile, uploadEmbeddedImages } from '../src/components/admin/magazine/embeddedImages.ts';

const png = `data:image/png;base64,${Buffer.from('first-photo').toString('base64')}`;
const jpg = `data:image/jpeg;base64,${Buffer.from('second-photo').toString('base64')}`;

test('붙여넣은 사진만 업로드 주소로 바꾸고 글·순서·크기·이미 올린 사진은 그대로 둔다', async () => {
    const html = `<h2>제목</h2><p>앞&nbsp;글<img src="${png}" width="50%"></p><p><img src="/api/images/a.webp"></p><p class="ql-align-center"><img src="${jpg}">뒤</p><p><img src="${png}"></p>`;
    assert.equal(embeddedImageCount(html), 3);
    const files = [];
    const result = await uploadEmbeddedImages(html, async file => { files.push([file.name, file.type, await file.text()]); return `/api/images/up-${files.length}.webp`; });
    assert.deepEqual(files, [['pasted-1.png', 'image/png', 'first-photo'], ['pasted-2.jpg', 'image/jpeg', 'second-photo']]);
    assert.equal(result, html.replaceAll(png, '/api/images/up-1.webp').replaceAll(jpg, '/api/images/up-2.webp'));
    assert.equal(embeddedImageCount(result), 0);
});

test('사진이 없으면 올리지 않고, 하나라도 실패하면 본문을 바꾸지 않는다', async () => {
    const plain = '<p>data:image 이야기 <img src="/api/images/a.webp"></p>';
    assert.equal(await uploadEmbeddedImages(plain, () => assert.fail('올릴 사진이 없다')), plain);
    let calls = 0;
    await assert.rejects(uploadEmbeddedImages(`<img src="${png}"><img src="${jpg}">`, async () => { if (++calls === 2) throw new Error('413'); return '/ok.webp'; }), /413/);
});

test('파일 이름과 형식을 데이터 주소에서 읽는다', async () => {
    const file = embeddedImageFile(jpg, 'photo');
    assert.equal(file.name, 'photo.jpg'); assert.equal(file.type, 'image/jpeg'); assert.equal(await file.text(), 'second-photo');
});
