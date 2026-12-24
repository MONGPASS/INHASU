import type { TourProduct } from '../../../types/product';
import type { DayGroup } from '../designTemplates/itineraryDayModel';
import { buildCommonTour } from './tourModel';
import { usesCommonDesign } from './usesCommonDesign';

/** 비교표·숙소·밤하늘 구역이 모든 상품에서 늘 보여 주는 사진 */
const ALWAYS = ['ger-deck', 'ger-rocks', 'ger-turtle-rock', 'ger-night', 'milkyway-dune', 'milkyway-traveler', 'milkyway-gers'];

/** 상품 소개(공통 디자인)에 이미 나온 사진의 이름과 주소 — 아래 일정표가 같은 사진을 되풀이하지 않게 */
export function shownInCommonDesign(product: TourProduct, groups: DayGroup[]): Set<string> {
    const shown = new Set<string>();
    if (!usesCommonDesign(product)) return shown;
    const walk = (value: unknown) => {
        if (typeof value === 'string') shown.add(value);
        else if (value && typeof value === 'object') Object.values(value).forEach(walk);
    };
    walk(buildCommonTour(product, groups));
    ALWAYS.forEach(name => shown.add(name));
    return shown;
}
