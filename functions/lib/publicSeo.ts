import { CALENDAR_2027_PATH, CALENDAR_2027_TITLE, CALENDAR_2027_DESCRIPTION, CALENDAR_2027_IMAGE, CALENDAR_2027_ARTICLE_ID, CALENDAR_2027_LINK_LABEL, CALENDAR_2027_HEADING } from '../../src/constants/calendar2027.ts';
import { HORSE_THEME, THEME_LINKS, THEME_SHARE_IMAGES, horseTours } from '../../src/constants/themePages.ts';
import { GUIDE_ALL_SEO, GUIDE_BLOG_SEO, GUIDE_VIDEOS_SEO, QUOTE_INTRO_SEO, THEME_SEO } from '../../src/constants/publicPageSeo.ts';
import { GUIDE_MEDIA_KEY, parseGuideMedia, shortLink, videoLink, visibleGuideMedia } from '../../src/components/guide/guideMedia.ts';
import { SEO_CONSTANTS, isPrivateSeoPath, isPublishedMagazine } from '../../src/constants/seo.ts';
import { BRAND, COMPANY_INFO, KAKAO_CHANNEL_URL } from '../../src/constants/company.ts';
import { readMagazineRows } from './magazineRows.ts';
import { productSeoDescription, productSeoTitle, type ProductSeoInput } from '../../src/utils/productSeo.ts';

type Row = Record<string, any>;
type PublicDb = { prepare(sql: string): { bind(...args: unknown[]): any; all(): Promise<{ results?: Row[] }>; first(): Promise<Row | null> } };

export interface PublicPage {
    title: string;
    description: string;
    canonical: string;
    image: string;
    robots: string;
    status: number;
    jsonLd: Row[];
    body: string;
}

export const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

/** Plain text preserves article copy without executing stored editor HTML. */
export const plainText = (value: unknown) => String(value ?? '')
    .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:p|div|h[1-6]|li|br|section|article)\b[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g, entity => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ' }[entity]!))
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code: string) => {
        const point = /^x/i.test(code) ? parseInt(code.slice(1), 16) : Number(code);
        return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
    }).replace(/[ \t]+/g, ' ').replace(/\n\s*\n/g, '\n').trim();

export const arrayValue = (raw: unknown): any[] => {
    if (Array.isArray(raw)) return raw;
    if (typeof raw !== 'string') return [];
    try { const value = JSON.parse(raw); return Array.isArray(value) ? value : []; } catch { return []; }
};

/** Public image URLs only: never put customer attachment links/tokens in search feeds. */
export const publicImageUrl = (raw: unknown): string | null => {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    try {
        const url = new URL(raw.trim(), `${SEO_CONSTANTS.SITE_URL}/`);
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
        if (/\/api\/(?:file|my|documents)(?:\/|$)|\/uploads\//i.test(url.pathname)) return null;
        for (const [name, value] of url.searchParams) {
            if (/^(?:t|token|adminToken|adminId|reservationId|signature)$/i.test(name) || /(?:^|\/)uploads\//i.test(value)) return null;
        }
        return url.href;
    } catch { return null; }
};

export const publicProductImages = (product: Row) => [...new Set(arrayValue(product.main_images ?? product.mainImages).map(publicImageUrl).filter((url): url is string => !!url))];

export const validLastmod = (raw: unknown): string | undefined => {
    if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:[ T]|$)/.test(raw)) return undefined;
    const date = new Date(raw.includes(' ') ? `${raw.replace(' ', 'T')}Z` : raw);
    if (Number.isNaN(date.getTime()) || date.getTime() > Date.now()) return undefined;
    return date.toISOString();
};

export const encodedId = (id: unknown) => encodeURIComponent(String(id));
export const productPath = (product: Row) => `/products/${encodedId(product.id)}`;
export const normalizeCategory = (value: unknown) => typeof value === 'string' ? value.toLowerCase().replace(/\s+/g, '') : '';
export const matchesCategory = (product: Row, category: Row) => {
    const targets = [category.id, category.name].map(normalizeCategory).filter(Boolean);
    const name = normalizeCategory(product.category);
    const tags = arrayValue(product.tags).map(normalizeCategory);
    return targets.some(target => name === target || name.includes(target) || tags.some(tag => tag === target || tag.includes(target)));
};

