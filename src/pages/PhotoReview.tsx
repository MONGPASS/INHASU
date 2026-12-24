// TEMP — 사진 점검용. main에 넣지 않는다.
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { DesignItinerary } from '../components/product/designTemplates/DesignItinerary';
import type { TourProduct } from '../types/product';
export default function PhotoReview() {
    const [products, setProducts] = useState<TourProduct[]>([]);
    const q = new URLSearchParams(window.location.search);
    useEffect(() => { api.products.list().then(r => setProducts(r as TourProduct[])); }, []);
    const [low, setLow] = useState('');
    const all = q.has('all');
    useEffect(() => { if (products.length) setTimeout(() => setLow([...document.querySelectorAll<HTMLImageElement>('.rv .dit-photo img')].filter(i => !i.srcset || !i.naturalWidth).map(i => `${i.closest('.one')?.getAttribute('data-n') ?? ''}|${i.closest('section')?.querySelector('h3')?.textContent}|${i.alt}|${i.naturalWidth}|${i.parentElement?.style.height}`).join('\n') || 'none'), 9000); }, [products]);
    if (all && products.length) return <div><pre>{low}</pre><div aria-hidden="true" className="rv">{products.map(x => <div key={x.id} className="one" data-n={x.name + x.packageType} ref={el => { el?.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); }} style={{ width: 300 }}><DesignItinerary product={x} /></div>)}</div></div>;
    const p = products[Number(q.get('p') ?? 0)];
    if (!p) return <div>loading {products.length}</div>;
    const phone = q.has('m');
    const w = phone ? 430 : 860, n = phone ? 8 : 4;
    return <div id="done"><b>{products.length} {p.id} {p.name} {p.packageType}</b><pre>{low}</pre><div aria-hidden="true" className="rv" ref={el => { el?.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); }} style={{ zoom: phone ? 0.38 : 0.38, width: w, height: 6500 }}><style>{`.rv *{overflow:visible!important}.rv .dit-photo{overflow:hidden!important}.rv .dit-design{display:grid;grid-template-columns:repeat(${n},${w}px);width:${n * w}px!important;align-items:start}`}</style><DesignItinerary product={p} variant={phone ? 'mobile' : 'desktop'} /></div></div>;
}
