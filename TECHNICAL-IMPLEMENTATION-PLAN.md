# Technical Implementation Plan — Nuseirat Salons MVP

**Version:** `v1.0`  
**Status:** `Final`  
**Course:** `ITCS 4207` | Advanced Entrepreneurship Skills *(Week 9 / Lecture 8)*  
**Team:** Maryam EL Henawy (`220230592`) | Alaa Raed Thabet (`220230443`)


---

## Sources of Truth

| Source | Role |
| :--- | :--- |
| **`CORE-PATH-SPEC.md` (`v1.0`)** | Scope boundaries, screen acceptance criteria, privacy & dev/prod rules |
| **`salon-seed-data.md` (`v1.0`)** | Authoritative salon names, addresses, services, and `priceDisplayText` |
| **Approved Figma Design** | Visual layout, typography, RTL spacing (`390px` mobile-first) *(screen exports/access must be provided before UI implementation so no visual details are invented)* |

> **Approval Gate:** This document is a technical plan only. No code implementation, file generation, Firebase changes, or production deployment is authorized until both team members (`Maryam` & `Alaa`) review and approve it.

---

## 1. Project Overview

Build a mobile-first **Arabic RTL Progressive Web App (PWA)** that enables users to:
1. View active salons in Nuseirat (`S1`).
2. Browse each salon's approved services and verbatim prices (`S2`).
3. Select a service, date, and suggested time (`S3`).
4. Prepare a booking message and hand it off to WhatsApp (`WhatsApp Handoff`).
5. Copy the prepared message manually if WhatsApp handoff is unavailable (`S4`).

| Parameter | Specification |
| :--- | :--- |
| **Technology Stack** | `HTML` · `CSS` · `Vanilla JavaScript` · `Firebase Firestore` *(read-only)* |
| **Reference Viewport** | `390px` mobile-first, Arabic RTL, currency `₪` |
| **Core Path** | `S1 -> S2 -> S3 -> WhatsApp / S4` |
| **Excluded Scope** | Login, accounts, payments, coupons, review submission, photo gallery, push notifications, search/filter chips, maps, admin dashboard, runtime LLM |

---

## 2. Proposed Minimal Project Structure

> **Day-One Simplicity Rule:** Create **only** the files required for the active implementation step. Do **not** generate empty JavaScript modules or folders for future steps.
> * **`sw.js`:** Deferred until the team finalizes caching/offline requirements and explicitly defines what may be cached. Caching must **never** store booking details or customer data.
> * **`firestore.indexes.json`:** Omit unless actual Firestore queries require composite indexes.
> * **`responsive.css`:** Merge responsive rules directly into `styles.css` for this small MVP.

```text
Nuseirat-Salons-MVP/
├── public/                  # The ONLY folder that is deployed
│   ├── index.html
│   ├── manifest.json
│   ├── assets/{icons,images}/
│   ├── css/{styles.css, components.css}
│   └── js/                  # app, firebase-config, firebase-service, salon-list,
│                            # salon-details, booking, calendar, whatsapp, utils
├── dev/
│   └── dev-config.local.js  # Team test number, gitignored, outside public/
├── scripts/{dev-server.mjs, import-seed.mjs, check-deploy.mjs}
├── tests/{calendar-tests.md, whatsapp-tests.md, firestore-rules-tests.md}
├── firebase.json            # "hosting": { "public": "public" }
├── firestore.rules
├── package.json
├── .gitignore
└── README.md
```

All `js/` and `css/` paths in this plan are inside `public/`.

