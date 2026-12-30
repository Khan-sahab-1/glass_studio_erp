/* GlassStudio CRM · client app (UI + Supabase data layer) */
import { sb, configured } from './supabase';

const SHELL=`<div id="auth" class="auth" hidden></div>
<div class="app" hidden>
  <aside class="side" aria-label="Main navigation">
    <div class="brand">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="2" y="6" width="18" height="20" rx="3" fill="#3AB3C3" opacity=".55"/><rect x="10" y="2" width="18" height="20" rx="3" fill="#BFE9EF" opacity=".55" stroke="#E6FAFC" stroke-opacity=".6"/><path d="M13 6 L18 6 L13 12 Z" fill="#fff" opacity=".7"/></svg>
      <div><b id="brandName">GlassStudio</b><small>CRM</small></div>
    </div>
    <button class="nav" data-route="dashboard"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>Dashboard</button>
    <button class="nav" data-route="leads"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c.8-3.5 3.2-5.5 6-5.5s5.2 2 6 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.6.8 2.6 2.6 3 5.2"/></svg>Leads<span class="count" id="nLeads"></span></button>
    <button class="nav" data-route="quotes"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/></svg>Quotations<span class="count" id="nQuotes"></span></button>
    <button class="nav" data-route="proformas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h4"/></svg>Proforma<span class="count" id="nProformas"></span></button>
    <button class="nav" data-route="invoices"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>Invoices<span class="count" id="nInvoices"></span></button>
    <button class="nav" data-route="settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>Settings</button>
    <div class="side-foot">
      <div class="sync"><span class="dot" id="syncDot"></span><span id="syncText">Connecting…</span></div>
      <div class="me"><span id="meEmail"></span><button class="linkbtn side-link" data-act="sign-out">Sign out</button></div>
    </div>
  </aside>
  <main id="main"></main>
</div>
<div class="scrim" id="scrim"></div>
<aside class="drawer" id="drawer" aria-label="Lead details"></aside>
<div id="modalRoot"></div>
<div class="toasts" id="toasts" role="status" aria-live="polite"></div>
<div id="catPickerMenu" class="cat-picker-pop" hidden>
  <div class="cat-picker-head">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
    <input type="search" id="catPickerSearch" class="cat-picker-search" placeholder="🔍 Search product name…" autocomplete="off">
  </div>
  <div class="cat-picker-body" id="catPickerList"></div>
</div>`;

/* ---------- Constants ---------- */
const STATUSES=['New Lead','Contacted','Follow-up','Meeting','Partner'];
const SOURCES=['Walk-in','Phone call','WhatsApp','Instagram','Facebook','Website','IndiaMART','JustDial','Architect / Interior designer','Builder / Contractor','Referral','Other'];
const REQS=['Toughened glass','Shower partition','Glass railing','Office partition','Glass door / storefront','Mirror','Lacquered glass','Frosted / etched glass','DGU / insulated glass','Facade / structural glazing','Hardware & fittings','Other'];
const KINDS={area:{label:'Area (sq.ft)',unit:'sq.ft'},rft:{label:'sq.ft',unit:'sq.ft'},running:{label:'Running ft',unit:'rft'},nos:{label:'Nos',unit:'nos'}};
const QSTAT=['Draft','Sent','Accepted','Rejected'];
const PSTAT=['Draft','Sent','Confirmed','Advance Received','Converted','Cancelled'];
const ISTAT=['Draft','Sent','Unpaid','Paid','Partially Paid','Cancelled'];
const GST={cgst:'CGST 9% + SGST 9%',igst:'IGST 18% (other state)',none:'No GST'};
const DEFAULT_SETTINGS={
  company:'GlassStudio',tagline:'Architectural Glass & Interior Systems',address:'Fair Field Colony, near Alkapur Township, Manikonda, Hyderabad, Telangana - 500089',phone:'+91 92664 72817',email:'contact@glassstudio.in',gstin:'',
  quotePrefix:'GS',proformaPrefix:'PI',invoicePrefix:'INV',quoteStart:1,proformaStart:1,invoiceStart:1,defaultGst:'cgst',defaultUnit:'ft',validityDays:15,proformaValidDays:15,dueDays:15,
  terms:'Rates are per sq.ft unless stated. Final billing as per actual site measurement.\n50% advance with order confirmation, balance before installation.\nDelivery 7–10 working days after advance and final measurement.\nToughened glass cannot be cut or drilled after toughening.\nBreakage after installation is not covered.\nThis quotation is valid for 15 days.',
  proformaTerms:'Delivery : 7 days from date of receipt of confirmation, PO and Final sizes along with fabrication drawings.\nThese glasses are custom made for you and the order cannot be altered / cancelled after confirmation.\nTransportation to be arranged by customer. we can arrange transport at actual costs to be paid by customer.\nPayment Terms : 80% Advance Payment.\nAll disputes shall be subject to Hyderabad Jurisdiction only. E & O.E',
  invoiceTerms:'Payment is due within 15 days of invoice date.\nInterest @ 18% p.a. will be charged on overdue payments.\nGoods once sold will not be taken back or exchanged.\nAll disputes are subject to local jurisdiction.',
  proformaProfile:{
    company:'GOOD LUCK GLASS WORKS',
    address:'# 1-3-12, Near Alkapur Township, Village Neknampura, Post Puppalguda, R.R. Dist. Hyderabad-500089',
    email:'goodluckglasswork@gmail.com',
    dealersFor:'DEALERS FOR : DOOR CLOSERS, HANDLES, PATCH FITTING, SLIDING, SENSOR, SLIDING DOORS, FLOOR SPRING & SHOWER CUBICLE, GLASS WORK, BEND GLASS, TOUGHENED GLASS, ACID ETCHING, AIR BRUSHING, SAND BLASTING, V-GROOVING, FUSINGS, ETC.',
    gstin:'36AIJPA8672P1ZL',
    bankName:'IDFC FIRST BANK',
    accountHolder:'GOOD LUCK GLASS WORKS',
    accountNo:'89010610015',
    ifsc:'IDFB0080217',
    footerNote:'Thanks for doing business with us. Please visit us again !!!',
    showLogo:true,
    showStamp:true
  },
  bank:{name:'',account:'',ifsc:'',branch:'',upi:'',qrImage:''},
  catalog:[
    {id:'c1',name:'Clear toughened glass 8 mm',kind:'area',rate:140},
    {id:'c2',name:'Clear toughened glass 10 mm',kind:'area',rate:175},
    {id:'c3',name:'Clear toughened glass 12 mm',kind:'area',rate:210},
    {id:'c4',name:'Frosted toughened glass 10 mm',kind:'area',rate:215},
    {id:'c5',name:'Lacquered (back-painted) glass 5 mm',kind:'area',rate:165},
    {id:'c6',name:'Mirror 5 mm with bevel',kind:'area',rate:125},
    {id:'c7',name:'Shower partition fittings set, SS 304',kind:'nos',rate:6500},
    {id:'c8',name:'Glass railing SS handrail',kind:'rft',rate:850},
    {id:'c9',name:'Patch fitting set, SS',kind:'nos',rate:3800},
    {id:'c10',name:'Floor spring (hydraulic)',kind:'nos',rate:4500},
    {id:'c11',name:'Edge polishing',kind:'rft',rate:25},
    {id:'c12',name:'Installation & labour',kind:'area',rate:30}
  ]
};

/* ---------- Helpers ---------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(v);return isFinite(n)?n:0};
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const inr=n=>'₹'+Math.round(num(n)).toLocaleString('en-IN');
const inr2=n=>num(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const short=n=>{n=num(n);if(n>=1e7)return '₹'+r2(n/1e7)+' Cr';if(n>=1e5)return '₹'+r2(n/1e5)+' L';if(n>=1e3)return '₹'+r2(n/1e3)+'k';return inr(n)};
const pad=n=>String(n).padStart(2,'0');
const isoOf=d=>{d=new Date(d);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const today=()=>isoOf(Date.now());
const addDays=(iso,n)=>{const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+n);return isoOf(d)};
const dayDiff=iso=>Math.round((new Date(iso+'T00:00:00')-new Date(today()+'T00:00:00'))/864e5);
const fmtDate=iso=>iso?new Date(iso+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—';
const fmtShort=iso=>iso?new Date(iso+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'}):'';
const ago=t=>{const s=(Date.now()-t)/1000;if(s<60)return 'just now';if(s<3600)return Math.floor(s/60)+' min ago';if(s<86400)return Math.floor(s/3600)+' h ago';if(s<86400*7)return Math.floor(s/86400)+' d ago';return fmtDate(isoOf(t))};
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clean=o=>JSON.parse(JSON.stringify(o));
const sIdx=s=>Math.max(0,STATUSES.indexOf(s));
const waPhone=p=>{let d=String(p||'').replace(/\D/g,'');if(d.length===10)d='91'+d;if(d.length===11&&d[0]==='0')d='91'+d.slice(1);return d};
function inWords(n){
  n=Math.round(num(n));if(n===0)return 'Zero';
  const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const two=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:'');
  const three=x=>{const h=Math.floor(x/100),r=x%100;return (h?a[h]+' Hundred'+(r?' ':''):'')+(r?two(r):'')};
  const out=[];const cr=Math.floor(n/1e7);n%=1e7;const lk=Math.floor(n/1e5);n%=1e5;const th=Math.floor(n/1e3);n%=1e3;
  if(cr)out.push(inWords(cr)+' Crore');if(lk)out.push(two(lk)+' Lakh');if(th)out.push(two(th)+' Thousand');if(n)out.push(three(n));
  return out.join(' ');
}
const rupeesWords=n=>'Rupees '+inWords(n)+' Only';

/* ---------- State ---------- */
const S={
  leads:{},quotes:{},proformas:{},invoices:{},settings:clean(DEFAULT_SETTINGS),mode:'loading',loaded:false,stale:false,readOnly:false,
  route:'dashboard',leadView:'board',leadQ:'',leadSrc:'',quoteQ:'',quoteSt:'',proformaQ:'',proformaSt:'',invQ:'',invSt:'',
  editing:null,editingId:null,editingOrig:null,dirty:false,drawer:null,setDraft:null,setDirty:false,
  invoicesNeedMigration:false,proformasNeedMigration:false
};

/* ---------- Store (Supabase) ---------- */
function newId(){
  if(window.crypto&&typeof window.crypto.randomUUID==='function'&&window.isSecureContext) return window.crypto.randomUUID();
  const b=window.crypto.getRandomValues(new Uint8Array(16)); b[6]=(b[6]&15)|64; b[8]=(b[8]&63)|128;
  const h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
  return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}
let pending=0, reloadTimer=null, channel=null, pollTimer=null;
function must(res){ if(res&&res.error) throw res.error; return res?res.data:null; }
async function fetchAll(table,order,asc=true){
  const out=[]; const size=1000;
  for(let from=0;;from+=size){
    const rows=must(await sb.from(table).select('*').order(order,{ascending:asc}).range(from,from+size-1))||[];
    out.push(...rows); if(rows.length<size) break;
  }
  return out;
}
const numOrBlank=v=>v===null||v===undefined||v===''?'':Number(v);
function rowToLead(r,acts){ return {id:r.id,name:r.name||'',company:r.company||'',phone:r.phone||'',email:r.email||'',city:r.city||'',source:r.source||'',requirement:r.requirement||'',value:Number(r.value)||0,status:r.status,followUp:r.follow_up||'',address:r.address||'',notes:r.notes||'',sample:!!r.sample,createdAt:Date.parse(r.created_at),updatedAt:Date.parse(r.updated_at),activity:acts||[]}; }
const LEAD_COLS={name:'name',company:'company',phone:'phone',email:'email',city:'city',source:'source',requirement:'requirement',value:'value',status:'status',followUp:'follow_up',address:'address',notes:'notes',sample:'sample'};
function leadToRow(p){ const o={}; for(const k in p){ if(LEAD_COLS[k]){ let v=p[k]; if(k==='followUp') v=v||null; else if(k==='value') v=num(v); else if(k==='sample') v=!!v; else v=v==null?'':String(v); o[LEAD_COLS[k]]=v; } } return o; }

function serializeMeta(notes, payments, job){
  let clean = (notes || '').replace(/<!--(PAYMENTS|JOB):[\s\S]*?-->/g, '').trim();
  let extra = '';
  if(payments && payments.length) extra += '\n<!--PAYMENTS:' + JSON.stringify(payments) + '-->';
  if(job && Object.keys(job).length) extra += '\n<!--JOB:' + JSON.stringify(job) + '-->';
  return clean + extra;
}

function parseMeta(rawNotes){
  const text = rawNotes || '';
  let payments = [];
  let job = { status: 'In Production', dueDate: '', notes: '' };
  const mp = text.match(/<!--PAYMENTS:([\s\S]*?)-->/);
  if(mp && mp[1]){ try { payments = JSON.parse(mp[1]); } catch(e){} }
  const mj = text.match(/<!--JOB:([\s\S]*?)-->/);
  if(mj && mj[1]){ try { job = Object.assign(job, JSON.parse(mj[1])); } catch(e){} }
  const clean = text.replace(/<!--(PAYMENTS|JOB):[\s\S]*?-->/g, '').trim();
  return { notes: clean, payments, job };
}

function docPaid(doc){
  return ((doc&&doc.payments)||[]).reduce((s,p)=>s+num(p.amount),0);
}
function docBalance(doc){
  if(!doc) return 0;
  return Math.max(0, calc(doc).total - docPaid(doc));
}

function rowToQuote(r,items){
  const m=parseMeta(r.notes);
  return {id:r.id,no:r.no,leadId:r.lead_id||'',subject:r.subject||'',client:{name:r.client_name||'',company:r.client_company||'',phone:r.client_phone||'',email:r.client_email||'',address:r.client_address||'',gstin:r.client_gstin||''},date:r.date,validTill:r.valid_till||'',unit:r.unit,gstMode:r.gst_mode,discountType:r.discount_type,discount:Number(r.discount)||0,terms:r.terms||'',notes:m.notes,payments:m.payments,job:m.job,status:r.status,total:Number(r.total)||0,sample:!!r.sample,createdAt:Date.parse(r.created_at),updatedAt:Date.parse(r.updated_at),items:(items||[]).map(i=>({desc:i.description||'',kind:i.kind,w:numOrBlank(i.w),h:numOrBlank(i.h),qty:numOrBlank(i.qty),rate:numOrBlank(i.rate)}))};
}
function quoteToRow(q,id){
  const c=q.client||{};
  return {id,no:q.no,lead_id:q.leadId||null,subject:q.subject||'',client_name:c.name||'',client_company:c.company||'',client_phone:c.phone||'',client_email:c.email||'',client_address:c.address||'',client_gstin:c.gstin||'',date:q.date,valid_till:q.validTill||null,unit:q.unit,gst_mode:q.gstMode,discount_type:q.discountType,discount:num(q.discount),terms:q.terms||'',notes:serializeMeta(q.notes,q.payments,q.job),status:q.status,total:num(q.total),sample:!!q.sample};
}

function rowToInvoice(r,items){
  const m=parseMeta(r.notes);
  return {id:r.id,no:r.no,leadId:r.lead_id||'',quoteId:r.quote_id||'',subject:r.subject||'',client:{name:r.client_name||'',company:r.client_company||'',phone:r.client_phone||'',email:r.client_email||'',address:r.client_address||'',gstin:r.client_gstin||''},date:r.date,dueDate:r.due_date||'',unit:r.unit,gstMode:r.gst_mode,discountType:r.discount_type,discount:Number(r.discount)||0,terms:r.terms||'',notes:m.notes,payments:m.payments,job:m.job,status:r.status,total:Number(r.total)||0,sample:!!r.sample,createdAt:Date.parse(r.created_at),updatedAt:Date.parse(r.updated_at),items:(items||[]).map(i=>({desc:i.description||'',kind:i.kind,w:numOrBlank(i.w),h:numOrBlank(i.h),qty:numOrBlank(i.qty),rate:numOrBlank(i.rate)}))};
}
function invoiceToRow(inv,id){
  const c=inv.client||{};
  return {id,no:inv.no,lead_id:inv.leadId||null,quote_id:inv.quoteId||null,subject:inv.subject||'',client_name:c.name||'',client_company:c.company||'',client_phone:c.phone||'',client_email:c.email||'',client_address:c.address||'',client_gstin:c.gstin||'',date:inv.date,due_date:inv.dueDate||null,unit:inv.unit,gst_mode:inv.gstMode,discount_type:inv.discountType,discount:num(inv.discount),terms:inv.terms||'',notes:serializeMeta(inv.notes,inv.payments,inv.job),status:inv.status,total:num(inv.total),sample:!!inv.sample};
}

const itemsToRows=items=>items.map(it=>({desc:it.desc,kind:it.kind,w:it.kind==='nos'?'':it.w,h:it.kind==='area'?it.h:'',qty:it.qty,rate:it.rate}));
function rowToProforma(r,items){
  const m=parseMeta(r.notes);
  return {id:r.id,no:r.no,leadId:r.lead_id||'',quoteId:r.quote_id||'',subject:r.subject||'',
    client:{name:r.client_name||'',company:r.client_company||'',phone:r.client_phone||'',email:r.client_email||'',address:r.client_address||'',gstin:r.client_gstin||''},
    shipTo:{company:r.ship_company||'',address:r.ship_address||'',phone:r.ship_phone||''},
    date:r.date,validTill:r.valid_till||'',unit:r.unit,gstMode:r.gst_mode,transport:Number(r.transport)||0,discountType:r.discount_type,discount:Number(r.discount)||0,
    terms:r.terms||'',notes:m.notes,payments:m.payments,job:m.job,status:r.status,total:Number(r.total)||0,sample:!!r.sample,
    createdAt:Date.parse(r.created_at),updatedAt:Date.parse(r.updated_at),
    items:(items||[]).map(i=>({desc:i.description||'',kind:i.kind,actualW:numOrBlank(i.actual_w),actualH:numOrBlank(i.actual_h),w:numOrBlank(i.w),h:numOrBlank(i.h),qty:numOrBlank(i.qty),rate:numOrBlank(i.rate)}))};
}
function proformaToRow(pi,id){
  const c=pi.client||{}, sh=pi.shipTo||{};
  return {id,no:pi.no,lead_id:pi.leadId||null,quote_id:pi.quoteId||null,subject:pi.subject||'',
    client_name:c.name||'',client_company:c.company||'',client_phone:c.phone||'',client_email:c.email||'',client_address:c.address||'',client_gstin:c.gstin||'',
    ship_company:sh.company||'',ship_address:sh.address||'',ship_phone:sh.phone||'',
    date:pi.date,valid_till:pi.validTill||null,unit:pi.unit,gst_mode:pi.gstMode,transport:num(pi.transport),discount_type:pi.discountType,discount:num(pi.discount),
    terms:pi.terms||'',notes:serializeMeta(pi.notes,pi.payments,pi.job),status:pi.status,total:num(pi.total),sample:!!pi.sample};
}
const proformaItemsToRows=items=>items.map(it=>({desc:it.desc,kind:it.kind,actual_w:it.kind==='nos'?'':it.actualW,actual_h:it.kind==='area'?it.actualH:'',w:it.kind==='nos'?'':it.w,h:it.kind==='area'?it.h:'',qty:it.qty,rate:it.rate}));
function dbMessage(e){
  const c=e&&e.code;
  if(c==='42501') return "you don't have permission. Ask the owner to add you to the team.";
  if(c==='23505') return 'that document number is already used.';
  if(c==='23514'){
    const m=(e&&(e.message||e.details))||'';
    if(/unit/i.test(m)) return "Unit 'ft' is not allowed in Supabase yet. Run the SQL update in Supabase SQL Editor.";
    return 'some values are not allowed: '+(m||'check constraints')+'.';
  }
  if(c==='42P01') return 'database table is missing. Run supabase/schema.sql in Supabase SQL editor.';
  if(e&&/fetch|network|Failed to/i.test(e.message||'')) return "can't reach the server. Check your internet and try again.";
  return (e&&e.message)||'something went wrong. Try again.';
}

const Store={
  async loadAll(){
    let invs=[], iitems=[], pis=[], pitems=[];
    const [leads,acts,quotes,items,set]=await Promise.all([
      fetchAll('leads','created_at'),
      fetchAll('lead_activity','created_at',false),
      fetchAll('quotations','date',false),
      fetchAll('quotation_items','position'),
      sb.from('settings').select('data').eq('id',1).maybeSingle().then(must)
    ]);
    try{
      invs=await fetchAll('invoices','date',false);
      iitems=await fetchAll('invoice_items','position');
      S.invoicesNeedMigration=false;
    }catch(e){
      if(e&&(e.code==='42P01'||/relation .* does not exist/i.test(e.message||''))){
        S.invoicesNeedMigration=true;
      }
      invs=[]; iitems=[];
    }
    try{
      pis=await fetchAll('proforma_invoices','date',false);
      pitems=await fetchAll('proforma_invoice_items','position');
      S.proformasNeedMigration=false;
    }catch(e){
      if(e&&(e.code==='42P01'||/relation .* does not exist/i.test(e.message||''))){
        S.proformasNeedMigration=true;
      }
      pis=[]; pitems=[];
    }
    const byLead={}; acts.forEach(a=>{(byLead[a.lead_id]=byLead[a.lead_id]||[]).push({at:Date.parse(a.created_at),kind:a.kind,text:a.body});});
    const byQ={}; items.forEach(i=>{(byQ[i.quotation_id]=byQ[i.quotation_id]||[]).push(i);});
    const byInv={}; (iitems||[]).forEach(i=>{(byInv[i.invoice_id]=byInv[i.invoice_id]||[]).push(i);});
    const byPi={}; (pitems||[]).forEach(i=>{(byPi[i.proforma_id]=byPi[i.proforma_id]||[]).push(i);});
    const L={}; leads.forEach(r=>{L[r.id]=rowToLead(r,byLead[r.id]);});
    const Q={}; quotes.forEach(r=>{Q[r.id]=rowToQuote(r,byQ[r.id]);});
    const Inv={}; (invs||[]).forEach(r=>{Inv[r.id]=rowToInvoice(r,byInv[r.id]);});
    const Pi={}; (pis||[]).forEach(r=>{Pi[r.id]=rowToProforma(r,byPi[r.id]);});
    S.leads=L; S.quotes=Q; S.proformas=Pi; S.invoices=Inv;
    const rawSet=set&&set.data?set.data:{};
    S.settings=Object.assign(clean(DEFAULT_SETTINGS),rawSet);
    S.settings.proformaProfile=Object.assign(clean(DEFAULT_SETTINGS.proformaProfile),rawSet.proformaProfile||{});
    S.settings.bank=Object.assign(clean(DEFAULT_SETTINGS.bank),rawSet.bank||{});
    (S.settings.catalog||[]).forEach((c,i)=>{ if(!c.id) c.id='c'+(i+1); });
    S.loaded=true; S.stale=false; S.lastError='';
    try{ localStorage.setItem('glassstudio_settings', JSON.stringify(S.settings)); }catch(x){}
  },
  scheduleReload(ms=450){
    clearTimeout(reloadTimer);
    reloadTimer=setTimeout(async()=>{
      if(pending>0){ Store.scheduleReload(300); return; }
      try{ await Store.loadAll(); }catch(e){ S.stale=true; S.lastError=dbMessage(e); console.error('[GlassStudio] Load failed:',e); }
      onData(true);
    },ms);
  },
  subscribe(){
    if(channel) return;
    channel=sb.channel('crm-live')
      .on('postgres_changes',{event:'*',schema:'public'},()=>Store.scheduleReload())
      .subscribe((status,err)=>{
        if(status==='SUBSCRIBED'){ S.live=true; Store.stopPolling(); if(S.stale) Store.scheduleReload(50); syncBadge(); }
        else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
          if(err) console.warn('[GlassStudio] Live updates unavailable:',err);
          S.live=false; Store.startPolling(); syncBadge();
        }
      });
  },
  startPolling(){ if(pollTimer) return; pollTimer=setInterval(()=>{ if(document.visibilityState!=='hidden') Store.scheduleReload(0); },20000); },
  stopPolling(){ if(pollTimer){ clearInterval(pollTimer); pollTimer=null; } },
  unsubscribe(){ Store.stopPolling(); if(channel){ sb.removeChannel(channel); channel=null; } },
  async run(fn){
    pending++; syncBadge();
    try{ await fn(); return true; }
    catch(e){ toast("Couldn't save: "+dbMessage(e),'err'); Store.scheduleReload(50); return false; }
    finally{ pending--; syncBadge(); }
  },
  put(coll,id,obj){
    obj=clean(obj); S.settings=Object.assign(clean(DEFAULT_SETTINGS),obj); softRefresh();
    return this.run(async()=>must(await sb.from('settings').upsert({id:1,data:obj})));
  },
  del(coll,id){
    delete S[coll][id]; softRefresh();
    const table=coll==='quotes'?'quotations':coll==='proformas'?'proforma_invoices':coll==='invoices'?'invoices':'leads';
    return this.run(async()=>must(await sb.from(table).delete().eq('id',id)));
  }
};

let rafPending=false;
function softRefresh(){ if(rafPending)return; rafPending=true; requestAnimationFrame(()=>{ rafPending=false; syncBadge(); if(['dashboard','leads','quotes','proformas','invoices'].includes(S.route)) renderBody(); }); }
function syncBadge(){
  const dot=$('#syncDot'),t=$('#syncText'); if(!dot)return;
  dot.className='dot';
  if(!S.loaded){t.textContent='Connecting…';}
  else if(S.stale){dot.classList.add('bad');t.textContent="Can't reach server";}
  else if(pending>0){dot.classList.add('warn');t.textContent='Saving…';}
  else if(S.live===false){dot.classList.add('ok');t.textContent='All changes saved · refreshes every 20s';}
  else {dot.classList.add('ok');t.textContent='Live · all changes saved';}
  $('#brandName').textContent=S.settings.company||'GlassStudio';
  const open=Object.values(S.leads).filter(l=>l.status!=='Partner').length;
  $('#nLeads').textContent=open||'';
  $('#nQuotes').textContent=Object.keys(S.quotes).length||'';
  const nPi=$('#nProformas'); if(nPi) nPi.textContent=Object.keys(S.proformas||{}).length||'';
  const nInv=$('#nInvoices'); if(nInv) nInv.textContent=Object.keys(S.invoices||{}).length||'';
  const me=$('#meEmail'); if(me) me.textContent=S.me?S.me.email:'';
}

function onData(settingsOnly){
  syncBadge();
  if(!S.rendered){ render(); return; }
  if(['dashboard','leads','quotes','proformas','invoices'].includes(S.route)) renderBody();
  if(S.route==='settings'&&!S.setDirty&&settingsOnly){ S.setDraft=clean(S.settings); render(); }
  if(S.drawer&&!S.leads[S.drawer]&&S.loaded&&!S.stale) closeDrawer();
}

