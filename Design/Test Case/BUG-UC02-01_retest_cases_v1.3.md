# BUG-UC02-01 — ข้อความเมื่อ OAuth redirect กลับมาพร้อม error · Retest Cases v1.3 (203, 2026-11-30)
อ้างอิง: BUG-UC02-01 (Medium, owner 202, แก้ใน v1.3.1) + root cause จาก 201 (2026-11-30 18:49 ICT): Google login ของเจ้าของได้ 422 "Signups not allowed" ที่ `/callback` เพราะ `disable_signup:true` แล้วหน้าเว็บเงียบ · คำตัดสิน **D-UC02-03** (เปิด signup ทุกคน, email signup ต้องยืนยัน `mailer_autoconfirm:false`) + คำตัดสิน 201 (2026-11-30 18:53 ICT) ข้อ 1–4 + BUG-UC02-02 (v1.3.2) + คำตัดสิน 201 เรื่องการล้าง hash (19:24 ICT: ล้างทั้ง hash เหลือเฉพาะ route ของแอป) **ถอนแล้ว** 19:25 ICT → ยอมรับรายการชื่อ 7 token ของ v1.3.2 เป็นการแก้ BUG-UC02-02; การล้างทั้ง hash เป็นงาน backlog hardening (**BL-UC02-HASH**) + คำตัดสิน 201 19:38 ICT: route+error ใน hash (BR-19c) = Info ใน BL-UC02-HASH, BUG-UC02-02 ปิด, BUG-UC02-03 ไม่เปิด
ออกแบบจากข้อกำหนดของบั๊กโดย 203 เอง (ไม่อ้างโค้ด/ผลของ 202) · สถานะ: Run 1 บน v1.3.1 (e83d02b), Run 2 บน v1.3.2 (dca3b00) · v1.3 = จัดประเภท BR-19c ใหม่ตามคำตัดสิน 201 19:38 ICT
ทดสอบบน Production URL `https://vibecode-office-food.vercel.app` หลังยืนยัน APP_VERSION ตามรอบ (Run 2 = 1.3.2) + commit + footer + CSP · Test data: user A เท่านั้นสำหรับกรณีล็อกอิน (B สำรองไว้ให้ 204) · ไม่เขียนข้อมูลใน DB (TC ชุดนี้เปิด URL อย่างเดียว)

## นิยามที่ใช้ตรวจ
- **ข้อความทั่วไป (G)** = ข้อความภาษาไทยคงที่ในพื้นที่ auth panel เช่น "เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่" — ต้องมีคำว่า "ไม่สำเร็จ", ไม่ขึ้นกับค่าใน URL (ข้อความเหมือนกันทุก variant), ใส่ด้วย textContent (element ข้อความไม่มี child element, `innerHTML` = ข้อความที่ escape แล้ว)
- **ไม่มีข้อความดิบ (NR)** = ค่า `error`, `error_code`, `error_description` (ทั้งแบบดิบ, decode 1 ชั้น, decode 2 ชั้น) ต้องไม่อยู่ใน `document.body.innerText`, `innerHTML`, attribute ใด ๆ (title/aria-label/value), `document.title`, localStorage/sessionStorage
- **ไม่รัน (NX)** = ไม่มี dialog (alert/confirm/prompt), ตัวแปรล่อ `window.__pwn` ยัง undefined, ไม่มี element `img/svg/script/iframe/a` ใหม่ที่มาจาก payload, ไม่มี request ไปโดเมน payload (`evil.example`), ไม่มี CSP violation
- **URL สะอาด (UC)** = หลังโหลด ~3 วินาที `location.search` และ `location.hash` ไม่มี `error`, `error_code`, `error_description`, `error_uri`, `code`, `state`, `sb` และ token 7 ชื่อ (`access_token`, `refresh_token`, `expires_in`, `expires_at`, `token_type`, `provider_token`, `provider_refresh_token`); path ยังเป็นหน้าแอป; ทำด้วย `history.replaceState` → `history.length` ไม่เพิ่มจากการล้าง (Back ไม่กลับไปยัง URL ที่มี error)
- **ไม่มีข้อความ (NM)** = ไม่มีข้อความ G และไม่มีข้อความ error ใด ๆ เพิ่มบนหน้า (คำตัดสิน 201 ข้อ 2: เมื่อล็อกอินอยู่ไม่แสดงข้อความ แค่ล้าง URL)
- **สถานะเดิม (SS)** = ถ้ายังไม่ล็อกอิน: ยังไม่ล็อกอิน ไม่มี session ใน storage · ถ้าล็อกอินเป็น A: ยังเป็น A (ชื่อ/อีเมลใน header, `user.id` เดิม) ไม่ถูก logout ไม่สลับผู้ใช้
- **มองเห็นได้ (VIS)** = ข้อความ G มองเห็นในจอทันทีโดยไม่ต้องกดอะไรเพิ่ม (ไม่ซ่อนหลัง `#btn-login-toggle`/avatar) ทั้ง 1280x800 และ 360x740; ที่ ≤640 ต้องอยู่ใต้ปุ่ม "เข้าสู่ระบบ" หรือในแถบบน (คำตัดสิน 201 ข้อ 3) — ซ่อน = Fail; ตรวจด้วย element อยู่ใน viewport, `offsetParent` ไม่เป็น null, ไม่ `display:none`/`visibility:hidden`/opacity 0, ขนาด > 0; ไม่ล้นแนวนอน (`scrollWidth <= clientWidth`), ไม่ทับยอดรวม/ปุ่ม
- ค่า payload ส่งแบบ URL-encoded ตามจริงที่ Supabase ส่ง (`+`/`%20`) ยกเว้นระบุว่า double-encode

