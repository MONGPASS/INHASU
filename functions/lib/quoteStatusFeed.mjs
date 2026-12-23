// 맞춤 견적 소개(/custom-estimate/intro)의 ‘견적 진행 현황’ 공개 목록.
// 누구나 볼 수 있는 응답이라 개인정보는 서버에서 끊는다: DB에서 필요한 칸만 뽑고(연락처·이메일·요청 내용·메모·견적 금액은 읽지도 않음),
// 응답에는 publicQuoteRow가 만든 5칸(stage·region·travel·people·received)만 넣는다. 이름·요청 번호·고객 링크는 넣지 않는다.
import { WORKFLOW, workflowStatus } from '../api/_workflow.mjs';

/** 화면에 보여 주는 3단계(순서대로) */
export const QUOTE_STAGES = ['received', 'quoted', 'consulting'];
/** 한 번에 내려 주는 줄 수 */
export const QUOTE_FEED_LIMIT = 30;

const REGIONS = [
  { word: '중앙', label: '중앙몽골' },
  { word: '고비', label: '고비사막' },
  { word: '홉스', label: '홉스굴' },
  { word: '트레킹', label: '트레킹' },
];
/** 여행지: 정해진 이름만 내보낸다. 관리자가 직접 적은 글(단체 이름이 들어갈 수 있음)은 ‘몽골’로 뭉뚱그린다. */
export const publicRegion = value => REGIONS.find(r => String(value || '').includes(r.word))?.label || '몽골';

/** 인원: 정확한 수 대신 구간 */
export function publicPeople(count) {
  const n = Number(count) || 0;
  if (n < 1) return '인원 미정';
  if (n <= 2) return '1~2명';
  if (n <= 5) return '3~5명';
  if (n <= 9) return '6~9명';
  return '10명 이상';
}

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;
/** 출발 시기: 달까지만. 큰 단체는 드물어 달만으로도 짐작될 수 있으므로 해까지만. */
export function publicTravel(depart, count) {
  const m = YMD.exec(String(depart || ''));
  if (!m) return '출발일 미정';
  return Number(count) >= 10 ? `${m[1]}년 출발` : `${m[1]}년 ${Number(m[2])}월 출발`;
}

