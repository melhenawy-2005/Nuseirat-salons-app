const clean = (v, max) => v.replace(/[\r\n]+/g, ' ').trim().slice(0, max);
export function message({ salon, service, date, time, name, phone, note, ref }) {
  const n = clean(name, 50), p = clean(phone, 20), t = clean(note, 200);
  return [`مرحباً ${salon}،`, `أود حجز: ${service.name} يوم ${date} الساعة ${time}.`,
    n && `الاسم: ${n}`, p && `رقم التواصل: ${p}`, `السعر المعروض: ${service.priceDisplayText}.`,
    'الطلب عبر تطبيق صالونات النصيرات.', ref && `رقم الطلب: ${ref}`, t && `ملاحظة: ${t}`, 'شكراً لكم.'].filter(Boolean).join('\n');
}
// No 0/O or 1/I/L, so the salon can read the reference back without mistakes
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const reference = () => 'NS-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), n => LETTERS[n % LETTERS.length]).join('');
export const question = salon => `مرحباً ${salon}،\nعندي استفسار عن الخدمات والأسعار قبل الحجز.\nعبر تطبيق صالونات النصيرات.`;
export const url = (number, text) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
