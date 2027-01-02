import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../scripts/seed-parse.mjs';
import { ALL_GROUPS, compare, startPrice } from '../public/js/groups.js';
import { slotsOf, days, hasSlot, isValid } from '../public/js/calendar.js';
import { countText, totalText } from '../public/js/basket.js';
import { message, reference, url } from '../public/js/whatsapp.js';

const { salons, services } = parse();

test('every service appears in at least one comparison group', () => {
  const seen = new Set(ALL_GROUPS.flatMap(g => compare(g.id, salons, services).map(x => x.service.serviceId)));
  assert.equal(seen.size, 80);
});
test('comparison is sorted by starting price, services without a price come last', () => {
  const list = compare('protein', salons, services);
  assert.equal(new Set(list.map(x => x.salon.salonId)).size, 8);
  assert.deepEqual(list.map(x => x.start), [200, 200, 250, 400, 500, 500, null, null]);
});
test('a salon missing from the active list is left out of the comparison', () => {
  assert.ok(compare('protein', salons.slice(1), services).every(x => x.salon.salonId !== 'salon-01'));
});
test('a discount is not a price', () => assert.equal(startPrice('خصم 20% مع شامبو هدية'), null));

test('default hours are 9 to 16', () => {
  assert.deepEqual(slotsOf({}).map(x => x[0]), ['9:00 ص', '10:00 ص', '11:00 ص', '12:00 ظهرًا', '1:00 م', '2:00 م', '3:00 م', '4:00 م']);
});
test('salon hours and closed days are respected', () => {
  const salon = { openHour: 11, lastHour: 18, closedDays: [5] }, now = new Date(2026, 11, 31, 12, 30);
  const [today, friday, saturday] = days(now);
  assert.equal(slotsOf(salon).length, 8);
  assert.equal(hasSlot(friday, salon, now), false);
  assert.equal(isValid(friday, ['', 12], salon, now), false);
  assert.equal(isValid(saturday, ['', 12], salon, now), true);
  assert.equal(isValid(saturday, ['', 9], salon, now), false);
  assert.equal(isValid(today, ['', 12], salon, now), false);
  assert.equal(isValid(today, ['', 13], salon, now), true);
});

const base = { salon: 'wow center', services: [{ name: 'عروس فرح', priceDisplayText: '600 شيكل' }], date: 'السبت', time: '10:00 ص' };
test('empty optional fields leave no lines', () => {
  const text = message({ ...base, name: ' ', phone: '', note: '', ref: 'NS-ABCDE' });
  assert.doesNotMatch(text, /الاسم|رقم التواصل|ملاحظة|\n\n/);
  assert.match(text, /السعر المعروض: 600 شيكل\.\n.*\nرقم الطلب: NS-ABCDE/);
});
test('optional fields are trimmed to one line', () => {
  assert.match(message({ ...base, name: ' سارة\nأحمد ', phone: '0591', note: 'x', ref: '' }), /\nالاسم: سارة أحمد\nرقم التواصل: 0591\n/);
});
test('reference is easy to read back', () => assert.match(reference(), /^NS-[2-9A-HJKMNP-Z]{5}$/));
test('whatsapp link keeps digits only', () => assert.equal(url('+970 59-1', 'أ'), 'https://wa.me/970591?text=%D8%A3'));

const priced = (...prices) => prices.map((priceDisplayText, i) => ({ name: `خدمة ${i + 1}`, priceDisplayText }));
test('several services go out as one numbered message with exact prices', () => {
  const text = message({ ...base, services: priced('150 شيكل', 'تبدأ من 100 شيكل'), ref: 'NS-ABCDE', name: '', phone: '', note: '' });
  assert.match(text, /أود حجز خدمتين بنفس الزيارة يوم السبت، والبداية الساعة 10:00 ص:\n1\. خدمة 1 \(150 شيكل\)\n2\. خدمة 2 \(تبدأ من 100 شيكل\)\nالمجموع التقريبي حسب التطبيق: يبدأ من 250 شيكل\./);
  assert.doesNotMatch(text, /السعر المعروض/);
});
test('total never hides an open or missing price', () => {
  assert.equal(totalText(priced('150 شيكل', '30 شيكل')), '180 شيكل');
  assert.equal(totalText(priced('130 شيكل (بدل 200)', '40 شيكل')), '170 شيكل');
  assert.equal(totalText(priced('250–300 شيكل', '30 شيكل')), 'يبدأ من 280 شيكل');
  assert.equal(totalText(priced('400 شيكل فما فوق', '10 شيكل')), 'يبدأ من 410 شيكل');
  assert.equal(totalText(priced('100 شيكل', 'حسب الشعر')), 'يبدأ من 100 شيكل، وخدمة واحدة سعرها من الصالون');
  assert.equal(totalText(priced('حسب الشعر', 'خصم 20% مع شامبو هدية')), 'السعر بيحدده الصالون');
});
test('a single service keeps the exact price text', () => assert.equal(totalText(priced('250–300 شيكل')), '250–300 شيكل'));
test('service count follows Arabic number forms', () => assert.deepEqual([1, 2, 3, 10, 11].map(countText), ['خدمة واحدة', 'خدمتين', '3 خدمات', '10 خدمات', '11 خدمة']));
