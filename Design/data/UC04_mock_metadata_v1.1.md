# UC04 Mock Metadata — mock data v1.3 plan · เอกสาร v1.1 (203, 2026-11-30, Asia/Bangkok)
สถานะ: **แผน** (ยังไม่ได้ตั้งค่าใดๆ) · ใช้กับ `Design/Test Case/UC04_test_cases_v1.1.md` (ปรับตาม D-UC04-01) · บัญชี A/B จาก data v1.1 (รหัสผ่านไม่อยู่ใน repo; อยู่ใน `tester/.env.test` นอก git)
ใช้แทน Google consent จริง: จำลอง `user_metadata` ให้มีรูปแบบเดียวกับที่ Google ส่งมา (given_name / family_name / name / full_name / picture / email)

## ค่าเดิมที่ต้องคืน (M-00) — ตรวจแล้ว 2026-11-30 ~16:00
| บัญชี | user_id | email (auth) | raw_user_meta_data | profiles.display_name |
|---|---|---|---|---|
| A | a8d807b4-7b9b-4b44-ad93-dbd2dfc716fd | uc02.user.a@example.com | `{"mock":true,"full_name":"Mock User A"}` | Mock User A |
| B | a75d00df-9adb-4313-aee9-4043e6aee29d | uc02.user.b@example.com | `{"mock":true,"full_name":"Mock User B"}` | Mock User B |
ค่าอื่นที่ต้องคงที่: `raw_app_meta_data` `{"mock":true,"provider":"email","providers":["email"]}` (ไม่แตะ) · public schema 6 ตาราง / 35 คอลัมน์ · menu 12/10/1,781.25 · orders/order_items 3/6

## ชุด metadata (ทุกชุดคง `"mock":true`)
| ID | บัญชี | raw_user_meta_data ที่ตั้ง | ใช้ใน TC |
|---|---|---|---|
| M-01 | A | `{"mock":true,"given_name":"John","family_name":"Smith","full_name":"Mock User A","name":"Other Name","picture":"https://lh3.googleusercontent.com/a/uc04-test","email":"uc02.user.a@example.com","email_verified":true}` | 01, 03, 23–31, 33 |
| M-02 | A | `{"mock":true,"given_name":"สมชาย","family_name":"ใจดี"}` | 02 |
| M-03 | A | `{"mock":true,"given_name":"John"}` | 04 |
| M-03b | A | `{"mock":true,"given_name":"John","full_name":"Mock User A"}` | 04 |
| M-04 | A | `{"mock":true,"family_name":"Smith"}` | 05 |
| M-04b | A | `{"mock":true,"family_name":"Smith","full_name":"Mock User A"}` | 05 |
| M-06 | A | `{"mock":true,"name":"Jane Doe"}` | 07 |
| M-07 | A | `{"mock":true}` (ใช้คู่กับ P-1/P-2/P-3) | 08, 41 |
| M-08a | A | `{"mock":true,"given_name":"   ","family_name":" ","full_name":"Mock User A"}` | 09 |
| M-08b | A | `{"mock":true,"given_name":"   ","family_name":" ","full_name":"  ","name":" "}` | 09 |
| M-08c | A | `{"mock":true,"given_name":"  John  ","family_name":" Smith ","full_name":"  Mock User A "}` | 09 |
| M-09 | A | `{"mock":true,"given_name":"John","family_name":"Smith","email":"ceo@evil.example"}` | 12 |
| M-10 | A | given_name = `"Bartholomew"` ซ้ำจนครบ 80 ตัวอักษร, family_name = 80 ตัวอักษร (EN); ชุดไทย given/family ไทยอย่างละ 80 ตัวอักษร (สร้างด้วยสคริปต์แล้วเก็บค่าเต็มใน evidence) | 14, 30 |
| M-11 | B | **อนุมัติแล้ว (D-UC04-01 ข้อ 5)** ไม่แตะ metadata; เปลี่ยน**อีเมล auth ของ B ชั่วคราว**เป็น `uc04.very.long.email.address.for.ellipsis.testing.b@example.com` (owner SQL: `auth.users.email` + `auth.identities.identity_data->>'email'`) แล้วคืนค่าเดิมทั้งสองที่ทันที · บันทึกเวลาเปลี่ยนและเวลาคืนค่า (Asia/Bangkok) ในรายงาน และยืนยันว่า B ล็อกอินด้วยอีเมลเดิมได้ | 15 |
| M-12 | A | `{"mock":true,"given_name":"A"}` / `{"mock":true,"given_name":"ก"}` | 16 |
| M-13 | A | `{"mock":true,"given_name":"O'Brien & <Co>","family_name":"\"Quote\" >"}` | 17 |
| M-14a | A | `{"mock":true,"given_name":"<img src=x onerror=alert(1)>","family_name":"<svg onload=alert(2)>"}` | 18 |
| M-14b | A | `{"mock":true,"full_name":"<img src=x onerror=alert(3)>","name":"javascript:alert(4)"}` | 19 |
| M-14c | A | `{"mock":true,"name":"javascript:alert(4)"}` | 19 |
| M-14d | A | ผู้ใช้ A ตั้งเองด้วย `PUT /auth/v1/user` body `{"data":{"given_name":"<img src=x onerror=alert(5)>","family_name":"x"}}` (merge กับค่าเดิม) | 20 |
| M-15a–e | A | given/family: `john`+`smith` / `" Ann"`+`Lee` / `😀Ann`+`Lee` / `สมชาย`+`ใจดี` / `เอกชัย`+`ดี` (ทีละชุด; ต้องมีทั้งคู่ เพื่อให้ชื่อที่แสดงขึ้นต้นด้วย given) | 21 |
| P-1 | A (profiles) | `display_name = 'Profile Name A'` (A PATCH ของตัวเอง หรือ owner SQL) | 11, 41 |
| P-2 | A (profiles) | `display_name = null` (คอลัมน์ nullable — ตรวจแล้ว) | 08 |
| P-3 | A (profiles) | `display_name = '   '` | 08 |
คืนค่า profiles ทุกครั้ง: `update public.profiles set display_name = 'Mock User A' where id = 'a8d807b4-7b9b-4b44-ad93-dbd2dfc716fd';`

