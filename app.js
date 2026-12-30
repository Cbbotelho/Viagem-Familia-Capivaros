/* Viagem da Família — PWA para iPhone. Sem servidor próprio: dados ficam no aparelho. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");

// ---------- Armazenamento ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem("tv_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { localStorage.setItem("tv_" + k, JSON.stringify(v)); },
};
const db = (() => {
  let p;
  const open = () => p || (p = new Promise((res, rej) => {
    const r = indexedDB.open("viagem", 2);
    r.onupgradeneeded = () => { const d = r.result; ["photos", "files"].forEach(n => d.objectStoreNames.contains(n) || d.createObjectStore(n, { keyPath: "id" })); d.objectStoreNames.contains("kv") || d.createObjectStore("kv", { keyPath: "k" }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (s, m, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(s, m); const o = fn(t.objectStore(s)); t.oncomplete = () => res(o && o.result); t.onerror = () => rej(t.error); }); };
  return { all: s => tx(s, "readonly", o => o.getAll()), put: (s, v) => tx(s, "readwrite", o => o.put(v)), del: (s, id) => tx(s, "readwrite", o => o.delete(id)), get: (s, id) => tx(s, "readonly", o => o.get(id)) };
})();

// ---------- Estado ----------
const S = {
  lang: store.get("lang", "pt"),
  users: store.get("users", {}),          // { pai: {name,email,phone,salt,hash,cred} }
  me: sessionStorage.getItem("tv_me"),
  tab: "home", sub: null, listTab: "pre", onb: { step: 0 }, loginUser: null,
};
const settings = () => store.get("settings", { fx: window.TRIP ? TRIP.fx : 6.2, huf: 390, code: "", contacts: {} });
const setSettings = s => store.set("settings", s);
const meU = () => S.users[S.me];
const L = o => (o && typeof o === "object" ? (o[S.lang] ?? o.pt) : o);
const t = (k, vars) => { let s = (I18N[S.lang] && I18N[S.lang][k]) ?? I18N.pt[k] ?? k; if (vars) for (const v in vars) s = s.replace("{" + v + "}", vars[v]); return s; };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const fmtDate = (d, opt = { weekday: "short", day: "2-digit", month: "short" }) => new Date(d + (d.length === 10 ? "T12:00" : "")).toLocaleDateString(S.lang === "pt" ? "pt-BR" : "en-US", opt);
const fmtDT = d => new Date(d).toLocaleString(S.lang === "pt" ? "pt-BR" : "en-US", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const money = (v, cur = "EUR") => new Intl.NumberFormat(S.lang === "pt" ? "pt-BR" : "en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(v || 0);
const todayISO = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

function toast(msg) {
  const el = document.createElement("div"); el.className = "toast"; el.textContent = msg; document.body.appendChild(el);
  setTimeout(() => el.classList.add("show"), 10); setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 400); }, 2600);
}

// ---------- Segurança: senha (PBKDF2) + Face ID (WebAuthn) ----------
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function hashPw(pw, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: unb64(salt), iterations: 150000, hash: "SHA-256" }, key, 256));
}
async function setPw(u, pw) { u.salt = b64(crypto.getRandomValues(new Uint8Array(16))); u.hash = await hashPw(pw, u.salt); }
async function checkPw(u, pw) { return u && u.hash === await hashPw(pw, u.salt); }
const faceIdAvailable = async () => !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false));
async function registerFaceId(id) {
  const u = S.users[id];
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    rp: { name: "Viagem da Família", id: location.hostname },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: u.name + " (" + id + ")", displayName: u.name },
    pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred" },
    timeout: 60000, attestation: "none" } });
  u.cred = b64(cred.rawId); saveUsers();
}
async function faceIdLogin(id) {
  const u = S.users[id];
  await navigator.credentials.get({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname,
    allowCredentials: [{ type: "public-key", id: unb64(u.cred) }], userVerification: "required", timeout: 60000 } });
  return true;
}
const saveUsers = () => store.set("users", S.users);
function signIn(id) { S.me = id; sessionStorage.setItem("tv_me", id); store.set("lastUser", id); S.tab = "home"; S.sub = null; render(); publishProfile(); }
function lockApp() { S.me = null; sessionStorage.removeItem("tv_me"); S.loginUser = store.get("lastUser"); render(); }
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) hiddenAt = Date.now();
  else { if (S.me && hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) lockApp(); pollChat(); }
});

// ---------- Onboarding ----------
function renderOnboarding() {
  const o = S.onb;
  const langBtns = `<div class="seg">${["pt", "en"].map(l => `<button data-act="lang" data-v="${l}" class="${S.lang === l ? "on" : ""}">${l === "pt" ? "🇧🇷 Português" : "🇺🇸 English"}</button>`).join("")}</div>`;
  if (o.step === 0) return `<div class="onb"><div class="hero">🎄✈️🛳️</div><h1>${t("welcome")}</h1><p>${t("welcomeSub")}</p>${langBtns}<button class="btn big" data-act="onb-next">${t("start")}</button>
    ${Object.keys(S.users).length ? `<button class="link" data-act="to-login">${t("login")}</button>` : ""}</div>`;
  if (o.step === 1) return `<div class="onb"><h2>${t("whoAreYou")}</h2><div class="pgrid">${Object.entries(PROFILES).map(([k, p]) =>
    `<button class="pcard ${S.users[k] ? "taken" : ""}" data-act="onb-pick" data-v="${k}"><span class="pe">${p.emoji}</span><b>${L(p.role)}</b><small>${p.age} ${S.lang === "pt" ? "anos" : "y/o"}</small></button>`).join("")}</div>
    <button class="link" data-act="onb-back">${t("back")}</button></div>`;
  if (o.step === 2) { const p = PROFILES[o.pid];
    return `<form class="onb" data-form="onb-profile"><div class="hero">${p.emoji}</div><h2>${L(p.role)}</h2><p class="muted">${L(p.vibe)}</p>
    <label>${t("yourName")}<input name="name" required value="${esc(o.name || p.defName || "")}" autocomplete="name"></label>
    <label>${t("email")}<input name="email" type="email" value="${esc(o.email || "")}" autocomplete="email"></label>
    <label>${t("phone")}<input name="phone" inputmode="tel" value="${esc(o.phone || "")}"></label>
    <label>${t("createPw")}<input name="pw" type="password" required autocomplete="new-password"></label>
    <label>${t("confirmPw")}<input name="pw2" type="password" required autocomplete="new-password"></label>
    <button class="btn big">${t("next")}</button><button type="button" class="link" data-act="onb-back">${t("back")}</button></form>`; }
  if (o.step === 3) return `<div class="onb"><div class="hero">🙂‍↔️</div><h2>${t("faceIdOffer")}</h2><p>${t("faceIdSub")}</p>
    <button class="btn big" data-act="onb-faceid">${t("enableFaceId")}</button><button class="link" data-act="onb-finish">${t("notNow")}</button></div>`;
}

// ---------- Login ----------
function renderLogin() {
  const ids = Object.keys(S.users);
  const sel = S.loginUser && S.users[S.loginUser] ? S.loginUser : (ids.length === 1 ? ids[0] : null);
  if (!sel) return `<div class="onb"><div class="hero">🔐</div><h2>${t("chooseUser")}</h2><div class="pgrid">${ids.map(k =>
    `<button class="pcard" data-act="login-pick" data-v="${k}"><span class="pe">${PROFILES[k].emoji}</span><b>${esc(S.users[k].name)}</b></button>`).join("")}</div>
    <button class="link" data-act="add-profile">${t("addProfile")}</button></div>`;
  const u = S.users[sel];
  if (S.forgot === sel) return `<form class="onb" data-form="reset" data-id="${sel}"><div class="hero">🔑</div><h2>${t("forgotTitle")}</h2>
    <p class="muted">${t("forgotHelp")}</p>
    <input type="hidden" name="username" value="${esc(u.name)}" autocomplete="username">
    <label>${S.lang === "pt" ? "Senha da família" : "Family password"}<input name="fam" required autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="xxxx-xxxx-xxxx-xxxx-xxxx"></label>
    <label>${t("createPw")}<input name="pw" type="password" required autocomplete="new-password"></label>
    <label>${t("confirmPw")}<input name="pw2" type="password" required autocomplete="new-password"></label>
    <button class="btn big">${t("save")}</button>
    <button type="button" class="link" data-act="forgot" data-v="">${t("back")}</button></form>`;
  return `<form class="onb" data-form="login" data-id="${sel}"><div class="hero">${PROFILES[sel].emoji}</div><h2>${t("hello")}, ${esc(u.name)}!</h2>
    <input type="hidden" name="username" value="${esc(u.name)}" autocomplete="username">
    <label>${t("password")}<input name="pw" type="password" autocomplete="current-password" ${u.cred ? "" : "autofocus"}></label>
    <button class="btn big">${t("login")}</button>
    ${u.cred ? `<button type="button" class="btn ghost big" data-act="login-faceid" data-v="${sel}">🙂 ${t("useFaceId")}</button>` : ""}
    <button type="button" class="link" data-act="forgot" data-v="${sel}">🔑 ${t("forgotPw")}</button>
    ${ids.length > 1 ? `<button type="button" class="link" data-act="login-pick" data-v="">${t("chooseUser")}</button>` : ""}
    <button type="button" class="link" data-act="add-profile">${t("addProfile")}</button></form>`;
}

// ---------- Datas da viagem ----------
function tripStatus() {
  const td = todayISO(), first = DAYS[0].date, last = DAYS[DAYS.length - 1].date;
  const diff = Math.round((new Date(first + "T12:00") - new Date(td + "T12:00")) / 864e5);
  if (diff > 0) return { before: true, text: t("countdown", { n: diff }), next: DAYS[0] };
  if (diff === 0) return { text: t("countdownToday"), today: DAYS[0], next: DAYS[1] };
  const idx = DAYS.findIndex(d => d.date === td);
  if (idx >= 0) return { text: t("onTrip", { n: idx + 1, t: DAYS.length }), today: DAYS[idx], next: DAYS[idx + 1] };
  if (td > last) return { after: true, text: t("tripOver") };
  return { text: "", next: DAYS[0] };
}

// ---------- Clima ----------
const WMO = c => c == null ? "🌡️" : c === 0 ? "☀️" : c <= 2 ? "🌤️" : c === 3 ? "☁️" : c <= 48 ? "🌫️" : c <= 57 ? "🌦️" : c <= 67 ? "🌧️" : c <= 77 ? "🌨️" : c <= 82 ? "🌧️" : c <= 86 ? "❄️" : "⛈️";
let wx = store.get("wx", {});
async function loadWeather(force) {
  if (!force && wx._ts && Date.now() - wx._ts < 3 * 3600e3) return;
  const byPlace = {};
  DAYS.forEach(d => (byPlace[d.place] = byPlace[d.place] || []).push(d.date));
  const horizon = new Date(); horizon.setDate(horizon.getDate() + 15);
  const hz = horizon.toISOString().slice(0, 10), td = todayISO();
  const out = { _ts: Date.now() };
  await Promise.all(Object.entries(byPlace).map(async ([pk, dates]) => {
    const ds = dates.filter(d => d >= td && d <= hz); if (!ds.length) return;
    const p = PLACES[pk];
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum,windspeed_10m_max&timezone=auto&start_date=${ds[0]}&end_date=${ds[ds.length - 1]}`);
      const j = await r.json();
      j.daily.time.forEach((d, i) => { out[pk + d] = { code: j.daily.weathercode[i], max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], pp: j.daily.precipitation_probability_max[i], snow: j.daily.snowfall_sum[i], wind: j.daily.windspeed_10m_max[i] }; });
    } catch (e) { /* offline: usa média */ }
  }));
  wx = { ...wx, ...out }; store.set("wx", wx);
  if (S.me) render();
}
function dayWeather(d) {
  const f = wx[d.place + d.date];
  if (f) return { ...f, src: "forecast" };
  const c = PLACES[d.place].clim; return { min: c[0], max: c[1], pp: null, code: null, src: "climate" };
}
function outfit(d, w, pid) {
  const pt = S.lang === "pt", a = [];
  const avg = (w.min + w.max) / 2;
  if (d.place === "bra") a.push(pt ? "Roupa leve para o embarque no Brasil, mas leve o casaco na mão: você chega no inverno europeu!" : "Light clothes to board in Brazil, but keep your coat handy: you land in European winter!");
  else if (avg <= 2) a.push(pt ? "Frio de verdade: segunda pele + suéter + casaco pesado, gorro, cachecol e luvas." : "Real cold: base layer + sweater + heavy coat, beanie, scarf and gloves.");
  else if (avg <= 8) a.push(pt ? "Frio: suéter + casaco de inverno; cachecol e luvas na bolsa." : "Cold: sweater + winter coat; scarf and gloves in your bag.");
  else a.push(pt ? "Fresco: camadas leves + jaqueta." : "Cool: light layers + jacket.");
  if (w.snow > 0) a.push(pt ? "Pode nevar ❄️: bota impermeável e antiderrapante." : "Snow possible ❄️: waterproof, non-slip boots.");
  else if (w.pp > 40) a.push(pt ? "Chance de chuva: guarda-chuva compacto ☔." : "Chance of rain: pack a compact umbrella ☔.");
  if (d.type === "cruise") a.push(pt ? "No deck venta muito: casaco corta-vento. A bordo é quentinho, vá de camadas." : "It's windy on deck: windproof coat. Warm inside, so layer up.");
  if (d.type === "tour") a.push(pt ? "Muita caminhada: tênis/bota confortável." : "Lots of walking: comfy sneakers/boots.");
  if (d.type === "flight" && d.place !== "bra") a.push(pt ? "Dia de voo: roupa confortável e casaco fácil de tirar." : "Flight day: comfy clothes and an easy-off coat.");
  if (d.type === "party") a.push(pt ? "Réveillon: traje elegante para o jantar e casaco quente para os fogos no deck 🎆." : "NYE: elegant outfit for dinner and a warm coat for fireworks on deck 🎆.");
  const per = {
    pai: d.type === "party" ? (pt ? "Você: blazer escuro + camisa clara. Clássico como um carro antigo 😎" : "You: dark blazer + light shirt. Classic like a vintage car 😎") : (pt ? "Você: jaqueta de couro ou casaco de lã por cima, estilo e conforto." : "You: leather jacket or wool coat on top, style and comfort."),
    mae: d.type === "party" ? (pt ? "Você: vestido elegante, meia-calça térmica e casaco de lã longo ✨" : "You: elegant dress, thermal tights and a long wool coat ✨") : (pt ? "Você: casaco de lã elegante + bota de cano alto. Chique e quentinha." : "You: elegant wool coat + tall boots. Chic and warm."),
    filha: pt ? "Você: casaco de cor marcante (vermelho/camel) bomba nas fotos com fundo de neve 📸" : "You: a bold coat (red/camel) pops in snowy photos 📸",
    filho: pt ? "Você: casaco bem fechado, luvas e gorro. Se tiver piscina, leve a sunga! 🏊" : "You: zip that coat, gloves and beanie. Pool day? Bring trunks! 🏊",
  };
  a.push(per[pid]);
  return a;
}
const wxBadge = d => { const w = dayWeather(d); return `<span class="wx">${WMO(w.code)} ${Math.round(w.min)}° / ${Math.round(w.max)}°</span>`; };

