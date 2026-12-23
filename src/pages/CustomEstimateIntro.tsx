import React from 'react';
import { SEO } from '../components/seo/SEO';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { DesktopLayout } from '../components/layout-desktop/DesktopLayout';
import { QuoteIntroDesktop } from '../components/estimate-intro/QuoteIntroDesktop';
import { QuoteIntroMobile } from '../components/estimate-intro/QuoteIntroMobile';
import { QUOTE_INTRO_PATH } from '../components/estimate-intro/quoteIntroContent';
import { BRAND } from '../constants/company';
import { QUOTE_INTRO_SEO } from '../constants/publicPageSeo';
import { SEO_CONSTANTS } from '../constants/seo';

/** 맞춤 견적 소개(`/custom-estimate/intro`, 로그인 없이 볼 수 있다). ‘무료 견적 받기’는 견적 요청(`/custom-estimate`)으로 간다. */
export const CustomEstimateIntro: React.FC = () => {
    const isDesktop = useIsDesktop();
    return (
        <>
            <SEO title={QUOTE_INTRO_SEO.title} description={QUOTE_INTRO_SEO.description} keywords={`몽골 여행 견적, 몽골 단독투어, 몽골 프라이빗 투어, 몽골 맞춤 여행, ${BRAND.name}`} canonical={QUOTE_INTRO_PATH}
                structuredData={{
                    '@context': 'https://schema.org',
                    '@type': 'BreadcrumbList',
                    itemListElement: [
                        { '@type': 'ListItem', position: 1, name: '홈', item: `${SEO_CONSTANTS.SITE_URL}/` },
                        { '@type': 'ListItem', position: 2, name: '맞춤 견적', item: `${SEO_CONSTANTS.SITE_URL}${QUOTE_INTRO_PATH}` },
                    ],
                }} />
            {isDesktop ? (
                <DesktopLayout>
                    <QuoteIntroDesktop />
                </DesktopLayout>
            ) : (
                <QuoteIntroMobile />
            )}
        </>
    );
};
