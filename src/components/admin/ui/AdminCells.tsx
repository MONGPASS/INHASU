import React from 'react';
import { cx } from './adminUiUtils';
import './admin-components.css';

/** 표 안에 촘촘히 놓는 숫자 칸(지난 실적 입력). 테두리 없이 옅은 바탕이고 초점이 오면 민트 테두리. 이름은 aria-label로 꼭 준다. */
export const AdminCellInput: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { 'aria-label': string; state?: 'filled' | 'missing' }> = ({ state, className, ...rest }) =>
    <input {...rest} type="text" inputMode="numeric" autoComplete="off" className={cx('adm-ui-cell', state && `is-${state}`, className)} />;

/** 엑셀·시트에서 복사한 표를 받는 칸. 글자는 보이지 않고 위에 얹은 안내(children)만 보인다. */
export const AdminPasteArea: React.FC<{ label: string; onText: (text: string) => void; children: React.ReactNode; className?: string }> = ({ label, onText, children, className }) =>
    <div className={cx('adm-ui-paste', className)}>
        <div className="adm-ui-paste-guide" aria-hidden="true">{children}</div>
        <textarea className="adm-ui-paste-input" aria-label={label} value=""
            onPaste={event => { event.preventDefault(); onText(event.clipboardData.getData('text')); }}
            onChange={event => { if (/[\t\n]/.test(event.target.value)) onText(event.target.value); }} />
    </div>;
