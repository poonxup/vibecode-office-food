# Changelog

## v1.7.0 — 2026-12-09 — UC07 ลบรายการที่เลือกไว้ในตะกร้า
- ทุกบรรทัดในตะกร้า (สรุปรายการที่สั่ง) มีปุ่ม **ลบ** กดแล้วลบทั้งบรรทัดทันที ไม่มี dialog ยืนยัน (D-UC07-02); บรรทัดเมนูเดียวกันที่ชุดตัวเลือกต่างกัน (UC06) ลบแยกกันได้; บรรทัดที่ค้างเพราะตัวเลือกถูกปิดก็ลบได้
- ยอดรวม (BA-C1), badge และรายการอัปเดตทันที; ลบจนหมด → สถานะว่างเดิม "ยังไม่มีรายการ", badge 0, 0.00 บาท, ปุ่มยืนยันสั่งซื้อใช้ไม่ได้
- ระหว่างกำลังส่งคำสั่งซื้อ ปุ่มลบทุกปุ่มใช้ไม่ได้ (AC8); payload ส่งจากสำเนาตะกร้า ณ เวลาที่กดยืนยัน
- คีย์บอร์ด: ปุ่มเป็น `<button>` ปกติ (Tab/Enter/Space); หลังลบ focus ไปปุ่มลบของบรรทัดถัดไป (ถ้าลบบรรทัดสุดท้ายใช้บรรทัดก่อนหน้า) หรือหัว "สรุปรายการที่สั่ง" ถ้าตะกร้าว่าง
- **UC07-OD1 (202 ตั้ง):** ปุ่มข้อความ "ลบ" สีแดงขอบแดงอ่อน พื้นขาว (ไม่มีไอคอน) ขนาดขั้นต่ำ 44×36 px อยู่ขวาสุดของบรรทัด; aria-label = `"ลบ " + ชื่อเมนู` และต่อ `" " + ตัวเลือก` ถ้ามี เช่น "ลบ ก๋วยเตี๋ยวเรือ เส้นเล็ก · น้ำ", "ลบ ข้าวกะเพราหมูสับไข่ดาว" (สร้างด้วย setAttribute/textContent เท่านั้น); ระบุบรรทัดด้วย `lineKey` = `menu_item_id` หรือ `menu_item_id|option_id เรียงคั่นจุลภาค` (เช่น `4|1,7`) ไม่ใช้ลำดับ DOM หรือข้อความ
- แก้เฉพาะ client: ไม่มี migration ไม่แก้ DB/`place_order` ไม่เก็บตะกร้าลง storage

## v1.6.1 — 2026-12-09 — แก้ BUG-UC06-01 และ BUG-UC06-02 (ไม่มีเปลี่ยน DB)
- **BUG-UC06-01** (UC06-013 / US-101 TC-18b): เดิม `loadMenu()` รอ (`await`) การโหลด Master ตัวเลือกใน try เดียวกับเมนู ถ้าคำขอตัวเลือกล้มเหลว ทั้งหน้าแสดง "โหลดเมนูไม่สำเร็จ" และการ์ดหายหมด. แก้: คำขอเมนู embed ตารางเชื่อม `menu_item_option_groups(option_group_id)` (pathname ยังเป็น `/menu_items`) เพื่อรู้ว่าเมนูไหนต้องเปิด dialog; รายละเอียดตัวเลือกโหลดล่วงหน้าแบบไม่รอ และโหลดใหม่ทุกครั้งที่กดเมนูที่มีตัวเลือก. ผล: ตัวเลือกล้มเหลวตอนโหลดหน้า → เมนู 10 รายการยังแสดง เมนูอื่นเพิ่มลงตะกร้าได้ กดก๋วยเตี๋ยวเรือ → "โหลดตัวเลือกของเมนูไม่สำเร็จ ยังไม่ได้เพิ่มลงตะกร้า กรุณาลองใหม่อีกครั้ง" และไม่เพิ่ม
- **BUG-UC06-02** (UC06-099): เพิ่ม focus wrap ใน dialog ตัวเลือกและ dialog แจ้งเตือน — Tab/Shift+Tab วนเฉพาะ element ใน dialog (radio group นับ 1 จุด, ข้ามปุ่ม disabled) ไม่หลุดไปที่ BODY; Esc ยังปิด และ focus กลับไปการ์ดเมนู
- ไม่แก้ BUG-UC06-03 (201 ยอมรับ NOT NULL DEFAULT ''); ไม่มี migration/การเขียน DB

