/* Local Moments (Beta) – Web-App. Daten bleiben auf dem Gerät (localStorage + IndexedDB für eigene Fotos). */
(function () {
  'use strict';
  const C = window.CATALOG, EN = window.CATALOG_EN || {}, ICONS = window.ICONS;
  const KEY = 'local-moments-beta-v1';
  const $app = document.getElementById('app');

  /* ---------- Zustand ---------- */
  function fresh() {
    return {
      v: 3, lang: (navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en',
      me: { name: '', email: '', phone: '', home: 'Füssen', interests: [], news: false, host: null },
      mode: 'guest', hostAs: 'stefanie', tab: { guest: 'explore', host: 'today', admin: 'aover' }, stacks: {},
      favs: [], bookings: [], threads: [], occSt: {}, offerSt: {}, offerNote: {}, hostSt: {}, extraDates: {}, myOffers: [], reports: [],
      cat: 'foryou', q: null, sel: {}, tripSeg: 'up', qSeg: 'hosts', check: {}, seq: 1,
    };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); if (S.v !== 3) S = fresh(); } catch (e) { S = fresh(); }
  // Zwei Oberflächen, ein Datenbestand: App (Gast + Gastgeber) unter ./ und Betreiber-Cockpit unter ./betreiber/.
  const CONSOLE = !!window.LM_CONSOLE;
  document.documentElement.classList.add(CONSOLE ? 'is-console' : 'is-app');
  if (CONSOLE) S.mode = 'admin'; else if (S.mode === 'admin') S.mode = S.appMode || 'guest';
  S.legalV = S.legalV || {}; S.ack = S.ack || {}; S.acks = S.acks || []; S.audit = S.audit || [];
  const save = () => {
    const m = S.mode;
    if (CONSOLE) S.mode = S.appMode || 'guest'; else S.appMode = S.mode;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* Speicher voll oder gesperrt */ }
    S.mode = m;
  };
  // Änderungen aus der anderen Oberfläche (anderer Tab) übernehmen – eigene Navigation und Eingaben bleiben.
  let syncing = false; // übernommene Änderungen nicht zurückschreiben (sonst Ping-Pong zwischen den Tabs)
  const LOCAL = ['mode', 'stacks', 'tab', 'sheet', 'cat', 'q', 'qd', 'sel', 'wiz', 'bh', 'pe', 'pf', 'draft', 'rj', 'co', 'ld', 'barSel', 'area'];
  window.addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return;
    let n; try { n = JSON.parse(e.newValue); } catch (x) { return; }
    if (!n || n.v !== 3) return;
    LOCAL.forEach(k => { n[k] = S[k]; });
    S = n; S.legalV = S.legalV || {}; S.ack = S.ack || {}; S.acks = S.acks || []; S.audit = S.audit || [];
    syncing = true; try { render(); } finally { syncing = false; }
  });
  let toastMsg = null, toastTimer = null, busy = false, navAnim = null, navAnimNow = false;

  /* ---------- Sprache ---------- */
  const en = () => S.lang === 'en';
  const L = (de, e) => (en() ? e : de);
  const T = (o, f) => { const x = en() && EN.offers && EN.offers[o.id]; return x && x[f] !== undefined ? x[f] : o[f]; };
  const HT = (h, f) => { const x = en() && EN.hosts && EN.hosts[h.id]; return x && x[f] !== undefined ? x[f] : h[f]; };
  const RG = () => (en() ? EN.region : C.region);
  const PAYTEXT = () => L('Die Bezahlung erfolgt direkt beim Veranstalter. Über diese Plattform wird keine Zahlung abgewickelt.', 'Payment is made directly to the host. No payment is processed through this platform.');
  const both = (de, e) => ({ de, en: e });
  const txt = m => (typeof m === 'string' ? m : (m[S.lang] || m.de));

  /* ---------- Helfer ---------- */
  const ic = (n, c) => `<svg class="i ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (c, dec) => { const v = c / 100; const s = dec || c % 100 ? v.toFixed(2) : String(v); return en() ? s : s.replace('.', ','); };
  const eur = c => (en() ? '€' + num(c) : num(c) + ' €');
  const big = n => n.toLocaleString(en() ? 'en-GB' : 'de-DE');
  const pad = n => String(n).padStart(2, '0');
  const DAY = 86400000;
  const WD = { de: ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
  const WDL = { de: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
  const MON = { de: ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
  const MONL = { de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const days = d => Math.round((d - today()) / DAY);
  const yr = d => (d.getFullYear() !== today().getFullYear() ? ' ' + d.getFullYear() : '');
  const fD = d => en() ? `${WD.en[d.getDay()]}, ${d.getDate()} ${MON.en[d.getMonth()]}${yr(d)}` : `${WD.de[d.getDay()]}, ${d.getDate()}. ${MON.de[d.getMonth()]}${yr(d)}`;
  const fDL = d => en() ? `${WDL.en[d.getDay()]}, ${d.getDate()} ${MONL.en[d.getMonth()]}${yr(d)}` : `${WDL.de[d.getDay()]}, ${d.getDate()}. ${MONL.de[d.getMonth()]}${yr(d)}`;
  const rel = d => { const n = days(d); return n === 0 ? L('Heute', 'Today') : n === 1 ? L('Morgen', 'Tomorrow') : fD(d); };
  const tm = t => t; // 24-h-Format in beiden Sprachen (Europa)
  const durTxt = m => { const h = Math.round(m / 6) / 10; const s = Number.isInteger(h) ? String(h) : String(h); return en() ? `${s} hrs` : `${s.replace('.', ',')} Std.`; };
  const initial = n => (String(n || '?').trim()[0] || '?').toUpperCase();
  const mapsUrl = a => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a);
  const nowTxt = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const code = () => 'LM-' + Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
  const pl = (n, de1, deN, en1, enN) => `${n} ${n === 1 ? L(de1, en1) : L(deN, enN)}`;
  const persons = n => pl(n, 'Person', 'Personen', 'person', 'people');
  const seats = n => pl(n, 'Platz', 'Plätze', 'spot', 'spots');
  const offersN = n => pl(n, 'Angebot', 'Angebote', 'experience', 'experiences');
  const when = x => en() ? `${rel(x.d)} · ${tm(x.t)}` : `${rel(x.d)} · ${tm(x.t)} Uhr`;
  const timeRange = x => en() ? `${x.t}–${x.te}` : `${x.t}–${x.te} Uhr`;

  /* ---------- Eigene Fotos (IndexedDB) ---------- */
  const blobUrls = {};
  let idb = null;
  function idbOpen() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('local-moments-photos', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('photos');
        r.onsuccess = () => { idb = r.result; res(); };
        r.onerror = () => res();
      } catch (e) { res(); }
    });
  }
  function idbPut(k, blob) {
    return new Promise(res => {
      if (!idb) return res(false);
      try { const tx = idb.transaction('photos', 'readwrite'); tx.objectStore('photos').put(blob, k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); }
    });
  }
  function idbLoadAll() {
    return new Promise(res => {
      if (!idb) return res();
      try {
        const st = idb.transaction('photos').objectStore('photos'), rq = st.openCursor();
        rq.onsuccess = () => { const c = rq.result; if (c) { blobUrls[c.key] = URL.createObjectURL(c.value); c.continue(); } else res(); };
        rq.onerror = () => res();
      } catch (e) { res(); }
    });
  }
  const src = s => (s && s.startsWith('idb:') ? (blobUrls[s] || '') : s);
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const max = 1600, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        const cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        cv.toBlob(b => (b ? res(b) : rej()), 'image/jpeg', 0.85);
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(); };
      im.src = url;
    });
  }

  /* ---------- Navigation ---------- */
  const tabKey = () => S.mode + ':' + S.tab[S.mode];
  const stk = () => { const k = tabKey(); if (!S.stacks[k] || !S.stacks[k].length) S.stacks[k] = [{ v: S.tab[S.mode], p: {} }]; return S.stacks[k]; };
  const cur = () => { const s = stk(); return s[s.length - 1]; };
  const saveScroll = () => { const v = document.getElementById('view'); if (v && cur()) cur().sc = v.scrollTop; };
  function go(v, p) { saveScroll(); stk().push({ v, p: p || {} }); S.sheet = null; navAnim = 'push'; }
  function back() { const s = stk(); if (s.length > 1) s.pop(); S.sheet = null; navAnim = 'pop'; }
  function setTab(t) { S.tab[S.mode] = t; S.sheet = null; navAnim = 'fade'; }
  function openIn(tab, v, p) { setTab(tab); S.stacks[tabKey()] = [{ v: tab, p: {} }]; if (v) stk().push({ v, p: p || {} }); }

  /* ---------- Daten ---------- */
  const allOffers = () => C.offers.concat(S.myOffers);
  const offer = id => allOffers().find(o => o.id === id);
  const oStatus = o => S.offerSt[o.id] || o.status || 'published';
  const LANGS = () => [['de', L('Deutsch', 'German')], ['en', L('Englisch', 'English')], ['it', L('Italienisch', 'Italian')], ['fr', L('Französisch', 'French')], ['es', L('Spanisch', 'Spanish')]];
  const langNames = a => (a || []).map(k => (LANGS().find(x => x[0] === k) || [k, k])[1]).join(', ');
  function meHost() {
    const m = S.me, h = m.host || {}, full = [h.first, h.last].filter(Boolean).join(' ') || m.name || L('Du', 'You');
    return Object.assign({}, h, { id: 'me', name: full, first: h.first || full.split(' ')[0], role: h.role || L('Gastgeber*in', 'Host'), place: h.place || m.home, since: '2026', status: h.status || 'none', bio: h.bio || '', langs: langNames(h.langs) || L('Deutsch', 'German'), docs: h.docs || {}, scope: L('Identität und Nachweise geprüft', 'Identity and documents verified') });
  }
  function host(id) {
    if (id === 'me') return meHost();
    const h = C.hosts.find(x => x.id === id);
    return Object.assign({}, h, { status: S.hostSt[id] || h.status });
  }
  const hostOk = h => h.status === 'approved' || h.status === 'community';
  const meIsHost = () => ['approved', 'community'].includes(meHost().status);
  const hasLive = id => allOffers().some(o => o.host === id && oStatus(o) === 'published');
  const visible = o => oStatus(o) === 'published' && hostOk(host(o.host)) && !(o.fill && S.hideFill);
  const visibleOffers = () => allOffers().filter(visible);
  const AREA = () => (C.areas || []).find(a => a.id === S.area);
  const areaName = a => (en() && a.id === 'ost' ? 'Füssen & East Allgäu' : a.name);
  // Umkreis: Ort oder (nur auf Wunsch) GPS-Standort + Radius. Entfernung wird nur auf dem Gerät berechnet.
  const XGEO = { 'Seeg': [47.654, 10.607], 'Hopfen am See': [47.603, 10.677], 'Lechbruck': [47.701, 10.8], 'Obergünzburg': [47.845, 10.418], 'Altusried': [47.806, 10.215], 'Oy-Mittelberg': [47.633, 10.425], 'Oberstaufen': [47.556, 10.023], 'Fischen': [47.457, 10.271], 'Rettenberg': [47.574, 10.296], 'Balderschwang': [47.468, 10.093], 'Riezlern (Kleinwalsertal)': [47.358, 10.188] };
  const PGEO = () => Object.assign({}, XGEO, C.places);
  const RADII = [5, 10, 25, 50];
  const LOC = () => (S.loc && (S.loc.geo || PGEO()[S.loc.place]) ? S.loc : null);
  const locCenter = () => { const l = LOC(); return l ? (l.geo || PGEO()[l.place]) : null; };
  const kmBetween = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dLa = r(b[0] - a[0]), dLo = r(b[1] - a[1]); const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const kmOf = o => { const c = locCenter(); return c ? kmBetween(c, geoOf(o)) : null; };
  const kmTxt = o => { const k = kmOf(o); return k == null ? '' : k < 1 ? L('unter 1 km', 'under 1 km') : `${Math.round(k)} km`; };
  const locName = () => { const l = LOC(); return !l ? '' : l.geo ? L('Dein Standort', 'Your location') : l.place; };
  const locIn = () => { const l = LOC(); return !l ? RG().in : l.geo ? L('in deiner Nähe', 'near you') : L(`rund um ${l.place}`, `around ${l.place}`); };
  const inRadius = o => { const l = LOC(); return !l || !l.r || kmOf(o) <= l.r; };
  const homeTop = () => { S.mapSel = null; };
  const guestOffers = () => { const l = LOC(); if (l) return visibleOffers().filter(inRadius).sort((a, b) => kmOf(a) - kmOf(b)); const a = AREA(); return a ? visibleOffers().filter(o => a.places.includes(o.place)) : visibleOffers(); };

  const areaOf = o => (C.areas || []).find(a => a.places.includes(o.place));
  const soonOf = o => { const a = areaOf(o); return a && a.from ? a : null; };
  function ruleDate(r, o) {
    if (r.abs) return parse(r.abs);
    let start = addD(today(), 1);
    const sa = o && soonOf(o); if (sa && parse(sa.from) > start) start = parse(sa.from);
    return addD(start, ((r.w - start.getDay() + 7) % 7) + 7 * (r.k || 0));
  }
  function occInfo(x) {
    const mine = S.bookings.filter(b => b.occ === x.key && b.status === 'active');
    const taken = x.base + mine.reduce((s, b) => s + b.persons, 0);
    const st = S.occSt[x.key] || {};
    const cancelled = st.s === 'cancelled';
    return { mine, taken, free: Math.max(0, x.o.max - taken), cancelled, reason: st.reason, sure: !cancelled && (st.s === 'confirmed' || taken >= x.o.min), hostConfirmed: st.s === 'confirmed' };
  }
  function occs(o, all) {
    const t = today();
    return (o.dates || []).concat(S.extraDates[o.id] || []).map(r => {
      const d = ruleDate(r, o);
      return { o, key: o.id + '@' + iso(d) + '@' + r.t, d, t: r.t, te: r.te, base: r.taken || 0 };
    }).filter(x => all || x.d >= t).sort((a, b) => a.d - b.d || a.t.localeCompare(b.t)).map(x => Object.assign(x, occInfo(x)));
  }
  const occByKey = key => { const o = offer(key.split('@')[0]); return o && occs(o, true).find(x => x.key === key); };
  const nextOcc = o => occs(o).find(x => !x.cancelled && x.free > 0);

  function bStatus(b) {
    const x = occByKey(b.occ), hf = x ? host(x.o.host).first : '';
    if (b.status === 'cancelled') return { c: 'bad', l: L('Storniert', 'Cancelled'), long: L('Du hast diese Buchung storniert.', 'You cancelled this booking.') };
    if (b.status === 'host_cancelled') return { c: 'bad', l: L('Abgesagt', 'Called off'), long: L(`Der Termin wurde abgesagt${x && x.reason ? ': „' + x.reason + '“' : '.'} Du musst nichts bezahlen.`, `This date was called off${x && x.reason ? ': “' + x.reason + '”' : '.'} You don’t pay anything.`) };
    if (!x || x.d < today()) return { c: '', l: L('Vergangen', 'Past'), long: L('Dieser Termin liegt in der Vergangenheit.', 'This date is in the past.') };
    if (x.sure) return { c: 'ok', l: L('Findet statt', 'Confirmed'), long: x.hostConfirmed && x.taken < x.o.min ? L(`${hf} hat bestätigt: Der Termin findet statt.`, `${hf} has confirmed: this date is going ahead.`) : L('Die Mindestzahl ist erreicht – der Termin findet statt.', 'The minimum group size has been reached – this date is going ahead.') };
    return { c: 'warn', l: L('Reserviert', 'Reserved'), long: L(`Dein Platz ist reserviert. Der Termin findet ab ${x.o.min} Teilnehmenden statt (aktuell ${x.taken}). Wird die Zahl nicht erreicht, sagt ${hf} spätestens 24 Stunden vorher ab – dann zahlst du nichts.`, `Your spot is reserved. This date goes ahead with at least ${x.o.min} participants (currently ${x.taken}). If that isn’t reached, ${hf} will call it off at least 24 hours before – and you pay nothing.`) };
  }
  const upcoming = () => S.bookings.filter(b => { const x = occByKey(b.occ); return b.status === 'active' && x && x.d >= today(); }).sort((a, b) => occByKey(a.occ).d - occByKey(b.occ).d);

  // Kategorie-Motiv für Angebote ohne eigenes Foto: Markenfarbe je Kategorie, feines Linien-Icon, Bergsilhouette und Goldbogen
  const MOTIF = { genuss: ['#5b2f2b', '#f3dcc8'], kochen: ['#6a4024', '#f6e3c6'], kreativ: ['#36465a', '#eadcc4'], kultur: ['#2e3a55', '#ecd9ae'], wandern: ['#224033', '#f1e4c8'],
    natur: ['#3e5935', '#efe6c9'], familie: ['#7a5a2a', '#fbeacb'], yoga: ['#4a5a51', '#f0e6d4'], rad: ['#2b494e', '#e9dfc7'], huette: ['#4b3a2e', '#f3ead8'], gemeinschaft: ['#224033', '#f3ead8'] };
  function coverOf(o) {
    const c = o.cover || {}, tag = (o.tags || []).find(t => MOTIF[t]), it = tag && interest(tag);
    const [bg, fg] = c.bg ? [c.bg, c.fg] : MOTIF[tag] || ['#224033', '#f1e4c8'];
    const label = T(o, 'cover') && typeof T(o, 'cover') === 'string' ? T(o, 'cover') : c.label;
    return { icon: c.icon || (it && it.icon) || 'sparkles', bg, fg, label, cat: it ? intLabel(it) : '' };
  }
  const motif = c => `<div class="cover motif" style="--cbg:${c.bg};--cfg:${c.fg}"><svg class="mtn" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path class="m2" d="M0 60V38l22-12 16 9 26-22 22 17 18-10 30 22 20-12 46 20v10z"/><path d="M0 60V46l30-16 18 10 28-20 26 19 22-9 34 20 20-8 22 12v6z"/></svg><svg class="garc" viewBox="0 0 64 16" aria-hidden="true"><path d="M4 13Q32-1 60 13Q32 6 4 13Z"/></svg>${ic(c.icon)}<span class="cl">${esc(c.cat || c.label || '')}</span></div>`;
  function photos(o) {
    const imgs = (o.imgs || []).map(src).filter(Boolean);
    if (imgs.length) return imgs.map((s, i) => `<img src="${s}" alt="" draggable="false" ${i ? 'loading="lazy"' : ''} decoding="async">`).join('');
    return motif(coverOf(o));
  }
  function thumb(o) {
    const s = o.imgs && o.imgs[0] && src(o.imgs[0]);
    if (s) return `<img src="${s}" alt="" loading="lazy" decoding="async">`;
    const c = coverOf(o);
    return `<div class="mini" style="background:${c.bg};color:${c.fg}">${ic(c.icon)}</div>`;
  }
  const dots = n => n > 1 ? `<div class="dots">${Array.from({ length: n }, (_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : '';
  const priceLine = o => o.price ? `<b>${eur(o.price)}</b> ${L('pro Person', 'per person')}` : `<b class="free">${L('Kostenlos', 'Free')}</b> · ${o.tip ? `<span class="tipchip">${ic('hand-heart')}${L('Hutkasse', 'Tip jar')}</span>` : L('offenes Treffen', 'open meetup')}`;

  function card(o, noAct) {
    const n = nextOcc(o), fav = S.favs.includes(o.id), h = host(o.host);
    const badge = o.price === 0 ? L('Kostenlos', 'Free') : soonOf(o) ? L('Ab Sommer 2027', 'From summer 2027') : o.season ? L('Sommer 2027', 'Summer 2027') : (n && n.free <= 3) ? L(`Noch ${seats(n.free)}`, `${seats(n.free)} left`) : '';
    return `<div class="card" ${noAct ? '' : `data-a="open" data-id="${o.id}" role="button" tabindex="0"`}>
      <div class="ph"><div class="slides">${photos(o)}</div>${dots((o.imgs || []).length)}
        ${badge ? `<span class="badge">${badge}</span>` : ''}
        ${noAct ? '' : `<button class="heart ${fav ? 'on' : ''}" data-a="fav" data-id="${o.id}" aria-label="${L('Merken', 'Save')}">${ic('heart')}</button>`}</div>
      <div class="meta"><div class="l1"><span>${esc(T(o, 'title'))}</span><span class="new">${L('Neu', 'New')}</span></div>
        <div class="l2">${esc(o.place)}${LOC() ? ' · ' + kmTxt(o) : ''} · ${durTxt(o.dur)} · ${L('mit', 'with')} ${esc(h.first)}</div>
        <div class="l2">${n ? when(n) : L('Zurzeit keine freien Termine', 'No dates available right now')}</div>
        <div class="l3">${priceLine(o)}</div></div></div>`;
  }

  /* ---------- Suche & Kategorien ---------- */
  const CATS = () => [
    { id: 'foryou', l: L('Für dich', 'For you'), p: 'explore' },
    { id: 'week', l: L('Diese Woche', 'This week'), p: 'events' }, { id: 'genuss', l: L('Genuss', 'Food & wine'), p: 'genuss' },
    { id: 'wandern', l: L('Wandern', 'Hiking'), p: 'wandern' }, { id: 'rad', l: L('Rad', 'Biking'), p: 'biken' },
    { id: 'kreativ', l: L('Kreativ', 'Crafts'), p: 'kreativ' }, { id: 'kochen', l: L('Kochen', 'Cooking'), p: 'kochen' },
    { id: 'kultur', l: L('Kultur', 'Culture'), p: 'musik' }, { id: 'yoga', l: L('Yoga', 'Yoga'), p: 'yoga' }, { id: 'familie', l: L('Familie', 'Family'), p: 'familie' },
    { id: 'free', l: L('Treffen', 'Meetups'), p: 'community' },
  ];
  /* Startseite: wenige, verständliche Themen statt vieler Kategorie-Symbole (Feinfilter in der Suche) */
  const THEMES = () => [
    { id: 'foryou', l: L('Alle', 'All') },
    { id: 't-genuss', l: L('Genuss', 'Food & drink'), tags: ['genuss', 'kochen', 'huette'], img: 'img/kaeserei.jpg' },
    { id: 't-draussen', l: L('Draußen', 'Outdoors'), tags: ['wandern', 'natur', 'rad'], img: 'img/bergtour-gruppe.jpg' },
    { id: 't-handwerk', l: L('Handwerk', 'Crafts'), tags: ['kreativ'], img: 'img/toepfern-2.jpg' },
    { id: 't-kultur', l: L('Kultur & Yoga', 'Culture & yoga'), tags: ['kultur', 'yoga'], img: 'img/gitarre.jpg' },
    { id: 'free', l: L('Treffen', 'Meetups') },
  ];
  const theme = id => THEMES().find(t => t.id === id);
  const interest = id => C.interests.find(i => i.id === id);
  const intLabel = i => (en() && EN.interests && EN.interests[i.id]) || i.label;
  function tagMatch(o, t) {
    if (t === 'free') return o.price === 0;
    if (t && t.startsWith('t-')) { const th = theme(t); return !!th && th.tags.some(x => o.tags.includes(x)); }
    if (t === 'week') return occs(o).some(x => !x.cancelled && days(x.d) <= 7);
    if (t === 'gemeinschaft') return o.type === 'meet' || o.tags.includes(t);
    return o.tags.includes(t);
  }
  function whenMatch(d, w) {
    if (!w) return true;
    const n = days(d);
    if (w === 'today') return n === 0;
    if (w === 'tomorrow') return n === 1;
    if (w === 'week') return n <= 7;
    if (w === 'weekend') { const t = today(); const toSun = (7 - t.getDay()) % 7; return n <= toSun && [5, 6, 0].includes(d.getDay()); }
    if (w.startsWith('m:')) return w.slice(2) === iso(d).slice(0, 7);
    return true;
  }
  function whenLabel(w) {
    if (!w) return L('Jederzeit', 'Any time');
    const m = { today: L('Heute', 'Today'), tomorrow: L('Morgen', 'Tomorrow'), weekend: L('Dieses Wochenende', 'This weekend'), week: L('Nächste 7 Tage', 'Next 7 days') }[w];
    if (m) return m;
    const [y, mo] = w.slice(2).split('-').map(Number); return MONL[S.lang][mo - 1] + (y !== today().getFullYear() ? ' ' + y : '');
  }
  const matchQ = (o, q) => (!q.what || tagMatch(o, q.what)) && (!q.where || o.place === q.where) &&
    occs(o).some(x => !x.cancelled && x.free >= (q.who || 1) && whenMatch(x.d, q.when));
  const results = () => guestOffers().filter(o => S.q ? matchQ(o, S.q) : S.cat === 'foryou' ? true : tagMatch(o, S.cat));
  const monthsAvail = () => { const s = new Set(); guestOffers().forEach(o => occs(o).forEach(x => s.add(iso(x.d).slice(0, 7)))); return [...s].sort(); };
  function qSummary(q) {
    const parts = [q.where || L('Überall', 'Anywhere'), whenLabel(q.when), persons(q.who || 1)];
    if (q.what) { const c = CATS().find(c => c.id === q.what); const i = interest(q.what); parts.unshift(c ? c.l : i ? intLabel(i) : ''); }
    return parts.join(' · ');
  }

  /* ---------- Karte (vereinfacht) ---------- */
  const proj = p => { const [lat, lon] = C.places[p]; return [((lon - 10.17) / 0.66) * 100, ((47.93 - lat) / 0.6) * 100]; };
  function mapSvg(hi) {
    const P = n => proj(n).map(v => v.toFixed(1)).join(',');
    const roads = [['Kaufbeuren', 'Marktoberdorf'], ['Marktoberdorf', 'Füssen'], ['Kempten', 'Kaufbeuren'], ['Kempten', 'Immenstadt'], ['Immenstadt', 'Sonthofen'], ['Sonthofen', 'Oberstdorf'], ['Kempten', 'Nesselwang'], ['Nesselwang', 'Pfronten'], ['Pfronten', 'Füssen'], ['Füssen', 'Schwangau'], ['Wertach', 'Nesselwang'], ['Sonthofen', 'Bad Hindelang'], ['Bad Hindelang', 'Wertach'], ['Marktoberdorf', 'Kempten']];
    const towns = Object.keys(C.places).map(n => { const [x, y] = proj(n); return `<circle cx="${x}" cy="${y}" r="${n === hi ? 1.6 : 0.9}" fill="${n === hi ? '#17332d' : '#7d8a80'}"/>`; }).join('');
    return `<svg class="map" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="mtn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9efe7" stop-opacity="0"/><stop offset="1" stop-color="#cdd8cc"/></linearGradient></defs>
      <rect width="100" height="100" fill="#eaf0e8"/>
      <path d="M0 78 C15 70 25 82 40 74 S65 80 80 70 S95 74 100 68 L100 100 L0 100Z" fill="url(#mtn)"/>
      <path d="M0 88 C12 84 22 92 38 86 S60 92 76 84 S92 88 100 82 L100 100 L0 100Z" fill="#c4d1c2" opacity=".7"/>
      <ellipse cx="${proj('Füssen')[0] + 1.5}" cy="${proj('Füssen')[1] - 6}" rx="3.2" ry="5" fill="#b9d3e3"/>
      <ellipse cx="${proj('Immenstadt')[0] - 4}" cy="${proj('Immenstadt')[1]}" rx="3.5" ry="1.4" fill="#b9d3e3"/>
      <ellipse cx="${proj('Wertach')[0] + 2}" cy="${proj('Wertach')[1] - 1.5}" rx="1.6" ry="1.2" fill="#b9d3e3"/>
      ${roads.map(([a, b]) => `<polyline points="${P(a)} ${P(b)}" fill="none" stroke="#ffffff" stroke-width="3" vector-effect="non-scaling-stroke"/>`).join('')}
      ${towns}</svg>`;
  }
  function townLabels(hi) {
    return Object.keys(C.places).map(n => { const [x, y] = proj(n); const nx = n === 'Schwangau' ? 34 : 0; return `<span class="town ${n === hi ? 'hi' : ''}" style="left:calc(${x}% + ${nx}px);top:${y}%">${n}</span>`; }).join('');
  }

  /* ---------- Echte Karte (Leaflet, OpenStreetMap-Daten) ---------- */
  const LF = () => window.L;
  const hasL = () => typeof window.L !== 'undefined' && !!C.map;
  const geoOf = o => o.geo || C.places[o.place] || [47.6, 10.5];
  const MAPS = {}, DRAW = {};
  function getMap(kind) {
    if (MAPS[kind]) return MAPS[kind];
    const el = document.createElement('div'); el.className = 'lmap'; el.style.cssText = 'position:absolute;top:0;right:0;bottom:0;left:0';
    const still = kind === 'detail';
    const map = LF().map(el, { zoomControl: false, attributionControl: true, dragging: !still, scrollWheelZoom: !still, touchZoom: !still, doubleClickZoom: !still, boxZoom: !still, keyboard: !still, tap: false, zoomSnap: 0.25, zoomDelta: 1 });
    LF().tileLayer(C.map.tiles, { attribution: C.map.attr.replace('-Mitwirkende', L('-Mitwirkende', ' contributors')), maxZoom: 19 }).addTo(map);
    map.attributionControl.setPrefix(false);
    if (!still) LF().control.zoom({ position: 'bottomright' }).addTo(map);
    return (MAPS[kind] = { el, map, layer: LF().layerGroup().addTo(map), sig: null });
  }
  function mountMaps() {
    if (!hasL()) return;
    $app.querySelectorAll('[data-map]').forEach(hostEl => {
      const kind = hostEl.dataset.map, m = getMap(kind);
      hostEl.appendChild(m.el); m.map.invalidateSize(false);
      try { DRAW[kind](m, hostEl.dataset); } catch (e) { /* Karte bleibt leer */ }
    });
  }
  const pinIcon = (html, cls, title) => LF().divIcon({ className: 'pinwrap', html: `<span class="pin ${cls || ''}"${title ? ` title="${title}" aria-label="${title}"` : ''}>${html}</span>`, iconSize: null });
  const dotIcon = () => LF().divIcon({ className: 'pinwrap', html: `<span class="mpin">${ic('map-pin')}</span>`, iconSize: null });
  const mapList = () => (S.q ? guestOffers().filter(o => matchQ(o, S.q)) : results());
  const priceTag = o => (o.price ? eur(o.price) : L('Kostenlos', 'Free'));
  DRAW.explore = m => {
    const list = mapList(), sig = list.map(o => o.id).join();
    if (!m.init) {
      m.init = true;
      m.map.on('zoomend', () => DRAW.pins(m));
      m.map.on('click', () => { if (S.mapSel) { S.mapSel = null; render(); } });
    }
    const c = locCenter(), lr = LOC() && LOC().r, lk = c ? c.join() + ':' + lr : '';
    if (m.lk !== lk) { m.lk = lk; m.sig = null; if (m.circ) { m.circ.remove(); m.circ = null; } if (c && lr) m.circ = LF().circle(c, { radius: lr * 1000, color: '#17332d', weight: 1.5, opacity: .55, fillColor: '#c9a35c', fillOpacity: .08, interactive: false }).addTo(m.map); }
    if (m.sig !== sig && m.circ) { m.sig = sig; const dLa = lr / 111, dLo = lr / (111 * Math.cos(c[0] * Math.PI / 180)); m.map.fitBounds([[c[0] - dLa, c[1] - dLo], [c[0] + dLa, c[1] + dLo]], { paddingTopLeft: [24, 110], paddingBottomRight: [24, 70] }); }
    if (m.sig !== sig) { m.sig = sig; if (list.length) m.map.fitBounds(LF().latLngBounds(list.map(geoOf)), { paddingTopLeft: [24, 110], paddingBottomRight: [24, 70], maxZoom: 12 }); else m.map.setView([47.62, 10.5], 9); }
    DRAW.pins(m);
  };
  DRAW.pins = m => {
    m.layer.clearLayers();
    const map = m.map, list = mapList(), z = map.getZoom(), R = 58;
    // Pins, die sich auf dem Bildschirm überlappen würden, werden zusammengefasst (Abstand in Pixeln).
    const groups = [];
    list.forEach(o => {
      const pt = map.latLngToLayerPoint(geoOf(o));
      const g = groups.find(g => Math.abs(g.pt.x - pt.x) < R && Math.abs(g.pt.y - pt.y) < R * 0.5);
      if (g) { g.l.push(o); g.pts.push(pt); } else groups.push({ pt, pts: [pt], l: [o] });
    });
    groups.forEach(g => {
      const l = g.l, one = l.length === 1, on = l.some(o => o.id === S.mapSel);
      const ll = one ? geoOf(l[0]) : LF().latLngBounds(l.map(geoOf)).getCenter();
      const mk = LF().marker(ll, { icon: one ? pinIcon(priceTag(l[0]), on ? 'on' : '') : pinIcon(String(l.length), 'cl' + (on ? ' on' : ''), offersN(l.length)), riseOnHover: true, zIndexOffset: on ? 500 : 0 }).addTo(m.layer);
      mk.on('click', e => {
        LF().DomEvent.stopPropagation(e);
        if (one) { S.mapSel = l[0].id; render(); return; }
        const bb = LF().latLngBounds(l.map(geoOf));
        if (z >= 15 || bb.getNorthEast().distanceTo(bb.getSouthWest()) < 30) { S.mapSel = l[0].id; render(); }
        else { const fz = Math.min(map.getBoundsZoom(bb.pad(0.6)), 17); map.setView(bb.getCenter(), Math.max(fz, z + 2)); }
      });
    });
  };
  DRAW.detail = (m, d) => {
    const o = offer(d.id); if (!o) return;
    m.layer.clearLayers(); m.map.setView(geoOf(o), 13, { animate: false });
    LF().marker(geoOf(o), { icon: dotIcon(), interactive: false }).addTo(m.layer);
  };
  DRAW.pick = m => {
    const w = S.wiz; if (!w) return;
    const center = w.geo || C.places[w.place];
    if (!m.init) {
      m.init = true;
      m.map.on('click', e => { if (!S.wiz) return; S.wiz.geo = [+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)]; save(); DRAW.pick(m); });
    }
    if (m.place !== w.place || !w.geo) { m.map.setView(center, w.geo ? 15 : 13, { animate: false }); m.place = w.place; }
    m.layer.clearLayers();
    const mk = LF().marker(center, { icon: dotIcon(), draggable: true }).addTo(m.layer);
    mk.on('dragend', () => { const ll = mk.getLatLng(); S.wiz.geo = [+ll.lat.toFixed(5), +ll.lng.toFixed(5)]; save(); DRAW.pick(m); });
    const hint = $app.querySelector('#pickhint');
    if (hint) hint.innerHTML = w.geo ? `${ic('circle-check')} ${L('Treffpunkt gesetzt – du kannst die Markierung noch verschieben.', 'Meeting point set – you can still move the marker.')}` : L('Tippe auf die Karte oder ziehe die Markierung an den genauen Treffpunkt.', 'Tap the map or drag the marker to the exact meeting point.');
  };

  /* ---------- Bausteine ---------- */
  const MARK = '<svg class="mark" viewBox="5 9 54 46" aria-hidden="true"><path class="m-pin" fill="currentColor" fill-rule="evenodd" d="M32 47.5C25.2 39.4 19 33 19 24.2a13 13 0 0 1 26 0C45 33 38.8 39.4 32 47.5ZM22.2 30.5L28 23.5L30.6 26.4L34.6 21L41.8 30.5Z"/><path class="m-arc" fill="#c6a46a" d="M9 53.5Q32 41 55 53.5Q32 46.2 9 53.5Z"/></svg>';
  const logo = cls => `<span class="logo ${cls || ''}">${MARK}<b>Local Moments</b><em>Beta</em></span>`;
  const claim = () => (en() && EN.claim) || C.brand.claim;
  const greeting = () => { const h = new Date().getHours(); return h >= 5 && h < 11 ? L('Guten Morgen', 'Good morning') : h >= 11 && h < 18 ? L('Guten Tag', 'Good afternoon') : L('Guten Abend', 'Good evening'); };
  const topbar = (title, right, line) => `<div class="topbar ${line ? 'line' : ''}"><button class="iconbtn" data-a="back" aria-label="${L('Zurück', 'Back')}">${ic('chevron-left')}</button><div class="t">${esc(title || '')}</div>${right || '<span class="spacer"></span>'}</div>`;
  const empty = (icon, t, p, btn) => `<div class="empty">${icon[0] === '@' ? `<img class="eimg" src="img/li/${({ chat: 'community', heart: 'bookmark', host: 'gastgeber', ticket: 'events' })[icon.slice(1)] || icon.slice(1)}.png" alt="">` : `<div class="ei">${ic(icon)}</div>`}<h2>${t}</h2><p>${p}</p>${btn || ''}</div>`;
  const avatar = (h, cls) => `<div class="avatar ${cls || ''} ${h.id === 'me' ? 'c2' : h.status === 'community' ? 'c1' : ''}">${h.photo && src(h.photo) ? `<img src="${src(h.photo)}" alt="">` : initial(h.first || h.name)}${h.status === 'approved' ? `<span class="chk">${ic('check')}</span>` : ''}</div>`;
  function field(label, bind, val, o) {
    o = o || {};
    const err = o.err ? `<span class="e">${o.err}</span>` : '';
    const inp = o.area ? `<textarea data-bind="${bind}" placeholder="${esc(o.ph || '')}" ${o.max ? `maxlength="${o.max}"` : ''}>${esc(val)}</textarea>`
      : o.opts ? `<select data-bind="${bind}">${o.opts.map(x => { const v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`
        : `<input data-bind="${bind}" type="${o.type || 'text'}" value="${esc(val)}" placeholder="${esc(o.ph || '')}" ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.ac ? `autocomplete="${o.ac}"` : ''} ${o.min != null ? `min="${o.min}"` : ''}>`;
    return `<label class="field ${o.err ? 'err' : ''}"><span>${label}</span>${inp}${o.hint ? `<small>${o.hint}</small>` : ''}${err}</label>`;
  }
  const stepper = (val, a, min, max) => `<div class="stepper"><button data-a="${a}" data-d="-1" ${val <= min ? 'disabled' : ''} aria-label="${L('Weniger', 'Fewer')}">${ic('minus')}</button><b>${val}</b><button data-a="${a}" data-d="1" ${val >= max ? 'disabled' : ''} aria-label="${L('Mehr', 'More')}">${ic('plus')}</button></div>`;
  const statusPill = st => ({ published: `<span class="pill ok">${L('Online', 'Live')}</span>`, pending: `<span class="pill warn">${L('In Prüfung', 'In review')}</span>`, rejected: `<span class="pill bad">${L('Abgelehnt', 'Declined')}</span>`, paused: `<span class="pill">${L('Pausiert', 'Paused')}</span>`, review: `<span class="pill warn">${L('Gemeldet – pausiert', 'Reported – paused')}</span>`, suspended: `<span class="pill bad">${L('Gesperrt', 'Suspended')}</span>` }[st] || '');
  function occPill(x) {
    if (x.cancelled) return `<span class="pill bad">${L('Abgesagt', 'Called off')}</span>`;
    if (x.d < today()) return `<span class="pill">${L('Vergangen', 'Past')}</span>`;
    if (x.sure) return `<span class="pill ok">${L('Findet statt', 'Confirmed')}</span>`;
    return `<span class="pill warn">${L(`Noch ${x.o.min - x.taken} bis Mindestzahl`, `${x.o.min - x.taken} more needed`)}</span>`;
  }
  function occRow(x) {
    const pct = Math.min(100, x.taken / x.o.max * 100), mk = x.o.min / x.o.max * 100;
    return `<button class="occ" data-a="hocc" data-key="${esc(x.key)}"><div class="between"><b>${esc(T(x.o, 'title'))}</b>${ic('chevron-right')}</div>
      <div class="muted small">${fD(x.d)} · ${timeRange(x)}</div>
      <div class="bar"><i style="width:${pct}%"></i><span class="mk" style="left:${mk}%"></span></div>
      <div class="between small" style="margin-top:6px"><span>${L(`${x.taken} von ${x.o.max} Plätzen · ab ${x.o.min}`, `${x.taken} of ${x.o.max} spots · min. ${x.o.min}`)}</span>${occPill(x)}</div></button>`;
  }
  function sampleGuests(x) {
    // Bereits belegte Plätze als Beispiel-Gäste (Gruppen à 1–2 Personen)
    const out = []; let left = x.base, i = 0, seed = 0;
    for (const ch of x.key) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
    while (left > 0) { const n = left >= 2 && (seed + i) % 3 !== 0 ? 2 : 1; out.push({ name: C.guests[(seed + i * 5) % C.guests.length], persons: n }); left -= n; i++; }
    return out;
  }

  /* =========================================================
     ANSICHTEN – GAST
     ========================================================= */
  const V = {};

  /* Startbühne: Vollbild-Fotos im Wechsel, Claim, Suche – Animation läuft über Neuzeichnungen hinweg weiter */
  const HERO_T0 = Date.now(), HERO_STEP = 6;
  let heroIntro = true;
  // Kleine WebP-Varianten (1000 px fürs Handy, 1800 px für Tablet/Desktop); eine Ebene wird erst sichtbar, wenn ihr Bild fertig dekodiert ist.
  const HERO_W = matchMedia('(max-width: 600px)').matches ? 1000 : 1800;
  const HERO = () => ['splash', 'kaeserei', 'gipfel-sonnenaufgang', 'drechseln'].map(n => [`img/hero/${n}-${HERO_W}.webp`]);
  const heroReady = new Set();
  HERO().forEach(([src], i) => setTimeout(() => {
    const im = new Image(); im.src = src;
    const done = () => { heroReady.add(src); document.querySelectorAll('.hh-img').forEach(e => { if (e.dataset.src === src) e.classList.add('ld'); }); };
    (im.decode ? im.decode() : Promise.reject()).then(done, () => { im.onload = done; if (im.complete) done(); });
  }, i ? 600 + i * 400 : 0));
  function homeHero(region, pill) {
    const list = HERO(), cyc = list.length * HERO_STEP, el = ((Date.now() - HERO_T0) / 1000) % cyc;
    const dl = i => `animation-delay:${(i * HERO_STEP - el - 1).toFixed(2)}s;animation-duration:${cyc}s`;
    const intro = heroIntro && !splashOn ? 'intro' : ''; heroIntro = false;
    return `<section class="homehero ${intro}">
      <div class="hh-bg" aria-hidden="true" data-keep>${list.map((x, i) => `<div class="hh-img ${heroReady.has(x[0]) ? 'ld' : ''}" data-src="${x[0]}" style="background-image:url(${x[0]});${dl(i)}"></div>`).join('')}</div>
      <div class="hh-shade" aria-hidden="true"></div>
      <div class="hh-top"><button class="logobtn" data-a="goHome" aria-label="${L('Zur Startseite', 'Go to home')}">${logo('light')}</button></div>
      <div class="hh-body">
        <h1>${greeting()}${S.me.name ? ', ' + esc(S.me.name) : ''}</h1>
        <button class="hh-loc ${LOC() ? 'on' : ''}" data-a="sheet" data-k="region">${ic(LOC() && LOC().geo ? 'navigation' : 'map-pin')}<span>${LOC() ? esc(locIn().replace(/^./, c => c.toUpperCase())) + (LOC().r ? ` · ${LOC().r} km` : '') : L('In deiner Nähe', 'Near you')}</span><b>${LOC() ? L('Ändern', 'Change') : L('Umkreis', 'Radius')}</b></button>
        <div class="hh-search">${pill}</div>
      </div>
      <button class="hh-down" data-a="heroDown">${L('Entdecken', 'Explore')}${ic('chevron-down')}</button></section>`;
  }

  V.explore = () => {
    const q = S.q;
    const home = !q && S.cat === 'foryou';
    const region = `<button class="regionpill" data-a="sheet" data-k="region">${ic('map-pin')}<span class="rp-t">${esc(LOC() ? (LOC().r ? LOC().r + ' km' : locName()) : AREA() ? areaName(AREA()) : RG().name)}</span>${ic('chevron-down')}</button>`;
    const pill = `<button class="searchpill" data-a="search">${ic('search')}
      <div class="grow"><div class="s1">${q ? L('Deine Suche', 'Your search') : L('Was möchtest du erleben?', 'What would you like to do?')}</div><div class="s2">${q ? esc(qSummary(q)) : (LOC() ? esc(locName() + (LOC().r ? ' · ' + LOC().r + ' km' : '')) + L(' · Jederzeit · Personen', ' · Any time · Guests') : L('Überall · Jederzeit · Personen', 'Anywhere · Any time · Guests'))}</div></div>
      <span class="filt" ${q ? `data-a="clearQ" aria-label="${L('Suche löschen', 'Clear search')}"` : ''}>${ic(q ? 'x' : 'sliders-horizontal')}</span></button>`;
    let h = home ? homeHero(region, pill) : `<div class="tophead"><button class="logobtn" data-a="goHome" aria-label="${L('Zur Startseite', 'Go to home')}">${logo()}</button>${region}</div>`;
    h += `<div class="searchwrap ${home ? 'onhome' : ''}">${home ? '' : pill}
      ${q ? '<div style="height:12px"></div>' : `<div class="tchips" role="tablist">${THEMES().map(c => `<button class="tchip ${S.cat === c.id ? 'on' : ''}" role="tab" aria-selected="${S.cat === c.id}" data-a="cat" data-id="${S.cat === c.id && c.id !== 'foryou' ? 'foryou' : c.id}">${c.l}${S.cat === c.id && c.id !== 'foryou' ? ic('x') : ''}</button>`).join('')}</div>`}</div>`;
    if (!q && S.cat === 'foryou') h += forYou();
    else {
      const list = results();
      const label = q ? L('Ergebnisse', 'Results') : (theme(S.cat) || CATS().find(c => c.id === S.cat) || { l: '' }).l;
      h += `<div class="pad" style="padding-top:18px"><div class="muted small">${offersN(list.length)} · ${esc(label)}</div></div>`;
      h += list.length ? `<div class="list">${list.map(o => card(o)).join('')}</div>`
        : empty('@search', L('Nichts gefunden', 'Nothing found'), L('Probiere einen anderen Zeitraum oder Ort.', 'Try a different date or place.'), `<button class="btn out" data-a="clearQ">${L('Suche zurücksetzen', 'Reset search')}</button>`);
    }
    h += '<div style="height:80px"></div>';
    return { h, after: `<button class="fab ${home ? 'lazy' : ''}" data-a="go" data-v="map">${ic('map')} ${L('Karte', 'Map')}</button>` };
  };
  function shelf(title, sub, list, more, area) {
    if (!list.length) return '';
    const btn = area ? `<button data-a="setArea" data-v="${area}">${L('Alle', 'See all')}</button>` : more ? `<button data-a="cat" data-id="${more}">${L('Alle', 'See all')}</button>` : '';
    return `<section class="shelf"><div class="head"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div>${btn}</div>
      <div class="hscroll">${list.map(o => card(o)).join('')}</div></section>`;
  }
  function forYou() {
    const all = guestOffers();
    let h = '';
    const nb = upcoming()[0];
    if (nb) {
      const x = occByKey(nb.occ), st = bStatus(nb);
      h += `<button class="nextbk" data-a="trip" data-id="${nb.id}">${thumb(x.o)}<div class="grow"><div class="k">${L('Deine nächste Buchung', 'Your next booking')}</div><div class="t">${esc(T(x.o, 'title'))}</div><div class="muted small">${when(x)} · ${persons(nb.persons)}</div></div><span class="pill ${st.c}">${st.l}</span></button>`;
    }
    // 1) Diese Woche – eine Reihe; Interessen und Empfehlungen bestimmen nur die Reihenfolge
    const ints = S.me.interests, feat = (C.featured || []).map(f => f.id);
    const rank = o => (ints.some(i => tagMatch(o, i)) ? 0 : 2) + (feat.includes(o.id) ? 0 : 1);
    const byDate = (a, b) => rank(a) - rank(b) || nextOcc(a).d - nextOcc(b).d;
    const IN = LOC() ? locIn() : AREA() ? 'in ' + areaName(AREA()) : RG().in;
    const l = LOC();
    if (l && l.r && all.length < 6) { const nx = RADII.find(r => r > l.r); h += `<div class="info lochint">${ic('map-pin')}<div>${all.length ? L(`Im Umkreis von ${l.r} km gibt es gerade ${offersN(all.length)}.`, `There ${all.length === 1 ? 'is' : 'are'} ${offersN(all.length)} within ${l.r} km right now.`) : L(`Im Umkreis von ${l.r} km ist gerade nichts los.`, `Nothing on within ${l.r} km right now.`)} <button class="linkbtn" data-a="setRadius" data-v="${nx || 0}">${nx ? L(`Auf ${nx} km erweitern`, `Widen to ${nx} km`) : L('Ganze Region zeigen', 'Show whole region')}</button></div></div>`; }
    const paid = all.filter(o => o.price > 0 && nextOcc(o));
    let week = paid.filter(o => occs(o).some(x => !x.cancelled && x.free > 0 && days(x.d) <= 7));
    if (week.length >= 3) h += shelf(L(`Diese Woche ${IN}`, `This week ${IN}`), L('Noch Plätze frei – spontan dabei sein', 'Spots still available – join spontaneously'), week.sort(byDate).slice(0, 10), 'week');
    else h += shelf(L(`Als Nächstes ${IN}`, `Coming up ${IN}`), L('Die nächsten freien Termine', 'The next available dates'), paid.sort((a, b) => nextOcc(a).d - nextOcc(b).d).slice(0, 10));
    // 2) Kostenlose Treffen  3) Nach Thema
    h += meetBlock(all) + themeTiles(all) + hostBand() + partnerBlock() + footLinks();
    return h;
  }
  function themeTiles(all) {
    const list = THEMES().filter(t => t.tags).map(t => Object.assign({ n: all.filter(o => tagMatch(o, t.id) && nextOcc(o)).length }, t)).filter(t => t.n);
    if (!list.length) return '';
    return `<section class="shelf"><div class="head"><div><h3>${L('Nach Thema entdecken', 'Explore by theme')}</h3></div></div>
      <div class="ttiles">${list.map(t => `<button class="ttile" data-a="cat" data-id="${t.id}"><img src="${t.img}" alt="" loading="lazy" decoding="async"><span class="tt"><b>${t.l}</b><span>${offersN(t.n)}</span></span></button>`).join('')}</div></section>`;
  }
  function meetBlock(all) {
    const list = all.filter(o => o.price === 0 && nextOcc(o)).sort((a, b) => nextOcc(a).d - nextOcc(b).d);
    return `<section class="shelf meetshelf"><div class="head"><div><h3>${L('Kostenlose Treffen', 'Free meetups')}</h3><p>${L('Offen für alle – einfach dazukommen', 'Open to everyone – just come along')}</p></div>${list.length ? `<button data-a="cat" data-id="free">${L('Alle', 'See all')}</button>` : ''}</div>
      ${list.length ? `<div class="hscroll">${list.map(o => card(o)).join('')}</div>` : ''}
      <button class="startlink" data-a="startBecome" data-t="privat">${ic('plus')}${L('Eigenes Treffen starten – kostenlos, ohne Gewerbe', 'Start your own meetup – free, no business needed')}</button></section>`;
  }
  function hostBand() {
    const hs = meHost().status;
    const btn = meIsHost() ? `<button class="btn" data-a="mode" data-m="host" data-as="me">${L('Zu deinem Gastgeber-Bereich', 'Go to your host area')}</button>`
      : hs === 'submitted' ? `<button class="btn" data-a="go" data-v="hostStatus">${L('Status deiner Bewerbung', 'Your application status')}</button>`
        : `<button class="btn" data-a="startBecome">${L('Gastgeber werden', 'Become a host')}</button>`;
    const pts = [L('Keine Provision in der Startphase', 'No commission during the launch phase'), L('Bezahlung direkt bei dir – vor Ort', 'Guests pay you directly, on site'), L('Persönlich geprüft und betreut', 'Personally verified and supported')];
    return `<section class="hostband"><div class="hb-txt"><span class="eyebrow">${L('Für Gastgeber', 'For hosts')}</span>
      <h3>${L('Teile, was du kannst', 'Share what you love')}</h3>
      <p>${L('Käserei, Werkstatt, Bergtour oder Kochkurs: Zeig Gästen und Menschen aus der Region, was das Allgäu ausmacht.', 'Dairy, workshop, mountain tour or cooking class: show visitors and locals what makes the Allgäu special.')}</p>
      <ul>${pts.map(t => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul>${btn}</div>
      <div class="hb-art" aria-hidden="true">${ic('store')}</div></section>`;
  }
  /* Partner-Leiste ganz unten: schmale Laufleiste mit Platzhalter-Logos (frei erfunden) + kleiner Link „Partner werden“ */
  const PH_PARTNERS = [
    ['Bergkäserei Alpenblick', L('Käserei', 'Dairy'), 'mountain', 'circle'],
    ['Brauerei Hopfengold', L('Brauerei', 'Brewery'), 'beer', 'shield'],
    ['Hotel Seeblick', L('Hotel', 'Hotel'), 'house', 'square'],
    ['Hofladen Wiesengrün', L('Hofladen', 'Farm shop'), 'leaf', 'ring'],
    ['Bergsport Gipfelglück', L('Bergschule', 'Mountain school'), 'route', 'hex'],
    ['Rösterei Bohnenwerk', L('Kaffeerösterei', 'Coffee roaster'), 'coffee', 'circle'],
    ['Edelbrennerei Enzian', L('Brennerei', 'Distillery'), 'wine', 'shield'],
    ['Werkstatt Ast & Span', L('Holzhandwerk', 'Woodcraft'), 'hammer', 'square'],
    ['Gasthof zur Linde', L('Gasthof', 'Inn'), 'utensils', 'ring'],
    ['Sennalpe am Sonnenhang', L('Alpe', 'Alpine farm'), 'sun', 'hex'],
  ];
  const PH_SHAPE = { circle: '<circle cx="20" cy="20" r="18"/>', ring: '<circle cx="20" cy="20" r="18"/><circle cx="20" cy="20" r="14.5"/>', square: '<rect x="2.5" y="2.5" width="35" height="35" rx="9"/>', shield: '<path d="M20 2.5 36 8v11c0 9.5-7 16-16 18.5C11 35 4 28.5 4 19V8z"/>', hex: '<path d="M20 2 36 11v18l-16 9-16-9V11z"/>' };
  const phLogo = ([name, kind, icon, shape]) => `<span class="plg"><span class="plg-m"><svg viewBox="0 0 40 40" aria-hidden="true">${PH_SHAPE[shape]}</svg>${ic(icon)}</span><span class="plg-t"><b>${esc(name)}</b><span>${esc(kind)}</span></span></span>`;
  function partnerBlock() {
    const real = (C.partners || []).filter(p => !p.fill);
    const items = real.length ? real.map(p => phLogo([p.name, L(p.kind, p.kindEn || p.kind), 'store', 'circle'])) : S.hideFill ? [] : PH_PARTNERS.map(phLogo);
    return `<section class="pstrip" aria-label="${L('Partner und Unterstützer', 'Partners and supporters')}">
      ${items.length ? `<div class="pst-head"><span>${L('Partner & Unterstützer', 'Partners & supporters')}</span>${real.length ? '' : `<em>${L('Platzhalter – Beispiel-Logos', 'Placeholders – sample logos')}</em>`}</div>
      <div class="pst-run"><div class="pst-track">${items.join('')}<span class="pst-dup" aria-hidden="true">${items.join('')}</span></div></div>` : ''}
      <button class="pst-cta" data-a="go" data-v="partner">${L('Partner werden', 'Become a partner')} ${ic('arrow-right')}</button></section>`;
  }
  function footLinks() {
    return `<footer class="footlinks">${logo()}<div>${[['about', L('Über uns', 'About')], ['legal|impressum', L('Impressum', 'Imprint')], ['legal|datenschutz', L('Datenschutz', 'Privacy')]].map(([v, l]) => { const [vv, k] = v.split('|'); return `<button data-a="go" data-v="${vv}"${k ? ` data-k="${k}"` : ''}>${l}</button>`; }).join('')}<button data-a="install">${L('App installieren', 'Install app')}</button></div><p class="tiny muted">© 2026 Local Moments · ${L('Beta', 'Beta')}</p></footer>`;
  }

  V.map = () => {
    const list = mapList(), sel = S.mapSel && list.find(o => o.id === S.mapSel);
    const mc = o => { const n = nextOcc(o); return `<div class="mapcard" data-a="open" data-id="${o.id}" role="button">${thumb(o)}<div class="grow"><b>${esc(T(o, 'title'))}</b><div class="muted small">${esc(o.place)} · ${n ? when(n) : L('keine Termine', 'no dates')}</div><div class="small" style="margin-top:6px">${priceLine(o)}</div></div></div>`; };
    const base = hasL() ? '<div class="maphost" data-map="explore"></div>'
      : `${mapSvg()}${townLabels()}<div class="mapcards">${list.map(mc).join('')}</div>`;
    const h = `<div class="mapview">${base}
      <div class="maptop"><button class="iconbtn float" data-a="back" aria-label="${L('Zurück', 'Back')}">${ic('arrow-left')}</button>
        <button class="searchpill" data-a="search"><div class="grow"><div class="s1">${offersN(list.length)}</div><div class="s2">${S.q ? esc(qSummary(S.q)) : `${esc(LOC() ? locName() + (LOC().r ? ' · ' + LOC().r + ' km' : '') : RG().name)} · ${L('Preis antippen', 'tap a price')}`}</div></div></button></div>
      ${sel ? `<div class="mapcards one">${mc(sel)}</div>` : hasL() ? `<button class="fab" data-a="back">${ic('list')} ${L('Liste', 'List')}</button>` : ''}</div>`;
    return { h, root: true };
  };
  V.offer = p => {
    const o = offer(p.id); if (!o) return topbar('') + empty('circle-alert', L('Angebot nicht gefunden', 'Experience not found'), '');
    const h = host(o.host), fav = S.favs.includes(o.id), vis = visible(o), list = occs(o);
    const bookable = list.filter(x => !x.cancelled && x.free > 0);
    let selKey = S.sel[o.id]; if (!list.find(x => x.key === selKey)) selKey = (bookable[0] || list[0] || {}).key;
    const sx = list.find(x => x.key === selKey);
    const meet = o.type === 'meet', myB = sx && sx.mine[0];
    const inc = T(o, 'inc') || [], bring = T(o, 'bring') || [], own = T(o, 'own');
    let html = `<div class="dhead"><button class="iconbtn" data-a="back" aria-label="${L('Zurück', 'Back')}">${ic('arrow-left')}</button><div class="t">${esc(T(o, 'title'))}</div><button class="iconbtn ${fav ? 'on' : ''}" data-a="fav" data-id="${o.id}" aria-label="${L('Merken', 'Save')}">${ic('heart')}</button></div>
      <div class="gallery"><div class="slides">${photos(o)}</div>
      <div class="gtop"><button class="iconbtn float" data-a="back" aria-label="${L('Zurück', 'Back')}">${ic('arrow-left')}</button>
      <div class="row"><button class="iconbtn float" data-a="share" data-id="${o.id}" aria-label="${L('Teilen', 'Share')}">${ic('share')}</button><button class="iconbtn float ${fav ? 'on' : ''}" data-a="fav" data-id="${o.id}" aria-label="${L('Merken', 'Save')}">${ic('heart')}</button></div></div>
      ${(o.imgs || []).length > 1 ? `<span class="cnt">1 / ${o.imgs.length}</span>` : ''}</div><div class="dt">`;
    if (!vis) html += `<div class="info warn" style="margin-bottom:16px">${ic('eye')}<div><b>${L('Noch nicht öffentlich.', 'Not public yet.')}</b> ${oStatus(o) === 'pending' ? L('Das Angebot wird gerade vom Team geprüft.', 'The team is reviewing this experience.') : !hostOk(h) ? L('Der Gastgeber ist noch nicht freigegeben.', 'The host has not been approved yet.') : L('Das Angebot ist derzeit nicht online.', 'This experience is currently offline.')}</div></div>`;
    html += `<h1>${esc(T(o, 'title'))}</h1><div class="sub">${meet ? L('Kostenloses Treffen', 'Free meetup') : L('Erlebnis', 'Experience')} ${L('in', 'in')} ${esc(o.place)} · ${L('Neu auf Local Moments', 'New on Local Moments')}</div>
      <div class="hr"></div>
      <button class="hostrow" data-a="go" data-v="hostp" data-id="${h.id}">${avatar(h)}<div class="grow"><b>${meet ? L('Organisiert von', 'Hosted by') : L('Gastgeber*in:', 'Your host:')} ${esc(h.first)}</b><div class="muted small">${esc(HT(h, 'role'))}${h.status === 'approved' ? ' · ' + L('Geprüft', 'Verified') : ''}</div></div>${ic('chevron-right')}</button>
      <div class="hr"></div>
      <div class="facts">
        <div class="fact">${ic('clock')}<div><b>${durTxt(o.dur)}</b><span>${sx ? timeRange(sx) : ''}</span></div></div>
        <div class="fact">${ic('users')}<div><b>${meet ? L(`Bis ${o.max} Personen`, `Up to ${o.max} people`) : L(`Kleine Gruppe: ${o.min}–${o.max} Personen`, `Small group: ${o.min}–${o.max} people`)}</b><span>${meet ? L('Offen für alle – einfach anmelden', 'Open to everyone – just sign up') : L(`Findet ab ${o.min} Teilnehmenden statt`, `Goes ahead with at least ${o.min} participants`)}</span></div></div>
        ${o.tip ? `<div class="fact tipfact">${ic('hand-heart')}<div><b>${L('Freiwillige Hutkasse', 'Voluntary tip jar')}</b><span>${L(`${esc(h.first)} macht das aus Leidenschaft. Wer mag, gibt vor Ort einen kleinen Beitrag – ganz freiwillig, ohne Erwartung.`, `${esc(h.first)} does this out of passion. If you like, leave a small contribution on site – entirely voluntary, no expectations.`)}</span></div></div>` : ''}
        <div class="fact">${ic('map-pin')}<div><b>${esc(T(o, 'setting'))} · ${esc(T(o, 'mp'))}</b><span>${esc(o.place)}</span></div></div>
        ${o.level ? `<div class="fact">${ic('mountain')}<div><b>${esc(T(o, 'level'))}</b><span>${L('Trittsicherheit und Grundkondition', 'Sure-footedness and basic fitness')}</span></div></div>` : ''}
        <div class="fact">${ic('user-round')}<div><b>${esc(T(o, 'age'))}</b><span>${L('Sprache', 'Language')}: ${esc(HT(h, 'langs'))}</span></div></div>
      </div>
      <div class="hr"></div>
      <h2 class="sec-t">${L('Darum geht’s', 'What you’ll do')}</h2><div class="prose"><p><b>${esc(T(o, 'sub'))}</b></p>${(T(o, 'desc') || []).map(t => `<p>${esc(t)}</p>`).join('')}</div>`;
    if (inc.length || bring.length || own) {
      html += `<div class="hr"></div>`;
      if (inc.length) html += `<h2 class="sec-t">${L('Inklusive', 'What’s included')}</h2><ul class="bul">${inc.map(t => `<li>${ic('check')}${esc(t)}</li>`).join('')}</ul>`;
      if (own) html += `<h2 class="sec-t">${L('Kosten', 'Costs')}</h2><ul class="bul"><li>${ic('wallet')}${L('Das Treffen ist kostenlos.', 'The meetup is free.')} ${esc(own)}.</li></ul>`;
      if (bring.length) html += `<h2 class="sec-t" style="margin-top:18px">${L('Mitbringen', 'What to bring')}</h2><ul class="bul">${bring.map(t => `<li>${ic('circle-check')}${esc(t)}</li>`).join('')}</ul>`;
    }
    html += `<div class="hr"></div><h2 class="sec-t" id="termine">${L('Termine', 'Dates')}</h2>${o.season || soonOf(o) ? `<p class="muted small" style="margin:-6px 0 12px">${[o.season ? esc(T(o, 'season')) : '', soonOf(o) ? L(`${esc(soonOf(o).name)} startet im ${esc(soonOf(o).soon)} – Termine ab Juni.`, `${esc(soonOf(o).name)} launches in summer 2027 – dates from June.`) : ''].filter(Boolean).join(' · ')}</p>` : ''}`;
    html += list.length ? `<div class="datecards">${list.map(x => {
      const st = x.cancelled ? `<span style="color:var(--bad)">${L('Abgesagt', 'Called off')}</span>` : x.mine.length ? `<span class="free">${L('Du bist dabei', 'You’re going')}</span>` : x.free === 0 ? L('Ausgebucht', 'Fully booked') : x.free <= 3 ? `<b>${L(`Noch ${seats(x.free)}`, `${seats(x.free)} left`)}</b>` : L(`${x.free} Plätze frei`, `${x.free} spots free`);
      return `<button class="dc ${x.key === selKey ? 'on' : ''} ${x.cancelled || (x.free === 0 && !x.mine.length) ? 'off' : ''}" data-a="selOcc" data-id="${o.id}" data-key="${esc(x.key)}"><div class="d">${rel(x.d)}</div><div class="tm">${timeRange(x)}</div><div class="s">${st}</div></button>`;
    }).join('')}</div>` : `<p class="muted">${L('Zurzeit sind keine Termine geplant.', 'No dates are planned right now.')}</p>`;
    html += `<div class="hr"></div><h2 class="sec-t">${L('Treffpunkt', 'Meeting point')}</h2>
      <div class="mapbox">${hasL() ? `<div class="maphost" data-map="detail" data-id="${o.id}"></div>` : mapSvg(o.place) + townLabels(o.place)}</div>
      ${o.type === 'meet' ? `<p style="margin-top:12px"><b>${esc(T(o, 'mp'))}</b><br><span class="muted">${esc(o.place)}</span></p><p class="small muted" style="margin-top:6px">${ic('lock')} ${L('Die genaue Adresse sehen angemeldete Teilnehmende in ihrer Buchung.', 'Signed-up participants see the exact address in their booking.')}</p>`
        : `<p style="margin-top:12px"><b>${esc(T(o, 'mp'))}</b><br><span class="muted">${esc(o.addr)}</span></p>
      <p style="margin-top:8px"><a class="u" href="${mapsUrl(o.addr)}" target="_blank" rel="noopener">${L('In Google Maps öffnen', 'Open in Google Maps')}</a></p>`}
      <div class="hr"></div><h2 class="sec-t">${L('Gut zu wissen', 'Good to know')}</h2>`;
    if (!meet) html += `<div class="info brand" style="margin-bottom:14px">${ic('wallet')}<div><b>${L('Bezahlung vor Ort', 'Pay on site')}</b><br>${PAYTEXT()}<br><span class="small">${L('Möglich', 'Accepted')}: ${esc(T(o, 'pay'))}</span></div></div>`;
    html += `<div class="facts"><div class="fact">${ic('calendar-check')}<div><b>${L('Stornierung', 'Cancellation')}</b><span>${esc(T(o, 'cancel'))}</span></div></div>
      ${!meet ? `<div class="fact">${ic('users')}<div><b>${L('Mindestteilnehmerzahl', 'Minimum group size')}</b><span>${L(`Sind weniger als ${o.min} Personen angemeldet, sagt ${esc(h.first)} spätestens 24 Stunden vorher ab. Du zahlst dann nichts.`, `If fewer than ${o.min} people sign up, ${esc(h.first)} will call it off at least 24 hours before. You pay nothing.`)}</span></div></div>` : ''}
      <div class="fact">${ic('shield-check')}<div><b>${h.status === 'approved' ? L('Geprüfte*r Gastgeber*in', 'Verified host') : L('Treffen aus der Community', 'Community meetup')}</b><span>${h.status === 'approved' ? esc(HT(h, 'scope')) + '.' : L('Nicht-kommerzielles Treffen. Das Team prüft gemeldete Inhalte.', 'Non-commercial meetup. The team reviews reported content.')}</span></div></div></div>
      <div class="hr"></div><button class="row u" data-a="sheet" data-k="report" data-id="${o.id}" style="font-weight:500">${ic('flag')} ${L('Angebot melden', 'Report this listing')}</button><div class="sp40"></div></div>`;
    let btn;
    if (!vis) btn = `<button class="btn" disabled>${L('Noch nicht buchbar', 'Not bookable yet')}</button>`;
    else if (myB) btn = `<button class="btn out" data-a="trip" data-id="${myB.id}">${L('Deine Buchung', 'Your booking')}</button>`;
    else if (!sx || sx.cancelled || sx.free === 0) btn = `<button class="btn" disabled>${sx && sx.cancelled ? L('Abgesagt', 'Called off') : L('Ausgebucht', 'Fully booked')}</button>`;
    else btn = `<button class="btn" data-a="reserve" data-id="${o.id}" data-key="${esc(sx.key)}">${meet ? L('Teilnehmen', 'Join') : L('Reservieren', 'Reserve')}</button>`;
    html += `<div class="footbar"><div class="p"><b>${o.price ? eur(o.price) : L('Kostenlos', 'Free')}</b>${o.price ? ` <span class="small">${L('pro Person', 'per person')}</span>` : ''}${sx ? `<button class="u" data-a="sheet" data-k="dates" data-id="${o.id}">${when(sx)}</button>` : ''}</div>${btn}</div>`;
    return html;
  };

  V.hostp = p => {
    const h = host(p.id), list = allOffers().filter(o => o.host === h.id && visible(o));
    return `${topbar('')}<div class="pad" style="text-align:center;padding-top:8px">${avatar(h, 'lg')}<h1 class="h2" style="margin-top:12px">${esc(h.name)}</h1><p class="muted">${esc(HT(h, 'role'))} · ${esc(h.place)}</p></div>
      <div class="pad"><div class="hr"></div>
      ${h.status === 'approved' ? `<div class="fact">${ic('shield-check')}<div><b>${L('Vom Team geprüft', 'Verified by the team')}</b><span>${esc(HT(h, 'scope'))}</span></div></div><div class="sp16"></div>` : ''}
      <div class="fact">${ic('message-square')}<div><b>${L('Spricht', 'Speaks')} ${esc(HT(h, 'langs'))}</b><span>${L('Dabei seit', 'Member since')} ${h.since}</span></div></div>
      <div class="hr"></div><h2 class="sec-t">${L('Über', 'About')} ${esc(h.first)}</h2><p>${esc(HT(h, 'bio') || '–')}</p>
      <div class="hr"></div><h2 class="sec-t">${L('Angebote von', 'Experiences by')} ${esc(h.first)}</h2></div>
      ${list.length ? `<div class="list" style="padding-top:0">${list.map(o => card(o)).join('')}</div>` : `<div class="pad"><p class="muted">${L('Zurzeit keine Angebote online.', 'No experiences online right now.')}</p></div>`}<div class="sp40"></div>`;
  };

  V.checkout = () => {
    const d = S.draft, x = d && occByKey(d.occ);
    if (!x) return topbar('') + empty('circle-alert', L('Termin nicht mehr verfügbar', 'Date no longer available'), L('Bitte wähle einen anderen Termin.', 'Please choose another date.'));
    const o = x.o, h = host(o.host), meet = o.type === 'meet', e = d.err || {};
    const maxP = Math.min(x.free, meet ? 4 : 8), total = o.price * d.persons, after = x.taken + d.persons;
    return `${topbar(meet ? L('Teilnahme bestätigen', 'Confirm attendance') : L('Reservieren', 'Reserve'), '', true)}
      <div class="pad" style="padding-top:18px">
      <div class="box mini-offer">${thumb(o)}<div class="grow"><b>${esc(T(o, 'title'))}</b><div class="muted small">${esc(o.place)} · ${L('mit', 'with')} ${esc(h.first)}</div><div class="small" style="margin-top:4px">${o.price ? `${eur(o.price)} ${L('pro Person', 'per person')}` : L('Kostenlos', 'Free')}</div></div></div>
      <h2 class="sec-t" style="margin-top:26px">${meet ? L('Deine Anmeldung', 'Your sign-up') : L('Deine Reservierung', 'Your reservation')}</h2>
      <div class="editrow"><div><b>${L('Termin', 'Date')}</b><span class="muted">${fDL(x.d)}<br>${timeRange(x)}</span></div><button class="u" data-a="sheet" data-k="dates" data-id="${o.id}" data-ctx="checkout">${L('Ändern', 'Change')}</button></div>
      <div class="editrow"><div><b>${L('Personen', 'Guests')}</b><span class="muted">${x.free <= 8 ? L(`Noch ${seats(x.free)} frei`, `${seats(x.free)} available`) : L('Erwachsene und Kinder', 'Adults and children')}</span></div>${stepper(d.persons, 'pers', 1, maxP)}</div>
      ${!meet && after < o.min ? `<div class="info warn">${ic('hourglass')}<div>${L(`Mit dir sind es ${after} von mindestens ${o.min} Personen. Kommt die Mindestzahl nicht zustande, sagt ${esc(h.first)} spätestens 24 Stunden vorher ab – du zahlst dann nichts.`, `Including you there are ${after} of at least ${o.min} people. If the minimum isn’t reached, ${esc(h.first)} will call it off at least 24 hours before – you pay nothing.`)}</div></div>` : ''}
      <div class="hr"></div>
      ${meet ? `<h2 class="sec-t">${L('Kosten', 'Costs')}</h2><p>${L('Das Treffen ist kostenlos.', 'The meetup is free.')}${T(o, 'own') ? ' ' + esc(T(o, 'own')) + '.' : ''}${o.tip ? ' ' + L('Es gibt eine freiwillige Hutkasse – du entscheidest selbst, ob und wie viel.', 'There is a voluntary tip jar – it’s up to you whether and how much.') : ''}</p>` : `<h2 class="sec-t">${L('Preisdetails', 'Price details')}</h2>
        <div class="kv"><span>${eur(o.price)} × ${persons(d.persons)}</span><span>${eur(total)}</span></div>
        <div class="kv"><span>${L('Servicegebühr', 'Service fee')}</span><span>${eur(0)}</span></div>
        <div class="kv total"><span>${L('Gesamt · vor Ort zu zahlen', 'Total · pay on site')}</span><span>${eur(total)}</span></div>
        <div class="info brand" style="margin-top:14px">${ic('wallet')}<div>${PAYTEXT()}<br><span class="small">${L('Möglich', 'Accepted')}: ${esc(T(o, 'pay'))}</span></div></div>`}
      <div class="hr"></div>
      <h2 class="sec-t">${L('Deine Kontaktdaten', 'Your contact details')}</h2>
      <div class="info ok" style="margin-bottom:14px">${ic('circle-check')}<div><b>${L('Kein Konto nötig.', 'No account needed.')}</b> ${L('Du bekommst die Bestätigung und einen Link zum Verwalten deiner Buchung per E-Mail.', 'You’ll get the confirmation and a link to manage your booking by email.')}</div></div>
      ${field(L('Name', 'Name'), 'draft.name', d.name, { ac: 'name', err: e.name })}
      ${field(L('E-Mail', 'Email'), 'draft.email', d.email, { type: 'email', ac: 'email', mode: 'email', err: e.email })}
      ${field(L('Handynummer (optional)', 'Mobile number (optional)'), 'draft.phone', d.phone, { type: 'tel', ac: 'tel', mode: 'tel', hint: L('Nur für kurzfristige Änderungen am Termin.', 'Only for last-minute changes.') })}
      <p class="small muted">${L(`Deine Kontaktdaten sieht nur ${esc(h.first)} – für diesen Termin.`, `Only ${esc(h.first)} sees your contact details – for this date only.`)}</p>
      <div class="sp16"></div>
      <div class="remopts"><label class="check"><input type="checkbox" data-bind="draft.rem" ${d.rem !== false ? 'checked' : ''}><span>${L('Erinnerung am Vortag per E-Mail', 'Reminder the day before by email')}</span></label>
      <p class="tiny muted">${L('Beta: Es werden noch keine E-Mails verschickt.', 'Beta: no emails are sent yet.')}</p></div>
      <div class="sp16"></div>
      ${field(L(`Nachricht an ${esc(h.first)} (optional)`, `Message to ${esc(h.first)} (optional)`), 'draft.msg', d.msg, { area: true, ph: L('z. B. Wir kommen zu zweit, eine Person isst vegetarisch.', 'e.g. There are two of us, one is vegetarian.'), max: 500 })}
      <div class="hr"></div>
      <h2 class="sec-t">${L('Stornierung', 'Cancellation')}</h2><p>${esc(T(o, 'cancel'))}</p>
      <div class="hr"></div>
      <p class="tiny muted">${L(`Mit „${meet ? 'Verbindlich anmelden' : 'Verbindlich reservieren'}“ akzeptierst du die`, `By tapping “${meet ? 'Confirm sign-up' : 'Confirm reservation'}” you accept the`)} <button class="u" data-a="go" data-v="legal" data-k="agb">${L('Teilnahmebedingungen', 'terms of participation')}</button>.</p>
      <div class="sp24"></div></div>
      <div class="footbar"><button class="btn block" data-a="confirmBooking">${meet ? L('Verbindlich anmelden', 'Confirm sign-up') : L('Verbindlich reservieren', 'Confirm reservation')}</button></div>`;
  };

  V.booked = p => {
    const b = S.bookings.find(x => x.id === p.bid); if (!b) return topbar('') + empty('circle-alert', L('Buchung nicht gefunden', 'Booking not found'), '');
    const x = occByKey(b.occ), o = x.o, st = bStatus(b);
    return `<div class="success"><div class="ok"><svg class="draw" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23"/><path d="M15 27l7 7 15-15"/></svg></div><h1 class="h1">${o.type === 'meet' ? L('Du bist angemeldet!', 'You’re signed up!') : L('Reserviert!', 'Reserved!')}</h1>
      <p class="muted" style="margin-top:6px">${esc(T(o, 'title'))}<br>${fDL(x.d)} · ${when(x).split(' · ')[1]} · ${persons(b.persons)}</p>
      <div class="box" style="margin-top:22px"><div class="muted small">${L('Dein Buchungscode', 'Your booking code')}</div><div class="code">${b.code}</div><div style="margin-top:10px"><span class="pill ${st.c}">${st.l}</span></div></div></div>
      <div class="pad"><h2 class="sec-t">${L('So geht’s weiter', 'What happens next')}</h2>
      <div class="facts">
        <div class="fact">${ic('calendar-check')}<div><b>${L('Deine Buchung ist gespeichert', 'Your booking is saved')}</b><span>${L('Du findest sie jederzeit unter „Buchungen“. Später kommt zusätzlich eine Bestätigung per E-Mail mit Link zum Verwalten – ganz ohne Konto.', 'You’ll always find it under “Bookings”. Later you’ll also get an email confirmation with a link to manage it – no account needed.')}</span></div></div>
        ${b.rem ? `<div class="fact">${ic('bell')}<div><b>${L('Erinnerung am Vortag', 'Reminder the day before')}${L(' per E-Mail', ' by email')}</b><span>${L('Beta: noch kein Versand – so wird es ab dem Start funktionieren.', 'Beta: not sent yet – this is how it will work at launch.')}</span></div></div>` : ''}
        ${o.price ? `<div class="fact">${ic('wallet')}<div><b>${L('Bezahlung vor Ort', 'Pay on site')}: ${eur(b.total)}</b><span>${PAYTEXT()}</span></div></div>` : ''}
        <div class="fact">${ic('message-square')}<div><b>${L('Fragen?', 'Questions?')}</b><span>${L(`Schreib ${esc(host(o.host).first)} direkt unter „Buchungen › Nachrichten“.`, `Message ${esc(host(o.host).first)} directly under “Bookings › Messages”.`)}</span></div></div>
        <div class="fact">${ic('map-pin')}<div><b>${esc(T(o, 'mp'))}</b><span>${esc(o.addr)}</span></div></div>
      </div><div class="sp24"></div>
      <button class="btn block out" data-a="ics" data-id="${b.id}">${ic('calendar-days')} ${L('In meinen Kalender eintragen', 'Add to my calendar')}</button><div class="sp8"></div>
      <button class="btn block" data-a="trip" data-id="${b.id}" data-fresh="1">${L('Buchung ansehen', 'View booking')}</button><div class="sp8"></div>
      <button class="btn block ghost" data-a="home">${L('Weiter entdecken', 'Keep exploring')}</button><div class="sp40"></div></div>`;
  };

  V.favs = () => {
    const list = S.favs.map(offer).filter(Boolean);
    return `<div class="pagehead"><h1 class="h1">${L('Merkliste', 'Saved')}</h1></div>` + (list.length
      ? `<div class="favgrid">${list.map(o => card(o)).join('')}</div>`
      : empty('@heart', L('Noch nichts gemerkt', 'Nothing saved yet'), L('Tippe beim Stöbern auf das Herz – so findest du Erlebnisse hier wieder.', 'Tap the heart while browsing to save experiences here.'), `<button class="btn" data-a="home">${L('Erlebnisse entdecken', 'Explore experiences')}</button>`));
  };

  V.trips = () => {
    const up = upcoming(), other = S.bookings.filter(b => !up.includes(b)).sort((a, b) => b.at - a.at);
    const list = S.tripSeg === 'up' ? up : other;
    const un = S.threads.filter(unreadG).length;
    const h = `<div class="pagehead"><h1 class="h1">${L('Buchungen', 'Bookings')}</h1></div>
      <button class="msgrow" data-a="go" data-v="inbox">${ic('message-square')}<span class="grow"><b>${L('Nachrichten', 'Messages')}</b><span>${un ? L(`${un} ungelesen`, `${un} unread`) : L('Mit Gastgeber*innen und dem Team', 'With hosts and the team')}</span></span>${un ? `<span class="dot">${un}</span>` : ''}${ic('chevron-right')}</button>
      <div class="seg"><button class="${S.tripSeg === 'up' ? 'on' : ''}" data-a="tripSeg" data-s="up">${L('Bevorstehend', 'Upcoming')}${up.length ? ` (${up.length})` : ''}</button><button class="${S.tripSeg === 'past' ? 'on' : ''}" data-a="tripSeg" data-s="past">${L('Vergangen & storniert', 'Past & cancelled')}</button></div>`;
    if (!list.length) return h + (S.tripSeg === 'up' ? empty('@ticket', L('Noch nichts geplant', 'Nothing planned yet'), L('Wenn du ein Erlebnis reservierst oder dich zu einem Treffen anmeldest, siehst du es sofort hier.', 'When you reserve an experience or join a meetup, it shows up here right away.'), `<button class="btn" data-a="home">${L('Jetzt entdecken', 'Explore now')}</button>`) : empty('calendar', L('Keine Einträge', 'Nothing here'), L('Hier erscheinen vergangene und stornierte Buchungen.', 'Past and cancelled bookings appear here.')));
    return h + `<div class="pad">${list.map(b => {
      const x = occByKey(b.occ); if (!x) return '';
      const st = bStatus(b);
      return `<button class="trip" data-a="trip" data-id="${b.id}">${thumb(x.o)}<div class="grow"><div class="t">${esc(T(x.o, 'title'))}</div><div class="muted small">${fD(x.d)} · ${when(x).split(' · ')[1]} · ${esc(x.o.place)}</div><div style="margin-top:6px"><span class="pill ${st.c}">${st.l}</span></div></div>${ic('chevron-right')}</button>`;
    }).join('')}</div>`;
  };

  /* ---------- Teilen, Kalender, Benachrichtigungen, Aufrufe ---------- */
  const appBase = () => location.origin + location.pathname.replace(/betreiber\/?$/, '').replace(/index\.html$/, '');
  const shareUrl = (o, via) => `${appBase()}?o=${encodeURIComponent(o.id)}${via ? '&v=' + via : ''}`;
  const occStart = x => { const d = new Date(x.d); const [hh, mm] = String(x.t).split(':').map(Number); d.setHours(hh || 0, mm || 0, 0, 0); return d; };
  const occEnd = x => { const d = new Date(x.d); const [hh, mm] = String(x.te || x.t).split(':').map(Number); d.setHours(hh || 0, mm || 0, 0, 0); return d; };
  function icsFor(b) {
    const x = occByKey(b.occ), o = x.o, f = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const e = t => String(t || '').replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Local Moments//Beta//DE', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${b.code}@local-moments`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(occStart(x))}`, `DTEND:${f(occEnd(x))}`,
      `SUMMARY:${e(T(o, 'title'))}`, `LOCATION:${e((T(o, 'mp') ? T(o, 'mp') + ', ' : '') + o.addr)}`, `DESCRIPTION:${e(L(`Buchungscode ${b.code} · ${b.persons} Person(en)${o.price ? ` · ${num(b.total)} € vor Ort zahlen` : ''}`, `Booking code ${b.code} · ${b.persons} guest(s)${o.price ? ` · pay €${num(b.total)} on site` : ''}`))}`,
      'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', `DESCRIPTION:${e(T(o, 'title'))}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  // Was die echte Plattform automatisch verschickt (hier nur als Vorschau – in der Beta wird nichts versendet).
  function mailPlan(b) {
    const x = occByKey(b.occ); if (!x) return [];
    const o = x.o, st = occStart(x), hf = host(o.host).first, H = 3600e3, out = [];
    out.push({ at: b.at, to: 'guest', k: 'confirm', t: L('Bestätigung mit Buchungscode und Kalender-Datei', 'Confirmation with booking code and calendar file') });
    out.push({ at: b.at, to: 'host', k: 'new', t: L(`Neue Reservierung an ${hf}`, `New reservation to ${hf}`) });
    if (b.status !== 'active') { out.push({ at: b.cancelAt || b.at, to: 'both', k: 'cancel', t: L('Stornierung an Gast und Gastgeber', 'Cancellation to guest and host') }); return out; }
    if (b.rem !== false) out.push({ at: st - 24 * H, to: 'guest', k: 'remind', t: L('Erinnerung am Vortag per E-Mail', 'Reminder the day before by email') });
    out.push({ at: st - 24 * H, to: 'host', k: 'list', t: L(`Teilnehmerliste an ${hf}`, `Guest list to ${hf}`) });
    out.push({ at: +occEnd(x) + 18 * H, to: 'guest', k: 'thanks', t: L('Danke-Mail mit privatem Feedback an den Gastgeber (keine öffentliche Bewertung)', 'Thank-you email with private feedback to the host (no public rating)') });
    return out;
  }
  const fWhen = t => { const d = new Date(t); return `${fD(d)}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}${en() ? '' : ' Uhr'}`; };
  // Aufrufe: nur ein Zähler pro Angebot und Monat, ohne Cookies und ohne Personenbezug.
  const monthKey = (d = new Date()) => iso(d).slice(0, 7);
  function countView(id) { const m = monthKey(); S.views = S.views || {}; const v = S.views[id] && S.views[id].m === m ? S.views[id] : (S.views[id] = { m, n: 0 }); v.n++; }
  const seedN = (id, lo, hi) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return lo + h % (hi - lo + 1); };
  const viewsOf = o => (o.fill || C.offers.some(x => x.id === o.id) ? seedN(o.id, 60, 260) : 0) + ((S.views || {})[o.id] && S.views[o.id].m === monthKey() ? S.views[o.id].n : 0);
  let qrLoading = null;
  const needQR = () => window.qrcode ? Promise.resolve() : (qrLoading = qrLoading || new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'vendor/qrcode/qrcode.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }));
  const qrSvg = text => { try { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true, alt: 'QR-Code' }); } catch (e) { return ''; } };

  V.trip = p => {
    const b = S.bookings.find(x => x.id === p.id); if (!b) return topbar('') + empty('circle-alert', L('Buchung nicht gefunden', 'Booking not found'), '');
    const x = occByKey(b.occ), o = x.o, h = host(o.host), st = bStatus(b), active = b.status === 'active' && x.d >= today();
    const th = S.threads.find(t => t.bookingId === b.id), bring = T(o, 'bring') || [];
    return `${topbar(L('Deine Buchung', 'Your booking'))}
      <div class="ticket"><div class="tp">${o.imgs && o.imgs[0] ? `<img src="${src(o.imgs[0])}" alt="">` : photos(o)}</div>
      <div class="tb"><h2 class="h2">${esc(T(o, 'title'))}</h2><p class="muted">${esc(o.place)} · ${L('mit', 'with')} ${esc(h.first)}</p>
        <div style="margin-top:12px"><span class="pill ${st.c}">${st.l}</span></div>
        <p class="small" style="margin-top:8px">${esc(st.long)}</p>
        <div class="cut"></div>
        <div class="grid2"><div><div class="k">${L('Datum', 'Date')}</div><div class="v">${fD(x.d)}</div></div><div><div class="k">${L('Uhrzeit', 'Time')}</div><div class="v">${timeRange(x)}</div></div>
          <div><div class="k">${L('Personen', 'Guests')}</div><div class="v">${b.persons}</div></div><div><div class="k">${L('Buchungscode', 'Booking code')}</div><div class="v code" style="font-size:15px">${b.code}</div></div>
          ${o.price ? `<div><div class="k">${L('Vor Ort zu zahlen', 'Pay on site')}</div><div class="v">${eur(b.total)}</div></div><div><div class="k">${L('Zahlung', 'Payment')}</div><div class="v small">${esc(T(o, 'pay'))}</div></div>` : ''}</div>
        <div class="cut"></div>
        <div class="k muted small">${L('Treffpunkt', 'Meeting point')}</div><b>${esc(T(o, 'mp'))}</b><div class="muted small">${esc(o.addr)}</div>
        <a class="btn out sm" style="margin-top:12px" href="${mapsUrl(o.addr)}" target="_blank" rel="noopener">${ic('navigation')} ${L('Route planen', 'Get directions')}</a>
      </div></div>
      <div class="pad" style="padding-top:12px">
        <button class="linkrow" data-a="thread" data-id="${th ? th.id : ''}"><span class="row">${ic('message-square')} ${L('Nachricht an', 'Message')} ${esc(h.first)}</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="open" data-id="${o.id}"><span class="row">${ic('eye')} ${L('Angebot ansehen', 'View experience')}</span>${ic('chevron-right')}</button>
        ${active ? `<button class="linkrow" data-a="ics" data-id="${b.id}"><span class="row">${ic('calendar-days')} ${L('In Kalender eintragen', 'Add to calendar')}</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="remToggle" data-id="${b.id}"><span class="row">${ic('bell')} <span>${L('Erinnerung am Vortag', 'Reminder the day before')}<br><span class="tiny muted">${b.rem ? L('per E-Mail', 'by email') : L('aus', 'off')}</span></span></span><span class="toggle ${b.rem ? 'on' : ''}" role="switch" aria-checked="${!!b.rem}"></span></button>` : ''}
        ${bring.length ? `<div class="linkrow" style="display:block"><span class="row">${ic('list-checks')} <b>${L('Mitbringen', 'What to bring')}</b></span><div class="muted small" style="margin:6px 0 0 32px">${bring.map(esc).join(' · ')}</div></div>` : ''}
        ${active ? `<button class="linkrow" data-a="sheet" data-k="cancelBk" data-id="${b.id}" style="color:var(--bad)"><span class="row">${ic('x')} ${o.type === 'meet' ? L('Abmelden', 'Cancel sign-up') : L('Buchung stornieren', 'Cancel booking')}</span>${ic('chevron-right')}</button>` : ''}
        <details class="mplan"><summary>${ic('mail')} ${L('Diese Nachrichten verschickt Local Moments automatisch', 'Messages Local Moments sends automatically')}</summary>${mailPlan(b).filter(m => m.to !== 'host').map(m => `<div class="mp"><b>${fWhen(m.at)}</b><span>${esc(m.t)}</span></div>`).join('')}<p class="tiny muted">${L('Beta: Vorschau – es wird noch nichts versendet.', 'Beta: preview – nothing is sent yet.')}</p></details>
        <p class="tiny muted" style="margin-top:12px">${o.price ? PAYTEXT() : ''}</p><div class="sp40"></div></div>`;
  };

  /* ----- Nachrichten ----- */
  const threadName = (t, as) => t.hostId === 'team' ? L('Local Moments Team', 'Local Moments team') : as === 'host' ? (S.me.name || L('Gast', 'Guest')) : host(t.hostId).first;
  const unreadG = t => t.msgs.slice(t.seenG || 0).some(m => m.by !== 'me');
  const unreadH = t => t.msgs.slice(t.seenH || 0).some(m => m.by === 'me');
  const guestThreads = () => S.threads.slice().sort((a, b) => b.ts - a.ts);
  const hostThreads = () => S.threads.filter(t => t.hostId === S.hostAs && t.offerId).sort((a, b) => b.ts - a.ts);
  function threadList(list, as) {
    return list.map(t => {
      const o = t.offerId && offer(t.offerId), last = t.msgs[t.msgs.length - 1] || { text: '' };
      const un = as === 'host' ? unreadH(t) : unreadG(t), x = t.occ && occByKey(t.occ);
      return `<button class="thread ${un ? 'unread' : ''}" data-a="thread" data-id="${t.id}">${o ? thumb(o) : `<div class="mini" style="background:var(--brand);color:#fff;border-radius:50%">${ic('mountain')}</div>`}
        <div class="grow"><div class="between"><span class="n">${esc(threadName(t, as))}</span><span class="tiny muted">${esc(last.w || '')}</span></div>
        <div class="tiny muted">${o ? esc(T(o, 'title')) + (x ? ' · ' + fD(x.d) : '') : L('Gastgeber-Bewerbung', 'Host application')}</div><div class="x">${last.by === (as === 'host' ? 'host' : 'me') ? L('Du: ', 'You: ') : ''}${esc(txt(last.text).replace(/\*\*/g, ''))}</div></div>${un ? '<span class="bub"></span>' : ''}</button>`;
    }).join('');
  }
  V.inbox = () => {
    const list = guestThreads();
    return (stk().length > 1 ? topbar(L('Nachrichten', 'Messages'), '', true) : `<div class="pagehead"><h1 class="h1">${L('Nachrichten', 'Messages')}</h1></div>`) + (list.length ? threadList(list, 'guest')
      : empty('@chat', L('Noch keine Nachrichten', 'No messages yet'), L('Nach einer Buchung kannst du hier direkt mit der Gastgeberin oder dem Gastgeber schreiben.', 'After booking you can message your host directly here.')));
  };
  V.thread = p => {
    const t = S.threads.find(x => x.id === p.id); if (!t) return topbar('') + empty('message-square', L('Unterhaltung nicht gefunden', 'Conversation not found'), '');
    const as = S.mode === 'host' ? 'host' : 'guest';
    if (as === 'host') t.seenH = t.msgs.length; else t.seenG = t.msgs.length;
    const o = t.offerId && offer(t.offerId), x = t.occ && occByKey(t.occ), mine = as === 'host' ? 'host' : 'me';
    const msgs = t.msgs.map(m => m.by === 'sys' || m.by === 'team'
      ? `<div class="sysmsg">${m.by === 'team' ? `<b>${L('Local Moments Team', 'Local Moments team')}</b><br>` : ''}${esc(txt(m.text)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}<div class="tiny" style="margin-top:4px">${esc(m.w)}</div></div>`
      : `<div class="msg ${m.by === mine ? 'me' : 'them'}">${esc(txt(m.text))}<div class="w">${esc(m.w)}</div></div>`).join('');
    const sub = o ? `${esc(T(o, 'title'))}${x ? ' · ' + fD(x.d) + ' · ' + x.t : ''}` : '';
    const composer = t.hostId === 'team' ? '' : `<form class="composer" data-f="send" data-id="${t.id}"><input name="text" placeholder="${L('Nachricht schreiben …', 'Write a message …')}" autocomplete="off" aria-label="${L('Nachricht', 'Message')}"><button type="submit" aria-label="${L('Senden', 'Send')}">${ic('send')}</button></form>`;
    return { h: `<div class="topbar line"><button class="iconbtn" data-a="back" aria-label="${L('Zurück', 'Back')}">${ic('chevron-left')}</button><div class="t">${esc(threadName(t, as))}${sub ? `<div class="tiny muted" style="font-weight:400;overflow:hidden;text-overflow:ellipsis">${sub}</div>` : ''}</div><span class="spacer"></span></div><div class="chat">${msgs}</div>`, after: composer, scrollEnd: true };
  };

  /* ----- Profil ----- */
  V.profile = () => {
    const m = S.me, hs = meHost().status;
    const hostPromo = meIsHost()
      ? `<button class="promo" data-a="mode" data-m="host" data-as="me"><div class="avatar c2">${initial(m.name)}</div><div class="grow"><b>${L('Dein Gastgeber-Bereich', 'Your host area')}</b><div class="muted small">${L('Angebote, Termine und Gäste verwalten', 'Manage experiences, dates and guests')}</div></div>${ic('chevron-right')}</button>`
      : hs === 'submitted' ? `<button class="promo" data-a="go" data-v="hostStatus"><img src="img/drechseln.jpg" alt=""><div class="grow"><b>${L('Bewerbung in Prüfung', 'Application in review')}</b><div class="muted small">${L('Wir melden uns unter „Buchungen › Nachrichten“.', 'We’ll get back to you under “Bookings › Messages”.')}</div></div>${ic('chevron-right')}</button>`
        : `<button class="promo" data-a="startBecome"><img src="img/drechseln.jpg" alt=""><div class="grow"><b>${hs === 'rejected' ? L('Bewerbung erneut einreichen', 'Reapply as a host') : L('Werde Gastgeber*in', 'Become a host')}</b><div class="muted small">${L('Teile dein Können – vom Töpferkurs bis zur Bergtour.', 'Share your skills – from pottery to mountain tours.')}</div></div>${ic('chevron-right')}</button>`;
    const ints = m.interests.map(i => interest(i)).filter(Boolean).map(intLabel);
    return `<div class="pagehead"><h1 class="h1">${L('Profil', 'Profile')}</h1></div>
      <button class="profilecard" data-a="go" data-v="editProfile"><div class="avatar lg c2">${initial(m.name)}</div><div class="grow"><b style="font-size:20px">${esc(m.name || L('Gast', 'Guest'))}</b><div class="muted small">${esc(m.email || L('E-Mail hinzufügen', 'Add email'))}</div><div class="u small" style="margin-top:4px">${L('Profil bearbeiten', 'Edit profile')}</div></div></button>
      ${hostPromo}
      ${meIsHost() ? '' : `<div class="demobox"><span class="demotag">${L('Nur in der Demo', 'Demo only')}</span><button class="demorow" data-a="mode" data-m="host" data-as="stefanie">${ic('store')}<span class="grow"><b>${L('Gastgeber-Ansicht zeigen', 'Show the host view')}</b><span>${L('So sieht es für Gastgeber aus – Beispiel: Stefanie, Weinabend in Füssen', 'What hosts see – example: Stefanie, wine evening in Füssen')}</span></span>${ic('chevron-right')}</button></div>`}
      <div class="plist">
        <div class="ph2">${L('Deine Vorlieben', 'Your preferences')}</div>
        <button class="linkrow" data-a="sheet" data-k="interests"><span class="row">${ic('sparkles')} ${L('Interessen', 'Interests')}</span><span class="r">${ints.length ? esc(ints.length > 2 ? ints.slice(0, 2).join(', ') + ' +' + (ints.length - 2) : ints.join(', ')) : L('Auswählen', 'Choose')} ${ic('chevron-right')}</span></button>
        <button class="linkrow" data-a="setLang" data-l="${en() ? 'de' : 'en'}"><span class="row">${ic('message-square')} ${L('Sprache', 'Language')}</span><span class="r">${L('Deutsch', 'English')} ${ic('chevron-right')}</span></button>
        <button class="linkrow" data-a="sheet" data-k="home"><span class="row">${ic('map-pin')} ${L('Heimatort', 'Home town')}</span><span class="r">${esc(m.home)} ${ic('chevron-right')}</span></button>
        <div class="linkrow"><span class="row">${ic('mail')}<span>${L('Newsletter mit neuen Erlebnissen', 'Newsletter with new experiences')}<br><span class="tiny muted">${L('Freiwillig, jederzeit abbestellbar. Getrennt von Buchungs-Infos.', 'Optional, unsubscribe any time. Separate from booking updates.')}</span></span></span><button class="toggle ${m.news ? 'on' : ''}" data-a="toggleNews" aria-label="Newsletter"></button></div>
        <div class="ph2">${L('Rechtliches', 'Legal')}</div>
        <button class="linkrow" data-a="go" data-v="legal" data-k="impressum"><span class="row">${ic('file-text')} ${L('Impressum', 'Legal notice')}</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="go" data-v="legal" data-k="datenschutz"><span class="row">${ic('lock')} ${L('Datenschutz', 'Privacy')}</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="go" data-v="legal" data-k="agb"><span class="row">${ic('file-text')} ${L('Teilnahmebedingungen', 'Terms of participation')}</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="go" data-v="about"><span class="row">${ic('info')} ${L('Über Local Moments', 'About Local Moments')}</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="sheet" data-k="reset"><span class="row">${ic('repeat')} ${L('App zurücksetzen', 'Reset app')}</span>${ic('chevron-right')}</button>
        <div class="sp40"></div></div>`;
  };
  V.editProfile = () => {
    const e = S.pe || (S.pe = { name: S.me.name, email: S.me.email, phone: S.me.phone, err: {} });
    return `${topbar(L('Profil bearbeiten', 'Edit profile'), '', true)}<div class="pad" style="padding-top:18px">
      ${field(L('Name', 'Name'), 'pe.name', e.name, { ac: 'name', err: e.err.name })}
      ${field(L('E-Mail', 'Email'), 'pe.email', e.email, { type: 'email', mode: 'email', ac: 'email', err: e.err.email })}
      ${field(L('Handynummer (optional)', 'Mobile number (optional)'), 'pe.phone', e.phone, { type: 'tel', mode: 'tel', ac: 'tel' })}
      <p class="small muted">${L('Diese Angaben werden beim Reservieren vorausgefüllt.', 'These details are pre-filled when you reserve.')}</p>
      <div class="sp24"></div><button class="btn block" data-a="saveProfile">${L('Speichern', 'Save')}</button></div>`;
  };
  const LEGAL = () => ({
    impressum: [L('Impressum', 'Legal notice'), [L('Local Moments', 'Local Moments'), L('Betreiber, Anschrift, Kontakt und ggf. Umsatzsteuer-ID werden vor dem Marktstart ergänzt.', 'Operator, address, contact and VAT ID (if any) will be added before market launch.')]],
    datenschutz: [L('Datenschutz', 'Privacy'), [L('Kein Tracking ohne deine Einwilligung. Der Newsletter ist eine eigene, freiwillige Einwilligung.', 'No tracking without your consent. The newsletter is a separate, voluntary consent.'), L('Standort: Nur wenn du „Meinen Standort verwenden“ antippst, fragt dein Browser um Erlaubnis. Der Standort wird auf etwa 1 km gerundet, nur auf deinem Gerät für die Umkreis-Suche verwendet und nicht an uns übertragen. Du kannst jederzeit stattdessen einen Ort wählen.', 'Location: only when you tap “Use my location” does your browser ask for permission. The location is rounded to about 1 km, used on your device only for the radius search and never sent to us. You can pick a town instead at any time.'), L('In der Beta werden alle Eingaben nur auf deinem Gerät gespeichert. Nichts wird an einen Server gesendet.', 'In the beta, everything you enter is stored on your device only. Nothing is sent to a server.'), L('Gastgeber sehen deine Kontaktdaten nur für Termine, die du bei ihnen gebucht hast.', 'Hosts only see your contact details for dates you booked with them.'), L('Nachweise von Gastgeber*innen (z. B. Ausweisfoto) werden nur zur Prüfung verwendet, verschlüsselt auf Servern in der EU gespeichert und das Ausweisfoto spätestens 30 Tage nach der Prüfung gelöscht. Rechtsgrundlage und Auftragsverarbeiter werden vor dem Start ergänzt.', 'Host documents (e.g. ID photo) are used only for verification, stored encrypted on servers in the EU, and the ID photo is deleted no later than 30 days after the review. Legal basis and processors will be added before launch.')]],
    agb: [L('Teilnahmebedingungen', 'Terms of participation'), [L('Der Vertrag über ein Erlebnis kommt direkt zwischen dir und dem Veranstalter zustande.', 'The contract for an experience is made directly between you and the host.'), PAYTEXT(), L('Stornobedingungen legt der Veranstalter fest; sie stehen bei jedem Angebot.', 'Hosts set their own cancellation terms; they are shown on every listing.'), L('Findet ein Termin mangels Mindestteilnehmerzahl nicht statt, entstehen dir keine Kosten.', 'If a date doesn’t go ahead because the minimum group size isn’t reached, you pay nothing.')]],
    gastgeber: [L('Gastgeber-Vereinbarung', 'Host agreement'), [L('Gastgeber bieten ihre Erlebnisse in eigener Verantwortung an und sind für Genehmigungen, Versicherung und Steuern zuständig.', 'Hosts offer their experiences under their own responsibility and are responsible for permits, insurance and taxes.'), L('In der Startphase ist die Nutzung kostenlos. Treffen bleiben immer kostenlos. Für bezahlte Angebote ist später ein faires Modell geplant (z. B. ein kleines Monatsabo oder eine geringe Vermittlungsprovision); es wird rechtzeitig vorher angekündigt. Gäste zahlen direkt beim Gastgeber.', 'Use is free during the launch phase. Meetups always stay free. For paid listings a fair model is planned later (e.g. a small monthly plan or a low booking commission); it will be announced well in advance. Guests pay the host directly.'), L('Jedes Angebot wird vor der Veröffentlichung geprüft.', 'Every listing is reviewed before it goes live.')]],
    richtlinien: [L('Community-Richtlinien', 'Community guidelines'), [L('Respektvoll, sicher und ohne Druck: keine Diskriminierung, keine Werbung in kostenlosen Treffen, ehrliche Angaben.', 'Respectful, safe and pressure-free: no discrimination, no advertising at free meetups, honest information.'), L('Gemeldete Inhalte prüft das Team innerhalb von 48 Stunden.', 'The team reviews reported content within 48 hours.')]],
  });
  const LDOCS = () => [['impressum', L('Impressum', 'Legal notice')], ['datenschutz', L('Datenschutzerklärung', 'Privacy policy')], ['agb', L('Teilnahmebedingungen (Gäste)', 'Terms of participation (guests)')], ['gastgeber', L('Gastgeber-Vereinbarung', 'Host agreement')], ['richtlinien', L('Community-Richtlinien', 'Community guidelines')]];
  const lvers = k => (S.legalV[k] || []);
  const lcur = k => { const a = lvers(k); return a.length ? a[a.length - 1] : null; };
  const lnum = k => { const c = lcur(k); return c ? c.v : 1; };
  const ldate = ts => new Date(ts).toLocaleDateString(en() ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'short', year: 'numeric' });
  const legalText = k => { const c = lcur(k); if (!c) return (LEGAL()[k] || ['', []])[1]; const t = en() && c.en ? c.en : c.de; return t.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean); };
  // Welche Dokumente muss diese Rolle bestätigen?
  const ackDocs = () => (S.mode === 'host' ? ['datenschutz', 'gastgeber', 'richtlinien'] : ['datenschutz', 'agb', 'richtlinien']);
  const pendingAck = () => ackDocs().find(k => { const c = lcur(k); return c && c.major && (S.ack[k] || 1) < c.v; });
  function audit(de, e) { S.audit.unshift({ at: Date.now(), de, en: e || de }); S.audit = S.audit.slice(0, 200); }
  V.legal = p => {
    const T2 = [(LEGAL()[p.k] || [''])[0], legalText(p.k)], c = lcur(p.k);
    return `${topbar(T2[0], '', true)}<div class="pad" style="padding-top:18px">${S.mode === 'admin' ? `<div class="info warn">${ic('circle-alert')}<div><b>${L('Entwurf.', 'Draft.')}</b> ${L('Vor dem Marktstart anwaltlich prüfen lassen.', 'Have it reviewed by a lawyer before launch.')}</div></div><div class="sp16"></div>` : ''}<p class="tiny muted" style="margin:0 0 14px">${L('Version', 'Version')} ${lnum(p.k)}${c ? ' · ' + L('gültig seit ', 'effective ') + ldate(c.at) : ' · ' + L('Beta-Start', 'beta launch')}</p><div class="prose">${T2[1].map(t => `<p>${esc(t)}</p>`).join('')}</div></div>`;
  };
  V.partner = () => {
    const f = S.pf || (S.pf = { name: '', biz: '', email: '', msg: '', pkg: 'partner', err: {} }), e = f.err || {};
    const pk = [['supporter', L('Unterstützer', 'Supporter'), L('Für kleine Betriebe und Vereine', 'For small businesses and clubs'), [L('Logo im Partnerbereich', 'Logo in the partner section'), L('Erwähnung im Newsletter', 'Mention in the newsletter')]],
      ['partner', L('Partner', 'Partner'), L('Für Hotels, Gastronomie, Handwerk', 'For hotels, restaurants, crafts'), [L('Eigene Partnerseite mit Angeboten', 'Own partner page with listings'), L('„Präsentiert von“ bei passenden Treffen', '“Presented by” on matching meetups'), L('Empfehlung für eure Gäste (QR-Aufsteller)', 'Recommendation for your guests (QR stand)')]],
      ['main', L('Hauptpartner', 'Main partner'), L('Für Regionalmarken, Bergbahnen, Banken', 'For regional brands, cable cars, banks'), [L('Alles aus „Partner“', 'Everything in “Partner”'), L('Gemeinsame Aktionen und Events', 'Joint campaigns and events'), L('Jährlicher Wirkungsbericht', 'Annual impact report')]]];
    return `${topbar(L('Partner werden', 'Become a partner'), '', true)}<div class="pad" style="padding-top:18px">
      <span class="eyebrow">${L('Für Betriebe & Organisationen', 'For businesses & organisations')}</span>
      <h1 class="h1" style="margin:6px 0 10px">${L('Gemeinsam die Region lebendig machen', 'Bringing the region to life, together')}</h1>
      <p class="muted">${L('Local Moments bringt Einheimische und Gäste zusammen – bei kostenlosen Treffen und echten Erlebnissen. Regionale Partner tragen die Plattform. Dafür gibt es keine Werbebanner, sondern sichtbare, ehrliche Partnerschaft.', 'Local Moments brings locals and visitors together – at free meetups and genuine experiences. Regional partners support the platform. In return there are no ad banners, just visible, honest partnership.')}</p>
      <div class="pkgs">${pk.map(([id, t, sub, li]) => `<button class="pkg ${f.pkg === id ? 'on' : ''}" data-a="pfPkg" data-v="${id}"><b>${t}</b><span class="muted small">${sub}</span><ul>${li.map(x => `<li>${ic('check')}${x}</li>`).join('')}</ul></button>`).join('')}</div>
      <p class="tiny muted" style="margin-top:8px">${L('Konditionen auf Anfrage – fair und passend zur Größe des Betriebs.', 'Terms on request – fair and suited to the size of your business.')}</p>
      <h2 class="sec-t" style="margin-top:26px">${L('Unverbindlich anfragen', 'Get in touch – no obligation')}</h2>
      ${field(L('Dein Name', 'Your name'), 'pf.name', f.name, { err: e.name })}${field(L('Betrieb / Organisation', 'Business / organisation'), 'pf.biz', f.biz, { err: e.biz })}${field(L('E-Mail', 'Email'), 'pf.email', f.email, { type: 'email', err: e.email })}${field(L('Nachricht (optional)', 'Message (optional)'), 'pf.msg', f.msg, { area: true })}
      <div class="info" style="margin-top:6px">${ic('info')}<div>${L('Beta-Vorschau: Die Anfrage wird nur auf diesem Gerät gespeichert und erscheint beim Betreiber – es wird noch nichts verschickt.', 'Beta preview: the request is only stored on this device and shows up for the operator – nothing is sent yet.')}</div></div>
      <div class="sp40"></div></div><div class="footbar"><button class="btn block" data-a="pfSend">${L('Anfrage vormerken (Beta)', 'Save request (beta)')}</button></div>`;
  };
  V.about = () => `${topbar(L('Über Local Moments', 'About Local Moments'), '', true)}<div class="pad prose" style="padding-top:18px">
    <p>${logo()}</p>
    <p><b>${L('Local Moments bringt Menschen in ihrer Region zusammen.', 'Local Moments brings people together in their region.')}</b> ${L('Bei kostenlosen Treffen von Leuten aus der Nachbarschaft – und bei echten Erlebnissen mit Gastgeber*innen, die ihr Können teilen.', 'At free meetups organised by people from the area – and at genuine experiences with hosts who share their skills.')}</p>
    <p>${L('Für alle: Treffen finden, mitmachen oder selbst eines starten – kostenlos, auf Wunsch mit freiwilliger Hutkasse.', 'For everyone: find meetups, join or start your own – free, optionally with a voluntary tip jar.')}</p>
    <p>${L('Für Gastgeber*innen: Termine anlegen, Plätze verwalten, Gäste erreichen. Bezahlt wird direkt vor Ort.', 'For hosts: create dates, manage spots, reach guests. Payment happens directly on site.')}</p>
    <p>${L('Getragen von regionalen Partnern – ohne Werbebanner und ohne Datenhandel.', 'Supported by regional partners – no ad banners and no selling of data.')}</p>
    <div class="info" style="margin-top:8px">${ic('info')}<div>${L('Beta-Version: Angebote, Gastgeber und Fotos sind Beispiele. Zahlungen und E-Mail-Versand sind noch nicht angebunden; Daten bleiben auf diesem Gerät.', 'Beta version: listings, hosts and photos are examples. Payments and emails are not connected yet; data stays on this device.')}</div></div></div>`;

  /* ----- Gastgeber werden ----- */
  const TYPES = () => [['gewerblich', L('Gewerblich', 'Registered business'), L('Mit Gewerbeanmeldung, z. B. Handwerksbetrieb, Hotel, Gastronomie', 'With business registration, e.g. craft business, hotel, restaurant')], ['freiberuflich', L('Freiberuflich', 'Freelance'), L('z. B. Kursleitung, Bergführung, Fotografie', 'e.g. instructor, mountain guide, photographer')], ['verein', L('Verein', 'Association'), L('Gemeinnützige oder ehrenamtliche Angebote', 'Non-profit or volunteer activities')], ['privat', L('Privatperson', 'Private person'), L('Nur kostenlose, nicht kommerzielle Treffen', 'Free, non-commercial meetups only')]];
  const FREQ = () => [['', L('Bitte wählen', 'Please choose')], ['once', L('Einmalig oder selten', 'Once or rarely')], ['month', L('Etwa einmal im Monat', 'About once a month')], ['week', L('Wöchentlich', 'Weekly')], ['more', L('Mehrmals pro Woche', 'Several times a week')], ['season', L('Saisonal (z. B. nur im Sommer)', 'Seasonal (e.g. summer only)')]];
  const VAT = () => [['', L('Bitte wählen', 'Please choose')], ['klein', L('Kleinunternehmer*in (§ 19 UStG)', 'Small business (VAT-exempt)')], ['regel', L('Umsatzsteuerpflichtig', 'VAT-registered')], ['offen', L('Weiß ich noch nicht', 'Not sure yet')]];
  const DOCS = b => {
    const food = (b.tags || []).some(t => ['genuss', 'kochen', 'huette'].includes(t));
    const l = [['id', L('Identitätsnachweis', 'Proof of identity'), L('Personalausweis oder Reisepass', 'ID card or passport'), true]];
    if (b.type !== 'privat') l.push(['biz', b.type === 'verein' ? L('Vereinsregisterauszug', 'Register of associations extract') : b.type === 'freiberuflich' ? L('Nachweis der Freiberuflichkeit', 'Proof of freelance status') : L('Gewerbeanmeldung', 'Business registration'), b.type === 'freiberuflich' ? L('z. B. Steuernummer-Mitteilung des Finanzamts', 'e.g. tax office registration letter') : L('Kopie oder Foto genügt', 'A copy or photo is enough'), true]);
    l.push(['ins', L('Haftpflichtversicherung', 'Liability insurance'), L('Empfohlen – schützt dich und deine Gäste', 'Recommended – protects you and your guests'), false]);
    l.push(['qual', L('Qualifikation / Zertifikat', 'Qualification / certificate'), L('z. B. Meisterbrief, Trainerlizenz, Bergführer-Ausweis', 'e.g. master craftsman, trainer licence, guide card'), false]);
    if (food) l.push(['hyg', L('Belehrung Lebensmittelhygiene', 'Food hygiene certificate'), L('Für Angebote mit Essen und Getränken (§ 43 IfSG)', 'For experiences with food and drinks'), false]);
    return l;
  };
  const callbackBtn = () => `<button class="cbrow" data-a="sheet" data-k="callback">${ic('phone')}<span class="grow"><b>${L('Lieber persönlich?', 'Prefer to talk?')}</b><span>${L('Wir rufen dich an und richten dein Angebot gemeinsam mit dir ein.', 'We’ll call you and set up your listing together.')}</span></span>${ic('chevron-right')}</button>`;
  const later = () => `<button class="u small" data-a="bhLater">${L('Später weitermachen', 'Continue later')}</button>`;

  /* ----- Gastgeber werden (bezahlte Angebote): erst das Erlebnis, dann die Papiere – 3 Schritte ----- */
  V.become = () => {
    const b = S.bh; if (!b || !b.v2) return topbar('') + empty('circle-alert', L('Nichts geöffnet', 'Nothing open'), '', `<button class="btn" data-a="startBecome">${L('Neu starten', 'Start again')}</button>`);
    const e = b.err || {}, steps = 3;
    if (b.step === 0) return `${topbar('', `<button class="iconbtn" data-a="back" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button>`)}
      <div class="bhero"><img src="img/drechseln.jpg" alt=""><div class="bh-t"><span class="kick"><i></i>${L('Für Gastgeber*innen', 'For hosts')}</span><h1>${L('Teile, was du kannst.', 'Share what you love.')}</h1></div></div>
      <div class="pad" style="padding-top:22px">
        <p class="lead">${L('Kurs, Führung, Verkostung oder Werkstatt-Besuch: Gäste reservieren bei dir und zahlen vor Ort. Keine Provision in der Startphase.', 'Class, tour, tasting or workshop visit: guests reserve with you and pay on site. No commission during the launch phase.')}</p>
        <h2 class="sec-t" style="margin-top:22px">${L('So geht’s – in 3 Schritten', 'How it works – 3 steps')}</h2>
        <div class="steps3">
          <div><i>1</i><b>${L('Dein Erlebnis', 'Your experience')}</b><span>${L('Titel, Foto, Preis – mit Vorschau.', 'Title, photo, price – with preview.')}</span></div>
          <div><i>2</i><b>${L('Du & deine Tätigkeit', 'You & your business')}</b><span>${L('Kontakt und Gewerbe-Angaben.', 'Contact and business details.')}</span></div>
          <div><i>3</i><b>${L('Nachweise', 'Documents')}</b><span>${L('Handyfoto genügt. Dann prüfen wir.', 'A phone photo is enough. Then we review.')}</span></div>
        </div>
        <p class="small muted" style="margin-top:12px">${L('Zwischenstände werden gespeichert – du kannst jederzeit später weitermachen.', 'Your progress is saved – continue any time.')}</p>
        <div class="sp16"></div>${callbackBtn()}
        <p class="small muted" style="margin-top:16px">${L('Nur ein kostenloses Treffen? Dafür brauchst du kein Gewerbe:', 'Just a free meetup? No business needed:')} <button class="u" data-a="startMeet">${L('Treffen starten', 'Start a meetup')}</button></p>
        <div class="sp24"></div></div>
      <div class="footbar"><span class="small muted grow">${L('ca. 5 Minuten · kostenlos', 'approx. 5 minutes · free')}</span><button class="btn" data-a="bhStep" data-d="1">${L('Los geht’s', 'Let’s go')}</button></div>`;
    let body = '';
    if (b.step === 1) {
      const pv = { id: 'preview', type: 'exp', host: 'me', title: b.title || L('Dein Erlebnis', 'Your experience'), tags: [b.tags[0] || 'kreativ'], place: b.place || 'Füssen', price: Math.round(Number(String(b.price).replace(',', '.')) * 100) || 0, dur: 120, min: 2, max: 8, imgs: b.imgs.slice(), cover: { icon: (interest(b.tags[0]) || { icon: 'sparkles' }).icon }, dates: [] };
      body = `<h1 class="h2">${L('Dein Erlebnis', 'Your experience')}</h1><p class="muted" style="margin:6px 0 18px">${L('Ein erster Entwurf genügt – Termine und Details ergänzt du nach der Freigabe.', 'A first draft is enough – you add dates and details after approval.')}</p>
      ${field(L('Titel', 'Title'), 'bh.title', b.title, { ph: L('z. B. Holzschale drechseln in der Werkstatt', 'e.g. Turn a wooden bowl in the workshop'), err: e.title, max: 70 })}
      <div class="field ${e.tags ? 'err' : ''}"><span>${L('Thema', 'Theme')}</span><div class="chips">${C.interests.filter(i => i.id !== 'gemeinschaft').map(i => `<button class="chip ${b.tags.includes(i.id) ? 'on' : ''}" data-a="bhToggle" data-k="tags" data-v="${i.id}">${ic(i.icon)}${intLabel(i)}</button>`).join('')}</div>${e.tags ? `<span class="e">${L('Bitte ein Thema wählen.', 'Please choose a theme.')}</span>` : ''}</div>
      ${field(L('Was erleben Gäste? (2–3 Sätze)', 'What will guests experience? (2–3 sentences)'), 'bh.bio', b.bio, { area: true, max: 400, err: e.bio })}
      <div class="two">${field(L('Preis pro Person (€)', 'Price per person (€)'), 'bh.price', b.price, { type: 'number', mode: 'decimal', err: e.price })}${field(L('Ort', 'Town'), 'bh.place', b.place, { opts: Object.keys(C.places).sort() })}</div>
      <div class="field"><span>${L('Titelbild', 'Cover photo')} <span class="tiny muted">${L('– eigenes Foto später, vorerst ein Beispielbild', '– your own photo later, an example for now')}</span></span><div class="photopick sm">${EXAMPLES.slice(0, 12).map(x => `<button class="${b.imgs[0] === x ? 'on' : ''}" data-a="bhImg" data-v="${x}"><img src="${x}" alt="" loading="lazy">${b.imgs[0] === x ? `<i>${ic('check')}</i>` : ''}</button>`).join('')}</div></div>
      <h3 class="sub3">${L('So sieht es für Gäste aus', 'What guests will see')}</h3><div class="pvcard">${card(pv, true)}</div>`;
    }
    if (b.step === 2) body = `<h1 class="h2">${L('Du & deine Tätigkeit', 'You & your business')}</h1><p class="muted" style="margin:6px 0 18px">${L('Kontaktdaten bleiben privat. Gäste sehen nur deinen Vornamen.', 'Contact details stay private. Guests only see your first name.')}</p>
      <div class="two">${field(L('Vorname', 'First name'), 'bh.first', b.first, { ac: 'given-name', err: e.first })}${field(L('Nachname', 'Last name'), 'bh.last', b.last, { ac: 'family-name', err: e.last })}</div>
      ${field(L('E-Mail', 'Email'), 'bh.email', b.email, { type: 'email', mode: 'email', ac: 'email', err: e.email })}
      ${field(L('Handynummer', 'Mobile number'), 'bh.phone', b.phone, { type: 'tel', mode: 'tel', ac: 'tel', err: e.phone, hint: L('Nur für Rückfragen des Teams.', 'Only for questions from the team.') })}
      <div class="field"><span>${L('Du bietest an als …', 'You offer as …')}</span>${TYPES().filter(t => t[0] !== 'privat').map(([v, l, t]) => `<button class="radio ${b.type === v ? 'on' : ''}" data-a="bhType" data-v="${v}"><span><b>${l}</b><br><span class="small muted">${t}</span></span><span class="o"></span></button>`).join('')}</div>
      ${field(b.type === 'verein' ? L('Name des Vereins', 'Name of the association') : L('Firmenname (falls vorhanden)', 'Business name (if any)'), 'bh.company', b.company, { err: e.company })}
      ${field(L('Geschäftsanschrift', 'Business address'), 'bh.addr', b.addr, { ph: L('Straße, PLZ Ort', 'Street, postcode, town'), err: e.addr, hint: L('Pflichtangabe für gewerbliche Anbieter (Gäste müssen wissen, mit wem sie einen Vertrag schließen).', 'Required for businesses (guests need to know who they contract with).') })}
      ${b.type !== 'verein' ? field(L('Umsatzsteuer', 'VAT status'), 'bh.vat', b.vat, { opts: VAT(), hint: L('Optional – im Zweifel „Weiß ich noch nicht“.', 'Optional – if unsure choose “Not sure yet”.') }) : ''}`;
    if (b.step === 3) body = `<h1 class="h2">${L('Nachweise & absenden', 'Documents & submit')}</h1><p class="muted" style="margin:6px 0 16px">${L('Fotos mit dem Handy genügen. Optionale Nachweise kannst du auch später nachreichen.', 'Phone photos are fine. Optional documents can be added later.')}</p>
      ${DOCS(b).map(([k, l, hint, req]) => `<div class="doc">${ic('file-text')}<div class="grow"><b>${l}</b> ${req ? `<span class="tiny" style="color:var(--bad)">${L('Pflicht', 'Required')}</span>` : `<span class="tiny muted">${L('optional', 'optional')}</span>`}<div class="small muted">${b.docs[k] ? `${ic('check')} ${esc(b.docs[k])}` : esc(hint)}</div>
        <div class="row" style="padding:8px 0 6px"><label class="btn sm out filebtn">${ic('upload')} ${L('Datei wählen', 'Choose file')}<input type="file" data-doc="${k}" accept=".pdf,image/*"></label><label class="btn sm ghost filebtn">${ic('image')} ${L('Foto aufnehmen', 'Take photo')}<input type="file" data-doc="${k}" accept="image/*" capture="environment"></label></div></div></div>`).join('')}
      ${e.docs ? `<p class="small" style="color:var(--bad);margin-top:8px">${e.docs}</p>` : ''}
      <p class="small muted" style="margin-top:12px">${ic('shield-check')} ${L('Nur das Prüfteam sieht deine Nachweise. Das Ausweisfoto löschen wir spätestens 30 Tage nach der Prüfung; gespeichert bleibt nur der Vermerk „geprüft“. Beta: Dateien bleiben auf diesem Gerät.', 'Only the review team sees your documents. We delete the ID photo no later than 30 days after review; only the note “verified” is kept. Beta: files stay on this device.')}</p>
      <div class="sp16"></div>
      <label class="check ${e.rules ? 'err' : ''}"><input type="checkbox" data-bind="bh.rules" ${b.rules ? 'checked' : ''}><span>${L('Ich akzeptiere die', 'I accept the')} <button class="u" data-a="go" data-v="legal" data-k="gastgeber">${L('Gastgeber-Vereinbarung', 'host agreement')}</button>${L(', bestätige meine Angaben und dass meine Nachweise zur Prüfung verarbeitet werden (', ', confirm my details and agree that my documents are processed for the review (')}<button class="u" data-a="go" data-v="legal" data-k="datenschutz">${L('Datenschutz', 'privacy')}</button>).</span></label>
      <div class="info" style="margin-top:10px">${ic('clock')}<div>${L('Wir prüfen meist innerhalb von 3 Werktagen und melden uns unter „Buchungen › Nachrichten“. Dein Entwurf wird danach als erstes Angebot übernommen.', 'We usually review within 3 working days and reply under “Bookings › Messages”. Your draft then becomes your first listing.')}</div></div>`;
    return `${topbar(L(`Schritt ${b.step} von ${steps}`, `Step ${b.step} of ${steps}`), `<button class="iconbtn" data-a="bhLater" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button>`)}
      <div class="progress" style="padding-top:0">${Array.from({ length: steps }, (_, i) => `<i class="${i < b.step ? 'on' : ''}"></i>`).join('')}</div>
      <div class="pad" style="padding-top:22px">${body}<div class="sp24"></div></div>
      <div class="footbar"><button class="u" data-a="bhStep" data-d="-1">${L('Zurück', 'Back')}</button><span class="grow"></span>${b.step < steps ? later() + '<span style="width:12px"></span>' : ''}<button class="btn" data-a="bhStep" data-d="1">${b.step === steps ? L('Absenden', 'Submit') : L('Weiter', 'Next')}</button></div>`;
  };

  /* ----- Treffen starten (kostenlos, privat): direkt anlegen, kurz bestätigen – 2 Schritte ----- */
  const mnNeedsId = m => m.home || m.kids || Number(m.max) > 15;
  V.meetNew = () => {
    const m = S.mn; if (!m) return topbar('') + empty('circle-alert', L('Nichts geöffnet', 'Nothing open'), '', `<button class="btn" data-a="startMeet">${L('Neu starten', 'Start again')}</button>`);
    const e = m.err || {};
    let body = '';
    if (m.step === 1) body = `<h1 class="h2">${L('Dein Treffen', 'Your meetup')}</h1><p class="muted" style="margin:6px 0 18px">${L('Kostenlos und ohne Gewerbe. Das erste Treffen schauen wir uns kurz an, danach geht alles sofort online.', 'Free, no business needed. We take a quick look at your first meetup – after that everything goes live right away.')}</p>
      ${field(L('Was habt ihr vor?', 'What’s the plan?'), 'mn.title', m.title, { ph: L('z. B. Sonntagsspaziergang zum Lechfall', 'e.g. Sunday walk to the Lech falls'), err: e.title, max: 70 })}
      <div class="two">${field(L('Datum', 'Date'), 'mn.date', m.date, { type: 'date', err: e.date })}${field(L('Uhrzeit', 'Time'), 'mn.t', m.t, { type: 'time' })}</div>
      <div class="two">${field(L('Ort', 'Town'), 'mn.place', m.place, { opts: Object.keys(C.places).sort() })}${field(L('Max. Personen', 'Max. people'), 'mn.max', m.max, { type: 'number', mode: 'numeric' })}</div>
      ${field(L('Treffpunkt', 'Meeting point'), 'mn.mp', m.mp, { ph: L('z. B. Café am Marktplatz, Parkplatz Wanderstart', 'e.g. café on the market square, trailhead car park'), err: e.mp, hint: L('Am besten ein öffentlicher Ort. Die genaue Adresse sehen nur angemeldete Teilnehmende.', 'Ideally a public place. Only signed-up participants see the exact address.') })}
      ${field(L('Ein, zwei Sätze dazu (optional)', 'A sentence or two (optional)'), 'mn.desc', m.desc, { area: true, max: 300 })}
      <div class="field"><span>${L('Bild', 'Picture')}</span><div class="photopick sm">${MEET_IMGS.map(x => `<button class="${m.img === x ? 'on' : ''}" data-a="mnImg" data-v="${x}"><img src="${x}" alt="" loading="lazy">${m.img === x ? `<i>${ic('check')}</i>` : ''}</button>`).join('')}</div></div>
      <label class="check"><input type="checkbox" data-bind="mn.tip" ${m.tip ? 'checked' : ''}><span>${L('Freiwillige Hutkasse (kassiert wird nur vor Ort)', 'Voluntary tip jar (only collected on site)')}</span></label>
      <div class="field" style="margin-top:14px"><span>${L('Trifft etwas davon zu?', 'Does any of this apply?')}</span>
        <label class="check"><input type="checkbox" data-bind="mn.home" ${m.home ? 'checked' : ''}><span>${L('Findet bei mir zu Hause statt', 'Takes place at my home')}</span></label>
        <label class="check"><input type="checkbox" data-bind="mn.kids" ${m.kids ? 'checked' : ''}><span>${L('Richtet sich an Kinder', 'Aimed at children')}</span></label>
        ${mnNeedsId(m) ? `<div class="info" style="margin-top:6px">${ic('shield-check')}<div>${L('Dann bitten wir dich im nächsten Schritt kurz um ein Ausweisfoto – zum Schutz deiner Gäste.', 'Then we’ll briefly ask for a photo of your ID in the next step – to protect your guests.')}</div></div>` : ''}</div>
      <div class="sp16"></div>${callbackBtn()}`;
    if (m.step === 2) body = `<h1 class="h2">${L('Kurz zu dir', 'About you')}</h1><p class="muted" style="margin:6px 0 18px">${L('Gäste sehen nur deinen Vornamen. E-Mail und Handy bleiben privat.', 'Guests only see your first name. Email and phone stay private.')}</p>
      ${field(L('Vorname', 'First name'), 'mn.first', m.first, { ac: 'given-name', err: e.first })}
      ${field(L('E-Mail', 'Email'), 'mn.email', m.email, { type: 'email', mode: 'email', ac: 'email', err: e.email })}
      <div class="two">${field(L('Handynummer', 'Mobile number'), 'mn.phone', m.phone, { type: 'tel', mode: 'tel', ac: 'tel', err: e.phone })}${field(L('Code aus der E-Mail', 'Code from the email'), 'mn.code', m.code, { mode: 'numeric', ph: '1234', err: e.code })}</div>
      <p class="tiny muted" style="margin:-6px 0 12px">${L('Den Code schicken wir an deine E-Mail-Adresse. Beta: Es wird noch nichts verschickt – für die Demo gilt der Code 1234.', 'We send the code to your email address. Beta: nothing is sent yet – for the demo, use code 1234.')}</p>
      ${mnNeedsId(m) ? `<div class="doc">${ic('file-text')}<div class="grow"><b>${L('Ausweisfoto', 'Photo of your ID')}</b> <span class="tiny" style="color:var(--bad)">${L('nötig, weil', 'needed because')} ${[m.home && L('bei dir zu Hause', 'at your home'), m.kids && L('für Kinder', 'for children'), Number(m.max) > 15 && L('über 15 Personen', 'over 15 people')].filter(Boolean).join(', ')}</span><div class="small muted">${S.mn.idDoc ? `${ic('check')} ${esc(S.mn.idDoc)}` : L('Nur für die Prüfung, nach spätestens 30 Tagen gelöscht.', 'Only for the review, deleted after 30 days at most.')}</div>
        <div class="row" style="padding:8px 0 6px"><label class="btn sm out filebtn">${ic('image')} ${L('Foto aufnehmen', 'Take photo')}<input type="file" data-mndoc="1" accept="image/*" capture="environment"></label></div>${e.id ? `<span class="e">${e.id}</span>` : ''}</div></div>` : ''}
      <label class="check ${e.rules ? 'err' : ''}"><input type="checkbox" data-bind="mn.rules" ${m.rules ? 'checked' : ''}><span>${L('Ich halte mich an die', 'I follow the')} <button class="u" data-a="sheet" data-k="meetRules">${L('Regeln für Treffen', 'meetup rules')}</button>: ${L('kostenlos, respektvoll, Absagen rechtzeitig in der App.', 'free, respectful, cancellations in good time in the app.')}</span></label>`;
    return `${topbar(L(`Schritt ${m.step} von 2`, `Step ${m.step} of 2`), `<button class="iconbtn" data-a="back" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button>`)}
      <div class="progress" style="padding-top:0"><i class="on"></i><i class="${m.step > 1 ? 'on' : ''}"></i></div>
      <div class="pad" style="padding-top:22px">${body}<div class="sp24"></div></div>
      <div class="footbar">${m.step > 1 ? `<button class="u" data-a="mnStep" data-d="-1">${L('Zurück', 'Back')}</button>` : ''}<span class="grow"></span><button class="btn" data-a="mnStep" data-d="1">${m.step === 2 ? L('Treffen einreichen', 'Submit meetup') : L('Weiter', 'Next')}</button></div>`;
  };
  const MEET_IMGS = ['img/spieleabend.jpg', 'img/wanderin-portrait.jpg', 'img/gitarre.jpg', 'img/kraeuter-wiese.jpg', 'img/yoga-wiese.jpg', 'img/barista.jpg', 'img/mtb-trail.jpg', 'img/familie-kraeuter.jpg'];
  V.meetDone = p => {
    const o = offer(p.id), live = o && oStatus(o) === 'published';
    return `${topbar('', '', true)}<div class="pad success" style="padding-top:30px;text-align:center">
      <div class="ok" style="margin:0 auto 16px"><svg class="draw" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-15"/></svg></div>
      <div class="box"><h1 class="h2">${live ? L('Dein Treffen ist online', 'Your meetup is live') : L('Danke – fast geschafft!', 'Thanks – almost done!')}</h1>
      <p class="muted" style="margin-top:8px">${live ? L('Gäste können sich ab sofort anmelden.', 'Guests can sign up right away.') : L('Wir schauen uns dein erstes Treffen kurz an – meist noch am selben Tag. Du bekommst eine Nachricht unter „Buchungen › Nachrichten“. Weitere Treffen gehen danach sofort online.', 'We’ll take a quick look at your first meetup – usually the same day. You’ll get a message under “Bookings › Messages”. Further meetups go live right away after that.')}</p>
      <div class="sp24"></div><button class="btn block" data-a="home">${L('Zur Startseite', 'Back to home')}</button>
      <p class="tiny muted" style="margin-top:12px">${L('Demo: Die Freigabe erteilst du im Betreiber-Cockpit unter „Freigaben“.', 'Demo: approve it in the operator cockpit under “Approvals”.')}</p></div></div>`;
  };
  V.hostStatus = () => {
    const hs = meHost().status;
    const step = (done, curr, t, s) => `<div class="fact"><div class="avatar sm" style="background:${done ? 'var(--ok)' : curr ? 'var(--warn)' : '#cfcfcf'}">${ic(done ? 'check' : curr ? 'hourglass' : 'circle-check')}</div><div><b>${t}</b><span>${s}</span></div></div>`;
    return `${topbar(L('Deine Bewerbung', 'Your application'), '', true)}<div class="pad" style="padding-top:18px"><div class="facts">
      ${step(true, false, L('Eingereicht', 'Submitted'), L('Danke! Deine Angaben sind da.', 'Thanks! We’ve received your details.'))}
      ${step(hs === 'approved', hs === 'submitted', L('Prüfung durch das Team', 'Review by the team'), hs === 'rejected' ? L('Leider abgelehnt – Details unter „Buchungen › Nachrichten“.', 'Unfortunately declined – details under “Bookings › Messages”.') : L('Wir schauen uns Angaben und Nachweise an.', 'We check your details and documents.'))}
      ${step(false, hs === 'approved', L('Erstes Angebot anlegen', 'Create your first experience'), L('Nach der Freigabe kannst du Angebote erstellen.', 'Once approved you can create experiences.'))}</div>
      <div class="sp24"></div><div class="info brand">${ic('info')}<div>${L('Freigaben erteilt der Betreiber – oben über „Betreiber“ erreichbar.', 'Approvals are granted by the operator – switch to “Operator” at the top.')}</div></div></div>`;
  };

  /* =========================================================
     GASTGEBER
     ========================================================= */
  const myOffersH = () => allOffers().filter(o => o.host === S.hostAs);
  const myOccs = all => myOffersH().filter(o => oStatus(o) === 'published').flatMap(o => occs(o, all)).sort((a, b) => a.d - b.d || a.t.localeCompare(b.t));
  V.today = () => {
    const h = host(S.hostAs), os = myOccs(), offers = myOffersH();
    const bks = S.bookings.filter(b => { const x = occByKey(b.occ); return x && x.o.host === S.hostAs; }).sort((a, b) => b.at - a.at);
    const tasks = os.filter(x => !x.cancelled && !x.sure && days(x.d) <= 3), pend = offers.filter(o => oStatus(o) === 'pending');
    let html = `<div class="pagehead"><div class="between"><h1 class="h1">${L('Hallo', 'Hello')} ${esc(h.first)}</h1><button class="modepill" data-a="mode" data-m="guest">${ic('arrow-left-right')}${L('Gast-Modus', 'Guest mode')}</button></div><p class="muted">${fDL(today())}</p></div>
      <div class="pad"><div class="stats"><div class="stat"><b>${os.filter(x => !x.cancelled && days(x.d) <= 30).length}</b><span>${L('Termine in 30 Tagen', 'Dates in 30 days')}</span></div><div class="stat"><b>${os.filter(x => days(x.d) <= 30).reduce((s, x) => s + (x.cancelled ? 0 : x.taken), 0)}</b><span>${L('Gäste angemeldet', 'Guests booked')}</span></div><div class="stat"><b>${eur(os.filter(x => days(x.d) <= 30 && !x.cancelled).reduce((s, x) => s + x.taken * x.o.price, 0))}</b><span>${L('Umsatz vor Ort', 'Revenue on site')}</span></div></div>`;
    html += `<button class="btn block" style="margin-top:16px" data-a="startWiz">${ic('plus')} ${L('Neues Erlebnis anlegen', 'Create new experience')}</button>`;
    if (offers.some(o => oStatus(o) === 'published')) html += `<button class="linkrow" style="margin-top:8px" data-a="go" data-v="hreport"><span class="row">${ic('layout-dashboard')} <span><b>${L('Dein Cockpit', 'Your dashboard')}</b><br><span class="tiny muted">${L('Aufrufe, Auslastung, Herkunft und Tipps', 'Views, occupancy, sources and tips')}</span></span></span>${ic('chevron-right')}</button>`;
    if (tasks.length || pend.length) {
      html += `<h2 class="sec-t" style="margin-top:28px">${L('Zu erledigen', 'To do')}</h2>`;
      html += tasks.map(x => `<button class="info warn" style="width:100%;text-align:left;margin-bottom:8px" data-a="hocc" data-key="${esc(x.key)}">${ic('hourglass')}<div><b>${esc(T(x.o, 'title'))}, ${rel(x.d)}</b><br>${L(`Mindestzahl (${x.o.min}) noch nicht erreicht. Bestätigen oder absagen?`, `Minimum (${x.o.min}) not reached yet. Confirm or call off?`)}</div></button>`).join('');
      html += pend.map(o => `<button class="info" style="width:100%;text-align:left;margin-bottom:8px" data-a="hoffer" data-id="${o.id}">${ic('eye')}<div><b>${esc(T(o, 'title'))}</b><br>${L('Wird vom Team geprüft.', 'Being reviewed by the team.')}</div></button>`).join('');
    }
    if (offers.length) {
      html += `<h2 class="sec-t" style="margin-top:28px">${L('Neue Reservierungen', 'New reservations')}</h2>`;
      html += bks.length ? bks.slice(0, 5).map(b => { const x = occByKey(b.occ); return `<button class="person" style="width:100%;text-align:left" data-a="hocc" data-key="${esc(b.occ)}"><div class="avatar sm c2">${initial(b.name)}</div><div class="grow"><b>${esc(b.name)}</b> · ${persons(b.persons)}<div class="small muted">${esc(T(x.o, 'title'))} · ${fD(x.d)}</div></div>${b.status === 'active' ? `<span class="pill ok">${L('Neu', 'New')}</span>` : `<span class="pill bad">${L('Storniert', 'Cancelled')}</span>`}</button>`; }).join('')
        : `<p class="muted small">${L('Noch keine neuen Reservierungen. Sobald jemand bucht, erscheint die Reservierung sofort hier.', 'No new reservations yet. As soon as someone books, it appears here instantly.')}</p>`;
      html += `<h2 class="sec-t" style="margin-top:28px">${L('Nächste Termine', 'Upcoming dates')}</h2>${os.slice(0, 4).map(occRow).join('') || `<p class="muted small">${L('Keine Termine geplant.', 'No dates planned.')}</p>`}`;
    } else html += `<div class="sp16"></div>` + empty('@host', L('Noch keine Angebote', 'No experiences yet'), L('Lege dein erstes Erlebnis an. Das Team prüft es, bevor es online geht.', 'Create your first experience. The team reviews it before it goes live.'));
    return html + '<div class="sp40"></div></div>';
  };
  V.hcal = () => {
    const os = myOccs();
    let html = `<div class="pagehead"><h1 class="h1">${L('Kalender', 'Calendar')}</h1></div><div class="pad">`;
    if (!os.length) return html + empty('calendar-days', L('Keine Termine', 'No dates'), L('Termine legst du bei deinen Angeboten an.', 'Add dates to your experiences.')) + '</div>';
    let last = '';
    os.forEach(x => { const k = iso(x.d); if (k !== last) { html += `<div class="dayhead">${fDL(x.d)}</div>`; last = k; } html += occRow(x); });
    return html + '<div class="sp40"></div></div>';
  };
  V.hocc = p => {
    const x = occByKey(p.key); if (!x) return topbar('') + empty('circle-alert', L('Termin nicht gefunden', 'Date not found'), '');
    const o = x.o, future = x.d >= today(), all = S.bookings.filter(b => b.occ === x.key);
    const th = S.threads.find(t => t.occ === x.key && all.some(b => b.id === t.bookingId && b.status === 'active'));
    return `${topbar(L('Termin', 'Date'), '', true)}<div class="pad" style="padding-top:18px">
      <h1 class="h2">${esc(T(o, 'title'))}</h1><p class="muted">${fDL(x.d)} · ${timeRange(x)}</p>
      <div class="sp16"></div><div class="stats"><div class="stat"><b>${x.taken}/${o.max}</b><span>${L('Plätze belegt', 'Spots taken')}</span></div><div class="stat"><b>${o.min}</b><span>${L('Mindestzahl', 'Minimum')}</span></div><div class="stat"><b>${eur(x.taken * o.price)}</b><span>${L('vor Ort', 'on site')}</span></div></div>
      <div class="bar" style="margin-top:14px"><i style="width:${Math.min(100, x.taken / o.max * 100)}%"></i><span class="mk" style="left:${o.min / o.max * 100}%"></span></div>
      <div class="sp16"></div>
      ${x.cancelled ? `<div class="info bad">${ic('x')}<div><b>${L('Abgesagt.', 'Called off.')}</b> ${L('Grund', 'Reason')}: ${esc(x.reason)}</div></div>`
        : x.sure ? `<div class="info ok">${ic('circle-check')}<div><b>${L('Findet statt.', 'Going ahead.')}</b> ${x.hostConfirmed && x.taken < o.min ? L('Du hast den Termin bestätigt.', 'You confirmed this date.') : L('Die Mindestzahl ist erreicht.', 'The minimum has been reached.')}</div></div>`
          : `<div class="info warn">${ic('hourglass')}<div>${L(`Noch ${o.min - x.taken} bis zur Mindestzahl. Du kannst den Termin trotzdem bestätigen oder spätestens 24 Stunden vorher absagen.`, `${o.min - x.taken} more needed. You can still confirm the date or call it off at least 24 hours before.`)}</div></div>`}
      <h2 class="sec-t" style="margin-top:26px">${L('Teilnehmende', 'Participants')}</h2>
      ${all.map(b => `<div class="person"><div class="avatar sm c2">${initial(b.name)}</div><div class="grow"><b>${esc(b.name)}</b> · ${persons(b.persons)}<div class="small muted">${esc(b.email)}${b.phone ? ' · ' + esc(b.phone) : ''} · ${b.code}</div>${b.msg ? `<div class="small" style="margin-top:4px">„${esc(b.msg)}“</div>` : ''}</div>${b.status === 'active' ? `<span class="pill ok">${L('Neu', 'New')}</span>` : `<span class="pill bad">${L('Storniert', 'Cancelled')}</span>`}</div>`).join('')}
      ${sampleGuests(x).map(g => `<div class="person"><div class="avatar sm c4">${initial(g.name)}</div><div class="grow"><b>${esc(g.name)}</b> · ${persons(g.persons)}<div class="small muted">${L('Reserviert', 'Reserved')}</div></div></div>`).join('')}
      ${!all.length && !x.base ? `<p class="muted small">${L('Noch keine Anmeldungen.', 'No sign-ups yet.')}</p>` : ''}
      ${future && !x.cancelled ? `<div class="sp24"></div>
        ${!x.sure ? `<button class="btn block" data-a="confirmOcc" data-key="${esc(x.key)}">${L('Termin bestätigen – findet statt', 'Confirm – this date goes ahead')}</button><div class="sp8"></div>` : ''}
        ${th ? `<button class="btn block ghost" data-a="thread" data-id="${th.id}">${ic('message-square')} ${L('Nachricht an Gast', 'Message guest')}</button><div class="sp8"></div>` : ''}
        <button class="btn block danger" data-a="sheet" data-k="cancelOcc" data-key="${esc(x.key)}">${L('Termin absagen', 'Call off this date')}</button>` : ''}
      <div class="sp40"></div></div>`;
  };
  V.hoffers = () => {
    const list = myOffersH();
    return `<div class="pagehead between"><h1 class="h1">${L('Angebote', 'Experiences')}</h1><button class="btn sm" data-a="startWiz">${ic('plus')} ${L('Neu', 'New')}</button></div><div class="pad">` +
      (list.length ? list.map(o => { const n = nextOcc(o); return `<button class="trip" data-a="hoffer" data-id="${o.id}">${thumb(o)}<div class="grow"><div class="t">${esc(T(o, 'title'))}</div><div class="muted small">${o.price ? eur(o.price) : L('Kostenlos', 'Free')} · ${esc(o.place)}</div><div class="small muted">${n ? L('Nächster Termin: ', 'Next date: ') + fD(n.d) : L('Kein freier Termin', 'No available date')}</div><div style="margin-top:6px">${statusPill(oStatus(o))}</div></div>${ic('chevron-right')}</button>`; }).join('')
        : empty('@host', L('Noch keine Angebote', 'No experiences yet'), L('Erstelle dein erstes Erlebnis oder Treffen.', 'Create your first experience or meetup.'), `<button class="btn" data-a="startWiz">${L('Angebot erstellen', 'Create experience')}</button>`)) + '<div class="sp40"></div></div>';
  };
  V.hoffer = p => {
    const o = offer(p.id); if (!o) return topbar('') + empty('circle-alert', L('Nicht gefunden', 'Not found'), '');
    const st = oStatus(o), os = occs(o), note = S.offerNote[o.id];
    return `${topbar(L('Angebot', 'Experience'), '', true)}<div class="pad" style="padding-top:16px">
      <div class="mini-offer">${thumb(o)}<div class="grow"><b>${esc(T(o, 'title'))}</b><div class="muted small">${o.price ? eur(o.price) + ' ' + L('pro Person', 'per person') : L('Kostenlos', 'Free')} · ${esc(o.place)}</div><div style="margin-top:6px">${statusPill(st)}</div></div></div>
      <div class="sp16"></div>
      ${st === 'pending' ? `<div class="info warn">${ic('eye')}<div>${L('Das Team prüft dein Angebot. Danach ist es für Gäste sichtbar – meist innerhalb von 24 Stunden.', 'The team is reviewing your experience. It becomes visible to guests afterwards – usually within 24 hours.')}</div></div>` : ''}
      ${st === 'rejected' ? `<div class="info bad">${ic('circle-alert')}<div><b>${L('Abgelehnt', 'Declined')}:</b> ${esc(note || '')}</div></div>` : ''}
      ${st === 'suspended' ? `<div class="info bad">${ic('circle-alert')}<div><b>${L('Vom Team gesperrt', 'Suspended by the team')}:</b> ${esc(note || '')}</div></div>` : ''}
      <button class="linkrow" data-a="open" data-id="${o.id}"><span class="row">${ic('eye')} ${L('So sehen Gäste dein Angebot', 'Preview as a guest')}</span>${ic('chevron-right')}</button>
      <button class="linkrow" data-a="go" data-v="promo" data-id="${o.id}"><span class="row">${ic('megaphone')} ${L('Werbematerial & Link teilen', 'Promo card & share link')}</span>${ic('chevron-right')}</button>
      ${st === 'published' ? `<button class="linkrow" data-a="pauseOffer" data-id="${o.id}"><span class="row">${ic('lock')} ${L('Pausieren (für Gäste ausblenden)', 'Pause (hide from guests)')}</span>${ic('chevron-right')}</button>` : ''}
      ${st === 'paused' ? `<button class="linkrow" data-a="pauseOffer" data-id="${o.id}"><span class="row">${ic('door-open')} ${L('Wieder online stellen', 'Put back online')}</span>${ic('chevron-right')}</button>` : ''}
      <div class="between" style="margin-top:26px"><h2 class="sec-t" style="margin:0">${L('Termine', 'Dates')}</h2><button class="btn sm out" data-a="sheet" data-k="addDate" data-id="${o.id}">${ic('plus')} ${L('Termin', 'Date')}</button></div>
      ${os.length ? os.map(occRow).join('') : `<p class="muted small" style="margin-top:10px">${L('Keine kommenden Termine.', 'No upcoming dates.')}</p>`}
      <div class="sp40"></div></div>`;
  };
  V.promo = p => {
    const o = offer(p.id) || myOffersH()[0]; if (!o) return topbar(L('Werbematerial', 'Promo card')) + empty('megaphone', L('Kein Angebot', 'No experience'), L('Lege zuerst ein Angebot an.', 'Create an experience first.'));
    const n = nextOcc(o), im = o.imgs && o.imgs[0] && src(o.imgs[0]);
    if (!window.qrcode) needQR().then(() => render(), () => {});
    return `${topbar(L('Werbematerial', 'Promo card'), '', true)}<div class="pad" style="padding-top:16px">
      <p class="muted" style="margin-bottom:14px">${L('So sieht die Vorschau aus, wenn du den Link in WhatsApp, Instagram oder per E-Mail teilst.', 'This is how the preview looks when you share the link via WhatsApp, Instagram or email.')}</p>
      <div class="sharecard">${im ? `<img src="${im}" alt="">` : ''}<div class="c"><div class="tiny" style="font-weight:700;letter-spacing:1px;text-transform:uppercase">Local Moments</div><h3>${esc(T(o, 'title'))}</h3><div class="small">${esc(o.place)}${n ? ' · ' + fD(n.d) : ''} · ${o.price ? eur(o.price) : L('Kostenlos', 'Free')}</div></div></div>
      <div class="sp16"></div><button class="btn block" data-a="share" data-id="${o.id}">${ic('share')} ${L('Link teilen', 'Share link')}</button>
      <h2 class="sec-t" style="margin-top:28px">${L('QR-Code für Aushang, Speisekarte, Rezeption', 'QR code for posters, menus, reception')}</h2>
      <div class="qrwrap"><div class="qrbox">${window.qrcode ? qrSvg(shareUrl(o, 'qr')) : `<span class="muted small">${L('QR-Code wird erstellt …', 'Creating QR code …')}</span>`}</div>
        <div class="grow"><p class="small">${L('Gäste scannen den Code mit der Handykamera und landen direkt bei deinem Angebot – ohne App-Store, ohne Konto.', 'Guests scan the code with their phone camera and land right on your experience – no app store, no account.')}</p>
        <div class="tiny muted" style="word-break:break-all;margin-top:6px">${esc(shareUrl(o))}</div></div></div>
      <div class="two" style="margin-top:12px"><button class="btn out" data-a="qrSave" data-id="${o.id}">${ic('upload')} ${L('QR speichern', 'Save QR')}</button><button class="btn out" data-a="qrPrint" data-id="${o.id}">${ic('file-text')} ${L('Aushang drucken', 'Print poster')}</button></div>
      <div class="sp40"></div></div>`;
  };
  V.hreport = () => {
    const h = host(S.hostAs), offers = myOffersH().filter(o => oStatus(o) === 'published'), mk = monthKey(), now = new Date();
    const mon = en() ? MONL.en[now.getMonth()] : MONL.de[now.getMonth()], prevMon = (en() ? MON.en : MON.de)[(now.getMonth() + 11) % 12];
    const rows = offers.map(o => {
      const os = occs(o, true).filter(x => !x.cancelled && iso(x.d).slice(0, 7) === mk), guests = os.reduce((a, x) => a + x.taken, 0);
      const saved = seedN(o.id + 'f', 2, 18) + (S.favs.includes(o.id) ? 1 : 0), up = occs(o).filter(x => !x.cancelled && days(x.d) <= 21).length;
      return { o, views: viewsOf(o), saved, dates: os.length, guests, rev: guests * o.price, up };
    });
    const sum = k => rows.reduce((a, r) => a + r[k], 0), V0 = sum('views'), G = sum('guests'), SV = sum('saved'), REV = sum('rev');
    const RES = Math.max(Math.round(G / 2.2), G ? 1 : 0), conv = V0 ? G / V0 * 100 : 0;
    const pct = n => n.toFixed(1).replace('.', en() ? '.' : ',') + ' %';
    // Vormonat (Beta: Beispielwerte) für den Vergleich
    const prev = (v, k) => Math.max(0, Math.round(v * (0.72 + seedN(S.hostAs + k, 0, 45) / 100)));
    const trend = (v, k) => { const p0 = prev(v, k); if (!p0) return ''; const d = Math.round((v - p0) / p0 * 100); return `<em class="tr ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d)} % ${L('ggü.', 'vs')} ${prevMon}</em>`; };
    const tile = (v, l, t) => `<div class="kpi"><b>${v}</b><span>${l}</span>${t || ''}</div>`;
    // Gäste pro Woche: die letzten 8 abgeschlossenen Wochen (Beta: Beispielwerte)
    const wk = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 864e5 + 1) / 7); };
    const weeks = [...Array(8)].map((_, i) => { const d = new Date(now); d.setDate(d.getDate() - (8 - i) * 7); return { l: (en() ? 'W' : 'KW ') + wk(d), v: offers.length ? 3 + i + seedN(S.hostAs + 'w' + i, 0, 4) : 0 }; });
    // Weg zur Buchung
    const fun = [[L('Angebot angesehen', 'Viewed'), V0], [L('Gemerkt', 'Saved'), SV], [L('Reserviert', 'Reserved'), RES]];
    const funnel = fun.map(([l, v], i) => `<div class="fn"><div class="fl"><span>${l}</span><b>${big(v)}</b></div><div class="fb"><i style="width:${V0 ? Math.max(1.5, v / V0 * 100) : 0}%"></i></div>${i ? `<div class="fr">${L('davon', 'of these')} ${pct(fun[i - 1][1] ? v / fun[i - 1][1] * 100 : 0)}</div>` : ''}</div>`).join('');
    // Auslastung der nächsten Termine
    const nexts = offers.flatMap(o => occs(o)).filter(x => !x.cancelled).sort((a, b) => a.d - b.d).slice(0, 5);
    const cap = x => x.taken + x.free;
    const occBars = nexts.map(x => { const c = cap(x) || 1, ok = x.o.type === 'meet' || x.taken >= x.o.min; return `<button class="ob" data-a="hocc" data-key="${esc(x.key)}"><div class="ol"><span>${fD(x.d)} · ${esc(T(x.o, 'title'))}</span><b>${x.taken}/${c}</b></div><div class="obar"><i class="${ok ? 'ok' : 'warn'}" style="width:${Math.min(100, x.taken / c * 100)}%"></i>${x.o.type !== 'meet' ? `<s style="left:${Math.min(100, x.o.min / c * 100)}%" title="${L('Mindestzahl', 'Minimum')}"></s>` : ''}</div><div class="os ${ok ? 'ok' : 'warn'}">${ok ? ic('circle-check') + (x.o.type === 'meet' ? L('Treffen', 'Meetup') : L('Mindestzahl erreicht', 'Minimum reached')) : ic('hourglass') + L(`noch ${x.o.min - x.taken} bis zur Mindestzahl (${x.o.min})`, `${x.o.min - x.taken} more to reach the minimum (${x.o.min})`)}</div></button>`; }).join('');
    // Herkunft (ohne Cookies: nur Zähler je Quelle)
    const srcLocal = S.srcN || {};
    const srcs = [['app', L('Suche in der App', 'Search in the app'), 46], ['link', L('Geteilter Link (WhatsApp, E-Mail)', 'Shared link (WhatsApp, email)'), 24], ['qr', L('QR-Code / Aushang', 'QR code / poster'), 18], ['partner', L('Partner-Seiten', 'Partner pages'), 12]]
      .map(([k, l, w]) => [l, Math.round(V0 * w / 100) + (srcLocal[S.hostAs + ':' + k] || 0)]);
    const smax = Math.max(1, ...srcs.map(x => x[1]));
    const tips = [];
    rows.forEach(r => { if (!r.up) tips.push(L(`„${T(r.o, 'title')}“ hat in den nächsten 3 Wochen keinen Termin. Neue Termine bringen die meisten Buchungen.`, `“${T(r.o, 'title')}” has no date in the next 3 weeks. New dates bring the most bookings.`)); else if (r.views > 120 && r.guests < 3) tips.push(L(`„${T(r.o, 'title')}“ wird oft angesehen, aber selten gebucht. Prüfe Titelbild, Uhrzeit und Preis.`, `“${T(r.o, 'title')}” is viewed often but rarely booked. Check cover photo, time and price.`)); });
    nexts.filter(x => x.o.type !== 'meet' && x.taken < x.o.min && days(x.d) <= 7).slice(0, 1).forEach(x => tips.push(L(`Für ${fD(x.d)} fehlen noch ${x.o.min - x.taken} Gäste. Teile den Link oder häng den QR-Code aus.`, `${fD(x.d)} still needs ${x.o.min - x.taken} guests. Share the link or put up the QR code.`)));
    if (!tips.length && rows.length) tips.push(L('Läuft gut. Teile deinen Link oder QR-Code, z. B. bei Partnern vor Ort.', 'Going well. Share your link or QR code, e.g. with local partners.'));
    if (!offers.length) return `${topbar(L('Dein Cockpit', 'Your dashboard'), '', true)}` + empty('@host', L('Noch keine Zahlen', 'No figures yet'), L('Sobald dein erstes Angebot online ist, siehst du hier Aufrufe, Buchungen und Tipps.', 'Once your first experience is live, you’ll see views, bookings and tips here.'));
    return `${topbar(L('Dein Cockpit', 'Your dashboard'), '', true)}<div class="pad" style="padding-top:12px">
      <p class="muted">${esc(h.first)} · ${mon} ${now.getFullYear()}</p>
      <div class="kpis">${tile(big(V0), L('Aufrufe', 'Views'), trend(V0, 'v'))}${tile(G, L('Gäste', 'Guests'), trend(G, 'g'))}${tile(eur(REV).replace(/,00/, ''), L('Umsatz vor Ort', 'Revenue on site'), trend(REV, 'r'))}${tile(pct(conv), L('Aufruf → Gast', 'View → guest'), `<em>${L('Wie viele Aufrufe zu Gästen werden', 'How many views turn into guests')}</em>`)}</div>
      ${tips.length ? `<h2 class="sec-t" style="margin-top:22px">${L('Das kannst du jetzt tun', 'What you can do now')}</h2>${tips.slice(0, 3).map(t => `<div class="info" style="margin-bottom:8px">${ic('sparkles')}<div>${esc(t)}</div></div>`).join('')}` : ''}
      <div class="chartcard"><h3>${L('Gäste pro Woche', 'Guests per week')}</h3>${barChart(weeks.map(w => w.v), weeks.map(w => w.l), S.barSel, L('Gäste pro Woche', 'Guests per week'))}<p class="tiny muted">${L('Die letzten 8 abgeschlossenen Wochen. Antippen für Werte.', 'The last 8 completed weeks. Tap a bar for its value.')}</p></div>
      <div class="chartcard"><h3>${L('Vom Aufruf zur Reservierung', 'From view to reservation')}</h3>${funnel}<p class="tiny muted" style="margin-top:8px">${L('Viele Aufrufe, wenig Reservierungen? Meist helfen ein besseres Titelbild, mehr Termine oder ein klarerer Titel.', 'Many views but few reservations? A better cover photo, more dates or a clearer title usually help.')}</p></div>
      <div class="chartcard"><h3>${L('Wie voll sind deine nächsten Termine?', 'How full are your next dates?')}</h3>${occBars || `<p class="small muted">${L('Keine kommenden Termine.', 'No upcoming dates.')}</p>`}<p class="tiny muted" style="margin-top:6px">${L('Der Strich markiert die Mindestzahl.', 'The line marks the minimum.')}</p></div>
      <div class="chartcard"><h3>${L('Woher deine Aufrufe kommen', 'Where your views come from')}</h3>${srcs.map(([l, v]) => `<div class="hbar src"><span class="hl">${esc(l)}</span><span class="ht"><i style="width:${v / smax * 100}%"></i></span><b>${v}</b></div>`).join('')}<p class="tiny muted" style="margin-top:6px">${L('So siehst du, ob sich QR-Aushang und Teilen lohnen.', 'This shows whether posters and sharing pay off.')}</p></div>
      <h2 class="sec-t" style="margin-top:22px">${L('Je Angebot', 'Per experience')}</h2>
      <div class="rtable"><div class="rh"><span>${L('Angebot', 'Experience')}</span><span>${L('Aufrufe', 'Views')}</span><span>${L('Gäste', 'Guests')}</span></div>${rows.map(r => `<button class="rr" data-a="hoffer" data-id="${r.o.id}"><span>${esc(T(r.o, 'title'))}</span><span>${r.views}</span><span>${r.guests}</span></button>`).join('')}</div>
      <div class="info" style="margin-top:18px">${ic('lock')}<div>${L('Gezählt wird ohne Cookies: nur wie oft ein Angebot geöffnet wurde und über welchen Weg – nicht von wem.', 'Counted without cookies: only how often a listing was opened and via which route – not by whom.')}</div></div>
      <p class="tiny muted" style="margin-top:10px">${L('Beta: Aufrufe, Vormonat, Wochenwerte und Herkunft sind Beispielwerte, ergänzt um die echten Aufrufe und Buchungen auf diesem Gerät. Ab dem Start kommt zusätzlich am 1. jeden Monats eine Zusammenfassung per E-Mail.', 'Beta: views, previous month, weekly figures and sources are sample values, plus the real views and bookings on this device. From launch, a summary also arrives by email on the 1st of each month.')}</p>
      <div class="sp40"></div></div>`;
  };
  V.hmsgs = () => {
    const list = hostThreads();
    return `<div class="pagehead"><h1 class="h1">${L('Nachrichten', 'Messages')}</h1></div>` + (list.length ? threadList(list, 'host')
      : empty('@chat', L('Keine Nachrichten', 'No messages'), L('Wenn Gäste reservieren oder dir schreiben, siehst du es hier.', 'When guests reserve or message you, you’ll see it here.')));
  };
  V.hmenu = () => {
    const h = host(S.hostAs), meOk = meIsHost();
    return `<div class="pagehead"><h1 class="h1">${L('Menü', 'Menu')}</h1></div>
      <button class="modeswitch" data-a="mode" data-m="guest">${ic('arrow-left-right')}<span class="grow"><b>${L('Zum Gast-Modus wechseln', 'Switch to guest mode')}</b><span>${L('Erlebnisse entdecken und buchen', 'Discover and book experiences')}</span></span>${ic('chevron-right')}</button>
      <button class="profilecard" data-a="go" data-v="hostp" data-id="${h.id}">${avatar(h, 'lg')}<div class="grow"><b style="font-size:19px">${esc(h.name)}</b><div class="muted small">${esc(HT(h, 'role'))}</div><div class="u small" style="margin-top:4px">${L('Öffentliches Profil ansehen', 'View public profile')}</div></div></button>
      <div class="plist"><div class="ph2">${L('Gastgeber-Profil wechseln', 'Switch host profile')}</div>
        ${['stefanie', 'johannes', 'lena', 'georg', 'luca', 'franz'].concat(meOk ? ['me'] : []).map(id => { const x = host(id); return `<button class="linkrow" data-a="mode" data-m="host" data-as="${id}"><span class="row">${avatar(x, 'sm')}<span>${esc(x.name)}${id === 'me' ? L(' (du)', ' (you)') : ''}<br><span class="tiny muted">${esc(HT(x, 'role'))}</span></span></span>${S.hostAs === id ? ic('check') : ic('chevron-right')}</button>`; }).join('')}
        <div class="ph2">${L('Werkzeuge', 'Tools')}</div>
        <button class="linkrow" data-a="go" data-v="hreport"><span class="row">${ic('layout-dashboard')} ${L('Dein Cockpit', 'Your dashboard')}</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="go" data-v="promo"><span class="row">${ic('megaphone')} ${L('Werbematerial & QR-Code', 'Promo card & QR code')}</span>${ic('chevron-right')}</button>
        <div class="linkrow" style="display:block"><span class="row">${ic('wallet')} <b>${L('Zahlungen', 'Payments')}</b></span><p class="small muted" style="margin:6px 0 0 32px">${L('Gäste bezahlen direkt bei dir. Über die Plattform wird keine Zahlung abgewickelt – in der Startphase ohne Provision.', 'Guests pay you directly. No payments run through the platform – commission-free during launch.')}</p></div>
        <button class="linkrow" data-a="go" data-v="legal" data-k="gastgeber"><span class="row">${ic('file-text')} ${L('Gastgeber-Vereinbarung', 'Host agreement')}</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="go" data-v="legal" data-k="richtlinien"><span class="row">${ic('shield-check')} ${L('Community-Richtlinien', 'Community guidelines')}</span>${ic('chevron-right')}</button>
        <div class="sp40"></div></div>`;
  };

  /* ----- Angebot erstellen ----- */
  const WIZ = 6;
  const EXAMPLES = ['img/kraeuter-wiese.jpg', 'img/kerzen-seife.jpg', 'img/drechseln.jpg', 'img/toepfern.jpg', 'img/barista.jpg', 'img/kochkurs.jpg', 'img/weinabend.jpg', 'img/kaeserei.jpg', 'img/brotzeit-alpe.jpg', 'img/gipfel-sonnenaufgang.jpg', 'img/fotokurs.jpg', 'img/yoga-huette.jpg', 'img/ebike-see.jpg', 'img/mountainbike.jpg', 'img/familie-kraeuter.jpg', 'img/spieleabend.jpg'];
  V.wiz = () => {
    const w = S.wiz, e = w.err || {}, meet = w.type === 'meet';
    let b = '';
    if (w.step === 1) b = `<h1 class="h2">${L('Was bietest du an?', 'What are you offering?')}</h1><div class="sp16"></div>
      ${[['exp', L('Erlebnis mit Preis', 'Paid experience'), L('Kurs, Führung, Verkostung …', 'Class, tour, tasting …')], ['meet', L('Kostenloses Treffen', 'Free meetup'), L('Spaziergang, Stammtisch, Spieleabend …', 'Walk, get-together, game night …')]].map(([v, l, s]) => `<button class="radio ${w.type === v ? 'on' : ''}" data-a="wizSet" data-k="type" data-v="${v}"><span><b>${l}</b><br><span class="small muted">${s}</span></span><span class="o"></span></button>`).join('')}
      <div class="sp24"></div>${field(L('Titel', 'Title'), 'wiz.title', w.title, { ph: L('z. B. Kräuterwanderung am Alpsee', 'e.g. Herb walk by the lake'), err: e.title, max: 70 })}
      <div class="field ${e.tag ? 'err' : ''}"><span>${L('Kategorie', 'Category')}</span><div class="chips">${C.interests.map(i => `<button class="chip ${w.tag === i.id ? 'on' : ''}" data-a="wizSet" data-k="tag" data-v="${i.id}">${ic(i.icon)}${intLabel(i)}</button>`).join('')}</div>${e.tag ? `<span class="e">${L('Bitte eine Kategorie wählen.', 'Please pick a category.')}</span>` : ''}</div>`;
    if (w.step === 2) b = `<h1 class="h2">${L('Fotos', 'Photos')}</h1><p class="muted small" style="margin:6px 0 14px">${L('Gute Fotos verkaufen dein Erlebnis. Das erste Foto ist das Titelbild.', 'Great photos sell your experience. The first photo is the cover.')}</p>
      <div class="upl">
        <label class="uplbtn">${ic('image')}<b>${L('Foto aufnehmen', 'Take photo')}</b><span>${L('Kamera öffnen', 'Open camera')}</span><input type="file" accept="image/*" capture="environment" data-up="wiz"></label>
        <label class="uplbtn">${ic('upload')}<b>${L('Aus Galerie', 'From gallery')}</b><span>${L('Bis zu 5 Fotos', 'Up to 5 photos')}</span><input type="file" accept="image/*" multiple data-up="wiz"></label>
      </div>
      ${w.imgs.length ? `<div class="chosen">${w.imgs.map((s, i) => `<div class="ch"><img src="${src(s)}" alt="">${i === 0 ? `<span class="cv">${L('Titelbild', 'Cover')}</span>` : `<button class="mk1" data-a="wizCover" data-i="${i}">${L('Als Titel', 'Make cover')}</button>`}<button class="rm" data-a="wizRm" data-i="${i}" aria-label="${L('Entfernen', 'Remove')}">${ic('x')}</button></div>`).join('')}</div>` : ''}
      ${e.imgs ? `<p class="small" style="color:var(--bad);margin-top:8px">${L('Bitte mindestens ein Foto wählen.', 'Please add at least one photo.')}</p>` : ''}
      <h3 class="sub3">${L('Kein eigenes Foto zur Hand? Beispielbild wählen:', 'No photo at hand? Pick an example image:')}</h3>
      <div class="photopick">${EXAMPLES.map(s => `<button class="${w.imgs.includes(s) ? 'on' : ''}" data-a="wizEx" data-v="${s}"><img src="${s}" alt="" loading="lazy">${w.imgs.includes(s) ? `<i>${ic('check')}</i>` : ''}</button>`).join('')}</div>`;
    if (w.step === 3) b = `<h1 class="h2">${L('Beschreibung', 'Description')}</h1><div class="sp16"></div>
      ${field(L('Kurz in einem Satz', 'In one sentence'), 'wiz.sub', w.sub, { ph: L('Was erleben Gäste?', 'What will guests experience?'), err: e.sub, max: 140 })}
      ${field(L('Ausführlich', 'In detail'), 'wiz.desc', w.desc, { area: true, ph: L('Ablauf, Besonderheiten, für wen geeignet …', 'What happens, highlights, who it’s for …'), err: e.desc })}
      ${field(L('Inklusive (optional, mit Komma trennen)', 'Included (optional, comma-separated)'), 'wiz.inc', w.inc, { ph: L('z. B. Material, Getränke', 'e.g. materials, drinks') })}
      ${field(L('Mitbringen (optional)', 'What to bring (optional)'), 'wiz.bring', w.bring, { ph: L('z. B. Wanderschuhe, Regenjacke', 'e.g. hiking boots, rain jacket') })}`;
    if (w.step === 4) b = `<h1 class="h2">${L('Wo trefft ihr euch?', 'Where do you meet?')}</h1><div class="sp16"></div>
      ${field(L('Ort', 'Town'), 'wiz.place', w.place, { opts: Object.keys(C.places) })}
      ${hasL() ? `<div class="field"><span>${L('Genauer Treffpunkt auf der Karte', 'Exact meeting point on the map')}</span><div class="pickmap"><div class="maphost" data-map="pick"></div></div><small id="pickhint"></small></div>` : ''}
      ${field(L('Treffpunkt', 'Meeting point'), 'wiz.mp', w.mp, { ph: L('z. B. Parkplatz am Seeufer', 'e.g. car park by the lake'), err: e.mp })}
      ${field(L('Adresse', 'Address'), 'wiz.addr', w.addr, { ph: L('Straße, PLZ Ort', 'Street, postcode, town'), err: e.addr })}
      ${field(L('Drinnen oder draußen?', 'Indoors or outdoors?'), 'wiz.setting', w.setting, { opts: [['Draußen', L('Draußen', 'Outdoors')], ['Drinnen', L('Drinnen', 'Indoors')]] })}`;
    if (w.step === 5) b = `<h1 class="h2">${meet ? L('Gruppe & erster Termin', 'Group & first date') : L('Preis, Gruppe & Termin', 'Price, group & date')}</h1><div class="sp16"></div>
      ${meet ? `<div class="info" style="margin-bottom:12px">${ic('hand-heart')}<div>${L('Treffen sind immer kostenlos und nicht kommerziell.', 'Meetups are always free and non-commercial.')}</div></div>
      <label class="check tipcheck"><input type="checkbox" data-bind="wiz.tip" ${w.tip ? 'checked' : ''}><span><b>${L('Freiwillige Hutkasse anbieten', 'Offer a voluntary tip jar')}</b><br><span class="small muted">${L('Gäste sehen „Kostenlos · Hutkasse“ und können dir vor Ort etwas geben, wenn sie möchten. Ideal, um als Gastgeber*in erst einmal auszuprobieren.', 'Guests see “Free · Tip jar” and can give you something on site if they like. Ideal for trying out hosting first.')}</span></span></label>
      <p class="tiny muted" style="margin:4px 0 16px 30px">${L('Steuer-Hinweis: Auch freiwillige Beiträge können steuerpflichtig sein. Für Privatpersonen bleiben gelegentliche Einkünfte dieser Art meist steuerfrei, solange sie im Jahr unter 256 € liegen (Freigrenze); bei regelmäßigen Einnahmen frag bitte deine Steuerberatung.', 'Tax note: voluntary contributions can be taxable too. For private individuals, occasional income of this kind usually stays tax-free below €256 a year (exemption limit); if it becomes regular, please ask a tax adviser.')}</p>` : field(L('Preis pro Person (€)', 'Price per person (€)'), 'wiz.price', w.price, { type: 'number', mode: 'decimal', err: e.price, min: 1 })}
      <div class="two">${field(L('Mindestens', 'Minimum'), 'wiz.min', w.min, { type: 'number', mode: 'numeric', min: 1 })}${field(L('Höchstens', 'Maximum'), 'wiz.max', w.max, { type: 'number', mode: 'numeric', err: e.max, min: 1 })}</div>
      ${field(L('Dauer', 'Duration'), 'wiz.dur', w.dur, { opts: [60, 90, 120, 150, 180, 240, 300].map(m => [m, durTxt(m)]) })}
      ${meet ? '' : field(L('Zahlung vor Ort', 'Payment on site'), 'wiz.pay', w.pay, { opts: [['Bar vor Ort', L('Bar vor Ort', 'Cash on site')], ['Bar oder EC-Karte vor Ort', L('Bar oder EC-Karte vor Ort', 'Cash or debit card on site')], ['Bar oder per Überweisung', L('Bar oder per Überweisung', 'Cash or bank transfer')]] })}
      ${field(L('Kostenlos stornieren bis', 'Free cancellation until'), 'wiz.cancel', w.cancel, { opts: [['24', L('24 Stunden vorher', '24 hours before')], ['48', L('48 Stunden vorher', '48 hours before')], ['72', L('72 Stunden vorher', '72 hours before')]] })}
      ${field(L('Datum', 'Date'), 'wiz.date', w.date, { type: 'date', err: e.date, min: iso(addD(today(), 1)) })}
      <div class="two">${field(L('Beginn', 'Start'), 'wiz.t', w.t, { type: 'time' })}${field(L('Ende', 'End'), 'wiz.te', w.te, { type: 'time' })}</div>
      ${field(L('Wiederholen', 'Repeat'), 'wiz.rep', w.rep, { opts: [['1', L('Nur einmal', 'Once')], ['4', L('Wöchentlich, 4 Termine', 'Weekly, 4 dates')], ['8', L('Wöchentlich, 8 Termine', 'Weekly, 8 dates')]] })}`;
    if (w.step === 6) b = `<h1 class="h2">${L('Prüfen & einreichen', 'Review & submit')}</h1><p class="muted small" style="margin:6px 0 16px">${L('So erscheint dein Angebot in der Suche:', 'This is how your experience appears in search:')}</p>
        <div style="max-width:270px">${card(wizOffer(), true)}</div><div class="sp16"></div>
        <label class="check ${e.ok ? 'err' : ''}"><input type="checkbox" data-bind="wiz.rights" ${w.rights ? 'checked' : ''}><span>${L('Ich habe die Rechte an den Fotos und Texten.', 'I own the rights to the photos and texts.')}</span></label>
        <label class="check ${e.ok ? 'err' : ''}"><input type="checkbox" data-bind="wiz.rules" ${w.rules ? 'checked' : ''}><span>${L('Das Angebot entspricht den Community-Richtlinien.', 'This listing follows the community guidelines.')}</span></label>
        <div class="info" style="margin-top:8px">${ic('shield-check')}<div>${L('Jedes neue Angebot wird vom Team geprüft, bevor es online geht.', 'Every new listing is reviewed by the team before going live.')}${hostOk(host(S.hostAs)) ? '' : L(' Dein Gastgeber-Profil muss vorher freigegeben sein.', ' Your host profile must be approved first.')}</div></div>`;
    return `${topbar(L(`Schritt ${w.step} von ${WIZ}`, `Step ${w.step} of ${WIZ}`), `<button class="iconbtn" data-a="back" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button>`)}
      <div class="progress" style="padding-top:0">${Array.from({ length: WIZ }, (_, i) => `<i class="${i < w.step ? 'on' : ''}"></i>`).join('')}</div>
      <div class="pad" style="padding-top:22px">${b}<div class="sp24"></div></div>
      <div class="footbar">${w.step > 1 ? `<button class="u" data-a="wizStep" data-d="-1">${L('Zurück', 'Back')}</button>` : ''}<span class="grow"></span><button class="btn" data-a="wizStep" data-d="1">${w.step === WIZ ? L('Zur Prüfung einreichen', 'Submit for review') : L('Weiter', 'Next')}</button></div>`;
  };
  function wizOffer() {
    const w = S.wiz, meet = w.type === 'meet', d = parse(w.date || iso(addD(today(), 7))), rep = Number(w.rep) || 1;
    const list = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
    return {
      id: w.id || 'preview', type: w.type, host: S.hostAs, title: w.title || L('Dein Titel', 'Your title'), tags: [w.tag || 'gemeinschaft'], place: w.place,
      price: meet ? 0 : Math.round(Number(String(w.price).replace(',', '.')) * 100) || 0, dur: Number(w.dur), min: Number(w.min) || 1, max: Number(w.max) || 10,
      tip: meet ? !!w.tip : false, sub: w.sub, desc: String(w.desc || '').split(/\n+/).filter(Boolean), inc: list(w.inc), bring: list(w.bring), own: meet ? L('Eventuelle Verzehrkosten zahlt jede*r selbst', 'Everyone pays for their own food and drinks') : '',
      geo: w.geo || C.places[w.place], mp: w.mp, addr: w.addr || w.place, setting: w.setting === 'Draußen' ? L('Draußen', 'Outdoors') : L('Drinnen', 'Indoors'), age: L('für alle', 'All ages'), pay: w.pay, cancel: L(`Kostenlos stornieren bis ${w.cancel} Stunden vor Beginn.`, `Free cancellation up to ${w.cancel} hours before the start.`),
      imgs: w.imgs.slice(), cover: { icon: (interest(w.tag) || { icon: 'sparkles' }).icon, bg: '#2d4b3f', fg: '#f1e4c8', label: w.title || '' },
      dates: Array.from({ length: rep }, (_, i) => ({ abs: iso(addD(d, 7 * i)), t: w.t, te: w.te, taken: 0 })),
    };
  }

  /* =========================================================
     BETREIBER
     ========================================================= */
  const hostsAll = () => C.hosts.map(h => host(h.id)).concat(S.me.host ? [meHost()] : []);
  function weekNo(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / DAY + 1) / 7); }
  function statsNow() {
    const st = C.stats, act = S.bookings.filter(b => b.status === 'active');
    const weeks = st.weeks.slice(); weeks[weeks.length - 1] += act.length;
    const labels = weeks.map((_, i) => L('KW ', 'W') + weekNo(addD(today(), -7 * (weeks.length - 1 - i))));
    const b30 = weeks.slice(-4).reduce((a, b) => a + b, 0);
    const guests = Math.round(st.weeks.slice(-4).reduce((a, b) => a + b, 0) * st.avgGuests) + act.reduce((s, b) => s + b.persons, 0);
    const revenue = st.revenueBase + act.reduce((s, b) => s + b.total, 0);
    const byTag = Object.assign({}, st.byTag); act.forEach(b => { const o = offer(b.offerId); if (o) byTag[o.tags[0]] = (byTag[o.tags[0]] || 0) + 1; });
    const up = visibleOffers().flatMap(o => occs(o)).filter(x => !x.cancelled && days(x.d) <= 30);
    const util = up.length ? Math.round(up.reduce((s, x) => s + x.taken, 0) / up.reduce((s, x) => s + x.o.max, 0) * 100) : 0;
    return { weeks, labels, b30, guests, revenue, byTag, util, hosts: hostsAll().filter(h => h.status === 'approved').length, live: visibleOffers().length, news: st.newsletter + (S.me.news ? 1 : 0) };
  }
  function barChart(vals, labels, selIdx, aria) {
    const W = 340, H = 150, pb = 22, pt = 18, max = Math.max(...vals) * 1.15, bw = (W - 8) / vals.length - 8;
    const y = v => pt + (H - pb - pt) * (1 - v / max);
    const last = vals.length - 1, show = selIdx != null ? selIdx : last;
    const grid = [0.5, 1].map(f => `<line x1="0" x2="${W}" y1="${y(max / 1.15 * f)}" y2="${y(max / 1.15 * f)}" stroke="#ececec" stroke-width="1"/>`).join('');
    const bars = vals.map((v, i) => { const x = 4 + i * (bw + 8); const top = y(v), h = H - pb - top; return `<g data-a="barSel" data-i="${i}" style="cursor:pointer"><rect x="${x - 4}" y="0" width="${bw + 8}" height="${H}" fill="transparent"/><path d="M${x},${H - pb} V${top + 4} q0,-4 4,-4 h${bw - 8} q4,0 4,4 V${H - pb} Z" fill="${i === show ? '#17332d' : '#9fb7ae'}"/><text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#6a6a6a">${labels[i]}</text>${i === show ? `<text x="${x + bw / 2}" y="${top - 6}" text-anchor="middle" font-size="12" font-weight="700" fill="#222">${v}</text>` : ''}<title>${labels[i]}: ${v}</title></g>`; }).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria || L('Buchungen pro Woche', 'Bookings per week')}">${grid}<line x1="0" x2="${W}" y1="${H - pb}" y2="${H - pb}" stroke="#cfcfcf"/>${bars}</svg>`;
  }
  const fillN = () => C.offers.filter(o => o.fill).length;
  V.aover = () => {
    const s = statsNow(), sel = S.barSel;
    const cbs = (S.callbacks || []).filter(c => c.st === 'open');
    const hq = hostsAll().filter(h => h.status === 'submitted').length, oq = allOffers().filter(o => oStatus(o) === 'pending').length, rq = S.reports.filter(r => r.st === 'open').length;
    const tags = Object.entries(s.byTag).sort((a, b) => b[1] - a[1]), tmax = tags[0][1];
    const tile = (v, l, sub) => `<div class="kpi"><b>${v}</b><span>${l}</span>${sub ? `<em>${sub}</em>` : ''}</div>`;
    return `<div class="pagehead"><h1 class="h1">${L('Übersicht', 'Overview')}</h1><p class="muted">${RG().name} · ${L('letzte 30 Tage', 'last 30 days')}</p></div><div class="pad">
      ${cbs.length ? `<div class="cblist"><b>${ic('phone')} ${L('Rückruf-Wünsche', 'Callback requests')} (${cbs.length})</b>${cbs.map(c => `<div class="cbitem"><div class="grow"><b>${esc(c.name)}</b> · <a href="tel:${esc(c.phone)}">${esc(c.phone)}</a><div class="small muted">${{ vm: L('vormittags', 'mornings'), nm: L('nachmittags', 'afternoons'), ab: L('abends', 'evenings') }[c.time] || ''} · ${esc(c.w)}${c.note ? ' · ' + esc(c.note) : ''}</div></div><button class="btn sm ghost" data-a="cbDone" data-id="${c.id}">${L('Erledigt', 'Done')}</button></div>`).join('')}</div>` : ''}
      ${hq + oq + rq ? `<div class="todo">${hq ? `<button data-a="tabTo" data-t="aqueue" data-s="hosts">${ic('badge-check')}<b>${hq}</b> ${L('Bewerbung(en) prüfen', 'application(s) to review')}</button>` : ''}${oq ? `<button data-a="tabTo" data-t="aqueue" data-s="offers">${ic('store')}<b>${oq}</b> ${L('Angebot(e) freigeben', 'listing(s) to approve')}</button>` : ''}${rq ? `<button data-a="tabTo" data-t="areports">${ic('flag')}<b>${rq}</b> ${L('Meldung(en) offen', 'open report(s)')}</button>` : ''}</div>` : `<div class="info ok">${ic('circle-check')}<div>${L('Alles erledigt – keine offenen Freigaben.', 'All done – nothing waiting for approval.')}</div></div>`}
      <div class="kpis">${tile(big(s.b30), L('Buchungen', 'Bookings'))}${tile(big(s.guests), L('Gäste', 'Guests'))}${tile(eur(s.revenue).replace(/,00/, ''), L('Umsatz der Gastgeber', 'Host revenue'), L('vor Ort bezahlt', 'paid on site'))}${tile(s.util + ' %', L('Auslastung', 'Occupancy'), L('nächste 30 Tage', 'next 30 days'))}${tile(s.hosts, L('Aktive Gastgeber', 'Active hosts'))}${tile(s.live, L('Angebote online', 'Live listings'))}</div>
      <div class="chartcard"><h3>${L('Buchungen pro Woche', 'Bookings per week')}</h3>${barChart(s.weeks, s.labels, sel)}<p class="tiny muted">${L('Antippen für Werte.', 'Tap a bar for its value.')} ${sel != null ? `<b>${s.labels[sel]}: ${s.weeks[sel]} ${L('Buchungen', 'bookings')}</b>` : ''}</p></div>
      <div class="chartcard"><h3>${L('Buchungen nach Kategorie', 'Bookings by category')}</h3>${tags.map(([k, v]) => { const i = interest(k); return `<div class="hbar"><span class="hl">${i ? esc(intLabel(i)) : k}</span><span class="ht"><i style="width:${v / tmax * 100}%"></i></span><b>${v}</b></div>`; }).join('')}</div>
      ${(() => { const now = Date.now(), plan = S.bookings.flatMap(b => mailPlan(b).map(m => Object.assign({ b }, m))).filter(m => m.at >= now - 6e4).sort((a, b) => a.at - b.at); return `<div class="chartcard"><h3>${ic('mail')} ${L('Automatische Nachrichten', 'Automatic messages')}</h3><p class="tiny muted" style="margin:-4px 0 10px">${L('Bestätigung, Erinnerung am Vortag, Teilnehmerliste, Danke-Mail. Beta: Vorschau, es wird noch nichts versendet.', 'Confirmation, reminder the day before, guest list, thank-you email. Beta: preview, nothing is sent yet.')}</p>${plan.length ? plan.slice(0, 6).map(m => `<div class="mp"><b>${fWhen(m.at)}</b><span>${esc(m.t)} · ${esc(m.b.name)}</span></div>`).join('') : `<p class="small muted">${L('Noch nichts geplant – sobald gebucht wird, erscheinen die Nachrichten hier.', 'Nothing planned yet – messages appear here as soon as someone books.')}</p>`}</div>`; })()}
      <div class="kpis two">${tile(s.news, L('Newsletter-Einwilligungen', 'Newsletter opt-ins'))}${tile(C.stats.hostsWaitlist, L('Gastgeber auf Warteliste', 'Hosts on waitlist'))}</div>
      <div class="chartcard"><div class="linkrow" style="padding:0"><span class="row">${ic('store')}<span><b>${L('Zusätzliche Beispielangebote', 'Extra sample listings')}</b><br><span class="tiny muted">${L(`${fillN()} erfundene Angebote im ganzen Allgäu, damit die Demo gefüllt wirkt. Für echte Inhalte ausblenden.`, `${fillN()} invented listings across the Allgäu so the demo feels full. Hide them for real content.`)}</span></span></span><button class="toggle ${S.hideFill ? '' : 'on'}" data-a="toggleFill" role="switch" aria-checked="${!S.hideFill}" aria-label="${L('Beispielangebote anzeigen', 'Show sample listings')}"></button></div></div>
      ${(S.preq || []).length ? `<div class="chartcard"><h3>${L('Partner-Anfragen', 'Partner requests')}</h3>${S.preq.map(r => `<div class="person"><div class="avatar sm c2">${initial(r.biz)}</div><div class="grow"><b>${esc(r.biz)}</b> · ${esc(r.pkg)}<div class="small muted">${esc(r.name)} · ${esc(r.email)}</div>${r.msg ? `<div class="small">„${esc(r.msg)}“</div>` : ''}</div></div>`).join('')}</div>` : ''}
      <p class="tiny muted" style="margin-top:10px">${L('Beta: Grundwerte sind Beispielwerte, ergänzt um die Buchungen auf diesem Gerät.', 'Beta: base figures are sample values, plus the bookings made on this device.')}</p>
      <div class="sp40"></div></div>`;
  };
  V.aqueue = () => {
    const seg = S.qSeg || 'hosts';
    let body = '';
    if (seg === 'hosts') {
      const list = hostsAll().filter(h => h.status !== 'community'), q = list.filter(h => h.status === 'submitted'), rest = list.filter(h => h.status !== 'submitted');
      const row = h => `<button class="trip" data-a="go" data-v="ahost" data-id="${h.id}">${avatar(h)}<div class="grow"><div class="t">${esc(h.name)}</div><div class="muted small">${esc(HT(h, 'role'))} · ${esc(h.place)}</div></div>${{ submitted: `<span class="pill warn">${L('Prüfen', 'Review')}</span>`, approved: `<span class="pill ok">${L('Freigegeben', 'Approved')}</span>`, rejected: `<span class="pill bad">${L('Abgelehnt', 'Declined')}</span>` }[h.status] || ''}</button>`;
      body = `<div class="dayhead">${L('Warten auf Prüfung', 'Waiting for review')}</div>${q.map(row).join('') || `<p class="muted small" style="padding:10px 0">${L('Keine offenen Bewerbungen.', 'No open applications.')}</p>`}<div class="dayhead">${L('Alle Gastgeber', 'All hosts')}</div>${rest.map(row).join('')}`;
    } else {
      const all = allOffers(), q = all.filter(o => oStatus(o) === 'pending'), rest = all.filter(o => oStatus(o) !== 'pending');
      const row = o => `<button class="trip" data-a="go" data-v="aoffer" data-id="${o.id}">${thumb(o)}<div class="grow"><div class="t">${esc(T(o, 'title'))}</div><div class="muted small">${esc(host(o.host).name)} · ${o.price ? eur(o.price) : L('Kostenlos', 'Free')}</div><div style="margin-top:6px">${statusPill(oStatus(o))}</div></div>${ic('chevron-right')}</button>`;
      body = `<div class="dayhead">${L('Warten auf Freigabe', 'Waiting for approval')}</div>${q.map(row).join('') || `<p class="muted small" style="padding:10px 0">${L('Nichts offen.', 'Nothing pending.')}</p>`}<div class="dayhead">${L('Alle Angebote', 'All listings')}</div>${rest.map(row).join('')}`;
    }
    return `<div class="pagehead"><h1 class="h1">${L('Freigaben', 'Approvals')}</h1></div><div class="seg"><button class="${seg === 'hosts' ? 'on' : ''}" data-a="qSeg" data-s="hosts">${L('Gastgeber', 'Hosts')}</button><button class="${seg === 'offers' ? 'on' : ''}" data-a="qSeg" data-s="offers">${L('Angebote', 'Listings')}</button></div><div class="pad">${body}<div class="sp40"></div></div>`;
  };
  V.ahost = p => {
    const h = host(p.id), me = h.id === 'me';
    const docs = me ? DOCS(h).filter(([k]) => h.docs[k]).map(([k, t]) => ({ t, f: h.docs[k] })) : (h.docs || []).map(d => ({ t: d.t, f: d.f }));
    const tp = TYPES().find(t => t[0] === (h.type || 'gewerblich'));
    const kv = (k, v) => v ? `<div class="kv"><span>${k}</span><span>${esc(v)}</span></div>` : '';
    return `${topbar(L('Bewerbung', 'Application'), '', true)}<div class="pad" style="padding-top:18px">
      <div class="row">${avatar(h, 'lg')}<div><h1 class="h2">${esc(h.name)}</h1><p class="muted">${esc(HT(h, 'role'))} · ${esc(h.place)}</p></div></div>
      ${me ? `<div class="hr"></div><h2 class="sec-t">${L('Kontakt', 'Contact')}</h2>${kv(L('E-Mail', 'Email'), h.email)}${kv(L('Telefon', 'Phone'), h.phone)}${kv('Web', h.web)}` : ''}
      <div class="hr"></div><h2 class="sec-t">${L('Angebot', 'Experiences')}</h2>
      ${me && h.tags ? `<div class="chips" style="margin-bottom:10px">${h.tags.map(t => `<span class="chip on">${esc(intLabel(interest(t)))}</span>`).join('')}</div>` : ''}
      <p>${esc(HT(h, 'bio'))}</p>
      ${me && h.exp ? `<p class="small" style="margin-top:8px"><b>${L('Erfahrung', 'Experience')}:</b> ${esc(h.exp)}</p>` : ''}
      <div class="sp8"></div>${kv(L('Sprachen', 'Languages'), HT(h, 'langs'))}${kv(L('Häufigkeit', 'Frequency'), me ? (FREQ().find(f => f[0] === h.freq) || ['', ''])[1] : '')}
      <div class="hr"></div><h2 class="sec-t">${L('Tätigkeit', 'Business')}</h2>
      ${kv(L('Art', 'Type'), tp ? tp[1] : '')}${kv(L('Name', 'Name'), h.company)}${kv(L('Anschrift', 'Address'), h.addr)}${kv(L('Umsatzsteuer', 'VAT'), me ? (VAT().find(f => f[0] === h.vat) || ['', ''])[1] : '')}${kv(L('Steuernr. / USt-IdNr.', 'Tax no. / VAT ID'), me ? h.taxid : '')}
      <div class="hr"></div><h2 class="sec-t">${L('Nachweise', 'Documents')}</h2>
      ${docs.length ? docs.map(d => `<div class="doc">${ic('file-text')}<div class="grow"><b>${esc(d.t)}</b><div class="small muted">${esc(d.f)}</div></div><span class="pill">${L('Eingereicht', 'Submitted')}</span></div>`).join('') : `<p class="muted small">${L('Geprüft am Tag der Freigabe.', 'Verified on approval.')}</p>`}
      ${h.status === 'submitted' ? `<div class="sp24"></div><button class="btn block" data-a="approveHost" data-id="${h.id}">${ic('badge-check')} ${L('Freigeben', 'Approve')}</button><div class="sp8"></div><button class="btn block danger" data-a="sheet" data-k="reject" data-what="host" data-id="${h.id}">${L('Ablehnen', 'Decline')}</button>` : ''}
      <div class="sp40"></div></div>`;
  };
  V.aoffer = p => {
    const o = offer(p.id), h = host(o.host), st = oStatus(o), ok = hostOk(h);
    const checks = [[o.imgs.length > 0, L('Foto vorhanden', 'Photo provided')], [!!o.mp && !!o.addr, L('Treffpunkt und Adresse angegeben', 'Meeting point and address given')], [o.type === 'meet' || o.price > 0, o.type === 'meet' ? L('Kostenloses Treffen', 'Free meetup') : L('Preis angegeben', 'Price given')], [o.min <= o.max, L('Gruppengröße plausibel', 'Group size plausible')], [ok, ok ? L('Gastgeber*in freigegeben', 'Host approved') : L('Gastgeber*in noch nicht freigegeben', 'Host not approved yet')]];
    return `${topbar(L('Angebot prüfen', 'Review listing'), '', true)}<div class="pad" style="padding-top:16px">
      <div class="mini-offer">${thumb(o)}<div class="grow"><b>${esc(T(o, 'title'))}</b><div class="muted small">${esc(h.name)} · ${esc(o.place)}</div><div style="margin-top:6px">${statusPill(st)}</div></div></div>
      <div class="sp16"></div><p>${esc(T(o, 'sub'))}</p>
      <div class="hr"></div><h2 class="sec-t">${L('Checkliste', 'Checklist')}</h2>
      ${checks.map(([c, t]) => `<div class="row" style="padding:6px 0;color:${c ? 'inherit' : 'var(--bad)'}">${ic(c ? 'circle-check' : 'circle-alert')} ${t}</div>`).join('')}
      <div class="sp16"></div><button class="linkrow" data-a="open" data-id="${o.id}"><span class="row">${ic('eye')} ${L('Vorschau wie für Gäste', 'Preview as a guest')}</span>${ic('chevron-right')}</button>
      <div class="sp16"></div>
      ${st === 'pending' ? (ok ? `<button class="btn block" data-a="publish" data-id="${o.id}">${L('Veröffentlichen', 'Publish')}</button>` : `<button class="btn block" disabled>${L('Veröffentlichen', 'Publish')}</button><p class="small" style="color:var(--bad);margin-top:8px">${L('Erst die Gastgeber-Bewerbung freigeben.', 'Approve the host application first.')}</p>`) + `<div class="sp8"></div><button class="btn block danger" data-a="sheet" data-k="reject" data-what="offer" data-id="${o.id}">${L('Ablehnen', 'Decline')}</button>` : ''}
      ${st === 'published' ? `<button class="btn block danger" data-a="sheet" data-k="reject" data-what="suspend" data-id="${o.id}">${L('Offline nehmen', 'Take offline')}</button>` : ''}
      ${st === 'suspended' ? `<button class="btn block out" data-a="publish" data-id="${o.id}">${L('Wieder freigeben', 'Reinstate')}</button>` : ''}
      <div class="sp40"></div></div>`;
  };
  const LAUNCH = () => [
    ['brand', L('Markenrecherche „Local Moments“ (DPMA/EUIPO)', 'Trademark search “Local Moments” (DPMA/EUIPO)')],
    ['company', L('Gewerbeanmeldung / Gesellschaftsform', 'Business registration / legal entity')],
    ['lawyer', L('AGB, Datenschutz, Impressum anwaltlich prüfen', 'Lawyer review of terms, privacy, legal notice')],
    ['insurance', L('Betriebshaftpflicht für die Plattform', 'Liability insurance for the platform')],
    ['dpa', L('Auftragsverarbeitung mit Hosting & E-Mail-Dienst', 'Data processing agreements (hosting & email)')],
    ['tax', L('Steuerberatung: Provision & Umsatzsteuer (Phase 2)', 'Tax advice: commission & VAT (phase 2)')],
    ['domain', L('Domain & E-Mail-Adresse', 'Domain & email address')],
  ];
  V.alegal = () => {
    const docs = LDOCS();
    const done = LAUNCH().filter(([k]) => S.check[k]).length;
    return `<div class="pagehead"><h1 class="h1">${L('Rechtliches', 'Legal')}</h1><p class="muted">${L('Dokumente, Datenschutz und Start-Checkliste', 'Documents, privacy and launch checklist')}</p></div><div class="pad">
      <div class="dayhead">${L('Dokumente', 'Documents')}</div>
      <p class="small muted" style="margin:-4px 0 8px">${L('Hier änderst du die Texte. Jede Änderung wird als neue Version veröffentlicht und erscheint sofort in der App bei Gästen und Gastgebern.', 'Edit the texts here. Every change is published as a new version and appears in the app for guests and hosts right away.')}</p>
      ${docs.map(([k, l]) => { const c = lcur(k); return `<button class="linkrow" data-a="go" data-v="ldoc" data-k="${k}"><span class="row">${ic('file-text')}<span>${l}<br><span class="tiny muted">${L('Version', 'Version')} ${lnum(k)} · ${c ? ldate(c.at) : L('Beta-Start', 'beta launch')}</span></span></span><span class="r"><span class="pill warn">${L('Entwurf', 'Draft')}</span>${ic('chevron-right')}</span></button>`; }).join('')}
      <div class="dayhead">${L('Datenschutz', 'Privacy')}</div>
      <div class="linkrow"><span class="row">${ic('eye')} ${L('Tracking & Cookies', 'Tracking & cookies')}</span><span class="r"><span class="pill ok">${L('Aus – nur mit Einwilligung', 'Off – consent only')}</span></span></div>
      <div class="linkrow"><span class="row">${ic('mail')} ${L('Newsletter-Einwilligungen', 'Newsletter consents')}</span><span class="r">${statsNow().news} · ${L('separat erfasst', 'stored separately')}</span></div>
      <div class="linkrow"><span class="row">${ic('lock')} ${L('Auskunfts- & Löschanfragen', 'Access & deletion requests')}</span><span class="r">${L('0 offen', '0 open')}</span></div>
      <div class="dayhead">${L('Start-Checkliste', 'Launch checklist')} · ${done}/${LAUNCH().length}</div>
      <div class="bar" style="margin:8px 0 6px"><i style="width:${done / LAUNCH().length * 100}%"></i></div>
      ${LAUNCH().map(([k, l]) => `<button class="linkrow" data-a="toggleCheck" data-k="${k}"><span class="row"><span class="cbx ${S.check[k] ? 'on' : ''}">${S.check[k] ? ic('check') : ''}</span>${l}</span></button>`).join('')}
      <div class="sp40"></div></div>`;
  };
  V.ldoc = p => {
    const k = p.k, name = (LDOCS().find(d => d[0] === k) || [0, ''])[1], vs = lvers(k), c = lcur(k), d = S.ld && S.ld.k === k ? S.ld : null;
    const acks = c ? S.acks.filter(a => a.k === k && a.v === c.v) : [];
    if (d) return `${topbar(name, '', true)}<div class="pad" style="padding-top:18px">
      <h1 class="h2">${L('Neue Version', 'New version')} ${lnum(k) + 1}</h1><p class="small muted">${L('Absätze mit einer Leerzeile trennen.', 'Separate paragraphs with a blank line.')}</p><div class="sp16"></div>
      ${field(L('Text (Deutsch)', 'Text (German)'), 'ld.de', d.de, { area: true, err: d.err })}
      ${field(L('Text (Englisch, optional)', 'Text (English, optional)'), 'ld.en', d.en, { area: true, hint: L('Leer lassen = englische Nutzer sehen den deutschen Text.', 'Leave empty = English users see the German text.') })}
      ${field(L('Was hat sich geändert? (für das Protokoll)', 'What changed? (for the log)'), 'ld.note', d.note, { ph: L('z. B. Kartenanbieter ergänzt', 'e.g. map provider added') })}
      <label class="check"><input type="checkbox" data-bind="ld.major" ${d.major ? 'checked' : ''}><span><b>${L('Wesentliche Änderung', 'Material change')}</b><br><span class="small muted">${L('Gäste und Gastgeber werden beim nächsten Öffnen der App informiert und bestätigen die neue Fassung.', 'Guests and hosts are notified the next time they open the app and confirm the new version.')}</span></span></label>
      <div class="info" style="margin-top:12px">${ic('info')}<div>${L('Rechtstexte vor dem Marktstart anwaltlich prüfen lassen.', 'Have legal texts reviewed by a lawyer before launch.')}</div></div><div class="sp40"></div></div>
      <div class="footbar"><button class="u" data-a="ldCancel">${L('Abbrechen', 'Cancel')}</button><button class="btn" data-a="ldPublish">${L('Veröffentlichen', 'Publish')}</button></div>`;
    return `${topbar(name, '', true)}<div class="pad" style="padding-top:18px">
      <div class="kpis two"><div class="kpi"><b>${lnum(k)}</b><span>${L('Aktuelle Version', 'Current version')}</span><em>${c ? ldate(c.at) : L('Beta-Start', 'beta launch')}</em></div><div class="kpi"><b>${c && c.major ? acks.length : '–'}</b><span>${L('Bestätigungen', 'Confirmations')}</span><em>${c && c.major ? L('auf diesem Gerät (Demo)', 'on this device (demo)') : L('keine nötig', 'none needed')}</em></div></div>
      <div class="btnrow" style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="btn" data-a="ldEdit" data-k="${k}">${ic('pencil')} ${L('Neue Version erstellen', 'Create new version')}</button><a class="btn out" href="./?show=${k}" target="_blank" rel="noopener">${ic('external-link')} ${L('In der App ansehen', 'View in the app')}</a></div>
      <div class="dayhead">${L('Aktueller Text', 'Current text')}</div><div class="prose">${legalText(k).map(t => `<p>${esc(t)}</p>`).join('')}</div>
      <div class="dayhead">${L('Versionen', 'Versions')}</div>
      ${vs.slice().reverse().map(x => `<div class="linkrow"><span class="row">${ic('history')}<span>${L('Version', 'Version')} ${x.v} · ${ldate(x.at)}${x.major ? ` <span class="pill gold">${L('Bestätigung angefordert', 'confirmation requested')}</span>` : ''}<br><span class="tiny muted">${esc(x.note || L('ohne Notiz', 'no note'))}</span></span></span></div>`).join('')}
      <div class="linkrow"><span class="row">${ic('history')}<span>${L('Version 1 · Beta-Start', 'Version 1 · beta launch')}<br><span class="tiny muted">${L('Ausgangsfassung', 'Initial text')}</span></span></span></div>
      <div class="sp40"></div></div>`;
  };
  V.alog = () => `<div class="pagehead"><h1 class="h1">${L('Protokoll', 'Activity log')}</h1><p class="muted">${L('Wer hat wann was geändert – nachvollziehbar für dich und bei Prüfungen.', 'Who changed what and when – traceable for you and for audits.')}</p></div><div class="pad">
    ${S.audit.length ? S.audit.map(a => `<div class="linkrow"><span class="row">${ic('history')}<span>${esc(en() ? a.en : a.de)}<br><span class="tiny muted">${ldate(a.at)} · ${new Date(a.at).toLocaleTimeString(en() ? 'en-GB' : 'de-DE', { hour: '2-digit', minute: '2-digit' })} · ${L('Betreiber', 'Operator')}</span></span></span></div>`).join('') : empty('@events', L('Noch keine Einträge', 'No entries yet'), L('Freigaben, Ablehnungen und neue Versionen der Rechtstexte erscheinen hier.', 'Approvals, rejections and new versions of legal texts appear here.'))}
    <div class="sp40"></div></div>`;
  V.areports = () => {
    const list = S.reports.slice().reverse();
    return `<div class="pagehead"><h1 class="h1">${L('Meldungen', 'Reports')}</h1></div><div class="pad">` + (list.length ? list.map(r => {
      const o = offer(r.offerId);
      return `<div class="occ"><div class="between"><b>${esc(o ? T(o, 'title') : '–')}</b>${r.st === 'open' ? `<span class="pill bad">${L('Offen', 'Open')}</span>` : `<span class="pill">${L('Erledigt', 'Resolved')}</span>`}</div><div class="small muted">${esc(txt(r.reason))} · ${esc(r.w)}</div>${r.text ? `<p class="small" style="margin-top:6px">„${esc(r.text)}“</p>` : ''}
        ${r.st === 'open' ? `<div class="row" style="margin-top:10px"><button class="btn sm out" data-a="go" data-v="aoffer" data-id="${r.offerId}">${L('Angebot prüfen', 'Review listing')}</button><button class="btn sm ghost" data-a="resolveReport" data-id="${r.id}">${L('Wieder freigeben', 'Restore')}</button><button class="btn sm ghost" style="color:var(--bad)" data-a="blockReport" data-id="${r.id}">${L('Sperren', 'Suspend')}</button></div>` : ''}</div>`;
    }).join('') : empty('flag', L('Keine Meldungen', 'No reports'), L('Gäste können Angebote über „Angebot melden“ in der Detailansicht melden.', 'Guests can report listings via “Report this listing” on the detail page.'))) + '</div>';
  };

  /* =========================================================
     SHEETS
     ========================================================= */
  const SH = {};
  SH.search = () => {
    const q = S.qd, months = monthsAvail(), places = [...new Set(guestOffers().map(o => o.place))].sort();
    const chip = (k, v, l, i) => `<button class="chip ${q[k] === v ? 'on' : ''}" data-a="qSet" data-k="${k}" data-v="${v}">${i ? ic(i) : ''}${l}</button>`;
    return {
      full: true, t: '',
      b: `<div class="sbox"><h3>${L('Was?', 'What?')}</h3><div class="chips">${chip('what', '', L('Alles', 'Everything'))}${C.interests.map(i => chip('what', i.id, intLabel(i), i.icon)).join('')}${chip('what', 'free', L('Nur kostenlos', 'Free only'), 'hand-heart')}</div></div>
        <div class="sbox"><h3>${L('Wann?', 'When?')}</h3><div class="chips">${chip('when', '', L('Jederzeit', 'Any time'))}${chip('when', 'today', L('Heute', 'Today'))}${chip('when', 'tomorrow', L('Morgen', 'Tomorrow'))}${chip('when', 'weekend', L('Dieses Wochenende', 'This weekend'))}${chip('when', 'week', L('Nächste 7 Tage', 'Next 7 days'))}${months.map(m => chip('when', 'm:' + m, whenLabel('m:' + m))).join('')}</div></div>
        <div class="sbox"><h3>${L('Wo?', 'Where?')}</h3><button class="locgps sm ${LOC() ? 'on' : ''}" data-a="sheet" data-k="region">${ic('navigation')}<span><b>${LOC() ? esc(locName()) + (LOC().r ? ` · ${LOC().r} km` : '') : L('In meiner Nähe / Umkreis', 'Near me / radius')}</b><br><span class="small muted">${LOC() ? L('Umkreis ändern', 'Change radius') : L('Standort oder Ort + Umkreis wählen', 'Pick location or town + radius')}</span></span></button><div class="chips" style="margin-top:12px">${chip('where', '', L('Ganze Region', 'Whole region'), 'map')}${places.map(p => chip('where', p, p)).join('')}</div></div>
        <div class="sbox"><div class="between"><div><h3 style="margin:0">${L('Wer?', 'Who?')}</h3><span class="muted small">${L('Personen', 'Guests')}</span></div>${stepper(q.who, 'qWho', 1, 8)}</div></div>`,
      f: `<button class="u" data-a="qReset">${L('Alles löschen', 'Clear all')}</button><button class="btn" data-a="qApply">${ic('search')} ${offersN(visibleOffers().filter(o => matchQ(o, q)).length)} ${L('anzeigen', '')}</button>`,
    };
  };
  SH.dates = p => {
    const o = offer(p.id), ctx = p.ctx, list = occs(o), curK = ctx === 'checkout' ? S.draft.occ : S.sel[o.id];
    return {
      t: L('Termin wählen', 'Choose a date'),
      b: list.map(x => { const dis = x.cancelled || (x.free === 0 && !x.mine.length); return `<button class="radio ${x.key === curK ? 'on' : ''}" ${dis ? 'disabled style="opacity:.4"' : ''} data-a="pickOcc" data-id="${o.id}" data-key="${esc(x.key)}" data-ctx="${ctx || ''}"><span><b>${fDL(x.d)}</b><br><span class="small muted">${timeRange(x)} · ${x.cancelled ? L('abgesagt', 'called off') : x.free === 0 ? L('ausgebucht', 'fully booked') : L(`${seats(x.free)} frei`, `${seats(x.free)} free`)}</span></span><span class="o"></span></button>`; }).join(''),
    };
  };
  SH.interests = () => ({
    t: L('Deine Interessen', 'Your interests'),
    b: `<p class="muted small">${L('Wir zeigen dir passende Erlebnisse zuerst.', 'We’ll show you matching experiences first.')}</p><div class="itiles">${C.interests.map(i => `<button class="itile ${S.me.interests.includes(i.id) ? 'on' : ''}" data-a="toggleInt" data-id="${i.id}">${i.img ? `<img src="${i.img}" alt="">` : motif({ icon: i.icon, bg: MOTIF[i.id] ? MOTIF[i.id][0] : '#224033', fg: MOTIF[i.id] ? MOTIF[i.id][1] : '#f1e4c8', cat: '' })}<span>${intLabel(i)}</span><i class="ck">${ic('check')}</i></button>`).join('')}</div>`,
    f: `<span class="small muted">${pl(S.me.interests.length, 'Interesse', 'Interessen', 'interest', 'interests')}</span><button class="btn" data-a="closeSheet">${L('Fertig', 'Done')}</button>`,
  });
  SH.home = () => ({ t: L('Heimatort', 'Home town'), b: Object.keys(C.places).sort().map(p => `<button class="radio ${S.me.home === p ? 'on' : ''}" data-a="setHome" data-v="${p}"><span>${p}</span><span class="o"></span></button>`).join('') });
  SH.region = () => {
    const l = LOC(), pg = PGEO(), start = ['Füssen', 'Kempten'];
    const towns = start.concat(Object.keys(pg).filter(p => !start.includes(p) && visibleOffers().some(o => o.place === p)).sort((x, y) => x.localeCompare(y, 'de')));
    const cnt = r => visibleOffers().filter(o => !r || kmBetween(locCenter(), geoOf(o)) <= r).length;
    return {
      t: L('Wo möchtest du etwas erleben?', 'Where would you like to go?'),
      b: `<button class="locgps ${l && l.geo ? 'on' : ''}" data-a="useGps">${ic('navigation')}<span><b>${L('Meinen Standort verwenden', 'Use my location')}</b><br><span class="small muted">${L('Dein Browser fragt einmal um Erlaubnis', 'Your browser asks for permission once')}</span></span></button>
      ${l ? `<h3 class="sub3">${L('Umkreis', 'Radius')}</h3>
      <div class="chips rchips">${RADII.map(r => `<button class="chip ${l.r === r ? 'on' : ''}" data-a="setRadius" data-v="${r}">${r} km <span class="cnt">${cnt(r)}</span></button>`).join('')}<button class="chip ${!l.r ? 'on' : ''}" data-a="setRadius" data-v="0">${L('Ganze Region', 'Whole region')}</button></div>
      <p class="small muted" style="margin:10px 2px 0">${offersN(cnt(l.r))} ${l.r ? L(`im Umkreis von ${l.r} km`, `within ${l.r} km`) : L('im ganzen Allgäu, nach Entfernung', 'across the Allgäu, by distance')}</p>` : ''}
      <h3 class="sub3">${L('Oder einen Ort wählen', 'Or pick a town')}</h3>
      <div class="chips">${towns.map(p => `<button class="chip ${l && !l.geo && l.place === p ? 'on' : ''}" data-a="setLocPlace" data-v="${esc(p)}">${esc(p)}</button>`).join('')}</div>
      <button class="radio ${!l ? 'on' : ''}" data-a="clearLoc" style="margin-top:16px"><span><b>${L('Ganzes Allgäu', 'All of the Allgäu')}</b><br><span class="small muted">${offersN(visibleOffers().length)}</span></span><span class="o"></span></button>
      <h3 class="sub3">${L('Weitere Regionen', 'More regions')}</h3>
      ${C.regions.filter(r => !r.active).map(r => { const nm = en() && EN.regionNames && EN.regionNames[r.name] || r.name, ct = en() && EN.regions ? EN.regions[r.name] || r.country : r.country; return `<button class="radio" data-a="regionSoon" data-v="${esc(nm)}"><span><b>${esc(nm)}</b><br><span class="small muted">${esc(ct)}</span></span><span class="pill">${L('Demnächst', 'Coming soon')}</span></button>`; }).join('')}
      <div class="sp16"></div><div class="info">${ic('lock')}<div>${L('Dein Standort bleibt auf diesem Gerät. Die Entfernung wird nur hier berechnet und nicht an uns übertragen. Ohne Freigabe funktioniert alles über die Ortswahl.', 'Your location stays on this device. Distances are calculated here only and never sent to us. Without permission, everything works via the town picker.')}</div></div>`,
      f: `<button class="btn" style="flex:1" data-a="closeSheet">${l ? L(`${offersN(cnt(l.r))} anzeigen`, `Show ${offersN(cnt(l.r))}`) : L('Fertig', 'Done')}</button>`,
    };
  };
  SH.cancelBk = p => {
    const b = S.bookings.find(x => x.id === p.id), x = occByKey(b.occ), o = x.o;
    return {
      t: o.type === 'meet' ? L('Abmelden?', 'Cancel sign-up?') : L('Buchung stornieren?', 'Cancel booking?'),
      b: `<p><b>${esc(T(o, 'title'))}</b><br>${fDL(x.d)} · ${timeRange(x)} · ${persons(b.persons)}</p><div class="sp16"></div><div class="info">${ic('info')}<div>${esc(T(o, 'cancel'))}${o.price ? L(' Da du vor Ort zahlst, entstehen bei rechtzeitiger Stornierung keine Kosten.', ' As you pay on site, cancelling in time costs nothing.') : ''}</div></div>`,
      f: `<button class="btn ghost" data-a="closeSheet">${L('Behalten', 'Keep')}</button><button class="btn danger" data-a="cancelBooking" data-id="${b.id}">${o.type === 'meet' ? L('Abmelden', 'Cancel sign-up') : L('Stornieren', 'Cancel')}</button>`,
    };
  };
  const REASONS = () => [both('Falsche oder irreführende Angaben', 'False or misleading information'), both('Unangemessene Inhalte', 'Inappropriate content'), both('Sicherheitsbedenken', 'Safety concerns'), both('Sieht nach Betrug aus', 'Looks like a scam'), both('Etwas anderes', 'Something else')];
  SH.callback = () => {
    const c = S.cb || (S.cb = { name: S.me.name || '', phone: S.me.phone || '', time: 'vm', note: '' });
    const t = (v, l) => `<button class="chip ${c.time === v ? 'on' : ''}" data-a="cbTime" data-v="${v}">${l}</button>`;
    return { t: L('Wir rufen dich an', 'We’ll call you'),
      b: `<p class="muted small" style="margin-bottom:12px">${L('Erzähl uns am Telefon von deinem Erlebnis – wir legen das Angebot für dich an, du bestätigst es nur noch.', 'Tell us about your experience on the phone – we create the listing for you, you just confirm it.')}</p>
        ${field(L('Name', 'Name'), 'cb.name', c.name, { ac: 'name', err: c.err && !String(c.name).trim() ? L('Bitte Namen angeben.', 'Please enter your name.') : '' })}
        ${field(L('Telefon', 'Phone'), 'cb.phone', c.phone, { type: 'tel', mode: 'tel', ac: 'tel', err: c.err && String(c.phone || '').replace(/\D/g, '').length < 6 ? L('Bitte Telefonnummer angeben.', 'Please enter a phone number.') : '' })}
        <div class="field"><span>${L('Wann passt es dir?', 'When suits you?')}</span><div class="chips">${t('vm', L('Vormittags', 'Mornings'))}${t('nm', L('Nachmittags', 'Afternoons'))}${t('ab', L('Abends', 'Evenings'))}</div></div>
        ${field(L('Worum geht’s? (optional)', 'What is it about? (optional)'), 'cb.note', c.note, { ph: L('z. B. Käserei-Führung in Seeg', 'e.g. dairy tour in Seeg') })}`,
      f: `<button class="btn ghost" data-a="closeSheet">${L('Abbrechen', 'Cancel')}</button><button class="btn" data-a="cbSend">${L('Rückruf anfragen', 'Request a call')}</button>` };
  };
  SH.meetRules = () => ({ t: L('Regeln für Treffen', 'Meetup rules'), b: `<ul class="rules">${[
    L('Treffen sind kostenlos. Eine Hutkasse ist freiwillig und wird nur vor Ort angeboten.', 'Meetups are free. A tip jar is voluntary and only offered on site.'),
    L('Treffpunkt möglichst an einem öffentlichen Ort. Bei dir zu Hause oder mit Kindern prüfen wir vorher deinen Ausweis.', 'Meet in a public place where possible. For meetups at your home or with children we check your ID first.'),
    L('Respektvoll, offen für alle, keine Werbung und kein Verkauf.', 'Respectful, open to all, no advertising and no selling.'),
    L('Absagen rechtzeitig über die App – Angemeldete werden automatisch benachrichtigt.', 'Cancel in good time via the app – participants are notified automatically.'),
    L('Gemeldete Treffen pausieren wir, bis wir sie geprüft haben.', 'Reported meetups are paused until we have reviewed them.')].map(x => `<li>${ic('check')}<span>${x}</span></li>`).join('')}</ul>` });
  SH.report = p => {
    const r = S.rep || (S.rep = { reason: -1, text: '' });
    return {
      t: L('Angebot melden', 'Report this listing'),
      b: `<p class="muted small" style="margin-bottom:6px">${L('Was stimmt nicht? Das Team schaut sich jede Meldung an.', 'What’s wrong? The team reviews every report.')}</p>${REASONS().map((t, i) => `<button class="radio ${r.reason === i ? 'on' : ''}" data-a="repReason" data-v="${i}"><span>${txt(t)}</span><span class="o"></span></button>`).join('')}
        <div class="sp16"></div>${field(L('Details (optional)', 'Details (optional)'), 'rep.text', r.text, { area: true })}`,
      f: `<button class="btn ghost" data-a="closeSheet">${L('Abbrechen', 'Cancel')}</button><button class="btn" data-a="sendReport" data-id="${p.id}" ${r.reason >= 0 ? '' : 'disabled'}>${L('Meldung senden', 'Send report')}</button>`,
    };
  };
  SH.cancelOcc = p => {
    const x = occByKey(p.key), n = x.taken, c = S.co || (S.co = { reason: '' });
    return {
      t: L('Termin absagen', 'Call off this date'),
      b: `<p><b>${esc(T(x.o, 'title'))}</b><br>${fDL(x.d)} · ${timeRange(x)}</p><div class="sp16"></div>
        <div class="chips" style="margin-bottom:12px">${[L('Mindestzahl nicht erreicht', 'Minimum not reached'), L('Wetter', 'Weather'), L('Krankheit', 'Illness')].map(t => `<button class="chip ${c.reason === t ? 'on' : ''}" data-a="coReason" data-v="${esc(t)}">${t}</button>`).join('')}</div>
        ${field(L('Grund für die Gäste', 'Reason shown to guests'), 'co.reason', c.reason, { area: true, err: c.err })}
        <p class="small muted">${L(`${persons(n)} ${n === 1 ? 'wird' : 'werden'} sofort benachrichtigt. Niemand muss etwas bezahlen.`, `${persons(n)} will be notified right away. Nobody pays anything.`)}</p>`,
      f: `<button class="btn ghost" data-a="closeSheet">${L('Zurück', 'Back')}</button><button class="btn danger" data-a="cancelOccDo" data-key="${esc(x.key)}">${L('Absagen', 'Call off')}</button>`,
    };
  };
  SH.addDate = p => {
    const a = S.ad || (S.ad = { date: iso(addD(today(), 14)), t: '18:00', te: '20:00', rep: '1' });
    return {
      t: L('Termin hinzufügen', 'Add a date'),
      b: `${field(L('Datum', 'Date'), 'ad.date', a.date, { type: 'date', min: iso(addD(today(), 1)), err: a.err })}<div class="two">${field(L('Beginn', 'Start'), 'ad.t', a.t, { type: 'time' })}${field(L('Ende', 'End'), 'ad.te', a.te, { type: 'time' })}</div>${field(L('Wiederholen', 'Repeat'), 'ad.rep', a.rep, { opts: [['1', L('Nur einmal', 'Once')], ['4', L('Wöchentlich, 4 Termine', 'Weekly, 4 dates')], ['8', L('Wöchentlich, 8 Termine', 'Weekly, 8 dates')]] })}`,
      f: `<button class="btn ghost" data-a="closeSheet">${L('Abbrechen', 'Cancel')}</button><button class="btn" data-a="addDateDo" data-id="${p.id}">${L('Hinzufügen', 'Add')}</button>`,
    };
  };
  SH.reject = p => {
    const r = S.rj || (S.rj = { reason: '' });
    const t = p.what === 'host' ? L('Bewerbung ablehnen', 'Decline application') : p.what === 'suspend' ? L('Angebot offline nehmen', 'Take listing offline') : L('Angebot ablehnen', 'Decline listing');
    return {
      t, b: `${field(L('Begründung (wird mitgeteilt)', 'Reason (will be shared)'), 'rj.reason', r.reason, { area: true, err: r.err, ph: L('z. B. Bitte Gewerbeanmeldung nachreichen.', 'e.g. Please provide your business registration.') })}`,
      f: `<button class="btn ghost" data-a="closeSheet">${L('Abbrechen', 'Cancel')}</button><button class="btn danger" data-a="rejectDo" data-what="${p.what}" data-id="${p.id}">${L('Bestätigen', 'Confirm')}</button>`,
    };
  };
  SH.reset = () => ({
    t: L('App zurücksetzen?', 'Reset app?'),
    b: `<p>${L('Alle Buchungen, Nachrichten, eigenen Angebote und Einstellungen auf diesem Gerät werden gelöscht. Danach startest du mit der Begrüßung.', 'All bookings, messages, your own listings and settings on this device will be deleted. You’ll start again from the welcome screen.')}</p>`,
    f: `<button class="btn ghost" data-a="closeSheet">${L('Abbrechen', 'Cancel')}</button><button class="btn danger" data-a="resetDo">${L('Zurücksetzen', 'Reset')}</button>`,
  });

  /* =========================================================
     INTRO (kurzes Hero-Bild beim Öffnen)
     ========================================================= */
  // App-Sitzung (nur dieses Gerät): Intro einmal pro Tag; nach 30 Min. Pause wieder oben auf der Startseite.
  const UIK = 'lm-ui', IDLE_MS = 30 * 60 * 1000, dayKey = () => new Date().toDateString();
  const ui = (() => { try { return JSON.parse(localStorage.getItem(UIK)) || {}; } catch (e) { return {}; } })();
  const uiSave = () => { try { localStorage.setItem(UIK, JSON.stringify(ui)); } catch (e) { /* egal */ } };
  const touchSeen = () => { if (!CONSOLE) { ui.seen = Date.now(); uiSave(); } };
  function freshStart() {
    S.stacks = {}; S.sheet = null; S.q = null; S.cat = 'foryou'; S.mapSel = null;
    if (S.mode === 'guest') S.tab.guest = 'explore';
    heroIntro = true;
  }
  const idleTooLong = () => !CONSOLE && ui.seen && Date.now() - ui.seen > IDLE_MS;
  let splashOn = !CONSOLE && !/[?&](nosplash|show|o)=?/.test(location.search) && ui.splashDay !== dayKey(), splashTimer = null;
  if (splashOn) { ui.splashDay = dayKey(); uiSave(); }
  const splash = () => `<div class="splash" data-a="skipSplash" aria-hidden="true"><div class="sp-img"></div><div class="sp-shade"></div><div class="sp-glow"></div>
    <div class="sp-brand"><div class="sp-mark"><svg viewBox="0 6 64 54" aria-hidden="true"><ellipse class="sp-ring" cx="32" cy="47" rx="15" ry="3.2"/><path class="sp-arc" d="M9 53.5Q32 41 55 53.5Q32 46.2 9 53.5Z"/><g class="sp-pinwrap"><path class="sp-pin" fill-rule="evenodd" d="M32 47.5C25.2 39.4 19 33 19 24.2a13 13 0 0 1 26 0C45 33 38.8 39.4 32 47.5ZM22.2 30.5L28 23.5L30.6 26.4L34.6 21L41.8 30.5Z"/></g></svg></div><div class="sp-name">Local Moments</div><div class="sp-claim">${esc(claim())}</div></div></div>`;
  const SPLASH_MS = 3300; // Intro-Dauer bis zum Ausblenden
  function endSplash() {
    if (!splashOn) return; splashOn = false; clearTimeout(splashTimer);
    const el = $app.querySelector('.splash'); if (el) { $app.classList.add('entering'); el.classList.add('out'); setTimeout(() => el.remove(), 1050); setTimeout(() => $app.classList.remove('entering'), 1300); }
  }

  /* =========================================================
     RENDERN
     ========================================================= */
  const TABS = () => ({
    guest: [['explore', L('Entdecken', 'Explore'), 'search'], ['favs', L('Merkliste', 'Saved'), 'heart'], ['trips', L('Buchungen', 'Bookings'), 'calendar-check'], ['profile', L('Profil', 'Profile'), 'user-round']],
    host: [['today', L('Heute', 'Today'), 'house'], ['hcal', L('Kalender', 'Calendar'), 'calendar-days'], ['hoffers', L('Angebote', 'Listings'), 'store'], ['hmsgs', L('Nachrichten', 'Messages'), 'message-square'], ['hmenu', L('Menü', 'Menu'), 'settings']],
    admin: [['aover', L('Übersicht', 'Overview'), 'layout-dashboard'], ['aqueue', L('Freigaben', 'Approvals'), 'badge-check'], ['alegal', L('Rechtliches', 'Legal'), 'file-text'], ['areports', L('Meldungen', 'Reports'), 'flag'], ['alog', L('Protokoll', 'Log'), 'history']],
  });
  function badgeFor(t) {
    if (t === 'inbox' || t === 'trips') return S.threads.filter(unreadG).length;
    if (t === 'hmsgs') return hostThreads().filter(unreadH).length;
    if (t === 'aqueue') return hostsAll().filter(h => h.status === 'submitted').length + allOffers().filter(o => oStatus(o) === 'pending').length;
    if (t === 'areports') return S.reports.filter(r => r.st === 'open').length;
    return 0;
  }
  const tabbar = () => `<nav class="tabbar">${TABS()[S.mode].map(([id, l, i]) => { const n = badgeFor(id); return `<button class="${S.tab[S.mode] === id ? 'on' : ''}" data-a="tab" data-t="${id}">${ic(i)}${l}${n ? `<span class="dot">${n}</span>` : ''}</button>`; }).join('')}</nav>`;
  const consolebar = () => `<div class="consolebar"><span class="cb-brand">${MARK}<b>Local Moments</b><em>${L('Betreiber', 'Operator')}</em></span><span class="grow"></span><a class="cb-link" href="./" target="_blank" rel="noopener">${ic('external-link')}<span>${L('App öffnen', 'Open app')}</span></a><button class="langbtn" data-a="setLang" data-l="${en() ? 'de' : 'en'}" aria-label="${L('Sprache wechseln', 'Switch language')}"><b class="${en() ? '' : 'on'}">DE</b><b class="${en() ? 'on' : ''}">EN</b></button></div>`;
  const legalNote = () => { if (CONSOLE || splashOn) return ''; const k = pendingAck(); if (!k) return ''; const c = lcur(k), nm = (LDOCS().find(d => d[0] === k) || [0, ''])[1];
    return `<div class="legalnote" role="status">${ic('file-text')}<div class="grow"><b>${L('Aktualisiert:', 'Updated:')} ${esc(nm)}</b><span>${L('Version', 'Version')} ${c.v} · ${ldate(c.at)}</span></div><button class="u" data-a="go" data-v="legal" data-k="${k}">${L('Ansehen', 'View')}</button><button class="btn sm" data-a="ackLegal" data-k="${k}">${L('Verstanden', 'Got it')}</button></div>`; };
  const rolebar = () => `<div class="rolebar"><div class="roles">${[['guest', L('Gast', 'Guest'), 'user-round'], ['host', L('Gastgeber', 'Host'), 'store'], ['admin', L('Betreiber', 'Operator'), 'layout-dashboard']].map(([m, l, i]) => `<button class="${S.mode === m ? 'on' : ''}" data-a="mode" data-m="${m}">${ic(i)}${l}</button>`).join('')}</div><button class="langbtn" data-a="setLang" data-l="${en() ? 'de' : 'en'}" aria-label="${L('Sprache wechseln', 'Switch language')}"><b class="${en() ? '' : 'on'}">DE</b><b class="${en() ? 'on' : ''}">EN</b></button></div>`;
  // DOM-Abgleich statt komplettem Neuaufbau: unveränderte Elemente (v. a. Bilder) bleiben stehen,
  // damit nichts flackert, neu lädt oder Animationen neu startet.
  function morph(from, to) {
    if (from.nodeType === 1 && to.nodeType === 1 && from.hasAttribute('data-keep') && to.hasAttribute('data-keep')) return; // läuft weiter (z. B. Foto-Wechsel der Startbühne)
    if (from.nodeType !== to.nodeType || from.nodeName !== to.nodeName) { from.replaceWith(to); return; }
    if (from.nodeType === 3 || from.nodeType === 8) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
    if (from.nodeType !== 1) return;
    for (const a of Array.from(from.attributes)) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
    for (const a of Array.from(to.attributes)) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
    const tag = from.nodeName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (from.type === 'checkbox' || from.type === 'radio') from.checked = to.hasAttribute('checked');
      else if (from.type !== 'file' && document.activeElement !== from) {
        const v = tag === 'TEXTAREA' ? to.textContent : tag === 'SELECT' ? null : (to.getAttribute('value') || '');
        if (tag === 'SELECT') { morphKids(from, to); const sel = to.querySelector('option[selected]'); from.value = sel ? sel.value : (to.options[0] ? to.options[0].value : ''); return; }
        if (from.value !== v) from.value = v;
      }
      if (tag === 'TEXTAREA') return;
    }
    if (from.hasAttribute('data-map')) return; // Karte verwaltet ihren Inhalt selbst
    morphKids(from, to);
  }
  function morphKids(from, to) {
    const a = Array.from(from.childNodes), b = Array.from(to.childNodes);
    b.forEach((n, i) => { if (a[i]) morph(a[i], n); else from.appendChild(n); });
    for (let i = b.length; i < a.length; i++) a[i].remove();
  }
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
  SH.install = () => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), and = /android/i.test(navigator.userAgent);
    const steps = ios ? [L('Unten auf „Teilen“ tippen', 'Tap “Share” at the bottom'), L('„Zum Home-Bildschirm“ wählen', 'Choose “Add to Home Screen”'), L('Mit „Hinzufügen“ bestätigen', 'Confirm with “Add”')]
      : and ? [L('Browser-Menü (⋮) öffnen', 'Open the browser menu (⋮)'), L('„App installieren“ bzw. „Zum Startbildschirm“ wählen', 'Choose “Install app” or “Add to Home screen”')]
      : [L('In Chrome oder Edge oben in der Adressleiste auf das Installieren-Symbol klicken', 'In Chrome or Edge, click the install icon in the address bar'), L('Oder im Browser-Menü „Local Moments installieren“ wählen', 'Or choose “Install Local Moments” in the browser menu'), L('Danach startet die App wie ein Programm – auch am Laptop', 'The app then starts like a regular program – on your laptop too')];
    return { t: L('App installieren', 'Install the app'), b: `<div class="instbox"><img src="icons/icon-192.png" alt="" class="insticon"><p>${L('Local Moments funktioniert im Browser – und lässt sich ohne App-Store auf Handy, Tablet und Computer installieren.', 'Local Moments works in the browser – and can be installed on phone, tablet and computer without an app store.')}</p><ol>${steps.map(x => `<li>${x}</li>`).join('')}</ol></div>` };
  };
  function render() {
    document.documentElement.lang = S.lang;
    if (S.bh && !S.bh.v2) S.bh = null;
    if (S.tab.guest === 'inbox') { S.tab.guest = 'trips'; S.stacks['guest:trips'] = [{ v: 'trips', p: {} }, { v: 'inbox', p: {} }]; }
    const top = cur();
    const fn = V[top.v] || V[S.tab[S.mode]];
    let out = fn(top.p || {});
    if (typeof out === 'string') out = { h: out };
    const showTabs = stk().length === 1 || out.root;
    let html = (CONSOLE ? consolebar() : '') + `<div class="view ${showTabs ? 'withtabs' : ''} ${navAnim ? 'anim-' + navAnim : ''}" id="view">${out.h}</div>${out.after || ''}`;
    navAnimNow = !!navAnim; navAnim = null;
    if (showTabs) html += tabbar();
    if (S.sheet && SH[S.sheet.k]) {
      const s = SH[S.sheet.k](S.sheet.p || {});
      html += `<div class="sheetbg" data-a="closeSheet"></div><div class="sheet ${s.full ? 'full' : ''}" role="dialog" aria-label="${esc(s.t || L('Suche', 'Search'))}"><div class="sh"><button class="iconbtn" data-a="closeSheet" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button><div class="t">${esc(s.t)}</div><span class="spacer"></span></div><div class="sb">${s.b}</div>${s.f ? `<div class="sf">${s.f}</div>` : ''}</div>`;
    }
    html += legalNote();
    if (splashOn) html += splash();
    if (toastMsg) html += `<div class="toast" role="status">${ic('circle-check')}<span>${esc(toastMsg)}</span></div>`;
    const tpl = document.createElement('div'); tpl.innerHTML = html;
    if (navAnimNow || !$app.firstChild) $app.innerHTML = html; else morphKids($app, tpl);
    navAnimNow = false;
    mountMaps();
    const v = document.getElementById('view');
    if (v) { v.scrollTop = out.scrollEnd ? v.scrollHeight : (top.sc || 0); const d = v.querySelector('.dhead'); if (d) d.classList.toggle('show', v.scrollTop > 250); const fb = $app.querySelector('.fab.lazy'); if (fb) fb.classList.toggle('show', v.scrollTop > 380); }
    if (!syncing) save();
  }
  function toast(m) {
    toastMsg = m; clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastMsg = null; const t = $app.querySelector('.toast'); if (t) t.remove(); }, 3200);
  }
  function sys(t, text, by) { t.msgs.push({ by: by || 'sys', text, w: `${new Date().getDate()}.${new Date().getMonth() + 1}., ${nowTxt()}` }); t.ts = Date.now(); }
  function teamThread() {
    let t = S.threads.find(x => x.hostId === 'team');
    if (!t) { t = { id: 't' + S.seq++, hostId: 'team', msgs: [], seenG: 0, seenH: 0, ts: Date.now() }; S.threads.push(t); }
    return t;
  }
  const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e || '');
  async function addPhotos(files, target) {
    const bh = target === 'bh', w = bh ? S.bh : S.wiz; if (!w) return;
    const room = bh ? 1 : 5 - w.imgs.length;
    let n = 0;
    for (const f of Array.from(files).slice(0, room)) {
      try {
        const blob = await shrink(f), k = 'idb:' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
        blobUrls[k] = URL.createObjectURL(blob);
        const ok = await idbPut(k, blob);
        if (bh) w.photo = k; else w.imgs.push(k);
        n++;
        if (!ok) toast(L('Foto wird nur bis zum Schließen der App gehalten (Speicher nicht verfügbar).', 'Photo is kept until the app is closed (storage unavailable).'));
      } catch (e) { toast(L('Dieses Foto konnte nicht gelesen werden.', 'This photo could not be read.')); }
    }
    if (n) { w.err = {}; toast(bh ? L('Profilfoto gespeichert', 'Profile photo saved') : n === 1 ? L('Foto hinzugefügt', 'Photo added') : L(`${n} Fotos hinzugefügt`, `${n} photos added`)); }
    saveScroll(); render();
  }

  /* =========================================================
     AKTIONEN
     ========================================================= */
  const A = {
    goHome: () => { if (S.mode !== 'guest') S.mode = 'guest'; setTab('explore'); S.cat = 'foryou'; S.q = null; S.sheet = null; S.mapSel = null; S.stacks[tabKey()] = [{ v: 'explore', p: {}, sc: 0 }]; },
    tab: d => { const t = d.t; if (S.tab[S.mode] === t) { S.stacks[tabKey()] = [{ v: t, p: {} }]; if (t === 'explore') { S.cat = 'foryou'; S.q = null; } } else { saveScroll(); setTab(t); } },
    tabTo: d => { saveScroll(); if (d.s) S.qSeg = d.s; setTab(d.t); S.stacks[tabKey()] = [{ v: d.t, p: {} }]; },
    back: () => back(),
    go: d => { if (d.v === 'map') S.mapSel = null; go(d.v, Object.assign({}, d)); },
    home: () => { openIn('explore'); S.cat = 'foryou'; },
    open: d => { countView(d.id); go('offer', { id: d.id }); },
    ics: d => {
      const b = S.bookings.find(x => x.id === d.id); if (!b) return;
      try { const url = URL.createObjectURL(new Blob([icsFor(b)], { type: 'text/calendar;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = `local-moments-${b.code}.ics`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); toast(L('Kalender-Datei geladen – zum Eintragen öffnen.', 'Calendar file downloaded – open it to add the event.')); }
      catch (e) { toast(L('Kalender-Datei konnte nicht erstellt werden.', 'Couldn’t create the calendar file.')); }
    },
    qrSave: d => {
      const o = offer(d.id); if (!o || !window.qrcode) return;
      const svg = qrSvg(shareUrl(o, 'qr')).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); const a = document.createElement('a'); a.href = url; a.download = `qr-${o.id}.svg`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast(L('QR-Code gespeichert', 'QR code saved')); return Promise.resolve();
    },
    qrPrint: d => {
      const o = offer(d.id); if (!o || !window.qrcode) return; const n = nextOcc(o);
      const w = window.open('', '_blank'); if (!w) { toast(L('Bitte Pop-ups erlauben, um zu drucken.', 'Please allow pop-ups to print.')); return; }
      w.document.write(`<!DOCTYPE html><html lang="${S.lang}"><head><meta charset="utf-8"><title>${esc(T(o, 'title'))}</title><style>body{font-family:Georgia,serif;text-align:center;padding:48px;color:#17332d}h1{font-size:34px;margin:8px 0}p{font-family:system-ui,sans-serif;font-size:17px}.q{width:300px;margin:24px auto}.q svg{width:100%;height:auto}small{font-family:system-ui,sans-serif;color:#666}</style></head><body><div style="letter-spacing:3px;font-family:system-ui;font-size:13px;font-weight:700">LOCAL MOMENTS</div><h1>${esc(T(o, 'title'))}</h1><p>${esc(o.place)}${n ? ' · ' + esc(fD(n.d)) : ''} · ${o.price ? esc(eur(o.price)) + ' ' + L('pro Person', 'per person') : L('Kostenlos', 'Free')}</p><div class="q">${qrSvg(shareUrl(o, 'qr'))}</div><p>${L('Scannen und direkt reservieren – ohne Konto.', 'Scan and reserve right away – no account needed.')}</p><small>${esc(shareUrl(o))}</small><script>setTimeout(()=>print(),300)<\/script></body></html>`);
      w.document.close(); return Promise.resolve();
    },
    remToggle: d => { const b = S.bookings.find(x => x.id === d.id); if (b) { b.rem = !b.rem; toast(b.rem ? L('Erinnerung eingeschaltet', 'Reminder on') : L('Erinnerung ausgeschaltet', 'Reminder off')); } },
    hoffer: d => go('hoffer', { id: d.id }),
    hocc: d => go('hocc', { key: d.key }),
    trip: d => { if (d.fresh || S.mode !== 'guest') { S.mode = 'guest'; S.stacks['guest:explore'] = [{ v: 'explore', p: {} }]; openIn('trips', 'trip', { id: d.id }); } else go('trip', { id: d.id }); },
    thread: d => { if (d.id) go('thread', { id: d.id }); },
    fav: d => { const i = S.favs.indexOf(d.id); if (i >= 0) { S.favs.splice(i, 1); toast(L('Von der Merkliste entfernt', 'Removed from saved')); } else { S.favs.push(d.id); toast(L('Auf der Merkliste gespeichert', 'Saved')); } },
    cat: d => { S.cat = d.id; S.q = null; const s = stk(); s.length = 1; s[0].sc = 0; },
    search: () => { S.qd = Object.assign({ what: '', when: '', where: '', who: 1 }, S.q || {}); S.sheet = { k: 'search' }; },
    qSet: d => { S.qd[d.k] = d.v; },
    qWho: d => { S.qd.who = Math.max(1, Math.min(8, S.qd.who + Number(d.d))); },
    qReset: () => { S.qd = { what: '', when: '', where: '', who: 1 }; },
    qApply: () => { const q = S.qd; S.q = (q.what || q.when || q.where || q.who > 1) ? Object.assign({}, q) : null; S.sheet = null; if (cur().v === 'explore') cur().sc = 0; },
    clearQ: () => { S.q = null; S.cat = 'foryou'; },
    mapSel: d => { S.mapSel = S.mapSel === d.id ? null : d.id; },
    selOcc: d => { S.sel[d.id] = d.key; },
    pickOcc: d => {
      if (d.ctx === 'checkout') { S.draft.occ = d.key; const x = occByKey(d.key); S.draft.persons = Math.max(1, Math.min(S.draft.persons, x.free)); } else S.sel[d.id] = d.key;
      S.sheet = null;
    },
    sheet: d => { S.rep = null; S.co = null; S.ad = null; S.rj = null; S.sheet = { k: d.k, p: Object.assign({}, d) }; },
    closeSheet: () => { S.sheet = null; },
    setLang: d => { S.lang = d.l; },
    pfPkg: d => { S.pf.pkg = d.v; },
    pfSend: () => {
      const f = S.pf; f.err = {};
      if (!String(f.name).trim()) f.err.name = L('Bitte Namen angeben.', 'Please enter your name.');
      if (!String(f.biz).trim()) f.err.biz = L('Bitte Betrieb angeben.', 'Please enter your business.');
      if (!emailOk(f.email)) f.err.email = L('Bitte gültige E-Mail angeben.', 'Please enter a valid email.');
      if (Object.keys(f.err).length) return;
      (S.preq = S.preq || []).push({ name: f.name, biz: f.biz, email: f.email, msg: f.msg, pkg: f.pkg, at: Date.now() });
      S.pf = null; back(); toast(L('Danke! Anfrage gespeichert (Beta).', 'Thanks! Request saved (beta).'));
    },
    install: () => {
      if (deferredInstall) { const ev = deferredInstall; deferredInstall = null; ev.prompt(); return Promise.resolve(); }
      S.sheet = { k: 'install' };
    },
    toggleFill: () => { S.hideFill = !S.hideFill; audit(S.hideFill ? 'Beispielangebote ausgeblendet' : 'Beispielangebote eingeblendet', S.hideFill ? 'Sample listings hidden' : 'Sample listings shown'); toast(S.hideFill ? L('Beispielangebote ausgeblendet', 'Sample listings hidden') : L('Beispielangebote eingeblendet', 'Sample listings shown')); },
    share: async d => {
      const o = offer(d.id), url = shareUrl(o);
      try { if (!navigator.share) throw 0; await navigator.share({ title: T(o, 'title'), text: `${T(o, 'title')} – ${o.place} · Local Moments`, url }); return; }
      catch (e) {
        try { await navigator.clipboard.writeText(`${T(o, 'title')} – ${url}`); toast(L('Link kopiert', 'Link copied')); } catch (e2) { toast(L('Teilen ist hier nicht verfügbar.', 'Sharing isn’t available here.')); }
        render();
      }
    },
    reserve: d => { const x = occByKey(d.key); S.draft = { occ: d.key, offerId: d.id, persons: Math.max(1, Math.min(S.q && S.q.who ? S.q.who : 1, x.free)), name: S.me.name, email: S.me.email, phone: S.me.phone, msg: '', err: {} }; go('checkout'); },
    pers: d => { const x = occByKey(S.draft.occ); S.draft.persons = Math.max(1, Math.min(Math.min(x.free, x.o.type === 'meet' ? 4 : 8), S.draft.persons + Number(d.d))); },
    confirmBooking: () => {
      if (busy) return; const d = S.draft, x = occByKey(d.occ), err = {};
      if (!String(d.name || '').trim()) err.name = L('Bitte gib deinen Namen an.', 'Please enter your name.');
      if (!emailOk(d.email)) err.email = L('Bitte gib eine gültige E-Mail-Adresse an.', 'Please enter a valid email address.');
      d.err = err;
      if (Object.keys(err).length) { toast(L('Bitte prüfe die markierten Felder.', 'Please check the highlighted fields.')); return; }
      if (!x || x.cancelled || x.free < d.persons) { toast(L('Leider sind nicht mehr genug Plätze frei.', 'Sorry, not enough spots left.')); return; }
      busy = true;
      const o = x.o;
      const b = { id: 'b' + S.seq++, code: code(), occ: d.occ, offerId: o.id, persons: d.persons, status: 'active', at: Date.now(), name: d.name.trim(), email: d.email.trim(), phone: (d.phone || '').trim(), msg: (d.msg || '').trim(), total: o.price * d.persons, rem: d.rem !== false };
      S.bookings.push(b);
      Object.assign(S.me, { name: S.me.name || b.name, email: b.email, phone: b.phone || S.me.phone });
      const t = { id: 't' + S.seq++, offerId: o.id, hostId: o.host, bookingId: b.id, occ: d.occ, msgs: [], seenG: 0, seenH: 0, ts: Date.now() };
      const dd = `${x.d.getDate()}.${x.d.getMonth() + 1}.`;
      sys(t, both(`**${o.type === 'meet' ? 'Anmeldung' : 'Reservierung'} bestätigt** · ${b.persons} ${b.persons === 1 ? 'Person' : 'Personen'} am ${dd}, ${x.t} Uhr · Code ${b.code}${o.price ? ` · ${num(b.total)} € zahlst du vor Ort.` : ''}`, `**${o.type === 'meet' ? 'Sign-up' : 'Reservation'} confirmed** · ${b.persons} ${b.persons === 1 ? 'person' : 'people'} on ${dd}, ${x.t} · code ${b.code}${o.price ? ` · you pay €${(b.total / 100).toFixed(0)} on site.` : ''}`));
      if (b.msg) sys(t, b.msg, 'me');
      S.threads.push(t); t.seenG = t.msgs.length;
      const s = stk(); s.pop(); s.push({ v: 'booked', p: { bid: b.id } }); navAnim = 'push';
      S.draft = null; setTimeout(() => { busy = false; }, 600);
    },
    tripSeg: d => { S.tripSeg = d.s; },
    qSeg: d => { S.qSeg = d.s; },
    cancelBooking: d => {
      const b = S.bookings.find(x => x.id === d.id); b.status = 'cancelled'; b.cancelAt = Date.now();
      const t = S.threads.find(x => x.bookingId === b.id); if (t) sys(t, both('**Buchung storniert.** Die Plätze sind wieder frei.', '**Booking cancelled.** The spots are available again.'));
      S.sheet = null; toast(L('Storniert. Die Plätze sind wieder frei.', 'Cancelled. The spots are available again.'));
    },
    repReason: d => { S.rep.reason = Number(d.v); },
    sendReport: d => {
      S.reports.push({ id: 'r' + S.seq++, offerId: d.id, reason: REASONS()[S.rep.reason], text: (S.rep.text || '').trim(), st: 'open', w: fD(today()) });
      if (oStatus(offer(d.id)) === 'published') S.offerSt[d.id] = 'review';
      S.sheet = null; S.rep = null; toast(L('Danke! Das Angebot ist pausiert, bis das Team die Meldung geprüft hat.', 'Thanks! The listing is paused until the team has reviewed the report.'));
    },
    toggleInt: d => { const a = S.me.interests, i = a.indexOf(d.id); if (i >= 0) a.splice(i, 1); else a.push(d.id); },
    setHome: d => { S.me.home = d.v; S.sheet = null; },
    toggleNews: () => { S.me.news = !S.me.news; toast(S.me.news ? L('Newsletter abonniert.', 'Subscribed to the newsletter.') : L('Newsletter abbestellt.', 'Unsubscribed.')); },
    toggleCheck: d => { S.check[d.k] = !S.check[d.k]; },
    barSel: d => { S.barSel = S.barSel === Number(d.i) ? null : Number(d.i); },
    saveProfile: () => {
      const e = S.pe, err = {};
      if (!String(e.name || '').trim()) err.name = L('Bitte gib einen Namen an.', 'Please enter a name.');
      if (e.email && !emailOk(e.email)) err.email = L('Diese E-Mail-Adresse sieht nicht richtig aus.', 'This email address doesn’t look right.');
      e.err = err; if (Object.keys(err).length) return;
      Object.assign(S.me, { name: e.name.trim(), email: (e.email || '').trim(), phone: (e.phone || '').trim() });
      S.pe = null; back(); toast(L('Profil gespeichert', 'Profile saved'));
    },
    heroDown: () => { const v = document.getElementById('view'), t = $app.querySelector('.searchwrap.onhome'); if (v && t) v.scrollTo({ top: t.offsetTop, behavior: 'smooth' }); return Promise.resolve(); },
    skipSplash: () => { endSplash(); return Promise.resolve(); },
    resetDo: () => { splashOn = true; clearTimeout(splashTimer); splashTimer = setTimeout(endSplash, SPLASH_MS); const lang = S.lang; try { localStorage.removeItem(KEY); } catch (e) { /* egal */ } S = fresh(); S.lang = lang; try { if (idb) idb.transaction('photos', 'readwrite').objectStore('photos').clear(); } catch (e) { /* egal */ } },
    mode: d => {
      saveScroll(); S.sheet = null;
      if (d.m === 'host') {
        const as = d.as || (S.mode === 'host' ? S.hostAs : (meIsHost() ? 'me' : S.hostAs));
        if (as !== S.hostAs) Object.keys(S.stacks).filter(k => k.startsWith('host:')).forEach(k => delete S.stacks[k]);
        S.hostAs = as; if (d.as) S.tab.host = 'today';
      }
      if (S.mode !== d.m) navAnim = 'fade';
      S.mode = d.m;
    },
    ldEdit: d => { const c = lcur(d.k), base = c ? c.de : (LEGAL()[d.k] ? (() => { const l = S.lang; S.lang = 'de'; const t = LEGAL()[d.k][1].join('\n\n'); S.lang = l; return t; })() : ''); S.ld = { k: d.k, de: base, en: c && c.en ? c.en : '', note: '', major: d.k !== 'impressum', err: '' }; },
    ldCancel: () => { S.ld = null; },
    ldPublish: () => {
      const d = S.ld; if (String(d.de).trim().length < 20) { d.err = L('Bitte den Text eingeben (mind. 20 Zeichen).', 'Please enter the text (at least 20 characters).'); return; }
      const v = lnum(d.k) + 1, nm = (LDOCS().find(x => x[0] === d.k) || [0, ''])[1];
      (S.legalV[d.k] = lvers(d.k)).push({ v, at: Date.now(), de: d.de.trim(), en: String(d.en || '').trim(), note: String(d.note || '').trim(), major: !!d.major });
      audit(`${nm}: Version ${v} veröffentlicht${d.major ? ' (Bestätigung angefordert)' : ''}${d.note ? ' – ' + d.note : ''}`, `${nm}: version ${v} published${d.major ? ' (confirmation requested)' : ''}${d.note ? ' – ' + d.note : ''}`);
      S.ld = null; toast(L(`Version ${v} ist live – Gäste und Gastgeber sehen sie sofort.`, `Version ${v} is live – guests and hosts see it right away.`));
    },
    ackLegal: d => { const c = lcur(d.k); if (!c) return; S.ack[d.k] = c.v; S.acks.push({ k: d.k, v: c.v, at: Date.now(), as: S.mode === 'host' ? 'host' : 'guest' }); toast(L('Danke – bestätigt.', 'Thanks – confirmed.')); },
    setArea: d => { S.area = d.v || ''; S.sheet = null; S.cat = 'foryou'; },
    setLocPlace: d => { S.loc = { place: d.v, r: (S.loc && S.loc.r !== undefined) ? S.loc.r : 10 }; S.area = ''; S.cat = 'foryou'; homeTop(); },
    setRadius: d => { if (S.loc) S.loc.r = +d.v; homeTop(); },
    clearLoc: () => { S.loc = null; S.area = ''; S.sheet = null; homeTop(); },
    useGps: () => {
      if (!navigator.geolocation) { toast(L('Standort ist hier nicht verfügbar – wähle einfach einen Ort.', 'Location isn’t available here – just pick a town.')); return; }
      toast(L('Standort wird ermittelt …', 'Finding your location …')); render();
      return new Promise(res => navigator.geolocation.getCurrentPosition(pos => {
        const g = [+pos.coords.latitude.toFixed(2), +pos.coords.longitude.toFixed(2)];
        if (g[0] < 47.2 || g[0] > 48.15 || g[1] < 9.75 || g[1] > 11.15) toast(L('Du bist gerade außerhalb des Allgäus. Wähle einen Ort, um dich umzusehen.', 'You’re outside the Allgäu right now. Pick a town to look around.'));
        else { S.loc = { geo: g, r: (S.loc && S.loc.r !== undefined) ? S.loc.r : 10 }; S.area = ''; S.cat = 'foryou'; homeTop(); toast(L('Standort übernommen', 'Location set')); }
        render(); res();
      }, () => { toast(L('Standort nicht freigegeben – kein Problem, wähle einfach einen Ort.', 'Location not shared – no problem, just pick a town.')); render(); res(); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }));
    },
    regionSoon: d => { S.sheet = null; toast(L(`${d.v}: in Vorbereitung.`, `${d.v}: coming soon.`)); },
    /* Gastgeber werden */
    startBecome: d => {
      if (d && d.t === 'privat') return A.startMeet();
      if (S.bh && S.bh.v2) { go('become'); return; }
      const n = String(S.me.name || '').trim().split(' ');
      S.bh = { v2: 1, step: 0, title: '', tags: [], bio: '', price: '', place: S.me.home || 'Füssen', imgs: [], first: n[0] || '', last: n.slice(1).join(' '), email: S.me.email || '', phone: S.me.phone || '', web: '', photo: null, role: '', exp: '', langs: [S.lang], freq: '', type: 'gewerblich', company: '', addr: '', vat: '', taxid: '', docs: {}, rules: false, err: {} };
      go('become');
    },
    startMeet: () => {
      const n = String(S.me.name || '').trim().split(' ');
      S.mn = { step: 1, title: '', date: iso(addD(today(), 10)), t: '18:00', place: S.me.home || 'Füssen', max: '12', mp: '', desc: '', img: MEET_IMGS[0], tip: false, home: false, kids: false, first: n[0] || '', email: S.me.email || '', phone: S.me.phone || '', code: '', idDoc: '', rules: false, err: {} };
      go('meetNew');
    },
    mnImg: d => { S.mn.img = d.v; },
    mnStep: d => {
      const m = S.mn, err = {};
      if (Number(d.d) < 0) { m.step = 1; m.err = {}; cur().sc = 0; return; }
      if (m.step === 1) {
        if (String(m.title).trim().length < 5) err.title = L('Bitte kurz beschreiben (mind. 5 Zeichen).', 'Please describe briefly (at least 5 characters).');
        if (!m.date || parse(m.date) <= today()) err.date = L('Bitte ein Datum in der Zukunft.', 'Please choose a future date.');
        if (!String(m.mp).trim()) err.mp = L('Bitte Treffpunkt angeben.', 'Please enter a meeting point.');
      } else {
        if (!String(m.first).trim()) err.first = L('Bitte Vornamen angeben.', 'Please enter your first name.');
        if (!emailOk(m.email)) err.email = L('Bitte gültige E-Mail-Adresse angeben.', 'Please enter a valid email address.');
        if (String(m.phone || '').replace(/\D/g, '').length < 6) err.phone = L('Bitte Handynummer angeben.', 'Please enter your mobile number.');
        if (String(m.code).trim() !== '1234') err.code = L('Code stimmt nicht (Demo: 1234).', 'Code doesn’t match (demo: 1234).');
        if (mnNeedsId(m) && !m.idDoc) err.id = L('Bitte Ausweisfoto hinzufügen.', 'Please add a photo of your ID.');
        if (!m.rules) err.rules = 1;
      }
      m.err = err; if (Object.keys(err).length) { toast(L('Bitte ergänze die markierten Angaben.', 'Please complete the highlighted fields.')); return; }
      if (m.step === 1) { m.step = 2; cur().sc = 0; return; }
      const h = S.me.host || {};
      if (!['approved', 'community'].includes(h.status)) S.me.host = Object.assign({}, h, { status: 'community', type: 'privat', first: m.first.trim(), email: m.email.trim(), phone: m.phone.trim(), place: m.place, role: L('Organisiert Treffen', 'Hosts meetups'), langs: [S.lang], docs: m.idDoc ? { id: m.idDoc } : {}, at: Date.now() });
      S.me.name = S.me.name || m.first.trim(); S.me.email = S.me.email || m.email.trim(); S.me.phone = S.me.phone || m.phone.trim();
      const first = !hasLive('me');
      S.hostAs = 'me';
      S.wiz = { id: 'my-' + S.seq++, type: 'meet', title: m.title.trim(), tag: 'gemeinschaft', sub: String(m.desc).trim().split(/[.!?]/)[0] || m.title.trim(), desc: String(m.desc).trim() || m.title.trim(), inc: '', bring: '', place: m.place, mp: m.mp.trim(), addr: m.mp.trim() + ', ' + m.place, setting: 'Draußen', price: '0', min: '1', max: m.max, dur: '120', pay: '', cancel: '2', imgs: [m.img], date: m.date, t: m.t, te: m.t, rep: '1', tip: !!m.tip };
      const o = wizOffer(); o.status = first || mnNeedsId(m) ? 'pending' : 'published'; o.home = !!m.home;
      S.myOffers.push(o); S.wiz = null; S.mn = null;
      sys(teamThread(), first ? both(`Danke, ${m.first}! Wir schauen uns dein erstes Treffen „${o.title}“ kurz an und melden uns hier – meist noch am selben Tag.`, `Thanks, ${m.first}! We’ll take a quick look at your first meetup “${o.title}” and reply here – usually the same day.`) : both(`Dein Treffen „${o.title}“ ist online.`, `Your meetup “${o.title}” is live.`), 'team');
      const s = stk(); s.pop(); s.push({ v: 'meetDone', p: { id: o.id } });
    },
    bhImg: d => { S.bh.imgs = [d.v]; },
    bhLater: () => { back(); toast(L('Gespeichert – du kannst jederzeit weitermachen.', 'Saved – you can continue any time.')); },
    cbTime: d => { S.cb.time = d.v; },
    cbSend: () => {
      const c = S.cb; if (!String(c.name).trim() || String(c.phone || '').replace(/\D/g, '').length < 6) { c.err = 1; toast(L('Bitte Name und Telefonnummer angeben.', 'Please enter name and phone number.')); return; }
      (S.callbacks = S.callbacks || []).push({ id: 'cb' + S.seq++, name: c.name.trim(), phone: c.phone.trim(), time: c.time, note: String(c.note || '').trim(), w: fD(today()), st: 'open' });
      S.sheet = null; S.cb = null; toast(L('Gespeichert – wir melden uns. (Beta: Anfrage liegt im Cockpit dieses Geräts.)', 'Saved – we’ll be in touch. (Beta: the request is in this device’s cockpit.)'));
    },
    cbDone: d => { const c = (S.callbacks || []).find(x => x.id === d.id); if (c) c.st = 'done'; },
    bhType: d => { S.bh.type = d.v; S.bh.err = {}; },
    bhToggle: d => { const a = S.bh[d.k], i = a.indexOf(d.v); if (i >= 0) a.splice(i, 1); else a.push(d.v); S.bh.err = {}; },
    bhGo: d => { S.bh.step = Number(d.s); S.bh.err = {}; cur().sc = 0; },
    bhStep: d => {
      const b = S.bh, err = {}, need = (k, m) => { if (!String(b[k] || '').trim()) err[k] = m; };
      if (Number(d.d) < 0) { if (b.step === 0) { back(); return; } b.step--; b.err = {}; cur().sc = 0; return; }
      if (b.step === 1) {
        if (String(b.title).trim().length < 5) err.title = L('Bitte einen aussagekräftigen Titel (mind. 5 Zeichen).', 'Please enter a meaningful title (at least 5 characters).');
        if (!b.tags.length) err.tags = 1;
        if (String(b.bio).trim().length < 30) err.bio = L('Bitte zwei, drei Sätze für deine Gäste.', 'Please write two or three sentences for guests.');
        if (!(Number(String(b.price).replace(',', '.')) > 0)) err.price = L('Bitte Preis angeben.', 'Please enter a price.');
      }
      if (b.step === 2) {
        need('first', L('Bitte Vornamen angeben.', 'Please enter your first name.')); need('last', L('Bitte Nachnamen angeben.', 'Please enter your last name.'));
        if (!emailOk(b.email)) err.email = L('Bitte gültige E-Mail-Adresse angeben.', 'Please enter a valid email address.');
        if (String(b.phone || '').replace(/\D/g, '').length < 6) err.phone = L('Bitte Handynummer angeben.', 'Please enter your mobile number.');
        if (b.type === 'verein') need('company', L('Bitte Vereinsnamen angeben.', 'Please enter the name of the association.'));
        need('addr', L('Bitte Anschrift angeben.', 'Please enter the address.'));
      }
      if (b.step === 3) { if (DOCS(b).some(([k, , , req]) => req && !b.docs[k])) err.docs = L('Bitte alle Pflicht-Nachweise hinzufügen.', 'Please add all required documents.'); if (!b.rules) err.rules = 1; }
      b.err = err; if (Object.keys(err).length) { toast(L('Bitte ergänze die markierten Angaben.', 'Please complete the highlighted fields.')); return; }
      if (b.step < 3) { b.step++; cur().sc = 0; return; }
      const keep = ['first', 'last', 'email', 'phone', 'place', 'web', 'photo', 'tags', 'bio', 'langs', 'type', 'company', 'addr', 'vat', 'taxid', 'docs'];
      S.me.host = { status: 'submitted', at: Date.now(), role: b.title.trim(), draft: { title: b.title.trim(), tag: b.tags[0], sub: b.bio.trim().split(/(?<=[.!?])\s/)[0], desc: b.bio.trim(), price: String(b.price), imgs: b.imgs.slice(), place: b.place } };
      keep.forEach(k => { S.me.host[k] = typeof b[k] === 'string' ? b[k].trim() : b[k]; });
      S.me.name = S.me.name || `${b.first} ${b.last}`.trim(); S.me.email = S.me.email || b.email; S.me.phone = S.me.phone || b.phone;
      sys(teamThread(), both(`Danke für deine Bewerbung, ${b.first}! Wir prüfen deine Angaben und Nachweise normalerweise innerhalb von 3 Werktagen und melden uns hier.`, `Thanks for applying, ${b.first}! We usually review your details and documents within 3 working days and will reply here.`), 'team');
      S.bh = null; const s = stk(); s.pop(); s.push({ v: 'hostStatus', p: {} });
      toast(L('Bewerbung eingereicht', 'Application submitted'));
    },
    /* Gastgeber */
    startWiz: () => {
      if (S.hostAs === 'me' && meHost().status === 'community') { A.startMeet(); return; }
      if (S.hostAs === 'me' && meHost().status !== 'approved') { toast(L('Erst nach der Freigabe deiner Bewerbung möglich.', 'Possible once your application is approved.')); return; }
      const h = host(S.hostAs);
      S.wiz = { step: 1, type: 'exp', title: '', tag: '', sub: '', desc: '', inc: '', bring: '', place: h.place || 'Füssen', mp: '', addr: '', setting: 'Draußen', price: '35', min: '4', max: '10', dur: '120', pay: 'Bar oder EC-Karte vor Ort', cancel: '48', imgs: [], date: iso(addD(today(), 14)), t: '10:00', te: '12:00', rep: '1', rights: false, rules: false, err: {} };
      const dr = S.hostAs === 'me' && S.me.host && S.me.host.draft;
      if (dr && !S.myOffers.some(o => o.host === 'me')) Object.assign(S.wiz, { title: dr.title, tag: dr.tag || '', sub: dr.sub || '', desc: dr.desc || '', price: dr.price || '35', imgs: (dr.imgs || []).slice(), place: dr.place || S.wiz.place });
      go('wiz');
    },
    wizSet: d => { S.wiz[d.k] = d.v; if (d.k === 'type' && d.v === 'meet') S.wiz.price = '0'; if (d.k === 'type' && d.v === 'exp' && S.wiz.price === '0') S.wiz.price = '35'; if (d.k === 'tag') S.wiz.err.tag = 0; },
    wizEx: d => { const a = S.wiz.imgs, i = a.indexOf(d.v); if (i >= 0) a.splice(i, 1); else if (a.length < 5) a.push(d.v); else toast(L('Maximal 5 Fotos.', 'Up to 5 photos.')); S.wiz.err.imgs = 0; },
    wizRm: d => { S.wiz.imgs.splice(Number(d.i), 1); },
    wizCover: d => { const a = S.wiz.imgs, [x] = a.splice(Number(d.i), 1); a.unshift(x); },
    wizStep: d => {
      const w = S.wiz, err = {};
      if (Number(d.d) < 0) { w.step--; w.err = {}; return; }
      if (w.step === 1) { if (String(w.title).trim().length < 5) err.title = L('Bitte einen aussagekräftigen Titel (mind. 5 Zeichen).', 'Please enter a meaningful title (at least 5 characters).'); if (!w.tag) err.tag = 1; }
      if (w.step === 2 && !w.imgs.length) err.imgs = 1;
      if (w.step === 3) { if (String(w.sub).trim().length < 10) err.sub = L('Bitte einen kurzen Satz.', 'Please add a short sentence.'); if (String(w.desc).trim().length < 30) err.desc = L('Bitte etwas ausführlicher (mind. 30 Zeichen).', 'Please write a bit more (at least 30 characters).'); }
      if (w.step === 4) { if (!String(w.mp).trim()) err.mp = L('Bitte Treffpunkt angeben.', 'Please enter a meeting point.'); if (!String(w.addr).trim()) err.addr = L('Bitte Adresse angeben.', 'Please enter an address.'); }
      if (w.step === 5) { const p = Number(String(w.price).replace(',', '.')); if (w.type === 'exp' && !(p > 0)) err.price = L('Bitte einen Preis angeben.', 'Please enter a price.'); if (Number(w.min) > Number(w.max) || !(Number(w.max) > 0)) err.max = L('Höchstzahl muss mindestens so groß wie die Mindestzahl sein.', 'Maximum must be at least the minimum.'); if (!w.date || parse(w.date) <= today()) err.date = L('Bitte ein Datum in der Zukunft wählen.', 'Please choose a future date.'); }
      if (w.step === 6 && !(w.rights && w.rules)) err.ok = 1;
      w.err = err; if (Object.keys(err).length) { toast(L('Bitte ergänze die markierten Angaben.', 'Please complete the highlighted fields.')); return; }
      if (w.step < WIZ) { w.step++; cur().sc = 0; return; }
      w.id = 'my-' + S.seq++;
      const trusted = hasLive(S.hostAs) && !S.reports.some(r => r.st === 'open' && (offer(r.offerId) || {}).host === S.hostAs);
      const o = wizOffer(); o.status = trusted ? 'published' : 'pending';
      S.myOffers.push(o); S.wiz = null;
      const s = stk(); s.pop(); s.push({ v: 'hoffer', p: { id: o.id } });
      toast(trusted ? L('Veröffentlicht – dein Angebot ist online.', 'Published – your listing is live.') : L('Eingereicht – das Team prüft dein erstes Angebot.', 'Submitted – the team will review your first listing.'));
    },
    pauseOffer: d => { const o = offer(d.id); S.offerSt[o.id] = oStatus(o) === 'paused' ? 'published' : 'paused'; toast(S.offerSt[o.id] === 'paused' ? L('Pausiert – Gäste sehen das Angebot nicht mehr.', 'Paused – guests no longer see this listing.') : L('Wieder online.', 'Back online.')); },
    addDateDo: d => {
      const a = S.ad; if (!a.date || parse(a.date) <= today()) { a.err = L('Bitte ein Datum in der Zukunft wählen.', 'Please choose a future date.'); return; }
      const list = S.extraDates[d.id] || (S.extraDates[d.id] = []), n = Number(a.rep) || 1;
      for (let i = 0; i < n; i++) list.push({ abs: iso(addD(parse(a.date), 7 * i)), t: a.t, te: a.te, taken: 0 });
      S.sheet = null; S.ad = null; toast(n > 1 ? L(`${n} Termine angelegt`, `${n} dates added`) : L('Termin angelegt', 'Date added'));
    },
    coReason: d => { S.co.reason = d.v; },
    cancelOccDo: d => {
      const c = S.co; if (!String(c.reason).trim()) { c.err = L('Bitte einen Grund angeben – die Gäste sehen ihn.', 'Please give a reason – guests will see it.'); return; }
      const x = occByKey(d.key), why = c.reason.trim(); S.occSt[d.key] = { s: 'cancelled', reason: why };
      S.bookings.filter(b => b.occ === d.key && b.status === 'active').forEach(b => {
        b.status = 'host_cancelled';
        const t = S.threads.find(t => t.bookingId === b.id); if (t) sys(t, both(`**Termin abgesagt** von ${host(x.o.host).first}: „${why}“. Du musst nichts bezahlen.`, `**Date called off** by ${host(x.o.host).first}: “${why}”. You don’t pay anything.`));
      });
      S.sheet = null; S.co = null; toast(L('Abgesagt. Alle Gäste wurden benachrichtigt.', 'Called off. All guests have been notified.'));
    },
    confirmOcc: d => {
      const x = occByKey(d.key); S.occSt[d.key] = { s: 'confirmed' };
      S.bookings.filter(b => b.occ === d.key && b.status === 'active').forEach(b => { const t = S.threads.find(t => t.bookingId === b.id); if (t) sys(t, both(`**${host(x.o.host).first} hat bestätigt:** Der Termin am ${x.d.getDate()}.${x.d.getMonth() + 1}. findet statt.`, `**${host(x.o.host).first} has confirmed:** the date on ${x.d.getDate()}/${x.d.getMonth() + 1} is going ahead.`)); });
      toast(L('Bestätigt – Gäste sehen das sofort.', 'Confirmed – guests see this right away.'));
    },
    /* Betreiber */
    approveHost: d => {
      if (d.id === 'me') { S.me.host.status = 'approved'; sys(teamThread(), both('Willkommen an Bord! Deine Bewerbung ist **freigegeben**. Du kannst jetzt im Profil über „Gastgeber-Modus“ dein erstes Angebot anlegen.', 'Welcome aboard! Your application is **approved**. You can now create your first listing via “Host mode” in your profile.'), 'team'); }
      else S.hostSt[d.id] = 'approved';
      audit(`Gastgeber*in freigegeben: ${host(d.id).name}`, `Host approved: ${host(d.id).name}`);
      back(); toast(L('Gastgeber*in freigegeben', 'Host approved'));
    },
    publish: d => {
      const o = offer(d.id); if (!hostOk(host(o.host))) return;
      S.offerSt[o.id] = 'published'; delete S.offerNote[o.id]; audit(`Angebot veröffentlicht: ${o.title}`, `Listing published: ${o.title}`);
      if (o.host === 'me') sys(teamThread(), both(`Dein Angebot **„${o.title}“** ist jetzt online und für Gäste buchbar.`, `Your listing **“${o.title}”** is now live and bookable.`), 'team');
      back(); toast(L('Veröffentlicht – jetzt für Gäste sichtbar.', 'Published – now visible to guests.'));
    },
    rejectDo: d => {
      const r = S.rj; if (!String(r.reason).trim()) { r.err = L('Bitte begründen.', 'Please give a reason.'); return; }
      const why = r.reason.trim();
      if (d.what === 'host') {
        if (d.id === 'me') { S.me.host.status = 'rejected'; sys(teamThread(), both(`Leider können wir deine Bewerbung so nicht freigeben: „${why}“. Du kannst sie unter Profil erneut einreichen.`, `Unfortunately we can’t approve your application as it stands: “${why}”. You can reapply under Profile.`), 'team'); }
        else S.hostSt[d.id] = 'rejected';
      } else {
        const o = offer(d.id); S.offerSt[o.id] = d.what === 'suspend' ? 'suspended' : 'rejected'; S.offerNote[o.id] = why;
        if (o.host === 'me') sys(teamThread(), both(`Dein Angebot „${o.title}“ wurde ${d.what === 'suspend' ? 'offline genommen' : 'nicht freigegeben'}: „${why}“`, `Your listing “${o.title}” was ${d.what === 'suspend' ? 'taken offline' : 'not approved'}: “${why}”`), 'team');
      }
      audit(d.what === 'host' ? `Bewerbung abgelehnt: ${host(d.id).name} – ${why}` : `Angebot ${d.what === 'suspend' ? 'offline genommen' : 'abgelehnt'}: ${offer(d.id).title} – ${why}`, d.what === 'host' ? `Application rejected: ${host(d.id).name} – ${why}` : `Listing ${d.what === 'suspend' ? 'taken offline' : 'rejected'}: ${offer(d.id).title} – ${why}`);
      S.sheet = null; S.rj = null; back(); toast(L('Gespeichert', 'Saved'));
    },
    resolveReport: d => { const r = S.reports.find(x => x.id === d.id); r.st = 'done'; if (S.offerSt[r.offerId] === 'review') S.offerSt[r.offerId] = 'published'; audit('Meldung geprüft – Angebot wieder online', 'Report reviewed – listing back online'); toast(L('Erledigt – Angebot wieder online', 'Resolved – listing back online')); },
    blockReport: d => { const r = S.reports.find(x => x.id === d.id); r.st = 'done'; S.offerSt[r.offerId] = 'suspended'; audit('Meldung bestätigt – Angebot gesperrt', 'Report upheld – listing suspended'); toast(L('Angebot gesperrt', 'Listing suspended')); },
  };

  const F = {
    send: f => {
      const text = f.elements.text.value.trim(); if (!text) return;
      const t = S.threads.find(x => x.id === f.dataset.id);
      sys(t, text, S.mode === 'host' ? 'host' : 'me');
      if (S.mode === 'host') t.seenH = t.msgs.length; else t.seenG = t.msgs.length;
    },
  };

  /* ---------- Ereignisse ---------- */
  function setPath(path, val) {
    const parts = path.split('.'); let o = S;
    for (let i = 0; i < parts.length - 1; i++) { o = o[parts[i]]; if (!o) return; }
    o[parts[parts.length - 1]] = val;
  }
  $app.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (!el || !$app.contains(el) || el.disabled) return;
    const fn = A[el.dataset.a]; if (!fn) return;
    e.preventDefault(); e.stopPropagation();
    if (el.dataset.a !== 'tab' && el.dataset.a !== 'mode') saveScroll();
    toastMsg = null;
    const r = fn(Object.assign({}, el.dataset), el);
    if (r && typeof r.then === 'function') return;
    render();
  });
  $app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.card[data-a]')) e.target.click(); });
  $app.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (F[f.dataset.f]) { saveScroll(); F[f.dataset.f](f); render(); const i = $app.querySelector('.composer input'); if (i) i.focus(); } });
  const onInput = e => {
    const el = e.target;
    if (el.dataset.bind) { setPath(el.dataset.bind, el.type === 'checkbox' ? el.checked : el.value); save(); }
    if (el.dataset.mndoc && el.files && el.files[0] && S.mn) { S.mn.idDoc = el.files[0].name || 'ausweis.jpg'; S.mn.err = {}; saveScroll(); render(); }
    if (el.dataset.doc && el.files && el.files[0]) { S.bh.docs[el.dataset.doc] = el.files[0].name || 'foto.jpg'; S.bh.err = {}; saveScroll(); render(); }
    if (el.dataset.up && el.files && el.files.length) addPhotos(el.files, el.dataset.up);
    if (el.dataset.bind === 'wiz.place' && S.wiz) { S.wiz.geo = null; if (MAPS.pick) DRAW.pick(MAPS.pick); }
  };
  $app.addEventListener('input', e => { if (!e.target.dataset.up && !e.target.dataset.doc && !e.target.dataset.mndoc) onInput(e); });
  $app.addEventListener('change', e => { const t = e.target; if (t.dataset.doc || t.dataset.mndoc || t.dataset.up || (t.dataset.bind && (t.tagName === 'SELECT' || t.type === 'checkbox' || t.type === 'date' || t.type === 'time'))) onInput(e); });
  $app.addEventListener('scroll', e => {
    const s = e.target;
    if (s.id === 'view') { const d = s.querySelector('.dhead'); if (d) d.classList.toggle('show', s.scrollTop > 250); const fb = $app.querySelector('.fab.lazy'); if (fb) fb.classList.toggle('show', s.scrollTop > 380); return; }
    if (!s.classList || !s.classList.contains('slides')) return;
    const i = Math.round(s.scrollLeft / s.clientWidth), p = s.parentElement;
    p.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    const c = p.querySelector('.cnt'); if (c) c.textContent = `${i + 1} / ${s.children.length}`;
  }, true);
  /* Wischen in Galerien/Karussells soll keine Karte öffnen */
  let sx = 0, moved = false;
  $app.addEventListener('pointerdown', e => { sx = e.clientX; moved = false; }, true);
  $app.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) > 8) moved = true; }, true);
  $app.addEventListener('click', e => { if (moved && e.target.closest('.slides, .heroscroll, .hscroll')) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);

  window.__lm = { get S() { return S; }, render, MAPS };
  try { if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window.self) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* ohne Offline-Modus */ }
  if (!CONSOLE) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { saveScroll(); save(); touchSeen(); return; }
      if (idleTooLong()) { freshStart(); navAnim = null; render(); const v = document.getElementById('view'); if (v) v.scrollTop = 0; }
      touchSeen();
    });
    window.addEventListener('pagehide', () => { saveScroll(); save(); touchSeen(); });
  }
  const start = () => {
    if (idleTooLong()) freshStart();
    touchSeen();
    const sh = !CONSOLE && new URLSearchParams(location.search).get('show');
    if (sh && LEGAL()[sh]) { S.mode = 'guest'; S.sheet = null; stk().push({ v: 'legal', p: { k: sh } }); }
    const oid = !CONSOLE && new URLSearchParams(location.search).get('o');
    if (oid && offer(oid)) { S.mode = 'guest'; S.tab.guest = 'explore'; S.sheet = null; S.stacks['guest:explore'] = [{ v: 'explore', p: {} }, { v: 'offer', p: { id: oid } }]; const via = new URLSearchParams(location.search).get('v') === 'qr' ? 'qr' : 'link'; S.srcN = S.srcN || {}; const sk = offer(oid).host + ':' + via; S.srcN[sk] = (S.srcN[sk] || 0) + 1; countView(oid); try { history.replaceState(null, '', location.pathname); } catch (e) { /* egal */ } }
    render(); if (splashOn) splashTimer = setTimeout(endSplash, SPLASH_MS); };
  idbOpen().then(idbLoadAll).then(start, start);
})();
