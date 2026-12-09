// menu-options.js — UC06 ตัวเลือกของเมนู (ชนิดเส้น / น้ำ-แห้ง)
// - ดึง Master จาก Supabase (ตาราง menu_item_option_groups -> menu_option_groups -> menu_options) ไม่ hardcode (AC2)
//   RLS คืนเฉพาะตัวเลือกที่ is_active = true (กลุ่มไม่มีสถานะเปิด/ปิด ตาม 201 Q6)
// - Pop-up Dialog ใช้ <dialog> + showModal() (focus อยู่ใน dialog, Esc ปิด) สร้างด้วย createElement/textContent เท่านั้น (AC11)
import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";

export const MSG_OPTIONS_TITLE_HINT = "กรุณาเลือกให้ครบทุกข้อ แล้วกด \"เพิ่มลงตะกร้า\"";
export const MSG_OPTIONS_INCOMPLETE = "ยังเลือกไม่ครบ กรุณาเลือกให้ครบทุกข้อ";
export const MSG_OPTIONS_READY = "เลือกครบแล้ว กด \"เพิ่มลงตะกร้า\" ได้เลย";
export const MSG_OPTIONS_PRICE_NOTE = "ตัวเลือกไม่มีผลต่อราคา";
export const MSG_OPTIONS_LOAD_FAILED = "โหลดตัวเลือกของเมนูไม่สำเร็จ ยังไม่ได้เพิ่มลงตะกร้า กรุณาลองใหม่อีกครั้ง";
export const MSG_OPTIONS_UNAVAILABLE = "ขออภัย เมนูนี้ไม่พร้อมจำหน่ายชั่วคราว กรุณาเลือกเมนูอื่น";

const SELECT =
  "menu_item_id,sort_order,option_group:menu_option_groups(id,name,is_required,sort_order,options:menu_options(id,name,sort_order))";

/**
 * แปลงแถวจาก REST -> Map(menu_item_id -> [{ id, name, is_required, options: [{ id, name }] }]) เรียงตามลำดับ
 * กลุ่มที่ไม่เหลือตัวเลือก active ยังอยู่ (options = []) เพื่อให้หน้าเว็บแจ้งว่าเมนูไม่พร้อมจำหน่ายชั่วคราว (201 Q6)
 */
export function buildOptionConfig(rows) {
  const map = new Map();
  for (const r of Array.isArray(rows) ? rows : []) {
    const g = r && r.option_group;
    if (!g || !Array.isArray(g.options)) continue;
    const options = g.options
      .slice()
      .sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id))
      .map((o) => ({ id: Number(o.id), name: String(o.name) }));
    const key = String(r.menu_item_id);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push({
      id: Number(g.id),
      name: String(g.name),
      is_required: g.is_required !== false,
      link_sort: Number(r.sort_order) || 0,
      group_sort: Number(g.sort_order) || 0,
      options,
    });
  }
  for (const groups of map.values()) {
    groups.sort((a, b) => (a.link_sort - b.link_sort) || (a.group_sort - b.group_sort) || (a.id - b.id));
  }
  return map;
}

export async function fetchOptionConfig() {
  const url = `${SUPABASE_URL}/rest/v1/menu_item_option_groups?select=${encodeURIComponent(SELECT)}`;
  const res = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("รูปแบบข้อมูลตัวเลือกไม่ถูกต้อง");
  return buildOptionConfig(data);
}

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

// v1.6.1 (BUG-UC06-02): focus wrap — Tab/Shift+Tab วนอยู่ภายใน dialog เท่านั้น ไม่หลุดไปที่ BODY (native showModal ปล่อยหลุด 1 จังหวะต่อรอบ)
const FOCUSABLE = 'a[href],button,input,select,textarea,[tabindex]';
function tabbables(dlg) {
  const all = [...dlg.querySelectorAll(FOCUSABLE)].filter((n) => !n.disabled && n.tabIndex >= 0 && n.getClientRects().length > 0);
  return all.filter((n) => {
    if (!(n instanceof HTMLInputElement) || n.type !== "radio" || !n.name) return true;
    const group = all.filter((m) => m instanceof HTMLInputElement && m.type === "radio" && m.name === n.name);
    const checked = group.find((m) => m.checked);
    return checked ? n === checked : n === group[0];   // radio group = 1 จุด tab
  });
}
function installFocusWrap(dlg) {
  dlg.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || e.altKey || e.ctrlKey || e.metaKey) return;
    const list = tabbables(dlg);
    e.preventDefault();
    if (list.length === 0) { dlg.tabIndex = -1; dlg.focus(); return; }
    const i = list.indexOf(document.activeElement);
    let next;
    if (i === -1) next = e.shiftKey ? list.length - 1 : 0;
    else next = (i + (e.shiftKey ? -1 : 1) + list.length) % list.length;
    list[next].focus();
  });
}

let dialogSeq = 0;

/**
 * เปิด dialog เลือกตัวเลือก -> Promise<options[] | null>
 * null = ยกเลิก (ปุ่มยกเลิก, Esc, คลิกนอก dialog) ไม่เพิ่มอะไรลงตะกร้า (AC4)
 */