## v1.6.0 — 2026-12-09 — UC06 เลือกชนิดเส้นและน้ำ/แห้ง สำหรับเมนูก๋วยเตี๋ยว
- Pop-up Dialog (`<dialog>` + `showModal()`) เมื่อกดเลือกเมนูที่ผูกกลุ่มตัวเลือก: 2 กลุ่ม "ชนิดเส้น" (เส้นเล็ก, เส้นใหญ่, บะหมี่กลม, บะหมี่แบน, วุ้นเส้น, เส้นหมี่) และ "น้ำ/แห้ง" (น้ำ, แห้ง) ดึงจาก DB เรียงตาม sort_order เฉพาะ active; ไม่มีค่าเริ่มต้น; ปุ่ม "เพิ่มลงตะกร้า" ใช้ไม่ได้จนเลือกครบ; ยกเลิก / Esc / คลิกนอกกล่อง ไม่เพิ่มอะไร; focus อยู่ใน dialog และกลับไปที่การ์ดเมนูเมื่อปิด; สร้างด้วย createElement/textContent เท่านั้น
- ตะกร้าแยกบรรทัดตาม (เมนู + ชุดตัวเลือก) ชุดเดียวกันรวมจำนวน; แสดงตัวเลือกใต้ชื่อเมนู; ราคาเท่าราคาเมนูเดิม; ส่วนสรุปตะกร้าเปลี่ยนเป็น DOM API (ไม่ใช้ innerHTML)
- ประวัติ (UC03): แสดงตัวเลือกจาก snapshot ใต้ชื่อเมนู เช่น "เส้นเล็ก · น้ำ" ทั้งในรายการและรายละเอียดบิล บิลเดิมแสดงเหมือนเดิม
- DB (additive + 1 การเปลี่ยน unique ที่ 201 อนุมัติ): `db/011_uc06_menu_options.sql` (migrations `uc06_menu_options`, `uc06_menu_options_r2_place_order`) + `db/012_uc06_option_set_key.sql` (migration `uc06_option_set_key`): Master `menu_option_groups`, `menu_options`, ตารางเชื่อม M:N `menu_item_option_groups`; `order_items.option_set_key` (default '') + UNIQUE INDEX (order_id, menu_item_id, option_set_key) สร้างก่อนแล้วจึงลบ UNIQUE เดิม (order_id, menu_item_id) ใน transaction เดียว; snapshot `order_item_options` (ชื่อกลุ่ม/ตัวเลือกเป็นข้อความ, FK RESTRICT ไปยัง Master); RLS: Master อ่านอย่างเดียว (ตัวเลือกเฉพาะ active), snapshot อ่านได้เฉพาะเจ้าของบิล
- `place_order(items jsonb)` (ลายเซ็นเดิม): รับ `option_ids` แบบไม่บังคับ, 1 ชุดตัวเลือก = 1 แถว order_items, ชุดซ้ำรวม qty (≤ 99 ต่อแถว), ตรวจตัวเลือกฝั่ง DB ทั้งหมด ปฏิเสธทั้งบิลด้วย DETAIL `UC06_BAD_OPTIONS`; `search_path = ''` + ชื่อเต็มทุกตัว; EXECUTE เฉพาะ authenticated; เมนูที่ไม่มีตัวเลือกทำงานเหมือนเดิม
- DB ปฏิเสธตัวเลือก ⇒ ตะกร้าคงเดิม + "สั่งไม่สำเร็จ ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ กรุณาลองใหม่อีกครั้ง"; โหลดตัวเลือกไม่ได้ ⇒ ไม่เพิ่ม + ข้อความไทย; กลุ่มบังคับไม่เหลือตัวเลือก active ⇒ "ขออภัย เมนูนี้ไม่พร้อมจำหน่ายชั่วคราว กรุณาเลือกเมนูอื่น"
- รายงาน UC05 ไม่แก้ (รวมตาม menu_item_id) ⇒ ก๋วยเตี๋ยวเรือทุกตัวเลือกนับเป็นเมนูเดียว; UC04 ไม่เกี่ยว; ไม่แก้ข้อมูลเมนู/ข้อมูลจริงของเจ้าของ

