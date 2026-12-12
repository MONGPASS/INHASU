import test from 'node:test';
import assert from 'node:assert/strict';
import { clockText, mongoliaCalendarDate, monthCells, nextGoodNight, nightInfo, rangesOf, verdictOf } from '../src/components/guide/milkyCalendar.ts';
import {
    BLOG_TABS, DEFAULT_BLOG_POSTS as BLOG_POSTS, DEFAULT_GUIDE_MEDIA, DEFAULT_SHORTS as SHORTS, DEFAULT_VIDEOS as VIDEOS, blogPhotos, defaultGuideMedia, guideNeedles,
    parseGuideMedia, searchMedia, serializeGuideMedia, splitGuideTitle, visibleGuideMedia, youtubeIdOf,
} from '../src/components/guide/guideMedia.ts';
import { cleanNaverTitle, metaContent, naverMobileUrl } from '../functions/lib/linkPreview.ts';

// 여행 가이드 화면(2026-12-01): 실시간 은하수 달력 계산 + 블로그·영상 목록 + 가이드 제목 나누기.
test('은하수 달력: 매거진 ‘2027 은하수 달력’(남고비 달란자드가드 기준)과 같은 시각·기간', () => {
    const near = (min, h, m, tol = 15) => assert.ok(Math.abs(min - (h * 60 + m)) <= tol, `${min} vs ${h}:${m}`);
    // 2027-06-05 그믐: 밤 10시 55분 어두워짐, 밤 11시 35분 ~ 새벽 3시 5분 은하수 중심부
    const jun = nightInfo(2027, 5, 5);
    assert.equal(jun.kind, 'milky');
    near(jun.darkFrom, 22, 55); near(jun.milkyFrom, 23, 35); near(jun.milkyTo, 24 + 3, 5);
    // 2027-07-04: 밤 11시 10분 ~ 새벽 2시 30분
    const jul = nightInfo(2027, 6, 4);
    near(jul.milkyFrom, 23, 10); near(jul.milkyTo, 24 + 2, 30);
    // 2027-09-01: 밤 9시 25분 ~ 10시 30분
    const sep = nightInfo(2027, 8, 1);
    near(sep.milkyFrom, 21, 25); near(sep.milkyTo, 22, 30);
    const month = (y, m) => Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => nightInfo(y, m, i + 1));
    assert.deepEqual(rangesOf(month(2027, 5), 'milky'), ['6월 1일 – 13일', '6월 25일 – 30일']);
    // 겨울: 은하수 중심부는 밤에 안 뜨고, 그믐 무렵만 별 보기 좋은 밤
    assert.deepEqual(rangesOf(month(2026, 11), 'milky'), []);
    assert.deepEqual(rangesOf(month(2026, 11), 'stars'), ['12월 3일 – 14일']);
    assert.equal(nightInfo(2026, 11, 24).kind, 'none', '보름');
    assert.ok(nightInfo(2026, 11, 24).illum > 0.95);
    assert.equal(clockText(23 * 60 + 35), '밤 11시 35분');
    assert.equal(clockText(24 * 60 + 3 * 60 + 5), '새벽 3시 5분');
    assert.equal(clockText(24 * 60 + 30), '밤 12시 30분');
});

test('달력 칸: 앞 빈칸 + 날짜, 오늘 표시, 다음 은하수 최적일', () => {
    const today = new Date(2026, 11, 1);
    const cells = monthCells(2026, 11, today);
    assert.equal(cells.filter((c) => c === null).length, 2, '2026년 12월 1일은 화요일');
    assert.equal(cells.filter(Boolean).length, 31);
    assert.equal(cells.find((c) => c && c.today).info.day, 1);
    assert.equal(verdictOf(nightInfo(2027, 5, 5)), '은하수 보기 좋은 밤');
    const next = nextGoodNight(new Date(2027, 4, 20));
    assert.equal(next.date.getMonth(), 4, '5월 말 새벽 은하수');
});