### File Responsibilities (Firebase & Config)
* **`js/firebase-config.js`:** Initializes Firebase using the active environment's **public Web App configuration only** (never admin keys or secrets).
* **`js/firebase-service.js`:** Executes **read-only** Firestore queries for `salons` and `services` only.
* **Dev test number:** `scripts/dev-server.mjs` serves `public/` and also serves `dev/dev-config.local.js` as `/dev-config.js`. The app first calls `fetch('/dev-config.js')` and runs `import()` only if `response.ok` and the content type is JavaScript, inside `try/catch`, so a 404 HTML page or a missing file never breaks the app; in production the file does not exist, so there is no test number. No hostname check is used.
* **Dev warning:** When the test number is active, show `وضع التطوير: الرسالة ستُرسل إلى رقم الفريق وليس الصالون`, and show that number as the team number. S4 displays and copies this number only; no other number appears in development.
* **Excluding it:** `hosting.public` is `"public"` and nothing from `dev/` is ever copied there.
* **Deploy guard:** `scripts/check-deploy.mjs` (`predeploy` hook) scans the contents of `public/` and stops the deploy on a team or test number, a dev config file, a private key or service-account file, or import/test files.
* **Secret Safety Rule:** Firebase settings used in the frontend are **public Web App configurations only**—never place Firebase Admin credentials, service-account keys, or private secrets in any frontend file.

### Environment Setup Rules
* **Dev config:** Create `dev/dev-config.local.js` locally (gitignored, never inside `public/`). It holds the development Firebase web config and the team test number; leave the number empty until the team chooses it.
* **Two Firebase projects:** The public site uses `nuseirat-salons-dev-3866d` (the name is historical; it is the live project). Local development uses `nuseirat-salons-test`. Both names are in `scripts/projects.mjs`, and `dev-server.mjs` refuses to start if the local config points at the live project.
* **Test project rules:** Publish the same `firestore.rules` in both projects. `.firebaserc` lists only the live project, so `firebase deploy` never targets the test project by accident.
* **Environment selection:** If `/dev-config.js` loads, use its Firebase config. Otherwise use the config Firebase Hosting serves at `/__/firebase/init.json` for the deployed project. If neither loads, show the connection error. Never hard-code production config locally.
* **Development CTA:** Enabled only when date and time are valid **and** a team test number is present; otherwise disabled with a development-only explanation.
* **Deploy check:** `check-deploy.mjs` fails if `public/` contains the team test number or the dev config file.
* **Import check:** The seed import stops before writing if a `serviceId` is duplicated or a service points to a `salonId` that does not exist.

*(Optional, created only if approved later: `sw.js`, `firestore.indexes.json`.)*

---

## 3. Application Architecture

| Layer | Responsibility |
| :--- | :--- |
| **HTML** | Semantic structure for S1, S2, S3, and S4 states |
| **CSS** | Mobile-first `390px` layout, responsive rules inside `styles.css`, reusable components in `components.css`, RTL alignment matching Figma |
| **Vanilla JavaScript** | View navigation, DOM rendering, local calendar logic, WhatsApp URL encoding, clipboard copy fallback |
| **Firebase Firestore** | Read-only source for `salons` and `services` collections only *(zero writes from client app)* |

---

## 4. Screen Implementation Plan

### S1 — Salon List
* Retrieve active salons from the `salons` collection (`active === true`).
* Read with `getDocsFromServer` so a weak network shows the error state, not an empty cached list.
* Preserve the approved S1 display order: sort results by `salonId` in the app. Sort services by `serviceId` the same way.
* Display salon name, address pill, update badge. Show `الأسعار معتمدة – آخر تحديث: ديسمبر 2026` only when the salon has `pricesConfirmed === true`; otherwise show `الأسعار بانتظار تأكيد الصالون`, and navigation chevron.
* Hide salons where `active === false`.
* Empty state: `لا توجد صالونات متاحة حالياً.`
* Error/offline state: `تعذر الاتصال — تحققي من الشبكة وأعيدي المحاولة.` *(with retry button)*.

### S2 — Salon Details & Prices
* Retrieve services matching the selected `salonId` only (`getDocsFromServer`).
* Display service name (right) and verbatim `priceDisplayText` (left).
* Never calculate, strip currency, or reconstruct displayed prices from `priceMin` / `priceMax`.
* Render static read-only reviews block: `لا توجد تقييمات بعد.`
* Clicking a service passes `salonId`, `serviceId`, and exact `priceDisplayText` to S3.

