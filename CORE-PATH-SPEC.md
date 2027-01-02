# Core-Path Specification — Nuseirat Salons MVP

**Version:** `v1.3`  
**Status:** `Final`  
**Course:** `ITCS 4207` | Advanced Entrepreneurship Skills *(Week 9 / Lecture 8)*  
**Team:** Maryam EL Henawy (`220230592`) | Alaa Raed Thabet (`220230443`)


---

## Sources of Truth

| Source | Role |
| :--- | :--- |
| **Approved Figma Design** | Screen flow and content, RTL, `390px` mobile-first |
| **`public/css/components.css`** | Current visual design (royal mauve and gold) |
| **`salon-seed-data.md`** | Authoritative salon names, addresses, services, and `priceDisplayText` |
| **Locked Team Decisions** | Scope boundaries, privacy constraints, and dev/prod rules |

> **Strict Rule:** Never invent missing prices, salon facts, operating hours, or real WhatsApp numbers.

---

## 1. Core Journey & Scope

```text
S1: Salon List  -->  S2: Choose services  -->  S3a: Day & time  -->  S3b: Review  -->  WhatsApp / S4: Handoff
```

A second entry from S1 leads to the same flow: `S1 --> Compare by service --> S2` with that service already chosen.

**Several services:** one request = one salon + one visit + one start time + one WhatsApp message, with any number of services. Services on another day, or from another salon, are a separate request.

*(Optional contact fields live directly inside **S3b**; there is no separate contact-form screen.)*

### Locked Decisions

| Area | Decision |
| :--- | :--- |
| **Accounts & Payments** | **None.** No login, signup, profiles, or in-app payments. |
| **Platform** | Mobile-first **Arabic RTL Web PWA** (`HTML / CSS / JS`, ref width `390px`, currency `₪`). |
| **Storage (Read-only)** | Firestore stores `salons` and `services` **only**. **NO `bookingRequests` collection**, and zero storage of customer PII (name, phone, note, date, time) anywhere (`Firestore`, `localStorage`, analytics, or logs). |
| **Prices** | Render `priceDisplayText` **verbatim** from `salon-seed-data.md`. Never infer, recalculate, or replace missing prices with `0`. With two or more services, a separate **estimated total** is shown, always labelled as an estimate (see S3b). |
| **Calendar** | Dynamically generate **30 calendar days** starting from today (**Today + next 29 days**) using the device's local date when S3 opens. Disable past times for today. |
| **WhatsApp Safety (Production)** | Booking CTA is **disabled** unless `whatsappVerified === true` after human verification with the salon owner. Number format validation alone does **not** prove salon ownership. A missing, invalid, or unverified number disables the CTA with an Arabic explanation. |
| **WhatsApp Safety (Development)** | Salon records keep `whatsapp: null` until verified. Testing uses a team number from a dev file kept outside the deploy folder (`public/`), so it is never part of a production build. |
| **No Runtime LLM** | AI is used strictly as a development assistant (documented in AI Log). No chatbot, no runtime AI API calls, and **$0/user runtime LLM token cost** *(hosting, Firebase quotas, and dev tools may have separate limits or costs).* |

### Out of Scope (Cut)
`Login` · `Profiles` · `Payments` · `Coupons` · `Review submission` · `Photo gallery` · `Push notifications` · `Text search and budget filter` · `Maps` · `Admin dashboard` · `Public AI features`

---

## 2. Screen Requirements & Acceptance Criteria

### S1 — Salon List

| Element | Specification |
| :--- | :--- |
| **Header** | `صالونات النصيرات` |
| **Subtitle** | `اختاري الصالون لعرض الأسعار والحجز` |
| **Badge** | Show `الأسعار معتمدة – آخر تحديث: ديسمبر 2026` only when the salon has `pricesConfirmed === true`; otherwise show `الأسعار بانتظار تأكيد الصالون`. |
| **Card Content** | Active salons only: name, address pill, `محدث ديسمبر 2026` (confirmed salons only), chevron |
| **Empty State** | `لا توجد صالونات متاحة حالياً.` |
| **Error / Offline** | `تعذر الاتصال — تحققي من الشبكة وأعيدي المحاولة.` *(with retry button)* |

> **Acceptance Criteria:** All active seed salons render with correct names and addresses; inactive salons (`active: false`) are hidden. Each card says whether booking is available (`whatsappVerified`), and bookable salons come first.