## ผลที่คาดหวังตาม D-UC04-01 (ย่อ)
ลำดับชื่อ: given+family (ต้องมีทั้งคู่) → full_name → ส่วนที่มี (given หรือ family) → name → profiles.display_name → อีเมลอย่างเดียว · trim ทุกค่า และช่องว่างล้วนถือว่าไม่มี · avatar: ตัวแรกของชื่อที่แสดง หรือตัวแรกของอีเมลเป็นตัวพิมพ์ใหญ่ถ้าไม่มีชื่อ

## ขั้นตอนต่อชุด
1. ตั้งค่า: `update auth.users set raw_user_meta_data = '<M-xx>'::jsonb where id = '<user_id>' returning raw_user_meta_data;`
2. ล็อกอินใหม่ในเบราว์เซอร์ใหม่ (context ใหม่) เพื่อให้ session/JWT มี metadata ใหม่ → ตรวจตาม TC → logout
3. คืนค่า: `update auth.users set raw_user_meta_data = '{"mock":true,"full_name":"Mock User A"}'::jsonb where id = 'a8d807b4-7b9b-4b44-ad93-dbd2dfc716fd';` (B ใช้ `Mock User B` และ id ของ B)
4. ยืนยัน: `select id, raw_user_meta_data = '<M-00>'::jsonb as restored from auth.users;` ต้องได้ true ทั้งสองแถว
5. M-11: บันทึกเวลาเปลี่ยน → ทดสอบ → คืน `auth.users.email` และ `auth.identities.identity_data.email` ของ B เป็น `uc02.user.b@example.com` แล้วยืนยันว่าล็อกอิน B ด้วยอีเมลเดิมได้ (password grant 200)
6. ท้ายรอบ: ตรวจ baseline ตาม UC04-40 และ schema snapshot (UC04-32) แล้วบันทึกผลลงในไฟล์นี้เป็น data v1.3 (ทำจริง)

## กติกา
ห้าม DROP/TRUNCATE/ALTER · ห้ามแตะ menu_items · ห้ามเพิ่มหรือลบผู้ใช้ · ห้ามใส่รหัสผ่านหรือ token ในไฟล์ใน repo, รายงาน หรือแชท · ถ้า 204 ทดสอบคู่ขนานกับบัญชีเดียวกัน ให้นัดช่วงเวลาก่อน เพราะ metadata ที่ตั้งไว้จะกระทบผลของอีกฝ่าย

## Changelog
| เวอร์ชันเอกสาร | วันที่ | เปลี่ยนแปลง | อ้างอิง |
|---|---|---|---|
| v1.0 | 2026-11-30 ~16:00 | แผนแรก M-00…M-15 | UC04 TC v1.0 |
| v1.1 | 2026-11-30 ~16:05 | เพิ่ม M-03b, M-04b, M-08c และ P-1/P-2/P-3 (profiles); M-15 ใช้ given+family ครบคู่; M-11 อนุมัติแล้วและต้องบันทึกเวลา; เพิ่มขั้นตอนคืนค่า profiles | **D-UC04-01** (201) |
