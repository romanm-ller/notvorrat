"use strict";
{
/* ================== Grunddaten ================== */
const CATS=["Wasser & Getränke","Grundnahrungsmittel","Konserven & Fertiggerichte","Fett & Öl","Snacks & Süsses","Medikamente & Hygiene","Haushalt & Technik","Tierbedarf","Sonstiges"];
const UNITS=["Stk","Fl.","Dose","Pack","Glas","kg","g","l"];
// Name, Kategorie-Index, Einheit, Haltbarkeit in Monaten (0 = kein MHD)
const PRESETS=[["Mineralwasser 1.5 l",0,"Fl.",24],["Reis",1,"Pack",36],["Teigwaren",1,"Pack",24],["Ravioli",2,"Dose",36],["Bohnen",2,"Dose",36],["Olivenöl",3,"Fl.",18],["Zwieback",4,"Pack",12],["Dörrfrüchte",4,"Pack",12],["Schokolade",4,"Stk",12],["Batterien AA",6,"Pack",60],["Gaskartusche",6,"Stk",0],["Kerzen",6,"Stk",0]];
const COV=[["Wasser & Getränke","Trinkwasser",true],["Grundnahrungsmittel","Reis, Teigwaren, Getreide"],["Konserven & Fertiggerichte","Konserven, Fertiggerichte"],["Fett & Öl","Speiseöl, Fett"],["Snacks & Süsses","Energiereiche Snacks"],["Medikamente & Hygiene","Medikamente, Hygieneartikel"],["Haushalt & Technik","Radio, Licht, Batterien, Kochgelegenheit"]];
const EXPQ=[["+6 Mt.",6],["+1 J.",12],["+2 J.",24],["+3 J.",36],["+5 J.",60],["Kein MHD",0]];
const STATF=[["all","Alle"],["soon","Bald fällig"],["exp","Abgelaufen"],["none","Ohne MHD"]];
const KEY="notvorrat_app_v1";

/* ================== Helfer ================== */
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parse=s=>{const[y,m,d]=String(s).split("-").map(Number);return new Date(y,m-1,d)};
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const days=s=>Math.round((parse(s)-today())/864e5);
const fmt=s=>{const d=parse(s);return pad(d.getDate())+"."+pad(d.getMonth()+1)+"."+d.getFullYear()};
const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||"")&&!isNaN(parse(s));
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const cleanEan=s=>String(s||"").replace(/\D/g,"");
function plusMonths(n){const d=today();d.setMonth(d.getMonth()+n);return ymd(d)}

/* ================== Speicher ================== */
// items: Vorrat; catalog: {ean:{name,cat,unit,loc,months,src,img}} = gemerkte Produkte
let S={items:[],catalog:{},settings:{lead:30,persons:2,notified:""}};
function load(){
  try{const s=JSON.parse(localStorage.getItem(KEY)||"null");
    if(s){S.items=Array.isArray(s.items)?s.items:[];S.catalog=s.catalog&&typeof s.catalog==="object"?s.catalog:{};S.settings={...S.settings,...(s.settings||{})}}
  }catch(e){toast("Gespeicherte Daten konnten nicht gelesen werden.")}
}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast("Speichern fehlgeschlagen – Speicher voll?")}
  mirrorForWorker();
}
// Kleine Kopie in IndexedDB, damit der Service Worker (Hintergrund-Prüfung) sie lesen kann
function mirrorForWorker(){
  try{const r=indexedDB.open("notvorrat",1);
    r.onupgradeneeded=()=>r.result.createObjectStore("kv");
    r.onsuccess=()=>{const tx=r.result.transaction("kv","readwrite");
      tx.objectStore("kv").put({lead:S.settings.lead,items:S.items.filter(i=>validDate(i.exp)).map(i=>({name:i.name,exp:i.exp}))},"summary");
      tx.oncomplete=()=>r.result.close()};
  }catch(e){}
}

/* ================== Formular ================== */
let editId=null,statF="all",lastDel=null,lastLookup=null;
$("iUnit").innerHTML=UNITS.map(u=>`<option>${u}</option>`).join("");
$("iCat").innerHTML=CATS.map(c=>`<option>${esc(c)}</option>`).join("");
$("fCat").innerHTML=`<option value="">Alle Kategorien</option>`+CATS.map(c=>`<option>${esc(c)}</option>`).join("");
$("presets").innerHTML=PRESETS.map((p,i)=>`<button type="button" data-p="${i}">${esc(p[0])}</button>`).join("");
$("expQ").innerHTML=EXPQ.map((q,i)=>`<button type="button" data-q="${i}">${q[0]}</button>`).join("");

