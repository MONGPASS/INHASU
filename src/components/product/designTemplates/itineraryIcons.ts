/** 여행지별 일정표의 활동 아이콘 — 오너 디자인의 선 아이콘 그대로, 일정 항목 제목의 낱말로 고른다 */

const RULES: { test: RegExp; label: string; draw: string }[] = [
    { test: /카약/, label: '카약', draw: '<path d="M2.5 16c4.5 2.6 14.5 2.6 19 0-4.5-2.6-14.5-2.6-19 0z"/><path d="M17.5 4.5 6.5 20"/><path d="M16.6 3.4l2.6 1.8-1.2 1.7-2.6-1.8zM5.4 18.6l2.6 1.8-1.2 1.7-2.6-1.8z"/>' },
    { test: /순록|차탄/, label: '순록 체험', draw: '<path d="M9 9.5C7 9 5.5 7.5 5.5 4.5M5.5 6.5 3.5 5.5M5.5 7.5 3.5 8.5"/><path d="M15 9.5c2-.5 3.5-2 3.5-5M18.5 6.5l2-1M18.5 7.5l2 1"/><path d="M9 9.5h6l-1 5.5h-4z"/><path d="M10 15l.8 4.5h2.4L14 15"/><circle cx="10.6" cy="12" r=".6"/><circle cx="13.4" cy="12" r=".6"/>' },
    { test: /보트|유람선/, label: '보트', draw: '<path d="M3 15h18l-2.5 4.5h-13z"></path><path d="M12 15V4l6 9h-6"></path>' },
    { test: /기마\s*동상|기마상|칭기스칸\s*동상|칭기즈칸\s*동상/, label: '칭기스칸 동상', draw: '<path d="M4 21.5h16M5.5 21.5v-2h13v2"/><path d="M6.5 13h8.3l2.3-3.2 1.7.3.5 1.2-1.5.5-1.4 2.8v4.9M6.5 13c-.6 0-1 .5-1 1v1.5M6.5 13v6.5M9.5 16v3.5M14 16v3.5M6.5 16h9.4"/><path d="M10.8 13V9M10.8 10.2l2.6.8"/><circle cx="10.8" cy="7" r="1.4"/>' },
    { test: /거북\s*바위/, label: '거북바위', draw: '<path d="M2.5 20.5h19"></path><path d="M4 20.5l2.5-8 3.5-2 2 3 2.5-6 3 2 2.5 11"></path><path d="M10 10.5l1.5 4"></path>' },
    { test: /승마|말\s*타기/, label: '승마', draw: '<path d="M8.5 21c0-3.5 1-5.5 2.8-7.5l-2.6.3-2.4.9c-.9.3-1.8-.3-1.8-1.2 0-.4.1-.7.4-1L9.5 6c1-1.3 2.6-2 4.2-2l1.1-1.7.9 2c2.6 1.1 4.3 3.8 4.3 6.8V21"/><circle cx="11.6" cy="7.6" r=".9" fill="currentColor" stroke="none"/><path d="M15.7 4.8c.7 2.2.3 4.6-1.2 6.4"/>' },
    { test: /낙타/, label: '낙타 타기', draw: '<path d="M3.5 14.5c0-3.2 1.4-5.5 3.3-5.5 1.6 0 2 2.4 3.3 2.4s1.6-4.4 3.4-4.4c1.6 0 2.3 2.6 2.5 5.5"/><path d="M16 12.5l1.4-6c.2-.8.8-1.5 1.6-1.5h1.3l1.2 1.6-1.7.5-1.4 6.6c-.3 1.2-1.3 2.3-2.4 2.3H4.5"/><path d="M6 15.5V21M9 15.5V21M13.5 15.5V21M16.5 15.5V21"/><path d="M3.5 13.5l-1 2.5"/>' },
    { test: /모래\s*썰매/, label: '모래썰매', draw: '<path d="M2.5 19.5c3-6 6.5-9 9.5-9s6.5 3 9.5 9z"/><path d="M12 10.5c-1 3-1 6 1 9"/><circle cx="17.5" cy="5.5" r="2"/>' },
    { test: /온천/, label: '온천', draw: '<path d="M7.5 3.5c-1 1.1-1 2.2 0 3.3s1 2.2 0 3.3M12 3.5c-1 1.1-1 2.2 0 3.3s1 2.2 0 3.3M16.5 3.5c-1 1.1-1 2.2 0 3.3s1 2.2 0 3.3"/><path d="M3 13.5h18v1.5a5.5 5.5 0 0 1-5.5 5.5h-7A5.5 5.5 0 0 1 3 15z"/>' },
    { test: /화산/, label: '화산 트레킹', draw: '<path d="M2.5 20.5 9 9h6l6.5 11.5z"/><path d="M9 9c1 1.5 5 1.5 6 0"/><path d="M10.5 6c0-1.5 1-2 1.5-3.5M13.5 6.5c.5-1 1.5-1.5 2-2.5"/>' },
    { test: /폭포/, label: '폭포', draw: '<path d="M3 4.5h18"/><path d="M5.5 4.5v6M18.5 4.5v6"/><path d="M9.5 4.5v10M12 4.5v12M14.5 4.5v10"/><path d="M3.5 19.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 2.5 1 3.5.2"/>' },
    { test: /협곡|골짜기/, label: '협곡', draw: '<path d="M2.5 5.5h5l1.5 6 1 3h4l1-3 1.5-6h5"/><path d="M10 14.5c.7 2 3.3 2 4 0"/><path d="M2.5 20.5h19M12 17v3.5"/>' },
    { test: /절벽/, label: '절벽 전망', draw: '<path d="M2.5 20.5h19"/><path d="M3.5 20.5V9.5l3-2 2 1.5 3-3 2.5 2 3-1.5 3.5 2.5v12"/><path d="M3.5 13h17M3.5 16.5h17"/>' },
    { test: /기암|암석|바위산/, label: '기암괴석', draw: '<path d="M2.5 20.5h19"/><path d="M4 20.5l2.5-8 3.5-2 2 3 2.5-6 3 2 2.5 11"/><path d="M10 10.5l1.5 4"/>' },
    { test: /트레킹|하이킹|등산|올레/, label: '트레킹', draw: '<path d="M7 3.5h5l.5 8 6 2.5c1.2.5 2 1.5 2 2.8v2.7H4.5l1-4z"/><path d="M4.5 16.5h16"/>' },
    { test: /사원|수도원|아리야발|에르덴조/, label: '사원 관람', draw: '<path d="M2.5 9.5 12 4l9.5 5.5"/><path d="M5.5 9.5v3.5h13V9.5"/><path d="M3.5 13h17"/><path d="M5.5 13v7.5h13V13"/><path d="M10.2 20.5v-4h3.6v4"/><path d="M12 2v2"/>' },
    { test: /박물관/, label: '박물관', draw: '<path d="M3 20.5h18M4.5 18h15"/><path d="M3.5 9.5 12 4l8.5 5.5z"/><path d="M6 9.5V18M10 9.5V18M14 9.5V18M18 9.5V18"/>' },
    { test: /전통\s*의상|델\s*체험/, label: '전통의상', draw: '<path d="M9 3.5l3 2.5 3-2.5 4.5 3-1.8 3.5-2.2-1.2v11.7H8.5V8.8L6.3 10 4.5 6.5z"/><path d="M12 6v14.5M12 11l3.5-1.5"/>' },
    { test: /공연|노마딕\s*쇼|나담/, label: '전통 공연', draw: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>' },
    { test: /활쏘기|양궁/, label: '활쏘기', draw: '<path d="M7 3c6 3.5 6 14.5 0 18"/><path d="M7 3v18"/><path d="M3.5 12H20"/><path d="M17 9l3 3-3 3"/><path d="M3.5 12l-1.5-1.5M3.5 12L2 13.5"/>' },
    { test: /시내\s*(?:투어|관광|구경)|도심/, label: '시내 관광', draw: '<path d="M3 20.5h18"/><path d="M4.5 20.5V9h6v11.5M10.5 20.5V5h6v15.5M16.5 20.5v-8h3v8"/><path d="M6.5 12h2M6.5 15h2M12.5 8h2M12.5 11h2M12.5 14h2"/>' },
    { test: /장보기|마트/, label: '장보기', draw: '<path d="M3 4.5h2.5l2.3 10.5h9.7l2-7.5H6.3"/><circle cx="9" cy="18.8" r="1.5"/><circle cx="16.5" cy="18.8" r="1.5"/>' },
    { test: /쇼핑|기념품|캐시미어/, label: '쇼핑', draw: '<rect x="3.5" y="9" width="17" height="11.5" rx="1"></rect><path d="M2.5 9h19M12 9v11.5"></path><path d="M12 9C10 5 6.5 5 7 7.5S12 9 12 9zM12 9c2-4 5.5-4 5-1.5S12 9 12 9z"></path>' },
    { test: /허르헉/, label: '허르헉', draw: '<path d="M4.5 11.5h15v2a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6z"/><path d="M3 11.5h18"/><path d="M9 4.5c-.8.9-.8 1.8 0 2.7s.8 1.8 0 2.7M14 4.5c-.8.9-.8 1.8 0 2.7s.8 1.8 0 2.7"/>' },
    { test: /캠프\s*파이어|모닥불/, label: '캠프파이어', draw: '<path d="M12 3c1 3 4.5 4.5 4.5 8.5A4.5 4.5 0 0 1 7.5 11.5c0-1.8 1-3 2-3.8.2 1.6 1 2.3 1.7 2.3C11.5 7.5 11 5.5 12 3z"></path><path d="M4 21l16-3M4 18l16 3"></path>' },
    { test: /야영|텐트/, label: '야영', draw: '<path d="M12 4 2.5 20h19z"/><path d="M12 4v16M9 20l3-5 3 5"/><path d="M12 4l-1.2-1.5M12 4l1.2-1.5"/>' },
    { test: /노을|일몰|선셋/, label: '노을 감상', draw: '<path d="M12 3.5v3M5.4 8l1.6 1.6M18.6 8 17 9.6M2.5 15.5h2.5M19 15.5h2.5"/><path d="M7.5 15.5a4.5 4.5 0 0 1 9 0"/><path d="M2.5 19.5h19"/>' },
    { test: /산책/, label: '산책', draw: '<path d="M12 3 6.5 11h3L6 16h12l-3.5-5h3z"/><path d="M12 16v4.5"/>' },
    { test: /은하수\s*(?:헌팅|감상|관측|관찰|보기|촬영|체험|사진)|^은하수$|별\s*(?:보기|감상|관측|구경)|별밤|별빛/, label: '별 보기', draw: '<path d="M19.5 14.6A8 8 0 1 1 9.4 4.5a6.4 6.4 0 0 0 10.1 10.1z"/><path d="M16.5 3v3.5M14.75 4.75h3.5M20.5 8.5v2.5M19.25 9.75h2.5"/>' },
    { test: /픽업|가이드\s*미팅/, label: '가이드 미팅', draw: '<circle cx="9" cy="7.5" r="3.2"/><path d="M2.8 20c0-3.4 2.8-5.8 6.2-5.8s6.2 2.4 6.2 5.8"/><path d="M15.8 4.6a3.2 3.2 0 0 1 0 6"/><path d="M17.6 14.6c2.1.6 3.6 2.6 3.6 5.4"/>' },
    { test: /샌딩|공항\s*(?:출발|이동)|투어\s*종료/, label: '공항 샌딩', draw: '<path d="M21 15.5 13.5 11V5a1.5 1.5 0 0 0-3 0v6L3 15.5v2l7.5-2.5v4L8.5 20.5V22l3.5-1 3.5 1v-1.5L13.5 19v-4l7.5 2.5z"></path>' },
    { test: /이동|드라이브/, label: '차량 이동', draw: '<path d="M3 16.5v-4l2.2-5h13.6l2.2 5v4z"/><path d="M3 12.5h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>' },
];

export interface ActivityIcon { label: string; draw: string }

/** 일정 항목 제목들에서 활동을 찾아 나온 순서대로 (같은 활동은 한 번, 최대 6개) */
export function activityIcons(titles: string[]): ActivityIcon[] {
    const found: ActivityIcon[] = [];
    for (const title of titles) {
        const hits = RULES.filter(rule => rule.test.test(title));
        // 「홉스골로 이동」처럼 이동만 적힌 항목은 차량 이동, 활동이 함께 적혔으면 활동만
        for (const rule of hits.length > 1 ? hits.filter(rule => rule.label !== '차량 이동') : hits) {
            if (!found.some(icon => icon.label === rule.label)) found.push({ label: rule.label, draw: rule.draw });
        }
    }
    return found.slice(0, 6);
}
