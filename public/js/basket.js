// Several services from one salon, booked as one visit
import { startPrice } from './groups.js';
export const countText = n => n === 1 ? 'خدمة واحدة' : n === 2 ? 'خدمتين' : `${n} ${n > 10 ? 'خدمة' : 'خدمات'}`;
// Salon prices are shown exactly as written. The total is our own estimate from the starting prices:
// it is a plain sum only when every price is one fixed number, otherwise it says "starts from".
const isFixed = text => /^\d+ شيكل( \(بدل \d+\))?$/.test(text.trim());
export function totalText(services) {
  const texts = services.map(x => x.priceDisplayText);
  if (texts.length < 2) return texts[0] || '';
  const known = texts.map(startPrice).filter(Boolean), missing = texts.length - known.length;
  if (!known.length) return 'السعر بيحدده الصالون';
  const sum = `${known.reduce((a, b) => a + b, 0)} شيكل`;
  return (texts.every(isFixed) ? sum : `يبدأ من ${sum}`) + (missing ? `، و${countText(missing)} سعرها من الصالون` : '');
}
