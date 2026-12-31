import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../scripts/seed-parse.mjs';
import { ALL_GROUPS, compare, startPrice } from '../public/js/groups.js';
import { slotsOf, days, hasSlot, isValid } from '../public/js/calendar.js';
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

const base = { salon: 'wow center', service: { name: 'عروس فرح', priceDisplayText: '600 شيكل' }, date: 'السبت', time: '10:00 ص' };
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
