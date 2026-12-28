import { readFileSync } from 'node:fs';
const cells = l => l.split('|').slice(1, -1).map(c => c.trim().replace(/^`|`$/g, ''));
export function parse() {
  const salons = [], services = [];
  let current, n;
  for (const line of readFileSync(new URL('../salon-seed-data.md', import.meta.url), 'utf8').split('\n')) {
    const head = line.match(/^### .*\(`(salon-\d\d)`\)/);
    if (head) { current = head[1]; n = 0; continue; }
    if (line.startsWith('## ')) current = null;
    const c = cells(line);
    if (/^\d+$/.test(c[0]) && /^salon-/.test(c[1])) {
      const [, salonId, name, address, , , active, priceUpdatedAt] = c;
      salons.push({ salonId, name, area: 'النصيرات', address, whatsapp: null, whatsappVerified: false, pricesConfirmed: false, active: active === 'true', priceUpdatedAt });
    } else if (current && c.length === 3 && c[0] !== 'الخدمة (`name`)' && !c[0].startsWith(':') && !c[0].startsWith('الخدمة')) {
      const serviceId = `${current}-srv-${String(++n).padStart(2, '0')}`;
      services.push({ serviceId, salonId: current, name: c[0], category: null, priceMin: null, priceMax: null, priceDisplayText: c[1], priceNote: c[2] || null, durationMin: null });
    }
  }
  if (salons.length !== 10 || services.length !== 80) throw new Error(`Expected 10/80, got ${salons.length}/${services.length}`);
  return { salons, services };
}