/** 분류 페이지에 보이는 상품 — 승마 테마는 정해 둔 상품만(화면 CategoryPage와 같은 규칙). */
export const categoryProducts = (products: Row[], category: Row) =>
    category.id === HORSE_THEME.id ? horseTours(products) : products.filter(product => matchesCategory(product, category));

export const productJsonLd = (product: Row, canonical: string): Row => ({
    '@context': 'https://schema.org', '@type': ['Product', 'TouristTrip'], '@id': `${canonical}#product`,
    name: product.name, description: plainText(product.description),
    image: publicProductImages(product).length ? publicProductImages(product) : undefined,
    brand: { '@type': 'Brand', name: BRAND.name }, category: product.category || '몽골 투어', touristType: product.category || '몽골 투어',
    ...(product.duration ? { additionalProperty: [{ '@type': 'PropertyValue', name: '소요 기간', value: product.duration }] } : {}),
    // Use only the actual displayed price. Tours have no fictional shipping/return policy or expiry.
    ...(Number(product.price) > 0 ? { offers: {
        '@type': 'Offer', url: canonical, priceCurrency: 'KRW', price: Number(product.price),
        availability: product.status === 'active' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        seller: { '@type': 'Organization', name: BRAND.name },
    } } : {}),
});

const seoInput = (product: Row): ProductSeoInput => ({
    name: plainText(product.name), duration: plainText(product.duration), category: plainText(product.category), price: Number(product.price) || 0,
    included: arrayValue(product.included).filter(value => typeof value === 'string').map(plainText), description: plainText(product.description),
});
/** 검색 결과 제목·설명 — 화면(ProductDetail)과 같은 문장을 쓴다. */
export const productTitle = (product: Row) => `${productSeoTitle(seoInput(product))} | ${BRAND.name}`;
export const productDescription = (product: Row) => productSeoDescription(seoInput(product));

/** 일정 탭의 일차 블록 → [{ title: '1일차 제목', text: 설명 + 시간표 }] */
export const productDays = (product: Row): { title: string; text: string }[] => {
    const days: { title: string; lines: string[] }[] = [];
    for (const block of arrayValue(product.itinerary_blocks ?? product.itineraryBlocks)) {
        const content = block?.content;
        if (!content || typeof content !== 'object') continue;
        if (block.type === 'dayInfo') {
            const label = plainText(content.dayLabel).replace(/^(\d+)\s*日目.*$/, '$1일차') || `${days.length + 1}일차`;
            days.push({ title: [label, plainText(content.title)].filter(Boolean).join(' '), lines: [plainText(content.description).replace(/\n+/g, ' ')].filter(Boolean) });
        } else if (block.type === 'timeline' && days.length) {
            const line = [plainText(content.time), plainText(content.title)].filter(Boolean).join(' ');
            if (line) days[days.length - 1].lines.push(line);
        }
    }
    return days.slice(0, 30).map(day => ({ title: day.title, text: day.lines.join(' / ') }));
};

/** 상품별 Q&A — 질문과 답이 모두 있는 것만 */
export const productFaqs = (product: Row): { q: string; a: string }[] => arrayValue(product.faqs)
    .map(item => ({ q: plainText(item?.q ?? item?.question), a: plainText(item?.a ?? item?.answer).replace(/\n+/g, ' ') }))
    .filter(item => item.q && item.a).slice(0, 20);

export const faqJsonLd = (faqs: { q: string; a: string }[], canonical: string): Row => ({
    '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${canonical}#faq`,
    mainEntity: faqs.map(faq => ({ '@type': 'Question', name: faq.q, acceptedAnswer: { '@type': 'Answer', text: faq.a } })),
});

const sharedMeta = ({ path, title, description }: { path: string; title: string; description: string }) => ({ [path]: { title: `${title} | ${BRAND.name}`, description } });

