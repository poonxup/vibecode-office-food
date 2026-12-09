# Data Model — Office Food Ordering (US-101 + UC02 + UC03 + UC04 + UC05 + UC06)

- เวอร์ชันเอกสาร: 1.3 (App v1.3.0, UC04) | ผู้จัดทำ: 202 Dev | วันที่: 2026-11-30
- Supabase project: `vibecode-office-food` (ref `yhcjsgbffgabsmsybnle`, region ap-southeast-1) | schema: `public` + `auth` (ผู้ใช้)
- ไฟล์ SQL: `db/001_us101_menu_schema.sql` (โครงสร้างเมนู), `db/002_us101_seed_sample.sql` (ข้อมูลตัวอย่าง), `db/003`–`db/004` (สิทธิ์/RLS เมนู), `db/005_uc02_profiles.sql` (โปรไฟล์ผู้ใช้ UC02), `db/006_uc03_orders.sql` (คำสั่งซื้อ UC03)

## 1. ภาพรวม (ER Diagram)

```mermaid
erDiagram
    auth_users ||--|| profiles : "มีโปรไฟล์"
    menu_items ||--o{ menu_item_categories : "อยู่ในหมวด"
    categories ||--o{ menu_item_categories : "มีเมนู"
    auth_users {
        uuid id PK
        text email
        timestamptz email_confirmed_at
        jsonb raw_user_meta_data
    }
    profiles {
        uuid id PK_FK
        text display_name
        text email
        timestamptz created_at
    }
    menu_items {
        int id PK
        text name "บังคับ"
        numeric price "บาท > 0"
        text category "ไม่บังคับ (US-101 ใช้)"
        text image_url "ไม่บังคับ"
        bool is_available "default true"
        int sort_order "default 0"
        timestamptz created_at
        timestamptz updated_at
    }
    categories {
        serial id PK
        text code UK
        text name
        int sort_order
        bool is_active
        timestamptz created_at
        timestamptz updated_at
    }
    menu_item_categories {
        int menu_item_id PK,FK
        int category_id PK,FK
        timestamptz created_at
    }
```

ความสัมพันธ์: **menu_items ↔ categories เป็น Many-to-Many** ผ่านตารางเชื่อม `menu_item_categories`
(1 เมนูอยู่ได้หลายหมวด, 1 หมวดมีได้หลายเมนู) — เตรียมไว้สำหรับอนาคต

ความสัมพันธ์เพิ่ม (UC02): **`auth.users` (schema `auth`, จัดการโดย Supabase Auth) 1-1 กับ `public.profiles`** — `profiles.id` อ้างอิง `auth.users.id` และลบตามเมื่อลบบัญชี (ON DELETE CASCADE). ความสัมพันธ์เพิ่ม (UC03): ตาราง `orders.user_id` อ้างอิง `auth.users(id)` ซึ่งมีค่าเดียวกับ `profiles.id` และ `auth.uid()` — ดูหัวข้อ 10

> **US-101 หน้าเว็บใช้เฉพาะตาราง `menu_items` (รวมคอลัมน์ข้อความ `category`)** ยังไม่อ่าน `categories` / `menu_item_categories`

## 2. ตาราง `menu_items` — เมนูอาหาร (ใช้งานจริง)

| คอลัมน์ | ชนิด | บังคับ | ค่าเริ่มต้น | ความหมาย / เงื่อนไข |
|---|---|---|---|---|
| id | integer (PK) | ✔ | – | รหัสเมนู กำหนดเอง ห้ามซ้ำ |
| name | text | ✔ | – | ชื่อเมนูที่แสดง |
| price | numeric(10,2) | ✔ | – | ราคาต่อหน่วย (บาท) ทศนิยม 2 ตำแหน่ง **ต้อง > 0** (CHECK) ใส่ 0/ติดลบจะถูกปฏิเสธ |
| category | text | – | null | หมวดแบบข้อความ เช่น ข้าว, เส้น แสดงบนการ์ดเมนู |
| image_url | text | – | null | URL รูปภาพ ว่าง/โหลดไม่ได้ → แสดงไอคอน 🍱 แทน |
| is_available | boolean | ✔ | true | **สถานะ:** `true` = มีขาย → แสดง ให้เลือกได้ / `false` = หมด/งดขาย → **ไม่แสดง** |
| sort_order | integer | ✔ | 0 | ลำดับแสดง ค่าน้อยแสดงก่อน (เท่ากันเรียงตาม id) |
| created_at | timestamptz | ✔ | now() | เวลาสร้างแถว |
| updated_at | timestamptz | ✔ | now() | เวลาแก้ไขล่าสุด (trigger `set_updated_at` อัปเดตอัตโนมัติ) |

หน้าเว็บดึงข้อมูลด้วย: `is_available = true` เรียง `sort_order asc, id asc`

## 3. ตาราง `categories` — หมวดหมู่ (อนาคต)

