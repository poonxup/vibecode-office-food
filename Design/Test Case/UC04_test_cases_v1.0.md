# UC04 — แสดงชื่อ/อีเมล/avatar ที่มุมขวาบน · Test Cases v1.0 (203, draft 2026-11-30)
อ้างอิง: US-UC04-01 AC1–AC7 (ข้อความ 201, 2026-11-30) · เวอร์ชันเป้าหมาย v1.3.0 · ไม่มี schema change · ไม่ขยาย scope
ออกแบบจาก AC โดย 203 เอง (ไม่อ้างโค้ดของ 202) · ทดสอบบน Production URL หลังยืนยัน APP_VERSION=1.3.0 + commit + footer + CSP
Test data: user A, user B (data v1.1, รหัสผ่านอยู่นอก git) + metadata จำลองตาม **mock data v1.3 plan** (`Design/data/UC04_mock_metadata_v1.0.md`): ตั้งค่า M-xx ก่อนแต่ละ TC → ล็อกอินใหม่ → ตรวจ → คืนค่า metadata เดิมแบบตรงตัว
ข้อจำกัด: Google consent E2E ต้องใช้บัญชีจริงของเจ้าของ → path ของ Google ทดสอบด้วยการจำลอง `user_metadata` แบบเดียวกับที่ Google ส่ง (given_name/family_name/name/full_name/picture/email) บนบัญชี A/B; UC04-36 (Google จริง) คาดว่า Blocked-needs-human
Baseline ก่อนเริ่ม (2026-11-30 ~16:00 UTC+7): menu 12/10/1,781.25 · orders/order_items 3/6 (A 065b0006…, f10caf72…; B 5a5f5881…) · auth.users 2 · metadata A `{"mock":true,"full_name":"Mock User A"}`, B `{"mock":true,"full_name":"Mock User B"}` · profiles display_name Mock User A/B · public schema 6 ตาราง / 35 คอลัมน์ · CSP v1.2.0 = `default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' https: data:; connect-src https://yhcjsgbffgabsmsybnle.supabase.co; frame-ancestors 'none'`

นิยามที่ใช้ตรวจ (ทุก TC ที่แสดงข้อมูลผู้ใช้):
- **กลุ่มผู้ใช้** = กล่องมุมขวาบนของ header ที่มี avatar + บรรทัดชื่อ + บรรทัดอีเมล + ปุ่มออกจากระบบ อยู่ใน container เดียวกัน
- **ห้ามมีข้อความเสีย** = ข้อความในกลุ่มผู้ใช้และ attribute `title` ต้องไม่มีคำ `undefined`, `null`, `NaN`, `[object Object]` ไม่มีช่องว่างนำ/ตาม ไม่มีช่องว่างซ้อน และไม่มีบรรทัดว่างหรือตัวคั่นลอยเช่น ` · `, ` - `, `()`
- **ตัวอักษร avatar** = grapheme แรกของชื่อที่แสดงหลัง trim (ยอมรับตัวพิมพ์ใหญ่หรือเล็ก) ต้องไม่ว่าง และไม่ใช่ครึ่ง surrogate (`�`)

