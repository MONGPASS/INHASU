/**
 * 상품 관리(홈페이지 상품) 금액 연동 — 코스 하나의 새 견적을 연결한 상품의 인원별 가격에 넣는다.
 * 어느 상품이 어느 코스인지는 견적산출 자료의 links(상품 id → 코스 이름)에 두고, 실속/풀패키지는 상품의 여행 타입을 따른다.
 */
import type { TourPricingOption } from '../../../types/product';
import { PAX, limitPrice, rawSteps, type CalcRow, type FiveNumbers, type QuoteCalcData, type Tier } from './quoteCalc.ts';

export interface ShopProduct { id: string; name: string; duration?: string; status?: string; packageType: 'full' | 'value' | null; price: number; pricingOptions: TourPricingOption[] }
/** 상품 하나에 넣을 금액. changes는 달라지는 인원 수 */
export interface ShopChange { product: ShopProduct; tier: Tier; /** 이 상품에 넣을 2~6인 금액 */ next: FiveNumbers; price: number; options: TourPricingOption[]; changes: number }

const num = (value: unknown) => { const n = Number(value); return Number.isFinite(n) ? n : 0; };
export const shopTier = (product: ShopProduct): Tier | null => (product.packageType === 'full' ? 'full' : product.packageType === 'value' ? 'economy' : null);

/** 2~6인 칸에 새 1인 금액을 넣는다. 상품의 예약금은 지키고 현지 잔금만 바꾸며, 새 금액이 없는 인원과 7인부터의 줄은 그대로 둔다 */
export function shopOptions(options: TourPricingOption[], next: FiveNumbers, deposit: number): { options: TourPricingOption[]; changes: number } {
    const rows = options.map((row) => ({ ...row }));
    const own = num(rows.find((row) => num(row.depositPerPerson) > 0)?.depositPerPerson) || deposit;
    let changes = 0;
    PAX.forEach((people, index) => {
        const total = next[index];
        if (total === null) return;
        const row = rows.find((entry) => num(entry.people) === people);
        if (row && num(row.pricePerPerson) === total) return;
        changes += 1;
        const depositPerPerson = Math.min(total, row ? num(row.depositPerPerson) : own);
        const filled = { people, pricePerPerson: total, depositPerPerson, localPaymentPerPerson: total - depositPerPerson };
        if (row) Object.assign(row, filled); else rows.push(filled);
    });
    return { options: rows.sort((a, b) => num(a.people) - num(b.people)), changes };
}
/** 목록에 보이는 대표 금액 = 가장 낮은 1인 금액 */
export const lowestPrice = (options: TourPricingOption[], fallback: number) => { const prices = options.map((row) => num(row.pricePerPerson)).filter((value) => value > 0); return prices.length ? Math.min(...prices) : fallback; };

export function shopChange(data: QuoteCalcData, row: CalcRow, product: ShopProduct): ShopChange | null {
    const tier = shopTier(product);
    if (!tier) return null;
    // 코스와 금액이 달랐던 상품은 그 상품의 바꾸기 전 금액을 기준으로 삼는다
    const before = data.shopBefore?.[product.id], steps = before && data.rules.raise !== undefined ? rawSteps(data, row.name, tier) : null;
    const next = steps ? steps.map((step, i) => limitPrice(step.price, before![i], data.rules.raise, row.product?.lift).price || null) : row.next[tier];
    const { options, changes } = shopOptions(product.pricingOptions ?? [], next, data.rules.deposit);
    const price = changes ? lowestPrice(options, num(product.price)) : num(product.price);
    return { product, tier, next, options, price, changes };
}
/** 코스 줄마다 연결한 상품을 붙인다. 코스 금액은 같아도 상품 금액이 다르면 ‘바뀜’으로 본다 */
export function withShop(data: QuoteCalcData, rows: CalcRow[], products: ShopProduct[]): CalcRow[] {
    return rows.map((row) => {
        const shop = products.filter((product) => data.links?.[product.id] === row.name).flatMap((product) => shopChange(data, row, product) ?? []);
        const differs = shop.some((entry) => entry.changes > 0);
        return { ...row, shop, state: row.state === 'same' && differs ? (row.product?.hold ? 'hold' : row.product?.keepNow ? 'kept' : 'changed') : row.state };
    });
}
export const rowDiffers = (row: CalcRow) => row.changes > 0 || !!row.shop?.some((entry) => entry.changes > 0);
