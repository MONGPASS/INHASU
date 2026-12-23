import { publicLodge } from "../_lodging.mjs";
/* ═══════════════════════════════════════════════════════════
   Cloudflare Pages Function · /api/data/:key
   ---------------------------------------------------------------
   관리자가 편집하는 "콘텐츠 라이브러리"를 서버(D1)에 영구 저장합니다.
   지금까지 명소·코스·일정은 브라우저 localStorage에만 있어서
   다른 기기/브라우저에서는 사라졌습니다. 이제 서버에 보관됩니다.

   GET  /api/data/:key            → 저장된 JSON 반환 (공개 읽기)
   PUT  /api/data/:key?token=…    → JSON 저장 (관리자 토큰 필요)

   허용 key: spots, spot_cats, courses, snippets, snippet_cats,
             guides, lodges, lodge_cats, vehicles (예약관리 리소스)
   ═══════════════════════════════════════════════════════════ */

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

const ALLOWED = ["spots", "spot_cats", "courses", "snippets", "snippet_cats", "guides", "drivers", "lodges", "lodge_cats", "vehicles"];

const comfortScore = value => {
  const n = Math.round(Number(value));
  return value !== "" && value != null && Number.isFinite(n) && n >= 1 && n <= 5 ? n : 0;
};

function quoteVehicleCatalog(library) {
  const text = value => typeof value === "string" ? value.trim() : "";
  return Object.entries(library || {}).flatMap(([name, row]) => {
    if (!name.trim() || !row || typeof row !== "object" || Array.isArray(row)) return [];
    const photos = [row.img, ...(Array.isArray(row.imgs) ? row.imgs : []), ...(Array.isArray(row.images) ? row.images : [])];
    return [{
      name: name.trim(), seats: typeof row.seats === "number" ? String(row.seats) : text(row.seats),
      luggage: text(row.luggage), description: text(row.desc ?? row.description),
      // 견적서 차량 안내: 편의성 별점(1~5)·추천 대상·추천 여행지.
      comfort: comfortScore(row.comfort), recommendFor: text(row.recommendFor), recommendPlaces: text(row.recommendPlaces),
      // 몽골리아 은하수 기본 차량(관리자 등록 정보에서 지정) — 모든 견적서에 표시.
      standard: row.standard === true || row.standard === "1",
      // 리소스 관리 화면에서 고객용으로 지정한 대표 사진과 추가 사진 두 장.
      photos: [...new Set(photos.map(text).filter(Boolean))].slice(0, 3),
    }];
  });
}

// kv 테이블은 없으면 자동으로 만듭니다(별도 마이그레이션 불필요).
async function ensureTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS kv (
       k TEXT PRIMARY KEY,
       v TEXT,
       updated_at TEXT
     )`
  ).run();
}

// ── 읽기 (공개) ──
export async function onRequestGet({ request, params, env }) {
  const key = params.key;
  if (!ALLOWED.includes(key)) return json({ ok: false, error: "unknown key" }, 404);
  try {
    // 표가 있는지 먼저 확인하느라 DB를 두 번 다녀오지 않는다. 읽기가 실패할 때만 표를 만들고 다시 읽는다.
    const read = () => env.DB.prepare("SELECT v, updated_at FROM kv WHERE k = ?").bind(key).first();
    let row;
    try { row = await read(); } catch { await ensureTable(env); row = await read(); }
    if (key === "vehicles" && new URL(request.url).searchParams.get("view") === "quote") {
      return json({ ok: true, vehicles: quoteVehicleCatalog(row ? JSON.parse(row.v) : {}) });
    }
    if (!row) return json({ ok: true, key, data: null, updatedAt: null });
    let data = null;
    try { data = JSON.parse(row.v); } catch (e) {}
    // 가이드·기사 원본 연락처와 QR, 차량 기사 이름·연락처는 관리자에게만 반환합니다.
    // 공개 화면에는 소개용 필드만 필요하므로 민감 키를 재귀적으로 제거합니다.
    const adminToken = request.headers.get("x-admin-token") || "";
    const isAdmin = !!env.ADMIN_TOKEN && adminToken === env.ADMIN_TOKEN;
    if (!isAdmin && ["guides", "drivers", "vehicles"].includes(key) && data) {
      const stripPrivate = value => {
        if (Array.isArray(value)) return value.map(stripPrivate);
        if (!value || typeof value !== "object") return value;
        const out = {};
        for (const [k, v] of Object.entries(value)) {
          if (["phone", "tel", "mobile", "email", "kakao", "kakaoId", "qr", "memo", "note", "passportNo", "birth", "driver", "driverName", "driverPhone"].includes(k)) continue;
          out[k] = stripPrivate(v);
        }
        return out;
      };
      data = stripPrivate(data);
    }
    if (!isAdmin && key === "lodges" && data && typeof data === "object") {
      data = Object.fromEntries(Object.entries(data).map(([name, lodge]) => [name, publicLodge(lodge || {})]));
    }
    return json({ ok: true, key, data, updatedAt: row.updated_at });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
}

// ── 저장 (관리자 전용) ──
// 동시 편집 보호: ?base=<마지막으로 받은 updatedAt> 를 보내면, 그 사이에
// 다른 기기/탭이 먼저 저장한 경우 409(conflict)로 알려줍니다. ?force=1 로 덮어쓰기.
export async function onRequestPut({ request, params, env }) {
  const key = params.key;
  if (!ALLOWED.includes(key)) return json({ ok: false, error: "unknown key" }, 404);

  const url = new URL(request.url);
  const token = url.searchParams.get("token") || request.headers.get("x-admin-token") || "";
  if (!env.ADMIN_TOKEN || token !== env.ADMIN_TOKEN) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  let body;
  try { body = await request.json(); } catch (e) { return json({ ok: false, error: "invalid json" }, 400); }

  const v = JSON.stringify(body);
  if (v.length > 3_000_000) return json({ ok: false, error: "too large" }, 413); // ~3MB 안전 한계

  try {
    await ensureTable(env);

    // 충돌 감지 (base가 왔을 때만 검사; force=1이면 무시하고 덮어씀)
    const base = url.searchParams.get("base");
    const force = url.searchParams.get("force") === "1";
    if (base !== null && !force) {
      const cur = await env.DB.prepare("SELECT updated_at FROM kv WHERE k = ?").bind(key).first();
      const curAt = cur ? cur.updated_at : "";
      if ((curAt || "") !== base) {
        return json({ ok: false, error: "conflict", updatedAt: curAt || null }, 409);
      }
    }

    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO kv (k, v, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at`
    ).bind(key, v, now).run();
    return json({ ok: true, key, updatedAt: now });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
}

// PUT를 못 쓰는 환경 대비: POST도 저장으로 허용
export const onRequestPost = onRequestPut;
