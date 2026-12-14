import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { SD, SD_CONTAINER, SIcon } from '../site-seed/seed';
import { MPhoto } from '../mobile/mobileUi';
import { lockBodyScroll } from '../../utils/bodyScrollLock';
import { useGuideMedia } from '../../hooks/useGuideMedia';
import { LODGE_GRADE_GROUPS, type LodgeGradeGroup } from '../../utils/lodgeZones';
import { shortLink, shortThumb, videoThumb } from './guideMedia';
import { chipStyle } from './guideShared';
import { PlayBadge } from './GuideParts';
import { amenityList, facilityItems, gradeLabel, typeLabel, lodgeZoneGroups, previewLodges, type PreviewLodge } from './lodgingPreview';

const ALL = '전체';
const COVER: CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
const SHORT_KIND = '숙소 인증';

async function readData(key: string) {
    const res = await fetch(`/api/data/${key}`);
    if (!res.ok) throw new Error(`${key} ${res.status}`);
    return (await res.json())?.data ?? null;
}

/** 등록 숙소(관리자 ‘가이드·숙소·차량 → 등록 정보’) — 공개 응답만 읽는다 */
function useLodgingPreview() {
    const query = useQuery({
        queryKey: ['lodgingPreview'],
        staleTime: 1000 * 60 * 5,
        retry: 1,
        queryFn: async () => {
            const [lodges, cats] = await Promise.all([readData('lodges'), readData('lodge_cats').catch(() => null)]);
            return previewLodges(lodges, cats);
        },
    });
    return { lodges: query.data || [], loading: query.isLoading, failed: query.isError, retry: () => query.refetch() };
}

const shortFallback = (id: string) => (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.dataset.fallback) { img.dataset.fallback = '1'; img.src = videoThumb(id); }
};

function Photo({ src, alt, mobile, sizes }: { src?: string; alt: string; mobile: boolean; sizes?: string }) {
    if (!src) {
        return (
            <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: SD.gray100, color: SD.gray400 }}>
                <SIcon name="bedStay" size={36} stroke={1.5} />
            </span>
        );
    }
    return mobile
        ? <MPhoto src={src} alt={alt} sizes={sizes} />
        : <img src={src} alt={alt} loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, ...COVER }} />;
}

/**
 * 여행 숙소 미리보기(여행 가이드 둘째 탭, 2026-12-14 오너 요청). 구 홈페이지(mongoliasky.co.kr)의 ‘은하수 숙소’처럼
 * 숙소 카드(사진 · 이름 · 숙소 종류)를 지역별로 보여 주고, 누르면 등급·게르(객실) 비치품·부대시설·소개·사진을 연다.
 * 아래는 ‘숙소 인증’ 쇼츠(관리자 ‘여행 가이드 관리’).
 */
