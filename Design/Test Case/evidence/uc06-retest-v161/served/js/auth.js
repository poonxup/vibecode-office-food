// auth.js — สถานะการล็อกอิน (UC02) และตัวช่วยให้ UC03 ใช้ต่อ
// ใช้ supabase-js แบบ vendor (PKCE, flowType 'pkce') ไม่มี secret ฝั่ง client
import { createClient } from "./vendor/supabase.js";
import { SUPABASE_URL, SUPABASE_KEY, AUTH_PROVIDERS, AUTH_REDIRECT_URL } from "./config.js";
import { resolveDisplayName } from "./header.js";

/** ข้อความทั่วไปเมื่อ redirect กลับมาพร้อม error — ใช้ textContent เท่านั้น ห้ามสะท้อนค่าจาก URL */
export const MSG_OAUTH_REDIRECT_FAILED = "เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่";

const AUTH_ERROR_PARAMS = ["error", "error_description", "error_code", "error_uri"];
const AUTH_ERROR_LEFTOVER_PARAMS = [
  "state",
  "sb",
  "code",
  // BUG-UC02-02: token ที่อาจปนมากับ error (ล้างเฉพาะ 7 ชื่อนี้ ไม่ลบ hash param อื่น)
  "access_token",
  "refresh_token",
  "expires_in",
  "expires_at",
  "token_type",
  "provider_token",
  "provider_refresh_token",
];

function hashLooksLikeQuery(raw) {
  if (!raw) return false;
  if (
    raw.startsWith("history") ||
    raw.startsWith("order/") ||
    raw.startsWith("report") ||
    raw.startsWith("summary") ||
    raw.startsWith("menu")
  ) {
    return false;
  }
  return raw.includes("=");
}

function paramsFromHash(hash) {
  const raw = String(hash || "").startsWith("#") ? String(hash).slice(1) : String(hash || "");
  return hashLooksLikeQuery(raw) ? new URLSearchParams(raw) : new URLSearchParams();
}

/** อ่าน error จาก query หรือ hash โดยไม่คืนค่า error_description (กันการสะท้อนขึ้น DOM) */
export function parseAuthRedirectError(href) {
  const url = new URL(href, "https://vibecode-office-food.vercel.app");
  const search = url.searchParams;
  const hashParams = paramsFromHash(url.hash);
  const hasError =
    search.has("error") ||
    search.has("error_description") ||
    search.has("error_code") ||
    hashParams.has("error") ||
    hashParams.has("error_description") ||
    hashParams.has("error_code");
  if (!hasError) return null;
  return { hasError: true };
}

/** คืน path+search+hash ที่ตัด error / error_description / error_code และ leftover (state, sb) แล้ว */
export function buildUrlWithoutAuthErrorParams(href) {
  const url = new URL(href, "https://vibecode-office-food.vercel.app");
  const toRemove = new Set([...AUTH_ERROR_PARAMS, ...AUTH_ERROR_LEFTOVER_PARAMS]);
  for (const name of [...url.searchParams.keys()]) {
    if (toRemove.has(name)) url.searchParams.delete(name);
  }
  const rawHash = url.hash.startsWith("#") ? url.hash.slice(1) : url.hash;
  if (hashLooksLikeQuery(rawHash)) {
    const hp = new URLSearchParams(rawHash);
    let changed = false;
    for (const name of [...hp.keys()]) {
      if (toRemove.has(name)) {
        hp.delete(name);
        changed = true;
      }
    }
    if (changed) {
      const leftover = hp.toString();
      url.hash = leftover ? `#${leftover}` : "";
    }
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

// อ่าน window.location ก่อนสร้าง client เพื่อไม่ให้ detectSessionInUrl กลืน error ไปก่อน
const capturedAuthRedirectError =
  typeof window !== "undefined" ? parseAuthRedirectError(window.location.href) : null;

export function peekAuthRedirectError() {
  return capturedAuthRedirectError;
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    flowType: "pkce",
    // ถ้า URL มี error อยู่แล้ว ปิด detectSessionInUrl เพื่อไม่แลก code และให้กู้เซสชันเดิมจาก storage
    detectSessionInUrl: !capturedAuthRedirectError,
    persistSession: true,
    autoRefreshToken: true,
  },
});

const MSG_OFFLINE = "ไม่สามารถเชื่อมต่อได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่";
const MSG_GENERIC = "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
const MSG_BAD_CREDENTIALS = "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
const MSG_GOOGLE_UNAVAILABLE = "การเข้าสู่ระบบด้วย Google ยังไม่พร้อมใช้งาน กรุณาเข้าสู่ระบบด้วยอีเมลในระหว่างนี้";
const MSG_UNCONFIRMED = "บัญชียังไม่ได้ยืนยันอีเมล กรุณาติดต่อผู้ดูแลระบบ";
const MSG_SIGNOUT_FAILED = "ออกจากระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";

export { AUTH_PROVIDERS };

export function displayNameOf(user, profile) {
  const view = resolveDisplayName(user, profile);
  return view.name || view.email || "";
}

/** อ่าน display_name ของตนเองจาก profiles (RLS own-row) — ไม่เขียน และไม่เก็บลง localStorage */
export async function fetchOwnProfile(userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    console.error("อ่านโปรไฟล์ไม่สำเร็จ:", error.message);
    return null;
  }
  return data;
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    console.error("อ่านเซสชันไม่สำเร็จ:", error.message);
    return null;
  }
  return data.session ?? null;
}

export async function getCurrentUser() {
  const session = await getSession();
  return session?.user ?? null;
}