/* ---------- Toast / modal ---------- */
function toast(msg,kind){
  const el=document.createElement('div'); el.className='toast'+(kind==='err'?' err':''); el.textContent=msg;
  $('#toasts').appendChild(el); setTimeout(()=>el.remove(),kind==='err'?5200:2800);
}
function showModal(html,cls=''){
  $('#modalRoot').innerHTML=`<div class="modal-wrap" data-act="modal-bg"><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
  const f=$('#modalRoot input:not([type=hidden]),#modalRoot select,#modalRoot textarea'); if(f) setTimeout(()=>f.focus(),30);
}
function closeModal(){ $('#modalRoot').innerHTML=''; }
let confirmResolve=null;
function confirmBox(title,msg,ok='Confirm',danger=false){
  return new Promise(res=>{
    confirmResolve=res;
    showModal(`<div class="modal-h"><h2>${esc(title)}</h2></div><div class="modal-b"><p style="margin:0">${esc(msg)}</p></div>
    <div class="modal-f"><button class="btn" data-act="confirm-no">Cancel</button><button class="btn ${danger?'danger':'primary'}" data-act="confirm-yes">${esc(ok)}</button></div>`,'sm');
  });
}

/* ---------- Leads logic ---------- */
function createLead(f){
  const id=newId(); const now=Date.now();
  const l={name:f.name.trim(),company:f.company||'',phone:f.phone||'',email:f.email||'',city:f.city||'',source:f.source||'',requirement:f.requirement||'',
    value:num(f.value),status:f.status||'New Lead',followUp:f.followUp||'',address:'',notes:f.notes||'',createdAt:now,updatedAt:now,
    activity:[{at:now,kind:'created',text:'Lead created'+(f.source?' · '+f.source:'')}]};
  S.leads[id]=Object.assign({},l,{id}); softRefresh();
  Store.run(async()=>{
    must(await sb.from('leads').insert(Object.assign({id},leadToRow(l))));
    must(await sb.from('lead_activity').insert({lead_id:id,kind:'created',body:l.activity[0].text}));
  });
  return id;
}
/* ---------- CSV import ----------
   Reads a CSV with a heading row (Excel / Google Sheets / IndiaMART / JustDial export,
   or this CRM's own "Export CSV"), maps columns by heading, and skips leads that
   already exist (same phone — last 10 digits — or same email). */
const IMP_FIELDS=[ // first matching alias wins; exact match is tried before "contains"
  ['company',['company','companyname','sendercompany','firm','firmname','organisation','organization','business','businessname','shopname','dealername']],
  ['name',['name','fullname','customername','sendername','contactname','contactperson','clientname','leadname','buyername','personname','ownername','firstname']],
  ['phone',['phone','mobile','mobileno','mobilenumber','mobilephone','phonenumber','phoneno','contactno','contactnumber','sendermobile','sendermobileno','whatsapp','cell','contact','number']],
  ['email',['email','emailid','emailaddress','senderemail','mail']],
  ['address',['address','senderaddress','fulladdress','fulllocationaddress','fulllocation']],
  ['city',['city','sendercity','primaryarea','area','locality','location','town','district']],
  ['requirement',['requirement','productname','queryproductname','product','service','subject','category','enquiryfor']],
  ['notes',['notes','note','message','querymessage','remarks','remark','comment','comments','description','enquiry','query']],
  ['website',['website','web','url','site']],
  ['value',['value','amount','budget','dealvalue']],
  ['source',['source','leadsource']],
  ['status',['status','stage','leadstatus']],
  ['followUp',['nextfollowup','followup','followupdate']]
];
const impKey=k=>String(k||'').toLowerCase().replace(/^.*:/,'').replace(/[^a-z0-9]/g,'');
function impMapRecord(obj){ // obj: {rawKey:value}
  const keys=Object.keys(obj).map(k=>[impKey(k),String(obj[k]??'').replace(/\s+/g,' ').trim()]).filter(([k,v])=>k&&v);
  const used=new Set(), out={};
  for(const [field,aliases] of IMP_FIELDS){
    let hit=null;
    for(const a of aliases){ hit=keys.find(([k])=>!used.has(k)&&k===a); if(hit) break; }
    if(!hit) for(const a of aliases){ if(a.length<4) continue; hit=keys.find(([k])=>!used.has(k)&&k.includes(a)); if(hit) break; }
    if(hit){ used.add(hit[0]); out[field]=hit[1]; }
  }
  const last=keys.find(([k])=>k==='lastname'||k==='surname');
  if(last&&out.name&&!out.name.includes(last[1])) out.name+=' '+last[1];
  return out;
}
function csvParse(text){ // RFC 4180: quoted fields, "" escapes, newlines inside quotes
  text=String(text).replace(/^﻿/,'');
  const first=text.split(/\r?\n/,1)[0];
  const cnt=ch=>first.split(ch).length;
  const d=[',',';','\t'].sort((x,y)=>cnt(y)-cnt(x))[0]; // delimiter = most common in heading row
  const rows=[]; let row=[], f='', q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){ if(c==='"'){ if(text[i+1]==='"'){ f+='"'; i++; } else q=false; } else f+=c; }
    else if(c==='"'&&f==='') q=true;
    else if(c===d){ row.push(f); f=''; }
    else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n') i++; row.push(f); rows.push(row); row=[]; f=''; }
    else f+=c;
  }
  if(f!==''||row.length){ row.push(f); rows.push(row); }
  return rows.filter(r=>r.some(v=>v.trim()));
}
function tableRecords(rows){
  rows=rows.filter(r=>r.some(v=>String(v??'').trim()));
  const score=r=>Object.keys(impMapRecord(Object.fromEntries(r.map(h=>[String(h??''),'x'])))).length;
  let hi=0; rows.slice(0,30).forEach((r,i)=>{ if(score(r)>score(rows[hi])) hi=i; });
  if(rows.length<hi+2) throw new Error('This file has no data rows under the headings (Name, Phone, …).');
  const head=rows[hi].map(h=>String(h??'').trim());
  return rows.slice(hi+1).map(r=>{ const o={}; head.forEach((h,i)=>{ if(h&&!(h in o)) o[h]=r[i]==null?'':String(r[i]); }); return o; });
}
const csvRecords=text=>tableRecords(csvParse(text));
/* Minimal .xlsx reader: an .xlsx is a zip of XML files. Reads the first sheet,
   using the browser's DecompressionStream — no extra library. */
async function unzip(buf){
  const u8=new Uint8Array(buf), dv=new DataView(buf);
  let eocd=-1; for(let i=u8.length-22;i>=Math.max(0,u8.length-65558);i--){ if(dv.getUint32(i,true)===0x06054b50){ eocd=i; break; } }
  if(eocd<0) throw new Error('This is not a valid .xlsx file.');
  const n=dv.getUint16(eocd+10,true); let p=dv.getUint32(eocd+16,true); const files={};
  for(let k=0;k<n;k++){
    if(dv.getUint32(p,true)!==0x02014b50) break;
    const method=dv.getUint16(p+10,true), size=dv.getUint32(p+20,true), nl=dv.getUint16(p+28,true), el=dv.getUint16(p+30,true), cl=dv.getUint16(p+32,true), off=dv.getUint32(p+42,true);
    const name=new TextDecoder().decode(u8.subarray(p+46,p+46+nl));
    files[name]={method,size,off}; p+=46+nl+el+cl;
  }
  return async name=>{
    const f=files[name]; if(!f) return null;
    const start=f.off+30+dv.getUint16(f.off+26,true)+dv.getUint16(f.off+28,true);
    const data=u8.subarray(start,start+f.size);
    if(f.method===0) return new TextDecoder().decode(data);
    if(f.method!==8) throw new Error('Unsupported .xlsx compression.');
    if(typeof DecompressionStream==='undefined') throw new Error('This browser cannot read .xlsx. Update the browser, or save the file as CSV.');
    return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
}
const excelDate=v=>{ const n=Number(v); if(!/^\d{5}(\.\d+)?$/.test(String(v))||n<30000||n>80000) return v; return new Date(Math.round((n-25569)*864e5)).toISOString().slice(0,10); };
async function xlsxSheets(buf){
  const read=await unzip(buf);
  const xml=t=>t?new DOMParser().parseFromString(t,'application/xml'):null;
  const kids=(el,tag)=>[...el.getElementsByTagNameNS('*',tag)];
  let paths=[];
  const wb=xml(await read('xl/workbook.xml')), rels=xml(await read('xl/_rels/workbook.xml.rels'));
  if(wb&&rels) for(const sh of kids(wb,'sheet')){
    const rid=sh.getAttribute('r:id')||[...sh.attributes].find(a=>a.localName==='id')?.value;
    const rel=rid&&kids(rels,'Relationship').find(r=>r.getAttribute('Id')===rid);
    if(rel){ const t=rel.getAttribute('Target'); paths.push(t.startsWith('/')?t.slice(1):'xl/'+t.replace(/^\.\//,'')); }
  }
  if(!paths.length) paths=['xl/worksheets/sheet1.xml'];
  const ssDoc=xml(await read('xl/sharedStrings.xml'));
  const shared=ssDoc?kids(ssDoc,'si').map(si=>kids(si,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')):[];
  const sheets=[];
  for(const path of paths){ const sh=xml(await read(path)); if(sh) sheets.push(sh); }
  if(!sheets.length) throw new Error('Could not find a sheet in this .xlsx file.');
  const colIdx=ref=>{ let c=0; for(const ch of String(ref).replace(/\d+$/,'')) c=c*26+ch.charCodeAt(0)-64; return c-1; };
  return sheets.map(sheet=>kids(sheet,'row').map(row=>{
    const out=[];
    kids(row,'c').forEach((c,i)=>{
      const t=c.getAttribute('t'), v=kids(c,'v')[0], r=c.getAttribute('r');
      let val=t==='s'?(shared[+(v&&v.textContent)]??''):t==='inlineStr'?kids(c,'t').map(x=>x.textContent).join(''):v?v.textContent:'';
      if(t==='b') val=val==='1'?'TRUE':'FALSE';
      out[r?colIdx(r):i]=val;
    });
    return Array.from(out,v=>v??'');
  }));
}
const phoneKey=p=>{ for(const part of String(p||'').split(/[,;/|]|\s{2,}/)){ const d=part.replace(/\D/g,''); if(d.length>=10) return d.slice(-10); } const d=String(p||'').replace(/\D/g,''); return d.length>=10?d.slice(-10):''; };
const nameKey=l=>(String(l.name||'')+'|'+String(l.company||'')).toLowerCase().replace(/[^a-z0-9|]/g,'');
function impPlan(records){
  const phones=new Set(), emails=new Set(), names=new Set();
  for(const l of Object.values(S.leads)){ const k=phoneKey(l.phone); if(k) phones.add(k); if(l.email) emails.add(l.email.toLowerCase().trim()); names.add(nameKey(l)); }
  const fresh=[], dups=[], bad=[];
  for(const r of records){
    const m=impMapRecord(r);
    if(!m.name) m.name=m.company||m.phone||m.email||'';
    if(/^\d+$/.test(m.name)&&!m.phone&&!m.email){ bad.push(m); continue; } // e.g. only an S.No
    if(!m.name){ bad.push(m); continue; }
    const pk=phoneKey(m.phone), em=(m.email||'').toLowerCase(), nk=nameKey(m);
    if((pk&&phones.has(pk))||(em&&emails.has(em))||(!pk&&!em&&names.has(nk))){ dups.push(m); continue; }
    if(pk) phones.add(pk); if(em) emails.add(em); names.add(nk); // also catches repeats inside the same file
    fresh.push(m);
  }
  return {fresh,dups,bad};
}
let impPending=null;
async function csvImportFile(file){
  if(!file) return;
  if(file.size>15*1024*1024){ toast('File is too big (max 15 MB).','err'); return; }
  let plan;
  try{
    const isX=/\.xlsx$/i.test(file.name);
    if(/\.xls$/i.test(file.name)) throw new Error('Old .xls files are not supported. In Excel, use Save As → .xlsx or CSV.');
    if(isX){
      let err=null;
      for(const rows of await xlsxSheets(await file.arrayBuffer())){
        let p; try{ p=impPlan(tableRecords(rows)); }catch(e){ err=e; continue; }
        if(!plan||p.fresh.length+p.dups.length>plan.fresh.length+plan.dups.length) plan=p;
      }
      if(!plan) throw err||new Error('No data found in this file.');
    } else plan=impPlan(csvRecords(await file.text()));
  }
  catch(e){ toast(e.message||'Could not read this file.','err'); return; }
  const {fresh,dups,bad}=plan;
  if(!fresh.length&&!dups.length){ toast('No leads found. The file needs columns like Name, Phone, Email.','err'); return; }
  impPending=fresh;
  const row=m=>`<tr><td>${esc(m.name)}</td><td>${esc(m.phone||'')}</td><td>${esc(m.email||'')}</td><td>${esc(m.city||'')}</td><td>${esc(m.requirement||'')}</td></tr>`;
  showModal(`<div class="modal-h"><h2>Import leads</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div>
  <div class="modal-b">
    <div class="banner"><span class="grow"><b>${fresh.length}</b> new lead${fresh.length===1?'':'s'} will be added · <b>${dups.length}</b> already in CRM (skipped)${bad.length?` · <b>${bad.length}</b> empty / without name (skipped)`:''}</span></div>
    ${fresh.length?`<label class="field" style="max-width:300px"><span>Source (for leads that have none in the file)</span><select id="impSource">${SOURCES.map(x=>`<option ${x==='Other'?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
    <div class="tbl-wrap" style="margin-top:12px;max-height:320px;overflow:auto"><table class="t"><thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>City</th><th>Requirement</th></tr></thead><tbody>${fresh.slice(0,200).map(row).join('')}</tbody></table></div>
    ${fresh.length>200?`<p class="muted" style="font-size:12.5px">…and ${fresh.length-200} more</p>`:''}`:''}
    ${dups.length?`<details style="margin-top:12px"><summary class="muted" style="cursor:pointer;font-size:13px">Show ${dups.length} skipped duplicate${dups.length===1?'':'s'}</summary><div class="tbl-wrap" style="margin-top:8px;max-height:220px;overflow:auto"><table class="t"><tbody>${dups.slice(0,200).map(row).join('')}</tbody></table></div></details>`:''}
  </div>
  <div class="modal-f"><button class="btn" data-act="close-modal">Cancel</button>${fresh.length?`<button class="btn primary" data-act="csv-import-go">Import ${fresh.length} lead${fresh.length===1?'':'s'}</button>`:''}</div>`);
}
async function csvImportGo(btn){
  const list=impPending; if(!list||!list.length) return;
  const src=($('#impSource')||{}).value||'Other';
  btn.disabled=true; btn.textContent='Importing…';
  const now=Date.now(); const items=[];
  for(const m of list){
    const id=newId();
    const l={name:m.name.slice(0,200),company:m.company||'',phone:m.phone||'',email:m.email||'',city:m.city||'',source:m.source||src,requirement:m.requirement||'',
      value:num(String(m.value||'').replace(/[^0-9.]/g,'')),status:STATUSES.includes(m.status)?m.status:'New Lead',followUp:(fu=>/^\d{4}-\d{2}-\d{2}$/.test(fu)?fu:'')(String(excelDate(m.followUp||''))),address:m.address||'',notes:[m.notes,m.website?'Website: '+m.website:''].filter(Boolean).join('\n'),createdAt:now,updatedAt:now,
      activity:[{at:now,kind:'created',text:'Lead imported from file · '+(m.source||src)}]};
    items.push([id,l]);
  }
  const ok=await Store.run(async()=>{
    for(let i=0;i<items.length;i+=500){
      const chunk=items.slice(i,i+500);
      must(await sb.from('leads').insert(chunk.map(([id,l])=>Object.assign({id},leadToRow(l)))));
      must(await sb.from('lead_activity').insert(chunk.map(([id,l])=>({lead_id:id,kind:'created',body:l.activity[0].text}))));
    }
  });
  impPending=null; closeModal();
  if(ok){ for(const [id,l] of items) S.leads[id]=Object.assign({},l,{id}); softRefresh(); toast(items.length+' lead'+(items.length===1?'':'s')+' imported'); }
  else Store.scheduleReload(50);
}
function updateLead(id,patch,act,kind){
  const cur=S.leads[id]; if(!cur)return;
  const n=Object.assign({},cur,patch,{updatedAt:Date.now()});
  if(act) n.activity=[{at:Date.now(),kind:kind||'note',text:act}].concat(cur.activity||[]);
  S.leads[id]=n; softRefresh();
  const row=leadToRow(patch);
  Store.run(async()=>{
    if(Object.keys(row).length) must(await sb.from('leads').update(row).eq('id',id));
    else if(act) must(await sb.from('leads').update({updated_at:new Date().toISOString()}).eq('id',id));
    if(act) must(await sb.from('lead_activity').insert({lead_id:id,kind:kind||'note',body:act}));
  });
}
function setStatus(id,s){
  const l=S.leads[id]; if(!l||l.status===s)return;
  updateLead(id,{status:s},`Status: ${l.status} → ${s}`,'status');
  toast(`${l.name} moved to ${s}`);
}

/* ---------- Calculations ---------- */
function measure(it,unit){
  const q=num(it.qty);
  if(it.kind==='area'){
    const w=num(it.w)||num(it.actualW),h=num(it.h)||num(it.actualH);
    const sq=unit==='in'?(w*h)/144:unit==='mm'?(w*h)/92903.04:(w*h);
    return r2(sq*q);
  }
  if(it.kind==='rft'||it.kind==='running'){
    const l=num(it.w)||num(it.actualW);
    const ft=unit==='in'?l/12:unit==='mm'?l/304.8:l;
    return r2(ft*q);
  }
  return r2(q);
}
function calc(doc){
  const rows=(doc.items||[]).map(it=>{const m=measure(it,doc.unit);return {m,amt:r2(m*num(it.rate))}});
  const itemsSub=r2(rows.reduce((s,r)=>s+r.amt,0));
  const transport=r2(num(doc.transport));
  const sub=r2(itemsSub+transport);
  const disc=doc.discountType==='flat'?Math.min(sub,num(doc.discount)):r2(itemsSub*num(doc.discount)/100);
  const taxable=r2(Math.max(0,sub-disc));
  let cgst=0,sgst=0,igst=0;
  if(doc.gstMode==='cgst'){cgst=r2(taxable*.09);sgst=r2(taxable*.09);} else if(doc.gstMode==='igst'){igst=r2(taxable*.18);}
  const gross=r2(taxable+cgst+sgst+igst); const total=Math.round(gross); const ro=r2(total-gross);
  return {rows,itemsSub,transport,sub,disc,taxable,cgst,sgst,igst,ro,total};
}
function fyOf(iso){ const d=new Date(iso+'T00:00:00'); const y=d.getFullYear(),m=d.getMonth()+1; const f=m>=4?y:y-1; return String(f).slice(2)+'-'+String(f+1).slice(2); }

function nextQuoteNo(iso){
  const pre=(S.settings.quotePrefix||'GS')+'/'+fyOf(iso)+'/';
  let max=Math.max(0,(num(S.settings.quoteStart)||1)-1);
  Object.values(S.quotes).forEach(q=>{ if(q.no&&q.no.startsWith(pre)){ const n=parseInt(q.no.slice(pre.length),10); if(n>max)max=n; } });
  return pre+String(max+1).padStart(3,'0');
}
function nextProformaNo(iso){
  const pre=(S.settings.proformaPrefix||'PI')+'/'+fyOf(iso)+'/';
  let max=Math.max(0,(num(S.settings.proformaStart)||1)-1);
  Object.values(S.proformas||{}).forEach(pi=>{ if(pi.no&&pi.no.startsWith(pre)){ const n=parseInt(pi.no.slice(pre.length),10); if(n>max)max=n; } });
  return pre+String(max+1).padStart(3,'0');
}
function nextInvoiceNo(iso){
  const pre=(S.settings.invoicePrefix||'INV')+'/'+fyOf(iso)+'/';
  let max=Math.max(0,(num(S.settings.invoiceStart)||1)-1);
  Object.values(S.invoices||{}).forEach(inv=>{ if(inv.no&&inv.no.startsWith(pre)){ const n=parseInt(inv.no.slice(pre.length),10); if(n>max)max=n; } });
  return pre+String(max+1).padStart(3,'0');
}

const blankItem=()=>({desc:'',kind:'area',w:'',h:'',qty:1,rate:''});
const blankProformaItem=()=>({desc:'',kind:'area',actualW:'',actualH:'',w:'',h:'',qty:1,rate:''});

function newQuote(leadId){
  const d=today(); const l=leadId?S.leads[leadId]:null;
  return {no:nextQuoteNo(d),leadId:leadId||'',subject:l?l.requirement||'':'',
    client:{name:l?l.name:'',company:l?l.company:'',phone:l?l.phone:'',email:l?l.email:'',address:l?(l.address||l.city||''):'',gstin:''},
    date:d,validTill:addDays(d,num(S.settings.validityDays)||15),unit:S.settings.defaultUnit||'ft',gstMode:S.settings.defaultGst||'cgst',discountType:'pct',discount:0,
    items:[blankItem()],terms:S.settings.terms||DEFAULT_SETTINGS.terms,notes:'',payments:[],job:{status:'In Production',dueDate:'',notes:''},status:'Draft'};
}

function newProforma(leadId,quoteId){
  const d=today(); const l=leadId?S.leads[leadId]:null; const q=quoteId?S.quotes[quoteId]:null;
  if(q){
    return {
      no:nextProformaNo(d),leadId:q.leadId||leadId||'',quoteId:q.id||'',subject:q.subject||'',
      client:clean(q.client||{}),
      shipTo:{company:(q.client&&q.client.company)||'',address:(q.client&&q.client.address)||'',phone:(q.client&&q.client.phone)||''},
      date:d,validTill:addDays(d,num(S.settings.proformaValidDays)||15),
      unit:q.unit||S.settings.defaultUnit||'ft',gstMode:q.gstMode||'cgst',transport:0,discountType:q.discountType||'pct',discount:q.discount||0,
      items:(q.items&&q.items.length?q.items:[blankItem()]).map(it=>({desc:it.desc||'',kind:it.kind||'area',actualW:it.w??'',actualH:it.h??'',w:it.w??'',h:it.h??'',qty:it.qty??1,rate:it.rate??''})),
      terms:S.settings.proformaTerms||DEFAULT_SETTINGS.proformaTerms,
      notes:q.notes||'',payments:clean(q.payments||[]),job:clean(q.job||{status:'In Production',dueDate:'',notes:''}),status:'Draft'
    };
  }
  return {
    no:nextProformaNo(d),leadId:leadId||'',quoteId:'',subject:l?l.requirement||'':'',
    client:{name:l?l.name:'',company:l?l.company:'',phone:l?l.phone:'',email:l?l.email:'',address:l?(l.address||l.city||''):'',gstin:''},
    shipTo:{company:l?l.company:'',address:l?(l.address||l.city||''):'',phone:l?l.phone:''},
    date:d,validTill:addDays(d,num(S.settings.proformaValidDays)||15),unit:S.settings.defaultUnit||'ft',gstMode:S.settings.defaultGst||'cgst',transport:0,discountType:'pct',discount:0,
    items:[blankProformaItem()],terms:S.settings.proformaTerms||DEFAULT_SETTINGS.proformaTerms,notes:'',payments:[],job:{status:'In Production',dueDate:'',notes:''},status:'Draft'
  };
}

function newInvoice(leadId,quoteId,proformaId){
  const d=today(); const l=leadId?S.leads[leadId]:null; const q=quoteId?S.quotes[quoteId]:null;
  const pi=proformaId?(S.proformas||{})[proformaId]:null;
  if(pi){
    const items=(pi.items&&pi.items.length?pi.items:[blankItem()]).map(it=>({
      desc:it.desc||'',kind:it.kind||'area',
      w:(it.w!==''&&it.w!=null)?it.w:(it.actualW??''),
      h:(it.h!==''&&it.h!=null)?it.h:(it.actualH??''),
      qty:it.qty??1,rate:it.rate??''
    }));
    if(num(pi.transport)>0) items.push({desc:'Transport Charges',kind:'nos',w:'',h:'',qty:1,rate:num(pi.transport)});
    return {
      no:nextInvoiceNo(d),leadId:pi.leadId||leadId||'',quoteId:pi.quoteId||'',subject:pi.subject||'',
      client:clean(pi.client||{}),date:d,dueDate:addDays(d,num(S.settings.dueDays)||15),
      unit:pi.unit||S.settings.defaultUnit||'ft',gstMode:pi.gstMode||'cgst',discountType:pi.discountType||'pct',discount:pi.discount||0,
      items,
      terms:S.settings.invoiceTerms||DEFAULT_SETTINGS.invoiceTerms,
      notes:pi.notes||'',payments:clean(pi.payments||[]),job:clean(pi.job||{status:'In Production',dueDate:'',notes:''}),status:'Draft'
    };
  }
  if(q){
    return {
      no:nextInvoiceNo(d),leadId:q.leadId||leadId||'',quoteId:q.id||'',subject:q.subject||'',
      client:clean(q.client||{}),date:d,dueDate:addDays(d,num(S.settings.dueDays)||15),
      unit:q.unit||S.settings.defaultUnit||'ft',gstMode:q.gstMode||'cgst',discountType:q.discountType||'pct',discount:q.discount||0,
      items:clean(q.items&&q.items.length?q.items:[blankItem()]),
      terms:S.settings.invoiceTerms||DEFAULT_SETTINGS.invoiceTerms,
      notes:q.notes||'',payments:clean(q.payments||[]),job:clean(q.job||{status:'In Production',dueDate:'',notes:''}),status:'Draft'
    };
  }
  return {
    no:nextInvoiceNo(d),leadId:leadId||'',quoteId:'',subject:l?l.requirement||'':'',
    client:{name:l?l.name:'',company:l?l.company:'',phone:l?l.phone:'',email:l?l.email:'',address:l?(l.address||l.city||''):'',gstin:''},
    date:d,dueDate:addDays(d,num(S.settings.dueDays)||15),unit:S.settings.defaultUnit||'ft',gstMode:S.settings.defaultGst||'cgst',discountType:'pct',discount:0,
    items:[blankItem()],terms:S.settings.invoiceTerms||DEFAULT_SETTINGS.invoiceTerms,notes:'',payments:[],job:{status:'In Production',dueDate:'',notes:''},status:'Draft'
  };
}

function sizeText(it,unit){
  const u=unit==='in'?'in':unit==='mm'?'mm':'ft';
  const w=num(it.w)||num(it.actualW), h=num(it.h)||num(it.actualH);
  if(it.kind==='area'&&(w||h)) return `${w} × ${h} ${u}`;
  if((it.kind==='rft'||it.kind==='running')&&w) return `L ${w} ${u}`;
  return '';
}

/* ---------- Router ---------- */
const ROUTES=['dashboard','leads','quotes','proformas','invoices','settings'];
function go(route){
  if(S.route==='quote'&&S.dirty){ confirmBox('Leave without saving?','Your changes to this quotation will be lost.','Leave','danger').then(ok=>{ if(ok){ S.dirty=false; go(route);} }); return; }
  if(S.route==='proforma'&&S.dirty){ confirmBox('Leave without saving?','Your changes to this proforma invoice will be lost.','Leave','danger').then(ok=>{ if(ok){ S.dirty=false; go(route);} }); return; }
  if(S.route==='invoice'&&S.dirty){ confirmBox('Leave without saving?','Your changes to this invoice will be lost.','Leave','danger').then(ok=>{ if(ok){ S.dirty=false; go(route);} }); return; }
  if(S.route==='settings'&&S.setDirty&&route!=='settings'){ confirmBox('Leave without saving?','Your settings changes will be lost.','Leave','danger').then(ok=>{ if(ok){ S.setDirty=false; go(route);} }); return; }
  S.route=route; if(route==='settings'){ S.setDraft=clean(S.settings); S.setDirty=false; loadTeam(); }
  try{ if(ROUTES.includes(route)&&location.hash!=='#'+route) history.replaceState(null,'','#'+route); }catch(e){}
  render(); $('#main').scrollTop=0;
}
window.addEventListener('hashchange',()=>{ const h=location.hash.slice(1); if(ROUTES.includes(h)&&h!==S.route&&S.route!=='quote'&&S.route!=='proforma'&&S.route!=='invoice') go(h); });

/* ---------- Render ---------- */
function render(){
  $$('.nav').forEach(b=>b.classList.toggle('on',
    b.dataset.route===S.route ||
    (S.route==='quote'&&b.dataset.route==='quotes') ||
    (S.route==='proforma'&&b.dataset.route==='proformas') ||
    (S.route==='invoice'&&b.dataset.route==='invoices')
  ));
  const m=$('#main');
  if(S.mode==='loading'||(S.mode==='cloud'&&!S.loaded)){ m.innerHTML='<div class="loading">Loading your CRM…</div>'; S.rendered=false; return; }
  S.rendered=true;
  if(S.route==='dashboard') m.innerHTML=`<div id="body"></div>`;
  else if(S.route==='leads') m.innerHTML=vLeadsShell();
  else if(S.route==='quotes') m.innerHTML=vQuotesShell();
  else if(S.route==='quote') m.innerHTML=vQuote();
  else if(S.route==='proformas') m.innerHTML=vProformasShell();
  else if(S.route==='proforma') m.innerHTML=vProforma();
  else if(S.route==='invoices') m.innerHTML=vInvoicesShell();
  else if(S.route==='invoice') m.innerHTML=vInvoice();
  else if(S.route==='settings') m.innerHTML=vSettings();
  renderBody();
}
function renderBody(){
  const b=$('#body'); if(!b)return;
  if(S.route==='dashboard') b.innerHTML=vDashboard();
  else if(S.route==='leads') b.innerHTML=S.leadView==='board'?vBoard():vLeadList();
  else if(S.route==='quotes') b.innerHTML=vQuoteList();
  else if(S.route==='proformas') b.innerHTML=vProformaList();
  else if(S.route==='invoices') b.innerHTML=vInvoiceList();
}
function statusBanner(){
  if(S.stale) return `<div class="banner warn"><span class="grow"><b>Couldn't load data from Supabase.</b> ${S.lastError?'Reason: '+esc(S.lastError):'Check your internet connection.'}</span><button class="btn sm" data-act="reload-data">Retry now</button></div>`;
  if(S.invoicesNeedMigration) return `<div class="banner warn"><span class="grow"><b>Invoices table is not yet created in Supabase.</b> Run the updated <code>supabase/schema.sql</code> in your Supabase SQL Editor to enable invoices.</span></div>`;
  if(S.proformasNeedMigration) return `<div class="banner warn"><span class="grow"><b>Proforma Invoices table is not yet created in Supabase.</b> Run the updated <code>supabase/schema.sql</code> in Supabase SQL Editor to enable Proforma Invoices.</span><button class="btn sm" data-act="pi-mig-sql">View Setup SQL</button></div>`;
  return '';
}
const hasSample=()=>Object.values(S.leads).some(l=>l.sample)||Object.values(S.quotes).some(q=>q.sample)||Object.values(S.proformas||{}).some(p=>p.sample)||Object.values(S.invoices||{}).some(i=>i.sample);
const sampleTag=o=>o&&o.sample?' <span class="chip sample">Sample</span>':'';

/* Dashboard */
function vDashboard(){
  const leads=Object.values(S.leads), quotes=Object.values(S.quotes), invoices=Object.values(S.invoices||{}), t=today();
  const open=leads.filter(l=>l.status!=='Partner');
  const partners=leads.filter(l=>l.status==='Partner');
  const pipe=open.reduce((s,l)=>s+num(l.value),0);
  const weekAgo=Date.now()-7*864e5;
  const newWeek=leads.filter(l=>l.createdAt>weekAgo).length;
  const ym=t.slice(0,7);
  const qm=quotes.filter(q=>(q.date||'').startsWith(ym));
  const qmVal=qm.reduce((s,q)=>s+num(q.total),0);
  const acc=quotes.filter(q=>q.status==='Accepted');
  const im=invoices.filter(i=>(i.date||'').startsWith(ym));
  const imVal=im.reduce((s,i)=>s+num(i.total),0);
  const paid=invoices.filter(i=>i.status==='Paid');
  let collectedThisMonth = 0;
  let totalOutstanding = 0;
  const pendingInvs = [];
  invoices.forEach(inv => {
    const pTotal = docPaid(inv);
    (inv.payments || []).forEach(p => {
      if ((p.date || '').startsWith(ym)) collectedThisMonth += num(p.amount);
    });
    const bal = Math.max(0, num(inv.total) - pTotal);
    if (bal > 0) {
      totalOutstanding += bal;
      pendingInvs.push({ inv, bal, paid: pTotal });
    }
  });
  quotes.forEach(q => {
    (q.payments || []).forEach(p => {
      if ((p.date || '').startsWith(ym)) collectedThisMonth += num(p.amount);
    });
  });
  pendingInvs.sort((a,b)=>b.bal-a.bal);
  const fu=open.filter(l=>l.followUp).sort((a,b)=>a.followUp.localeCompare(b.followUp));
  const overdue=fu.filter(l=>l.followUp<t), due=fu.filter(l=>l.followUp===t);
  const upcoming=fu.filter(l=>l.followUp>=t&&dayDiff(l.followUp)<=7);
  const fuList=overdue.concat(upcoming).slice(0,8);
  const hr=new Date().getHours(); const greet=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
  const max=Math.max(1,...STATUSES.map(s=>leads.filter(l=>l.status===s).length));
  const acts=[]; leads.forEach(l=>(l.activity||[]).slice(0,6).forEach(a=>acts.push({...a,lead:l})));
  acts.sort((a,b)=>b.at-a.at);
  const recentQ=quotes.slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,5);
  const proformas=Object.values(S.proformas||{});
  const recentPi=proformas.slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,5);
  const recentInv=invoices.slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,5);

  return `${statusBanner()}
  <div class="page-h"><div><h1>${greet}</h1><p>${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · ${overdue.length+due.length?`<b style="color:var(--ink)">${overdue.length+due.length} follow-up${overdue.length+due.length>1?'s':''}</b> need attention today`:'No follow-ups due today'}</p></div>
  <div class="toolbar" style="margin:0"><a href="/company-profile.html" target="_blank" class="btn" style="text-decoration:none" title="Official company credentials & proof for architects, interior designers & builders">📄 Company Profile (PDF) ↗</a><button class="btn" data-act="new-quote">New quotation</button><button class="btn" data-act="new-proforma">New proforma</button><button class="btn" data-act="new-invoice">New invoice</button><button class="btn primary" data-act="new-lead">+ New lead</button></div></div>
  ${hasSample()?`<div class="banner"><span class="grow">You're looking at <b>sample leads, quotation, and invoice</b> so you can try everything. Remove them when you're ready to add your own.</span><button class="btn sm" data-act="clear-samples">Remove sample data</button></div>`:''}
  ${!leads.length?`<div class="empty" style="margin-bottom:16px"><b>Your pipeline is empty</b>Add your first lead, or load sample data to see how the CRM works.<div style="margin-top:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn primary" data-act="new-lead">+ Add first lead</button><button class="btn" data-act="load-samples">Load sample data</button></div></div>`:''}
  <div class="kpis">
    <div class="kpi"><div class="eyebrow">Open leads</div><div class="v">${open.length}</div><div class="sub">${newWeek} added this week</div></div>
    <div class="kpi"><div class="eyebrow">Pipeline value</div><div class="v">${short(pipe)}</div><div class="sub">Estimated, open leads</div></div>
    <div class="kpi"><div class="eyebrow">Invoiced this month</div><div class="v">${short(imVal)}</div><div class="sub">${im.length} invoice${im.length===1?'':'s'} · ${paid.length} paid</div></div>
    <div class="kpi"><div class="eyebrow">Collected this month</div><div class="v" style="color:var(--ok,#059669)">${short(collectedThisMonth)}</div><div class="sub">Cash received in ${new Date().toLocaleString('en-IN',{month:'short'})}</div></div>
    <div class="kpi"><div class="eyebrow">Pending market balance</div><div class="v" style="color:${totalOutstanding>0?'var(--danger,#b91c1c)':'var(--ink)'}">${short(totalOutstanding)}</div><div class="sub ${totalOutstanding>0?'bad':''}">${pendingInvs.length} invoice${pendingInvs.length===1?'':'s'} pending</div></div>
  </div>
  <div class="dash">
    <div>
      <section class="panel"><div class="panel-h"><h2>Follow-ups</h2><button class="linkbtn" data-act="goto" data-r="leads">Open pipeline →</button></div>
        ${fuList.length?`<div class="list">${fuList.map(l=>{const dd=dayDiff(l.followUp);const cls=dd<0?'over':dd===0?'due':'';const lab=dd<0?`Overdue ${-dd}d`:dd===0?'Today':dd===1?'Tomorrow':fmtShort(l.followUp);
          return `<div class="li"><span class="pill s${sIdx(l.status)}" style="flex:none">${esc(l.status)}</span><div class="main" data-act="open-lead" data-id="${l.id}"><b>${esc(l.name)}${sampleTag(l)}</b><small>${esc([l.company,l.requirement].filter(Boolean).join(' · '))}</small></div><div class="right" style="display:flex;gap:6px;align-items:center"><span class="chip ${cls}">${lab}</span><button class="btn sm" data-act="snooze" data-id="${l.id}" data-d="1" title="Move follow-up to tomorrow">+1 day</button></div></div>`}).join('')}</div>`
        :`<div class="empty">No follow-ups in the next 7 days. Set a follow-up date on a lead to see it here.</div>`}
      </section>
      <section class="panel"><div class="panel-h"><h2>Pipeline</h2><span class="muted" style="font-size:13px">${leads.length} leads · ${short(leads.reduce((s,l)=>s+num(l.value),0))} total</span></div>
        <div class="funnel">${STATUSES.map((s,i)=>{const ls=leads.filter(l=>l.status===s);const v=ls.reduce((a,l)=>a+num(l.value),0);
          return `<div class="frow s${i}" data-act="goto" data-r="leads"><span>${s}</span><div class="bar"><i style="width:${ls.length/max*100}%"></i></div><span class="c"><b>${ls.length}</b> · ${short(v)}</span></div>`}).join('')}</div>
      </section>
      <section class="panel"><div class="panel-h"><h2>Recent activity</h2></div>
        ${acts.length?`<div class="tl">${acts.slice(0,8).map(a=>`<div class="tl-i ${esc(a.kind)}"><span class="d"></span><div><span style="cursor:pointer" data-act="open-lead" data-id="${a.lead.id}"><b>${esc(a.lead.name)}</b></span> · ${esc(a.text)}<small>${ago(a.at)}</small></div></div>`).join('')}</div>`:`<div class="empty">Activity on your leads shows up here.</div>`}
      </section>
    </div>
    <div>
      ${pendingInvs.length?`<section class="panel"><div class="panel-h"><h2>Pending payments (${pendingInvs.length})</h2><span class="muted" style="font-size:13px">${short(totalOutstanding)} due</span></div>
        <div class="list">${pendingInvs.slice(0,5).map(({inv,bal,paid})=>{
          const cl=inv.client||{};
          const ph=(cl.phone||'').replace(/\D/g,'');
          const waPhone=ph.length===10?'91'+ph:ph;
          const waText=encodeURIComponent(`Hello ${cl.name||'Sir'}, gentle reminder from ${S.settings.company||'GlassStudio'} regarding pending balance of ₹${inr(bal)} for Invoice ${inv.no}. Please find the invoice or scan our UPI QR to complete the payment. Thank you!`);
          return `<div class="li"><div class="main" data-act="open-inv" data-id="${inv.id}"><b class="mono" style="font-size:13px">${esc(inv.no)} · ${esc(cl.name)}</b><small>Total: ${inr(inv.total)}${paid?` · Paid: ${inr(paid)}`:''} · Due: ${fmtDate(inv.dueDate||inv.date)}</small></div>
            <div class="right" style="display:flex;gap:6px;align-items:center"><div class="num" style="font-weight:700;color:var(--danger)">₹${inr(bal)}</div>${waPhone?`<a class="btn sm wa" href="https://wa.me/${waPhone}?text=${waText}" target="_blank" rel="noopener">WhatsApp</a>`:''}</div></div>`;
        }).join('')}</div>
      </section>`:''}
      <section class="panel"><div class="panel-h"><h2>Recent quotations</h2><button class="linkbtn" data-act="goto" data-r="quotes">All quotations →</button></div>
        ${recentQ.length?`<div class="list">${recentQ.map(q=>`<div class="li"><div class="main" data-act="open-quote" data-id="${q.id}"><b class="mono" style="font-size:13px">${esc(q.no)}${sampleTag(q)}</b><small>${esc(q.client&&q.client.name)} · ${fmtDate(q.date)}</small></div><div class="right"><div class="num" style="font-weight:600">${inr(q.total)}</div><span class="pill qs-${esc(q.status)}">${esc(q.status)}</span></div></div>`).join('')}</div>`
        :`<div class="empty">No quotations yet. <button class="linkbtn" data-act="new-quote">Create one</button></div>`}
      </section>
      <section class="panel"><div class="panel-h"><h2>Recent proforma invoices</h2><button class="linkbtn" data-act="goto" data-r="proformas">All proformas →</button></div>
        ${recentPi.length?`<div class="list">${recentPi.map(pi=>`<div class="li"><div class="main" data-act="open-pi" data-id="${pi.id}"><b class="mono" style="font-size:13px">${esc(pi.no)}${sampleTag(pi)}</b><small>${esc((pi.client&&(pi.client.company||pi.client.name))||'—')} · ${fmtDate(pi.date)}</small></div><div class="right"><div class="num" style="font-weight:600">${inr(pi.total)}</div><span class="pill ps-${esc(pi.status.replace(/\s+/g,'-'))}">${esc(pi.status)}</span></div></div>`).join('')}</div>`
        :`<div class="empty">No proforma invoices yet. <button class="linkbtn" data-act="new-proforma">Create one</button></div>`}
      </section>
      <section class="panel"><div class="panel-h"><h2>Recent invoices</h2><button class="linkbtn" data-act="goto" data-r="invoices">All invoices →</button></div>
        ${recentInv.length?`<div class="list">${recentInv.map(inv=>`<div class="li"><div class="main" data-act="open-inv" data-id="${inv.id}"><b class="mono" style="font-size:13px">${esc(inv.no)}${sampleTag(inv)}</b><small>${esc(inv.client&&inv.client.name)} · ${fmtDate(inv.date)}</small></div><div class="right"><div class="num" style="font-weight:600">${inr(inv.total)}</div><span class="pill is-${esc(inv.status.replace(/\s+/g,'-'))}">${esc(inv.status)}</span></div></div>`).join('')}</div>`
        :`<div class="empty">No invoices yet. <button class="linkbtn" data-act="new-invoice">Create one</button></div>`}
      </section>
    </div>
  </div>`;
}

