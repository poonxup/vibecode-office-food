# UC05 Mock Data Metadata v1.0 (203, 2026-12-08) — Run 1
อ้างอิง: `Design/data/UC05_mock_data_plan_v1.1.md` · `Design/Test Case/UC05_test_cases_v1.1.md` · เว็บ v1.5.0 (commit 8ec2c92, dpl_FRb3N1qP1KFAQzJRVPto6GpULW1c)
**สถานะ: ลบทั้งหมดแล้ว (cleanup 2026-12-08 15:14:48–15:14:56 ICT) และ baseline กลับเท่าก่อนรอบ (ตรวจ 15:15:16 ICT)** · รหัสผ่าน mock admin อยู่ใน `tester/.env.test` เท่านั้น (นอก git) — ไม่อยู่ในไฟล์นี้

## Baseline ก่อนรอบ (SQL อ่านอย่างเดียว 2026-12-08 14:59:38 ICT)
auth.users 3 · profiles 3 · orders 5 · order_items 11 · menu_items 12 / ขายได้ 10 / ราคารวมที่ขายได้ 1,781.25 · app_admins 0 (ไม่มี NIDA 7d98acb3) · RLS เปิดทั้ง 7 ตาราง · policy: menu_items_read, order_items_select_own, orders_select_own, profiles_select_own, profiles_update_own · order ids: 065b0006, 13a5ed67, 5a5f5881, caa7445c, f10caf72

## Mock admin (สร้างผ่าน SQL ของผู้ดูแลฐานข้อมูล แบบเดียวกับ A/B, ยืนยันอีเมลแล้ว)
| รายการ | ค่า |
|---|---|
| email | uc05.admin@example.com |
| user id | 914481b5-aa8a-408f-934a-f0f014f4d001 |
| สร้าง / email_confirmed_at | 2026-12-08 15:00:23 ICT |
| วิธี | bcrypt hash สร้างในเครื่องทดสอบ ส่งเฉพาะ hash ทาง SQL; layout เดียวกับ A (instance_id 0…, aud/role authenticated, raw_app_meta_data `{"mock":true,"provider":"email","providers":["email"]}`, raw_user_meta_data `{"mock":true,"full_name":"UC05 Mock Admin"}`, token = ''); identity `email` 1 แถว; profile สร้างโดย trigger (display_name "UC05 Mock Admin") |
| ตรวจล็อกอิน | token API 200 (15:00 ICT) |
| app_admins | `insert into public.app_admins(user_id, note) select id,'UC05 test' from auth.users where lower(email)='uc05.admin@example.com' on conflict do nothing;` → 1 แถว 2026-12-08 15:01:16 ICT · ระหว่างรัน app_admins มีเฉพาะบัญชีนี้ (ตรวจ 15:01 และ 15:11:14 ICT) |
| แก้ชั่วคราว | UC05-51: display_name = `<img src=x onerror="window.__pwn=1">` → คืน "UC05 Mock Admin" 15:08:50 ICT · UC05-69: display_name = NULL → คืน "UC05 Mock Admin" 15:08:54 ICT (ผ่าน REST PATCH ด้วย token ของ mock admin เอง) |

