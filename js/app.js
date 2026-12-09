import { APP_NAME, APP_VERSION, APP_STORY, SUPABASE_URL, SUPABASE_KEY, AUTH_PROVIDERS } from "./config.js";
import { resolveDisplayName, metadataNameOf, setText, HEADER_COLLAPSE_MQ, isCompactHeader } from "./header.js";
import { createCart, addItem, removeLine, lineTotal, totals, formatBaht, lineKey, optionsLabel } from "./cart.js";
import { fetchOptionConfig, openOptionsDialog, openNoticeDialog, MSG_OPTIONS_LOAD_FAILED, MSG_OPTIONS_UNAVAILABLE } from "./menu-options.js";
import { createMenuImage, createMenuPlaceholder } from "./menu-images.js";
import {
  consumeAuthCallback,
  getSession,
  onAuthChange,
  signInWithGoogle,
  signInWithPassword,
  signOut,
  isLoggedIn,
  requireAuth,
  authErrorMessage,
  clearAuthStorage,
  fetchOwnProfile,
  supabase,
  MSG_OAUTH_REDIRECT_FAILED,
} from "./auth.js";
import {
  placeOrder,
  fetchOrders,
  fetchOrder,
  orderErrorMessage,
  itemOptionsLabel,
  formatBangkok,
  MSG_HISTORY_FAILED,
  MSG_ORDER_NOT_FOUND,
} from "./orders.js";
import { showReport, hideReport, isAdminUser, clearAdminCache } from "./report-view.js";

export { requireAuth, getSession, isLoggedIn };

let cart = createCart();
let menu = [];
let optionConfig = new Map();   // UC06: menu_item_id -> กลุ่มตัวเลือก (จาก DB)
let optionLinked = new Set();   // v1.6.1: menu_item_id ที่ผูกกลุ่มตัวเลือก (จาก embed ในคำขอเมนู)
let optionDialogOpen = false;
let currentSession = null;
let authBusy = false;
let ordering = false;
let routeSeq = 0;
let cachedProfile = null;
let profileFetchSeq = 0;
let headerDismissBound = false;
let headerMediaBound = false;
let pendingAuthRedirectMessage = null;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const MSG_LOAD_FAILED = "ไม่สามารถโหลดเมนูได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง";
const MSG_OFFLINE = "ไม่มีการเชื่อมต่ออินเทอร์เน็ต กรุณาตรวจสอบแล้วลองใหม่";
const MSG_LOGIN_REQUIRED_ORDER = "กรุณาเข้าสู่ระบบก่อนยืนยันคำสั่งซื้อ";
const MSG_LOGIN_REQUIRED_HISTORY = "กรุณาเข้าสู่ระบบก่อนดูประวัติการสั่งซื้อ";
const MSG_ORDER_SUCCESS = "บันทึกคำสั่งซื้อสำเร็จ ขอบคุณที่สั่งซื้อ";
const MSG_HISTORY_EMPTY = "ยังไม่มีประวัติการสั่งซื้อ เมื่อยืนยันสั่งซื้อแล้วรายการจะแสดงที่นี่";
const MSG_PRUNED = "นำเมนูที่ไม่พร้อมจำหน่ายออกจากตะกร้าแล้ว กรุณาตรวจสอบรายการแล้วกดยืนยันสั่งซื้ออีกครั้ง";
const STATUS_LABELS = { confirmed: "ยืนยันแล้ว", preparing: "กำลังเตรียมอาหาร", completed: "เสร็จสิ้น", cancelled: "ยกเลิก" };
const MSG_GOOGLE_UNAVAILABLE = "การเข้าสู่ระบบด้วย Google ยังไม่พร้อมใช้งาน กรุณาเข้าสู่ระบบด้วยอีเมลในระหว่างนี้";

const GOOGLE_ICON = `<svg class="g-icon" viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.97 10.71A5.41 5.41 0 0 1 3.69 9c0-.59.1-1.17.28-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.04l3.01-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/></svg>`;