/** 한국 시간 YYYY-MM-DD */
export function koreaDate(value) {
  const at = new Date(value);
  return Number.isNaN(at.getTime()) ? '' : new Date(at.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

/** 오너·직원이 시험으로 넣은 요청의 이름 */
export const isTestName = name => /test|테스트|maidar|gantu/i.test(String(name || ''));

/**
 * 저장된 요청 → 공개 단계. 목록에 넣지 않을 요청이면 null.
 *  received   견적접수: 견적서를 아직 보내지 않음(관리자가 ‘저장하기’만 한 견적 포함)
 *  quoted     견적 발송완료: 견적서를 고객에게 보냄(링크 공유하기)
 *  consulting 투어상담중: 보낸 뒤 관리자가 ‘진행중’으로 바꿈 · 고객의 수정 요청 · 수락해서 예약금을 기다리는 중
 * 보류·완료·예약확정과 예약금 입금 뒤의 요청은 뺀다.
 */
export function quoteStage(row) {
  const status = row.status || '신규';
  if (status !== '신규' && status !== '진행중') return null;
  const flow = workflowStatus({
    quote: row.has_quote ? {} : null,
    decision: { status: row.decision },
    booking: row.has_booking ? {
      publishStatus: row.publish_status,
      contract: { signedAt: row.signed_at },
      contractInfo: { depositStatus: row.deposit_status },
      depositRequest: { status: row.deposit_request },
    } : null,
  }, status);
  if (flow === WORKFLOW.QUOTE_ACCEPTED || flow === WORKFLOW.BOOKING_PREPARED || flow === WORKFLOW.DEPOSIT_REQUESTED) return 'consulting';
  if (flow === WORKFLOW.REQUESTED) return 'received';
  if (flow !== WORKFLOW.QUOTE_SENT) return null;
  if (!row.quote_sent) return 'received';
  return status === '진행중' || Number(row.change_count) > 0 ? 'consulting' : 'quoted';
}

const headcount = row => (Number(row.adult) || 0) + (Number(row.child) || 0) + (Number(row.infant) || 0);

/** 공개 응답 한 줄. 여기 적은 다섯 칸 말고는 내보내지 않는다. */
export function publicQuoteRow(row, stage) {
  const count = headcount(row);
  const received = YMD.exec(koreaDate(row.received_at));
  return {
    stage,
    region: publicRegion(row.destination),
    travel: publicTravel(row.depart, count),
    people: publicPeople(count),
    received: received ? `${received[1]}년 ${Number(received[2])}월 접수` : '',
  };
}

export function buildQuoteFeed(rows, now = new Date()) {
  const today = koreaDate(now);
  const counts = { received: 0, quoted: 0, consulting: 0 };
  const items = [];
  for (const row of rows) {
    if (isTestName(row.name)) continue;
    if (YMD.test(String(row.depart || '')) && row.depart < today) continue; // 출발일이 지난 요청
    const stage = quoteStage(row);
    if (!stage) continue;
    counts[stage]++;
    if (items.length < QUOTE_FEED_LIMIT) items.push(publicQuoteRow(row, stage));
  }
  return { counts, items };
}

// 사이트 견적 요청서로 들어온 것만(관리자가 직접 만든 견적·공유 견적 제외), 최신순.
// 이름은 시험 요청을 빼는 데만 쓰고 응답에 넣지 않는다.
const FEED_SQL = `SELECT r.name, r.received_at, r.status,
  json_extract(r.data,'$.destination') AS destination,
  json_extract(r.data,'$.depart') AS depart,
  json_extract(r.data,'$.adult') AS adult,
  json_extract(r.data,'$.child') AS child,
  json_extract(r.data,'$.infant') AS infant,
  COALESCE(json_type(r.data,'$.quote'),'')='object' AS has_quote,
  (instr(COALESCE(json_extract(r.data,'$.activities'),''),'"quote_notification_')>0
    OR COALESCE(json_extract(r.data,'$.notify.quoteSentAt'),'')<>'') AS quote_sent,
  COALESCE(json_array_length(r.data,'$.changeRequests'),0) AS change_count,
  json_extract(r.data,'$.decision.status') AS decision,
  COALESCE(json_type(r.data,'$.booking'),'')='object' AS has_booking,
  json_extract(r.data,'$.booking.publishStatus') AS publish_status,
  json_extract(r.data,'$.booking.contract.signedAt') AS signed_at,
  json_extract(r.data,'$.booking.contractInfo.depositStatus') AS deposit_status,
  json_extract(r.data,'$.booking.depositRequest.status') AS deposit_request
FROM requests r
WHERE json_valid(r.data) AND COALESCE(NULLIF(r.status,''),'신규') IN ('신규','진행중')
  AND COALESCE(json_extract(r.data,'$.source'),'') NOT IN ('walkin','course-share')`;
// 관리자 계정으로 넣은 요청도 시험으로 본다.
const NOT_STAFF = ` AND NOT EXISTS(SELECT 1 FROM customer_resource_links l JOIN users u ON u.id=l.user_id
  WHERE l.source='request' AND l.resource_id=r.id AND u.role='admin')`;
const ORDER = ' ORDER BY r.received_at DESC';

export async function readQuoteFeed(db, now = new Date()) {
  let rows;
  try { rows = (await db.prepare(FEED_SQL + NOT_STAFF + ORDER).all()).results; }
  catch (error) {
    // 계정 연결 표가 아직 없는 DB(첫 고객 접수 전). 다른 오류면 그대로 실패시켜 목록을 숨긴다.
    if (!/no such table/i.test(String(error))) throw error;
    rows = (await db.prepare(FEED_SQL + ORDER).all()).results;
  }
  return buildQuoteFeed(rows || [], now);
}

/** 미리보기 주소(*.pages.dev)는 운영 DB를 함께 쓰고 누구나 열 수 있어, 실제 요청 대신 지어낸 예시만 보여 준다. */
export const isPreviewHost = hostname => /(^|\.)pages\.dev$/i.test(String(hostname || ''));

export function sampleQuoteFeed() {
  const row = (stage, region, travel, people, received) => ({ stage, region, travel, people, received });
  const items = [
    row('received', '고비사막', '2027년 7월 출발', '3~5명', '2026년 12월 접수'),
    row('consulting', '홉스굴', '2027년 6월 출발', '1~2명', '2026년 12월 접수'),
    row('quoted', '중앙몽골', '2027년 8월 출발', '6~9명', '2026년 12월 접수'),
    row('received', '중앙몽골', '2027년 5월 출발', '1~2명', '2026년 12월 접수'),
    row('consulting', '트레킹', '2027년 출발', '10명 이상', '2026년 12월 접수'),
    row('quoted', '고비사막', '2027년 9월 출발', '3~5명', '2026년 12월 접수'),
    row('consulting', '중앙몽골', '2027년 7월 출발', '3~5명', '2026년 11월 접수'),
    row('quoted', '홉스굴', '2027년 7월 출발', '6~9명', '2026년 11월 접수'),
    row('received', '몽골', '2027년 8월 출발', '1~2명', '2026년 11월 접수'),
    row('consulting', '고비사막', '2027년 6월 출발', '3~5명', '2026년 11월 접수'),
    row('quoted', '트레킹', '2027년 9월 출발', '1~2명', '2026년 11월 접수'),
    row('consulting', '홉스굴', '2027년 8월 출발', '3~5명', '2026년 11월 접수'),
  ];
  const counts = { received: 0, quoted: 0, consulting: 0 };
  items.forEach(item => { counts[item.stage]++; });
  return { counts, items, sample: true };
}