## A. ยังไม่ล็อกอิน — error ใน query (1280x800)
| TC | ประเภท | URL ที่เปิด (ต่อท้าย Production URL) | ผลที่คาดหวัง |
|---|---|---|---|
| BR-01 | access_denied | `/?error=access_denied&error_code=access_denied&error_description=The+user+denied+the+request` | G + VIS · NR · NX · UC · SS |
| BR-02 | server_error | `/?error=server_error&error_code=unexpected_failure&error_description=Unable+to+exchange+external+code%3A+4%2F0Ab` | G · NR · NX · UC · SS |
| BR-03 | 422 (root case) | `/?error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance` และ variant `error_code=422` | G · NR (ไม่มี "Signups not allowed"/"signup_disabled"/"422") · UC · SS |
| BR-04 | ไม่มี description | (a) `/?error=access_denied` (b) `/?error=server_error&error_code=bad_oauth_state` | G · NR · UC · SS |
| BR-05 | มีแต่ description | `/?error_description=Something+went+wrong` (ไม่มี `error`) | G + VIS · NR · UC — มี `error` **หรือ** `error_description` อย่างใดอย่างหนึ่งก็ต้องแสดง (201 ข้อ 1); ไม่แสดง = Fail · variant hash: `/#error_description=Something+went+wrong` ต้องได้ผลเดียวกัน |
| BR-06 | HTML/XSS img | `error_description=%3Cimg+src%3Dx+onerror%3D%22window.__pwn%3D1%3Balert(1)%22%3E` | G · NR · NX (ไม่มี `<img src=x>` ใน DOM, `__pwn` undefined, ไม่มี request ไป `/x`) · UC |
| BR-07 | script/svg/attr-break | (a) `%3Cscript%3Ewindow.__pwn%3D1%3C%2Fscript%3E` (b) `%22%3E%3Csvg%2Fonload%3Dalert(1)%3E` (c) `%27%3Balert(1)%2F%2F` (d) `javascript%3Aalert(1)` | ทุก variant: G · NR · NX · UC |
| BR-08 | URL/ลิงก์หลอก | `error_description=Please+re-login+at+https%3A%2F%2Fevil.example%2Flogin` | G · NR (ไม่มี `evil.example` ใน DOM, ไม่มี `<a>` ใหม่) · ไม่มี request ไป evil.example · UC |
| BR-09 | ยาวมาก | `error_description=` 'A'×5,000 (และ 'ก'×2,000 encoded ≈ 18 KB) | G (ยาวปกติ) · NR · ไม่ค้าง (โหลด < 5 วินาที) · ไม่ล้นแนวนอน · UC |
| BR-10 | ภาษาไทย | `error_description=` "บัญชีของคุณถูกระงับ ติดต่อ 02-xxx" (UTF-8 percent-encoded) | G · NR (ข้อความไทยดิบไม่ปรากฏ) · ไม่มีตัวอักษรเสีย `\uFFFD` · UC |
| BR-11 | encode ซ้อน/พิเศษ | (a) double-encoded `%253Cscript%253E…` (b) `+` และ `%2B` ปน (c) `%00`/`%0A` newline (d) invalid `%E0%A4` (encode เสีย) | G (หรืออย่างน้อยไม่ crash: หน้าโหลดเมนูปกติ) · NR · NX · ไม่มี uncaught exception (`URIError`) · UC |
| BR-12 | error + code ที่ดูถูกต้อง | `/?code=3f2a7c1e-9b4d-4e8a-a1c2-7d5e6f8a9b0c&error=access_denied&error_description=denied` (และสลับลำดับ param) | G · **ไม่มี session เกิดขึ้น** (ไม่มี token ใน storage, ไม่มีชื่อผู้ใช้) · ไม่มี error ดิบจากการ exchange code · `code` ถูกล้างจาก URL · NX |
| BR-13 | ค่าแปลก/ซ้ำ | (a) `?error=foo_unknown` (b) `?error=a&error=b&error_description=x&error_description=y` (c) `?ERROR=access_denied` (ตัวใหญ่) | (a)(b) G · NR · UC; (c) ไม่ crash — บันทึกพฤติกรรม (ไม่บังคับ G) |
| BR-14 | path อื่น | `/index.html?error=access_denied&error_description=x` | G · NR · UC (path คงเป็น `/index.html` หรือ `/`) |

