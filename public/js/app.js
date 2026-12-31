import { getSalons, getServices, getAllServices, testNumber, statsOn, track } from './firebase-service.js';
import { slotsOf, days, hasSlot, isFuture, isValid, label } from './calendar.js';
import { ALL_GROUPS, compare } from './groups.js';
import { message, question, reference, url } from './whatsapp.js';

const root = document.querySelector('.app-shell');
const PENDING = 'الأسعار المعروضة بانتظار تأكيد الصالون، يُرجى التأكد من السعر النهائي قبل الحجز.';
const CLOSED = 'الحجز غير متاح حالياً';
let timer, token = 0;

// Development uses the team number for every salon; production needs an owner-verified number
const numberOf = s => testNumber || (s.whatsappVerified === true && String(s.whatsapp || '').replace(/\D/g, '')) || '';
const openWhatsApp = (number, text) => window.open(url(number, text), '_blank', 'noopener');

const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter(Boolean));
  return n;
};
const p = (text, cls = '') => el('p', { textContent: text, className: cls });
const button = (text, onclick, cls = 'card') => el('button', { type: 'button', textContent: text, onclick, className: cls });
const badge = s => p(s.pricesConfirmed ? `الأسعار معتمدة – آخر تحديث: ${s.priceUpdatedAt}` : 'الأسعار بانتظار تأكيد الصالون', s.pricesConfirmed ? 'badge ok' : 'badge');
const bookable = s => p(numberOf(s) ? 'الحجز متاح عبر واتساب' : CLOSED, numberOf(s) ? 'badge ok' : 'badge off');
const show = (title, ...kids) => {
  root.replaceChildren(...[history.state && button('→ رجوع', () => history.back(), 'back'), el('h1', { textContent: title }), ...kids].filter(Boolean));
  // The tall header is for the home screen only
  if (history.state) root.querySelector('h1').className = 'small';
  scrollTo(0, 0);
};
// depth = how many steps we are away from the home screen
const go = state => { history.pushState({ ...state, depth: (history.state?.depth || 0) + 1 }, ''); render(); };
const goHome = () => history.state ? history.go(-(history.state.depth || 1)) : render();

async function load(title, fetcher, draw) {
  const mine = ++token;
  show(title, p('جارٍ التحميل…'));
  try {
    const data = await fetcher();
    if (mine === token) draw(data);
  } catch {
    if (mine === token) show(title, p('تعذر الاتصال — تحققي من الشبكة وأعيدي المحاولة.'), button('إعادة المحاولة', render, 'cta'));
  }
}

function render() {
  clearInterval(timer);
  document.onvisibilitychange = null;
  token++;
  const s = history.state;
  if (!s) return load('صالونات النصيرات', getSalons, list => (track('home_open'), show('صالونات النصيرات',
    p('اختاري الصالون لعرض الأسعار والحجز'),
    button('قارني الأسعار حسب الخدمة', () => go({ view: 'compare' }), 'ask'),
    ...[...list].sort((a, b) => !!numberOf(b) - !!numberOf(a)).map(salon => el('button', { type: 'button', className: 'card', onclick: () => go({ view: 'salon', salon: plain(salon) }) },
      el('strong', { textContent: salon.name + ' ‹' }), p(salon.address, 'muted'), bookable(salon), badge(salon))),
    !list.length && p('لا توجد صالونات متاحة حالياً.'),
    statsOn && p('بنعدّ خطوات الاستخدام عبر Google Analytics (مثل فتح صالون أو اختيار خدمة) لتحسين التطبيق، بدون اسمك أو رقمك.', 'muted'))));
  if (s.view === 'salon') return load(s.salon.name, () => getServices(s.salon.salonId), list => (track('salon_open', { salon_id: s.salon.salonId }), show(s.salon.name,
    p(s.salon.address, 'muted'), badge(s.salon), !s.salon.pricesConfirmed && p(PENDING, 'warn'),
    numberOf(s.salon) ? button('اسألي الصالون قبل الحجز', () => { track('ask_salon', { salon_id: s.salon.salonId }); openWhatsApp(numberOf(s.salon), question(s.salon.name)); }, 'ask')
      : p(`${CLOSED} لهذا الصالون. بتقدري تشوفي الأسعار فقط.`, 'warn'),
    el('h2', { textContent: 'قائمة الأسعار' }),
    ...list.map(x => row(numberOf(s.salon) && (() => go({ view: 'book', salon: s.salon, service: plain(x) })),
      el('span', {}, x.name, reason(x)), el('strong', { textContent: x.priceDisplayText }))),
    el('h2', { textContent: 'التقييمات' }), p('لا توجد تقييمات بعد.', 'muted'))));
  if (s.view === 'compare') return comparison(s);
  if (s.view === 'book') return booking(s);
  handoff(s);
}
function comparison({ group }) {
  const title = ALL_GROUPS.find(g => g.id === group)?.name || 'قارني الأسعار';
  return load(title, () => Promise.all([getSalons(), getAllServices()]), ([salons, services]) => {
    if (!group) return show(title, p('اختاري الخدمة اللي بدك ياها'), el('div', { className: 'groups' },
      ...ALL_GROUPS.map(g => [g, new Set(compare(g.id, salons, services).map(x => x.salon.salonId)).size]).filter(([, n]) => n)
        .map(([g, n]) => el('button', { type: 'button', className: 'chip', onclick: () => go({ view: 'compare', group: g.id }) },
          el('strong', { textContent: g.name }), p(n === 1 ? 'صالون واحد' : n === 2 ? 'صالونين' : `${n} ${n > 10 ? 'صالون' : 'صالونات'}`, 'muted')))));
    track('compare_open', { group_id: group });
    show(title, p('مرتبة من الأقل سعراً حسب بداية السعر', 'muted'), p('الخدمات مش متطابقة دايماً بين الصالونات. اقرئي اسم الخدمة قبل ما تقارني.', 'warn'),
      ...compare(group, salons, services).map(({ service, salon }) => row(
        () => go(numberOf(salon) ? { view: 'book', salon: plain(salon), service: plain(service) } : { view: 'salon', salon: plain(salon) }),
        el('span', {}, el('b', { textContent: salon.name }), p(service.name, 'muted'), reason(service), badge(salon), bookable(salon)),
        el('strong', { textContent: service.priceDisplayText }))));
  });
}
// A row without an action is plain text, so nothing looks tappable when booking is unavailable
const row = (onclick, ...kids) => onclick ? el('button', { type: 'button', className: 'card row', onclick }, ...kids) : el('div', { className: 'card row' }, ...kids);
// priceReason is optional and filled only with what the salon told us, e.g. why the price varies
const reason = x => x.priceReason && p(x.priceReason, 'muted');
// Firestore timestamps cannot be stored in history.state
const plain = ({ createdAt, updatedAt, ...rest }) => rest;

