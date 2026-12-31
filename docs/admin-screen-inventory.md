# 관리자 화면 목록 (2026-11-11 조사)

관리자(`/admin`)의 모든 화면과 그 안의 팝업을 한곳에 적는다. 디자인 규칙은 [admin-design-system.md](admin-design-system.md)에 있다.
새 화면·팝업을 만들거나 없애면 이 표를 함께 고친다.

- **유형**: 목록형 / 입력형 / 상세형 / 대시보드형 (유형별 기본 틀은 디자인 문서 4절)
- **단계**: 이 화면이 공통 규격을 어디까지 따르는지 — ① 공통 변수 ② 공통 부품 ③ 유형별 틀 ④ 업무 흐름(저장·삭제·알림). 2026-11-11 현재 모든 화면이 ①까지 적용됐고, 휴대폰 앱 틀과 공통 알림은 모든 React 화면에 적용됐다.

## 1. React 관리자 화면

| 메뉴 | 화면 | 주소 | 파일 | 유형 | 화면 안의 팝업 |
|---|---|---|---|---|---|
| (없음) | 관리자 로그인·처음 설정 | `/admin/login` | `pages/AdminLogin.tsx` | 입력형 | 없음 |
| 대시보드 | 대시보드(2026-12-31 오너 디자인 ‘한국 대시보드’ — 인사말과 급한 일 안내판 · 지표 4칸(상담 건수·투어 확정 건수·확정 대기·확정 매출) · 할 일(급한 일·출발 준비·최근 예약·견적 문의·계약 동의) · 다가오는 투어 · 월별 실적 선 그래프(올해·전년) · 상담에서 확정까지 · 연도별 비교 · 홈페이지별 방문 · 유입 경로) | `/admin` | `pages/AdminDashboard.tsx`(`dashboard/DashboardHero`·`TodoCard`·`UpcomingTrips`·`PerformanceCards`·`VisitCards`·`LineChart`, 모양 `dashboard/dashboard.css`, 계산 `utils/adminDashboard.ts`·`adminPerformance.ts`·`dashboardChart.ts`) | 대시보드형 | 지난 실적 입력(`dashboard/PerformanceDialog.tsx`, 표 붙여 넣기 `utils/adminPerformanceInput.ts`), 상단 바 업무 알림(`AdminToolbar.tsx`) |
| 예약 관리 | 통합 예약 목록 | `/admin/reservations` | `pages/AdminReservationManage.tsx` + `components/admin/v7/ReservationListV7.tsx`(+ `reservation-list.css`) | 목록형(기준 화면, 2026-11-23 강력 개선안: 줄을 누르면 예약 상세) | 머리 Excel 범위 메뉴(`AdminMenu`), 수동 예약 추가 창(`AdminDialog`), 일괄 작업 막대와 그 고르기 창(`V7Menu`: 진행상황·입금 확인·안내 알림), 예약 상세 서랍, 견적 상세 서랍, 예약 전환 선택 창 |
| 예약 관리 | 투어 캘린더 | `/admin/calendar` | `pages/AdminCalendar.tsx` | 대시보드형 | 날짜 옆 패널(화면 안에 고정) |
| (목록에서 진입) | 고객 예약 관리 — 상품 예약 | `/admin/customer-workspace/product/:id` | `AdminReservationManage.tsx`(`customerPage`) + `v7/ReservationDetailV7.tsx` | 상세형 | 가이드·숙소·차량 고르기, 저장 전 미리보기(전체 화면), 일정표·계약 편집기(전체 화면), 휴대폰용 메뉴 |
| (목록에서 진입) | 고객 예약 관리 — 이전 견적 | `/admin/customer-workspace/legacy-quote/:id` | 위와 같음(`customerSource="quote"`) | 상세형 | 위와 같음 |
| (목록에서 진입) | 고객 통합 작업 — 견적 예약 | `/admin/customer-workspace/quote/:id` | `pages/AdminQuoteDesk.tsx`(`customerPage`) | 상세형(+견적 도구) | 더보기 메뉴, 발송 이력 옆 패널, 작업 화면 셋(문의 상세·견적 편집·예약 편집, 모두 React — iframe 없음) |
| (없앰) | 맞춤견적 관리(이전 MILKYWAY 견적) — 2026-11-24 지움(운영 자료 0건) | `/admin/quotes` → 견적 문의로 넘김(`?open=<id>`는 이전 견적 고객 화면) | — | — | 이전 견적 한 건은 `/admin/customer-workspace/legacy-quote/:id`(`QuoteModals.tsx`)로 계속 열린다 |
| 배정·자원 | 숙소 배정(옛 이름 ‘숙소 배정 · 현지 운영’) | `/admin/accommodation-ops` | `pages/AdminAccommodationOps.tsx` + **표로 보기(기본, 2026-12-28)** `accommodation/LodgeAssignBoard.tsx` · 배정 보드(2026-11-21 새 디자인) `accommodation/LodgeAssignQueue.tsx` · 카드 보기(여행자·일정·가이드·차량). 계산 공용 `accommodation/lodgeBoardModel.ts` | 작업대형(대기열 + 상세) / 목록형(칸에서 바로 고침) | 숙소 고르기 창(`LodgePicker`: 찾기·지역·등급 칩), 숙소·등급·상태 고르기 창, 숙박 추가 |
| 배정·자원 | 가이드·숙소·차량 — 가이드 배정 현황 | `/admin/quote-desk/resources?view=schedule` | `components/admin/guides/GuideSchedule.tsx`(목록 `GuideAssignList.tsx`, 상세 패널 `GuideDrawer.tsx`) | 대시보드형 | 가이드 상세 옆 패널, 가이드 피켓 미리보기, 배정 고르기 창 |
| 상품 관리 | 상품 목록 | `/admin/products` | `pages/AdminProductManage.tsx` | 목록형 | 없음(삭제 확인만) |
| 상품 관리 | 상품 추가·수정 | `/admin/products`(같은 주소에서 전환) | `AdminProductManage.tsx`의 `ProductModal` | 입력형 | 호텔 고르기, 코스에서 불러오기, 일정 가져오기, 관광지 고르기, 디자인 블록의 문구·사진 팝오버. 탭 ‘유의사항’(`ProductNoticeEditor`, 모든 상품 공통)·‘FAQ’(`ProductFaqEditor`: 상품 질문 + 공통 질문 `TourFAQEditor`, 2026-11-27) — 공통 저장은 확인 창 |
| 상품 관리 | 상품 카테고리 | `/admin/categories` | `pages/AdminCategoryManage.tsx`(+ `AdminCategoryManage.css`) | 목록형(2026-11-21 우리 부품 전환) | 카테고리 편집 창(`AdminDialog`, 접히는 랜딩 페이지 편집: 히어로 이미지·하이라이트 섹션·카드) |
| 상품 관리 | 문서 템플릿 | `/admin/templates` | `pages/AdminTemplateManage.tsx` | 목록형 | 일정표 편집기(전체 화면), 가이드·숙소 등록 창, 호텔·관광지 고르기 |
| 고객·콘텐츠 | 일반 문의 | `/admin/inquiries` | `pages/AdminInquiryManage.tsx` | 목록형 | 문의 상세 옆 패널(화면 안에 고정) |
| 고객·콘텐츠 | 후기 관리 | `/admin/reviews` | `pages/AdminReviewManage.tsx`(+ `AdminReviewManage.css`) | 목록형(2026-11-21 우리 부품 전환) | 수동 후기 등록 창(`AdminDialog`, 사진 5장까지) · 후기별 ‘동행 유형 · 좋았던 점’ 고치기 창 · ‘후기 고르기 항목’ 설정 창(`components/admin/ReviewOptionsDialog.tsx`, 2026-11-27) |
| 고객·콘텐츠 | FAQ 관리 | `/admin/faq` | `pages/AdminFAQManage.tsx`(+ `AdminFAQManage.css`) | 목록형(2026-11-21 우리 부품 전환) | FAQ 편집 창·분류 이름 수정 창(`AdminDialog`). 탭 FAQ 목록·카테고리 관리·투어 공통 FAQ |
| (FAQ에서 진입) | 상품별 FAQ | `/admin/tour-faqs` | `pages/AdminTourFAQManage.tsx` + `TourFAQEditor.tsx`(+ `.css`) | 입력형(2026-11-21 우리 부품 전환) | 없음 |
| 고객·콘텐츠 | 매거진 관리 | `/admin/magazines` | `pages/AdminMagazineManage.tsx` | 목록형 → 입력형(글 쓰기) | 지도 위치 고르기, 분류 편집 창 |
| 사이트 관리 | 홈 화면 관리(메인 배너 · 테마 줄·PICK 탭 카테고리 · 혜택 배너 · 영상 PLAY LIST, 예전 구역은 접힘) | `/admin/banners` | `pages/AdminBannerManage.tsx` + `components/admin/home/` | 입력형 | 없음 |
| 사이트 관리 | 여행기획전 관리 | `/admin/promotions` | `pages/AdminPromotionManage.tsx` | 목록형 | 기획전 편집 창 |
| (메뉴 없음) | 상품용 가이드 | `/admin/guides` | `pages/AdminGuideManage.tsx` | 목록형 | 가이드 등록 창 |
| (메뉴 없음) | 상품용 숙소 | `/admin/accommodations` | `pages/AdminAccommodationManage.tsx` | 목록형 | 숙소 등록 창 |
| (메뉴 없음, 개발용) | 관리자 부품 미리보기 | `/admin/__ui`(`?frame=parts·list·form·detail·dashboard`) | `pages/AdminUiPreview.tsx` | 부품 모음 + 유형별 틀 4종 | 입력 팝업(640, 고친 내용 확인·필수 입력), 짧은 팝업(440), 공통 확인 창 |
| 모든 화면 | 상단 바의 업무 알림·통합 검색 | — | `components/admin/AdminToolbar.tsx` | — | 업무 알림 패널, 검색 결과 |

