# GlassStudio CRM — Next.js + Supabase

Leads pipeline (New Lead → Contacted → Follow-up → Meeting → Partner), follow-ups, activity history,
GST quotations with sq.ft / running ft / Nos items, PDF download, WhatsApp share, rate list, team login.

- **Frontend:** Next.js 16 (React 19) — same UI as the first version
- **Backend:** Supabase (PostgreSQL + Auth + Realtime)
- **Security:** Row Level Security — sirf aapki team ke log data dekh/badal sakte hain

---

## Setup — step by step (lagbhag 20 minute)

### 1. Supabase project banao
1. https://supabase.com par sign up karo → **New project**
2. Name: `glassstudio-crm`, Region: **South Asia (Mumbai)**, ek strong database password rakho (kahin likh lo)
3. Project ready hone ka 1–2 minute wait karo

### 2. Database tables banao
1. Supabase mein left side **SQL Editor** → **New query**
2. `supabase/schema.sql` file ka poora content paste karo → **Run**
3. "Success. No rows returned" aana chahiye. (Dobara chalane se kuch kharab nahi hota.)

### 3. Login setup (zaroori — security ke liye)
1. **Authentication → Sign In / Providers → Email**: **"Allow new users to sign up" ko OFF** karo
   (taaki koi anjaan aadmi account na bana sake)
2. **Authentication → Users → Add user → Create new user**
   - Apna email + password daalo, **Auto Confirm User ✔** karo
3. **Authentication → URL Configuration → Site URL**: apni website ka URL daalo
   (pehle `http://localhost:3000`, baad mein Vercel/domain wala URL). Ye "Forgot password" email ke liye hai.

> ✅ Jo **sabse pehle login** karega wo automatically **Owner** ban jayega. Isliye pehla login aap khud karna.

### 4. Keys copy karo
**Project Settings → API Keys** (ya **API**) se:
- **Project URL** → `https://xxxx.supabase.co`
- **anon public** key ya **publishable** key (`sb_publishable_...`)

⚠️ **service_role / secret key kabhi bhi app mein mat daalna.**

### 5. Apne computer par chalao
Node.js 20 ya naya chahiye (https://nodejs.org).

```bash
npm install
cp .env.local.example .env.local      # Windows: copy .env.local.example .env.local
# .env.local kholo aur URL + key bharo
npm run dev
```
Browser mein kholo: http://localhost:3000 → login karo → Dashboard par **"Load sample data"** se try kar sakte ho.

### 6. Online daalo (Vercel — free)
1. Code ko GitHub par push karo (`.env.local` push nahi hogi, wo `.gitignore` mein hai)
2. https://vercel.com → **Add New → Project** → GitHub repo select karo
3. **Environment Variables** mein dono daalo:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. **Deploy**. Apna domain (jaise `crm.glassstudio.in`) Vercel → Settings → Domains mein jod sakte ho.
5. Supabase → Authentication → URL Configuration → **Site URL** ko naye URL se update karo.

---

## Staff ko add karna
1. Supabase → **Authentication → Users → Add user** (staff ka email + password, Auto Confirm ✔)
2. CRM → **Settings → Team** → wahi email daalo → **Add to team**
3. Staff ab login kar sakta hai. Hatana ho to Team mein **Remove** dabao.

Owner hi staff add/remove kar sakta hai. Staff saare leads aur quotations dekh/edit kar sakta hai.

---

## Zaroori baatein
- **Free plan:** Supabase free project 1 hafte tak use na ho to pause ho jata hai (dashboard se Restore kar sakte ho).
  Roz use karoge to dikkat nahi. Business data ke liye **Pro plan ($25/month)** lo — pause nahi hota aur daily backup milta hai.
- **Backup:** Free plan mein automatic backup nahi hai. Settings → **Export leads / quotations (CSV)** se hafte mein ek baar download kar lo.
- **Live sync:** Ek device par change karo, doosre par apne aap update ho jata hai.
- **PDF:** Quotation / Invoice → Preview & share → Download PDF. Ya **Print** → "Save as PDF".
- **Convert to Invoice:** Kisi bhi quotation ko 1-click mein Tax Invoice mein convert kar sakte ho.

---

## Files ka structure
```
app/
  layout.js        – fonts, page title
  page.js          – app ko load karta hai
  globals.css      – poora design (colors, layout, quotation print style)
lib/
  crm.js           – saari screens aur logic (leads, quotations, settings, login)
  supabase.js      – Supabase connection
supabase/
  schema.sql       – database tables, security rules, functions
```

### Common changes
- **Lead stages / sources / requirement list:** `lib/crm.js` mein upar `STATUSES`, `SOURCES`, `REQS`
  (stage badalna ho to `supabase/schema.sql` ke `leads.status` check mein bhi badlo)
- **Default rate list, terms:** `DEFAULT_SETTINGS` in `lib/crm.js` — ya seedha app ke Settings page se
- **Colors:** `app/globals.css` ke upar `:root` mein

---

## Database tables
| Table | Kya rakhta hai |
|---|---|
| `leads` | customer, phone, source, requirement, value, status, follow-up date |
| `lead_activity` | calls, notes, status changes (har lead ki history) |
| `quotations` | quote no., client, GST, discount, total, status |
| `quotation_items` | har quotation ke items (size, qty, rate) |
| `invoices` | invoice no., client, GST, discount, total, status, due date |
| `invoice_items` | har invoice ke items (size, qty, rate) |
| `settings` | business profile, bank details, rate list |
| `members` | team: kaun login karke CRM use kar sakta hai (owner / staff) |

## Aage kya jod sakte hain
- Website enquiry form ya IndiaMART se leads apne aap CRM mein
- Har staff ko leads assign karna, monthly sales report
# glass_studio_erp