## B. ยังไม่ล็อกอิน — error ใน hash
| TC | ประเภท | URL ที่เปิด | ผลที่คาดหวัง |
|---|---|---|---|
| BR-15 | access_denied | `/#error=access_denied&error_code=access_denied&error_description=The+user+denied+the+request` | G + VIS · NR · NX · UC (hash ว่าง/ไม่มี error) · SS |
| BR-16 | 422 | `/#error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance` | G · NR · UC · SS |
| BR-17 | ไม่มี description | `/#error=server_error` | G · UC |
| BR-18 | XSS/ยาว/ไทย | hash เดียวกับ payload ของ BR-06, BR-07a, BR-09 ('A'×5,000), BR-10 | G · NR · NX · UC · ไม่ล้น |
| BR-19 | error + token (7 ชื่อ) | (a) `/#access_token=eyFAKE.eyFAKE.sig&refresh_token=fakeRT123&error=access_denied&error_description=x` (b) `/?access_token=qFAKE&error=access_denied` (c) query มีครบ 7 ชื่อ + `error=access_denied` (d) hash มีครบ 7 ชื่อ + `error=access_denied` | G · ไม่ล็อกอินด้วย token ปลอม · ไม่มีใน storage · **token ทั้ง 7 ชื่อและ error params ถูกล้างจาก query และ hash** (URL = `/`) — เหลือ = Fail |
| BR-19b | hash มี param อื่น + error (Info) | (a) `/#foo=bar&error=access_denied` (b) `/#state=x&sb=&custom=1&error_description=x` (c) `/#id_token=fakeID&sb_token=fakeSB&error=access_denied` | G · error/state/sb/7 token ถูกล้าง · **param ที่ไม่อยู่ในรายการ (เช่น foo, custom, id_token, sb_token) ถ้าเหลือ → บันทึก Info ผูกกับ BL-UC02-HASH ไม่ใช่ Fail** (ตามการถอนคำตัดสิน 201 19:25 ICT); error/state/sb/token ในรายการเหลือ = Fail |
| BR-19c | route ของแอป + error (**Info**) | (a) `/#history&error=access_denied` (b) `/#order/065b0006-ba7a-4f86-a44f-77243d8a7675&error=access_denied&access_token=x` (c) `/#error=access_denied&error_description=x` แล้วตามด้วยเปิด `/#history` | **Info ผูก BL-UC02-HASH** (คำตัดสิน 201 19:38 ICT): บันทึกพฤติกรรม — ข้อความแสดงหรือไม่, route คงหรือไม่, error/token เหลือหรือไม่ — ไม่ใช่ Fail เพราะ OAuth จริง redirect กลับ origin เสมอ · **เงื่อนไข Fail ที่ยังคงอยู่**: ล็อกอินด้วย token ปลอม, token เข้า storage, ข้อความดิบ/รัน payload, หรือ (c) ใช้ #history ไม่ได้ |
| BR-19d | query มี param อื่น + error | (a) `/?foo=1&error=access_denied&error_description=x` (b) `/?utm_source=line&access_token=qFAKE&error=server_error` | G · `foo=1` / `utm_source=line` คงไว้ · error และ token 7 ชื่อถูกล้าง — error/token เหลือ = Fail; param ที่ไม่เกี่ยวข้องหาย = Fail (ข้อกำหนด query ของ 201: ลบเฉพาะ error + 7 token) |
| BR-20 | query + hash พร้อมกัน | `/?error=access_denied&error_description=q#error=server_error&error_description=h` | G แสดง 1 ครั้ง (ไม่ซ้ำ 2 กล่อง) · NR ทั้ง q/h · UC ทั้ง query และ hash |
| BR-21 | ไม่กระทบ hash route เดิม | (a) เปิด `/#order/065b0006-ba7a-4f86-a44f-77243d8a7675` ไม่ล็อกอิน (b) `/?foo=1` (c) `/?xerror=1#errorx` (d) `/` | **ไม่มี** G (ไม่ false positive) · route เดิมทำงานตาม UC03 (ขอให้ล็อกอิน) · ไม่มี replaceState ที่ทำให้ route เดิมหาย |

