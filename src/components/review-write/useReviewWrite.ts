import { optionName } from '../../utils/tourName';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import DOMPurify from 'dompurify';
import { api } from '../../lib/api';
import { uploadImage } from '../../utils/upload';
import { useReviewOptions } from '../../hooks/useReviewOptions';
import { formatDotDate, parseJsonArray } from '../reviews-desktop/reviewsData';
import { isUsableImage } from '../desktop-primitives/mwTokens';

/**
 * 후기 작성(디자인 ‘여행 후기 쓰기’ PC·모바일) 자료와 동작.
 * 예약에서 고르면 예약 후기(`createForReservation`, 서버가 다녀온 예약인지 확인), 직접 고르면 일반 후기.
 * 입력은 세션 저장소에 초안으로 남겨 로그인을 거쳐 돌아와도 이어 쓴다.
 */
export const REVIEW_TEXT_MIN = 20;
export const REVIEW_TEXT_MAX = 2000;
export const REVIEW_TITLE_MAX = 40;
export const REVIEW_PHOTO_MAX = 10;
const PHOTO_BYTES_MAX = 20 * 1024 * 1024;
export const RATING_LABELS = ['별점을 골라 주세요', '별로였어요', '아쉬웠어요', '보통이었어요', '좋았어요', '최고였어요!'];

const DRAFT_KEY = 'review-write-draft';

export type TourSource = 'reserved' | 'pick';

interface Draft {
    source: TourSource;
    reservationId: string;
    productId: string;
    rating: number;
    companion: string;
    liked: string[];
    images: string[];
    title: string;
    content: string;
}

