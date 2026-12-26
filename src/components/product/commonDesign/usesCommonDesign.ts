import type { TourProduct } from '../../../types/product';

/**
 * 공통 상세 디자인을 쓰지 않고 예전 상세 그대로 두는 상품(2026-12-24 오너 결정).
 * 겨울왕국: 날짜가 정해진 출발이라 ‘우리 일행끼리만’ 문구가 맞지 않고 일정 사진이 여름 사진이다. 고친 뒤 이 줄을 지우면 공통 디자인이 된다.
 */
const KEEPS_OLD_DETAIL = new Set(['prod-1796136431492']);

/** 새로 등록하는 상품을 포함해 나머지는 모두 공통 디자인이다. */
export const usesCommonDesign = (product: Pick<TourProduct, 'id'>) => !KEEPS_OLD_DETAIL.has(String(product.id));
