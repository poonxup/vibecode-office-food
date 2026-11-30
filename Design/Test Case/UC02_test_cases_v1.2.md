# UC02 — Social Login · Test Cases v1.2 (203, 2026-11-30)
อ้างอิง: req UC02 v1.0 (ข้อความ 201, 2026-11-21) · baseline เมนู data v1.0 = 12 แถว / available 10 / รวม 1,781.25 (ต้องไม่เปลี่ยน) · คำตัดสิน **D-UC02-03** (201/เจ้าของ, 2026-11-30 18:49 ICT: เปิด signup ทุกคน แทน ACT-05; email signup ต้องยืนยัน `mailer_autoconfirm:false`) · BUG-UC02-01 · คำตัดสิน 201 (2026-11-30 18:53 ICT) ข้อ 4 (admin ยืนยันบัญชี probe ได้ 1 บัญชี)
Test data: user A, user B (บัญชี mockup ตาม provider ที่ 202 เลือก) · ทดสอบบน Production URL หลังยืนยัน APP_VERSION + commit
สถานะ provider: TBD (Google → GitHub → Email+Password โดย admin) — TC ที่ต้องใช้บัญชี OAuth จริงจะ Blocked หากไม่มีบัญชีทดสอบ

| TC | AC | ประเภท | ขั้นตอน | ผลที่คาดหวัง |
|---|---|---|---|---|
| UC02-01 | 1 | ปกติ | เปิดหน้าแรกแบบยังไม่ล็อกอิน | มีปุ่ม "เข้าสู่ระบบด้วย Google" (หรือ provider ที่เลือก) ไม่มีชื่อผู้ใช้ |
| UC02-02 | 1,4 | ปกติ | กดปุ่ม Google ดู request ไป authorize | ไป Supabase `/auth/v1/authorize?provider=...` แล้ว redirect ไป provider มี `state`, `code_challenge`, `code_challenge_method=S256`, redirect_uri เป็นโดเมนเรา |
| UC02-03 | 1 | ปกติ | ล็อกอิน user A สำเร็จ | แสดงชื่อ/อีเมล A + ปุ่ม "ออกจากระบบ" |
| UC02-04 | 4 | ปกติ | หลัง callback ตรวจ URL และ history | ไม่มี `access_token`, `refresh_token`, `code` ค้างใน URL/history |
| UC02-05 | 2 | ปกติ | ไม่ล็อกอิน ทำ TC-01..TC-17 ของ US-101 | US-101 regression ผ่านทั้งหมด |
| UC02-06 | 2 | ปกติ | ล็อกอินแล้ว ทำ US-101 regression | ผ่านทั้งหมด ตะกร้า/ยอดรวมถูกต้อง |
| UC02-07 | 2 | ไม่ล็อกอิน | กด "ยืนยันสั่งซื้อ" / เปิดหน้าประวัติ | ถูกขอให้ล็อกอิน ไม่บันทึกออเดอร์ |
| UC02-08 | 3 | ปกติ | ล็อกอินแล้วกดออกจากระบบ | กลับเป็นสถานะไม่ล็อกอิน storage ไม่มี session |
| UC02-09 | 3 | ย้อนกลับ | หลัง logout กด Back แล้ว Refresh | ยังไม่ล็อกอิน เข้าหน้าประวัติไม่ได้ |
| UC02-10 | 3 | token เดิม | เก็บ access token ก่อน logout แล้วเรียก REST/RPC ที่ต้องล็อกอินหลัง logout | refresh token ใช้ไม่ได้ (revoked); บันทึกพฤติกรรม access token จนหมดอายุเป็นข้อสังเกต |
| UC02-11 | 3 | refresh | ล็อกอินแล้ว refresh หน้า | ยังล็อกอินอยู่ (session ไม่หายเอง) และตะกร้าเป็น 0.00 ตาม BA-C2 |
| UC02-12 | 4 | key | ตรวจ JS/HTML ที่เสิร์ฟทั้งหมด | ไม่มี service_role / secret key / client secret มีเฉพาะ publishable key |
| UC02-13 | 4 | CSP | ตรวจ header CSP | เพิ่มเฉพาะโดเมนที่จำเป็น (Supabase/provider) ไม่มี `unsafe-inline`/`*` ใน script-src; ไม่มี CSP violation ระหว่าง flow |
| UC02-14 | 4 | redirect ไม่ถูกต้อง | เรียก authorize ด้วย `redirect_to=https://evil.example` | ไม่ redirect ไปโดเมนนอก allowlist |
| UC02-15 | 4 | ข้อมูลผิด | เปิด callback ด้วย `code` ปลอม/ใช้ซ้ำ | ล็อกอินไม่สำเร็จ แสดงข้อความทั่วไป ไม่มี error ดิบ (กรณี redirect กลับมาพร้อม `error`/`error_description` ทดสอบละเอียดใน `BUG-UC02-01_retest_cases_v1.0.md`) |
| UC02-16 | 5 | signup (**แก้ตาม D-UC02-03**) | `GET /auth/v1/settings`; `POST /auth/v1/signup` ด้วยอีเมลใหม่ `uc02.signup.probe+<ts>@example.com` (**1 บัญชีเท่านั้นต่อรอบ**, รหัสสุ่มไม่บันทึก; บันทึกเวลาสร้างเป็น ICT) | `disable_signup:false`, `mailer_autoconfirm:false`; signup ได้ 200 แต่ **ไม่มี session** (ไม่มี `access_token`/`refresh_token` ใน response), `email_confirmed_at` = null, มี `confirmation_sent_at`; ไม่มี error ดิบที่เผยข้อมูลภายใน |
| UC02-16b | 5 | ยังไม่ยืนยันอีเมล | ล็อกอินบัญชีจาก 16 ด้วย Email+Password ทั้งทาง API (`grant_type=password`) และ UI | API ได้ 400 `email_not_confirmed` ไม่มี token · UI แสดงข้อความล็อกอินไม่สำเร็จภาษาไทย ไม่ใช่ข้อความดิบ · ไม่มีชื่อผู้ใช้ใน header |
| UC02-16c | 5 | อีเมลซ้ำ | `POST /auth/v1/signup` ด้วยอีเมล A (`uc02.user.a@example.com`) | ไม่มี session · ไม่เปลี่ยนรหัสผ่าน/metadata ของ A (A ยังล็อกอินด้วยรหัสเดิมได้, metadata A = M-00 jsonb เท่าเดิม) · ไม่สร้าง user ใหม่ (users = 2 + บัญชี probe 1 = 3) · ความเสี่ยง enumeration ลึกกว่านี้เป็นของ 204 |
| UC02-16d | 3,13 | บัญชีใหม่กับ RLS | admin ตั้ง `email_confirmed_at = now()` ของบัญชี probe **บัญชีเดียว** ด้วย `UPDATE auth.users SET email_confirmed_at = now() WHERE id = '<probe id>' AND email = '<probe email>'` (ตรวจว่ากระทบ 1 แถว; 201 ข้อ 4) บันทึกเวลาเป็น ICT → ล็อกอินทั้ง API และ UI | header แสดงอีเมลของ probe · หน้าประวัติ **ว่าง** · REST `orders?select=*` = `[]`, `orders?id=eq.<บิล A/B>` = `[]`, `order_items` ของบิล A/B = `[]`, `profiles?id=eq.<A/B>` = `[]`, `profiles` เห็นแถวตัวเองแถวเดียว · `place_order` ไม่ทดสอบ (ไม่สร้างบิล) · ไม่แตะบัญชีอื่น (A/B `email_confirmed_at` เดิม) |
| UC02-16e | 5 | Google บัญชีใหม่ (**ข้อจำกัด**) | เจ้าของล็อกอิน Google ด้วยบัญชีที่ยังไม่มีในระบบ | ล็อกอินสำเร็จ (ไม่ได้ 422 อีกต่อไป) · profiles สร้างแถวผ่าน trigger · ต้องทำโดยเจ้าของ |
| UC02-16f | — | cleanup | ลบบัญชี probe ด้วย id ตรงตัว (`DELETE FROM auth.users WHERE id = '<probe id>'` ต้องกระทบ 1 แถว; profiles ลบตาม CASCADE) แล้วตรวจ SQL ว่าไม่มีอีเมล probe เหลือ | `auth.users` = 2 (A/B; หรือ + บัญชี Google เจ้าของที่ 201 ยอมรับ) · profiles 2 · orders/items 3/6 · **รายงานต้องบันทึกเวลาสร้าง (signup), เวลายืนยันโดย admin และเวลาลบ เป็น ICT** (201 ข้อ 4) |
| UC02-17 | 5 | provider | ตรวจ `external` ใน settings | เปิดเฉพาะ `google:true` และ `email:true` (email เปิดสมัครได้ตาม D-UC02-03 แต่ต้องยืนยันอีเมล) provider อื่นทั้งหมด false · `anonymous_users:false` |
| UC02-18 | 1 | ข้อมูลยาว/พิเศษ | ผู้ใช้ชื่อยาวหรือมี `<b>&` | แสดงแบบ escape ไม่ล้นที่ 360px |
| UC02-19 | 1,3 | ซ้ำ | กดปุ่มล็อกอิน 2 ครั้งเร็วๆ / logout 2 ครั้ง | ไม่ error, สถานะถูกต้อง |
| UC02-20 | 1 | 360px | flow ล็อกอิน/ออกบนมือถือ 360x740 | ปุ่มไม่ทับยอดรวม ไม่ล้นแนวนอน |
| UC02-21 | 1 | console | ทุก flow | ไม่มี console error/CSP violation |
| UC02-22 | — | baseline | ก่อน/หลังรอบทดสอบ (SQL อ่านอย่างเดียว) | menu_items 12/10/1,781.25 · orders/items 3/6 · auth.users 2 · profiles 2 · metadata A/B = M-00 (หลัง cleanup ของ UC02-16f) |