// ---------- Ações / alarmes ----------
const actionsState = () => store.get("actions", {});
function alarms() {
  let a = store.get("alarms", null);
  if (a && store.get("alarmsV") !== TRIP.version) { const mine = a.filter(x => String(x.id).startsWith("u")); a = null; store.set("alarmsKeep", mine); }
  if (!a) {
    a = ACTIONS.map(x => ({ id: x.id, title: L(x), when: x.due, before: 60, fired: false }));
    const pt = S.lang === "pt";
    a.push({ id: "f1", title: pt ? "Sair para Confins (TP 104 às 18h15)" : "Leave for Confins (TP 104 at 6:15 pm)", when: "2026-12-25T14:30", before: 30 });
    a.push({ id: "f1b", title: pt ? "Embarque TP 1272 Lisboa → Viena" : "Boarding TP 1272 Lisbon → Vienna", when: "2026-12-26T13:30", before: 30 });
    a.push({ id: "f1c", title: pt ? "Tour: estar na Operngasse 8 às 09h20" : "Tour: be at Operngasse 8 by 9:20 am", when: "2026-12-27T09:20", before: 45 });
    a.push({ id: "f2", title: pt ? "Check-out do Anantara (até 12h). Embarque no VIVA ENJOY a partir das 15h" : "Anantara check-out (by noon). VIVA ENJOY boarding from 3 pm", when: "2026-12-28T11:30", before: 60 });
    a.push({ id: "f2b", title: pt ? "Desembarque do navio até 09h30 e táxi ao aeroporto" : "Disembark by 9:30 am and taxi to the airport", when: "2027-01-04T09:00", before: 60 });
    a.push({ id: "f3", title: pt ? "Contagem regressiva do Réveillon 🎆" : "New Year countdown 🎆", when: "2026-12-31T23:45", before: 15 });
    a.push({ id: "f4", title: pt ? "Voo TP 8723 Viena → Frankfurt (15h05)" : "Flight TP 8723 Vienna → Frankfurt (3:05 pm)", when: "2027-01-04T15:05", before: 180 });
    a.push({ id: "f4b", title: pt ? "Voo TP 6704 Frankfurt → Lisboa (20h40)" : "Flight TP 6704 Frankfurt → Lisbon (8:40 pm)", when: "2027-01-04T20:40", before: 90 });
    a.push({ id: "f5", title: pt ? "Voo TP 103 Lisboa → Confins (09h55)" : "Flight TP 103 Lisbon → Confins (9:55 am)", when: "2027-01-05T09:55", before: 180 });
    a.push(...store.get("alarmsKeep", []));
    store.set("alarms", a); store.set("alarmsV", TRIP.version);
  }
  const seen = store.get("wakeSeen", []); let add = false;
  if (a.some(x => x.id === "w3" || x.id === "w6")) { a = a.filter(x => x.id !== "w3" && x.id !== "w6"); add = true; }
  WAKE.forEach(w => { if (!seen.includes(w.id)) { seen.push(w.id); add = true; if (!a.some(x => x.id === w.id)) a.push({ id: w.id, title: wakeTitle(w), when: w.when, before: 0, wake: true }); } });
  if (add) { store.set("wakeSeen", seen); store.set("alarms", a); }
  return a.sort((x, y) => x.when.localeCompare(y.when));
}
// Despertador: 30 min antes do café da manhã (que termina no início do 1º passeio do dia)
const WAKE = [
  { id: "w1", when: "2026-12-29T07:40", cafe: "08h10", pt: "Dürnstein", en: "Dürnstein" },
  { id: "w2", when: "2026-12-30T08:10", cafe: "08h40", pt: "Linz", en: "Linz" },
  { id: "w3b", when: "2026-12-31T08:00", cafe: "08h30", pt: "Bratislava", en: "Bratislava" },
  { id: "w4", when: "2027-01-01T08:30", cafe: "09h00", pt: "manhã livre", en: "free morning" },
  { id: "w5", when: "2027-01-02T07:40", cafe: "08h10", pt: "termas de Budapeste", en: "Budapest baths" },
  { id: "w6b", when: "2027-01-03T07:00", cafe: "07h30", pt: "Győr", en: "Győr" },
  { id: "w7", when: "2027-01-04T08:10", cafe: "08h40", pt: "desembarque", en: "disembarkation" },
];
const wakeTitle = w => S.lang === "pt" ? `⏰ Acordar! Café às ${w.cafe} (${w.pt})` : `⏰ Wake up! Breakfast at ${w.cafe} (${w.en})`;
function icsFor(list) {
  const pad = n => String(n).padStart(2, "0");
  const dt = s => { const d = new Date(s); return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z"; };
  const clean = s => String(s).replace(/[\\;,]/g, m => "\\" + m).replace(/\n/g, "\\n");
  const ev = list.map(a => ["BEGIN:VEVENT", "UID:" + a.id + "@viagem-familia", "DTSTAMP:" + dt(new Date().toISOString()), "DTSTART:" + dt(a.when), "DTEND:" + dt(new Date(new Date(a.when).getTime() + 30 * 60e3).toISOString()),
    "SUMMARY:" + clean("✈️ " + a.title), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + clean(a.title), "TRIGGER:-PT" + (a.before || 0) + "M", "END:VALARM", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + clean(a.title), "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"].join("\r\n"));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ViagemFamilia//PT", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n");
}
async function shareOrDownload(blob, name, text) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function checkAlarms() {
  if (!S.me) return;
  const now = Date.now(); let changed = false; const list = alarms();
  list.forEach(a => {
    const at = new Date(a.when).getTime() - (a.before || 0) * 60e3;
    if (!a.fired && now >= at && now - at < 12 * 3600e3) {
      a.fired = true; changed = true;
      toast("⏰ " + a.title);
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      if (window.Notification && Notification.permission === "granted") navigator.serviceWorker?.ready.then(r => r.showNotification("⏰ " + t("appName"), { body: a.title, icon: "icons/icon-192.png" }));
    }
  });
  if (changed) store.set("alarms", list);
}
setInterval(checkAlarms, 30000);

// ---------- Chat (MQTT broker.emqx.io, mensagens criptografadas com a senha da família) ----------
const BROKER = localStorage.getItem("tv_broker") || "wss://broker.emqx.io:8084/mqtt";
const topic = () => { const c = settings().code; return c ? "vfam/" + c : null; };
let msgs = store.get("msgs", []), mq = null, ckey = null;
async function chatKey() {
  if (ckey) return ckey; const pass = await kv.get("pass"); if (!pass) return null;
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  ckey = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: new TextEncoder().encode("chat-" + settings().code), iterations: 100000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  return ckey;
}
async function seal(obj) { const k = await chatKey(), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(obj)))); const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return b64(out); }
async function unseal(str) { const k = await chatKey(), buf = unb64(str); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, k, buf.slice(12)))); }
function connectChat() {
  const tp = topic(); if (!tp || !window.mqtt || !window.TRIP) return;
  if (mq) { if (!mq.connected) mq.reconnect(); return; }
  mq = mqtt.connect(BROKER, { clientId: "vf_" + uid(), clean: true, reconnectPeriod: 4000, connectTimeout: 10000, keepalive: 30 });
  const setState = (st, err) => { chatState = st; chatErr = err || ""; if (S.me && S.tab === "chat" && !S.sub) { const el = $("#chatstate"); if (el) el.innerHTML = chatStateHtml(); } };
  mq.on("connect", () => { setState("on"); mq.subscribe(tp + "/#", { qos: 0 }, () => { const last = msgs.filter(m => !m.pending).reduce((a, m) => Math.max(a, m.ts || 0), 0); publish("s/" + uid(), { k: "sync", f: S.me, since: last }); publishProfile(); resendPending(); }); });
  mq.on("reconnect", () => setState("connecting")); mq.on("offline", () => setState("off")); mq.on("close", () => setState("off"));
  mq.on("error", e => setState("err", e && e.message));
  mq.on("message", async (t, payload) => {
    const str = payload.toString(); if (!str) return;
    let m; try { m = await unseal(str); } catch { return; }
    if (m.k === "sync") { if (m.f === S.me) return; const mine = msgs.filter(x => !x.pending && x.ts > (m.since || 0)).slice(-150); for (const x of mine) await publish("m/" + x.cid, { k: "msg", cid: x.cid, f: x.f, n: x.n, to: x.to, t: x.t, ts: x.ts }); return; }
    if (m.k === "prof") { const st = settings(); st.contacts[m.f] = { name: m.n, email: m.e, phone: m.p }; setSettings(st); return; }
    if (m.k === "msg") {
      const ex = msgs.find(x => x.cid === m.cid);
      if (ex) { if (ex.pending) { delete ex.pending; store.set("msgs", msgs); if (S.me && S.tab === "chat" && !S.sub) render(); } return; }
      msgs.push({ id: m.cid, cid: m.cid, f: m.f, n: m.n, to: m.to || "all", t: m.t, ts: m.ts }); msgs.sort((a, b) => a.ts - b.ts); store.set("msgs", msgs);
      if (m.f !== S.me && (m.to === "all" || m.to === S.me)) { if (S.tab === "chat" && !S.sub) store.set("unread", 0); else store.set("unread", store.get("unread", 0) + 1); if (S.me) render(); }
    }
  });
}
let chatState = "connecting", chatErr = "";
function chatStateHtml() { const pt = S.lang === "pt"; return chatState === "on" ? `🟢 ${pt ? "Conectado" : "Connected"}` : chatState === "err" ? `🔴 ${pt ? "Erro de conexão" : "Connection error"}: ${esc(chatErr)}` : `🟡 ${pt ? "Conectando…" : "Connecting…"}`; }
async function publish(sub, obj, retain = false) {
  connectChat(); if (!mq) return false;
  const payload = await seal(obj);
  if (!mq.connected) return false;
  return new Promise(res => { const tm = setTimeout(() => res(false), 10000); mq.publish(topic() + "/" + sub, payload, { qos: 0, retain }, err => { clearTimeout(tm); res(!err); }); });
}
function publishProfile() { const u = meU(); if (!u || !topic()) return; publish("p/" + S.me, { k: "prof", f: S.me, n: u.name, e: u.email || "", p: u.phone || "" }); }
let resending = false;
async function resendPending() { if (resending) return; resending = true; try { await resendPending2(); } finally { resending = false; } }
async function resendPending2() { for (const m of msgs.filter(x => x.pending && x.f === S.me)) { if (await publish("m/" + m.cid, { k: "msg", cid: m.cid, f: m.f, n: m.n, to: m.to, t: m.t, ts: m.ts })) { delete m.pending; store.set("msgs", msgs); } } }
function pollChat() { connectChat(); if (mq && mq.connected) resendPending(); }
setInterval(pollChat, 15000);

