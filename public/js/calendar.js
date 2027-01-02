// Suggested hours when a salon has not given us its own: 9:00 to 16:00 every day.
// Optional salon fields: openHour, lastHour (0-23) and closedDays (0 = Sunday ... 5 = Friday, 6 = Saturday)
const text = h => `${h % 12 || 12}:00 ${h < 12 ? 'ص' : h === 12 ? 'ظهرًا' : 'م'}`;
const hour = (v, fallback) => Number.isInteger(v) && v >= 0 && v <= 23 ? v : fallback;
export function slotsOf({ openHour, lastHour } = {}) {
  const from = hour(openHour, 9), to = hour(lastHour, 16);
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => [text(from + i), from + i]);
}
export const isOpen = (day, { closedDays } = {}) => !(Array.isArray(closedDays) && closedDays.includes(day.getDay()));
export const isFuture = (day, hour, now = new Date()) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour) > now;
export const days = (now = new Date()) => Array.from({ length: 30 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
export const hasSlot = (day, salon, now = new Date()) => isOpen(day, salon) && slotsOf(salon).some(x => isFuture(day, x[1], now));
export const isValid = (day, slot, salon, now = new Date()) => !!day && !!slot && isOpen(day, salon) && slotsOf(salon).some(x => x[1] === slot[1]) && days(now).some(d => +d === +day) && isFuture(day, slot[1], now);
export const label = d => d.toLocaleDateString('ar-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
const part = (d, o) => d.toLocaleDateString('ar-u-nu-latn', o);
export const parts = d => ({ weekday: part(d, { weekday: 'long' }), date: String(d.getDate()), month: part(d, { month: 'long' }) });
