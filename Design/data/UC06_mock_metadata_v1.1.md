# UC06 Mock Metadata v1.1 (Retest v1.6.1)

ผู้จัดทำ: 203 Independent Tester · ต่อจาก UC06_mock_metadata_v1.0.md (Run 1, คงไว้ไม่แก้) · เวลาเป็น ICT (UTC+7) · ไม่มีรหัสผ่านในไฟล์นี้ (อยู่ใน tester/.env.test เท่านั้น)

## บัญชี

| บทบาท | อีเมล / id | หมายเหตุ |
|---|---|---|
| Mock User A | a8d807b4-7b9b-4b44-ad93-dbd2dfc716fd | บัญชีเดิมจาก UC02 |
| Mock User B | a75d00df-9adb-4313-aee9-4043e6aee29d | บัญชีเดิมจาก UC02 |
| Mock admin ชั่วคราว | uc06.admin@example.com / 791cc839-2f4a-4f22-bcf0-b94d08d6ae6d | สร้าง 2026-12-09 09:29:19 (auth user + identity + app_admins, bcrypt สร้างในเครื่อง ไฟล์ SQL ชั่วคราวลบแล้ว) · ลบ 09:54:08 ตาม id (app_admins 1, identities 1, users 1 + profile cascade) · id ใหม่ต่างจาก Run 1 (d202919e…) |

## บิล mock (สร้างผ่าน UI หรือ RPC place_order ในฐานะ A/B เท่านั้น)

| Key | order id | ผู้ใช้ | ยอดรวม (บาท) | แถวตัวเลือก | สร้างเมื่อ (ICT) |
|---|---|---|---|---|---|
| K01 | a4d819f2-a49c-430c-86cf-674aa44020b4 | A | 150.00 | 4 | 2026-12-09 09:35:47 |
| K02 | 00a9f772-ee38-4d05-8ef3-0ce3c8829b53 | A | 261.00 | 2 | 2026-12-09 09:36:11 |
| K07 | d8ea28a4-98a4-4db5-b69a-ae55af044e38 | A | 50.00 | 2 | 2026-12-09 09:36:23 |
| K15 | 5a66badb-c7b6-48ea-9f11-fa18874e6b5b | A | 35.00 | 0 | 2026-12-09 09:36:34 |
| K09 | 976552f9-3ddf-418e-8fea-4ef0514aabe6 | A | 50.00 | 2 | 2026-12-09 09:36:51 |
| K04 | a303af91-8114-4cf4-96ce-20cec1a93864 | B | 50.00 | 2 | 2026-12-09 09:37:07 |
| K03 | b3c6ecd5-7f6a-4c11-b1d0-fe7ef42af5f9 | A | 600.00 | 24 | 2026-12-09 09:38:42 |
| K11 | e0342c8a-6993-4136-9545-24e04389ba24 | A | 50.00 | 2 | 2026-12-09 09:38:45 |
| K11_1 | c8286392-eb2c-41a4-bd35-0d4a4e4c731a | A | 50.00 | 2 | 2026-12-09 09:38:47 |
| K12 | aa102276-f7c2-4d71-9579-684643244df2 | A | 165.00 | 0 | 2026-12-09 09:38:49 |
| K08 | 007a14db-0b27-407e-9398-43e66ffd9ec6 | A | 150.00 | 2 | 2026-12-09 09:38:51 |
| K05 | a3c848b7-3194-487a-8112-eacb90929c9d | A | 4,950.00 | 2 | 2026-12-09 09:38:53 |
| K14 | 0521001a-7194-4ff2-b8f5-694090f8cf0e | A | 9,900.00 | 4 | 2026-12-09 09:39:28 |
| K13 | c91b6fbc-66e2-4061-a18a-6dae70f26abb | A | 55.00 | 0 | 2026-12-09 09:41:30 |
| K13_1 | 12046e3b-870d-4d58-9ae5-fd608c6c26ce | A | 55.00 | 0 | 2026-12-09 09:41:30 |
| K13_2 | 508c497a-aedb-4b7b-af44-dd717a69d16e | A | 55.00 | 0 | 2026-12-09 09:41:31 |
| K13_3 | 960ea22f-c29c-4efc-a5f6-c38cd0afb3c7 | A | 1.00 | 0 | 2026-12-09 09:41:32 |
| K13_4 | 130ea674-5a92-4edb-9f3d-ad00f8c720f4 | A | 1.00 | 0 | 2026-12-09 09:41:33 |
| K13_5 | 66a41bef-86c5-49c0-a972-3775302700c7 | A | 1.00 | 0 | 2026-12-09 09:41:34 |
| K06 | 93c613bb-6cca-4898-9adb-f6bb5d76344d | A | 50.00 | 2 | 2026-12-09 09:41:36 |
| K16 | 878c4391-6de0-4b5e-a592-0aa669977a26 | A | 155.50 | 0 | 2026-12-09 09:41:45 |
| K17 | 6b944d3b-1655-4271-8927-ab1d28afd14e | A | 2,501.00 | 0 | 2026-12-09 09:41:51 |
| K18 | 87d17e21-6dd2-4d8f-be7a-3eb91da2923e | A | 1,781.25 | 2 | 2026-12-09 09:41:52 |
| K19 | 18cf353c-f976-47e6-9edf-9a2d2e26d633 | A | 55.00 | 0 | 2026-12-09 09:41:53 |
| K20 | e5d5f5a8-ee9d-4dcf-a6bb-cf7e20c70dd8 | A | 55.00 | 0 | 2026-12-09 09:41:53 |
| KW2 | 2c2cb902-c7cd-467c-8b4c-e246655d386b | A | 55.00 | 0 | 2026-12-09 09:52:19 |

