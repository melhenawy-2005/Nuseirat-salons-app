const clean = (v, max) => v.replace(/[\r\n]+/g, ' ').trim().slice(0, max);
export function message({ salon, service, date, time, name, phone, note }) {
  const n = clean(name, 50), p = clean(phone, 20), t = clean(note, 200);
  return [`مرحباً ${salon}،`, `أود حجز: ${service.name} يوم ${date} الساعة ${time}.`,
    n && `الاسم: ${n}`, p && `رقم التواصل: ${p}`, `السعر المعروض: ${service.priceDisplayText}.`,
    'الطلب عبر تطبيق صالونات النصيرات.', t && `ملاحظة: ${t}`, 'شكراً لكم.'].filter(Boolean).join('\n');
}
export const question = salon => `مرحباً ${salon}،\nعندي استفسار عن الخدمات والأسعار قبل الحجز.\nعبر تطبيق صالونات النصيرات.`;
export const url = (number, text) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
