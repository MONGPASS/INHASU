import { hasAirportRide, stayLine, type StayNight } from '../../src/utils/tourStay.ts';

const BLOCKS = "json_each(CASE WHEN json_valid(products.itinerary_blocks) THEN products.itinerary_blocks ELSE '[]' END) b WHERE b.type = 'object'";

/** 카드용 짧은 목록에 더하는 칸. 일정 전체(약 1MB)를 읽지 않도록 일차 제목·숙소와 미팅 항목 제목만 꺼낸다. */
export const STAY_COLUMNS = `included,
    (SELECT json_group_array(json_object('title', json_extract(b.value, '$.content.title'), 'name', json_extract(b.value, '$.content.accommodation'), 'type', json_extract(b.value, '$.content.accommodationType'))) FROM ${BLOCKS} AND json_extract(b.value, '$.type') = 'dayInfo') AS stay_nights,
    (SELECT json_group_array(json_extract(b.value, '$.content.title')) FROM ${BLOCKS} AND json_extract(b.value, '$.type') = 'timeline' AND json_extract(b.value, '$.content.title') LIKE '%미팅%') AS meeting_titles`;

const list = (value: unknown): unknown[] => {
    try {
        const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
        return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
};

/** 투어 카드의 숙소 줄과 공항 픽업·샌딩 여부 */
export function productStay(row: { included?: unknown; stay_nights?: unknown; meeting_titles?: unknown; package_type?: unknown }) {
    const packageType = row.package_type === 'full' || row.package_type === 'value' ? row.package_type : null;
    return { stayLine: stayLine(list(row.stay_nights) as StayNight[], packageType), airportRide: hasAirportRide(list(row.included), list(row.meeting_titles)) };
}
