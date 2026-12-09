// report.js — UC05 รายงานการสั่งอาหาร (admin): ตรวจช่วงวันที่ / เรียก RPC / แปลง error (ไม่ยุ่ง DOM ทดสอบด้วย Node ได้)
// ข้อมูลรายงานมาจาก RPC public.admin_order_report (SECURITY DEFINER ตรวจสิทธิ์ admin ฝั่ง DB ทุกครั้ง)
import { formatBaht } from "./cart.js";

export const REPORT_TZ = "Asia/Bangkok";
export const REPORT_MAX_DAYS = 92;

export const MSG_REPORT_CHECKING = "กำลังตรวจสอบสิทธิ์...";
export const MSG_REPORT_LOADING = "กำลังโหลดรายงาน...";
export const MSG_REPORT_LOGIN_REQUIRED = "กรุณาเข้าสู่ระบบก่อนดูรายงาน";
export const MSG_REPORT_FORBIDDEN = "คุณไม่มีสิทธิ์ดูรายงานนี้ (เฉพาะผู้ดูแลระบบ)";
export const MSG_REPORT_BAD_DATE = "กรุณาเลือกวันที่ให้ถูกต้อง";
export const MSG_REPORT_RANGE_ORDER = "วันที่เริ่มต้นต้องไม่เกินวันที่สิ้นสุด";
export const MSG_REPORT_RANGE_TOO_LONG = `เลือกช่วงวันที่ได้ไม่เกิน ${REPORT_MAX_DAYS} วัน (นับรวมวันเริ่มและวันสิ้นสุด)`;
export const MSG_REPORT_EMPTY = "ไม่มีคำสั่งซื้อในช่วงวันที่ที่เลือก";
export const MSG_REPORT_FAILED = "โหลดรายงานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
export const MSG_REPORT_OFFLINE = "ไม่สามารถเชื่อมต่อได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่";
export const MSG_REPORT_SESSION_EXPIRED = "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง";

const DETAIL_MESSAGES = {
  UC05_NOT_LOGGED_IN: MSG_REPORT_LOGIN_REQUIRED,
  UC05_FORBIDDEN: MSG_REPORT_FORBIDDEN,
  UC05_BAD_DATE: MSG_REPORT_BAD_DATE,
  UC05_RANGE_ORDER: MSG_REPORT_RANGE_ORDER,
  UC05_RANGE_TOO_LONG: MSG_REPORT_RANGE_TOO_LONG,
};

/** วันนี้ตามปฏิทิน Asia/Bangkok เสมอ (ไม่ขึ้นกับ timezone ของเบราว์เซอร์) -> "YYYY-MM-DD" */
export function todayBangkok(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: REPORT_TZ, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now).reduce((o, p) => { o[p.type] = p.value; return o; }, {});
  return `${parts.year}-${parts.month}-${parts.day}`;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "YYYY-MM-DD" -> จำนวนวันนับจาก epoch (UTC) หรือ null ถ้าไม่ใช่วันที่จริง */
export function dayNumber(s) {
  const m = DATE_RE.exec(String(s || ""));
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (y < 2000 || y > 2999) return null;
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return Math.round(t / 86400000);
}

/** ตรวจช่วงวันที่ก่อนเรียก RPC (AC8) -> { ok: true, days } หรือ { ok: false, message } */
export function validateRange(from, to) {
  const a = dayNumber(from);
  const b = dayNumber(to);
  if (a === null || b === null) return { ok: false, message: MSG_REPORT_BAD_DATE };
  if (a > b) return { ok: false, message: MSG_REPORT_RANGE_ORDER };
  const days = b - a + 1;                      // รวมทั้งสองวัน
  if (days > REPORT_MAX_DAYS) return { ok: false, message: MSG_REPORT_RANGE_TOO_LONG };
  return { ok: true, days };
}

/** error จาก RPC -> ข้อความไทย (ไม่แสดงข้อความดิบของระบบ) */
export function reportErrorMessage(error) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return MSG_REPORT_OFFLINE;
  if (!error) return MSG_REPORT_FAILED;
  const detail = String(error.details || error.detail || "");
  if (DETAIL_MESSAGES[detail]) return DETAIL_MESSAGES[detail];
  const text = String(error.message || "").toLowerCase();
  const status = Number(error.status || 0);
  if (error.code === "PGRST301" || text.includes("jwt")) return MSG_REPORT_SESSION_EXPIRED;
  if (status === 401 || status === 403 || error.code === "42501") return MSG_REPORT_FORBIDDEN;
  if (text.includes("failed to fetch") || text.includes("network")) return MSG_REPORT_OFFLINE;
  return MSG_REPORT_FAILED;
}

/** ผู้ใช้ปัจจุบันเป็น admin หรือไม่ (ใช้แค่ซ่อน/แสดง UI; DB ตรวจซ้ำใน RPC รายงาน) */
export async function fetchIsAdmin(supabase) {
  const { data, error } = await supabase.rpc("is_admin");
  if (error) return { error };
  return { isAdmin: data === true };
}

/** เรียกรายงาน (ตรวจช่วงฝั่ง client ก่อน ถ้าไม่ผ่านไม่เรียก RPC) */
export async function fetchReport(supabase, from, to) {
  const v = validateRange(from, to);
  if (!v.ok) return { invalid: v.message };
  const { data, error } = await supabase.rpc("admin_order_report", { p_from: from, p_to: to });
  if (error) return { error };
  return { report: normalizeReport(data) };
}

export function normalizeReport(data) {
  const d = data && typeof data === "object" ? data : {};
  const s = d.summary || {};
  return {
    from: String(d.from || ""),
    to: String(d.to || ""),
    summary: {
      bill_count: Number(s.bill_count || 0),
      customer_count: Number(s.customer_count || 0),
      total_amount: Number(s.total_amount || 0),
    },
    by_customer: Array.isArray(d.by_customer) ? d.by_customer : [],
    by_menu: Array.isArray(d.by_menu) ? d.by_menu : [],
  };
}

/** จำนวนเต็มมีคอมมาคั่นหลักพัน (BA-C1) */
export function formatCount(n) {
  return Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 0 });
}

/** จำนวนเงินในตาราง (BA-C1 แต่ไม่ต่อท้าย "บาท" เพราะหัวคอลัมน์ระบุ "(บาท)") เช่น 1,250.00 */
export function formatAmount(n) {
  return Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** "2026-12-08" -> "08/12/2026" */
export function formatDateTh(s) {
  const m = DATE_RE.exec(String(s || ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

export { formatBaht };
