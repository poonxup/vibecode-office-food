# Office Food Ordering

Web App สั่งอาหารในออฟฟิศ: แสดงเมนู + ราคา (บาท) ให้เลือก และแสดงสรุปรายการที่สั่ง
เวอร์ชันปัจจุบัน **1.6.0 (UC06)** — เมนูก๋วยเตี๋ยว (ตอนนี้: ก๋วยเตี๋ยวเรือ) เปิด Pop-up ให้เลือกชนิดเส้นและน้ำ/แห้งก่อนเพิ่มลงตะกร้า ตัวเลือกเก็บเป็น Master ใน DB
เวอร์ชัน **1.4.0** — เพิ่มรูปภาพอาหารที่ตรงกับชื่อเมนูในการ์ดเมนู (ไฟล์ WebP ใน `images/menu/`, จับคู่ตาม id ฝั่ง client, แหล่งที่มาใน `Design/Menu_Images_Sources.md`); ก่อนหน้า v1.3.2 — แก้ BUG-UC02-02 (ล้าง token ที่ปนมากับ error ใน URL) และ BUG-UC02-01 (แสดงข้อความไทยเมื่อ OAuth redirect กลับมาพร้อม error); UC04 แสดงชื่อ/อีเมล/avatar ของผู้ใช้ที่มุมขวาบน; UC03 ยืนยันสั่งซื้อ + ประวัติการสั่งซื้อ; UC02 เข้าสู่ระบบ (Email+Password และ Google OAuth) และ US-101 ยังใช้ได้เช่นเดิม

- Hosting: Vercel (static site, ไม่มี build) — project `vibecode-office-food`, team rattakorn-1187
- Database: Supabase project `vibecode-office-food` (ref `yhcjsgbffgabsmsybnle`, ap-southeast-1), schema `public`

## โครงสร้าง

```
index.html            หน้าเว็บหลัก (มีแถบเข้าสู่ระบบ, ปุ่มยืนยันสั่งซื้อแบบกันสถานะล็อกอิน)
styles.css            สไตล์ (responsive มือถือ ≥360px / เดสก์ท็อป; UC04 ย่อ header ที่ ≤640px)
js/config.js          ชื่อแอป, เวอร์ชัน, Supabase URL + publishable key, AUTH_PROVIDERS
js/auth.js            ล็อกอิน OAuth/PKCE + Email+Password, ออกจากระบบ, ตัวช่วย requireAuth สำหรับ UC03, อ่าน profiles.display_name ของตนเอง
js/header.js          UC04: จัดชื่อที่แสดง / ตัวอักษร avatar / ตัวช่วย textContent ของกลุ่มผู้ใช้มุมขวาบน
js/vendor/            supabase-js 2.119.2 แบบไฟล์เดียว (CSP script-src 'self')
js/orders.js          UC03: เรียก RPC place_order, อ่านประวัติ/รายละเอียดบิล (RLS), จัดรูปแบบวันเวลา Asia/Bangkok, แปลง error เป็นข้อความไทย
js/cart.js            logic ตะกร้า (pure functions, ทดสอบด้วย Node ได้)
js/app.js             โหลดเมนูจาก Supabase REST, แสดงผล, ข้อความ error ภาษาไทย, UI ล็อกอินและกลุ่มผู้ใช้ UC04
js/report.js          v1.5.0 UC05: ตรวจช่วงวันที่ / เรียก RPC รายงาน / ข้อความ error ไทย (pure)
js/report-view.js     v1.5.0 UC05: หน้า #report (DOM API + textContent เท่านั้น)
js/menu-options.js    v1.6.0 UC06: โหลด Master ตัวเลือกเมนู (ชนิดเส้น/น้ำ-แห้ง) จาก DB และ Pop-up Dialog (<dialog> + DOM API/textContent)
js/menu-images.js     v1.4.0: จับคู่รูปเมนูตาม menu_items.id (same-origin) และสร้าง <img>/placeholder ด้วย DOM API
images/menu/          v1.4.0: รูปอาหารของแต่ละเมนู (WebP 640×480)
db/001_*.sql          โครงสร้างตารางเมนู + RLS + comment
db/002_*.sql          ข้อมูลตัวอย่าง (categories apply แล้ว, menu_items ไม่ apply)
db/003_*.sql          ถอนสิทธิ์เขียนจาก anon/authenticated (เหลือ SELECT) — v1.0.2
db/004_*.sql          RLS: menu_items อ่านได้เฉพาะ is_available = true; ปิดการอ่าน categories / menu_item_categories — v1.0.3
db/005_*.sql          ตาราง profiles + trigger + backfill บัญชีที่มีอยู่แล้ว — v1.1.0 UC02
db/006_*.sql          ตาราง orders, order_items + RLS + RPC place_order — v1.2.0 UC03
db/007_*.sql          ตาราง app_admins + RPC is_admin / admin_order_report — v1.5.0 UC05
db/008_*.sql          seed admin เจ้าของ (fail-safe, รันแบบ manual เมื่อ 201 สั่ง) — UC05
vercel.json           Security headers ทุก route (CSP แอป / CSP แยกสำหรับ /Design/*, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS)
.vercelignore         ไฟล์ที่ไม่ deploy (db/, Design/Test Case/scripts/, Design/Teaching/, tester/)
Design/               เอกสารโครงการ (Story, Data Model, Mock Data, Test Cases/Results, Bug Reports)
CHANGELOG.md          ประวัติเวอร์ชัน
```