### S3 — Booking Preparation
* Display selected salon, service, and exact `priceDisplayText`.
* Generate a dynamic 30-day local calendar (**Today + next 29 days**).
* Allow selection of a valid date and suggested time slot.
* Display optional inputs: Name, Contact Number, Note *(never persisted anywhere)*.
* Under the optional fields show: `بياناتك تُضاف إلى نص رسالة واتساب، ولا يخزنها التطبيق.`
* If no time slot is left today, disable today.
* Display free-usage banner: `استخدام التطبيق مجاني – بتدفعي فقط سعر الخدمة في الصالون بدون أي رسوم إضافية.`
* **Unified CTA Enablement Condition (`تأكيد وإرسال طلب الحجز`):**
  * **Production:** Valid date + valid future time + human-verified WhatsApp number (`whatsappVerified === true`).
  * **Development:** Valid date + valid future time; may use the team's isolated dev-only test WhatsApp number from dev config **without** modifying salon records or changing `whatsappVerified`.

### S4 — WhatsApp Handoff Instructions
* Always display the prepared message text, the destination number (verified salon number in production, team test number in development), and a working **Copy Message** fallback button.
* Test `window.open` on real phones, including blocked pop-ups: S4 text and copy button must appear either way.
* Display approved copy: `تم تجهيز طلبك! أكملي إرسال الرسالة من خلال واتساب. سيتواصل معكِ الصالون لتأكيد الموعد.`
* **Honest Handoff Rule:** Navigating to a WhatsApp URL does **not** prove WhatsApp opened or that the message was sent. Never display `تم الإرسال` or `الحجز مؤكد`.

---

## 5. Firestore Data Mapping & Seed Import Workflow

| Collection | Deterministic IDs | Fields |
| :--- | :--- | :--- |
| **`salons`** | `salon-01` … `salon-10` | `salonId`, `name`, `area`, `address`, `whatsapp`, `whatsappVerified` *(bool)*, `pricesConfirmed` *(bool, default false)*, `active` *(bool)*, `priceUpdatedAt` *(string)*, `createdAt` *(Firestore Timestamp)* |
| **`services`** | e.g. `salon-01-srv-01` | `serviceId`, `salonId`, `name`, `category` *(null if unprovided)*, `priceMin` *(opt helper)*, `priceMax` *(opt helper)*, `priceDisplayText` *(authoritative)*, `priceNote`, `durationMin` *(null if unprovided)*, `updatedAt` *(Firestore Timestamp)* |

**Strict Data Rules:**
* Render `priceDisplayText` **verbatim** from `salon-seed-data.md`.
* Keep `priceNote` as supplementary metadata only (never auto-concatenate onto display price).
* Keep `priceMin` / `priceMax` strictly as optional helper fields; leave `null` (never `0`) for non-numeric rows.
* Leave `category` and `durationMin` as `null` when not provided—never invent values.
* Use `Firestore Timestamp` (`FieldValue.serverTimestamp()`) for `createdAt` and `updatedAt` **only when creating/updating records via Firebase Console or a trusted admin tool outside the client app**.
* Keep `priceUpdatedAt` as the Arabic display string shown on the UI badge.

**Updating a record after confirmation:** change only the confirmed fields of that one document (Console or a targeted script), note who confirmed and when, update `salon-seed-data.md` to match, and verify. IDs stay zero-padded (`salon-01`, `srv-01`).

**Seed Import Workflow (No Client Writes):**
1. Prepare records from `salon-seed-data.md` with deterministic IDs.
2. Run `scripts/import-seed.mjs` (Firebase Admin SDK) locally against the **test** project (`nuseirat-salons-test`). It stops if the key belongs to the live project, unless `--live` is passed; it sets `FieldValue.serverTimestamp()`. It prints which documents were created and which were skipped, and uses `create()` with the deterministic IDs and skips existing documents, so re-running it makes no duplicates and overwrites no later edits. Changes to existing records are made deliberately, one by one.
3. Keep the service-account key outside the repository (path via `GOOGLE_APPLICATION_CREDENTIALS`). Never give production credentials to an AI agent.
4. Verify document counts (10 salons, 80 services), IDs, field types and exact `priceDisplayText`.
5. Production import: Upload all 10 salons to production; unverified salons stay visible for price browsing with `whatsapp: null` and the booking button disabled. Never import test numbers.

---

## 6. Calendar Logic & Explicit Test Cases

