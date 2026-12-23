import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { loadCourses } from '../components/admin/quoteLibrary';

/** 확인용 임시 화면 — 상품별 숙소 자료를 글로 나열한다(읽기만). main 병합 전에 지운다. */
export default function ItineraryReview() {
    const [text, setText] = useState('불러오는 중');
    useEffect(() => {
        const c = new AbortController();
        Promise.all([api.products.list(), loadCourses(c.signal)]).then(([list, courses]) => {
            const out: string[] = [];
            for (const p of list as unknown as Record<string, any>[]) {
                out.push(`# ${String(p.id).slice(5)} ${p.name} ${p.duration} ${p.packageType} ${p.status}`);
                let n = 0;
                for (const b of p.itineraryBlocks ?? []) {
                    if (b.type !== 'dayInfo') continue;
                    n += 1;
                    const d = b.content;
                    const chips = [...(d.accommodationAmenities ?? []), ...(d.accommodationRoomAmenities ?? []), ...(d.accommodationSharedFacilities ?? [])].join(',');
                    out.push(` ${n} [${d.title}] ${d.accommodation ?? '-'} |t:${d.accommodationType ?? ''} |s:${d.accommodationSubtitle ?? ''} |h:${d.accommodationHotelId ? 1 : 0} |사진${(d.accommodationImages ?? []).length} |${chips.slice(0, 60)}`);
                }
                const words = [...(p.included ?? []), ...(p.excluded ?? []).map((v: string) => `(불)${v}`), ...(p.highlights ?? []), p.description ?? ''].map(v => typeof v === 'string' ? v : JSON.stringify(v)).filter(v => /게르|호텔|성급|숙박|숙소/.test(v)).map(v => v.replace(/<[^>]*>/g, ' ').slice(0, 140));
                if (words.length) out.push(` 포함: ${words.join(' / ')}`);
            }
            for (const [name, course] of Object.entries(courses)) out.push(`C ${name}: ${(course.days ?? []).map((d: any) => JSON.stringify(d.stay?.name ?? d.stay ?? '')).join(' ')}`);
            setText(out.join('\n'));
        }).catch(e => setText(String(e)));
        return () => c.abort();
    }, []);
    return <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11 }}>{text}</pre>;
}