รวม 26 บิล (A 25 / B 1) · KW2 = กะเพราผ่าน RPC ในหน้าต่าง 123/124 · ไม่มีบิล DRY ในรอบนี้ · รายละเอียด: evidence/uc06-retest-v161/mock_orders_before_cleanup.json

## หน้าต่างปิดตัวเลือก (น้ำ/แห้ง เท่านั้น ตามคำสั่ง 201 09:22)

| ขั้น | เวลา ICT | SQL / ผล |
|---|---|---|
| 1 pre-check Master md5 (read-only) | 2026-12-09 09:51:48.643 |   master_md5 c7a13594e2ca9724b64f69117881aaf6 = pre-snapshot 09:23:17.900 and Run 1; options 1–8 active |
| 2 deactivate น้ำ/แห้ง (ids 7, 8) — T0 | 2026-12-09 09:52:04.869 | UPDATE public.menu_options SET is_active=false WHERE id IN (7,8) AND is_active=true affected=2  |
| 3 UC06-123 (dialog) + UC06-124 (RPC) | +14.3s |    |
| 4 restore ids 7, 8 | 2026-12-09 09:52:25.777 | UPDATE public.menu_options SET is_active=true WHERE id IN (7,8) AND is_active=false affected=2  |
| 5 verify vs pre-snapshot | 2026-12-09 09:52:33.103 |    |

ระยะเวลารวม 20.9 วินาที (จำกัด 10 นาที, abort guard 8 นาที) · aborted=False · ไม่มีบิลของผู้ใช้อื่นระหว่างหน้าต่าง · วุ้นเส้นไม่ถูกปิด

## Cleanup

- 2026-12-09 09:54:00: DELETE ตาม id ที่ติดตาม (guard user_id in (A,B)) — order_item_options 52 แถว, order_items 52 แถว, orders 26 บิล (ตรวจก่อนลบ: listed_found 26/26, ไม่มีบิล A/B นอกรายการ)
- 2026-12-09 09:54:08: ลบ mock admin ตาม id
- ไม่มี DROP / TRUNCATE / ALTER · ไม่แตะบัญชี/บิลเจ้าของ (อ่าน md5 เท่านั้น)

## Baseline หลัง cleanup (2026-12-09 09:54:10.000)

- users/profiles 4/4 · orders/order_items 6/12 · order_item_options 0 · app_admins 2 · menu 12/10/1781.25
- master_md5 c7a13594e2ca9724b64f69117881aaf6 · menu_md5 81d17b8be2eade2ada3bca09addd87a0 · app_admins_md5 222d7ef049d10e35e57e11602c6e313f · owner_users_md5 e32811106a1b91db28957b55c5d3ff2d
- ตัวเลือก 8 ตัว is_active=true ทั้งหมด
- เทียบ snapshot ก่อนรอบ (09:23:17.900): ทุก key เหมือนเดิม (snapshot_diff.json identical=true) และเหมือน UC06 Run 1 หลัง cleanup ทุก key
