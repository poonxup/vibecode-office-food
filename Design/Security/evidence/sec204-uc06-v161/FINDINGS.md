# 204 — UC06 security test on web v1.6.1 (commit 728365a) — FINDINGS

Date: 2026-12-09. Times are Asia/Bangkok (UTC+7). The round ran from 09:59 to 10:08.
Report: `Design/Security/UC06_menu_options_security_test_v1.0.html`

## Counts
- Run: 10 checks (SEC-01–08, 10 and 12). That was 117 REST requests, 3 rollback-only transactions and read-only catalog reads.
- Code review only: 3 checks (SEC-09 XSS, SEC-11 availability, SEC-13 v1.6.1 fallback/focus wrap).
- Not run: 0 checks. Two parts were out of scope: dynamic XSS (it would need a write to the real master) and browser UI (that is 203's work).

## Severity
Critical 0, High 0, Medium 0, Low 0, Info 5.

| # | Check | Severity | Finding |
|---|---|---|---|
| I-1 | SEC-08 | Info/Low | Standard PostgREST/PG errors name objects: `permission denied for table order_item_options` / master tables / `function place_order`, and PGRST202 `public.place_order(foo)`. No data leaks. The P0001 errors are clean: generic Thai, a UC06_* code in DETAIL, and an empty HINT. Same class as BL-UC05-ERRHINT. |
| I-2 | SEC-06 | Info | `place_order` runs `perform 1 from public.menu_options for share`, which locks the whole master table for each order. The only effect is that admin UPDATEs wait briefly. |
| I-3 | SEC-06 | Info | `set_updated_at()` (trigger, SECURITY INVOKER, pre-UC06) is EXECUTE for PUBLIC/anon. |
| I-4 | SEC-03 | Info | qty `1.0` and option `2.0` are accepted as integers (verified only in a rollback tx). No impact. |
| I-5 | SEC-07 | Info | `order_item_options → order_items` is ON DELETE CASCADE. This is acceptable because clients have no DELETE grant. |
| I-6 | SEC-11 | Info | BUG-UC06-01 looks fixed in the v1.6.1 code (menu render no longer waits for the option load). I did not re-test this in a browser. |

## Pass highlights
- Master tables: anon and A get SELECT only. Every POST, UPSERT, PATCH and DELETE returned 42501. Master md5 is unchanged.
- order_item_options: anon gets 42501. A cannot see B's rows; in TX1 the counts for B's item, B's order_items and B's order were all 0 when read as A. Direct writes get 42501.
- place_order tampering: all 41 tamper requests were rejected, and no rows were added.
- Extra keys (in TX1): price, total, name, snapshots, option_set_key, user_id=B and order_id were all ignored. Price came from the DB, snapshots from the master, and the order belonged to auth.uid().
- Snapshot/price: two lines with options [7,1] and [1,7] merged into one row, qty 3, key "1,7". Snapshots match the master. unit 50.00 and total 205.00 (options don't change the price).
- UC06-124 (TX2: options 7,8 inactive; TX3: option 5 inactive): payloads using inactive options and the case with no active soup option were rejected with UC06_BAD_OPTIONS. The controls passed. Everything was rolled back, and 8/8 options are active.
- Function: SECDEF, search_path='', EXECUTE for authenticated only. The live body equals db/012 (which superseded r2) and has no `pg_catalog.unnest`.
- Constraints: option FKs are RESTRICT. The new UNIQUE exists, the old one is gone, the format check exists, and the 12 legacy rows have key ''.
- XSS: option and group names render via textContent only. menu-options.js has no HTML sinks.
- Headers/CSP: identical to the UC05 round.

## Data hygiene
- No real order was created by REST, so nothing was deleted.
- All 3 transactions ended with RAISE EXCEPTION, so they rolled back.
- No DROP, TRUNCATE or ALTER. The owner's rows and app_admins were untouched. No accounts were created.
- Baseline before = after: 4/4, 6/12 (key ''), 0, 2, 12/10/1,781.25, 2/8(8)/2. All md5 values match, including the 09:17 reference.