| คอลัมน์ | ชนิด | ความหมาย |
|---|---|---|
| id | serial (PK) | รหัสหมวด รันอัตโนมัติ |
| code | text (UNIQUE) | รหัสย่อ เช่น rice, noodle, isan, drink |
| name | text | ชื่อที่แสดง เช่น ข้าว |
| sort_order | integer (0) | ลำดับแสดง |
| is_active | boolean (true) | **สถานะ:** `true` = ใช้งาน / `false` = ปิด (ซ่อน) |
| created_at / updated_at | timestamptz | เวลาสร้าง / แก้ไขล่าสุด (อัตโนมัติ) |

ข้อมูลตั้งต้นที่ใส่แล้ว: rice=ข้าว, noodle=เส้น, isan=อีสาน, drink=เครื่องดื่ม

## 4. ตาราง `menu_item_categories` — ตารางเชื่อม M:N (อนาคต)

| คอลัมน์ | ชนิด | ความหมาย |
|---|---|---|
| menu_item_id | integer FK → menu_items.id | ON DELETE CASCADE (ลบเมนู → ลบการผูกด้วย) |
| category_id | integer FK → categories.id | ON DELETE CASCADE (ลบหมวด → ลบการผูกด้วย) |
| created_at | timestamptz | เวลาที่ผูก |

PK = (menu_item_id, category_id) → ผูกเมนูกับหมวดเดิมซ้ำไม่ได้

## 5. ความปลอดภัย (RLS)

- เปิด Row Level Security ทั้ง 3 ตาราง
- Policy: `SELECT` อย่างเดียว สำหรับ role `anon`, `authenticated` (หน้าเว็บอ่านได้อย่างเดียว)
- (v1.0.3, `db/004`) `menu_items_read` ใช้ `using (is_available = true)`: ผ่าน REST เห็นเฉพาะเมนูที่มีขาย แถว false มองไม่เห็นเลย (เจ้าของโปรเจกต์ยังแก้/เปิด-ปิดได้ตามปกติ)
- (v1.0.3, `db/004`) `categories`, `menu_item_categories`: ลบ policy SELECT และ REVOKE SELECT จาก anon/authenticated (US-101 ยังไม่ใช้) — เมื่อมี Story ที่ใช้ M:N ให้ `GRANT SELECT ... TO anon, authenticated` และสร้าง policy SELECT ใหม่
- ไม่มี policy INSERT/UPDATE/DELETE → publishable key ในหน้าเว็บแก้ข้อมูลไม่ได้ (ทดสอบแล้ว: POST ได้ 401 / 42501)
- การเพิ่ม/แก้ข้อมูลทำผ่าน Supabase Dashboard หรือ SQL Editor (สิทธิ์เจ้าของโปรเจกต์)
- (v1.0.2, `db/003`) สิทธิ์ระดับตาราง: ถอน INSERT/UPDATE/DELETE/TRUNCATE/TRIGGER/REFERENCES จาก anon, authenticated เหลือ **SELECT อย่างเดียว** เป็นชั้นป้องกันที่สองนอกจาก RLS
- (v1.0.2 deploy 2) Default privileges: ตารางใหม่ที่ role `postgres` สร้างใน schema public (เช่นสร้างผ่าน migration/SQL Editor) จะ**ไม่ได้** INSERT/UPDATE/DELETE/TRUNCATE ให้ anon, authenticated อัตโนมัติอีกต่อไป (pg_default_acl: `anon=rxtm/postgres`, `authenticated=rxtm/postgres`)
- ข้อจำกัด: default privileges ของ role `supabase_admin` เปลี่ยนไม่ได้ (permission denied, 42501) ยังเป็น `arwdDxtm` — มีผลเฉพาะตารางที่ระบบ Supabase สร้างเอง
- แนวปฏิบัติ: สร้างตารางใหม่เมื่อไร ให้เปิด RLS และ REVOKE สิทธิ์เขียนจาก anon/authenticated ทุกครั้ง (ดู `db/003`)

## 6. วิธีแก้ไข / เพิ่มเมนู

Supabase Dashboard → Table Editor → `menu_items` แล้วแก้ไขได้เลย หรือใช้ SQL:

```sql
-- เพิ่มเมนู
insert into public.menu_items (id, name, price, category, image_url, is_available, sort_order)
values (13, 'ข้าวไข่เจียว', 40.00, 'ข้าว', null, true, 13);
-- ทำให้เมนูหมด (ซ่อนจากหน้าเว็บ)
update public.menu_items set is_available = false where id = 13;
-- เปลี่ยนราคา
update public.menu_items set price = 45.00 where id = 13;
```

นำเข้าจาก CSV: Table Editor → `menu_items` → Insert → Import data from CSV (หัวคอลัมน์ตาม `Design/data/menu_items.csv`)

หน้าเว็บอ่านข้อมูลใหม่ทุกครั้งที่โหลดหน้า (ไม่ต้อง Deploy ใหม่)

## 7. แผนใช้ Many-to-Many ในอนาคต

เมื่อมี Story เช่น "กรองเมนูตามหมวด" หรือ "1 เมนูอยู่หลายหมวด (เช่น ทั้ง 'ข้าว' และ 'เมนูแนะนำ')":

