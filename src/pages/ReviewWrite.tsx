import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { DesktopLayout } from '../components/layout-desktop/DesktopLayout';
import { MobileShell } from '../components/mobile/MobileShell';
import { SD, SD_CONTAINER } from '../components/site-seed/seed';
import { Checklist, ReviewWriteForm, SubmitButton } from '../components/review-write/ReviewWriteForm';
import { useReviewWrite, type ReviewWriteState } from '../components/review-write/useReviewWrite';

/** 후기 작성 — 디자인 ‘여행 후기 쓰기’(PC: 입력 + 오른쪽 붙는 요약·체크리스트 / 휴대폰: 뒤로 가기 줄 + 입력 + 아래 붙는 단추). */
export const ReviewWrite: React.FC = () => {
    const isDesktop = useIsDesktop();
    const w = useReviewWrite();
    return isDesktop ? (
        <DesktopLayout>
            <ReviewWriteDesktop w={w} />
        </DesktopLayout>
    ) : (
        <ReviewWriteMobile w={w} />
    );
};

function ReviewWriteDesktop({ w }: { w: ReviewWriteState }) {
    return (
        <main style={{ background: SD.white }}>
            <div style={{ ...SD_CONTAINER, paddingTop: 20, paddingBottom: 104 }}>
                <nav aria-label="현재 위치" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: SD.gray600 }}>
                    <Link to="/" style={{ color: SD.gray600, textDecoration: 'none' }}>홈</Link>
                    <span aria-hidden="true">›</span>
                    <Link to="/reviews" style={{ color: SD.gray600, textDecoration: 'none' }}>여행 후기</Link>
                    <span aria-hidden="true">›</span>
                    <span style={{ color: SD.gray900, fontWeight: 700 }}>후기 작성</span>
                </nav>
                <h1 style={{ margin: '24px 0 6px', fontSize: 34, fontWeight: 700, letterSpacing: -0.5, color: SD.gray900 }}>여행 후기 쓰기</h1>
                <p style={{ margin: '0 0 36px', fontSize: 15, color: SD.gray600 }}>몽골에서의 이야기를 들려주세요. 다음 여행자에게 큰 도움이 돼요.</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '40px 56px', alignItems: 'flex-start' }}>
                    <ReviewWriteForm w={w} />
                    <aside style={{ flex: '0 1 320px', minWidth: 280, position: 'sticky', top: 24, padding: 24, borderRadius: 22, border: `1px solid ${SD.gray200}`, display: 'flex', flexDirection: 'column', gap: 18, boxSizing: 'border-box' }}>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                            <span style={{ flex: 'none', width: 52, height: 52, borderRadius: 12, overflow: 'hidden', background: SD.gray100 }}>
                                {w.selected?.image && <img src={w.selected.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                            </span>
                            <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                                <strong style={{ fontSize: 15, color: w.selected ? SD.gray900 : SD.gray500 }}>{w.selected?.name || '투어를 골라 주세요'}</strong>
                                {w.selected?.dates && <span style={{ fontSize: 12, color: SD.gray600 }}>{w.selected.dates}</span>}
                            </span>
                        </div>
                        <div style={{ height: 1, background: SD.gray100 }} />
                        <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: SD.gray900 }}>작성 체크리스트</p>
                        <Checklist w={w} />
                        <div>
                            <SubmitButton w={w} />
                        </div>
                        <p style={{ margin: '-6px 0 0', fontSize: 12, lineHeight: 1.6, color: SD.gray500 }}>등록한 후기는 마이페이지 › 내 후기에서 고칠 수 있어요.</p>
                    </aside>
                </div>
            </div>
        </main>
    );
}

function ReviewWriteMobile({ w }: { w: ReviewWriteState }) {
    const navigate = useNavigate();
    return (
        <MobileShell
            brandHeader={false}
            title="후기 작성"
            onBack={() => navigate(-1)}
            tabBar={false}
            footer={false}
            bottomBar={
                <div style={{ position: 'sticky', bottom: 0, zIndex: 10, padding: '12px 20px calc(20px + env(safe-area-inset-bottom))', background: SD.white, borderTop: `1px solid ${SD.gray100}` }}>
                    <SubmitButton w={w} />
                </div>
            }
        >
            <div style={{ padding: '20px 20px 32px' }}>
                <ReviewWriteForm w={w} compact />
                <div style={{ marginTop: 32, padding: 18, borderRadius: 16, background: SD.gray50 }}>
                    <Checklist w={w} />
                </div>
            </div>
        </MobileShell>
    );
}