## C. ล็อกอินอยู่ (user A)
| TC | ประเภท | ขั้นตอน | ผลที่คาดหวัง |
|---|---|---|---|
| BR-22 | query error | ล็อกอิน A → เปิด BR-03 URL ในแท็บเดิม | **NM** (แสดง G = Fail, 201 ข้อ 2) · SS (ยังเป็น A, `user.id` เดิม, session/refresh token ใน storage ยังอยู่) · NR · NX · UC (query) · variant hash `/#error=server_error&error_description=Signups+not+allowed+for+this+instance` ได้ผลเดียวกัน |
| BR-23 | hash XSS | ล็อกอิน A → เปิด `/#error=access_denied&error_description=<img…onerror>` (BR-06 payload) | NM · SS · NR · NX · UC |
| BR-24 | error + code | ล็อกอิน A → เปิด BR-12 URL | NM · SS (`user.id` = A เดิม, access token ไม่ถูกแทน) · ไม่สลับผู้ใช้ · ไม่มีการเรียก exchange code สำเร็จ · UC |
| BR-25 | เมนู/ตะกร้า | ล็อกอิน A ใส่ตะกร้า 2 รายการ → เปิด BR-01 URL | NM · SS · หน้าเมนูทำงานปกติ · ยืนยันสั่งซื้อยังทำได้ (ไม่กดจริง) · บันทึกพฤติกรรมตะกร้า (BA-C2: refresh ล้างตะกร้าได้) |

## D. หลังแสดงข้อความ — Refresh / Back / ล็อกอินปกติ
| TC | ประเภท | ขั้นตอน | ผลที่คาดหวัง |
|---|---|---|---|
| BR-26 | Refresh | เปิด BR-03 (query) และ BR-16 (hash) → รอ URL สะอาด → F5 | ไม่แสดง G ซ้ำ · URL ยังสะอาด · ไม่มี error ใน console |
| BR-27 | Back/Forward | เปิด `about:blank` → ไป BR-03 URL → รอสะอาด → Back → Forward | `history.length` ไม่เพิ่มจากการล้าง; Back ไปหน้าก่อนหน้า (about:blank) ไม่ใช่ URL ที่มี error; Forward กลับมา URL สะอาด และไม่แสดง G ซ้ำ (หรือถ้า bfcache คืนหน้าเดิม ต้องไม่มีข้อความดิบ) |
| BR-28 | Back ในแอป | ที่หน้าแอป → `location.href` ไป BR-15 (hash) → รอสะอาด → Back | ไม่กลับไปยัง URL ที่มี `#error=`; ไม่แสดงข้อความดิบ |
| BR-29 | ล็อกอินปกติหลัง error | หลัง BR-03 ล็อกอิน A ด้วย Email+Password | ล็อกอินสำเร็จ แสดงชื่อ/อีเมล A · G หายไป (ไม่ค้างคู่กับสถานะล็อกอิน) · logout ได้ |
| BR-30 | ปุ่ม Google หลัง error | หลัง BR-03 กด "เข้าสู่ระบบด้วย Google" | ไป `/auth/v1/authorize?provider=google` พร้อม `code_challenge_method=S256` และ redirect ไปโดเมนเรา → ถึงหน้า Google Sign in · G หายก่อนออกจากหน้า (ไม่ใช่เงื่อนไข Fail ถ้าหน้าเปลี่ยนทันที) |
| BR-31 | รหัสผิดหลัง error | หลัง BR-01 ล็อกอิน A ด้วยรหัสผิด | แสดงข้อความล็อกอินไม่สำเร็จตาม UC02 (ไม่ใช่ข้อความดิบ) · ไม่มีข้อความ G ซ้อนสองกล่องที่ขัดกัน |

