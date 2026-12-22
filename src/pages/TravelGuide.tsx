
import React from 'react';
import { SEO } from '../components/seo/SEO';
import { useTranslation } from 'react-i18next';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { DesktopLayout } from '../components/layout-desktop/DesktopLayout';
import { GuideDesktop } from '../components/guide/GuideDesktop';
import { MobileShell } from '../components/mobile/MobileShell';
import { GuideMobile } from '../components/guide/GuideMobile';
import { GuideTabs } from '../components/guide/GuideTabs';
import { useGuideArticles } from '../components/guide/useGuideArticles';
import { BRAND } from '../constants/company';
import { SEO_CONSTANTS } from '../constants/seo';

const SITE_URL = SEO_CONSTANTS.SITE_URL;

export const TravelGuide: React.FC = () => {
    const { t } = useTranslation();
    const isDesktop = useIsDesktop();
    const { articles: magazines, categories: magazineCategories, loading } = useGuideArticles();

    // ─── Structured Data (JSON-LD) — guide list collection schema ───
    const guideDescription = "몽골 여행 필수 정보! 몽골 기본 정보, 여행 팁, 지역별 가이드, 문화와 음식 정보를 확인해 보세요.";

    const breadcrumbLd = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: '홈', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: '여행 가이드', item: `${SITE_URL}/travel-guide` },
        ],
    };

    const itemListLd = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: '몽골 여행 가이드 글 목록',
        itemListElement: magazines.slice(0, 30).map((m, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: `${SITE_URL}/travel-guide/${m.id}`,
            name: m.title,
        })),
    };

    const collectionLd = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `몽골 여행 가이드 | ${BRAND.name}`,
        description: guideDescription,
        url: `${SITE_URL}/travel-guide`,
        inLanguage: 'ko',
        isPartOf: { '@type': 'WebSite', name: BRAND.name, url: SITE_URL },
    };

    const seo = (
        <SEO
            title={t('travel_guide.title')}
            description={guideDescription}
            keywords="몽골 여행 가이드, 몽골 여행 정보, 몽골 문화, 몽골 음식, 몽골 여행 준비물"
            canonical="/travel-guide"
            structuredData={[collectionLd, breadcrumbLd, itemListLd]}
        />
    );

    if (isDesktop) {
        return (
            <>
                {seo}
                <DesktopLayout>
                    <GuideTabs />
                    <GuideDesktop magazines={magazines} categories={magazineCategories} />
                </DesktopLayout>
            </>
        );
    }

    return (
        <>
            {seo}
            <MobileShell title="여행 가이드">
                <GuideTabs mobile />
                <GuideMobile magazines={magazines} categories={magazineCategories} loading={loading} />
            </MobileShell>
        </>
    );
};