export function LodgingPreview({ mobile = false }: { mobile?: boolean }) {
    const navigate = useNavigate();
    const { lodges, loading, failed, retry } = useLodgingPreview();
    const { shorts } = useGuideMedia();
    const lodgeShorts = shorts[SHORT_KIND] || [];
    const zones = useMemo(() => lodgeZoneGroups(lodges), [lodges]);
    const [zone, setZone] = useState(ALL);
    const [region, setRegion] = useState(ALL);
    const [grade, setGrade] = useState<LodgeGradeGroup | typeof ALL>(ALL);
    const [open, setOpen] = useState<PreviewLodge | null>(null);

    const zoneInfo = zones.find((z) => z.title === zone);
    const gradeChips = LODGE_GRADE_GROUPS.filter((g) => lodges.some((l) => l.types.includes(g.value)));
    const shown = lodges.filter((l) => (zone === ALL || l.zone === zone)
        && (region === ALL || (l.region || '지역 미정') === region)
        && (grade === ALL || l.types.includes(grade)));
    const sections = zone === ALL
        ? zones.map((z) => ({ title: z.title, items: shown.filter((l) => l.zone === z.title) })).filter((s) => s.items.length)
        : [{ title: '', items: shown }];
    const pickZone = (z: string) => { setZone(z); setRegion(ALL); };

    const pad = mobile ? '0 16px' : undefined;
    const wrap: CSSProperties = mobile ? { padding: pad } : SD_CONTAINER;
    const chipRow: CSSProperties = mobile
        ? { display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', margin: '0 -16px', padding: '0 16px' }
        : { display: 'flex', gap: 8, flexWrap: 'wrap' };
    const chipH = mobile ? 36 : 40;

    const card = (l: PreviewLodge) => (
        <li key={`${l.region}-${l.name}`}>
            <button type="button" onClick={() => setOpen(l)} aria-label={`${l.name} 자세히 보기`}
                style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: mobile ? 8 : 12, padding: 0, border: 'none', background: 'none', textAlign: 'left', fontFamily: 'inherit', color: SD.gray900, cursor: 'pointer' }}>
                <span style={{ position: 'relative', display: 'block', width: '100%', aspectRatio: '4 / 3', borderRadius: mobile ? 12 : 16, overflow: 'hidden', background: SD.gray100 }}>
                    <Photo src={l.photos[0]} alt="" mobile={mobile} sizes="(max-width: 480px) 50vw, 280px" />
                    {l.types.length > 1 && (
                        <span style={{ position: 'absolute', left: 8, top: 8, height: 24, padding: '0 8px', borderRadius: 9999, background: SD.white, color: SD.mint700, fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>
                            {l.types.length}가지 객실
                        </span>
                    )}
                    {l.photos.length > 1 && (
                        <span style={{ position: 'absolute', right: 8, bottom: 8, height: 22, padding: '0 8px', borderRadius: 9999, background: 'rgba(15,17,20,0.6)', color: SD.white, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>
                            사진 {l.photos.length}
                        </span>
                    )}
                </span>
                <span style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '0 2px' }}>
                    <span style={{ fontSize: mobile ? 15 : 17, lineHeight: 1.4, fontWeight: 700, wordBreak: 'keep-all', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{l.name}</span>
                    <span style={{ fontSize: 13, color: SD.gray600 }}>{gradeLabel(l)}{l.region ? ` · ${l.region}` : ''}</span>
                </span>
            </button>
        </li>
    );

    return (
        <div style={{ background: SD.white, color: SD.gray900, paddingBottom: mobile ? 64 : 104 }}>
            {/* 머리 */}
            <section aria-labelledby="lp-title" style={{ ...wrap, paddingTop: mobile ? 28 : 56 }}>
                <p style={{ margin: 0, fontSize: mobile ? 13 : 14, fontWeight: 700, color: SD.mint700 }}>여행 숙소 미리보기</p>
                <h1 id="lp-title" style={{ margin: '8px 0 0', fontSize: mobile ? 24 : 34, lineHeight: 1.35, fontWeight: 700, letterSpacing: '-0.5px', wordBreak: 'keep-all' }}>
                    몽골에서 머무를 숙소를<br />미리 둘러보세요
                </h1>
                <p style={{ margin: '10px 0 0', fontSize: mobile ? 14 : 16, lineHeight: 1.6, color: SD.gray600, wordBreak: 'keep-all' }}>
                    몽골리아 은하수 여행에서 묵는 호텔과 게르 캠프{lodges.length ? ` ${lodges.length}곳` : ''}을 지역별로 모았어요. 숙소를 누르면 사진과 시설을 볼 수 있어요.
                </p>
            </section>

            {/* 지역 · 숙소 종류 */}
            <section aria-label="숙소 고르기" style={{ ...wrap, paddingTop: mobile ? 24 : 40 }}>
                <div role="tablist" aria-label="지역" style={chipRow}>
                    {[{ title: ALL, count: lodges.length }, ...zones].map((z) => (
                        <button key={z.title} type="button" role="tab" aria-selected={zone === z.title} onClick={() => pickZone(z.title)} style={chipStyle(zone === z.title, chipH)}>
                            {z.title}<span style={{ marginLeft: 4, fontWeight: 500, opacity: 0.7 }}>{z.count}</span>
                        </button>
                    ))}
                </div>
                {zoneInfo && zoneInfo.regions.length > 1 && (
                    <div aria-label="세부 지역" style={{ ...chipRow, marginTop: 12 }}>
                        {[{ name: ALL, count: zoneInfo.count }, ...zoneInfo.regions].map((r) => {
                            const on = region === r.name;
                            return (
                                <button key={r.name} type="button" aria-pressed={on} onClick={() => setRegion(r.name)}
                                    style={{ flex: 'none', height: 32, padding: '0 12px', borderRadius: 9999, border: `1px solid ${on ? SD.gray900 : SD.gray300}`, background: SD.white,
                                        color: on ? SD.gray900 : SD.gray700, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                                    {r.name}<span style={{ marginLeft: 4, fontWeight: 500, color: SD.gray500 }}>{r.count}</span>
                                </button>
                            );
                        })}
                    </div>
                )}
                {gradeChips.length > 1 && (
                    <div aria-label="숙소 종류" style={{ display: 'flex', gap: mobile ? 14 : 20, marginTop: 16, flexWrap: 'wrap' }}>
                        {[{ value: ALL, label: '모든 숙소' }, ...gradeChips].map((g) => {
                            const on = grade === g.value;
                            return (
                                <button key={g.value} type="button" aria-pressed={on} onClick={() => setGrade(g.value as LodgeGradeGroup | typeof ALL)}
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: 0, border: 'none', background: 'none', fontFamily: 'inherit', fontSize: 14,
                                        fontWeight: on ? 700 : 500, color: on ? SD.gray900 : SD.gray600, cursor: 'pointer' }}>
                                    <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: 9999, boxSizing: 'border-box', border: on ? `5px solid ${SD.gray900}` : `1.5px solid ${SD.gray400}` }} />
                                    {g.value === '고급게르' ? '고급 게르' : g.value === '일반게르' ? '일반 게르' : g.label}
                                </button>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* 숙소 목록 */}
            <section aria-label="숙소 목록" style={{ ...wrap, paddingTop: mobile ? 8 : 16 }}>
                {loading ? (
                    <div aria-busy="true" style={{ marginTop: 24, height: 240, borderRadius: 16, background: SD.gray50 }} />
                ) : failed ? (
                    <div style={{ marginTop: 24, padding: '40px 16px', borderRadius: 16, background: SD.gray50, textAlign: 'center' }}>
                        <p style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700 }}>숙소 정보를 불러오지 못했어요</p>
                        <button type="button" onClick={retry} style={{ height: 44, padding: '0 18px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SD.gray900, cursor: 'pointer' }}>다시 불러오기</button>
                    </div>
                ) : !shown.length ? (
                    <div style={{ marginTop: 24, padding: '40px 16px', borderRadius: 16, background: SD.gray50, textAlign: 'center' }}>
                        <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{lodges.length ? '조건에 맞는 숙소가 없어요' : '숙소 정보를 준비하고 있어요'}</p>
                    </div>
                ) : sections.map((s) => (
                    <div key={s.title || 'list'} style={{ marginTop: mobile ? 28 : 40 }}>
                        {s.title && (
                            <h2 style={{ margin: '0 0 16px', fontSize: mobile ? 18 : 22, fontWeight: 700, display: 'flex', alignItems: 'baseline', gap: 6 }}>
                                {s.title}<span style={{ fontSize: 14, fontWeight: 500, color: SD.gray500 }}>{s.items.length}곳</span>
                            </h2>
                        )}
                        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: mobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fill, minmax(240px, 1fr))', gap: mobile ? '20px 12px' : '32px 20px' }}>
                            {s.items.map(card)}
                        </ul>
                    </div>
                ))}
            </section>

            {/* 짧게 보는 숙소 인증(쇼츠) */}
            {lodgeShorts.length > 0 && (
                <section aria-labelledby="lp-shorts" style={{ ...wrap, paddingTop: mobile ? 56 : 96 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: mobile ? 16 : 24 }}>
                        <div>
                            <h2 id="lp-shorts" style={{ margin: 0, fontSize: mobile ? 22 : 30, fontWeight: 700, letterSpacing: '-0.3px' }}>짧게 보는 숙소 인증</h2>
                            <p style={{ margin: '4px 0 0', fontSize: mobile ? 14 : 16, color: SD.gray600 }}>가이드가 직접 찍은 숙소 영상이에요.</p>
                        </div>
                        <a href="/travel-guide/videos" onClick={(e) => { e.preventDefault(); navigate('/travel-guide/videos'); }}
                            style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', gap: 2, minHeight: 44, fontSize: 14, fontWeight: 700, color: SD.gray900, textDecoration: 'none' }}>
                            영상 모두 보기<SIcon name="chevronRight" size={18} stroke={2} />
                        </a>
                    </div>
                    <div style={mobile
                        ? { display: 'flex', gap: 10, overflowX: 'auto', scrollbarWidth: 'none', margin: '0 -16px', padding: '0 16px' }
                        : { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '24px 16px' }}>
                        {lodgeShorts.map((v) => (
                            <a key={v.id} href={shortLink(v.id)} target="_blank" rel="noopener noreferrer"
                                style={{ flex: mobile ? '0 0 150px' : undefined, display: 'flex', flexDirection: 'column', gap: 10, textDecoration: 'none', color: SD.gray900 }}>
                                <span style={{ position: 'relative', display: 'block', aspectRatio: '9 / 16', borderRadius: mobile ? 14 : 16, overflow: 'hidden', background: SD.gray800 }}>
                                    <img src={shortThumb(v.id)} onError={shortFallback(v.id)} alt="" loading="lazy" style={COVER} />
                                    <PlayBadge size={mobile ? 40 : 48} />
                                </span>
                                <span style={{ fontSize: mobile ? 14 : 15, lineHeight: 1.45, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{v.title}</span>
                            </a>
                        ))}
                    </div>
                </section>
            )}

            {open && <LodgeDetail lodge={open} mobile={mobile} onClose={() => setOpen(null)} />}
        </div>
    );
}

/** 숙소 상세 창(PC 가운데 창 · 휴대폰 화면 전체). 구 홈페이지 숙소 글처럼 등급 · 시설 · 소개 · 사진 순서. */
function LodgeDetail({ lodge, mobile, onClose }: { lodge: PreviewLodge; mobile: boolean; onClose: () => void }) {
    const [photo, setPhoto] = useState(0);
    const closeRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        const release = lockBodyScroll();
        const before = document.activeElement as HTMLElement | null;
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => { release(); window.removeEventListener('keydown', onKey); before?.focus?.(); };
    }, [onClose]);

    const rows: { label: string; items: string[] }[] = [
        { label: lodge.types.length > 1 ? '숙소 종류' : '등급', items: lodge.types.map((t) => typeLabel(t, lodge.grade)) },
        { label: '지역', items: [lodge.region].filter(Boolean) },
        { label: '부대시설', items: facilityItems(lodge.sharedFacilities) },
        { label: '위치', items: [lodge.address].filter(Boolean) },
    ].filter((r) => r.items.length);
    const amenities = amenityList(lodge.roomAmenities);
    const amenityTitle = lodge.types.some((t) => t === '고급게르' || t === '일반게르') ? '게르에 비치된 것' : '객실에 비치된 것';
    const main = lodge.photos[Math.min(photo, lodge.photos.length - 1)];

    return createPortal(
        <div role="presentation" onClick={onClose}
            style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,17,20,0.55)', display: 'flex', alignItems: mobile ? 'stretch' : 'center', justifyContent: 'center', padding: mobile ? 0 : 24 }}>
            <div role="dialog" aria-modal="true" aria-labelledby="lp-detail-title" onClick={(e) => e.stopPropagation()}
                style={{ position: 'relative', width: '100%', maxWidth: mobile ? undefined : 760, maxHeight: mobile ? undefined : 'calc(100vh - 48px)', overflowY: 'auto',
                    background: SD.white, borderRadius: mobile ? 0 : 20, color: SD.gray900, fontFamily: 'inherit' }}>
                <div style={{ position: 'sticky', top: 0, zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, height: 56, padding: '0 8px 0 20px',
                    background: SD.white, borderBottom: `1px solid ${SD.gray200}` }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: SD.gray600 }}>숙소 미리보기</span>
                    <button ref={closeRef} type="button" onClick={onClose} aria-label="닫기"
                        style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'none', color: SD.gray900, cursor: 'pointer' }}>
                        <SIcon name="close" size={24} stroke={2} />
                    </button>
                </div>
                <div style={{ padding: mobile ? '20px 16px 40px' : '28px 32px 40px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                        {lodge.types.map((t) => (
                            <span key={t} style={{ display: 'inline-flex', alignItems: 'center', height: 26, padding: '0 10px', borderRadius: 9999, background: SD.mint50, color: SD.mint700, fontSize: 12, fontWeight: 700 }}>{typeLabel(t, lodge.grade)}</span>
                        ))}
                        {lodge.types.length > 1 && <span style={{ fontSize: 13, color: SD.gray600 }}>두 가지 중 골라 묵을 수 있어요</span>}
                    </div>
                    <h2 id="lp-detail-title" style={{ margin: '10px 0 0', fontSize: mobile ? 22 : 28, lineHeight: 1.35, fontWeight: 700, letterSpacing: '-0.3px', wordBreak: 'keep-all' }}>{lodge.name}</h2>
                    {lodge.region && (
                        <p style={{ margin: '6px 0 0', display: 'flex', alignItems: 'center', gap: 4, fontSize: 14, color: SD.gray600 }}>
                            <SIcon name="pinPlace" size={16} />{lodge.region}
                        </p>
                    )}

                    <div style={{ marginTop: 20 }}>
                        <span style={{ position: 'relative', display: 'block', aspectRatio: '4 / 3', borderRadius: 16, overflow: 'hidden', background: SD.gray100 }}>
                            <Photo src={main} alt={`${lodge.name} 사진 ${photo + 1}`} mobile={mobile} sizes="100vw" />
                        </span>
                        {lodge.photos.length > 1 && (
                            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                                {lodge.photos.map((src, i) => (
                                    <button key={src} type="button" onClick={() => setPhoto(i)} aria-label={`사진 ${i + 1} 보기`} aria-pressed={i === photo}
                                        style={{ position: 'relative', width: 72, height: 54, padding: 0, borderRadius: 8, overflow: 'hidden', cursor: 'pointer', background: SD.gray100,
                                            border: 'none', boxShadow: `0 0 0 2px ${i === photo ? SD.gray900 : 'transparent'}` }}>
                                        <img src={src} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, ...COVER }} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {amenities.items.length > 0 && (
                        <section aria-labelledby="lp-amenity-title" style={{ marginTop: 24, padding: mobile ? '16px' : '20px 24px', borderRadius: 16, background: SD.gray50 }}>
                            <h3 id="lp-amenity-title" style={{ margin: 0, fontSize: 16, fontWeight: 700, color: SD.gray900 }}>
                                {amenityTitle}{amenities.note && <span style={{ marginLeft: 6, fontSize: 13, fontWeight: 400, color: SD.gray600 }}>{amenities.note}</span>}
                            </h3>
                            <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0, display: 'grid', gridTemplateColumns: mobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))', gap: '10px 16px' }}>
                                {amenities.items.map((it) => (
                                    <li key={it} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 14, lineHeight: 1.5, color: SD.gray900, wordBreak: 'keep-all' }}>
                                        <span style={{ flex: 'none', marginTop: 2, color: SD.mint700, display: 'inline-flex' }}><SIcon name="checkMark" size={16} stroke={2} /></span>{it}
                                    </li>
                                ))}
                            </ul>
                            <p style={{ margin: '12px 0 0', fontSize: 12, color: SD.gray600 }}>숙소 사정에 따라 달라질 수 있어요.</p>
                        </section>
                    )}

                    {rows.length > 0 && (
                        <dl style={{ margin: '24px 0 0', padding: 0, borderTop: `1px solid ${SD.gray200}` }}>
                            {rows.map((r) => (
                                <div key={r.label} style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: mobile ? 8 : 16, padding: '16px 0', borderBottom: `1px solid ${SD.gray200}` }}>
                                    <dt style={{ flex: 'none', width: mobile ? undefined : 120, fontSize: 14, fontWeight: 700, color: SD.gray600 }}>{r.label}</dt>
                                    <dd style={{ margin: 0, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                        {r.items.map((it) => (
                                            <span key={it} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 28, padding: '2px 10px', borderRadius: 8, background: SD.gray50, fontSize: 14, color: SD.gray900 }}>{it}</span>
                                        ))}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    )}

                    {lodge.intro && (
                        <div style={{ marginTop: 24, fontSize: 15, lineHeight: 1.75, color: SD.gray800, whiteSpace: 'pre-line', wordBreak: 'keep-all' }}>{lodge.intro}</div>
                    )}
                    {lodge.tags.length > 0 && (
                        <p style={{ margin: '16px 0 0', display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 13, color: SD.gray600 }}>
                            {lodge.tags.map((t) => <span key={t}>#{t}</span>)}
                        </p>
                    )}
                </div>
            </div>
        </div>,
        document.body,
    );
}
