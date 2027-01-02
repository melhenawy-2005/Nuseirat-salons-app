# Salon Seed Data — Nuseirat Salons MVP

**Version:** `v1.0`  
**Status:** `Final`  
**Course:** `ITCS 4207` | Advanced Entrepreneurship Skills *(Week 9 / Lecture 8)*  
**Source:** Approved Figma Design Exports (`قائمة الأسعار المعتمدة`) — Verified from High-Res Screens *(December 27, 2026)*  
**Alignment:** Fully synced with `CORE-PATH-SPEC.md` (`v1.0`)


---

## 0. Verification & Test-Number Notice

| Topic | Rule |
| :--- | :--- |
| **Price Reference** | Every `priceDisplayText` value below matches the approved Figma screen **verbatim**. Never recompose, strip currency, or replace missing prices with `0`. |
| **Numbers** | `whatsapp` is `null` and `whatsappVerified` is `false` until the owner confirms the real number and agrees to publish it. No placeholder numbers are stored. |
| **End-to-End Dev Testing** | For testing WhatsApp handoff in development only, use an isolated dev-only test configuration (excluded from production builds). |

---

> **Price status:** Prices were taken from the approved Figma screens. A price counts as salon-confirmed (`pricesConfirmed: true`) only after the salon owner approves it directly. All salons start as `false`.

## 1. Salons (`Collection: salons`)

Order matches **S1 (Salon List)** display order.

| # | `salonId` | اسم الصالون (`name`) | العنوان الظاهر على البطاقة (`address`) | رقم واتساب (`whatsapp`) | موثق (`whatsappVerified`) | الحالة (`active`) | شارة التحديث (`priceUpdatedAt`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `salon-01` | صالون أماني أبو مدين | النصيرات — مقابل مول أبو دلال | `null` | `false` | `true` | ديسمبر 2026 |
| 2 | `salon-02` | wow center | النصيرات — شارع مبروك مقابل معرض وشاح للاتصالات | `null` | `false` | `true` | ديسمبر 2026 |
| 3 | `salon-03` | صالون ريڤا للسيدات | النصيرات — مخيم 2 شارع المدارس مقابل مكتبة خالد بن الوليد | `null` | `false` | `true` | ديسمبر 2026 |
| 4 | `salon-04` | صالون ايلارا | النصيرات | `null` | `false` | `true` | ديسمبر 2026 |
| 5 | `salon-05` | زهرة اللوتس | النصيرات | `null` | `false` | `true` | ديسمبر 2026 |
| 6 | `salon-06` | بيوتي عبير ارتيست | شارع الزهور | `null` | `false` | `true` | ديسمبر 2026 |
| 7 | `salon-07` | بيوتي ايوي سنتر | النصيرات — مفترق ديفاكتو | `null` | `false` | `true` | ديسمبر 2026 |
| 8 | `salon-08` | صالون نغم | النصيرات — أرض المفتي | `null` | `false` | `true` | ديسمبر 2026 |
| 9 | `salon-09` | كوافير رغد | النصيرات — شارع وشاح للاتصالات مقابل سمايل كتشن للأدوات المنزلية | `null` | `false` | `true` | ديسمبر 2026 |
| 10 | `salon-10` | صالون حور العين | النصيرات — شارع المحكمة القديمة | `null` | `false` | `true` | ديسمبر 2026 |

---

## 2. Services & Prices (`Collection: services`)

> **Display Rule:** Render `priceDisplayText` **verbatim**. `priceNote` holds supplementary metadata only and is **not** concatenated automatically onto the displayed price.

### 1. صالون أماني أبو مدين (`salon-01`)

