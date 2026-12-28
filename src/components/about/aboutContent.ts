/**
 * 여행사 소개(/about)의 문구·사진·링크. PC·휴대폰이 함께 쓴다.
 * 사실은 B2B·B2G 제안서(2026-12)와 사이트 바닥의 회사 정보에서 온 것만 적는다.
 * 만료되었거나 확인 중인 서류(인증서·협회·보증보험), 결제 조건은 적지 않는다.
 */
import { KAKAO_CHANNEL_CHAT_URL } from '../../constants/company';

export interface AboutPhoto { base: string; widths: number[]; alt: string; /** 잘릴 때 남길 자리(object-position) */ at?: string }

const tour = (name: string, widths: number[], alt: string, at?: string): AboutPhoto => ({ base: `/img/tour-common/${name}`, widths, alt, at });

export const ABOUT_TITLE = '여행사 소개';
export const ABOUT_DESCRIPTION = '2017년에 시작한 몽골 현지 여행사 몽골리아 은하수. 한국어 가이드와 차량, 숙소를 몽골 현지에서 직접 준비하고 고비사막·홉스골·중앙몽골·테를지를 함께 여행해요.';

export const HERO = {
    title: ['당신의 삶을', '우러러 볼 시간'],
    text: ['한국과 몽골에 모두 등록된 몽골 여행사,', '몽골리아 은하수가 10년의 노하우로 안내해 드려요.'],
    slides: [
        { label: '별이 쏟아지는 밤', en: 'Milky Way', photo: tour('ger-galaxy', [640, 1280, 1920], '은하수가 뜬 밤하늘 아래의 게르', '60% 100%') },
        { label: '끝없이 이어진 초원', en: 'Steppe', photo: tour('winding-river', [640, 1280, 1920], '굽이굽이 강이 흐르는 초원', '50% 70%') },
        { label: '바람이 만든 사막', en: 'Gobi', photo: tour('khongor-storm', [640, 1280, 1920], '구름 아래 펼쳐진 고비사막의 모래언덕', '70% 60%') },
    ],
};

/** 양국 등록·10년 노하우 강조는 2026-12-24 오너가 정한 문구다(‘유일한’은 증명할 자료가 없어 뺐다). accent 줄만 민트로 칠한다. */
export const STORY = {
    title: ['한국과 몽골에 모두', '등록된 몽골 전문 여행사'],
    accent: '등록된 몽골 전문 여행사',
    /** 크게 보여 주는 숫자(2026-12-26 오너 요청). */
    years: '10',
    yearsUnit: '년',
    yearsText: '의 노하우',
    text: '2017년부터 쌓아 온 경험으로 여행은 물론 행사와 전시까지 운영해요. 상담부터 견적서와 일정표까지 모두 한국어로 도와드려요.',
};

export const FILM = {
    id: 'fUOV91BPbQU',
    photo: { base: '/img/about/film', widths: [720, 1280], alt: '해 질 녘 호수 위로 보이는 몽골리아 은하수 여행 로고' } as AboutPhoto,
    title: '2026년 은하수 투어의 생생한 현장을 담은 영상입니다',
    length: '2:15',
    url: 'https://www.youtube.com/watch?v=fUOV91BPbQU',
};

export const BOARD: { label: string; place: string; text: string; link?: { label: string; to?: string; href?: string } }[] = [
    { label: '본사', place: '울란바토르', text: '가이드와 차량, 숙소를 준비하고 여행을 운영해요' },
    { label: '한국 대리점', place: '대한민국', text: '여행 상담과 견적을 도와드려요', link: { label: '카카오톡 상담', href: KAKAO_CHANNEL_CHAT_URL } },
    { label: '여행지', place: '몽골 전 지역', text: '고비사막 · 홉스골 · 중앙몽골 · 테를지', link: { label: '투어 보기', to: '/products' } },
];

