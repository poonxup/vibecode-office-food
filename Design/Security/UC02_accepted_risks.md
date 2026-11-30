# UC02 — ความเสี่ยงที่ยอมรับ (Accepted Risks) และทางเลือกของเจ้าของ

เจ้าของไฟล์: 202 Vibe Code Agent · อ้างอิง: 203 `UC02_test_results_run1_v1.0.html`, 204 ประเมินและตรวจยืนยัน OBS-UC02-01, 204 `UC02_UC03_active_security_test_v1.0.html` (commit 098afad), 203 `UC02_test_results_run2_v1.0.html` / `UC03_test_results_run1_v1.0.html` (commit 374f10f) · เวอร์ชันแอป: 1.2.0

## ความเสี่ยงที่ยอมรับ

| ID | รายละเอียด | เหตุผลที่ยอมรับ | ผู้ยอมรับ | วันที่ |
|---|---|---|---|---|
| OBS-UC02-01 | หลัง `logout(scope=global)` refresh token ถูกเพิกถอน (`400 refresh_token_not_found`) และ `/auth/v1/user` ได้ `403 session_not_found` แต่ access token ที่ออกไปแล้วยังอ่าน REST `profiles` ของตัวเองได้จนกว่าจะหมดอายุ (`exp`) เพราะเป็น JWT แบบ stateless และ PostgREST ตรวจแค่ลายเซ็นกับ expiry ไม่มีรายการเพิกถอน | 201 ตัดสินเป็น Accepted risk ระดับ Info เพราะเป็นพฤติกรรมมาตรฐานของ JWT แบบ stateless ใน Supabase ความเสี่ยงที่เหลือจำกัดอยู่แค่อายุของ access token และเฉพาะข้อมูลที่ token นั้นเข้าถึงได้ตาม RLS 204 ตรวจจริงบน Production ประมาณ 05:55 น. (Asia/Bangkok) วันที่ 2026-11-21 ยืนยันสองเงื่อนไขที่ 201 กำหนด: (1) อายุ access token = 3600 วินาที (`expires_in` จาก password grant และ `exp−iat` ใน JWT ตรงกัน) (2) อ่านได้แค่ของตัวเองตาม RLS — token ของ A อ่าน profile A ได้ (200), filter `id=eq.B` ได้ `[]`, anon ได้ 401 | 201 BA | 2026-11-30 |
| F-03 | PostgREST ตอบ error `42501` เมื่อเขียนตรงเข้า `orders`/`order_items` (direct write) โดยมี hint `Grant the required privileges … GRANT INSERT ON public.orders TO authenticated` ซึ่งเปิดเผยชื่อสิทธิ์และชื่อตาราง (หลักฐาน 204: `B04_direct_write.json`, เช็ก OB-08) | 201 ตัดสินเป็น Accepted risk ระดับ Info เพราะเป็นพฤติกรรมเริ่มต้นของ PostgREST ไม่เปิดเผยข้อมูลลับหรือข้อมูลข้ามผู้ใช้ การเขียนยังถูกปฏิเสธครบ และหน้าเว็บแปลงเป็นข้อความภาษาไทยทั่วไปอยู่แล้ว ไม่ต้องแก้โค้ด | 201 BA | 2026-11-30 |
| F-04 | `place_order` ตอบรหัส error ต่างกัน id 11/12 ได้ `UC03_ITEM_UNAVAILABLE` ส่วน id ที่ไม่มีอยู่ (เช่น 9999) ได้ `UC03_ITEM_NOT_FOUND` ทำให้รู้ว่ามีเมนูซ่อน id 11 และ 12 แต่ไม่เห็นชื่อหรือราคา (หลักฐาน 204: `B02_negative.json`, เช็ก OB-09) | 201 ตัดสินเป็น Accepted risk ระดับ Info เพราะไม่ทำให้ข้อมูลรั่วข้ามผู้ใช้ RLS และ RPC ยังปฏิเสธทั้งบิลได้ครบ และการแยกรหัสช่วยให้ข้อความแจ้งผู้ใช้ชัดตาม AC ไม่ต้องแก้โค้ด | 201 BA | 2026-11-30 |
| OBS-UC02-02 | URL authorize ที่ส่งไปหน้า Google ยังพกค่า `redirect_to` เดิมติดไปด้วย แต่ Google ไม่ได้นำค่านี้ไปใช้ ปลายทางที่ Supabase บันทึกจะถูกแทนด้วย Site URL เสมอ (203 UC02 Run 2, UC02-14) | 201 ตัดสินเป็น Accepted risk ระดับ Info เพราะไม่ทำให้ redirect ออกนอกโดเมนได้ (204 ลอง 17 payload และ 203 ลอง 4 แบบแล้ว) ไม่ต้องแก้โค้ด | 201 BA | 2026-11-30 |
| OBS-UC03-01 | เมื่อเรียก RPC ผิดรูปแบบ PostgREST จะตอบ error `PGRST202` ซึ่งเผยชื่อพารามิเตอร์ของ `place_order` (203 UC03 Run 1) | 201 ตัดสินเป็น Accepted risk ระดับ Info และให้รวมไว้กับ F-03 เพราะเป็นพฤติกรรมเริ่มต้นของ PostgREST ไม่เปิดเผยข้อมูลลับหรือข้อมูลข้ามผู้ใช้ ไม่ต้องแก้โค้ด | 201 BA | 2026-11-30 |
| OBS-UC03-02 | รหัส error ของ RPC เช่น `UC03_ITEM_UNAVAILABLE` ไปขึ้นใน console ของเบราว์เซอร์ แต่บนจอผู้ใช้เห็นเป็นข้อความภาษาไทยทั่วไป (203 UC03 Run 1) | 201 ตัดสินเป็น Accepted risk ระดับ Info เพราะเป็นข้อมูลที่ผู้ใช้คนเดียวกันเห็นได้อยู่แล้วจาก response ไม่ทำให้ข้อมูลรั่วข้ามผู้ใช้ ไม่ต้องแก้โค้ด | 201 BA | 2026-11-30 |

## รายการที่เป็นทางเลือกของเจ้าของ

| ID | รายละเอียด | สถานะ | หมายเหตุ |
|---|---|---|---|
| O-4 | ลดอายุ JWT (เช่น 900 วินาที) ใน Supabase Auth settings | ทางเลือกของเจ้าของ | ลดช่องเวลาที่ access token เดิมยังใช้ได้หลัง logout แบบ global จากค่า default 3600 วินาที ไม่ได้แก้ในโค้ดแอป |
