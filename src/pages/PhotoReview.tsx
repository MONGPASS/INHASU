// TEMP — 사진 점검용. main에 넣지 않는다.
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { DesignItinerary } from '../components/product/designTemplates/DesignItinerary';
import type { TourProduct } from '../types/product';
export default function PhotoReview() {
    const [products, setProducts] = useState<TourProduct[]>([]);
    const q = new URLSearchParams(window.location.search);
    useEffect(() => { api.products.list().then(r => setProducts(r as TourProduct[])); }, []);
    const p = products[Number(q.get('p') ?? 0)];
    if (!p) return <div>loading {products.length}</div>;
    const phone = q.has('m');
    return <div id="done"><b>{products.length} {p.name} {p.packageType}</b><div style={{ columns: phone ? undefined : 'auto 430px', columnGap: 10 }} className="rv"><style>{`.rv .dit-design>div{break-inside:avoid}${phone ? '' : '.rv{max-width:none}'}`}</style><div style={{ width: phone ? 390 : 625 }}><DesignItinerary product={p} variant={phone ? 'mobile' : 'desktop'} /></div></div></div>;
}