/** 제목과 소개글은 2026-12-26 오너가 보낸 문구 그대로다(설립 연도만 2017년으로 바로잡음). */
export const PEOPLE = {
    title: ['2017년부터 지금까지', '몽골여행과 몽골행사만을', '전문으로 하였습니다'],
    text: '한국에서 호텔관광학을 졸업한 대표님과 한국어학과를 졸업한 부대표님이 2017년에 함께 설립한 현지 여행사이며, 2022년부터 한국에서 대리점을 열어 몽골 전문 여행사를 더욱 확장해 갔습니다.',
    list: [
        { name: '빌궁', en: 'D. Bilguun', role: '대표', lines: ['경희대학교 호텔관광학과 졸업'], photo: '/img/about/bilguun-field', widths: [360, 611], height: 764 },
        { name: '강톨가', en: 'M. Gantulga', role: '부대표', lines: ['울란바타르대학교 한국어학과 졸업'], photo: '/img/about/gantulga-city', widths: [360, 552], height: 690 },
        { name: '벌러르', en: 'D. Bolor', role: '한국 대리점 대표', lines: ['이화여자대학교 교육공학과 석사 졸업'], photo: '/img/about/bolor-half', widths: [480, 955], height: 1194 },
    ],
};

/** 몽골 여행에 대한 선입견을 하나씩 깨는 구역(2026-12-24 오너 요청). doubt가 선입견, title이 답이다. */
export const CARE = {
    title: ['몽골 여행의 선입견,', '설계부터 깨요'],
    accent: '설계부터 깨요',
    text: '멀고 불편하고 힘들 것 같다는 생각. 우리는 그 걱정에서 여행 설계를 시작해요.',
    list: [
        { doubt: '말이 안 통할 것 같아요', name: '가이드', title: '처음부터 끝까지 한국어로 통해요', text: '전문 가이드 자격 교육을 마치고 3년 이상 일한 한국어 가이드가 함께해요.', photo: tour('yolyn-walk', [640, 1280, 1920], '욜링암 골짜기를 함께 걷는 여행자들') },
        { doubt: '길이 험해서 고생할 것 같아요', name: '차량', title: '비포장길을 잘 아는 기사가 운전해요', text: '4인승부터 45인승 버스까지 인원과 여행지에 맞춰 준비해요. 출발 전에 차량을 점검하고, 길에서 생긴 문제도 그 자리에서 살펴요.', photo: tour('steppe-van', [640, 1280, 1920], '구름 아래 초원에 선 푸르공', '50% 100%') },
        { doubt: '씻고 자는 게 불편할 것 같아요', name: '숙소', title: '초원에서도 따뜻한 물로 씻어요', text: '고급 게르에는 온수 샤워와 양변기가 방 안에 있고, 일반 게르 캠프는 공용 시설에서 온수 샤워를 해요. 현지 팀이 캠프를 직접 찾아가 청결과 시설을 확인하고 골라요.', photo: tour('ger-bathroom', [640, 1000], '욕실이 딸린 고급 게르 내부') },
        { doubt: '음식이 입에 안 맞을 것 같아요', name: '식사', title: '익숙한 맛과 특식을 함께 준비해요', text: '삼겹살과 샤브샤브부터 몽골 전통 요리 허르헉까지 여행 중에 맛볼 수 있어요. 식사 구성은 상품과 일정에 따라 달라요.', photo: tour('khorkhog', [640, 1000], '큰 그릇에 담긴 몽골 전통 요리 허르헉') },
    ],
};

export const PLACES = [
    { name: '고비사막', en: 'Gobi', text: '차강소브라가 · 욜링암 · 홍고린엘스', to: '/category/gobi', photo: tour('cliff-arms', [640, 1365], '차강소브라가 절벽 끝에서 두 팔을 든 여행자', '50% 30%') },
    { name: '홉스골', en: 'Khuvsgul', text: '푸른 호수와 타이가 숲', to: '/category/khuvsgul', photo: tour('khuvsgul-sky', [640, 1329], '하늘과 맞닿은 홉스골 호숫가', '50% 100%') },
    { name: '중앙몽골', en: 'Central Mongolia', text: '오르홍 폭포 · 쳉헤르 온천 · 테를지', to: '/category/central', photo: tour('orkhon-falls', [640, 1280, 1920], '무지개가 걸린 오르홍 폭포', '56% 50%') },
];

