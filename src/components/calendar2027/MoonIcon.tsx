/** 달 모양 그림. 밝기 k(%)만큼 민트로 칠하고, 기우는 달(월령 14.77일 뒤)은 좌우를 뒤집는다. */
export function MoonIcon({ k, age, size }: { k: number; age: number; size: number }) {
    const r = size / 2 - 1, c = size / 2, f = k / 100, waxing = age < 14.77;
    const rx = Math.abs(1 - 2 * f) * r, sweep = f < 0.5 ? 0 : 1;
    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
            <circle cx={c} cy={c} r={r} fill="#2b2f55" stroke="#2b2f55" strokeWidth=".8" />
            {f < 0.02 ? null : f > 0.98
                ? <circle cx={c} cy={c} r={r} fill="var(--mint)" />
                : <path d={`M${c},${c - r} A${r},${r} 0 0 1 ${c},${c + r} A${rx},${r} 0 0 ${sweep} ${c},${c - r}Z`} fill="var(--mint)" transform={waxing ? undefined : `translate(${size},0) scale(-1,1)`} />}
        </svg>
    );
}