---

### S2 — Salon Details & Prices

| Element | Specification |
| :--- | :--- |
| **Header** | Salon header, trust badge (same `pricesConfirmed` rule as S1), and `قائمة الأسعار` |
| **Steps** | `الخدمات` · `الموعد` · `المراجعة` at the top of S2, S3a and S3b (bookable salons only) |
| **Service Rows** | Services belonging **only** to that `salonId` (name on right, exact `priceDisplayText` on left). Each row is a toggle: one or more can be chosen |
| **Bottom Bar** | Appears after the first choice: number of services, price or estimated total, and `اختاري الموعد` |
| **Reviews Block** | Static: `لا توجد تقييمات بعد.` *(no input or submission)* |
| **Navigation** | `اختاري الموعد` passes the salon and the chosen services to S3a. The choice is kept in memory while the user looks at other salons, and S1 marks that salon with `اختيارك محفوظ` |

> **Acceptance Criteria:** Only services for the selected salon appear; every price matches `priceDisplayText` verbatim. A verified salon shows `اسألي الصالون قبل الحجز`, which opens WhatsApp with a question message. An unverified salon says booking is unavailable and its services are not tappable. `priceReason` appears under a service only when the salon has given it.

---

### Compare by service

| Element | Specification |
| :--- | :--- |
| **Entry** | `قارني الأسعار حسب الخدمة` on S1 |
| **Groups** | Defined in `public/js/groups.js`. Grouping is ours; the service name and price are shown exactly as the salon wrote them |
| **Order** | Lowest starting price first; services without a price in shekels last |
| **Tap** | Opens S2. For a verified salon the tapped service is already chosen, and more can be added |

---

### S3 — Booking Request Preparation

| Element | Specification |
| :--- | :--- |
| **Two screens** | **S3a** `موعد زيارتك`: day and time. **S3b** `راجعي طلبك`: summary, optional fields and CTA. `تعديل` links go back without losing anything |
| **One visit** | One start time for all chosen services. Durations are unknown, so the salon arranges order and length, and the screen says so |
| **Estimated Total** | Two or more services only: sum of the starting prices. Plain sum only if every price is one fixed number; otherwise `يبدأ من …`. Services without a price are counted separately, never as `0` |
| **Dynamic Calendar** | **Today + next 29 days** (local device date) |
| **Proposed Times** | `9:00 ص` · `10:00 ص` · `11:00 ص` · `12:00 ظهرًا` · `1:00 م` · `2:00 م` · `3:00 م` · `4:00 م` |
| **Availability Note** | Label times clearly as **suggestions only** (not guaranteed/confirmed availability) |
| **Optional Fields** | Name, Contact Number, Note *(not stored anywhere; trim whitespace; omit completely if empty)* |
| **Privacy Note** (under optional fields) | `بياناتك تُضاف إلى نص رسالة واتساب، ولا يخزنها التطبيق.` |
| **No Slots Left Today** | Disable today and ask the user to choose another day |
| **Banner** | `استخدام التطبيق مجاني – بتدفعي فقط سعر الخدمة في الصالون بدون أي رسوم إضافية.` |
| **CTA** | `تأكيد وإرسال طلب الحجز` on S3b. S3b opens only with a valid date & future time and a verified WhatsApp number in prod |
| **Revalidation** | **Revalidate the selected date and time immediately before generating the WhatsApp handoff URL.** |

> **Acceptance Criteria:** Summary matches the selected salon, services, and exact prices from S2; past times today are disabled and revalidated on CTA click.

---

### WhatsApp Handoff & S4 — Handoff Instructions

**URL Format:**
```text
https://wa.me/<digits-only>?text=<URL-encoded-message>
```

**Message Template:**
```text
مرحباً [اسم الصالون]،
أود حجز: [اسم الخدمة] يوم [اليوم والتاريخ] الساعة [الوقت].
[الاسم: قيمة الاسم — يُحذف السطر إن كان فارغاً]
[رقم التواصل: قيمة الرقم — يُحذف السطر إن كان فارغاً]
السعر المعروض: [priceDisplayText حرفياً].
الطلب عبر تطبيق صالونات النصيرات.
رقم الطلب: [NS-XXXXX]
[ملاحظة: قيمة الملاحظة — يُحذف السطر إن كانت فارغة]
شكراً لكم.
```