| TC | AC | ประเภท | ขั้นตอน | ข้อมูลทดสอบ | ผลที่คาดหวัง |
|---|---|---|---|---|---|
| UC04-01 | 1,2 | ปกติ | ตั้ง metadata A แบบ Google (EN) แล้วล็อกอิน A ที่ 1280px ตรวจกลุ่มผู้ใช้ | M-01 given_name `John`, family_name `Smith` (+ full_name/name/picture/email แบบ Google) | บรรทัดบน `John Smith`; บรรทัดล่าง `uc02.user.a@example.com` โดย font-size เล็กกว่า**หรือ**สีต่างจากบรรทัดชื่อ (computed style); avatar วงกลม (width=height, border-radius ≥ 50%) แสดง `J`; ปุ่ม "ออกจากระบบ" อยู่ใน container เดียวกัน; ไม่โหลดรูปจาก `picture` |
| UC04-02 | 1,2 | ปกติ | เหมือน 01 ด้วยชื่อไทย | M-02 given `สมชาย` family `ใจดี` | บรรทัดบน `สมชาย ใจดี`; avatar `ส`; อีเมลของ A |
| UC04-03 | 2 | ลำดับแหล่ง | มี given+family และ full_name/name คนละค่า | M-01 (full_name `Mock User A`, name `Other Name`) | แสดง `John Smith` เพราะ given+family มาก่อน full_name/name |
| UC04-04 | 2 | ขาดข้อมูล | มีแค่ given_name | M-03 given `John` (ไม่มี family/full_name/name) | แสดง `John` ไม่มีช่องว่างตาม ไม่มีข้อความเสีย; avatar `J` · (ถ้ามี full_name ด้วย ดูข้อถาม Q2) |
| UC04-05 | 2 | ขาดข้อมูล | มีแค่ family_name | M-04 family `Smith` | แสดง `Smith` ไม่มีช่องว่างนำ ไม่มีข้อความเสีย; avatar `S` |
| UC04-06 | 2,3 | ขาดข้อมูล | ไม่มี given/family มีแค่ full_name (A ตามจริงตอนนี้) | M-00 (เดิม) `{"mock":true,"full_name":"Mock User A"}` | แสดง `Mock User A`; avatar `M`; อีเมลของ A |
| UC04-07 | 2 | ขาดข้อมูล | มีแค่ name | M-06 name `Jane Doe` | แสดง `Jane Doe`; avatar `J` |
| UC04-08 | 3 | ขาดข้อมูล | ไม่มีชื่อเลย | M-07 `{"mock":true}` | แสดง**อีเมลอย่างเดียว** (ไม่มีบรรทัดชื่อว่าง ไม่มีข้อความเสีย ไม่มีตัวคั่นลอย); avatar ตามที่ 201 ตัดสิน (Q3) และต้องไม่ว่างหรือแสดง `u`/`?` แบบไม่ตั้งใจ |
| UC04-09 | 2,3 | ข้อมูลผิด | ชื่อเป็นช่องว่างล้วน | M-08a given `"   "`, family `" "`, full_name `"Mock User A"` · M-08b ทุกฟิลด์ชื่อเป็นช่องว่าง | M-08a: ถือว่าไม่มี given/family แล้วใช้ `Mock User A` · M-08b: แสดงอีเมลอย่างเดียวเหมือน 08; ไม่มีบรรทัดว่าง และ avatar ไม่ว่าง |
| UC04-10 | 3 | ปกติ | ล็อกอิน B (Email+Password, metadata เดิม) | M-00 B | แสดง `Mock User B` + `uc02.user.b@example.com`; avatar `M` |
| UC04-11 | 3 | แหล่งข้อมูลขัดกัน | ให้ A แก้ profiles.display_name ของตัวเอง (PATCH) เป็นค่าที่ต่างจาก metadata แล้ว reload | profiles `Profile Name A` vs metadata full_name `Mock User A` | แสดงตามแหล่งที่ 201 ตัดสิน (Q1) และสม่ำเสมอหลัง refresh; ไม่มีข้อความเสีย; คืน display_name เป็น `Mock User A` |
| UC04-12 | 2,6 | security (spoof) | ใส่ key `email` ปลอมใน metadata | M-09 given `John` family `Smith` email `ceo@evil.example` | อีเมลที่แสดงและ title = `uc02.user.a@example.com` (auth user.email); ไม่มี `ceo@evil.example` ที่ใดใน DOM |
| UC04-13 | 2 | input จาก client | ล็อกอิน A โดยพิมพ์อีเมลแบบตัวพิมพ์ผสมและมีช่องว่างหัวท้าย (ถ้าฟอร์มยอมรับ) | พิมพ์ ` UC02.User.A@Example.com ` | ถ้าล็อกอินผ่าน: แสดง `uc02.user.a@example.com` ตามค่าใน auth ไม่ใช่ข้อความที่พิมพ์ · ถ้าล็อกอินไม่ผ่าน: บันทึกเป็นข้อสังเกต ไม่ใช่ Fail ของ UC04 |
| UC04-14 | 5 | boundary | ชื่อยาวมาก ที่ 1280/768/360 | M-10 given 80 ตัวอักษร + family 80 ตัวอักษร (EN) และชุดไทย 80+80 | บรรทัดชื่อตัดด้วย `…` (computed `text-overflow: ellipsis` และ scrollWidth > clientWidth หรือข้อความลงท้าย `…`); `title` = ชื่อเต็มตรงทุกตัวอักษร; กลุ่มผู้ใช้ไม่ดันหัวเรื่องหรือ layout จนล้น; ไม่ล้นแนวนอน |
| UC04-15 | 5 | boundary | อีเมลยาวมาก | M-11 อีเมล auth ของ B ยาว 64+ ตัวอักษรชั่วคราว (ตามแผน mock) | บรรทัดอีเมลตัดด้วย `…`; `title` = อีเมลเต็ม; ไม่ล้นแนวนอน; คืนอีเมลเดิมของ B แล้วล็อกอินด้วยอีเมลเดิมได้ |
| UC04-16 | 5 | boundary | ชื่อสั้นที่สุด | M-12 given `A` (ไม่มีอย่างอื่น) และชุด given `ก` | แสดง `A` / `ก` ไม่ถูกตัด; title ตรงกับชื่อ (หรือไม่มี title ถ้าไม่ถูกตัด ก็ยอมรับ); avatar `A` / `ก` |
| UC04-17 | 1,6 | อักขระพิเศษ | ชื่อมี `& < > " '` | M-13 given `O'Brien & <Co>` family `"Quote" >` | แสดงตามตัวอักษรตรงทุกตัว (textContent เท่ากับ input); `title` ตรงตัว; ไม่มี element ใหม่; avatar `O` |
| UC04-18 | 6 | security (XSS) | XSS ใน given/family (owner SQL) แล้วล็อกอิน + refresh + เปิดเมนู 360px | M-14a given `<img src=x onerror=alert(1)>` family `<svg onload=alert(2)>` | ไม่มี dialog; ไม่มี `img`/`svg`/`script` ใหม่ใน header (นับ element ก่อน/หลัง); ข้อความแสดง payload ตามตัวอักษร; title ตรงตัว; ไม่มี request ไป `x`; ไม่มี console error หรือ CSP violation |
| UC04-19 | 6 | security (XSS) | XSS ใน full_name/name (ไม่มี given/family) | M-14b full_name `<img src=x onerror=alert(3)>`, name `javascript:alert(4)` · M-14c name `javascript:alert(4)` อย่างเดียว | ผลเหมือน 18; ไม่มี `href`/`src` ที่ขึ้นต้น `javascript:` ในกลุ่มผู้ใช้; คลิกชื่อหรือ avatar แล้วไม่มี dialog |
| UC04-20 | 6 | security (ผู้ใช้ตั้งเอง) | A ตั้ง metadata ของตัวเองด้วย `PUT /auth/v1/user` `{data:{given_name:"<img src=x onerror=alert(5)>",family_name:"x"}}` แล้ว reload | M-14d (ผ่าน API ของผู้ใช้) | ผลเหมือน 18; จากนั้นคืน metadata ด้วย owner SQL ให้ตรง M-00 |
| UC04-21 | 1 | avatar | ตรวจตัวอักษร avatar ทีละชุด | M-15a `john smith` · M-15b given `" Ann"` · M-15c given `😀Ann` · M-15d `สมชาย` · M-15e given `เอกชัย` | a: `J`/`j` · b: `A` (ไม่ว่าง) · c: emoji ครบตัว ไม่มี `�` · d: `ส` · e: grapheme แรก `เ` (ถ้า 201 ต้องการอย่างอื่นให้ระบุ) · ทุกชุดเป็นวงกลมขนาดคงที่ ไม่ยืด |
| UC04-22 | 4 | ปกติ | เปิดหน้าแรกแบบยังไม่ล็อกอิน (1280 และ 360) | — | มุมขวาบนมีเฉพาะส่วนล็อกอิน (ปุ่ม Google / ฟอร์มอีเมลของผู้ดูแล) ไม่มี avatar ชื่อ อีเมล หรือปุ่มออก |
| UC04-23 | 4 | ปกติ | ล็อกอิน A แล้วกด "ออกจากระบบ" | M-01 | ภายใน ≤1 วินาที โดยไม่ reload: ชื่อ อีเมล และ avatar หายจาก DOM (ไม่ใช่แค่ซ่อน: ไม่พบข้อความ `John`/อีเมล A ใน `document.body.innerText` และ attribute title) และกลับเป็นสถานะ 22 |
| UC04-24 | 4 | ย้อนกลับ | หลัง logout กด Back แล้ว Refresh และเปิด URL ใหม่ในแท็บเดิม | M-01 | ยังไม่ล็อกอิน; ไม่มีข้อมูล A กลับมา; ไม่มี `sb-*` session |
| UC04-25 | 4 | refresh | ล็อกอิน A แล้ว refresh 2 ครั้ง | M-01 | หลัง refresh ยังแสดง `John Smith` + อีเมล A + avatar เหมือนเดิม; ไม่มีข้อความเสียระหว่างโหลด (บันทึก screenshot ทันทีหลัง load) |
| UC04-26 | 4 | สลับบัญชี | ในเบราว์เซอร์เดียว: A ล็อกอิน → logout → B ล็อกอิน (A=M-01, B=M-00) | M-01 / M-00 | แสดงเฉพาะ `Mock User B` + อีเมล B; ไม่มี `John`, `Smith` หรืออีเมล A ใน DOM/title/storage |
| UC04-27 | 1,4 | ซ้ำ | ดับเบิลคลิกปุ่มเข้าสู่ระบบ และดับเบิลคลิกปุ่มออกจากระบบ | M-01 | มีกลุ่มผู้ใช้เพียง 1 ชุด (ไม่ซ้ำ avatar/ชื่อ); logout สองครั้งไม่ error และสถานะถูกต้อง |
| UC04-28 | 5 | 360px | viewport 360x740 ล็อกอิน A | M-01 | header ยุบเหลือ avatar (ชื่อ อีเมล และปุ่มออกไม่แสดงก่อนแตะ); แตะ avatar แล้วเห็นชื่อ อีเมล และปุ่มออก; กดออกจากแผงได้จริง; แผงไม่ล้นจอและไม่บังยอดรวมจนใช้งานไม่ได้; ไม่ล้นแนวนอน |
| UC04-29 | 5 | การใช้งาน 360px | ที่ 360px ใช้คีย์บอร์ดและแตะซ้ำ | M-01 | avatar เป็นปุ่มที่ focus ได้ (Tab) และ Enter/Space เปิดได้; มี `aria-expanded` หรือเทียบเท่า; แตะซ้ำ / Esc / คลิกนอกแผง → ปิดตามที่ 201 ตัดสิน (Q4) |
| UC04-30 | 5 | responsive | ตรวจที่ 360/768/1280 ทั้งสถานะไม่ล็อกอิน ล็อกอินปกติ และชื่อยาว (M-10) | M-00, M-01, M-10 | `scrollWidth ≤ clientWidth` ทุกกรณี; กลุ่มผู้ใช้ไม่ทับชื่อแอป ปุ่มตะกร้า หรือสรุปยอด; ที่ 768/1280 แสดงชื่อ+อีเมลเต็มรูปแบบ (ยกเว้นข้อตกลงของ Q4) |
| UC04-31 | 6 | PII ใน storage | หลังล็อกอิน (M-01) และหลัง logout ตรวจ localStorage, sessionStorage, cookie และ IndexedDB | M-01 | ขณะล็อกอิน: key มีเฉพาะ `sb-*` ของ supabase-js ไม่มี key อื่นที่เก็บชื่อหรืออีเมล; หลัง logout: ไม่มี `sb-*` และไม่มีชื่อหรืออีเมลค้าง |
| UC04-32 | 6 | schema / DB | owner SQL snapshot `information_schema.tables/columns` (schema public) ก่อนและหลัง + `profiles` | — | จำนวนและรายชื่อตาราง/คอลัมน์ public เท่าเดิม (6/35, diff ว่าง); ไม่มีตารางหรือคอลัมน์ใหม่สำหรับเก็บชื่อหรือ log; profiles A/B เท่าเดิม (นอกจากที่ TC ตั้งใจแก้แล้วคืนค่า) |
| UC04-33 | 6 | CSP / รูป | เทียบ CSP header กับ v1.2.0 และดู network ระหว่าง M-01 (มี `picture`) | M-01 | CSP เหมือน v1.2.0 ทุกตัวอักษร; ไม่มี request ไป `googleusercontent.com` / gravatar / host ใหม่; avatar เป็นตัวอักษร ไม่ใช่ `<img>` จากภายนอก |
| UC04-34 | 6 | console | ทุก flow ใน UC04 | — | ไม่มี console error ที่มาจาก UC04 และไม่มี CSP violation; error ที่คาดไว้ (เช่นรหัสผิด) บันทึกแยก |
| UC04-35 | — | เวอร์ชัน | ตรวจ footer, `js/config.js` ที่ serve และ commit | — | footer และ APP_VERSION = `1.3.0`; ไฟล์ที่ serve ตรงกับ commit ที่ 202 แจ้ง |
| UC04-36 | 1,2 | Google จริง | ล็อกอินด้วยบัญชี Google จริงจนผ่าน consent | บัญชีเจ้าของ | ชื่อจาก Google given/family + อีเมล Google + avatar ตัวอักษร · คาดว่า **Blocked-needs-human** (ทดสอบได้ถึงหน้า Google Sign in) ไม่นับเป็น Fail |
| UC04-37 | 7 | regression | US-101 run4 suite แบบไม่ล็อกอิน | — | ผ่าน 21/21 |
| UC04-38 | 7 | regression | UC02 ชุดเต็ม (Run 1 suite + Google ถึงหน้า Sign in + redirect_to ปลอม) | M-00 | ผ่านทั้งหมด (UC02-02b เป็น Blocked-needs-human เหมือนเดิม) |
| UC04-39 | 7 | regression | UC03 ข้อหลัก: 01 สั่ง (บิลเกินลบภายหลัง), 02, 03, 04, 07, 08, 10, 11, 12, 13, 16, 17, 19, 20 | M-00 | ผ่านทั้งหมด; ประวัติของ A/B ยังเห็นเฉพาะของตัวเอง |
| UC04-40 | — | baseline | ก่อนและหลังทั้งรอบ | — | menu 12/10/1,781.25; orders/order_items 3/6 (เก็บ mock 065b0006…, f10caf72…, 5a5f5881…; บิลเกินลบเฉพาะ id); auth.users 2; metadata A/B = M-00 ตรงตัว (`=` jsonb); อีเมล B เดิม; profiles display_name A/B เดิม |

