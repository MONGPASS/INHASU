import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function TmpAudit() {
    const [urls, setUrls] = useState<string[]>([]);
    const page = Number(new URLSearchParams(location.search).get('p') ?? 0);
    const kind = new URLSearchParams(location.search).get('k') ?? 'd';
    useEffect(() => { (async () => {
        const list = await (await fetch('/api/products?summary=tour')).json() as { id: string }[];
        const seen = new Map<string, string>();
        for (const { id } of list) {
            const p = await api.products.get(id);
            const raw = kind === 'd' ? JSON.stringify(p.detailBlocks ?? p.detail_blocks) : JSON.stringify([p.mainImages, kind === 'm' ? '' : p.itineraryBlocks ?? p.itinerary_blocks]);
            for (const m of raw.matchAll(/\/api\/im(?:g|ages)\/[^"|\\\s]+/g)) if (!seen.has(m[0]) && !/veh\d/.test(raw.slice(Math.max(0, m.index - 14), m.index))) seen.set(m[0], id);
        }
        setUrls([...seen.keys()]);
    })(); }, [kind]);
    return <div style={{ background: '#fff' }}><div>TOTAL {urls.length}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10,1fr)', gap: 4 }}>
            {urls.slice(page * 60, page * 60 + 60).map((u, i) => <div key={u} style={{ position: 'relative', height: 158 }}>
                <img src={u} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onLoad={e => { const t = e.currentTarget; (t.nextSibling as HTMLElement).textContent = `${page * 60 + i} ${t.naturalWidth}x${t.naturalHeight}`; }} />
                <b style={{ position: 'absolute', left: 0, top: 0, background: '#fff', color: 'red', fontSize: 14 }}>{i}</b></div>)}
        </div>
        <pre id="urls" style={{ fontSize: 10 }}>{urls.slice(page * 60, page * 60 + 60).map((u, i) => `${page * 60 + i} ${u}`).join('\n')}</pre></div>;
}