/* Leads */
function filteredLeads(){
  const q=S.leadQ.trim().toLowerCase();
  return Object.values(S.leads).filter(l=>{
    if(S.leadSrc&&l.source!==S.leadSrc)return false;
    if(!q)return true;
    return [l.name,l.company,l.phone,l.city,l.requirement,l.email].join(' ').toLowerCase().includes(q);
  });
}
function vLeadsShell(){
  return `${statusBanner()}<div class="page-h"><div><h1>Leads</h1><p>Drag a card to another column to change its status.</p></div>
  <div class="toolbar" style="margin:0"><button class="btn" data-act="import-csv">Import CSV / Excel</button><input type="file" id="csvFile" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden><button class="btn" data-act="export-csv">Export CSV</button><button class="btn primary" data-act="new-lead">+ New lead</button></div></div>
  <div class="toolbar">
    <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input class="inp" id="leadQ" type="search" placeholder="Search name, phone, company, city…" value="${esc(S.leadQ)}" aria-label="Search leads"></label>
    <select class="inp" id="leadSrc" style="width:auto" aria-label="Filter by source"><option value="">All sources</option>${SOURCES.map(s=>`<option ${S.leadSrc===s?'selected':''}>${esc(s)}</option>`).join('')}</select>
    <div class="seg" role="group" aria-label="View"><button data-act="lview" data-v="board" class="${S.leadView==='board'?'on':''}">Board</button><button data-act="lview" data-v="list" class="${S.leadView==='list'?'on':''}">List</button></div>
  </div><div id="body"></div>`;
}
function fuChip(l){
  if(!l.followUp||l.status==='Partner')return '';
  const dd=dayDiff(l.followUp); const cls=dd<0?'over':dd===0?'due':'';
  const lab=dd<0?`Overdue ${-dd}d`:dd===0?'Follow up today':dd===1?'Tomorrow':fmtShort(l.followUp);
  return `<span class="chip ${cls}">${lab}</span>`;
}
function vBoard(){
  const all=filteredLeads();
  if(!Object.keys(S.leads).length) return `<div class="empty"><b>No leads yet</b>Add your first enquiry to start your pipeline.<div style="margin-top:12px;display:flex;gap:8px;justify-content:center"><button class="btn primary" data-act="new-lead">+ Add lead</button><button class="btn" data-act="load-samples">Load sample data</button></div></div>`;
  return `<div class="board">${STATUSES.map((s,i)=>{
    const ls=all.filter(l=>l.status===s).sort((a,b)=>{ const fa=a.followUp||'9999',fb=b.followUp||'9999'; return fa.localeCompare(fb)||(b.updatedAt||0)-(a.updatedAt||0); });
    const v=ls.reduce((a,l)=>a+num(l.value),0);
    return `<div class="col s${i}" data-col="${s}"><div class="col-h"><div class="t"><span class="pill s${i}" style="padding:0;background:none"></span>${s}<span class="n">${ls.length}</span></div><div class="val">${v?short(v):'—'}</div></div>
    <div class="cards">${ls.map(l=>`<div class="card s${i}" draggable="true" data-id="${l.id}" data-act="open-lead" tabindex="0">
      <div class="top"><b>${esc(l.name)}</b>${l.value?`<span class="amt">${short(l.value)}</span>`:''}</div>
      ${l.company||l.city?`<div class="co">${esc([l.company,l.city].filter(Boolean).join(' · '))}</div>`:''}
      ${l.requirement?`<div class="req">${esc(l.requirement)}</div>`:''}
      <div class="meta"><span>${l.source?`<span class="chip">${esc(l.source)}</span>`:''}${sampleTag(l)}</span>${fuChip(l)}</div>
    </div>`).join('')||`<div class="col-empty">Drop leads here</div>`}</div></div>`;
  }).join('')}</div>`;
}
function vLeadList(){
  const ls=filteredLeads().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  if(!ls.length) return `<div class="empty"><b>No leads match</b>Try a different search or source filter.</div>`;
  return `<div class="tbl-wrap"><table class="t"><thead><tr><th>Name</th><th>Phone</th><th>Requirement</th><th>Source</th><th class="r">Value</th><th>Status</th><th>Follow-up</th><th>Updated</th></tr></thead><tbody>
  ${ls.map(l=>`<tr data-act="open-lead" data-id="${l.id}"><td><b>${esc(l.name)}</b>${sampleTag(l)}<div class="muted" style="font-size:12px">${esc([l.company,l.city].filter(Boolean).join(' · '))}</div></td>
  <td class="num">${esc(l.phone)}</td><td>${esc(l.requirement)}</td><td>${esc(l.source)}</td><td class="r num">${l.value?inr(l.value):'—'}</td>
  <td><select data-act="row-status" data-id="${l.id}" aria-label="Status">${STATUSES.map(s=>`<option ${s===l.status?'selected':''}>${s}</option>`).join('')}</select></td>
  <td>${fuChip(l)||'<span class="muted">—</span>'}</td><td class="muted" style="white-space:nowrap">${l.updatedAt?ago(l.updatedAt):''}</td></tr>`).join('')}
  </tbody></table></div>`;
}

/* Lead form modal */
function leadModal(){
  showModal(`<form id="leadForm"><div class="modal-h"><h2>New lead</h2><button type="button" class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div>
  <div class="modal-b"><div class="grid2">
    <label class="field"><span>Name *</span><input id="nl-name" name="name" required placeholder="Customer or architect name"></label>
    <label class="field"><span>Phone</span><input id="nl-phone" name="phone" type="tel" placeholder="98765 43210"></label>
    <label class="field"><span>Company / site</span><input id="nl-company" name="company"></label>
    <label class="field"><span>City / area</span><input id="nl-city" name="city"></label>
    <label class="field"><span>Requirement</span><input id="nl-req" name="requirement" list="reqList" placeholder="e.g. Shower partition"></label>
    <label class="field"><span>Estimated value (₹)</span><input id="nl-value" name="value" type="number" min="0" step="100"></label>
    <label class="field"><span>Source</span><select id="nl-source" name="source"><option value="">Select</option>${SOURCES.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label>
    <label class="field"><span>Status</span><select id="nl-status" name="status">${STATUSES.map(s=>`<option>${s}</option>`).join('')}</select></label>
    <label class="field"><span>Next follow-up</span><input id="nl-fu" name="followUp" type="date" value="${addDays(today(),1)}"></label>
    <label class="field"><span>Email</span><input id="nl-email" name="email" type="email"></label>
    <label class="field full"><span>Notes</span><textarea id="nl-notes" name="notes" rows="2" placeholder="Site details, sizes mentioned, budget…"></textarea></label>
  </div><datalist id="reqList">${REQS.map(r=>`<option value="${esc(r)}">`).join('')}</datalist></div>
  <div class="modal-f"><button type="button" class="btn" data-act="close-modal">Cancel</button><button type="submit" class="btn primary">Add lead</button></div></form>`);
}

/* Drawer */
function openDrawer(id){ S.drawer=id; drawRender(); $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); }
function closeDrawer(){ S.drawer=null; $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); }
function drawRender(){
  const l=S.leads[S.drawer]; if(!l){closeDrawer();return;}
  const si=sIdx(l.status); const wa=waPhone(l.phone);
  const qs=Object.values(S.quotes).filter(q=>q.leadId===l.id).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const pis=Object.values(S.proformas||{}).filter(p=>p.leadId===l.id).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const invs=Object.values(S.invoices||{}).filter(i=>i.leadId===l.id).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const f=(k,lab,type='text',full)=>`<label class="field ${full?'full':''}"><span>${lab}</span>${type==='textarea'?`<textarea id="lf-${k}" data-lf="${k}" rows="2">${esc(l[k])}</textarea>`:`<input id="lf-${k}" data-lf="${k}" type="${type}" value="${esc(l[k])}" ${k==='requirement'?'list="reqList2"':''}>`}</label>`;
  $('#drawer').innerHTML=`<div class="dw-head"><div style="min-width:0"><div class="eyebrow">Lead · added ${l.createdAt?fmtDate(isoOf(l.createdAt)):''}${l.sample?' · sample':''}</div><h2>${esc(l.name)}</h2><div class="muted">${esc([l.company,l.city].filter(Boolean).join(' · '))}</div></div><button class="icon-btn" data-act="close-drawer" aria-label="Close">×</button></div>
  <div class="dw-body">
    <div><div class="eyebrow" style="margin-bottom:6px">Status</div><div class="stepper">${STATUSES.map((s,i)=>`<button class="step s${i} ${i<si?'done':''} ${i===si?'on':''}" data-act="lead-status" data-s="${s}">${s}</button>`).join('')}</div></div>
    <div class="quick">
      ${wa?`<a class="btn wa sm" href="https://wa.me/${wa}?text=${encodeURIComponent(`Hello ${l.name}, this is ${S.settings.company||'GlassStudio'}. `)}" target="_blank" rel="noopener" data-act="log-wa">WhatsApp</a>`:''}
      ${l.phone?`<a class="btn sm" href="tel:${esc(l.phone.replace(/\s/g,''))}">Call ${esc(l.phone)}</a>`:''}
      <button class="btn sm" data-act="quote-for-lead">+ Quotation</button>
      <button class="btn sm" data-act="proforma-for-lead">+ Proforma</button>
      <button class="btn sm primary" data-act="invoice-for-lead">+ Invoice</button>
    </div>
    <section class="panel" style="padding:14px"><div class="eyebrow" style="margin-bottom:8px">Next follow-up</div>
      <div class="fu"><input class="inp" type="date" id="lf-followUp" data-lf="followUp" value="${esc(l.followUp)}">${fuChip(l)}
      <button class="btn sm" data-act="fu-set" data-d="1">Tomorrow</button><button class="btn sm" data-act="fu-set" data-d="3">+3 days</button><button class="btn sm" data-act="fu-set" data-d="7">+1 week</button>${l.followUp?`<button class="btn sm ghost" data-act="fu-set" data-d="clear">Clear</button>`:''}</div>
    </section>
    <section class="panel" style="padding:14px"><div class="eyebrow" style="margin-bottom:10px">Details</div><div class="grid2">
      ${f('name','Name')}${f('phone','Phone','tel')}${f('company','Company / site')}${f('city','City / area')}
      ${f('requirement','Requirement')}${f('value','Estimated value (₹)','number')}
      <label class="field"><span>Source</span><select id="lf-source" data-lf="source"><option value="">Select</option>${SOURCES.map(s=>`<option ${l.source===s?'selected':''}>${esc(s)}</option>`).join('')}</select></label>
      ${f('email','Email','email')}${f('address','Site address','textarea',true)}${f('notes','Notes','textarea',true)}
    </div><datalist id="reqList2">${REQS.map(r=>`<option value="${esc(r)}">`).join('')}</datalist></section>
    <section class="panel" style="padding:14px"><div class="panel-h" style="margin-bottom:6px"><div class="eyebrow">Quotations</div></div>
      ${qs.length?`<div class="list">${qs.map(q=>`<div class="li"><div class="main" data-act="open-quote" data-id="${q.id}"><b class="mono" style="font-size:13px">${esc(q.no)}</b><small>${fmtDate(q.date)}</small></div><div class="right"><div class="num" style="font-weight:600">${inr(q.total)}</div><span class="pill qs-${esc(q.status)}">${esc(q.status)}</span></div></div>`).join('')}</div>`:`<div class="muted" style="font-size:13px">No quotations for this lead yet.</div>`}
    </section>
    <section class="panel" style="padding:14px"><div class="panel-h" style="margin-bottom:6px"><div class="eyebrow">Proforma Invoices</div></div>
      ${pis.length?`<div class="list">${pis.map(pi=>`<div class="li"><div class="main" data-act="open-pi" data-id="${pi.id}"><b class="mono" style="font-size:13px">${esc(pi.no)}</b><small>${fmtDate(pi.date)}</small></div><div class="right"><div class="num" style="font-weight:600">${inr(pi.total)}</div><span class="pill ps-${esc(pi.status.replace(/\s+/g,'-'))}">${esc(pi.status)}</span></div></div>`).join('')}</div>`:`<div class="muted" style="font-size:13px">No proforma invoices for this lead yet.</div>`}
    </section>
    <section class="panel" style="padding:14px"><div class="panel-h" style="margin-bottom:6px"><div class="eyebrow">Invoices</div></div>
      ${invs.length?`<div class="list">${invs.map(inv=>`<div class="li"><div class="main" data-act="open-inv" data-id="${inv.id}"><b class="mono" style="font-size:13px">${esc(inv.no)}</b><small>${fmtDate(inv.date)}</small></div><div class="right"><div class="num" style="font-weight:600">${inr(inv.total)}</div><span class="pill is-${esc(inv.status.replace(/\s+/g,'-'))}">${esc(inv.status)}</span></div></div>`).join('')}</div>`:`<div class="muted" style="font-size:13px">No invoices for this lead yet.</div>`}
    </section>
    <section class="panel" style="padding:14px"><div class="eyebrow" style="margin-bottom:8px">Activity</div>
      <form class="notebox" id="noteForm"><input class="inp" id="noteText" placeholder="Add a note: call summary, site visit, sizes…" autocomplete="off"><button class="btn primary" type="submit">Add</button></form>
      <div class="quick" style="margin-top:8px"><button class="btn sm" data-act="log" data-t="Called, discussed requirement" data-k="call">Logged call</button><button class="btn sm" data-act="log" data-t="Site visit / measurement done" data-k="call">Site visit</button><button class="btn sm" data-act="log" data-t="Shared samples & catalogue" data-k="note">Sent samples</button></div>
      <div class="tl" style="margin-top:10px">${(l.activity||[]).map(a=>`<div class="tl-i ${esc(a.kind)}"><span class="d"></span><div>${esc(a.text)}<small>${a.at?new Date(a.at).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):''}</small></div></div>`).join('')||'<div class="muted">No activity yet.</div>'}</div>
    </section>
    <div><button class="btn danger sm" data-act="del-lead">Delete lead</button></div>
  </div>`;
}

/* Quotes list */
function vQuotesShell(){
  const qs=Object.values(S.quotes);
  return `${statusBanner()}<div class="page-h"><div><h1>Quotations</h1><p>Create GST quotations with sizes in feet, inches, or mm. Area is worked out in sq.ft.</p></div>
  <div class="toolbar" style="margin:0"><button class="btn primary" data-act="new-quote">+ New quotation</button></div></div>
  <div class="toolbar">
    <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input class="inp" id="quoteQ" type="search" placeholder="Search quote no. or client…" value="${esc(S.quoteQ)}" aria-label="Search quotations"></label>
    <div class="seg" role="group" aria-label="Filter by status"><button data-act="qfilter" data-v="" class="${!S.quoteSt?'on':''}">All ${qs.length}</button>${QSTAT.map(s=>`<button data-act="qfilter" data-v="${s}" class="${S.quoteSt===s?'on':''}">${s} ${qs.filter(q=>q.status===s).length}</button>`).join('')}</div>
  </div><div id="body"></div>`;
}
function vQuoteList(){
  const q=S.quoteQ.trim().toLowerCase();
  const qs=Object.values(S.quotes).filter(x=>(!S.quoteSt||x.status===S.quoteSt)&&(!q||[x.no,x.client&&x.client.name,x.client&&x.client.company,x.subject].join(' ').toLowerCase().includes(q)))
    .sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.no||'').localeCompare(a.no||''));
  if(!Object.keys(S.quotes).length) return `<div class="empty"><b>No quotations yet</b>Create one from scratch, or open a lead and click “+ Quotation”.<div style="margin-top:12px"><button class="btn primary" data-act="new-quote">+ New quotation</button></div></div>`;
  if(!qs.length) return `<div class="empty"><b>No quotations match</b>Try another search or status.</div>`;
  const sum=qs.reduce((s,x)=>s+num(x.total),0);
  return `<div class="tbl-wrap"><table class="t"><thead><tr><th>Quote no.</th><th>Client</th><th>Project</th><th>Date</th><th>Valid till</th><th class="r">Items</th><th class="r">Total</th><th>Status</th><th></th></tr></thead><tbody>
  ${qs.map(x=>{const exp=x.status==='Sent'&&x.validTill&&x.validTill<today();return `<tr data-act="open-quote" data-id="${x.id}"><td class="mono" style="font-weight:600;white-space:nowrap">${esc(x.no)}${sampleTag(x)}</td><td><b>${esc(x.client&&x.client.name)}</b><div class="muted" style="font-size:12px">${esc(x.client&&x.client.company)}</div></td><td>${esc(x.subject)}</td>
  <td style="white-space:nowrap">${fmtDate(x.date)}</td><td style="white-space:nowrap">${exp?`<span class="chip over">Expired</span>`:fmtDate(x.validTill)}</td><td class="r num">${(x.items||[]).length}</td><td class="r num" style="font-weight:600">${inr(x.total)}</td>
  <td><span class="pill qs-${esc(x.status)}">${esc(x.status)}</span></td><td class="r" style="white-space:nowrap;display:flex;gap:4px;justify-content:flex-end"><button class="btn sm ghost" data-act="list-q-jobcard" data-id="${x.id}" title="Workshop cutting sheet">Job card</button><button class="btn sm ghost" data-act="quote-to-pi" data-id="${x.id}" title="Convert to proforma invoice">→ Proforma</button><button class="btn sm ghost" data-act="quote-to-inv" data-id="${x.id}" title="Convert to tax invoice">→ Invoice</button><button class="btn sm ghost" data-act="dup-quote" data-id="${x.id}" title="Make a copy as a new quotation">Duplicate</button></td></tr>`}).join('')}
  </tbody><tfoot><tr><td colspan="6" class="muted" style="padding:10px 12px">${qs.length} quotation${qs.length>1?'s':''}</td><td class="r num" style="padding:10px 12px;font-weight:600">${inr(sum)}</td><td colspan="2"></td></tr></tfoot></table></div>`;
}

/* Quote editor */
function openQuote(id){
  const q=S.quotes[id]; if(!q)return;
  const d=clean(q); delete d.id;
  S.editing=d; S.editingId=id; S.editingOrig=q.status; S.dirty=false; closeDrawer();
  S.route='quote'; render(); $('#main').scrollTop=0;
}
function startQuote(leadId){
  S.editing=newQuote(leadId); S.editingId=null; S.editingOrig=null; S.dirty=false; closeDrawer();
  S.route='quote'; render(); $('#main').scrollTop=0;
}
function vQuote(){
  const q=S.editing, c=q.client||{}; const u=q.unit==='in'?'in':q.unit==='mm'?'mm':'ft';
  const leads=Object.values(S.leads).sort((a,b)=>a.name.localeCompare(b.name));
  const inp=(f,lab,type='text',val,extra='')=>`<label class="field ${extra}"><span>${lab}</span><input id="q-${f.replace('.','-')}" data-f="${f}" type="${type}" value="${esc(val)}"></label>`;
  return `${statusBanner()}<div class="q-top">
    <button class="btn ghost" data-act="q-back">← Quotations</button>
    <div class="q-title"><div class="eyebrow">${S.editingId?'Quotation':'New quotation'}${q.sample?' · sample':''}</div><h1>${esc(q.no)}</h1></div>
    <div class="q-actions">
      <select class="inp" style="width:auto" data-f="status" id="q-status" aria-label="Quotation status">${QSTAT.map(s=>`<option ${q.status===s?'selected':''}>${s}</option>`).join('')}</select>
      ${S.editingId?`<button class="btn danger" data-act="q-del">Delete</button>`:''}
      <button class="btn" data-act="q-jobcard" title="Workshop cutting sheet & checklist">Job card</button>
      <button class="btn" data-act="q-to-pi" title="Create a proforma invoice from this quotation">→ Proforma</button>
      <button class="btn" data-act="q-convert" title="Create a tax invoice from this quotation">Convert to invoice</button>
      <button class="btn" data-act="q-preview">Preview & share</button>
      <button class="btn primary" data-act="q-save">Save quotation</button>
    </div></div>
  <div class="q-grid">
    <section class="panel"><h3>Client</h3><div class="grid2">
      <label class="field full"><span>Link to lead</span><select id="q-leadId" data-f="leadId"><option value="">Not linked to a lead</option>${leads.map(l=>`<option value="${l.id}" ${q.leadId===l.id?'selected':''}>${esc(l.name)}${l.company?' · '+esc(l.company):''}</option>`).join('')}</select></label>
      ${inp('client.name','Client name *','text',c.name)}${inp('client.company','Company','text',c.company)}
      ${inp('client.phone','Phone','tel',c.phone)}${inp('client.gstin','Client GSTIN','text',c.gstin)}
      <label class="field full"><span>Billing / site address</span><textarea id="q-client-address" data-f="client.address" rows="2">${esc(c.address)}</textarea></label>
    </div></section>
    <section class="panel"><h3>Details</h3><div class="grid2">
      ${inp('no','Quote no.','text',q.no)}
      ${inp('subject','Project / site','text',q.subject)}
      ${inp('date','Quotation date','date',q.date)}${inp('validTill','Valid till','date',q.validTill)}
      <label class="field"><span>Sizes in</span><select id="q-unit" data-f="unit"><option value="ft" ${u==='ft'?'selected':''}>Feet (ft)</option><option value="in" ${u==='in'?'selected':''}>Inches (in)</option><option value="mm" ${u==='mm'?'selected':''}>Millimetres (mm)</option></select></label>
      <label class="field"><span>GST</span><select id="q-gst" data-f="gstMode">${Object.entries(GST).map(([k,v])=>`<option value="${k}" ${q.gstMode===k?'selected':''}>${v}</option>`).join('')}</select></label>
      <label class="field full"><span>Discount</span><div class="disc"><select id="q-dt" data-f="discountType" class="inp"><option value="pct" ${q.discountType!=='flat'?'selected':''}>Percent %</option><option value="flat" ${q.discountType==='flat'?'selected':''}>Amount ₹</option></select><input class="inp" id="q-disc" data-f="discount" type="number" min="0" step="0.01" value="${esc(q.discount)}"></div></label>
    </div></section>
  </div>
  <section class="panel" style="margin-bottom:16px">
    <div class="panel-h"><div><h3 style="margin:0">Items</h3><span class="muted" style="font-size:12.5px">Area = W × H × Qty in sq.ft · sq.ft = Length × Qty</span></div></div>
    <div class="items-wrap"><table class="items"><thead><tr><th>#</th><th style="width:30%">Description</th><th style="width:118px">Charge by</th><th style="width:86px" id="thW">W / L (${u})</th><th style="width:86px" id="thH">H (${u})</th><th style="width:64px">Qty</th><th style="width:96px;text-align:right">Measure</th><th style="width:92px">Rate ₹</th><th style="width:110px;text-align:right">Amount ₹</th><th></th></tr></thead>
    <tbody id="qitems">${itemsRows()}</tbody></table></div>
    <div class="items-foot" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
      <button class="btn" data-act="q-add">+ Add blank item</button>
      <button type="button" class="btn ss-trigger foot" data-act="open-cat-picker" data-i="new">⚡ Add from rate list ▾</button>
    </div>
  </section>
  <div class="q-grid">
    <section class="panel"><h3>Terms & conditions</h3><label class="field"><span>One per line</span><textarea id="q-terms" data-f="terms" rows="7">${esc(q.terms)}</textarea></label>
      <label class="field" style="margin-top:12px"><span>Note to client (optional)</span><textarea id="q-notes" data-f="notes" rows="2">${esc(q.notes)}</textarea></label></section>
    <section class="panel"><div class="panel-h"><h3 style="margin:0">Summary & Advance</h3><button class="btn sm" data-act="add-payment">+ Record advance</button></div>
      <div class="totals" id="qtotals">${totalsHTML()}</div>
      <div id="qpays" style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px">${paymentsHTML(q)}</div></section>
  </div>`;
}

