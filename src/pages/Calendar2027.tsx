import { Helmet } from 'react-helmet-async';
import { DesktopLayout } from '../components/layout-desktop/DesktopLayout';
import { MobileShell } from '../components/mobile/MobileShell';
import { SEO } from '../components/seo/SEO';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { CALENDAR_2027_TITLE, CALENDAR_2027_DESCRIPTION, CALENDAR_2027_IMAGE, CALENDAR_2027_PATH } from '../constants/calendar2027';
import { GuideTabs } from '../components/guide/GuideTabs';
import { Calendar2027Content } from '../components/calendar2027/Calendar2027Content';

export function Calendar2027() {
    const desktop = useIsDesktop();
    const content = <><GuideTabs mobile={!desktop} /><Calendar2027Content /></>;
    return <>
        <SEO exactTitle={CALENDAR_2027_TITLE} description={CALENDAR_2027_DESCRIPTION} image={CALENDAR_2027_IMAGE} canonical={CALENDAR_2027_PATH} />
        <Helmet>
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap" />
        </Helmet>
        {desktop ? <DesktopLayout>{content}</DesktopLayout> : <MobileShell navRow>{content}</MobileShell>}
    </>;
}