async function loadMenu() {
  showMenuState("loading");
  try {
    // v1.6.1 (BUG-UC06-01): รู้ว่าเมนูไหน "ผูกกลุ่มตัวเลือก" จากตารางเชื่อมที่ embed มากับคำขอเมนูเดียวกัน (pathname /menu_items)
    //  จึงแสดงเมนูได้แม้คำขอ Master ตัวเลือก (menu_item_option_groups/menu_option_groups/menu_options แยก) ล้มเหลว
    const url = `${SUPABASE_URL}/rest/v1/menu_items?select=id,name,price,category,image_url,is_available,sort_order,menu_item_option_groups(option_group_id)&is_available=eq.true&order=sort_order.asc,id.asc`;
    const res = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
    if (!res.ok) {
      let detail = "";
      try { detail = await res.text(); } catch { /* ignore */ }
      const e = new Error(`HTTP ${res.status}`);
      e.detail = detail;
      throw e;
    }
    const data = await res.json();
    if (!Array.isArray(data)) throw Object.assign(new Error("รูปแบบข้อมูลไม่ถูกต้อง"), { detail: JSON.stringify(data) });
    menu = data;
    optionLinked = new Set(data.filter((m) => Array.isArray(m.menu_item_option_groups) && m.menu_item_option_groups.length > 0).map((m) => String(m.id)));
    // v1.6.1 (BUG-UC06-01): โหลดรายละเอียดตัวเลือกล่วงหน้าแบบไม่รอ — ล้มเหลวก็ไม่กระทบการแสดงเมนู (ตอนกดเลือกจะโหลดใหม่ทุกครั้ง)
    fetchOptionConfig().then((cfg) => { optionConfig = cfg; }).catch((err) => {
      console.error("โหลดตัวเลือกเมนูล่วงหน้าไม่สำเร็จ:", err && err.message);
    });
    if (menu.length === 0) { showMenuState("empty"); return true; }
    renderMenu();
    return true;
  } catch (err) {
    console.error("โหลดเมนูไม่สำเร็จ:", err && err.message, err && err.detail ? err.detail : "");
    showMenuState("error", navigator.onLine === false ? MSG_OFFLINE : MSG_LOAD_FAILED);
    return false;
  }
}

function showMenuState(state, msg) {
  const box = $("menu-state");
  $("menu-grid").innerHTML = "";
  box.hidden = false;
  if (state === "loading") box.innerHTML = `<div class="spinner"></div><p>กำลังโหลดเมนู...</p>`;
  if (state === "empty") box.innerHTML = `<p class="state-title">ยังไม่มีเมนูให้เลือกในขณะนี้</p><p>กรุณาลองใหม่ภายหลัง</p>`;
  if (state === "error") box.innerHTML = `<p class="state-title">⚠️ ${esc(msg)}</p><button class="btn-retry" id="retry">ลองใหม่</button>`;
  if (state === "error") $("retry").addEventListener("click", loadMenu);
}

function renderMenu() {
  $("menu-state").hidden = true;
  $("menu-grid").innerHTML = menu.map((m) => `
    <button class="menu-card" data-id="${esc(m.id)}" aria-label="เลือก ${esc(m.name)} ราคา ${esc(formatBaht(m.price))}">
      <span class="menu-cat">${esc(m.category || "")}</span>
      <span class="menu-name">${esc(m.name)}</span>
      <span class="menu-price">${esc(formatBaht(m.price))}</span>
      <span class="menu-add">+ เลือก</span>
    </button>`).join("");
  $("menu-grid").querySelectorAll(".menu-card").forEach((el) => {
    // v1.4.0: ใส่รูปเมนู (จับคู่ตาม id ใน js/menu-images.js) ไว้บนสุดของการ์ด ด้วย DOM API
    const item = menu.find((m) => String(m.id) === el.dataset.id);
    el.prepend(createMenuImage(item));
    el.addEventListener("click", () => {
      const item = menu.find((m) => String(m.id) === el.dataset.id);
      if (!item) return;
      if (optionLinked.has(String(item.id)) || optionConfig.has(String(item.id))) {
        // UC06: เมนูที่ผูกกลุ่มตัวเลือก -> โหลดตัวเลือกล่าสุดจาก DB แล้วเปิด dialog; เลือกครบแล้วจึงเพิ่มลงตะกร้า
        if (optionDialogOpen) return;
        optionDialogOpen = true;
        const bump = () => { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); };
        (async () => {
          let fresh;
          try { fresh = await fetchOptionConfig(); } catch (err) {
            console.error("โหลดตัวเลือกเมนูไม่สำเร็จ:", err && err.message);
            await openNoticeDialog(item.name, MSG_OPTIONS_LOAD_FAILED);     // Q7: ไม่เพิ่มอะไร
            return;
          }
          optionConfig = fresh;
          const groups = fresh.get(String(item.id));
          if (!groups || groups.length === 0) {
            // เมนูถูกระบุว่ามีตัวเลือก (ตารางเชื่อม) แต่โหลดรายละเอียดตัวเลือกไม่ได้ -> ไม่เพิ่ม แจ้งข้อความไทย (Q7)
            console.error("ไม่พบรายละเอียดตัวเลือกของเมนูที่ผูกกลุ่มตัวเลือก");
            await openNoticeDialog(item.name, MSG_OPTIONS_LOAD_FAILED);
            return;
          }
          if (groups.some((g) => g.is_required && g.options.length === 0)) {
            await openNoticeDialog(item.name, MSG_OPTIONS_UNAVAILABLE);     // Q6: กลุ่มบังคับไม่เหลือตัวเลือก
            return;
          }
          const chosen = await openOptionsDialog(item, groups, formatBaht(item.price));
          if (!chosen) return;                  // AC4: ยกเลิก/Esc/คลิกนอก = ไม่เพิ่ม
          cart = addItem(cart, item, chosen);
          setOrderSuccess("");
          bump();
          renderSummary();
        })().finally(() => { optionDialogOpen = false; });
        return;
      }
      cart = addItem(cart, item);
      setOrderSuccess("");
      el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
      renderSummary();
    });
  });
}

