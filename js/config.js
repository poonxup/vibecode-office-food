// ค่าคอนฟิกสาธารณะ (publishable key อ่านได้เฉพาะข้อมูลที่ RLS อนุญาต ปลอดภัยที่จะอยู่ฝั่งเบราว์เซอร์)
export const APP_NAME = "Office Food Ordering";
export const APP_VERSION = "1.1.1";          // เปลี่ยนทุกครั้งที่ Deploy
export const APP_STORY = "UC02";
export const SUPABASE_URL = "https://yhcjsgbffgabsmsybnle.supabase.co";
export const SUPABASE_KEY = "sb_publishable_lEGRtI6NGfCNwm1V96lWDw_omtbL7h3";
export const AUTH_REDIRECT_URL = "https://vibecode-office-food.vercel.app";

// ผู้ให้บริการล็อกอิน — เจ้าของเปิด Google provider ใน Supabase แล้ว
// ปุ่ม Google ใช้ OAuth 2.0 + PKCE โดย redirectTo คงที่ที่ AUTH_REDIRECT_URL
// Email+Password ยังใช้ได้กับบัญชีที่ผู้ดูแลสร้างให้ (signup ยังปิดตาม ACT-05)
export const AUTH_PROVIDERS = { google: true, password: true };