// ---------- Render principal ----------
function render() {
  document.documentElement.lang = S.lang === "pt" ? "pt-BR" : "en";
  if (!window.TRIP) { app.innerHTML = renderUnlock(); return; }
  if (!Object.keys(S.users).length || S.onb.active) { app.innerHTML = renderOnboarding(); return; }
  if (!S.me || !meU()) { app.innerHTML = renderLogin(); return; }
  const unread = store.get("unread", 0);
  const tabs = [["home", "🏠", t("tabHome")], ["trip", "🗺️", t("tabTrip")], ["lists", "✅", t("tabLists")], ["chat", "💬", t("tabChat")], ["more", "☰", t("tabMore")]];
  const views = { home: vHome, trip: vTrip, lists: vLists, chat: vChat, more: vMore };
  const subViews = { ai: vAI, costs: vCosts, email: vEmail, photos: vPhotos, files: vFiles, alarms: vAlarms, music: vMusic, apps: vApps, social: vSocial, settings: vSettings, weather: vWeather, emergency: vEmergency, converter: vConverter };
  const body = S.sub ? subViews[S.sub]() : views[S.tab]();
  app.innerHTML = `<main class="view">${body}</main><nav class="tabbar">${tabs.map(([k, i, n]) =>
    `<button data-act="tab" data-v="${k}" class="${S.tab === k && !S.sub ? "on" : ""}"><span>${i}${k === "chat" && unread ? `<i class="badge">${unread}</i>` : ""}</span>${n}</button>`).join("")}</nav>`;
  if (S.sub === "photos") fillPhotos(); if (S.sub === "files") fillFiles();
  if (S.tab === "chat" && !S.sub) { const box = $(".msgs"); if (box) box.scrollTop = box.scrollHeight; }
}
const header = (title, back = true) => `<header class="top">${back ? `<button class="iconbtn" data-act="back">‹</button>` : ""}<h1>${title}</h1></header>`;

// ---------- Início ----------
function vHome() {
  const u = meU(), p = PROFILES[S.me], h = new Date().getHours();
  const greet = h < 12 ? t("goodMorning") : h < 18 ? t("goodAfternoon") : t("goodEvening");
  const st = tripStatus();
  const focus = st.today || st.next;
  const all = allTips(), dayT = focus ? all.filter(x => x.day === focus.date) : [];
  const shown = dayT.length ? dayT.slice(0, 3) : (all.length ? [all[new Date().getDate() % all.length]] : []);
  const as = actionsState();
  const next = ACTIONS.filter(a => !as[a.id]).slice(0, 3);
  const quick = [["ai", "🤖", "IA"], ["costs", "💶", t("costs")], ["photos", "📷", t("photos")], ["files", "📁", t("files")], ["alarms", "⏰", t("alarms")], ["music", "🎵", t("music")], ["social", "📣", t("social")], ["email", "✉️", "E-mail"], ["apps", "🧳", t("apps")]];
  return `<section class="hello"><div><small>${greet},</small><h1>${esc(u.name)} ${p.emoji}</h1><p>${L(p.vibe)}</p></div></section>
  <div class="card accent"><b>${st.text}</b>${st.before ? `<div class="bar"><i style="width:${Math.max(5, 100 - (Math.round((new Date(DAYS[0].date) - new Date()) / 864e5) / 30) * 100)}%"></i></div>` : ""}</div>
  ${focus ? `<div class="card day" data-act="go-day" data-v="${focus.date}"><div class="row"><span class="dico">${focus.icon}</span><div><small>${st.today ? t("today") : t("nextDay")} · ${fmtDate(focus.date)}</small><h3>${L(focus.title)}</h3></div>${wxBadge(focus)}</div>
    <p class="wear">👕 ${outfit(focus, dayWeather(focus), S.me)[0]}</p></div>` : ""}
  ${shown.length ? `<div class="card tip"><small>💡 ${t("tipForYou")}</small>${shown.map(x => `<p>${x.icon || "✨"} ${L(x)}</p>`).join("")}</div>` : ""}
  <div class="card"><div class="row between"><h3>🔔 ${t("nextActions")}</h3><button class="link" data-act="go-actions">${t("seeAll")}</button></div>
    ${next.length ? next.map(a => actionRow(a, as)).join("") : `<p class="muted">${t("noActions")}</p>`}</div>
  <h3 class="sect">${t("shortcuts")}</h3><div class="grid4">${quick.map(([k, i, n]) => `<button class="tile" data-act="sub" data-v="${k}"><span>${i}</span>${n}</button>`).join("")}</div>`;
}
function actionRow(a, as) {
  const due = new Date(a.due), late = !as[a.id] && due < new Date();
  return `<label class="check ${as[a.id] ? "ok" : ""}"><input type="checkbox" data-act="action-toggle" data-v="${a.id}" ${as[a.id] ? "checked" : ""}><span>${L(a)}<small class="${late ? "late" : ""}">${late ? "⚠️ " + t("overdue") + " · " : t("dueIn") + " "}${fmtDT(a.due)}</small></span></label>`;
}

// ---------- Interesses e dicas ----------
const myInterests = () => (meU() && meU().interests) || (window.DEFAULT_INTERESTS || {})[S.me] || [];
function allTips() {
  const own = (TIPS[S.me] || []).map(x => ({ ...x, icon: "⭐" })), seen = new Set(own.map(x => x.pt));
  const extra = [];
  myInterests().forEach(k => ((window.INTERESTS || {})[k]?.tips || []).forEach(x => { if (!seen.has(x.pt)) { seen.add(x.pt); extra.push({ ...x, icon: INTERESTS[k].icon }); } }));
  return own.concat(extra);
}

// ---------- Roteiro ----------
// ---------- Mapa do cruzeiro (SVG offline) ----------
const DANUBE = [[14.0,48.33],[14.29,48.31],[14.42,48.26],[14.52,48.23],[14.68,48.21],[14.85,48.23],[15.0,48.18],[15.08,48.17],[15.2,48.21],[15.33,48.23],[15.4,48.3],[15.42,48.37],[15.52,48.4],[15.6,48.4],[15.8,48.37],[16.05,48.33],[16.25,48.32],[16.33,48.29],[16.38,48.25],[16.41,48.235],[16.48,48.19],[16.55,48.15],[16.75,48.14],[16.94,48.145],[17.11,48.14],[17.25,48.07],[17.4,47.95],[17.53,47.87],[17.75,47.78],[17.95,47.76],[18.12,47.755],[18.35,47.77],[18.55,47.79],[18.74,47.8],[18.85,47.82],[18.97,47.8],[19.05,47.77],[19.13,47.75],[19.1,47.66],[19.07,47.58],[19.05,47.5],[19.03,47.42],[19.0,47.35]];
function cruiseMap() {
  const stops = window.CRUISE_STOPS; if (!stops) return "";
  const pt = S.lang === "pt", k = 160.6, c = Math.cos(48 * Math.PI / 180);
  const X = lon => ((lon - 14.0) * c * k).toFixed(1), Y = lat => ((48.6 - lat) * k).toFixed(1);
  const today = new Date().toISOString().slice(0, 10);
  const cur = stops.find(s => today >= s.from && today <= s.to) || (today === "2027-01-04" ? stops[0] : null);
  const river = `<polyline points="${DANUBE.map(([a, b]) => X(a) + "," + Y(b)).join(" ")}" fill="none" stroke="#8ec5ea" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="${DANUBE.slice(1, 41).map(([a, b]) => X(a) + "," + Y(b)).join(" ")}" fill="none" stroke="#0f4c81" stroke-width="2.5" stroke-dasharray="7 5" stroke-linecap="round"/>`;
  const lands = [[pt ? "ÁUSTRIA" : "AUSTRIA", 15.0, 47.95], [pt ? "ESLOVÁQUIA" : "SLOVAKIA", 17.9, 48.4], [pt ? "HUNGRIA" : "HUNGARY", 16.8, 47.5]]
    .map(([n, a, b]) => `<text x="${X(a)}" y="${Y(b)}" font-size="13" fill="#9aa3b2" letter-spacing="2">${n}</text>`).join("");
  const pins = stops.map(s => { const on = cur === s, x = X(s.lon), y = Y(s.lat);
    return `<g>${on ? `<circle cx="${x}" cy="${y}" r="22" fill="#d6453d" opacity=".25"/>` : ""}<circle cx="${x}" cy="${y}" r="13" fill="${on ? "#d6453d" : "#0f4c81"}" stroke="#fff" stroke-width="2"/>
      <text x="${x}" y="${+y + 4.5}" font-size="${s.n.length > 1 ? 10 : 14}" font-weight="700" fill="#fff" text-anchor="middle">${s.n}</text>
      <text x="${+x + (s.dx || 0)}" y="${+y + s.dy}" font-size="17" font-weight="700" fill="#1d2433" stroke="#eef5fb" stroke-width="4" paint-order="stroke" text-anchor="${s.anchor || "middle"}">${s.name}</text></g>`; }).join("");
  const order = pt ? "Viena → Dürnstein → Melk → Linz → Bratislava → Budapeste → Komárom → Viena" : "Vienna → Dürnstein → Melk → Linz → Bratislava → Budapest → Komárom → Vienna";
  const gm = "https://www.google.com/maps/dir/" + ["Handelskai 265, Wien", "Dürnstein", "Melk", "Linz", "Bratislava", "Budapest", "Komárom", "Handelskai 265, Wien"].map(encodeURIComponent).join("/");
  return `<details class="card" open><summary><b>🗺️ ${pt ? "Rota do navio no Danúbio" : "Ship route on the Danube"}</b></summary>
    <svg viewBox="-30 0 620 215" style="width:100%;height:auto;margin-top:8px;background:#eef5fb;border-radius:12px">${lands}${river}${pins}</svg>
    <p class="small muted">${order}${cur ? ` · <b style="color:var(--acc)">📍 ${pt ? "Hoje" : "Today"}: ${cur.name}</b>` : ""}</p>
    <div class="small" style="margin:6px 0">${stops.map(s => `<p style="margin:4px 0"><b>${s.n}. ${s.name}</b>: ${L(s)}</p>`).join("")}</div>
    <a class="btn ghost" href="${gm}" target="_blank" rel="noopener">📍 ${pt ? "Ver as paradas no Google Maps" : "See the stops on Google Maps"}</a></details>`;
}

