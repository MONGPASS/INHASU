import { Hono } from 'hono';
import { requireAdmin, hasAdminSession } from '../lib/adminAuth';
import { isPublishedMagazine } from '../../src/constants/seo';

const app = new Hono<{ Bindings: Env }>();

// New articles start as drafts. A flag-free edit keeps the stored publication
// decision, including a hidden legacy flag; an explicit publish updates both flags.
const publicationValue = (input: any, existing?: any): 0 | 1 => {
    const decision = input.is_published != null ? { is_published: input.is_published }
        : input.is_active != null ? { is_active: input.is_active }
        : (existing || {});
    return isPublishedMagazine(decision) ? 1 : 0;
};

/** 목록 순서: 0 이상 정수(order 또는 sort_order로 받는다) */
const orderValue = (input: any, fallback: number): number => {
    const raw = input.sort_order ?? input.order;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
};
/** 태그: 쉼표로 나눈 글자(배열도 받는다), 200자까지 */
const tagValue = (raw: unknown, fallback: string): string => {
    if (raw == null) return '';
    const text = Array.isArray(raw) ? raw.map(String).join(', ') : typeof raw === 'string' ? raw : fallback;
    return text.trim().slice(0, 200);
};

const hasLegacyPublicationColumn = async (db: any): Promise<boolean> => {
    const columns = await db.prepare('PRAGMA table_info(magazines)').all();
    return (columns.results || []).some((column: any) => column.name === 'is_active');
};

/**
 * Extract `src` from a pasted Google Maps iframe HTML, or pass through
 * a raw URL. Anything else returns null so the frontend can hide the map.
 */