## v1.5.0 — 2026-12-08 — UC05 รายงานการสั่งอาหารของลูกค้าทั้งหมด (admin)
- หน้าใหม่ **รายงาน** (`#report`) เฉพาะ admin: ลิงก์ "รายงาน" ในเมนูผู้ใช้แสดงเฉพาะเมื่อ `is_admin()` = true; ผู้ใช้ทั่วไปเปิด `#report` ตรงเห็น "คุณไม่มีสิทธิ์ดูรายงานนี้ (เฉพาะผู้ดูแลระบบ)" ไม่มีข้อมูล; ไม่ล็อกอินเห็น "กรุณาเข้าสู่ระบบก่อนดูรายงาน"
- เลือกช่วง จากวันที่–ถึงวันที่ (ค่าเริ่มต้น วันนี้–วันนี้ ตาม Asia/Bangkok เสมอ ไม่ขึ้นกับ timezone เครื่อง) ตรวจฝั่ง client ก่อน (ไม่เรียก RPC ถ้าผิด) และ DB ตรวจซ้ำ
- สรุป จำนวนบิล / จำนวนลูกค้า (ไม่ซ้ำ) / ยอดรวม + ตารางตามลูกค้า + ตารางตามเมนู; ไม่นับบิล `cancelled`; สร้าง DOM ด้วย createElement/textContent เท่านั้น
- DB (migration `uc05_admin_report` + `uc05_admin_report_r2`, ไฟล์ `db/007_uc05_admin_report.sql`): ตาราง `app_admins` (RLS เปิด, ไม่มี policy, REVOKE ALL จาก anon/authenticated), RPC `is_admin()` และ `admin_order_report(p_from text, p_to text)` (SECURITY DEFINER, `search_path = ''`, EXECUTE เฉพาะ authenticated), index `orders_created_at_idx`; ไม่ผ่อน RLS ของ orders / order_items / profiles; ไม่แก้ข้อมูลเมนู
- Seed admin เจ้าของ (D-UC05-02): `db/008_uc05_seed_owner_admin.sql` (poonxup@gmail.com + email confirmed + Google identity, insert เฉพาะเมื่อพบ 1 แถวพอดี) — **PENDING**: รันซ้ำแบบ manual หลัง 201 ประกาศในห้องว่าเจ้าของล็อกอินแล้ว (ถูก apply ไปแล้ว 1 ครั้งเป็น no-op ได้ 0 แถว ก่อนคำสั่งให้รอ)
- คำตัดสิน 201 ที่ implement: (1) ช่วงนับรวมทั้งสองวัน `(to-from)+1 <= 92` (15 ต.ค.–15 ม.ค. = 93 วัน ถูกปฏิเสธ) (2) ชื่อ-สกุล = `profiles.display_name` ปัจจุบัน ถ้าไม่มีใช้อีเมล (3) นับทุกสถานะยกเว้น cancelled (4) ตารางเมนูรวมตาม `menu_item_id` ชื่อ = name_snapshot ของบิลล่าสุดในช่วง (5) เรียงลูกค้า: ยอดรวมมาก→น้อย แล้วอีเมล A–Z; เรียงเมนู: จำนวนรวมมาก→น้อย แล้ว `menu_item_id` น้อย→มาก (6) วันสุดท้ายรวมถึง 23:59:59.999 เวลาไทย (ก่อน 00:00 ของวันถัดไป)
- ตารางแสดงยอดเงินแบบ BA-C1 ไม่มีคำว่า "บาท" (หัวคอลัมน์ "ยอดรวม (บาท)") เพื่อให้พอดีจอ 360px; กล่องสรุปแสดง "1,250.00 บาท"
- `js/auth.js`: เพิ่ม `report` ในรายการ hash route (ปฏิบัติเหมือน `#history`)
- ไฟล์ที่แก้/เพิ่ม: `js/report.js`, `js/report-view.js` (ใหม่), `js/app.js`, `js/auth.js`, `js/config.js` (1.5.0 / UC05), `index.html`, `styles.css`, `db/007_*`, `db/008_*`, `Design/UC05_user_story.md` (ของ 201; 202 แก้เฉพาะบรรทัด D-UC05-02 ตามที่ 201 มอบหมาย), `Design/Data_Model.md`, README.md, CHANGELOG.md; ไฟล์ของ 203 (UC05 TC v1.0/v1.1, mock data plan v1.0/v1.1) commit ตามต้นฉบับ

