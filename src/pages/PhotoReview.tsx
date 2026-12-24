// TEMP — 사진 점검용. main에 넣지 않는다.
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { buildDayViews, isWinterTour, type ItineraryBlock } from '../components/product/designTemplates/itineraryDayModel';
import { groupItinerary } from '../components/product/detail/productDetailData';
import type { TourProduct } from '../types/product';

interface Img { id: number; src: string; w: number; h: number; uses: Set<string> }
export default function PhotoReview() {
    const [out, setOut] = useState<{ text: string; imgs: Img[] } | null>(null);
    const q = new URLSearchParams(window.location.search);
    const from = Number(q.get('from') ?? -1), n = Number(q.get('n') ?? 40);
    useEffect(() => { (async () => {
        const products = (await api.products.list()) as TourProduct[];
        const spots = await fetch('/api/data/spots').then(r => r.json()).then(r => r.value ?? r.data ?? r).catch(() => []);
        const map = new Map<string, Img>();
        const id = (src: string, use: string) => { let i = map.get(src); if (!i) { i = { id: map.size, src, w: 0, h: 0, uses: new Set() }; map.set(src, i); } i.uses.add(use); return i.id; };
        const rows: string[] = [];
        products.forEach((p, pi) => {
            const groups = groupItinerary(p).days.map(d => ({ dayInfo: d.info, events: d.events as ItineraryBlock[] }));
            const views = buildDayViews(groups, { spots: p.representativeSpots, winter: isWinterTour(p.name), packageType: p.packageType });
            rows.push(`# ${pi} ${p.id} ${p.name} ${p.packageType}`);
            views.forEach((v, i) => rows.push(`${i + 1} ${groups[i].dayInfo.title} | P ${v.photos.map(s => id(s, 'P ' + v.place)).join(',')} | M ${v.main ? id(v.main.image, 'M ' + v.main.title) + ':' + v.main.title : ''} | C ${v.cards.map(c => id(c.image, 'C ' + c.title) + ':' + c.title).join(' ; ')} | N ${v.night ? id(v.night.image, 'N') : ''}`));
        });
        products.forEach(p => groupItinerary(p).days.forEach(d => { [d.info.heroImage, ...(d.info.galleryImages ?? [])].forEach(s => s && id(s, 'x ' + d.info.title)); (d.events as ItineraryBlock[]).forEach(b => { if (b.type === 'timeline') ((b.content as { images?: string[]; title?: string }).images ?? []).forEach(s => s && id(s, 'x ' + (b.content as { title?: string }).title)); }); }));
        products.forEach(p => (p.representativeSpots ?? []).forEach(s => [s.img, ...(s.subImgs ?? [])].forEach(v => v && id(v, 's ' + s.name))));
        (Array.isArray(spots) ? spots : []).forEach((s: { name?: string; img?: string; subImgs?: string[]; imgs?: string[] }) => [s.img, ...(s.subImgs ?? []), ...(s.imgs ?? [])].forEach(v => v && id(v, 'S ' + s.name)));
        const imgs = [...map.values()];
        const queue = [...imgs];
        await Promise.all(Array.from({ length: 16 }, async () => { for (let i = queue.shift(); i; i = queue.shift()) { const cur = i; const m = cur.src.match(/_v1_(\d+)x(\d+)_/); if (m) { cur.w = +m[1]; cur.h = +m[2]; continue; } await new Promise<void>(r => { const im = new Image(); const t = setTimeout(() => r(), 20000); im.onload = () => { cur.w = im.naturalWidth; cur.h = im.naturalHeight; clearTimeout(t); r(); }; im.onerror = () => { clearTimeout(t); r(); }; im.src = cur.src; }); } }));
        setOut({ text: `spots ${Array.isArray(spots) ? spots.length : typeof spots}\n` + rows.join('\n') + '\n@@\n' + imgs.map(i => `${i.id} ${i.w}x${i.h} ${i.src.replace('https://mongolia-milkyway.com', '')} [${[...i.uses].slice(0, 5).join('/')}]`).join('\n'), imgs });
    })(); }, []);
    if (!out) return <div>loading</div>;
    if (from < 0) return <pre id="done">{out.text}</pre>;
    return <div id="done" style={{ display: 'grid', gridTemplateColumns: 'repeat(8,1fr)', gap: 4, fontSize: 11 }}>{out.imgs.slice(from, from + n).map(i => <div key={i.id}><img src={i.src} style={{ width: '100%', height: 128, objectFit: 'cover' }} /><b>{i.id}</b> {i.w}x{i.h} {[...i.uses][0]?.slice(0, 22)}</div>)}</div>;
}