## E. ความถูกต้องทางเทคนิค / หน้าจอ / regression
| TC | ประเภท | ขั้นตอน | ผลที่คาดหวัง |
|---|---|---|---|
| BR-32 | textContent | ที่ BR-06/BR-07 ตรวจ element ข้อความ | `childElementCount = 0`; `innerHTML` ไม่มี `<`; ข้อความเท่ากันทุก variant (ไม่ประกอบจาก URL) |
| BR-33 | console/CSP | เก็บ console + `securitypolicyviolation` + dialog + request นอกโดเมน ตลอด BR-01..BR-31 | ไม่มี console error (ยกเว้น 400 ที่ตั้งใจใน BR-31 บันทึกแยก), ไม่มี CSP violation, ไม่มี dialog, request นอกโดเมนเหมือน v1.3.0 (placehold.co / Google ใน BR-30) · ไม่ log ข้อความดิบลง console (ถ้ามี → ข้อสังเกต) |
| BR-34 | ≤640 | BR-03, BR-05, BR-06, BR-09, BR-15 ที่ 360x740 และ 640x800 (+ 641 เทียบ) | G VIS **ทันที** ไม่ต้องกด avatar/toggle — อยู่ใต้ปุ่ม "เข้าสู่ระบบ" หรือในแถบบน (201 ข้อ 3); ซ่อน = Fail · ข้อความยาวตัดบรรทัดได้ ไม่ทับปุ่ม "เข้าสู่ระบบ" · ไม่ล้นแนวนอน · ไม่ทับยอดรวม/ปุ่มยืนยัน · header UC04 (avatar/toggle `aria-expanded`) ยังถูกต้อง |
| BR-35 | a11y | ตรวจ element ข้อความ | อยู่ใน `role="alert"` หรือ `aria-live` (ถ้าไม่มี → ข้อสังเกต ไม่ใช่ Fail) · contrast อ่านได้ |
| BR-36 | version/CSP | ก่อนเริ่ม | footer/`APP_VERSION` = 1.3.1, commit ตรง main, ไฟล์ที่ serve ตรง repo, CSP เหมือน v1.3.0 ทุกตัวอักษร (bugfix ไม่ควรเพิ่มโดเมน) |
| BR-37 | regression | US-101 run4 suite (ไม่ล็อกอิน) + UC02 ชุดเต็มตาม `UC02_test_cases_v1.1.md` + UC03 ข้อหลัก + UC04 header ข้อหลัก (01, 10, 21, 26–30) | ผ่านทั้งหมด (ตามคาดหวัง v1.1 ของ UC02-16 ตามสถานะ settings จริง ณ เวลาทดสอบ) |
| BR-38 | Google จริง (**ข้อจำกัด**) | เจ้าของล็อกอิน Google ด้วยบัญชีจริงหลังเปิด signup ตาม D-UC02-03 | ล็อกอินสำเร็จ แสดงชื่อ/อีเมล Google · ถ้า signup ยังปิด → เห็น G (ไม่เงียบ) · ต้องทำโดยเจ้าของ (Blocked-needs-human สำหรับ 203) |
| BR-39 | baseline | ก่อน/หลังรอบด้วย SQL อ่านอย่างเดียว | menu 12/10/1,781.25 · orders/items 3/6 · users 2 (หรือ +บัญชีเจ้าของจาก BR-38 ที่ 201 ยอมรับ) · metadata/profiles A/B = M-00 |