| الخدمة (`name`) | النص الحرفي للعرض (`priceDisplayText`) | ملاحظة داخلية (`priceNote`) |
| :--- | :--- | :--- |
| جلسة هيدرافيشل (تنظيف بشرة) | `130 شيكل (بدل 200)` | خصم |
| بدكير | `60 شيكل (بدل 100)` | خصم |
| أظافر تركيب مع ديزاين | `80 شيكل` | |
| أظافر جل | `150 شيكل` | |
| واكس | `40 شيكل (بدل 50)` | خصم |
| عروس أبيض | `650 شيكل (بدل 1000)` | خصم |
| البروتين | `خصم 20% مع شامبو هدية` | السعر يُحدد بالتواصل |

### 2. wow center (`salon-02`)

| الخدمة (`name`) | النص الحرفي للعرض (`priceDisplayText`) | ملاحظة داخلية (`priceNote`) |
| :--- | :--- | :--- |
| عروس فرح | `600 شيكل` | |
| عروس حنة أو إشهار | `400 شيكل` | |
| أخت عريس | `250–300 شيكل` | |
| أخت عروس مكياج | `150 شيكل` | |
| حلاوة | `30 شيكل` | |
| فيلر شعر | `يبدأ من 300 شيكل` | `from` |
| بديكير ومونكير | `150 شيكل` | |
| جلسات بشرة | `تبدأ من 100 شيكل` | `from` |
| مايكروبليدينج | `300 شيكل` | |
| توريد شفايف | `150 شيكل` | |
| تركيب رموش أسبوعي | `100 شيكل` | |
| صبغات شعر | `تبدأ من 300 شيكل` | `from` |

### 3. صالون ريڤا للسيدات (`salon-03`)

| الخدمة (`name`) | النص الحرفي للعرض (`priceDisplayText`) | ملاحظة داخلية (`priceNote`) |
| :--- | :--- | :--- |
| تنظيف الوجه خيط | `15 شيكل` | |
| تنظيف الوجه حلاوة | `30 شيكل` | |
| أخت العريس / أم العريس / عروسة حنة (شعر ومكياج) | `300 شيكل` | |
| البروتين والصبغة | `حسب الشعر` | السعر يُحدد بالتواصل مع الصالون |
| المكياج برموش | `يبدأ من 100 شيكل` | `from` |

### 4. صالون ايلارا (`salon-04`)

| الخدمة (`name`) | النص الحرفي للعرض (`priceDisplayText`) | ملاحظة داخلية (`priceNote`) |
| :--- | :--- | :--- |
| قص الشعر | `30 شيكل` | |
| سشوار | `25–50 شيكل` | |
| ويفي | `40–70 شيكل` | |
| تسريحة شعر | `60–120 شيكل` | |
| حمام زيت | `40 شيكل` | |
| صبغة شعر كاملة | `100–200 شيكل` | |
| قص الغرة | `10 شيكل` | |
| هايلايت | `150–250 شيكل` | |
| ترطيب ومعالجة الشعر | `80 شيكل` | |
| بروتين الشعر | `250–500 شيكل` | |
| جلسة ترطيب البشرة | `70 شيكل` | |
| ماسك نضارة | `40 شيكل` | |
| مانيكير | `25 شيكل` | |
| بديكير | `35 شيكل` | |
| طلاء أظافر عادي | `15 شيكل` | |
| جل بوليش | `60 شيكل` | |
| تركيب أظافر | `100 شيكل` | |
| رسم وتزيين الأظافر | `20 شيكل` | |
| مكياج ناعم | `70 شيكل` | |
| مكياج سهرة | `120 شيكل` | |
| مكياج عروس | `250 شيكل` | |
| تركيب رموش مؤقتة | `30 شيكل` | |
| تركيب رموش شبه دائمة | `120 شيكل` | |
| رفع الرموش | `80 شيكل` | |

### 5. زهرة اللوتس (`salon-05`)