$("presets").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const p=PRESETS[+b.dataset.p];
  $("iName").value=p[0];$("iCat").value=CATS[p[1]];$("iUnit").value=p[2];$("iExp").value=p[3]?plusMonths(p[3]):"";$("iEan").value="";setLookup("");$("iQty").focus();$("iQty").select()});
$("expQ").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const q=EXPQ[+b.dataset.q];$("iExp").value=q[1]?plusMonths(q[1]):""});
$("iName").addEventListener("change",()=>{const n=$("iName").value.trim().toLowerCase();if(!n)return;
  const known=[...S.items].reverse().find(i=>String(i.name).toLowerCase()===n);const p=PRESETS.find(p=>p[0].toLowerCase()===n);
  if(known){if(CATS.includes(known.cat))$("iCat").value=known.cat;if(UNITS.includes(known.unit))$("iUnit").value=known.unit;if(known.loc&&!$("iLoc").value)$("iLoc").value=known.loc}
  else if(p){$("iCat").value=CATS[p[1]];$("iUnit").value=p[2]}});

function resetForm(keep){
  editId=null;lastLookup=null;$("fTitle").textContent="Neu einlagern";$("bSave").textContent="Einlagern";$("bCancel").hidden=true;
  $("iName").value="";$("iQty").value="1";$("iEan").value="";setLookup("");
  if(!keep){$("iExp").value="";$("iLoc").value="";$("iCat").value=CATS[0];$("iUnit").value=UNITS[0]}
}
$("f").addEventListener("submit",e=>{
  e.preventDefault();
  const name=$("iName").value.trim();if(!name){$("iName").focus();return}
  const exp=$("iExp").value,ean=cleanEan($("iEan").value);
  const old=editId?S.items.find(x=>x.id===editId):null;
  const it={id:editId||newId(),name,qty:Math.max(0,parseFloat($("iQty").value)||0),unit:$("iUnit").value,cat:$("iCat").value,exp:validDate(exp)?exp:"",loc:$("iLoc").value.trim(),ean,added:old?.added||Date.now()};
  putItem(it);
  // Produkt merken (mit deinen Korrekturen) – nächster Scan braucht kein Internet
  if(ean){
    let months=S.catalog[ean]?.months??null;
    if(it.exp){const d=parse(it.exp),t=today();months=Math.max(0,Math.round((d.getFullYear()-t.getFullYear())*12+d.getMonth()-t.getMonth()))}
    S.catalog[ean]={name,cat:it.cat,unit:it.unit,loc:it.loc,months,src:S.catalog[ean]?.src||lastLookup?.src||"manuell",img:S.catalog[ean]?.img||lastLookup?.img||""};
    save();
  }
  toast((editId?"Geändert: ":"Eingelagert: ")+name);
  resetForm(!editId);
});
$("bCancel").addEventListener("click",()=>resetForm(false));
function startEdit(it){
  editId=it.id;$("fTitle").textContent="Bearbeiten";$("bSave").textContent="Speichern";$("bCancel").hidden=false;
  $("iName").value=it.name||"";$("iQty").value=it.qty??1;$("iUnit").value=UNITS.includes(it.unit)?it.unit:UNITS[0];
  $("iCat").value=CATS.includes(it.cat)?it.cat:"Sonstiges";$("iExp").value=it.exp||"";$("iLoc").value=it.loc||"";$("iEan").value=it.ean||"";setLookup("");
  $("f").scrollIntoView({behavior:"smooth",block:"start"});$("iName").focus({preventScroll:true});
}

/* ================== Vorrat ================== */
function putItem(it){const i=S.items.findIndex(x=>x.id===it.id);if(i>=0)S.items[i]=it;else S.items.push(it);save();render()}
function delItem(id){S.items=S.items.filter(x=>x.id!==id);save();render()}
function statOf(it){if(!validDate(it.exp))return"none";const d=days(it.exp);return d<0?"exp":d<=S.settings.lead?"soon":"ok"}