function renderSummary() {
  const t = totals(cart);
  $("sum-qty").textContent = `${t.qty} ชิ้น`;
  $("sum-total").textContent = formatBaht(t.amount);
  $("cart-badge").textContent = t.qty;
  const confirmBtn = $("btn-confirm");
  if (confirmBtn) {
    confirmBtn.disabled = t.qty === 0 || ordering;
    confirmBtn.textContent = ordering ? "กำลังบันทึก..." : "ยืนยันสั่งซื้อ";
  }
  if (cart.lines.length === 0) {
    $("sum-lines").innerHTML = `<li class="empty">ยังไม่มีรายการ</li>`;
    return;
  }
  // UC06: สร้างด้วย DOM API + textContent (ชื่อตัวเลือกไม่ผ่าน innerHTML)
  const list = $("sum-lines");
  list.replaceChildren(...cart.lines.map((l) => {
    const li = node("li", "line");
    li.dataset.id = String(l.id);
    li.dataset.key = lineKey(l);
    const name = node("span", "line-name", l.name);
    if (l.options && l.options.length) name.append(node("span", "line-opts", optionsLabel(l.options)));
    const calc = node("span", "line-calc", `${formatBaht(l.price)} x `);
    calc.append(node("b", "line-qty", String(l.qty)));
    li.append(name, calc, node("span", "line-total", formatBaht(lineTotal(l))));
    // UC07: ปุ่มลบทั้งบรรทัด — ระบุบรรทัดด้วย lineKey (menu_item_id + ชุดตัวเลือก) ชื่อปุ่มผ่าน setAttribute/textContent เท่านั้น
    const del = node("button", "line-del", "ลบ");
    del.type = "button";
    del.dataset.key = lineKey(l);
    const optsText = l.options && l.options.length ? ` ${optionsLabel(l.options)}` : "";
    del.setAttribute("aria-label", `ลบ ${l.name}${optsText}`);
    del.disabled = ordering;
    del.addEventListener("click", () => onDeleteLine(del.dataset.key));
    li.append(del);
    return li;
  }));
}

// UC07: ลบทันที ไม่มี dialog ยืนยัน; ใช้ไม่ได้ระหว่างกำลังส่งคำสั่งซื้อ (AC8)
function onDeleteLine(key) {
  if (ordering) return;
  const idx = cart.lines.findIndex((l) => lineKey(l) === String(key));
  if (idx < 0) return;
  cart = removeLine(cart, key);
  renderSummary();
  if (cart.lines.length === 0) {
    const h = $("sum-h");
    h.setAttribute("tabindex", "-1");
    h.focus();
    return;
  }
  // focus ไปปุ่มลบของบรรทัดถัดไป (ถ้าลบบรรทัดสุดท้าย ใช้บรรทัดก่อนหน้าซึ่งกลายเป็นบรรทัดสุดท้าย)
  const dels = $("sum-lines").querySelectorAll(".line-del");
  const target = dels[Math.min(idx, dels.length - 1)];
  if (target) target.focus();
}

