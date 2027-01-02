import { countText, totalText } from './basket.js';
const clean = (v, max) => v.replace(/[\r\n]+/g, ' ').trim().slice(0, max);
export function message({ salon, services, date, time, name, phone, note, ref }) {
  const n = clean(name, 50), p = clean(phone, 20), t = clean(note, 200);
  const one = services.length === 1 && services[0];
  return [`مرحباً ${salon}،`,
    ...(one ? [`أود حجز: ${one.name} يوم ${date} الساعة ${time}.`]
      : [`أود حجز ${countText(services.length)} بنفس الزيارة يوم ${date}، والبداية الساعة ${time}:`, ...services.map((x, i) => `${i + 1}. ${x.name} (${x.priceDisplayText})`), `المجموع التقريبي حسب التطبيق: ${totalText(services)}.`]),
    n && `الاسم: ${n}`, p && `رقم التواصل: ${p}`, one && `السعر المعروض: ${one.priceDisplayText}.`,
    'الطلب عبر تطبيق صالونات النصيرات.', ref && `رقم الطلب: ${ref}`, t && `ملاحظة: ${t}`, 'شكراً لكم.'].filter(Boolean).join('\n');
}
// No 0/O or 1/I/L, so the salon can read the reference back without mistakes
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const reference = () => 'NS-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), n => LETTERS[n % LETTERS.length]).join('');
export const question = salon => `مرحباً ${salon}،\nعندي استفسار عن الخدمات والأسعار قبل الحجز.\nعبر تطبيق صالونات النصيرات.`;
export const url = (number, text) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
