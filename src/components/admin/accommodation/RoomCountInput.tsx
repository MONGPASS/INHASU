import React, { useState } from 'react';
import { MAX_ROOMS_PER_NIGHT } from '../../../utils/reservationAssignment';
import { AdminTextInput } from '../ui';

interface Props {
    'aria-label': string;
    id?: string;
    title?: string;
    large?: boolean;
    value?: number | null;
    onChange: (count: number | null) => void;
    /** 우리 입력 칸(AdminTextInput)의 바깥 칸에 붙는다 */
    className?: string;
    disabled?: boolean;
    /** 칸 뒤 단위(예: 개) */
    trailing?: React.ReactNode;
}

/**
 * 방 수(1~10) 숫자 칸 — 범위를 벗어나면 브라우저 안내를 띄우고 값을 바꾸지 않는다.
 * 지우고 다시 적는 동안에는 빈칸으로 두고, 비운 채로 칸을 떠나면 계산한 방수(value)가 다시 보인다.
 */
export function RoomCountInput({ value, onChange, ...props }: Props) {
    const [cleared, setCleared] = useState(false);
    return <AdminTextInput {...props} type="number" inputMode="numeric" min={1} max={MAX_ROOMS_PER_NIGHT} step={1}
        placeholder="1~10" value={cleared ? '' : value ?? ''} onBlur={() => setCleared(false)} onChange={event => {
            const input = event.currentTarget;
            if (!input.reportValidity()) return;
            setCleared(input.value === '');
            onChange(input.value === '' ? null : input.valueAsNumber);
        }} />;
}
