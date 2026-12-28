import { publicLodge } from "../_lodging.mjs";
import { travelerSlots } from "../../lib/travelerSlots.ts";
import { isPersonalCustomerRequest, resourceViewAccess } from "../../lib/customerAccess.ts";
/* ═══════════════════════════════════════════════════════════
   Cloudflare Pages Function · /api/my/<token>
   GET : 기존 고객 링크로 견적을 연다.
   - 링크만 가진 사람(비로그인·미연결·다른 계정)은 열람 전용(access: "view") 응답을 받는다.
     견적 내용·일정·금액·진행 상태만 있고 여행자·서명 snapshot·항공편·가이드 연락처·입금자명은 비운다.
   - 로그인한 소유자와 관리자는 전체(access: "owner") 응답을 받는다.
   - 서명·여행자 정보·입금 신고와 여권 정보 조회는 각 API가 로그인·소유권을 따로 검사한다.
   - 어떤 경우에도 전화·이메일·카톡ID·첨부키 등 민감정보는 제외.
   ═══════════════════════════════════════════════════════════ */

import { workflowStatus, quoteExpiry, isQuoteExpired } from "../_workflow.mjs";

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

export async function onRequestGet({ request, env, params }) {
  try {
    const token = Array.isArray(params.token) ? params.token[0] : params.token;
    if (!token || String(token).length < 16) return json({ ok: false, error: "invalid" }, 400);
    const access = await resourceViewAccess(request, env, "request", token);
    if (access instanceof Response) return access;
    const full = access.full;

    const row = await env.DB
      .prepare("SELECT data, status, name FROM requests WHERE token = ?")
      .bind(token)
      .first();
    if (!row) return json({ ok: false, error: "not found" }, 404);

    const rec = JSON.parse(row.data || "{}");

    // 예약 확정 정보 — 고객에게 보여줄 안전 서브셋만 (내부 메모·체크리스트·연락처 제외)
    const bk = rec.booking || null;
    const publishStatus = bk
      ? (bk.publishStatus || ((row.status || rec.status) === "예약확정" ? "published" : "draft"))
      : "draft";
    const safeAssign = a => a ? {
      // 가이드: 고객 확정일정표에 노출되는 필드 전체 (영문이름·구분·전화·카톡QR 포함 — 관리자가 고객 노출용으로 입력)
      guide:   a.guide   ? { name: a.guide.name || "", nameEn: a.guide.nameEn || "", role: a.guide.role || "",
                             phone: a.guide.phone || "", qr: a.guide.qr || "",
                             career: a.guide.career || "",  korean: a.guide.korean || "", img: a.guide.img || "",  desc: a.guide.desc || "" } : null,
      vehicle: a.vehicle ? { model: a.vehicle.model || "", seats: a.vehicle.seats || "", luggage: a.vehicle.luggage || "", img: a.vehicle.img || "", imgs: Array.isArray(a.vehicle.imgs) ? a.vehicle.imgs : [], desc: a.vehicle.desc || "" } : null,
      lodges:  Array.isArray(a.lodges) ? a.lodges.map(publicLodge) : [],
    } : null;
    const maskPassport = value => {
      const v = String(value || "").replace(/\s/g, "");
      if (!v) return "";
      if (v.length <= 4) return "****";
      return v.slice(0, 2) + "*".repeat(Math.max(4, v.length - 4)) + v.slice(-2);
    };
    const maskBirth = value => {
      const v = String(value || "");
      const m = v.match(/^(\d{4})[-./]?(\d{2})[-./]?(\d{2})$/);
      return m ? `${m[1]}-**-**` : (v ? "****-**-**" : "");
    };
    const maskPhone = value => {
      const v = String(value || "").replace(/\D/g, "");
      return v ? `***-****-${v.slice(-4).padStart(4, "*")}` : "";
    };
    const publicTraveler = t => ({
      type: t.type || "",
      nameKo: t.nameKo || "",
      passportName: t.passportName || "",
      birth: maskBirth(t.birth),
      phone: maskPhone(t.phone),
      gender: t.gender || "",
      passportNo: maskPassport(t.passportNo),
    });
    // A signed snapshot contains the same private identity fields as the live
    // traveler list. Project it for the public link without changing evidence.
    const publicContractSnapshot = value => value && typeof value === "object" && !Array.isArray(value)
      ? { ...value, travelers: Array.isArray(value.travelers) ? value.travelers.map(publicTraveler) : [] }
      : null;
    const booking = bk ? {
      confirmedAt: bk.confirmedAt || "",
      publishStatus,
      publishedAt: bk.publishedAt || "",
      days: Array.isArray(bk.days) ? bk.days : [],
      travelers: full && Array.isArray(bk.travelers) ? bk.travelers.map(publicTraveler) : [],
      travelerSubmission: (() => {
        const s = bk.travelerSubmission && typeof bk.travelerSubmission === "object" ? bk.travelerSubmission : {};
        return { status:s.status || "not_requested", requestedAt:s.requestedAt || "", submittedAt:s.submittedAt || "", expectedCount:Number(s.expectedCount)||0, submittedCount:Number(s.submittedCount)||0,
          // 계약 뒤 인원이 늘어 아직 비어 있는 작성란 수
          missingCount: full ? travelerSlots(rec).filter(slot => !slot.traveler).length : 0 };
      })(),
      flight: full && bk.flight ? {
        inDate: bk.flight.inDate || "",
        inDepTime: bk.flight.inDepTime || "",
        inTime: bk.flight.inTime || "",
        inNo: bk.flight.inNo || "",
        outDate: bk.flight.outDate || "",
        outTime: bk.flight.outTime || "",
        outArrTime: bk.flight.outArrTime || "",
        outNo: bk.flight.outNo || "",
      } : null,
      pickupLodge: full ? bk.pickupLodge || "" : "",
      travelerNote: full ? bk.travelerNote || "" : "",
      contractInfo: {
        productName: (bk.contractInfo && bk.contractInfo.productName) || rec.destination || "",
        region: (bk.contractInfo && bk.contractInfo.region) || rec.destination || "",
        totalAmount: Number((bk.contractInfo && bk.contractInfo.totalAmount) || 0),
        depositAmount: Number((bk.contractInfo && bk.contractInfo.depositAmount) || 0),
        depositStatus: (bk.contractInfo && bk.contractInfo.depositStatus) || "",
        balanceAmount: Number((bk.contractInfo && bk.contractInfo.balanceAmount) || 0),
        balanceStatus: (bk.contractInfo && bk.contractInfo.balanceStatus) || "",
        cashReceipt: (bk.contractInfo && bk.contractInfo.cashReceipt) || "",
        bankName: (bk.contractInfo && bk.contractInfo.bankName) || "",
        accountNumber: (bk.contractInfo && bk.contractInfo.accountNumber) || "",
        accountHolder: (bk.contractInfo && bk.contractInfo.accountHolder) || "",
        note: (bk.contractInfo && bk.contractInfo.note) || "",
      },
      preparedAt: bk.preparedAt || "",
      depositRequest: bk.depositRequest ? { status:bk.depositRequest.status || "not_sent", requestedAt:bk.depositRequest.requestedAt || "" } : { status:"not_sent", requestedAt:"" },
      contractRequest: bk.contractRequest ? { status:bk.contractRequest.status || "not_sent", requestedAt:bk.contractRequest.requestedAt || "" } : { status:"not_sent", requestedAt:"" },
      depositReport: bk.depositReport ? {
        status: bk.depositReport.status || "none",
        name: full ? bk.depositReport.name || "" : "",
        reportedAt: bk.depositReport.reportedAt || "",
      } : { status: "none", name: "", reportedAt: "" },
      // notes(추가 메모)는 내부 참고용 — 고객에게 반환하지 않음
      assign: full ? safeAssign(bk.assign) : null,
      // 계약 서명 상태 — 본인 서명 이미지·서명 시각만 (IP·기기 정보는 반환 안 함)
      contract: (bk.contract && bk.contract.signedAt) ? {
        signedAt: bk.contract.signedAt,
        // 서명 원본은 내부 계약 증빙으로만 보관하고 공개 링크 응답에는 포함하지 않음.
        signImg: "",
        signerName: full ? bk.contract.signerName || "" : "",
        termsVersion: bk.contract.termsVersion || "",
        snapshot: full ? publicContractSnapshot(bk.contract.snapshot) : null,
      } : null,
    } : null;

    // 고객 안전 필드만 추림 (민감정보 제외)
    return json({
      ok: true,
      access: full ? "owner" : "view",
      personalHistory: isPersonalCustomerRequest(rec.source, rec.name ?? row.name),
      status: row.status || "신규",
      name: rec.name || "",
      destination: rec.destination || "",
      destSpots: rec.destSpots || [],
      tripType: rec.tripType || "",
      depart: rec.depart || "",
      return_: rec.return_ || "",
      nights: rec.nights || null,
      adult: rec.adult || 0,
      child: rec.child || 0,
      infant: rec.infant || 0,
      receivedAt: rec.receivedAt || "",
      workflowStatus: workflowStatus(rec, row.status || rec.status),
      quoteExpiresAt: quoteExpiry(rec),
      quoteExpired: isQuoteExpired(rec),
      latestChangeRequest: Array.isArray(rec.changeRequests) && rec.changeRequests.length ? (() => {
        const x = rec.changeRequests[rec.changeRequests.length - 1];
        return { at:x.at || "", categories:Array.isArray(x.categories) ? x.categories : [], status:x.status || "requested" };
      })() : null,
      decision: ((rec.decision && rec.decision.status === "accepted") || (row.status || rec.status) === "예약확정") ? {
        status: "accepted",
        acceptedAt: (rec.decision && rec.decision.acceptedAt) || "",
        source: (rec.decision && rec.decision.source) || "legacy",
      } : { status: "pending", acceptedAt: "", source: "" },
      quote: rec.quote || null,
      booking,
    });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
}
