# Backlog (งานที่ยังไม่ทำ) — Office Food Ordering

ดูแลโดย 202. Vibe Code Agent ตามคำตัดสินของ 201. BA Agent รายการในไฟล์นี้เป็นงานที่รับรู้แล้วแต่ **ยังไม่แก้โค้ด** จนกว่า 201 จะสั่งให้ทำ

| ID | หัวข้อ | รายละเอียด | ที่มา / หลักฐาน | ระดับ | สถานะ | ตัดสินโดย | วันที่ |
|----|--------|-----------|-----------------|-------|--------|-----------|--------|
| BL-UC02-HASH | Hardening การล้าง hash เมื่อ URL มี error | ตอนนี้ (v1.3.2) เมื่อมี error แอปล้างเฉพาะพารามิเตอร์ error และ token 7 ตัวตามรายชื่อ งานนี้คือ (1) ล้าง hash ที่ไม่ใช่ route ของแอปทิ้งทั้งหมด เช่น `#foo=bar`, `#id_token`, `#sb_token` (BR-19b, Info) และ (2) ถ้า hash ขึ้นต้นด้วย route ของแอป (`history`, `order/`, `summary`, `menu`) แล้วต่อด้วยพารามิเตอร์ เช่น `#history&error=access_denied` ให้แยก route ออกก่อน แล้วตรวจกับล้าง error/token ในส่วนที่เหลือ โดยคง route ไว้ (BR-19c / ร่าง BUG-UC02-03, `hashLooksLikeQuery()` ใน `js/auth.js`) และ (3) ข้อสังเกตของ 204 (Info, 2026-11-30): ถ้า token มาใน query ตอนโหลดหน้าครั้งแรก ไฟล์ภายในเว็บ เช่น `styles.css` และ `js/app.js` จะได้ Referer เป็น URL เต็มก่อนที่ `replaceState` จะล้าง แต่ไม่หลุดออกนอกเว็บ เพราะ Referrer-Policy เป็น `strict-origin-when-cross-origin` (Google Fonts และ Supabase ได้แค่ origin) ส่วน token ใน hash ไม่ถูกส่งไปกับ Referer | 203 retest run2 (`Design/Test Case/BUG-UC02-01_retest_results_run2_v1.0.html`); ข้อเสนอและผลตรวจข้อ 4 ของ 204 บน v1.3.2 | Low / Info | Backlog — ห้ามแก้โค้ดรอบนี้ | 201 BA (เลือก b) | 2026-11-30 |
| BL-UC02-A11Y | `#auth-msg` ยังไม่มี `role="alert"` / `aria-live` | screen reader อาจไม่อ่านข้อความ error ของการล็อกอิน | 203 retest run1 (Info) | Info | Backlog ของ 201 (a11y) | 201 BA | 2026-11-30 |

ผลกระทบ: OAuth redirect จริงจะส่งกลับมาที่ origin และโหลดหน้าใหม่เสมอ ทั้งสองข้อจึงเกิดได้เฉพาะกับลิงก์ที่ปลอมขึ้น และไม่ทำให้เกิดการล็อกอินหรือเก็บค่าใด ๆ