function render(){
  const lead=S.settings.lead;
  $("leadTxt").textContent=lead;$("kSoonL").textContent="fällig in "+lead+" Tagen";
  if(document.activeElement!==$("sLead"))$("sLead").value=lead;
  if(document.activeElement!==$("sPers"))$("sPers").value=S.settings.persons;
  const st=S.items.map(it=>[it,statOf(it)]);
  const nExp=st.filter(x=>x[1]==="exp").length,nSoon=st.filter(x=>x[1]==="soon").length;
  $("kTot").textContent=S.items.length;$("kSoon").textContent=nSoon;$("kExp").textContent=nExp;
  $("alerts").innerHTML=(nExp?`<div class="alert r">${nExp} Produkt${nExp>1?"e sind":" ist"} abgelaufen – prüfen, verbrauchen oder ersetzen.</div>`:"")+(nSoon?`<div class="alert o">${nSoon} Produkt${nSoon>1?"e laufen":" läuft"} in den nächsten ${lead} Tagen ab – jetzt verbrauchen und nachkaufen.</div>`:"");
  $("fStat").innerHTML=STATF.map(([k,l])=>`<button type="button" data-s="${k}" aria-pressed="${statF===k}">${l}</button>`).join("");
  const q=$("q").value.trim().toLowerCase(),fc=$("fCat").value;
  const key=it=>it.exp||"9999";
  const rows=st.filter(([it,s])=>(statF==="all"||s===statF)&&(!fc||it.cat===fc)&&(!q||(it.name+" "+it.loc+" "+it.cat+" "+(it.ean||"")).toLowerCase().includes(q)))
    .sort((a,b)=>key(a[0])<key(b[0])?-1:key(a[0])>key(b[0])?1:String(a[0].name).localeCompare(b[0].name));
  $("list").innerHTML=rows.length?rows.map(([it,s])=>{
    const d=validDate(it.exp)?days(it.exp):null;
    const dt=d===null?"ohne MHD":d<0?`abgelaufen seit ${-d} Tag${d===-1?"":"en"}`:d===0?"läuft heute ab":`noch ${d} Tag${d===1?"":"e"}`;
    const qty=Number(it.qty)||0;
    return `<li class="it ${s==="exp"?"x":s==="soon"?"s":""}" data-id="${esc(it.id)}"><span class="bar"></span>
      <div><div class="n">${esc(it.name)}</div><div class="m">${esc(qty)} ${esc(it.unit)} · ${esc(it.cat)}${it.loc?" · "+esc(it.loc):""}</div>
      <div class="d">${esc(dt)}${d!==null?" · "+fmt(it.exp):""}</div></div>
      <div class="b"><button type="button" class="sm" data-a="use">${qty>1?"−1":"Verbraucht"}</button><button type="button" class="sm" data-a="edit">Ändern</button><button type="button" class="sm" data-a="del">Löschen</button></div></li>`}).join("")
    :`<li class="empty">${S.items.length?"Keine Treffer für diesen Filter.":"Noch nichts erfasst. Strichcode scannen, eine Vorlage antippen oder den Namen eintippen."}</li>`;
  $("names").innerHTML=[...new Set([...PRESETS.map(p=>p[0]),...S.items.map(i=>i.name),...Object.values(S.catalog).map(c=>c.name)])].map(n=>`<option value="${esc(n)}">`).join("");
  $("locs").innerHTML=[...new Set(S.items.map(i=>i.loc).filter(Boolean))].map(n=>`<option value="${esc(n)}">`).join("");
  const ok=S.items.filter(it=>statOf(it)!=="exp");
  $("cov").innerHTML=COV.map(([c,l,w])=>{
    const its=ok.filter(i=>i.cat===c);
    let txt=its.length?its.length+" Produkt"+(its.length>1?"e":""):"fehlt",bad=!its.length;
    if(w){const litres=its.reduce((a,i)=>{const n=Number(i.qty)||0;const m=/(\d+(?:[.,]\d+)?)\s*(c?l)\b/i.exec(i.name);
        const per=m?parseFloat(m[1].replace(",","."))/(m[2].toLowerCase()==="cl"?100:1):0;return a+(i.unit==="l"?n:n*per)},0);
      const need=9*S.settings.persons;txt=`${Math.round(litres*10)/10} von ${need} l`;bad=litres<need}
    return `<div><span>${esc(l)}</span><span class="${bad?"no":""}">${esc(txt)}</span></div>`}).join("");
  const cat=Object.entries(S.catalog).sort((a,b)=>String(a[1].name).localeCompare(b[1].name));
  $("catInfo").textContent=cat.length?`${cat.length} Produkt${cat.length>1?"e":""} gespeichert. Diese werden beim Scannen ohne Internet erkannt.`:"Noch keine. Jedes gescannte Produkt wird hier gemerkt.";
  $("cat").innerHTML=cat.map(([e,c])=>`<div><span>${esc(c.name)}<small>${esc(e)} · ${esc(c.cat)}${c.src==="off"?" · Open Food Facts":""}</small></span><button type="button" class="sm" data-ean="${esc(e)}">Vergessen</button></div>`).join("");
}
$("list").addEventListener("click",e=>{
  const b=e.target.closest("button[data-a]");if(!b)return;
  const it=S.items.find(x=>x.id===b.closest("li").dataset.id);if(!it)return;
  const a=b.dataset.a;
  if(a==="edit")return startEdit(it);
  if(a==="use"&&(Number(it.qty)||0)>1)return putItem({...it,qty:Math.round((Number(it.qty)-1)*1000)/1000});
  lastDel={...it};delItem(it.id);toast((a==="use"?"Verbraucht: ":"Gelöscht: ")+it.name,true);
});
$("cat").addEventListener("click",e=>{const b=e.target.closest("button[data-ean]");if(!b)return;delete S.catalog[b.dataset.ean];save();render()});
$("fStat").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;statF=b.dataset.s;render()});
$("q").addEventListener("input",render);$("fCat").addEventListener("change",render);
$("sLead").addEventListener("change",()=>{S.settings.lead=Math.min(365,Math.max(1,parseInt($("sLead").value)||30));save();render()});
$("sPers").addEventListener("change",()=>{S.settings.persons=Math.min(20,Math.max(1,parseInt($("sPers").value)||1));save();render()});

