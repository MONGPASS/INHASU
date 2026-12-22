/**
 * 기업/단체 테마 소개(/category/corporate)의 문구·사진. 오너가 보낸 디자인에 없는 테마라 같은 디자인(theme-shared/LandTheme)에
 * 단체·기업 견적서(public/견적서.html ‘행사 지원’)에 있는 내용만 옮겨 적었다. 여행지 지도와 여행지는 중앙몽골 것을 함께 쓴다.
 */
import { photoSource, type LandThemeContent, type Place } from '../theme-shared/themeContent';
import { CENTRAL } from '../theme-central/centralContent';

const PLACES: Place[] = CENTRAL.places.items.map((p) => ({ ...p, lines: [p.lines[0]], photo: `central/${p.photo}` }));

export const CORPORATE: LandThemeContent = {
    key: 'corporate',
    photos: photoSource('corporate'),
    hero: {
        title: '함께 떠나는 단체·기업 여행',
        lines: ['함께 떠나는', '단체·기업 여행'],
        subtitle: '워크숍부터 행사까지, 몽골 현지에서 준비해요',
        slides: [
            { photo: 'group-ride', alt: '초원에서 줄지어 말을 타는 단체 여행자들', pos: 'center 70%' },
            { photo: 'central/terelj-horses', alt: '하얀 게르와 말들이 있는 테를지 초원', pos: '50% 100%', mpos: '62% center' },
            { photo: 'trekking/terelj-peak', alt: '파란 하늘 아래 솟은 테를지의 바위산', pos: '30% 100%', mpos: '30% center' },
            { photo: 'central/orkhon-dusk', alt: '노을이 물든 오르홍 폭포', pos: '44% center', mpos: '46% center' },
        ],
        herd: 'horses',
    },
    reasons: {
        title: '와 가는 단체 여행',
        subtitle: '기업·단체 몽골 여행 핵심 포인트',
        items: [
            { short: '행사', lines: ['기획부터 운영까지', '한 곳에서'], note: '행사장·장비·현수막도 현지에서 준비해요', photo: 'conference-hall', alt: '조명이 켜진 콘퍼런스 행사장', pos: '70% center' },
            { short: '통역', lines: ['한국어로 통하는', '가이드와 통역'], note: '순차·동시통역도 준비할 수 있어요', photo: 'meeting-room', alt: '몽골 현지 기관과의 회의' },
            { short: '차량', lines: ['인원에 맞춘', '밴과 대형버스'], note: '세단·밴·버스를 인원에 맞춰 배치해요', photo: 'bus-inside', alt: '좌석이 줄지어 있는 대형버스 안' },
            { short: '맞춤', lines: ['일정도 비용도', '우리 단체에 맞게'], note: '항목별 비용을 견적서에 적어 드려요', photo: 'group-ride', alt: '초원에서 줄지어 말을 타는 단체 여행자들', pos: '40% 70%' },
        ],
    },
    places: { en: 'Central Mongolia', title: '중앙몽골 대표 여행지', mapAlt: CENTRAL.places.mapAlt, mapDir: 'central', items: PLACES, clips: CENTRAL.places.clips },
    exps: {
        eyebrow: '기획부터 현장 운영까지',
        title: '행사에 필요한 준비',
        label: '행사 지원',
        items: [
            { name: '회의·콘퍼런스', lines: ['행사장과 음향·영상을', '현지에서 준비해요'], photo: 'seminar-setup', alt: '의자와 화면을 갖춘 콘퍼런스 행사장' },
            { name: '전시·부스', lines: ['부스 설치부터', '참가자 관리까지 맡아요'], photo: 'expo-booth', alt: '전시 행사에 설치한 부스' },
            { name: '야외 행사', lines: ['초원의 행사장도', '현장에서 운영해요'], photo: 'outdoor-event', alt: '초원에 천막을 치고 진행하는 야외 행사' },
            { name: '강연·선교 행사', lines: ['많은 인원이 모이는', '행사를 도와요'], photo: 'lecture-crowd', alt: '강당을 채운 행사 참가자들' },
            { name: '의료 협력', lines: ['진료상담 같은', '국제협력 행사도 도와요'], photo: 'medical-desk', alt: '국제협력 진료상담 행사장의 안내판' },
            { name: '식사 준비', lines: ['만찬과 커피 브레이크,', '도시락까지 챙겨요'], photo: 'trekking/khorkhog', alt: '돌과 함께 쪄 낸 허르헉', pos: '44% 60%' },
        ],
    },
    tours: {
        title: '단체·기업 투어 상품',
        empty: { eyebrow: '인원과 일정에 맞춰 드리는', title: '단체·기업 맞춤 견적', text: '인원과 날짜, 하고 싶은 일을 알려 주시면 견적서를 만들어 드려요.' },
    },
    day: {
        eyebrow: '일도 여행도 함께',
        heading: ['회의가 끝나면', '초원으로 나가요'],
        text: ['행사장에서 모인 사람들과', '말을 타고, 언덕을 걷고, 게르에 묵어요.'],
        wideFirst: true,
        columns: [
            [
                { photo: 'group-ride', alt: '초원에서 줄지어 말을 타는 단체 여행자들', pos: '40% 70%', h: [400, 212] },
                { photo: 'ger-camp', alt: '숲 앞 초원에 세운 게르', pos: '70% center', h: [270, 143] },
                { photo: 'trek-rest', alt: '언덕에 앉아 쉬는 여행자들', pos: '30% 70%', h: [390, 207] },
            ],
            [
                { photo: 'seminar-setup', alt: '의자와 화면을 갖춘 콘퍼런스 행사장', h: [234, 124] },
                { photo: 'central/turtle-rock', alt: '거북바위와 초원의 게르', pos: '0% 40%', h: [254, 134] },
                { photo: 'central/erdene-hall', alt: '푸른 기와를 얹은 에르덴조 사원의 법당', h: [305, 161] },
                { photo: 'central/minigobi-camels', alt: '모래언덕 앞을 걷는 낙타 행렬', pos: '45% center', h: [253, 135] },
            ],
        ],
    },
    evening: {
        eyebrow: '하루를 마친 저녁',
        heading: ['게르 앞에 모여', '같은 별을 봐요'],
        text: ['일정을 마치고 둘러앉아 저녁을 먹고 나면', '머리 위로 별이 떠올라요.'],
        wideFirst: false,
        columns: [
            [
                { photo: 'central/steppe-sunset', alt: '붉게 물든 초원의 노을', pos: '40% center', h: [250, 132] },
                { photo: 'trekking/khorkhog', alt: '돌과 함께 쪄 낸 허르헉', pos: '44% 60%', h: [260, 138] },
                { photo: 'gobi/ger-milkyway', alt: '은하수 아래 게르', h: [340, 180] },
            ],
            [
                { photo: 'central/herder-dusk', alt: '해 질 무렵 양 떼를 모는 유목민', pos: '40% 60%', h: [437, 232] },
                { photo: 'central/star-trails', alt: '게르 위로 펼쳐진 별의 궤적', pos: 'center 60%', h: [427, 226] },
            ],
        ],
    },
};
