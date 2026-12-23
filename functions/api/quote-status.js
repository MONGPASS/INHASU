/* Cloudflare Pages Function · GET /api/quote-status
   맞춤 견적 소개의 ‘견적 진행 현황’ 공개 목록. 읽기만 하며, 가리는 규칙은 functions/lib/quoteStatusFeed.mjs 한 곳에 있다. */
import { isPreviewHost, readQuoteFeed, sampleQuoteFeed } from '../lib/quoteStatusFeed.mjs';

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });

export async function onRequestGet({ request, env }) {
  if (isPreviewHost(new URL(request.url).hostname)) return json({ ok: true, ...sampleQuoteFeed() });
  try {
    return json({ ok: true, ...await readQuoteFeed(env.DB) });
  } catch {
    // 오류 글에 저장 내용이 섞일 수 있어 그대로 내보내지 않는다.
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
