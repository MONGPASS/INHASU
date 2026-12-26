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
    title: ['한국과 몽골에', '모두 등록된 몽골 여행사'],
    accent: '모두 등록된 몽골 여행사',
    text: '2017년부터 쌓아 온 10년의 노하우로 여행은 물론 행사와 전시까지 운영해요. 상담부터 견적서와 일정표까지 모두 한국어로 도와드려요.',
};

export const FILM = {
    id: 'fUOV91BPbQU',
    photo: { base: '/img/about/film', widths: [720, 1280], alt: '해 질 녘 호수 위로 보이는 몽골리아 은하수 여행 로고' } as AboutPhoto,
    title: '드론으로 담은 몽골 여행',
    length: '2:15',
    url: 'https://www.youtube.com/watch?v=fUOV91BPbQU',
};

export const BOARD: { label: string; place: string; text: string; link?: { label: string; to?: string; href?: string } }[] = [
    { label: '본사', place: '울란바토르', text: '가이드와 차량, 숙소를 준비하고 여행을 운영해요' },
    { label: '한국 대리점', place: '대한민국', text: '여행 상담과 견적을 도와드려요', link: { label: '카카오톡 상담', href: KAKAO_CHANNEL_CHAT_URL } },
    { label: '여행지', place: '몽골 전 지역', text: '고비사막 · 홉스골 · 중앙몽골 · 테를지', link: { label: '투어 보기', to: '/products' } },
];

export const PEOPLE = {
    title: ['2017년,', '두 사람이 시작했어요'],
    text: `한국에서 관광을 공부한 빌궁과 한국어를 전공한 강톨가가 함께 세웠어요. 2022년에는 벌러르가 한국 대리점을 열었고, 올해로 ${new Date().getFullYear() - 2016}년째 여행을 만들고 있어요.`,
    list: [
        { name: '빌궁', en: 'D. Bilguun', role: '대표', lines: ['경희대학교 호텔관광학과 졸업'], photo: '/img/about/bilguun-field', widths: [360, 611], height: 764 },
        { name: '강톨가', en: 'M. Gantulga', role: '부대표', lines: ['울란바타르대학교 한국어학과 졸업'], photo: '/img/about/gantulga-city', widths: [360, 552], height: 690 },
        { name: '벌러르', en: 'D. Bolor', role: '한국 대리점 대표', lines: ['이화여자대학교 교육공학과 석사 졸업'], photo: '/img/about/bolor', widths: [480, 784], height: 1218 },
    ],
};

export const CARE = {
    title: ['여행에 필요한 준비를', '직접 해요'],
    text: '가이드와 차량, 숙소, 식사까지 몽골 현지에서 우리 손으로 챙겨요.',
    list: [
        { name: '가이드', title: '모두 한국어를 해요', text: '전문 가이드 자격 교육을 마치고 3년 이상 일한 가이드가 함께해요.', photo: tour('yolyn-walk', [640, 1280, 1920], '욜링암 골짜기를 함께 걷는 여행자들') },
        { name: '차량', title: '비포장길을 잘 아는 기사가 운전해요', text: '4인승부터 45인승 버스까지 인원과 여행지에 맞춰 준비해요. 출발 전에 차량을 점검하고, 길에서 생긴 문제도 그 자리에서 살펴요.', photo: tour('steppe-van', [640, 1280, 1920], '구름 아래 초원에 선 푸르공', '50% 100%') },
        { name: '숙소', title: '직접 가 보고 골라요', text: '현지 팀이 게르 캠프를 찾아가 청결과 시설, 운영 상태를 확인해요. 해마다 답사 결과와 여행자의 의견을 반영해 다시 골라요.', photo: tour('ger-stairs', [640, 1200], '나무 계단이 놓인 게르 캠프') },
        { name: '식사', title: '현지 맛집과 특식을 준비해요', text: '몽골 전통 요리 허르헉부터 삼겹살, 샤브샤브까지 여행 중에 맛볼 수 있어요. 식사 구성은 상품과 일정에 따라 달라요.', photo: tour('khorkhog', [640, 1000], '큰 그릇에 담긴 몽골 전통 요리 허르헉') },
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
    list: [
        { title: '전시·박람회', text: '실내외 부스를 만들고 설치해요. 참가자 안내와 현장 관리까지 맡아요.', photo: { base: '/img/about/event-booth', widths: [480, 780], alt: '울란바타르 도심 광장에 설치한 전시 부스' } as AboutPhoto },
        { title: '회의·콘퍼런스', text: '행사장을 빌리고 음향과 영상 장비, 좌석, 순차·동시통역을 준비해요.', photo: { base: '/img/about/event-hall', widths: [640, 1011], alt: '무대와 화면, 좌석을 준비한 콘퍼런스 행사장' } as AboutPhoto },
        { title: '비즈니스 상담회', text: '상담 테이블과 현수막, 출력물을 갖추고 행사 내내 현장을 지켜요.', photo: { base: '/img/about/event-desk', widths: [640, 1280], alt: '상담 테이블과 홍보 배너를 차린 비즈니스 상담회장' } as AboutPhoto },
    ],
    items: ['행사 기획', '부스 제작', '행사장 대여', '통역', '케이터링', '단체 차량'],
    partners: '함께한 기관과 기업',
};