## บิล mock (insert ทาง SQL 2026-12-08 15:01:00 ICT, created_at ตรงตามแผน v1.1)
| บิล | order id | ลูกค้า | created_at (Asia/Bangkok) | status | total | order_items.id |
|---|---|---|---|---|---|---|
| M01 | 6e3548e0-a411-4cad-ab88-43cfe58daf12 | A | 2026-10-14 23:59:59.000 | confirmed | 65.00 | 55 |
| M02 | 940c0dd0-b03d-4e75-8461-bfe928d77fa7 | A | 2026-10-15 00:00:00.000 | confirmed | 55.00 | 56 |
| M03 | 86472b73-f170-4e3f-8a37-69f5aa4fbab1 | B | 2026-10-15 12:00:00.000 | confirmed | 140.00 | 57 |
| M04 | 5d9f0d07-bbef-46a7-93ca-5e03651cc66e | A | 2026-10-15 23:59:59.999 | confirmed | 115.00 | 58, 59 |
| M05 | c5dc5b2d-c12a-4489-b3c1-0ffb15177277 | B | 2026-10-16 00:00:00.000 | confirmed | 91.00 | 60 |
| M06 | 6bf6b9be-7d04-4cc4-b869-8f0957f1fd97 | A | 2026-10-15 10:00:00.000 | cancelled | 254.75 | 61, 62 |
| M07 | c12491f7-500e-4cfe-a6f7-1d326849406b | B | 2026-10-20 09:00:00.000 | confirmed | 159.75 | 63 (เมนู 6 "ไก่ทอด (snapshot เก่า)"), 64 |
| M08 | 43a0e93f-b868-4fa8-8460-2b9262e612af | A | 2026-10-20 11:00:00.000 | preparing | 70.00 | 65 |
| M09 | 77293da9-8853-428c-a453-7c0e18682375 | B | 2026-10-20 15:00:00.000 | completed | 3.00 | 66 |
| M10 | d9fd73bd-892e-4650-90fa-437d7d666c10 | ADM | 2026-10-20 16:00:00.000 | confirmed | 35.00 | 67 (เมนู 9 `<svg onload=alert(1)>ชาไทย`) |
| M11 | 4b4f7a20-8426-4060-a593-b5e0b5ad4480 | A | 2027-01-14 12:00:00.000 | confirmed | 70.00 | 68 |
| M12 | 2735a60f-b93b-443e-add2-9299d8a0e358 | B | 2027-01-15 12:00:00.000 | confirmed | 50.00 | 69 |
| M14 | e9438c82-24da-46e2-95ff-80ab43ac52ef | A | 2026-10-20 18:00:00.000 | confirmed | 89.75 | 70 (เมนู 6 "ไก่ทอด (snapshot ใหม่)") |
| M15 | 17eb2299-168d-409d-a157-61ed3205a8ea | A | 2027-02-10 10:00:00.000 | confirmed | 65.00 | 71 |
| M16 | 89183650-5508-47c4-ae97-2dcb8186d445 | B | 2027-02-10 11:00:00.000 | confirmed | 65.00 | 72 |
| M17 | 93bd3a32-5219-4f27-86bc-172954413b98 | ADM | 2027-02-10 12:00:00.000 | confirmed | 65.00 | 73, 74 |
| M18 | c3e4f656-3373-48a5-8b35-c8fa7b318918 | A | 2027-02-11 09:00:00.000 | confirmed | 91.00 | 75 |
| M19 | ad13ab0d-d050-4c25-ad84-32477bbe55d2 | B | 2027-02-11 10:00:00.000 | confirmed | 70.00 | 76 |
รายการอื่นใช้ name_snapshot = ชื่อเมนูปกติ, unit_price_snapshot = ราคาปัจจุบัน, line_total = unit × qty · (M13 ไม่มีในแผน v1.1)
ตรวจซ้ำหลัง insert ด้วย SQL อ้างอิงของ TC v1.1 ทุกช่วง R1–R12 = ตรงค่าที่คำนวณด้วยมือทุกค่า (`evidence/uc05-run-1/reference_sql_results.json`)

## Cleanup (ลบด้วย id ตรงตัวเท่านั้น — ไม่มี DROP/TRUNCATE/ALTER)
| เวลา (ICT) | คำสั่ง | ผล |
|---|---|---|
| 15:14:48 | delete app_admins where user_id = 914481b5-… | 1 แถว |
| 15:14:48 | delete order_items where id in (55–76) and order_id in (18 id ข้างบน) | 22 แถว |
| 15:14:48 | delete orders where id in (18 id ข้างบน) | 18 แถว |
| 15:14:56 | delete auth.users where id = 914481b5-… and email = uc05.admin@example.com (profile + identity cascade) | 1 แถว |

## Baseline หลังรอบ (SQL อ่านอย่างเดียว 2026-12-08 15:15:16 ICT)
auth.users 3 · profiles 3 (Dr.Rattakorn Poonsuph, Mock User A, Mock User B) · orders 5 (ids เดิม 065b0006, 13a5ed67, 5a5f5881, caa7445c, f10caf72) · order_items 11 · menu_items 12/10/1,781.25 (ทุกแถวตรง `Design/data/menu_items.json`) · app_admins 0 · NIDA ใน app_admins 0 · mock admin: users 0 / identities 0 / profiles 0 · RLS เปิดทั้ง 7 ตาราง · policy 5 ชื่อเดิม คำนิยามเดิม · metadata A/B = `{"mock":true,"full_name":"Mock User X"}` เดิม, เจ้าของ = google เดิม