## v1.4.0 — 2026-12-04 — เพิ่มรูปภาพอาหารให้ตรงกับชื่อเมนู (Menu images)
- การ์ดเมนูแสดงรูปอาหารที่ตรงกับชื่อเมนู (จับคู่ฝั่ง client ตาม `menu_items.id` ใน `js/menu-images.js`) ครบทั้ง 12 รายการในฐานข้อมูล (รวม id 11, 12 ที่ปิดขาย ซึ่งยังไม่แสดงบนหน้าเว็บตามเดิม)
- ไฟล์รูป WebP 640×480 อยู่ใน repo ที่ `images/menu/` และ serve จากเว็บเราเอง (same-origin; ไม่แก้ CSP) — แหล่งที่มา/ผู้ถ่าย/ไลเซนส์อยู่ใน `Design/Menu_Images_Sources.md`
- `alt` ของรูป = ชื่อเมนู; กำหนด `width`/`height` 640×480 และใช้ `aspect-ratio: 4/3` + `object-fit: cover` เดิม กัน layout shift
- สร้าง `<img>` ด้วย DOM API (`createElement`/`setAttribute`) ไม่ใช้ innerHTML กับข้อมูลรูป
- ไม่ใช้ `menu_items.image_url` จาก DB แสดงผลแล้ว (ค่าใน DB ไม่ถูกแก้) — เดิมเป็น placeholder ภายนอกจาก placehold.co
- รูปโหลดไม่ได้ หรือไม่มีใน mapping → แสดง placeholder 🍱 (เดิมรูปโหลดไม่ได้จะถูกลบออกเฉย ๆ)
- ไม่เปลี่ยนข้อมูลเมนู ราคา สถานะขาย หรือพฤติกรรมอื่น (UC02 auth, UC03 orders/history, UC04 header)
- ไฟล์ที่แก้/เพิ่ม: `js/menu-images.js` (ใหม่), `js/app.js`, `styles.css`, `images/menu/*.webp` (12 ไฟล์), `js/config.js` (1.4.0), `Design/Menu_Images_Sources.md` (ใหม่), CHANGELOG.md, README.md

## v1.3.2 — 2026-11-30 — BUG-UC02-02 ล้าง token ที่ปนมากับ error ใน URL
- เมื่อ URL มี error ร่วมกับ token ให้ล้างเพิ่ม 7 พารามิเตอร์นี้ทั้งใน query และ hash: `access_token`, `refresh_token`, `expires_in`, `expires_at`, `token_type`, `provider_token`, `provider_refresh_token`
- ไม่เปลี่ยนพฤติกรรมอื่นของ v1.3.1 (ข้อความไทยทั่วไป, ไม่สะท้อนค่าดิบ, ไม่แลก code, ผู้ใช้ที่ล็อกอินอยู่แล้วไม่แสดงข้อความและไม่สลับเซสชัน) และไม่ลบ hash param ที่ไม่ใช่รายการนี้
- บันทึก OBS-UC02-03 (Info, 201 ยอมรับ 2026-11-30): การเปลี่ยน hash เป็น `#error=...` ในหน้าโดยไม่รีโหลดยังไม่ถูกจัดการ เพราะ OAuth redirect จริงมีการโหลดหน้าใหม่เสมอ จึงไม่แก้
- ไฟล์ที่แก้: `js/auth.js`, `js/config.js` (1.3.2), CHANGELOG.md, README.md, `Design/Security/UC02_accepted_risks.md`


## v1.3.1 — 2026-11-30 — BUG-UC02-01 แสดงข้อความเมื่อ OAuth redirect กลับมาพร้อม error
- เมื่อหน้าเว็บโหลดแล้วมี `error` และ/หรือ `error_description` ใน query หรือ hash (รวมกรณีมีแค่ `error_description`) ให้แสดงข้อความไทยทั่วไปในแถบเข้าสู่ระบบ: "เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่" ด้วย `textContent` เท่านั้น ไม่สะท้อน `error_description` หรือค่าดิบจาก URL ขึ้น DOM
- ล้าง `error`, `error_description`, `error_code` (และ leftover เช่น `state` / `sb` / `code` ถ้ามี error) ทั้งใน query และ hash ด้วย `history.replaceState` โดยคง path และพารามิเตอร์อื่นไว้
- อ่าน `window.location` ก่อนสร้าง Supabase client; ถ้ามี error จะปิด `detectSessionInUrl` ในรอบนั้น เพื่อไม่ให้ supabase-js กลืน error และไม่พยายามแลก `code`
- ถ้าผู้ใช้ล็อกอินอยู่แล้ว: ไม่แสดงข้อความ, ไม่ logout และไม่สลับผู้ใช้ แค่ล้าง URL เซสชันเดิมยังอยู่
- ผู้ใช้ที่ยังไม่ล็อกอิน: ข้อความอยู่ใต้ปุ่ม "เข้าสู่ระบบ" (นอกแผงที่ซ่อน) จึงเห็นได้ทันทีที่จอ `max-width: 640px` โดยไม่ต้องแตะปุ่มหรือ avatar และเปิดแผงล็อกอินให้ลองใหม่ได้
- ไม่เปลี่ยน schema; PKCE เมื่อสำเร็จ, UC04 header, UC03 สั่งซื้อ/ประวัติ และ Email+Password ยังใช้ได้เช่นเดิม
- ตาม D-UC02-03: เจ้าของเปิดให้สมัครได้ (ACT-05 ยกเลิก) การสมัครด้วยอีเมลต้องยืนยันอีเมลก่อน (`mailer_autoconfirm: false`)
- ไฟล์ที่แก้: `js/auth.js`, `js/app.js`, `js/config.js` (1.3.1, UC02 bugfix), `styles.css`, CHANGELOG.md, README.md, `Design/UC02_user_story.md` (หมายเหตุ AC11), `Design/data/UC02_mock_accounts_v1.0.md`, `Design/Security/US-101_accepted_risks.md`, `Design/Security/UC02_accepted_risks.md`