| الخدمة (`name`) | النص الحرفي للعرض (`priceDisplayText`) | ملاحظة داخلية (`priceNote`) |
| :--- | :--- | :--- |
| تنظيف بشرة | `30–35 شيكل` | |
| بروتين شعر | `400–700 شيكل` | |
| صبغة شعر | `150–200 شيكل` | |
| بديكير | `50–80 شيكل` | |
| عرايس كامل | `600–700 شيكل` | |

### 6. بيوتي عبير ارتيست (`salon-06`)

| الخدمة (`name`) | النص الحرفي للعرض (`priceDisplayText`) | ملاحظة داخلية (`priceNote`) |
| :--- | :--- | :--- |
| الفيلر | `400 شيكل فما فوق` | `from` |
| البروتين | `200–400 شيكل` | |
| الحواجب | `5 شيكل` | |
| تنظيف الوجه مع الحواجب | `10 شيكل` | |
| سويت | `80 شيكل` | |
| العرايس | `600 شيكل + وجبة غداء` | شامل وجبة غداء |

### 7. بيوتي ايوي سنتر (`salon-07`)

| الخدمة (`name`) | النص الحرفي للعرض (`priceDisplayText`) | ملاحظة داخلية (`priceNote`) |
| :--- | :--- | :--- |
| استشوار | `40 شيكل` | |
| تجهيز العرائس (شامل تصوير الصالة) | `600–1000 شيكل (شامل تصوير الصالة)` | |
| جلسات تنظيف البشرة | `50–100 شيكل` | |
| فرد فيلر | `200–700 شيكل (حسب طول الشعر)` | |
| فرد بروتين | `500–900 شيكل` | |

### 8. صالون نغم (`salon-08`)

| الخدمة (`name`) | النص الحرفي للعرض (`priceDisplayText`) | ملاحظة داخلية (`priceNote`) |
| :--- | :--- | :--- |
| جلسات تنظيف بشرة | `100 شيكل` | |
| فرد شعر بروتين | `500–800 شيكل` | |
| مناكير | `40–80 شيكل` | |
| حواجب وخيط للوجه كامل | `20 شيكل` | |

### 9. كوافير رغد (`salon-09`)

| الخدمة (`name`) | النص الحرفي للعرض (`priceDisplayText`) | ملاحظة داخلية (`priceNote`) |
| :--- | :--- | :--- |
| بروتين علاجي | `200–600 شيكل` | |
| تجهيز عرايس | `200–500 شيكل` | |
| صبغة شعر | `تبدأ من 200 شيكل` | `from` |
| واكس وجه | `30 شيكل` | |
| حلاوة وجه | `25 شيكل` | |
| حواجب | `5 شيكل` | |
| وجه خيط مع حواجب | `15 شيكل` | |

### 10. صالون حور العين (`salon-10`)

| الخدمة (`name`) | النص الحرفي للعرض (`priceDisplayText`) | ملاحظة داخلية (`priceNote`) |
| :--- | :--- | :--- |
| تجهيز عروسة مع تصوير بشاليه وبالصالة | `1000 شيكل` | |
| مكياج للعرائس | `700–900 شيكل` | |
| مكياج عادي | `500 شيكل` | |
| جلسات تنظيف بشرة | `تبدأ من 100 شيكل` | `from` |
| تنظيف وجه خيط وحواجب وترطيب | `20 شيكل` | |

---

## 3. UI Constants & Core-Path Alignment

