// Groups similar services from different salons so their prices can be compared.
// Only the grouping is ours: service names and prices are always shown exactly as the salon wrote them.
const bride = n => /عروس|عرايس|عرائس/.test(n) && !/^أخت عروس|^مكياج/.test(n);
export const GROUPS = [
  { id: 'protein', name: 'بروتين الشعر', match: n => /بروتين/.test(n) },
  { id: 'colour', name: 'صبغة وهايلايت', match: n => /صبغ|هايلايت/.test(n) },
  { id: 'filler', name: 'فيلر', match: n => /فيلر/.test(n) },
  { id: 'styling', name: 'قص وتسريح الشعر', match: n => /سشوار|استشوار|ويفي|تسريحة|^قص|حمام زيت|معالجة الشعر/.test(n) },
  { id: 'bride', name: 'تجهيز عروس', match: bride },
  { id: 'makeup', name: 'مكياج', match: n => /مكياج/.test(n) },
  { id: 'skin', name: 'تنظيف البشرة', match: n => /بشرة|ماسك/.test(n) },
  { id: 'face', name: 'الوجه والحواجب', match: n => /وجه|حواجب|واكس|حلاوة/.test(n) },
  { id: 'nails', name: 'أظافر ومناكير وبدكير', match: n => /أظافر|مناكير|مانيكير|بديكير|بدكير|جل بوليش/.test(n) },
  { id: 'lashes', name: 'رموش', match: n => /رموش/.test(n) && !/مكياج/.test(n) },
];
const OTHER = { id: 'other', name: 'خدمات أخرى', match: n => !GROUPS.some(g => g.match(n)) };
export const ALL_GROUPS = [...GROUPS, OTHER];

// Lowest number in the price text, for ordering only. No price in shekels means null.
export const startPrice = text => /شيكل/.test(text) ? Number(text.match(/\d+/)?.[0]) || null : null;

export function compare(groupId, salons, services) {
  const group = ALL_GROUPS.find(g => g.id === groupId), byId = new Map(salons.map(s => [s.salonId, s]));
  return services.filter(x => group?.match(x.name) && byId.has(x.salonId))
    .map(service => ({ service, salon: byId.get(service.salonId), start: startPrice(service.priceDisplayText) }))
    .sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity) || a.service.serviceId.localeCompare(b.service.serviceId));
}