```sql
-- ผูกเมนู id 1 กับหมวด rice
insert into public.menu_item_categories (menu_item_id, category_id)
select 1, id from public.categories where code = 'rice';
```

ฝั่งเว็บดึงผ่าน PostgREST: `/rest/v1/menu_items?select=*,categories(code,name)&is_available=eq.true`
แล้วค่อยเลิกใช้คอลัมน์ `menu_items.category` (ต้องเป็น Story ใหม่ที่ BA อนุมัติ)

## 8. ข้อมูลทดสอบ

- `db/002_us101_seed_sample.sql`: ส่วน categories **apply แล้ว**; ส่วน menu_items 6 แถว **ไม่ได้ apply โดยตั้งใจ**
- `menu_items` ใน Production ว่างไว้ให้ 203 Tester import Mock Data (`Design/data/menu_items.csv/.json`, 12 แถว) เพื่อใช้เทียบ AC1
- รายการที่ผู้ใช้เลือก (ตะกร้า) **ไม่เก็บในฐานข้อมูล** เก็บใน memory ของหน้าเว็บเท่านั้น รีเฟรชแล้วล้าง (BA-C2)

## 9. ตาราง `profiles` — โปรไฟล์ผู้ใช้ (UC02)

สร้างด้วย `db/005_uc02_profiles.sql` (migration `uc02_profiles`) เพื่อเก็บชื่อที่แสดงและอีเมลของผู้ใช้ที่ล็อกอินแล้ว

| คอลัมน์ | ชนิด | บังคับ | ค่าเริ่มต้น | ความหมาย / เงื่อนไข |
|---|---|---|---|---|
| id | uuid (PK, FK → auth.users.id) | ✔ | – | รหัสผู้ใช้ ค่าเดียวกับ `auth.uid()` ลบผู้ใช้แล้วแถวนี้ถูกลบตาม (CASCADE) |
| display_name | text | – | จาก metadata / ส่วนหน้าของอีเมล | ชื่อที่แสดงบนหน้าเว็บ |
| email | text | – | จาก `auth.users.email` | อีเมลของบัญชี ซิงก์ตอนสร้างแถว |
| created_at | timestamptz | ✔ | now() | เวลาที่สร้างโปรไฟล์ |

- Trigger `on_auth_user_created` บน `auth.users` เรียกฟังก์ชัน `public.handle_new_user()` (SECURITY DEFINER, `search_path` ว่าง) เพื่อสร้างแถวอัตโนมัติเมื่อมีผู้ใช้ใหม่
- Migration เดียวกัน **backfill** โปรไฟล์ให้บัญชีที่มีอยู่แล้ว (บัญชีทดสอบ user A / user B ที่ 203 สร้างไว้ก่อนมีตาราง)
- RLS: ผู้ใช้ที่ล็อกอิน (`authenticated`) `SELECT` / `UPDATE` ได้เฉพาะแถว `id = auth.uid()` — การอัปเดตจำกัดที่คอลัมน์ `display_name` เท่านั้น
- `anon` ไม่มีสิทธิ์ใด ๆ (REVOKE ALL) — เรียก REST โดยไม่ล็อกอินต้องไม่ได้ข้อมูล
- ไม่มี policy INSERT/DELETE ให้ client; การสร้างแถวทำผ่าน trigger ฝั่งเซิร์ฟเวอร์เท่านั้น
- รายละเอียดบัญชีทดสอบ (อีเมล, user_id) อยู่ใน `Design/data/UC02_mock_accounts_v1.0.md` (รหัสผ่านไม่อยู่ใน repo)

## 10. ตาราง `orders` และ `order_items` — คำสั่งซื้อ (UC03)

สร้างด้วย `db/006_uc03_orders.sql` (migration `uc03_orders`)

**`orders`** — หัวบิล 1 แถว = 1 คำสั่งซื้อ

| คอลัมน์ | ชนิด | บังคับ | ค่าเริ่มต้น | ความหมาย / เงื่อนไข |
|---|---|---|---|---|
| id | uuid (PK) | ✔ | gen_random_uuid() | รหัสบิล (สุ่ม เดายาก) |
| user_id | uuid (FK → auth.users.id, ON DELETE CASCADE) | ✔ | – | เจ้าของบิล = `auth.uid()` ที่ RPC ใส่ให้เอง (ค่าเดียวกับ profiles.id) |
| created_at | timestamptz | ✔ | now() | เวลาที่บันทึก (หน้าเว็บแสดง Asia/Bangkok) |
| total | numeric(10,2) | ✔ | – | ยอดรวมบิล = ผลรวม `line_total` คำนวณใน DB (CHECK > 0) |
| status | text | ✔ | `confirmed` | CHECK ใน (`confirmed`, `preparing`, `completed`, `cancelled`) ดูตารางด้านล่าง |

