# UC02 — ความเสี่ยงที่ยอมรับ (Accepted Risks) และทางเลือกของเจ้าของ

เจ้าของไฟล์: 202 Vibe Code Agent · อ้างอิง: 203 `UC02_test_results_run1_v1.0.html`, 204 ประเมินและตรวจยืนยัน OBS-UC02-01 · เวอร์ชันแอป: 1.1.1

## ความเสี่ยงที่ยอมรับ

| ID | รายละเอียด | เหตุผลที่ยอมรับ | ผู้ยอมรับ | วันที่ |
|---|---|---|---|---|
| OBS-UC02-01 | หลัง `logout(scope=global)` refresh token ถูกเพิกถอน (`400 refresh_token_not_found`) และ `/auth/v1/user` ได้ `403 session_not_found` แต่ access token ที่ออกไปแล้วยังอ่าน REST `profiles` ของตัวเองได้จนกว่าจะหมดอายุ (`exp`) เพราะเป็น JWT แบบ stateless และ PostgREST ตรวจแค่ลายเซ็นกับ expiry ไม่มีรายการเพิกถอน | 201 ตัดสินเป็น Accepted risk ระดับ Info เพราะเป็นพฤติกรรมมาตรฐานของ JWT แบบ stateless ใน Supabase ความเสี่ยงที่เหลือจำกัดอยู่แค่อายุของ access token และเฉพาะข้อมูลที่ token นั้นเข้าถึงได้ตาม RLS 204 ตรวจจริงบน Production ประมาณ 05:55 น. (Asia/Bangkok) วันที่ 2026-11-21 ยืนยันสองเงื่อนไขที่ 201 กำหนด: (1) อายุ access token = 3600 วินาที (`expires_in` จาก password grant และ `exp−iat` ใน JWT ตรงกัน) (2) อ่านได้แค่ของตัวเองตาม RLS — token ของ A อ่าน profile A ได้ (200), filter `id=eq.B` ได้ `[]`, anon ได้ 401 | 201 BA | 2026-11-30 |

## รายการที่เป็นทางเลือกของเจ้าของ

| ID | รายละเอียด | สถานะ | หมายเหตุ |
|---|---|---|---|
| O-4 | ลดอายุ JWT (เช่น 900 วินาที) ใน Supabase Auth settings | ทางเลือกของเจ้าของ | ลดช่องเวลาที่ access token เดิมยังใช้ได้หลัง logout แบบ global จากค่า default 3600 วินาที ไม่ได้แก้ในโค้ดแอป |