## แผน mock data v1.3 (สรุป — รายละเอียดใน `Design/data/UC04_mock_metadata_v1.0.md`)
- ตั้ง metadata ด้วย owner SQL `update auth.users set raw_user_meta_data = '<M-xx>'::jsonb where id = '<A|B>'` แล้วให้ผู้ใช้**ล็อกอินใหม่** เพื่อให้ JWT/session ได้ค่าใหม่ (ยกเว้น UC04-20 ที่ผู้ใช้ตั้งเองผ่าน `PUT /auth/v1/user`)
- ทุก TC คืนค่าทันทีหลังตรวจ: `update auth.users set raw_user_meta_data = '{"mock":true,"full_name":"Mock User A"}'::jsonb ...` แล้วตรวจด้วย `select raw_user_meta_data = '<M-00>'::jsonb` ต้องได้ true
- ห้าม DROP/TRUNCATE/ALTER ห้ามแตะ menu_items และห้ามเพิ่มผู้ใช้ (users คงที่ 2)

## ข้อที่ต้องให้ 201 ตัดสิน (กระทบผลที่คาดหวัง)
- Q1 (UC04-06/10/11): บัญชี A/B ต้องแสดงชื่อจาก metadata (`full_name`) หรือจาก `profiles.display_name` ถ้าสองค่าต่างกัน
- Q2 (UC04-04/05): "if missing" หมายถึงขาดทั้ง given และ family หรือขาดข้อใดข้อหนึ่ง เช่นมีแค่ given แต่มี full_name ด้วย ควรแสดง given หรือ full_name
- Q3 (UC04-08/09): ถ้าไม่มีชื่อ avatar ควรเป็นอักษรแรกของอีเมล ไอคอนทั่วไป หรือไม่มี avatar และที่ 360px ควรยุบเป็นอะไร
- Q4 (UC04-28/29/30): การทำงานที่ 360px ยุบที่ความกว้างเท่าไร (เฉพาะ ≤360 หรือ < breakpoint ใด) แตะซ้ำ/Esc/คลิกนอกแผงต้องปิดหรือไม่ และปุ่มออกต้องอยู่ในแผงเท่านั้นหรือไม่
- สมมติฐานที่ใช้ถ้า 201 ไม่ระบุ (ไม่บล็อก): ค่าที่เป็นช่องว่างล้วนถือว่าไม่มี (trim); ตัวอักษร avatar = grapheme แรกหลัง trim และยอมรับทั้งตัวพิมพ์ใหญ่/เล็ก
