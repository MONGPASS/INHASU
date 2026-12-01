import { useNavigate } from 'react-router-dom';
import { SD } from '../site-seed/seed';

/** PC 여행 가이드 하위 화면의 현재 위치 줄: 홈 › 여행 가이드 › {here} */
export function GuideCrumb({ here }: { here: string }) {
    const navigate = useNavigate();
    const link = (to: string, label: string) => (
        <a href={to} onClick={(e) => { e.preventDefault(); navigate(to); }} style={{ color: SD.gray600, textDecoration: 'none' }}>{label}</a>
    );
    return (
        <nav aria-label="현재 위치" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: SD.gray600 }}>
            {link('/', '홈')}<span aria-hidden="true">›</span>{link('/travel-guide', '여행 가이드')}<span aria-hidden="true">›</span>
            <span style={{ color: SD.gray900, fontWeight: 700 }}>{here}</span>
        </nav>
    );
}
