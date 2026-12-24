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
    type Row = { n: string; d: string; pics: { s: string; c: string; big: boolean }[] };
    const [rows, setRows] = useState<Row[] | null>(null);
    const sheet = q.get('sheet');
    const phoneSheet = q.has('m');
    useEffect(() => {
        if (sheet === null || !products.length) return;
        setTimeout(() => setRows([...document.querySelectorAll('.one')].flatMap(o => {
            const out: Row[] = [];
            o.querySelectorAll('h3').forEach(h => {
                let box: Element = h;
                while (box.parentElement && box.parentElement.querySelectorAll('h3').length === 1) box = box.parentElement;
                out.push({ n: o.getAttribute('data-n') ?? '', d: h.textContent ?? '', pics: [...box.querySelectorAll('img')].map(i => ({ s: (i.getAttribute('srcset') ?? i.src).split(' ')[0], c: (i.closest('button,.dit-photo')?.textContent ?? '').slice(0, 24) + (i.src.includes('_v1_') ? ' ' + i.src : ''), big: (i.closest('.dit-photo') as HTMLElement | null)?.offsetWidth === o.clientWidth })) });
            });
            return out;
        })), 1500);
    }, [products, sheet]);
    if (sheet !== null && rows) return <div style={{ width: 1280 }}><style>{`.pc{width:112px;height:80px;background-size:cover;background-position:center;position:relative}.pc:after{content:attr(data-c);position:absolute;left:0;right:0;bottom:0;font-size:9px;line-height:11px;background:#0009;color:#fff}.rw{display:flex;gap:3px;margin-bottom:3px}.rw:before{content:attr(data-t);width:120px;font-size:10px;flex:none}`}</style>{rows.map((r, i) => <div key={i} className="rw" data-t={`${r.n} | ${r.d}`}>{r.pics.map((x, j) => <div key={j} className="pc" data-c={x.c} style={{ backgroundImage: `url("${x.s}")` }} />)}</div>)}</div>;
    if (sheet !== null && products.length) return <div>{products.slice(Number(sheet) * 5, Number(sheet) * 5 + 5).map(x => <div key={x.id} className="one" data-n={x.name + ' ' + x.packageType} style={{ width: phoneSheet ? 390 : 860 }}><DesignItinerary product={x} variant={phoneSheet ? 'mobile' : 'desktop'} /></div>)}</div>;
    const p = products[Number(q.get('p') ?? 0)];
    if (!p) return <div>loading {products.length}</div>;
    const phone = q.has('m');
    const w = phone ? 430 : 860, n = phone ? 8 : 4;
    return <div id="done"><b>{products.length} {p.id} {p.name} {p.packageType}</b><div aria-hidden="true" className="rv" ref={el => { el?.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); }} style={{ zoom: phone ? 0.38 : 0.38, width: w, height: 6500 }}><style>{`.rv *{overflow:visible!important}.rv .dit-photo{overflow:hidden!important}.rv .dit-design{display:grid;grid-template-columns:repeat(${n},${w}px);width:${n * w}px!important;align-items:start}`}</style><DesignItinerary product={p} variant={phone ? 'mobile' : 'desktop'} /></div></div>;
}