function loadDraft(): Partial<Draft> {
    try {
        const parsed = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

export interface BookingOption {
    id: string;
    productId: string;
    name: string;
    dates: string;
    image: string;
}

export interface TourOption {
    id: string;
    name: string;
    /** 고르는 목록에 보이는 이름 — 같은 이름을 구분하는 기간·상품 구분까지 */
    label: string;
    image: string;
}

interface ReservationRow {
    id: string;
    userId?: string; user_id?: string;
    customerEmail?: string; customer_email?: string; email?: string;
    productId?: string; product_id?: string;
    productName?: string; product_name?: string;
    startDate?: string; start_date?: string;
    endDate?: string; end_date?: string;
    status?: string;
}

/** ‘2026.11.13 – 11.19’ (해가 바뀌면 끝도 해를 붙인다). */
export function tripDates(start: string, end: string) {
    const a = formatDotDate(start);
    const b = formatDotDate(end);
    if (!a) return '';
    if (!b || a === b) return a;
    return `${a} – ${a.slice(0, 4) === b.slice(0, 4) ? b.slice(5) : b}`;
}

export function useReviewWrite() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [params] = useSearchParams();
    const invited = params.get('reservationId') || '';
    const draft = useRef(loadDraft()).current;
    const options = useReviewOptions();

    const [source, setSource] = useState<TourSource>(draft.source === 'pick' ? 'pick' : 'reserved');
    const [reservationId, setReservationId] = useState(invited || draft.reservationId || '');
    const [productId, setProductId] = useState(draft.productId || '');
    const [rating, setRating] = useState(Number(draft.rating) || 0);
    const [companion, setCompanion] = useState(typeof draft.companion === 'string' ? draft.companion : '');
    const [liked, setLiked] = useState<string[]>(Array.isArray(draft.liked) ? draft.liked : []);
    const [images, setImages] = useState<string[]>(Array.isArray(draft.images) ? draft.images.filter((x) => typeof x === 'string') : []);
    const [title, setTitle] = useState(typeof draft.title === 'string' ? draft.title : '');
    const [content, setContent] = useState(typeof draft.content === 'string' ? draft.content : '');
    const [bookings, setBookings] = useState<BookingOption[]>([]);
    const [tours, setTours] = useState<TourOption[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);
    const [message, setMessage] = useState('');
    const [photoMessage, setPhotoMessage] = useState('');

    useEffect(() => {
        if (done) return;
        try {
            sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ source, reservationId, productId, rating, companion, liked, images, title, content } satisfies Draft));
        } catch {
            /* 저장소를 못 쓰면 초안 없이 */
        }
    }, [done, source, reservationId, productId, rating, companion, liked, images, title, content]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [me, rawProducts, rawReservations] = await Promise.all([
                    api.auth.me(),
                    api.products.list().catch(() => []),
                    api.reservations.list().catch(() => []),
                ]);
                if (cancelled) return;
                const products: TourOption[] = (Array.isArray(rawProducts) ? (rawProducts as Record<string, unknown>[]) : [])
                    .filter((p) => !p.status || p.status === 'active')
                    .map((p) => ({
                        id: String(p.id),
                        name: String(p.name || '').trim(),
                        label: optionName({ name: String(p.name || '').trim(), duration: String(p.duration || ''), packageType: String(p.packageType ?? p.package_type ?? '') }),
                        image: String(p.thumbnail || '') || parseJsonArray<string>(p.mainImages ?? p.main_images).filter(isUsableImage)[0] || '',
                    }))
                    .filter((p) => p.name);
                const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
                const rows = Array.isArray(rawReservations) ? (rawReservations as ReservationRow[]) : [];
                const mine = me
                    ? rows.filter((r) => {
                          const end = String(r.endDate || r.end_date || '').slice(0, 10);
                          const owner = (r.userId || r.user_id) === me.id || (!!me.email && String(r.customerEmail || r.customer_email || r.email || '').toLowerCase() === me.email.toLowerCase());
                          const status = r.status || '';
                          return owner && ['confirmed', 'paid', 'completed'].includes(status) && (status === 'completed' || (!!end && end < today));
                      })
                    : [];
                mine.sort((a, b) => String(b.startDate || b.start_date || '').localeCompare(String(a.startDate || a.start_date || '')));
                const booked: BookingOption[] = mine.map((r) => {
                    const pid = r.productId || r.product_id || '';
                    return {
                        id: r.id,
                        productId: pid,
                        name: r.productName || r.product_name || '몽골 투어',
                        dates: tripDates(r.startDate || r.start_date || '', r.endDate || r.end_date || ''),
                        image: products.find((p) => p.id === pid)?.image || '',
                    };
                });
                setTours(products);
                setBookings(booked);
                if (booked.length === 0) setSource('pick');
                else {
                    setReservationId((cur) => (booked.some((b) => b.id === cur) ? cur : booked[0].id));
                    if (invited && booked.some((b) => b.id === invited)) setSource('reserved');
                }
            } catch (e) {
                console.error('Failed to load review form data:', e);
            } finally {
                if (!cancelled) setLoaded(true);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [invited]);

    const booking = bookings.find((b) => b.id === reservationId);
    const tour = tours.find((t) => t.id === productId);
    const selected = source === 'reserved' ? (booking ? { name: booking.name, image: booking.image, dates: booking.dates } : null) : tour ? { name: tour.name, image: tour.image, dates: '' } : null;

    const textLength = content.trim().length;
    const hasRating = rating > 0;
    const longEnough = textLength >= REVIEW_TEXT_MIN;
    const ready = hasRating && longEnough && !!selected && !uploading && !submitting;

    const toggleLiked = (id: string) => setLiked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
    const toggleCompanion = (id: string) => setCompanion((cur) => (cur === id ? '' : id));

    const addPhotos = async (files: FileList | null) => {
        if (!files || uploading) return;
        const room = REVIEW_PHOTO_MAX - images.length;
        const list = Array.from(files);
        const tooBig = list.filter((f) => f.size > PHOTO_BYTES_MAX);
        const usable = list.filter((f) => f.size <= PHOTO_BYTES_MAX).slice(0, Math.max(0, room));
        setPhotoMessage(tooBig.length ? '20MB가 넘는 사진은 빼고 올렸어요.' : list.length > room ? `사진은 ${REVIEW_PHOTO_MAX}장까지 올릴 수 있어요.` : '');
        if (!usable.length) return;
        setUploading(true);
        try {
            const urls = await Promise.all(usable.map((f) => uploadImage(f, 'reviews')));
            setImages((cur) => [...cur, ...urls].slice(0, REVIEW_PHOTO_MAX));
        } catch (e) {
            console.error('Review photo upload failed:', e);
            setPhotoMessage('사진을 올리지 못했어요. 잠시 뒤 다시 해 주세요.');
        } finally {
            setUploading(false);
        }
    };
    const removePhoto = (index: number) => setImages((cur) => cur.filter((_, i) => i !== index));

    const submit = async () => {
        if (done) {
            navigate('/reviews');
            return;
        }
        if (!selected) {
            setMessage('참가하신 투어를 골라 주세요.');
            return;
        }
        if (!ready) return;
        const text = DOMPurify.sanitize(content, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).trim();
        if (text.length < REVIEW_TEXT_MIN || text.length > REVIEW_TEXT_MAX) {
            setMessage(`후기는 ${REVIEW_TEXT_MIN}자 이상 ${REVIEW_TEXT_MAX}자 이내로 적어 주세요.`);
            return;
        }
        setSubmitting(true);
        setMessage('');
        try {
            const me = await api.auth.me();
            if (!me) {
                navigate('/login', { state: { from: '/reviews/write' } });
                return;
            }
            const name = selected.name;
            const cleanTitle = DOMPurify.sanitize(title, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).replace(/\s+/g, ' ').trim().slice(0, REVIEW_TITLE_MAX);
            const data = {
                product_id: source === 'reserved' ? booking?.productId || '' : tour?.id || '',
                product_name: name,
                rating,
                title: cleanTitle || `${name} 후기`,
                content: text,
                images,
                companion: options.companions.some((o) => o.id === companion) ? companion : '',
                liked_points: liked.filter((id) => options.points.some((o) => o.id === id)),
            };
            if (source === 'reserved' && booking) await api.reviews.createForReservation(booking.id, data);
            else await api.reviews.create(data);
            try {
                sessionStorage.removeItem(DRAFT_KEY);
            } catch {
                /* 무시 */
            }
            queryClient.invalidateQueries({ queryKey: ['userReviews'] });
            setDone(true);
        } catch (e) {
            console.error('Failed to save review:', e);
            setMessage(`후기를 등록하지 못했어요. ${e instanceof Error && e.message ? e.message : '잠시 뒤 다시 해 주세요.'}`);
        } finally {
            setSubmitting(false);
        }
    };

    const checklist = useMemo(
        () => [
            { label: '별점 선택', done: hasRating },
            { label: `후기 ${REVIEW_TEXT_MIN}자 이상`, done: longEnough },
            { label: '사진 추가 (선택)', done: images.length > 0 },
        ],
        [hasRating, longEnough, images.length],
    );

    return {
        loaded, options,
        source, setSource, bookings, booking, reservationId, setReservationId, tours, productId, setProductId, selected,
        rating, setRating, companion, toggleCompanion, liked, toggleLiked,
        images, addPhotos, removePhoto, uploading, photoMessage,
        title, setTitle, content, setContent, textLength, longEnough,
        checklist, ready, submitting, done, message, submit,
    };
}

export type ReviewWriteState = ReturnType<typeof useReviewWrite>;
