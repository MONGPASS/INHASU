import type { MapStop } from './tourModel';

/** 위도·경도 → 디자인 지도(mapOutline.ts)의 좌표. 지도의 경위선에서 구한 원뿔 도법 값이다. */
const APEX = { x: 355.388, y: -1547.189 };
export function project([lon, lat]: [number, number]): [number, number] {
    const angle = ((lon - 103) * 0.71993 * Math.PI) / 180;
    const radius = 1834.166 - 32.634 * (lat - 45);
    return [APEX.x + radius * Math.sin(angle), APEX.y + radius * Math.cos(angle)];
}

export interface MapMark { label: string; no: number; x: number; y: number; dx: number; dy: number; textAnchor: 'start' | 'middle' | 'end' }
interface Box { x0: number; y0: number; x1: number; y1: number }

const RATIO = 338 / 222;
const hit = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** 들르는 곳이 모두 들어오게 지도를 맞추고, 글자가 서로·동그라미와 겹치지 않는 쪽에 이름을 놓는다. */
export function layoutMap(stops: MapStop[], route: [number, number][], phone: boolean) {
    if (stops.length < 2) return null;
    const points = stops.map((stop) => project(stop.at));
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const spanX = Math.max(...xs) - Math.min(...xs);
    const spanY = Math.max(...ys) - Math.min(...ys);
    // 이름이 들어갈 여백을 두고, 가까운 곳만 다니는 상품도 너무 크게 당기지 않는다
    const width = Math.min(420, Math.max(150, spanX * 1.75 + 40, (spanY * 1.5 + 30) * RATIO));
    const height = width / RATIO;
    const scale = width / 338;
    const left = (Math.min(...xs) + Math.max(...xs)) / 2 - width / 2;
    const top = (Math.min(...ys) + Math.max(...ys)) / 2 - height / 2;
    const r = (phone ? 8.6 : 7.6) * scale;
    const font = (phone ? 13 : 11) * scale;
    const gap = r + 4 * scale;
    const frame: Box = { x0: left + 3 * scale, y0: top + 3 * scale, x1: left + width - 3 * scale, y1: top + height - 3 * scale };
    const placed: Box[] = [];
    const circles = points.map(([x, y]): Box => ({ x0: x - r, y0: y - r, x1: x + r, y1: y + r }));
    const marks = stops.map((stop, i): MapMark => {
        const [x, y] = points[i];
        const w = [...stop.label].reduce((sum, c) => sum + (c === ' ' ? 0.3 : 0.93), 0) * font;
        const rise = r + font * 0.75;
        const sides: { dx: number; dy: number; textAnchor: MapMark['textAnchor'] }[] = [
            { dx: gap, dy: 0, textAnchor: 'start' }, { dx: -gap, dy: 0, textAnchor: 'end' },
            { dx: 0, dy: -rise, textAnchor: 'middle' }, { dx: 0, dy: rise, textAnchor: 'middle' },
        ];
        const cost = sides.map((side) => {
            const x0 = x + side.dx - (side.textAnchor === 'start' ? 0 : side.textAnchor === 'end' ? w : w / 2);
            const box: Box = { x0, x1: x0 + w, y0: y + side.dy - font * 0.6, y1: y + side.dy + font * 0.6 };
            const outside = w * font * 1.2 - hit(box, frame);
            const bumps = [...placed, ...circles.filter((_, j) => j !== i)].reduce((sum, other) => sum + hit(box, other), 0);
            // 바깥쪽(가운데에서 먼 쪽)이 길과 덜 겹친다
            const inward = side.textAnchor === 'start' ? left + width / 2 - x : side.textAnchor === 'end' ? x - left - width / 2 : side.dy < 0 ? y - top - height / 2 : top + height / 2 - y;
            return { box, side, total: outside * 6 + bumps * 4 + Math.max(0, inward) * 0.05 * font + (side.textAnchor === 'middle' ? font : 0) };
        });
        const best = cost.reduce((a, b) => (b.total < a.total ? b : a));
        placed.push(best.box);
        return { label: stop.label, no: stop.no, x: round(x), y: round(y), dx: round(best.side.dx), dy: round(best.side.dy), textAnchor: best.side.textAnchor };
    });
    return {
        scale: round(scale), marks,
        viewBox: [left, top, width, height].map(round).join(' '),
        route: route.map((at, i) => `${i ? 'L' : 'M'}${project(at).map(round).join(',')}`).join(' '),
    };
}
const round = (n: number) => Math.round(n * 100) / 100;
