import { useEffect, type CSSProperties } from 'react';
import { useRouteError } from 'react-router-dom';
import { SD } from '../site-seed/seed';
import { MW_FONT } from '../desktop-primitives/mwTokens';

const button: CSSProperties = {
    height: 48, padding: '0 20px', borderRadius: 10, border: 'none', fontFamily: 'inherit', fontSize: 16, fontWeight: 700,
    display: 'inline-flex', alignItems: 'center', cursor: 'pointer', textDecoration: 'none', boxSizing: 'border-box',
};

/** 화면을 그리지 못했을 때의 안내. 개발자용 오류 글 대신 다시 열 수 있게 한다. */
export function PageError() {
    const error = useRouteError();
    useEffect(() => { console.error(error); }, [error]);
    return (
        <main role="alert" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24, boxSizing: 'border-box', background: SD.white, color: SD.gray900, fontFamily: MW_FONT, textAlign: 'center' }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, lineHeight: 1.4 }}>화면을 불러오지 못했어요</h1>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: SD.gray700 }}>잠시 뒤 다시 열어 주세요.</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button type="button" onClick={() => window.location.reload()} style={{ ...button, background: SD.mint700, color: SD.white }}>다시 열기</button>
                <a href="/" style={{ ...button, background: SD.gray100, color: SD.gray900 }}>홈으로</a>
            </div>
        </main>
    );
}