With two or more services, the second line and the price line are replaced by:
```text
أود حجز [عدد الخدمات] بنفس الزيارة يوم [اليوم والتاريخ]، والبداية الساعة [الوقت]:
1. [اسم الخدمة] ([priceDisplayText حرفياً])
2. …
المجموع التقريبي حسب التطبيق: [المجموع].
```

**S4 Behavior & Copy:**
- **Header / Instructions:** `خطوة أخيرة` / `اضغطي «إرسال» في واتساب، وسيتواصل معكِ الصالون لتأكيد الموعد.`
- **Return:** A `العودة للصالونات` button goes back to the salon list. `حجز موعد ثاني في نفس الصالون` starts a new request with a new reference.
- **Never claim success:** Do **not** display `تم الإرسال`, `الحجز مؤكد`, or assume WhatsApp actually opened simply because the button was clicked.
- **Always-available Fallback:** Under the expandable link `ما فتح واتساب؟`, show the destination number (see S4 destination), the prepared message text, and a **Copy Message** button, regardless of whether the browser opened WhatsApp.

> **Acceptance Criteria:** Empty optional fields and their labels are omitted completely; no customer data is persisted anywhere; manual copy works reliably.

---

## 3. Data & Security Rules

### Firestore Collections

| Collection | Fields |
| :--- | :--- |
| **`salons`** | `salonId`, `name`, `area`, `address`, `whatsapp`, `whatsappVerified` *(bool)*, `pricesConfirmed` *(bool, default false)*, `active` *(bool)*, `priceUpdatedAt` *(string)*, `createdAt` *(Firestore Timestamp)* |
| **`services`** | `serviceId`, `salonId`, `name`, `category` *(null if unprovided)*, `priceMin` *(opt helper)*, `priceMax` *(opt helper)*, `priceDisplayText` *(authoritative)*, `priceNote`, `durationMin` *(null if unprovided)*, `updatedAt` *(Firestore Timestamp)* |

### Security & Environment Rules
- **Firestore Rules:** Public read is restricted **only** to `salons` and `services`. All visitor writes are denied (`allow write: if false;`).
- **Why public read:** `salons` and `services` are a public price catalogue. Publish a salon number only with the owner's consent. All writes stay denied.
- **Commission:** The message line marks app requests and carries a random reference (`NS-XXXXX`), also shown on S4. It is not stored by the app. The app cannot know whether a booking was completed; each salon counts completed bookings manually, as agreed with it in advance.
- **Usage counts:** Off until Google Analytics is enabled in the Firebase project. Events: `home_open`, `compare_open`, `salon_open`, `ask_salon`, `service_select` (each service chosen), `time_open`, `review_open`, `booking_send`. Only salon, service and group ids and the number of services are sent; never a name, number, note, date or reference. S1 tells users when counting is on.
- **Optional salon fields:** `openHour`, `lastHour` (0–23) and `closedDays` (0 = Sunday … 6 = Saturday) replace the default 9:00–16:00 suggestions. Optional service field: `priceReason`. Fill them only with what the salon confirmed.
- **S4 destination:** In production, S4 displays the verified salon number used for the handoff. In development, it displays only the team test number with a development warning.
- **Unconfirmed prices:** When `pricesConfirmed === false`, show on S2 and S3: `الأسعار المعروضة بانتظار تأكيد الصالون، يُرجى التأكد من السعر النهائي قبل الحجز.`
- **Handoff order:** CTA order: revalidate date and time (on failure go back to S3a with a warning), build the message and URL, call `window.open` in the same click, then render S4 whatever the result.
- **Optional fields:** trim; limit name to 50, contact number to 20 and note to 200 characters; replace line breaks with spaces; never write their values to the console or error messages.
- **"Nearby"** means salons listed in the Nuseirat target area, not sorting by the user's location.
- **Disabled CTA:** Show `الحجز عبر واتساب غير متاح لهذا الصالون حالياً`. Never present a team test number as a salon number.
- **CTA vs prices:** In production the CTA depends on `whatsappVerified` (plus a valid date and time), not on `pricesConfirmed`; unconfirmed prices keep the pending badge.
- **Development mode S4:** Display and copy the team test number only, labelled as the team number, with a clear warning.
- **Number verification:** The owner confirms the number and agrees to publish it; a team member records the date, then sets `whatsappVerified: true`.
- **Testing:** Rules must be tested before production using Firebase Emulator or an equivalent controlled test.
- **Credentials:** Never ship admin keys or service-account credentials in frontend code.
- **Dev/Prod Separation:** Keep dev and prod Firebase configs separate. Dev-only WhatsApp test configuration must be isolated from production configuration and excluded from production builds. Never import test numbers or unconfirmed numbers into production. Upload all 10 salons to production; unverified salons stay visible for price browsing with `whatsapp: null` and the booking button disabled.