| Element | Specification |
| :--- | :--- |
| **Price Notice** | When `pricesConfirmed === false`, show on S2 and S3: `الأسعار المعروضة بانتظار تأكيد الصالون، يُرجى التأكد من السعر النهائي قبل الحجز.` |
| **S2 Trust Badge** | Show `الأسعار معتمدة – آخر تحديث: ديسمبر 2026` only when the salon has `pricesConfirmed === true`; otherwise show `الأسعار بانتظار تأكيد الصالون`. |
| **S2 Reviews Block** | Static, Read-only: `لا توجد تقييمات بعد.` |
| **S3 Free-Usage Banner** | `استخدام التطبيق مجاني – بتدفعي فقط سعر الخدمة في الصالون بدون أي رسوم إضافية.` |
| **S3 CTA Button** | `تأكيد وإرسال طلب الحجز` *(opens WhatsApp with prepared message; never implies sent/confirmed)* |
| **S3 Summary Fields** | Salon / Service / Selected Date & Time (dynamic) / Exact Price (`priceDisplayText`) |
| **S3 Calendar Range** | **30 calendar days starting from today (Today + next 29 days)** based on device local date |
| **S3 Suggested Slots** | `9:00 ص` · `10:00 ص` · `11:00 ص` · `12:00 ظهرًا` · `1:00 م` · `2:00 م` · `3:00 م` · `4:00 م` *(past times today disabled & revalidated on CTA click)* |
| **S4 Instructions** | `خطوة أخيرة` — `اضغطي «إرسال» في واتساب، وسيتواصل معكِ الصالون لتأكيد الموعد.` + button `العودة للصالونات` |
| **S4 Fallback** | Under `ما فتح واتساب؟`: destination number, prepared message text, and manual **Copy Message** button |

---

## 4. Database Schema, Missing Fields & Storage Rules

### Collections

| Collection | Fields |
| :--- | :--- |
| **`salons`** | `salonId`, `name`, `area`, `address`, `whatsapp`, `whatsappVerified` *(bool)*, `pricesConfirmed` *(bool, default false)*, `active` *(bool)*, `priceUpdatedAt` *(string)*, `createdAt` *(Firestore Timestamp)* |
| **`services`** | `serviceId`, `salonId`, `name`, `category` *(null if unprovided)*, `priceMin` *(opt helper)*, `priceMax` *(opt helper)*, `priceDisplayText` *(authoritative)*, `priceNote`, `durationMin` *(null if unprovided)*, `updatedAt` *(Firestore Timestamp)* |

### Handling Unprovided Fields (Do Not Invent)

| Field | Rule for Implementation |
| :--- | :--- |
| `salonId` | Use the deterministic IDs listed in Section 1 (`salon-01` … `salon-10`). |
| `serviceId` | Generate deterministic, unique IDs per service (e.g., `salon-01-srv-01`). |
| `priceNote` | `null` when there is no note |
| `category` | Leave `null`; **do not invent** categories not present in Figma. |
| `durationMin` | Leave `null`; **do not invent** service durations. |
| `area` | Set to `"النصيرات"` for all salons; streets such as `شارع الزهور` belong in `address`. |
| `priceMin` / `priceMax` | Optional helper fields only for future sorting/filtering—**never** used to reconstruct displayed prices. Leave `null` (never `0`) when no numeric price exists. |
| `createdAt` / `updatedAt` | Use **Firestore `Timestamp`** via `FieldValue.serverTimestamp()` on create/update. Keep `priceUpdatedAt` as the display string shown on the UI badge. |

### No Customer PII Storage
There is **NO `bookingRequests` collection** in this MVP. Customer name, phone, note, date, and time are **never** saved in Firestore, `localStorage`, analytics, or logs. Optional fields are trimmed, included in the WhatsApp message text only, and omitted completely if empty.

---

## 5. Pending Confirmations (before production)

Do not guess any of these. Update the tables only after the salon answers.

| Item | What to confirm | Done |
| :--- | :--- | :--- |
| All salons | Consent to publish the WhatsApp number and listed prices (given 16/12/2026) | [x] |
| All salons except wow center | The real WhatsApp number, checked with the owner, and that the listed prices are still correct | [ ] |
| `salon-01` البروتين | `خصم 20% مع شامبو هدية` is an offer, not a price: agree a price or display text | [ ] |
| `salon-01` offers `(بدل …)` | Still valid? Until when? | [ ] |
| `salon-06` سويت | What the service is | [ ] |
| `salon-04`, `salon-05` | Full address | [ ] |
