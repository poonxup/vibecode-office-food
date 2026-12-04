# แหล่งที่มาของรูปภาพเมนู (v1.4.0 — Menu images)

จัดทำโดย 202 Vibe Code Agent · 2026-12-04 (เวลาไทย) · ตามงานจากเจ้าของที่ 201 BA ส่งต่อ

- รูปทุกไฟล์เก็บใน repo ที่ `images/menu/` และ serve จากเว็บเราเอง (`/images/menu/<slug>.webp`) → same-origin ตาม CSP `img-src 'self'` (ไม่ได้แก้/ผ่อน CSP)
- จับคู่รูปกับการ์ดเมนูฝั่ง client ตาม `menu_items.id` ใน `js/menu-images.js` — **ไม่ได้แก้ข้อมูลเมนูในฐานข้อมูล** (คอลัมน์ `image_url` ใน DB ยังเป็นค่า placeholder เดิมจาก placehold.co และไม่ได้ถูกใช้แสดงผลแล้ว)
- ทุกไฟล์เป็น WebP ขนาด 640×480 (อัตราส่วน 4:3 ตรงกับกรอบรูปในการ์ด) ไฟล์ละไม่เกิน 60 KB
- `alt` ของรูป = ชื่อเมนู (จาก DB)
- เมนู id 11 และ 12 (หมดชั่วคราว) ไม่แสดงบนหน้าเว็บตามเดิม แต่เตรียมรูปไว้ใน mapping แล้ว

