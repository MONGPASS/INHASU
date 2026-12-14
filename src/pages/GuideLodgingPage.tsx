import { SEO } from '../components/seo/SEO';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { DesktopLayout } from '../components/layout-desktop/DesktopLayout';
import { MobileShell } from '../components/mobile/MobileShell';
import { GuideTabs } from '../components/guide/GuideTabs';
import { LodgingPreview } from '../components/guide/LodgingPreview';

/** 여행 가이드 › 여행 숙소 미리보기 — `/travel-guide/lodging` (2026-12-14) */
export function GuideLodgingPage() {
    const desktop = useIsDesktop();
    const seo = <SEO title="여행 숙소 미리보기 | 몽골 여행 가이드" description="몽골리아 은하수 여행에서 묵는 호텔과 게르 캠프를 지역별로 사진과 시설로 미리 둘러보세요." canonical="/travel-guide/lodging" />;
    if (desktop) {
        return <>{seo}<DesktopLayout><GuideTabs /><LodgingPreview /></DesktopLayout></>;
    }
    return <>{seo}<MobileShell title="여행 숙소 미리보기"><GuideTabs mobile /><LodgingPreview mobile /></MobileShell></>;
}

export default GuideLodgingPage;
