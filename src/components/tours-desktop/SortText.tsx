import { SD, SIcon } from '../site-seed/seed';

/**
 * 구역 제목 오른쪽 끝의 작은 정렬 글자 단추(‘추천순 ▾’, 2026-12-14 오너 요청 — 정렬만 있는 줄을 따로 두지 않는다).
 * 누르는 칸은 44px, 보이는 것은 글자와 꺾쇠뿐이다. 실제 고르기는 브라우저 기본 고르기 창.
 */
export function SortText<T extends string>({ value, options, onChange, size = 14 }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; size?: number }) {
    return (
        <span style={{ position: 'relative', flex: 'none', display: 'inline-flex', alignItems: 'center' }}>
            <select aria-label="정렬" value={value} onChange={(e) => onChange(e.target.value as T)}
                style={{ height: 44, padding: '0 20px 0 4px', border: 0, background: 'transparent', appearance: 'none', fontFamily: 'inherit', fontSize: size, fontWeight: 400,
                    color: SD.gray700, cursor: 'pointer', textAlign: 'right' }}>
                {options.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
            <span aria-hidden="true" style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', display: 'flex', color: SD.gray700, pointerEvents: 'none' }}>
                <SIcon name="chevronDown" size={16} stroke={1.6} />
            </span>
        </span>
    );
}
