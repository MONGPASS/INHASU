// 맞춤 견적 소개(/custom-estimate/intro)의 ‘견적 진행 현황’ 공개 목록.
// 누구나 볼 수 있는 응답이라 개인정보는 서버에서 끊는다: DB에서 필요한 칸만 뽑고(연락처·이메일·요청 내용·메모·견적 금액은 읽지도 않음),
// 응답에는 publicQuoteRow가 만든 5칸(stage·name·region·travel·people)만 넣는다. 이름은 첫 글자만 남기고, 요청 번호·고객 링크는 넣지 않는다.

/** 화면에 보여 주는 3단계(순서대로) */
export const QUOTE_STAGES = ['received', 'quoted', 'consulting'];
/** 이 날(한국 시간) 이후 접수한 요청만 보여 준다(2026-12-23 오너 요청 ‘올해 것 모두’) */
export const FEED_SINCE = '2026-01-01';
/** 견적서를 보내지 않은 요청을 ‘견적 작성중’으로 보여 주는 기간(일) */
export const UNSENT_DAYS = 14;
/** 한 번에 내려 주는 줄 수 */
export const QUOTE_FEED_LIMIT = 300;

const REGIONS = [
  { word: '중앙', label: '중앙몽골' },
  { word: '고비', label: '고비사막' },
  { word: '홉스', label: '홉스굴' },
  { word: '트레킹', label: '트레킹' },
];
/** 여행지: 정해진 이름만 내보낸다. 관리자가 직접 적은 글(단체 이름이 들어갈 수 있음)은 ‘몽골’로 뭉뚱그린다. */
export const publicRegion = value => REGIONS.find(r => String(value || '').includes(r.word))?.label || '몽골';

/** 이름: 첫 글자만 남긴다(2026-12-23 오너 요청). 별은 늘 두 개라 이름 길이도 알 수 없다. 사람 이름 꼴(한글 2~4자, 영문 이름)이 아니거나 회사·단체 이름이면 모두 가린다. */
const GROUP_NAME = /교회|성당|학교|대학|회사|여행|투어|단체|모임|동호|협회|재단|센터|그룹|팀$|company|corp|inc\b|ltd|group|church|school|team|travel|tour/i;
export function publicName(value) {
  const name = String(value || '').normalize('NFC').trim().replace(/\s*님$/, '');
  const person = /^[가-힣]\s?[가-힣]{1,3}$/.test(name) || /^[A-Za-z][A-Za-z.'-]*(\s+[A-Za-z][A-Za-z.'-]*){0,3}$/.test(name);
  return person && !GROUP_NAME.test(name) ? `${name[0]}**` : '***';
}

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
 * 저장된 요청 → 공개 단계. 목록에 넣지 않을 요청이면 null. 실제로 닿은 단계만 말한다.
 *  received   견적 작성중: 견적서를 아직 보내지 않음(관리자가 ‘저장하기’만 한 견적 포함). 접수한 지 UNSENT_DAYS일이 지나면 뺀다
 *  quoted     견적 발송완료: 견적서를 고객에게 보냄(링크 공유하기). 보낸 뒤 보류한 요청 포함
 *  consulting 투어상담중: 보낸 뒤 관리자가 ‘진행중’으로 바꿈 · 고객의 수정 요청 · 수락해서 예약금을 기다리는 중
 * 상담이 끝난 요청은 ‘투어상담중’이라고 하지 않고 끝난 결과를 말한다:
 *  booked     예약확정: 예약금 입금 · 계약 서명 · 예약확정
 *  completed  여행완료: 예약한 여행의 출발일이 지났거나 ‘완료’
 *  closed     상담완료: 예약 없이 ‘완료’했거나 상담하던 여행의 출발일이 지남
 */
export function quoteStage(row, now = new Date()) {
  const status = row.status || '신규';
  const today = koreaDate(now);
  const departed = YMD.test(String(row.depart || '')) && row.depart < today;
  const booked = status === '예약확정' || row.publish_status === 'published' || !!row.signed_at || row.deposit_status === '입금완료';
  const accepted = row.decision === 'accepted' || !!row.has_booking;
  const sent = !!row.has_quote && !!row.quote_sent;
  if (status === '보류') return sent ? 'quoted' : null;
  if (booked) return departed || status === '완료' ? 'completed' : 'booked';
  if (status === '완료') return sent || accepted ? 'closed' : null;
  if (accepted || (sent && (status === '진행중' || Number(row.change_count) > 0))) return departed ? 'closed' : 'consulting';
  if (sent) return 'quoted';
  const waited = now.getTime() - new Date(row.received_at).getTime();
  return !departed && waited <= UNSENT_DAYS * 86400_000 ? 'received' : null;
}

const headcount = row => (Number(row.adult) || 0) + (Number(row.child) || 0) + (Number(row.infant) || 0);

/** 공개 응답 한 줄. 여기 적은 다섯 칸 말고는 내보내지 않는다. */
export function publicQuoteRow(row, stage) {
  const count = headcount(row);
  return {
    stage,
    name: publicName(row.name),
    region: publicRegion(row.destination),
    travel: publicTravel(row.depart, count),
    people: publicPeople(count),
  };
}

const STAGE_RANK = ['received', 'quoted', 'consulting', 'closed', 'booked', 'completed'];

export function buildQuoteFeed(rows, now = new Date()) {
  const items = [];
  // 같은 고객의 같은 출발일 견적(사이트 요청 + 직접 등록, 견적 다시 만들기)은 한 줄로, 가장 많이 나아간 단계로 보여 준다.
  const seen = new Map();
  for (const row of rows) {
    if (isTestName(row.name) || koreaDate(row.received_at) < FEED_SINCE) continue;
    const stage = quoteStage(row, now);
    if (!stage) continue;
    const name = String(row.name || '').normalize('NFC').replace(/\s+|님$/g, '');
    const key = name && row.depart ? `${name}|${row.depart}` : null;
    const at = key ? seen.get(key) : undefined;
    if (at !== undefined) {
      if (STAGE_RANK.indexOf(stage) > STAGE_RANK.indexOf(items[at].stage)) items[at] = publicQuoteRow(row, stage);
      continue;
    }
    if (items.length >= QUOTE_FEED_LIMIT) continue;
    if (key) seen.set(key, items.length);
    items.push(publicQuoteRow(row, stage));
  }
  return { items };
}

// 사이트 견적 요청서로 들어온 것과 관리자가 직접 등록한 견적(walkin, 2026-12-24 오너 요청), 최신순. 고객이 정해지지 않은 공유 견적은 뺀다.
// 이름은 시험 요청을 빼는 데 쓰고, 응답에는 publicName으로 가린 값만 넣는다.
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
  json_extract(r.data,'$.booking.contractInfo.depositStatus') AS deposit_status
FROM requests r
WHERE json_valid(r.data)
  AND COALESCE(json_extract(r.data,'$.source'),'')<>'course-share'`;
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
