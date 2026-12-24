// TEMP — 점검용. main에 넣지 않는다.
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { DesignItinerary } from '../components/product/designTemplates/DesignItinerary';
import type { TourProduct } from '../types/product';
export default function PhotoReview() {
    const [products, setProducts] = useState<TourProduct[]>([]);
    const [out, setOut] = useState('');
    const [bg, setBg] = useState(false);
    const q = new URLSearchParams(window.location.search);
    const ids = q.get('i')?.split(',').map(Number);
    useEffect(() => { api.products.list().then(r => setProducts(r as TourProduct[])); }, []);
    const list = ids ? ids.map(i => products[i]).filter(Boolean) : products;
    useEffect(() => {
        if (!products.length) return;
        setTimeout(() => {
            const res: string[] = [];
            document.querySelectorAll('.one').forEach((o, k) => {
                const name = `${k}.${o.getAttribute('data-n')}`;
                res.push(name);
                const scale = o.querySelector('.dit-design')?.getBoundingClientRect().width ?? 0;
                o.querySelectorAll('h3').forEach(h => {
                    let box: Element = h;
                    while (box.parentElement && box.parentElement.querySelectorAll('h3').length === 1) box = box.parentElement;
                    const t = h.textContent;
                    const n = box.querySelectorAll('.dit-photo img').length;
                    if (n <= 1) res.push(`  [${n}장] ${t}`);
                    box.querySelectorAll('.dit-photo').forEach(p => {
                        const pr = p.getBoundingClientRect();
                        const texts: DOMRect[] = [];
                        p.querySelectorAll('div,span').forEach(e => {
                            if (![...e.childNodes].some(c => c.nodeType === 3 && c.textContent?.trim())) return;
                            const r = document.createRange(); r.selectNodeContents(e);
                            const b = r.getBoundingClientRect();
                            const lines = new Set([...r.getClientRects()].map(c => Math.round(c.top))).size;
                            if (lines >= 3 && pr.width < scale * .7) res.push(`  [문구 ${lines}줄] ${t} / ${e.textContent}`);
                            if (b.right > pr.right + 1 || b.left < pr.left - 1 || b.top < pr.top - 1) res.push(`  [넘침] ${t} / ${e.textContent}`);
                            if (!texts.some(x => x.width >= b.width && x.bottom >= b.bottom - 1 && x.top <= b.top + 1) && texts.some(x => x.bottom > b.top + 1 && x.top < b.bottom - 1)) res.push(`  [겹침] ${t} / ${p.textContent}`);
                            texts.push(b);
                        });
                    });
                    box.querySelectorAll('div,span').forEach(e => {
                        if (e.closest('.dit-photo') || !(e.childNodes[0]?.nodeType === 3)) return;
                        const r = document.createRange(); r.selectNodeContents(e.childNodes[0]);
                        const lines = new Set([...r.getClientRects()].map(c => Math.round(c.top))).size;
                        if (lines >= 3 && (e.textContent ?? '').length < 70) res.push(`  [항목 ${lines}줄] ${t} / ${e.textContent}`);
                    });
                });
            });
            setOut(res.join(' ;; ') + ` w=${document.querySelector('.one .dit-design')?.getBoundingClientRect().width}`); setBg(true);
        }, 5000);
    }, [products]);
    if (!products.length) return <div>loading</div>;
    if (out && !ids) return <pre>{out}</pre>;
    return <div data-ready={bg}><style>{`.one .dit-design{zoom:1}`}</style><div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>{list.map(p => <div key={p.id} className="one" data-n={p.name + ' ' + p.packageType} style={{ width: 390, flex: 'none' }} ref={el => { el?.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); }}><b>{p.name}</b><DesignItinerary product={p} variant="mobile" /></div>)}</div></div>;
}