## v1.3.0 — 2026-11-30 — UC04 แสดงข้อมูลผู้ใช้ที่มุมขวาบน
- หลังล็อกอิน กลุ่มผู้ใช้อยู่มุมขวาบน: avatar วงกลม (ตัวอักษรแรกของชื่อ หรือของอีเมลถ้าไม่มีชื่อ), ชื่อบรรทัดบน, อีเมลบรรทัดล่าง (ตัวเล็ก/สีรอง), ปุ่มออกจากระบบอยู่ในกลุ่มเดียวกัน (คงปุ่มประวัติการสั่งซื้อของ UC03)
- แหล่งชื่อตามคำตัดสินของ 201: `user_metadata` ก่อน — `given_name`+`family_name` เมื่อมีทั้งคู่, ไม่เช่นนั้น `full_name`, ไม่เช่นนั้น `name`; ถ้า metadata ไม่มีชื่อเลยจึงใช้ `profiles.display_name`; ถ้ายังไม่มี แสดงอีเมลอย่างเดียว; ถ้า metadata กับ profiles ไม่ตรงกัน ให้ใช้ metadata; ทุกค่า trim ช่องว่างอย่างเดียวถือว่าไม่มี
- อีเมลอ่านจาก `auth.user.email` เท่านั้น ไม่ดึงจากช่องกรอกของ client
- ยังไม่ล็อกอิน: มุมขวาบนมีแค่ปุ่ม "เข้าสู่ระบบ" กดแล้วเปิดแผง Google + อีเมล/รหัสผ่านแบบเดิม
- จอกว้างกว่า 640px แสดงชื่อ อีเมล และปุ่มออกจากระบบเสมอ; ที่ `max-width: 640px` ย่อเหลือปุ่ม avatar (`aria-expanded`) กดซ้ำ / Escape / คลิกนอกแผงเพื่อปิด — ปุ่มออกจากระบบอยู่ในแผง
- ข้อความยาวตัดด้วย … (CSS text-overflow) และมี `title` เป็นข้อความเต็ม
- แสดงผลด้วย `textContent` / `setAttribute` เท่านั้น ไม่ใช้ `innerHTML` กับข้อมูลผู้ใช้ และไม่ใช้รูป Google avatar (ไม่ผ่อน CSP)
- ไม่เปลี่ยน schema, ไม่บันทึก PII เพิ่มใน DB / log / localStorage นอกเหนือเซสชันของ supabase-js
- ไฟล์ใหม่/แก้: `js/header.js`, `js/app.js`, `js/auth.js`, `js/config.js` (1.3.0, UC04), `styles.css`, `Design/UC04_user_story.md`, `Design/Data_Model.md`, README.md


