// v1.4.0: รูปภาพเมนู — จับคู่ฝั่ง client ตาม menu_items.id (ไม่แก้ข้อมูลในฐานข้อมูล และไม่ใช้ menu_items.image_url ซึ่งเป็น placeholder ภายนอก)
// ไฟล์รูปทั้งหมดเก็บใน repo และ serve จากเว็บเราเอง (/images/menu/*.webp, same-origin ตาม CSP img-src 'self')
// แหล่งที่มา/ไลเซนส์ของแต่ละรูป: Design/Menu_Images_Sources.md
const MENU_IMAGE_DIR = "images/menu/";

export const MENU_IMAGES = Object.freeze({
  1: "kaprao-pork-fried-egg.webp",             // ข้าวกะเพราหมูสับไข่ดาว
  2: "shrimp-fried-rice.webp",                 // ข้าวผัดกุ้ง
  3: "pad-thai-shrimp.webp",                   // ผัดไทยกุ้งสด
  4: "boat-noodles.webp",                      // ก๋วยเตี๋ยวเรือ
  5: "som-tam-thai.webp",                      // ส้มตำไทย
  6: "hat-yai-fried-chicken-sticky-rice.webp", // ไก่ทอดหาดใหญ่ (3 ชิ้น) & ข้าวเหนียว
  7: "khao-man-gai-mixed.webp",                 // ข้าวมันไก่ต้ม-ทอด ผสม พิเศษ เพิ่มเลือด เพิ่มตับ ไม่ใส่ผักชี
  8: "drinking-water.webp",                    // น้ำเปล่า
  9: "thai-iced-tea.webp",                     // ชาไทยเย็น
  10: "suki-party-set.webp",                   // ชุดสุกี้รวมมิตร (Party Set)
  11: "tom-yum-goong-creamy.webp",              // ต้มยำกุ้งน้ำข้น (หมดชั่วคราว)
  12: "green-curry-chicken.webp",               // แกงเขียวหวานไก่ (หมดชั่วคราว)
});

export function menuImageSrc(id) {
  const file = MENU_IMAGES[String(id)];
  return file ? MENU_IMAGE_DIR + file : null;
}

// กล่อง placeholder 🍱 แบบเดียวกับเดิม (ใช้เมื่อไม่มีรูปใน mapping หรือรูปโหลดไม่ได้)
export function createMenuPlaceholder() {
  const ph = document.createElement("div");
  ph.className = "img-ph";
  ph.setAttribute("aria-hidden", "true");
  ph.textContent = "🍱";
  return ph;
}

// สร้าง <img> ด้วย DOM API (ไม่ใช้ innerHTML) — alt = ชื่อเมนู, กำหนด width/height กัน layout shift
export function createMenuImage(item) {
  const src = menuImageSrc(item && item.id);
  if (!src) return createMenuPlaceholder();
  const img = document.createElement("img");
  img.className = "menu-img";
  img.setAttribute("src", src);
  img.setAttribute("alt", String(item.name ?? ""));
  img.setAttribute("width", "640");
  img.setAttribute("height", "480");
  img.setAttribute("loading", "lazy");
  img.setAttribute("decoding", "async");
  return img;
}
