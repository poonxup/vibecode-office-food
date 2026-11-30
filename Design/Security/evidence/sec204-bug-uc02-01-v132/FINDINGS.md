# 204 item 4 — v1.3.2 (dca3b00) security check findings

Tested: 2026-11-30 19:43–19:46 (Asia/Bangkok)
Target: https://vibecode-office-food.vercel.app — footer "Office Food Ordering v1.3.2 (UC02 bugfix)"
Commit/files: live `js/auth.js` and `js/config.js` sha256 match repo (auth.js `880f3b981dd6a5dd82388a44d8cbce2fdd75357b40af723f8d82f6d2345b810a`)
CSP/headers: unchanged (`script-src 'self'`; `referrer-policy: strict-origin-when-cross-origin`; `connect-src` only Supabase)
Constraints honored: no login, no signup, did not touch accounts A/B, no DB writes
Evidence: `/workspace/sec204/uc02_v132/` (`results.json`, `item4.mjs`, `evidence/`)

## BUG-UC02-03 / BR-19c — assessment: Info, linked to BL-UC02-HASH

No confirmed security defect. Do not open BUG-UC02-03 as a bug.

Checked on crafted route-prefixed hashes (the form a real OAuth error redirect does not produce, because `redirect_to` is origin only):

- `#history&error=access_denied`
- `#history&error=access_denied&access_token=eyFAKE…&refresh_token=fakeRT123`
- `#order/065b0006-…&error=access_denied&access_token=x`
- same patterns with an XSS canary in `error_description`
- `#history&access_token=eyFAKE…&refresh_token=fakeRT123` (no `error`, so `detectSessionInUrl` stays enabled)

Results:

- Leftover `error` / listed tokens stay in the hash (known `hashLooksLikeQuery()` skip). Address bar and session history keep them. This is the backlog item.
- UI stayed logged out (`#btn-login-toggle` visible, `#user-cluster` hidden).
- `localStorage` / `sessionStorage` / cookies empty — leftover token did not create a session.
- No calls to `/auth/v1/token`, `/auth/v1/user`, or other auth exchange/verify endpoints. Only the normal anon `GET /rest/v1/menu_items`.
- XSS canary (`<script>window.__pwned=1</script><img onerror=…>SEC204CANARY`) was not reflected into DOM / attributes / title / storage; `window.__pwned` stayed unset; no dialog.
- Hash leftovers are not sent in Referer (fragment is not included). Cross-origin Referer is origin only.

Cause remains as 203 reported: `hashLooksLikeQuery()` returns false when the hash starts with `history` / `order/` / `summary` / `menu`, so error detection, URL cleanup, and the `detectSessionInUrl: false` guard are skipped. Hardening belongs in BL-UC02-HASH (split route, then inspect/strip the remainder).

Code note (not a defect in this logged-out run): `#order/<id>&error=…` matches `/^#order\/(.+)$/`, so a logged-in session would pass the polluted id into `fetchOrder`. That path uses `esc()` and does not put the raw id into HTML, so it is not XSS. Not tested logged-in (constraint).

## Item 4 — XSS / info leak / token leftover (query and hash that the app does parse)

All of these passed secure behavior checks:

- Official 202 URLs and canary in query and in hash: generic Thai message via `textContent` only (`เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่`), no raw `error_description` in the DOM, no XSS, URL cleaned to `/`, no session, Back stays on `/`.
- BUG-UC02-02 strip: `#access_token=…&refresh_token=…&error=…` and `?access_token=…&error=…` — message shown, listed token names and error removed, URL `/`, no session, history current entry clean.
- BR-19b: `#id_token=fakeID&sb_token=fakeSB` remains after error is stripped (Info / BL-UC02-HASH). No session, no auth token API.

## Info — first-load Referer of query-string tokens (not a v1.3.2 strip failure)

If the *initial* navigation URL has tokens or `error_description` in the **query string** (not the hash), same-origin first-load requests for `styles.css` and `js/app.js` send the full URL in Referer, because those subresources start before `replaceState` runs.

- Does **not** leak to cross-origin (Google Fonts, Supabase): Referer is only `https://vibecode-office-food.vercel.app/` due to `strict-origin-when-cross-origin`.
- Hash tokens never appear in Referer.
- After cleanup, a later same-origin navigation does not carry the tokens.

This is residual WSTG-SESS / ASVS V3 noise for a crafted query URL, not a regression of dca3b00. Automated script first marked strip-query cases FAIL for this reason; recategorized to Info.

## Bottom line for 201 / the report

- BUG-UC02-01 item 4 (XSS / info leak / token in URL after cleanup): pass on v1.3.2.
- BUG-UC02-02 strip: verified.
- BUG-UC02-03: Info, attach to BL-UC02-HASH — leftover hash on crafted route-prefixed links only; no session, no token consumption, no XSS.
