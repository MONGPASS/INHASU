/* ═══════════════════════════════════════════════════════════
   Cloudflare Pages Function · /api/requests
   ---------------------------------------------------------------
   POST : Google 로그인 고객이 견적요청 폼에서 제출 → 계정 소유권과 함께 D1 저장
          · honeypot / 같은 번호 60초 제한으로 스팸 방어
          · 신규 id만 저장 (기존 문의 덮어쓰기 불가)
   GET  : 관리자 페이지에서 목록 조회 (x-admin-token 헤더 필요)
   ═══════════════════════════════════════════════════════════ */

import { notifyAdmin } from "./_solapi.js";
import { resolveNotificationTemplate } from '../lib/customerNotifications.ts';
import { backgroundCustomerEvent } from './_customer-events.mjs';
import { defaultQuoteExpiry } from "./_workflow.mjs";
import { customerSession, customerAdminToken, customerWriteOrigin, ensureCustomerAccessTables, isCustomerAccount } from '../lib/customerAccess.ts';

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });

// 관리자 토큰은 URL·브라우저 기록에 남지 않도록 헤더로만 받습니다.
const isAdmin = (request, env) => {
  const token = request.headers.get("x-admin-token") || "";
  return !!env.ADMIN_TOKEN && token === env.ADMIN_TOKEN;
};

const randomToken = () =>
  [...crypto.getRandomValues(new Uint8Array(24))]
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");

const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));

