import React, { useState } from 'react';
import { AdminBadge, AdminDialog, AdminSelect, AdminTable, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr } from '../ui';
import { nameWithDays, type CalcRow, type QuoteCalcData } from './quoteCalc';
import { shopTier, type ShopProduct } from './shopPrices';

const NONE = '-';

/** 상품 관리의 상품마다 어느 코스의 견적을 쓸지 고른다. 연결하지 않은 상품이 맨 위에 온다 */
export const ShopLinkDialog: React.FC<{ data: QuoteCalcData; rows: CalcRow[]; products: ShopProduct[]; saving: boolean; onSave: (data: QuoteCalcData) => Promise<boolean>; onClose: () => void }> = ({ data, rows, products, saving, onSave, onClose }) => {
    const [links, setLinks] = useState<Record<string, string>>(data.links ?? {});
    const known = (id: string) => rows.some((row) => row.name === data.links?.[id]);
    const list = [...products].sort((a, b) => Number(known(a.id)) - Number(known(b.id)) || a.name.localeCompare(b.name, 'ko'));
    const options = [{ value: NONE, label: '연결 안 함' }, ...rows.map((row) => ({ value: row.name, label: nameWithDays(row.name, row.course) }))];
    return (
        <AdminDialog open onClose={onClose} size="lg" title="상품 관리와 코스 연결" description="연결한 상품은 견적을 반영할 때 홈페이지 금액도 함께 바뀌어요."
            submitLabel="연결 저장" submitting={saving} onSubmit={async () => { if (await onSave({ ...data, links })) onClose(); }}>
            <AdminTable label="상품 관리와 코스 연결" className="qc-links" cardOff>
                <AdminThead><AdminTr><AdminTh>상품 관리의 상품</AdminTh><AdminTh>견적을 가져올 코스</AdminTh></AdminTr></AdminThead>
                <AdminTbody>{list.map((product) => {
                    const tier = shopTier(product), course = links[product.id];
                    return <AdminTr key={product.id}>
                        <AdminTd><b>{product.name.trim()}</b><small>{[product.duration, tier === 'full' ? '풀패키지' : tier === 'economy' ? '실속' : '여행 타입 없음'].filter(Boolean).join(' · ')}</small>{product.status === 'inactive' && <AdminBadge>비활성</AdminBadge>}</AdminTd>
                        <AdminTd><AdminSelect aria-label={`${product.name} ${product.duration ?? ''} 코스`} value={course && rows.some((row) => row.name === course) ? course : NONE} options={options}
                            onChange={(value) => setLinks((now) => { const next = { ...now }; if (value === NONE) delete next[product.id]; else next[product.id] = value; return next; })} /></AdminTd>
                    </AdminTr>;
                })}</AdminTbody>
            </AdminTable>
        </AdminDialog>
    );
};
