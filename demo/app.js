/* Local Moments – Demo-App. Alles bleibt in diesem Browser (localStorage). */
(function () {
  'use strict';
  const C = window.CATALOG, ICONS = window.ICONS;
  const KEY = 'local-moments-demo-v1';
  const R = C.region;
  const $app = document.getElementById('app');
  const PAYTEXT = 'Die Bezahlung erfolgt direkt beim Veranstalter. Über diese Plattform wird keine Zahlung abgewickelt.';

  /* ---------- Helfer ---------- */
  const ic = (n, c) => `<svg class="i ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = c => (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €';
  const pad = n => String(n).padStart(2, '0');
  const DAY = 86400000;
  const WD = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
  const WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const MON = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
  const MONL = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const days = d => Math.round((d - today()) / DAY);
  const fD = d => `${WD[d.getDay()]}, ${d.getDate()}. ${MON[d.getMonth()]}${d.getFullYear() !== today().getFullYear() ? ' ' + d.getFullYear() : ''}`;
  const fDL = d => `${WDL[d.getDay()]}, ${d.getDate()}. ${MONL[d.getMonth()]}${d.getFullYear() !== today().getFullYear() ? ' ' + d.getFullYear() : ''}`;
  const rel = d => { const n = days(d); return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : fD(d); };
  const durTxt = m => { const h = m / 60; return (Number.isInteger(h) ? h : String(Math.round(h * 10) / 10).replace('.', ',')) + ' Std.'; };
  const initial = n => (String(n || '?').trim()[0] || '?').toUpperCase();
  const mapsUrl = a => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a);
  const nowTxt = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const code = () => 'AOC-' + Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  /* ---------- Zustand ---------- */
  function fresh() {
    return {
      v: 2, onb: 0, ob: 0, me: { name: '', email: '', phone: '', home: 'Füssen', interests: [], news: false, host: null },
      mode: 'guest', hostAs: 'stefanie', tab: { guest: 'explore', host: 'today', admin: 'aover' }, stacks: {},
      favs: [], bookings: [], threads: [], occSt: {}, offerSt: {}, offerNote: {}, hostSt: {}, extraDates: {}, myOffers: [], reports: [],
      cat: 'foryou', q: null, sel: {}, tripSeg: 'up', seq: 1,
    };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); if (S.v !== 2) S = fresh(); } catch (e) { S = fresh(); }
  let saveOk = true;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { saveOk = false; } };
  let toastMsg = null, toastTimer = null, busy = false;

  /* ---------- Navigation ---------- */
  const tabKey = () => S.mode + ':' + S.tab[S.mode];
  const stk = () => { const k = tabKey(); if (!S.stacks[k] || !S.stacks[k].length) S.stacks[k] = [{ v: S.tab[S.mode], p: {} }]; return S.stacks[k]; };
  const cur = () => { const s = stk(); return s[s.length - 1]; };
  const saveScroll = () => { const v = document.getElementById('view'); if (v && cur()) cur().sc = v.scrollTop; };
  let navAnim = null;
  function go(v, p) { saveScroll(); stk().push({ v, p: p || {} }); S.sheet = null; navAnim = 'push'; }
  function back() { const s = stk(); if (s.length > 1) s.pop(); S.sheet = null; navAnim = 'pop'; }
  function setTab(t) { S.tab[S.mode] = t; S.sheet = null; navAnim = 'fade'; }
  function openIn(tab, v, p) { setTab(tab); S.stacks[tabKey()] = [{ v: tab, p: {} }]; if (v) stk().push({ v, p: p || {} }); }

  /* ---------- Daten ---------- */
  const allOffers = () => C.offers.concat(S.myOffers);
  const offer = id => allOffers().find(o => o.id === id);
  const oStatus = o => S.offerSt[o.id] || o.status || 'published';
  function meHost() {
    const m = S.me, h = m.host || {};
    return { id: 'me', name: m.name || 'Du', first: (m.name || 'Du').split(' ')[0], role: h.role || 'Gastgeber*in', place: h.place || m.home, since: '2026', status: h.status || 'none', bio: h.bio || '', langs: 'Deutsch', type: h.type, docs: h.docs || [], scope: 'Identität und Nachweise geprüft', me: true };
  }
  function host(id) {
    if (id === 'me') return meHost();
    const h = C.hosts.find(x => x.id === id);
    return Object.assign({}, h, { status: S.hostSt[id] || h.status });
  }
  const hostOk = h => h.status === 'approved' || h.status === 'community';
  const visible = o => oStatus(o) === 'published' && hostOk(host(o.host));
  const visibleOffers = () => allOffers().filter(visible);

  function ruleDate(r) {
    if (r.abs) return parse(r.abs);
    const start = addD(today(), 1);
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
      const d = ruleDate(r);
      return { o, key: o.id + '@' + iso(d) + '@' + r.t, d, t: r.t, te: r.te, base: r.taken || 0 };
    }).filter(x => all || x.d >= t).sort((a, b) => a.d - b.d || a.t.localeCompare(b.t)).map(x => Object.assign(x, occInfo(x)));
  }
  const occByKey = key => { const o = offer(key.split('@')[0]); return o && occs(o, true).find(x => x.key === key); };
  const nextOcc = o => occs(o).find(x => !x.cancelled && x.free > 0);
  const when = x => `${rel(x.d)} · ${x.t} Uhr`;

  function bStatus(b) {
    const x = occByKey(b.occ);
    if (b.status === 'cancelled') return { c: 'bad', l: 'Storniert', long: 'Du hast diese Buchung storniert.' };
    if (b.status === 'host_cancelled') return { c: 'bad', l: 'Abgesagt', long: `Der Termin wurde abgesagt${x && x.reason ? ': „' + x.reason + '“' : '.'} Du musst nichts bezahlen.` };
    if (!x || x.d < today()) return { c: '', l: 'Vergangen', long: 'Dieser Termin liegt in der Vergangenheit.' };
    if (x.sure) return { c: 'ok', l: 'Findet statt', long: x.hostConfirmed && x.taken < x.o.min ? `${host(x.o.host).first} hat bestätigt: Der Termin findet statt.` : 'Die Mindestzahl ist erreicht – der Termin findet statt.' };
    return { c: 'warn', l: 'Reserviert', long: `Dein Platz ist reserviert. Der Termin findet ab ${x.o.min} Teilnehmenden statt (aktuell ${x.taken}). Wird die Zahl nicht erreicht, sagt ${host(x.o.host).first} spätestens 24 Stunden vorher ab – dann zahlst du nichts.` };
  }
  const upcoming = () => S.bookings.filter(b => { const x = occByKey(b.occ); return b.status === 'active' && x && x.d >= today(); }).sort((a, b) => occByKey(a.occ).d - occByKey(b.occ).d);

  function photos(o) {
    if (o.imgs && o.imgs.length) return o.imgs.map(s => `<img src="${s}" alt="" draggable="false">`).join('');
    const c = o.cover || { icon: 'sparkles', bg: '#2d4b3f', fg: '#f1e4c8', label: '' };
    return `<div class="cover" style="background:${c.bg};color:${c.fg}">${ic(c.icon)}<span>${esc(c.label)}</span></div>`;
  }
  function thumb(o) {
    if (o.imgs && o.imgs[0]) return `<img src="${o.imgs[0]}" alt="">`;
    const c = o.cover || { icon: 'sparkles', bg: '#2d4b3f', fg: '#f1e4c8' };
    return `<div class="mini" style="background:${c.bg};color:${c.fg}">${ic(c.icon)}</div>`;
  }
  const dots = n => n > 1 ? `<div class="dots">${Array.from({ length: n }, (_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : '';
  const priceLine = o => o.price ? `<b>${eur(o.price)}</b> pro Person` : `<b class="free">Kostenlos</b> · offenes Treffen`;

  function card(o) {
    const n = nextOcc(o), fav = S.favs.includes(o.id), h = host(o.host);
    const badge = o.price === 0 ? 'Kostenlos' : o.season ? 'Sommer 2027' : (n && n.free <= 3) ? `Noch ${plural(n.free, 'Platz', 'Plätze')}` : '';
    return `<div class="card" data-a="open" data-id="${o.id}" role="button" tabindex="0">
      <div class="ph"><div class="slides">${photos(o)}</div>${dots((o.imgs || []).length)}
        ${badge ? `<span class="badge">${badge}</span>` : ''}
        <button class="heart ${fav ? 'on' : ''}" data-a="fav" data-id="${o.id}" aria-label="Merken">${ic('heart')}</button></div>
      <div class="meta"><div class="l1"><span>${esc(o.title)}</span><span class="new">Neu</span></div>
        <div class="l2">${esc(o.place)} · ${durTxt(o.dur)} · mit ${esc(h.first)}</div>
        <div class="l2">${n ? when(n) : 'Zurzeit keine freien Termine'}</div>
        <div class="l3">${priceLine(o)}</div></div></div>`;
  }

  /* ---------- Suche & Kategorien ---------- */
  const CATS = [
    { id: 'foryou', l: 'Für dich', i: 'sparkles' }, { id: 'week', l: 'Diese Woche', i: 'calendar-days' },
    { id: 'genuss', l: 'Genuss', i: 'wine' }, { id: 'wandern', l: 'Wandern', i: 'mountain' },
    { id: 'kreativ', l: 'Kreativ', i: 'palette' }, { id: 'natur', l: 'Kräuter', i: 'sprout' },
    { id: 'huette', l: 'Hütte', i: 'utensils' }, { id: 'free', l: 'Kostenlos', i: 'hand-heart' },
  ];
  const interest = id => C.interests.find(i => i.id === id);
  function tagMatch(o, t) {
    if (t === 'free') return o.price === 0;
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
    if (!w) return 'Jederzeit';
    return { today: 'Heute', tomorrow: 'Morgen', weekend: 'Dieses Wochenende', week: 'Nächste 7 Tage' }[w] || (() => { const [y, m] = w.slice(2).split('-').map(Number); return MONL[m - 1] + (y !== today().getFullYear() ? ' ' + y : ''); })();
  }
  const matchQ = (o, q) => (!q.what || tagMatch(o, q.what)) && (!q.where || o.place === q.where) &&
    occs(o).some(x => !x.cancelled && x.free >= (q.who || 1) && whenMatch(x.d, q.when));
  const results = () => visibleOffers().filter(o => S.q ? matchQ(o, S.q) : S.cat === 'foryou' ? true : tagMatch(o, S.cat));
  const monthsAvail = () => { const s = new Set(); visibleOffers().forEach(o => occs(o).forEach(x => s.add(iso(x.d).slice(0, 7)))); return [...s].sort(); };
  function qSummary(q) {
    const parts = [q.where || 'Überall', whenLabel(q.when), plural(q.who || 1, 'Person', 'Personen')];
    if (q.what) parts.unshift((CATS.find(c => c.id === q.what) || interest(q.what) || { l: '' }).l || (interest(q.what) || {}).label);
    return parts.join(' · ');
  }

  /* ---------- Karte (vereinfacht) ---------- */
  const proj = p => { const [lat, lon] = C.places[p]; return [((lon - 10.17) / 0.66) * 100, ((47.93 - lat) / 0.6) * 100]; };
  function mapSvg(hi) {
    const P = n => proj(n).map(v => v.toFixed(1)).join(',');
    const roads = [['Kaufbeuren', 'Marktoberdorf'], ['Marktoberdorf', 'Füssen'], ['Kempten', 'Kaufbeuren'], ['Kempten', 'Immenstadt'], ['Immenstadt', 'Sonthofen'], ['Sonthofen', 'Oberstdorf'], ['Kempten', 'Nesselwang'], ['Nesselwang', 'Pfronten'], ['Pfronten', 'Füssen'], ['Füssen', 'Schwangau'], ['Wertach', 'Nesselwang'], ['Sonthofen', 'Bad Hindelang'], ['Bad Hindelang', 'Wertach'], ['Marktoberdorf', 'Kempten']];
    const towns = Object.keys(C.places).map(n => { const [x, y] = proj(n); return `<circle cx="${x}" cy="${y}" r="${n === hi ? 1.6 : 0.9}" fill="${n === hi ? '#1d4a3a' : '#7d8a80'}" vector-effect="non-scaling-stroke"/>`; }).join('');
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
    return Object.keys(C.places).map(n => { const [x, y] = proj(n); const nx = n === 'Schwangau' ? 34 : 0; return `<span style="position:absolute;left:calc(${x}% + ${nx}px);top:${y}%;transform:translate(-50%,6px);font-size:10.5px;color:${n === hi ? '#1d4a3a' : '#6a756d'};font-weight:${n === hi ? 700 : 500};pointer-events:none">${n}</span>`; }).join('');
  }

  /* ---------- Bausteine ---------- */
  const topbar = (title, right, line) => `<div class="topbar ${line ? 'line' : ''}"><button class="iconbtn" data-a="back" aria-label="Zurück">${ic('chevron-left')}</button><div class="t">${esc(title || '')}</div>${right || '<span class="spacer"></span>'}</div>`;
  const logo = cls => `<span class="logo ${cls || ''}"><i></i>local moments</span>`;
  const greeting = () => { const h = new Date().getHours(); return h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend'; };
  const empty = (icon, t, p, btn) => `<div class="empty"><div class="ei">${ic(icon)}</div><h2>${t}</h2><p>${p}</p>${btn || ''}</div>`;
  const avatar = (h, cls) => `<div class="avatar ${cls || ''} ${h.id === 'me' ? 'c2' : h.status === 'community' ? 'c1' : ''}">${initial(h.first || h.name)}${h.status === 'approved' ? `<span class="chk">${ic('check')}</span>` : ''}</div>`;
  function modebar() {
    if (S.mode === 'host') { const h = host(S.hostAs); return `<div class="modebar"><span>Gastgeber-Modus · ${esc(h.first)}${h.id === 'me' ? '' : ' (Beispiel)'}</span><button data-a="mode" data-m="guest">Zur Gästeansicht</button></div>`; }
    if (S.mode === 'admin') return `<div class="modebar admin"><span>Plattform-Verwaltung (Vorschau)</span><button data-a="mode" data-m="guest">Beenden</button></div>`;
    return '';
  }
  function field(label, bind, val, o) {
    o = o || {};
    const err = o.err ? `<span class="e">${o.err}</span>` : '';
    const inp = o.area ? `<textarea data-bind="${bind}" placeholder="${esc(o.ph || '')}" ${o.max ? `maxlength="${o.max}"` : ''}>${esc(val)}</textarea>`
      : o.opts ? `<select data-bind="${bind}">${o.opts.map(x => { const v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`
        : `<input data-bind="${bind}" type="${o.type || 'text'}" value="${esc(val)}" placeholder="${esc(o.ph || '')}" ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.ac ? `autocomplete="${o.ac}"` : ''} ${o.min != null ? `min="${o.min}"` : ''}>`;
    return `<label class="field ${o.err ? 'err' : ''}"><span>${label}</span>${inp}${o.hint ? `<small>${o.hint}</small>` : ''}${err}</label>`;
  }
  const stepper = (val, a, min, max, extra) => `<div class="stepper"><button data-a="${a}" data-d="-1" ${extra || ''} ${val <= min ? 'disabled' : ''} aria-label="Weniger">${ic('minus')}</button><b>${val}</b><button data-a="${a}" data-d="1" ${extra || ''} ${val >= max ? 'disabled' : ''} aria-label="Mehr">${ic('plus')}</button></div>`;
  const statusPill = st => ({ published: '<span class="pill ok">Online</span>', pending: '<span class="pill warn">In Prüfung</span>', rejected: '<span class="pill bad">Abgelehnt</span>', paused: '<span class="pill">Pausiert</span>', suspended: '<span class="pill bad">Gesperrt</span>' }[st] || '');
  function occPill(x) {
    if (x.cancelled) return '<span class="pill bad">Abgesagt</span>';
    if (x.d < today()) return '<span class="pill">Vergangen</span>';
    if (x.sure) return '<span class="pill ok">Findet statt</span>';
    return `<span class="pill warn">Noch ${x.o.min - x.taken} bis Mindestzahl</span>`;
  }
  function occRow(x, a) {
    const pct = Math.min(100, x.taken / x.o.max * 100), mk = x.o.min / x.o.max * 100;
    return `<button class="occ" data-a="${a || 'hocc'}" data-key="${esc(x.key)}"><div class="between"><b>${esc(x.o.title)}</b>${ic('chevron-right')}</div>
      <div class="muted small">${fD(x.d)} · ${x.t}–${x.te} Uhr</div>
      <div class="bar"><i style="width:${pct}%"></i><span class="mk" style="left:${mk}%"></span></div>
      <div class="between small" style="margin-top:6px"><span>${x.taken} von ${x.o.max} Plätzen · ab ${x.o.min}</span>${occPill(x)}</div></button>`;
  }

  /* =========================================================
     ANSICHTEN
     ========================================================= */
  const V = {};

  /* ----- Gast: Entdecken ----- */
  V.explore = () => {
    const q = S.q;
    let h = `<div class="tophead">${logo()}<button class="regionpill" data-a="sheet" data-k="region">${ic('map-pin')}${esc(R.name)}${ic('chevron-down')}</button></div>
      <div class="searchwrap"><button class="searchpill" data-a="search">${ic('search')}
      <div class="grow"><div class="s1">${q ? 'Deine Suche' : 'Was möchtest du erleben?'}</div><div class="s2">${q ? esc(qSummary(q)) : 'Überall · Jederzeit · Personen'}</div></div>
      <span class="filt" ${q ? 'data-a="clearQ" aria-label="Suche löschen"' : ''}>${ic(q ? 'x' : 'sliders-horizontal')}</span></button>
      ${q ? '<div style="height:12px"></div>' : `<div class="cats">${CATS.map(c => `<button class="cat ${S.cat === c.id ? 'on' : ''}" data-a="cat" data-id="${c.id}">${ic(c.i)}${c.l}</button>`).join('')}</div>`}</div>`;
    if (!q && S.cat === 'foryou') h += forYou();
    else {
      const list = results();
      const label = q ? 'Ergebnisse' : CATS.find(c => c.id === S.cat).l;
      h += `<div class="pad" style="padding-top:18px"><div class="muted small">${plural(list.length, 'Angebot', 'Angebote')} · ${esc(label)}</div></div>`;
      h += list.length ? `<div class="list">${list.map(card).join('')}</div>`
        : empty('search', 'Nichts gefunden', 'Probiere einen anderen Zeitraum oder Ort.', `<button class="btn out" data-a="clearQ">Suche zurücksetzen</button>`);
    }
    h += '<div style="height:80px"></div>';
    return { h, after: `<button class="fab" data-a="go" data-v="map">${ic('map')} Karte</button>` };
  };
  function shelf(title, sub, list, more) {
    if (!list.length) return '';
    return `<section class="shelf"><div class="head"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div>${more ? `<button data-a="cat" data-id="${more}">Alle</button>` : ''}</div>
      <div class="hscroll">${list.map(card).join('')}</div></section>`;
  }
  function forYou() {
    const all = visibleOffers();
    let h = `<div class="pad greet"><h1 class="h1">${greeting()}${S.me.name ? ', ' + esc(S.me.name) : ''}</h1><p class="muted">Was erlebst du als Nächstes?</p></div>`;
    const nb = upcoming()[0];
    if (nb) {
      const x = occByKey(nb.occ), st = bStatus(nb);
      h += `<button class="nextbk" data-a="trip" data-id="${nb.id}">${thumb(x.o)}<div class="grow"><div class="k">Deine nächste Buchung</div><div class="t">${esc(x.o.title)}</div><div class="muted small">${when(x)} · ${plural(nb.persons, 'Person', 'Personen')}</div></div><span class="pill ${st.c}">${st.l}</span></button>`;
    }
    const feat = (C.featured || []).map(f => Object.assign({}, f, { o: offer(f.id) })).filter(f => f.o && visible(f.o));
    if (feat.length) h += `<div class="heroscroll">${feat.map(f => { const n = nextOcc(f.o); return `<div class="herocard" data-a="open" data-id="${f.o.id}" role="button"><img src="${f.o.imgs[0]}" alt=""><span class="ex">Beispielfoto</span>
      <div class="hc"><span class="kick"><i></i>${esc(f.kick)}</span><h2>${esc(f.o.title)}</h2><p>${esc(f.o.place)}${n ? ' · ' + when(n) : ''}</p><span class="hprice">${f.o.price ? 'ab ' + eur(f.o.price) + ' p. P.' : 'Kostenlos'} ${ic('arrow-right')}</span></div></div>`; }).join('')}</div>`;
    const ints = S.me.interests;
    if (!ints.length) {
      h += `<button class="promo" data-a="sheet" data-k="interests"><img src="img/kraeuterwanderung.jpg" alt=""><div class="grow"><b>Was interessiert dich?</b><div class="muted small">Wähle deine Interessen – wir zeigen dir passende Erlebnisse zuerst.</div></div>${ic('chevron-right')}</button>`;
    }
    const used = new Set();
    ints.forEach(id => {
      const it = interest(id); if (!it) return;
      const list = all.filter(o => tagMatch(o, id) && nextOcc(o));
      if (!list.length) return;
      list.forEach(o => used.add(o.id));
      h += shelf(`Weil du „${it.label}“ magst`, null, list);
    });
    const week = all.filter(o => occs(o).some(x => !x.cancelled && x.free > 0 && days(x.d) <= 7));
    h += shelf(`Diese Woche ${R.in}`, 'Spontan dabei sein – noch Plätze frei', week, 'week');
    h += shelf('Kostenlos & gemeinsam', 'Offene Treffen von Leuten aus der Region', all.filter(o => o.price === 0), 'free');
    h += shelf('Schon an den Sommer denken', 'Jetzt reservieren für Mai und Juni', all.filter(o => o.season));
    const rest = all.filter(o => !used.has(o.id) && !o.season && o.price > 0);
    if (ints.length && rest.length) h += shelf('Auch beliebt in der Region', null, rest);
    h += `<div class="pad" style="padding-top:28px"><p class="tiny muted">Vorschau mit Beispielangeboten und Beispielfotos. Gastgeber und Termine sind erfunden.</p></div>`;
    return h;
  }

  /* ----- Karte ----- */
  V.map = () => {
    const list = S.q ? visibleOffers().filter(o => matchQ(o, S.q)) : results();
    const byPlace = {};
    list.forEach(o => (byPlace[o.place] = byPlace[o.place] || []).push(o));
    const NUDGE = { Schwangau: [10, 52] };
    const selP = byPlace[S.mapSel] ? S.mapSel : null;
    let pins = '', labels = '';
    Object.keys(byPlace).forEach(p => {
      const [x, y] = proj(p), [dx, dy] = NUDGE[p] || [0, 0], l = byPlace[p];
      const lab = l.length === 1 ? (l[0].price ? eur(l[0].price) : 'Kostenlos') : `${l.length} Angebote`;
      pins += `<button class="pin ${selP === p ? 'on' : ''}" style="left:calc(${x}% + ${dx}px);top:calc(${y}% - ${20 - dy}px)" data-a="mapSel" data-id="${esc(p)}">${lab}</button>`;
    });
    const sel = selP ? byPlace[selP] : [];
    const mc = o => { const n = nextOcc(o); return `<div class="mapcard" data-a="open" data-id="${o.id}" role="button">${thumb(o)}<div class="grow"><b>${esc(o.title)}</b><div class="muted small">${esc(o.place)} · ${n ? when(n) : 'keine Termine'}</div><div class="small" style="margin-top:6px">${priceLine(o)}</div></div></div>`; };
    const h = `<div class="mapview">${mapSvg()}${townLabels()}${pins}
      <div class="maptop"><button class="iconbtn float" data-a="back" aria-label="Zurück">${ic('arrow-left')}</button>
        <button class="searchpill" data-a="search"><div class="grow"><div class="s1">${plural(list.length, 'Angebot', 'Angebote')}</div><div class="s2">${S.q ? esc(qSummary(S.q)) : `${R.name} · Ort antippen`}</div></div></button></div>
      <span class="maphint">Vereinfachte Übersichtskarte</span>
      ${sel.length ? `<div class="mapcards">${sel.map(mc).join('')}</div>` : `<button class="fab" data-a="back">${ic('list')} Liste</button>`}</div>`;
    return { h, root: true };
  };

  /* ----- Detail ----- */
  V.offer = p => {
    const o = offer(p.id); if (!o) return topbar('Nicht gefunden') + empty('circle-alert', 'Angebot nicht gefunden', 'Es wurde vielleicht entfernt.');
    const h = host(o.host), fav = S.favs.includes(o.id), vis = visible(o), list = occs(o);
    const bookable = list.filter(x => !x.cancelled && x.free > 0);
    let selKey = S.sel[o.id]; if (!list.find(x => x.key === selKey)) selKey = (bookable[0] || list[0] || {}).key;
    const sx = list.find(x => x.key === selKey);
    const meet = o.type === 'meet';
    const myB = sx && sx.mine[0];
    let html = `<div class="dhead"><button class="iconbtn" data-a="back" aria-label="Zurück">${ic('arrow-left')}</button><div class="t">${esc(o.title)}</div><button class="iconbtn ${fav ? 'on' : ''}" data-a="fav" data-id="${o.id}" aria-label="Merken">${ic('heart')}</button></div>
      <div class="gallery"><div class="slides" data-cnt="1">${photos(o)}</div>
      <div class="gtop"><button class="iconbtn float" data-a="back" aria-label="Zurück">${ic('arrow-left')}</button>
      <div class="row"><button class="iconbtn float" data-a="share" data-id="${o.id}" aria-label="Teilen">${ic('share')}</button><button class="iconbtn float ${fav ? 'on' : ''}" data-a="fav" data-id="${o.id}" aria-label="Merken">${ic('heart')}</button></div></div>
      ${o.imgs && o.imgs.length ? `<span class="ex">Beispielfoto</span>` : ''}${(o.imgs || []).length > 1 ? `<span class="cnt">1 / ${o.imgs.length}</span>` : ''}</div>`;
    html += `<div class="dt">`;
    if (!vis) html += `<div class="info warn" style="margin-bottom:16px">${ic('eye')}<div><b>Vorschau – nicht öffentlich.</b> ${oStatus(o) === 'pending' ? 'Das Angebot wird gerade vom Team geprüft.' : !hostOk(h) ? 'Der Gastgeber ist noch nicht freigegeben.' : 'Das Angebot ist derzeit nicht online.'}</div></div>`;
    html += `<h1>${esc(o.title)}</h1><div class="sub">${meet ? 'Kostenloses Treffen' : 'Erlebnis'} in ${esc(o.place)} · Neu auf der Plattform</div>
      <div class="hr"></div>
      <button class="hostrow" data-a="go" data-v="hostp" data-id="${h.id}">${avatar(h)}<div class="grow"><b>${meet ? 'Organisiert von' : 'Gastgeber*in:'} ${esc(h.first)}</b><div class="muted small">${esc(h.role)}${h.status === 'approved' ? ' · Geprüft' : ''}</div></div>${ic('chevron-right')}</button>
      <div class="hr"></div>
      <div class="facts">
        <div class="fact">${ic('clock')}<div><b>${durTxt(o.dur)}</b><span>${sx ? `${sx.t}–${sx.te} Uhr` : ''}</span></div></div>
        <div class="fact">${ic('users')}<div><b>${meet ? `Bis ${o.max} Personen` : `Kleine Gruppe: ${o.min}–${o.max} Personen`}</b><span>${meet ? 'Offen für alle – einfach anmelden' : `Findet ab ${o.min} Teilnehmenden statt`}</span></div></div>
        <div class="fact">${ic('map-pin')}<div><b>${esc(o.setting)} · ${esc(o.mp)}</b><span>${esc(o.place)}</span></div></div>
        ${o.level ? `<div class="fact">${ic('mountain')}<div><b>${esc(o.level)}</b><span>Trittsicherheit und Grundkondition</span></div></div>` : ''}
        <div class="fact">${ic('user-round')}<div><b>${esc(o.age)}</b><span>Sprache: ${esc(h.langs)}</span></div></div>
      </div>
      <div class="hr"></div>
      <h2 class="sec-t">Darum geht’s</h2><div class="prose"><p><b>${esc(o.sub)}</b></p>${o.desc.map(t => `<p>${esc(t)}</p>`).join('')}</div>`;
    if (o.inc.length || o.bring.length || o.own) {
      html += `<div class="hr"></div>`;
      if (o.inc.length) html += `<h2 class="sec-t">Inklusive</h2><ul class="bul">${o.inc.map(t => `<li>${ic('check')}${esc(t)}</li>`).join('')}</ul>`;
      if (o.own) html += `<h2 class="sec-t">Kosten</h2><ul class="bul"><li>${ic('wallet')}Das Treffen ist kostenlos. ${esc(o.own)}.</li></ul>`;
      if (o.bring.length) html += `<h2 class="sec-t" style="margin-top:18px">Mitbringen</h2><ul class="bul">${o.bring.map(t => `<li>${ic('circle-check')}${esc(t)}</li>`).join('')}</ul>`;
    }
    html += `<div class="hr"></div><h2 class="sec-t" id="termine">Termine</h2>${o.season ? `<p class="muted small" style="margin:-6px 0 12px">${esc(o.season)}</p>` : ''}`;
    html += list.length ? `<div class="datecards">${list.map(x => {
      const st = x.cancelled ? '<span style="color:var(--bad)">Abgesagt</span>' : x.mine.length ? '<span class="free">Du bist dabei</span>' : x.free === 0 ? 'Ausgebucht' : x.free <= 3 ? `<b>Noch ${plural(x.free, 'Platz', 'Plätze')}</b>` : `${x.free} Plätze frei`;
      return `<button class="dc ${x.key === selKey ? 'on' : ''} ${x.cancelled || (x.free === 0 && !x.mine.length) ? 'off' : ''}" data-a="selOcc" data-id="${o.id}" data-key="${esc(x.key)}"><div class="d">${rel(x.d)}</div><div class="tm">${x.t}–${x.te} Uhr</div><div class="s">${st}</div></button>`;
    }).join('')}</div>` : `<p class="muted">Zurzeit sind keine Termine geplant.</p>`;
    html += `<div class="hr"></div><h2 class="sec-t">Treffpunkt</h2>
      <div class="mapbox">${mapSvg(o.place)}${townLabels(o.place)}</div>
      <p style="margin-top:12px"><b>${esc(o.mp)}</b><br><span class="muted">${esc(o.addr)}</span></p>
      <p style="margin-top:8px"><a class="u" href="${mapsUrl(o.addr)}" target="_blank" rel="noopener">In Google Maps öffnen</a></p>
      <div class="hr"></div><h2 class="sec-t">Gut zu wissen</h2>`;
    if (!meet) html += `<div class="info brand" style="margin-bottom:14px">${ic('wallet')}<div><b>Bezahlung vor Ort</b><br>${PAYTEXT}<br><span class="small">Möglich: ${esc(o.pay)}</span></div></div>`;
    html += `<div class="facts"><div class="fact">${ic('calendar-check')}<div><b>Stornierung</b><span>${esc(o.cancel)}</span></div></div>
      ${!meet ? `<div class="fact">${ic('users')}<div><b>Mindestteilnehmerzahl</b><span>Sind weniger als ${o.min} Personen angemeldet, sagt ${esc(h.first)} spätestens 24 Stunden vorher ab. Du zahlst dann nichts.</span></div></div>` : ''}
      <div class="fact">${ic('shield-check')}<div><b>${h.status === 'approved' ? 'Geprüfte*r Gastgeber*in' : 'Treffen aus der Community'}</b><span>${h.status === 'approved' ? esc(h.scope) + '.' : 'Nicht-kommerzielles Treffen. Das Team prüft gemeldete Inhalte.'}</span></div></div></div>
      <div class="hr"></div><button class="row u" data-a="sheet" data-k="report" data-id="${o.id}" style="font-weight:500">${ic('flag')} Angebot melden</button><div class="sp40"></div></div>`;
    let btn;
    if (!vis) btn = `<button class="btn" disabled>Noch nicht buchbar</button>`;
    else if (myB) btn = `<button class="btn out" data-a="trip" data-id="${myB.id}">Deine Buchung</button>`;
    else if (!sx || sx.cancelled || sx.free === 0) btn = `<button class="btn" disabled>${sx && sx.cancelled ? 'Abgesagt' : 'Ausgebucht'}</button>`;
    else btn = `<button class="btn" data-a="reserve" data-id="${o.id}" data-key="${esc(sx.key)}">${meet ? 'Teilnehmen' : 'Reservieren'}</button>`;
    html += `<div class="footbar"><div class="p"><b>${o.price ? eur(o.price) : 'Kostenlos'}</b>${o.price ? ' <span class="small">pro Person</span>' : ''}${sx ? `<button class="u" data-a="sheet" data-k="dates" data-id="${o.id}">${when(sx)}</button>` : ''}</div>${btn}</div>`;
    return html;
  };

  V.hostp = p => {
    const h = host(p.id), list = allOffers().filter(o => o.host === h.id && visible(o));
    return `${topbar('')}<div class="pad" style="text-align:center;padding-top:8px">${avatar(h, 'lg')}<h1 class="h2" style="margin-top:12px">${esc(h.name)}</h1><p class="muted">${esc(h.role)} · ${esc(h.place)}</p></div>
      <div class="pad"><div class="hr"></div>
      ${h.status === 'approved' ? `<div class="fact">${ic('shield-check')}<div><b>Vom Team geprüft</b><span>${esc(h.scope)}</span></div></div><div class="sp16"></div>` : ''}
      <div class="fact">${ic('message-square')}<div><b>Spricht ${esc(h.langs)}</b><span>Dabei seit ${h.since}</span></div></div>
      <div class="hr"></div><h2 class="sec-t">Über ${esc(h.first)}</h2><p>${esc(h.bio || '–')}</p>
      <div class="hr"></div><h2 class="sec-t">Angebote von ${esc(h.first)}</h2></div>
      ${list.length ? `<div class="list" style="padding-top:0">${list.map(card).join('')}</div>` : '<div class="pad"><p class="muted">Zurzeit keine Angebote online.</p></div>'}<div class="sp40"></div>`;
  };

  /* ----- Reservieren ----- */
  V.checkout = () => {
    const d = S.draft, x = d && occByKey(d.occ);
    if (!x) return topbar('Reservieren') + empty('circle-alert', 'Termin nicht mehr verfügbar', 'Bitte wähle einen anderen Termin.');
    const o = x.o, h = host(o.host), meet = o.type === 'meet', e = d.err || {};
    const maxP = Math.min(x.free, meet ? 4 : 8), total = o.price * d.persons;
    const after = x.taken + d.persons;
    return `${topbar(meet ? 'Teilnahme bestätigen' : 'Reservieren', '', true)}
      <div class="pad" style="padding-top:18px">
      <div class="box mini-offer">${thumb(o)}<div class="grow"><b>${esc(o.title)}</b><div class="muted small">${esc(o.place)} · mit ${esc(h.first)}</div><div class="small" style="margin-top:4px">${o.price ? `${eur(o.price)} pro Person` : 'Kostenlos'}</div></div></div>
      <h2 class="sec-t" style="margin-top:26px">${meet ? 'Deine Anmeldung' : 'Deine Reservierung'}</h2>
      <div class="editrow"><div><b>Termin</b><span class="muted">${fDL(x.d)}<br>${x.t}–${x.te} Uhr</span></div><button class="u" data-a="sheet" data-k="dates" data-id="${o.id}" data-ctx="checkout">Ändern</button></div>
      <div class="editrow"><div><b>Personen</b><span class="muted">${x.free <= 8 ? `Noch ${plural(x.free, 'Platz', 'Plätze')} frei` : 'Erwachsene und Kinder'}</span></div>${stepper(d.persons, 'pers', 1, maxP)}</div>
      ${!meet && after < o.min ? `<div class="info warn">${ic('hourglass')}<div>Mit dir sind es ${after} von mindestens ${o.min} Personen. Kommt die Mindestzahl nicht zustande, sagt ${esc(h.first)} spätestens 24 Stunden vorher ab – du zahlst dann nichts.</div></div>` : ''}
      <div class="hr"></div>
      ${meet ? `<h2 class="sec-t">Kosten</h2><p>Das Treffen ist kostenlos.${o.own ? ' ' + esc(o.own) + '.' : ''}</p>` : `<h2 class="sec-t">Preisdetails</h2>
        <div class="kv"><span>${eur(o.price)} × ${plural(d.persons, 'Person', 'Personen')}</span><span>${eur(total)}</span></div>
        <div class="kv"><span>Servicegebühr</span><span>0 €</span></div>
        <div class="kv total"><span>Gesamt · vor Ort zu zahlen</span><span>${eur(total)}</span></div>
        <div class="info brand" style="margin-top:14px">${ic('wallet')}<div>${PAYTEXT}<br><span class="small">Möglich: ${esc(o.pay)}</span></div></div>`}
      <div class="hr"></div>
      <h2 class="sec-t">Deine Kontaktdaten</h2>
      ${field('Name', 'draft.name', d.name, { ac: 'name', err: e.name })}
      ${field('E-Mail', 'draft.email', d.email, { type: 'email', ac: 'email', mode: 'email', err: e.email })}
      ${field('Handynummer (optional)', 'draft.phone', d.phone, { type: 'tel', ac: 'tel', mode: 'tel', hint: 'Nur für kurzfristige Änderungen am Termin.' })}
      <p class="small muted">Deine Kontaktdaten sieht nur ${esc(h.first)} – für diesen Termin.</p>
      <div class="sp16"></div>
      ${field(`Nachricht an ${esc(h.first)} (optional)`, 'draft.msg', d.msg, { area: true, ph: 'z. B. Wir kommen zu zweit, eine Person isst vegetarisch.', max: 500 })}
      <div class="hr"></div>
      <h2 class="sec-t">Stornierung</h2><p>${esc(o.cancel)}</p>
      <div class="hr"></div>
      <p class="tiny muted">Mit „${meet ? 'Verbindlich anmelden' : 'Verbindlich reservieren'}“ akzeptierst du die <button class="u" data-a="go" data-v="legal" data-k="agb">Teilnahmebedingungen</button> (Entwurf). Diese Vorschau verschickt keine E-Mails und speichert nur in deinem Browser.</p>
      <div class="sp24"></div></div>
      <div class="footbar"><button class="btn block" data-a="confirmBooking">${meet ? 'Verbindlich anmelden' : 'Verbindlich reservieren'}</button></div>`;
  };

  V.booked = p => {
    const b = S.bookings.find(x => x.id === p.bid); if (!b) return topbar('') + empty('circle-alert', 'Buchung nicht gefunden', '');
    const x = occByKey(b.occ), o = x.o, st = bStatus(b);
    return `<div class="success"><div class="ok"><svg class="draw" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23"/><path d="M15 27l7 7 15-15"/></svg></div><h1 class="h1">${o.type === 'meet' ? 'Du bist angemeldet!' : 'Reserviert!'}</h1>
      <p class="muted" style="margin-top:6px">${esc(o.title)}<br>${fDL(x.d)} · ${x.t} Uhr · ${plural(b.persons, 'Person', 'Personen')}</p>
      <div class="box" style="margin-top:22px"><div class="muted small">Dein Buchungscode</div><div class="code">${b.code}</div><div style="margin-top:10px"><span class="pill ${st.c}">${st.l}</span></div></div></div>
      <div class="pad"><h2 class="sec-t">So geht’s weiter</h2>
      <div class="facts">
        <div class="fact">${ic('calendar-check')}<div><b>Deine Buchung ist gespeichert</b><span>Du findest sie jederzeit unter „Buchungen“.</span></div></div>
        ${o.price ? `<div class="fact">${ic('wallet')}<div><b>Bezahlung vor Ort: ${eur(b.total)}</b><span>${PAYTEXT}</span></div></div>` : ''}
        <div class="fact">${ic('message-square')}<div><b>Fragen?</b><span>Schreib ${esc(host(o.host).first)} direkt unter „Nachrichten“.</span></div></div>
        <div class="fact">${ic('mail')}<div><b>Keine E-Mail in der Vorschau</b><span>In der fertigen App kommt zusätzlich eine Bestätigung per E-Mail. Diese Vorschau verschickt nichts.</span></div></div>
      </div><div class="sp24"></div>
      <button class="btn block" data-a="trip" data-id="${b.id}" data-fresh="1">Buchung ansehen</button><div class="sp8"></div>
      <button class="btn block ghost" data-a="home">Weiter entdecken</button><div class="sp40"></div></div>`;
  };

  /* ----- Merkliste ----- */
  V.favs = () => {
    const list = S.favs.map(offer).filter(Boolean);
    return `<div class="pagehead"><h1 class="h1">Merkliste</h1></div>` + (list.length
      ? `<div class="favgrid">${list.map(card).join('')}</div>`
      : empty('heart', 'Noch nichts gemerkt', 'Tippe beim Stöbern auf das Herz – so findest du Erlebnisse hier wieder.', `<button class="btn" data-a="home">Erlebnisse entdecken</button>`));
  };

  /* ----- Buchungen ----- */
  V.trips = () => {
    const up = upcoming();
    const other = S.bookings.filter(b => !up.includes(b)).sort((a, b) => b.at - a.at);
    const list = S.tripSeg === 'up' ? up : other;
    let h = `<div class="pagehead"><h1 class="h1">Buchungen</h1></div>
      <div class="seg"><button class="${S.tripSeg === 'up' ? 'on' : ''}" data-a="tripSeg" data-s="up">Bevorstehend${up.length ? ` (${up.length})` : ''}</button><button class="${S.tripSeg === 'past' ? 'on' : ''}" data-a="tripSeg" data-s="past">Vergangen & storniert</button></div>`;
    if (!list.length) return h + (S.tripSeg === 'up' ? empty('calendar-check', 'Noch nichts geplant', 'Wenn du ein Erlebnis reservierst oder dich zu einem Treffen anmeldest, siehst du es sofort hier.', `<button class="btn" data-a="home">Jetzt entdecken</button>`) : empty('calendar', 'Keine Einträge', 'Hier erscheinen vergangene und stornierte Buchungen.'));
    return h + `<div class="pad">${list.map(b => {
      const x = occByKey(b.occ); if (!x) return '';
      const st = bStatus(b);
      return `<button class="trip" data-a="trip" data-id="${b.id}">${thumb(x.o)}<div class="grow"><div class="t">${esc(x.o.title)}</div><div class="muted small">${fD(x.d)} · ${x.t} Uhr · ${esc(x.o.place)}</div><div style="margin-top:6px"><span class="pill ${st.c}">${st.l}</span></div></div>${ic('chevron-right')}</button>`;
    }).join('')}</div>`;
  };

  V.trip = p => {
    const b = S.bookings.find(x => x.id === p.id); if (!b) return topbar('') + empty('circle-alert', 'Buchung nicht gefunden', '');
    const x = occByKey(b.occ), o = x.o, h = host(o.host), st = bStatus(b), active = b.status === 'active' && x.d >= today();
    const th = S.threads.find(t => t.bookingId === b.id);
    return `${topbar('Deine Buchung')}
      <div class="ticket"><div class="tp">${o.imgs && o.imgs[0] ? `<img src="${o.imgs[0]}" alt="">` : photos(o)}</div>
      <div class="tb"><h2 class="h2">${esc(o.title)}</h2><p class="muted">${esc(o.place)} · mit ${esc(h.first)}</p>
        <div style="margin-top:12px"><span class="pill ${st.c}">${st.l}</span></div>
        <p class="small" style="margin-top:8px">${esc(st.long)}</p>
        <div class="cut"></div>
        <div class="grid2"><div><div class="k">Datum</div><div class="v">${fD(x.d)}</div></div><div><div class="k">Uhrzeit</div><div class="v">${x.t}–${x.te} Uhr</div></div>
          <div><div class="k">Personen</div><div class="v">${b.persons}</div></div><div><div class="k">Buchungscode</div><div class="v code" style="font-size:15px">${b.code}</div></div>
          ${o.price ? `<div><div class="k">Vor Ort zu zahlen</div><div class="v">${eur(b.total)}</div></div><div><div class="k">Zahlung</div><div class="v small">${esc(o.pay)}</div></div>` : ''}</div>
        <div class="cut"></div>
        <div class="k muted small">Treffpunkt</div><b>${esc(o.mp)}</b><div class="muted small">${esc(o.addr)}</div>
        <a class="btn out sm" style="margin-top:12px" href="${mapsUrl(o.addr)}" target="_blank" rel="noopener">${ic('navigation')} Route planen</a>
      </div></div>
      <div class="pad" style="padding-top:12px">
        <button class="linkrow" data-a="thread" data-id="${th ? th.id : ''}"><span class="row">${ic('message-square')} Nachricht an ${esc(h.first)}</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="open" data-id="${o.id}"><span class="row">${ic('eye')} Angebot ansehen</span>${ic('chevron-right')}</button>
        ${o.bring.length ? `<div class="linkrow" style="display:block"><span class="row">${ic('list-checks')} <b>Mitbringen</b></span><div class="muted small" style="margin:6px 0 0 32px">${o.bring.map(esc).join(' · ')}</div></div>` : ''}
        ${active ? `<button class="linkrow" data-a="sheet" data-k="cancelBk" data-id="${b.id}" style="color:var(--bad)"><span class="row">${ic('x')} ${o.type === 'meet' ? 'Abmelden' : 'Buchung stornieren'}</span>${ic('chevron-right')}</button>` : ''}
        <p class="tiny muted" style="margin-top:12px">${o.price ? PAYTEXT : ''}</p><div class="sp40"></div></div>`;
  };

  /* ----- Nachrichten ----- */
  const threadName = (t, as) => t.hostId === 'team' ? 'Local Moments Team' : as === 'host' ? (S.me.name || 'Gast') : host(t.hostId).first;
  const unreadG = t => t.msgs.slice(t.seenG || 0).some(m => m.by !== 'me');
  const unreadH = t => t.msgs.slice(t.seenH || 0).some(m => m.by === 'me');
  const guestThreads = () => S.threads.slice().sort((a, b) => b.ts - a.ts);
  const hostThreads = () => S.threads.filter(t => t.hostId === S.hostAs && t.offerId).sort((a, b) => b.ts - a.ts);
  function threadList(list, as) {
    return list.map(t => {
      const o = t.offerId && offer(t.offerId), last = t.msgs[t.msgs.length - 1] || { text: '' };
      const un = as === 'host' ? unreadH(t) : unreadG(t);
      const x = t.occ && occByKey(t.occ);
      return `<button class="thread ${un ? 'unread' : ''}" data-a="thread" data-id="${t.id}">${o ? thumb(o) : `<div class="mini" style="background:var(--brand);color:#fff;border-radius:50%">${ic('mountain')}</div>`}
        <div class="grow"><div class="between"><span class="n">${esc(threadName(t, as))}</span><span class="tiny muted">${esc(last.w || '')}</span></div>
        <div class="tiny muted">${o ? esc(o.title) + (x ? ' · ' + fD(x.d) : '') : 'Gastgeber-Bewerbung'}</div><div class="x">${last.by === (as === 'host' ? 'host' : 'me') ? 'Du: ' : ''}${esc(last.text.replace(/\*\*/g, ''))}</div></div>${un ? '<span class="bub"></span>' : ''}</button>`;
    }).join('');
  }
  V.inbox = () => {
    const list = guestThreads();
    return `<div class="pagehead"><h1 class="h1">Nachrichten</h1></div>` + (list.length ? threadList(list, 'guest')
      : empty('message-square', 'Noch keine Nachrichten', 'Nach einer Buchung kannst du hier direkt mit der Gastgeberin oder dem Gastgeber schreiben.'));
  };
  V.thread = p => {
    const t = S.threads.find(x => x.id === p.id); if (!t) return topbar('') + empty('message-square', 'Unterhaltung nicht gefunden', '');
    const as = S.mode === 'host' ? 'host' : 'guest';
    if (as === 'host') t.seenH = t.msgs.length; else t.seenG = t.msgs.length;
    const o = t.offerId && offer(t.offerId), x = t.occ && occByKey(t.occ);
    const mine = as === 'host' ? 'host' : 'me';
    const msgs = t.msgs.map(m => m.by === 'sys' || m.by === 'team'
      ? `<div class="sysmsg">${m.by === 'team' ? '<b>Local Moments Team</b><br>' : ''}${esc(m.text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}<div class="tiny" style="margin-top:4px">${esc(m.w)}</div></div>`
      : `<div class="msg ${m.by === mine ? 'me' : 'them'}">${esc(m.text)}<div class="w">${esc(m.w)}</div></div>`).join('');
    const sub = o ? `${esc(o.title)}${x ? ' · ' + fD(x.d) + ' · ' + x.t + ' Uhr' : ''}` : '';
    const note = t.hostId === 'team' ? '' : as === 'guest'
      ? `<p class="tiny muted" style="text-align:center;padding:0 16px">Gastgeber antworten in ihrem Gastgeber-Bereich. In dieser Vorschau kannst du das unter Profil → Gastgeber-Modus selbst ausprobieren.</p>`
      : `<p class="tiny muted" style="text-align:center;padding:0 16px">Du antwortest als ${esc(host(S.hostAs).first)}. Der Gast sieht die Antwort sofort unter „Nachrichten“.</p>`;
    const composer = t.hostId === 'team' ? '' : `<form class="composer" data-f="send" data-id="${t.id}"><input name="text" placeholder="Nachricht schreiben …" autocomplete="off" aria-label="Nachricht"><button type="submit" aria-label="Senden">${ic('send')}</button></form>`;
    return { h: `<div class="topbar line"><button class="iconbtn" data-a="back" aria-label="Zurück">${ic('chevron-left')}</button><div class="t">${esc(threadName(t, as))}${sub ? `<div class="tiny muted" style="font-weight:400;overflow:hidden;text-overflow:ellipsis">${sub}</div>` : ''}</div><span class="spacer"></span></div><div class="chat">${note}${msgs}</div>`, after: composer, scrollEnd: true };
  };

  /* ----- Profil ----- */
  V.profile = () => {
    const m = S.me, hs = meHost().status;
    const hostPromo = hs === 'approved'
      ? `<button class="promo" data-a="mode" data-m="host" data-as="me"><div class="avatar c2">${initial(m.name)}</div><div class="grow"><b>Dein Gastgeber-Bereich</b><div class="muted small">Angebote, Termine und Gäste verwalten</div></div>${ic('chevron-right')}</button>`
      : hs === 'submitted' ? `<button class="promo" data-a="go" data-v="hostStatus"><img src="img/gastgeberin-kraeuter.jpg" alt=""><div class="grow"><b>Bewerbung in Prüfung</b><div class="muted small">Wir melden uns unter „Nachrichten“.</div></div>${ic('chevron-right')}</button>`
        : `<button class="promo" data-a="startBecome"><img src="img/gastgeberin-kraeuter.jpg" alt=""><div class="grow"><b>${hs === 'rejected' ? 'Bewerbung erneut einreichen' : 'Werde Gastgeber*in'}</b><div class="muted small">Teile dein Können – vom Töpferkurs bis zur Bergtour.</div></div>${ic('chevron-right')}</button>`;
    const ints = m.interests.map(i => (interest(i) || {}).label).filter(Boolean);
    return `<div class="pagehead"><h1 class="h1">Profil</h1></div>
      <button class="profilecard" data-a="go" data-v="editProfile"><div class="avatar lg c2">${initial(m.name)}</div><div class="grow"><b style="font-size:20px">${esc(m.name || 'Gast')}</b><div class="muted small">${esc(m.email || 'E-Mail hinzufügen')}</div><div class="u small" style="margin-top:4px">Profil bearbeiten</div></div></button>
      ${hostPromo}
      <div class="plist">
        <div class="ph2">Deine Vorlieben</div>
        <button class="linkrow" data-a="sheet" data-k="interests"><span class="row">${ic('sparkles')} Interessen</span><span class="r">${ints.length ? esc(ints.length > 2 ? ints.slice(0, 2).join(', ') + ' +' + (ints.length - 2) : ints.join(', ')) : 'Auswählen'} ${ic('chevron-right')}</span></button>
        <button class="linkrow" data-a="langSoon"><span class="row">${ic('message-square')} Sprache</span><span class="r">Deutsch ${ic('chevron-right')}</span></button>
        <button class="linkrow" data-a="sheet" data-k="home"><span class="row">${ic('map-pin')} Heimatort</span><span class="r">${esc(m.home)} ${ic('chevron-right')}</span></button>
        <div class="linkrow"><span class="row">${ic('mail')}<span>Newsletter mit neuen Erlebnissen<br><span class="tiny muted">Freiwillig, jederzeit abbestellbar. Getrennt von Buchungs-Infos.</span></span></span><button class="toggle ${m.news ? 'on' : ''}" data-a="toggleNews" aria-label="Newsletter"></button></div>
        <div class="ph2">Ausprobieren</div>
        <button class="linkrow" data-a="mode" data-m="host" data-as="stefanie"><span class="row">${ic('store')}<span>Gastgeber-Modus ansehen<br><span class="tiny muted">Beispiel: Stefanie, Weinabende in Füssen</span></span></span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="mode" data-m="admin"><span class="row">${ic('layout-dashboard')}<span>Plattform-Verwaltung<br><span class="tiny muted">Gastgeber und Angebote freigeben</span></span></span>${ic('chevron-right')}</button>
        <div class="ph2">Rechtliches</div>
        <button class="linkrow" data-a="go" data-v="legal" data-k="impressum"><span class="row">${ic('file-text')} Impressum</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="go" data-v="legal" data-k="datenschutz"><span class="row">${ic('lock')} Datenschutz</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="go" data-v="legal" data-k="agb"><span class="row">${ic('file-text')} Teilnahmebedingungen</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="go" data-v="about"><span class="row">${ic('info')} Über diese Vorschau</span>${ic('chevron-right')}</button>
        <button class="linkrow" data-a="sheet" data-k="reset"><span class="row">${ic('repeat')} Vorschau zurücksetzen</span>${ic('chevron-right')}</button>
        <div class="sp40"></div></div>`;
  };
  V.editProfile = () => {
    const e = S.pe || (S.pe = { name: S.me.name, email: S.me.email, phone: S.me.phone, err: {} });
    return `${topbar('Profil bearbeiten', '', true)}<div class="pad" style="padding-top:18px">
      ${field('Name', 'pe.name', e.name, { ac: 'name', err: e.err.name })}
      ${field('E-Mail', 'pe.email', e.email, { type: 'email', mode: 'email', ac: 'email', err: e.err.email })}
      ${field('Handynummer (optional)', 'pe.phone', e.phone, { type: 'tel', mode: 'tel', ac: 'tel' })}
      <p class="small muted">Diese Angaben werden beim Reservieren vorausgefüllt. In der Vorschau bleiben sie nur in diesem Browser.</p>
      <div class="sp24"></div><button class="btn block" data-a="saveProfile">Speichern</button></div>`;
  };
  V.legal = p => {
    const T = {
      impressum: ['Impressum', ['Local Moments', 'Name, Anschrift, Kontakt und ggf. Umsatzsteuer-ID werden vor dem Start ergänzt.']],
      datenschutz: ['Datenschutz', ['Kein Tracking ohne deine Einwilligung. Der Newsletter ist eine eigene, freiwillige Einwilligung.', 'Diese Vorschau speichert alle Eingaben nur im Speicher deines Browsers (localStorage). Nichts wird an einen Server gesendet.', 'Gastgeber sehen deine Kontaktdaten nur für Termine, die du bei ihnen gebucht hast.']],
      agb: ['Teilnahmebedingungen', ['Der Vertrag über ein Erlebnis kommt direkt zwischen dir und dem Veranstalter zustande.', PAYTEXT, 'Stornobedingungen legt der Veranstalter fest; sie stehen bei jedem Angebot.', 'Findet ein Termin mangels Mindestteilnehmerzahl nicht statt, entstehen dir keine Kosten.']],
    }[p.k] || ['', []];
    return `${topbar(T[0], '', true)}<div class="pad" style="padding-top:18px"><div class="info warn">${ic('circle-alert')}<div><b>Entwurf.</b> Muss vor dem Start rechtlich geprüft werden.</div></div><div class="sp16"></div><div class="prose">${T[1].map(t => `<p>${esc(t)}</p>`).join('')}</div></div>`;
  };
  V.about = () => `${topbar('Über diese Vorschau', '', true)}<div class="pad prose" style="padding-top:18px">
    <p><b>Das ist ein klickbarer Prototyp</b> der Plattform „Local Moments“: lokale Erlebnisse und kostenlose Treffen finden, reservieren und verwalten.</p>
    <p><b>Beispielinhalte:</b> Angebote, Gastgeber, Termine und Belegungen sind erfunden. Die Fotos sind Beispielfotos und im Angebot so gekennzeichnet.</p>
    <p><b>Keine Zahlung:</b> ${PAYTEXT}</p>
    <p><b>Kein Versand:</b> Es werden keine E-Mails oder SMS verschickt. Nachrichten bleiben in dieser Vorschau.</p>
    <p><b>Speicherung:</b> Alles bleibt im Speicher dieses Browsers${saveOk ? '' : ' – hier leider nicht verfügbar, daher gehen Eingaben beim Neuladen verloren'}. Über „Vorschau zurücksetzen“ fängst du neu an.</p>
    <p><b>Noch nicht enthalten:</b> echte Anmeldung mit Passwort, Foto-Upload, Kalender-Export, Push-Mitteilungen.</p></div>`;

  /* ----- Gastgeber werden ----- */
  V.become = () => {
    const b = S.bh, e = b.err || {}, steps = 4;
    let body = '';
    if (b.step === 1) body = `<h1 class="h2">Erzähl uns von dir</h1><p class="muted" style="margin:6px 0 20px">Das sehen Gäste später auf deinem Profil.</p>
      ${field('Dein Name', 'bh.name', b.name, { err: e.name })}
      ${field('Was bietest du an?', 'bh.role', b.role, { ph: 'z. B. Imkerin, Bergführer, Töpferin', err: e.role })}
      ${field('Ort', 'bh.place', b.place, { opts: Object.keys(C.places) })}
      ${field('Kurz über dich', 'bh.bio', b.bio, { area: true, ph: 'Was machst du, und was erwarten Gäste bei dir?', max: 600, err: e.bio })}`;
    if (b.step === 2) body = `<h1 class="h2">Wie bietest du an?</h1><p class="muted" style="margin:6px 0 16px">Davon hängt ab, welche Nachweise wir brauchen.</p>
      ${[['gewerblich', 'Gewerblich', 'Mit Gewerbeanmeldung'], ['freiberuflich', 'Freiberuflich', 'z. B. Kursleitung, Bergführung'], ['verein', 'Verein', 'Gemeinnützige Angebote'], ['privat', 'Privat', 'Nur kostenlose Treffen']].map(([v, l, s]) => `<button class="radio ${b.type === v ? 'on' : ''}" data-a="bhType" data-v="${v}"><span><b>${l}</b><br><span class="small muted">${s}</span></span><span class="o"></span></button>`).join('')}
      <div class="sp16"></div><div class="info">${ic('info')}<div>Für bezahlte Erlebnisse brauchen wir einen Gewerbe- oder Freiberufsnachweis. Private Treffen müssen kostenlos sein.</div></div>`;
    if (b.step === 3) {
      const docs = b.type === 'privat' ? [['id', 'Identitätsnachweis']] : [['id', 'Identitätsnachweis'], ['biz', b.type === 'verein' ? 'Vereinsregisterauszug' : b.type === 'freiberuflich' ? 'Nachweis der Freiberuflichkeit' : 'Gewerbeanmeldung']];
      body = `<h1 class="h2">Nachweise</h1><p class="muted" style="margin:6px 0 16px">Damit Gäste sicher sein können, prüfen wir jede Bewerbung.</p>
        ${docs.map(([k, l]) => `<div class="doc">${ic('file-text')}<div class="grow"><b>${l}</b><div class="small muted">${b.docs[k] ? esc(b.docs[k]) : 'Noch keine Datei'}</div></div>${b.docs[k] ? `<span class="pill ok">${ic('check')} Gewählt</span>` : ''}</div>
          <div class="row" style="padding:10px 0 4px"><label class="btn sm out" style="position:relative;overflow:hidden">${ic('upload')} Datei wählen<input type="file" data-doc="${k}" accept=".pdf,image/*" style="position:absolute;inset:0;opacity:0"></label><button class="btn sm ghost" data-a="bhDemoDoc" data-k="${k}">Beispieldatei</button></div>`).join('')}
        ${e.docs ? `<p class="small" style="color:var(--bad);margin-top:8px">${e.docs}</p>` : ''}
        <div class="sp16"></div><div class="info">${ic('lock')}<div>In dieser Vorschau wird nur der Dateiname gemerkt – es wird nichts hochgeladen.</div></div>`;
    }
    if (b.step === 4) body = `<h1 class="h2">Prüfen & absenden</h1><div class="sp16"></div>
      <div class="box"><div class="row">${avatar({ first: b.name, id: 'me' })}<div><b>${esc(b.name)}</b><div class="muted small">${esc(b.role)} · ${esc(b.place)}</div></div></div><p class="small" style="margin-top:12px">${esc(b.bio)}</p>
      <p class="small muted" style="margin-top:8px">${{ gewerblich: 'Gewerblich', freiberuflich: 'Freiberuflich', verein: 'Verein', privat: 'Privat' }[b.type]} · ${Object.values(b.docs).filter(Boolean).length} Nachweis(e)</p></div>
      <div class="sp16"></div>
      <label class="check ${e.rules ? 'err' : ''}"><input type="checkbox" data-bind="bh.rules" ${b.rules ? 'checked' : ''}><span>Ich akzeptiere die Gastgeber-Richtlinien (Entwurf).</span></label>
      <label class="check ${e.rules ? 'err' : ''}"><input type="checkbox" data-bind="bh.true" ${b.true ? 'checked' : ''}><span>Meine Angaben sind korrekt, und ich darf die Angebote rechtlich durchführen.</span></label>
      <div class="info" style="margin-top:10px">${ic('clock')}<div>Wir prüfen Bewerbungen normalerweise innerhalb von 3 Werktagen.</div></div>`;
    return `${topbar(`Schritt ${b.step} von ${steps}`, `<button class="iconbtn" data-a="closeBecome" aria-label="Schließen">${ic('x')}</button>`)}
      <div class="progress" style="padding-top:0">${Array.from({ length: steps }, (_, i) => `<i class="${i < b.step ? 'on' : ''}"></i>`).join('')}</div>
      <div class="pad" style="padding-top:22px">${body}<div class="sp24"></div></div>
      <div class="footbar">${b.step > 1 ? `<button class="u" data-a="bhStep" data-d="-1">Zurück</button>` : ''}<span class="grow"></span><button class="btn" data-a="bhStep" data-d="1">${b.step === steps ? 'Bewerbung absenden' : 'Weiter'}</button></div>`;
  };
  V.hostStatus = () => {
    const hs = meHost().status;
    const step = (done, cur, t, s) => `<div class="fact"><div class="avatar sm" style="background:${done ? 'var(--ok)' : cur ? 'var(--warn)' : '#cfcfcf'}">${ic(done ? 'check' : cur ? 'hourglass' : 'circle-check')}</div><div><b>${t}</b><span>${s}</span></div></div>`;
    return `${topbar('Deine Bewerbung', '', true)}<div class="pad" style="padding-top:18px"><div class="facts">
      ${step(true, false, 'Eingereicht', 'Danke! Deine Angaben sind da.')}
      ${step(hs === 'approved', hs === 'submitted', 'Prüfung durch das Team', hs === 'rejected' ? 'Leider abgelehnt – Details unter „Nachrichten“.' : 'Wir schauen uns Angaben und Nachweise an.')}
      ${step(false, hs === 'approved', 'Erstes Angebot anlegen', 'Nach der Freigabe kannst du Angebote erstellen.')}</div>
      <div class="sp24"></div><div class="info brand">${ic('info')}<div><b>Tipp für die Vorschau:</b> Du kannst deine Bewerbung selbst prüfen – unter Profil → Plattform-Verwaltung.</div></div>
      <div class="sp16"></div><button class="btn block out" data-a="mode" data-m="admin" data-tab="ahosts">Zur Plattform-Verwaltung</button></div>`;
  };

  /* ----- Gastgeber-Modus ----- */
  const myOffersH = () => allOffers().filter(o => o.host === S.hostAs);
  const myOccs = all => myOffersH().filter(o => oStatus(o) === 'published').flatMap(o => occs(o, all)).sort((a, b) => a.d - b.d || a.t.localeCompare(b.t));
  V.today = () => {
    const h = host(S.hostAs), os = myOccs(), offers = myOffersH();
    const bks = S.bookings.filter(b => { const x = occByKey(b.occ); return x && x.o.host === S.hostAs; }).sort((a, b) => b.at - a.at);
    const tasks = os.filter(x => !x.cancelled && !x.sure && days(x.d) <= 3);
    const pend = offers.filter(o => oStatus(o) === 'pending');
    let html = modebar() + `<div class="pagehead"><h1 class="h1">Hallo ${esc(h.first)}</h1><p class="muted">${fDL(today())}</p></div>
      <div class="pad"><div class="stats"><div class="stat"><b>${os.filter(x => !x.cancelled && days(x.d) <= 30).length}</b><span>Termine in 30 Tagen</span></div><div class="stat"><b>${os.filter(x => days(x.d) <= 30).reduce((s, x) => s + (x.cancelled ? 0 : x.taken), 0)}</b><span>Gäste angemeldet</span></div></div>`;
    if (!offers.length) html += `<div class="sp24"></div>` + empty('store', 'Noch keine Angebote', 'Lege dein erstes Erlebnis an. Das Team prüft es, bevor es online geht.', `<button class="btn" data-a="startWiz">Angebot erstellen</button>`);
    if (tasks.length || pend.length) {
      html += `<h2 class="sec-t" style="margin-top:28px">Zu erledigen</h2>`;
      html += tasks.map(x => `<button class="info warn" style="width:100%;text-align:left;margin-bottom:8px" data-a="hocc" data-key="${esc(x.key)}">${ic('hourglass')}<div><b>${esc(x.o.title)}, ${rel(x.d)}</b><br>Mindestzahl (${x.o.min}) noch nicht erreicht. Bestätigen oder absagen?</div></button>`).join('');
      html += pend.map(o => `<button class="info" style="width:100%;text-align:left;margin-bottom:8px" data-a="hoffer" data-id="${o.id}">${ic('eye')}<div><b>${esc(o.title)}</b><br>Wird vom Team geprüft.</div></button>`).join('');
    }
    if (offers.length) {
      html += `<h2 class="sec-t" style="margin-top:28px">Neue Reservierungen</h2>`;
      html += bks.length ? bks.slice(0, 5).map(b => { const x = occByKey(b.occ); return `<button class="person" style="width:100%;text-align:left" data-a="hocc" data-key="${esc(b.occ)}"><div class="avatar sm c2">${initial(b.name)}</div><div class="grow"><b>${esc(b.name)}</b> · ${plural(b.persons, 'Person', 'Personen')}<div class="small muted">${esc(x.o.title)} · ${fD(x.d)}</div></div>${b.status === 'active' ? '<span class="pill ok">Neu</span>' : '<span class="pill bad">Storniert</span>'}</button>`; }).join('')
        : `<p class="muted small">Noch keine neuen Reservierungen. Tipp: Reserviere in der Gästeansicht einen Platz${S.hostAs === 'stefanie' ? ' beim Weinabend' : ''} – er erscheint sofort hier.</p>`;
      html += `<h2 class="sec-t" style="margin-top:28px">Nächste Termine</h2>${os.slice(0, 4).map(x => occRow(x)).join('') || '<p class="muted small">Keine Termine geplant.</p>'}`;
    }
    return html + '<div class="sp40"></div></div>';
  };
  V.hcal = () => {
    const os = myOccs();
    let html = modebar() + `<div class="pagehead"><h1 class="h1">Kalender</h1></div><div class="pad">`;
    if (!os.length) return html + empty('calendar-days', 'Keine Termine', 'Termine legst du bei deinen Angeboten an.') + '</div>';
    let last = '';
    os.forEach(x => { const k = iso(x.d); if (k !== last) { html += `<div class="dayhead">${fDL(x.d)}</div>`; last = k; } html += occRow(x); });
    return html + '<div class="sp40"></div></div>';
  };
  V.hocc = p => {
    const x = occByKey(p.key); if (!x) return topbar('') + empty('circle-alert', 'Termin nicht gefunden', '');
    const o = x.o, future = x.d >= today();
    const all = S.bookings.filter(b => b.occ === x.key);
    return `${topbar('Termin', '', true)}<div class="pad" style="padding-top:18px">
      <h1 class="h2">${esc(o.title)}</h1><p class="muted">${fDL(x.d)} · ${x.t}–${x.te} Uhr</p>
      <div class="sp16"></div><div class="stats"><div class="stat"><b>${x.taken}/${o.max}</b><span>Plätze belegt</span></div><div class="stat"><b>${o.min}</b><span>Mindestzahl</span></div></div>
      <div class="bar" style="margin-top:14px"><i style="width:${Math.min(100, x.taken / o.max * 100)}%"></i><span class="mk" style="left:${o.min / o.max * 100}%"></span></div>
      <div class="sp16"></div>
      ${x.cancelled ? `<div class="info bad">${ic('x')}<div><b>Abgesagt.</b> Grund: ${esc(x.reason)}</div></div>`
        : x.sure ? `<div class="info ok">${ic('circle-check')}<div><b>Findet statt.</b> ${x.hostConfirmed && x.taken < o.min ? 'Du hast den Termin bestätigt.' : 'Die Mindestzahl ist erreicht.'}</div></div>`
          : `<div class="info warn">${ic('hourglass')}<div>Noch ${o.min - x.taken} bis zur Mindestzahl. Du kannst den Termin trotzdem bestätigen oder spätestens 24 Stunden vorher absagen.</div></div>`}
      <h2 class="sec-t" style="margin-top:26px">Teilnehmende</h2>
      ${all.map(b => `<div class="person"><div class="avatar sm c2">${initial(b.name)}</div><div class="grow"><b>${esc(b.name)}</b> · ${plural(b.persons, 'Person', 'Personen')}<div class="small muted">${esc(b.email)}${b.phone ? ' · ' + esc(b.phone) : ''} · ${b.code}</div>${b.msg ? `<div class="small" style="margin-top:4px">„${esc(b.msg)}“</div>` : ''}</div>${b.status === 'active' ? '' : '<span class="pill bad">Storniert</span>'}</div>`).join('')}
      ${x.base ? `<div class="person"><div class="avatar sm" style="background:#bdbdbd">${ic('users')}</div><div class="grow"><b>${plural(x.base, 'weiterer Gast', 'weitere Gäste')}</b><div class="small muted">Beispieldaten dieser Vorschau</div></div></div>` : ''}
      ${!all.length && !x.base ? '<p class="muted small">Noch keine Anmeldungen.</p>' : ''}
      ${future && !x.cancelled ? `<div class="sp24"></div>
        ${!x.sure ? `<button class="btn block" data-a="confirmOcc" data-key="${esc(x.key)}">Termin bestätigen – findet statt</button><div class="sp8"></div>` : ''}
        ${all.some(b => b.status === 'active') ? `<button class="btn block ghost" data-a="thread" data-id="${(S.threads.find(t => t.occ === x.key && all.some(b => b.id === t.bookingId && b.status === 'active')) || {}).id || ''}">${ic('message-square')} Nachricht an Gast</button><div class="sp8"></div>` : ''}
        <button class="btn block danger" data-a="sheet" data-k="cancelOcc" data-key="${esc(x.key)}">Termin absagen</button>` : ''}
      <div class="sp40"></div></div>`;
  };
  V.hoffers = () => {
    const list = myOffersH();
    return modebar() + `<div class="pagehead between"><h1 class="h1">Angebote</h1><button class="btn sm" data-a="startWiz">${ic('plus')} Neu</button></div><div class="pad">` +
      (list.length ? list.map(o => { const n = nextOcc(o); return `<button class="trip" data-a="hoffer" data-id="${o.id}">${thumb(o)}<div class="grow"><div class="t">${esc(o.title)}</div><div class="muted small">${o.price ? eur(o.price) : 'Kostenlos'} · ${esc(o.place)}</div><div class="small muted">${n ? 'Nächster Termin: ' + fD(n.d) : 'Kein freier Termin'}</div><div style="margin-top:6px">${statusPill(oStatus(o))}</div></div>${ic('chevron-right')}</button>`; }).join('')
        : empty('store', 'Noch keine Angebote', 'Erstelle dein erstes Erlebnis oder Treffen.', `<button class="btn" data-a="startWiz">Angebot erstellen</button>`)) + '<div class="sp40"></div></div>';
  };
  V.hoffer = p => {
    const o = offer(p.id); if (!o) return topbar('') + empty('circle-alert', 'Nicht gefunden', '');
    const st = oStatus(o), os = occs(o), note = S.offerNote[o.id];
    return `${topbar('Angebot', '', true)}<div class="pad" style="padding-top:16px">
      <div class="mini-offer">${thumb(o)}<div class="grow"><b>${esc(o.title)}</b><div class="muted small">${o.price ? eur(o.price) + ' pro Person' : 'Kostenlos'} · ${esc(o.place)}</div><div style="margin-top:6px">${statusPill(st)}</div></div></div>
      <div class="sp16"></div>
      ${st === 'pending' ? `<div class="info warn">${ic('eye')}<div>Das Team prüft dein Angebot. Danach ist es für Gäste sichtbar.${S.hostAs === 'me' || o.id.startsWith('my-') ? ' <b>Tipp:</b> In der Plattform-Verwaltung kannst du es selbst freigeben.' : ''}</div></div>` : ''}
      ${st === 'rejected' ? `<div class="info bad">${ic('circle-alert')}<div><b>Abgelehnt:</b> ${esc(note || '')}</div></div>` : ''}
      ${st === 'suspended' ? `<div class="info bad">${ic('circle-alert')}<div><b>Vom Team gesperrt:</b> ${esc(note || '')}</div></div>` : ''}
      <button class="linkrow" data-a="open" data-id="${o.id}"><span class="row">${ic('eye')} So sehen Gäste dein Angebot</span>${ic('chevron-right')}</button>
      <button class="linkrow" data-a="go" data-v="promo" data-id="${o.id}"><span class="row">${ic('megaphone')} Werbematerial & Link teilen</span>${ic('chevron-right')}</button>
      ${st === 'published' ? `<button class="linkrow" data-a="pauseOffer" data-id="${o.id}"><span class="row">${ic('lock')} Pausieren (für Gäste ausblenden)</span>${ic('chevron-right')}</button>` : ''}
      ${st === 'paused' ? `<button class="linkrow" data-a="pauseOffer" data-id="${o.id}"><span class="row">${ic('door-open')} Wieder online stellen</span>${ic('chevron-right')}</button>` : ''}
      <div class="between" style="margin-top:26px"><h2 class="sec-t" style="margin:0">Termine</h2><button class="btn sm out" data-a="sheet" data-k="addDate" data-id="${o.id}">${ic('plus')} Termin</button></div>
      ${os.length ? os.map(x => occRow(x)).join('') : '<p class="muted small" style="margin-top:10px">Keine kommenden Termine.</p>'}
      <div class="sp40"></div></div>`;
  };
  V.promo = p => {
    const o = offer(p.id) || myOffersH()[0]; if (!o) return topbar('Werbematerial') + empty('megaphone', 'Kein Angebot', 'Lege zuerst ein Angebot an.');
    const n = nextOcc(o);
    return `${topbar('Werbematerial', '', true)}<div class="pad" style="padding-top:16px">
      <p class="muted" style="margin-bottom:14px">So sieht die Vorschau aus, wenn du den Link in WhatsApp, Instagram oder per E-Mail teilst.</p>
      <div class="sharecard">${o.imgs && o.imgs[0] ? `<img src="${o.imgs[0]}" alt="">` : ''}<div class="c"><div class="tiny" style="font-weight:700;letter-spacing:1px;text-transform:uppercase">Local Moments</div><h3>${esc(o.title)}</h3><div class="small">${esc(o.place)}${n ? ' · ' + fD(n.d) : ''} · ${o.price ? eur(o.price) : 'Kostenlos'}</div></div></div>
      <div class="sp16"></div><button class="btn block" data-a="copyLink" data-id="${o.id}">${ic('copy')} Link kopieren</button>
      <p class="tiny muted" style="margin-top:10px">Bild-Download ist in dieser Vorschau nicht verfügbar.</p></div>`;
  };
  V.hmsgs = () => {
    const list = hostThreads();
    return modebar() + `<div class="pagehead"><h1 class="h1">Nachrichten</h1></div>` + (list.length ? threadList(list, 'host')
      : empty('message-square', 'Keine Nachrichten', 'Wenn Gäste reservieren oder dir schreiben, siehst du es hier.'));
  };
  V.hmenu = () => {
    const h = host(S.hostAs);
    return modebar() + `<div class="pagehead"><h1 class="h1">Menü</h1></div>
      <button class="profilecard" data-a="go" data-v="hostp" data-id="${h.id}">${avatar(h, 'lg')}<div class="grow"><b style="font-size:19px">${esc(h.name)}</b><div class="muted small">${esc(h.role)}</div><div class="u small" style="margin-top:4px">Öffentliches Profil ansehen</div></div></button>
      <div class="plist"><div class="sp16"></div>
        <button class="linkrow" data-a="go" data-v="promo"><span class="row">${ic('megaphone')} Werbematerial</span>${ic('chevron-right')}</button>
        <div class="linkrow" style="display:block"><span class="row">${ic('wallet')} <b>Zahlungen</b></span><p class="small muted" style="margin:6px 0 0 32px">Gäste bezahlen direkt bei dir. Über die Plattform wird keine Zahlung abgewickelt, es gibt keine Provision.</p></div>
        <button class="linkrow" data-a="go" data-v="legal" data-k="agb"><span class="row">${ic('file-text')} Richtlinien & Bedingungen</span>${ic('chevron-right')}</button>
        ${S.hostAs !== 'me' && meHost().status === 'approved' ? `<button class="linkrow" data-a="mode" data-m="host" data-as="me"><span class="row">${ic('repeat')} Zu deinem eigenen Gastgeber-Bereich</span>${ic('chevron-right')}</button>` : ''}
        <button class="linkrow" data-a="mode" data-m="guest"><span class="row">${ic('log-out')} Zur Gästeansicht</span>${ic('chevron-right')}</button></div>`;
  };

  /* ----- Angebot erstellen ----- */
  const WIZ = 6;
  V.wiz = () => {
    const w = S.wiz, e = w.err || {}, meet = w.type === 'meet';
    let b = '';
    if (w.step === 1) b = `<h1 class="h2">Was bietest du an?</h1><div class="sp16"></div>
      ${[['exp', 'Erlebnis mit Preis', 'Kurs, Führung, Verkostung …'], ['meet', 'Kostenloses Treffen', 'Spaziergang, Stammtisch, Spieleabend …']].map(([v, l, s]) => `<button class="radio ${w.type === v ? 'on' : ''}" data-a="wizSet" data-k="type" data-v="${v}"><span><b>${l}</b><br><span class="small muted">${s}</span></span><span class="o"></span></button>`).join('')}
      <div class="sp24"></div>${field('Titel', 'wiz.title', w.title, { ph: 'z. B. Kräuterwanderung am Alpsee', err: e.title, max: 70 })}
      <div class="field"><span>Kategorie</span><div class="chips">${C.interests.map(i => `<button class="chip ${w.tag === i.id ? 'on' : ''}" data-a="wizSet" data-k="tag" data-v="${i.id}">${ic(i.icon)}${i.label}</button>`).join('')}</div></div>`;
    if (w.step === 2) b = `<h1 class="h2">Beschreibung</h1><div class="sp16"></div>
      ${field('Kurz in einem Satz', 'wiz.sub', w.sub, { ph: 'Was erleben Gäste?', err: e.sub, max: 140 })}
      ${field('Ausführlich', 'wiz.desc', w.desc, { area: true, ph: 'Ablauf, Besonderheiten, für wen geeignet …', err: e.desc })}
      ${field('Mitbringen (optional)', 'wiz.bring', w.bring, { ph: 'z. B. Wanderschuhe, Regenjacke' })}`;
    if (w.step === 3) b = `<h1 class="h2">Wo trefft ihr euch?</h1><div class="sp16"></div>
      ${field('Ort', 'wiz.place', w.place, { opts: Object.keys(C.places) })}
      ${field('Treffpunkt', 'wiz.mp', w.mp, { ph: 'z. B. Parkplatz am Seeufer', err: e.mp })}
      ${field('Adresse', 'wiz.addr', w.addr, { ph: 'Straße, PLZ Ort', err: e.addr })}
      ${field('Drinnen oder draußen?', 'wiz.setting', w.setting, { opts: ['Draußen', 'Drinnen'] })}`;
    if (w.step === 4) b = `<h1 class="h2">${meet ? 'Gruppe' : 'Preis & Gruppe'}</h1><div class="sp16"></div>
      ${meet ? `<div class="info" style="margin-bottom:16px">${ic('hand-heart')}<div>Treffen sind immer kostenlos und nicht kommerziell.</div></div>` : field('Preis pro Person (€)', 'wiz.price', w.price, { type: 'number', mode: 'decimal', err: e.price, min: 1 })}
      <div class="two">${field('Mindestens', 'wiz.min', w.min, { type: 'number', mode: 'numeric', min: 1 })}${field('Höchstens', 'wiz.max', w.max, { type: 'number', mode: 'numeric', err: e.max, min: 1 })}</div>
      ${field('Dauer', 'wiz.dur', w.dur, { opts: [[60, '1 Stunde'], [90, '1,5 Stunden'], [120, '2 Stunden'], [150, '2,5 Stunden'], [180, '3 Stunden'], [240, '4 Stunden'], [300, '5 Stunden']] })}
      ${meet ? '' : field('Zahlung vor Ort', 'wiz.pay', w.pay, { opts: ['Bar vor Ort', 'Bar oder EC-Karte vor Ort', 'Bar oder per Überweisung'] })}
      ${field('Kostenlos stornieren bis', 'wiz.cancel', w.cancel, { opts: [['24', '24 Stunden vorher'], ['48', '48 Stunden vorher'], ['72', '72 Stunden vorher']] })}
      ${meet ? '' : `<div class="info brand">${ic('wallet')}<div>${PAYTEXT}</div></div>`}`;
    if (w.step === 5) b = `<h1 class="h2">Fotos & erster Termin</h1><p class="muted small" style="margin:6px 0 14px">In der fertigen App lädst du eigene Fotos hoch. In dieser Vorschau wählst du ein Beispielfoto.</p>
      <div class="photopick">${['img/wanderin-portrait.jpg', 'img/kraeuterwanderung.jpg', 'img/gruppe-draussen.jpg', 'img/anstossen-abendsonne.jpg', 'img/keramik.jpg', 'img/berghuette.jpg'].map(s => `<button class="${w.img === s ? 'on' : ''}" data-a="wizSet" data-k="img" data-v="${s}"><img src="${s}" alt=""></button>`).join('')}</div>
      <button class="chip ${w.img === '' ? 'on' : ''}" style="margin-top:10px" data-a="wizSet" data-k="img" data-v="">Ohne Foto (Farbfläche)</button>
      <div class="sp24"></div>
      ${field('Datum', 'wiz.date', w.date, { type: 'date', err: e.date, min: iso(addD(today(), 1)) })}
      <div class="two">${field('Beginn', 'wiz.t', w.t, { type: 'time' })}${field('Ende', 'wiz.te', w.te, { type: 'time' })}</div>
      ${field('Wiederholen', 'wiz.rep', w.rep, { opts: [['1', 'Nur einmal'], ['4', 'Wöchentlich, 4 Termine'], ['8', 'Wöchentlich, 8 Termine']] })}`;
    if (w.step === 6) {
      const prev = wizOffer();
      b = `<h1 class="h2">Prüfen & einreichen</h1><p class="muted small" style="margin:6px 0 16px">So erscheint dein Angebot in der Suche:</p>
        <div style="max-width:260px">${card(prev).replace('data-a="open"', '').replace(/data-a="fav"/, '')}</div><div class="sp16"></div>
        <label class="check ${e.ok ? 'err' : ''}"><input type="checkbox" data-bind="wiz.rights" ${w.rights ? 'checked' : ''}><span>Ich habe die Rechte an den Fotos und Texten.</span></label>
        <label class="check ${e.ok ? 'err' : ''}"><input type="checkbox" data-bind="wiz.rules" ${w.rules ? 'checked' : ''}><span>Das Angebot entspricht den Richtlinien (Entwurf).</span></label>
        <div class="info" style="margin-top:8px">${ic('shield-check')}<div>Jedes neue Angebot wird vom Team geprüft, bevor es online geht.${hostOk(host(S.hostAs)) ? '' : ' Dein Gastgeber-Profil muss vorher freigegeben sein.'}</div></div>`;
    }
    return `${topbar(`Schritt ${w.step} von ${WIZ}`, `<button class="iconbtn" data-a="back" aria-label="Schließen">${ic('x')}</button>`)}
      <div class="progress" style="padding-top:0">${Array.from({ length: WIZ }, (_, i) => `<i class="${i < w.step ? 'on' : ''}"></i>`).join('')}</div>
      <div class="pad" style="padding-top:22px">${b}<div class="sp24"></div></div>
      <div class="footbar">${w.step > 1 ? `<button class="u" data-a="wizStep" data-d="-1">Zurück</button>` : ''}<span class="grow"></span><button class="btn" data-a="wizStep" data-d="1">${w.step === WIZ ? 'Zur Prüfung einreichen' : 'Weiter'}</button></div>`;
  };
  function wizOffer() {
    const w = S.wiz, meet = w.type === 'meet', d = parse(w.date || iso(addD(today(), 7)));
    const rep = Number(w.rep) || 1;
    return {
      id: w.id || 'preview', type: w.type, host: S.hostAs, title: w.title || 'Dein Titel', tags: [w.tag || 'gemeinschaft'], place: w.place, price: meet ? 0 : Math.round(Number(String(w.price).replace(',', '.')) * 100) || 0,
      dur: Number(w.dur), min: Number(w.min) || 1, max: Number(w.max) || 10, sub: w.sub, desc: String(w.desc || '').split(/\n+/).filter(Boolean),
      inc: [], bring: String(w.bring || '').split(',').map(s => s.trim()).filter(Boolean), own: meet ? 'Eventuelle Verzehrkosten zahlt jede*r selbst' : '',
      mp: w.mp, addr: w.addr || w.place, setting: w.setting, age: 'für alle', pay: w.pay, cancel: `Kostenlos stornieren bis ${w.cancel} Stunden vor Beginn.`,
      imgs: w.img ? [w.img] : [], cover: { icon: (interest(w.tag) || { icon: 'sparkles' }).icon, bg: '#2d4b3f', fg: '#f1e4c8', label: w.title || '' },
      dates: Array.from({ length: rep }, (_, i) => ({ abs: iso(addD(d, 7 * i)), t: w.t, te: w.te, taken: 0 })),
    };
  }

  /* ----- Plattform-Verwaltung ----- */
  const hostsAll = () => C.hosts.map(h => host(h.id)).concat(S.me.host ? [meHost()] : []);
  V.aover = () => {
    const hq = hostsAll().filter(h => h.status === 'submitted').length, oq = allOffers().filter(o => oStatus(o) === 'pending').length, rq = S.reports.filter(r => r.st === 'open').length;
    return modebar() + `<div class="pagehead"><h1 class="h1">Übersicht</h1><p class="muted">Was wartet auf eine Entscheidung?</p></div><div class="pad">
      <button class="linkrow" data-a="tabTo" data-t="ahosts"><span class="row">${ic('badge-check')} Gastgeber-Bewerbungen</span><span class="r">${hq ? `<span class="pill warn">${hq} offen</span>` : 'keine offen'} ${ic('chevron-right')}</span></button>
      <button class="linkrow" data-a="tabTo" data-t="aoffers"><span class="row">${ic('store')} Angebote in Prüfung</span><span class="r">${oq ? `<span class="pill warn">${oq} offen</span>` : 'keine offen'} ${ic('chevron-right')}</span></button>
      <button class="linkrow" data-a="tabTo" data-t="areports"><span class="row">${ic('flag')} Meldungen</span><span class="r">${rq ? `<span class="pill bad">${rq} offen</span>` : 'keine offen'} ${ic('chevron-right')}</span></button>
      <div class="sp24"></div><div class="stats"><div class="stat"><b>${visibleOffers().length}</b><span>Angebote online</span></div><div class="stat"><b>${S.bookings.filter(b => b.status === 'active').length}</b><span>Buchungen in dieser Vorschau</span></div></div>
      <div class="sp24"></div><div class="info">${ic('info')}<div>Jede Gastgeber-Bewerbung und jedes neue Angebot wird geprüft, bevor Gäste es sehen. Ausgelegt für wenige Minuten am Tag.</div></div></div>`;
  };
  V.ahosts = () => {
    const list = hostsAll().filter(h => h.status !== 'community'), q = list.filter(h => h.status === 'submitted'), rest = list.filter(h => h.status !== 'submitted');
    const row = h => `<button class="trip" data-a="go" data-v="ahost" data-id="${h.id}">${avatar(h)}<div class="grow"><div class="t">${esc(h.name)}${h.id === 'me' ? ' (du)' : ''}</div><div class="muted small">${esc(h.role)} · ${esc(h.place)}</div></div>${{ submitted: '<span class="pill warn">Prüfen</span>', approved: '<span class="pill ok">Freigegeben</span>', rejected: '<span class="pill bad">Abgelehnt</span>' }[h.status] || ''}</button>`;
    return modebar() + `<div class="pagehead"><h1 class="h1">Gastgeber</h1></div><div class="pad">
      <div class="dayhead">Warten auf Prüfung</div>${q.map(row).join('') || '<p class="muted small" style="padding:10px 0">Keine offenen Bewerbungen.</p>'}
      <div class="dayhead">Alle</div>${rest.map(row).join('')}<div class="sp40"></div></div>`;
  };
  V.ahost = p => {
    const h = host(p.id);
    const docs = h.id === 'me' ? Object.entries(h.docs || {}).filter(([, v]) => v).map(([k, v]) => ({ t: k === 'id' ? 'Identitätsnachweis' : 'Gewerbe-/Tätigkeitsnachweis', f: v })) : (h.docs || []);
    return `${topbar('Bewerbung', '', true)}<div class="pad" style="padding-top:18px">
      <div class="row">${avatar(h, 'lg')}<div><h1 class="h2">${esc(h.name)}</h1><p class="muted">${esc(h.role)} · ${esc(h.place)}</p></div></div>
      <div class="hr"></div><h2 class="sec-t">Über</h2><p>${esc(h.bio)}</p>
      <p class="small muted" style="margin-top:8px">Art: ${esc(h.type || 'gewerblich')} · Sprachen: ${esc(h.langs)}</p>
      <div class="hr"></div><h2 class="sec-t">Nachweise</h2>
      ${docs.length ? docs.map(d => `<div class="doc">${ic('file-text')}<div class="grow"><b>${esc(d.t)}</b><div class="small muted">${esc(d.f)}</div></div></div>`).join('') : '<p class="muted small">Für bereits freigegebene Beispiel-Gastgeber liegen keine Dateien in der Vorschau.</p>'}
      <p class="tiny muted" style="margin-top:8px">Dateien öffnen ist in der Vorschau nicht möglich.</p>
      ${h.status === 'submitted' ? `<div class="sp24"></div><button class="btn block" data-a="approveHost" data-id="${h.id}">${ic('badge-check')} Freigeben</button><div class="sp8"></div><button class="btn block danger" data-a="sheet" data-k="reject" data-what="host" data-id="${h.id}">Ablehnen</button>` : ''}
      <div class="sp40"></div></div>`;
  };
  V.aoffers = () => {
    const all = allOffers(), q = all.filter(o => oStatus(o) === 'pending'), rest = all.filter(o => oStatus(o) !== 'pending');
    const row = o => `<button class="trip" data-a="go" data-v="aoffer" data-id="${o.id}">${thumb(o)}<div class="grow"><div class="t">${esc(o.title)}</div><div class="muted small">${esc(host(o.host).name)} · ${o.price ? eur(o.price) : 'Kostenlos'}</div><div style="margin-top:6px">${statusPill(oStatus(o))}</div></div>${ic('chevron-right')}</button>`;
    return modebar() + `<div class="pagehead"><h1 class="h1">Angebote</h1></div><div class="pad"><div class="dayhead">Warten auf Prüfung</div>${q.map(row).join('') || '<p class="muted small" style="padding:10px 0">Nichts offen.</p>'}<div class="dayhead">Alle</div>${rest.map(row).join('')}<div class="sp40"></div></div>`;
  };
  V.aoffer = p => {
    const o = offer(p.id), h = host(o.host), st = oStatus(o), ok = hostOk(h);
    const checks = [[o.imgs.length > 0, 'Foto vorhanden'], [!!o.mp && !!o.addr, 'Treffpunkt und Adresse angegeben'], [o.type === 'meet' || o.price > 0, o.type === 'meet' ? 'Kostenloses Treffen' : 'Preis angegeben'], [o.min <= o.max, 'Gruppengröße plausibel'], [ok, ok ? 'Gastgeber*in freigegeben' : 'Gastgeber*in noch nicht freigegeben']];
    return `${topbar('Angebot prüfen', '', true)}<div class="pad" style="padding-top:16px">
      <div class="mini-offer">${thumb(o)}<div class="grow"><b>${esc(o.title)}</b><div class="muted small">${esc(h.name)} · ${esc(o.place)}</div><div style="margin-top:6px">${statusPill(st)}</div></div></div>
      <div class="sp16"></div><p>${esc(o.sub)}</p>
      <div class="hr"></div><h2 class="sec-t">Checkliste</h2>
      ${checks.map(([c, t]) => `<div class="row" style="padding:6px 0;color:${c ? 'inherit' : 'var(--bad)'}">${ic(c ? 'circle-check' : 'circle-alert')} ${t}</div>`).join('')}
      <div class="sp16"></div><button class="linkrow" data-a="open" data-id="${o.id}"><span class="row">${ic('eye')} Vorschau wie für Gäste</span>${ic('chevron-right')}</button>
      <div class="sp16"></div>
      ${st === 'pending' ? (ok ? `<button class="btn block" data-a="publish" data-id="${o.id}">Veröffentlichen</button>` : `<button class="btn block" disabled>Veröffentlichen</button><p class="small" style="color:var(--bad);margin-top:8px">Erst die Gastgeber-Bewerbung freigeben.</p>`) + `<div class="sp8"></div><button class="btn block danger" data-a="sheet" data-k="reject" data-what="offer" data-id="${o.id}">Ablehnen</button>` : ''}
      ${st === 'published' ? `<button class="btn block danger" data-a="sheet" data-k="reject" data-what="suspend" data-id="${o.id}">Offline nehmen</button>` : ''}
      ${st === 'suspended' ? `<button class="btn block out" data-a="publish" data-id="${o.id}">Wieder freigeben</button>` : ''}
      <div class="sp40"></div></div>`;
  };
  V.areports = () => {
    const list = S.reports.slice().reverse();
    return modebar() + `<div class="pagehead"><h1 class="h1">Meldungen</h1></div><div class="pad">` + (list.length ? list.map(r => {
      const o = offer(r.offerId);
      return `<div class="occ"><div class="between"><b>${esc(o ? o.title : '–')}</b>${r.st === 'open' ? '<span class="pill bad">Offen</span>' : '<span class="pill">Erledigt</span>'}</div><div class="small muted">${esc(r.reason)} · ${esc(r.w)}</div>${r.text ? `<p class="small" style="margin-top:6px">„${esc(r.text)}“</p>` : ''}
        ${r.st === 'open' ? `<div class="row" style="margin-top:10px"><button class="btn sm out" data-a="go" data-v="aoffer" data-id="${r.offerId}">Angebot prüfen</button><button class="btn sm ghost" data-a="resolveReport" data-id="${r.id}">Erledigt</button></div>` : ''}</div>`;
    }).join('') : empty('flag', 'Keine Meldungen', 'Gäste können Angebote über „Angebot melden“ in der Detailansicht melden.')) + '</div>';
  };

  /* =========================================================
     SHEETS
     ========================================================= */
  const SH = {};
  SH.search = () => {
    const q = S.qd, months = monthsAvail();
    const places = [...new Set(visibleOffers().map(o => o.place))].sort();
    const chip = (k, v, l, i) => `<button class="chip ${q[k] === v ? 'on' : ''}" data-a="qSet" data-k="${k}" data-v="${v}">${i ? ic(i) : ''}${l}</button>`;
    return {
      full: true, t: '',
      b: `<div class="sbox"><h3>Was?</h3><div class="chips">${chip('what', '', 'Alles')}${C.interests.map(i => chip('what', i.id, i.label, i.icon)).join('')}${chip('what', 'free', 'Nur kostenlos', 'hand-heart')}</div></div>
        <div class="sbox"><h3>Wann?</h3><div class="chips">${chip('when', '', 'Jederzeit')}${chip('when', 'today', 'Heute')}${chip('when', 'tomorrow', 'Morgen')}${chip('when', 'weekend', 'Dieses Wochenende')}${chip('when', 'week', 'Nächste 7 Tage')}${months.map(m => chip('when', 'm:' + m, whenLabel('m:' + m))).join('')}</div></div>
        <div class="sbox"><h3>Wo?</h3><div class="chips">${chip('where', '', 'Ganze Region', 'map')}${places.map(p => chip('where', p, p)).join('')}</div></div>
        <div class="sbox"><div class="between"><div><h3 style="margin:0">Wer?</h3><span class="muted small">Personen</span></div>${stepper(q.who, 'qWho', 1, 8)}</div></div>`,
      f: `<button class="u" data-a="qReset">Alles löschen</button><button class="btn" data-a="qApply">${ic('search')} ${plural(visibleOffers().filter(o => matchQ(o, q)).length, 'Angebot', 'Angebote')} anzeigen</button>`,
    };
  };
  SH.dates = p => {
    const o = offer(p.id), ctx = p.ctx, list = occs(o);
    const curK = ctx === 'checkout' ? S.draft.occ : S.sel[o.id];
    return {
      t: 'Termin wählen',
      b: list.map(x => { const dis = x.cancelled || (x.free === 0 && !x.mine.length); return `<button class="radio ${x.key === curK ? 'on' : ''}" ${dis ? 'disabled style="opacity:.4"' : ''} data-a="pickOcc" data-id="${o.id}" data-key="${esc(x.key)}" data-ctx="${ctx || ''}"><span><b>${fDL(x.d)}</b><br><span class="small muted">${x.t}–${x.te} Uhr · ${x.cancelled ? 'abgesagt' : x.free === 0 ? 'ausgebucht' : plural(x.free, 'Platz', 'Plätze') + ' frei'}</span></span><span class="o"></span></button>`; }).join(''),
    };
  };
  SH.interests = () => ({
    t: 'Deine Interessen',
    b: `<p class="muted small">Wir zeigen dir passende Erlebnisse zuerst. Du kannst das jederzeit ändern.</p><div class="itiles">${C.interests.map(i => `<button class="itile ${S.me.interests.includes(i.id) ? 'on' : ''}" data-a="toggleInt" data-id="${i.id}"><img src="${i.img}" alt=""><span>${i.label}</span><i class="ck">${ic('check')}</i></button>`).join('')}</div>`,
    f: `<span class="small muted">${plural(S.me.interests.length, 'Interesse', 'Interessen')}</span><button class="btn" data-a="closeSheet">Fertig</button>`,
  });
  SH.region = () => ({
    t: 'Region wählen',
    b: `${C.regions.map(r => `<button class="radio ${r.active ? 'on' : ''}" data-a="${r.active ? 'closeSheet' : 'regionSoon'}" data-v="${esc(r.name)}"><span><b>${esc(r.name)}</b><br><span class="small muted">${esc(r.country)}${r.active ? ` · ${plural(visibleOffers().length, 'Angebot', 'Angebote')}` : ''}</span></span>${r.active ? '<span class="o"></span>' : '<span class="pill">Demnächst</span>'}</button>`).join('')}
      <div class="sp16"></div><div class="info">${ic('info')}<div>Local Moments ist für weitere Regionen, Länder und Sprachen gebaut. In dieser Demo sind Beispielangebote ${esc(R.in)} hinterlegt.</div></div>`,
  });
  SH.home = () => ({
    t: 'Heimatort',
    b: Object.keys(C.places).sort().map(p => `<button class="radio ${S.me.home === p ? 'on' : ''}" data-a="setHome" data-v="${p}"><span>${p}</span><span class="o"></span></button>`).join(''),
  });
  SH.cancelBk = p => {
    const b = S.bookings.find(x => x.id === p.id), x = occByKey(b.occ), o = x.o;
    return {
      t: o.type === 'meet' ? 'Abmelden?' : 'Buchung stornieren?',
      b: `<p><b>${esc(o.title)}</b><br>${fDL(x.d)} · ${x.t} Uhr · ${plural(b.persons, 'Person', 'Personen')}</p><div class="sp16"></div><div class="info">${ic('info')}<div>${esc(o.cancel)}${o.price ? ' Da du vor Ort zahlst, entstehen bei rechtzeitiger Stornierung keine Kosten.' : ''}</div></div>`,
      f: `<button class="btn ghost" data-a="closeSheet">Behalten</button><button class="btn danger" data-a="cancelBooking" data-id="${b.id}">${o.type === 'meet' ? 'Abmelden' : 'Stornieren'}</button>`,
    };
  };
  SH.report = p => {
    const r = S.rep || (S.rep = { reason: '', text: '' });
    return {
      t: 'Angebot melden',
      b: `<p class="muted small" style="margin-bottom:6px">Was stimmt nicht? Das Team schaut sich jede Meldung an.</p>${['Falsche oder irreführende Angaben', 'Unangemessene Inhalte', 'Sicherheitsbedenken', 'Sieht nach Betrug aus', 'Etwas anderes'].map(t => `<button class="radio ${r.reason === t ? 'on' : ''}" data-a="repReason" data-v="${t}" data-id="${p.id}"><span>${t}</span><span class="o"></span></button>`).join('')}
        <div class="sp16"></div>${field('Details (optional)', 'rep.text', r.text, { area: true })}`,
      f: `<button class="btn ghost" data-a="closeSheet">Abbrechen</button><button class="btn" data-a="sendReport" data-id="${p.id}" ${r.reason ? '' : 'disabled'}>Meldung senden</button>`,
    };
  };
  SH.cancelOcc = p => {
    const x = occByKey(p.key), n = x.mine.length, c = S.co || (S.co = { reason: '' });
    return {
      t: 'Termin absagen',
      b: `<p><b>${esc(x.o.title)}</b><br>${fDL(x.d)} · ${x.t} Uhr</p><div class="sp16"></div>
        <div class="chips" style="margin-bottom:12px">${['Mindestzahl nicht erreicht', 'Wetter', 'Krankheit'].map(t => `<button class="chip ${c.reason === t ? 'on' : ''}" data-a="coReason" data-v="${t}">${t}</button>`).join('')}</div>
        ${field('Grund für die Gäste', 'co.reason', c.reason, { area: true, err: c.err })}
        <p class="small muted">${n ? `${plural(x.taken - x.base, 'angemeldete Person', 'angemeldete Personen')} aus dieser Vorschau ${x.taken - x.base === 1 ? 'bekommt' : 'bekommen'} sofort eine Nachricht in der App.` : 'In dieser Vorschau hat sich noch niemand angemeldet.'} Niemand muss etwas bezahlen.</p>`,
      f: `<button class="btn ghost" data-a="closeSheet">Zurück</button><button class="btn danger" data-a="cancelOccDo" data-key="${esc(x.key)}">Absagen</button>`,
    };
  };
  SH.addDate = p => {
    const a = S.ad || (S.ad = { date: iso(addD(today(), 14)), t: '18:00', te: '20:00', rep: '1' });
    return {
      t: 'Termin hinzufügen',
      b: `${field('Datum', 'ad.date', a.date, { type: 'date', min: iso(addD(today(), 1)), err: a.err })}<div class="two">${field('Beginn', 'ad.t', a.t, { type: 'time' })}${field('Ende', 'ad.te', a.te, { type: 'time' })}</div>${field('Wiederholen', 'ad.rep', a.rep, { opts: [['1', 'Nur einmal'], ['4', 'Wöchentlich, 4 Termine'], ['8', 'Wöchentlich, 8 Termine']] })}`,
      f: `<button class="btn ghost" data-a="closeSheet">Abbrechen</button><button class="btn" data-a="addDateDo" data-id="${p.id}">Hinzufügen</button>`,
    };
  };
  SH.reject = p => {
    const r = S.rj || (S.rj = { reason: '' });
    const t = p.what === 'host' ? 'Bewerbung ablehnen' : p.what === 'suspend' ? 'Angebot offline nehmen' : 'Angebot ablehnen';
    return {
      t, b: `${field('Begründung (wird mitgeteilt)', 'rj.reason', r.reason, { area: true, err: r.err, ph: 'z. B. Bitte Gewerbeanmeldung nachreichen.' })}`,
      f: `<button class="btn ghost" data-a="closeSheet">Abbrechen</button><button class="btn danger" data-a="rejectDo" data-what="${p.what}" data-id="${p.id}">Bestätigen</button>`,
    };
  };
  SH.reset = () => ({
    t: 'Vorschau zurücksetzen?',
    b: '<p>Alle Buchungen, Nachrichten, Interessen und Änderungen in dieser Vorschau werden gelöscht. Du startest wieder mit der Begrüßung.</p>',
    f: `<button class="btn ghost" data-a="closeSheet">Abbrechen</button><button class="btn danger" data-a="resetDo">Zurücksetzen</button>`,
  });

  /* =========================================================
     ONBOARDING
     ========================================================= */
  function onboarding() {
    const st = S.ob || 0;
    if (st === 0) return `<div class="onb"><div class="onb-hero">${['hero-wandergruppe', 'weinverkostung', 'keramik', 'sonnenaufgang-gruppe'].map(n => `<div class="kb" style="background-image:url(img/${n}.jpg)"></div>`).join('')}<div class="brandname">${logo('light')}</div>
      <div class="txt"><span class="kick"><i></i>Jetzt ${esc(R.in)}</span><h1>Erlebe deine Region neu.</h1><p>Weinabend mit Käse, Töpfern an der Scheibe, Sonnenaufgang am Gipfel – von Menschen aus der Region. In Sekunden gefunden und reserviert.</p></div></div>
      <div class="onb-foot"><button class="btn block" data-a="ob" data-s="1">Los geht’s</button><p class="tiny muted" style="text-align:center;margin-top:10px">Vorschau mit Beispielinhalten und Beispielfotos. Keine echte Zahlung, kein Versand.</p></div></div>`;
    if (st === 1) return `<div class="onb"><div class="progress"><i class="on"></i><i class="on"></i><i></i></div><div class="onb-body"><h1 class="h1">Was macht dir Spaß?</h1><p class="muted" style="margin-top:6px">Wähle, was dich interessiert – wir zeigen dir Passendes zuerst.</p>
      <div class="itiles">${C.interests.map(i => `<button class="itile ${S.me.interests.includes(i.id) ? 'on' : ''}" data-a="toggleInt" data-id="${i.id}"><img src="${i.img}" alt=""><span>${i.label}</span><i class="ck">${ic('check')}</i></button>`).join('')}</div></div>
      <div class="onb-foot between"><button class="u" data-a="ob" data-s="2">Überspringen</button><button class="btn" data-a="ob" data-s="2" ${S.me.interests.length ? '' : 'disabled'}>Weiter${S.me.interests.length ? ` (${S.me.interests.length})` : ''}</button></div></div>`;
    return `<div class="onb"><div class="progress"><i class="on"></i><i class="on"></i><i class="on"></i></div><div class="onb-body"><h1 class="h1">Fast geschafft</h1><p class="muted" style="margin:6px 0 22px">Damit wir dich ansprechen und Angebote in deiner Nähe zeigen können.</p>
      ${field('Dein Vorname', 'me.name', S.me.name, { ac: 'given-name', ph: 'z. B. Sophie', err: S.obErr })}
      ${field('Wo wohnst du?', 'me.home', S.me.home, { opts: Object.keys(C.places).sort() })}</div>
      <div class="onb-foot"><button class="btn block" data-a="obDone">Erlebnisse ansehen</button></div></div>`;
  }

  /* =========================================================
     RENDERN
     ========================================================= */
  const TABS = {
    guest: [['explore', 'Entdecken', 'search'], ['favs', 'Merkliste', 'heart'], ['trips', 'Buchungen', 'calendar-check'], ['inbox', 'Nachrichten', 'message-square'], ['profile', 'Profil', 'user-round']],
    host: [['today', 'Heute', 'house'], ['hcal', 'Kalender', 'calendar-days'], ['hoffers', 'Angebote', 'store'], ['hmsgs', 'Nachrichten', 'message-square'], ['hmenu', 'Menü', 'settings']],
    admin: [['aover', 'Übersicht', 'layout-dashboard'], ['ahosts', 'Gastgeber', 'badge-check'], ['aoffers', 'Angebote', 'store'], ['areports', 'Meldungen', 'flag']],
  };
  function badgeFor(t) {
    if (t === 'inbox') return S.threads.filter(unreadG).length;
    if (t === 'hmsgs') return hostThreads().filter(unreadH).length;
    if (t === 'ahosts') return hostsAll().filter(h => h.status === 'submitted').length;
    if (t === 'aoffers') return allOffers().filter(o => oStatus(o) === 'pending').length;
    if (t === 'areports') return S.reports.filter(r => r.st === 'open').length;
    return 0;
  }
  function tabbar() {
    return `<nav class="tabbar">${TABS[S.mode].map(([id, l, i]) => { const n = badgeFor(id); return `<button class="${S.tab[S.mode] === id ? 'on' : ''}" data-a="tab" data-t="${id}">${ic(i)}${l}${n ? `<span class="dot">${n}</span>` : ''}</button>`; }).join('')}</nav>`;
  }
  function render() {
    const top = cur();
    const fn = V[top.v] || V[S.tab[S.mode]];
    let out = fn(top.p || {});
    if (typeof out === 'string') out = { h: out };
    const showTabs = stk().length === 1 || out.root;
    let html = `<div class="view ${showTabs ? 'withtabs' : ''} ${navAnim ? 'anim-' + navAnim : ''}" id="view">${out.h}</div>${out.after || ''}`;
    navAnim = null;
    if (showTabs) html += tabbar();
    if (S.sheet && SH[S.sheet.k]) {
      const s = SH[S.sheet.k](S.sheet.p || {});
      html += `<div class="sheetbg" data-a="closeSheet"></div><div class="sheet ${s.full ? 'full' : ''}" role="dialog" aria-label="${esc(s.t || 'Suche')}"><div class="sh"><button class="iconbtn" data-a="closeSheet" aria-label="Schließen">${ic('x')}</button><div class="t">${esc(s.t)}</div><span class="spacer"></span></div><div class="sb">${s.b}</div>${s.f ? `<div class="sf">${s.f}</div>` : ''}</div>`;
    }
    if (!S.onb) html += onboarding();
    if (toastMsg) html += `<div class="toast" role="status">${ic('circle-check')}<span>${esc(toastMsg)}</span></div>`;
    $app.innerHTML = html;
    const v = document.getElementById('view');
    if (v) v.scrollTop = out.scrollEnd ? v.scrollHeight : (top.sc || 0);
    save();
  }
  function toast(m) {
    toastMsg = m; clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastMsg = null; const t = $app.querySelector('.toast'); if (t) t.remove(); }, 3200);
  }
  function sys(t, text, by) { t.msgs.push({ by: by || 'sys', text, w: fD(today()).replace(/ \d{4}$/, '') + ', ' + nowTxt() }); t.ts = Date.now(); }
  function teamThread() {
    let t = S.threads.find(x => x.hostId === 'team');
    if (!t) { t = { id: 't' + S.seq++, hostId: 'team', msgs: [], seenG: 0, seenH: 0, ts: Date.now() }; S.threads.push(t); }
    return t;
  }
  function reqDraft(o, key) {
    S.draft = { occ: key, offerId: o.id, persons: Math.min(S.q && S.q.who ? S.q.who : 1, occByKey(key).free || 1), name: S.me.name, email: S.me.email, phone: S.me.phone, msg: '', err: {} };
  }
  const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e || '');

  /* =========================================================
     AKTIONEN
     ========================================================= */
  const A = {
    tab: d => { const t = d.t; if (S.tab[S.mode] === t) { S.stacks[tabKey()] = [{ v: t, p: {} }]; } else { saveScroll(); setTab(t); } },
    tabTo: d => { saveScroll(); setTab(d.t); },
    back: () => back(),
    go: d => { if (d.v === 'map') S.mapSel = null; go(d.v, Object.assign({}, d)); },
    home: () => { openIn('explore'); S.cat = 'foryou'; },
    open: d => go('offer', { id: d.id }),
    hoffer: d => go('hoffer', { id: d.id }),
    hocc: d => go('hocc', { key: d.key }),
    trip: d => { if (d.fresh) { S.mode = 'guest'; S.stacks['guest:explore'] = [{ v: 'explore', p: {} }]; openIn('trips', 'trip', { id: d.id }); } else if (S.mode !== 'guest') { S.mode = 'guest'; openIn('trips', 'trip', { id: d.id }); } else go('trip', { id: d.id }); },
    thread: d => { if (d.id) go('thread', { id: d.id }); },
    fav: (d, el) => {
      const i = S.favs.indexOf(d.id);
      if (i >= 0) { S.favs.splice(i, 1); toast('Von der Merkliste entfernt'); } else { S.favs.push(d.id); toast('Auf der Merkliste gespeichert'); }
    },
    cat: d => { S.cat = d.id; S.q = null; const s = stk(); s.length = 1; s[0].sc = 0; },
    search: () => { S.qd = Object.assign({ what: '', when: '', where: '', who: 1 }, S.q || {}); S.sheet = { k: 'search' }; },
    qSet: d => { S.qd[d.k] = d.v; },
    qWho: d => { S.qd.who = Math.max(1, Math.min(8, S.qd.who + Number(d.d))); },
    qReset: () => { S.qd = { what: '', when: '', where: '', who: 1 }; },
    qApply: () => { const q = S.qd; S.q = (q.what || q.when || q.where || q.who > 1) ? Object.assign({}, q) : null; S.sheet = null; if (cur().v === 'explore') cur().sc = 0; },
    clearQ: () => { S.q = null; S.cat = 'foryou'; },
    mapSel: d => { S.mapSel = S.mapSel === d.id ? null : d.id; },
    mapClose: () => { S.mapSel = null; },
    selOcc: d => { S.sel[d.id] = d.key; },
    pickOcc: d => {
      if (d.ctx === 'checkout') { S.draft.occ = d.key; const x = occByKey(d.key); S.draft.persons = Math.max(1, Math.min(S.draft.persons, x.free)); }
      else S.sel[d.id] = d.key;
      S.sheet = null;
    },
    sheet: d => { S.rep = null; S.co = null; S.ad = null; S.rj = null; S.sheet = { k: d.k, p: Object.assign({}, d) }; },
    closeSheet: () => { S.sheet = null; },
    share: async d => {
      const o = offer(d.id);
      try { if (!navigator.share) throw 0; await navigator.share({ title: o.title, text: `${o.title} – ${o.place}` }); }
      catch (e) { toast('Teilen ist in dieser Vorschau nicht verfügbar. In der App öffnet sich hier das Teilen-Menü.'); render(); }
    },
    copyLink: async d => {
      const url = 'https://allgaeu-offline-club.de/erlebnis/' + d.id;
      try { await navigator.clipboard.writeText(url); toast('Link kopiert: ' + url); }
      catch (e) { toast('Kopieren ist hier nicht erlaubt. Der Link wäre: ' + url); }
      render();
    },
    reserve: d => { const o = offer(d.id); reqDraft(o, d.key); go('checkout'); },
    pers: d => { const x = occByKey(S.draft.occ); S.draft.persons = Math.max(1, Math.min(Math.min(x.free, x.o.type === 'meet' ? 4 : 8), S.draft.persons + Number(d.d))); },
    confirmBooking: () => {
      if (busy) return; const d = S.draft, x = occByKey(d.occ), err = {};
      if (!String(d.name || '').trim()) err.name = 'Bitte gib deinen Namen an.';
      if (!emailOk(d.email)) err.email = 'Bitte gib eine gültige E-Mail-Adresse an.';
      d.err = err;
      if (Object.keys(err).length) { toast('Bitte prüfe die markierten Felder.'); return; }
      if (!x || x.cancelled || x.free < d.persons) { toast('Leider sind nicht mehr genug Plätze frei.'); return; }
      busy = true;
      const o = x.o, h = host(o.host);
      const b = { id: 'b' + S.seq++, code: code(), occ: d.occ, offerId: o.id, persons: d.persons, status: 'active', at: Date.now(), name: d.name.trim(), email: d.email.trim(), phone: (d.phone || '').trim(), msg: (d.msg || '').trim(), total: o.price * d.persons };
      S.bookings.push(b);
      Object.assign(S.me, { name: S.me.name || b.name, email: b.email, phone: b.phone || S.me.phone });
      const t = { id: 't' + S.seq++, offerId: o.id, hostId: o.host, bookingId: b.id, occ: d.occ, msgs: [], seenG: 0, seenH: 0, ts: Date.now() };
      sys(t, `**${o.type === 'meet' ? 'Anmeldung' : 'Reservierung'} bestätigt** · ${plural(b.persons, 'Person', 'Personen')} am ${fD(x.d)}, ${x.t} Uhr · Code ${b.code}${o.price ? ` · ${eur(b.total)} zahlst du vor Ort.` : ''}`);
      if (b.msg) sys(t, b.msg, 'me');
      S.threads.push(t);
      t.seenG = t.msgs.length;
      const s = stk(); s.pop(); s.push({ v: 'booked', p: { bid: b.id } });
      S.draft = null; setTimeout(() => { busy = false; }, 600);
      void h;
    },
    tripSeg: d => { S.tripSeg = d.s; },
    cancelBooking: d => {
      const b = S.bookings.find(x => x.id === d.id); b.status = 'cancelled';
      const t = S.threads.find(x => x.bookingId === b.id); if (t) sys(t, `**${b.persons > 1 ? 'Buchung' : 'Buchung'} storniert.** Die Plätze sind wieder frei.`);
      S.sheet = null; toast('Storniert. Die Plätze sind wieder frei.');
    },
    repReason: d => { S.rep.reason = d.v; },
    sendReport: d => {
      S.reports.push({ id: 'r' + S.seq++, offerId: d.id, reason: S.rep.reason, text: (S.rep.text || '').trim(), st: 'open', w: fD(today()) });
      S.sheet = null; S.rep = null; toast('Danke! Die Meldung ist in der Plattform-Verwaltung dieser Vorschau sichtbar.');
    },
    toggleInt: d => { const a = S.me.interests, i = a.indexOf(d.id); if (i >= 0) a.splice(i, 1); else a.push(d.id); },
    setHome: d => { S.me.home = d.v; S.sheet = null; },
    toggleNews: () => { S.me.news = !S.me.news; toast(S.me.news ? 'Newsletter abonniert – in der Vorschau wird nichts verschickt.' : 'Newsletter abbestellt.'); },
    saveProfile: () => {
      const e = S.pe, err = {};
      if (!String(e.name || '').trim()) err.name = 'Bitte gib einen Namen an.';
      if (e.email && !emailOk(e.email)) err.email = 'Diese E-Mail-Adresse sieht nicht richtig aus.';
      e.err = err; if (Object.keys(err).length) return;
      Object.assign(S.me, { name: e.name.trim(), email: (e.email || '').trim(), phone: (e.phone || '').trim() });
      S.pe = null; back(); toast('Profil gespeichert');
    },
    ob: d => { S.ob = Number(d.s); },
    obDone: () => {
      if (!String(S.me.name || '').trim()) { S.obErr = 'Wie dürfen wir dich nennen?'; return; }
      S.obErr = null; S.me.name = S.me.name.trim(); S.onb = 1; S.mode = 'guest'; openIn('explore'); S.cat = 'foryou';
    },
    resetDo: () => { try { localStorage.removeItem(KEY); } catch (e) { } S = fresh(); },
    mode: d => {
      saveScroll(); S.sheet = null;
      if (d.m === 'host') { const changed = S.hostAs !== (d.as || S.hostAs); S.hostAs = d.as || S.hostAs; if (changed) Object.keys(S.stacks).filter(k => k.startsWith('host:')).forEach(k => delete S.stacks[k]); S.tab.host = 'today'; }
      S.mode = d.m;
      if (d.tab) openIn(d.tab);
    },
    /* Gastgeber werden */
    startBecome: () => { S.bh = { step: 1, name: S.me.name, role: '', place: S.me.home, bio: '', type: 'gewerblich', docs: {}, rules: false, true: false, err: {} }; go('become'); },
    closeBecome: () => { back(); },
    bhType: d => { S.bh.type = d.v; },
    bhDemoDoc: d => { S.bh.docs[d.k] = d.k === 'id' ? 'ausweis-beispiel.pdf' : 'nachweis-beispiel.pdf'; },
    bhStep: d => {
      const b = S.bh, err = {};
      if (Number(d.d) < 0) { b.step--; b.err = {}; return; }
      if (b.step === 1) { if (!String(b.name).trim()) err.name = 'Bitte Namen angeben.'; if (!String(b.role).trim()) err.role = 'Bitte kurz beschreiben.'; if (String(b.bio).trim().length < 20) err.bio = 'Bitte mindestens ein, zwei Sätze.'; }
      if (b.step === 3) { const need = b.type === 'privat' ? ['id'] : ['id', 'biz']; if (need.some(k => !b.docs[k])) err.docs = 'Bitte alle Nachweise auswählen (oder „Beispieldatei“).'; }
      if (b.step === 4 && !(b.rules && b.true)) err.rules = 1;
      b.err = err; if (Object.keys(err).length) { toast('Bitte ergänze die markierten Angaben.'); return; }
      if (b.step < 4) { b.step++; cur().sc = 0; return; }
      S.me.name = S.me.name || b.name.trim();
      S.me.host = { status: 'submitted', role: b.role.trim(), place: b.place, bio: b.bio.trim(), type: b.type, docs: b.docs };
      const t = teamThread(); sys(t, `Danke für deine Bewerbung, ${b.name.split(' ')[0]}! Wir prüfen deine Angaben und Nachweise normalerweise innerhalb von 3 Werktagen und melden uns hier.`, 'team');
      S.bh = null; const s = stk(); s.pop(); s.push({ v: 'hostStatus', p: {} });
      toast('Bewerbung eingereicht');
    },
    /* Gastgeber */
    startWiz: () => {
      if (S.hostAs === 'me' && meHost().status !== 'approved') { toast('Erst nach der Freigabe deiner Bewerbung möglich.'); return; }
      const h = host(S.hostAs);
      S.wiz = { step: 1, type: 'exp', title: '', tag: '', sub: '', desc: '', bring: '', place: h.place || 'Füssen', mp: '', addr: '', setting: 'Draußen', price: '35', min: '4', max: '10', dur: '120', pay: 'Bar oder EC-Karte vor Ort', cancel: '48', img: 'img/kraeuterwanderung.jpg', date: iso(addD(today(), 14)), t: '10:00', te: '12:00', rep: '1', rights: false, rules: false, err: {} };
      go('wiz');
    },
    wizSet: d => { S.wiz[d.k] = d.v; if (d.k === 'type' && d.v === 'meet') S.wiz.price = '0'; if (d.k === 'type' && d.v === 'exp' && S.wiz.price === '0') S.wiz.price = '35'; },
    wizStep: d => {
      const w = S.wiz, err = {};
      if (Number(d.d) < 0) { w.step--; w.err = {}; return; }
      if (w.step === 1) { if (String(w.title).trim().length < 5) err.title = 'Bitte einen aussagekräftigen Titel (mind. 5 Zeichen).'; if (!w.tag) { err.tag = 1; toast('Bitte eine Kategorie wählen.'); } }
      if (w.step === 2) { if (String(w.sub).trim().length < 10) err.sub = 'Bitte einen kurzen Satz.'; if (String(w.desc).trim().length < 30) err.desc = 'Bitte etwas ausführlicher (mind. 30 Zeichen).'; }
      if (w.step === 3) { if (!String(w.mp).trim()) err.mp = 'Bitte Treffpunkt angeben.'; if (!String(w.addr).trim()) err.addr = 'Bitte Adresse angeben.'; }
      if (w.step === 4) { const p = Number(String(w.price).replace(',', '.')); if (w.type === 'exp' && !(p > 0)) err.price = 'Bitte einen Preis angeben.'; if (Number(w.min) > Number(w.max) || !(Number(w.max) > 0)) err.max = 'Höchstzahl muss mindestens so groß wie die Mindestzahl sein.'; }
      if (w.step === 5) { if (!w.date || parse(w.date) <= today()) err.date = 'Bitte ein Datum in der Zukunft wählen.'; }
      if (w.step === 6 && !(w.rights && w.rules)) err.ok = 1;
      w.err = err; if (Object.keys(err).length) { if (!err.tag) toast('Bitte ergänze die markierten Angaben.'); return; }
      if (w.step < WIZ) { w.step++; cur().sc = 0; return; }
      w.id = 'my-' + S.seq++;
      const o = wizOffer(); o.status = 'pending';
      S.myOffers.push(o); S.wiz = null;
      const s = stk(); s.pop(); s.push({ v: 'hoffer', p: { id: o.id } });
      toast('Eingereicht – das Team prüft dein Angebot.');
    },
    pauseOffer: d => { const o = offer(d.id); S.offerSt[o.id] = oStatus(o) === 'paused' ? 'published' : 'paused'; toast(S.offerSt[o.id] === 'paused' ? 'Pausiert – Gäste sehen das Angebot nicht mehr.' : 'Wieder online.'); },
    addDateDo: d => {
      const a = S.ad; if (!a.date || parse(a.date) <= today()) { a.err = 'Bitte ein Datum in der Zukunft wählen.'; return; }
      const list = S.extraDates[d.id] || (S.extraDates[d.id] = []); const n = Number(a.rep) || 1;
      for (let i = 0; i < n; i++) list.push({ abs: iso(addD(parse(a.date), 7 * i)), t: a.t, te: a.te, taken: 0 });
      S.sheet = null; S.ad = null; toast(n > 1 ? `${n} Termine angelegt` : 'Termin angelegt');
    },
    coReason: d => { S.co.reason = d.v; },
    cancelOccDo: d => {
      const c = S.co; if (!String(c.reason).trim()) { c.err = 'Bitte einen Grund angeben – die Gäste sehen ihn.'; return; }
      const x = occByKey(d.key); S.occSt[d.key] = { s: 'cancelled', reason: c.reason.trim() };
      let n = 0;
      S.bookings.filter(b => b.occ === d.key && b.status === 'active').forEach(b => {
        b.status = 'host_cancelled'; n++;
        const t = S.threads.find(t => t.bookingId === b.id); if (t) sys(t, `**Termin abgesagt** von ${host(x.o.host).first}: „${c.reason.trim()}“. Du musst nichts bezahlen.`);
      });
      S.sheet = null; S.co = null; toast(n ? `Abgesagt. ${plural(n, 'Gast wurde', 'Gäste wurden')} per Nachricht in der App informiert.` : 'Termin abgesagt.');
    },
    confirmOcc: d => {
      const x = occByKey(d.key); S.occSt[d.key] = { s: 'confirmed' };
      S.bookings.filter(b => b.occ === d.key && b.status === 'active').forEach(b => { const t = S.threads.find(t => t.bookingId === b.id); if (t) sys(t, `**${host(x.o.host).first} hat bestätigt:** Der Termin am ${fD(x.d)} findet statt.`); });
      toast('Bestätigt – angemeldete Gäste sehen das sofort.');
    },
    /* Verwaltung */
    approveHost: d => {
      if (d.id === 'me') { S.me.host.status = 'approved'; const t = teamThread(); sys(t, 'Willkommen an Bord! Deine Bewerbung ist **freigegeben**. Du kannst jetzt im Gastgeber-Bereich dein erstes Angebot anlegen (Profil → Dein Gastgeber-Bereich).', 'team'); }
      else S.hostSt[d.id] = 'approved';
      back(); toast('Gastgeber*in freigegeben');
    },
    publish: d => {
      const o = offer(d.id); if (!hostOk(host(o.host))) return;
      S.offerSt[o.id] = 'published'; delete S.offerNote[o.id];
      if (o.host === 'me') sys(teamThread(), `Dein Angebot **„${o.title}“** ist jetzt online und für Gäste buchbar.`, 'team');
      back(); toast('Veröffentlicht – das Angebot erscheint jetzt unter „Entdecken“.');
    },
    rejectDo: d => {
      const r = S.rj; if (!String(r.reason).trim()) { r.err = 'Bitte begründen.'; return; }
      const why = r.reason.trim();
      if (d.what === 'host') {
        if (d.id === 'me') { S.me.host.status = 'rejected'; sys(teamThread(), `Leider können wir deine Bewerbung so nicht freigeben: „${why}“. Du kannst sie unter Profil erneut einreichen.`, 'team'); }
        else S.hostSt[d.id] = 'rejected';
      } else {
        const o = offer(d.id); S.offerSt[o.id] = d.what === 'suspend' ? 'suspended' : 'rejected'; S.offerNote[o.id] = why;
        if (o.host === 'me') sys(teamThread(), `Dein Angebot „${o.title}“ wurde ${d.what === 'suspend' ? 'offline genommen' : 'nicht freigegeben'}: „${why}“`, 'team');
      }
      S.sheet = null; S.rj = null; back(); toast('Gespeichert');
    },
    regionSoon: d => { S.sheet = null; toast(`${d.v} ist in Vorbereitung. Diese Demo zeigt Angebote ${R.in}.`); },
    langSoon: () => { toast('English version in Vorbereitung – die Plattform ist zweisprachig angelegt.'); },
    resolveReport: d => { const r = S.reports.find(x => x.id === d.id); r.st = 'done'; toast('Als erledigt markiert'); },
  };

  /* ---------- Formulare ---------- */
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
    if (el.dataset.bind) { setPath(el.dataset.bind, el.type === 'checkbox' ? el.checked : el.value); save(); if (el.tagName === 'SELECT' || el.type === 'checkbox') { if (S.wiz && S.wiz.err) S.wiz.err.ok = 0; } }
    if (el.dataset.doc && el.files && el.files[0]) { S.bh.docs[el.dataset.doc] = el.files[0].name; saveScroll(); render(); }
  };
  $app.addEventListener('input', onInput);
  $app.addEventListener('change', e => { if (e.target.dataset.doc) onInput(e); else if (e.target.dataset.bind && e.target.tagName === 'SELECT') onInput(e); });
  $app.addEventListener('scroll', e => {
    const s = e.target;
    if (s.id === 'view') { const d = s.querySelector('.dhead'); if (d) d.classList.toggle('show', s.scrollTop > 250); return; }
    if (!s.classList || !s.classList.contains('slides')) return;
    const i = Math.round(s.scrollLeft / s.clientWidth), p = s.parentElement;
    p.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    const c = p.querySelector('.cnt'); if (c) c.textContent = `${i + 1} / ${s.children.length}`;
  }, true);
  /* Wischen in Foto-Galerien soll die Karte nicht öffnen */
  let sx = 0, moved = false;
  $app.addEventListener('pointerdown', e => { sx = e.clientX; moved = false; }, true);
  $app.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) > 8) moved = true; }, true);
  $app.addEventListener('click', e => { if (moved && e.target.closest('.slides, .heroscroll, .hscroll')) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);

  window.__aoc = { get S() { return S; }, render };
  /* Offline-Betrieb und „Zum Home-Bildschirm“, nur wenn die App eigenständig unter https läuft */
  try { if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window.self) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { }
  render();
})();