export function isLoggedIn(session) {
  return Boolean(session && session.user);
}

/** สำหรับ UC03: คืนค่า session ถ้าล็อกอินแล้ว มิฉะนั้นคืนค่า null */
export async function requireAuth() {
  const session = await getSession();
  return session?.user ? session : null;
}

export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
  return () => data.subscription.unsubscribe();
}

function isAuthParamName(name) {
  return (
    name === "code" ||
    name === "state" ||
    name === "error" ||
    name === "error_description" ||
    name === "error_code" ||
    name === "access_token" ||
    name === "refresh_token" ||
    name === "expires_in" ||
    name === "expires_at" ||
    name === "token_type" ||
    name === "provider_token" ||
    name === "provider_refresh_token" ||
    name === "type"
  );
}

function stripAuthParamsFromUrl() {
  const url = new URL(window.location.href);
  let dirty = false;
  const names = [...url.searchParams.keys()];
  for (const name of names) {
    if (isAuthParamName(name)) {
      url.searchParams.delete(name);
      dirty = true;
    }
  }
  let hash = url.hash;
  if (hash && hash.length > 1) {
    const raw = hash.startsWith("#") ? hash.slice(1) : hash;
    if (hashLooksLikeQuery(raw)) {
      const hp = new URLSearchParams(raw);
      let hashDirty = false;
      const hNames = [...hp.keys()];
      for (const name of hNames) {
        if (isAuthParamName(name)) {
          hp.delete(name);
          hashDirty = true;
        }
      }
      if (hashDirty) {
        const leftover = hp.toString();
        url.hash = leftover ? `#${leftover}` : "";
        dirty = true;
      }
    }
  }
  if (dirty) {
    const clean = `${url.pathname}${url.search}${url.hash}`;
    history.replaceState({}, document.title, clean);
  }
}

function currentPathUrl() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

function stripAuthErrorParamsFromUrl() {
  const clean = buildUrlWithoutAuthErrorParams(window.location.href);
  if (clean !== currentPathUrl()) {
    history.replaceState({}, document.title, clean);
  }
}

/** รอให้ supabase-js แลก code แล้วลบ token/code ออกจาก URL (AC9); ถ้ามี error ใน query/hash จะรายงานเพื่อให้ UI แสดงข้อความไทยทั่วไป */
export async function consumeAuthCallback() {
  const redirectError =
    capturedAuthRedirectError ||
    (typeof window !== "undefined" ? parseAuthRedirectError(window.location.href) : null);

  const url = new URL(window.location.href);
  const hashParams = paramsFromHash(url.hash);
  const pendingExchange =
    url.searchParams.has("code") ||
    url.searchParams.has("access_token") ||
    url.searchParams.has("refresh_token") ||
    hashParams.has("access_token") ||
    hashParams.has("refresh_token") ||
    hashParams.has("code");

  // ถ้ามี error ใน URL ไม่พยายามแลก code แม้มี param code ปนมา (กันสลับผู้ใช้)
  if (redirectError) {
    stripAuthErrorParamsFromUrl();
  } else if (pendingExchange) {
    await supabase.auth.getSession();
    stripAuthParamsFromUrl();
  }

  return { redirectError: Boolean(redirectError) };
}

/** เดินสาย OAuth 2.0 + PKCE (Google) — redirectTo คงที่ที่ AUTH_REDIRECT_URL (โดเมน Production) */
export async function signInWithGoogle() {
  const redirectTo = AUTH_REDIRECT_URL;
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: false,
    },
  });
}

export async function signInWithPassword(email, password) {
  return supabase.auth.signInWithPassword({ email, password });
}

export function clearAuthStorage() {
  const sweep = (store) => {
    if (!store) return;
    const keys = [];
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i);
      if (!key) continue;
      const lower = key.toLowerCase();
      if (
        key.startsWith("sb-") ||
        lower.includes("code-verifier") ||
        lower.includes("code_verifier") ||
        lower.startsWith("supabase.auth")
      ) {
        keys.push(key);
      }
    }
    keys.forEach((key) => store.removeItem(key));
  };
  try {
    sweep(window.localStorage);
    sweep(window.sessionStorage);
  } catch (err) {
    console.error("ล้างที่เก็บเซสชันไม่สำเร็จ:", err && err.message);
  }
}

export async function signOut() {
  const { error } = await supabase.auth.signOut({ scope: "global" });
  clearAuthStorage();
  return { error };
}

export function authErrorMessage(error, context) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return MSG_OFFLINE;
  if (!error && context === "google-unavailable") return MSG_GOOGLE_UNAVAILABLE;
  if (!error) return MSG_GENERIC;
  const message = String(error.message || error.error_description || "").toLowerCase();
  const code = String(error.code || error.error_code || error.name || "").toLowerCase();
  if (code === "authretryablefetcherror" || message.includes("failed to fetch") || message.includes("network")) {
    return MSG_OFFLINE;
  }
  if (
    code === "invalid_credentials" ||
    message.includes("invalid login") ||
    message.includes("invalid_credentials") ||
    message.includes("invalid email or password")
  ) {
    return MSG_BAD_CREDENTIALS;
  }
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return MSG_UNCONFIRMED;
  }
  if (
    context === "google" ||
    context === "google-unavailable" ||
    code === "provider_disabled" ||
    message.includes("provider is not enabled") ||
    message.includes("unsupported provider")
  ) {
    return MSG_GOOGLE_UNAVAILABLE;
  }
  if (context === "signout") return MSG_SIGNOUT_FAILED;
  return MSG_GENERIC;
}
