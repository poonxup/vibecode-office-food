# UC06 Mock Metadata v1.0 (Run 1)

ผู้จัดทำ: 203 Independent Tester · อ้างอิง UC06_mock_data_plan_v1.2.md · เวลาทั้งหมดเป็น ICT (UTC+7) · ไม่มีรหัสผ่านในไฟล์นี้ (อยู่ใน tester/.env.test เท่านั้น)

## บัญชี

| บทบาท | อีเมล / id | หมายเหตุ |
|---|---|---|
| Mock User A | a8d807b4-7b9b-4b44-ad93-dbd2dfc716fd | บัญชีเดิมจาก UC02 |
| Mock User B | a75d00df-9adb-4313-aee9-4043e6aee29d | บัญชีเดิมจาก UC02 |
| Mock admin ชั่วคราว | uc06.admin@example.com / d202919e-548e-4697-b98a-c5fc25fee499 | สร้าง 2026-12-09 08:36:28 (auth user + app_admins, bcrypt สร้างในเครื่อง) · ลบ 09:10:02 (app_admins แถว + auth user; identities/profile = 0) |

## บิล mock (สร้างผ่าน UI หรือ RPC place_order ในฐานะ A/B เท่านั้น)

| Key | order id | ผู้ใช้ | ยอดรวม (บาท) | แถวตัวเลือก | สร้างเมื่อ (ICT) |
|---|---|---|---|---|---|
| K01 | 439e40ab-d838-4ccc-800f-7e35871bab89 | A | 150.00 | 4 | 2026-12-09 08:45:44 |
| K02 | e0fb4bef-671f-4bec-9fe7-5c7723bb3ac8 | A | 261.00 | 2 | 2026-12-09 08:46:10 |
| K07 | af3edc45-4ff6-44a5-b7d9-609399b2ba45 | A | 50.00 | 2 | 2026-12-09 08:46:24 |
| K15 | 09bdbb8c-cf82-4aac-8db0-ba0b02de3136 | A | 35.00 | 0 | 2026-12-09 08:46:35 |
| K09 | 74778795-db9d-4138-935c-0a5a05054df2 | A | 50.00 | 2 | 2026-12-09 08:46:54 |
| K04 | 919aa866-a9a3-411e-a208-49ee9d77be10 | B | 50.00 | 2 | 2026-12-09 08:47:14 |
| K03 | 25a555ae-59ec-4495-9935-6f000aebbb45 | A | 600.00 | 24 | 2026-12-09 08:49:16 |
| K11 | 5c5d6724-fd85-4957-b372-20c5617a6287 | A | 50.00 | 2 | 2026-12-09 08:49:18 |
| K11_1 | 2bfaedf4-b0b8-4ed1-9dbf-edfb245dcdee | A | 50.00 | 2 | 2026-12-09 08:49:20 |
| K12 | b4c0232f-f040-4434-ab3b-e1703a625d25 | A | 165.00 | 0 | 2026-12-09 08:49:21 |
| K08 | 4cfc7353-add9-4ec5-8ce3-aceed18b6e8d | A | 150.00 | 2 | 2026-12-09 08:49:22 |
| K05 | a3491a88-ecb0-488c-8b07-0a41018e4f55 | A | 4,950.00 | 2 | 2026-12-09 08:49:23 |
| K14 | 0f4155c5-6fa2-4d22-b62d-e4ada0bc0633 | A | 9,900.00 | 4 | 2026-12-09 08:49:48 |
| K13 | dafaea18-2441-49f4-bf7f-c717cd5bf319 | A | 55.00 | 0 | 2026-12-09 08:51:36 |
| K13_1 | 171f2df0-0263-45d8-8e05-8ea788a3f34a | A | 55.00 | 0 | 2026-12-09 08:51:37 |
| K13_2 | 8930602d-e606-41f0-8f53-0de125a5dcee | A | 55.00 | 0 | 2026-12-09 08:51:38 |
| K13_3 | b29fc5a9-a710-4ae1-9708-a99c50cbb617 | A | 1.00 | 0 | 2026-12-09 08:51:39 |
| K13_4 | 18fc7c98-e0aa-4754-b161-e2cad9f660d9 | A | 1.00 | 0 | 2026-12-09 08:51:40 |
| K13_5 | e6aaa6e6-455a-42ae-88fd-ff533ef97658 | A | 1.00 | 0 | 2026-12-09 08:51:41 |
| K06 | 3c5b56ff-584f-4569-97ca-11eb9a1cd9c2 | A | 50.00 | 2 | 2026-12-09 08:51:42 |
| K16 | 1654c021-83df-453e-bc72-2b246b4bd390 | A | 155.50 | 0 | 2026-12-09 08:51:51 |
| K17 | b731a3c0-8365-4f20-8e90-2845256171b1 | A | 2,501.00 | 0 | 2026-12-09 08:51:57 |
| K18 | f4f9c483-2093-46e0-ae1d-3bc07e085d9f | A | 1,781.25 | 2 | 2026-12-09 08:51:58 |
| K19 | 4e6d29f6-7105-496c-b86c-7458aae1d075 | A | 55.00 | 0 | 2026-12-09 08:52:00 |
| K20 | 44fa7cc4-fb6d-4424-b864-2ff10c9378f0 | A | 55.00 | 0 | 2026-12-09 08:52:00 |
| DRY_KW1 | 0ff2e176-eea5-43eb-88b5-b2338d63b475 | A | 50.00 | 2 | 2026-12-09 08:54:32 |
| DRY_061 | 8efb5151-5b29-4c62-9d73-3289b41be079 | A | 50.00 | 2 | 2026-12-09 08:54:31 |
| DRY_075 | f96cbaa1-e736-4e85-afab-cbc4bc3e173e | A | 105.00 | 2 | 2026-12-09 08:54:34 |
| DRY_124 | 5efd5e45-d55f-43ac-b9f7-d51a74bc2e3e | A | 50.00 | 2 | 2026-12-09 08:54:48 |
| DRY_124_1 | 5bf8faef-22d0-4ae2-a8b1-f642272b621e | A | 50.00 | 2 | 2026-12-09 08:54:48 |
| DRY_KW2 | 4fa29907-82c2-49d3-bda6-c4c241c39a80 | A | 55.00 | 0 | 2026-12-09 08:54:51 |
| KW1 | ea0c82de-171d-4e29-bf61-eabd8e24600d | A | 50.00 | 2 | 2026-12-09 08:55:44 |
| KW2 | dc0efbcc-e03f-4088-8687-e60d68535bf7 | A | 55.00 | 0 | 2026-12-09 08:56:12 |

