// header.js — UC04: ชื่อ/อีเมล/avatar มุมขวาบน (ไม่มี side effect ตอน import)
// ลำดับชื่อตามคำตัดสิน 201 (2026-11-30): metadata ก่อน แล้วจึง profiles.display_name

export const HEADER_COLLAPSE_MQ = "(max-width: 640px)";

/** ตัดช่องว่าง; ค่าว่าง / non-string / "undefined" / "null" นับว่าไม่มี */
export function cleanName(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  if (lower === "undefined" || lower === "null") return "";
  return trimmed;
}

export function emailOf(user) {
  return cleanName(user && user.email);
}

/** ตัวอักษรแรกหลัง trim แล้วทำให้เป็นตัวพิมพ์ใหญ่ (1 code point) */
export function firstCharUpper(text) {
  const s = typeof text === "string" ? text.trim() : "";
  if (!s) return "";
  const ch = Array.from(s)[0] || "";
  return ch.toLocaleUpperCase();
}

/**
 * ชื่อจาก user_metadata เท่านั้น
 * - given_name + family_name เมื่อมีทั้งคู่ (หลัง trim)
 * - ไม่เช่นนั้น full_name
 * - ไม่เช่นนั้น name
 * - ถ้ามีแค่ given หรือ family (และไม่มี full_name / name) แสดงเฉพาะตัวที่มี
 */
export function metadataNameOf(user) {
  if (!user) return "";
  const meta = user.user_metadata || {};
  const given = cleanName(meta.given_name);
  const family = cleanName(meta.family_name);
  const full = cleanName(meta.full_name);
  const name = cleanName(meta.name);
  if (given && family) return `${given} ${family}`;
  if (full) return full;
  if (name) return name;
  if (given || family) return given || family;
  return "";
}

/**
 * @returns {{ name: string, email: string, avatarLetter: string, emailOnly: boolean }}
 * ถ้า metadata มีชื่อแล้ว ใช้ค่านั้นแม้ profiles.display_name จะต่างกัน
 */
export function resolveDisplayName(user, profile) {
  const email = emailOf(user);
  const fromMeta = metadataNameOf(user);
  const fromProfile = cleanName(profile && profile.display_name);
  const name = fromMeta || fromProfile || "";
  const avatarLetter = firstCharUpper(name || email) || "?";
  return { name, email, avatarLetter, emailOnly: !name };
}

export function setText(el, text, withTitle) {
  if (!el) return;
  const value = text == null ? "" : String(text);
  el.textContent = value;
  if (withTitle && value) el.setAttribute("title", value);
  else el.removeAttribute("title");
}

export function isCompactHeader(mq = HEADER_COLLAPSE_MQ) {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(mq).matches
    : false;
}
