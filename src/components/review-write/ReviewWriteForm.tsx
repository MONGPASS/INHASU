import { useRef, type ReactNode } from 'react';
import { SD } from '../site-seed/seed';
import { RIcon, StarShape} from '../reviews-seed/ReviewSeedParts';
import { REVIEW_ACCENT, REVIEW_MINT, REVIEW_MINT_BG, REVIEW_MINT_SOFT, REVIEW_MINT_TEXT, likeIconSrc, srOnly } from '../reviews-seed/reviewSeed';
import { RATING_LABELS, REVIEW_PHOTO_MAX, REVIEW_TEXT_MAX, REVIEW_TEXT_MIN, REVIEW_TITLE_MAX, type ReviewWriteState } from './useReviewWrite';

/** 디자인 ‘여행 후기 쓰기’ 입력 칸(PC·모바일 공용, compact는 휴대폰 크기). */

/** 좋았던 점 칸의 두 줄 이름(그림은 likeIconSrc). 관리자가 더한 항목은 원래 이름. */
const GOODS: Record<string, string> = {
    food: '음식이\n맛있어요',
    price: '가격이\n합리적이에요',
    schedule: '일정이\n알차요',
    stay: '객실이\n깨끗해요',
    guide: '가이드가\n친절해요',
    view: '풍경이\n멋져요',
};

function Section({ title, sub, aside, first, children }: { title: string; sub?: string; aside?: ReactNode; first?: boolean; children: ReactNode }) {
    return (
        <section style={{ marginTop: first ? 0 : 40 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: SD.gray900 }}>{title}</h2>
                    {sub && <p style={{ margin: '4px 0 0', fontSize: 13, color: SD.gray600 }}>{sub}</p>}
                </div>
                {aside}
            </div>
            {children}
        </section>
    );
}

const check = (size: number, stroke = 2.6) => <RIcon name="checkMark" size={size} stroke={stroke} />;

