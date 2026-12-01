/** 네이버 블로그 제목 불러오기(api/link-preview.ts)의 순수 함수 — 테스트가 바로 불러 쓴다. */

/** 네이버 블로그 글 주소 → 모바일 글 주소. 네이버 블로그 글이 아니면 ''. */
export function naverMobileUrl(input: string): string {
    let url: URL;
    try { url = new URL(input.trim()); } catch { return ''; }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (!['blog.naver.com', 'm.blog.naver.com'].includes(url.hostname)) return '';
    let blogId = '', logNo = '';
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && /^\d+$/.test(parts[1])) [blogId, logNo] = parts;
    else if (/PostView\.(naver|nhn)$/i.test(url.pathname)) { blogId = url.searchParams.get('blogId') || ''; logNo = url.searchParams.get('logNo') || ''; }
    if (!/^[A-Za-z0-9_-]{2,40}$/.test(blogId) || !/^\d{5,20}$/.test(logNo)) return '';
    return `https://m.blog.naver.com/${blogId}/${logNo}`;
}

const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** html에서 <meta property="og:xxx" content="..."> 값 */
export function metaContent(html: string, property: string): string {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${property}["'][^>]*>`, 'i');
    const tag = html.match(re)?.[0] || '';
    return decode(tag.match(/content=["']([^"']*)["']/i)?.[1] || '').trim();
}
/** ‘제목 : 네이버 블로그’ 꼬리 빼기 */
export const cleanNaverTitle = (title: string) => title.replace(/\s*[:|]\s*네이버\s*블로그\s*$/, '').trim();
