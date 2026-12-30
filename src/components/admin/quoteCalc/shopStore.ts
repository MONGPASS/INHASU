import { api } from '../../../lib/api';
import type { ShopProduct } from './shopPrices';

/** 상품 관리의 상품과 인원별 가격(비활성 상품 포함) */
export const readShop = (): Promise<ShopProduct[]> => api.products.prices();
export const readShopProduct = (id: string): Promise<ShopProduct> => api.products.get(id);
/** 가격 칸만 저장한다. 상품의 다른 내용은 그대로다 */
export const saveShopPrice = (id: string, value: Pick<ShopProduct, 'price' | 'pricingOptions'>) => api.products.update(id, value);