const sanitizeEmbedUrl = (raw: string | null | undefined): string | null => {
    if (!raw) return null;
    const v = String(raw).trim();
    if (!v) return null;
    const srcMatch = v.match(/src=["']([^"']+)["']/i);
    const url = srcMatch ? srcMatch[1] : v;
    if (!/^https?:\/\//i.test(url)) return null;
    if (!/google\.com\/maps/i.test(url)) return null;
    return url;
};

// 목록 화면용 칸 — 본문(content)은 글마다 사진이 통째로 들어 있을 수 있어 빼고 내려 준다
const SUMMARY_COLUMNS = 'id, title, subtitle, thumbnail, category, author, is_published, sort_order, is_featured, tag, created_at, updated_at';

// GET /api/magazines (?summary=1이면 본문을 뺀 목록)
app.get('/', async (c) => {
    const db = c.env.DB;
    try {
        const fields = c.req.query('summary') === '1'
            ? `${SUMMARY_COLUMNS}${await hasLegacyPublicationColumn(db) ? ', is_active' : ''}`
            : '*';
        const result = await db.prepare(`SELECT ${fields}, sort_order AS "order" FROM magazines ORDER BY sort_order ASC, created_at DESC`).all();
        const admin = await hasAdminSession(c);
        c.header('Cache-Control', 'private, no-store');
        return c.json(admin ? result.results : (result.results || []).filter(isPublishedMagazine));
    } catch (e: any) {
        return c.json({ error: e.message }, 500);
    }
});

// 이보다 긴 본문은 사진이 글자로 통째로 들어간 글이다 — 서버가 못 버티므로 본문 검색에서만 뺀다(제목·요약으로는 찾는다)
const SEARCH_BODY_LIMIT = 300_000;

// GET /api/magazines/search-text — 여행 가이드 검색용. 본문에서 태그를 뺀 글자만 준다(/:id보다 먼저 등록)
app.get('/search-text', async (c) => {
    const db = c.env.DB;
    try {
        const legacy = await hasLegacyPublicationColumn(db) ? ', is_active' : '';
        const result = await db.prepare(`SELECT id, is_published${legacy}, CASE WHEN length(content) > ${SEARCH_BODY_LIMIT} THEN '' ELSE content END AS content FROM magazines`).all();
        c.header('Cache-Control', 'private, no-store');
        return c.json((result.results || []).filter(isPublishedMagazine).map((row: any) => ({
            id: row.id,
            text: String(row.content || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(),
        })));
    } catch (e: any) {
        return c.json({ error: e.message }, 500);
    }
});

// GET /api/magazines/:id
app.get('/:id', async (c) => {
    const id = c.req.param('id');
    const db = c.env.DB;
    try {
        const result = await db.prepare('SELECT *, sort_order AS "order" FROM magazines WHERE id=?').bind(id).first();
        if (!result) return c.json({ error: 'Not found' }, 404);
        if (!isPublishedMagazine(result) && !(await hasAdminSession(c))) return c.json({ error: 'Not found' }, 404);
        c.header('Cache-Control', 'private, no-store');
        return c.json(result);
    } catch (e: any) {
        return c.json({ error: e.message }, 500);
    }
});

// POST /api/magazines
app.post('/', requireAdmin, async (c) => {
    const data = await c.req.json();
    const db = c.env.DB;
    const id = data.id || crypto.randomUUID();
    const mapEmbedUrl = sanitizeEmbedUrl(data.map_embed_url ?? data.mapEmbedUrl);
    const locationHours = typeof data.location_hours === 'string'
        ? data.location_hours
        : (data.location_hours ? JSON.stringify(data.location_hours) : null);
    try {
        const published = publicationValue(data);
        const legacy = await hasLegacyPublicationColumn(db);
        await db.prepare(
            `INSERT INTO magazines
                (id, title, subtitle, content, thumbnail, category, author, author_image, is_published,
                 location_name, location_address, location_phone, location_website,
                 location_hours, map_embed_url, map_query, sort_order, is_featured, tag${legacy ? ', is_active' : ''})
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${legacy ? ', ?' : ''})`
        ).bind(
            id,
            data.title,
            data.subtitle || '',
            data.content || '',
            data.thumbnail || '',
            data.category || '',
            data.author || '',
            data.author_image ?? data.authorImage ?? null,
            published,
            data.location_name ?? data.locationName ?? null,
            data.location_address ?? data.locationAddress ?? null,
            data.location_phone ?? data.locationPhone ?? null,
            data.location_website ?? data.locationWebsite ?? null,
            locationHours,
            mapEmbedUrl,
            data.map_query ?? data.mapQuery ?? null,
            orderValue(data, 0),
            data.is_featured ?? data.isFeatured ? 1 : 0,
            tagValue(data.tag, ''),
            ...(legacy ? [published] : []),
        ).run();
        return c.json({ id, ...data, is_published: published, ...(legacy ? { is_active: published } : {}) });
    } catch (e: any) {
        return c.json({ error: e.message }, 500);
    }
});

// PUT /api/magazines/:id
// 보낸 칸만 바꾼다. 빠진 칸은 저장된 값을 그대로 둔다(순서만·카테고리만 바꾸는 요청도 다른 내용을 지우지 않는다).
app.put('/:id', requireAdmin, async (c) => {
    const id = c.req.param('id');
    const data = await c.req.json();
    const db = c.env.DB;
    const has = (...keys: string[]) => keys.some((key) => Object.prototype.hasOwnProperty.call(data, key));
    const pick = (keys: string[], fallback: any) => { for (const key of keys) if (Object.prototype.hasOwnProperty.call(data, key)) return data[key]; return fallback; };
    try {
        const existing: any = await db.prepare('SELECT * FROM magazines WHERE id=?').bind(id).first();
        if (!existing) return c.json({ error: 'Not found' }, 404);
        const published = publicationValue(data, existing);
        const legacy = Object.prototype.hasOwnProperty.call(existing, 'is_active');
        const title = pick(['title'], existing.title);
        if (typeof title !== 'string' || !title.trim()) return c.json({ error: '제목을 입력해 주세요.' }, 400);
        const locationHours = has('location_hours', 'locationHours')
            ? (() => { const v = pick(['location_hours', 'locationHours'], null); return typeof v === 'string' ? v : (v ? JSON.stringify(v) : null); })()
            : existing.location_hours ?? null;
        const mapEmbedUrl = has('map_embed_url', 'mapEmbedUrl') ? sanitizeEmbedUrl(pick(['map_embed_url', 'mapEmbedUrl'], null)) : existing.map_embed_url ?? null;
        await db.prepare(
            `UPDATE magazines SET
                title=?, subtitle=?, content=?, thumbnail=?, category=?, author=?, author_image=?, is_published=?,
                location_name=?, location_address=?, location_phone=?, location_website=?,
                location_hours=?, map_embed_url=?, map_query=?, sort_order=?, is_featured=?, tag=?${legacy ? ', is_active=?' : ''},
                updated_at=datetime('now')
             WHERE id=?`
        ).bind(
            title,
            pick(['subtitle'], existing.subtitle) ?? '',
            pick(['content'], existing.content) ?? '',
            pick(['thumbnail'], existing.thumbnail) ?? '',
            pick(['category'], existing.category) ?? '',
            pick(['author'], existing.author) ?? '',
            pick(['author_image', 'authorImage'], existing.author_image) ?? null,
            published,
            pick(['location_name', 'locationName'], existing.location_name) ?? null,
            pick(['location_address', 'locationAddress'], existing.location_address) ?? null,
            pick(['location_phone', 'locationPhone'], existing.location_phone) ?? null,
            pick(['location_website', 'locationWebsite'], existing.location_website) ?? null,
            locationHours,
            mapEmbedUrl,
            pick(['map_query', 'mapQuery'], existing.map_query) ?? null,
            has('order', 'sort_order') ? orderValue(data, Number(existing.sort_order) || 0) : Number(existing.sort_order) || 0,
            has('is_featured', 'isFeatured') ? (pick(['is_featured', 'isFeatured'], 0) ? 1 : 0) : (existing.is_featured ? 1 : 0),
            has('tag') ? tagValue(data.tag, existing.tag ?? '') : existing.tag ?? null,
            ...(legacy ? [published] : []),
            id,
        ).run();
        return c.json({ success: true });
    } catch (e: any) {
        return c.json({ error: e.message }, 500);
    }
});

// DELETE /api/magazines/:id
app.delete('/:id', requireAdmin, async (c) => {
    const id = c.req.param('id');
    const db = c.env.DB;
    try {
        await db.prepare('DELETE FROM magazines WHERE id=?').bind(id).run();
        return c.json({ success: true });
    } catch (e: any) {
        return c.json({ error: e.message }, 500);
    }
});

export default app;
