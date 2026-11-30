# UC03 Mock Orders — data v1.2 (203, 2026-11-30, Asia/Bangkok)
สร้างผ่านหน้าเว็บ Production v1.2.0 (commit 6ddabc4) ด้วยปุ่ม "ยืนยันสั่งซื้อ" → RPC `place_order` (DB คำนวณราคา/ยอดรวม/snapshot เอง) ใช้บัญชี mock A/B จาก data v1.1 (`UC02_mock_accounts_v1.0.md`; รหัสผ่านไม่อยู่ใน repo)
Baseline ก่อนสร้าง: orders/order_items 0/0 · menu_items 12/10/1,781.25 · auth.users 2

| ผู้ใช้ | order id | created_at (Asia/Bangkok) | รายการ (snapshot) | total | status | ใช้ใน TC |
|---|---|---|---|---|---|---|
| A (a8d807b4-7b9b-4b44-ad93-dbd2dfc716fd) | 065b0006-ba7a-4f86-a44f-77243d8a7675 | 2026-11-30 14:56:15 | ข้าวกะเพราหมูสับไข่ดาว 55.00 × 2 = 110.00; ส้มตำไทย 45.50 × 1 = 45.50 | 155.50 | confirmed | UC03-01, 08, 10, 11, 18 |
| A | f10caf72-510c-4afd-9fb5-a28f09e2dfa4 | 2026-11-30 14:56:18 | น้ำเปล่า 1.00 × 1 = 1.00; ชุดสุกี้รวมมิตร (Party Set) 1,250.00 × 2 = 2,500.00 | 2,501.00 | confirmed | UC03-05, 07, 20 |
| B (a75d00df-9adb-4313-aee9-4043e6aee29d) | 5a5f5881-ebb8-47bb-bc76-3f1453f5334b | 2026-11-30 14:59:06 | ไก่ทอดหาดใหญ่ (3 ชิ้น) & ข้าวเหนียว 89.75 × 1; ข้าวมันไก่ต้ม-ทอด … (ชื่อยาวมากเพื่อทดสอบการตัดบรรทัด) 120.00 × 1 | 209.75 | confirmed | UC03-10, 11, 19 |

Final state หลัง UC03 Run 1 (~15:07): orders 3 · order_items 6 · menu_items 12/10/1,781.25 (ไม่เปลี่ยน) · auth.users 2
ออเดอร์ทดสอบอื่นของ A (6 บิล จาก UC03-04/06/14/15/17) ลบแล้วด้วย owner SQL DELETE เฉพาะ id; บิล B เดิม 0e5c3955… ถูกลบ/สร้างใหม่ (5a5f5881…) เพื่อรัน UC03-09 empty state ซ้ำ
เก็บไว้ให้ 204 ใช้ทดสอบ IDOR (A ↔ B). ถ้าจะกลับเป็น 0/0: `delete from order_items where order_id in (<3 ids>); delete from orders where id in (<3 ids>);`