export function openOptionsDialog(item, groups, priceText) {
  return new Promise((resolve) => {
    const seq = ++dialogSeq;
    const opener = document.activeElement;
    const dlg = el("dialog", "opt-dialog");
    dlg.id = "opt-dialog";
    dlg.setAttribute("aria-labelledby", `opt-title-${seq}`);
    dlg.setAttribute("aria-describedby", `opt-hint-${seq}`);

    const form = el("form", "opt-form");
    form.method = "dialog";
    form.noValidate = true;

    const head = el("div", "opt-head");
    const title = el("h2", "opt-title", String(item.name));
    title.id = `opt-title-${seq}`;
    const price = el("p", "opt-price", `${priceText} · ${MSG_OPTIONS_PRICE_NOTE}`);
    const hint = el("p", "opt-hint", MSG_OPTIONS_TITLE_HINT);
    hint.id = `opt-hint-${seq}`;
    head.append(title, price, hint);
    form.append(head);

    const body = el("div", "opt-body");
    groups.forEach((g, gi) => {
      const fs = el("fieldset", "opt-group");
      fs.dataset.groupId = String(g.id);
      const legend = el("legend", "opt-legend", g.name);
      if (g.is_required) legend.append(el("span", "opt-req", " (เลือก 1)"));
      fs.append(legend);
      const list = el("div", "opt-choices");
      g.options.forEach((o) => {
        const label = el("label", "opt-choice");
        const input = document.createElement("input");
        input.type = "radio";
        input.name = `opt-g${seq}-${gi}`;
        input.value = String(o.id);
        input.checked = false;                     // AC3: ไม่มีค่าเลือกไว้ล่วงหน้า
        input.dataset.groupId = String(g.id);
        label.append(input, el("span", "opt-choice-name", o.name));
        list.append(label);
      });
      fs.append(list);
      body.append(fs);
    });
    form.append(body);

    const status = el("p", "opt-status", MSG_OPTIONS_INCOMPLETE);
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    form.append(status);

    const actions = el("div", "opt-actions");
    const cancel = el("button", "btn-secondary opt-cancel", "ยกเลิก");
    cancel.type = "button";
    cancel.id = "opt-cancel";
    const ok = el("button", "btn-confirm opt-ok", "เพิ่มลงตะกร้า");
    ok.type = "submit";
    ok.id = "opt-ok";
    ok.disabled = true;                            // AC3: ใช้ไม่ได้จนกว่าจะเลือกครบ
    actions.append(cancel, ok);
    form.append(actions);
    dlg.append(form);

    const selection = () => groups.map((g) => {
      const checked = form.querySelector(`input[data-group-id="${g.id}"]:checked`);
      if (!checked) return null;
      const opt = g.options.find((o) => String(o.id) === checked.value);
      return opt ? { group_id: g.id, group_name: g.name, option_id: opt.id, option_name: opt.name } : null;
    });
    const complete = () => groups.every((g, i) => !g.is_required || selection()[i]);

    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      if (dlg.open) dlg.close();
      dlg.remove();
      if (opener && typeof opener.focus === "function" && document.contains(opener)) opener.focus();
      resolve(result);
    };

    form.addEventListener("change", () => {
      const ready = complete();
      ok.disabled = !ready;
      status.textContent = ready ? MSG_OPTIONS_READY : MSG_OPTIONS_INCOMPLETE;
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!complete()) return;
      finish(selection().filter(Boolean));
    });
    cancel.addEventListener("click", () => finish(null));
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); finish(null); });   // Esc
    dlg.addEventListener("close", () => finish(null));
    dlg.addEventListener("click", (e) => { if (e.target === dlg) finish(null); });   // คลิกที่ backdrop (นอกกล่อง)

    document.body.append(dlg);
    installFocusWrap(dlg);
    dlg.showModal();
    const first = form.querySelector("input[type=radio]");
    if (first) first.focus();
  });
}

/** กล่องข้อความแจ้ง (เช่น โหลดตัวเลือกไม่สำเร็จ / เมนูไม่พร้อมจำหน่ายชั่วคราว) -> Promise<void> ไม่เพิ่มอะไรลงตะกร้า */
export function openNoticeDialog(title, message) {
  return new Promise((resolve) => {
    const seq = ++dialogSeq;
    const opener = document.activeElement;
    const dlg = el("dialog", "opt-dialog opt-notice");
    dlg.id = "opt-dialog";
    dlg.setAttribute("role", "alertdialog");
    dlg.setAttribute("aria-labelledby", `opt-title-${seq}`);
    dlg.setAttribute("aria-describedby", `opt-msg-${seq}`);
    const box = el("div", "opt-form");
    const h = el("h2", "opt-title", String(title));
    h.id = `opt-title-${seq}`;
    const p = el("p", "opt-notice-msg", message);
    p.id = `opt-msg-${seq}`;
    const actions = el("div", "opt-actions");
    const close = el("button", "btn-secondary opt-cancel", "ปิด");
    close.type = "button";
    close.id = "opt-cancel";
    actions.append(close);
    box.append(h, p, actions);
    dlg.append(box);
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (dlg.open) dlg.close();
      dlg.remove();
      if (opener && typeof opener.focus === "function" && document.contains(opener)) opener.focus();
      resolve();
    };
    close.addEventListener("click", finish);
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); finish(); });
    dlg.addEventListener("close", finish);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) finish(); });
    document.body.append(dlg);
    installFocusWrap(dlg);
    dlg.showModal();
    close.focus();
  });
}