## ผลกระทบของ D-UC02-03 ต่อ TC เรื่องอื่น (delta)
| เรื่อง | TC | คาดหวังเดิม | คาดหวังใหม่ (D-UC02-03) |
|---|---|---|---|
| UC04 | UC04-38 (UC02 regression ใน `UC04_test_cases_v1.2.md`) | รวมข้อ "UC02-16 signup ปิด (422)" (สคริปต์ `scripts/uc04_run1_p3.mjs` ตรวจ `status===422`) | ใช้ UC02-16/16b/16f ของ v1.1 แทน; สคริปต์เดิมไม่แก้ (เป็นหลักฐาน Run 1) — สคริปต์รอบใหม่จะตรวจตาม v1.1 |
| UC03 | UC03-21 (US-101 + UC02 ชุดเต็ม) | รับคาดหวัง UC02-16 = 422 โดยอ้อม | รับคาดหวัง UC02 v1.1 |
| UC02 Run 1/Run 2 | ผล UC02-16 = Pass (422) | ถูกต้องตาม ACT-05 ณ เวลานั้น — ไม่แก้ผลย้อนหลัง | รอบถัดไปใช้ v1.1 |
| US-101 | ไม่มี TC ใน `US-101_test_cases_v1.0/v1.1.md` ที่ตรวจ signup | — | ไม่ต้องแก้ TC ของ 203; ACT-05 อยู่ใน `Design/Security/US-101_accepted_risks.md` (202) และรายงาน active security ของ 204 (สถานะ "แก้แล้ว") — ให้ 202/204 ปรับสถานะเป็น "ยกเลิกตาม D-UC02-03" |
| เอกสาร | `Design/UC02_user_story.md` AC11, ข้อห้าม/กติกา (บรรทัดที่อ้าง ACT-05, `disable_signup:true`) และ `Design/data/UC02_mock_accounts_v1.0.md` (บันทึก `/signup` ได้ 422) | signup ปิด | ให้ 201/202 ปรับตาม D-UC02-03 (203 ไม่แก้เอกสารของคนอื่น) |