/* ================== Toast ================== */
let tt;
function toast(msg,undo){$("tMsg").textContent=msg;$("tUndo").hidden=!undo;$("toast").style.display="flex";clearTimeout(tt);tt=setTimeout(()=>{$("toast").style.display="none"},undo?7000:2500)}
$("tUndo").addEventListener("click",()=>{if(lastDel){putItem(lastDel);lastDel=null}$("toast").style.display="none"});

/* ================== Produkt nachschlagen ================== */
function setLookup(html){$("lookup").innerHTML=html}
function mapCategory(tags){
  const t=(tags||[]).join(" ");
  const has=(...k)=>k.some(x=>t.includes(x));
  if(has("en:waters","en:beverages","en:juices","en:milks"))return CATS[0];
  if(has("en:pastas","en:rices","en:cereals","en:flours","en:legumes","en:breakfast-cereals","en:cereal-grains"))return CATS[1];
  if(has("en:canned","en:meals","en:soups","en:prepared"))return CATS[2];
  if(has("en:fats","en:vegetable-oils","en:olive-oils","en:oils"))return CATS[3];
  if(has("en:snacks","en:chocolates","en:sweet","en:dried-fruits","en:nuts","en:biscuits","en:confectioneries","en:rusks"))return CATS[4];
  if(has("en:pet-food","en:dog-food","en:cat-food"))return CATS[7];
  return null;
}
function guessUnit(q,cat){
  q=String(q||"").toLowerCase();
  if(cat===CATS[0]||/\d\s*(c?l|ml)\b/.test(q))return"Fl.";
  if(cat===CATS[2])return"Dose";
  return"Pack";
}
async function fetchOFF(ean){
  const url=`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(ean)}.json?fields=product_name,product_name_de,product_name_fr,generic_name_de,brands,quantity,categories_tags,image_front_small_url`;
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),8000);
  try{
    const r=await fetch(url,{signal:ctl.signal});
    if(r.status===404)return{found:false};
    if(!r.ok)throw new Error("HTTP "+r.status);
    const j=await r.json();
    if(j.status!==1||!j.product)return{found:false};
    const p=j.product;
    const base=(p.product_name_de||p.product_name||p.product_name_fr||p.generic_name_de||"").trim();
    const brand=String(p.brands||"").split(",")[0].trim();
    let name=base;
    if(brand&&!name.toLowerCase().includes(brand.toLowerCase()))name=(brand+" "+name).trim();
    if(p.quantity&&!name.includes(p.quantity))name=(name+" "+p.quantity).trim();
    const cat=mapCategory(p.categories_tags);
    const img=/^https:\/\//.test(p.image_front_small_url||"")?p.image_front_small_url:"";
    return{found:!!name,name,cat,unit:guessUnit(p.quantity,cat),img};
  }finally{clearTimeout(to)}
}
async function handleCode(raw){
  const ean=cleanEan(raw)||String(raw||"").trim();
  if(!ean)return;
  resetForm(true);
  $("iEan").value=ean;
  const c=S.catalog[ean];
  if(c){ // bekannt: offline ausfüllen
    lastLookup={src:c.src,img:c.img};
    $("iName").value=c.name;if(CATS.includes(c.cat))$("iCat").value=c.cat;if(UNITS.includes(c.unit))$("iUnit").value=c.unit;if(c.loc)$("iLoc").value=c.loc;
    if(c.months)$("iExp").value=plusMonths(c.months);
    setLookup(`<div class="note ok">${c.img?`<img src="${esc(c.img)}" alt="">`:""}<span><b>Bekannt:</b> ${esc(c.name)}. Bitte Ablaufdatum prüfen.</span></div>`);
    focusAfterScan();return;
  }
  if(!/^\d{8,14}$/.test(ean)){lastLookup={src:"manuell"};setLookup(`<div class="note w">Kein Produkt-Strichcode. Bitte Namen eingeben – beim nächsten Scan kennt die App ihn.</div>`);$("iName").focus();return}
  if(!navigator.onLine){lastLookup={src:"manuell"};setLookup(`<div class="note w">Offline – neues Produkt bitte von Hand benennen. Die App merkt es sich.</div>`);$("iName").focus();return}
  setLookup(`<div class="note ok">Suche bei Open Food Facts …</div>`);
  try{
    const r=await fetchOFF(ean);
    if($("iEan").value!==ean)return; // inzwischen anderes gescannt
    if(r.found){
      lastLookup={src:"off",img:r.img};
      $("iName").value=r.name;if(r.cat)$("iCat").value=r.cat;$("iUnit").value=r.unit;
      setLookup(`<div class="note ok">${r.img?`<img src="${esc(r.img)}" alt="">`:""}<span><b>Gefunden:</b> ${esc(r.name)}. Name und Kategorie bei Bedarf anpassen, Ablaufdatum setzen.</span></div>`);
      focusAfterScan();
    }else{
      lastLookup={src:"manuell"};
      setLookup(`<div class="note w">Nicht in Open Food Facts. Bitte Namen eingeben – die App merkt ihn sich für den nächsten Scan.</div>`);$("iName").focus();
    }
  }catch(e){
    lastLookup={src:"manuell"};
    setLookup(`<div class="note w">Nachschlagen fehlgeschlagen (keine Verbindung?). Bitte Namen eingeben.</div>`);$("iName").focus();
  }
}
function focusAfterScan(){const ex=$("iExp");ex.scrollIntoView({behavior:"smooth",block:"center"});ex.focus({preventScroll:true})}

