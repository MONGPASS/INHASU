import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { GalleryStrip } from '../components/product/detail/TourDetailSections';
import { knownAs } from '../components/product/commonDesign/photoPicker';
interface Row { id: string; name: string; imgs: string[] }
export default function TmpAudit() {
    const [rows, setRows] = useState<Row[]>([]);
    const [sizes, setSizes] = useState<Record<string, string>>({});
    useEffect(() => { (async () => {
        const list = await (await fetch('/api/products?summary=tour')).json() as { id: string }[];
        const out: Row[] = [];
        for (const { id } of list) { const p = await api.products.get(id); out.push({ id: id.slice(5), name: `${p.name} ${p.packageType} ${p.duration ?? ''}`, imgs: (p.mainImages ?? []).filter(Boolean) }); }
        setRows(out);
    })(); }, []);
    const text = new URLSearchParams(location.search).has('text');
    const from = Number(new URLSearchParams(location.search).get('from') ?? 0);
    if (location.search.includes('strip')) return <div style={{ background: '#fff', zoom: 0.62, display: 'grid', gridTemplateColumns: '1056px 1056px', gap: '10px 60px', padding: 20 }}>{rows.slice(from, from + 6).map((r) => <div key={r.id}><b>{r.name}</b><GalleryStrip images={r.imgs} name={r.name} onOpen={() => {}} /></div>)}</div>;
    return <div style={{ background: '#fff', fontSize: 11 }}>{rows.slice(text ? 0 : from, text ? 99 : from + 5).map((r, n) => <div key={r.id}>
        <p style={{ margin: 0 }}>{`@${r.id} ${r.name} [${r.imgs.length}] ${r.imgs.map((v) => `${sizes[v] ?? '?'} ${knownAs(v)?.n ?? '-'} ${v}`).join(' ; ')}`}</p>
        <div style={{ display: 'flex', gap: 4 }}>{r.imgs.map((v, i) => <div key={v + i}><b>{String.fromCharCode(65 + n)}{i} {sizes[v]}</b><img src={v} alt="" style={{ display: 'block', height: text ? 4 : 155 }} onLoad={(e) => { const t = e.currentTarget; setSizes((s) => ({ ...s, [v]: `${t.naturalWidth}x${t.naturalHeight}` })); }} /></div>)}</div>
    </div>)}</div>;
}