/** 로그인해야 열리거나 검색에 내보내지 않는 공개 주소 — sitemap에 넣지 않는다. */
export const UNLISTED_STATIC_PATHS = ['/guide-apply', '/custom-estimate'];
export const PUBLIC_STATIC_META: Record<string, { title: string; description: string }> = {
    '/': { title: SEO_CONSTANTS.TITLE, description: SEO_CONSTANTS.DESCRIPTION },
    '/products': { title: '몽골 여행·몽골 투어 상품 | 몽골리아 은하수', description: '고비사막, 테를지, 홉스굴, 승마 등 몽골 여행 상품을 비교하세요. 상품별 일정, 포함 사항과 원화 가격을 확인하고 한국어로 상담하세요.' },
    [CALENDAR_2027_PATH]: { title: CALENDAR_2027_TITLE, description: CALENDAR_2027_DESCRIPTION },
    '/travel-guide': { title: '몽골 여행 가이드·준비 정보 | 몽골리아 은하수', description: '몽골 여행 전 알아 둘 명소, 일정, 준비물과 현지 정보를 몽골리아 은하수의 여행 가이드에서 확인하세요.' },
    '/travel-guide/lodging': { title: '몽골 여행 숙소 미리보기 | 몽골리아 은하수', description: '몽골리아 은하수 여행에서 묵는 호텔과 게르 캠프를 지역별로 사진과 시설로 미리 둘러보세요.' },
    ...sharedMeta(GUIDE_ALL_SEO),
    ...sharedMeta(GUIDE_BLOG_SEO),
    ...sharedMeta(GUIDE_VIDEOS_SEO),
    ...sharedMeta(QUOTE_INTRO_SEO),
    '/faq': { title: '몽골 여행 자주 묻는 질문 | 몽골리아 은하수', description: '몽골 투어 예약, 준비물, 결제와 취소에 관한 자주 묻는 질문을 확인하세요.' },
    '/reviews': { title: '몽골 여행 고객 후기 | 몽골리아 은하수', description: '몽골리아 은하수 여행 고객의 몽골 투어 후기를 확인하세요.' },
    '/custom-estimate': { title: '몽골 여행 맞춤 견적 | 몽골리아 은하수', description: '몽골 여행 일정과 인원, 희망 지역을 알려 주세요. 요청에 맞춘 몽골 투어 일정과 견적을 상담해 드립니다.' },
    '/travel-mates': { title: '몽골 여행 동행 찾기 | 몽골리아 은하수', description: '몽골 여행 동행을 모집하고 함께 여행할 동행을 찾아보세요.' },
    '/promotions': { title: '몽골 여행 기획전 | 몽골리아 은하수', description: '지역과 테마별 몽골 투어 기획전을 확인하세요.' },
    '/booking-flow': { title: '몽골 투어 예약 안내 | 몽골리아 은하수', description: '상품 선택, 견적 상담, 예약금 입금과 출발 준비까지 몽골 여행 예약 절차를 확인하세요.' },
    '/contact': { title: '몽골 여행 상담 문의 | 몽골리아 은하수', description: '몽골 투어 일정, 예약과 결제에 관한 궁금한 점을 한국어로 문의하세요.' },
    '/terms-of-service': { title: '이용약관 | 몽골리아 은하수', description: '몽골리아 은하수 이용약관입니다.' },
    '/privacy-policy': { title: '개인정보처리방침 | 몽골리아 은하수', description: '몽골리아 은하수 개인정보처리방침입니다.' },
    '/about': { title: '몽골 현지 여행사 소개 | 몽골리아 은하수', description: '한국인 고객을 위한 몽골 현지 여행사 몽골리아 은하수를 소개합니다.' },
    '/guide-apply': { title: '가이드 지원 | 몽골리아 은하수', description: '몽골리아 은하수 가이드 지원 안내입니다.' },
};