รวม 33 บิล (A 32 / B 1) · DRY_* = บิลจาก dry-run สคริปต์หน้าต่าง (08:54, ไม่แก้ DB) ติดตามและลบแล้ว · รายละเอียด: evidence/uc06-run-1/mock_orders_before_cleanup.json, K01/K02/K03/K09_items.json

## หน้าต่างปิดตัวเลือก (หน้าต่างเดียว)

| ขั้น | เวลา ICT | SQL / ผล |
|---|---|---|
| 1 pre-snapshot | 2026-12-09 08:35:22.289 |   snapshot_before.json master_md5 c7a13594e2ca9724b64f69117881aaf6, 8 options active |
| 2 deactivate วุ้นเส้น (id 5) — T0 | 2026-12-09 08:55:33.311 | UPDATE public.menu_options SET is_active=false WHERE id=5 AND is_active=true affected=1  |
| 3 วุ้นเส้น TCs (012, 011c, 079, 061, 075, 091) | +15.6s |    |
| 4 deactivate น้ำ/แห้ง (id 7, 8) | 2026-12-09 08:55:59.943 | UPDATE public.menu_options SET is_active=false WHERE id IN (7,8) AND is_active=true affected=2  |
| 5 TCs 123, 124 | +36.9s |    |
| 6 restore all 3 | 2026-12-09 08:56:19.684 | UPDATE public.menu_options SET is_active=true WHERE id IN (5,7,8) AND is_active=false affected=3  |
| 7 verify vs pre-snapshot | 2026-12-09 08:56:32.566 |    |

ระยะเวลารวม 46.4 วินาที (ไม่เกิน 10 นาที) · aborted=False · TC Blocked จากหน้าต่าง = 0 · ไม่มีบิลของผู้ใช้อื่นระหว่างหน้าต่าง

## Cleanup

- 2026-12-09 09:09:53: DELETE ตาม id ที่ติดตาม (guard user_id in (A,B)) — order_item_options 64 แถว, order_items 60 แถว, orders 33 บิล
- 2026-12-09 09:10:02: ลบ mock admin (app_admins 1 แถว + auth user)
- ไม่มี DROP / TRUNCATE / ALTER · ไม่แตะบัญชี/บิลเจ้าของ (อ่าน md5 เท่านั้น)

## Baseline หลัง cleanup (2026-12-09 09:10:08.932)

- users/profiles 4/4 · orders/order_items 6/12 · order_item_options 0 · app_admins 2 · menu 12/10/1781.25
- master_md5 c7a13594e2ca9724b64f69117881aaf6 · menu_md5 81d17b8be2eade2ada3bca09addd87a0 · app_admins_md5 222d7ef049d10e35e57e11602c6e313f · owner_users_md5 e32811106a1b91db28957b55c5d3ff2d
- ตัวเลือก 8 ตัว is_active=true ทั้งหมด (วุ้นเส้น/น้ำ/แห้ง คืนค่าแล้ว 08:56:19)
- เทียบ snapshot ก่อนรอบ (08:35:22): ทุก key เหมือนเดิม (snapshot_diff.json identical=true)