## v1.2.0 — 2026-11-30 — UC03 ยืนยันสั่งซื้อ + ประวัติการสั่งซื้อ
- รวมการเปิด Google OAuth จาก v1.1.1 (`AUTH_PROVIDERS.google = true`, `AUTH_REDIRECT_URL` คงที่, PKCE) เข้า Production พร้อม UC03
- ปุ่ม "ยืนยันสั่งซื้อ" ในสรุปรายการ: ปิดเมื่อตะกร้าว่างและระหว่างกำลังบันทึก (กันกดซ้ำ), ต้องล็อกอินก่อน, สำเร็จแล้วบันทึกออเดอร์ ล้างตะกร้า (0 ชิ้น / 0.00 บาท) และแสดงข้อความสำเร็จ; ถ้าผิดพลาดตะกร้าไม่ถูกล้างและแสดงข้อความไทยที่เป็นมิตร (ไม่เผยรายละเอียดระบบ)
- หน้าประวัติการสั่งซื้อ (`#history`) เรียงใหม่ → เก่า วันเวลา Asia/Bangkok (dd/mm/yyyy HH:mm:ss น.) รายการ จำนวน ราคาต่อหน่วย ยอดรวมบิล รูปแบบ 1,250.00; กดบิลดูรายละเอียด (`#order/<uuid>`) พร้อมยอดรวมบรรทัด; ไม่มีประวัติแสดงข้อความ empty-state; ไม่ล็อกอินไม่แสดงประวัติ; ออกจากระบบล้างข้อมูลประวัติออกจากหน้า
- เมนูที่ถูกปิดขายระหว่างที่ผู้ใช้เลือก: RPC ปฏิเสธทั้งบิล หน้าเว็บโหลดเมนูใหม่และนำรายการที่ไม่พร้อมขายออกจากตะกร้า
- DB (db/006, migration `uc03_orders`): ตาราง `orders`, `order_items` + RPC `place_order(items jsonb)` (SECURITY DEFINER, EXECUTE เฉพาะ authenticated). Client ส่งแค่ `menu_item_id` + `qty`; `user_id` = `auth.uid()`; ราคา/ชื่อ/ยอดรวม DB อ่านจาก `menu_items` แล้ว snapshot เอง (ฟิลด์ price/total/user_id ที่ client ส่งมาถูกละเลย). ปฏิเสธตะกร้าว่าง, qty ไม่ใช่จำนวนเต็ม 1–99, เมนูไม่มีจริง, `is_available = false`
- RLS: SELECT เฉพาะแถวของตนเอง (`auth.uid()`); REVOKE ALL จาก anon/public; authenticated มีแค่ SELECT (ไม่มี INSERT/UPDATE/DELETE ตรง)
- UC03-OD1: ตามคำตัดสินของ 201 รอบนี้ใช้สถานะ `confirmed` เท่านั้น (หน้าเว็บแสดง "ยืนยันแล้ว"); ค่า preparing/completed/cancelled อยู่ใน constraint ได้ แต่ไม่มี UI หรือขั้นตอนเปลี่ยนสถานะ
- ไม่แก้ข้อมูลเมนู baseline (12 / 10 / 1,781.25) และตาราง profiles
- ไฟล์ใหม่/แก้: db/006_uc03_orders.sql, js/orders.js, js/app.js, js/config.js (1.2.0, UC03, google=true), js/auth.js (`AUTH_REDIRECT_URL`), index.html, styles.css, Design/Data_Model.md, README.md

## v1.1.1 — 2026-11-30 — UC02 เปิดปุ่ม Google หลังเจ้าของเปิด provider
- ตั้ง `AUTH_PROVIDERS.google = true` ใน `js/config.js` หลังเจ้าของเปิด Google provider ใน Supabase (201 ยืนยัน `/auth/v1/authorize?provider=google` ได้ 302 ไปหน้า Google Sign in)
- `redirectTo` ของ Google OAuth ใช้ค่าคงที่ `AUTH_REDIRECT_URL = https://vibecode-office-food.vercel.app` (ไม่ใช้ `location.origin`) และยังเป็น OAuth 2.0 + PKCE (`flowType: 'pkce'`)
- บันทึกความเสี่ยงที่ยอมรับ OBS-UC02-01 ใน `Design/Security/UC02_accepted_risks.md` ตามคำตัดสินของ 201 (Accepted risk / Info) และผลการตรวจของ 204
- รวมรายงานและหลักฐาน UC02 Run 1 ของ 203 (`Design/Test Case/UC02_test_results_run1_v1.0.html` และไฟล์ประกอบ) โดยไม่แก้เนื้อหา
- Email+Password, การปิดสมัครเอง (ACT-05) และพฤติกรรมเมนู US-101 เหมือนเดิม

## v1.1.0 — 2026-11-21 — UC02 เข้าสู่ระบบ (Social Login / ทางสำรอง Email+Password)
- ผู้ให้บริการที่ใช้จริง: **ลำดับ 3 Email+Password** ด้วยบัญชี mockup ที่ผู้ดูแลสร้างให้ (signup ยังปิดตาม ACT-05)
  - ลำดับ 1 Google OAuth ทำไม่ได้ในรอบนี้: การสร้าง Google Cloud OAuth Client และการเปิด provider ใน Supabase Auth ต้องใช้บัญชีเจ้าของ (Dashboard / Management API) — connector ไม่มีเครื่องมือตั้งค่า Auth และเครื่องนี้ไม่มี Management API token
  - ลำดับ 2 GitHub OAuth ติดบล็อกเดียวกัน (สร้าง GitHub OAuth App ต้องใช้เว็บ UI และต้องเปิด provider ใน Supabase Dashboard)
