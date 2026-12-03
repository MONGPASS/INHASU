import { useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { DesktopLayout } from '../components/layout-desktop/DesktopLayout';
import { MobileShell } from '../components/mobile/MobileShell';
import { SEO } from '../components/seo/SEO';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { lockBodyScroll } from '../utils/bodyScrollLock';
import { CALENDAR_2027_TITLE, CALENDAR_2027_DESCRIPTION, CALENDAR_2027_IMAGE, CALENDAR_2027_PATH } from '../constants/calendar2027';
import markup from '../components/calendar2027/content.html?raw';
import styles from '../components/calendar2027/content.css?raw';
import { mountCalendar } from '../components/calendar2027/runtime.js';

function CalendarContent() {
    const host = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const node = host.current;
        if (!node) return;
        const shadow = node.shadowRoot ?? node.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = styles;
        // This is bundled, reviewed source HTML, not content loaded from the network or CMS.
        const template = document.createElement('template');
        template.innerHTML = markup;
        shadow.replaceChildren(style, template.content.cloneNode(true));
        return mountCalendar(shadow, lockBodyScroll);
    }, []);
    return <div ref={host} data-calendar-2027="" />;
}

export function Calendar2027() {
    const desktop = useIsDesktop();
    const content = <CalendarContent />;
    return <>
        <SEO exactTitle={CALENDAR_2027_TITLE} description={CALENDAR_2027_DESCRIPTION} image={CALENDAR_2027_IMAGE} canonical={CALENDAR_2027_PATH} />
        <Helmet>
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap" />
        </Helmet>
        {desktop ? <DesktopLayout>{content}</DesktopLayout> : <MobileShell>{content}</MobileShell>}
    </>;
}