1. Read the device's local date when S3 opens.
2. Generate exactly **30 calendar days** (**Today + next 29 days**).
3. Disable dates before today.
4. Disable suggested times that have already passed today.
5. Clearly label suggested slots as **suggestions only** (not confirmed availability):  
   `9:00 ص` · `10:00 ص` · `11:00 ص` · `12:00 ظهرًا` · `1:00 م` · `2:00 م` · `3:00 م` · `4:00 م`
6. **Revalidate** the selected date and time immediately before generating the WhatsApp handoff URL on CTA click.

* Build local dates from `getFullYear`, `getMonth`, `getDate`, never `toISOString()`.
* While S3 stays open, refresh slot states every minute and when the page becomes visible again.

* Convert each Arabic slot label to 24-hour time with an explicit map before comparing: `9:00 ص`→09:00, `10:00 ص`→10:00, `11:00 ص`→11:00, `12:00 ظهرًا`→12:00, `1:00 م`→13:00, `2:00 م`→14:00, `3:00 م`→15:00, `4:00 م`→16:00.

### Explicit Calendar Test Cases (`tests/calendar-tests.md`)
* Current day (today).
* Next day (tomorrow).
* Last day of the 30-day range (Today + 29 days).
* A time slot that has already passed today *(must be disabled)*.
* A slot time passes, or the day changes, while S3 stays open.
* A future time slot today *(must be selectable)*.
* Date rollover / change while the booking screen (`S3`) remains open *(revalidation before WhatsApp handoff must catch invalid/past selection)*.

---

## 7. WhatsApp Handoff Logic

**URL Format:**
```text
https://wa.me/<digits-only>?text=<URL-encoded-message>
```

**Implementation Requirements:**
* Encode the prepared message using `encodeURIComponent`.
* Convert the WhatsApp number to digits only for the URL.
* **Optional fields:** trim; limit name to 50, contact number to 20 and note to 200 characters; replace line breaks with spaces; never write their values to the console or error messages.
* Trim whitespace from optional fields; omit optional field labels and entire lines if empty.
* Include `priceDisplayText` verbatim.
* Include the line `الطلب عبر تطبيق صالونات النصيرات.` so salons can count app requests for the commission (a request counts only once the salon completes the booking).
* CTA order: revalidate date and time (on failure show a warning and stay on S3), build the message and URL, call `window.open` in the same click, then render S4 whatever the result. Use `window.open(url, '_blank', 'noopener')`.
* In production, S4 displays the verified salon number used for the handoff. In development, it displays only the team test number with a development warning.
* When `pricesConfirmed === false`, show on S2 and S3: `الأسعار المعروضة بانتظار تأكيد الصالون، يُرجى التأكد من السعر النهائي قبل الحجز.`
* If `navigator.clipboard` is unavailable (for example plain `http` on a local network), keep the message text selectable for manual copy.
* Revalidate date and time immediately before handoff.

**Development vs. Production WhatsApp Safety (Aligned with Section 4):**
* **Production:** CTA is enabled only when date is valid, time is valid/future, and `whatsappVerified === true` after human verification with the salon owner. Unverified salons keep `whatsapp: null` and `whatsappVerified: false` and must **never** be flipped to `true` to bypass checks or used as production numbers.
* **Development:** Use a **separate dev-only configuration** containing a clearly labeled team test number. This dev configuration does **not** overwrite salon numbers in production data, does **not** alter `whatsappVerified`, and is excluded from production builds.

---

## 8. Firestore Security Plan