function vTrip() {
  const td = todayISO(), costs = costList();
  return header("🗺️ " + L(TRIP.name), false) + `<p class="muted small">${L(CRUISE_NOTE)}</p>` + cruiseMap() + DAYS.map((d, i) => {
    const w = dayWeather(d), dtips = allTips().filter(x => x.day === d.date);
    const dc = costs.filter(c => c.day === d.date).reduce((s, c) => s + (+c.eur || 0), 0);
    return `<details class="card dayc ${d.date === td ? "today" : ""}" id="d-${d.date}" ${S.openDay === d.date ? "open" : ""}><summary><span class="dico">${d.icon}</span><div><small>${t("dayN")} ${i + 1} · ${fmtDate(d.date)} · ${PLACES[d.place].name}</small><h3>${L(d.title)}</h3></div>${wxBadge(d)}</summary>
      <ul>${d.items.map(x => `<li>${L(x)}</li>`).join("")}</ul>
      <div class="sub"><b>🌦️ ${t("weather")}</b> <span class="muted small">(${w.src === "forecast" ? t("forecast") : t("climate")})</span><br>${WMO(w.code)} ${Math.round(w.min)}°C – ${Math.round(w.max)}°C${w.pp != null ? ` · ${t("rain")} ${w.pp}%` : ""}${w.snow ? ` · ${t("snow")} ${w.snow}cm` : ""}</div>
      <div class="sub"><b>👕 ${t("whatToWear")}</b><ul>${outfit(d, w, S.me).map(x => `<li>${x}</li>`).join("")}</ul></div>
      ${dtips.length ? `<div class="sub tipbox"><b>💡 ${t("tipForYou")}</b>${dtips.map(x => `<div>${x.icon || "✨"} ${L(x)}</div>`).join("")}</div>` : ""}
      <div class="sub row between"><span>💶 ${t("dayTotal")}: <b>${money(dc)}</b> · ${money(dc * settings().fx, "BRL")}</span><button class="link" data-act="sub" data-v="costs">${t("costs")} ›</button></div>
    </details>`;
  }).join("");
}

// ---------- Listas ----------
function vLists() {
  const seg = `<div class="seg">${[["pre", t("precheck")], ["pack", t("packing")], ["act", t("actions")]].map(([k, n]) => `<button data-act="list-tab" data-v="${k}" class="${S.listTab === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
  let body = "";
  if (S.listTab === "pre") {
    const st = store.get("pre", {}), custom = store.get("preCustom", []);
    const all = [...PRECHECK.map(x => ({ id: x.id, text: L(x) })), ...custom];
    const d = all.filter(x => st[x.id]).length;
    body = progressBar(d, all.length) + all.map(x => checkRow("pre", x, st[x.id], custom.includes(x))).join("") + addRow("pre");
  } else if (S.listTab === "pack") {
    const key = "pack_" + S.me, st = store.get(key, {}), custom = store.get(key + "_c", []);
    const all = [...(PACK_EXTRA[S.me] || []).map((x, i) => ({ id: "e" + i, text: "⭐ " + L(x) })), ...PACK_BASE.map((x, i) => ({ id: "b" + i, text: L(x) })), ...custom];
    const d = all.filter(x => st[x.id]).length;
    body = `<p class="muted small">${S.lang === "pt" ? "⭐ = sugestões especiais para o seu perfil" : "⭐ = special picks for your profile"}</p>` + progressBar(d, all.length) + all.map(x => checkRow("pack", x, st[x.id], custom.includes(x))).join("") + addRow("pack");
  } else {
    const as = actionsState();
    body = `<p class="muted small">${S.lang === "pt" ? "Cada etapa tem o que precisa ser feito. Os alarmes ficam em Mais → Alarmes." : "Each step lists what needs doing. Alarms live in More → Alarms."}</p>` + ACTIONS.map(a => actionRow(a, as)).join("") +
      `<button class="btn ghost" data-act="sub" data-v="alarms">⏰ ${t("alarms")}</button>`;
  }
  return header("✅ " + t("tabLists"), false) + seg + `<div class="card">${body}</div>`;
}
const progressBar = (d, tt) => `<div class="prog"><span>${t("progress", { d, t: tt })}</span><div class="bar"><i style="width:${tt ? d / tt * 100 : 0}%"></i></div></div>`;
const checkRow = (list, x, on, custom) => `<label class="check ${on ? "ok" : ""}"><input type="checkbox" data-act="check" data-list="${list}" data-v="${x.id}" ${on ? "checked" : ""}><span>${esc(x.text)}</span>${custom ? `<button class="x" data-act="del-custom" data-list="${list}" data-v="${x.id}">✕</button>` : ""}</label>`;
const addRow = list => `<form class="addrow" data-form="add-custom" data-list="${list}"><input name="text" placeholder="${t("addItem")}" required><button class="btn sm">+</button></form>`;
const listKey = list => list === "pre" ? "pre" : "pack_" + S.me;

// ---------- Chat ----------
function vChat() {
  store.set("unread", 0);
  const st = settings(), others = Object.keys(PROFILES).filter(k => k !== S.me);
  const name = k => (S.users[k] && S.users[k].name) || (st.contacts[k] && st.contacts[k].name) || L(PROFILES[k].role);
  const S2 = S.chatTo || "all";
  const visible = msgs.filter(m => m.to === "all" || m.to === S.me || m.f === S.me);
  return header("💬 " + t("chat"), false) + `<p class="small muted" id="chatstate">${chatStateHtml()}</p>` +
    `<div class="msgs">${visible.length ? visible.map(m => `<div class="msg ${m.f === S.me ? "me" : ""}"><small>${PROFILES[m.f]?.emoji || "🙂"} ${esc(m.n)}${m.to !== "all" ? " → " + esc(name(m.to)) : ""} · ${fmtDT(m.ts)}${m.pending ? " · ⏳" : m.f === S.me ? " · ✓" : ""}</small><p>${esc(m.t)}</p></div>`).join("") : `<p class="muted center">${t("chatEmpty")}</p>`}</div>
    <form class="composer" data-form="chat"><select name="to"><option value="all">👨‍👩‍👧‍👦 ${t("toAll")}</option>${others.map(k => `<option value="${k}" ${S2 === k ? "selected" : ""}>${PROFILES[k].emoji} ${esc(name(k))}</option>`).join("")}</select>
    <div class="row"><input name="text" placeholder="${t("typeMsg")}" autocomplete="off" required><button class="btn sm">➤</button></div>
    <button type="button" class="link small" data-act="chat-whats">🟢 ${t("alsoWhats")}</button></form>`;
}

// ---------- Mais ----------
function vMore() {
  const items = [["ai", "🤖", S.lang === "pt" ? "Assistentes IA" : "AI assistants"], ["costs", "💶", t("costs")], ["alarms", "⏰", t("alarms")], ["weather", "🌦️", t("weather")], ["photos", "📷", t("photos")], ["files", "📁", t("files")], ["email", "✉️", "E-mail"],
    ["music", "🎵", t("music")], ["apps", "🧳", t("apps")], ["social", "📣", t("social")], ["converter", "💱", t("converter")], ["emergency", "🆘", t("emergency")], ["settings", "⚙️", t("settings")]];
  return header("☰ " + t("more"), false) + `<div class="grid3">${items.map(([k, i, n]) => `<button class="tile" data-act="sub" data-v="${k}"><span>${i}</span>${n}</button>`).join("")}</div>
  <div class="card small muted">📲 ${t("install")}: ${t("installTip")}</div>`;
}

// ---------- Custos ----------
function costList() {
  let c = store.get("costs", null);
  if (!c || store.get("costsV") !== TRIP.version) { const mine = (c || []).filter(x => x.mine); c = COSTS.map(x => ({ id: uid(), day: x.day, cat: x.cat, desc: L(x), eur: x.eur, real: x.real ?? "" })).concat(mine); store.set("costs", c); store.set("costsV", TRIP.version); }
  return c;
}
function vCosts() {
  const c = costList(), fx = settings().fx;
  const tot = c.reduce((s, x) => s + (+x.eur || 0), 0), real = c.reduce((s, x) => s + (+x.real || 0), 0);
  return header("💶 " + t("costs")) + `<div class="card accent"><small>${t("total")} (${t("costEstimated")})</small><h2>${money(tot)} · ${money(tot * fx, "BRL")}</h2>
    <small>${money(tot / 4)} ${t("perPerson")} · ${t("costActual")}: ${money(real)} (${tot ? Math.round(real / tot * 100) : 0}%) · €1 = R$ ${fx.toFixed(2)}</small></div>` +
    DAYS.map(d => {
      const items = c.filter(x => x.day === d.date); const s = items.reduce((a, x) => a + (+x.eur || 0), 0), r = items.reduce((a, x) => a + (+x.real || 0), 0);
      return `<div class="card"><div class="row between"><b>${d.icon} ${fmtDate(d.date)} · ${L(d.title)}</b></div>
      ${items.map(x => `<div class="costrow"><span>${x.cat}</span><input class="cdesc" data-cost="${x.id}" data-f="desc" value="${esc(x.desc)}"><input class="cval" inputmode="decimal" data-cost="${x.id}" data-f="eur" value="${x.eur}" title="${t("costEstimated")}"><input class="cval real" inputmode="decimal" data-cost="${x.id}" data-f="real" value="${x.real}" placeholder="${t("costActual")}"><button class="x" data-act="cost-del" data-v="${x.id}">✕</button></div>`).join("")}
      <div class="row between small"><button class="link" data-act="cost-add" data-v="${d.date}">+ ${t("newCost")}</button><span>${t("dayTotal")}: <b>${money(s)}</b> · ${money(s * fx, "BRL")}${r ? ` · ${t("costActual")} ${money(r)}` : ""}</span></div></div>`;
    }).join("") + `<p class="muted small center">${S.lang === "pt" ? "Valores estimados para 4 pessoas. Toque em qualquer valor para ajustar. A coluna da direita é para o gasto real." : "Estimates for 4 people. Tap any value to adjust. The right column is for actual spend."}</p>`;
}

// ---------- Clima ----------
function vWeather() {
  return header("🌦️ " + t("weather")) + `<button class="btn ghost sm" data-act="wx-refresh">🔄</button>` + DAYS.map(d => {
    const w = dayWeather(d);
    return `<div class="card"><div class="row between"><b>${d.icon} ${fmtDate(d.date)} · ${PLACES[d.place].name}</b>${wxBadge(d)}</div><small class="muted">${w.src === "forecast" ? t("forecast") : t("climate")}${w.pp != null ? ` · ${t("rain")} ${w.pp}%` : ""}${w.wind ? ` · 💨 ${Math.round(w.wind)} km/h` : ""}</small>
    <ul class="small">${outfit(d, w, S.me).map(x => `<li>${x}</li>`).join("")}</ul></div>`;
  }).join("");
}

