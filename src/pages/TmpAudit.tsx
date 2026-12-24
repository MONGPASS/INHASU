import { useEffect, useState } from 'react';
import { buildCommonTour, readDays } from '../components/product/commonDesign/tourModel';
import { groupItinerary } from '../components/product/detail/productDetailData';
import { api } from '../lib/api';

export default function TmpAudit() {
    const [text, setText] = useState('loading');
    useEffect(() => { (async () => {
        const list = await (await fetch('/api/products?summary=tour')).json() as { id: string }[];
        const out: string[] = [];
        for (const { id } of list) {
            const p = await api.products.get(id);
            const groups = groupItinerary(p).days.map((d) => ({ dayInfo: d.info, events: d.events })) as Parameters<typeof buildCommonTour>[1];
            const t = buildCommonTour(p, groups);
            const days = readDays(groups, p, t.winter);
            out.push([id.slice(5), p.name, p.packageType, t.region, t.winter ? 'W' : '', days.map(d => d.places.map(x => x.en).join('+') + (d.airport ? '*' : '') + '/' + d.kind).join(' | '), 'X:' + t.experiences.items.map(e => e.title).join(','), 'T:' + t.places.tiles.map(e => e.name).join(','), 'P:' + t.perks.length, 'M:' + (p.mainImages ?? []).map(u => u.match(/_v1_(\d+x\d+)/)?.[1] ?? 'x').join(',')].join(' ; '));
        }
        setText(out.join('\n') + '\nDONE');
    })().catch(e => setText(String(e))); }, []);
    return <pre style={{ whiteSpace: 'pre-wrap' }}>{text}</pre>;
}
