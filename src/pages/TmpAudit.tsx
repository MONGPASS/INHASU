import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { groupItinerary } from '../components/product/detail/productDetailData';
import { COMPARE_PHOTOS, GER_PHOTOS, NIGHT_PHOTOS, buildCommonTour } from '../components/product/commonDesign/tourModel';
import type { TourProduct } from '../types/product';
import { CommonIntro, CommonMoments, useCommonTour } from '../components/product/commonDesign/CommonDetail';
import { LIBRARY } from '../components/product/commonDesign/photoLibrary';
import { knownAs } from '../components/product/commonDesign/photoPicker';
import type { ItineraryBlock } from '../components/product/designTemplates/itineraryDayModel';

function Column({ id, y }: { id: string; y: number }) {
    const [p, setP] = useState<TourProduct | null>(null);
    useEffect(() => { api.products.get(`prod-${id}`).then(setP); }, [id]);
    return <div style={{ width: 430, height: 975, overflow: 'hidden', position: 'relative' }}><div style={{ transform: `translateY(${-y}px)` }}>{p && <Body p={p} />}</div></div>;
}
function Body({ p }: { p: TourProduct }) {
    const tour = useCommonTour(p);
    return <><CommonIntro product={p} tour={tour} reviews={[]} compact /><CommonMoments tour={tour} compact /></>;
}

export default function TmpAudit() {
    const [out, setOut] = useState<string[]>([]);
    useEffect(() => { (async () => {
        const list = await (await fetch('/api/products?summary=tour')).json() as { id: string }[];
        const lines: string[] = [];
        for (const { id } of list) {
            const p = await api.products.get(id);
            const { days } = groupItinerary(p);
            const t = buildCommonTour(p, days.map((d) => ({ dayInfo: d.info, events: d.events as ItineraryBlock[] })));
            const spot: [string, string[]][] = [
                ['표지', [t.cover.photo]], ['이유', t.reasons.map(s => s.photo)], ['걱정', t.worries.map(s => s.shot.photo)], ['브랜드', [t.brand.shot.photo]], ['초원길', [t.road.photo]], ['숙소', [...(/lux|sta/.test(t.stay.kind) ? GER_PHOTOS : []), ...(t.stay.other?.photos ?? [])]], ['호텔', t.stay.hotel?.photos ?? []],
                ['식사', [t.meals.feature.shot.photo, ...t.meals.items.map(s => s.photo)]], ['코스바탕', [t.course.photo]], ['코스일차', t.course.days.map(s => s.photo)], ['여행지', t.places.tiles.map(s => s.photo)], ['마무리', [t.ending.shot.photo]], ['체험', t.experiences.items.map(s => s.photo)], ['특전', t.perks.map(s => s.photo)], ['순간', [...t.moments.left, ...t.moments.right].map(s => s.photo)], ['고정', [...COMPARE_PHOTOS, ...(t.night ? NIGHT_PHOTOS : [])]],
            ];
            const all = spot.flatMap(s => s[1]).map(v => knownAs(v)?.n ?? v);
            if (location.search.includes('map')) { const code = (v: string) => { const i = LIBRARY.findIndex((x) => x.n === (knownAs(v)?.n ?? v)); return i < 0 ? 'u' + v.replace(/\D/g, '').slice(0, 13) : i; }; lines.push(`@${id.slice(5)} ` + spot.filter(([k]) => !['걱정', '숙소', '호텔', '식사', '특전', '고정'].includes(k)).map(([, v]) => v.map(code).join(' ')).join('/')); continue; }
            lines.push(`##${p.mainImages?.map((v: string) => knownAs(v)?.n ?? '-').join(' ')}## ${id} ${p.name} ${p.packageType} ${t.region}${t.winter ? ' winter' : ''} n=${all.length} DUP=${all.filter((v, i) => all.indexOf(v) !== i).join(',')}`, ...spot.map(([k, v]) => `${k}: ${v.join(', ')}`), `tiles ${t.places.tiles.map(x => `${x.name}=${x.photo}`).join(', ')}`, `days ${t.course.days.map((x) => `${x.name}=${x.photo}`).join(', ')}`);
        }
        setOut(lines);
    })(); }, []);
    const q = new URLSearchParams(location.search);
    useEffect(() => { const t = setInterval(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }), 500); return () => clearInterval(t); }, []);
    if (q.get('ids')) return <div style={{ display: 'flex', gap: 8, background: '#fff' }}><style>{'[data-mo]{opacity:1!important;transform:none!important;filter:none!important}'}</style>{q.get('ids')!.split(',').map(id => <Column key={id} id={id} y={Number(q.get('y') ?? 0)} />)}</div>;
    if (location.search.includes('g=')) return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 4 }}>{new URLSearchParams(location.search).get('g')!.split(',').map(v => <div key={v} style={{ position: 'relative', height: 230 }}><img src={`/api/img/${v}_spot.webp`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onLoad={e => { const t = e.currentTarget; (t.nextSibling as HTMLElement).textContent = `${v} ${t.naturalWidth}x${t.naturalHeight}`; }} /><b style={{ position: 'absolute', left: 0, top: 0, background: '#fff', color: 'red' }}>{v}</b></div>)}</div>;
    return <div style={{ background: '#fff' }}>{out.map((v, i) => <p key={i} style={{ fontSize: 10, margin: 0 }}>{v}</p>)}</div>;
}
