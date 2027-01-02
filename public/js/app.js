import { getSalons, getServices, getAllServices, testNumber, statsOn, track } from './firebase-service.js';
import { slotsOf, days, hasSlot, isFuture, isValid, label, parts } from './calendar.js';
import { ALL_GROUPS, compare } from './groups.js';
import { countText, totalText } from './basket.js';
import { message, question, reference, url } from './whatsapp.js';

const root = document.querySelector('.app-shell');
const PENDING = 'الأسعار المعروضة بانتظار تأكيد الصالون، يُرجى التأكد من السعر النهائي قبل الحجز.';
const CLOSED = 'الحجز غير متاح حالياً';
let timer, token = 0;

// The request being prepared lives in memory only, never in history.state or storage.
// picks: salonId -> chosen service ids, so a choice survives a look at another salon.
// draft: one visit to one salon (day, time and the optional contact fields).
const picks = new Map();
let draft = {};
const newDraft = salonId => { draft = { salonId, ref: reference(), name: draft.name || '', phone: draft.phone || '', note: '' }; };
const draftFor = salon => { if (draft.salonId !== salon.salonId) newDraft(salon.salonId); return draft; };
const finish = salon => { picks.delete(salon.salonId); newDraft(null); };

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
const STEPS = ['الخدمات', 'الموعد', 'المراجعة'];
const steps = now => el('ol', { className: 'steps', ariaLabel: 'خطوات الحجز' }, ...STEPS.map((name, i) => {
  const li = el('li', { textContent: name, className: i < now ? 'done' : i === now ? 'now' : '' });
  if (i === now) li.setAttribute('aria-current', 'step');
  return li;
}));
// Always visible at the bottom: what is chosen so far, and the one next action
const nextBar = (text, onclick) => {
  const title = el('strong'), sub = el('span'), next = button(text, onclick, 'next');
  const box = el('div', { className: 'bar' }, el('div', { ariaLive: 'polite' }, title, sub), next);
  return { box, set: (a, b, ready) => { title.textContent = a; sub.textContent = b; next.disabled = !ready; } };
};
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
      el('strong', { textContent: salon.name + ' ‹' }), p(salon.address, 'muted'), bookable(salon), badge(salon),
      numberOf(salon) && picks.get(salon.salonId)?.size && p(`اختيارك محفوظ: ${countText(picks.get(salon.salonId).size)}`, 'badge pick'))),
    !list.length && p('لا توجد صالونات متاحة حالياً.'),
    statsOn && p('بنعدّ خطوات الاستخدام عبر Google Analytics (مثل فتح صالون أو اختيار خدمة) لتحسين التطبيق، بدون اسمك أو رقمك.', 'muted'))));
  if (s.view === 'salon') return load(s.salon.name, () => getServices(s.salon.salonId), list => salonPage(s, list));
  if (s.view === 'compare') return comparison(s);
  if (s.view === 'time') return timePage(s);
  if (s.view === 'review') return reviewPage(s);
  history.back();
}