/* Proforma Invoices list */
function vProformasShell(){
  const pis=Object.values(S.proformas||{});
  return `${statusBanner()}<div class="page-h"><div><h1>Proforma Invoices</h1><p>Create proforma invoices with Actual &amp; Chargeable sizes, Ship To details, transport charges, and bank details.</p></div>
  <div class="toolbar" style="margin:0"><button class="btn primary" data-act="new-proforma">+ New proforma</button></div></div>
  <div class="toolbar">
    <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input class="inp" id="piQ" type="search" placeholder="Search PI no. or customer…" value="${esc(S.proformaQ)}" aria-label="Search proforma invoices"></label>
    <div class="seg" role="group" aria-label="Filter by status"><button data-act="pifilter" data-v="" class="${!S.proformaSt?'on':''}">All ${pis.length}</button>${PSTAT.map(s=>`<button data-act="pifilter" data-v="${s}" class="${S.proformaSt===s?'on':''}">${s} ${pis.filter(i=>i.status===s).length}</button>`).join('')}</div>
  </div><div id="body"></div>`;
}
function vProformaList(){
  const q=S.proformaQ.trim().toLowerCase();
  const pis=Object.values(S.proformas||{}).filter(x=>(!S.proformaSt||x.status===S.proformaSt)&&(!q||[x.no,x.client&&x.client.name,x.client&&x.client.company,x.shipTo&&x.shipTo.company,x.subject].join(' ').toLowerCase().includes(q)))
    .sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.no||'').localeCompare(a.no||''));
  if(!Object.keys(S.proformas||{}).length) return `<div class="empty"><b>No proforma invoices yet</b>Create one from scratch, convert from a quotation, or open a lead and click “+ Proforma”.<div style="margin-top:12px"><button class="btn primary" data-act="new-proforma">+ New proforma</button></div></div>`;
  if(!pis.length) return `<div class="empty"><b>No proforma invoices match</b>Try another search or status.</div>`;
  const sum=pis.reduce((s,x)=>s+num(x.total),0);
  const totalBal=pis.reduce((s,x)=>s+docBalance(x),0);
  return `<div class="tbl-wrap"><table class="t"><thead><tr><th>PI no.</th><th>Customer</th><th>Ship To</th><th>Date</th><th class="r">Items</th><th class="r">Total</th><th class="r">Balance</th><th>Status</th><th></th></tr></thead><tbody>
  ${pis.map(x=>{const bal=docBalance(x);return `<tr data-act="open-pi" data-id="${x.id}"><td class="mono" style="font-weight:600;white-space:nowrap">${esc(x.no)}${sampleTag(x)}</td><td><b>${esc((x.client&&(x.client.company||x.client.name))||'—')}</b><div class="muted" style="font-size:12px">${esc(x.client&&x.client.company&&x.client.name?x.client.name:(x.client&&x.client.phone||''))}</div></td><td>${esc((x.shipTo&&x.shipTo.company)||'—')}<div class="muted" style="font-size:12px">${esc((x.shipTo&&x.shipTo.address)||'')}</div></td>
  <td style="white-space:nowrap">${fmtDate(x.date)}</td><td class="r num">${(x.items||[]).length}</td><td class="r num" style="font-weight:600">${inr(x.total)}</td><td class="r num" style="font-weight:600;color:${bal>0?'var(--danger,#b91c1c)':'var(--ok,#059669)'}">${bal>0?inr(bal):'✓ Paid'}</td>
  <td><span class="pill ps-${esc(x.status.replace(/\s+/g,'-'))}">${esc(x.status)}</span></td><td class="r" style="white-space:nowrap;display:flex;gap:4px;justify-content:flex-end"><button class="btn sm ghost" data-act="list-pi-jobcard" data-id="${x.id}" title="Workshop cutting sheet">Job card</button><button class="btn sm ghost" data-act="pi-to-inv" data-id="${x.id}" title="Convert to tax invoice">→ Invoice</button><button class="btn sm ghost" data-act="dup-pi" data-id="${x.id}" title="Make a copy as a new proforma">Duplicate</button></td></tr>`}).join('')}
  </tbody><tfoot><tr><td colspan="5" class="muted" style="padding:10px 12px">${pis.length} proforma${pis.length>1?'s':''}</td><td class="r num" style="padding:10px 12px;font-weight:600">${inr(sum)}</td><td class="r num" style="padding:10px 12px;font-weight:600;color:var(--danger)">${inr(totalBal)}</td><td colspan="2"></td></tr></tfoot></table></div>`;
}

/* Proforma editor */
function openProforma(id){
  const pi=(S.proformas||{})[id]; if(!pi)return;
  const d=clean(pi); delete d.id;
  S.editing=d; S.editingId=id; S.editingOrig=pi.status; S.dirty=false; closeDrawer();
  S.route='proforma'; render(); $('#main').scrollTop=0;
}
function startProforma(leadId,quoteId){
  S.editing=newProforma(leadId,quoteId); S.editingId=null; S.editingOrig=null; S.dirty=false; closeDrawer();
  S.route='proforma'; render(); $('#main').scrollTop=0;
}
function vProforma(){
  const pi=S.editing, c=pi.client||{}, sh=pi.shipTo||{}; const u=pi.unit==='in'?'in':pi.unit==='mm'?'mm':'ft';
  const leads=Object.values(S.leads).sort((a,b)=>a.name.localeCompare(b.name));
  const quotes=Object.values(S.quotes).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const inp=(f,lab,type='text',val,extra='')=>`<label class="field ${extra}"><span>${lab}</span><input id="pi-${f.replace('.','-')}" data-f="${f}" type="${type}" value="${esc(val)}"></label>`;
  return `${statusBanner()}<div class="q-top">
    <button class="btn ghost" data-act="pi-back">← Proforma</button>
    <div class="q-title"><div class="eyebrow">${S.editingId?'Proforma invoice':'New proforma invoice'}${pi.sample?' · sample':''}</div><h1>${esc(pi.no)}</h1></div>
    <div class="q-actions">
      <select class="inp" style="width:auto" data-f="status" id="pi-status" aria-label="Proforma status">${PSTAT.map(s=>`<option ${pi.status===s?'selected':''}>${s}</option>`).join('')}</select>
      ${S.editingId?`<button class="btn danger" data-act="pi-del">Delete</button>`:''}
      <button class="btn" data-act="pi-jobcard" title="Workshop cutting sheet & checklist">Job card</button>
      <button class="btn" data-act="pi-convert" title="Create a tax invoice from this proforma">Convert to invoice</button>
      <button class="btn" data-act="pi-preview">Preview & share</button>
      <button class="btn primary" data-act="pi-save">Save proforma</button>
    </div></div>
  <div class="q-grid">
    <section class="panel"><h3>Customer</h3><div class="grid2">
      <label class="field"><span>Link to lead</span><select id="pi-leadId" data-f="leadId"><option value="">Not linked to a lead</option>${leads.map(l=>`<option value="${l.id}" ${pi.leadId===l.id?'selected':''}>${esc(l.name)}${l.company?' · '+esc(l.company):''}</option>`).join('')}</select></label>
      <label class="field"><span>Link to quotation</span><select id="pi-quoteId" data-f="quoteId"><option value="">Not linked to a quote</option>${quotes.map(q=>`<option value="${q.id}" ${pi.quoteId===q.id?'selected':''}>${esc(q.no)} · ${esc(q.client&&q.client.name)}</option>`).join('')}</select></label>
      ${inp('client.company','Company Name','text',c.company)}
      ${inp('client.name','Contact Person *','text',c.name)}
      ${inp('client.phone','Contact Number','tel',c.phone)}
      ${inp('client.gstin','Client GSTIN','text',c.gstin)}
      <label class="field full"><span>Address</span><textarea id="pi-client-address" data-f="client.address" rows="2">${esc(c.address)}</textarea></label>
    </div></section>
    <section class="panel">
      <div class="panel-h" style="margin-bottom:8px"><h3 style="margin:0">Ship To &amp; Details</h3><button type="button" class="btn sm" data-act="pi-same-ship">Copy Customer → Ship To</button></div>
      <div class="grid2">
        ${inp('shipTo.company','Ship To Company Name','text',sh.company)}
        ${inp('shipTo.phone','Ship To Contact Number','tel',sh.phone)}
        <label class="field full"><span>Ship To Address</span><textarea id="pi-shipTo-address" data-f="shipTo.address" rows="2">${esc(sh.address)}</textarea></label>
        ${inp('no','PI No.','text',pi.no)}
        ${inp('subject','Project / site','text',pi.subject)}
        ${inp('date','PI Date','date',pi.date)}${inp('validTill','Valid till','date',pi.validTill)}
        <label class="field"><span>Sizes in</span><select id="pi-unit" data-f="unit"><option value="ft" ${u==='ft'?'selected':''}>Feet (ft)</option><option value="in" ${u==='in'?'selected':''}>Inches (in)</option><option value="mm" ${u==='mm'?'selected':''}>Millimetres (mm)</option></select></label>
        <label class="field"><span>GST</span><select id="pi-gst" data-f="gstMode">${Object.entries(GST).map(([k,v])=>`<option value="${k}" ${pi.gstMode===k?'selected':''}>${v}</option>`).join('')}</select></label>
        ${inp('transport','Transport Charges ₹','number',pi.transport||0)}
        <label class="field"><span>Discount</span><div class="disc"><select id="pi-dt" data-f="discountType" class="inp"><option value="pct" ${pi.discountType!=='flat'?'selected':''}>Percent %</option><option value="flat" ${pi.discountType==='flat'?'selected':''}>Amount ₹</option></select><input class="inp" id="pi-disc" data-f="discount" type="number" min="0" step="0.01" value="${esc(pi.discount)}"></div></label>
      </div>
    </section>
  </div>
  <section class="panel" style="margin-bottom:16px">
    <div class="panel-h"><div><h3 style="margin:0">Items</h3><span class="muted" style="font-size:12.5px">SFT uses Chargeable W × H (falls back to Actual W × H if Chargeable is blank).</span></div></div>
    <div class="items-wrap"><table class="items" style="min-width:1040px"><thead>
      <tr><th>#</th><th style="width:24%">Description</th><th style="width:108px">Charge by</th><th style="width:70px" id="thAW">Act. W (${u})</th><th style="width:70px" id="thAH">Act. H (${u})</th><th style="width:70px" id="thW">Chg. W (${u})</th><th style="width:70px" id="thH">Chg. H (${u})</th><th style="width:58px">Qty</th><th style="width:88px;text-align:right">SFT / Unit</th><th style="width:86px">Unit Price ₹</th><th style="width:104px;text-align:right">Total ₹</th><th></th></tr>
    </thead>
    <tbody id="piitems">${proformaItemsRows()}</tbody></table></div>
    <div class="items-foot" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
      <button class="btn" data-act="pi-add">+ Add blank item</button>
      <button type="button" class="btn ss-trigger foot" data-act="open-cat-picker" data-i="new">⚡ Add from rate list ▾</button>
    </div>
  </section>
  <div class="q-grid">
    <section class="panel"><h3>Terms and Condition</h3><label class="field"><span>One per line</span><textarea id="pi-terms" data-f="terms" rows="7">${esc(pi.terms)}</textarea></label>
      <label class="field" style="margin-top:12px"><span>Note to client (optional)</span><textarea id="pi-notes" data-f="notes" rows="2">${esc(pi.notes)}</textarea></label></section>
    <section class="panel"><div class="panel-h"><h3 style="margin:0">Summary &amp; Advance</h3><button class="btn sm" data-act="add-payment">+ Record advance</button></div>
      <div class="totals" id="pitotals">${totalsHTML()}</div>
      <div id="pipays" style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px">${paymentsHTML(pi)}</div></section>
  </div>`;
}

function proformaItemsRows(){
  const doc=S.editing; const c=calc(doc);
  return (doc.items||[]).map((it,i)=>`<tr data-row="${i}"><td class="n">${i+1}</td>
    <td><textarea data-i="${i}" data-k="desc" rows="2" aria-label="Item ${i+1} description" placeholder="e.g. 13.5 mm thk toughened laminated glass">${esc(it.desc)}</textarea>
      <div style="margin-top:4px">
        <button type="button" class="ss-trigger" data-act="open-cat-picker" data-i="${i}" title="Pick from rate list" style="width:100%">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px">⚡ ${it.desc?esc(it.desc):'Pick from rate list…'}</span>
          <span class="ss-trigger-arrow">▾</span>
        </button>
      </div></td>
    <td><select data-i="${i}" data-k="kind" aria-label="Charge by">${Object.entries(KINDS).map(([k,v])=>`<option value="${k}" ${it.kind===k?'selected':''}>${v.label}</option>`).join('')}</select></td>
    <td><input data-i="${i}" data-k="actualW" type="number" min="0" step="any" value="${esc(it.actualW??'')}" ${it.kind==='nos'?'disabled':''} aria-label="Actual width"></td>
    <td><input data-i="${i}" data-k="actualH" type="number" min="0" step="any" value="${esc(it.actualH??'')}" ${it.kind!=='area'?'disabled':''} aria-label="Actual height"></td>
    <td><input data-i="${i}" data-k="w" type="number" min="0" step="any" value="${esc(it.w??'')}" placeholder="${esc(it.actualW??'')}" ${it.kind==='nos'?'disabled':''} aria-label="Chargeable width or length"></td>
    <td><input data-i="${i}" data-k="h" type="number" min="0" step="any" value="${esc(it.h??'')}" placeholder="${esc(it.actualH??'')}" ${it.kind!=='area'?'disabled':''} aria-label="Chargeable height"></td>
    <td><input data-i="${i}" data-k="qty" type="number" min="0" step="any" value="${esc(it.qty)}" aria-label="Quantity"></td>
    <td class="num" id="m-${i}">${c.rows[i].m} ${KINDS[it.kind].unit}</td>
    <td><input data-i="${i}" data-k="rate" type="number" min="0" step="any" value="${esc(it.rate)}" aria-label="Unit price"></td>
    <td class="num" id="a-${i}" style="font-weight:600">${inr2(c.rows[i].amt)}</td>
    <td><button class="icon-btn" data-act="pi-rm" data-i="${i}" aria-label="Remove item ${i+1}" title="Remove">×</button></td></tr>`).join('')||`<tr><td colspan="12" class="muted" style="padding:16px">No items. Add one below.</td></tr>`;
}

/* Invoices list */
function vInvoicesShell(){
  const invs=Object.values(S.invoices||{});
  return `${statusBanner()}<div class="page-h"><div><h1>Invoices</h1><p>Generate GST tax invoices with sizes in feet, inches, or mm, area in sq.ft, and payment terms.</p></div>
  <div class="toolbar" style="margin:0"><button class="btn primary" data-act="new-invoice">+ New invoice</button></div></div>
  <div class="toolbar">
    <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input class="inp" id="invQ" type="search" placeholder="Search invoice no. or client…" value="${esc(S.invQ)}" aria-label="Search invoices"></label>
    <div class="seg" role="group" aria-label="Filter by status"><button data-act="invfilter" data-v="" class="${!S.invSt?'on':''}">All ${invs.length}</button>${ISTAT.map(s=>`<button data-act="invfilter" data-v="${s}" class="${S.invSt===s?'on':''}">${s} ${invs.filter(i=>i.status===s).length}</button>`).join('')}</div>
  </div><div id="body"></div>`;
}
function vInvoiceList(){
  const q=S.invQ.trim().toLowerCase();
  const invs=Object.values(S.invoices||{}).filter(x=>(!S.invSt||x.status===S.invSt)&&(!q||[x.no,x.client&&x.client.name,x.client&&x.client.company,x.subject].join(' ').toLowerCase().includes(q)))
    .sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.no||'').localeCompare(a.no||''));
  if(!Object.keys(S.invoices||{}).length) return `<div class="empty"><b>No invoices yet</b>Create one from scratch, convert from a quotation, or open a lead and click “+ Invoice”.<div style="margin-top:12px"><button class="btn primary" data-act="new-invoice">+ New invoice</button></div></div>`;
  if(!invs.length) return `<div class="empty"><b>No invoices match</b>Try another search or status.</div>`;
  const sum=invs.reduce((s,x)=>s+num(x.total),0);
  const totalBal=invs.reduce((s,x)=>s+docBalance(x),0);
  return `<div class="tbl-wrap"><table class="t"><thead><tr><th>Invoice no.</th><th>Client</th><th>Project</th><th>Date</th><th>Due date</th><th class="r">Total</th><th class="r">Balance</th><th>Status</th><th></th></tr></thead><tbody>
  ${invs.map(x=>{const over=(x.status==='Sent'||x.status==='Unpaid'||x.status==='Partially Paid')&&x.dueDate&&x.dueDate<today();const bal=docBalance(x);return `<tr data-act="open-inv" data-id="${x.id}"><td class="mono" style="font-weight:600;white-space:nowrap">${esc(x.no)}${sampleTag(x)}</td><td><b>${esc(x.client&&x.client.name)}</b><div class="muted" style="font-size:12px">${esc(x.client&&x.client.company)}</div></td><td>${esc(x.subject)}</td>
  <td style="white-space:nowrap">${fmtDate(x.date)}</td><td style="white-space:nowrap">${over?`<span class="chip over">Overdue</span>`:fmtDate(x.dueDate)}</td><td class="r num" style="font-weight:600">${inr(x.total)}</td><td class="r num" style="font-weight:600;color:${bal>0?'var(--danger,#b91c1c)':'var(--ok,#059669)'}">${bal>0?inr(bal):'✓ Paid'}</td>
  <td><span class="pill is-${esc(x.status.replace(/\s+/g,'-'))}">${esc(x.status)}</span></td><td class="r" style="white-space:nowrap;display:flex;gap:4px;justify-content:flex-end"><button class="btn sm ghost" data-act="list-jobcard" data-id="${x.id}" title="Workshop cutting sheet">Job card</button><button class="btn sm ghost" data-act="dup-inv" data-id="${x.id}" title="Make a copy as a new invoice">Duplicate</button></td></tr>`}).join('')}
  </tbody><tfoot><tr><td colspan="5" class="muted" style="padding:10px 12px">${invs.length} invoice${invs.length>1?'s':''}</td><td class="r num" style="padding:10px 12px;font-weight:600">${inr(sum)}</td><td class="r num" style="padding:10px 12px;font-weight:600;color:var(--danger)">${inr(totalBal)}</td><td colspan="2"></td></tr></tfoot></table></div>`;
}

/* Invoice editor */
function openInvoice(id){
  const inv=(S.invoices||{})[id]; if(!inv)return;
  const d=clean(inv); delete d.id;
  S.editing=d; S.editingId=id; S.editingOrig=inv.status; S.dirty=false; closeDrawer();
  S.route='invoice'; render(); $('#main').scrollTop=0;
}
function startInvoice(leadId,quoteId){
  S.editing=newInvoice(leadId,quoteId); S.editingId=null; S.editingOrig=null; S.dirty=false; closeDrawer();
  S.route='invoice'; render(); $('#main').scrollTop=0;
}
function vInvoice(){
  const inv=S.editing, c=inv.client||{}; const u=inv.unit==='in'?'in':inv.unit==='mm'?'mm':'ft';
  const leads=Object.values(S.leads).sort((a,b)=>a.name.localeCompare(b.name));
  const quotes=Object.values(S.quotes).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const inp=(f,lab,type='text',val,extra='')=>`<label class="field ${extra}"><span>${lab}</span><input id="inv-${f.replace('.','-')}" data-f="${f}" type="${type}" value="${esc(val)}"></label>`;
  return `${statusBanner()}<div class="q-top">
    <button class="btn ghost" data-act="inv-back">← Invoices</button>
    <div class="q-title"><div class="eyebrow">${S.editingId?'Tax invoice':'New tax invoice'}${inv.sample?' · sample':''}</div><h1>${esc(inv.no)}</h1></div>
    <div class="q-actions">
      <select class="inp" style="width:auto" data-f="status" id="inv-status" aria-label="Invoice status">${ISTAT.map(s=>`<option ${inv.status===s?'selected':''}>${s}</option>`).join('')}</select>
      ${S.editingId?`<button class="btn danger" data-act="inv-del">Delete</button>`:''}
      <button class="btn" data-act="inv-jobcard" title="Workshop cutting sheet & checklist">Job card</button>
      <button class="btn" data-act="inv-preview">Preview & share</button>
      <button class="btn primary" data-act="inv-save">Save invoice</button>
    </div></div>
  <div class="q-grid">
    <section class="panel"><h3>Client</h3><div class="grid2">
      <label class="field"><span>Link to lead</span><select id="inv-leadId" data-f="leadId"><option value="">Not linked to a lead</option>${leads.map(l=>`<option value="${l.id}" ${inv.leadId===l.id?'selected':''}>${esc(l.name)}${l.company?' · '+esc(l.company):''}</option>`).join('')}</select></label>
      <label class="field"><span>Link to quotation</span><select id="inv-quoteId" data-f="quoteId"><option value="">Not linked to a quote</option>${quotes.map(q=>`<option value="${q.id}" ${inv.quoteId===q.id?'selected':''}>${esc(q.no)} · ${esc(q.client&&q.client.name)}</option>`).join('')}</select></label>
      ${inp('client.name','Client name *','text',c.name)}${inp('client.company','Company','text',c.company)}
      ${inp('client.phone','Phone','tel',c.phone)}${inp('client.gstin','Client GSTIN','text',c.gstin)}
      <label class="field full"><span>Billing / site address</span><textarea id="inv-client-address" data-f="client.address" rows="2">${esc(c.address)}</textarea></label>
    </div></section>
    <section class="panel"><h3>Details</h3><div class="grid2">
      ${inp('no','Invoice no.','text',inv.no)}
      ${inp('subject','Project / site','text',inv.subject)}
      ${inp('date','Invoice date','date',inv.date)}${inp('dueDate','Payment due date','date',inv.dueDate)}
      <label class="field"><span>Sizes in</span><select id="inv-unit" data-f="unit"><option value="ft" ${u==='ft'?'selected':''}>Feet (ft)</option><option value="in" ${u==='in'?'selected':''}>Inches (in)</option><option value="mm" ${u==='mm'?'selected':''}>Millimetres (mm)</option></select></label>
      <label class="field"><span>GST</span><select id="inv-gst" data-f="gstMode">${Object.entries(GST).map(([k,v])=>`<option value="${k}" ${inv.gstMode===k?'selected':''}>${v}</option>`).join('')}</select></label>
      <label class="field full"><span>Discount</span><div class="disc"><select id="inv-dt" data-f="discountType" class="inp"><option value="pct" ${inv.discountType!=='flat'?'selected':''}>Percent %</option><option value="flat" ${inv.discountType==='flat'?'selected':''}>Amount ₹</option></select><input class="inp" id="inv-disc" data-f="discount" type="number" min="0" step="0.01" value="${esc(inv.discount)}"></div></label>
    </div></section>
  </div>
  <section class="panel" style="margin-bottom:16px">
    <div class="panel-h"><div><h3 style="margin:0">Items</h3><span class="muted" style="font-size:12.5px">Area = W × H × Qty in sq.ft · sq.ft = Length × Qty</span></div></div>
    <div class="items-wrap"><table class="items"><thead><tr><th>#</th><th style="width:30%">Description</th><th style="width:118px">Charge by</th><th style="width:86px" id="thW">W / L (${u})</th><th style="width:86px" id="thH">H (${u})</th><th style="width:64px">Qty</th><th style="width:96px;text-align:right">Measure</th><th style="width:92px">Rate ₹</th><th style="width:110px;text-align:right">Amount ₹</th><th></th></tr></thead>
    <tbody id="invitems">${itemsRows()}</tbody></table></div>
    <div class="items-foot" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
      <button class="btn" data-act="inv-add">+ Add blank item</button>
      <button type="button" class="btn ss-trigger foot" data-act="open-cat-picker" data-i="new">⚡ Add from rate list ▾</button>
    </div>
  </section>
  <div class="q-grid">
    <section class="panel"><h3>Terms & conditions</h3><label class="field"><span>One per line</span><textarea id="inv-terms" data-f="terms" rows="7">${esc(inv.terms)}</textarea></label>
      <label class="field" style="margin-top:12px"><span>Note to client (optional)</span><textarea id="inv-notes" data-f="notes" rows="2">${esc(inv.notes)}</textarea></label></section>
    <section class="panel"><div class="panel-h"><h3 style="margin:0">Summary & Payments</h3><button class="btn sm" data-act="add-payment">+ Record payment</button></div>
      <div class="totals" id="invtotals">${totalsHTML()}</div>
      <div id="invpays" style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px">${paymentsHTML(inv)}</div></section>
  </div>`;
}

function itemsRows(){
  const doc=S.editing; const c=calc(doc);
  return (doc.items||[]).map((it,i)=>`<tr data-row="${i}"><td class="n">${i+1}</td>
    <td><textarea data-i="${i}" data-k="desc" rows="2" aria-label="Item ${i+1} description" placeholder="e.g. 10 mm clear toughened, shower panel">${esc(it.desc)}</textarea>
      <div style="margin-top:4px">
        <button type="button" class="ss-trigger" data-act="open-cat-picker" data-i="${i}" title="Pick from rate list" style="width:100%">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:210px">⚡ ${it.desc?esc(it.desc):'Pick from rate list…'}</span>
          <span class="ss-trigger-arrow">▾</span>
        </button>
      </div></td>
    <td><select data-i="${i}" data-k="kind" aria-label="Charge by">${Object.entries(KINDS).map(([k,v])=>`<option value="${k}" ${it.kind===k?'selected':''}>${v.label}</option>`).join('')}</select></td>
    <td><input data-i="${i}" data-k="w" type="number" min="0" step="any" value="${esc(it.w)}" ${it.kind==='nos'?'disabled':''} aria-label="Width or length"></td>
    <td><input data-i="${i}" data-k="h" type="number" min="0" step="any" value="${esc(it.h)}" ${it.kind!=='area'?'disabled':''} aria-label="Height"></td>
    <td><input data-i="${i}" data-k="qty" type="number" min="0" step="any" value="${esc(it.qty)}" aria-label="Quantity"></td>
    <td class="num" id="m-${i}">${c.rows[i].m} ${KINDS[it.kind].unit}</td>
    <td><input data-i="${i}" data-k="rate" type="number" min="0" step="any" value="${esc(it.rate)}" aria-label="Rate"></td>
    <td class="num" id="a-${i}" style="font-weight:600">${inr2(c.rows[i].amt)}</td>
    <td><button class="icon-btn" data-act="${S.route==='invoice'?'inv-rm':'q-rm'}" data-i="${i}" aria-label="Remove item ${i+1}" title="Remove">×</button></td></tr>`).join('')||`<tr><td colspan="10" class="muted" style="padding:16px">No items. Add one below.</td></tr>`;
}

function totalsHTML(){
  const doc=S.editing, c=calc(doc);
  const paid=docPaid(doc);
  const bal=Math.max(0, c.total - paid);
  return `<div class="trow"><span>${c.transport?'Items subtotal':'Subtotal'}</span><span>₹ ${inr2(c.itemsSub)}</span></div>
  ${c.transport?`<div class="trow"><span>Transport charges</span><span>+ ₹ ${inr2(c.transport)}</span></div>`:''}
  ${c.disc?`<div class="trow"><span>Discount${doc.discountType!=='flat'?' ('+num(doc.discount)+'%)':''}</span><span>− ₹ ${inr2(c.disc)}</span></div>`:''}
  ${(c.disc||c.transport)?`<div class="trow"><span>Sub total (taxable)</span><span>₹ ${inr2(c.taxable)}</span></div>`:''}
  ${doc.gstMode==='cgst'?`<div class="trow"><span>CGST 9%</span><span>₹ ${inr2(c.cgst)}</span></div><div class="trow"><span>SGST 9%</span><span>₹ ${inr2(c.sgst)}</span></div>`:''}
  ${doc.gstMode==='igst'?`<div class="trow"><span>IGST 18%</span><span>₹ ${inr2(c.igst)}</span></div>`:''}
  ${c.ro?`<div class="trow"><span>Round off</span><span>${c.ro>0?'+':'−'} ₹ ${inr2(Math.abs(c.ro))}</span></div>`:''}
  <div class="trow grand"><span>Grand total</span><span>${inr(c.total)}</span></div>
  <div class="words">${rupeesWords(c.total)}</div>
  ${paid>0?`<div class="trow" style="color:var(--ok,#059669);margin-top:8px"><span>Paid / Advance received</span><span>− ${inr(paid)}</span></div>`:''}
  <div class="trow" style="font-weight:700;font-size:14.5px;color:${bal>0?'var(--danger,#b91c1c)':'var(--ok,#059669)'};border-top:1px dashed var(--line);padding-top:6px;margin-top:6px"><span>Balance due</span><span>${inr(bal)}</span></div>`;
}

function refreshItem(i){
  const doc=S.editing; if(!doc)return; const c=calc(doc),it=doc.items[i]; if(!it)return;
  const m=$('#m-'+i),a=$('#a-'+i); if(m)m.textContent=c.rows[i].m+' '+KINDS[it.kind].unit; if(a)a.textContent=inr2(c.rows[i].amt);
}
function refreshTotals(){
  const t=$('#qtotals')||$('#pitotals')||$('#invtotals'); if(t)t.innerHTML=totalsHTML();
  const p=$('#qpays')||$('#pipays')||$('#invpays'); if(p)p.innerHTML=paymentsHTML(S.editing);
}
function refreshItems(){
  if(S.route==='proforma'){ const t=$('#piitems'); if(t)t.innerHTML=proformaItemsRows(); }
  else { const t=$('#qitems')||$('#invitems'); if(t)t.innerHTML=itemsRows(); }
  refreshTotals();
}
function setPath(o,p,v){ const k=p.split('.'); let x=o; for(let i=0;i<k.length-1;i++){ x[k[i]]=x[k[i]]||{}; x=x[k[i]]; } x[k[k.length-1]]=v; }