test('블로그·영상 목록: 분류가 탭에 있고 주소가 https', () => {
    assert.equal(BLOG_POSTS.length, 18);
    for (const b of BLOG_POSTS) {
        assert.ok(BLOG_TABS.includes(b.kind), b.title);
        assert.match(b.href, /^https:\/\//);
    }
    for (const v of [...Object.values(VIDEOS), ...Object.values(SHORTS)].flat()) assert.match(v.id, /^[\w-]{11}$/);
});

test('가이드 제목은 ‘[머리말] 제목 | 부제’를 나누고, 홉스골은 훕스골로도 찾는다', () => {
    assert.deepEqual(splitGuideTitle('[몽골여행] 2027년 은하수 투어 월별 준비물 | 옷 말고 꼭 챙겨야 할 10가지'), { title: '2027년 은하수 투어 월별 준비물', sub: '옷 말고 꼭 챙겨야 할 10가지' });
    assert.deepEqual(splitGuideTitle('영하 40도의 몽골'), { title: '영하 40도의 몽골', sub: '' });
    assert.ok(guideNeedles('홉스골').includes('훕스골'));
    assert.deepEqual(guideNeedles(' '), []);
});

test('블로그 칸 배경: 운영 여행지 이름으로 모든 글에 글자 없는 사진이 붙고, 같은 분류 안에서는 겹치지 않는다', () => {
    const names = ['몽골리아 은하수 헌팅', '욜린암', '승마 투어', '에르덴조 사원', '유목민 게르 체험', '테르힝 차강 노르', '홉스골', '오르홍폭포', '쳉헤르 온천', '우기호수',
        '울란바타르', '테를지', '칭기즈칸기마상', '자이슨 전망대', '수흐바타르 광장', '하르허린 박물관', '엉거츠산 트레킹'];
    const pick = (keys, index = 0) => {
        const name = names.find((n) => keys.some((k) => n.includes(k)));
        return name ? `${name}#${Math.min(index, 4)}` : '';
    };
    const photos = blogPhotos(pick, BLOG_POSTS);
    assert.ok(photos.every(Boolean), '모든 글에 사진');
    for (const kind of BLOG_TABS.slice(1)) {
        const mine = photos.filter((_, i) => BLOG_POSTS[i].kind === kind);
        assert.equal(new Set(mine).size, mine.length, `${kind} 안에서 겹침`);
    }
    assert.deepEqual(blogPhotos(() => '', BLOG_POSTS.slice(0, 2)), ['', '']);
});

test('여행 가이드 검색: 블로그·영상·쇼츠를 함께 찾고, 홉스골은 훕스골로 쓴 것도 찾는다', () => {
    const hov = searchMedia('홉스골', DEFAULT_GUIDE_MEDIA);
    assert.ok(hov.blogs.length >= 3);
    assert.ok(hov.videos.some((v) => !v.short) && hov.videos.some((v) => v.short));
    assert.equal(new Set(hov.videos.map((v) => v.id)).size, hov.videos.length, '같은 영상은 한 번');
    assert.ok(searchMedia('온천', DEFAULT_GUIDE_MEDIA).videos.length >= 2);
    assert.deepEqual(searchMedia('  ', DEFAULT_GUIDE_MEDIA), { blogs: [], videos: [] });
    assert.deepEqual(searchMedia('없는말xyz', DEFAULT_GUIDE_MEDIA), { blogs: [], videos: [] });
});

test('여행 가이드 관리 저장값: 처음 값·검사·숨김·순서', () => {
    const d = defaultGuideMedia();
    assert.equal(d.blogs.length, 18);
    assert.deepEqual(parseGuideMedia(null), d, '저장한 적 없으면 처음 목록');
    assert.deepEqual(parseGuideMedia('깨진 글자'), d);
    assert.deepEqual(parseGuideMedia(serializeGuideMedia(d)), d, '저장했다 읽으면 그대로');
    const saved = parseGuideMedia({
        blogs: [
            { key: 'a', kind: '홉스골', series: '', title: ' 새 글 ', href: 'https://blog.naver.com/x/1', image: 'javascript:alert(1)' },
            { key: 'b', kind: '없는 분류', title: '버림', href: 'https://blog.naver.com/x/2' },
            { key: 'c', kind: '여행 팁', title: 'http 주소는 버림', href: 'http://blog.naver.com/x/3' },
            { key: 'd', kind: '여행 팁', title: '숨김', href: 'https://blog.naver.com/x/4', hidden: true, image: '/uploads/a.webp' },
        ],
        videos: [{ id: 'https://youtu.be/8vQhwx5xkAI', kind: 'VLOG', title: '영상' }, { id: '8vQhwx5xkAI', kind: 'VLOG', title: '같은 영상' }],
        shorts: [],
    });
    assert.deepEqual(saved.blogs.map((b) => b.key), ['a', 'd']);
    assert.equal(saved.blogs[0].title, '새 글');
    assert.equal(saved.blogs[0].series, '홉스골', '시리즈를 비우면 분류 이름');
    assert.equal(saved.blogs[0].image, undefined, '위험한 사진 주소는 버린다');
    assert.equal(saved.blogs[1].image, '/uploads/a.webp');
    assert.deepEqual(saved.videos, [{ id: '8vQhwx5xkAI', kind: 'VLOG', title: '영상', badge: 'VLOG' }], '주소에서 id만, 같은 영상은 한 번');
    assert.deepEqual(saved.shorts, [], '비운 목록은 비운 대로');
    const shown = visibleGuideMedia(saved);
    assert.deepEqual(shown.blogs.map((b) => b.title), ['새 글'], '숨긴 글은 고객 화면에서 빠진다');
    assert.deepEqual(shown.videos.VLOG.map((v) => v.id), ['8vQhwx5xkAI']);
    assert.deepEqual(shown.videos['여행 꿀팁'], []);
    assert.equal(blogPhotos(() => 'spot', [{ ...saved.blogs[1] }])[0], '/uploads/a.webp', '올린 사진이 있으면 그 사진');
});

test('유튜브 주소에서 영상 id 꺼내기', () => {
    for (const u of ['https://www.youtube.com/watch?v=8vQhwx5xkAI&t=3', 'https://youtu.be/8vQhwx5xkAI', 'https://youtube.com/shorts/8vQhwx5xkAI?feature=share', 'https://m.youtube.com/watch?v=8vQhwx5xkAI', '8vQhwx5xkAI']) {
        assert.equal(youtubeIdOf(u), '8vQhwx5xkAI', u);
    }
    assert.equal(youtubeIdOf('https://evil.com/watch?v=8vQhwx5xkAI'), '');
    assert.equal(youtubeIdOf(''), '');
});

test('네이버 블로그 제목 불러오기: 네이버 글 주소만 받고 og:title을 읽는다', () => {
    assert.equal(naverMobileUrl('https://blog.naver.com/tulgabolor2/224284069886'), 'https://m.blog.naver.com/tulgabolor2/224284069886');
    assert.equal(naverMobileUrl('https://blog.naver.com/PostView.naver?blogId=tulgabolor2&logNo=224284069886'), 'https://m.blog.naver.com/tulgabolor2/224284069886');
    assert.equal(naverMobileUrl('https://evil.com/tulgabolor2/224284069886'), '');
    assert.equal(naverMobileUrl('https://blog.naver.com/tulgabolor2'), '');
    assert.equal(naverMobileUrl('http://169.254.169.254/latest'), '');
    const html = '<meta property="og:title" content="몽골 &amp; 홉스골 여행후기 : 네이버 블로그"><meta property="og:image" content="https://blogthumb.pstatic.net/a.jpg">';
    assert.equal(cleanNaverTitle(metaContent(html, 'og:title')), '몽골 & 홉스골 여행후기');
    assert.equal(metaContent(html, 'og:image'), 'https://blogthumb.pstatic.net/a.jpg');
});

test('2027년 두 달력은 모든 날짜의 관측 추천 기준을 공유한다', async () => {
    const { default: { n } } = await import('../src/components/calendar2027/night-data.json', { with: { type: 'json' } });
    const { isNightRecommended } = await import('../src/components/calendar2027/night-recommendation.js');
    assert.equal(n.length, 365);
    const months = new Set();
    for (const [md, , , , , illumination, darkMinutes] of n) {
        const [m, d] = md.split('-').map(Number);
        const night = nightInfo(2027, m - 1, d);
        assert.deepEqual(night.recommendation, { illumination, darkMinutes, marked: isNightRecommended(illumination, darkMinutes) }, md);
        if (night.recommendation.marked) months.add(m);
    }
    assert.equal(months.size, 12);
    assert.equal(nightInfo(2027, 0, 7).recommendation.marked, true);
    assert.equal(nightInfo(2027, 0, 7).milkyMinutes, 0);
    assert.equal(nightInfo(2027, 8, 1).recommendation.marked, true);
    assert.equal(nightInfo(2027, 8, 30).recommendation.marked, true);
    assert.equal(isNightRecommended(25, 180), true);
    assert.equal(isNightRecommended(26, 180), false);
    assert.equal(isNightRecommended(25, 179), false);
});

test('오늘은 한국이 먼저 자정을 지나도 몽골 날짜를 사용한다', () => {
    const before = mongoliaCalendarDate(Date.parse('2026-12-31T15:30:00Z'));
    const after = mongoliaCalendarDate(Date.parse('2026-12-31T16:00:00Z'));
    assert.deepEqual([before.getFullYear(), before.getMonth(), before.getDate()], [2026, 11, 31]);
    assert.deepEqual([after.getFullYear(), after.getMonth(), after.getDate()], [2027, 0, 1]);
});
