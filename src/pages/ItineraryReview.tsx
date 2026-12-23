import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { isNone, stayView } from '../components/product/designTemplates/itineraryDayModel';

/** 확인용 임시 화면 — 상품별 숙소 자료를 글로 나열한다(읽기만). main 병합 전에 지운다. */
export default function ItineraryReview() {
    const [text, setText] = useState('불러오는 중');
    useEffect(() => {
        api.products.list().then(list => {
            const out: string[] = [];
            for (const p of list as unknown as Record<string, any>[]) {
                out.push(`# ${String(p.id).slice(5)} ${p.name} ${p.duration} ${p.packageType} ${p.status}`);
                let n = 0;
                for (const b of p.itineraryBlocks ?? []) {
                    if (b.type !== 'dayInfo') continue;
                    n += 1;
                    const d = b.content;
                    const v = stayView(d, p.packageType);
                    out.push(` ${n} [${d.title}] ${d.accommodation ?? '-'} => ${!d.accommodation?.trim() || isNone(d.accommodation) ? '(없음)' : v.label} |${d.accommodationDescription ? `소개:${v.description ? 'O ' : 'X '}${d.accommodationDescription.slice(0, 80)}` : ''}`);
                }
            }
            setText(out.join('\n'));
        }).catch(e => setText(String(e)));
    }, []);
    return <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11 }}>{text}</pre>;
}