| status | ความหมาย | ใช้ใน UC03 |
|---|---|---|
| confirmed | ยืนยันสั่งซื้อแล้ว (ค่าเริ่มต้น) | ✔ ค่าเดียวที่ใช้ |
| preparing | กำลังเตรียมอาหาร | สำรองอนาคต |
| completed | ส่งมอบแล้ว | สำรองอนาคต |
| cancelled | ยกเลิก | สำรองอนาคต |

(UC03-OD1: ตามคำตัดสินของ 201 รอบนี้ใช้สถานะ `confirmed` เท่านั้น หน้าเว็บแสดง "ยืนยันแล้ว"; ค่า preparing/completed/cancelled อยู่ใน constraint ได้ แต่ไม่มี UI หรือขั้นตอนเปลี่ยนสถานะ)

**`order_items`** — รายการในบิล (ความสัมพันธ์ M:N ระหว่างบิลกับเมนู)

| คอลัมน์ | ชนิด | บังคับ | ความหมาย / เงื่อนไข |
|---|---|---|---|
| id | bigint identity (PK) | ✔ | ลำดับการบันทึก ใช้เรียงรายการในบิล |
| order_id | uuid (FK → orders.id, ON DELETE CASCADE) | ✔ | บิลที่รายการนี้อยู่ |
| menu_item_id | integer (FK → menu_items.id, ON DELETE RESTRICT) | ✔ | เมนูที่สั่ง (เมนูที่เคยถูกสั่งลบไม่ได้ ให้ตั้ง `is_available=false`) |
| name_snapshot | text | ✔ | ชื่อเมนู ณ เวลาสั่ง |
| unit_price_snapshot | numeric(10,2) | ✔ | ราคาต่อหน่วย ณ เวลาสั่ง (CHECK > 0) |
| qty | integer | ✔ | จำนวน CHECK 1–99 |
| line_total | numeric(10,2) | ✔ | CHECK = `unit_price_snapshot * qty` |

ข้อจำกัดเพิ่ม: UNIQUE (`order_id`, `menu_item_id`) — เมนูเดียวกันในบิลเดียวมี 1 บรรทัด (RPC รวมบรรทัดซ้ำให้). Index: `orders(user_id, created_at desc)`, `order_items(order_id)`, `order_items(menu_item_id)`

**RPC `public.place_order(items jsonb) returns uuid`** (ชื่อกำหนดตาม UC03-OD2)
- รับ `[{"menu_item_id": <int>, "qty": <int 1-99>}, ...]` เท่านั้น ฟิลด์อื่น (price, total, user_id ฯลฯ) ถูกละเลย
- SECURITY DEFINER, `search_path = public`; EXECUTE เฉพาะ `authenticated` (REVOKE จาก public/anon)
- `user_id = auth.uid()` (ไม่ล็อกอิน → ปฏิเสธ); DB อ่านราคา/ชื่อจาก `menu_items` แล้ว snapshot + คำนวณ `line_total`/`total` เอง
- ปฏิเสธทั้งบิล (ไม่มีแถวค้าง) เมื่อ: ตะกร้าว่าง, items ไม่ใช่ array หรือเกิน 50 บรรทัด, qty ไม่ใช่จำนวนเต็ม 1–99 (รวม 0, ลบ, ทศนิยม, ข้อความ), เมนูไม่มีจริง, เมนู `is_available = false`
- Error: SQLSTATE `P0001` + `DETAIL` เป็นรหัส `UC03_NOT_LOGGED_IN | UC03_EMPTY_CART | UC03_BAD_ITEMS | UC03_BAD_QTY | UC03_ITEM_NOT_FOUND | UC03_ITEM_UNAVAILABLE` หน้าเว็บแปลงเป็นข้อความไทยที่เป็นมิตร

**สิทธิ์และ RLS:** RLS เปิดทั้งสองตาราง; `authenticated` มีเฉพาะ `SELECT` — `orders` เห็นแถวที่ `user_id = auth.uid()`, `order_items` เห็นเฉพาะรายการของบิลที่เป็นของตน; `anon` ไม่มีสิทธิ์ใด ๆ (REVOKE ALL); ไม่มี INSERT/UPDATE/DELETE ตรงให้ client (เขียนผ่าน RPC เท่านั้น)

**เส้นทางหน้าเว็บ (UC03-OD4):** `#history` = ประวัติ, `#order/<uuid>` = รายละเอียดบิล (ต้องล็อกอิน; บิลที่ไม่ใช่ของตนจะได้ผลเหมือนไม่มีบิล)

## 11. UC04 — แสดงข้อมูลผู้ใช้ที่มุมขวาบน (v1.3.0)

**ไม่เปลี่ยน schema** และไม่มีตาราง/คอลัมน์/สิทธิ์ใหม่