| id | ชื่อเมนู | ไฟล์ | แหล่งที่มา | ผู้ถ่าย/ผู้สร้าง | ไลเซนส์ | การปรับแต่ง |
|---|---|---|---|---|---|---|
| 1 | ข้าวกะเพราหมูสับไข่ดาว | `images/menu/kaprao-pork-fried-egg.webp` | [Wikimedia Commons: Kraphao mu khai dao.jpg](https://commons.wikimedia.org/wiki/File:Kraphao_mu_khai_dao.jpg) | Takeaway | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | ครอปกลางเป็น 4:3, ย่อเป็น 640×480, แปลงเป็น WebP |
| 2 | ข้าวผัดกุ้ง | `images/menu/shrimp-fried-rice.webp` | [Wikimedia Commons: Bowl of homemade shrimp fried rice - Forsythe 0.jpg](https://commons.wikimedia.org/wiki/File:Bowl_of_homemade_shrimp_fried_rice_-_Forsythe_0.jpg) | Forssa01 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | ครอปกลางเป็น 4:3, ย่อเป็น 640×480, แปลงเป็น WebP |
| 3 | ผัดไทยกุ้งสด | `images/menu/pad-thai-shrimp.webp` | [Wikimedia Commons: DFC 2078 A plate of shrimp pad Thai garnished with lime bean sprouts scallions and crushed peanuts.jpg](https://commons.wikimedia.org/wiki/File:DFC_2078_A_plate_of_shrimp_pad_Thai_garnished_with_lime_bean_sprouts_scallions_and_crushed_peanuts.jpg) | PattayaPatrol (จาก Flickr) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | ครอปกลางเป็น 4:3, ย่อเป็น 640×480, แปลงเป็น WebP |
| 4 | ก๋วยเตี๋ยวเรือ | `images/menu/boat-noodles.webp` | [Wikimedia Commons: Boat Noodles with sliced beef round steak, beef ball, braised shank and tendon.jpg](https://commons.wikimedia.org/wiki/File:Boat_Noodles_with_sliced_beef_round_steak,_beef_ball,_braised_shank_and_tendon.jpg) | Zheng Zhou | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | ครอปกลางเป็น 4:3, ย่อเป็น 640×480, แปลงเป็น WebP (ลดคุณภาพบีบอัดให้ ≤60 KB) |
| 5 | ส้มตำไทย | `images/menu/som-tam-thai.webp` | [Wikimedia Commons: Som tam thai.JPG](https://commons.wikimedia.org/wiki/File:Som_tam_thai.JPG) | Takeaway | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | ครอปกลางเป็น 4:3, ย่อเป็น 640×480, แปลงเป็น WebP |
| 6 | ไก่ทอดหาดใหญ่ (3 ชิ้น) & ข้าวเหนียว | `images/menu/hat-yai-fried-chicken-sticky-rice.webp` | AI-generated for this project (สร้างด้วยเครื่องมือสร้างภาพของ 202 สำหรับโครงการนี้) | AI-generated for this project | ใช้ในโครงการนี้ได้ (ภาพที่สร้างขึ้นเอง) | ย่อเป็น 640×480 (ต้นฉบับ 1152×864 เป็น 4:3 อยู่แล้ว), แปลงเป็น WebP |
| 7 | ข้าวมันไก่ต้ม-ทอด ผสม พิเศษ เพิ่มเลือด เพิ่มตับ ไม่ใส่ผักชี (ชื่อยาวมากเพื่อทดสอบการตัดบรรทัด) | `images/menu/khao-man-gai-mixed.webp` | AI-generated for this project | AI-generated for this project | ใช้ในโครงการนี้ได้ (ภาพที่สร้างขึ้นเอง) | ย่อเป็น 640×480 (ต้นฉบับ 1152×864 เป็น 4:3 อยู่แล้ว), แปลงเป็น WebP (ลดคุณภาพบีบอัดให้ ≤60 KB) |
| 8 | น้ำเปล่า | `images/menu/drinking-water.webp` | [Wikimedia Commons: Plastic Water Bottle.jpg](https://commons.wikimedia.org/wiki/File:Plastic_Water_Bottle.jpg) | Kykywinks | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | ต้นฉบับเป็นแนวตั้ง: วางภาพเต็มไว้กลางกรอบ 4:3 และเติมด้านข้างด้วยภาพเดียวกันแบบขยาย+เบลอ (ขอบฟุ้ง), ย่อเป็น 640×480, แปลงเป็น WebP |
| 9 | ชาไทยเย็น | `images/menu/thai-iced-tea.webp` | [Wikimedia Commons: Cha yen.JPG](https://commons.wikimedia.org/wiki/File:Cha_yen.JPG) | Takeaway | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | ครอปกลางเป็น 4:3, ย่อเป็น 640×480, แปลงเป็น WebP |
| 10 | ชุดสุกี้รวมมิตร (Party Set) | `images/menu/suki-party-set.webp` | [Wikimedia Commons: Thai suki, Thai hot pot ingredients, Bangkok, Thailand.jpg](https://commons.wikimedia.org/wiki/File:Thai_suki,_Thai_hot_pot_ingredients,_Bangkok,_Thailand.jpg) | Vyacheslav Argenberg | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | ครอปเป็น 4:3 (เลื่อนไปทางขวาเล็กน้อยให้เห็นจานวัตถุดิบรวมมิตร), ย่อเป็น 640×480, แปลงเป็น WebP |
| 11 | ต้มยำกุ้งน้ำข้น (หมดชั่วคราว) | `images/menu/tom-yum-goong-creamy.webp` | [Wikimedia Commons: Tom yam kung 1.jpg](https://commons.wikimedia.org/wiki/File:Tom_yam_kung_1.jpg) | Vee Satayamas ([Flickr](https://www.flickr.com/photos/vscript/49310053298/)) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | ครอปกลางเป็น 4:3, ย่อเป็น 640×480, แปลงเป็น WebP |
| 12 | แกงเขียวหวานไก่ (หมดชั่วคราว) | `images/menu/green-curry-chicken.webp` | [Wikimedia Commons: Thai green chicken curry and roti.jpg](https://commons.wikimedia.org/wiki/File:Thai_green_chicken_curry_and_roti.jpg) | Takeaway | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | ครอปกลางเป็น 4:3, ย่อเป็น 640×480, แปลงเป็น WebP |

## หมายเหตุ
- ไลเซนส์ตรวจจาก Commons API (`imageinfo` → `extmetadata`: LicenseShortName, Artist, LicenseUrl) เมื่อ 2026-12-04
- ภาพจาก Wikimedia Commons ทุกรูปเป็น CC BY / CC BY-SA ซึ่งอนุญาตให้ใช้ ดัดแปลง และเผยแพร่ได้เมื่อให้เครดิต — ตารางนี้คือการให้เครดิต
- เหตุผลที่สร้างภาพเอง 2 รายการ: ไม่พบภาพใน Commons ที่มีไลเซนส์ใช้ได้และตรงกับชื่อเมนูจริง — id 6 ต้องมีทั้งไก่ทอดหาดใหญ่โรยหอมเจียวและข้าวเหนียว, id 7 ต้องมีทั้งไก่ต้มและไก่ทอด เลือด และตับ และไม่มีผักชี (ภาพข้าวมันไก่ใน Commons มีแต่ไก่ต้ม และบางภาพมีผักชีในน้ำซุป)
- ไม่มีรูปซ้ำกัน (ตรวจด้วย MD5 ของไฟล์ทั้ง 12 ไฟล์ไม่ซ้ำ) และ 202 ตรวจดูภาพทีละรูปด้วยตาแล้วว่าตรงกับชื่อเมนู