function searchCatalog(query){
  const cat = S.settings.catalog || [];
  const q = String(query||'').trim().toLowerCase();
  if(!q) return cat;
  const words = q.split(/\s+/).filter(Boolean);
  return cat.filter(c => {
    const str = `${c.name} ${KINDS[c.kind]?KINDS[c.kind].label:''} ${c.rate} ${KINDS[c.kind]?KINDS[c.kind].unit:''}`.toLowerCase();
    return words.every(w => str.includes(w));
  });
}

function renderCatPickerList(query){
  const list = $('#catPickerList');
  if(!list) return;
  const matches = searchCatalog(query);
  if(!matches || !matches.length){
    list.innerHTML = `<div class="cat-picker-empty">Koi product match nahi mila.</div>`;
    return;
  }
  list.innerHTML = matches.map((c, idx) => {
    const unit = KINDS[c.kind] ? KINDS[c.kind].unit : '';
    const label = KINDS[c.kind] ? KINDS[c.kind].label : '';
    return `<div class="cat-picker-item ${idx===0?'active':''}" data-act="pick-cat-picker-item" data-cid="${esc(c.id||('c'+(idx+1)))}">
      <div class="cat-picker-name">
        <div>${esc(c.name)}</div>
        <div style="font-size:11px;color:var(--muted);font-weight:normal">${esc(label)}</div>
      </div>
      <div class="cat-picker-meta">
        <span class="cat-picker-rate">₹${num(c.rate)}</span><span class="muted">/${unit}</span>
      </div>
    </div>`;
  }).join('');
}

function openCatPicker(btn, targetI){
  const menu = $('#catPickerMenu');
  if(!menu) return;
  if(!menu.hidden && S._catPickerTarget === targetI){
    closeCatPicker();
    return;
  }
  S._catPickerTarget = targetI;
  const rect = btn.getBoundingClientRect();
  menu.hidden = false;
  
  const menuW = 330;
  let left = rect.left;
  if(left + menuW > window.innerWidth - 12){
    left = Math.max(10, window.innerWidth - menuW - 12);
  }
  let top = rect.bottom + 4;
  const menuH = 320;
  if(top + menuH > window.innerHeight && rect.top > menuH){
    top = Math.max(10, rect.top - menuH - 4);
  }
  menu.style.left = left + 'px';
  menu.style.top = top + 'px';
  
  const inp = $('#catPickerSearch');
  if(inp){
    inp.value = '';
    setTimeout(() => inp.focus(), 30);
  }
  renderCatPickerList('');
}

function closeCatPicker(){
  const menu = $('#catPickerMenu');
  if(menu) menu.hidden = true;
  S._catPickerTarget = null;
}

function applyCatalogItem(c, targetIndex){
  if(!c || !S.editing) return;
  const items = S.editing.items = S.editing.items || [];
  let updatedIdx = 0;
  if(targetIndex != null && items[targetIndex]){
    const it = items[targetIndex];
    it.desc = c.name;
    it.kind = c.kind;
    it.rate = c.rate;
    if(!it.qty) it.qty = 1;
    updatedIdx = targetIndex;
  } else {
    const idx = items.findIndex(it => !it.desc && !num(it.rate));
    if(idx !== -1){
      const it = items[idx];
      it.desc = c.name;
      it.kind = c.kind;
      it.rate = c.rate;
      if(!it.qty) it.qty = 1;
      updatedIdx = idx;
    } else {
      items.push({desc:c.name, kind:c.kind, actualW:'', actualH:'', w:'', h:'', qty:1, rate:c.rate});
      updatedIdx = items.length - 1;
    }
  }
  S.dirty = true;
  refreshItems();
  setTimeout(() => {
    const rowEl = document.querySelector(`tr[data-row="${updatedIdx}"]`);
    if(rowEl){
      const awInp = rowEl.querySelector('input[data-k="actualW"]');
      const wInp = rowEl.querySelector('input[data-k="w"]');
      const qInp = rowEl.querySelector('input[data-k="qty"]');
      if(awInp && !awInp.disabled) awInp.focus();
      else if(wInp && !wInp.disabled) wInp.focus();
      else if(qInp) qInp.focus();
    }
  }, 60);
}

function showKindMigrationModal(){
  showModal(`<div class="modal-h"><h2>Enable Running ft in Supabase</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div>
  <div class="modal-b">
    <p style="margin-top:0">Aapke Supabase database me <b>Running ft</b> option allow karne ke liye Supabase SQL Editor me ye SQL run kijiye:</p>
    <textarea id="migSql" class="inp" readonly rows="10" style="width:100%;font-family:var(--mono);font-size:12px;background:var(--surface-2);margin:10px 0;white-space:pre">ALTER TABLE public.quotation_items DROP CONSTRAINT IF EXISTS quotation_items_kind_check;
ALTER TABLE public.quotation_items ADD CONSTRAINT quotation_items_kind_check CHECK (kind IN ('area','rft','running','nos'));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='invoice_items') THEN
    ALTER TABLE public.invoice_items DROP CONSTRAINT IF EXISTS invoice_items_kind_check;
    ALTER TABLE public.invoice_items ADD CONSTRAINT invoice_items_kind_check CHECK (kind IN ('area','rft','running','nos'));
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='proforma_invoice_items') THEN
    ALTER TABLE public.proforma_invoice_items DROP CONSTRAINT IF EXISTS proforma_invoice_items_kind_check;
    ALTER TABLE public.proforma_invoice_items ADD CONSTRAINT proforma_invoice_items_kind_check CHECK (kind IN ('area','rft','running','nos'));
  END IF;
END $$;</textarea>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn primary" data-act="copy-mig-sql">📋 Copy SQL</button>
      <button class="btn" data-act="close-modal">Close</button>
    </div>
    <ol style="margin:16px 0 0;padding-left:20px;font-size:13px;color:var(--muted);line-height:1.6">
      <li>Supabase dashboard kholiye (https://supabase.com/dashboard)</li>
      <li>Left side me <b>SQL Editor</b> par click kijiye</li>
      <li>Ye SQL paste karke <b>Run</b> click kijiye</li>
    </ol>
  </div>`);
}

function showUnitMigrationModal(){
  showModal(`<div class="modal-h"><h2>Update Supabase for Feet (ft)</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div>
  <div class="modal-b">
    <p style="margin-top:0">Aapke Supabase database me abhi purana rule laga hai jisme sirf <code>mm</code> aur <code>in</code> allowed tha. <b>Feet (ft)</b> enable karne ke liye Supabase me ye SQL run kijiye:</p>
    <textarea id="migSql" class="inp" readonly rows="8" style="width:100%;font-family:var(--mono);font-size:12px;background:var(--surface-2);margin:10px 0;white-space:pre">ALTER TABLE public.quotations DROP CONSTRAINT IF EXISTS quotations_unit_check;
ALTER TABLE public.quotations ADD CONSTRAINT quotations_unit_check CHECK (unit IN ('ft','in','mm'));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='invoices') THEN
    ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_unit_check;
    ALTER TABLE public.invoices ADD CONSTRAINT invoices_unit_check CHECK (unit IN ('ft','in','mm'));
  END IF;
END $$;</textarea>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn primary" data-act="copy-mig-sql">📋 Copy SQL</button>
      <button class="btn" data-act="close-modal">Close</button>
    </div>
    <ol style="margin:16px 0 0;padding-left:20px;font-size:13px;color:var(--muted);line-height:1.6">
      <li>Supabase dashboard kholiye (https://supabase.com/dashboard)</li>
      <li>Left side me <b>SQL Editor</b> par click kijiye</li>
      <li>Ye SQL paste karke <b>Run</b> click kijiye</li>
    </ol>
  </div>`);
}

function showInvoiceMigrationModal(){
  showModal(`<div class="modal-h"><h2>Enable Invoices in Supabase</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div>
  <div class="modal-b">
    <p style="margin-top:0">Aapke Supabase database me <b>Invoices</b> table aur <b>save_invoice</b> function abhi create nahi hua hai. Ise enable karne ke liye niche diya gaya SQL Supabase me Run kijiye:</p>
    <textarea id="migSql" class="inp" readonly rows="10" style="width:100%;font-family:var(--mono);font-size:11.5px;background:var(--surface-2);margin:10px 0;white-space:pre">-- 1. Create Invoices table
create table if not exists public.invoices (
  id             uuid primary key default gen_random_uuid(),
  no             text not null unique,
  lead_id        uuid references public.leads(id) on delete set null,
  quote_id       uuid references public.quotations(id) on delete set null,
  subject        text not null default '',
  client_name    text not null default '',
  client_company text not null default '',
  client_phone   text not null default '',
  client_email   text not null default '',
  client_address text not null default '',
  client_gstin   text not null default '',
  date           date not null default current_date,
  due_date       date,
  unit           text not null default 'ft'   check (unit in ('ft','in','mm')),
  gst_mode       text not null default 'cgst' check (gst_mode in ('cgst','igst','none')),
  discount_type  text not null default 'pct'  check (discount_type in ('pct','flat')),
  discount       numeric(14,2) not null default 0,
  terms          text not null default '',
  notes          text not null default '',
  status         text not null default 'Draft' check (status in ('Draft','Sent','Unpaid','Paid','Partially Paid','Cancelled')),
  total          numeric(14,2) not null default 0,
  sample         boolean not null default false,
  created_by     uuid default auth.uid() references auth.users(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists invoices_lead_idx  on public.invoices (lead_id);
create index if not exists invoices_quote_idx on public.invoices (quote_id);
create index if not exists invoices_date_idx  on public.invoices (date desc);

-- 2. Create Invoice Items table
create table if not exists public.invoice_items (
  id           uuid primary key default gen_random_uuid(),
  invoice_id   uuid not null references public.invoices(id) on delete cascade,
  position     int  not null default 0,
  description  text not null default '',
  kind         text not null default 'area' check (kind in ('area','rft','running','nos')),
  w            numeric(12,2),
  h            numeric(12,2),
  qty          numeric(12,2) not null default 0,
  rate         numeric(14,2) not null default 0
);
create index if not exists invoice_items_inv_idx on public.invoice_items (invoice_id, position);

-- 3. RLS & Permissions
alter table public.invoices        enable row level security;
alter table public.invoice_items   enable row level security;

drop policy if exists "team full access" on public.invoices;
create policy "team full access" on public.invoices for all to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "team full access" on public.invoice_items;
create policy "team full access" on public.invoice_items for all to authenticated using (public.is_member()) with check (public.is_member());

grant select, insert, update, delete on public.invoices, public.invoice_items to authenticated;

-- 4. save_invoice function
create or replace function public.save_invoice(p jsonb, p_items jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_id uuid := coalesce(nullif(p->>'id','')::uuid, gen_random_uuid());
begin
  if not public.is_member() then
    raise exception 'You are not on the GlassStudio team.' using errcode = '42501';
  end if;

  insert into public.invoices as inv (
    id, no, lead_id, quote_id, subject, client_name, client_company, client_phone, client_email, client_address, client_gstin,
    date, due_date, unit, gst_mode, discount_type, discount, terms, notes, status, total, sample)
  values (
    v_id, p->>'no', nullif(p->>'lead_id','')::uuid, nullif(p->>'quote_id','')::uuid, coalesce(p->>'subject',''),
    coalesce(p->>'client_name',''), coalesce(p->>'client_company',''), coalesce(p->>'client_phone',''),
    coalesce(p->>'client_email',''), coalesce(p->>'client_address',''), coalesce(p->>'client_gstin',''),
    coalesce(nullif(p->>'date','')::date, current_date), nullif(p->>'due_date','')::date,
    coalesce(nullif(p->>'unit',''),'ft'), coalesce(nullif(p->>'gst_mode',''),'cgst'), coalesce(nullif(p->>'discount_type',''),'pct'),
    coalesce(nullif(p->>'discount','')::numeric,0), coalesce(p->>'terms',''), coalesce(p->>'notes',''),
    coalesce(nullif(p->>'status',''),'Draft'), coalesce(nullif(p->>'total','')::numeric,0), coalesce((p->>'sample')::boolean,false))
  on conflict (id) do update set
    no = excluded.no, lead_id = excluded.lead_id, quote_id = excluded.quote_id, subject = excluded.subject,
    client_name = excluded.client_name, client_company = excluded.client_company, client_phone = excluded.client_phone,
    client_email = excluded.client_email, client_address = excluded.client_address, client_gstin = excluded.client_gstin,
    date = excluded.date, due_date = excluded.due_date, unit = excluded.unit, gst_mode = excluded.gst_mode,
    discount_type = excluded.discount_type, discount = excluded.discount, terms = excluded.terms, notes = excluded.notes,
    status = excluded.status, total = excluded.total;

  delete from public.invoice_items where invoice_id = v_id;

  insert into public.invoice_items (invoice_id, position, description, kind, w, h, qty, rate)
  select v_id, (t.ord - 1)::int,
         coalesce(t.e->>'desc',''), coalesce(nullif(t.e->>'kind',''),'area'),
         nullif(t.e->>'w','')::numeric, nullif(t.e->>'h','')::numeric,
         coalesce(nullif(t.e->>'qty','')::numeric,0), coalesce(nullif(t.e->>'rate','')::numeric,0)
  from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) with ordinality as t(e, ord);

  return v_id;
end $$;

revoke all on function public.save_invoice(jsonb, jsonb) from public, anon;
grant execute on function public.save_invoice(jsonb, jsonb) to authenticated;</textarea>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn primary" data-act="copy-mig-sql">📋 Copy SQL</button>
      <button class="btn" data-act="close-modal">Close</button>
    </div>
    <ol style="margin:16px 0 0;padding-left:20px;font-size:13px;color:var(--muted);line-height:1.6">
      <li>Supabase dashboard kholiye (https://supabase.com/dashboard)</li>
      <li>Left menu me <b>SQL Editor</b> par click kijiye</li>
      <li>Upar ka SQL copy karke wahan paste karein aur <b>Run</b> dabayein</li>
    </ol>
  </div>`);
}

function showProformaMigrationModal(){
  showModal(`<div class="modal-h"><h2>Enable Proforma Invoices in Supabase</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div>
  <div class="modal-b">
    <p style="margin-top:0">Aapke Supabase database me <b>Proforma Invoices</b> table aur <b>save_proforma_invoice</b> function abhi create nahi hua hai. Ise enable karne ke liye niche diya gaya SQL Supabase me Run kijiye:</p>
    <textarea id="migSql" class="inp" readonly rows="10" style="width:100%;font-family:var(--mono);font-size:11.5px;background:var(--surface-2);margin:10px 0;white-space:pre">-- 1. Allow 'proforma' in lead_activity
alter table public.lead_activity drop constraint if exists lead_activity_kind_check;
alter table public.lead_activity add constraint lead_activity_kind_check check (kind in ('note','status','call','created','quote','invoice','proforma'));

-- 2. Create Proforma Invoices table
create table if not exists public.proforma_invoices (
  id             uuid primary key default gen_random_uuid(),
  no             text not null unique,
  lead_id        uuid references public.leads(id) on delete set null,
  quote_id       uuid references public.quotations(id) on delete set null,
  subject        text not null default '',
  client_name    text not null default '',
  client_company text not null default '',
  client_phone   text not null default '',
  client_email   text not null default '',
  client_address text not null default '',
  client_gstin   text not null default '',
  ship_company   text not null default '',
  ship_address   text not null default '',
  ship_phone     text not null default '',
  date           date not null default current_date,
  valid_till     date,
  unit           text not null default 'ft'   check (unit in ('ft','in','mm')),
  gst_mode       text not null default 'cgst' check (gst_mode in ('cgst','igst','none')),
  transport      numeric(14,2) not null default 0,
  discount_type  text not null default 'pct'  check (discount_type in ('pct','flat')),
  discount       numeric(14,2) not null default 0,
  terms          text not null default '',
  notes          text not null default '',
  status         text not null default 'Draft' check (status in ('Draft','Sent','Confirmed','Advance Received','Converted','Cancelled')),
  total          numeric(14,2) not null default 0,
  sample         boolean not null default false,
  created_by     uuid default auth.uid() references auth.users(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists proforma_invoices_lead_idx  on public.proforma_invoices (lead_id);
create index if not exists proforma_invoices_quote_idx on public.proforma_invoices (quote_id);
create index if not exists proforma_invoices_date_idx  on public.proforma_invoices (date desc);

-- 3. Create Proforma Invoice Items table
create table if not exists public.proforma_invoice_items (
  id           uuid primary key default gen_random_uuid(),
  proforma_id  uuid not null references public.proforma_invoices(id) on delete cascade,
  position     int  not null default 0,
  description  text not null default '',
  kind         text not null default 'area' check (kind in ('area','rft','running','nos')),
  actual_w     numeric(12,2),
  actual_h     numeric(12,2),
  w            numeric(12,2),
  h            numeric(12,2),
  qty          numeric(12,2) not null default 0,
  rate         numeric(14,2) not null default 0
);
create index if not exists proforma_invoice_items_pi_idx on public.proforma_invoice_items (proforma_id, position);

-- 4. RLS & Permissions
alter table public.proforma_invoices      enable row level security;
alter table public.proforma_invoice_items enable row level security;

drop policy if exists "team full access" on public.proforma_invoices;
create policy "team full access" on public.proforma_invoices for all to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "team full access" on public.proforma_invoice_items;
create policy "team full access" on public.proforma_invoice_items for all to authenticated using (public.is_member()) with check (public.is_member());

grant select, insert, update, delete on public.proforma_invoices, public.proforma_invoice_items to authenticated;

drop trigger if exists proforma_touch on public.proforma_invoices;
create trigger proforma_touch before update on public.proforma_invoices for each row execute function public.touch_updated_at();

-- 5. save_proforma_invoice function
create or replace function public.save_proforma_invoice(p jsonb, p_items jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_id uuid := coalesce(nullif(p->>'id','')::uuid, gen_random_uuid());
begin
  if not public.is_member() then
    raise exception 'You are not on the GlassStudio team.' using errcode = '42501';
  end if;

  insert into public.proforma_invoices as pi (
    id, no, lead_id, quote_id, subject, client_name, client_company, client_phone, client_email, client_address, client_gstin,
    ship_company, ship_address, ship_phone,
    date, valid_till, unit, gst_mode, transport, discount_type, discount, terms, notes, status, total, sample)
  values (
    v_id, p->>'no', nullif(p->>'lead_id','')::uuid, nullif(p->>'quote_id','')::uuid, coalesce(p->>'subject',''),
    coalesce(p->>'client_name',''), coalesce(p->>'client_company',''), coalesce(p->>'client_phone',''),
    coalesce(p->>'client_email',''), coalesce(p->>'client_address',''), coalesce(p->>'client_gstin',''),
    coalesce(p->>'ship_company',''), coalesce(p->>'ship_address',''), coalesce(p->>'ship_phone',''),
    coalesce(nullif(p->>'date','')::date, current_date), nullif(p->>'valid_till','')::date,
    coalesce(nullif(p->>'unit',''),'ft'), coalesce(nullif(p->>'gst_mode',''),'cgst'),
    coalesce(nullif(p->>'transport','')::numeric,0), coalesce(nullif(p->>'discount_type',''),'pct'),
    coalesce(nullif(p->>'discount','')::numeric,0), coalesce(p->>'terms',''), coalesce(p->>'notes',''),
    coalesce(nullif(p->>'status',''),'Draft'), coalesce(nullif(p->>'total','')::numeric,0), coalesce((p->>'sample')::boolean,false))
  on conflict (id) do update set
    no = excluded.no, lead_id = excluded.lead_id, quote_id = excluded.quote_id, subject = excluded.subject,
    client_name = excluded.client_name, client_company = excluded.client_company, client_phone = excluded.client_phone,
    client_email = excluded.client_email, client_address = excluded.client_address, client_gstin = excluded.client_gstin,
    ship_company = excluded.ship_company, ship_address = excluded.ship_address, ship_phone = excluded.ship_phone,
    date = excluded.date, valid_till = excluded.valid_till, unit = excluded.unit, gst_mode = excluded.gst_mode,
    transport = excluded.transport, discount_type = excluded.discount_type, discount = excluded.discount,
    terms = excluded.terms, notes = excluded.notes, status = excluded.status, total = excluded.total;

  delete from public.proforma_invoice_items where proforma_id = v_id;

  insert into public.proforma_invoice_items (proforma_id, position, description, kind, actual_w, actual_h, w, h, qty, rate)
  select v_id, (t.ord - 1)::int,
         coalesce(t.e->>'desc',''), coalesce(nullif(t.e->>'kind',''),'area'),
         nullif(t.e->>'actual_w','')::numeric, nullif(t.e->>'actual_h','')::numeric,
         nullif(t.e->>'w','')::numeric, nullif(t.e->>'h','')::numeric,
         coalesce(nullif(t.e->>'qty','')::numeric,0), coalesce(nullif(t.e->>'rate','')::numeric,0)
  from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) with ordinality as t(e, ord);

  return v_id;
end $$;

revoke all on function public.save_proforma_invoice(jsonb, jsonb) from public, anon;
grant execute on function public.save_proforma_invoice(jsonb, jsonb) to authenticated;</textarea>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn primary" data-act="copy-mig-sql">📋 Copy SQL</button>
      <button class="btn" data-act="close-modal">Close</button>
    </div>
    <ol style="margin:16px 0 0;padding-left:20px;font-size:13px;color:var(--muted);line-height:1.6">
      <li>Supabase dashboard kholiye (https://supabase.com/dashboard)</li>
      <li>Left menu me <b>SQL Editor</b> par click kijiye</li>
      <li>Upar ka SQL copy karke wahan paste karein aur <b>Run</b> dabayein</li>
    </ol>
  </div>`);
}

async function saveQuote(){
  const q=S.editing;
  if(!(q.client&&q.client.name||'').trim()){ toast('Add the client name before saving.','err'); const e=$('#q-client-name'); if(e)e.focus(); return; }
  q.items=q.items.filter(it=>it.desc||num(it.rate)||num(it.w));
  if(!q.items.length){ q.items=[blankItem()]; toast('Add at least one item with a description and rate.','err'); refreshItems(); return; }
  if(q.leadId&&!S.leads[q.leadId]) q.leadId='';
  const isNew=!S.editingId; const id=S.editingId||newId();
  const c=calc(q); q.total=c.total;
  const btn=$('[data-act=q-save]'); if(btn){ btn.disabled=true; btn.textContent='Saving…'; }
  let res;
  pending++; syncBadge();
  try{
    res=await sb.rpc('save_quotation',{p:quoteToRow(q,id),p_items:itemsToRows(q.items)});
    if(res.error&&res.error.code==='23505'&&isNew){
      await Store.loadAll(); q.no=nextQuoteNo(q.date);
      res=await sb.rpc('save_quotation',{p:quoteToRow(q,id),p_items:itemsToRows(q.items)});
    }
  }catch(e){ res={error:e}; }
  finally{ pending--; syncBadge(); }
  if(btn){ btn.disabled=false; btn.textContent='Save quotation'; }
  if(res.error){
    const errMsg=(res.error.message||'')+(res.error.details||'');
    if(res.error.code==='23514'&&/kind/i.test(errMsg)){
      showKindMigrationModal();
      return;
    }
    if(res.error.code==='23514'&&(/unit/i.test(errMsg)||q.unit==='ft')){
      showUnitMigrationModal();
      return;
    }
    toast("Couldn't save: "+dbMessage(res.error),'err'); return;
  }
  const now=Date.now();
  S.quotes[id]=Object.assign(clean(q),{id,updatedAt:now,createdAt:q.createdAt||now});
  S.editing.createdAt=q.createdAt||now;
  S.editingId=id; S.dirty=false;
  const prev=S.editingOrig; S.editingOrig=q.status;
  if(q.leadId&&S.leads[q.leadId]){
    if(isNew) updateLead(q.leadId,{},`Quotation ${q.no} created · ${inr(c.total)}`,'quote');
    else if(prev!==q.status) updateLead(q.leadId,{},`Quotation ${q.no} marked ${q.status}`,'quote');
  }
  toast(isNew?`Quotation ${q.no} saved`:'Quotation saved');
  render();
  const l=q.leadId&&S.leads[q.leadId];
  if(q.status==='Accepted'&&prev!=='Accepted'&&l&&l.status!=='Partner'){
    if(await confirmBox('Quotation accepted','Move '+l.name+' to Partner in your pipeline?','Move to Partner')){ setStatus(l.id,'Partner'); }
  } else if(q.status==='Sent'&&prev!=='Sent'&&l&&sIdx(l.status)<2){
    if(await confirmBox('Quotation sent','Move '+l.name+' to Follow-up and set a reminder for 3 days from now?','Yes, set follow-up')){
      updateLead(l.id,{status:'Follow-up',followUp:addDays(today(),3)},`Status: ${l.status} → Follow-up`,'status');
    }
  }
}

async function saveInvoice(){
  const inv=S.editing;
  if(!(inv.client&&inv.client.name||'').trim()){ toast('Add the client name before saving.','err'); const e=$('#inv-client-name'); if(e)e.focus(); return; }
  inv.items=inv.items.filter(it=>it.desc||num(it.rate)||num(it.w));
  if(!inv.items.length){ inv.items=[blankItem()]; toast('Add at least one item with a description and rate.','err'); refreshItems(); return; }
  if(inv.leadId&&!S.leads[inv.leadId]) inv.leadId='';
  if(inv.quoteId&&!S.quotes[inv.quoteId]) inv.quoteId='';
  const isNew=!S.editingId; const id=S.editingId||newId();
  const c=calc(inv); inv.total=c.total;
  const btn=$('[data-act=inv-save]'); if(btn){ btn.disabled=true; btn.textContent='Saving…'; }
  let res;
  pending++; syncBadge();
  try{
    res=await sb.rpc('save_invoice',{p:invoiceToRow(inv,id),p_items:itemsToRows(inv.items)});
    if(res.error&&res.error.code==='23505'&&isNew){
      await Store.loadAll(); inv.no=nextInvoiceNo(inv.date);
      res=await sb.rpc('save_invoice',{p:invoiceToRow(inv,id),p_items:itemsToRows(inv.items)});
    }
  }catch(e){ res={error:e}; }
  finally{ pending--; syncBadge(); }
  if(btn){ btn.disabled=false; btn.textContent='Save invoice'; }
  if(res.error){
    const errMsg = (res.error.message||'') + ' ' + (res.error.details||'');
    if(res.error.code==='23514'&&/kind/i.test(errMsg)){
      showKindMigrationModal();
      return;
    }
    if(res.error.code==='23514'&&(/unit/i.test(errMsg)||inv.unit==='ft')){
      showUnitMigrationModal();
      return;
    }
    if(/save_invoice/i.test(errMsg) || /function.*schema/i.test(errMsg) || res.error.code==='PGRST202' || res.error.code==='42883' || res.error.code==='42P01'){
      showInvoiceMigrationModal();
      return;
    }
    toast("Couldn't save: "+dbMessage(res.error),'err'); return;
  }
  const now=Date.now();
  S.invoices[id]=Object.assign(clean(inv),{id,updatedAt:now,createdAt:inv.createdAt||now});
  S.editing.createdAt=inv.createdAt||now;
  S.editingId=id; S.dirty=false;
  const prev=S.editingOrig; S.editingOrig=inv.status;
  if(inv.leadId&&S.leads[inv.leadId]){
    if(isNew) updateLead(inv.leadId,{},`Invoice ${inv.no} created · ${inr(c.total)}`,'invoice');
    else if(prev!==inv.status) updateLead(inv.leadId,{},`Invoice ${inv.no} marked ${inv.status}`,'invoice');
  }
  toast(isNew?`Invoice ${inv.no} saved`:'Invoice saved');
  render();
}

async function saveProforma(){
  const pi=S.editing;
  if(!((pi.client&&(pi.client.name||pi.client.company)||'').trim())){ toast('Add customer company or contact person before saving.','err'); const e=$('#pi-client-name')||$('#pi-client-company'); if(e)e.focus(); return; }
  pi.items=pi.items.filter(it=>it.desc||num(it.rate)||num(it.w)||num(it.actualW));
  if(!pi.items.length){ pi.items=[blankProformaItem()]; toast('Add at least one item with a description and rate.','err'); refreshItems(); return; }
  if(pi.leadId&&!S.leads[pi.leadId]) pi.leadId='';
  if(pi.quoteId&&!S.quotes[pi.quoteId]) pi.quoteId='';
  const isNew=!S.editingId; const id=S.editingId||newId();
  const c=calc(pi); pi.total=c.total;
  const btn=$('[data-act=pi-save]'); if(btn){ btn.disabled=true; btn.textContent='Saving…'; }
  let res;
  pending++; syncBadge();
  try{
    res=await sb.rpc('save_proforma_invoice',{p:proformaToRow(pi,id),p_items:proformaItemsToRows(pi.items)});
    if(res.error&&res.error.code==='23505'&&isNew){
      await Store.loadAll(); pi.no=nextProformaNo(pi.date);
      res=await sb.rpc('save_proforma_invoice',{p:proformaToRow(pi,id),p_items:proformaItemsToRows(pi.items)});
    }
  }catch(e){ res={error:e}; }
  finally{ pending--; syncBadge(); }
  if(btn){ btn.disabled=false; btn.textContent='Save proforma'; }
  if(res.error){
    const errMsg=(res.error.message||'')+' '+(res.error.details||'');
    if(res.error.code==='23514'&&/kind/i.test(errMsg)){
      showKindMigrationModal();
      return;
    }
    if(res.error.code==='23514'&&(/unit/i.test(errMsg)||pi.unit==='ft')){
      showUnitMigrationModal();
      return;
    }
    if(/save_proforma_invoice/i.test(errMsg)||/proforma_invoices/i.test(errMsg)||/function.*schema/i.test(errMsg)||res.error.code==='PGRST202'||res.error.code==='42883'||res.error.code==='42P01'){
      showProformaMigrationModal();
      return;
    }
    toast("Couldn't save: "+dbMessage(res.error),'err'); return;
  }
  const now=Date.now();
  S.proformas[id]=Object.assign(clean(pi),{id,updatedAt:now,createdAt:pi.createdAt||now});
  S.editing.createdAt=pi.createdAt||now;
  S.editingId=id; S.dirty=false; S.proformasNeedMigration=false;
  const prev=S.editingOrig; S.editingOrig=pi.status;
  if(pi.leadId&&S.leads[pi.leadId]){
    if(isNew) updateLead(pi.leadId,{},`Proforma Invoice ${pi.no} created · ${inr(c.total)}`,'proforma');
    else if(prev!==pi.status) updateLead(pi.leadId,{},`Proforma Invoice ${pi.no} marked ${pi.status}`,'proforma');
  }
  toast(isNew?`Proforma ${pi.no} saved`:'Proforma saved');
  render();
}

