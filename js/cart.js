// cart.js — logic ล้วน (ไม่ยุ่ง DOM) ทดสอบได้ด้วย Node
// รายการที่เลือกเก็บใน state ของเบราว์เซอร์เท่านั้น (US-101: ไม่บันทึก DB)
// state รูปแบบ: { lines: [ { id, name, price, qty, options? } ] }  1 (เมนู + ชุดตัวเลือก) = 1 บรรทัด (UC06)

export function createCart() {
  return { lines: [] };
}

// AC2/AC3: กดครั้งแรกได้ qty 1, กดซ้ำเพิ่มบรรทัดเดิมทีละ 1 (ไม่สร้างบรรทัดซ้ำ)
// UC06: options (ไม่บังคับ) = [{ group_id, group_name, option_id, option_name }] เรียงตามลำดับกลุ่ม
//   บรรทัดแยกตาม (เมนู + ชุดตัวเลือก) — ชุดเดียวกันรวมจำนวนในบรรทัดเดิม (AC6)
//   เมนูที่ไม่มีตัวเลือก: รูปแบบบรรทัดเหมือนเดิม { id, name, price, qty }
export function lineKey(line) {
  const ids = (line.options || []).map((o) => Number(o.option_id)).sort((a, b) => a - b);
  return ids.length ? `${line.id}|${ids.join(",")}` : String(line.id);
}

export function optionsLabel(options) {
  return (options || []).map((o) => String(o.option_name)).join(" · ");
}

export function addItem(cart, item, options) {
  const opts = Array.isArray(options) && options.length
    ? options.map((o) => ({
        group_id: Number(o.group_id),
        group_name: String(o.group_name),
        option_id: Number(o.option_id),
        option_name: String(o.option_name),
      }))
    : null;
  const candidate = opts
    ? { id: item.id, name: item.name, price: Number(item.price), qty: 1, options: opts }
    : { id: item.id, name: item.name, price: Number(item.price), qty: 1 };
  const key = lineKey(candidate);
  const existing = cart.lines.find((l) => lineKey(l) === key);
  if (existing) {
    return {
      lines: cart.lines.map((l) => (lineKey(l) === key ? { ...l, qty: l.qty + 1 } : l)),
    };
  }
  return { lines: [...cart.lines, candidate] };
}

// AC5: ราคารวมบรรทัด = price x qty (คำนวณเป็นสตางค์เพื่อตัดปัญหาทศนิยม)
export function lineTotal(line) {
  return Math.round(Number(line.price) * 100) * line.qty / 100;
}

export function totals(cart) {
  const qty = cart.lines.reduce((s, l) => s + l.qty, 0);
  const satang = cart.lines.reduce((s, l) => s + Math.round(Number(l.price) * 100) * l.qty, 0);
  return { qty, amount: satang / 100 };
}

export function formatBaht(n) {
  // BA-C1 (req v1.1): ทศนิยม 2 ตำแหน่งเสมอ + คอมมาคั่นหลักพัน เช่น 45.50 บาท, 1,250.00 บาท
  return Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " บาท";
}

// UC07: ลบทั้งบรรทัดด้วย key ที่เสถียร (menu_item_id + ชุด option_id เรียง) ไม่ใช้ลำดับใน DOM หรือข้อความที่แสดง
export function removeLine(cart, key) {
  return { lines: cart.lines.filter((l) => lineKey(l) !== String(key)) };
}
