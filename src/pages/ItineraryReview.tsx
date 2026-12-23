import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { DesignItinerary } from '../components/product/designTemplates/DesignItinerary';
import { loadCourses, loadQuoteSpots, type QuoteSpotLibrary } from '../components/admin/quoteLibrary';
import { courseRepresentativeSpots, planCourse, planToBlocks, type Course } from '../components/admin/courseImport';
import { buildDayViews, isWinterTour, type DayGroup, type ItineraryBlock } from '../components/product/designTemplates/itineraryDayModel';
import type { DayInfoContent, RepresentativeSpotSnapshot, TourProduct } from '../types/product';
import type { TouristSpot } from '../types/touristSpot';
import type { Hotel } from '../types/hotel';

/**
 * 오너 확인용 임시 화면 — 기존 상품·코스의 일정표를 새 디자인으로 1일차부터 끝까지 펼쳐 보여 준다.
 * 읽기만 하고 저장하지 않는다. 운영 반영(main 병합) 전에 이 파일과 App.tsx의 라우트를 지운다.
 * ?p=상품 id / ?c=코스 이름 / &d=일차&cols=칸 수(하루를 한 화면에 나눠 보기)
 */
const list = <T,>(load: Promise<unknown>) => load.then(v => (Array.isArray(v) ? v as T[] : [])).catch(() => [] as T[]);
const COLUMN = 960;

export default function ItineraryReview() {
    const [params] = useSearchParams();
    const productId = params.get('p');
    const courseName = params.get('c');
    const day = Number(params.get('d')) || 0;
    const needSpots = !!courseName || !!params.get('audit');
    const cols = Number(params.get('cols')) || 0;
    const [products, setProducts] = useState<Record<string, unknown>[]>([]);
    const [courses, setCourses] = useState<Record<string, Course>>({});
    const [tourist, setTourist] = useState<TouristSpot[]>([]);
    const [hotels, setHotels] = useState<Hotel[]>([]);
    const [library, setLibrary] = useState<QuoteSpotLibrary>({} as QuoteSpotLibrary);
    const [ready, setReady] = useState(false);
    const [one, setOne] = useState<Record<string, unknown> | null>(null);

    useEffect(() => {
        const c = new AbortController();
        if (productId) {
            api.products.get(productId).then(v => { setOne(v as Record<string, unknown>); setReady(true); }).catch(() => setReady(true));
        } else {
            Promise.all([
                courseName ? [] : list<Record<string, unknown>>(api.products.list()),
                loadCourses(c.signal),
                needSpots ? list<TouristSpot>(api.touristSpots.list({ active: true }, { signal: c.signal })) : [],
                needSpots ? list<Hotel>(api.hotels.list({ source: 'resources', active: true }, { signal: c.signal })) : [],
                needSpots ? loadQuoteSpots(c.signal).catch(() => ({} as QuoteSpotLibrary)) : ({} as QuoteSpotLibrary),
            ]).then(([p, cs, t, h, l]) => {
                if (c.signal.aborted) return;
                setProducts(p); setCourses(cs); setTourist(t); setHotels(h); setLibrary(l); setReady(true);
            });
        }
        return () => c.abort();
    }, [productId, courseName, needSpots]);

    const product = useMemo(() => {
        if (one) {
            return { ...one, itineraryBlocks: one.itineraryBlocks ?? one.itinerary_blocks ?? [], itineraryImages: one.itineraryImages ?? one.itinerary_images ?? [], representativeSpots: Array.isArray(one.representativeSpots) ? one.representativeSpots : [] } as unknown as TourProduct;
        }
        const course = courseName ? courses[courseName] : null;
        if (!course || !ready) return null;
        // 관리자 ‘코스에서 불러오기’와 같은 함수로 만든다
        return { id: 'course', name: courseName, itineraryBlocks: planToBlocks(planCourse(course, tourist, hotels), { packageType: 'full' }), representativeSpots: courseRepresentativeSpots(course.highlights, library) ?? [] } as unknown as TourProduct;
    }, [one, courseName, courses, ready, tourist, hotels, library]);

    if (!ready) return <main style={{ padding: 24 }}>불러오는 중</main>;
    if (params.get('audit')) {
        const all = [
            ...products.map(p => ({ name: `P ${p.name} ${p.packageType ?? ''}`, blocks: (p.itineraryBlocks ?? p.itinerary_blocks ?? []) as ItineraryBlock[], spots: (p.representativeSpots ?? []) as RepresentativeSpotSnapshot[] })),
            ...Object.entries(courses).filter(([, c]) => c.days?.length).map(([name, c]) => ({ name: `C ${name}`, blocks: planToBlocks(planCourse(c, tourist, hotels), { packageType: 'full' }) as unknown as ItineraryBlock[], spots: courseRepresentativeSpots(c.highlights, library) ?? [] })),
        ];
        return <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11 }}>{all.map(t => {
            const groups: DayGroup[] = [];
            for (const b of t.blocks) { if (b.type === 'dayInfo') groups.push({ dayInfo: b.content as DayInfoContent, events: [] }); else groups[groups.length - 1]?.events.push(b); }
            return `${t.name}\n` + buildDayViews(groups, { spots: t.spots, winter: isWinterTour(t.name) }).map((v, i) => {
                const miss = [v.photos.length < 3 && `사진${v.photos.length}`, !v.placeEn && '영문X', !v.main && '장면X', !v.cards.length && '카드X', !v.night && '밤X', !v.tip && 'TIPX', !v.subtitle && '부제X', !v.intro && '소개X', !v.move && '이동X', !v.lines.length && '일정X', !groups[i].dayInfo.accommodation && '숙소X'].filter(Boolean).join(' ');
                return ` ${i + 1} ${groups[i].dayInfo.title} [${v.place}] ${miss}${v.main ? ` | 장면:${v.main.title}` : ''}`;
            }).join('\n');
        }).join('\n')}</pre>;
    }
    if (product && params.get('wall')) return <Wall product={product} />;
    if (product && cols > 0) return <DaySheet product={product} day={day} cols={cols} />;
    if (product) {
        return (
            <main style={{ maxWidth: 860, margin: '0 auto', background: '#fff' }}>
                <div style={{ padding: '20px 20px 4px' }}>
                    <Link to="/itinerary-review" style={{ fontSize: 14, color: '#067661' }}>목록으로</Link>
                    <h1 style={{ margin: '8px 0 0', fontSize: 20, fontWeight: 800 }}>{product.name}</h1>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: '#6a6f6d' }}>{courseName ? '저장된 코스를 불러와 만든 일정표' : '상품에 등록된 일정표'}</p>
                </div>
                <DesignItinerary product={product} variant={window.innerWidth < 860 ? 'mobile' : 'desktop'} />
            </main>
        );
    }
    const row = { display: 'block', padding: '14px 0', borderBottom: '1px solid #eee', fontSize: 16, color: '#1f1f1f' } as const;
    return (
        <main style={{ maxWidth: 640, margin: '0 auto', padding: 20, background: '#fff' }}>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>새 디자인으로 본 기존 일정표</h1>
            <h2 style={{ marginTop: 24, fontSize: 17, fontWeight: 800 }}>상품에 등록된 일정표</h2>
            {products.map(p => <Link key={String(p.id)} to={`?p=${p.id}`} style={row}>{String(p.name)} <span style={{ color: '#6a6f6d', fontSize: 14 }}>{String(p.duration ?? '')} {p.packageType === 'value' ? '실속형' : p.packageType === 'full' ? '풀패키지' : ''}</span></Link>)}
            <h2 style={{ marginTop: 32, fontSize: 17, fontWeight: 800 }}>저장된 코스를 불러온 일정표</h2>
            {Object.entries(courses).filter(([, c]) => c.days?.length).map(([name, c]) => <Link key={name} to={`?c=${encodeURIComponent(name)}`} style={row}>{name} <span style={{ color: '#6a6f6d', fontSize: 14 }}>{c.nights}</span></Link>)}
        </main>
    );
}