function upiQrHTML(doc, bal){
  const st = S.settings, bank = st.bank || {};
  if(bank.qrImage){
    return `<div class="upi-box" style="text-align:center;padding:6px;background:#fff;border:1px solid #e2e8f0;border-radius:6px;display:inline-block">
      <img src="${bank.qrImage}" alt="Scan & Pay" style="width:105px;height:105px;object-fit:contain;display:block">
      <div style="font-size:9.5px;font-weight:600;color:#475569;margin-top:4px">SCAN &amp; PAY UPI</div>
    </div>`;
  }
  if(bank.upi){
    const bAmt = Math.round(num(bal));
    const upiUri = `upi://pay?pa=${encodeURIComponent(bank.upi)}&pn=${encodeURIComponent(st.company||'GlassStudio')}${bAmt>0?`&am=${bAmt}`:''}&cu=INR&tn=${encodeURIComponent(doc.no||'GlassStudio')}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&margin=2&data=${encodeURIComponent(upiUri)}`;
    return `<div class="upi-box" style="text-align:center;padding:6px;background:#fff;border:1px solid #e2e8f0;border-radius:6px;display:inline-block">
      <img src="${qrUrl}" alt="UPI QR" style="width:105px;height:105px;display:block">
      <div style="font-size:9.5px;font-weight:600;color:#475569;margin-top:4px">SCAN TO PAY${bAmt>0?' '+inr(bAmt):''}</div>
    </div>`;
  }
  return '';
}

function paymentsHTML(doc){
  const pays = (doc && doc.payments) || [];
  if(!pays.length){
    return `<div class="muted" style="font-size:12px;display:flex;justify-content:space-between;align-items:center;padding:4px 0">
      <span>No payments recorded yet.</span>
      <button class="linkbtn" data-act="add-payment" style="font-size:12px">+ Record advance</button>
    </div>`;
  }
  return `<div>
    <div style="font-size:11px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);margin-bottom:8px">Payment history (${pays.length})</div>
    <div style="display:flex;flex-direction:column;gap:6px">
      ${pays.map((p,idx)=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:var(--subtle);border-radius:6px;font-size:12px">
        <div>
          <b>${inr(p.amount)}</b> <span class="muted">via ${esc(p.mode||'UPI')} · ${fmtShort(p.date||today())}</span>
          ${p.note?`<div class="muted" style="font-size:11px">${esc(p.note)}</div>`:''}
        </div>
        <button class="icon-btn" data-act="del-payment" data-idx="${idx}" title="Remove payment" aria-label="Remove payment" style="font-size:14px;padding:2px 6px">×</button>
      </div>`).join('')}
    </div>
  </div>`;
}

function openPaymentModal(){
  const doc = S.editing;
  if(!doc) return;
  const bal = docBalance(doc);
  const m = `
    <div class="modal-h"><h2>Record payment</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div>
    <form id="payForm" class="modal-b" style="display:flex;flex-direction:column;gap:12px">
      <div class="muted" style="font-size:13px">Document: <b>${esc(doc.no)}</b> · Total: <b>${inr(calc(doc).total)}</b> · Balance: <b style="color:${bal>0?'var(--danger)':'var(--ok)'}">${inr(bal)}</b></div>
      <label class="field"><span>Payment amount (₹) *</span><input id="payAmount" type="number" step="any" min="1" value="${bal>0?bal:''}" required autofocus></label>
      <div class="grid2">
        <label class="field"><span>Payment date</span><input id="payDate" type="date" value="${today()}"></label>
        <label class="field"><span>Payment mode</span><select id="payMode">
          <option value="UPI">UPI / QR Code</option>
          <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
          <option value="Cash">Cash</option>
          <option value="Cheque">Cheque</option>
        </select></label>
      </div>
      <label class="field"><span>Reference / UTR / Note (optional)</span><input id="payNote" type="text" placeholder="e.g. UTR #41029381 / GPay"></label>
      <div class="modal-f" style="padding:12px 0 0;margin:0;display:flex;justify-content:flex-end;gap:8px">
        <button type="button" class="btn" data-act="close-modal">Cancel</button>
        <button type="submit" class="btn primary">Save payment</button>
      </div>
    </form>
  `;
  showModal(m);
}

function jobCardHTML(doc){
  const st = S.settings, cl = doc.client || {}, job = doc.job || {};
  const u = doc.unit === 'in' ? 'in' : doc.unit === 'mm' ? 'mm' : 'ft';
  const c = calc(doc);
  const totalArea = c.rows.reduce((s, r, idx) => (doc.items&&doc.items[idx]&&doc.items[idx].kind==='area') ? s + num(r.m) : s, 0);
  const totalPieces = (doc.items || []).reduce((s, it) => s + num(it.qty), 0);

  return `<div class="qdoc" style="max-width:820px;margin:0 auto">
    <div class="qh" style="border-bottom:2px solid #0E1A26;padding-bottom:12px;margin-bottom:16px">
      <div>
        <div class="co">${esc(st.company||'GlassStudio')} — WORKSHOP JOB CARD</div>
        <div class="tag">Factory Cutting Sheet, Toughening &amp; Installation Checklist</div>
        <div class="addr">${esc(st.address)}${st.phone?' · Phone: '+esc(st.phone):''}</div>
      </div>
      <div class="qt">
        <div class="lbl" style="font-size:16px;color:#0e1a26">JOB CARD</div>
        <div class="meta">
          <span>Ref Doc</span><b>${esc(doc.no)}</b>
          <span>Date</span><b>${fmtDate(doc.date)}</b>
          <span>Target Delivery</span><b>${fmtDate(job.dueDate || doc.validTill || doc.dueDate || addDays(today(), 7))}</b>
          <span>Status</span><b style="color:#0B7285">${esc(job.status || 'In Production')}</b>
        </div>
      </div>
    </div>

    <div class="parties" style="margin:12px 0">
      <div class="box">
        <div class="eb">Client &amp; Site Details</div>
        <b>${esc(cl.name || '—')}</b>${cl.company?`<div>${esc(cl.company)}</div>`:''}
        <div style="white-space:pre-line;color:#4a5a66">${esc(cl.address || '—')}</div>
        ${cl.phone?`<div style="margin-top:4px">Contact: <b>${esc(cl.phone)}</b></div>`:''}
      </div>
      <div class="box">
        <div class="eb">Project / Scope</div>
        <b>${esc(doc.subject || '—')}</b>
        <div style="margin-top:6px;font-size:12px;color:#4a5a66">Total pieces: <b>${totalPieces}</b> · Total glass area: <b>${r2(totalArea)} sq.ft</b></div>
        ${job.notes?`<div style="margin-top:6px;color:#0369a1;background:#e0f2fe;padding:6px 8px;border-radius:4px;font-size:11.5px"><b>Factory Note:</b> ${esc(job.notes)}</div>`:''}
      </div>
    </div>

    <h3 style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#0e1a26;margin:16px 0 8px">Glass Cutting &amp; Processing Specification (Sizes in ${u.toUpperCase()})</h3>
    <table class="job-table" style="width:100%;border-collapse:collapse">
      <thead>
        <tr>
          <th style="width:28px">#</th>
          <th>Glass Description / Specification</th>
          <th style="width:110px">Charge / Type</th>
          <th style="width:130px">Size (${u})</th>
          <th style="width:60px;text-align:right">Qty</th>
          <th style="width:90px;text-align:right">Sq.Ft / Unit</th>
          <th style="width:80px;text-align:center">Check</th>
        </tr>
      </thead>
      <tbody>
        ${(doc.items||[]).map((it, i) => `<tr>
          <td style="font-weight:600">${i+1}</td>
          <td><b>${esc(it.desc)}</b></td>
          <td style="color:#64748b;font-size:11.5px">${KINDS[it.kind]?KINDS[it.kind].label:it.kind}</td>
          <td class="sz" style="font-size:12.5px;font-weight:600;color:#0e1a26">${esc(sizeText(it, doc.unit)||'—')}</td>
          <td style="text-align:right;font-size:13px;font-weight:700">${num(it.qty)}</td>
          <td style="text-align:right;font-family:var(--mono);font-size:12px">${c.rows[i].m} ${KINDS[it.kind]?KINDS[it.kind].unit:''}</td>
          <td style="text-align:center"><span style="display:inline-block;width:16px;height:16px;border:1.5px solid #94a3b8;border-radius:3px"></span></td>
        </tr>`).join('')}
      </tbody>
    </table>

    <div style="margin-top:20px;display:grid;grid-template-columns:1.2fr 1fr;gap:20px;page-break-inside:avoid">
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:12px">
        <h4 style="margin:0 0 8px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#475569">Workshop Quality &amp; Process Checklist</h4>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11.5px;color:#334155">
          <div><label style="display:flex;align-items:center;gap:6px"><input type="checkbox"> Accurate Cutting</label></div>
          <div><label style="display:flex;align-items:center;gap:6px"><input type="checkbox"> Edge Polishing</label></div>
          <div><label style="display:flex;align-items:center;gap:6px"><input type="checkbox"> Holes / Cutouts</label></div>
          <div><label style="display:flex;align-items:center;gap:6px"><input type="checkbox"> Toughening Stamp</label></div>
          <div><label style="display:flex;align-items:center;gap:6px"><input type="checkbox"> Hardware Picked</label></div>
          <div><label style="display:flex;align-items:center;gap:6px"><input type="checkbox"> Final Cleaning</label></div>
        </div>
      </div>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:12px;font-size:11.5px;color:#334155">
        <h4 style="margin:0 0 8px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#475569">Sign-Off</h4>
        <div style="margin-top:14px;display:flex;justify-content:space-between;border-top:1px dashed #cbd5e1;padding-top:6px">
          <span>Factory Master:</span><span style="border-bottom:1px solid #94a3b8;width:90px"></span>
        </div>
        <div style="margin-top:12px;display:flex;justify-content:space-between;border-top:1px dashed #cbd5e1;padding-top:6px">
          <span>Site Installer:</span><span style="border-bottom:1px solid #94a3b8;width:90px"></span>
        </div>
      </div>
    </div>

    <div class="foot" style="margin-top:20px;text-align:center;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px">GlassStudio Workshop Sheet · CONFIDENTIAL / NO RATES · For Factory Production &amp; Installation</div>
  </div>`;
}

function jobCardText(doc){
  const st = S.settings, cl = doc.client || {}, job = doc.job || {};
  const u = doc.unit === 'in' ? 'in' : doc.unit === 'mm' ? 'mm' : 'ft';
  const c = calc(doc);
  const lines = [
    `*${st.company||'GlassStudio'} — WORKSHOP CUTTING SHEET*`,
    `Ref: ${doc.no} · Date: ${fmtDate(doc.date)}`,
    `Client / Site: ${cl.name||'—'}${cl.address?' ('+cl.address+')':''}`,
    doc.subject ? `Project: ${doc.subject}` : '',
    job.dueDate ? `Target Delivery: ${fmtDate(job.dueDate)}` : '',
    '',
    `*CUTTING SIZES & SPECS (Sizes in ${u.toUpperCase()}):*`
  ].filter(Boolean);

  (doc.items||[]).forEach((it, idx) => {
    const sz = sizeText(it, doc.unit);
    lines.push(`${idx+1}) ${it.desc}`);
    lines.push(`   Size: ${sz || 'Nos'} | Qty: ${it.qty} pc | Area: ${c.rows[idx].m} ${KINDS[it.kind]?KINDS[it.kind].unit:''}`);
  });

  if(job.notes){
    lines.push('');
    lines.push(`*Special Instructions:* ${job.notes}`);
  }
  lines.push('');
  lines.push(`Total Pieces: ${(doc.items||[]).reduce((s,it)=>s+num(it.qty),0)}`);
  return lines.join('\n');
}

function jobCardModal(doc){
  if(!doc) return;
  S.jcTarget = doc;
  const job = doc.job = doc.job || { status: 'In Production', dueDate: '', notes: '' };
  const html = jobCardHTML(doc);
  const waMsg = encodeURIComponent(jobCardText(doc));

  showModal(`
    <div class="modal-h">
      <h2>Workshop Job Card · ${esc(doc.no)}</h2>
      <button class="icon-btn" data-act="close-modal" aria-label="Close">×</button>
    </div>
    <div class="modal-b" style="padding-bottom:8px">
      <div style="background:var(--subtle);padding:10px 14px;border-radius:8px;margin-bottom:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px">Status:
          <select id="jc-status" class="inp" style="width:auto;padding:4px 8px;font-size:12px">
            ${['Order Confirmed','Cutting / Sizing','Edge Polishing','Toughening Furnace','Ready for Dispatch','Installed on Site','Completed'].map(s=>`<option ${job.status===s?'selected':''}>${s}</option>`).join('')}
          </select>
        </label>
        <label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px">Due date:
          <input id="jc-due" type="date" class="inp" style="width:auto;padding:3px 6px;font-size:12px" value="${esc(job.dueDate||'')}">
        </label>
        <label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px;flex:1;min-width:180px">Factory Note:
          <input id="jc-notes" type="text" class="inp" style="font-size:12px" placeholder="e.g. 12mm holes 50mm from edge" value="${esc(job.notes||'')}">
        </label>
        <button class="btn sm primary" data-act="save-jc-meta">Save Workshop Status</button>
      </div>

      <div class="doc-actions" style="margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" data-act="jc-print">Print Job Card</button>
        <button class="btn" data-act="jc-html">Download HTML</button>
        <a class="btn wa" href="https://wa.me/?text=${waMsg}" target="_blank" rel="noopener">Send to Mistri (WhatsApp)</a>
        <button class="btn" data-act="jc-copy">Copy Text</button>
      </div>

      <div style="border:1px solid var(--line);border-radius:8px;padding:16px;background:#fff;max-height:60vh;overflow-y:auto">
        ${html}
      </div>
    </div>
  `, 'wide');
}

/* Quotation document */
function quoteDocHTML(q){
  const st=S.settings, c=calc(q), cl=q.client||{}, bank=st.bank||{};
  const terms=String(q.terms||'').split('\n').map(s=>s.trim()).filter(Boolean);
  const paid=docPaid(q), bal=Math.max(0, c.total - paid);
  const hasBank=bank.name||bank.account||bank.upi||bank.qrImage;
  return `<div class="qdoc">
  <div class="qh"><div><div class="co">${esc(st.company||'GlassStudio')}</div><div class="tag">${esc(st.tagline)}</div>
    <div class="addr">${esc(st.address)}${st.phone?'\nPhone: '+esc(st.phone):''}${st.email?'  ·  '+esc(st.email):''}${st.gstin?'\nGSTIN: '+esc(st.gstin):''}</div></div>
    <div class="qt"><div class="lbl">QUOTATION</div><div class="meta"><span>Quote no.</span><b>${esc(q.no)}</b><span>Date</span><b>${fmtDate(q.date)}</b><span>Valid till</span><b>${fmtDate(q.validTill)}</b></div></div></div>
  <div class="parties"><div class="box"><div class="eb">Quotation for</div><b>${esc(cl.name)}</b>${cl.company?`<div>${esc(cl.company)}</div>`:''}<div style="white-space:pre-line;color:#4a5a66">${esc(cl.address)}</div>${cl.phone?`<div>Phone: ${esc(cl.phone)}</div>`:''}${cl.gstin?`<div>GSTIN: ${esc(cl.gstin)}</div>`:''}</div>
    <div class="box"><div class="eb">Project / site</div><b>${esc(q.subject||'—')}</b>${q.notes?`<div style="margin-top:6px;color:#4a5a66;white-space:pre-line">${esc(q.notes)}</div>`:''}</div></div>
  <table><thead><tr><th style="width:28px">#</th><th>Description</th><th>Size</th><th class="r">Qty</th><th class="r">Area / Qty</th><th class="r">Rate ₹</th><th class="r">Amount ₹</th></tr></thead><tbody>
  ${q.items.map((it,i)=>`<tr><td>${i+1}</td><td>${esc(it.desc)}</td><td class="sz">${esc(sizeText(it,q.unit))}</td><td class="r">${num(it.qty)}</td><td class="r">${c.rows[i].m} ${KINDS[it.kind].unit}</td><td class="r">${inr2(it.rate)}</td><td class="r"><b>${inr2(c.rows[i].amt)}</b></td></tr>`).join('')}
  </tbody></table>
  <div class="q-tot"><div class="wd"><b>Amount in words</b><br>${rupeesWords(c.total)}</div><div>
    <div class="tr"><span>Subtotal</span><b>${inr2(c.sub)}</b></div>
    ${c.disc?`<div class="tr"><span>Discount${q.discountType!=='flat'?' ('+num(q.discount)+'%)':''}</span><b>− ${inr2(c.disc)}</b></div><div class="tr"><span>Taxable value</span><b>${inr2(c.taxable)}</b></div>`:''}
    ${q.gstMode==='cgst'?`<div class="tr"><span>CGST @ 9%</span><b>${inr2(c.cgst)}</b></div><div class="tr"><span>SGST @ 9%</span><b>${inr2(c.sgst)}</b></div>`:''}
    ${q.gstMode==='igst'?`<div class="tr"><span>IGST @ 18%</span><b>${inr2(c.igst)}</b></div>`:''}
    ${c.ro?`<div class="tr"><span>Round off</span><b>${c.ro>0?'+':'−'} ${inr2(Math.abs(c.ro))}</b></div>`:''}
    <div class="tr g"><span>Grand total</span><span>₹ ${inr2(c.total)}</span></div>
    ${paid>0?`<div class="tr" style="color:#059669;margin-top:4px"><span>Advance received</span><b>− ₹ ${inr2(paid)}</b></div>`:''}
    ${paid>0?`<div class="tr" style="border-top:1px dashed #cbd5e1;padding-top:4px;color:#0e1a26;font-weight:700"><span>Balance payable</span><span>₹ ${inr2(bal)}</span></div>`:''}
  </div></div>
  <div class="q-terms"><div><h4>Terms & conditions</h4>${terms.length?`<ol>${terms.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`:'<p>—</p>'}</div>
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start">
      ${hasBank?`<div><h4>Bank details</h4><p>${bank.name?'Bank: '+esc(bank.name)+'\n':''}${bank.account?'A/c no: '+esc(bank.account)+'\n':''}${bank.ifsc?'IFSC: '+esc(bank.ifsc)+'\n':''}${bank.branch?'Branch: '+esc(bank.branch)+'\n':''}${bank.upi?'UPI: '+esc(bank.upi):''}</p></div>`:''}
      ${upiQrHTML(q, bal)}
    </div></div>
  <div class="sign"><div style="margin-bottom:36px">For <b>${esc(st.company||'GlassStudio')}</b></div><span class="ln">Authorised signatory</span></div>
  <div class="foot">Thank you for considering ${esc(st.company||'GlassStudio')}. This is a computer-generated quotation.</div>
  </div>`;
}

/* Invoice document */
function invoiceDocHTML(inv){
  const st=S.settings, c=calc(inv), cl=inv.client||{}, bank=st.bank||{};
  const terms=String(inv.terms||'').split('\n').map(s=>s.trim()).filter(Boolean);
  const paid=docPaid(inv), bal=Math.max(0, c.total - paid);
  const hasBank=bank.name||bank.account||bank.upi||bank.qrImage;
  const quoteRef=inv.quoteId&&S.quotes[inv.quoteId]?S.quotes[inv.quoteId].no:'';
  return `<div class="qdoc">
  <div class="qh"><div><div class="co">${esc(st.company||'GlassStudio')}</div><div class="tag">${esc(st.tagline)}</div>
    <div class="addr">${esc(st.address)}${st.phone?'\nPhone: '+esc(st.phone):''}${st.email?'  ·  '+esc(st.email):''}${st.gstin?'\nGSTIN: '+esc(st.gstin):''}</div></div>
    <div class="qt"><div class="lbl">TAX INVOICE</div><div class="meta"><span>Invoice no.</span><b>${esc(inv.no)}</b><span>Date</span><b>${fmtDate(inv.date)}</b><span>Due date</span><b>${fmtDate(inv.dueDate)}</b>${quoteRef?`<span>Quote ref.</span><b>${esc(quoteRef)}</b>`:''}</div></div></div>
  <div class="parties"><div class="box"><div class="eb">Billed to</div><b>${esc(cl.name)}</b>${cl.company?`<div>${esc(cl.company)}</div>`:''}<div style="white-space:pre-line;color:#4a5a66">${esc(cl.address)}</div>${cl.phone?`<div>Phone: ${esc(cl.phone)}</div>`:''}${cl.gstin?`<div>GSTIN: ${esc(cl.gstin)}</div>`:''}</div>
    <div class="box"><div class="eb">Project / site</div><b>${esc(inv.subject||'—')}</b>${inv.notes?`<div style="margin-top:6px;color:#4a5a66;white-space:pre-line">${esc(inv.notes)}</div>`:''}</div></div>
  <table><thead><tr><th style="width:28px">#</th><th>Description</th><th>Size</th><th class="r">Qty</th><th class="r">Area / Qty</th><th class="r">Rate ₹</th><th class="r">Amount ₹</th></tr></thead><tbody>
  ${inv.items.map((it,i)=>`<tr><td>${i+1}</td><td>${esc(it.desc)}</td><td class="sz">${esc(sizeText(it,inv.unit))}</td><td class="r">${num(it.qty)}</td><td class="r">${c.rows[i].m} ${KINDS[it.kind].unit}</td><td class="r">${inr2(it.rate)}</td><td class="r"><b>${inr2(c.rows[i].amt)}</b></td></tr>`).join('')}
  </tbody></table>
  <div class="q-tot"><div class="wd"><b>Amount in words</b><br>${rupeesWords(c.total)}</div><div>
    <div class="tr"><span>Subtotal</span><b>${inr2(c.sub)}</b></div>
    ${c.disc?`<div class="tr"><span>Discount${inv.discountType!=='flat'?' ('+num(inv.discount)+'%)':''}</span><b>− ${inr2(c.disc)}</b></div><div class="tr"><span>Taxable value</span><b>${inr2(c.taxable)}</b></div>`:''}
    ${inv.gstMode==='cgst'?`<div class="tr"><span>CGST @ 9%</span><b>${inr2(c.cgst)}</b></div><div class="tr"><span>SGST @ 9%</span><b>${inr2(c.sgst)}</b></div>`:''}
    ${inv.gstMode==='igst'?`<div class="tr"><span>IGST @ 18%</span><b>${inr2(c.igst)}</b></div>`:''}
    ${c.ro?`<div class="tr"><span>Round off</span><b>${c.ro>0?'+':'−'} ${inr2(Math.abs(c.ro))}</b></div>`:''}
    <div class="tr g"><span>Grand total</span><span>₹ ${inr2(c.total)}</span></div>
    ${paid>0?`<div class="tr" style="color:#059669;margin-top:4px"><span>Paid / Received</span><b>− ₹ ${inr2(paid)}</b></div>`:''}
    <div class="tr" style="border-top:1px dashed #cbd5e1;padding-top:4px;color:#0e1a26;font-weight:700"><span>Balance payable</span><span>₹ ${inr2(bal)}</span></div>
  </div></div>
  <div class="q-terms"><div><h4>Terms & conditions</h4>${terms.length?`<ol>${terms.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`:'<p>—</p>'}</div>
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start">
      ${hasBank?`<div><h4>Bank details for payment</h4><p>${bank.name?'Bank: '+esc(bank.name)+'\n':''}${bank.account?'A/c no: '+esc(bank.account)+'\n':''}${bank.ifsc?'IFSC: '+esc(bank.ifsc)+'\n':''}${bank.branch?'Branch: '+esc(bank.branch)+'\n':''}${bank.upi?'UPI: '+esc(bank.upi):''}</p></div>`:''}
      ${upiQrHTML(inv, bal)}
    </div></div>
  <div class="sign"><div style="margin-bottom:36px">For <b>${esc(st.company||'GlassStudio')}</b></div><span class="ln">Authorised signatory</span></div>
  <div class="foot">Thank you for your business! This is a computer-generated tax invoice.</div>
  </div>`;
}

function quoteText(q){
  const c=calc(q), st=S.settings;
  const paid=docPaid(q), bal=Math.max(0, c.total - paid);
  const lines=[`*${st.company||'GlassStudio'} · Quotation ${q.no}*`,`Date: ${fmtDate(q.date)}`,`To: ${q.client.name}${q.client.company?' ('+q.client.company+')':''}`];
  if(q.subject)lines.push(`Project: ${q.subject}`);
  lines.push('');
  q.items.forEach((it,i)=>{ const sz=sizeText(it,q.unit); lines.push(`${i+1}. ${it.desc}${sz?' ['+sz+']':''}\n    ${c.rows[i].m} ${KINDS[it.kind].unit} × ₹${inr2(it.rate)} = ₹${inr2(c.rows[i].amt)}`); });
  lines.push('',`Subtotal: ₹${inr2(c.sub)}`);
  if(c.disc)lines.push(`Discount: −₹${inr2(c.disc)}`);
  if(q.gstMode==='cgst')lines.push(`CGST 9% + SGST 9%: ₹${inr2(c.cgst+c.sgst)}`);
  if(q.gstMode==='igst')lines.push(`IGST 18%: ₹${inr2(c.igst)}`);
  lines.push(`*Grand total: ₹${inr2(c.total)}*`);
  if(paid>0){
    lines.push(`Advance received: ₹${inr2(paid)}`);
    lines.push(`*Balance payable: ₹${inr2(bal)}*`);
  }
  lines.push(`Valid till ${fmtDate(q.validTill)}`);
  const b=st.bank;
  if(b&&b.upi) lines.push(`Pay via UPI: ${b.upi}`);
  if(st.phone)lines.push('',`${st.company} · ${st.phone}`);
  return lines.join('\n');
}

function invoiceText(inv){
  const c=calc(inv), st=S.settings;
  const paid=docPaid(inv), bal=Math.max(0, c.total - paid);
  const lines=[`*${st.company||'GlassStudio'} · Tax Invoice ${inv.no}*`,`Date: ${fmtDate(inv.date)}`,`To: ${inv.client.name}${inv.client.company?' ('+inv.client.company+')':''}`];
  if(inv.subject)lines.push(`Project: ${inv.subject}`);
  if(inv.quoteId&&S.quotes[inv.quoteId])lines.push(`Quote ref: ${S.quotes[inv.quoteId].no}`);
  lines.push('');
  inv.items.forEach((it,i)=>{ const sz=sizeText(it,inv.unit); lines.push(`${i+1}. ${it.desc}${sz?' ['+sz+']':''}\n    ${c.rows[i].m} ${KINDS[it.kind].unit} × ₹${inr2(it.rate)} = ₹${inr2(c.rows[i].amt)}`); });
  lines.push('',`Subtotal: ₹${inr2(c.sub)}`);
  if(c.disc)lines.push(`Discount: −₹${inr2(c.disc)}`);
  if(inv.gstMode==='cgst')lines.push(`CGST 9% + SGST 9%: ₹${inr2(c.cgst+c.sgst)}`);
  if(inv.gstMode==='igst')lines.push(`IGST 18%: ₹${inr2(c.igst)}`);
  lines.push(`*Grand total: ₹${inr2(c.total)}*`);
  if(paid>0) lines.push(`Paid / Received: ₹${inr2(paid)}`);
  lines.push(`*Balance due: ₹${inr2(bal)}*`);
  if(inv.dueDate)lines.push(`Payment due by ${fmtDate(inv.dueDate)}`);
  const b=st.bank;
  if(b&&(b.account||b.upi)){
    lines.push('',`*Bank details for payment:*`);
    if(b.name)lines.push(`Bank: ${b.name}`);
    if(b.account)lines.push(`A/c: ${b.account}`);
    if(b.ifsc)lines.push(`IFSC: ${b.ifsc}`);
    if(b.upi)lines.push(`UPI: ${b.upi}`);
  }
  if(st.phone)lines.push('',`${st.company} · ${st.phone}`);
  return lines.join('\n');
}

/* Proforma Invoice document (matches GLGW Proforma Invoice template) */
function proformaDocHTML(pi){
  const st=S.settings;
  const pf=Object.assign({},DEFAULT_SETTINGS.proformaProfile,st.proformaProfile||{});
  const c=calc(pi), cl=pi.client||{}, sh=pi.shipTo||{};
  const terms=String(pi.terms||'').split('\n').map(s=>s.trim()).filter(Boolean);
  const paid=docPaid(pi), bal=Math.max(0, c.total - paid);
  const origin=typeof window!=='undefined'&&window.location?window.location.origin:'';
  const logoSrc=origin+'/glgw-logo.png';
  const stampSrc=origin+'/glgw-stamp.jpg';
  const fmtDim=(v)=>v!==''&&v!=null&&isFinite(parseFloat(v))?String(v):'';
  const piRows=(pi.items||[]).map((it,i)=>{
    const aw=it.kind==='nos'?'':fmtDim(it.actualW);
    const ah=it.kind==='area'?fmtDim(it.actualH):'';
    const cw=it.kind==='nos'?'':fmtDim((it.w!==''&&it.w!=null)?it.w:it.actualW);
    const ch=it.kind==='area'?fmtDim((it.h!==''&&it.h!=null)?it.h:it.actualH):'';
    const sftText=it.kind==='nos'?`${c.rows[i].m} nos`:it.kind==='running'?`${Number(c.rows[i].m).toFixed(2)} rft`:Number(c.rows[i].m).toFixed(2);
    return `<tr>
      <td class="c">${i+1}</td>
      <td>${esc(it.desc)}</td>
      <td class="c">${esc(aw)}</td>
      <td class="c">${esc(ah)}</td>
      <td class="c">${esc(cw)}</td>
      <td class="c">${esc(ch)}</td>
      <td class="c">${num(it.qty)}</td>
      <td class="r">${sftText}</td>
      <td class="r">₹ ${inr2(it.rate)}</td>
      <td class="r"><b>₹ ${inr2(c.rows[i].amt)}</b></td>
    </tr>`;
  }).join('');
  return `<div class="qdoc pi-doc">
    <div class="pi-top">
      <div class="pi-logo-box">${pf.showLogo!==false?`<img src="${esc(logoSrc)}" alt="Logo" class="pi-logo">`:''}</div>
      <div class="pi-head-center">
        <div class="pi-doc-title">PROFORMA INVOICE</div>
        <div class="pi-co-name">${esc(pf.company||'GOOD LUCK GLASS WORKS')}</div>
        <div class="pi-co-addr">${esc(pf.address||'')}</div>
        ${pf.email?`<div class="pi-co-email">E-mail : ${esc(pf.email)}</div>`:''}
      </div>
      <div class="pi-logo-spacer"></div>
    </div>

    <div class="pi-subbar">
      <div class="pi-dealers">${esc(pf.dealersFor||'')}</div>
      <table class="pi-meta-tbl">
        <tr><th>GST No</th><td><b>${esc(pf.gstin||'')}</b></td></tr>
        <tr><th>PI No :</th><td><b>${esc(pi.no)}</b></td></tr>
        <tr><th>Date :</th><td><b>${fmtDate(pi.date)}</b></td></tr>
      </table>
    </div>

    <div class="pi-parties">
      <div class="pi-party">
        <div class="pi-bar">CUSTOMER</div>
        <table class="pi-ptbl">
          <tr><td>Company Name :</td><td><b>${esc(cl.company||'—')}</b></td></tr>
          <tr><td>Address :</td><td style="white-space:pre-line">${esc(cl.address||'—')}</td></tr>
          <tr><td>Contact Person :</td><td><b>${esc(cl.name||'—')}</b></td></tr>
          <tr><td>Contact Number :</td><td><b>${esc(cl.phone||'—')}</b></td></tr>
          ${cl.gstin?`<tr><td>GSTIN :</td><td>${esc(cl.gstin)}</td></tr>`:''}
        </table>
      </div>
      <div class="pi-party">
        <div class="pi-bar">SHIP TO</div>
        <table class="pi-ptbl">
          <tr><td>Company Name :</td><td><b>${esc(sh.company||cl.company||'—')}</b></td></tr>
          <tr><td>Address :</td><td style="white-space:pre-line">${esc(sh.address||cl.address||'—')}</td></tr>
          <tr><td>Contact Number :</td><td><b>${esc(sh.phone||cl.phone||'—')}</b></td></tr>
          ${pi.subject?`<tr><td>Project / Site :</td><td>${esc(pi.subject)}</td></tr>`:''}
        </table>
      </div>
    </div>

    <table class="pi-tbl">
      <thead>
        <tr>
          <th rowspan="2" style="width:36px">SL NO</th>
          <th rowspan="2">DESCRIPTION</th>
          <th colspan="2">ACTUAL SIZE</th>
          <th colspan="2">CHARGEABLE</th>
          <th rowspan="2" style="width:42px">QTY</th>
          <th rowspan="2" style="width:68px">SFT</th>
          <th rowspan="2" style="width:76px">UNIT PRICE</th>
          <th rowspan="2" style="width:94px">TOTAL AMOUNT</th>
        </tr>
        <tr>
          <th style="width:44px">W</th>
          <th style="width:44px">H</th>
          <th style="width:44px">W</th>
          <th style="width:44px">H</th>
        </tr>
      </thead>
      <tbody>${piRows}</tbody>
    </table>

    <div class="pi-bottom-grid">
      <div class="pi-left-col">
        <div class="pi-words-box">
          <div class="pi-words-lbl">Amount In Words :</div>
          <div class="pi-words-val">${rupeesWords(c.total)}</div>
        </div>
        <div class="pi-bank-wrap">
          <div class="pi-bar">Bank Details :</div>
          <table class="pi-bank-tbl">
            <tr><td>Bank Name :</td><td><b>${esc(pf.bankName||'')}</b></td></tr>
            <tr><td>Account Holder Name :</td><td><b>${esc(pf.accountHolder||'')}</b></td></tr>
            <tr><td>Account Number :</td><td><b>${esc(pf.accountNo||'')}</b></td></tr>
            <tr><td>Ifsc Code :</td><td><b>${esc(pf.ifsc||'')}</b></td></tr>
          </table>
        </div>
      </div>
      <table class="pi-sum-tbl">
        <tr><td>Transport Charges</td><td class="r">${c.transport?'₹ '+inr2(c.transport):'—'}</td></tr>
        <tr><td>Discount</td><td class="r">${c.disc?'− ₹ '+inr2(c.disc):'—'}</td></tr>
        <tr><td><b>Sub Total</b></td><td class="r"><b>₹ ${inr2(c.taxable)}</b></td></tr>
        ${pi.gstMode==='cgst'?`<tr><td>SGST @ 9%</td><td class="r">₹ ${inr2(c.sgst)}</td></tr><tr><td>CGST @ 9%</td><td class="r">₹ ${inr2(c.cgst)}</td></tr>`:''}
        ${pi.gstMode==='igst'?`<tr><td>IGST @ 18%</td><td class="r">₹ ${inr2(c.igst)}</td></tr>`:''}
        ${c.ro?`<tr><td>Round Off</td><td class="r">${c.ro>0?'+':'−'} ₹ ${inr2(Math.abs(c.ro))}</td></tr>`:''}
        <tr class="pi-grand"><td><b>Grand Total</b></td><td class="r"><b>₹ ${inr2(c.total)}</b></td></tr>
        ${paid>0?`<tr><td style="color:#059669">Advance Received</td><td class="r" style="color:#059669">− ₹ ${inr2(paid)}</td></tr>
        <tr><td><b>Balance Payable</b></td><td class="r"><b>₹ ${inr2(bal)}</b></td></tr>`:''}
      </table>
    </div>

    <div class="pi-terms-sign">
      <div class="pi-terms-box">
        <div class="pi-terms-hdr">Terms and Condition :</div>
        ${terms.length?`<ol class="pi-terms-list">${terms.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`:'<p>—</p>'}
        ${pi.notes?`<div style="margin-top:6px;font-size:11px;color:#334155"><b>Note:</b> ${esc(pi.notes)}</div>`:''}
      </div>
      <div class="pi-sign-box">
        <div class="pi-sign-for">For <b>${esc(pf.company||'GOOD LUCK GLASS WORKS')}</b></div>
        ${pf.showStamp!==false?`<img src="${esc(stampSrc)}" alt="Authorised Stamp" class="pi-stamp">`:'<div style="height:64px"></div>'}
        <div class="pi-sign-lbl">(Authorised Signatory)</div>
      </div>
    </div>

    <div class="pi-thanks">${esc(pf.footerNote||'Thanks for doing business with us. Please visit us again !!!')}</div>
  </div>`;
}

function proformaText(pi){
  const pf=Object.assign({},DEFAULT_SETTINGS.proformaProfile,(S.settings&&S.settings.proformaProfile)||{});
  const c=calc(pi), cl=pi.client||{}, sh=pi.shipTo||{};
  const paid=docPaid(pi), bal=Math.max(0, c.total - paid);
  const lines=[`*${pf.company||'GOOD LUCK GLASS WORKS'} · Proforma Invoice ${pi.no}*`,`Date: ${fmtDate(pi.date)}`,`Customer: ${cl.company||cl.name||'—'}${cl.company&&cl.name?' ('+cl.name+')':''}`];
  if(sh.company||sh.address) lines.push(`Ship To: ${[sh.company,sh.address].filter(Boolean).join(', ')}`);
  if(pi.subject) lines.push(`Project: ${pi.subject}`);
  lines.push('');
  (pi.items||[]).forEach((it,i)=>{ const sz=sizeText(it,pi.unit); lines.push(`${i+1}. ${it.desc}${sz?' ['+sz+']':''}\n    ${c.rows[i].m} ${KINDS[it.kind].unit} × ₹${inr2(it.rate)} = ₹${inr2(c.rows[i].amt)}`); });
  lines.push('');
  if(c.transport) lines.push(`Transport Charges: ₹${inr2(c.transport)}`);
  if(c.disc) lines.push(`Discount: −₹${inr2(c.disc)}`);
  lines.push(`Sub Total: ₹${inr2(c.taxable)}`);
  if(pi.gstMode==='cgst') lines.push(`SGST 9% + CGST 9%: ₹${inr2(c.cgst+c.sgst)}`);
  if(pi.gstMode==='igst') lines.push(`IGST 18%: ₹${inr2(c.igst)}`);
  lines.push(`*Grand Total: ₹${inr2(c.total)}*`);
  if(paid>0){
    lines.push(`Advance Received: ₹${inr2(paid)}`);
    lines.push(`*Balance Payable: ₹${inr2(bal)}*`);
  }
  lines.push('',`*Bank Details:*`,`${pf.bankName} · A/c: ${pf.accountNo} · IFSC: ${pf.ifsc}`);
  return lines.join('\n');
}

function proformaPreviewModal(){
  const pi=S.editing; const wa=waPhone(pi.client&&pi.client.phone);
  showModal(`<div class="modal-h"><h2>${esc(pi.no)}</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div>
  <div class="modal-b"><div class="paper-wrap">${proformaDocHTML(pi)}</div></div>
  <div class="modal-f"><button class="btn" data-act="pi-jobcard">Workshop Job Card</button><button class="btn" data-act="pi-copy">Copy as text</button>
  ${wa?`<a class="btn wa" href="https://wa.me/${wa}?text=${encodeURIComponent(proformaText(pi))}" target="_blank" rel="noopener">Send on WhatsApp</a>`:''}
  <button class="btn" data-act="pi-print">Print</button><button class="btn" data-act="pi-html">Download HTML</button><button class="btn primary" data-act="pi-pdf">Download PDF</button></div>`,'wide');
}

function previewModal(){
  const q=S.editing; const wa=waPhone(q.client&&q.client.phone);
  showModal(`<div class="modal-h"><h2>${esc(q.no)}</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div>
  <div class="modal-b"><div class="paper-wrap">${quoteDocHTML(q)}</div></div>
  <div class="modal-f"><button class="btn" data-act="q-jobcard">Workshop Job Card</button><button class="btn" data-act="q-copy">Copy as text</button>
  ${wa?`<a class="btn wa" href="https://wa.me/${wa}?text=${encodeURIComponent(quoteText(q))}" target="_blank" rel="noopener">Send on WhatsApp</a>`:''}
  <button class="btn" data-act="q-print">Print</button><button class="btn" data-act="q-html">Download HTML</button><button class="btn primary" data-act="q-pdf">Download PDF</button></div>`,'wide');
}

function invPreviewModal(){
  const inv=S.editing; const wa=waPhone(inv.client&&inv.client.phone);
  showModal(`<div class="modal-h"><h2>${esc(inv.no)}</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div>
  <div class="modal-b"><div class="paper-wrap">${invoiceDocHTML(inv)}</div></div>
  <div class="modal-f"><button class="btn" data-act="inv-jobcard">Workshop Job Card</button><button class="btn" data-act="inv-copy">Copy as text</button>
  ${wa?`<a class="btn wa" href="https://wa.me/${wa}?text=${encodeURIComponent(invoiceText(inv))}" target="_blank" rel="noopener">Send on WhatsApp</a>`:''}
  <button class="btn" data-act="inv-print">Print</button><button class="btn" data-act="inv-html">Download HTML</button><button class="btn primary" data-act="inv-pdf">Download PDF</button></div>`,'wide');
}

function saveFile(name,data,type){
  const blob=data instanceof Blob?data:new Blob([data],{type:type||'application/octet-stream'});
  const url=URL.createObjectURL(blob); const a=document.createElement('a');
  a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
const fileBase=(doc,fallback='doc')=>(doc.no||fallback).replace(/[^\w-]+/g,'-')+'_'+(doc.client&&doc.client.name||'').replace(/[^\w]+/g,'-').slice(0,30);

async function downloadDocPdf(btn,html,name){
  btn.disabled=true; btn.textContent='Preparing PDF…';
  let holder;
  try{
    const html2pdf=(await import('html2pdf.js')).default;
    holder=document.createElement('div'); holder.className='pdf-holder'; holder.innerHTML=html; document.body.appendChild(holder);
    const blob=await html2pdf().set({margin:[6,6,8,6],image:{type:'jpeg',quality:.95},html2canvas:{scale:2,backgroundColor:'#ffffff',useCORS:true,logging:false},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy'],avoid:['tr','.q-tot','.q-terms','.sign']}}).from(holder.firstElementChild).outputPdf('blob');
    holder.remove(); holder=null;
    saveFile(name+'.pdf',blob,'application/pdf'); toast('PDF downloaded');
  }catch(e){
    if(holder)holder.remove();
    toast("Couldn't build the PDF. Use Print and choose “Save as PDF”.",'err');
  }finally{ btn.disabled=false; btn.textContent='Download PDF'; }
}

function qdocCss(){
  let css='';
  for(const sh of Array.from(document.styleSheets)){ try{ for(const r of Array.from(sh.cssRules||[])){ if(r.cssText&&r.cssText.indexOf('.qdoc')===0) css+=r.cssText+'\n'; } }catch(e){} }
  return css;
}

function downloadDocHtml(html,title,name){
  const fullHtml=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@600&family=IBM+Plex+Sans:wght@400;600&family=Sora:wght@600;700&display=swap" rel="stylesheet"><style>body{margin:0;background:#e9eef1;padding:20px}@media print{body{background:#fff;padding:0}.qdoc{box-shadow:none!important}}${qdocCss()}</style></head><body>${html}</body></html>`;
  saveFile(name+'.html',fullHtml,'text/html;charset=utf-8'); toast('Downloaded. Open it and press Ctrl+P to print.');
}