หน้าเว็บอ่านข้อมูลที่แสดงใน header ดังนี้ (คำตัดสินของ 201 วันที่ 2026-11-30):
- ชื่อจาก `auth.user.user_metadata` ก่อน: `given_name` + `family_name` เมื่อมีทั้งคู่ (หลัง trim; ช่องว่างอย่างเดียวถือว่าไม่มี), ไม่เช่นนั้น `full_name`, ไม่เช่นนั้น `name`; ถ้ามีแค่ given หรือ family และไม่มี `full_name` (และไม่มี `name`) ให้แสดงเฉพาะค่าที่มี
- ถ้า metadata ไม่มีชื่อเลย จึงอ่าน `profiles.display_name` ของตนเอง (SELECT ตาม RLS แถว `id = auth.uid()`) เป็นทางสำรอง — ถ้า metadata กับ profiles ไม่ตรงกัน ให้ใช้ metadata
- ถ้ายังไม่มีชื่อ แสดงอีเมลอย่างเดียว (บรรทัดเดียว) ห้ามแสดง `undefined`/`null`
- อีเมลจาก `auth.user.email` เท่านั้น ไม่ดึงจากช่องกรอกของ client
- Avatar เป็นตัวอักษรแรกของชื่อที่แสดง (หลัง trim, ตัวพิมพ์ใหญ่) หรือตัวอักษรแรกของอีเมลถ้าไม่มีชื่อ — เป็นวงกลม CSS ไม่ใช้รูปจาก Google และไม่ผ่อน CSP
- ไม่บันทึก PII เพิ่มในฐานข้อมูล, log, หรือ localStorage นอกเหนือเซสชันที่ supabase-js เก็บอยู่แล้ว


## 12. UC05 — รายงานการสั่งอาหาร (admin) (v1.5.0)

สร้างด้วย `db/007_uc05_admin_report.sql` (migration `uc05_admin_report` แล้ว `uc05_admin_report_r2`) — ตั้งชื่อตาม UC05-OD1

**`app_admins`** — รายชื่อผู้ดูแลระบบ (ขยายเป็นหลายบทบาทได้ในอนาคต เช่นตาราง roles + ตารางเชื่อม user_roles แบบ M:N)

| คอลัมน์ | ชนิด | บังคับ | ค่าเริ่มต้น | ความหมาย |
|---|---|---|---|---|
| user_id | uuid (PK, FK → auth.users.id, ON DELETE CASCADE) | ✔ | – | ผู้ใช้ที่เป็น admin (= auth.uid()) |
| created_at | timestamptz | ✔ | now() | เวลาที่ให้สิทธิ์ |
| note | text | – | – | หมายเหตุว่าใคร/ทำไมจึงให้สิทธิ์ |

- RLS เปิด **ไม่มี policy**; REVOKE ALL จาก public/anon/authenticated → client อ่าน/เขียนตรงไม่ได้ (advisor INFO `rls_enabled_no_policy` = ตั้งใจ)
- `public.is_admin()` → boolean ของ auth.uid() ปัจจุบัน (SECURITY DEFINER, `search_path = ''`, EXECUTE เฉพาะ authenticated) ใช้ซ่อน/แสดงลิงก์เท่านั้น
- `public.admin_order_report(p_from text, p_to text)` → jsonb (SECURITY DEFINER, `search_path = ''`, ชื่อเต็มทุกตัว, EXECUTE เฉพาะ authenticated; anon = 42501)
  1. ตรวจ auth.uid() ไม่ว่าง และอยู่ใน app_admins ก่อนอ่านข้อมูลใดๆ ทุกครั้ง
  2. ตรวจพารามิเตอร์: `YYYY-MM-DD` วันที่จริง (ปี 2000–2999), from ≤ to, `(to − from) + 1 ≤ 92`
  3. ช่วงเวลา `[from 00:00, (to+1) 00:00)` เวลา Asia/Bangkok (= `(created_at at time zone 'Asia/Bangkok')::date between from and to`)
  4. ไม่นับ `status = 'cancelled'` (นับ confirmed / preparing / completed)
  5. คืน `{from, to, timezone, summary{bill_count, customer_count, total_amount}, by_customer[{user_id, full_name, email, bill_count, total_amount}], by_menu[{menu_item_id, name, total_qty, total_amount}]}`
  - full_name = `profiles.display_name` ปัจจุบัน (trim; ว่าง/"undefined"/"null" = ไม่มี) ถ้าไม่มีใช้อีเมล; email = `auth.users.email` (สำรอง profiles.email)
  - by_menu รวมตาม menu_item_id; name = name_snapshot ของบิลล่าสุดในช่วง
  - เรียง: ลูกค้า = ยอดรวมมาก→น้อย, อีเมล A–Z; เมนู = จำนวนรวมมาก→น้อย, menu_item_id น้อย→มาก
  - error SQLSTATE P0001 + DETAIL: `UC05_NOT_LOGGED_IN`, `UC05_FORBIDDEN`, `UC05_BAD_DATE`, `UC05_RANGE_ORDER`, `UC05_RANGE_TOO_LONG` (หน้าเว็บแปลงเป็นข้อความไทย ไม่แสดงข้อความดิบ)
- index `orders_created_at_idx (created_at)` สำหรับค้นตามช่วงเวลา
- advisor WARN `authenticated_security_definer_function_executable` สำหรับ 2 ฟังก์ชันนี้ = ตั้งใจ (ตรวจสิทธิ์ภายในเหมือน place_order)

