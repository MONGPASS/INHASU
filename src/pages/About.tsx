import React from 'react';
import { SEO } from '../components/seo/SEO';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { AboutPage } from '../components/about/AboutPage';
import { ABOUT_DESCRIPTION, ABOUT_TITLE } from '../components/about/aboutContent';
import { BRAND } from '../constants/company';
import { SEO_CONSTANTS } from '../constants/seo';

const SITE_URL = SEO_CONSTANTS.SITE_URL;

/** 여행사 소개(/about). 머리·바닥은 App.tsx의 Layout이 그린다. */
export const About: React.FC = () => {
    const isDesktop = useIsDesktop();
    const structuredData = [
        {
            '@context': 'https://schema.org',
            '@type': 'AboutPage',
            name: `${ABOUT_TITLE} | ${BRAND.name}`,
            url: `${SITE_URL}/about`,
            inLanguage: 'ko',
            mainEntity: {
                '@type': 'TravelAgency',
                name: BRAND.name,
                alternateName: [BRAND.nameEn],
                url: SITE_URL,
                logo: `${SITE_URL}/favicon.png`,
                foundingDate: '2017',
                areaServed: { '@type': 'Country', name: '몽골' },
                address: {
                    '@type': 'PostalAddress',
                    streetAddress: '바양주르흐구 13동 DACO센터 3층 306호',
                    addressLocality: '울란바토르',
                    addressCountry: 'MN',
                },
            },
        },
        {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: '홈', item: `${SITE_URL}/` },
                { '@type': 'ListItem', position: 2, name: ABOUT_TITLE, item: `${SITE_URL}/about` },
            ],
        },
    ];

    return (
        <>
            <SEO title={ABOUT_TITLE} description={ABOUT_DESCRIPTION} canonical="/about" image="/img/tour-common/ger-galaxy-1920.webp" structuredData={structuredData} />
            <AboutPage compact={!isDesktop} />
        </>
    );
};
