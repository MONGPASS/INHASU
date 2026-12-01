import { Hono } from 'hono';
import { requireAdmin } from '../lib/adminAuth';
import { cleanNaverTitle, metaContent, naverMobileUrl } from '../lib/linkPreview';

/**
 * 관리자 ‘여행 가이드 관리’에서 네이버 블로그 주소를 붙여 넣으면 글 제목을 채워 준다(2026-12-01).
 * GET /api/link-preview?url=https://blog.naver.com/{아이디}/{글번호}  (관리자만)
 * → { title, image }  — 네이버 블로그 모바일 글(m.blog.naver.com)의 og:title·og:image를 읽는다.
 * 다른 주소로 새어 나가지 않게 네이버 블로그 주소만 받는다(블로그 아이디·글 번호 모양도 검사).
 */
const app = new Hono<{ Bindings: Env }>();

app.get('/', requireAdmin, async (c) => {
    const target = naverMobileUrl(c.req.query('url') || '');
    if (!target) return c.json({ error: '네이버 블로그 글 주소가 아니에요' }, 400);
    try {
        const res = await fetch(target, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; InhasuLinkPreview/1.0)', Accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(8000) });
        if (!res.ok) return c.json({ error: `블로그 글을 읽지 못했어요 (${res.status})` }, 502);
        // 넘겨주기(redirect)로 네이버 밖으로 나갔으면 읽지 않는다
        if (res.url && !/(^|\.)naver\.com$/.test(new URL(res.url).hostname)) return c.json({ error: '블로그 글을 읽지 못했어요' }, 502);
        const html = (await res.text()).slice(0, 400_000);
        const title = cleanNaverTitle(metaContent(html, 'og:title'));
        const image = metaContent(html, 'og:image');
        if (!title) return c.json({ error: '글 제목을 찾지 못했어요' }, 404);
        return c.json({ title, image: /^https:\/\//.test(image) ? image : '' });
    } catch {
        return c.json({ error: '블로그 글을 읽지 못했어요' }, 502);
    }
});

export default app;
