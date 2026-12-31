import { SEO_CONSTANTS } from '../src/constants/seo.ts';
import { contactDatabase } from './lib/contactVault.ts';

export async function onRequest(context) {
  // 고객 연락처 칸은 저장할 때 암호화하고 읽을 때 되돌린다(functions/lib/contactVault.ts). 아래 모든 API가 이 DB를 쓴다.
  if (context.env?.DB) context.env.DB = contactDatabase(context.env.DB, context.env);
  const requestUrl = new URL(context.request.url);
  const canonical = new URL(SEO_CONSTANTS.SITE_URL);
  let response;
  if (requestUrl.hostname === `www.${canonical.hostname}`) {
    // This is a public production alias, not a preview host. Keep methods and customer link queries.
    const target = new URL(canonical.origin);
    target.pathname = requestUrl.pathname;
    target.search = requestUrl.search;
    response = new Response(null, { status: 308, headers: { Location: target.href } });
  } else response = await context.next();
  const headers = new Headers(response.headers);
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  const pathname = requestUrl.pathname;
  if (/^\/api\/(file|my|documents|requests|admin|auth|customer-access|quotes|reservations|travelers|sign|deposit)(?:\/|$)/.test(pathname)) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  // Keep cache headers only for successful public raster-image responses. This never
  // includes /api/file, private quote attachments, JSON APIs or failed image lookups.
  const publicImage = /^\/api\/(images|img)\/.+/.test(pathname) &&
    (response.status === 200 || response.status === 304) &&
    /^image\/(jpeg|png|webp|gif|avif|heic|heif)$/.test(headers.get("Content-Type") || "") &&
    /^public(?:,|$)/.test(headers.get("Cache-Control") || "");
  if (pathname.startsWith("/api/") && !publicImage) headers.set("Cache-Control", "no-store");
  const contentType = headers.get("Content-Type") || "";
  if (response.status === 200 && !contentType.includes("text/html")) {
    // 빌드가 내용 해시를 이름에 넣은 파일(/assets/index-AbCd1234.js)은 바뀌면 이름도 바뀐다. 다시 올 때 서버에 묻지 않는다.
    if (/^\/assets\/[^/]+-[\w-]{8}\.(?:js|css|webp|png|jpe?g|svg|woff2)$/.test(pathname)) {
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
    } else if (/^\/(?:img|fonts)\//.test(pathname) && /^(?:image|font)\//.test(contentType)) {
      // 이름이 그대로인 사이트 사진: 4시간 뒤에는 저장된 것을 바로 보여 주면서 뒤에서 새 파일을 확인한다.
      headers.set("Cache-Control", "public, max-age=14400, stale-while-revalidate=604800");
    }
  }
  return new Response(response.body, { status:response.status, statusText:response.statusText, headers });
}