## รันในเครื่อง

```bash
python3 -m http.server 8080   # แล้วเปิด http://localhost:8080
```

ทดสอบ logic: `node --input-type=module -e "import('./js/cart.js').then(m=>console.log(m.formatBaht(1250)))"`

## Deploy

Deploy อัตโนมัติจาก GitHub: push เข้า branch `main` ของ `poonxup/vibecode-office-food` แล้ว Vercel Git integration
จะ deploy ขึ้น Production (project `vibecode-office-food`, https://vibecode-office-food.vercel.app) เอง — ไม่มีขั้นตอน build
และไม่ต้อง deploy ผ่าน Vercel API อีกต่อไป

1. แก้ `APP_VERSION` ใน `js/config.js` และเพิ่มบันทึกใน `CHANGELOG.md` (ถ้าแก้แค่เอกสาร ไม่ต้องเปลี่ยนเวอร์ชัน)
2. ตรวจ secret ก่อน commit (ห้ามมี service_role key)
3. commit แล้ว `git push origin main` → ตรวจสถานะ deployment บน Vercel ให้เป็น READY

หมายเหตุ:
- Git deploy ใช้ `.vercelignore` จึงไม่ deploy `tester/`, `db/`, `Design/Test Case/scripts/`, `Design/Teaching/` (ยังเก็บใน git)
- Git deploy ของ commit 33a339a เคยล้มเหลว (errorCode `git_info_fail`) เพราะ Vercel GitHub App ยังไม่มีสิทธิ์เข้าถึง repo — แก้แล้ว (เจ้าของให้สิทธิ์ 2026-11-19)

## ความปลอดภัย (v1.0.2)

- CSP ไม่อนุญาต inline script: ห้ามใส่ `onclick=`/`onerror=` หรือ `<script>` แบบ inline ใน HTML ให้ผูก event ใน `js/app.js` ด้วย `addEventListener`
- ถ้าเพิ่มโดเมนภายนอก (API, ฟอนต์, สคริปต์) ต้องแก้ CSP ใน `vercel.json`
- ฐานข้อมูล: หน้าเว็บอ่านได้อย่างเดียว ทั้งระดับ RLS และระดับ GRANT
- (v1.0.3) anon อ่านได้เฉพาะเมนูที่ is_available = true (บังคับที่ RLS) และอ่าน categories / menu_item_categories ไม่ได้
- (v1.0.3) ห้ามแสดงข้อความ error ดิบจากเซิร์ฟเวอร์บนหน้าจอ ให้ใช้ข้อความไทยทั่วไป และ log รายละเอียดที่ console.error
- ความเสี่ยงที่ยอมรับและรายการที่รอแก้ด้วยการตั้งค่า: ดู `Design/Security/US-101_accepted_risks.md` และ `Design/Security/UC02_accepted_risks.md`
- (v1.1.0) ล็อกอินใช้ publishable key + PKCE เท่านั้น ห้ามใส่ service_role ในโค้ดฝั่ง client; ตาราง `profiles` อ่านได้เฉพาะเจ้าของแถว และ anon เข้าไม่ถึง


## เข้าสู่ระบบ (UC02)

ทางที่ใช้งานได้ในเวอร์ชันนี้คือ **Email+Password** และ **Google OAuth** (เจ้าของเปิด provider ใน Supabase แล้ว) ตาม D-UC02-03 (2026-11-30) เจ้าของเปิดให้สมัครได้แล้ว (ACT-05 ยกเลิก) และการสมัครด้วยอีเมลต้องยืนยันอีเมลก่อน (`mailer_autoconfirm: false`)

- ดูเมนูและใช้สรุปรายการได้โดยไม่ต้องล็อกอิน (พฤติกรรม US-101 เหมือนเดิม)
- ปุ่ม "เข้าสู่ระบบด้วย Google" ใช้ OAuth 2.0 + PKCE โดย `redirectTo` คงที่ที่ `https://vibecode-office-food.vercel.app` (`AUTH_REDIRECT_URL` ใน `js/config.js`)
- หลังล็อกอินแสดงชื่อ/อีเมลและปุ่มออกจากระบบที่มุมขวาบน (UC04); ออกจากระบบแล้วเซสชันถูกยกเลิกจริงและข้อมูลใน header หายทันที
- ปุ่ม "ยืนยันสั่งซื้อ" และ "ประวัติการสั่งซื้อ" ต้องล็อกอินก่อน; ยืนยันแล้วบันทึกออเดอร์ผ่าน RPC และดูประวัติได้ตาม UC03
- บัญชีทดสอบ: ดู `Design/data/UC02_mock_accounts_v1.0.md` (รหัสผ่านไม่อยู่ใน repo)
- ความเสี่ยงที่ยอมรับ OBS-UC02-01: ดู `Design/Security/UC02_accepted_risks.md`

ขั้นตอนที่เจ้าของตั้งค่า Google OAuth ไว้แล้ว (คงไว้เป็นคู่มือ):

1. Google Cloud Console → สร้าง OAuth Client ชนิด Web application
2. Authorized JavaScript origins: `https://yhcjsgbffgabsmsybnle.supabase.co`
3. Authorized redirect URIs: `https://yhcjsgbffgabsmsybnle.supabase.co/auth/v1/callback`
4. Supabase Dashboard → Authentication → Providers → Google: เปิดแล้วใส่ Client ID / Secret
5. Authentication → URL Configuration: Site URL = `https://vibecode-office-food.vercel.app` และอนุญาต Redirect เฉพาะโดเมนของเรา (`https://vibecode-office-food.vercel.app/**` และ Vercel Preview ของโปรเจกต์นี้)
6. ตาม D-UC02-03: เปิด "Allow new users to sign up" (ACT-05 ยกเลิกแล้ว) และคงการยืนยันอีเมลก่อนใช้งาน (`mailer_autoconfirm: false`)
7. ถ้า Google OAuth redirect กลับมาพร้อม `error` / `error_description` ใน query หรือ hash หน้าเว็บแสดงข้อความ "เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่" แล้วล้างพารามิเตอร์นั้นออกจาก URL (ไม่สะท้อนข้อความดิบจาก URL)

## ฐานข้อมูล

ดูรายละเอียดใน `Design/Data_Model.md` — แก้/เพิ่มเมนูที่ตาราง `menu_items` ผ่าน Supabase Dashboard ได้ทันที ไม่ต้อง Deploy ใหม่

## แสดงข้อมูลผู้ใช้ (UC04, v1.3.0)
- มุมขวาบน: ยังไม่ล็อกอินมีแค่ปุ่ม "เข้าสู่ระบบ" (กดแล้วเปิดแผง Google + อีเมล/รหัสผ่าน)
- หลังล็อกอิน: avatar วงกลมตัวอักษรแรก, ชื่อบรรทัดบน, อีเมลบรรทัดล่าง, ปุ่มออกจากระบบในกลุ่มเดียวกัน
- ชื่อจาก `user_metadata` (`given_name`+`family_name` เมื่อมีทั้งคู่, ไม่เช่นนั้น `full_name`, ไม่เช่นนั้น `name`) ถ้า metadata ไม่มีชื่อจึงใช้ `profiles.display_name` ของตนเอง; ไม่มีชื่อแสดงอีเมลอย่างเดียว; metadata มีน้ำหนักสูงกว่า profiles; อีเมลจาก `auth.user.email` เท่านั้น
- จอ `max-width: 640px` ย่อเป็นปุ่ม avatar (กดเปิดแผง, ปิดด้วยกดซ้ำ / Escape / คลิกนอกแผง)
- แสดงผลด้วย `textContent` ไม่ใช้รูป Google avatar และไม่ผ่อน CSP; ไม่เปลี่ยน schema

## ยืนยันสั่งซื้อและประวัติ (UC03, v1.2.0)
- ปุ่ม "ยืนยันสั่งซื้อ" ในสรุปรายการ: ต้องล็อกอิน, ปิดเมื่อตะกร้าว่าง, บันทึกผ่าน RPC `place_order` เท่านั้น (ส่งแค่ `menu_item_id` + `qty`; ราคา/ยอดรวม/เจ้าของบิล DB กำหนดเอง)
- ประวัติ: ปุ่ม "ประวัติการสั่งซื้อ" หลังล็อกอิน (`#history`), รายละเอียดบิล `#order/<uuid>`
- Security: RLS ตาม `auth.uid()`, anon ไม่มีสิทธิ์ orders/order_items, ไม่มี INSERT/UPDATE/DELETE ตรง — รายละเอียดใน `Design/Data_Model.md` หัวข้อ 10

## รายงานการสั่งอาหาร (UC05, v1.5.0)
- หน้า `#report` เฉพาะ admin (ตาราง `app_admins`); ลิงก์ "รายงาน" อยู่ในเมนูผู้ใช้และแสดงเฉพาะ admin
- ข้อมูลจาก RPC `admin_order_report(p_from, p_to)` (SECURITY DEFINER ตรวจสิทธิ์ทุกครั้ง) ช่วงวันที่ตาม Asia/Bangkok รวมสองวัน ไม่เกิน 92 วัน ไม่นับบิลยกเลิก
- เพิ่ม admin: ทำโดยผู้ดูแลฐานข้อมูลผ่าน SQL/migration เท่านั้น — ดู `Design/Data_Model.md` หัวข้อ 12

## ลบรายการในตะกร้า (UC07, v1.7.0)
- ปุ่ม **ลบ** ท้ายทุกบรรทัดในสรุปรายการที่สั่ง ลบทั้งบรรทัดทันที (ไม่มี dialog ยืนยัน) ใช้คีย์บอร์ดได้ ชื่อปุ่มสำหรับ screen reader เช่น "ลบ ก๋วยเตี๋ยวเรือ เส้นเล็ก · น้ำ"; ใช้ไม่ได้ระหว่างกำลังส่งคำสั่งซื้อ — เฉพาะ client ไม่เปลี่ยน DB

## ตัวเลือกชนิดเส้น / น้ำ-แห้ง (UC06, v1.6.0)
- กด **+ เลือก** ที่เมนูที่ผูกกลุ่มตัวเลือก (ตาราง `menu_item_option_groups`; รอบนี้มีแค่ ก๋วยเตี๋ยวเรือ) จะเปิด Pop-up ให้เลือก **ชนิดเส้น** 1 ค่า และ **น้ำ/แห้ง** 1 ค่า (ไม่มีค่าเลือกไว้ก่อน ปุ่ม "เพิ่มลงตะกร้า" ใช้ได้เมื่อเลือกครบ) ยกเลิก/Esc/คลิกนอกกล่อง = ไม่เพิ่ม
- ตะกร้าแยกบรรทัดตามชุดตัวเลือก (ชุดเดียวกันรวมจำนวน) แสดงตัวเลือกใต้ชื่อเมนู เช่น "เส้นเล็ก · น้ำ" ตัวเลือกไม่มีผลต่อราคา
- ประวัติการสั่งซื้อแสดงตัวเลือกจาก snapshot ใต้ชื่อเมนู เช่น "เส้นเล็ก · น้ำ" (1 ชุดตัวเลือก = 1 แถว order_items)
- แก้ Master (เพิ่ม/ปิดตัวเลือก, ผูกเมนูอื่น) ผ่าน SQL เท่านั้น — ดู `Design/Data_Model.md` §13 และ `db/011_uc06_menu_options.sql` + `db/012_uc06_option_set_key.sql`