const canonicalUrl = (path: string) => `${SEO_CONSTANTS.SITE_URL}${path}`;
const paragraphs = (copy: unknown) => plainText(copy).split('\n').filter(Boolean).map(text => `<p>${escapeHtml(text)}</p>`).join('');
const imageMarkup = (image: unknown, alt: string) => {
    const url = publicImageUrl(image);
    return url ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" width="960" height="600" style="max-width:100%;height:auto" decoding="async">` : '';
};
const itemLinks = (items: Row[], prefix: string, nameKey = 'name') => `<ul>${items.map(item => `<li><a href="${prefix}/${encodedId(item.id)}">${escapeHtml(item[nameKey])}</a>${item.duration ? ` · ${escapeHtml(item.duration)}` : ''}${Number(item.price) > 0 ? ` · ${Number(item.price).toLocaleString('ko-KR')}원부터` : ''}</li>`).join('')}</ul>`;
const pairList = (items: string[][]) => `<ul>${items.map(([name, line]) => `<li><strong>${escapeHtml(name)}</strong> ${escapeHtml(line)}</li>`).join('')}</ul>`;
const outsideLinks = (items: { title: string; href: string }[]) => `<ul>${items.map(item => `<li><a href="${escapeHtml(item.href)}">${escapeHtml(item.title)}</a></li>`).join('')}</ul>`;
const breadcrumbs = (name: string, path: string, section = '몽골 투어 상품', sectionPath = '/products') => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: '홈', item: canonicalUrl('/') },
    { '@type': 'ListItem', position: 2, name: section, item: canonicalUrl(sectionPath) },
    { '@type': 'ListItem', position: 3, name, item: canonicalUrl(path) },
] });

export const fallbackMarkup = (page: PublicPage) => `<main id="public-page-content" style="max-width:1040px;margin:0 auto;padding:40px 24px;font-family:Pretendard,sans-serif;color:#0A1F2E;line-height:1.8"><nav aria-label="주요 메뉴"><a href="/">몽골리아 은하수</a> · <a href="/products">몽골 투어 상품</a> · <a href="/travel-guide">몽골 여행 가이드</a> · <a href="${QUOTE_INTRO_SEO.path}">맞춤 견적</a></nav>${page.body}</main>`;

/** 테마 소개 페이지 링크. 관리자에서 숨기거나 지운 분류는 뺀다(승마는 분류가 아니라 늘 있다). */
const themeLinks = (categories: Row[]) => {
    const links = THEME_LINKS.filter(theme => theme.path === `/category/${HORSE_THEME.id}` || categories.some(category => theme.path === `/category/${category.id}`));
    return `<h2>여행지별 소개</h2><ul>${links.map(theme => `<li><a href="${theme.path}">${escapeHtml(theme.label)}</a></li>`).join('')}</ul>`;
};

/** 목록 문구·링크에 쓰는 칸만 읽는다 — 전체를 읽으면 일정·상세 내용까지 1MB가 넘어 문서가 0.5초쯤 늦어졌다. */
const activeProducts = async (db: PublicDb): Promise<Row[]> =>
    (await db.prepare("SELECT id, name, category, tags, duration, price FROM products WHERE status = 'active' ORDER BY sort_order ASC").all()).results || [];

