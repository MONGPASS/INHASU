import { useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { SD, SD_CONTAINER } from '../site-seed/seed';
import {
    HERO_PHOTOS, INTRO_EXCLUDED, INTRO_ICONS, INTRO_INCLUDED, INTRO_PHOTOS, INTRO_REGIONS, INTRO_STEPS, WHY_TABS, pickedNames, quoteFormLink,
} from './quoteIntroContent';
import { QuoteStatusSection } from './QuoteStatusSection';

/**
 * PC 맞춤 견적 소개(디자인 ‘맞춤 견적 소개 (PC)’, 2026-11-30): 경로 → 소개(제목·무료 견적 받기 + 사진 4장)
 * → 가고 싶은 곳 고르기(여러 개) → 견적 진행 현황(QuoteStatusSection) → 단독투어가 특별한 이유(탭 3개 · 사진 카드 2장) → 특징 3개 → 검은 견적 요청 띠.
 * 고른 지역은 ‘무료 견적 받기’ 주소(`?dest=`)로 요청서에 넘어간다.
 */
export function QuoteIntroDesktop() {
    const navigate = useNavigate();
    const [picked, setPicked] = useState<string[]>([]);
    const [why, setWhy] = useState(WHY_TABS[0].key);
    const tab = WHY_TABS.find((w) => w.key === why) ?? WHY_TABS[0];
    const href = quoteFormLink(picked);
    const go = (to: string) => (e: { preventDefault: () => void }) => { e.preventDefault(); navigate(to); };
    const names = pickedNames(picked);
    const toggle = (key: string) => setPicked((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));

    const cta = (
        <a href={href} onClick={go(href)} style={CTA}>
            무료 견적 받기<Line d={INTRO_ICONS.arrow} size={18} stroke={2} />
        </a>
    );

    return (
        <div style={{ background: SD.white, color: SD.gray900 }}>
            <section aria-labelledby="qi-title" style={{ ...SD_CONTAINER, paddingTop: 20, paddingBottom: 80 }}>
                <nav aria-label="현재 위치" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: SD.gray600 }}>
                    <a href="/" onClick={go('/')} style={{ color: SD.gray600, textDecoration: 'none' }}>홈</a>
                    <span aria-hidden="true">›</span>
                    <span style={{ color: SD.gray900, fontWeight: 700 }}>맞춤 견적</span>
                </nav>
                <div style={{ marginTop: 40, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 560px', gap: 64, alignItems: 'center' }}>
                    <div>
                        <p style={{ margin: 0, fontSize: 18, color: SD.gray700 }}>우리 일행만을 위한 맞춤 여행</p>
                        <h1 id="qi-title" style={{ margin: '10px 0 18px', fontSize: 52, lineHeight: 1.2, fontWeight: 700, letterSpacing: -1, color: SD.gray900 }}>몽골 여행<br />무료 견적</h1>
                        <p style={{ margin: '0 0 32px', fontSize: 17, lineHeight: 1.75, color: SD.gray600 }}>인원·일정·가고 싶은 곳만 알려 주세요.<br />확인하는 대로 카카오 알림톡으로 빠르게 답변드려요.</p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                            {cta}
                            <span style={{ fontSize: 14, color: SD.gray600 }}>우리 일행만을 위한 단독투어</span>
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <Photo {...HERO_PHOTOS.path} h={220} r={20} eager />
                            <Photo {...HERO_PHOTOS.horses} h={220} r={20} eager />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <Photo {...HERO_PHOTOS.ger} h={290} r={20} eager />
                            <Photo {...HERO_PHOTOS.cart} h={150} r={20} eager />
                        </div>
                    </div>
                </div>
            </section>

            <section aria-labelledby="qi-region" style={{ ...SD_CONTAINER, paddingBottom: 88, textAlign: 'center' }}>
                <p style={{ margin: 0, fontSize: 16, color: SD.gray600 }}>어떤 몽골 여행을 꿈꾸세요?</p>
                <h2 id="qi-region" style={{ margin: '8px 0 36px', fontSize: 32, fontWeight: 700, color: SD.gray900 }}>가고 싶은 곳부터 골라보세요</h2>
                <div role="group" aria-label="가고 싶은 지역" style={{ display: 'flex', justifyContent: 'center', gap: 56 }}>
                    {INTRO_REGIONS.map((r) => {
                        const on = picked.includes(r.key);
                        return (
                            <button key={r.key} type="button" onClick={() => toggle(r.key)} aria-pressed={on}
                                style={{ padding: 0, border: 'none', background: 'transparent', fontFamily: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                                <RegionCircle img={r.img} on={on} size={140} />
                                <span style={{ fontSize: 17, fontWeight: on ? 700 : 500, color: SD.gray900 }}>{r.label}</span>
                            </button>
                        );
                    })}
                </div>
                <p style={{ margin: '28px 0 0', fontSize: 14, color: SD.gray500 }}>
                    여러 지역을 한 일정에 담을 수 있어요{names.length > 0 && <span style={{ color: SD.gray700 }}> · {names.join(', ')} 선택됨</span>}
                </p>
            </section>

            <QuoteStatusSection />

            <section aria-labelledby="qi-why" style={{ padding: '88px 0', background: SD.gray50 }}>
                <div style={{ ...SD_CONTAINER, textAlign: 'center' }}>
                    <h2 id="qi-why" style={{ margin: '0 0 28px', fontSize: 32, lineHeight: 1.4, fontWeight: 700, color: SD.gray900 }}>몽골리아 은하수 여행사의<br />단독투어가 특별한 이유</h2>
                    <WhyTabs value={why} onPick={setWhy} height={44} pad={22} font={15} gap={10} />
                    <p style={{ margin: '18px 0 32px', fontSize: 16, color: SD.gray600 }}>{tab.desc}</p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, textAlign: 'left' }}>
                        {tab.cards.map((c) => (
                            <div key={c.title} style={{ borderRadius: 20, overflow: 'hidden', background: SD.white, border: `1px solid ${SD.gray200}` }}>
                                <Photo src={c.img} alt={c.alt} h={300} r={0} />
                                <p style={{ margin: 0, padding: '18px 22px 20px', fontSize: 18, fontWeight: 700, color: SD.gray900 }}>{c.title}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <Feature id="qi-f1" icon={INTRO_ICONS.compass} title={<>우리 일행의 속도에 맞춘<br />몽골 프라이빗 투어</>}
                body={<>항공편에 맞춰 공항에서 만나고,<br />가고 싶은 곳과 머물고 싶은 시간을 담아<br />현지 가이드와 함께 여행해요.</>}
                side={(
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <Photo {...INTRO_PHOTOS.snow} h={180} r={16} />
                            <Photo {...INTRO_PHOTOS.ger} h={180} r={16} />
                        </div>
                        <Photo {...INTRO_PHOTOS.forestRide} h={372} r={16} />
                    </div>
                )} />

            <Feature id="qi-f2" icon={INTRO_ICONS.coin} sideFirst title="포함·불포함 항목이 한눈에"
                body={<>견적서에 포함 항목과 불포함 항목을 나눠 정리해 드려요.<br />현지에서 추가로 드는 비용까지 미리 확인할 수 있어요.</>}
                side={(
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <TermsBox title="포함" items={INTRO_INCLUDED} filled />
                        <TermsBox title="불포함" items={INTRO_EXCLUDED} />
                    </div>
                )} />

            <Feature id="qi-f3" icon={INTRO_ICONS.clock} title={<>견적서는 알림톡으로<br />빠르게 받아 보세요</>}
                body={<>인원·일정·가고 싶은 곳만 알려 주세요.<br />3분이면 요청서 작성이 끝나요.</>}
                side={<Steps />} />

            <section aria-label="견적 요청" style={{ ...SD_CONTAINER, paddingTop: 100, paddingBottom: 100 }}>
                <div style={{ padding: '56px 48px', borderRadius: 24, background: SD.gray900, textAlign: 'center' }}>
                    <h2 style={{ margin: '0 0 10px', fontSize: 30, fontWeight: 700, color: SD.white }}>우리 일행만의 몽골 여행, 지금 시작해 보세요</h2>
                    <p style={{ margin: '0 0 28px', fontSize: 16, color: 'rgba(255,255,255,0.75)' }}>견적 요청은 무료예요. 부담 없이 받아 보세요.</p>
                    {cta}
                </div>
            </section>
        </div>
    );
}

const CTA: CSSProperties = { height: 56, padding: '0 28px', borderRadius: 14, background: SD.mint500, color: SD.white, fontSize: 17, fontWeight: 700,
    display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none', boxSizing: 'border-box' };

/** 선 아이콘 하나(디자인 경로 그대로) */
export function Line({ d, size, stroke = 1.7, circle = false }: { d: string; size: number; stroke?: number; circle?: boolean }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
            {circle && <circle cx="12" cy="12" r="9" />}
            <path d={d} />
        </svg>
    );
}

export function Photo({ src, alt, h, r, eager = false }: { src: string; alt: string; h: number; r: number; eager?: boolean }) {
    return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" style={{ width: '100%', height: h, borderRadius: r, objectFit: 'cover', display: 'block', background: SD.gray100 }} />;
}

/** 지역 동그라미(사진 또는 지도 그림 · 고르면 검은 테두리와 체크) */
export function RegionCircle({ img, on, size }: { img: string; on: boolean; size: number }) {
    const big = size >= 100;
    const badge = big ? 30 : 22;
    return (
        <span style={{ position: 'relative', width: size, height: size, borderRadius: 9999, boxSizing: 'border-box', padding: big ? 4 : 3, border: `2px solid ${on ? SD.gray900 : 'transparent'}`, display: 'block' }}>
            <span style={{ width: '100%', height: '100%', borderRadius: 9999, overflow: 'hidden', background: SD.gray100, color: SD.gray700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {img ? <img src={img} alt="" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : <Line d={INTRO_ICONS.map} size={big ? 40 : 26} stroke={big ? 1.5 : 1.6} />}
            </span>
            {on && (
                <span aria-hidden="true" style={{ position: 'absolute', right: big ? 4 : -2, bottom: big ? 4 : -2, width: badge, height: badge, borderRadius: 9999, background: SD.gray900, border: `${big ? 3 : 2}px solid ${SD.white}`,
                    color: SD.white, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}>
                    <Line d={INTRO_ICONS.check} size={big ? 14 : 11} stroke={big ? 3 : 3.2} />
                </span>
            )}
        </span>
    );
}

/** 단독투어 특징 탭(알약) */
export function WhyTabs({ value, onPick, height, pad, font, gap }: { value: string; onPick: (key: string) => void; height: number; pad: number; font: number; gap: number }) {
    return (
        <div aria-label="단독투어 특징" style={{ display: 'flex', justifyContent: 'center', gap }}>
            {WHY_TABS.map((t) => {
                const on = t.key === value;
                return (
                    <button key={t.key} type="button" aria-pressed={on} onClick={() => onPick(t.key)}
                        style={{ height, padding: `0 ${pad}px`, borderRadius: 9999, border: `1px solid ${on ? SD.gray900 : SD.gray200}`, background: on ? SD.gray900 : SD.white, color: on ? SD.white : SD.gray700,
                            fontFamily: 'inherit', fontSize: font, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>{t.label}</button>
                );
            })}
        </div>
    );
}

function Feature({ id, icon, title, body, side, sideFirst = false }: { id: string; icon: string; title: ReactNode; body: ReactNode; side: ReactNode; sideFirst?: boolean }) {
    const text = (
        <div>
            <span aria-hidden="true" style={{ width: 48, height: 48, borderRadius: 9999, border: `1.5px solid ${SD.gray300}`, color: SD.gray800, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}>
                <Line d={icon} size={22} circle />
            </span>
            <h2 id={id} style={{ margin: '20px 0 12px', fontSize: 32, lineHeight: 1.35, fontWeight: 700, letterSpacing: -0.4, color: SD.gray900 }}>{title}</h2>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.75, color: SD.gray600 }}>{body}</p>
        </div>
    );
    return (
        <section aria-labelledby={id} style={{ ...SD_CONTAINER, paddingTop: 100, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 72, alignItems: 'center' }}>
            {sideFirst ? <>{side}{text}</> : <>{text}{side}</>}
        </section>
    );
}

function TermsBox({ title, items, filled = false, compact = false }: { title: string; items: string[]; filled?: boolean; compact?: boolean }) {
    return (
        <div style={{ padding: compact ? 16 : 28, borderRadius: compact ? 14 : 20, boxSizing: 'border-box', minHeight: compact ? undefined : 220,
            ...(filled ? { background: SD.gray50 } : { border: `1px solid ${SD.gray200}` }) }}>
            <p style={{ margin: compact ? '0 0 8px' : '0 0 12px', fontSize: compact ? 14 : 18, fontWeight: 700, color: SD.gray900 }}>{title}</p>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', fontSize: compact ? 13 : 15, lineHeight: compact ? 1.7 : 1.8, color: SD.gray600 }}>
                {items.map((x) => <li key={x}>{x}</li>)}
            </ul>
        </div>
    );
}
export { TermsBox };

/** 견적 받는 순서 3단계 */
export function Steps({ compact = false }: { compact?: boolean }) {
    const dot = compact ? 26 : 28;
    return (
        <ol style={{ margin: compact ? '20px 0 0' : 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: compact ? 8 : 10 }}>
            {INTRO_STEPS.map((s, i) => (
                <li key={s.title} style={{ display: 'flex', alignItems: 'center', gap: compact ? 12 : 14, padding: compact ? '14px 16px' : '16px 18px', borderRadius: 14, background: SD.gray50 }}>
                    <span style={{ flex: 'none', width: dot, height: dot, borderRadius: 9999, boxSizing: 'border-box', fontSize: compact ? 12 : 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        ...(i === 0 ? { background: SD.gray900, color: SD.white } : { background: SD.white, border: `1.5px solid ${SD.gray300}`, color: SD.gray700 }) }}>{i + 1}</span>
                    <span style={{ fontSize: compact ? 14 : 16, fontWeight: 700, color: SD.gray900 }}>{s.title}</span>
                    <span style={{ marginLeft: 'auto', fontSize: compact ? 12 : 14, color: SD.gray500 }}>{s.sub}</span>
                </li>
            ))}
        </ol>
    );
}