export function ReviewWriteForm({ w, compact }: { w: ReviewWriteState; compact?: boolean }) {
    const fileRef = useRef<HTMLInputElement>(null);
    const chip = (on: boolean) => ({ background: on ? REVIEW_MINT_SOFT : SD.white, color: on ? REVIEW_MINT_TEXT : SD.gray800, border: `1px solid ${on ? REVIEW_MINT : SD.gray300}` });
    const input = { width: '100%', boxSizing: 'border-box' as const, border: `1px solid ${SD.gray300}`, fontFamily: 'inherit', fontSize: 15, color: SD.gray900, outline: 'none' };

    return (
        <form onSubmit={(e) => e.preventDefault()} style={compact ? undefined : { flex: '1 1 560px', minWidth: 0, maxWidth: 720 }}>
            <Section title="참가하신 투어" first>
                <div role="tablist" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', padding: 4, borderRadius: 12, background: SD.gray100, marginBottom: 12 }}>
                    {([['reserved', `예약에서 선택 (${w.bookings.length}건)`], ['pick', '투어 직접 선택']] as const).map(([key, label]) => {
                        const on = w.source === key;
                        return (
                            <button key={key} type="button" role="tab" aria-selected={on} onClick={() => w.setSource(key)} style={{ height: 40, border: 'none', borderRadius: 9, background: on ? SD.white : 'transparent', color: on ? SD.gray900 : SD.gray600, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, boxShadow: on ? '0 1px 4px rgba(0,0,0,0.1)' : 'none', cursor: 'pointer' }}>
                                {label}
                            </button>
                        );
                    })}
                </div>
                {w.source === 'reserved' ? (
                    w.bookings.length === 0 ? (
                        <p style={{ margin: 0, padding: '18px 16px', borderRadius: 16, background: SD.gray50, fontSize: 14, color: SD.gray600 }}>
                            {w.loaded ? '후기를 쓸 수 있는 다녀온 예약이 아직 없어요. ‘투어 직접 선택’에서 골라 주세요.' : '예약을 불러오고 있어요…'}
                        </p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {w.bookings.map((b, i) => {
                                const on = b.id === w.reservationId;
                                return (
                                    <button key={b.id} type="button" aria-pressed={on} onClick={() => w.setReservationId(b.id)} style={{ width: '100%', padding: 14, borderRadius: 16, border: `1.5px solid ${on ? REVIEW_MINT : SD.gray200}`, background: on ? REVIEW_MINT_BG : SD.white, fontFamily: 'inherit', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer' }}>
                                        <span style={{ flex: 'none', width: 64, height: 64, borderRadius: 12, overflow: 'hidden', background: SD.gray100 }}>
                                            {b.image && <img src={b.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                                        </span>
                                        <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                                            <span style={{ fontSize: 12, fontWeight: 700, color: REVIEW_ACCENT }}>{w.bookings.length > 1 ? `예약 ${i + 1}/${w.bookings.length}` : '예약 1건'}</span>
                                            <strong style={{ fontSize: 16, color: SD.gray900 }}>{b.name}</strong>
                                            {b.dates && <span style={{ fontSize: 13, color: SD.gray600, fontVariantNumeric: 'tabular-nums' }}>{b.dates}</span>}
                                        </span>
                                        {on && (
                                            <span aria-hidden="true" style={{ flex: 'none', width: 24, height: 24, borderRadius: 9999, background: REVIEW_MINT, color: SD.white, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{check(14)}</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )
                ) : (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span style={{ fontSize: 13, color: SD.gray600 }}>다녀온 투어를 골라 주세요</span>
                        <select value={w.productId} onChange={(e) => w.setProductId(e.target.value)} style={{ height: 48, padding: '0 12px', borderRadius: 12, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 15, color: SD.gray900 }}>
                            <option value="">투어를 골라 주세요</option>
                            {w.tours.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                        </select>
                    </label>
                )}
            </Section>

            <Section title="이번 여행은 어떠셨나요?" sub="별점을 눌러 주세요.">
                <div style={{ padding: '24px 16px', borderRadius: 20, background: SD.gray50, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <div role="radiogroup" aria-label="별점" style={{ display: 'flex', gap: 6 }}>
                        {[1, 2, 3, 4, 5].map((n) => (
                            <button key={n} type="button" role="radio" aria-checked={n === w.rating} aria-label={`${n}점`} onClick={() => w.setRating(n)} style={{ width: compact ? 44 : 48, height: compact ? 44 : 48, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <StarShape size={compact ? 40 : 44} fill={n <= w.rating ? REVIEW_MINT : SD.white} stroke={n <= w.rating ? REVIEW_MINT : SD.gray300} />
                            </button>
                        ))}
                    </div>
                    <strong style={{ fontSize: 16, color: w.rating ? REVIEW_MINT_TEXT : SD.gray500 }}>{RATING_LABELS[w.rating]}</strong>
                </div>
            </Section>

            <Section title="누구와 함께한 여행이었나요?" sub="하나만 골라 주세요. 고르지 않아도 돼요.">
                <div role="group" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {w.options.companions.map((o) => {
                        const on = w.companion === o.id;
                        return (
                            <button key={o.id} type="button" aria-pressed={on} onClick={() => w.toggleCompanion(o.id)} style={{ height: 40, padding: '0 14px', borderRadius: 9999, ...chip(on), fontFamily: 'inherit', fontSize: 14, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                                {on && check(14)}
                                {o.label}
                            </button>
                        );
                    })}
                </div>
            </Section>

            <Section title="어떤 점이 좋았나요?" sub="여러 개 고를 수 있어요. 고르지 않아도 돼요.">
                <div role="group" style={{ display: 'grid', gridTemplateColumns: compact ? 'repeat(3, 1fr)' : 'repeat(6, 1fr)', gap: compact ? 8 : 10 }}>
                    {w.options.points.map((o) => {
                        const on = w.liked.includes(o.id);
                        const g = GOODS[o.id];
                        return (
                            <button key={o.id} type="button" aria-pressed={on} aria-label={o.label} onClick={() => w.toggleLiked(o.id)} style={{ position: 'relative', minHeight: compact ? 96 : 112, padding: compact ? '14px 6px 12px' : '16px 6px 14px', borderRadius: 16, border: `1.5px solid ${on ? REVIEW_MINT : SD.gray200}`, background: on ? REVIEW_MINT_BG : SD.white, color: on ? REVIEW_MINT_TEXT : SD.gray800, fontFamily: 'inherit', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}>
                                <img src={likeIconSrc(o.id)} alt="" width={compact ? 40 : 44} height={compact ? 40 : 44} style={{ display: 'block' }} />
                                <span style={{ fontSize: 13, lineHeight: 1.35, fontWeight: 700, textAlign: 'center', wordBreak: 'keep-all', whiteSpace: 'pre-line' }}>{g || o.label}</span>
                                {on && (
                                    <span aria-hidden="true" style={{ position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 9999, background: REVIEW_MINT, color: SD.white, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{check(11, 3)}</span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </Section>

            <Section title="사진" aside={<span style={{ fontSize: 13, color: SD.gray500, fontVariantNumeric: 'tabular-nums' }}><strong style={{ color: REVIEW_ACCENT }}>{w.images.length}</strong>/{REVIEW_PHOTO_MAX}</span>}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {w.images.length < REVIEW_PHOTO_MAX && (
                        <button type="button" onClick={() => fileRef.current?.click()} disabled={w.uploading} style={{ width: 96, height: 96, borderRadius: 14, border: `1.5px dashed ${SD.gray300}`, background: SD.white, color: SD.gray600, fontFamily: 'inherit', fontSize: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, cursor: w.uploading ? 'wait' : 'pointer' }}>
                            <RIcon name="cameraPlus" size={24} stroke={1.7} />
                            {w.uploading ? '올리는 중…' : '사진 추가'}
                        </button>
                    )}
                    <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { void w.addPhotos(e.target.files); e.target.value = ''; }} />
                    {w.images.map((src, i) => (
                        <span key={src + i} style={{ position: 'relative', width: 96, height: 96, borderRadius: 14, overflow: 'hidden' }}>
                            <img src={src} alt="올린 사진" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                            <button type="button" aria-label="사진 빼기" onClick={() => w.removePhoto(i)} style={{ position: 'absolute', top: 4, right: 4, width: 28, height: 28, padding: 0, border: 'none', borderRadius: 9999, background: 'rgba(15,17,20,0.7)', color: SD.white, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                                <RIcon name="crossMark" size={12} stroke={2.6} />
                            </button>
                        </span>
                    ))}
                </div>
                <p style={{ margin: '10px 0 0', fontSize: 12, color: SD.gray500 }}>사진은 최대 10장, 한 장에 20MB까지 올릴 수 있어요.</p>
                {w.photoMessage && <p role="alert" style={{ margin: '6px 0 0', fontSize: 12, color: SD.red }}>{w.photoMessage}</p>}
            </Section>

            <Section title="상세 후기">
                <input type="text" value={w.title} onChange={(e) => w.setTitle(e.target.value)} aria-label="후기 제목" placeholder="한 줄 제목 (선택)" maxLength={REVIEW_TITLE_MAX} style={{ ...input, height: 50, padding: '0 16px', borderRadius: 14, marginBottom: 10 }} />
                <textarea rows={compact ? 7 : 8} value={w.content} onChange={(e) => w.setContent(e.target.value)} aria-label="상세 후기" maxLength={REVIEW_TEXT_MAX} placeholder="몽골에서의 소중한 추억을 들려주세요. 날씨, 가이드, 숙소, 음식 등 무엇이든 좋아요." style={{ ...input, padding: '14px 16px', borderRadius: 14, lineHeight: 1.7, resize: 'vertical', display: 'block' }} />
                <p style={{ margin: '8px 0 0', display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: w.longEnough ? REVIEW_ACCENT : SD.gray500 }}>{w.longEnough ? '좋아요! 충분히 적어 주셨어요.' : `${REVIEW_TEXT_MIN}자 이상 적어 주세요 (${w.textLength}/${REVIEW_TEXT_MIN})`}</span>
                    <span style={{ color: SD.gray500, fontVariantNumeric: 'tabular-nums' }}>{w.content.length} / {REVIEW_TEXT_MAX}</span>
                </p>
            </Section>
        </form>
    );
}

export function Checklist({ w }: { w: ReviewWriteState }) {
    return (
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {w.checklist.map((k) => (
                <li key={k.label} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: k.done ? SD.gray900 : SD.gray500 }}>
                    <span aria-hidden="true" style={{ flex: 'none', width: 22, height: 22, borderRadius: 9999, background: k.done ? REVIEW_MINT : SD.gray300, color: SD.white, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{check(14)}</span>
                    {k.label}
                    <span style={srOnly}>{k.done ? '완료' : '아직'}</span>
                </li>
            ))}
        </ul>
    );
}

export function SubmitButton({ w }: { w: ReviewWriteState }) {
    const on = w.ready || w.done;
    return (
        <>
            <button type="button" onClick={() => void w.submit()} aria-disabled={!on} aria-busy={w.submitting || undefined} style={{ width: '100%', height: 54, border: 'none', borderRadius: 14, background: on ? REVIEW_MINT : SD.gray200, color: on ? SD.white : SD.gray500, fontFamily: 'inherit', fontSize: 16, fontWeight: 700, cursor: 'pointer' }}>
                {w.done ? '등록 완료' : w.submitting ? '등록하는 중…' : '작성 완료'}
            </button>
            {w.done && <p role="status" style={{ margin: '10px 0 0', textAlign: 'center', fontSize: 14, fontWeight: 700, color: REVIEW_ACCENT }}>후기가 등록됐어요. 소중한 이야기 고마워요!</p>}
            {!w.done && w.message && <p role="alert" style={{ margin: '10px 0 0', textAlign: 'center', fontSize: 13, color: SD.red }}>{w.message}</p>}
        </>
    );
}