/* ================== Scanner ================== */
let qr=null,scanning=false;
async function openScanner(){
  $("scanner").classList.add("on");$("scanMsg").textContent="Kamera wird gestartet …";$("manEan").value="";
  if(!window.Html5Qrcode){$("scanMsg").textContent="Scanner nicht geladen. Nummer unten eingeben.";return}
  try{
    const F=window.Html5QrcodeSupportedFormats;
    qr=qr||new Html5Qrcode("reader",{formatsToSupport:[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E,F.CODE_128,F.QR_CODE,F.DATA_MATRIX],experimentalFeatures:{useBarCodeDetectorIfSupported:true},verbose:false});
    await qr.start({facingMode:"environment"},{fps:10,qrbox:(w,h)=>({width:Math.floor(Math.min(w*.85,420)),height:Math.floor(Math.min(h*.45,220))}),aspectRatio:1.333},onScan,()=>{});
    scanning=true;$("scanMsg").textContent="Strichcode ins Bild halten …";
    try{const caps=qr.getRunningTrackCapabilities?.();$("bTorch").hidden=!(caps&&caps.torch)}catch(e){$("bTorch").hidden=true}
  }catch(e){
    $("scanMsg").textContent=/Permission|NotAllowed/i.test(String(e))?"Kein Kamerazugriff erlaubt. In den Browser-Einstellungen erlauben oder Nummer eingeben.":"Kamera nicht verfügbar. Nummer unten eingeben.";
  }
}
async function closeScanner(){
  if(qr&&scanning){try{await qr.stop()}catch(e){}scanning=false}
  $("scanner").classList.remove("on");torch=false;
}
let lastCode="",lastAt=0,torch=false;
function onScan(text){
  const now=Date.now();if(text===lastCode&&now-lastAt<2500)return;lastCode=text;lastAt=now;
  try{navigator.vibrate?.(80)}catch(e){}
  closeScanner().then(()=>handleCode(text));
}
$("bScan").addEventListener("click",openScanner);
$("bClose").addEventListener("click",closeScanner);
$("bMan").addEventListener("click",()=>{const v=$("manEan").value.trim();if(v){closeScanner().then(()=>handleCode(v))}});
$("manEan").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("bMan").click()}});
$("bTorch").addEventListener("click",async()=>{torch=!torch;try{await qr.applyVideoConstraints({advanced:[{torch}]})}catch(e){toast("Licht nicht verfügbar")}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("scanner").classList.contains("on"))closeScanner()});
$("iEan").addEventListener("change",()=>{const v=cleanEan($("iEan").value);if(v&&!editId)handleCode(v)});