**เพิ่ม / ลบ admin (ผู้ดูแลฐานข้อมูลเท่านั้น ผ่าน SQL editor หรือ migration)**

```sql
-- ตรวจก่อนว่าพบบัญชีเดียว
select id, email, email_confirmed_at from auth.users where lower(email) = lower('someone@example.com');
-- เพิ่ม
insert into public.app_admins (user_id, note)
select id, 'เหตุผล/ผู้อนุมัติ' from auth.users where lower(email) = lower('someone@example.com')
on conflict (user_id) do nothing;
-- ลบ
delete from public.app_admins where user_id = '<uuid>';
```

**Seed admin เจ้าของ (D-UC05-02)** — `db/008_uc05_seed_owner_admin.sql`: poonxup@gmail.com เฉพาะแถวที่ email_confirmed_at ไม่ว่าง และมี auth.identities provider = 'google'; insert เมื่อพบ 1 แถวพอดี (0 หรือ >1 = ไม่ insert + NOTICE). **รันแบบ manual เท่านั้น** หลัง 201 ประกาศในห้องว่าเจ้าของล็อกอินแล้ว; ก่อนรันให้ใช้ pre-check ในหัวไฟล์ ถ้าไม่ใช่ 1 ให้หยุดและแจ้ง 201. สถานะ 2026-12-08: ถูก apply 1 ครั้งเป็น no-op (0 แถว) — ครั้งถัดไปรอ 201

**Seed admin NIDA (D-UC05-02 ฉบับปรับ 2026-12-08 15:22 ตามที่เจ้าของสั่งผ่าน 201)** — `db/009_uc05_seed_nida_admin.sql` (สคริปต์ manual ไม่ใช่ migration): user_id `7d98acb3-5276-457d-9ff5-2cd6569ba535` เฉพาะเมื่ออีเมลลงท้าย `@as.nida.ac.th`, email_confirmed_at ไม่ว่าง, มี identity google และนับได้ 1 แถวพอดี. รันแล้ว 2026-12-08 15:32 (เวลาไทย) หลัง 204 จบรอบ security: pre-check = 1 แถว, เพิ่ม 1 แถว

**Seed admin 2 บัญชี (D-UC05-02 ฉบับสุดท้าย 2026-12-08 15:33)** — `db/010_uc05_seed_owner_admins_2.sql` (manual, แทน 008/009): (1) NIDA `7d98acb3-…` (2) `poonxup@gmail.com` ตรงทุกตัวอักษร (`952fe9a8-…`) ทั้งสองต้องยืนยันอีเมลแล้ว มี identity google และนับได้ 1 แถวพอดีต่อบัญชี. รันแล้ว 2026-12-08 15:33 เวลาไทย: pre-check ได้ 1/1, NIDA มีอยู่แล้ว (on conflict), เพิ่ม Gmail 1 แถว

**Baseline (ตั้งแต่ 2026-12-08 15:33)**: users/profiles 4/4, orders/items 6/12, menu 12/10/1,781.25, **`app_admins` = 2 แถว** (`7d98acb3-…` NIDA, `952fe9a8-…` Gmail ของเจ้าของ) — ห้ามลบข้อมูลจริงของเจ้าของ (บัญชี `952fe9a8`, order `ca1e0f4e`, admin 2 แถวนี้) ตอนกู้ baseline; ผู้ทดสอบลบได้เฉพาะ mock ที่ตัวเองสร้างตาม id


## 13. UC06 — ตัวเลือกชนิดเส้น / น้ำ-แห้ง (v1.6.0)

ไฟล์: `db/011_uc06_menu_options.sql` (Supabase migrations `uc06_menu_options`, `uc06_menu_options_r2_place_order`) และ `db/012_uc06_option_set_key.sql` (migration `uc06_option_set_key` ตามคำตัดสิน 201 Q1–Q17 วันที่ 2026-12-09) — **สถานะสุดท้ายคือหลัง 012**

### 13.1 ตาราง (ER)
```
menu_items 1──* menu_item_option_groups *──1 menu_option_groups 1──* menu_options
orders 1──* order_items 1──* order_item_options *──1 menu_options (FK คู่ option_id+option_group_id, RESTRICT)
                                              *──1 menu_option_groups (RESTRICT)
```
| ตาราง | คอลัมน์ | ความหมาย |
|---|---|---|
| `menu_option_groups` (Master) | `id` int identity PK · `code` text unique (`noodle_type`, `soup_style`) · `name` text · `is_required` bool (true = บังคับเลือก 1) · `sort_order` int · `created_at` | กลุ่มตัวเลือก **ไม่มี is_active** (201 Q6) |
| `menu_options` (Master) | `id` int identity PK · `option_group_id` FK→groups RESTRICT · `code` text (unique ในกลุ่ม) · `name` text · `sort_order` int · `is_active` bool · `created_at` | ตัวเลือก; เลิกใช้ด้วย `is_active=false` ห้ามลบ (Q8) |
| `menu_item_option_groups` (M:N) | PK (`menu_item_id` FK→menu_items, `option_group_id` FK→groups RESTRICT) · `sort_order` · `created_at` | เมนูก๋วยเตี๋ยว = เมนูที่มีแถวในตารางนี้ |
| `order_items` (เพิ่มคอลัมน์) | `option_set_key` text not null default `''` CHECK `^([0-9]+(,[0-9]+)*)?$` | กุญแจชุดตัวเลือก = `menu_options.id` เรียงน้อย→มาก คั่น `,` เช่น `"1,7"`; `''` = ไม่มีตัวเลือก (บิลเดิมทั้ง 12 แถว) |
| `order_item_options` (snapshot) | `id` bigint identity · `order_item_id` FK→order_items CASCADE · `option_group_id` FK RESTRICT · `option_id` (FK คู่ → menu_options(id, option_group_id) RESTRICT) · `group_name_snapshot` · `option_name_snapshot` · UNIQUE (`order_item_id`, `option_group_id`) | 1 แถวต่อกลุ่มต่อรายการ ชื่อเก็บเป็นข้อความ ณ เวลาสั่ง |