---

## 4. Course Deliverables Checklist *(Due Before Week 10)*

> Mark items complete **only** after actual execution and evidence are recorded.

- [ ] **Working Core Path:** Testable URL/build running `S1 -> S2 -> S3 -> WhatsApp/S4`.
- [x] **GitHub Repo:** Commit history with **at least 2 contributors** (Maryam & Alaa).
- [x] **Updated Backlog:** Clearly marked `Done / Moved / Cut`.
- [ ] **AI/LLM Integration Note:** State *"No runtime LLM used (dev-only AI assistant, $0/user runtime token cost; hosting/Firebase/dev tools tracked separately)"*.
- [ ] **Privacy Checklist:** Verified read-only rules, zero customer PII persisted, dev/prod separated.
- [ ] **5 Real Testers Booked:** Names/slots agreed for Week 10 testing (observe: reaching WhatsApp handoff; understanding the appointment is unconfirmed).
- [ ] **Test Set:** 10–20 real booking inputs on the core path; record `N of M correct`.
- [ ] **Cost per Active User:** LLM `$0`; record hosting/Firebase estimate, source link and date.
- [ ] **AI Output Validation:** Not applicable (no runtime AI) — confirm this is accepted by the instructor.
- [ ] **Team AI Log:** Every AI use recorded.
- [ ] **Individual AI Code Reviews:** 1 real AI-proposed change reviewed per member (`proposed / changed / why`).
- [ ] **Textbook Ch. 7 Review:** Short reading note per member.

---

## 5. Backlog (MoSCoW)

Status values: `Planned` / `Done` / `Moved` / `Cut`.

| User story | Priority | Acceptance | Evidence | Status |
| :--- | :--- | :--- | :--- | :--- |
| See nearby salons in one place and open their price lists | Must | S1, S2 | Interviews 5–9 | Done |
| See when a price was last updated | Must | S1, S2 (confirmed salons) | Interviews 6, 10 | Done |
| Request a booking at a chosen time | Must | S3, WhatsApp, S4 | Interview 7; prototype tests 1–5 | Done |
| See which salons are near me | Should | S1 address | Interviews 5–7 | Done |
| Read reviews from real bookings | Should | Later version | Interview 10 | Moved: no real bookings yet |
| Salon owner sends prices on WhatsApp | Should | Later version | Interview 3; Week 6 | Moved: prices are updated manually for now |
| Ask the salon questions before booking | Should | S2 | Test 4 | Done for salons with a verified number |
| See photos of the salon's work | Could | — | Guess (Week 4) | Cut: not needed for the core path |
| See a short reason for each price | Could | S2, compare | Tests 2, 4 | Moved: supported by `priceReason`, waiting for salon answers |
| Book several services in one request | Should | S2, S3, WhatsApp | Maryam, 2/1/2027 | Done |
| Compare salons for one service | Should | Compare by service | Interviews 5, 9 | Done |
| Budget filter | Won't (this time) | — | Interviews 5, 9 | Cut |
| Map and distance filter | Won't (this time) | — | Interviews 5, 7 | Cut |

---

## 6. Instruction to AI Coding Tool *(First Response Only)*

> Read this spec and `salon-seed-data.md`. In your first response, provide a **technical implementation plan only**—do NOT write code, create/modify files, or touch Firebase. Include:
> 1. Minimal PWA file tree & file responsibilities.
> 2. Mapping of seed data & exact `priceDisplayText` preservation.
> 3. Logic for dynamic 30-day local calendar (Today + 29 days), disabling past times today, and revalidating date/time on CTA click.
> 4. WhatsApp URL encoding, empty-line omission, isolated dev-only test number handling, and always-available manual-copy fallback on S4.
> 5. Draft read-only Firestore rules (restricted to `salons` & `services`) + Emulator test plan & dev/prod separation.
> 6. Small step-by-step prompts for implementation.
> 7. Open questions or missing facts (ask, never invent).
>
> Stop and wait for team approval before writing any code.