/* ================== Benachrichtigungen ================== */
function notifState(){
  if(!("Notification" in window)){$("bNotif").disabled=true;$("bNotif").textContent="Nicht unterstützt";
    $("notifInfo").textContent="Dieser Browser kann keine Meldungen anzeigen. Auf dem iPhone: zuerst «Zum Home-Bildschirm» hinzufügen und die App von dort öffnen. Sicher funktioniert die Kalenderdatei.";return}
  if(Notification.permission==="granted"){$("bNotif").textContent="Benachrichtigungen aktiv";$("bNotif").disabled=true}
  else if(Notification.permission==="denied"){$("bNotif").textContent="Im Browser blockiert";$("bNotif").disabled=true}
}
$("bNotif").addEventListener("click",async()=>{
  try{const p=await Notification.requestPermission();notifState();if(p==="granted"){S.settings.notified="";checkNotify(true);registerPeriodic()}}catch(e){}
});
async function checkNotify(force){
  if(!("Notification" in window)||Notification.permission!=="granted")return;
  const t=ymd(new Date());if(!force&&S.settings.notified===t)return;
  const due=S.items.filter(i=>{const s=statOf(i);return s==="soon"||s==="exp"}).sort((a,b)=>a.exp<b.exp?-1:1);
  if(!due.length)return;
  const body=due.slice(0,4).map(i=>{const d=days(i.exp);return`${i.name}: ${d<0?"abgelaufen":d===0?"heute":"in "+d+" T."}`}).join("\n")+(due.length>4?`\n… und ${due.length-4} weitere`:"");
  try{const reg=await navigator.serviceWorker?.ready;
    if(reg)await reg.showNotification("Notvorrat: "+due.length+" Produkt"+(due.length>1?"e":"")+" fällig",{body,tag:"notvorrat",icon:"icons/icon-192.png",badge:"icons/icon-192.png"});
    else new Notification("Notvorrat",{body});
    S.settings.notified=t;save();
  }catch(e){}
}
async function registerPeriodic(){ // nur Chrome/Android bei installierter App; sonst still ignoriert
  try{const reg=await navigator.serviceWorker.ready;
    if("periodicSync" in reg){const st=await navigator.permissions.query({name:"periodic-background-sync"});
      if(st.state==="granted")await reg.periodicSync.register("notvorrat-check",{minInterval:24*60*60*1000})}}catch(e){}
}