function printDoc(html){
  let pr=$('#printRoot'); if(!pr){ pr=document.createElement('div'); pr.id='printRoot'; document.body.appendChild(pr); }
  pr.innerHTML=html; setTimeout(()=>window.print(),60);
}

async function copyText(text){
  try{ await navigator.clipboard.writeText(text); toast('Copied. Paste it into WhatsApp or email.'); }
  catch(e){ showModal(`<div class="modal-h"><h2>Copy text</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">×</button></div><div class="modal-b"><textarea id="copyArea" class="inp" rows="14" style="width:100%;font-family:var(--mono);font-size:12.5px">${esc(text)}</textarea><p class="muted" style="margin:8px 0 0;font-size:13px">Select all and copy.</p></div>`); setTimeout(()=>{const a=$('#copyArea');if(a)a.select();},50); }
}

/* Settings */
function vSettings(){
  const s=S.setDraft||clean(S.settings); S.setDraft=s; const b=s.bank||(s.bank={});
  const f=(p,lab,val,type='text',cls='')=>`<label class="field ${cls}"><span>${lab}</span>${type==='textarea'?`<textarea id="st-${p.replace('.','-')}" data-sf="${p}" rows="3">${esc(val)}</textarea>`:`<input id="st-${p.replace('.','-')}" data-sf="${p}" type="${type}" value="${esc(val)}">`}</label>`;
  return `${statusBanner()}<div class="page-h"><div><h1>Settings</h1><p>Your business details print on every quotation and tax invoice.</p></div><div class="toolbar" style="margin:0"><a href="/company-profile.html" target="_blank" class="btn" style="text-decoration:none">📄 Preview B2B Profile (PDF) ↗</a><button class="btn primary" data-act="save-settings">Save settings</button></div></div>
  <div class="set-grid">
    <section class="panel"><h3 style="margin-bottom:12px">Business profile</h3><div class="grid2">
      ${f('company','Business name',s.company)}${f('tagline','Tagline',s.tagline)}
      ${f('phone','Phone',s.phone,'tel')}${f('email','Email',s.email,'email')}
      ${f('gstin','Your GSTIN',s.gstin)}${f('address','Address',s.address,'textarea','full')}
    </div></section>
    <section class="panel"><h3 style="margin-bottom:12px">Quotation &amp; invoice defaults</h3><div class="grid2">
      ${f('quotePrefix','Quotation number prefix',s.quotePrefix)}
      ${f('proformaPrefix','Proforma number prefix',s.proformaPrefix||'PI')}
      ${f('invoicePrefix','Invoice number prefix',s.invoicePrefix||'INV')}
      ${f('quoteStart','Quotation starting number',s.quoteStart||1,'number')}
      ${f('proformaStart','Proforma starting number',s.proformaStart||1,'number')}
      ${f('invoiceStart','Invoice starting number',s.invoiceStart||1,'number')}
      <label class="field"><span>Default size unit</span><select id="st-unit" data-sf="defaultUnit"><option value="ft" ${(s.defaultUnit||'ft')==='ft'?'selected':''}>Feet (ft)</option><option value="in" ${(s.defaultUnit||'ft')==='in'?'selected':''}>Inches (in)</option><option value="mm" ${(s.defaultUnit||'ft')==='mm'?'selected':''}>Millimetres (mm)</option></select></label>
      <label class="field"><span>Default GST</span><select id="st-gst" data-sf="defaultGst">${Object.entries(GST).map(([k,v])=>`<option value="${k}" ${s.defaultGst===k?'selected':''}>${v}</option>`).join('')}</select></label>
      ${f('validityDays','Quote valid for (days)',s.validityDays,'number')}
      ${f('dueDays','Invoice due in (days)',s.dueDays||15,'number')}
      ${f('terms','Default quote terms (one per line)',s.terms,'textarea','full')}
      ${f('proformaTerms','Default proforma terms (one per line)',s.proformaTerms||DEFAULT_SETTINGS.proformaTerms,'textarea','full')}
      ${f('invoiceTerms','Default invoice terms (one per line)',s.invoiceTerms||DEFAULT_SETTINGS.invoiceTerms,'textarea','full')}
    </div><h3 style="margin:16px 0 12px">Bank details</h3><div class="grid2">
      ${f('bank.name','Bank name',b.name)}${f('bank.account','Account number',b.account)}${f('bank.ifsc','IFSC',b.ifsc)}${f('bank.branch','Branch',b.branch)}${f('bank.upi','UPI ID (e.g. 98100xxxxx@upi / shop@icici)',b.upi,'text')}
      <div class="field">
        <span>UPI QR Code (Standee Photo)</span>
        <div style="display:flex;gap:10px;align-items:center;margin-top:6px">
          ${b.qrImage?`<img id="st-qr-preview" src="${esc(b.qrImage)}" alt="QR" style="width:48px;height:48px;object-fit:contain;border:1px solid var(--line);border-radius:4px;background:#fff">`:''}
          <input id="st-qr-file" type="file" accept="image/*" class="inp" style="font-size:12px;padding:4px">
          ${b.qrImage?`<button class="btn sm danger" data-act="rm-qr-img" type="button">Remove</button>`:''}
        </div>
        <small class="muted" style="margin-top:4px;display:block">Standee photo upload karein ya fir sirf UPI ID likhein (QR auto-generate ho jayega).</small>
      </div>
    </div></section>
    <section class="panel wide"><h3 style="margin-bottom:12px">Proforma Invoice template (GLGW header &amp; bank)</h3><div class="grid2">
      ${(()=>{ const pf=Object.assign({},DEFAULT_SETTINGS.proformaProfile,s.proformaProfile||{}); return `
        ${f('proformaProfile.company','Company name (Proforma)',pf.company)}
        ${f('proformaProfile.gstin','GST No.',pf.gstin)}
        ${f('proformaProfile.email','Email',pf.email,'email')}
        ${f('proformaProfile.footerNote','Footer message',pf.footerNote)}
        ${f('proformaProfile.address','Address',pf.address,'textarea','full')}
        ${f('proformaProfile.dealersFor','Dealers for line',pf.dealersFor,'textarea','full')}
        ${f('proformaProfile.bankName','Bank name',pf.bankName)}
        ${f('proformaProfile.accountHolder','Account holder name',pf.accountHolder)}
        ${f('proformaProfile.accountNo','Account number',pf.accountNo)}
        ${f('proformaProfile.ifsc','IFSC code',pf.ifsc)}
      `; })()}
    </div></section>
    <section class="panel wide"><div class="panel-h"><div><h3>Rate list</h3><p class="muted" style="margin:2px 0 0;font-size:13px">Pick these when adding quotation and invoice items. Update rates whenever your prices change.</p></div><button class="btn" data-act="cat-add">+ Add product</button></div>
      <div style="overflow-x:auto"><table class="cat"><thead><tr><th>Product / service</th><th style="width:170px">Charge by</th><th style="width:130px">Rate ₹</th><th style="width:40px"></th></tr></thead><tbody>
      ${(s.catalog||[]).map((c,i)=>`<tr><td><input data-ci="${i}" data-ck="name" value="${esc(c.name)}" aria-label="Product name"></td><td><select data-ci="${i}" data-ck="kind" aria-label="Charge by">${Object.entries(KINDS).map(([k,v])=>`<option value="${k}" ${c.kind===k?'selected':''}>${v.label}</option>`).join('')}</select></td><td><input data-ci="${i}" data-ck="rate" type="number" min="0" step="any" value="${esc(c.rate)}" aria-label="Rate"></td><td><button class="icon-btn" data-act="cat-rm" data-i="${i}" aria-label="Remove product">×</button></td></tr>`).join('')}
      </tbody></table></div></section>
    <section class="panel wide"><h3 style="margin-bottom:8px">Data</h3><p class="muted" style="margin:0 0 12px;font-size:13px">Leads, quotations, proformas, and invoices are stored in your Supabase database. Only people on your team can see them.</p>
      <div class="toolbar" style="margin:0"><button class="btn" data-act="export-csv">Export leads (CSV)</button><button class="btn" data-act="export-qcsv">Export quotations (CSV)</button><button class="btn" data-act="export-pcsv">Export proformas (CSV)</button><button class="btn" data-act="export-icsv">Export invoices (CSV)</button>${hasSample()?'<button class="btn danger" data-act="clear-samples">Remove sample data</button>':'<button class="btn" data-act="load-samples">Load sample data</button>'}</div></section>
    ${teamPanel()}
  </div>`;
}

/* CSV */
function csvCell(v){ v=String(v??''); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
function exportCsv(kind){
  let rows,name;
  if(kind==='leads'){
    rows=[['Name','Company','Phone','Email','City','Source','Requirement','Estimated value','Status','Next follow-up','Created','Notes']].concat(Object.values(S.leads).map(l=>[l.name,l.company,l.phone,l.email,l.city,l.source,l.requirement,l.value,l.status,l.followUp,l.createdAt?isoOf(l.createdAt):'',l.notes]));
    name='glassstudio-leads-'+today()+'.csv';
  } else if(kind==='quotes'){
    rows=[['Quote no','Date','Client','Company','Phone','Project','Items','Total','Status','Valid till']].concat(Object.values(S.quotes).map(q=>[q.no,q.date,q.client&&q.client.name,q.client&&q.client.company,q.client&&q.client.phone,q.subject,(q.items||[]).length,q.total,q.status,q.validTill]));
    name='glassstudio-quotations-'+today()+'.csv';
  } else if(kind==='proformas'){
    rows=[['PI no','Date','Customer','Contact Person','Phone','Ship To','Project','Items','Transport','Total','Status']].concat(Object.values(S.proformas||{}).map(p=>[p.no,p.date,p.client&&p.client.company,p.client&&p.client.name,p.client&&p.client.phone,p.shipTo&&p.shipTo.company,p.subject,(p.items||[]).length,p.transport||0,p.total,p.status]));
    name='glassstudio-proformas-'+today()+'.csv';
  } else {
    rows=[['Invoice no','Date','Due date','Client','Company','Phone','Project','Items','Total','Status','Quote ref']].concat(Object.values(S.invoices||{}).map(i=>[i.no,i.date,i.dueDate,i.client&&i.client.name,i.client&&i.client.company,i.client&&i.client.phone,i.subject,(i.items||[]).length,i.total,i.status,i.quoteId&&S.quotes[i.quoteId]?S.quotes[i.quoteId].no:'']));
    name='glassstudio-invoices-'+today()+'.csv';
  }
  saveFile(name,'\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\n'),'text/csv;charset=utf-8'); toast('CSV downloaded');
}

/* Sample data */
async function loadSamples(){
  const t=today();
  const L=[
    ['Rohit Malhotra','Malhotra Residence','98110 24567','Sector 57, Gurugram','Instagram','Shower partition',68000,'New Lead',t],
    ['Ar. Neha Kapoor','Kapoor Design Studio','98990 31452','Saket, New Delhi','Architect / Interior designer','Office partition',420000,'Meeting',addDays(t,2)],
    ['Sanjay Gupta','Shree Balaji Builders','98730 55810','Noida Extension','Builder / Contractor','Glass railing',1150000,'Follow-up',addDays(t,-2)],
    ['Priya Sharma','Café Aroma','99580 77123','Rajouri Garden, Delhi','Walk-in','Glass door / storefront',185000,'Contacted',addDays(t,1)],
    ['Vikram Singh','Singh Interiors','98100 66342','Faridabad','Referral','Lacquered glass',260000,'Partner','']
  ];
  const ids=L.map(()=>newId());
  const ok=await Store.run(async()=>{
    must(await sb.from('leads').insert(L.map((a,i)=>({id:ids[i],name:a[0],company:a[1],phone:a[2],city:a[3],source:a[4],requirement:a[5],value:a[6],status:a[7],follow_up:a[8]||null,sample:true}))));
    must(await sb.from('lead_activity').insert(L.map((a,i)=>({lead_id:ids[i],kind:'created',body:'Lead created · '+a[4]}))));
    const q=newQuote(''); q.leadId=ids[0]; q.client={name:L[0][0],company:L[0][1],phone:L[0][2],email:'',address:L[0][3],gstin:''};
    q.sample=true; q.status='Accepted'; q.subject='Master bathroom shower enclosure';
    q.unit='ft';
    q.items=[{desc:'10 mm clear toughened glass, shower fixed panel',kind:'area',w:3,h:6.5,qty:1,rate:175},{desc:'10 mm clear toughened glass, shower door',kind:'area',w:2.5,h:6.5,qty:1,rate:175},{desc:'Shower partition fittings set, SS 304',kind:'nos',w:'',h:'',qty:1,rate:6500},{desc:'Installation & labour',kind:'area',w:5.5,h:6.5,qty:1,rate:30}];
    q.total=calc(q).total;
    const qId=newId();
    must(await sb.rpc('save_quotation',{p:quoteToRow(q,qId),p_items:itemsToRows(q.items)}));
    try{
      const inv=newInvoice(ids[0],qId);
      inv.sample=true; inv.status='Sent'; inv.subject='Master bathroom shower enclosure';
      inv.client={name:L[0][0],company:L[0][1],phone:L[0][2],email:'',address:L[0][3],gstin:''};
      inv.unit='ft';
      inv.items=clean(q.items); inv.total=q.total;
      await sb.rpc('save_invoice',{p:invoiceToRow(inv,newId()),p_items:itemsToRows(inv.items)});
    }catch(e){ console.warn('[GlassStudio] Could not create sample invoice (table may not exist yet):',e); }
  });
  if(ok){ await Store.loadAll(); toast('Sample data loaded'); render(); }
}
async function clearSamples(){
  if(!await confirmBox('Remove sample data?','The sample leads, quotations, proformas, and invoices will be deleted. Your own data stays.','Remove',true))return;
  const ok=await Store.run(async()=>{
    try{ await sb.from('proforma_invoices').delete().eq('sample',true); }catch(e){}
    try{ await sb.from('invoices').delete().eq('sample',true); }catch(e){}
    must(await sb.from('quotations').delete().eq('sample',true));
    must(await sb.from('leads').delete().eq('sample',true));
  });
  if(ok){ await Store.loadAll(); toast('Sample data removed'); render(); }
}

/* Team */
function teamPanel(){
  const isOwner=S.me&&S.me.role==='owner';
  const list=S.team?S.team.map(m=>`<div class="li"><div class="main" style="cursor:default"><b>${esc(m.email)}${S.me&&m.user_id===S.me.id?' (you)':''}</b><small>${m.role==='owner'?'Owner':'Staff'} · added ${fmtDate(isoOf(m.created_at))}</small></div>${isOwner&&m.user_id!==S.me.id?`<button class="btn sm danger" data-act="team-rm" data-id="${esc(m.user_id)}" data-email="${esc(m.email)}">Remove</button>`:''}</div>`).join(''):'<div class="muted" style="font-size:13px">Loading team…</div>';
  return `<section class="panel wide"><div class="panel-h"><div><h3>Team</h3><p class="muted" style="margin:2px 0 0;font-size:13px">Everyone on the team can see and edit all leads, quotations, and invoices.${isOwner?' Only you, the owner, can add or remove people.':''}</p></div></div>
  <div class="list" id="teamList">${list}</div>
  ${isOwner?`<form id="teamForm" class="notebox" style="margin-top:12px;max-width:520px"><input class="inp" id="teamEmail" type="email" placeholder="staff@email.com" required aria-label="Staff email"><button class="btn primary" type="submit">Add to team</button></form><p class="muted" style="font-size:12.5px;margin:8px 0 0">First create their login in Supabase → Authentication → Users → Add user. Then add the same email here.</p>`:''}
  <div class="toolbar" style="margin:16px 0 0"><span class="muted" style="font-size:13px">Signed in as <b style="color:var(--ink)">${esc(S.me&&S.me.email)}</b></span><button class="btn sm" data-act="sign-out">Sign out</button></div></section>`;
}
async function loadTeam(){
  const res=await sb.rpc('list_members');
  if(!res.error){ S.team=res.data||[]; if(S.route==='settings') render(); }
}