다른 화면으로 넘기기만 하는 주소: `/admin/hotels`·`/admin/guide-intro` → 가이드·숙소·차량, `/admin/tourist-spots`·`/admin/design-spots` → 여행지 관리.
쓰이지 않는 파일: `pages/AdminAssignment.tsx`(연결된 주소 없음), `components/admin/Admin3DIcon.tsx`(불러오는 곳 없음).

## 2. 견적·일정·관광지 도구 (관리자 안에 끼워 넣은 예전 화면)

`/admin/quote-desk/:tool`이 같은 출처의 문서를 iframe으로 보여 준다(`src/components/admin/quoteDesk.ts`). 파일 이름·주소·id·class는 바꾸지 않는다(`CLAUDE.md` 3.1, 3.3).

| 메뉴 | 화면 | 주소 | 파일(`public/`) | 유형 | 화면 안의 팝업 |
|---|---|---|---|---|---|
| 견적 관리 | 견적 문의 | `/admin/quote-desk/inbox` | **목록은 React로 전환(2026-11-24)**: `src/pages/AdminQuoteInbox.tsx`(+ `.css`). 줄을 누르면 고객 통합 작업 화면. 고객 화면 안의 문의 상세도 React `components/admin/QuoteInquiryPanel.tsx`(2026-11-24, 옛 `견적관리.html?workspace=1`은 비교용) | 목록형 | 없음(목록). 고객 화면 안 문의 상세: 예약 진행 기록·고객 링크 재발급·삭제 확인 창(`adminConfirm`) |
| 견적 관리 | 견적 예약 목록 | `/admin/quote-desk/bookings` | **React로 전환(2026-11-24)**: `src/pages/AdminQuoteBookings.tsx`(+ `.css`). 옛 `예약목록.html`은 비교용으로만 남음 | 목록형 | 고객 진행 기록 창(`AdminDialog`), 입금완료·복제·영구 삭제 확인 창(`adminConfirm`) |
| (목록에서 진입) | 견적 예약 편집 | 고객 통합 작업 화면 안 | **React로 전환(2026-11-24)**: `components/admin/QuoteBookingEditorPanel.tsx`(+ `.css`, 계산 `quoteBookingEditor.ts`). 옛 `예약관리.html`은 휴대폰 옛 관리자·비교용 | 상세형(작업 탭) | 단계 요청·예약 확정·일정표 공개·서명 초기화·되돌리기·일차 삭제 확인 창(`adminConfirm`), 확정일정표 알림 창(옛 `itinerary-notice.js`) |
| 견적 관리 | 견적서 만들기 | `/admin/quote-desk/builder` | **React로 전환(2026-11-24)**: `src/pages/AdminQuoteBuilder.tsx`(+ `.css`). 고객 통합 작업 화면 안의 견적 편집도 같은 편집기(`QuoteBuilderEditor` embedded, 2026-11-24 — 옛 `견적만들기.html`은 비교용) | 입력형(한 화면 6개 섹션 + 붙는 단계 줄·오른쪽 카드, 2026-11-26 디자인 ‘견적서 만들기 개선’ — 부품 `components/admin/QuoteBuilderSections.tsx`) | 다른 견적에서 복제 창·고객 링크 창·고객 요청 내용 창(`AdminDialog`), 더보기 메뉴(`AdminMenu`), 링크 공유·초기화·복제·문구 불러오기 확인 창(`adminConfirm`), 초안 복원 안내(`AdminMessage`) |
| 견적 관리 | 코스 관리 | `/admin/quote-desk/courses` | **React로 전환(2026-11-24)**: `src/pages/AdminCourseManage.tsx`(+ `.css`). 옛 `코스관리.html`은 비교용으로만 남음 | 목록형 | 코스 추가·편집 창(요금·대표 명소·일자별 일정, `AdminDialog`) |
| 견적 관리 | 견적산출 | `/admin/quote-desk/calc` | `src/pages/AdminQuoteCalc.tsx`(+ `.css`), `components/admin/quoteCalc/`, `/api/admin/quote-calc` | 목록형 + 상세형 | 단가 한 번에 바꾸기 창, 코스 관리 금액 바꾸기 창(`AdminDialog`) |
| 견적 관리 | 일정 관리 | `/admin/quote-desk/itinerary` | **React로 전환(2026-11-21)**: `src/pages/AdminItineraryManage.tsx`(+ `.css`). 옛 `일정관리.html`은 비교용으로만 남음 | 목록형 | 일정 추가·편집 창, 지역 추가·이름 바꾸기 창(`AdminDialog`) |
| 견적 관리 | 여행지 관리 | `/admin/quote-desk/spots` | **React로 전환(2026-11-21)**: `src/pages/AdminSpotManage.tsx`(+ `.css`). 옛 `명소관리.html`은 비교용으로만 남음 | 목록형 | 여행지 추가·편집 창(사진 올리기 포함), 지역 추가·이름 바꾸기 창, 문구 초안 가져오기 창(`AdminDialog`) |
| 배정·자원 | 가이드·숙소·차량 — 등록 정보 | `/admin/quote-desk/resources?view=registry` | **React로 전환(2026-11-24)**: `src/pages/AdminResourceManage.tsx`(+ `.css`, 배정 현황 탭과 같은 화면). 옛 `리소스관리.html`은 비교용으로만 남음 | 목록형(카드/목록) | 가이드·숙소·차량 추가·편집 창(사진·QR 올리기), 숙소 지역 추가·이름 바꾸기 창(`AdminDialog`) |
| (휴대폰 전용) | 모바일 관리자 | `/견적관리-모바일` | `견적관리-모바일.html` | 여러 유형 | 아래 시트·전체 화면 시트·확인 창(`appConfirm`) |
| (새 창 문서) | 가이드 시트 | `/가이드시트?id=` | `가이드시트.html` | 인쇄 문서 — 관리자 규격 대상 아님 | 없음 |

