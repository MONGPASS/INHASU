import React from 'react';
import type { PackageType } from '../../../types/product';
import { IconStar, cx } from '../ui';
import './ProductEditorAside.css';

/** 상품 구분 네모 표식(풀패키지 = 민트, 실속 패키지 = 진한 회색) — 디자인 ‘관리자 — 상품 수정’의 여행 타입 카드·미리보기 */
export const ProductTypeMark: React.FC<{ type: PackageType; className?: string }> = ({ type, className }) => (
    <span className={cx('pea-mark', type === 'full' ? 'is-full' : 'is-value', className)} aria-hidden="true">
        {type === 'full' && <IconStar />}
        <span>{type === 'full' ? '풀' : '실속'}<br />패키지</span>
    </span>
);
