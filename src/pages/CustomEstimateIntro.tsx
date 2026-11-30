import React from 'react';
import { SEO } from '../components/seo/SEO';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { DesktopLayout } from '../components/layout-desktop/DesktopLayout';
import { QuoteIntroDesktop } from '../components/estimate-intro/QuoteIntroDesktop';
import { QuoteIntroMobile } from '../components/estimate-intro/QuoteIntroMobile';
import { QUOTE_INTRO_PATH } from '../components/estimate-intro/quoteIntroContent';
import { BRAND } from '../constants/company';
import { SEO_CONSTANTS } from '../constants/seo';

const TITLE = '몽골 여행 무료 견적 · 단독투어';
const DESCRIPTION = `우리 일행만을 위한 몽골 단독투어. 인원·일정·가고 싶은 곳만 알려 주시면 ${BRAND.name}가 맞춤 견적서를 카카오 알림톡으로 보내 드려요. 견적 요청은 무료예요.`;

/** 맞춤 견적 소개(`/custom-estimate/intro`, 로그인 없이 볼 수 있다). ‘무료 견적 받기’는 견적 요청(`/custom-estimate`)으로 간다. */
export const CustomEstimateIntro: React.FC = () => {
    const isDesktop = useIsDesktop();
    return (
        <>
            <SEO title={TITLE} description={DESCRIPTION} keywords={`몽골 여행 견적, 몽골 단독투어, 몽골 프라이빗 투어, 몽골 맞춤 여행, ${BRAND.name}`} canonical={QUOTE_INTRO_PATH}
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
