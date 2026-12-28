export const SLOTS = [['9:00 ص', 9], ['10:00 ص', 10], ['11:00 ص', 11], ['12:00 ظهرًا', 12], ['1:00 م', 13], ['2:00 م', 14], ['3:00 م', 15], ['4:00 م', 16]];
export const isFuture = (day, hour, now = new Date()) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour) > now;
export const days = (now = new Date()) => Array.from({ length: 30 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
export const isValid = (day, slot, now = new Date()) => !!day && !!slot && days(now).some(d => +d === +day) && isFuture(day, slot[1], now);
export const label = d => d.toLocaleDateString('ar-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