Unique ของ order_items: `order_items_order_menu_optset_uniq` UNIQUE INDEX (`order_id`, `menu_item_id`, `option_set_key`) — สร้าง**ก่อน** แล้วจึงลบ constraint เดิม `order_items_order_menu_uniq` (order_id, menu_item_id) ใน transaction เดียวกัน (201 Q1) ⇒ 1 ชุดตัวเลือก = 1 แถว; เมนูไม่มีตัวเลือกยัง 1 แถวต่อบิล. ตาราง snapshot ชุดแรกของ 011 (`order_item_option_sets`, `order_item_options` แบบอ้าง set) ถูกลบใน 012 ขณะยังว่าง (ตรวจ 0 แถวก่อนลบ) และไม่เคยมีเวอร์ชันเว็บใดใช้

### 13.2 Master เริ่มต้น (AC1)
| group id | code | name | is_required | sort |
|---|---|---|---|---|
| 1 | noodle_type | ชนิดเส้น | true | 10 |
| 2 | soup_style | น้ำ/แห้ง | true | 20 |

| option id | group | code | name | sort |
|---|---|---|---|---|
| 1 | 1 | sen_lek | เส้นเล็ก | 10 |
| 2 | 1 | sen_yai | เส้นใหญ่ | 20 |
| 3 | 1 | bami_klom | บะหมี่กลม | 30 |
| 4 | 1 | bami_baen | บะหมี่แบน | 40 |
| 5 | 1 | wun_sen | วุ้นเส้น | 50 |
| 6 | 1 | sen_mee | เส้นหมี่ | 60 |
| 7 | 2 | nam | น้ำ | 10 |
| 8 | 2 | haeng | แห้ง | 20 |

ตารางเชื่อม: (menu_item_id 4 ก๋วยเตี๋ยวเรือ, group 1, sort 10), (4, group 2, sort 20)

### 13.3 สิทธิ์ / RLS
- Master 3 ตาราง: RLS เปิด, GRANT SELECT ให้ anon+authenticated เท่านั้น, policy SELECT: groups/links `using (true)`, options `using (is_active = true)`; ไม่มี INSERT/UPDATE/DELETE grant/policy (AC9)
- `order_item_options`: RLS เปิด, SELECT เฉพาะ authenticated ที่เป็นเจ้าของบิล (join order_items → orders.user_id = auth.uid()) เหมือน order_items; anon ไม่มีสิทธิ์
- ไม่ผ่อน RLS ของ orders / order_items / profiles

### 13.4 RPC `place_order(items jsonb) returns uuid`
SECURITY DEFINER, `search_path = ''`, ชื่อเต็มทุกตัว, EXECUTE เฉพาะ authenticated (revoke public/anon). Payload:
```json
[{"menu_item_id": 4, "qty": 2, "option_ids": [1, 7]},
 {"menu_item_id": 4, "qty": 1, "option_ids": [3, 8]},
 {"menu_item_id": 1, "qty": 1}]
```
- `option_ids` ไม่บังคับ: ไม่ส่ง / `null` / `[]` = ไม่มีตัวเลือก (ผ่านสำหรับเมนูที่ไม่มีกลุ่ม, Q4)
- (เมนู, ชุด) เดียวกันรวม qty เป็นแถวเดียว (Q2); 1–99 ต่อแถวหลังรวม (Q3) เกิน = `UC03_BAD_QTY`
- ปฏิเสธทั้งบิล (atomic) `P0001` DETAIL `UC06_BAD_OPTIONS` เมื่อ: option_ids ไม่ใช่ array ของจำนวนเต็มบวก/เกิน 10 ค่า, id ซ้ำ (Q5), id ไม่มีจริง, inactive, กลุ่มไม่ได้ผูกกับเมนูนั้น, เกิน 1 ค่าต่อกลุ่ม, ขาดกลุ่ม is_required (รวมกรณีกลุ่มบังคับไม่เหลือตัวเลือก active — Q6), ส่งตัวเลือกให้เมนูที่ไม่มีกลุ่ม
- ชื่อ snapshot และราคา มาจากตารางฝั่ง DB เท่านั้น; ตัวเลือกไม่มีผลต่อราคา
- รายงาน UC05 ไม่แก้: รวมตาม `menu_item_id` ⇒ ก๋วยเตี๋ยวเรือทุกชุดเป็นแถวเดียว