// ---------- E-mail ----------
function vEmail() {
  const st = settings(), contacts = Object.keys(PROFILES).map(k => ({ k, name: (S.users[k] && S.users[k].name) || st.contacts[k]?.name, email: (S.users[k] && S.users[k].email) || st.contacts[k]?.email })).filter(x => x.email && x.k !== S.me);
  const pt = S.lang === "pt";
  const tpl = [
    [pt ? "📋 Roteiro da viagem" : "📋 Trip itinerary", pt ? "Roteiro da nossa viagem" : "Our trip itinerary", DAYS.map(d => `${fmtDate(d.date)} – ${L(d.title)}`).join("\n")],
    [pt ? "🏨 Pedido ao hotel" : "🏨 Hotel request", pt ? "Reserva – família Botelho" : "Booking – Botelho family", pt ? "Olá,\n\nGostaríamos de confirmar nossa reserva e solicitar...\n\nObrigado!" : "Hello,\n\nWe'd like to confirm our booking and request...\n\nThank you!"],
    [pt ? "🍽️ Reserva de jantar" : "🍽️ Dinner booking", pt ? "Table reservation for 4" : "Table reservation for 4", "Hello,\n\nWe would like to book a table for 4 people on __/__ at __:__.\n\nThank you,\n" + meU().name],
  ];
  return header("✉️ " + t("emailTitle")) + `<form class="card form" data-form="email">
    <label>${t("to")}<input name="to" type="email" multiple list="fam-mails" placeholder="email@..." ></label>
    <datalist id="fam-mails">${contacts.map(c => `<option value="${esc(c.email)}">${esc(c.name)}</option>`).join("")}</datalist>
    ${contacts.length ? `<div class="chips">${contacts.map(c => `<button type="button" class="chip" data-act="mail-to" data-v="${esc(c.email)}">${PROFILES[c.k].emoji} ${esc(c.name)}</button>`).join("")}</div>` : ""}
    <label>${t("subject")}<input name="subject"></label><label>${t("body")}<textarea name="body" rows="7"></textarea></label>
    <button class="btn big">📨 ${t("sendEmail")}</button></form>
    <h3 class="sect">${t("templates")}</h3><div class="chips">${tpl.map((x, i) => `<button class="chip" data-act="mail-tpl" data-v="${i}">${x[0]}</button>`).join("")}</div>
    <p class="muted small">📎 ${t("attachTip")}</p>`;
}
let EMAIL_TPL = null;

// ---------- Fotos ----------
function vPhotos() {
  return header("📷 " + t("photos")) + `<label class="btn big">➕ ${t("addPhotos")}<input type="file" accept="image/*,video/*" multiple hidden data-act="photo-add"></label>
  <div class="photos" id="photos"><p class="muted center">…</p></div>
  <p class="muted small">💡 ${S.lang === "pt" ? "Dica: crie também um Álbum Compartilhado no app Fotos do iPhone para a família toda ver em tempo real." : "Tip: also create a Shared Album in the iPhone Photos app so the whole family sees it live."}</p>`;
}
const urls = [];
async function fillPhotos() {
  urls.splice(0).forEach(u => URL.revokeObjectURL(u));
  const list = (await db.all("photos")).sort((a, b) => b.ts - a.ts), el = $("#photos"); if (!el) return;
  el.innerHTML = list.length ? list.map(p => { const u = URL.createObjectURL(p.blob); urls.push(u);
    return `<figure>${p.blob.type.startsWith("video") ? `<video src="${u}" controls playsinline></video>` : `<img src="${u}" loading="lazy" data-act="photo-open" data-v="${p.id}">`}
    <figcaption>${PROFILES[p.user]?.emoji || ""} ${fmtDT(p.ts)}<span><button data-act="photo-share" data-v="${p.id}">⬆️</button><button data-act="photo-del" data-v="${p.id}">🗑️</button></span></figcaption></figure>`; }).join("")
    : `<p class="muted center">${t("noPhotos")}</p>`;
}

// ---------- Arquivos ----------
const FILECATS = () => S.lang === "pt" ? ["✈️ Voos", "🏨 Hotéis", "🛳️ Cruzeiro", "🛡️ Seguro", "🎟️ Ingressos", "🪪 Documentos", "📄 Outros"] : ["✈️ Flights", "🏨 Hotels", "🛳️ Cruise", "🛡️ Insurance", "🎟️ Tickets", "🪪 Documents", "📄 Other"];
function vFiles() {
  const pt = S.lang === "pt", who = S.docWho || "all";
  const info = (window.DOCINFO || []).map(b => `<details class="card"><summary><b>${b.icon} ${L(b.title)}</b></summary><ul class="small">${b.lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul>${b.tel ? `<div class="chips">${b.tel.map(n => `<a class="chip" href="tel:${n}">📞 ${n}</a>`).join("")}<a class="chip" href="https://wa.me/${b.tel[0].replace(/\D/g, "")}" target="_blank">🟢 WhatsApp</a></div>` : ""}</details>`).join("");
  const chips = `<div class="chips">${[["all", "👨‍👩‍👧‍👦 " + (pt ? "Todos" : "All")], ...Object.keys(PROFILES).map(k => [k, PROFILES[k].emoji + " " + esc((S.users[k] && S.users[k].name) || PROFILES[k].defName)])].map(([k, n]) => `<button class="chip ${who === k ? "on" : ""}" data-act="doc-who" data-v="${k}">${n}</button>`).join("")}</div>`;
  return header("🗂️ " + t("files")) + `<p class="muted small">🔐 ${pt ? "Documentos protegidos pela senha da família e guardados só neste iPhone. Funcionam sem internet." : "Documents protected by the family password and stored only on this iPhone. Work offline."}</p>` + info + chips + `<div id="files"></div>
  <div class="card"><b>📷 ${pt ? "Digitalizar documento" : "Scan a document"}</b>
  <p class="small muted">${pt ? "Fotografe cada página: o app melhora o contraste e junta tudo num PDF." : "Photograph each page: the app boosts contrast and combines them into a PDF."}</p>
  ${(S.scan || []).length ? `<div class="scanthumbs">${S.scan.map((p, i) => `<figure><img src="${p.url}"><button class="x" data-act="scan-del" data-v="${i}">✕</button></figure>`).join("")}</div>` : ""}
  <label class="btn ${S.scan && S.scan.length ? "ghost" : ""}">📸 ${S.scan && S.scan.length ? (pt ? "Fotografar mais uma página" : "Shoot another page") : (pt ? "Abrir a câmera" : "Open camera")}<input type="file" accept="image/*" capture="environment" hidden data-act="scan-add"></label>
  <label class="small"><input type="checkbox" id="scanbw" ${S.scanColor ? "" : "checked"} data-act="scan-bw" style="width:auto"> ${pt ? "Modo documento (preto e branco nítido)" : "Document mode (crisp black & white)"}</label>
  ${(S.scan || []).length ? `<label>${pt ? "Nome do documento" : "Document name"}<input id="scanname" value="${esc(S.scanName || (pt ? "Comprovante " : "Receipt ") + new Date().toLocaleDateString())}"></label>
  <label>${t("category")}<select id="scancat">${FILECATS().map((c, i) => `<option value="${i}" ${i === 6 ? "selected" : ""}>${c}</option>`).join("")}</select></label>
  <button class="btn" data-act="scan-save">💾 ${pt ? `Salvar PDF (${S.scan.length} pág.)` : `Save PDF (${S.scan.length} p.)`}</button>` : ""}</div>
  <details class="card"><summary><b>➕ ${t("addFile")}</b></summary><label>${t("category")}<select id="fcat">${FILECATS().map((c, i) => `<option value="${i}">${c}</option>`).join("")}</select></label>
  <label class="btn">📎 ${t("addFile")}<input type="file" multiple hidden data-act="file-add" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.eml,.msg,.txt,.csv,.pages,.numbers,.key,image/*,application/pdf"></label></details>`;
}
const fileIcon = n => /\.pdf$/i.test(n) ? "📕" : /\.docx?$/i.test(n) ? "📘" : /\.(xlsx?|csv|numbers)$/i.test(n) ? "📗" : /\.(pptx?|key)$/i.test(n) ? "📙" : /\.(eml|msg)$/i.test(n) ? "📧" : /\.(png|jpe?g|heic|gif)$/i.test(n) ? "🖼️" : "📄";
async function fillFiles() {
  const who = S.docWho || "all";
  const list = (await db.all("files")).filter(f => who === "all" || !f.who || f.who === "all" || f.who === who || (Array.isArray(f.who) && f.who.includes(who))).sort((a, b) => a.cat - b.cat || (a.name || "").localeCompare(b.name || "")), el = $("#files"); if (!el) return;
  if (!list.length) { el.innerHTML = `<p class="muted center card">${t("noFiles")}</p>`; return; }
  const cats = FILECATS();
  el.innerHTML = cats.map((c, i) => { const fs = list.filter(f => +f.cat === i); return fs.length ? `<h3 class="sect">${c}</h3><div class="card">${fs.map(f => `<div class="filerow"><span>${fileIcon(f.name)}</span><button class="link fname" data-act="file-open" data-v="${f.id}">${esc(f.name)}<small>${[].concat(f.who || []).filter(w => PROFILES[w]).map(w => PROFILES[w].emoji).join("")}${f.who && f.who !== "all" ? " · " : ""}${(f.size / 1024).toFixed(0)} KB${f.vault ? " · 🔐" : " · " + fmtDT(f.ts)}</small></button><button class="iconbtn" data-act="file-share" data-v="${f.id}">⬆️</button>${f.vault ? "" : `<button class="iconbtn" data-act="file-del" data-v="${f.id}">🗑️</button>`}</div>`).join("")}</div>` : ""; }).join("");
}