// Step 1: one or more services from the same salon
function salonPage(s, list) {
  const { salon } = s, number = numberOf(salon);
  track('salon_open', { salon_id: salon.salonId });
  const chosen = new Set((number && picks.get(salon.salonId)) || []);
  // Coming from the comparison: that service starts as chosen, once
  if (number && s.add) { chosen.add(s.add); const { add, ...rest } = s; history.replaceState(rest, ''); }
  const selected = () => list.filter(x => chosen.has(x.serviceId));
  const bar = nextBar('اختاري الموعد', () => go({ view: 'time', salon, services: selected().map(plain) }));
  const update = () => {
    const now = selected();
    picks.set(salon.salonId, new Set(now.map(x => x.serviceId)));
    bar.box.hidden = !now.length;
    bar.set(countText(now.length), totalText(now), now.length);
  };
  const service = x => {
    const inside = [el('span', {}, x.name, reason(x)), el('strong', { textContent: x.priceDisplayText })];
    if (!number) return row(null, ...inside);
    const n = row(() => {
      const on = !chosen.has(x.serviceId);
      on ? chosen.add(x.serviceId) : chosen.delete(x.serviceId);
      n.ariaPressed = String(on);
      if (on) track('service_select', { salon_id: salon.salonId, service_id: x.serviceId });
      update();
    }, el('i', { className: 'tick', ariaHidden: 'true' }), ...inside);
    n.classList.add('pickable');
    n.ariaPressed = String(chosen.has(x.serviceId));
    return n;
  };
  show(salon.name, number && steps(0),
    p(salon.address, 'muted'), badge(salon), !salon.pricesConfirmed && p(PENDING, 'warn'),
    number ? button('اسألي الصالون قبل الحجز', () => { track('ask_salon', { salon_id: salon.salonId }); openWhatsApp(number, question(salon.name)); }, 'ask')
      : p(`${CLOSED} لهذا الصالون. بتقدري تشوفي الأسعار فقط.`, 'warn'),
    el('h2', { textContent: number ? 'اختاري خدماتك' : 'قائمة الأسعار' }),
    number && p('خدمة واحدة أو أكثر، كلها بنفس الزيارة وبطلب واحد.', 'muted'),
    ...list.map(service),
    el('h2', { textContent: 'التقييمات' }), p('لا توجد تقييمات بعد.', 'muted'), number && bar.box);
  update();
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
        () => go({ view: 'salon', salon: plain(salon), ...(numberOf(salon) && { add: service.serviceId }) }),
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

// Step 2: one day and one start time for the whole visit
function timePage({ salon, services }) {
  const d = draftFor(salon), many = services.length > 1, expired = d.expired;
  d.expired = false;
  picks.set(salon.salonId, new Set(services.map(x => x.serviceId)));
  track('time_open', { salon_id: salon.salonId, service_count: services.length });
  const dayBox = el('div', { className: 'days' }), slotBox = el('div', { className: 'slots' });
  const slots = slotsOf(salon);
  const bar = nextBar('مراجعة الطلب', () => isValid(d.day, d.slot, salon) ? go({ view: 'review', salon, services }) : refresh());
  const chip = (kids, on, off, pick) => {
    const n = Object.assign(button('', pick, on ? 'chip on' : 'chip'), { disabled: off, ariaPressed: String(on) });
    n.append(...kids);
    return n;
  };
  // Redraw the chips without losing keyboard focus or the scroll position
  const redraw = (box, chips) => {
    const i = [...box.children].indexOf(document.activeElement), x = box.scrollLeft;
    box.replaceChildren(...chips);
    box.scrollLeft = x;
    box.children[i]?.focus({ preventScroll: true });
  };
  function refresh() {
    const now = new Date(), list = days(now);
    if (d.slot && d.day && !isFuture(d.day, d.slot[1], now)) d.slot = null;
    if (d.day && (d.day < list[0] || !hasSlot(d.day, salon, now))) d.day = d.slot = null;
    redraw(dayBox, list.map((x, i) => {
      const { weekday, date, month } = parts(x);
      const n = chip([el('small', { textContent: i === 0 ? 'اليوم' : i === 1 ? 'بكرا' : weekday }), el('b', { textContent: date }), el('small', { textContent: month })],
        +x === +d.day, !hasSlot(x, salon, now), () => { d.day = x; refresh(); });
      n.ariaLabel = label(x);
      return n;
    }));
    redraw(slotBox, slots.map(x => chip([x[0]], x[1] === d.slot?.[1], !!d.day && !isFuture(d.day, x[1], now), () => { d.slot = x; refresh(); })));
    bar.set(d.day ? label(d.day) : 'اختاري اليوم', d.slot ? `الساعة ${d.slot[0]}` : 'اختاري الوقت', numberOf(salon) && isValid(d.day, d.slot, salon, now));
  }
  show('موعد زيارتك', steps(1),
    p(`${many ? countText(services.length) : services[0].name} في ${salon.name}`, 'muted center'),
    expired && p('الموعد المختار لم يعد متاحاً، اختاري وقتاً آخر.', 'warn'),
    el('h2', { textContent: 'اختاري اليوم' }), dayBox,
    el('h2', { textContent: many ? 'اختاري وقت البداية' : 'اختاري الوقت' }), p('الأوقات مقترحة فقط وليست مواعيد مؤكدة.', 'muted'), slotBox,
    many && p('موعد واحد لكل خدماتك، والصالون بينسّق معك ترتيبها ومدتها. إذا بدك خدمة بيوم ثاني، ابعتي هذا الطلب أول وبعده احجزي موعد ثاني.', 'tip'),
    bar.box);
  refresh();
  dayBox.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  timer = setInterval(refresh, 60000);
  document.onvisibilitychange = () => document.hidden || refresh();
}

// Step 3: everything in one place before WhatsApp opens
function reviewPage({ salon, services }) {
  const d = draftFor(salon), number = numberOf(salon);
  // After a page reload the time is gone on purpose, so go back one step to choose it
  if (!d.day || !d.slot) return history.back();
  track('review_open', { salon_id: salon.salonId, service_count: services.length });
  const field = (key, text, max, tag = 'input') => el(tag, { placeholder: text, maxLength: max, ariaLabel: text, value: d[key], oninput: e => { d[key] = e.target.value; } });
  const head = (text, back) => {
    const b = button('تعديل', () => history.go(-back), 'edit');
    b.ariaLabel = `تعديل ${text}`;
    return el('div', { className: 'ticket-head' }, p(text, 'muted'), b);
  };
  const cta = button('تأكيد وإرسال طلب الحجز', () => {
    if (!isValid(d.day, d.slot, salon)) { d.slot = null; d.expired = true; return history.back(); }
    const text = message({ salon: salon.name, services, date: label(d.day), time: d.slot[0], name: d.name, phone: d.phone, note: d.note, ref: d.ref });
    openWhatsApp(number, text);
    track('booking_send', { salon_id: salon.salonId, service_count: services.length });
    handoff({ text, number, ref: d.ref, salon });
  }, 'cta');
  cta.disabled = !number;
  show('راجعي طلبك', steps(2),
    el('section', { className: 'ticket' },
      el('strong', { className: 'ticket-salon', textContent: salon.name }),
      head('الموعد', 1),
      p(`${label(d.day)} · ${d.slot[0]}`, 'ticket-time'),
      head(services.length > 1 ? 'الخدمات' : 'الخدمة', 2),
      el('ul', {}, ...services.map(x => el('li', {}, el('span', { textContent: x.name }), el('b', { textContent: x.priceDisplayText })))),
      services.length > 1 && el('div', { className: 'ticket-total' }, el('span', { textContent: 'المجموع التقريبي' }), el('b', { textContent: totalText(services) })),
      services.length > 1 && p('محسوب من بداية سعر كل خدمة. السعر النهائي بيأكده الصالون.', 'muted')),
    !salon.pricesConfirmed && p(PENDING, 'warn'),
    testNumber && p('وضع التطوير: الرسالة ستُرسل إلى رقم الفريق وليس الصالون', 'warn'),
    el('h2', { textContent: 'بياناتك (اختياري)' }),
    field('name', 'الاسم (اختياري)', 50), field('phone', 'رقم التواصل (اختياري)', 20), field('note', 'ملاحظة (اختياري)', 200, 'textarea'),
    p('بياناتك تُضاف إلى نص رسالة واتساب، ولا يخزنها التطبيق.', 'muted'),
    p('استخدام التطبيق مجاني – بتدفعي فقط سعر الخدمة في الصالون بدون أي رسوم إضافية.', 'banner'),
    cta, !number && p('الحجز عبر واتساب غير متاح لهذا الصالون حالياً', 'warn'));
}

function handoff({ text, number, ref, salon }) {
  const copy = button('نسخ الرسالة', async () => {
    try { await navigator.clipboard.writeText(text); copy.textContent = 'تم النسخ'; }
    catch { copy.textContent = 'حددي النص وانسخيه يدوياً'; }
  }, 'cta');
  show('خطوة أخيرة',
    p('اضغطي «إرسال» في واتساب، وسيتواصل معكِ الصالون لتأكيد الموعد.', 'lead'),
    p(`رقم طلبك: ${ref}`, 'muted center'),
    testNumber && p('وضع التطوير: هذا رقم الفريق وليس رقم الصالون', 'warn'),
    button('العودة للصالونات', () => { finish(salon); goHome(); }, 'cta'),
    button('حجز موعد ثاني في نفس الصالون', () => { finish(salon); history.go(-2); }, 'ask'),
    el('details', {},
      el('summary', { textContent: 'ما فتح واتساب؟' }),
      p(`${testNumber ? 'رقم الفريق' : 'رقم الصالون'}: +${number}`), el('pre', { textContent: text }), copy));
}

if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('/sw.js').catch(() => {});
addEventListener('popstate', render);
render();