### 13.5 ข้อความภาษาไทย (หน้าเว็บ)
| กรณี | ข้อความ |
|---|---|
| dialog คำแนะนำ | กรุณาเลือกให้ครบทุกข้อ แล้วกด "เพิ่มลงตะกร้า" |
| dialog ยังเลือกไม่ครบ | ยังเลือกไม่ครบ กรุณาเลือกให้ครบทุกข้อ |
| dialog เลือกครบ | เลือกครบแล้ว กด "เพิ่มลงตะกร้า" ได้เลย |
| ราคา | ตัวเลือกไม่มีผลต่อราคา |
| เมนูไม่พร้อมชั่วคราว (กลุ่มบังคับไม่เหลือตัวเลือก) | ขออภัย เมนูนี้ไม่พร้อมจำหน่ายชั่วคราว กรุณาเลือกเมนูอื่น |
| โหลดตัวเลือกไม่สำเร็จ (Q7) | โหลดตัวเลือกของเมนูไม่สำเร็จ ยังไม่ได้เพิ่มลงตะกร้า กรุณาลองใหม่อีกครั้ง |
| DB ปฏิเสธตัวเลือก `UC06_BAD_OPTIONS` (Q16, ตะกร้าคงเดิม) | สั่งไม่สำเร็จ ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ กรุณาลองใหม่อีกครั้ง |
| ข้อความดิบจาก RPC (ไม่แสดงในหน้าเว็บ) | ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ |
ปุ่ม: "ยกเลิก", "เพิ่มลงตะกร้า", "ปิด"; ป้ายกลุ่ม: "<ชื่อกลุ่ม> (เลือก 1)"; ตะกร้า/ประวัติแสดง "เส้นเล็ก · น้ำ" (Q9)

### 13.6 วิธีแก้ Master (SQL ของผู้ดูแล)
- ปิดตัวเลือกชั่วคราว: `update public.menu_options set is_active = false where code = 'wun_sen';` (เปิดคืน = true)
- เพิ่มตัวเลือก: `insert into public.menu_options (option_group_id, code, name, sort_order) select id, 'sen_kuay_jab', 'เส้นก๋วยจั๊บ', 70 from public.menu_option_groups where code = 'noodle_type';`
- ผูกเมนูอื่น: `insert into public.menu_item_option_groups (menu_item_id, option_group_id, sort_order) select <menu_id>, id, sort_order from public.menu_option_groups;`
- ห้ามลบตัวเลือก/กลุ่มที่เคยถูกสั่ง (FK RESTRICT)

### 13.7 คำตัดสิน 201 (2026-12-09) ที่บันทึกไว้
Q1 แทน UNIQUE เดิมด้วย unique ที่รวม option_set_key (สร้างใหม่ก่อน ลบเดิมหลัง ใน transaction เดียว) · Q2 ชุดซ้ำรวม qty · Q3 เพดาน 99 ต่อแถว · Q4 เมนูไม่มีกลุ่ม: []/null/ไม่ส่ง ผ่าน · Q5 id ซ้ำปฏิเสธ · Q6 กลุ่มไม่มี is_active; กลุ่มบังคับไม่เหลือตัวเลือก ⇒ dialog แจ้งไม่พร้อมจำหน่ายชั่วคราว + RPC ปฏิเสธ · Q7 dialog โหลดไม่ได้ ⇒ ไม่เพิ่ม + ข้อความไทย · Q8 ไม่ลบตัวเลือก FK RESTRICT snapshot เก็บชื่อ · Q9 รูปแบบ "เส้นเล็ก · น้ำ" · Q10 ไม่มีปุ่มลบบรรทัด (นอกขอบเขต; ตะกร้าปัจจุบันไม่มีปุ่มลด qty ⇒ บันทึกเป็น Backlog/Info) · Q14 กดการ์ด/ปุ่ม "+ เลือก" ของก๋วยเตี๋ยวเรือเปิด dialog · Q15 focus อยู่ใน dialog + Esc ปิด (focus กลับการ์ดและ aria ทำแล้ว) · Q16 DB ปฏิเสธ ⇒ ตะกร้าคงเดิม + ข้อความไทย ไม่มีบิลบางส่วน · Q17 ข้อความไทยทั่วไป ไม่เผยชื่อตาราง/คอลัมน์/id รหัส UC06_* อยู่ใน DETAIL

**Baseline หลัง UC06 (2026-12-09)**: menu 12/10/1,781.25 · users/profiles 4/4 · orders/items 6/12 (option_set_key = '' ทั้งหมด) · order_item_options 0 · app_admins 2 · Master: groups 2, options 8 (active ทั้งหมด), links 2