/* ================== Export / Import ================== */
function download(name,data,type){
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}
function icsEsc(s){return String(s).replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\n/g,"\\n")}
function buildIcs(){
  const stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
  const ev=S.items.filter(i=>validDate(i.exp)).map(i=>{
    const w=parse(i.exp);w.setDate(w.getDate()-S.settings.lead);const t=today();const start=w<t?t:w;
    const e2=new Date(start);e2.setDate(e2.getDate()+1);
    const sum=`Notvorrat: ${i.name} läuft am ${fmt(i.exp)} ab`;
    return["BEGIN:VEVENT",`UID:notvorrat-${i.id}@notvorrat`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${ymd(start).replace(/-/g,"")}`,`DTEND;VALUE=DATE:${ymd(e2).replace(/-/g,"")}`,
      `SUMMARY:${icsEsc(sum)}`,`DESCRIPTION:${icsEsc(`${i.qty} ${i.unit} · ${i.cat}${i.loc?" · Lagerort: "+i.loc:""}\nVerbrauchen und ersetzen.`)}`,
      "TRANSP:TRANSPARENT","BEGIN:VALARM","ACTION:DISPLAY",`DESCRIPTION:${icsEsc(sum)}`,"TRIGGER;RELATED=START:PT9H","END:VALARM","END:VEVENT"].join("\r\n")});
  return["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Notvorrat//DE","CALSCALE:GREGORIAN","X-WR-CALNAME:Notvorrat",...ev,"END:VCALENDAR"].join("\r\n")+"\r\n";
}
$("bIcs").addEventListener("click",()=>{if(!S.items.some(i=>validDate(i.exp)))return toast("Keine Produkte mit Ablaufdatum");download("notvorrat-erinnerungen.ics",buildIcs(),"text/calendar")});
$("bCsv").addEventListener("click",()=>{const c=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
  download("notvorrat.csv","\ufeff"+[["Produkt","Menge","Einheit","Kategorie","Ablaufdatum","Lagerort","Strichcode"].map(c).join(";"),...S.items.map(i=>[i.name,i.qty,i.unit,i.cat,i.exp?fmt(i.exp):"",i.loc,i.ean||""].map(c).join(";"))].join("\r\n"),"text/csv")});
$("bBak").addEventListener("click",()=>download(`notvorrat-sicherung-${ymd(new Date())}.json`,JSON.stringify({app:"notvorrat",v:1,...S},null,1),"application/json"));
$("bRes").addEventListener("click",()=>$("fileRes").click());
$("fileRes").addEventListener("change",async e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  try{const j=JSON.parse(await f.text());if(j.app!=="notvorrat"||!Array.isArray(j.items))throw 0;
    S.items=j.items;S.catalog=j.catalog||{};S.settings={...S.settings,...(j.settings||{})};save();render();toast(`Sicherung geladen: ${S.items.length} Produkte`)}
  catch(err){toast("Keine gültige Notvorrat-Sicherung")}
});
$("bImp").addEventListener("click",()=>$("fileImp").click());
$("fileImp").addEventListener("change",async e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  const rows=parseCsv((await f.text()).replace(/^\ufeff/,""));
  let n=0;
  for(const r of rows.slice(1)){
    const[name,qty,unit,cat,exp,loc,ean]=r;if(!name||!name.trim())continue;
    const m=/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec((exp||"").trim());
    S.items.push({id:newId(),name:name.trim(),qty:parseFloat(String(qty).replace(",","."))||1,unit:UNITS.includes(unit)?unit:"Stk",cat:CATS.includes(cat)?cat:"Sonstiges",
      exp:m?`${m[3]}-${pad(m[2])}-${pad(m[1])}`:"",loc:(loc||"").trim(),ean:cleanEan(ean),added:Date.now()});n++;
  }
  save();render();toast(n?`${n} Produkte importiert`:"Keine Produkte in der Datei gefunden");
});
function parseCsv(t){const out=[];let row=[],f="",q=false;const sep=t.split("\n")[0].includes(";")?";":",";
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===sep){row.push(f);f=""}else if(c==="\n"){row.push(f.replace(/\r$/,""));out.push(row);row=[];f=""}else f+=c}
  if(f||row.length){row.push(f.replace(/\r$/,""));out.push(row)}return out}

/* ================== Start ================== */
load();render();notifState();mirrorForWorker();
if("serviceWorker" in navigator&&location.protocol!=="file:"){navigator.serviceWorker.register("sw.js").then(()=>{checkNotify(false);registerPeriodic()}).catch(()=>{})}
navigator.storage?.persist?.().catch(()=>{});
document.addEventListener("visibilitychange",()=>{if(!document.hidden){render();checkNotify(false)}});
}