/** 하루를 휴대폰 폭 칸 여러 개로 나눠 한 화면에 */
function DaySheet({ product, day, cols }: { product: TourProduct; day: number; cols: number }) {
    const ref = useRef<HTMLDivElement>(null);
    const [height, setHeight] = useState(0);
    useEffect(() => {
        const run = () => {
            ref.current?.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
            setHeight(ref.current?.querySelector<HTMLElement>('.dit-design')?.offsetHeight ?? 0);
        };
        const t = setInterval(run, 300);
        return () => clearInterval(t);
    }, []);
    return (
        <main ref={ref} data-mw-actionbar aria-label={`높이 ${height}`} style={{ display: 'flex', gap: 24, padding: 16, background: '#fff' }}>
            <style>{`.review-sheet [data-itinerary-day]{display:none}.review-sheet [data-itinerary-day]:nth-of-type(${day}){display:block}`}</style>
            {Array.from({ length: cols }, (_, i) => (
                <div key={i} className="review-sheet" aria-hidden="true" style={{ width: 430, height: COLUMN, overflow: 'hidden', flex: 'none' }}>
                    <div style={{ marginTop: -i * COLUMN }}><DesignItinerary product={product} variant="mobile" /></div>
                </div>
            ))}
        </main>
    );
}

/** 모든 일차를 절반 크기로 나란히 */
function Wall({ product }: { product: TourProduct }) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const t = setInterval(() => ref.current?.querySelectorAll('img').forEach(img => { img.loading = 'eager'; }), 300);
        return () => clearInterval(t);
    }, []);
    return (
        <main ref={ref} data-mw-actionbar style={{ background: '#fff', padding: 8 }}>
            <style>{`.review-wall>div{justify-content:flex-start!important}.review-wall>div>div{overflow:visible!important}.review-wall .dit-design{width:auto!important;display:flex;gap:24px;align-items:flex-start;overflow:visible!important}.review-wall [data-itinerary-day]{width:430px;flex:none}`}</style>
            <div className="review-wall" aria-hidden="true" style={{ zoom: 0.46 }}><DesignItinerary product={product} variant="mobile" /></div>
        </main>
    );
}