- ปุ่ม "เข้าสู่ระบบด้วย Google" มีบนหน้าเว็บและเดินสาย `signInWithOAuth({ provider: 'google' })` แบบ OAuth 2.0 + PKCE (`flowType: 'pkce'`, `redirectTo` เป็น origin ปัจจุบัน) ไว้แล้ว แต่ยังแสดงว่าไม่พร้อมใช้งานจนกว่าเจ้าของจะเปิด provider (`AUTH_PROVIDERS.google = false` ใน `js/config.js`)
- มีฟอร์มเข้าสู่ระบบด้วยอีเมล+รหัสผ่าน (เฉพาะเข้าสู่ระบบ ไม่มีฟอร์มสมัครสมาชิก)
- หลังล็อกอินแสดงชื่อ/อีเมลและปุ่มออกจากระบบ; `signOut({ scope: 'global' })` แล้วยกเลิกเซสชันและล้างที่เก็บในเบราว์เซอร์ กดย้อนกลับหรือรีเฟรชแล้วไม่กลับเข้าสู่ระบบเดิม
- หลัง callback ลบ `code` / token ออกจาก URL ด้วย `history.replaceState`
- ท่องเมนูและใช้สรุปรายการตาม US-101 ได้โดยไม่ต้องล็อกอิน; ปุ่ม "ยืนยันสั่งซื้อ" และ "ประวัติการสั่งซื้อ" เป็นตัวกัน (ยังไม่ล็อกอินจะถูกขอให้ล็อกอิน, ล็อกอินแล้วจะแจ้งว่าพร้อมใน UC03) — ยังไม่บันทึกออเดอร์
- เพิ่มตาราง `public.profiles` (db/005, migration `uc02_profiles`) + trigger สร้างโปรไฟล์เมื่อมีผู้ใช้ใหม่ + backfill บัญชีที่มีอยู่แล้ว; RLS ให้เห็นเฉพาะแถวของตนเอง; anon ไม่มีสิทธิ์
- vendor `@supabase/supabase-js` 2.119.2 ที่ `js/vendor/supabase.js` เพื่อให้ CSP `script-src 'self'` ยังใช้ได้ (ไม่เพิ่ม CDN)
- CSP ยังเชื่อมต่อได้เฉพาะโดเมน Supabase เดิม ไม่เปิดโดเมนใหม่ที่ไม่จำเป็น
- บัญชีทดสอบ user A / user B สร้างโดย 203 (ดู `Design/data/UC02_mock_accounts_v1.0.md`) รหัสผ่านไม่อยู่ใน repo


## docs — 2026-11-19 — Deploy อัตโนมัติจาก GitHub (ยังเป็น v1.0.3 ไม่มีการแก้โค้ดแอป/DB)
- Deploy ขึ้น Production อัตโนมัติเมื่อ push เข้า branch `main` ของ GitHub `poonxup/vibecode-office-food` ผ่าน Vercel Git integration — ไม่ต้อง deploy ผ่าน Vercel API อีกต่อไป
- ก่อนหน้านี้ Git deploy ของ commit 33a339a ล้มเหลว (errorCode `git_info_fail`) เพราะ Vercel GitHub App ยังไม่มีสิทธิ์เข้าถึง repo — เจ้าของให้สิทธิ์แล้ว (201 ยืนยัน Git deploy ของ 2f7d9fe = READY)
- Git deploy ใช้ `.vercelignore` จึงไม่ deploy tester/, db/, Design/Test Case/scripts/, Design/Teaching/ (ยังเก็บใน git)
- เพิ่ม `Design/Security/US-101_accepted_risks.md`: OBS-04/ACT-29 (PostgREST error ดิบที่ชั้น API) และ ACT-31 (CORS กว้าง, ข้อมูล public read-only) เป็น Accepted Risk โดย 201 ส่วน ACT-05 (ปิด self-signup) แก้แล้วด้วยการตั้งค่า: เจ้าของตั้ง `disable_signup=true` ใน Supabase Dashboard, 204 ยืนยัน 2026-11-19 (commit 2b08a56); ACT-03 (http → https) ยัง Blocked/Info รอเจ้าของตรวจจากเครือข่ายของตัวเอง
- เพิ่มผลทดสอบ Run 4 ของ 203 (US-101_test_results_run4_v1.0.html / .json, evidence/run-4/, scripts r4) โดยไม่แก้ไขไฟล์
- ตรวจว่า Git push เข้า main หลังลิงก์โปรเจกต์ Vercel กับ GitHub repo แล้ว จะทริกเกอร์ auto-deploy จริง

## v1.0.3 — 2026-11-19 — US-101 web security fixes (ตามรายงาน 204 US-101_web_security_review_v1.0 / US-101_sqli_test_v1.0) — ไม่มีการเปลี่ยน feature/AC
- AUTHZ-01 (WSR-12/WSR-32): db/004 — policy menu_items_read เปลี่ยนเป็น using (is_available = true) anon/authenticated อ่านเมนูที่ซ่อนผ่าน REST ไม่ได้อีก (migration us101_rls_tighten_read)
- AUTHZ-02 (WSR-13): db/004 — ลบ policy SELECT และ REVOKE SELECT ของ anon/authenticated บน categories, menu_item_categories (UI ยังไม่ใช้) RLS ยังเปิด
- SQLI-06 (WSR-38): js/app.js — ข้อความ error ดิบจาก PostgREST/Supabase ไม่แสดงบนหน้าจอ ผู้ใช้เห็นข้อความไทยทั่วไป รายละเอียด log ที่ console.error เท่านั้น ปุ่ม "ลองใหม่" ทำงานเหมือนเดิม
- WSR-04: .vercelignore เพิ่ม Design/Teaching/ (เก็บใน git ไม่เผยแพร่บน Production)

