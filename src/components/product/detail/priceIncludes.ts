import type { DayInfoContent, TimelineContent, TourProduct } from '../../../types/product';
import { hasAirportRide, stayLine } from '../../../utils/tourStay';
import { isNone } from '../designTemplates/itineraryDayModel';

/**
 * 가격 옆 안내 ‘이 금액에 모두 들어 있어요’(2026-12-30 오너 요청)의 값.
 * 포함·불포함은 상품에 저장된 목록, 숙소 등급은 투어 카드의 숙소 줄과 같은 계산(utils/tourStay.ts), 인원은 등록된 인원 단계에서만 가져온다.
 * 자료가 없는 항목은 지어내지 않고 뺀다.
 */
export interface PriceIncludeRow { title: string; text: string }
export interface PriceIncludes {
    /** 예약 상자의 한 줄 요약(없으면 빈칸) */
    summary: string;
    rows: PriceIncludeRow[];
}

const GROUPS: [string, RegExp][] = [
    ['숙박', /숙박|숙소/],
    ['식사', /식사/],
    ['차량', /차량/],
    ['가이드', /가이드(?!\s*팁)/],
    ['입장료', /입장료/],
    ['체험', /체험|액티비티/],
];

const words = (list?: string[]) => (list ?? []).map((v) => v?.trim()).filter(Boolean);

/** 「휴대폰 유심비」처럼 짧은 항목은 줄 끝에서 둘로 나뉘지 않게 한다 */
const keep = (item: string) => (item.length <= 12 ? item.replace(/ /g, '\u00a0') : item);

/** 불포함 목록에 있으면 현지에서 더 내게 되는 것 */
const PAID_ON_SITE = /팁|식사|조식|중식|석식|숙박|숙소|차량|유류|가이드|기사|입장료|체험|액티비티/;

/**
 * ‘현지 추가 요금이 없다’고 말해도 되는 상품인지: 필요한 것이 모두 포함 목록에 있고, 불포함 목록과 중간 일차의 식사에
 * 현지에서 따로 내는 것이 없을 때만(첫날·마지막 날은 도착·출발 시간에 따라 없는 끼니가 있다).
 */
function noExtraOnSite(has: string[], excluded: string[], days: Partial<DayInfoContent>[]): boolean {
    const skipped = days.slice(1, -1).some(({ meals }) => [meals?.breakfast, meals?.lunch, meals?.dinner].some((v) => isNone(v) || /불포함|개별|자유식/.test(v ?? '')));
    return has.length === GROUPS.length && excluded.length > 0 && !excluded.some((v) => PAID_ON_SITE.test(v)) && !skipped;
}

export function priceIncludes(product: Pick<TourProduct, 'included' | 'excluded' | 'itineraryBlocks' | 'packageType' | 'pricingOptions'>): PriceIncludes {
    const included = words(product.included);
    const excluded = words(product.excluded);
    const blocks = product.itineraryBlocks ?? [];
    const days = blocks.filter((b) => b.type === 'dayInfo').map((b) => (b.content ?? {}) as Partial<DayInfoContent>);
    const events = blocks.filter((b) => b.type === 'timeline').map((b) => (b.content as Partial<TimelineContent> | undefined)?.title);
    const has = GROUPS.filter(([, test]) => included.some((v) => test.test(v))).map(([name]) => name);
    // 투어 카드의 ‘공항 픽업·샌딩’ 줄과 같은 규칙: 울란바타르 시내에서 만나는 상품은 목록에 있어도 뺀다
    const all = hasAirportRide(included, events) ? [...has, '공항 픽업과 샌딩'] : has;
    const stay = stayLine(days.map((d) => ({ title: d.title, name: d.accommodation, type: d.accommodationType })), product.packageType);
    const people = (product.pricingOptions ?? []).filter((o) => o && o.people > 0).map((o) => o.people).sort((a, b) => a - b);
    const main = has.filter((name) => name !== '체험');

    const rows: PriceIncludeRow[] = [];
    if (all.length) rows.push({ title: '여행에 필요한 것을 모두 담았어요', text: `${all.join(', ')}까지 들어 있어요.` });
    if (stay) rows.push({ title: '숙소 등급을 미리 알려 드려요', text: stay });
    if (noExtraOnSite(has, excluded, days)) rows.push({ title: '현지에서 드는 추가 요금이 하나도 없어요', text: '가이드, 기사 팁을 받지 않아요. 일정에 있는 식사, 입장료, 체험도 더 내지 않아요.' });
    if (excluded.length) rows.push({ title: '따로 드는 돈도 미리 알려 드려요', text: `${excluded.map((v) => keep(v.replace(/\s*비용$/, ''))).join(', ')}만 따로예요.\n하단의 불포함 사항을 체크해 주세요.` });
    rows.push({ title: '현지 여행사가 직접 운영해요', text: '예약부터 현지 일정까지 저희가 맡아요.' });
    rows.push({ title: '불편함 없는 프리미엄 여행사예요', text: '숙소부터 식사, 이동까지 하나하나 세심하게 챙겨요.' });
    if (people.length > 1) rows.push({ title: '인원별 금액을 모두 보여 드려요', text: `${people[0]}명부터 ${people[people.length - 1]}명까지 1인 금액을 미리 비교할 수 있어요.` });
    return { summary: main.length ? `${main.join(', ')} 포함` : '', rows };
}