function node(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

// UC06: ตัวเลือกจาก snapshot ใต้ชื่อเมนู เช่น "เส้นเล็ก · น้ำ" (บิลเดิมไม่มีตัวเลือก = ไม่แสดงอะไรเพิ่ม)
function optionNodes(it, className) {
  const label = itemOptionsLabel(it);
  return label ? [node("span", className, label)] : [];
}

function setAuthMessage(text, kind) {
  if (text) openLoginPanel();
  const box = document.getElementById("auth-msg");
  if (!box) return;
  if (!text) {
    box.hidden = true;
    box.textContent = "";
    return;
  }
  box.hidden = false;
  box.className = kind === "info" ? "auth-msg is-info" : "auth-msg";
  box.textContent = text;
}

function setOrderGuard(text) {
  const box = $("order-guard");
  if (!box) return;
  if (!text) {
    box.hidden = true;
    box.textContent = "";
    return;
  }
  box.hidden = false;
  box.textContent = text;
}

function setOrderSuccess(text) {
  const box = $("order-success");
  if (!box) return;
  box.hidden = !text;
  box.textContent = text || "";
}

function itemLine(it) {
  return `${esc(it.name_snapshot)} × ${esc(it.qty)} @ ${esc(formatBaht(it.unit_price_snapshot))}`;
}

function showHistoryPanel() {
  const panel = $("history");
  const wasHidden = panel.hidden;
  panel.hidden = false;
  if (wasHidden) panel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function hideHistory() {
  routeSeq += 1;
  $("history").hidden = true;
  $("history-msg").textContent = "";
  $("history-list").innerHTML = "";
  $("history-detail").innerHTML = "";
  $("history-detail").hidden = true;
}

function renderHistoryList(orders) {
  $("history-detail").hidden = true;
  $("history-detail").innerHTML = "";
  const list = $("history-list");
  list.hidden = false;
  if (orders.length === 0) {
    list.innerHTML = "";
    $("history-msg").textContent = MSG_HISTORY_EMPTY;
    return;
  }
  $("history-msg").textContent = `ทั้งหมด ${orders.length} คำสั่งซื้อ (เรียงจากใหม่ไปเก่า, เวลาไทย)`;
  list.innerHTML = orders.map((o) => `
    <li>
      <button type="button" class="order-card" data-order-id="${esc(o.id)}" aria-label="ดูรายละเอียดคำสั่งซื้อเมื่อ ${esc(formatBangkok(o.created_at))}">
        <span class="order-head"><span class="order-date">${esc(formatBangkok(o.created_at))}</span><b class="order-total">${esc(formatBaht(o.total))}</b></span>
        <span class="order-lines">${o.order_items.map((it) => `<span class="order-line" data-item-id="${esc(it.id)}">${itemLine(it)}</span>`).join("")}</span>
        <span class="order-more">ดูรายละเอียด ›</span>
      </button>
    </li>`).join("");
  list.querySelectorAll(".order-card").forEach((el) => {
    el.addEventListener("click", () => { location.hash = `#order/${el.dataset.orderId}`; });
    const o = orders.find((x) => String(x.id) === el.dataset.orderId);
    if (!o) return;
    el.querySelectorAll(".order-line").forEach((line) => {
      const it = o.order_items.find((x) => String(x.id) === line.dataset.itemId);
      if (it) line.after(...optionNodes(it, "order-line-opts"));
    });
  });
}

function renderOrderDetail(o) {
  $("history-list").hidden = true;
  const box = $("history-detail");
  box.hidden = false;
  $("history-msg").textContent = "";
  box.innerHTML = `
    <h3>รายละเอียดคำสั่งซื้อ</h3>
    <p class="detail-meta">วันเวลา: <b>${esc(formatBangkok(o.created_at))}</b></p>
    <p class="detail-meta">สถานะ: <b>${esc(STATUS_LABELS[o.status] || o.status)}</b></p>
    <ul class="detail-lines">
      ${o.order_items.map((it) => `
      <li class="detail-line" data-item-id="${esc(it.id)}">
        <span class="detail-name">${esc(it.name_snapshot)}</span>
        <span class="detail-calc">${esc(formatBaht(it.unit_price_snapshot))} × <b>${esc(it.qty)}</b></span>
        <span class="detail-total">${esc(formatBaht(it.line_total))}</span>
      </li>`).join("")}
    </ul>
    <p class="detail-grand"><span>ยอดรวมบิล</span><b>${esc(formatBaht(o.total))}</b></p>
    <button type="button" class="btn-secondary" id="detail-back">กลับไปรายการประวัติ</button>`;
  box.querySelectorAll(".detail-line").forEach((li) => {
    const it = o.order_items.find((x) => String(x.id) === li.dataset.itemId);
    const name = li.querySelector(".detail-name");
    if (it && name) name.append(...optionNodes(it, "detail-opts"));
  });
  $("detail-back").addEventListener("click", () => { location.hash = "#history"; });
}

async function showHistoryList() {
  const seq = ++routeSeq;
  showHistoryPanel();
  $("history-detail").hidden = true;
  $("history-list").innerHTML = "";
  $("history-msg").textContent = "กำลังโหลดประวัติ...";
  const { orders, error } = await fetchOrders(supabase);
  if (seq !== routeSeq) return;
  if (error) {
    console.error("โหลดประวัติไม่สำเร็จ:", error.message || error);
    $("history-msg").textContent = MSG_HISTORY_FAILED;
    return;
  }
  renderHistoryList(orders);
}

async function showOrderDetail(id) {
  const seq = ++routeSeq;
  showHistoryPanel();
  $("history-list").hidden = true;
  $("history-detail").hidden = true;
  $("history-detail").innerHTML = "";
  $("history-msg").textContent = "กำลังโหลดรายละเอียด...";
  const { order, error } = await fetchOrder(supabase, id);
  if (seq !== routeSeq) return;
  if (error) {
    console.error("โหลดรายละเอียดบิลไม่สำเร็จ:", error.message || error);
    $("history-msg").textContent = MSG_HISTORY_FAILED;
    return;
  }
  if (!order) {
    $("history-msg").innerHTML = `${esc(MSG_ORDER_NOT_FOUND)} <button type="button" class="btn-secondary" id="notfound-back">กลับไปรายการประวัติ</button>`;
    $("notfound-back").addEventListener("click", () => { location.hash = "#history"; });
    return;
  }
  renderOrderDetail(order);
}

// เส้นทาง (hash): #history = รายการ, #order/<uuid> = รายละเอียดบิล — ต้องล็อกอินก่อนเสมอ (AC3)
async function applyRoute() {
  const hash = location.hash;
  if (hash === "#report") {                 // UC05: หน้ารายงาน (admin) — ตรวจสิทธิ์ใน report-view + RPC
    if (!$("history").hidden) hideHistory();
    await showReport({
      supabase,
      requireAuth,
      onLoginRequired: (msg) => { setAuthMessage(msg, "info"); },
    });
    return;
  }
  if (!$("report").hidden) hideReport();
  const m = /^#order\/(.+)$/.exec(hash);
  if (hash !== "#history" && !m) { if (!$("history").hidden) hideHistory(); return; }
  const session = await requireAuth();
  if (!session) {
    hideHistory();
    setOrderGuard(MSG_LOGIN_REQUIRED_HISTORY);
    setAuthMessage(MSG_LOGIN_REQUIRED_HISTORY, "info");
    return;
  }
  setOrderGuard("");
  if (m) await showOrderDetail(decodeURIComponent(m[1]));
  else await showHistoryList();
}

function clearRouteHash() {
  if (location.hash === "#history" || location.hash.startsWith("#order/") || location.hash === "#report") {
    history.replaceState({}, document.title, `${location.pathname}${location.search}`);
  }
}

function clearProfileCache() {
  cachedProfile = null;
  profileFetchSeq += 1;
  clearAdminCache();
}

function closeUserPanel() {
  const cluster = $("user-cluster");
  const toggle = $("user-menu-toggle");
  if (cluster) cluster.classList.remove("is-open");
  if (toggle) toggle.setAttribute("aria-expanded", "false");
}

function toggleUserPanel() {
  const cluster = $("user-cluster");
  const toggle = $("user-menu-toggle");
  if (!cluster || !toggle) return;
  const open = !cluster.classList.contains("is-open");
  cluster.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
}

function openLoginPanel() {
  const panel = $("login-panel");
  const toggle = $("btn-login-toggle");
  if (!panel || !toggle) return;
  panel.hidden = false;
  toggle.setAttribute("aria-expanded", "true");
}

function closeLoginPanel() {
  const panel = $("login-panel");
  const toggle = $("btn-login-toggle");
  if (!panel) return;
  panel.hidden = true;
  if (toggle) toggle.setAttribute("aria-expanded", "false");
}

function toggleLoginPanel() {
  const panel = $("login-panel");
  if (!panel) return;
  if (panel.hidden) openLoginPanel();
  else closeLoginPanel();
}

function bindHeaderDismiss() {
  if (headerDismissBound) return;
  headerDismissBound = true;
  document.addEventListener("click", (event) => {
    const cluster = $("user-cluster");
    if (cluster && cluster.classList.contains("is-open") && !cluster.contains(event.target)) {
      closeUserPanel();
    }
    const panel = $("login-panel");
    const loginToggle = $("btn-login-toggle");
    if (
      panel &&
      !panel.hidden &&
      !panel.contains(event.target) &&
      !(loginToggle && loginToggle.contains(event.target))
    ) {
      closeLoginPanel();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    closeUserPanel();
    closeLoginPanel();
  });
}

function bindHeaderMedia() {
  if (headerMediaBound || typeof window === "undefined" || !window.matchMedia) return;
  headerMediaBound = true;
  const mq = window.matchMedia(HEADER_COLLAPSE_MQ);
  const onChange = () => { if (!mq.matches) closeUserPanel(); };
  if (mq.addEventListener) mq.addEventListener("change", onChange);
  else if (mq.addListener) mq.addListener(onChange);
}

function focusLogin() {
  openLoginPanel();
  const email = document.getElementById("auth-email");
  if (email) email.focus();
  $("auth-bar").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderLoggedInBar(root, view) {
  root.replaceChildren();
  const cluster = document.createElement("div");
  cluster.className = "user-cluster";
  cluster.id = "user-cluster";

  const avatarWide = document.createElement("span");
  avatarWide.className = "user-avatar user-avatar-wide";
  avatarWide.id = "user-avatar-wide";
  avatarWide.setAttribute("aria-hidden", "true");
  setText(avatarWide, view.avatarLetter);

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "user-menu-toggle";
  toggle.id = "user-menu-toggle";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-haspopup", "true");
  toggle.setAttribute("aria-controls", "user-panel");
  toggle.setAttribute("aria-label", view.name || view.email || "ข้อมูลผู้ใช้");
  const avatarNarrow = document.createElement("span");
  avatarNarrow.className = "user-avatar";
  avatarNarrow.id = "user-avatar-narrow";
  setText(avatarNarrow, view.avatarLetter);
  toggle.appendChild(avatarNarrow);

  const panel = document.createElement("div");
  panel.className = "user-panel";
  panel.id = "user-panel";

  const meta = document.createElement("div");
  meta.className = "user-meta";
  const nameEl = document.createElement("p");
  nameEl.className = "user-name";
  nameEl.id = "user-name";
  if (view.name) setText(nameEl, view.name, true);
  else { nameEl.hidden = true; setText(nameEl, ""); }
  const emailEl = document.createElement("p");
  emailEl.className = "user-email";
  emailEl.id = "user-email";
  if (view.email) setText(emailEl, view.email, true);
  else { emailEl.hidden = true; setText(emailEl, ""); }
  meta.append(nameEl, emailEl);

  const actions = document.createElement("div");
  actions.className = "user-actions";
  const hist = document.createElement("button");
  hist.type = "button";
  hist.className = "btn-history";
  hist.id = "btn-history";
  hist.textContent = "ประวัติการสั่งซื้อ";
  const logout = document.createElement("button");
  logout.type = "button";
  logout.className = "btn-logout";
  logout.id = "btn-logout";
  logout.textContent = "ออกจากระบบ";
  // UC05: ลิงก์ "รายงาน" แสดงเฉพาะ admin (is_admin() ฝั่ง DB); ค่าเริ่มต้นซ่อน
  const report = document.createElement("button");
  report.type = "button";
  report.className = "btn-history btn-report";
  report.id = "btn-report";
  report.textContent = "รายงาน";
  report.hidden = true;
  actions.append(hist, report, logout);
  panel.append(meta, actions);

  const msg = document.createElement("p");
  msg.id = "auth-msg";
  msg.className = "auth-msg";
  msg.hidden = true;

  cluster.append(avatarWide, toggle, panel, msg);
  root.appendChild(cluster);

  hist.addEventListener("click", onHistoryClick);
  report.addEventListener("click", () => {
    closeUserPanel();
    if (location.hash === "#report") applyRoute();
    else location.hash = "#report";
  });
  refreshAdminLink(report);
  logout.addEventListener("click", onLogoutClick);
  toggle.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!isCompactHeader()) return;
    toggleUserPanel();
  });
  bindHeaderDismiss();
  bindHeaderMedia();
}

let adminLinkSeq = 0;
function refreshAdminLink(btn) {
  const user = currentSession && currentSession.user;
  const uid = user && user.id;
  const my = ++adminLinkSeq;
  if (!uid) { btn.hidden = true; return; }
  isAdminUser(supabase, uid).then(({ isAdmin }) => {
    if (my !== adminLinkSeq) return;
    const cur = $("btn-report");
    if (cur) cur.hidden = !isAdmin;
  });
}

function renderAuthBar() {
  const root = $("auth-bar");
  const loggedIn = isLoggedIn(currentSession);
  const user = currentSession && currentSession.user;
  if (loggedIn && user) {
    pendingAuthRedirectMessage = null;
    const fromMeta = metadataNameOf(user);
    const profile = cachedProfile && cachedProfile.id === user.id && !fromMeta ? cachedProfile : null;
    const view = resolveDisplayName(user, profile);
    renderLoggedInBar(root, view);
    if (!fromMeta) {
      const seq = ++profileFetchSeq;
      const uid = user.id;
      fetchOwnProfile(uid).then((data) => {
        if (seq !== profileFetchSeq) return;
        cachedProfile = { id: uid, display_name: data && data.display_name };
        const next = resolveDisplayName(user, cachedProfile);
        if (next.name !== view.name) renderAuthBar();
      });
    }
    return;
  }
  clearProfileCache();
  const googleDisabled = !AUTH_PROVIDERS.google;
  root.innerHTML = `
    <div class="auth-guest">
      <button type="button" class="btn-login-toggle" id="btn-login-toggle" aria-expanded="false" aria-controls="login-panel">เข้าสู่ระบบ</button>
      <p id="auth-msg" class="auth-msg" hidden></p>
      <div class="login-panel" id="login-panel" hidden>
        <button type="button" class="btn-google${googleDisabled ? " is-disabled" : ""}" id="btn-google" ${googleDisabled ? 'aria-disabled="true"' : ""}>
          ${GOOGLE_ICON}
          <span>เข้าสู่ระบบด้วย Google</span>
        </button>
        ${googleDisabled ? `<p class="google-note">ยังไม่พร้อมใช้งาน — ใช้ได้เมื่อเจ้าของเปิด Google OAuth</p>` : ""}
        ${AUTH_PROVIDERS.password ? `
        <form class="auth-form" id="auth-form" autocomplete="on">
          <label>อีเมล
            <input id="auth-email" name="email" type="email" inputmode="email" autocomplete="username" required>
          </label>
          <label>รหัสผ่าน
            <input id="auth-password" name="password" type="password" autocomplete="current-password" required>
          </label>
          <button type="submit" class="btn-login" id="btn-login">เข้าสู่ระบบ</button>
        </form>` : ""}
      </div>
    </div>`;
  $("btn-login-toggle").addEventListener("click", (event) => {
    event.stopPropagation();
    toggleLoginPanel();
  });
  $("btn-google").addEventListener("click", onGoogleClick);
  const form = $("auth-form");
  if (form) form.addEventListener("submit", onPasswordSubmit);
  bindHeaderDismiss();
  if (pendingAuthRedirectMessage) setAuthMessage(pendingAuthRedirectMessage);
}

async function onGoogleClick() {
  if (authBusy) return;
  if (!AUTH_PROVIDERS.google) {
    setAuthMessage(MSG_GOOGLE_UNAVAILABLE, "info");
    return;
  }
  authBusy = true;
  try {
    const { error } = await signInWithGoogle();
    if (error) {
      console.error("ล็อกอินด้วย Google ไม่สำเร็จ:", error.message);
      setAuthMessage(authErrorMessage(error, "google"));
    }
  } catch (err) {
    console.error("ล็อกอินด้วย Google ไม่สำเร็จ:", err && err.message);
    setAuthMessage(authErrorMessage(err, "google"));
  } finally {
    authBusy = false;
  }
}

async function onPasswordSubmit(event) {
  event.preventDefault();
  if (authBusy) return;
  const email = ($("auth-email") && $("auth-email").value || "").trim();
  const password = ($("auth-password") && $("auth-password").value) || "";
  if (!email || !password) {
    setAuthMessage("กรุณากรอกอีเมลและรหัสผ่าน");
    return;
  }
  authBusy = true;
  const btn = $("btn-login");
  if (btn) btn.disabled = true;
  try {
    const { data, error } = await signInWithPassword(email, password);
    if (error || !data || !data.session) {
      console.error("ล็อกอินด้วยอีเมลไม่สำเร็จ:", error && error.message);
      setAuthMessage(authErrorMessage(error));
      return;
    }
    currentSession = data.session;
    renderAuthBar();
    setOrderGuard("");
    hideHistory();
    applyRoute();
  } catch (err) {
    console.error("ล็อกอินด้วยอีเมลไม่สำเร็จ:", err && err.message);
    setAuthMessage(authErrorMessage(err));
  } finally {
    authBusy = false;
    const loginBtn = $("btn-login");
    if (loginBtn) loginBtn.disabled = false;
  }
}

async function onLogoutClick() {
  if (authBusy) return;
  authBusy = true;
  try {
    const { error } = await signOut();
    if (error) console.error("ออกจากระบบไม่สำเร็จ:", error.message);
    currentSession = null;
    clearAuthStorage();
    clearProfileCache();
    renderAuthBar();
    setOrderGuard("");
    setOrderSuccess("");
    hideHistory();
    hideReport();
    clearRouteHash();
    if (error) setAuthMessage(authErrorMessage(error, "signout"));
  } catch (err) {
    currentSession = null;
    clearAuthStorage();
    clearProfileCache();
    renderAuthBar();
    console.error("ออกจากระบบไม่สำเร็จ:", err && err.message);
    setAuthMessage(authErrorMessage(err, "signout"));
  } finally {
    authBusy = false;
  }
}

async function onHistoryClick() {
  const session = await requireAuth();
  if (!session) {
    hideHistory();
    setOrderGuard(MSG_LOGIN_REQUIRED_HISTORY);
    setAuthMessage(MSG_LOGIN_REQUIRED_HISTORY, "info");
    focusLogin();
    return;
  }
  setOrderGuard("");
  if (location.hash === "#history") await showHistoryList();
  else location.hash = "#history";
}

async function onConfirmClick() {
  if (ordering) return;                       // กันกดซ้ำ/ดับเบิลคลิก (UC03-04)
  const t = totals(cart);
  if (t.qty === 0) return;
  setOrderSuccess("");
  ordering = true;
  // 204 (UC07): ส่ง payload จากสำเนาตะกร้า ณ เวลาที่กด; ปุ่มลบถูกปิดตลอดช่วงส่ง (renderSummary ใช้ ordering)
  const cartSnapshot = { lines: cart.lines.map((l) => ({ ...l, options: l.options ? l.options.map((o) => ({ ...o })) : undefined })) };
  renderSummary();
  try {
    const session = await requireAuth();
    if (!session) {
      setOrderGuard(MSG_LOGIN_REQUIRED_ORDER);
      setAuthMessage(MSG_LOGIN_REQUIRED_ORDER, "info");
      focusLogin();
      return;
    }
    setOrderGuard("");
    const { orderId, error } = await placeOrder(supabase, cartSnapshot);
    if (error || !orderId) {
      console.error("บันทึกคำสั่งซื้อไม่สำเร็จ:", error && (error.code || ""), error && (error.message || ""));
      setOrderGuard(orderErrorMessage(error));
      const detail = String((error && (error.details || error.detail)) || "");
      if (detail === "UC03_ITEM_UNAVAILABLE" || detail === "UC03_ITEM_NOT_FOUND") await refreshMenuAndPrune();
      // UC06 (201 Q16): DB ปฏิเสธตัวเลือก -> คงตะกร้าเดิมไว้ทั้งหมด แสดงข้อความไทย (ไม่มีบิลบางส่วน)
      return;
    }
    cart = createCart();                      // ล้างตะกร้าหลังบันทึกสำเร็จ (ยอดรวม 0.00)
    setOrderSuccess(MSG_ORDER_SUCCESS);
    if (!$("history").hidden && location.hash === "#history") showHistoryList();
  } catch (err) {
    console.error("บันทึกคำสั่งซื้อไม่สำเร็จ:", err && err.message);
    setOrderGuard(orderErrorMessage(err));
  } finally {
    ordering = false;
    renderSummary();
  }
}

// เมนูที่ถูกปิดขายระหว่างที่ผู้ใช้เลือก: โหลดเมนูใหม่แล้วเอารายการที่ไม่พร้อมขายออกจากตะกร้า
async function refreshMenuAndPrune() {
  const ok = await loadMenu();
  if (!ok) return;
  const ids = new Set(menu.map((m) => String(m.id)));
  const before = cart.lines.length;
  cart = { lines: cart.lines.filter((l) => ids.has(String(l.id))) };
  if (cart.lines.length !== before) setOrderGuard(`${$("order-guard").textContent} ${MSG_PRUNED}`.trim());
}

function setupCartPill() {
  const pill = document.querySelector(".cart-pill");
  const summary = $("summary");
  if (!pill || !summary || !("IntersectionObserver" in window)) return;
  new IntersectionObserver((entries) => {
    const visible = entries.some((e) => e.isIntersecting);
    pill.classList.toggle("is-hidden", visible);
    pill.setAttribute("aria-hidden", visible ? "true" : "false");
    pill.tabIndex = visible ? -1 : 0;
  }, { threshold: 0 }).observe(summary);
}

function setupGuards() {
  $("btn-confirm").addEventListener("click", onConfirmClick);
  $("report-back").addEventListener("click", () => {
    hideReport();
    clearRouteHash();
    $("menu-h").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("history-back").addEventListener("click", () => {
    hideHistory();
    clearRouteHash();
    $("menu-h").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

$("menu-grid").addEventListener("error", (e) => {
  const el = e.target;
  // v1.4.0: รูปโหลดไม่ได้ → แทนที่ด้วย placeholder 🍱 (ไม่มีไอคอนรูปแตก)
  if (el instanceof HTMLImageElement && el.closest(".menu-card")) el.replaceWith(createMenuPlaceholder());
}, true);

$("app-name").textContent = APP_NAME;
$("app-version").textContent = `${APP_NAME} v${APP_VERSION} (${APP_STORY})`;
document.title = APP_NAME;
renderSummary();
setupCartPill();
setupGuards();
renderAuthBar();

async function bootAuth() {
  const { redirectError } = await consumeAuthCallback();
  currentSession = await getSession();
  // ตาม D-UC02-03 / คำตัดสิน 201: ถ้าล็อกอินอยู่แล้ว แค่ล้าง URL ไม่แสดงข้อความ ไม่ logout/ไม่สลับผู้ใช้
  if (redirectError && !isLoggedIn(currentSession)) {
    pendingAuthRedirectMessage = MSG_OAUTH_REDIRECT_FAILED;
  }
  renderAuthBar();
  await applyRoute();
  onAuthChange((_event, session) => {
    const changed = isLoggedIn(currentSession) !== isLoggedIn(session);
    currentSession = session;
    if (!isLoggedIn(session)) clearProfileCache();
    renderAuthBar();
    if (changed && !isLoggedIn(session)) { setOrderSuccess(""); hideHistory(); hideReport(); clearRouteHash(); }
  });
  window.addEventListener("hashchange", applyRoute);
  window.addEventListener("pageshow", async () => {
    const session = await getSession();
    currentSession = session;
    renderAuthBar();
  });
}

bootAuth();

if (SUPABASE_URL.startsWith("__")) showMenuState("error", "ระบบยังตั้งค่าการเชื่อมต่อฐานข้อมูลไม่ครบ กรุณาแจ้งผู้ดูแล");
else loadMenu();
