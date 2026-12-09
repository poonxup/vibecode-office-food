// report-view.js — UC05 หน้า "รายงาน" (#report) สร้าง DOM ด้วย createElement/textContent เท่านั้น
// ชื่อ-สกุล/อีเมล/ชื่อเมนู ไม่ผ่าน innerHTML เด็ดขาด (AC10 / 204 ข้อ 5)
import {
  fetchIsAdmin,
  fetchReport,
  reportErrorMessage,
  todayBangkok,
  validateRange,
  formatBaht,
  formatCount,
  formatAmount,
  formatDateTh,
  REPORT_MAX_DAYS,
  MSG_REPORT_CHECKING,
  MSG_REPORT_LOADING,
  MSG_REPORT_LOGIN_REQUIRED,
  MSG_REPORT_FORBIDDEN,
  MSG_REPORT_EMPTY,
  MSG_REPORT_FAILED,
} from "./report.js";

let seq = 0;
let adminCache = null; // { uid, isAdmin }

const $ = (id) => document.getElementById(id);

function el(tag, opts = {}, children = []) {
  const node = document.createElement(tag);
  if (opts.className) node.className = opts.className;
  if (opts.id) node.id = opts.id;
  if (opts.text != null) node.textContent = String(opts.text);
  if (opts.attrs) Object.entries(opts.attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  children.forEach((c) => c && node.appendChild(c));
  return node;
}

export function clearAdminCache() {
  adminCache = null;
}

/** true/false ว่าผู้ใช้ (uid) เป็น admin — แคชต่อ uid; error = ถือว่าไม่ใช่ (ซ่อนลิงก์) */
export async function isAdminUser(supabase, uid, { fresh = false } = {}) {
  if (!uid) return { isAdmin: false };
  if (!fresh && adminCache && adminCache.uid === uid) return { isAdmin: adminCache.isAdmin };
  const { isAdmin, error } = await fetchIsAdmin(supabase);
  if (error) return { isAdmin: false, error };
  adminCache = { uid, isAdmin };
  return { isAdmin };
}

function panel() { return $("report"); }

function setMsg(text, kind) {
  const box = $("report-msg");
  if (!box) return;
  box.textContent = text || "";
  box.hidden = !text;
  box.className = kind === "error" ? "report-msg is-error" : "report-msg";
}

function clearBody() {
  const body = $("report-body");
  if (body) body.replaceChildren();
}

export function hideReport() {
  seq += 1;
  const p = panel();
  if (!p) return;
  p.hidden = true;
  setMsg("");
  clearBody();
  const form = $("report-form");
  if (form) form.hidden = true;
}

function showPanel() {
  const p = panel();
  const wasHidden = p.hidden;
  p.hidden = false;
  if (wasHidden) p.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * เปิดหน้ารายงาน
 * @param {object} ctx { supabase, requireAuth, onLoginRequired }
 */
export async function showReport(ctx) {
  const my = ++seq;
  showPanel();
  const form = $("report-form");
  form.hidden = true;
  clearBody();
  setMsg(MSG_REPORT_CHECKING);
  const session = await ctx.requireAuth();
  if (my !== seq) return;
  if (!session) {                                   // AC3: ต้องล็อกอินก่อน
    setMsg(MSG_REPORT_LOGIN_REQUIRED, "error");
    if (ctx.onLoginRequired) ctx.onLoginRequired(MSG_REPORT_LOGIN_REQUIRED);
    return;
  }
  const { isAdmin, error } = await isAdminUser(ctx.supabase, session.user && session.user.id, { fresh: true });
  if (my !== seq) return;
  if (error) {
    console.error("ตรวจสิทธิ์รายงานไม่สำเร็จ:", error.code || "", error.message || "");
    setMsg(reportErrorMessage(error) === MSG_REPORT_FORBIDDEN ? MSG_REPORT_FORBIDDEN : MSG_REPORT_FAILED, "error");
    return;
  }
  if (!isAdmin) {                                   // AC2: ไม่มีสิทธิ์ ไม่มีข้อมูลรายงาน
    setMsg(MSG_REPORT_FORBIDDEN, "error");
    return;
  }
  setupForm(ctx);
  form.hidden = false;
  const today = todayBangkok();                     // AC5: ค่าเริ่มต้นวันนี้ถึงวันนี้ (เวลาไทย)
  if (!$("report-from").value) $("report-from").value = today;
  if (!$("report-to").value) $("report-to").value = today;
  await runReport(ctx);
}

let formBound = false;
function setupForm(ctx) {
  if (formBound) return;
  formBound = true;
  $("report-form").addEventListener("submit", (event) => {
    event.preventDefault();
    runReport(ctx);
  });
}

async function runReport(ctx) {
  const my = ++seq;
  const from = $("report-from").value;
  const to = $("report-to").value;
  clearBody();
  const v = validateRange(from, to);                // AC8: ไม่ผ่าน = ไม่เรียก RPC
  if (!v.ok) {
    setMsg(v.message, "error");
    return;
  }
  setMsg(MSG_REPORT_LOADING);
  const btn = $("report-submit");
  if (btn) btn.disabled = true;
  try {
    const { report, invalid, error } = await fetchReport(ctx.supabase, from, to);
    if (my !== seq) return;
    if (invalid) { setMsg(invalid, "error"); return; }
    if (error) {
      console.error("โหลดรายงานไม่สำเร็จ:", error.code || "", error.details || "");
      setMsg(reportErrorMessage(error), "error");
      return;
    }
    renderReport(report);
  } catch (err) {
    if (my !== seq) return;
    console.error("โหลดรายงานไม่สำเร็จ:", err && err.message);
    setMsg(reportErrorMessage(err) || MSG_REPORT_FAILED, "error");
  } finally {
    if (btn) btn.disabled = false;
  }
}

function stat(label, value, id) {
  return el("div", { className: "report-stat" }, [
    el("span", { className: "report-stat-label", text: label }),
    el("b", { className: "report-stat-value", id, text: value }),
  ]);
}

function table(caption, headers, rows, id) {
  const thead = el("thead", {}, [el("tr", {}, headers.map((h) => el("th", { text: h.label, className: h.num ? "num" : "", attrs: { scope: "col" } })))]);
  const tbody = el("tbody", {}, rows.map((cells) => el("tr", {}, cells.map((c, i) => el("td", { text: c, className: headers[i].num ? "num" : headers[i].cls || "" })))));
  return el("div", { className: "report-table-wrap" }, [
    el("table", { className: "report-table", id }, [el("caption", { text: caption }), thead, tbody]),
  ]);
}

function renderReport(r) {
  const body = $("report-body");
  const range = r.from === r.to ? formatDateTh(r.from) : `${formatDateTh(r.from)} – ${formatDateTh(r.to)}`;
  const s = r.summary;
  const summary = el("div", { className: "report-summary", id: "report-summary" }, [
    stat("จำนวนบิล", formatCount(s.bill_count), "report-bill-count"),
    stat("จำนวนลูกค้า", formatCount(s.customer_count), "report-customer-count"),
    stat("ยอดรวมทั้งหมด", formatBaht(s.total_amount), "report-total-amount"),
  ]);
  const head = el("p", { className: "report-range", id: "report-range", text: `ช่วงวันที่ ${range} (เวลาไทย) ไม่นับบิลที่ยกเลิก` });
  body.replaceChildren(head, summary);
  if (s.bill_count === 0 || (r.by_customer.length === 0 && r.by_menu.length === 0)) {  // AC9
    setMsg(MSG_REPORT_EMPTY);
    return;
  }
  setMsg("");
  body.appendChild(table(
    "ตามลูกค้า (เรียงยอดรวมมากไปน้อย)",
    [{ label: "ชื่อ-สกุล", cls: "txt" }, { label: "อีเมล", cls: "txt" }, { label: "จำนวนบิล", num: true }, { label: "ยอดรวม (บาท)", num: true }],
    r.by_customer.map((c) => [String(c.full_name ?? ""), String(c.email ?? ""), formatCount(c.bill_count), formatAmount(c.total_amount)]),
    "report-by-customer",
  ));
  body.appendChild(table(
    "ตามเมนู (เรียงจำนวนมากไปน้อย)",
    [{ label: "ชื่อเมนู", cls: "txt" }, { label: "จำนวนที่สั่งรวม", num: true }, { label: "ยอดรวม (บาท)", num: true }],
    r.by_menu.map((m) => [String(m.name ?? ""), formatCount(m.total_qty), formatAmount(m.total_amount)]),
    "report-by-menu",
  ));
}

export { REPORT_MAX_DAYS };
