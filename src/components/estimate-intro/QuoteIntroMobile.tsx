import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobileShell } from '../mobile/MobileShell';
import { MPhoto } from '../mobile/mobileUi';
import { SD, SIcon } from '../site-seed/seed';
import { Line, RegionCircle, Steps, TermsBox, WhyTabs } from './QuoteIntroDesktop';
import { HERO_PHOTOS, INTRO_EXCLUDED, INTRO_ICONS, INTRO_INCLUDED, INTRO_PHOTOS, INTRO_REGIONS, WHY_TABS, pickedNames, quoteFormLink } from './quoteIntroContent';
import { QuoteStatusSection } from './QuoteStatusSection';

/**
 * 휴대폰 맞춤 견적 소개(디자인 ‘맞춤 견적 소개 — 모바일’, 2026-11-30): ‘← 맞춤 견적 ✕’ 줄 → 소개 사진 4장 → 가고 싶은 곳(4칸) → 견적 진행 현황
 * → 단독투어가 특별한 이유(탭 · 옆으로 넘기는 카드) → 특징 3개 → 아래 붙는 ‘무료 견적 받기’(고른 지역 한 줄).
 */
export function QuoteIntroMobile() {
    const navigate = useNavigate();
    const [picked, setPicked] = useState<string[]>([]);
    const [why, setWhy] = useState(WHY_TABS[0].key);
    const tab = WHY_TABS.find((w) => w.key === why) ?? WHY_TABS[0];
    const names = pickedNames(picked);
    const href = quoteFormLink(picked);
    const toggle = (key: string) => setPicked((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));
    const close = () => { navigate('/'); window.scrollTo(0, 0); };

    const closeBtn = (
        <button type="button" aria-label="닫기" onClick={close}
            style={{ width: 44, height: 44, border: 'none', background: 'transparent', color: SD.gray900, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}>
            <SIcon name="close" size={22} stroke={1.8} />
        </button>
    );

    const bottomBar = (
        <div style={{ position: 'sticky', bottom: 0, zIndex: 30, padding: '12px 16px calc(10px + env(safe-area-inset-bottom))', background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, #ffffff 28%)' }}>
            <a href={href} onClick={(e) => { e.preventDefault(); navigate(href); window.scrollTo(0, 0); }}
                style={{ height: 56, borderRadius: 14, background: SD.mint500, color: SD.white, fontSize: 17, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
                무료 견적 받기
            </a>
            <p style={{ margin: '8px 0 0', textAlign: 'center', fontSize: 12, color: SD.gray600 }}>
                {names.length ? `${names.join(' · ')} 선택됨 · ` : ''}우리 일행만을 위한 단독투어
            </p>
        </div>
    );

    return (
        <MobileShell title="맞춤 견적" brandHeader={false} footer={false} titleAction={closeBtn} bottomBar={bottomBar}>
            <div style={{ background: SD.white, color: SD.gray900 }}>
                <section aria-labelledby="qim-title" style={{ padding: '28px 16px 32px', textAlign: 'center' }}>
                    <p style={{ margin: 0, fontSize: 15, color: SD.gray700 }}>우리 일행만을 위한 맞춤 여행</p>
                    <h1 id="qim-title" style={{ margin: '6px 0 22px', fontSize: 26, fontWeight: 700, letterSpacing: -0.4, color: SD.gray900 }}>몽골 여행 무료 견적</h1>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <Pic {...HERO_PHOTOS.path} h={150} eager />
                            <Pic {...HERO_PHOTOS.horses} h={150} eager />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <Pic {...HERO_PHOTOS.ger} h={200} eager />
                            <Pic {...HERO_PHOTOS.cart} h={100} eager />
                        </div>
                    </div>
                </section>

                <section aria-labelledby="qim-region" style={{ padding: '8px 16px 36px', textAlign: 'center' }}>
                    <p style={{ margin: 0, fontSize: 14, color: SD.gray600 }}>어떤 몽골 여행을 꿈꾸세요?</p>
                    <h2 id="qim-region" style={{ margin: '6px 0 22px', fontSize: 21, fontWeight: 700, color: SD.gray900 }}>가고 싶은 곳부터 골라보세요</h2>
                    <div role="group" aria-label="가고 싶은 지역" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                        {INTRO_REGIONS.map((r) => {
                            const on = picked.includes(r.key);
                            return (
                                <button key={r.key} type="button" onClick={() => toggle(r.key)} aria-pressed={on}
                                    style={{ padding: 0, border: 'none', background: 'transparent', fontFamily: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                    <RegionCircle img={r.img} on={on} size={72} />
                                    <span style={{ fontSize: 14, fontWeight: on ? 700 : 500, color: SD.gray900, wordBreak: 'keep-all' }}>{r.label}</span>
                                </button>
                            );
                        })}
                    </div>
                    <p style={{ margin: '18px 0 0', fontSize: 13, color: SD.gray500 }}>여러 지역을 한 일정에 담을 수 있어요</p>
                </section>

                <QuoteStatusSection compact />

                <section aria-labelledby="qim-why" style={{ padding: '36px 0', background: SD.gray50, textAlign: 'center' }}>
                    <h2 id="qim-why" style={{ margin: '0 16px 18px', fontSize: 21, lineHeight: 1.45, fontWeight: 700, color: SD.gray900 }}>몽골리아 은하수 여행사의<br />단독투어가 특별한 이유</h2>
                    <div style={{ padding: '0 16px' }}><WhyTabs value={why} onPick={setWhy} height={38} pad={16} font={14} gap={8} /></div>
                    <p style={{ margin: '14px 16px 18px', fontSize: 14, color: SD.gray600 }}>{tab.desc}</p>
                    <div data-noscroll="" style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '0 16px', scrollSnapType: 'x mandatory', scrollbarWidth: 'none' }}>
                        {tab.cards.map((c) => (
                            <div key={c.title} style={{ flex: '0 0 240px', scrollSnapAlign: 'start', borderRadius: 16, overflow: 'hidden', background: SD.white, border: `1px solid ${SD.gray200}`, textAlign: 'left' }}>
                                <Pic src={c.img} alt={c.alt} h={150} r={0} />
                                <p style={{ margin: 0, padding: '12px 14px 14px', fontSize: 14, fontWeight: 700, color: SD.gray900 }}>{c.title}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <Feature id="qim-f1" icon={INTRO_ICONS.compass} title={<>우리 일행의 속도에 맞춘<br />몽골 프라이빗 투어</>}
                    body={<>항공편에 맞춰 공항에서 만나고,<br />가고 싶은 곳과 머물고 싶은 시간을 담아<br />현지 가이드와 함께 여행해요.</>}>
                    <div style={{ marginTop: 22, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <Pic {...INTRO_PHOTOS.snow} h={110} r={14} />
                            <Pic {...INTRO_PHOTOS.ger} h={110} r={14} />
                        </div>
                        <Pic {...INTRO_PHOTOS.forestRide} h={228} r={14} />
                    </div>
                </Feature>

                <Feature id="qim-f2" icon={INTRO_ICONS.coin} title="포함·불포함 항목이 한눈에"
                    body={<>견적서에 포함 항목과 불포함 항목을 나눠 정리해 드려요.<br />현지에서 추가로 드는 비용까지 미리 확인할 수 있어요.</>}>
                    <div style={{ marginTop: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <TermsBox title="포함" items={INTRO_INCLUDED} filled compact />
                        <TermsBox title="불포함" items={INTRO_EXCLUDED} compact />
                    </div>
                </Feature>

                <Feature id="qim-f3" icon={INTRO_ICONS.clock} last title={<>견적서는 알림톡으로<br />빠르게 받아 보세요</>}
                    body={<>인원·일정·가고 싶은 곳만 알려 주세요.<br />3분이면 요청서 작성이 끝나요.</>}>
                    <Steps compact />
                </Feature>
            </div>
        </MobileShell>
    );
}

/** 사진(모바일 공통 MPhoto를 크기 고정 상자에 담는다) */
function Pic({ src, alt, h, r = 16, eager = false }: { src: string; alt: string; h: number; r?: number; eager?: boolean }) {
    return (
        <span style={{ position: 'relative', display: 'block', width: '100%', height: h, borderRadius: r, overflow: 'hidden', background: SD.gray100 }}>
            <MPhoto src={src} alt={alt} eager={eager} />
        </span>
    );
}

function Feature({ id, icon, title, body, children, last = false }: { id: string; icon: string; title: ReactNode; body: ReactNode; children: ReactNode; last?: boolean }) {
    return (
        <section aria-labelledby={id} style={{ padding: last ? '40px 16px 48px' : '40px 16px 8px' }}>
            <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 9999, border: `1.5px solid ${SD.gray300}`, color: SD.gray800, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}>
                <Line d={icon} size={20} circle />
            </span>
            <h2 id={id} style={{ margin: '16px 0 10px', fontSize: 22, lineHeight: 1.4, fontWeight: 700, color: SD.gray900 }}>{title}</h2>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: SD.gray600 }}>{body}</p>
            {children}
        </section>
    );
}