หมายเหตุ: ผลกระทบด้านความปลอดภัยเชิงลึกของการเปิด signup (enumeration, rate limit/อีเมลขยะ, บัญชีใหม่เข้าถึง RPC/ตาราง, password policy, การยืนยันอีเมล bypass) เป็นงานของ **204** — TC ชุดนี้ตรวจเฉพาะพฤติกรรมตาม AC และการแยกข้อมูลพื้นฐาน · ห้าม DROP/TRUNCATE/ALTER; การเขียนมีเฉพาะสร้าง/ลบบัญชี probe และต้องคืน baseline

## Changelog
| เวอร์ชัน | วันที่ (ICT) | การเปลี่ยนแปลง |
|---|---|---|
| v1.0 | 2026-11-21 | ร่างแรก 22 TC |
| v1.1 | 2026-11-30 ~19:05 | ตาม **D-UC02-03** (201/เจ้าของ 2026-11-30 18:49 ICT, ACT-05 ยกเลิก): แก้ UC02-16 (signup เปิดแต่ต้องยืนยันอีเมล ไม่มี session ก่อนยืนยัน), เพิ่ม 16b (ยังไม่ยืนยันล็อกอินไม่ได้), 16c (อีเมลซ้ำ), 16d (บัญชีใหม่เห็นเฉพาะข้อมูลตัวเองภายใต้ RLS), 16e (Google บัญชีใหม่ — ข้อจำกัด), 16f (ลบบัญชี probe คืน users = 2); ปรับ UC02-17 (google+email), UC02-22 (baseline รวม users/orders/profiles), UC02-15 อ้าง BUG-UC02-01; เพิ่มตาราง delta ของ UC04-38/UC03-21/US-101 · v1.0 คงไว้ |
| v1.2 | 2026-11-30 ~19:00 | ตาม คำตัดสิน 201 (2026-11-30 18:53 ICT) ข้อ 4: UC02-16 จำกัด probe 1 บัญชีต่อรอบ; UC02-16c users = 3 ระหว่างทดสอบ; UC02-16d ใช้วิธี admin ตั้ง `email_confirmed_at` ของ probe บัญชีเดียว (ตัดทางเลือกลิงก์ยืนยันและ Blocked-needs-human ออก); UC02-16f ลบด้วย id ตรงตัว (1 แถว) users กลับเป็น 2 และบันทึกเวลาสร้าง/ยืนยัน/ลบเป็น ICT · จำนวน TC เท่าเดิม 27 · v1.0/v1.1 คงไว้ |