export async function readPublicPage(db: PublicDb, path: string): Promise<PublicPage> {
    path = path.replace(/\/+$/, '') || '/';
    const meta = PUBLIC_STATIC_META[path] ?? { title: SEO_CONSTANTS.TITLE, description: SEO_CONSTANTS.DESCRIPTION };
    const page: PublicPage = { ...meta, canonical: canonicalUrl(path), image: canonicalUrl(SEO_CONSTANTS.OG_IMAGE), robots: 'index, follow, max-image-preview:large', status: 200, jsonLd: [], body: '' };
    if (isPrivateSeoPath(path)) return { ...page, robots: 'noindex, nofollow' };
    if (path === CALENDAR_2027_PATH) {
        page.image = canonicalUrl(CALENDAR_2027_IMAGE);
        page.body = `<h1>${escapeHtml(CALENDAR_2027_HEADING)}</h1>${paragraphs(page.description)}${imageMarkup(page.image, CALENDAR_2027_HEADING)}`;
        return page;
    }
    const missing = () => ({ ...page, title: '페이지를 찾을 수 없습니다 | 몽골리아 은하수', description: '요청하신 페이지를 찾을 수 없습니다.', robots: 'noindex, follow', status: 404, body: '<h1>페이지를 찾을 수 없습니다</h1><p><a href="/products">몽골 투어 상품 보기</a></p>' });
    const decodedId = (match: RegExpMatchArray) => { try { return decodeURIComponent(match[1]); } catch { return ''; } };
    const productMatch = path.match(/^\/products\/([^/]+)$/);
    if (productMatch) {
        const productId = decodedId(productMatch);
        const [product, reviews] = await Promise.all([
            db.prepare('SELECT * FROM products WHERE id = ?').bind(productId).first() as Promise<Row | null>,
            // 후기 표가 없는 환경(견적 표만 있는 DB)에서도 상품 화면은 열려야 한다.
            db.prepare('SELECT user_name, rating, title, content, created_at FROM reviews WHERE product_id = ? AND is_approved = 1 ORDER BY created_at DESC').bind(productId).all()
                .then((res: { results?: Row[] }) => res.results || [], () => []) as Promise<Row[]>,
        ]);
        if (!product || !['active', 'soldout'].includes(product.status)) return missing();
        // 제목·설명은 등록된 값(기간·지역·가격·포함 사항)만으로 만든다. 없는 내용을 지어내지 않는다.
        page.title = productTitle(product);
        page.description = productDescription(product);
        page.image = publicProductImages(product)[0] || page.image;
        page.canonical = canonicalUrl(productPath(product));
        const days = productDays(product);
        const faqs = productFaqs(product);
        const rated = reviews.filter(review => Number(review.rating) >= 1 && Number(review.rating) <= 5);
        const productLd = productJsonLd(product, page.canonical);
        if (days.length) productLd.itinerary = { '@type': 'ItemList', numberOfItems: days.length, itemListElement: days.map((day, index) => ({ '@type': 'ListItem', position: index + 1, name: day.title, ...(day.text ? { description: day.text.slice(0, 300) } : {}) })) };
        // 별점은 승인된 실제 후기가 있을 때만 싣는다.
        if (rated.length) {
            productLd.aggregateRating = { '@type': 'AggregateRating', ratingValue: Math.round((rated.reduce((sum, review) => sum + Number(review.rating), 0) / rated.length) * 10) / 10, reviewCount: rated.length, bestRating: 5, worstRating: 1 };
            productLd.review = rated.slice(0, 5).map(review => ({ '@type': 'Review', author: { '@type': 'Person', name: plainText(review.user_name) || '여행 고객' }, reviewRating: { '@type': 'Rating', ratingValue: Number(review.rating), bestRating: 5, worstRating: 1 },
                ...(plainText(review.title) ? { name: plainText(review.title) } : {}), reviewBody: plainText(review.content).slice(0, 500), ...(validLastmod(review.created_at) ? { datePublished: validLastmod(review.created_at) } : {}) }));
        }
        page.jsonLd = [productLd, breadcrumbs(product.name, productPath(product))];
        if (faqs.length) page.jsonLd.push(faqJsonLd(faqs, page.canonical));
        page.body = `<article><h1>${escapeHtml(product.name)}</h1>${imageMarkup(page.image, product.name)}${paragraphs(product.description)}<dl><dt>여행 기간</dt><dd>${escapeHtml(product.duration)}</dd><dt>여행 가격</dt><dd>${Number(product.price) > 0 ? `${Number(product.price).toLocaleString('ko-KR')}원부터` : '견적 문의'}</dd></dl>`;
        if (days.length) page.body += `<h2>일정</h2><ol>${days.map(day => `<li><h3>${escapeHtml(day.title)}</h3>${day.text ? `<p>${escapeHtml(day.text)}</p>` : ''}</li>`).join('')}</ol>`;
        for (const [field, title] of [['included', '포함 사항'], ['excluded', '불포함 사항']]) {
            const values = arrayValue(product[field]).filter(value => typeof value === 'string');
            if (values.length) page.body += `<h2>${title}</h2><ul>${values.map(value => `<li>${escapeHtml(plainText(value))}</li>`).join('')}</ul>`;
        }
        if (faqs.length) page.body += `<h2>자주 묻는 질문</h2><dl>${faqs.map(faq => `<dt>${escapeHtml(faq.q)}</dt><dd>${escapeHtml(faq.a)}</dd>`).join('')}</dl>`;
        if (rated.length) page.body += `<h2>여행 후기</h2><ul>${rated.slice(0, 5).map(review => `<li>${escapeHtml(plainText(review.title) || plainText(review.content).slice(0, 60))} · 별점 ${Number(review.rating)}점<p>${escapeHtml(plainText(review.content).slice(0, 300))}</p></li>`).join('')}</ul>`;
        page.body += `<p><a href="${QUOTE_INTRO_SEO.path}">몽골 여행 상담·맞춤 견적 요청</a></p></article>`;
        return page;
    }
    const articleMatch = path.match(/^\/travel-guide\/([^/]+)$/);
    if (articleMatch && !PUBLIC_STATIC_META[path]) {
        const article = await db.prepare('SELECT * FROM magazines WHERE id = ?').bind(decodedId(articleMatch)).first();
        if (!article || !isPublishedMagazine(article)) return missing();
        page.title = `${article.title} | ${BRAND.name} 여행 가이드`;
        page.description = plainText(article.subtitle || article.description || article.content).slice(0, 160);
        page.image = publicImageUrl(article.thumbnail || article.image) || page.image;
        page.canonical = canonicalUrl(`/travel-guide/${encodedId(article.id)}`);
        page.jsonLd = [{ '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': `${page.canonical}#article`, headline: article.title, description: page.description,
            image: [page.image], datePublished: validLastmod(article.created_at), dateModified: validLastmod(article.updated_at || article.created_at),
            author: { '@type': article.author ? 'Person' : 'Organization', name: article.author || BRAND.name },
            publisher: { '@type': 'Organization', name: BRAND.name, logo: { '@type': 'ImageObject', url: canonicalUrl('/favicon.png') } },
            mainEntityOfPage: { '@type': 'WebPage', '@id': page.canonical }, inLanguage: 'ko',
        }, breadcrumbs(article.title, `/travel-guide/${encodedId(article.id)}`, '몽골 여행 가이드', '/travel-guide')];
        page.body = `<article><h1>${escapeHtml(article.title)}</h1>${paragraphs(article.subtitle || article.description)}${imageMarkup(page.image, article.title)}${article.author ? `<p>글: ${escapeHtml(article.author)}</p>` : ''}${paragraphs(article.content)}</article>`;
        if (String(article.id) === CALENDAR_2027_ARTICLE_ID) {
            page.body += `<p><a href="${CALENDAR_2027_PATH}">${escapeHtml(CALENDAR_2027_LINK_LABEL)}</a></p>`;
        }
        return page;
    }
    const categoryMatch = path.match(/^\/category\/([^/]+)$/);
    if (categoryMatch) {
        const id = decodedId(categoryMatch);
        // 승마는 관리자 카테고리가 아니라 코드에 있는 테마다
        const [row, rows] = await Promise.all([
            db.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first() as Promise<Row | null>,
            activeProducts(db),
        ]);
        const category: Row | null = row || (id === HORSE_THEME.id ? HORSE_THEME : null);
        if (!category || category.is_active === 0 || category.is_active === false || !['product', '', null, undefined].includes(category.type) || category.id === 'all') return missing();
        const products = categoryProducts(rows, category);
        const theme = Object.hasOwn(THEME_SEO, category.id) ? THEME_SEO[category.id] : undefined;
        page.title = `${theme?.title || `${category.name} 몽골 여행·투어`} | ${BRAND.name}`;
        page.description = theme?.description || plainText(category.landing_hero_subtitle || category.description || `${category.name} 몽골 투어 상품을 확인하세요.`).slice(0, 160);
        page.image = publicImageUrl(THEME_SHARE_IMAGES[category.id] || arrayValue(category.landing_hero_images)[0] || category.landing_hero_image || category.image) || page.image;
        page.canonical = canonicalUrl(`/category/${encodedId(category.id)}`);
        // 테마 소개 페이지는 상품이 없어도 소개 내용이 있다. 그 밖의 빈 분류만 검색에서 뺀다.
        if (!products.length && !theme) page.robots = 'noindex, follow';
        page.jsonLd = [breadcrumbs(category.name, `/category/${encodedId(category.id)}`), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: page.title, description: page.description, url: page.canonical, inLanguage: 'ko' }];
        page.body = `<h1>${escapeHtml(theme?.heading || category.landing_hero_title || category.name)}</h1>${paragraphs(page.description)}`;
        if (theme) page.body += `<h2>${escapeHtml(theme.listTitle)}</h2>${pairList(theme.list)}`;
        if (products.length) page.body += `${theme ? '<h2>투어 상품</h2>' : ''}${itemLinks(products, '/products')}`;
        if (theme) page.body += `<p><a href="${QUOTE_INTRO_SEO.path}">몽골 여행 상담·맞춤 견적 요청</a></p>`;
        return page;
    }
    const promotionMatch = path.match(/^\/promotions\/([^/]+)$/);
    if (promotionMatch) {
        const [promotion, active] = await Promise.all([
            db.prepare('SELECT * FROM promotions WHERE id = ?').bind(decodedId(promotionMatch)).first() as Promise<Row | null>,
            activeProducts(db),
        ]);
        if (!promotion || ![1, true].includes(promotion.is_active)) return missing();
        page.title = `${promotion.title} | ${BRAND.name}`;
        page.description = plainText(promotion.subtitle || promotion.title).slice(0, 160);
        page.image = publicImageUrl(promotion.image) || page.image;
        const ids = arrayValue(promotion.product_ids);
        const products = active.filter(product => ids.includes(product.id));
        page.body = `<h1>${escapeHtml(promotion.title)}</h1>${paragraphs(promotion.subtitle)}${imageMarkup(promotion.image, promotion.title)}${itemLinks(products, '/products')}`;
        page.jsonLd = [breadcrumbs(promotion.title, path, '몽골 여행 기획전', '/promotions')];
        return page;
    }
    if (!PUBLIC_STATIC_META[path]) {
        // Public user-generated detail routes have their own API; exclude them until their pages render.
        if (/^\/(?:reviews|travel-mates)\/[^/]+$/.test(path)) return { ...page, robots: 'noindex, follow' };
        return missing();
    }
    if (path === '/' || path === '/products') {
        const [products, categoryRows] = await Promise.all([activeProducts(db), db.prepare("SELECT * FROM categories WHERE (is_active = 1 OR is_active IS NULL) AND (type = 'product' OR type IS NULL OR type = '') AND id != 'all' ORDER BY sort_order ASC").all()]);
        const categories = categoryRows.results || [];
        page.body = `<h1>${escapeHtml(path === '/' ? '몽골 여행·몽골 투어 전문 현지 여행사 몽골리아 은하수' : '몽골 여행·몽골 투어 상품')}</h1>${paragraphs(page.description)}<h2>지역·테마별 몽골 여행</h2>${itemLinks(categories.filter(category => products.some(product => matchesCategory(product, category))), '/category')}${themeLinks(categories)}<h2>몽골 투어 상품</h2>${itemLinks(products.slice(0, 100), '/products')}`;
        page.jsonLd = [{ '@context': 'https://schema.org', '@type': path === '/' ? 'WebSite' : 'CollectionPage', '@id': `${page.canonical}#${path === '/' ? 'website' : 'collection'}`, name: page.title, url: page.canonical, inLanguage: 'ko' }];
        if (path === '/') {
            page.jsonLd.push({ '@context': 'https://schema.org', '@type': 'TravelAgency', '@id': `${SEO_CONSTANTS.SITE_URL}/#organization`,
                name: BRAND.name, alternateName: BRAND.nameEn, url: SEO_CONSTANTS.SITE_URL, logo: canonicalUrl('/favicon.png'), image: page.image,
                telephone: COMPANY_INFO.phoneKR, email: COMPANY_INFO.email, description: page.description,
                address: { '@type': 'PostalAddress', streetAddress: COMPANY_INFO.addressJa, addressLocality: '울란바토르', addressCountry: 'MN' },
                areaServed: { '@type': 'Country', name: '몽골' }, knowsLanguage: ['ko', 'mn'], sameAs: [KAKAO_CHANNEL_URL],
            });
            page.body += `<footer><p>${escapeHtml(BRAND.name)} · ${escapeHtml(COMPANY_INFO.addressJa)}</p><p><a href="tel:${escapeHtml(COMPANY_INFO.phoneKR)}">${escapeHtml(COMPANY_INFO.phoneKR)}</a> · <a href="mailto:${escapeHtml(COMPANY_INFO.email)}">${escapeHtml(COMPANY_INFO.email)}</a></p></footer>`;
        }
    } else if (path === '/travel-guide') {
        const articles = (await readMagazineRows(db, 'created_at DESC')).filter(isPublishedMagazine);
        page.body = `<h1>몽골 여행 가이드</h1>${paragraphs(page.description)}${itemLinks(articles.slice(0, 100), '/travel-guide', 'title')}`;
    } else if (path === GUIDE_ALL_SEO.path) {
        const articles = (await readMagazineRows(db, 'created_at DESC')).filter(isPublishedMagazine);
        page.body = `<h1>몽골 여행 전체 가이드</h1>${paragraphs(page.description)}${itemLinks(articles, '/travel-guide', 'title')}`;
    } else if (path === GUIDE_BLOG_SEO.path || path === GUIDE_VIDEOS_SEO.path) {
        // 화면과 같은 목록(관리자 ‘여행 가이드 관리’). 저장한 적이 없거나 읽지 못하면 화면처럼 처음 목록을 쓴다.
        const saved: Row | null = await db.prepare('SELECT value FROM settings WHERE key = ?').bind(GUIDE_MEDIA_KEY).first().catch(() => null);
        const media = visibleGuideMedia(parseGuideMedia(saved?.value));
        page.body = path === GUIDE_BLOG_SEO.path
            ? `<h1>몽골 여행 블로그 여행기</h1>${paragraphs(page.description)}${outsideLinks(media.blogs)}`
            : `<h1>영상으로 보는 몽골</h1>${paragraphs(page.description)}${outsideLinks([
                ...Object.values(media.videos).flat().map(video => ({ title: video.title, href: videoLink(video.id) })),
                ...Object.values(media.shorts).flat().map(video => ({ title: video.title, href: shortLink(video.id) })),
            ])}`;
    } else if (path === QUOTE_INTRO_SEO.path) {
        page.body = `<h1>몽골 여행 무료 견적</h1>${paragraphs(page.description)}<h2>단독투어가 특별한 이유</h2>${pairList(QUOTE_INTRO_SEO.reasons)}<h2>견적 요청 순서</h2><ol>${QUOTE_INTRO_SEO.steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol><p><a href="/custom-estimate">무료 견적 받기</a></p>`;
        page.jsonLd = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
            { '@type': 'ListItem', position: 1, name: '홈', item: canonicalUrl('/') },
            { '@type': 'ListItem', position: 2, name: '맞춤 견적', item: page.canonical },
        ] }];
    } else if (path === '/custom-estimate') {
        // 로그인해야 열리는 요청서다. 검색에는 소개 화면(/custom-estimate/intro)을 내보낸다.
        page.robots = 'noindex, follow';
        page.body = `<h1>몽골 여행 맞춤 견적</h1>${paragraphs(page.description)}<p><a href="${QUOTE_INTRO_SEO.path}">맞춤 견적 소개 보기</a></p>`;
    } else if (path === '/faq') {
        // 등록된 질문·답을 본문과 FAQ 구조화 정보로 싣는다. 표가 없거나 비어 있으면 제목만 남는다.
        const rows: Row[] = await db.prepare('SELECT question, answer FROM faqs WHERE is_active = 1 OR is_active IS NULL ORDER BY sort_order ASC').all()
            .then((res: { results?: Row[] }) => res.results || [], () => []);
        const faqs = rows.map(row => ({ q: plainText(row.question), a: plainText(row.answer).replace(/\n+/g, ' ') })).filter(faq => faq.q && faq.a).slice(0, 100);
        page.body = `<h1>몽골 여행 자주 묻는 질문</h1>${paragraphs(page.description)}${faqs.length ? `<dl>${faqs.map(faq => `<dt>${escapeHtml(faq.q)}</dt><dd>${escapeHtml(faq.a)}</dd>`).join('')}</dl>` : ''}`;
        if (faqs.length) page.jsonLd = [faqJsonLd(faqs, page.canonical)];
    } else if (path === '/reviews') {
        const rows: Row[] = await db.prepare('SELECT product_id, product_name, rating, title, content FROM reviews WHERE is_approved = 1 ORDER BY created_at DESC LIMIT 50').all()
            .then((res: { results?: Row[] }) => res.results || [], () => []);
        page.body = `<h1>몽골 여행 고객 후기</h1>${paragraphs(page.description)}${rows.length ? `<ul>${rows.map(row => `<li>${row.product_id ? `<a href="/products/${encodedId(row.product_id)}">${escapeHtml(plainText(row.product_name) || '몽골 투어')}</a> · ` : ''}${escapeHtml(plainText(row.title))} · 별점 ${Number(row.rating) || 0}점<p>${escapeHtml(plainText(row.content).slice(0, 300))}</p></li>`).join('')}</ul>` : ''}`;
    }
    return page;
}