// ── 고객 제출 저장 ──
export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const invalidOrigin = customerWriteOrigin(request);
    if (invalidOrigin) return invalidOrigin;
    const user = await customerSession(request, env);
    // 관리자 도구는 늘 x-admin-token을 보낸다. 관리자 역할 계정이라도 Google로 로그인해 고객 견적 양식으로
    // 요청하면(토큰 없음) 고객 접수로 받아 그 계정에 연결한다 — 그래야 마이페이지 견적 내역에 나온다(2026-11-26).
    const admin = customerAdminToken(request, env) || (user?.role === 'admin' && !user?.googleId);
    if (!admin && !isCustomerAccount(user)) return json({ ok:false, code:'login_required', error:'로그인 후 견적을 요청해 주세요.' }, 401);
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 256_000) return json({ ok: false, error: "request too large" }, 413);
    const d = await request.json();
    if (!d || typeof d !== 'object' || Array.isArray(d)) return json({ ok:false, error:'invalid request' }, 400);
    if (!admin) {
      // The customer form describes a request; only staff can issue a quote,
      // create a booking, record payment or store signatures/operations history.
      const fields = new Set(['adult','child','infant','depart','return_','tripType','travelStyles','destination','destSpots',
        'cityStay','gerStay','vehicle','flightIssued','flightIn','flightOut','name','phone','email','kakaoId','request',
        'fileName','fileKey','agree','nights','website']);
      Object.keys(d).forEach(key => { if (!fields.has(key)) delete d[key]; });
    }
    // Historical JSON is not an ownership source. New ownership is recorded separately, server-side.
    ['userId', 'user_id', 'ownerId', 'owner_id', 'googleId', 'customerId'].forEach(key => delete d[key]);
    if (!admin) d.userId = user.id;

    // 스팸 방어 1: honeypot — 사람 눈에는 안 보이는 숨은 칸.
    // 봇이 채워서 제출하면 저장하지 않고 성공한 척 응답합니다.
    if (!admin && d.website) return json({ ok: true, id: "ok" });
    delete d.website;

    if (!admin) {
      d.name = String(d.name || "").trim().slice(0, 40);
      d.phone = String(d.phone || "").replace(/\D/g, "").slice(0, 11);
      d.email = String(d.email || "").trim().slice(0, 120);
      d.kakaoId = String(d.kakaoId || "").trim().slice(0, 80);
      d.request = String(d.request || "").trim().slice(0, 2000);
      d.destSpots = Array.isArray(d.destSpots) ? d.destSpots.slice(0, 20).map(x => String(x).slice(0, 50)) : [];
      d.travelStyles = Array.isArray(d.travelStyles) ? d.travelStyles.slice(0, 10).map(x => String(x).slice(0, 50)) : [];
      ["tripType", "destination", "cityStay", "gerStay", "vehicle", "budget", "flightIssued"].forEach(k => {
        d[k] = String(d[k] || "").trim().slice(0, 100);
      });
    }

    // 스팸 방어 2: 같은 전화번호로 60초 안에 또 제출하면 차단
    if (!admin && d.phone) {
      const cutoff = new Date(Date.now() - 60_000).toISOString();
      const dup = await env.DB.prepare(
        "SELECT id FROM requests WHERE phone = ? AND received_at > ? LIMIT 1"
      ).bind(d.phone, cutoff).first();
      if (dup) return json({ ok: false, error: "too many requests" }, 429);
    }

    // 공개 폼의 필수값은 서버에서도 검증합니다. 브라우저 검증만으로는 직접 API 호출을 막을 수 없습니다.
    if (!admin) {
      const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email);
      const datesOk = validDate(d.depart) && validDate(d.return_) && d.depart < d.return_;
      const totalPax = Number(d.adult || 0) + Number(d.child || 0) + Number(d.infant || 0);
      const capMatch = String(d.vehicle || "").match(/\((\d+)인\)/);
      const vehicleOk = !capMatch || Number(capMatch[1]) >= totalPax;
      const choicesOk = d.tripType && d.destination && d.cityStay && d.gerStay && d.vehicle && d.flightIssued;
      if (!d.name || !/^\d{9,11}$/.test(d.phone) || !emailOk || !datesOk || Number(d.adult) < 1 || !choicesOk || !vehicleOk || d.agree !== true) {
        return json({ ok: false, error: "invalid request" }, 400);
      }
    }

    // 고객 조회 토큰과 공개 폼의 ID는 서버에서 발급해 변조·형식 불일치를 방지합니다.
    const token = randomToken();
    const id = admin && d.id ? String(d.id) : crypto.randomUUID();
    d.id = id;
    d.token = token;
    d.receivedAt = admin && d.receivedAt ? d.receivedAt : new Date().toISOString();
    d.status = admin && d.status ? d.status : "신규";
    d.memo = admin && d.memo ? d.memo : "";
    /* 견적서 편집기의 [저장하기]는 고객 알림 없이 내부 저장만 합니다.
       고객에게 보내는 것은 [링크 공유하기]에서만 일어납니다. */
    const silentQuote = !!(admin && d.silentQuote);
    delete d.silentQuote;
    const quoteCreated = !!(admin && d.quote);
    if (quoteCreated) {
      d.quoteIssuedAt = d.receivedAt;
      d.quoteExpiresAt = defaultQuoteExpiry(new Date(d.receivedAt));
      d.activities = Array.isArray(d.activities) ? d.activities : [];
      const ready = !!(env.SOLAPI_API_KEY && env.SOLAPI_API_SECRET && resolveNotificationTemplate(env, 'quote') && /^0\d{8,10}$/.test(String(d.phone || '').replace(/\D/g, '')));
      if (!silentQuote) d.activities.push({ at:d.receivedAt, type:ready ? "quote_notification_queued" : "quote_notification_skipped", detail:ready ? "고객 견적 준비 알림톡 발송 요청" : "견적은 발행됐지만 고객 알림톡 설정 또는 전화번호를 확인해야 함" });
    }

    // INSERT OR IGNORE: 같은 id가 이미 있으면 무시 → 기존 문의·발행 견적을
    // 인증 없이 덮어쓸 수 없습니다. (중복이면 409, 고객 폼은 재시도 시 새 id로 성공)
    const insert = env.DB.prepare(
      `INSERT OR IGNORE INTO requests
       (id, received_at, name, phone, destination, budget, status, memo, data, token)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      d.receivedAt,
      d.name || "", d.phone || "", d.destination || "", d.budget || "",
      d.status || "신규", d.memo || "",
      JSON.stringify(d),
      token
    );
    let r;
    if (!admin) {
      await ensureCustomerAccessTables(env);
      const results = await env.DB.batch([
        insert,
        env.DB.prepare(`INSERT INTO customer_resource_links(source,resource_id,user_id,created_at)
          SELECT 'request',?,?,? WHERE EXISTS(SELECT 1 FROM requests WHERE id=? AND token=?)`)
          .bind(id, user.id, new Date().toISOString(), id, token)
      ]);
      r = results[0];
    } else r = await insert.run();
    if (!r.meta || r.meta.changes === 0) return json({ ok: false, error: "duplicate" }, 409);

    // 관리자 문자와 고객 알림톡 — 응답을 막지 않게 백그라운드로.
    const bg = async (tag, p) => {
      const task = p.then(() => undefined).catch(() => console.log(tag, 'notification unavailable'));
      if (typeof context.waitUntil === 'function') { try { context.waitUntil(task); return; } catch {} }
      await task;
    };

    if (d.source !== "walkin" && d.source !== "course-share") {
      const pax = Number(d.adult || 0) + Number(d.child || 0) + Number(d.infant || 0);
      await bg("notify-admin-request", notifyAdmin(env,
        `[새 견적요청] ${d.name || "고객"} · ${d.destination || "여행지 미정"}\n` +
        `${d.depart || "일정 미정"}${d.return_ ? " ~ " + d.return_ : ""} · ${pax || "?"}명\n` +
        `연락처 ${d.phone || "-"}`
      ));
    }

    const quoteNotification = quoteCreated
      ? (silentQuote ? "silent"
        : env.SOLAPI_API_KEY && env.SOLAPI_API_SECRET && resolveNotificationTemplate(env, 'quote') && /^0\d{8,10}$/.test(String(d.phone || '').replace(/\D/g, '')) ? "queued" : "skipped")
      : null;
    if (quoteNotification === "queued") {
      await backgroundCustomerEvent(context, { source:'quote_booking', bookingId:id, kind:'quote', eventKey:'first-quote-issued:v1' });
    }
    if (!admin) await backgroundCustomerEvent(context, { source:'quote_booking', bookingId:id, kind:'request_received', eventKey:'first-request-received:v1' });

    return json({ ok: true, id, token, notifications:quoteCreated ? [{ type:"quote", status:quoteNotification }] : [] });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
}

// ── 관리자 목록 조회 ──
export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  try {
    const { results } = await env.DB
      .prepare("SELECT data, status, memo FROM requests ORDER BY received_at DESC")
      .all();
    // data(JSON)에 최신 status/memo를 덮어써서 반환
    const items = results.map(row => {
      const rec = JSON.parse(row.data);
      rec.status = row.status;
      rec.memo = row.memo;
      return rec;
    });
    return json({ ok: true, items });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
}