**Draft Rules (`firestore.rules`):**
```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /salons/{salonId} {
      allow read: if true;
      allow write: if false;
    }

    match /services/{serviceId} {
      allow read: if true;
      allow write: if false;
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

**Pre-Production Security Checks:**
* Confirm **no private or sensitive data** is ever stored inside `salons` or `services` (since both collections are publicly readable).
* Verify public reads succeed on `salons` and `services`.
* Verify all writes to `salons` and `services` are denied.
* Verify reads and writes to all other collections are denied.
* Test using **Firebase Emulator** (or an equivalent controlled test environment).
* Never include Firebase Admin credentials or service-account keys in frontend code.

---

## 9. Privacy & Offline Honesty Requirements

* **No `bookingRequests` collection** exists in this MVP.
* Zero persistence of customer PII (name, phone, note, selected date, selected time) in `Firestore`, `localStorage`, analytics, logs, or service-worker cache.
* Optional inputs exist solely in memory to build the WhatsApp handoff message.
* **Offline limit:** Without a service worker the app does not open offline; the error state covers failed data loading on an already loaded page.
* **Offline Scope:** Full offline functionality is **not** finalized yet. Do **not** promise users that the app works fully offline; only display the approved offline/error state with retry.

---

## 10. Development & Production Environments

| Environment | Rules |
| :--- | :--- |
| **Development** | Separate Firebase public Web App config; isolated dev-only WhatsApp test number that never replaces salon numbers in production data or alters `whatsappVerified`. |
| **Production** | Approved production Firebase public Web App config; human-verified salon WhatsApp numbers only; **never** import test or unconfirmed numbers; dev overrides excluded from builds. |

---

## 11. Proposed Implementation Sequence (one story at a time)

After every step: read the diff, run on a phone, commit. Both members commit.

| Step | Task | Expected Result |
| :--- | :--- | :--- |
| 1 | GitHub repo, `.gitignore`, `firebase.json`, skeleton, first deploy to development (empty skeleton page, not connected to the database) | Test URL opens on a phone |
| 2 | Dev Firestore, read-only rules, seed import | Data verified, writes denied |
| 3 | Story 1: S1 | Salon list works |
| 4 | Story 2: S2 | Exact prices per salon |
| 5 | Story 3a: S3 | Calendar, fields, summary, CTA |
| 6 | Story 3b: WhatsApp and S4 | Handoff and copy fallback |
| 7 | Rules tests, test set, privacy checklist | Evidence recorded |
| 8 | Deploy, book 5 testers | URL ready for Week 10 |

Testers need verified numbers for booking to work on the deployed URL.

---

## 12. Strict Single-Task AI Coding Prompts

Each prompt: plan first, change only what it names, never use production credentials.

1. **Setup:** Follow the Environment Setup Rules (Section 2). Create `index.html`, `manifest.json`, `css/styles.css`, `css/components.css`, `.gitignore`, `package.json`, `firebase.json` (`hosting.public: "public"`), `scripts/dev-server.mjs`.
2. **Data:** Create `firestore.rules`, `tests/firestore-rules-tests.md`, `scripts/import-seed.mjs`, `scripts/check-deploy.mjs` (and its `predeploy` hook), `js/firebase-config.js`, `js/firebase-service.js` (read-only, `getDocsFromServer`).
3. **S1:** `js/app.js`, `js/salon-list.js` and S1 markup/styles from Figma, with empty and error/retry states.
4. **S2:** `js/salon-details.js`, navigation from S1, verbatim prices, static reviews text.
5. **S3 calendar:** `js/calendar.js`, 30 days, past times disabled, revalidation helper, all calendar test cases.
6. **S3 screen:** `js/booking.js`, summary, service and time selection, optional fields, privacy note, banner, CTA conditions, back navigation.
7. **WhatsApp and S4:** `js/whatsapp.js`, `js/utils.js`, S4 binding, message template, encoding, dev test number, copy fallback.
8. **Testing:** Run acceptance criteria and the test set; report issues only.

---

## 13. Open Questions & Items Requiring Confirmation

1. Confirm access to exact Figma screen exports before starting Step 3 (first screen).
2. Confirm the Firebase project and development environment configuration.
3. Confirm the team's selected development and deployment workflow.
4. Confirm real WhatsApp numbers with salon owners before Week 10 testing (`salon-seed-data.md`, Section 5).
5. Confirm whether Firebase Hosting or another hosting provider will be used.
6. Confirm required offline behavior (if any) beyond the specified error state before implementing `sw.js`.
7. Confirm with the instructor that an MVP with no runtime AI is accepted.

---

## 14. Approval Gate

This document is a technical plan only. No code implementation, file generation, Firebase changes, or production deployment is authorized until both team members (`Maryam` & `Alaa`) review and approve it. After approval, implementation proceeds one small task at a time with recorded evidence.