// ---------- Digitalização ----------
async function processScan(file, bw) {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(async () => { const i = new Image(); i.src = URL.createObjectURL(file); await i.decode(); return i; });
  const sc = Math.min(1, 1800 / Math.max(img.width, img.height)), w = Math.round(img.width * sc), h = Math.round(img.height * sc);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(img, 0, 0, w, h);
  if (bw) {
    const d = x.getImageData(0, 0, w, h), p = d.data, hist = new Uint32Array(256);
    for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114) | 0; p[i] = g; hist[g]++; }
    let lo = 0, hi = 255, acc = 0; const n = w * h;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.02) { lo = v; break; } } acc = 0;
    for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.25) { hi = v; break; } }
    const k = 255 / Math.max(1, hi - lo);
    for (let i = 0; i < p.length; i += 4) { const g = Math.max(0, Math.min(255, (p[i] - lo) * k)); p[i] = p[i + 1] = p[i + 2] = g; }
    x.putImageData(d, 0, 0);
  }
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.82));
  return { w, h, bytes: new Uint8Array(await blob.arrayBuffer()), url: URL.createObjectURL(blob) };
}
function jpegsToPdf(pages) {
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = b => { const u = typeof b === "string" ? enc.encode(b) : b; parts.push(u); len += u.length; };
  const obj = (n, body) => { offs[n] = len; push(n + " 0 obj\n"); body(); push("\nendobj\n"); };
  push("%PDF-1.4\n");
  const n = pages.length, kids = pages.map((_, i) => (3 + i * 3) + " 0 R").join(" ");
  obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => push(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
  pages.forEach((p, i) => {
    const pg = 3 + i * 3, im = pg + 1, ct = pg + 2, W = 595, H = Math.round(595 * p.h / p.w), cs = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    obj(pg, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`));
    obj(im, () => { push(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`); push(p.bytes); push("\nendstream"); });
    obj(ct, () => push(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
  });
  const total = 3 + n * 3, xref = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n` + offs.slice(1).map(o => String(o).padStart(10, "0") + " 00000 n \n").join(""));
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

// ---------- Alarmes ----------
function vAlarms() {
  const list = alarms();
  const pt = S.lang === "pt", wk = WAKE.filter(w => new Date(w.when) > new Date());
  const wakeCard = wk.length ? `<div class="card"><h3>😴 ${pt ? "Despertador do cruzeiro" : "Cruise wake-up alarm"}</h3>
    <p class="small muted">${pt ? "30 min antes de descer para o café. Para tocar alto como despertador (mesmo no silencioso), crie no app Relógio estes horários:" : "30 min before going down to breakfast. To ring loud like an alarm clock (even on silent), set these in the Clock app:"}</p>
    <ul>${wk.map(w => `<li><b>${fmtDT(w.when)}</b> · ${pt ? "café" : "breakfast"} ${w.cafe} · ${pt ? w.pt : w.en}</li>`).join("")}</ul>
    <button class="btn" data-act="ics-wake">📅 ${pt ? "Pôr os despertadores no Calendário" : "Add wake-ups to Calendar"}</button></div>` : "";
  return header("⏰ " + t("alarms")) + wakeCard + `<div class="card warn small">${t("alarmTip")}</div>
  <button class="btn big" data-act="ics-all">📅 ${t("exportAll")}</button>
  ${window.Notification && Notification.permission !== "granted" ? `<button class="btn ghost" data-act="notif">🔔 ${t("enableNotif")}</button>` : ""}
  ${list.map(a => `<div class="card alarm ${new Date(a.when) < new Date() ? "past" : ""}"><div><b>${esc(a.title)}</b><small>${fmtDT(a.when)} · ⏱️ ${a.before} min</small></div>
    <span><button class="iconbtn" data-act="ics-one" data-v="${a.id}">📅</button><button class="iconbtn" data-act="alarm-del" data-v="${a.id}">🗑️</button></span></div>`).join("")}
  <form class="card form" data-form="alarm"><h3>➕ ${t("newAlarm")}</h3><label>${t("desc")}<input name="title" required></label>
  <label>${t("when")}<input name="when" type="datetime-local" required value="2026-12-26T09:00"></label><label>${t("minutesBefore")}<input name="before" type="number" value="30" min="0"></label>
  <button class="btn">${t("save")}</button></form>`;
}

// ---------- Música ----------
function vMusic() {
  const m = MUSIC_MOOD[S.me], q = encodeURIComponent(m.q);
  return header("🎵 " + t("music")) + `<p class="muted">${t("musicSub")}</p><div class="grid3">${MUSIC.map(([n, u, i, c]) => `<a class="tile" style="--c:${c}" href="${u}" target="_blank" rel="noopener"><span>${i}</span>${n}</a>`).join("")}</div>
  <div class="card tip"><small>🎧 ${t("suggested")}</small><p>${L(m)}</p><div class="chips"><a class="chip" href="https://open.spotify.com/search/${q}" target="_blank">Spotify</a><a class="chip" href="https://music.apple.com/search?term=${q}" target="_blank">Apple Music</a><a class="chip" href="https://music.amazon.com/search/${q}" target="_blank">Amazon</a></div></div>
  <div class="card"><b>🇦🇹🇭🇺🇵🇹 ${S.lang === "pt" ? "Clima de viagem" : "Trip vibes"}</b><div class="chips">${[["Strauss – Danúbio Azul", "Blue Danube Strauss"], ["Mozart", "Mozart best of"], ["Liszt – Rapsódias Húngaras", "Liszt Hungarian Rhapsody"], ["Fado – Amália", "Amalia Rodrigues fado"], ["Réveillon 🎆", "new year party hits"]].map(([n, s]) => `<a class="chip" href="https://open.spotify.com/search/${encodeURIComponent(s)}" target="_blank">${n}</a>`).join("")}</div></div>`;
}

// ---------- Assistentes de IA ----------
const AIS = [["Claude", "https://claude.ai/new", "✳️", "#d97757", "https://claude.ai/new?q="], ["ChatGPT", "https://chatgpt.com/", "🟢", "#10a37f", "https://chatgpt.com/?q="], ["Meta AI", "https://www.meta.ai/", "🔵", "#0866ff", null], ["Gemini", "https://gemini.google.com/app", "✨", "#4285f4", null], ["Perplexity", "https://www.perplexity.ai/", "🔎", "#20808d", "https://www.perplexity.ai/search?q="], ["Copilot", "https://copilot.microsoft.com/", "🪁", "#7f5af0", null]];
function aiContext() {
  const st = tripStatus(), d = st.today || st.next, pt = S.lang === "pt";
  return (pt ? "Estou numa viagem em família (casal de 51 anos, filha de 18, filho de 10) pela Europa: Viena, cruzeiro pelo Danúbio (Wachau, Linz, Budapeste, Komárom, Bratislava) e Lisboa, de 25/12/2026 a 05/01/2027." : "I'm on a family trip (couple aged 51, daughter 18, son 10) in Europe: Vienna, Danube cruise (Wachau, Linz, Budapest, Komárom, Bratislava) and Lisbon, 25 Dec 2026 to 5 Jan 2027.") +
    (d ? (pt ? ` Hoje/próximo dia: ${fmtDate(d.date)} em ${PLACES[d.place].name} (${L(d.title)}).` : ` Today/next day: ${fmtDate(d.date)} in ${PLACES[d.place].name} (${L(d.title)}).`) : "") + "\n\n";
}
function vAI() {
  const pt = S.lang === "pt";
  const asks = pt ? ["Sugira um restaurante para jantar hoje perto de onde estamos", "O que fazer com criança de 10 anos aqui hoje?", "Traduza para o alemão: ", "Como chego daqui até ", "Monte um roteiro para a tarde livre"] : ["Suggest a restaurant for dinner tonight near us", "What to do here today with a 10-year-old?", "Translate into German: ", "How do I get from here to ", "Plan our free afternoon"];
  return header("🤖 " + (pt ? "Assistentes de IA" : "AI assistants")) + `<p class="muted">${pt ? "Toque para abrir. Se o app estiver instalado no iPhone, ele abre direto." : "Tap to open. If the app is installed on the iPhone, it opens directly."}</p>
  <div class="grid3">${AIS.map(([n, u, i, c]) => `<a class="tile" style="--c:${c}" href="${u}" target="_blank" rel="noopener"><span>${i}</span>${n}</a>`).join("")}</div>
  <form class="card form" data-form="ai"><b>💬 ${pt ? "Perguntar já com o contexto da viagem" : "Ask with the trip context"}</b>
  <p class="small muted">${pt ? "O app junta à pergunta onde vocês estão e quem viaja. Só envia o que está aqui, nunca documentos ou senhas." : "The app adds where you are and who's traveling. It only sends what's here, never documents or passwords."}</p>
  <div class="chips">${asks.map(a => `<button type="button" class="chip" data-act="ai-ask" data-v="${esc(a)}">${esc(a)}</button>`).join("")}</div>
  <textarea name="q" rows="3" placeholder="${pt ? "Sua pergunta…" : "Your question…"}"></textarea>
  <div class="grid3">${AIS.map(([n, , i], k) => `<button class="tile" name="ai" value="${k}"><span>${i}</span>${n}</button>`).join("")}</div></form>`;
}

// ---------- Apps externos ----------
function vApps() {
  return header("🧳 " + t("apps")) + LINKS.map(g => `<h3 class="sect">${L(g.group)}</h3><div class="grid3">${g.items.map(([n, u, i]) => `<a class="tile" href="${u}" target="_blank" rel="noopener"><span>${i}</span>${n}</a>`).join("")}</div>`).join("") +
  `<p class="muted small">${S.lang === "pt" ? "Se o app estiver instalado no iPhone, o link abre direto nele." : "If the app is installed on the iPhone, the link opens it directly."}</p>`;
}

// ---------- Redes sociais ----------
function vSocial() {
  const txt = encodeURIComponent((S.lang === "pt" ? "Partiu Europa em família! 🎄✈️ Viena, Danúbio, Budapeste e Lisboa 🛳️" : "Family trip to Europe! 🎄✈️ Vienna, the Danube, Budapest and Lisbon 🛳️"));
  return header("📣 " + t("social")) + `<p class="muted">${t("socialSub")}</p><div class="grid3">
    <a class="tile" style="--c:#25d366" href="https://wa.me/?text=${txt}" target="_blank"><span>🟢</span>WhatsApp</a>
    <a class="tile" style="--c:#e1306c" href="instagram://camera" data-fallback="https://www.instagram.com"><span>📸</span>Instagram</a>
    <a class="tile" style="--c:#1877f2" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent("https://www.schoenbrunn.at")}&quote=${txt}" target="_blank"><span>📘</span>Facebook</a></div>
    <div class="card"><b>📤 ${S.lang === "pt" ? "Como compartilhar fotos e arquivos" : "How to share photos and files"}</b><p class="small">${S.lang === "pt" ? "Em Fotos ou Arquivos, toque em ⬆️: o iPhone abre o menu de compartilhamento com WhatsApp, Instagram, Facebook, Mail e AirDrop." : "In Photos or Files, tap ⬆️: the iPhone opens the share sheet with WhatsApp, Instagram, Facebook, Mail and AirDrop."}</p>
    <div class="chips"><button class="chip" data-act="sub" data-v="photos">📷 ${t("photos")}</button><button class="chip" data-act="sub" data-v="files">📁 ${t("files")}</button><button class="chip" data-act="share-trip">🗺️ ${t("shareTrip")}</button></div></div>
    <div class="card"><b>🟢 WhatsApp ${S.lang === "pt" ? "da família" : "family"}</b><div class="chips">${famContacts().filter(c => c.phone).map(c => `<a class="chip" href="https://wa.me/${c.phone.replace(/\D/g, "")}" target="_blank">${PROFILES[c.k].emoji} ${esc(c.name)}</a>`).join("") || `<span class="muted small">${S.lang === "pt" ? "Cadastre os WhatsApps em Ajustes." : "Add WhatsApp numbers in Settings."}</span>`}</div></div>`;
}
function famContacts() { const st = settings(); return Object.keys(PROFILES).filter(k => k !== S.me).map(k => ({ k, name: (S.users[k] && S.users[k].name) || st.contacts[k]?.name || L(PROFILES[k].role), email: (S.users[k] && S.users[k].email) || st.contacts[k]?.email || "", phone: (S.users[k] && S.users[k].phone) || st.contacts[k]?.phone || "" })); }

// ---------- Conversor ----------
function vConverter() {
  const st = settings();
  return header("💱 " + t("converter")) + `<div class="card form"><label>€ EUR<input id="cv-eur" inputmode="decimal" value="10" data-act="conv" data-v="eur"></label>
  <label>R$ BRL<input id="cv-brl" inputmode="decimal" data-act="conv" data-v="brl"></label><label>Ft HUF (Hungria)<input id="cv-huf" inputmode="decimal" data-act="conv" data-v="huf"></label>
  <small class="muted">€1 = R$ ${st.fx} · €1 = ${st.huf} Ft (${S.lang === "pt" ? "ajuste em Ajustes" : "change in Settings"})</small></div>
  <div class="card"><b>🗣️ ${t("phrases")}</b><table class="phr"><tr><th></th><th>🇦🇹 Deutsch</th><th>🇭🇺 Magyar</th></tr>
  ${[["Olá / Hello", "Hallo / Grüß Gott", "Szia"], ["Obrigado / Thanks", "Danke", "Köszönöm"], ["Por favor / Please", "Bitte", "Kérem"], ["A conta / The bill", "Die Rechnung, bitte", "A számlát, kérem"], ["Saúde! / Cheers!", "Prost!", "Egészségedre!"], ["Feliz Ano Novo", "Frohes neues Jahr!", "Boldog új évet!"]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</table></div>`;
}
function doConvert(from) {
  const st = settings(), v = parseFloat(($("#cv-" + from).value || "0").replace(",", ".")) || 0;
  const eur = from === "eur" ? v : from === "brl" ? v / st.fx : v / st.huf;
  if (from !== "eur") $("#cv-eur").value = eur.toFixed(2); if (from !== "brl") $("#cv-brl").value = (eur * st.fx).toFixed(2); if (from !== "huf") $("#cv-huf").value = Math.round(eur * st.huf);
}

// ---------- Emergência ----------
function vEmergency() {
  const pt = S.lang === "pt";
  return header("🆘 " + t("emergency")) + `<div class="card accent"><h2>📞 112</h2><p>${pt ? "Número único de emergência na União Europeia (Áustria, Hungria, Eslováquia e Portugal). Funciona sem chip local." : "Single emergency number across the EU (Austria, Hungary, Slovakia and Portugal). Works without a local SIM."}</p><a class="btn" href="tel:112">${pt ? "Ligar 112" : "Call 112"}</a></div>
  <div class="card"><b>🇧🇷 ${pt ? "Apoio consular" : "Consular support"}</b><p class="small">${pt ? "Embaixadas e consulados do Brasil em Viena, Budapeste, Bratislava e Lisboa:" : "Brazilian embassies and consulates in Vienna, Budapest, Bratislava and Lisbon:"}</p><a class="chip" href="https://www.gov.br/mre/pt-br/assuntos/portal-consular" target="_blank">Portal Consular – Itamaraty</a></div>
  <div class="card"><b>🛡️ ${pt ? "Seguro viagem" : "Travel insurance"}</b><p class="small">${pt ? "Guarde a apólice e o telefone 24h na aba Arquivos → Seguro." : "Keep the policy and 24h phone in Files → Insurance."}</p><button class="chip" data-act="sub" data-v="files">📁 ${t("files")}</button></div>`;
}

// ---------- Ajustes ----------
function vSettings() {
  const u = meU(), st = settings(), link = location.origin + location.pathname + "#join=" + st.code;
  return header("⚙️ " + t("settings")) + `
  <div class="card"><b>🌐 ${t("language")}</b><div class="seg">${["pt", "en"].map(l => `<button data-act="lang" data-v="${l}" class="${S.lang === l ? "on" : ""}">${l === "pt" ? "🇧🇷 Português" : "🇺🇸 English"}</button>`).join("")}</div></div>
  <form class="card form" data-form="profile"><b>${PROFILES[S.me].emoji} ${t("profile")}</b><label>${t("yourName")}<input name="name" value="${esc(u.name)}" required></label>
    <label>${t("email")}<input name="email" type="email" value="${esc(u.email || "")}"></label><label>${t("phone")}<input name="phone" value="${esc(u.phone || "")}"></label><button class="btn">${t("save")}</button></form>
  <div class="card form"><b>👨‍👩‍👧‍👦 ${t("family")}</b><p class="small muted">${S.lang === "pt" ? "Todos os iPhones que abriram o app com a senha da família já estão no mesmo chat. As mensagens vão criptografadas." : "Every iPhone that opened the app with the family password is in the same chat. Messages are encrypted."}</p>
    <p class="small">💬 Chat: ${mq && mq.connected ? (S.lang === "pt" ? "conectado ✅" : "connected ✅") : (S.lang === "pt" ? "conectando… ⏳" : "connecting… ⏳")}</p><button class="btn" data-act="invite">🟢 ${t("invite")}</button>
    <b>${t("contacts")}</b>${famContacts().map(c => `<div class="small">${PROFILES[c.k].emoji} ${esc(c.name)} ${c.email ? "· " + esc(c.email) : ""} ${c.phone ? "· " + esc(c.phone) : ""}</div>`).join("")}</div>
  <div class="card"><b>✨ ${S.lang === "pt" ? "Meus interesses" : "My interests"}</b><p class="small muted">${S.lang === "pt" ? "Escolha o que você curte: as dicas do Início e do Roteiro mudam na hora." : "Pick what you like: Home and Itinerary tips change instantly."}</p>
    <div class="chips">${Object.entries(window.INTERESTS || {}).map(([k, x]) => `<button class="chip ${myInterests().includes(k) ? "on" : ""}" data-act="interest" data-v="${k}">${x.icon} ${L(x)}</button>`).join("")}</div></div>
  <form class="card form" data-form="fx"><b>💱 ${t("fx")}</b><label>€1 = R$<input name="fx" inputmode="decimal" value="${st.fx}"></label><label>€1 = Ft (HUF)<input name="huf" inputmode="decimal" value="${st.huf}"></label><button class="btn">${t("save")}</button></form>
  <form class="card form" data-form="pw"><b>🔐 ${t("security")}</b><label>${t("changePw")}<input name="pw" type="password" autocomplete="new-password"></label><label>${t("confirmPw")}<input name="pw2" type="password" autocomplete="new-password"></label><button class="btn">${t("save")}</button>
    <button type="button" class="btn ghost" data-act="${u.cred ? "faceid-off" : "faceid-on"}">🙂 ${t("faceId")}: ${u.cred ? "ON → OFF" : "OFF → ON"}</button></form>
  <div class="card"><button class="btn ghost" data-act="vault-refresh">🔄 ${S.lang === "pt" ? "Atualizar roteiro e documentos" : "Update itinerary and documents"}</button><button class="btn ghost" data-act="lock">🔒 ${t("lock")}</button><button class="btn ghost" data-act="add-profile">➕ ${t("addProfile")}</button><button class="btn danger" data-act="reset">🗑️ ${t("reset")}</button></div>
  <p class="muted small center">v1.0 · ${S.lang === "pt" ? "Feito com carinho para a família" : "Made with love for the family"} ❤️</p>`;
}

// ---------- Eventos ----------
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]"); if (!el || el.tagName === "INPUT" && el.type !== "checkbox") return;
  const act = el.dataset.act, v = el.dataset.v;
  if (el.tagName === "INPUT" && el.type === "checkbox") return; // tratado no change
  const go = () => render();
  switch (act) {
    case "lang": S.lang = v; store.set("lang", v); return go();
    case "onb-next": S.onb.step = 1; S.onb.active = true; return go();
    case "onb-back": S.onb.step = Math.max(0, S.onb.step - 1); return go();
    case "onb-pick": if (S.users[v] && !confirm(S.lang === "pt" ? "Esse perfil já existe neste aparelho. Recriar?" : "This profile exists on this device. Recreate?")) return; S.onb.pid = v; S.onb.step = 2; return go();
    case "to-login": S.onb = { step: 0 }; return go();
    case "add-profile": S.onb = { step: 1, active: true }; S.me = null; sessionStorage.removeItem("tv_me"); return go();
    case "onb-faceid": try { await registerFaceId(S.onb.pid); toast(t("faceIdOn")); } catch (err) { toast(t("faceIdFail")); } // fallthrough
    case "onb-finish": { const id = S.onb.pid; S.onb = { step: 0 }; signIn(id); return; }
    case "login-pick": S.loginUser = v || null; if (!v) store.set("lastUser", null); return go();
    case "forgot": S.forgot = v || null; return go();
    case "login-faceid": try { await faceIdLogin(v); signIn(v); } catch { toast(t("faceIdFail")); } return;
    case "tab": S.tab = v; S.sub = null; if (v === "chat") pollChat(); window.scrollTo(0, 0); return go();
    case "sub": S.sub = v; window.scrollTo(0, 0); return go();
    case "back": S.sub = null; return go();
    case "go-day": S.tab = "trip"; S.sub = null; S.openDay = v; go(); setTimeout(() => document.getElementById("d-" + v)?.scrollIntoView({ behavior: "smooth" }), 50); return;
    case "go-actions": S.tab = "lists"; S.listTab = "act"; return go();
    case "list-tab": S.listTab = v; return go();
    case "del-custom": { e.preventDefault(); const k = listKey(el.dataset.list) + (el.dataset.list === "pre" ? "Custom" : "_c"); store.set(k, store.get(k, []).filter(x => x.id !== v)); return go(); }
    case "cost-add": { const c = costList(); c.push({ id: uid(), day: v, cat: "💶", desc: t("newCost"), eur: 0, real: "", mine: true }); store.set("costs", c); return go(); }
    case "cost-del": store.set("costs", costList().filter(x => x.id !== v)); return go();
    case "wx-refresh": await loadWeather(true); toast("🌦️ OK"); return;
    case "mail-to": { const i = $("[name=to]"); i.value = i.value ? i.value + "," + v : v; return; }
    case "mail-tpl": { const pt = S.lang === "pt"; const tpl = [[0, pt ? "Roteiro da nossa viagem" : "Our trip itinerary", DAYS.map(d => `${fmtDate(d.date)} – ${L(d.title)}`).join("\n")], [1, pt ? "Reserva – família" : "Booking – family", pt ? "Olá,\n\nGostaríamos de confirmar nossa reserva e solicitar...\n\nObrigado!\n" + meU().name : "Hello,\n\nWe'd like to confirm our booking and request...\n\nThank you!\n" + meU().name], [2, "Table reservation for 4", "Hello,\n\nWe would like to book a table for 4 people on __/__ at __:__.\n\nThank you,\n" + meU().name]][+v];
      $("[name=subject]").value = tpl[1]; $("[name=body]").value = tpl[2]; return; }
    case "photo-share": { const p = await db.get("photos", v); await shareOrDownload(p.blob, p.name || "foto.jpg", "📸 " + L(TRIP.name)); return; }
    case "photo-del": if (confirm(t("del") + "?")) { await db.del("photos", v); fillPhotos(); } return;
    case "photo-open": { const p = await db.get("photos", v); window.open(URL.createObjectURL(p.blob), "_blank"); return; }
    case "file-open": { const f = await db.get("files", v); const u = URL.createObjectURL(f.blob); window.open(u, "_blank"); return; }
    case "file-share": { const f = await db.get("files", v); await shareOrDownload(f.blob, f.name, f.name); return; }
    case "file-del": if (confirm(t("del") + "?")) { await db.del("files", v); fillFiles(); } return;
    case "ics-all": await shareOrDownload(new Blob([icsFor(alarms())], { type: "text/calendar" }), "viagem-alarmes.ics"); return;
    case "ics-wake": await shareOrDownload(new Blob([icsFor(WAKE.filter(w => new Date(w.when) > new Date()).map(w => ({ id: w.id, title: wakeTitle(w), when: w.when, before: 0 })))], { type: "text/calendar" }), "despertador-cruzeiro.ics"); return;
    case "ics-one": await shareOrDownload(new Blob([icsFor(alarms().filter(a => a.id === v))], { type: "text/calendar" }), "alarme.ics"); return;
    case "alarm-del": store.set("alarms", alarms().filter(a => a.id !== v)); return go();
    case "notif": await Notification.requestPermission(); return go();
    case "chat-whats": { const txt = $("[name=text]").value; window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank"); return; }
    case "share-trip": { const txt = L(TRIP.name) + "\n" + DAYS.map(d => `${d.icon} ${fmtDate(d.date)} – ${L(d.title)}`).join("\n"); if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else window.open("https://wa.me/?text=" + encodeURIComponent(txt)); return; }
    case "gen-code": { const st = settings(); st.code = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join(""); setSettings(st); store.set("since", "all"); publishProfile(); return go(); }
    case "doc-who": S.docWho = v; return go();
    case "scan-del": S.scan.splice(+v, 1); return go();
    case "scan-save": { const name = ($("#scanname").value || "Documento").replace(/[\\/:*?"<>|]/g, "-") + ".pdf", cat = +$("#scancat").value, pdf = jpegsToPdf(S.scan);
      await db.put("files", { id: uid(), blob: pdf, name, size: pdf.size, type: "application/pdf", cat, who: S.me, ts: Date.now() });
      S.scan.forEach(p => URL.revokeObjectURL(p.url)); S.scan = []; S.scanName = ""; toast("📄 " + name); return go(); }
    case "ai-ask": { const q = $("[name=q]"); q.value = v; q.focus(); return; }
    case "interest": { const u = meU(), cur = myInterests().slice(), i = cur.indexOf(v); if (i >= 0) cur.splice(i, 1); else cur.push(v); u.interests = cur; saveUsers(); return go(); }
    case "vault-refresh": { const pass = await kv.get("pass"); if (pass) { try { await unlockVault(pass, true); toast("🔐 OK"); } catch { toast("⚠️"); } } return go(); }
    case "invite": { const link = location.origin + location.pathname;
      const txt = (S.lang === "pt" ? "Bora instalar o app da nossa viagem! 🎄✈️\n1) Abra o link no Safari\n2) Compartilhar ⬆️ → Adicionar à Tela de Início\n3) Abra pelo ícone e digite a senha da família: " : "Install our trip app! 🎄✈️\n1) Open the link in Safari\n2) Share ⬆️ → Add to Home Screen\n3) Open from the icon and type the family password: ") + ((await kv.get("pass")) || "") + "\n" + link;
      window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank"); return; }
    case "faceid-on": try { await registerFaceId(S.me); toast(t("faceIdOn")); } catch { toast(t("faceIdFail")); } return go();
    case "faceid-off": delete meU().cred; saveUsers(); return go();
    case "lock": return lockApp();
    case "reset": if (confirm(t("resetConfirm"))) { localStorage.clear(); sessionStorage.clear(); const rq = indexedDB.deleteDatabase("viagem"); rq.onsuccess = rq.onerror = rq.onblocked = () => location.replace(location.pathname); } return;
  }
  // links com fallback (ex.: instagram://)
});
document.addEventListener("click", e => {
  const a = e.target.closest("a[data-fallback]"); if (!a) return;
  const fb = a.dataset.fallback; setTimeout(() => { if (!document.hidden) location.href = fb; }, 1200);
});
document.addEventListener("change", async e => {
  const el = e.target, act = el.dataset.act;
  if (act === "check") { const k = listKey(el.dataset.list); const st = store.get(k, {}); st[el.dataset.v] = el.checked; store.set(k, st); return render(); }
  if (act === "action-toggle") { const st = actionsState(); st[el.dataset.v] = el.checked; store.set("actions", st); return render(); }
  if (el.dataset.cost) { const c = costList(); const x = c.find(i => i.id === el.dataset.cost); const f = el.dataset.f; x[f] = f === "desc" ? el.value : (el.value === "" ? "" : parseFloat(el.value.replace(",", ".")) || 0); store.set("costs", c); return render(); }
  if (act === "photo-add") { for (const f of el.files) await db.put("photos", { id: uid(), blob: f, name: f.name, ts: Date.now(), user: S.me }); toast("📷 +" + el.files.length); return fillPhotos(); }
  if (act === "scan-bw") { S.scanColor = !el.checked; return; }
  if (act === "scan-add") { const f = el.files[0]; if (!f) return; const nm = $("#scanname"); if (nm) S.scanName = nm.value; toast("⏳"); S.scan = S.scan || []; S.scan.push(await processScan(f, !S.scanColor)); return render(); }
  if (act === "file-add") { const cat = $("#fcat").value; for (const f of el.files) await db.put("files", { id: uid(), blob: f, name: f.name, size: f.size, type: f.type, cat: +cat, ts: Date.now() }); toast("📁 +" + el.files.length); return fillFiles(); }
});
document.addEventListener("input", e => { if (e.target.dataset.act === "conv") doConvert(e.target.dataset.v); });
document.addEventListener("submit", async e => {
  const f = e.target.closest("form[data-form]"); if (!f) return; e.preventDefault();
  const d = Object.fromEntries(new FormData(f)); const kind = f.dataset.form;
  if (kind === "onb-profile") {
    if (d.pw.length < 4) return toast(t("pwShort")); if (d.pw !== d.pw2) return toast(t("pwMismatch"));
    const u = { name: d.name.trim(), email: d.email.trim(), phone: d.phone.trim() }; await setPw(u, d.pw);
    S.users[S.onb.pid] = u; saveUsers(); store.set("lastUser", S.onb.pid);
    if (await faceIdAvailable()) { S.onb.step = 3; render(); } else { const id = S.onb.pid; S.onb = { step: 0 }; signIn(id); }
    return;
  }
  if (kind === "unlock") { const btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "⏳ " + (S.lang === "pt" ? "Abrindo o cofre…" : "Opening the vault…");
    try { await unlockVault(d.pass.trim().toLowerCase()); render(); startApp(); } catch (err) { btn.disabled = false; toast(err.message === "net" ? (S.lang === "pt" ? "Sem internet. Tente de novo." : "No internet. Try again.") : (S.lang === "pt" ? "Senha da família incorreta 🔒" : "Wrong family password 🔒")); render(); } return; }
  if (kind === "reset") {
    const id = f.dataset.id, u = S.users[id], fam = (d.fam || "").trim().toLowerCase();
    if (!u) return;
    if (!fam || fam !== (await kv.get("pass"))) { toast(S.lang === "pt" ? "Senha da família incorreta 🔒" : "Wrong family password 🔒"); f.fam.value = ""; return; }
    if (d.pw.length < 4) return toast(t("pwShort")); if (d.pw !== d.pw2) return toast(t("pwMismatch"));
    await setPw(u, d.pw); saveUsers(); S.forgot = null; toast(t("pwReset")); signIn(id); return;
  }
  if (kind === "login") { const id = f.dataset.id; if (await checkPw(S.users[id], d.pw)) signIn(id); else { toast(t("wrongPw")); f.pw.value = ""; } return; }
  if (kind === "add-custom") { const k = listKey(f.dataset.list) + (f.dataset.list === "pre" ? "Custom" : "_c"); const l = store.get(k, []); l.push({ id: "c" + uid(), text: d.text }); store.set(k, l); return render(); }
  if (kind === "chat") {
    const cid = uid(); const m = { k: "msg", cid, f: S.me, n: meU().name, to: d.to, t: d.text };
    const ts = Date.now(), rec = { id: cid, cid, f: S.me, n: m.n, to: d.to, t: d.text, ts, pending: true };
    msgs.push(rec); store.set("msgs", msgs); S.chatTo = d.to; render();
    if (topic() && await publish("m/" + cid, { ...m, ts })) { delete rec.pending; store.set("msgs", msgs); render(); }
    else toast(S.lang === "pt" ? "Mensagem guardada: vai sozinha quando a conexão voltar ⏳" : "Message saved: it'll go out when the connection is back ⏳");
    return;
  }
  if (kind === "email") { const q = new URLSearchParams(); if (d.subject) q.set("subject", d.subject); if (d.body) q.set("body", d.body); location.href = "mailto:" + encodeURIComponent(d.to || "").replace(/%2C/g, ",").replace(/%40/g, "@") + "?" + q.toString().replace(/\+/g, "%20"); return; }
  if (kind === "alarm") { const l = alarms(); l.push({ id: "u" + uid(), title: d.title, when: d.when, before: +d.before || 0 }); store.set("alarms", l); toast(t("saved")); return render(); }
  if (kind === "profile") { const u = meU(); Object.assign(u, { name: d.name.trim(), email: d.email.trim(), phone: d.phone.trim() }); saveUsers(); publishProfile(); toast(t("saved")); return render(); }
  if (kind === "fx") { const st = settings(); st.fx = parseFloat(String(d.fx).replace(",", ".")) || st.fx; st.huf = parseFloat(String(d.huf).replace(",", ".")) || st.huf; setSettings(st); toast(t("saved")); return render(); }
  if (kind === "pw") { if (!d.pw) return; if (d.pw.length < 4) return toast(t("pwShort")); if (d.pw !== d.pw2) return toast(t("pwMismatch")); await setPw(meU(), d.pw); saveUsers(); toast(t("saved")); return render(); }
  if (kind === "ai") {
    const k = +(e.submitter && e.submitter.value || 0), ai = AIS[k], full = aiContext() + (d.q || "").trim();
    if (ai[4]) { window.open(ai[4] + encodeURIComponent(full), "_blank"); return; }
    try { await navigator.clipboard.writeText(full); toast(S.lang === "pt" ? "Pergunta copiada: é só colar no " + ai[0] + " 📋" : "Question copied: paste it in " + ai[0] + " 📋"); } catch {}
    window.open(ai[1], "_blank"); return;
  }
  if (kind === "join") { joinCode(d.code); return; }
});
function joinCode(code) {
  code = String(code || "").trim().toLowerCase().replace(/[^a-z0-9]/g, ""); if (code.length < 6) return;
  const st = settings(); st.code = code; setSettings(st); store.set("since", "all"); toast(t("joined")); pollChat(); publishProfile(); if (S.me) render();
}

// ---------- Cofre criptografado (roteiro + documentos) ----------
const kv = { get: async k => (await db.get("kv", k))?.v, set: (k, v) => db.put("kv", { k, v }) };
function applyData(d) { Object.assign(window, d); const st = settings(); if (TRIP.chatCode && st.code !== TRIP.chatCode) { st.code = TRIP.chatCode; setSettings(st); ckey = null; } }
async function unlockVault(pass, quiet) {
  let buf; try { const r = await fetch("vault.enc?v=" + Date.now(), { cache: "no-store" }); if (!r.ok) throw 0; buf = new Uint8Array(await r.arrayBuffer()); } catch { throw new Error("net"); }
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: buf.slice(0, 16), iterations: 600000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  let plain; try { plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(16, 28) }, key, buf.slice(28)); } catch { throw new Error("pass"); }
  const v = JSON.parse(new TextDecoder().decode(plain));
  for (const old of (await db.all("files")).filter(f => f.vault)) await db.del("files", old.id);
  for (const [i, f] of v.files.entries()) { const bin = Uint8Array.from(atob(f.b64), c => c.charCodeAt(0)); await db.put("files", { id: "vault-" + i, vault: true, name: f.name, cat: f.cat, who: f.who, type: f.type, size: bin.length, blob: new Blob([bin], { type: f.type }), ts: +v.version }); }
  await kv.set("data", v.data); await kv.set("ver", v.version); await kv.set("pass", pass);
  applyData(v.data);
}
function renderUnlock() {
  const pt = S.lang === "pt";
  return `<form class="onb" data-form="unlock"><div class="hero">🔐</div><h1>${pt ? "Área da família" : "Family area"}</h1>
  <p>${pt ? "Este app é privado. Digite a senha da família para abrir o roteiro e os documentos da viagem." : "This app is private. Type the family password to open the itinerary and trip documents."}</p>
  <div class="seg">${["pt", "en"].map(l => `<button type="button" data-act="lang" data-v="${l}" class="${S.lang === l ? "on" : ""}">${l === "pt" ? "🇧🇷 Português" : "🇺🇸 English"}</button>`).join("")}</div>
  <label>${pt ? "Senha da família" : "Family password"}<input name="pass" required autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="xxxx-xxxx-xxxx-xxxx-xxxx"></label>
  <button class="btn big">${pt ? "Abrir" : "Open"}</button></form>`;
}
let started = false;
function startApp() { if (started) return; started = true; loadWeather(); pollChat(); checkAlarms(); }
async function checkVaultUpdate() {
  try { const r = await fetch("vault.ver?v=" + Date.now(), { cache: "no-store" }); const ver = (await r.text()).trim(); const pass = await kv.get("pass");
    if (pass && ver && ver !== (await kv.get("ver"))) { await unlockVault(pass, true); render(); toast(S.lang === "pt" ? "Roteiro e documentos atualizados ✨" : "Itinerary and documents updated ✨"); } } catch {}
}
if (!S.me) S.loginUser = store.get("lastUser");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
(async () => {
  try { const d = await kv.get("data"); if (d) applyData(d); } catch {}
  render(); if (window.TRIP) { startApp(); checkVaultUpdate(); }
})();
})();