/* ---------- Events ---------- */
document.addEventListener('click',async e=>{
  if(!e.target.closest('#catPickerMenu') && !e.target.closest('[data-act="open-cat-picker"]')){
    closeCatPicker();
  }
  const nav=e.target.closest('[data-route]'); if(nav){ go(nav.dataset.route); return; }
  const el=e.target.closest('[data-act]'); if(!el)return;
  const a=el.dataset.act, id=el.dataset.id;
  if(a==='open-cat-picker'){
    openCatPicker(el, el.dataset.i);
    return;
  }
  if(a==='pick-cat-picker-item'||(el&&el.closest('[data-act=pick-cat-picker-item]'))){
    const pick = el.dataset.act==='pick-cat-picker-item'?el:el.closest('[data-act=pick-cat-picker-item]');
    const cid = pick.dataset.cid;
    const c = (S.settings.catalog||[]).find((x,ci)=>(x.id&&x.id===cid)||('c'+(ci+1))===cid||x.name===cid);
    if(c){
      const target = S._catPickerTarget;
      applyCatalogItem(c, target === 'new' ? null : (target != null ? +target : null));
      toast('Product selected: ' + c.name);
    }
    closeCatPicker();
    return;
  }
  if(a==='modal-bg'){ if(e.target===el){ closeModal(); if(confirmResolve){confirmResolve(false);confirmResolve=null;} } return; }
  if(a==='row-status')return;
  switch(a){
    case 'goto': go(el.dataset.r); break;
    case 'new-lead': leadModal(); break;
    case 'close-modal': closeModal(); break;
    case 'confirm-yes': closeModal(); if(confirmResolve){confirmResolve(true);confirmResolve=null;} break;
    case 'confirm-no': closeModal(); if(confirmResolve){confirmResolve(false);confirmResolve=null;} break;
    case 'open-lead': if(e.target.closest('select'))return; openDrawer(id||el.dataset.id); break;
    case 'close-drawer': closeDrawer(); break;
    case 'snooze': { const l=S.leads[id]; if(l){ const base=l.followUp&&l.followUp>today()?l.followUp:today(); updateLead(id,{followUp:addDays(base,+el.dataset.d)}); toast('Follow-up moved to '+fmtShort(addDays(base,+el.dataset.d))); } break; }
    case 'lview': S.leadView=el.dataset.v; $$('.seg [data-act=lview]').forEach(b=>b.classList.toggle('on',b===el)); renderBody(); break;
    case 'lead-status': setStatus(S.drawer,el.dataset.s); drawRender(); break;
    case 'fu-set': { const d=el.dataset.d; updateLead(S.drawer,{followUp:d==='clear'?'':addDays(today(),+d)},d==='clear'?null:'Follow-up set for '+fmtShort(addDays(today(),+d)),'note'); drawRender(); break; }
    case 'log': updateLead(S.drawer,{},el.dataset.t,el.dataset.k); drawRender(); toast('Logged'); break;
    case 'log-wa': updateLead(S.drawer,{},'Messaged on WhatsApp','call'); setTimeout(drawRender,50); break;
    case 'quote-for-lead': startQuote(S.drawer); break;
    case 'proforma-for-lead': startProforma(S.drawer); break;
    case 'invoice-for-lead': startInvoice(S.drawer); break;
    case 'del-lead': { const l=S.leads[S.drawer]; if(l&&await confirmBox('Delete '+l.name+'?','This lead and its activity history will be deleted. Quotations and invoices stay.','Delete lead',true)){ Store.del('leads',l.id); closeDrawer(); toast('Lead deleted'); renderBody(); } break; }
    case 'new-quote': startQuote(''); break;
    case 'open-quote': openQuote(id); break;
    case 'dup-quote': { e.stopPropagation(); const src=S.quotes[id]; if(!src)break; const d=clean(src); delete d.id; delete d.createdAt; delete d.sample; d.date=today(); d.validTill=addDays(d.date,num(S.settings.validityDays)||15); d.no=nextQuoteNo(d.date); d.status='Draft'; S.editing=d; S.editingId=null; S.editingOrig=null; S.dirty=true; S.route='quote'; render(); toast('Copy created. Edit and save it.'); break; }
    case 'qfilter': S.quoteSt=el.dataset.v; $$('.seg [data-act=qfilter]').forEach(b=>b.classList.toggle('on',b===el)); renderBody(); break;
    case 'q-back': go('quotes'); break;
    case 'q-save': saveQuote(); break;
    case 'q-to-pi': startProforma(S.editing.leadId,S.editingId); break;
    case 'quote-to-pi': { e.stopPropagation(); const src=S.quotes[id]; if(!src)break; startProforma(src.leadId,src.id); break; }
    case 'q-convert': startInvoice(S.editing.leadId,S.editingId); break;
    case 'quote-to-inv': { e.stopPropagation(); const src=S.quotes[id]; if(!src)break; startInvoice(src.leadId,src.id); break; }
    case 'q-add': S.editing.items.push(blankItem()); S.dirty=true; refreshItems(); { const r=$$('#qitems textarea'); if(r.length) r[r.length-1].focus(); } break;
    case 'q-rm': S.editing.items.splice(+el.dataset.i,1); S.dirty=true; refreshItems(); break;
    case 'q-preview': previewModal(); break;
    case 'q-pdf': downloadDocPdf(el,quoteDocHTML(S.editing),fileBase(S.editing,'quotation')); break;
    case 'q-html': downloadDocHtml(quoteDocHTML(S.editing),S.editing.no,fileBase(S.editing,'quotation')); break;
    case 'q-copy': copyText(quoteText(S.editing)); break;
    case 'q-jobcard': jobCardModal(S.editing); break;
    case 'pi-jobcard': jobCardModal(S.editing); break;
    case 'inv-jobcard': jobCardModal(S.editing); break;
    case 'list-q-jobcard': { e.stopPropagation(); const q=S.quotes[id]; if(q) jobCardModal(q); break; }
    case 'list-pi-jobcard': { e.stopPropagation(); const pi=(S.proformas||{})[id]; if(pi) jobCardModal(pi); break; }
    case 'list-jobcard': { e.stopPropagation(); const inv=(S.invoices||{})[id]; if(inv) jobCardModal(inv); break; }
    case 'add-payment': openPaymentModal(); break;
    case 'del-payment': {
      const idx = +el.dataset.idx;
      if(S.editing && S.editing.payments){
        S.editing.payments.splice(idx, 1);
        if(S.route === 'invoice'){
          const bal = docBalance(S.editing);
          if(bal <= 0) S.editing.status = 'Paid';
          else if(docPaid(S.editing) > 0) S.editing.status = 'Partially Paid';
          else S.editing.status = 'Sent';
          const stEl = $('#inv-status'); if(stEl) stEl.value = S.editing.status;
        }
        S.dirty = true;
        refreshTotals();
        toast('Payment entry removed');
        if(S.editingId){
          if(S.route === 'invoice') saveInvoice();
          else if(S.route === 'proforma') saveProforma();
          else saveQuote();
        }
      }
      break;
    }
    case 'save-jc-meta': {
      const st = $('#jc-status'), due = $('#jc-due'), n = $('#jc-notes');
      const doc = S.editing || S.jcTarget;
      if(doc){
        doc.job = doc.job || {};
        if(st) doc.job.status = st.value;
        if(due) doc.job.dueDate = due.value;
        if(n) doc.job.notes = n.value.trim();
        if(S.editing === doc) S.dirty = true;
        if(doc.id){
          const isInv = !!(S.invoices && S.invoices[doc.id]);
          const isPi = !!(S.proformas && S.proformas[doc.id]);
          if(isInv) sb.rpc('save_invoice', {p: invoiceToRow(doc, doc.id), p_items: itemsToRows(doc.items)});
          else if(isPi) sb.rpc('save_proforma_invoice', {p: proformaToRow(doc, doc.id), p_items: proformaItemsToRows(doc.items)});
          else sb.rpc('save_quotation', {p: quoteToRow(doc, doc.id), p_items: itemsToRows(doc.items)});
        }
        toast('Workshop status updated: ' + doc.job.status);
        jobCardModal(doc);
      }
      break;
    }
    case 'jc-print': {
      const doc = S.editing || S.jcTarget;
      if(doc) printDoc(jobCardHTML(doc));
      break;
    }
    case 'jc-html': {
      const doc = S.editing || S.jcTarget;
      if(doc) downloadDocHtml(jobCardHTML(doc), (doc.no||'job')+'-cutting-sheet', fileBase(doc,'job-card'));
      break;
    }
    case 'jc-copy': {
      const doc = S.editing || S.jcTarget;
      if(doc) copyText(jobCardText(doc));
      break;
    }
    case 'rm-qr-img': {
      if(S.setDraft && S.setDraft.bank){
        S.setDraft.bank.qrImage = '';
        S.setDirty = true;
        render();
        toast('QR image removed');
      }
      break;
    }
    case 'q-print': printDoc(quoteDocHTML(S.editing)); break;
    case 'q-del': if(await confirmBox('Delete '+S.editing.no+'?','This quotation will be deleted permanently.','Delete',true)){ Store.del('quotes',S.editingId); S.dirty=false; toast('Quotation deleted'); go('quotes'); } break;
    case 'new-proforma': startProforma(''); break;
    case 'open-pi': openProforma(id); break;
    case 'dup-pi': { e.stopPropagation(); const src=(S.proformas||{})[id]; if(!src)break; const d=clean(src); delete d.id; delete d.createdAt; delete d.sample; d.date=today(); d.validTill=addDays(d.date,num(S.settings.proformaValidDays)||15); d.no=nextProformaNo(d.date); d.status='Draft'; S.editing=d; S.editingId=null; S.editingOrig=null; S.dirty=true; S.route='proforma'; render(); toast('Copy created. Edit and save it.'); break; }
    case 'pifilter': S.proformaSt=el.dataset.v; $$('.seg [data-act=pifilter]').forEach(b=>b.classList.toggle('on',b===el)); renderBody(); break;
    case 'pi-back': go('proformas'); break;
    case 'pi-save': saveProforma(); break;
    case 'pi-same-ship': {
      if(S.editing){
        const cl=S.editing.client||{};
        S.editing.shipTo={company:cl.company||cl.name||'',address:cl.address||'',phone:cl.phone||''};
        const sc=$('#pi-shipTo-company'), sp=$('#pi-shipTo-phone'), sa=$('#pi-shipTo-address');
        if(sc) sc.value=S.editing.shipTo.company;
        if(sp) sp.value=S.editing.shipTo.phone;
        if(sa) sa.value=S.editing.shipTo.address;
        S.dirty=true;
        toast('Customer details copied to Ship To');
      }
      break;
    }
    case 'pi-convert': { const srcId=S.editingId; S.editing=newInvoice(S.editing.leadId,S.editing.quoteId,srcId); S.editingId=null; S.editingOrig=null; S.dirty=true; S.route='invoice'; render(); toast('Converted to tax invoice. Review and save.'); break; }
    case 'pi-to-inv': { e.stopPropagation(); const src=(S.proformas||{})[id]; if(!src)break; S.editing=newInvoice(src.leadId,src.quoteId,src.id); S.editingId=null; S.editingOrig=null; S.dirty=true; S.route='invoice'; render(); toast('Converted to tax invoice. Review and save.'); break; }
    case 'pi-add': S.editing.items.push(blankProformaItem()); S.dirty=true; refreshItems(); { const r=$$('#piitems textarea'); if(r.length) r[r.length-1].focus(); } break;
    case 'pi-rm': S.editing.items.splice(+el.dataset.i,1); S.dirty=true; refreshItems(); break;
    case 'pi-preview': proformaPreviewModal(); break;
    case 'pi-pdf': downloadDocPdf(el,proformaDocHTML(S.editing),fileBase(S.editing,'proforma')); break;
    case 'pi-html': downloadDocHtml(proformaDocHTML(S.editing),S.editing.no,fileBase(S.editing,'proforma')); break;
    case 'pi-copy': copyText(proformaText(S.editing)); break;
    case 'pi-print': printDoc(proformaDocHTML(S.editing)); break;
    case 'pi-del': if(await confirmBox('Delete '+S.editing.no+'?','This proforma invoice will be deleted permanently.','Delete',true)){ Store.del('proformas',S.editingId); S.dirty=false; toast('Proforma deleted'); go('proformas'); } break;
    case 'pi-mig-sql': showProformaMigrationModal(); break;
    case 'new-invoice': startInvoice(''); break;
    case 'open-inv': openInvoice(id); break;
    case 'dup-inv': { e.stopPropagation(); const src=(S.invoices||{})[id]; if(!src)break; const d=clean(src); delete d.id; delete d.createdAt; delete d.sample; d.date=today(); d.dueDate=addDays(d.date,num(S.settings.dueDays)||15); d.no=nextInvoiceNo(d.date); d.status='Draft'; S.editing=d; S.editingId=null; S.editingOrig=null; S.dirty=true; S.route='invoice'; render(); toast('Copy created. Edit and save it.'); break; }
    case 'invfilter': S.invSt=el.dataset.v; $$('.seg [data-act=invfilter]').forEach(b=>b.classList.toggle('on',b===el)); renderBody(); break;
    case 'inv-back': go('invoices'); break;
    case 'inv-save': saveInvoice(); break;
    case 'inv-add': S.editing.items.push(blankItem()); S.dirty=true; refreshItems(); { const r=$$('#invitems textarea'); if(r.length) r[r.length-1].focus(); } break;
    case 'inv-rm': S.editing.items.splice(+el.dataset.i,1); S.dirty=true; refreshItems(); break;
    case 'inv-preview': invPreviewModal(); break;
    case 'inv-pdf': downloadDocPdf(el,invoiceDocHTML(S.editing),fileBase(S.editing,'invoice')); break;
    case 'inv-html': downloadDocHtml(invoiceDocHTML(S.editing),S.editing.no,fileBase(S.editing,'invoice')); break;
    case 'inv-copy': copyText(invoiceText(S.editing)); break;
    case 'inv-print': printDoc(invoiceDocHTML(S.editing)); break;
    case 'inv-del': if(await confirmBox('Delete '+S.editing.no+'?','This invoice will be deleted permanently.','Delete',true)){ Store.del('invoices',S.editingId); S.dirty=false; toast('Invoice deleted'); go('invoices'); } break;
    case 'save-settings': { const d=clean(S.setDraft); d.validityDays=num(d.validityDays)||15; d.proformaValidDays=num(d.proformaValidDays)||15; d.dueDays=num(d.dueDays)||15; d.quoteStart=num(d.quoteStart)||1; d.proformaStart=num(d.proformaStart)||1; d.invoiceStart=num(d.invoiceStart)||1; d.catalog=(d.catalog||[]).filter(c=>(c.name||'').trim()).map((c,i)=>Object.assign(c,{id:c.id||('c'+(i+1)),rate:num(c.rate)})); try{ localStorage.setItem('glassstudio_settings', JSON.stringify(d)); }catch(x){} const ok=await Store.put('settings','company',d); if(ok!==false){ S.setDirty=false; S.setDraft=clean(S.settings); toast('Settings saved'); render(); } break; }
    case 'cat-add': S.setDraft.catalog=(S.setDraft.catalog||[]).concat([{id:uid('c'),name:'',kind:'area',rate:0}]); S.setDirty=true; render(); { const r=$$('[data-ck=name]'); if(r.length)r[r.length-1].focus(); } break;
    case 'cat-rm': S.setDraft.catalog.splice(+el.dataset.i,1); S.setDirty=true; render(); break;
    case 'reload-data': toast('Retrying…'); Store.scheduleReload(0); break;
    case 'sign-out': signOut(); break;
    case 'forgot': forgotPassword(); break;
    case 'team-rm': { if(await confirmBox('Remove '+el.dataset.email+'?','They will no longer be able to open the CRM. Their login stays in Supabase.','Remove',true)){ const r=await sb.rpc('remove_member',{p_user:id}); if(r.error) toast(dbMessage(r.error),'err'); else { toast('Removed from team'); loadTeam(); } } break; }
    case 'export-csv': exportCsv('leads'); break;
    case 'import-csv': { const f=$('#csvFile'); if(f){ f.value=''; f.click(); } break; }
    case 'csv-import-go': await csvImportGo(el); break;
    case 'export-qcsv': exportCsv('quotes'); break;
    case 'export-pcsv': exportCsv('proformas'); break;
    case 'export-icsv': exportCsv('invoices'); break;
    case 'load-samples': loadSamples(); break;
    case 'clear-samples': clearSamples(); break;
    case 'copy-mig-sql': { const t=$('#migSql'); if(t){ copyText(t.value); toast('SQL copied! Supabase SQL Editor me paste karke Run karein.'); } break; }
  }
});
document.addEventListener('keydown',e=>{
  if(e.target && e.target.id === 'catPickerSearch'){
    const menu = $('#catPickerMenu');
    if(menu && !menu.hidden){
      const items = Array.from(menu.querySelectorAll('.cat-picker-item'));
      let activeIdx = items.findIndex(el => el.classList.contains('active'));
      if(e.key === 'ArrowDown'){
        e.preventDefault();
        if(items.length){
          if(activeIdx >= 0) items[activeIdx].classList.remove('active');
          activeIdx = (activeIdx + 1) % items.length;
          items[activeIdx].classList.add('active');
          items[activeIdx].scrollIntoView({ block: 'nearest' });
        }
        return;
      }
      if(e.key === 'ArrowUp'){
        e.preventDefault();
        if(items.length){
          if(activeIdx >= 0) items[activeIdx].classList.remove('active');
          activeIdx = (activeIdx - 1 + items.length) % items.length;
          items[activeIdx].classList.add('active');
          items[activeIdx].scrollIntoView({ block: 'nearest' });
        }
        return;
      }
      if(e.key === 'Enter'){
        e.preventDefault();
        const selected = activeIdx >= 0 ? items[activeIdx] : items[0];
        if(selected){
          const cid = selected.dataset.cid;
          const c = (S.settings.catalog||[]).find((x,ci)=>(x.id&&x.id===cid)||('c'+(ci+1))===cid||x.name===cid);
          if(c){
            const target = S._catPickerTarget;
            applyCatalogItem(c, target === 'new' ? null : (target != null ? +target : null));
            toast('Product selected: ' + c.name);
          }
          closeCatPicker();
        }
        return;
      }
      if(e.key === 'Escape'){
        closeCatPicker();
        return;
      }
    }
  }
  if(e.key==='Escape'){ closeCatPicker(); if($('#modalRoot')&&$('#modalRoot').innerHTML){ closeModal(); if(confirmResolve){confirmResolve(false);confirmResolve=null;} } else if(S.drawer) closeDrawer(); }
  if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('card')) openDrawer(e.target.dataset.id);
});
document.addEventListener('submit',async e=>{
  e.preventDefault();
  if(e.target.id==='payForm'){
    const amt=num($('#payAmount').value);
    if(amt<=0){ toast('Please enter a valid amount.','err'); return; }
    const doc=S.editing;
    if(!doc) return;
    const p={
      id:uid('p'),
      amount:amt,
      date:$('#payDate').value||today(),
      mode:$('#payMode').value,
      note:($('#payNote').value||'').trim()
    };
    doc.payments=(doc.payments||[]).concat([p]);
    if(S.route==='invoice'){
      const bal=docBalance(doc);
      if(bal<=0) doc.status='Paid';
      else if(docPaid(doc)>0) doc.status='Partially Paid';
      const stEl=$('#inv-status'); if(stEl) stEl.value=doc.status;
    }
    S.dirty=true;
    closeModal();
    refreshTotals();
    toast(`Payment of ${inr(amt)} recorded!`);
    if(S.editingId){
      if(S.route==='invoice') saveInvoice();
      else if(S.route==='proforma') saveProforma();
      else saveQuote();
    }
    return;
  }
  if(e.target.id==='loginForm'){ return login(e.target); }
  if(e.target.id==='resetForm'){ return resetPassword(e.target); }
  if(e.target.id==='teamForm'){
    const email=$('#teamEmail').value.trim(); if(!email)return;
    const r=await sb.rpc('add_member',{p_email:email});
    if(r.error) toast(dbMessage(r.error),'err'); else { toast(email+' added to the team'); loadTeam(); }
    return;
  }
  if(e.target.id==='leadForm'){
    const fd=Object.fromEntries(new FormData(e.target).entries());
    if(!fd.name.trim()){ toast('Add a name for the lead.','err'); return; }
    const id=createLead(fd); closeModal(); toast('Lead added'); if(S.route!=='leads'&&S.route!=='dashboard') go('leads'); else renderBody(); openDrawer(id);
  } else if(e.target.id==='noteForm'){
    const t=$('#noteText').value.trim(); if(!t)return; updateLead(S.drawer,{},t,'note'); drawRender(); const n=$('#noteText'); if(n)n.focus();
  }
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='leadQ'){ S.leadQ=t.value; renderBody(); return; }
  if(t.id==='quoteQ'){ S.quoteQ=t.value; renderBody(); return; }
  if(t.id==='piQ'){ S.proformaQ=t.value; renderBody(); return; }
  if(t.id==='invQ'){ S.invQ=t.value; renderBody(); return; }
  if(t.id==='leadSrc'){ S.leadSrc=t.value; renderBody(); return; }
  if(t.id === 'catPickerSearch'){
    renderCatPickerList(t.value);
    return;
  }
  if(t.id==='st-qr-file'&&t.files&&t.files[0]){
    const file=t.files[0];
    if(file.size>2*1024*1024){ toast('Please select an image smaller than 2MB','err'); return; }
    const reader=new FileReader();
    reader.onload=ev=>{
      if(S.setDraft){
        S.setDraft.bank=S.setDraft.bank||{};
        S.setDraft.bank.qrImage=ev.target.result;
        S.setDirty=true;
        render();
        toast('QR image loaded! Click "Save settings" to save.');
      }
    };
    reader.readAsDataURL(file);
    return;
  }
  if((S.route==='quote'||S.route==='proforma'||S.route==='invoice')&&S.editing){
    const pfx=S.route==='invoice'?'inv':S.route==='proforma'?'pi':'q';
    if(t.dataset.f){
      const f=t.dataset.f; setPath(S.editing,f,t.value); S.dirty=true;
      if(f==='no'){ const h1=$('.q-title h1'); if(h1) h1.textContent=t.value; }
      if(f==='leadId'&&t.value){
        const l=S.leads[t.value];
        if(l){
          Object.assign(S.editing.client,{name:l.name,company:l.company||'',phone:l.phone||'',email:l.email||'',address:l.address||l.city||''});
          if(!S.editing.subject) S.editing.subject=l.requirement||'';
          ['name','company','phone'].forEach(k=>{const x=$('#'+pfx+'-client-'+k);if(x)x.value=S.editing.client[k];});
          const ad=$('#'+pfx+'-client-address'); if(ad)ad.value=S.editing.client.address;
          const sj=$('#'+pfx+'-subject'); if(sj)sj.value=S.editing.subject;
        }
      }
      if(f==='quoteId'&&t.value){
        const q=S.quotes[t.value];
        if(q){
          Object.assign(S.editing.client,clean(q.client||{}));
          if(!S.editing.subject) S.editing.subject=q.subject||'';
          if(!S.editing.leadId&&q.leadId) S.editing.leadId=q.leadId;
          ['name','company','phone','gstin'].forEach(k=>{const x=$('#'+pfx+'-client-'+k);if(x)x.value=S.editing.client[k]||'';});
          const ad=$('#'+pfx+'-client-address'); if(ad)ad.value=S.editing.client.address||'';
          const sj=$('#'+pfx+'-subject'); if(sj)sj.value=S.editing.subject||'';
          const ld=$('#'+pfx+'-leadId'); if(ld&&q.leadId) ld.value=q.leadId;
          if(q.items&&q.items.length){
            S.editing.items=S.route==='proforma'?q.items.map(it=>({desc:it.desc||'',kind:it.kind||'area',actualW:it.w??'',actualH:it.h??'',w:it.w??'',h:it.h??'',qty:it.qty??1,rate:it.rate??''})):clean(q.items);
            S.editing.unit=q.unit; S.editing.gstMode=q.gstMode; S.editing.discountType=q.discountType; S.editing.discount=q.discount;
            refreshItems();
          }
        }
      }
      if(f==='unit'){
        const u=t.value==='in'?'in':t.value==='mm'?'mm':'ft';
        $$('#thAW').forEach(el=>el.textContent=`Act. W (${u})`);
        $$('#thAH').forEach(el=>el.textContent=`Act. H (${u})`);
        $$('#thW').forEach(el=>el.textContent=(S.route==='proforma'?'Chg. W':'W / L')+` (${u})`);
        $$('#thH').forEach(el=>el.textContent=(S.route==='proforma'?'Chg. H':'H')+` (${u})`);
        refreshItems();
      }
      if(['gstMode','discountType','discount','transport'].includes(f)) refreshTotals();
      return;
    }
    if(t.dataset.i!=null&&t.dataset.k){
      const i=+t.dataset.i, it=S.editing.items[i]; if(!it)return; it[t.dataset.k]=t.value; S.dirty=true;
      if(t.dataset.k==='kind'){ refreshItems(); } else if(t.dataset.k!=='desc'){ refreshItem(i); refreshTotals(); }
      return;
    }
  }
  if(S.route==='settings'&&S.setDraft){
    if(t.dataset.sf){ setPath(S.setDraft,t.dataset.sf,t.value); S.setDirty=true; return; }
    if(t.dataset.ci!=null){ const c=S.setDraft.catalog[+t.dataset.ci]; if(c){ c[t.dataset.ck]=t.value; S.setDirty=true; } return; }
  }
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='csvFile'){ csvImportFile(t.files&&t.files[0]); return; }
  // cat select replaced by searchable picker
  if(t.dataset.act==='row-status'){ setStatus(t.dataset.id,t.value); return; }
  if(t.dataset.lf&&S.drawer){
    const k=t.dataset.lf; let v=t.value; if(k==='value')v=num(v); if(k==='name'&&!String(v).trim()){ toast('Name can’t be empty.','err'); t.value=S.leads[S.drawer].name; return; }
    const l=S.leads[S.drawer]; if(!l||l[k]===v)return;
    updateLead(S.drawer,{[k]:v},k==='followUp'?(v?'Follow-up set for '+fmtShort(v):null):null,'note');
    if(['name','company','city','followUp'].includes(k)) drawRender();
    renderBody();
  }
});
/* Drag & drop on board */
let dragId=null;
document.addEventListener('dragstart',e=>{ const c=e.target.closest&&e.target.closest('.card'); if(!c)return; dragId=c.dataset.id; c.classList.add('dragging'); try{e.dataTransfer.setData('text/plain',dragId);e.dataTransfer.effectAllowed='move';}catch(x){} });
document.addEventListener('dragend',e=>{ const c=e.target.closest&&e.target.closest('.card'); if(c)c.classList.remove('dragging'); $$('.col.drag').forEach(x=>x.classList.remove('drag')); dragId=null; });
document.addEventListener('dragover',e=>{ const col=e.target.closest&&e.target.closest('.col'); if(!col||!dragId)return; e.preventDefault(); $$('.col.drag').forEach(x=>{if(x!==col)x.classList.remove('drag')}); col.classList.add('drag'); });
document.addEventListener('drop',e=>{ const col=e.target.closest&&e.target.closest('.col'); if(!col||!dragId)return; e.preventDefault(); col.classList.remove('drag'); setStatus(dragId,col.dataset.col); renderBody(); });

/* ---------- Auth & boot ---------- */
const BRAND=`<div class="brand"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="2" y="6" width="18" height="20" rx="3" fill="#3AB3C3" opacity=".55"/><rect x="10" y="2" width="18" height="20" rx="3" fill="#BFE9EF" opacity=".55" stroke="#E6FAFC" stroke-opacity=".6"/><path d="M13 6 L18 6 L13 12 Z" fill="#fff" opacity=".7"/></svg><div><b>GlassStudio</b><small>CRM</small></div></div>`;
let entering=false;
function authCard(inner){
  const a=$('#auth'); a.innerHTML=`<div class="auth-card">${BRAND}${inner}</div>`; a.hidden=false; $('.app').hidden=true;
  const f=a.querySelector('input'); if(f) setTimeout(()=>f.focus(),30);
}
function showLogin(msg){
  S.entered=false;
  authCard(`<h1>Sign in</h1><p class="muted">Use the email and password of your GlassStudio account.</p>
  <form id="loginForm" class="auth-form"><label class="field"><span>Email</span><input id="lg-email" type="email" autocomplete="email" required></label>
  <label class="field"><span>Password</span><input id="lg-pass" type="password" autocomplete="current-password" required></label>
  ${msg?`<div class="auth-msg">${esc(msg)}</div>`:''}<button class="btn primary" type="submit">Sign in</button></form>
  <button class="linkbtn" style="align-self:flex-start" data-act="forgot">Forgot password?</button>`);
}
function showReset(){
  authCard(`<h1>Set a new password</h1><form id="resetForm" class="auth-form"><label class="field"><span>New password (8+ characters)</span><input id="rs-pass" type="password" minlength="8" autocomplete="new-password" required></label><button class="btn primary" type="submit">Save password</button></form>`);
}
function showNoAccess(email){
  authCard(`<h1>Almost there</h1><p class="muted">You're signed in as <b style="color:var(--ink)">${esc(email)}</b>, but this account isn't on the GlassStudio team yet. Ask the owner to add your email in Settings → Team, then sign in again.</p><button class="btn" data-act="sign-out">Sign out</button>`);
}
function showSetupNeeded(){
  authCard(`<h1>Connect Supabase</h1><p class="muted">Add <b>NEXT_PUBLIC_SUPABASE_URL</b> and <b>NEXT_PUBLIC_SUPABASE_ANON_KEY</b> to your .env.local file (or to Vercel → Settings → Environment Variables), then restart the app.</p>`);
}
async function login(form){
  const btn=form.querySelector('button[type=submit]'); btn.disabled=true; btn.textContent='Signing in…';
  const {data,error}=await sb.auth.signInWithPassword({email:$('#lg-email').value.trim(),password:$('#lg-pass').value});
  if(error){ showLogin(/invalid/i.test(error.message)?'Email or password is wrong. Try again.':error.message); return; }
  enter(data.session);
}
async function forgotPassword(){
  const em=$('#lg-email'); const email=em&&em.value.trim();
  if(!email){ toast('Type your email above first, then click “Forgot password?”.','err'); if(em)em.focus(); return; }
  const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin});
  if(error) toast(error.message,'err'); else toast('Check your email for a password reset link.');
}
async function resetPassword(form){
  const btn=form.querySelector('button[type=submit]'); btn.disabled=true;
  const {data,error}=await sb.auth.updateUser({password:$('#rs-pass').value});
  if(error){ btn.disabled=false; toast(error.message,'err'); return; }
  toast('Password updated');
  try{ history.replaceState(null,'',location.pathname); }catch(e){}
  const {data:{session}}=await sb.auth.getSession(); if(session) enter(session); else showLogin();
}
async function enter(session){
  if(entering||S.entered||!session) return; entering=true;
  try{
    S.me={id:session.user.id,email:session.user.email,role:null};
    const res=await sb.rpc('claim_ownership');
    if(res.error){ showLogin("Couldn't open the CRM: "+dbMessage(res.error)+(res.error.code==='PGRST202'?' Run supabase/schema.sql first.':'')); return; }
    if(!res.data){ showNoAccess(session.user.email); return; }
    S.me.role=res.data; S.entered=true; S.mode='cloud';
    $('#auth').hidden=true; $('.app').hidden=false; render();
    await Store.loadAll(); Store.subscribe(); render();
    if(S.route==='settings') loadTeam();
  }catch(e){ console.error('[GlassStudio] Load failed:',e); S.stale=true; S.lastError=dbMessage(e); S.loaded=true; Store.subscribe(); render(); toast("Couldn't load your data: "+dbMessage(e),'err'); }
  finally{ entering=false; syncBadge(); }
}
async function signOut(){
  if(S.dirty&&!await confirmBox('Sign out without saving?','Your changes will be lost.','Sign out',true)) return;
  Store.unsubscribe(); await sb.auth.signOut();
  Object.assign(S,{leads:{},quotes:{},proformas:{},invoices:{},loaded:false,entered:false,team:null,dirty:false,editing:null,editingId:null,route:'dashboard',mode:'loading'});
  closeDrawer(); closeModal(); showLogin();
}




let started=false;
export async function startCrm(root){
  if(started) return; started=true;
  root.innerHTML=SHELL;
  $('#scrim').addEventListener('click',closeDrawer);
  window.addEventListener('resize', closeCatPicker);
  const mainEl = $('#main');
  if(mainEl) mainEl.addEventListener('scroll', closeCatPicker, { passive: true });
  const h=location.hash.slice(1); if(ROUTES.includes(h)) S.route=h;
  if(!configured){ showSetupNeeded(); return; }
  const recovering=/type=recovery/.test(location.hash);
  sb.auth.onAuthStateChange(event=>{
    if(event==='PASSWORD_RECOVERY') setTimeout(showReset,0);
    else if(event==='SIGNED_OUT'&&S.entered) setTimeout(()=>{ Store.unsubscribe(); S.entered=false; S.loaded=false; showLogin('You were signed out. Sign in again to continue.'); },0);
  });
  if(recovering){ authCard('<p class="muted">Opening password reset…</p>'); return; }
  const {data:{session}}=await sb.auth.getSession();
  if(session) enter(session); else showLogin();
}
