// Shared by the PC/mobile quote and the product editor. The key identifies the quote icon.
export const quoteInclusions = [
  ["stay", "전일정 숙박"],
  ["meals", "전일정 현지 맛집 식사"],
  ["special", "특식 2회"],
  ["pickup", "픽업 & 샌딩"],
  ["vehicle", "전일정 차량"],
  ["guide", "전문 가이드"],
  ["entrance", "여행지 입장료"],
  ["water", "1일 1생수 제공"],
  ["activity", "액티비티 비용"],
  ["custom", "맞춤형 투어"],
  ["coffee", "모카포트 커피"],
  ["chair", "캠핑 의자 · 테이블"],
  ["socks", "몽골 낙타양말"],
  ["poncho", "판초 제공"],
  ["galaxy", "새벽 은하수 헌팅"],
];

export const quoteIncludedLabels = quoteInclusions.map(([, label]) => label);
export const quoteExclusions = ["왕복 항공권", "개인경비", "선택관광 비용", "여행자 보험", "휴대폰 유심비"];

// 가격 옆 ‘이 금액에 들어 있는 것’(2026-12-30 오너 요청): [짧은 이름, 제목, 설명]. 상품 상세와 견적서 PC·모바일이 함께 쓴다.
// 타사 이름이나 비교는 적지 않는다. 따로 드는 돈은 quoteExclusions와 같아야 한다.
export const priceScopeTitle = "이 금액에 모두 들어 있어요";
export const priceScope = [
  ["필요한 것 모두 포함", "여행에 필요한 것을 모두 담았어요", "숙박, 식사, 차량, 가이드, 입장료, 체험, 공항 픽업과 샌딩까지 들어 있어요."],
  ["숙소 등급 두 단계", "숙소 등급을 미리 알려 드려요", "실속은 3성급 호텔과 일반 게르, 풀패키지는 울란바타르 4성급 호텔과 고급 게르가 기준이에요."],
  ["따로 드는 돈 미리 안내", "따로 드는 돈도 미리 알려 드려요", "왕복 항공권, 개인경비, 선택관광, 여행자 보험, 휴대폰 유심비만 따로예요."],
  ["현지 여행사 직영", "현지 여행사가 직접 운영해요", "예약부터 현지 일정까지 저희가 맡아요."],
  ["2~6인 금액 공개", "인원별 금액을 모두 보여 드려요", "2명부터 6명까지 1인 금액을 미리 비교할 수 있어요."],
];