function booking({ salon, service }) {
  let day, slot;
  const ref = reference(), ids = { salon_id: salon.salonId, service_id: service.serviceId };
  track('service_select', ids);
  const number = numberOf(salon);
  const dayBox = el('div', { className: 'days' }), slotBox = el('div', { className: 'slots' });
  const summary = p('', 'card'), warning = p('', 'warn');
  const field = (text, max, tag = 'input') => el(tag, { placeholder: text, maxLength: max, ariaLabel: text });
  const name = field('الاسم (اختياري)', 50), phone = field('رقم التواصل (اختياري)', 20), note = field('ملاحظة (اختياري)', 200, 'textarea');
  const cta = button('تأكيد وإرسال طلب الحجز', send, 'cta');
  const slots = slotsOf(salon);
  const chip = (text, on, off, pick) => Object.assign(button(text, pick, on ? 'chip on' : 'chip'), { disabled: off, ariaPressed: String(on) });
  // Redraw the chips without losing keyboard focus
  const redraw = (box, chips) => {
    const i = [...box.children].indexOf(document.activeElement);
    box.replaceChildren(...chips);
    box.children[i]?.focus({ preventScroll: true });
  };

  function refresh() {
    const now = new Date(), list = days(now);
    if (slot && day && !isFuture(day, slot[1], now)) slot = null;
    if (day && (day < list[0] || !hasSlot(day, salon, now))) day = slot = null;
    redraw(dayBox, list.map(d => chip(label(d), +d === +day, !hasSlot(d, salon, now), () => { day = d; refresh(); })));
    redraw(slotBox, slots.map(x => chip(x[0], x === slot, !!day && !isFuture(day, x[1], now), () => { slot = x; refresh(); })));
    summary.textContent = [salon.name, service.name, day && label(day), slot?.[0], service.priceDisplayText].filter(Boolean).join(' · ');
    cta.disabled = !number || !isValid(day, slot, salon, now);
  }
  function send() {
    if (!isValid(day, slot, salon)) { refresh(); warning.textContent = 'الموعد المختار لم يعد متاحاً، اختاري وقتاً آخر.'; return; }
    const text = message({ salon: salon.name, service, date: label(day), time: slot[0], name: name.value, phone: phone.value, note: note.value, ref });
    openWhatsApp(number, text);
    track('booking_send', ids);
    // The message holds personal data: keep it in memory only, never in history.state
    token++; clearInterval(timer); document.onvisibilitychange = null;
    handoff({ text, number, ref });
  }
  show('تأكيد طلب الحجز',
    !salon.pricesConfirmed && p(PENDING, 'warn'),
    testNumber && p('وضع التطوير: الرسالة ستُرسل إلى رقم الفريق وليس الصالون', 'warn'),
    el('h2', { textContent: 'اختاري اليوم' }), dayBox,
    el('h2', { textContent: 'اختاري الوقت' }), p('الأوقات مقترحة فقط وليست مواعيد مؤكدة.', 'muted'), slotBox,
    name, phone, note, p('بياناتك تُضاف إلى نص رسالة واتساب، ولا يخزنها التطبيق.', 'muted'),
    el('h2', { textContent: 'ملخص الحجز' }), summary,
    p('استخدام التطبيق مجاني – بتدفعي فقط سعر الخدمة في الصالون بدون أي رسوم إضافية.', 'banner'),
    warning, cta, !number && p('الحجز عبر واتساب غير متاح لهذا الصالون حالياً', 'warn'));
  refresh();
  timer = setInterval(refresh, 60000);
  document.onvisibilitychange = () => document.hidden || refresh();
}

function handoff({ text, number, ref }) {
  if (!text) return history.back();
  const copy = button('نسخ الرسالة', async () => {
    try { await navigator.clipboard.writeText(text); copy.textContent = 'تم النسخ'; }
    catch { copy.textContent = 'حددي النص وانسخيه يدوياً'; }
  }, 'cta');
  show('خطوة أخيرة',
    p('اضغطي «إرسال» في واتساب، وسيتواصل معكِ الصالون لتأكيد الموعد.', 'lead'),
    p(`رقم طلبك: ${ref}`, 'muted center'),
    testNumber && p('وضع التطوير: هذا رقم الفريق وليس رقم الصالون', 'warn'),
    button('العودة للصالونات', goHome, 'cta'),
    el('details', {},
      el('summary', { textContent: 'ما فتح واتساب؟' }),
      p(`${testNumber ? 'رقم الفريق' : 'رقم الصالون'}: +${number}`), el('pre', { textContent: text }), copy));
}

if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('/sw.js').catch(() => {});
addEventListener('popstate', render);
render();