## 3. 조사에서 확인한 차이 (정리 전 상태)

같은 일을 하는 부품이 화면마다 따로 만들어져 있었다. 아래 수치가 이후 단계의 작업 목록이다.

| 부품 | 서로 다른 구현 수 | 대표 예 |
|---|---|---|
| 강조색(민트) | React 9가지 값 + 견적 도구 5가지 값 | `#12B28C`, `#0E9E7A`, `#06C4A0`, `#36D1A7`, `#1EB496` … → 1단계에서 `--adm-accent` 하나로 연결 |
| 버튼 | 약 9종 | `.btn`, `.cm-btn`, `.lo-btn`, `.tc-button`, `.cw-button`, v7 `ghostBtn/inkBtn`, Tailwind 버튼, 견적 도구 `.hbtn/.add/.rg-add` |
| 버튼 높이 | 28·32·34·36·40·44·46·48px | 모서리도 6·8·10·11·999px이 섞임 |
| 입력창 | 약 7종, 높이 36·38·40·44·46px | `.inp`, `.cm-input`, `.lo-input`, `.hm-field`, Tailwind 입력창 |
| 검색·필터 줄 | 약 10종 | `.tb-search`, `.pd-search`, `.cm-search`, `.lo-search`, `.tc-search` … |
| 표 | 약 8종 | `.tbl`, `.pd-table`, `.cm-table`, Tailwind 표, 견적 도구 표 |
| 상태 배지 | 약 11종 | `.badge`, `.cm-pill`, `.lo-status`, `.pd-status`, v7 `chip()` … |
| 탭 | 약 14종 | `.tab`, `.seg`, `.cm-tabs`, `.hm-tabs`, `.la-tabs` … |
| 팝업 | 약 10종, 겹침 순서 29~10010 | `.drawer`, `.picker`, `.cm-modal`, Tailwind `fixed inset-0` 8개, 견적 도구 `#drawer` 폭 432~600px |
| 알림 | 약 6종 + `alert()` 143곳 | `.page-toast`, `V7Toast`, `.gs-toast`, `.la-toast`, 견적 도구 `toast()` |
| 삭제 확인 | `window.confirm` 약 82곳(React) + 16곳(견적 도구) | 공통 확인 창 없음. `예약관리.html`의 `askConfirm`, 모바일의 `appConfirm`만 자체 창 |
| 글자 크기 | 약 30가지 | 9~44px, 12.5·13.5px 같은 반 단위 포함 |
| 불러오는 중·빈 목록 | 공통 부품 없음 | "불러오는 중" 문구 23곳, `*-empty` 클래스 15종 |
| 휴대폰 화면 | (2단계에서 해결) 모든 React 화면이 앱 틀로 열림 | 정리 전에는 390px에서 25개 화면이 가로로 넘쳤다. 지금은 넘치는 화면이 없고, 목록 표는 카드로 보인다 |