/** 여행만이 아니라 행사·전시도 맡는다는 차별점(2026-12-24 오너 요청: 다른 페이지로 연결하지 않고 여기서 보여 준다). 로고는 홈의 PARTNERS를 그대로 쓴다. */
export const EVENTS = {
    title: ['여행뿐만 아니라', '몽골 행사와 전시도 운영해요'],
    accent: '몽골 행사와 전시도 운영해요',
    text: '기획부터 행사장, 전시 부스, 통역, 현장 운영까지 몽골 현지에서 한 번에 맡아요. 정부 기관과 기업, 병원, 교회가 함께했어요.',
    items: ['행사 기획', '부스 제작', '행사장 대여', '통역', '케이터링', '단체 차량'],
    partners: '함께한 기관과 기업',
};

/**
 * 행사 연혁(2026-12-24 오너 요청: B2G 제안서의 행사 포트폴리오처럼). 달이 확인되지 않은 행사는 제안서와 같이 달을 적지 않는다.
 * 연혁의 교회와 단체 이름은 ‘00교회’·‘00Vision’으로 적는다(2026-12-28 오너 요청) — 사진 파일 이름에도 단체 이름을 넣지 말 것.
 * 사진 속 얼굴은 제안서에서 가린 그대로 쓴다 — 가리지 않은 사진으로 바꾸지 말 것.
 */
type HistoryItem = { month?: string; kind: string; title: string; place?: string; jobs?: string[]; photos: AboutPhoto[] };
const shot = (name: string, alt: string, wide?: number): AboutPhoto => ({ base: `/img/about/log-${name}`, widths: wide ? [480, wide] : [480], alt });

export const HISTORY: { year: string; list: HistoryItem[] }[] = [
    {
        year: '2024',
        list: [
            { month: '3월', kind: '콘퍼런스', title: '한-몽 드론 협력 콘퍼런스 · 드론로드쇼', place: '울란바타르', jobs: ['행사장 대관', '통역 섭외', '부스 장치'], photos: [shot('drone-show', '무대 조명과 화면이 켜진 드론 콘퍼런스 행사장')] },
            { kind: '회의 지원', title: '몽골 정부부처 민관 협력회의 지원', photos: [shot('council', '몽골 정부부처 회의실에서 열린 협력회의')] },
            { month: '8월', kind: '시연회', title: '안티드론 시스템 실장비 시연회 운영 지원', photos: [shot('demo', '초원에 천막을 치고 연 장비 시연회', 858)] },
            { month: '8월', kind: '부스 전시', title: '울란바타르 코리아위크 부스 설치', place: '울란바타르 도심 광장 실외 부스', photos: [shot('booth', '울란바타르 도심 광장에 설치한 전시 부스', 878)] },
        ],
    },
    {
        year: '2025',
        list: [
            { kind: '선교 행사', title: '00교회 몽골선교 투어 지원', photos: [shot('mission', '강당에 모인 선교 투어 참가자들의 뒷모습')] },
            {
                month: '9월', kind: '행사 운영 용역', title: 'K-모빌리티 중소기업 해외 진출 행사', place: '울란바타르 · 한국교통안전공단(TS)',
                jobs: ['행사장 대관', '통역 배치', '케이터링', '공항·이동 차량', '숙소·식당 예약', '기관 방문·시찰'],
                photos: [shot('ts-desk', '상담 테이블과 홍보 배너를 차린 상담회장', 960), shot('ts-stage', '발표 화면을 보는 행사 참가자들', 960), shot('ts-buffet', '행사장에 차린 뷔페', 902)],
            },
            { month: '9월', kind: '의료 행사', title: '한국-몽골 국제협력 진료상담 행사 지원', photos: [shot('clinic', '진료상담 행사장의 상담 책상')] },
        ],
    },
    {
        year: '2026',
        list: [
            { month: '7월', kind: '선교 행사', title: '00교회 선교투어', photos: [shot('church-july', '회의실에 모여 일정을 나누는 참가자들', 902)] },
            { month: '8월', kind: '현지 행사', title: '00Vision팀 몽골 현지 행사 운영', photos: [shot('team-august', '강당 바닥에 모여 앉은 행사 참가자들')] },
        ],
    },
];