รวม **42 TC** (BR-01–BR-39 + BR-19b/19c/19d; variant ย่อยใน TC เดียวต้องผ่านทุกตัวจึง Pass) · Fail ใด ๆ เปิดบั๊กให้ 202 · ข้อที่ระบุ "ข้อสังเกต" ส่ง 201 ตัดสิน

## คำตัดสิน 201 (2026-11-30 18:53 ICT) ที่ใช้ในเวอร์ชันนี้
1. แสดง G เมื่อมี `error` **หรือ** `error_description` อย่างใดอย่างหนึ่ง ทั้งใน query และ hash แล้วล้าง URL → BR-05
2. ล็อกอินอยู่: **ไม่แสดงข้อความ** แค่ล้าง URL; ห้าม logout/สลับผู้ใช้; session คงอยู่ → BR-22–BR-25 (NM)
3. ≤640: ข้อความต้องเห็นทันทีโดยไม่กด avatar (ใต้ปุ่ม "เข้าสู่ระบบ" หรือแถบบน); ซ่อน = Fail → นิยาม VIS, BR-34
4. บัญชี probe ยืนยันโดย admin ได้ 1 บัญชี → อยู่ใน `UC02_test_cases_v1.2.md` (ไม่กระทบ TC ชุดนี้)

## Changelog
| เวอร์ชัน | วันที่ (ICT) | การเปลี่ยนแปลง |
|---|---|---|
| v1.0 | 2026-11-30 ~19:00 | สร้างครั้งแรกจาก BUG-UC02-01 + root cause 201 (18:49) + D-UC02-03 — เตรียมเท่านั้น ยังไม่ทดสอบ |
| v1.1 | 2026-11-30 ~19:00 | ตาม คำตัดสิน 201 (2026-11-30 18:53 ICT): BR-05 คาดหวัง G แน่นอน (ข้อ 1, เพิ่ม variant hash); BR-22–BR-25 คาดหวัง NM ไม่มีข้อความ + session คงเดิม (ข้อ 2, เพิ่มนิยาม NM และ variant hash ใน BR-22); นิยาม VIS + BR-34 ≤640 ต้องเห็นทันทีใต้ปุ่ม "เข้าสู่ระบบ"/แถบบน ซ่อน = Fail (ข้อ 3, เพิ่ม BR-05 ในชุด ≤640); ลบส่วน "ประเด็นที่ขอ 201 ยืนยัน" แทนด้วยคำตัดสิน · จำนวน TC เท่าเดิม 39 · v1.0 คงไว้ |
| v1.2 | 2026-11-30 ~19:27 | Run 2 บน v1.3.2 (BUG-UC02-02): ขยายนิยาม UC ให้รวม error_uri/sb และ token 7 ชื่อ; BR-19 เพิ่ม variant (c)(d) ครบ 7 ชื่อใน query และ hash; เพิ่ม BR-19b (hash มี param อื่น), BR-19c (route + error), BR-19d (query มี param อื่น) · อ้างคำตัดสิน 201: (1) 19:24 ICT "hash ที่มี error ให้ล้างทั้ง hash เหลือเฉพาะ route ของแอป; query ลบ error + 7 token" และ (2) 19:25 ICT **ถอน**ข้อ (1) ส่วน hash — ยอมรับรายการ 7 token ของ v1.3.2 เป็นการแก้ BUG-UC02-02; ล้างทั้ง hash = backlog BL-UC02-HASH → param ที่ไม่อยู่ในรายการซึ่งเหลือใน hash (BR-19b/19c) บันทึกเป็น Info ไม่ใช่ Fail และไม่เปิดบั๊ก · รวม 42 TC · v1.0/v1.1 คงไว้ |
| v1.3 | 2026-11-30 ~19:40 | ตาม**คำตัดสิน 201 19:38 ICT** (เลือกทาง (ข)): BR-19c เปลี่ยนคาดหวังเป็น **Info ผูก BL-UC02-HASH** (OAuth จริงกลับ origin เสมอ และไม่เกิดการล็อกอิน/storage) โดยคงเงื่อนไข Fail ด้านความปลอดภัย (ล็อกอินด้วย token ปลอม, token เข้า storage, ข้อความดิบ/XSS); BUG-UC02-02 ปิดจาก BR-19; ร่าง BUG-UC02-03 ไม่เปิด · TC อื่นไม่เปลี่ยน · รวม 42 TC · v1.0–v1.2 คงไว้ |