## v1.0.2 — 2026-11-19 — US-101 security fixes (ตามรายงาน 204 Security Findings v1.0) — ไม่มีการเปลี่ยน feature/AC
- S-12: db/003_us101_revoke_write_grants.sql — REVOKE INSERT, UPDATE, DELETE, TRUNCATE, TRIGGER, REFERENCES จาก anon/authenticated ทั้ง 3 ตาราง เหลือ SELECT อย่างเดียว (apply แล้ว, ไม่แก้ข้อมูล)
- S-04/S-16: ย้าย onerror แบบ inline ของรูปเมนูไปผูกด้วย addEventListener ใน js/app.js (พฤติกรรมเดิม: รูปโหลดไม่ได้ -> เอารูปออก); ปุ่ม "ลองใหม่" ใช้ addEventListener
- S-04/S-05/S-06: vercel.json เพิ่ม headers ทุก route: Content-Security-Policy (frame-ancestors 'none'), X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy camera=(), microphone=(), geolocation=(); คง HSTS
- S-14: .vercelignore ไม่ deploy Design/Test Case/scripts/ (ยังอยู่ใน git) และ tester/; Design/Security/ เผยแพร่บน Production
- deploy 2 (2026-11-19, ยังเป็น v1.0.2 ไม่มีการแก้โค้ดแอป):
  - ไม่ deploy db/ ขึ้น Production อีกต่อไป (ยังอยู่ใน git) — .vercelignore
  - db/003 ส่วนที่ 2: ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLES FROM anon, authenticated (migration us101_revoke_default_write_privs); role supabase_admin เปลี่ยนไม่ได้ (permission denied) บันทึกไว้ใน SQL
  - vercel.json: CSP แยกสำหรับ /Design/* (script-src 'none'; style-src อนุญาต 'unsafe-inline' ให้รายงาน HTML แสดงสไตล์ได้) หน้าแอปใช้ CSP เดิม; header อื่นเหมือนเดิมทุก route

## v1.0.1 — 2026-11-18 — US-101 fix round 1 (req v1.1)
- BUG-001 (AC7/TC-16, Low): ปุ่มลอย 🛒 บนจอมือถือ (≤820px) บังจำนวนรวม/ราคารวมในสรุป → ซ่อนปุ่มอัตโนมัติเมื่อส่วนสรุป (#summary) อยู่บนจอ (IntersectionObserver) แสดงกลับเมื่อเลื่อนออก; ตรวจที่ 360/390/1280px ไม่มีตำแหน่งเลื่อนใดที่ปุ่มบังยอดรวม
- js/app.js: log เมื่อโหลดเมนูไม่สำเร็จเปลี่ยนจาก console.warn เป็น console.error
- เผยแพร่โฟลเดอร์ Design/ ทั้งหมด (Story, Data Model, Test Cases/Results, Bug Reports, evidence, data) บน URL Production

## v1.0.0 — 2026-11-18 — US-101 (req v1.1)
- หน้าเมนูอาหาร: อ่านจาก Supabase `menu_items` เฉพาะ `is_available = true` เรียงตาม `sort_order, id` (AC1)
- เลือกเมนู: กดครั้งแรก = 1, กดซ้ำเพิ่มในบรรทัดเดิม, 1 เมนู = 1 บรรทัด (AC2–AC4)
- สรุป: ราคาต่อหน่วย x จำนวน = ราคารวมบรรทัด, จำนวนชิ้นรวม, ราคารวมทั้งหมด (AC5); ว่าง = "ยังไม่มีรายการ" 0.00 บาท (AC6)
- BA-C1: ราคาแสดงทศนิยม 2 ตำแหน่ง + คอมมาคั่นหลักพัน เช่น 45.50 บาท, 1,250.00 บาท
- BA-C2: ตะกร้าเก็บใน memory เท่านั้น (ไม่ใช้ localStorage) รีเฟรชแล้วล้าง
- Responsive มือถือ ≥360px / เดสก์ท็อป, ข้อความ error ภาษาไทย, footer แสดงชื่อแอป + เวอร์ชัน
- DB: `menu_items` (CHECK price > 0), `categories`, `menu_item_categories` (M:N, อนาคต), RLS อ่านอย่างเดียว
- Seed: categories 4 แถว; menu_items ไม่ seed (203 Tester import Mock Data เอง)
