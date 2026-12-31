/** 대시보드 그래프 계산(오너 디자인 ‘한국 대시보드’). 그리는 곳은 components/admin/dashboard/LineChart.tsx·RingChart.tsx. */
export type ChartValue = number | null;

/** 눈금 세 칸(1·2·2.5·3·4·5·10 배수)의 한 칸 크기. 건수·인원은 소수로 나누지 않는다. */
export function chartStep(max: number, whole = true): number {
    const raw = max / 3;
    if (!(raw > 0)) return 1;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 3, 4, 5, 10].find(k => k * power >= raw)! * power;
    return whole ? Math.max(1, Math.ceil(step)) : step;
}

const n = (value: number) => value.toFixed(1);
/** 넘치지 않는 부드러운 선(단조 3차). 점이 하나면 옮기기만 한다. */
function curve(points: [number, number][]): string {
    if (!points.length) return '';
    const slope = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0]));
    const tangent = points.map((_, i) => i === 0 ? slope[0] : i === points.length - 1 ? slope[i - 1]
        : slope[i - 1] * slope[i] <= 0 ? 0 : 2 * slope[i - 1] * slope[i] / (slope[i - 1] + slope[i]));
    return points.reduce((path, [x, y], i) => {
        if (!i) return `M${n(x)} ${n(y)}`;
        const [px, py] = points[i - 1], h = (x - px) / 3;
        return `${path} C${n(px + h)} ${n(py + h * tangent[i - 1])} ${n(x - h)} ${n(y - h * tangent[i])} ${n(x)} ${n(y)}`;
    }, '');
}
/** 1000×200 그림판의 선·채움 길. 자료 없는 칸은 0으로 내리거나 이어 그리지 않고 끊는다. */
export function chartPaths(values: ChartValue[], top: number): { line: string; area: string } {
    const runs: [number, number][][] = [[]];
    values.forEach((value, i) => {
        if (value === null) runs.push([]);
        else runs[runs.length - 1].push([(i + 0.5) / values.length * 1000, 200 - value / top * 200]);
    });
    const shown = runs.filter(run => run.length > 1);
    return { line: shown.map(curve).join(' '),
        area: shown.map(run => `${curve(run)} L${n(run[run.length - 1][0])} 200 L${n(run[0][0])} 200 Z`).join(' ') };
}

/** 160×160 고리의 한 조각(0~1 비율, 위에서 시계 방향) */
export function ringArc(from: number, to: number, radius = 66): string {
    const at = (part: number) => { const a = part * Math.PI * 2; return `${(80 + radius * Math.sin(a)).toFixed(2)} ${(80 - radius * Math.cos(a)).toFixed(2)}`; };
    const end = Math.min(to, from + 0.9995);
    return `M${at(from)} A${radius} ${radius} 0 ${end - from > 0.5 ? 1 : 0} 1 ${at(end)}`;
}
/** 여러 조각의 고리. 아주 작은 몫도 보이게 최소 폭을 주고 조각 사이를 조금 띄운다. */
export function ringSlices(shares: number[]): string[] {
    const wide = shares.map(share => Math.max(1.6, share)), sum = wide.reduce((a, b) => a + b, 0), gap = shares.length > 1 ? 0.0035 : 0;
    let at = 0;
    return wide.map(share => { const from = at; at += share / sum; return ringArc(from + gap, Math.max(from + gap + 0.003, at - gap)); });
}
