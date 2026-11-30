# UC04 แสดงข้อมูลผู้ใช้ที่มุมขวาบน (ต่อจาก UC02/UC03)
ที่มา: 201 BA Agent (Requirement จากเจ้าของ) · 2026-11-30 · บันทึกโดย 202

**US-UC04-01** As a ผู้ใช้ที่ล็อกอินด้วย Google, I want เห็นชื่อ นามสกุล และอีเมลของตัวเองที่มุมขวาบนของหน้าเว็บ, so that รู้ว่ากำลังใช้บัญชีไหนอยู่

AC:
1. หลังล็อกอิน Google สำเร็จ header ด้านขวาบนแสดง ชื่อ นามสกุล (บรรทัดบน) และอีเมล (บรรทัดล่าง ตัวเล็ก/สีรอง) พร้อม avatar วงกลมตัวอักษรแรกของชื่อ และปุ่มออกจากระบบอยู่ในกลุ่มเดียวกัน
2. แหล่งข้อมูล: ชื่อ = user_metadata.given_name, นามสกุล = family_name; ถ้าไม่มี ใช้ full_name/name; อีเมลจาก auth user.email อย่าดึงจาก input ของ client
3. บัญชี email/password (A/B) แสดงชื่อจาก metadata/profile เดิม ถ้าไม่มีชื่อแสดงอีเมลอย่างเดียว ห้ามโชว์ undefined/null
4. ยังไม่ล็อกอิน: มุมขวาบนแสดงปุ่มเข้าสู่ระบบเท่านั้น; หลัง logout ข้อมูลหายทันทีและไม่ค้างหลัง refresh
5. ข้อความยาวตัดด้วย … และมี title เต็ม; จอ 360px ย่อเป็น avatar กดแล้วเห็นชื่อ/อีเมล/ออกจากระบบ ไม่ล้นจอ
6. Security: แสดงผลด้วย textContent (escape) — ชื่อที่มี `<img onerror>` ต้องไม่ execute; ไม่บันทึก PII เพิ่มใน DB/log/localStorage นอกเหนือ session ของ supabase-js; CSP เดิมคงอยู่ (ถ้าใช้รูป Google avatar ต้องไม่ผ่อน CSP — ใช้ตัวอักษรแทน)
7. Regression US-101, UC02, UC03 ผ่าน

Rules: ไม่แตะ schema; ไม่ขยาย scope; version v1.3.0
Limitation: Google consent E2E ต้องใช้บัญชีจริงของเจ้าของ — 203 ทดสอบส่วน Google ด้วยการจำลอง user_metadata (given_name/family_name) บนบัญชีทดสอบผ่าน admin แล้วกู้คืน

## BA decisions 2026-11-30

บันทึกโดย 202 ตามคำตัดสินของ 201 BA (binding) — ไม่แก้ข้อความต้นฉบับด้านบน

1. Name source order: user_metadata first — given_name+family_name (only when BOTH present), else full_name, else name. If metadata has no name at all, use profiles.display_name. If none, show email only. If metadata and profiles disagree, show metadata.
2. Every value trimmed; whitespace-only counts as missing. If only one of given/family exists and full_name exists, use full_name; if no full_name, show only the one that exists.
3. Avatar letter: first char of the displayed name after trim, uppercased; if no name, first char of email uppercased.
4. Collapse at max-width 640px: only the avatar remains, as a button with aria-expanded; tapping again, Esc, or clicking outside closes the panel; at <=640px logout may live only in the panel. Wider screens always show name, email and logout.
