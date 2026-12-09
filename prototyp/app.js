{
// ───────────────────────── Grundlagen ─────────────────────────
const IC = window.ICONS || {};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'aoc-prototyp-v1';
const $app = document.getElementById('app');
const PLACES = { 'Bad Hindelang': [47.505, 10.372], 'Füssen': [47.5696, 10.7004], 'Immenstadt': [47.56, 10.219], 'Kaufbeuren': [47.88, 10.622], 'Kempten (Allgäu)': [47.7267, 10.3139], 'Lengenwang': [47.697, 10.603], 'Marktoberdorf': [47.779, 10.617], 'Memmingen': [47.984, 10.181], 'Nesselwang': [47.623, 10.5], 'Oberstaufen': [47.555, 10.023], 'Oberstdorf': [47.4097, 10.2797], 'Pfronten': [47.5833, 10.55], 'Schwangau': [47.577, 10.733], 'Seeg': [47.653, 10.608], 'Sonthofen': [47.5148, 10.2826], 'Wertach': [47.603, 10.411] };
const CATS = [['Wandern & Berge', 'route'], ['Sport & Bewegung', 'volleyball'], ['Genuss & Kulinarik', 'coffee'], ['Wein & Getränke', 'sparkles'], ['Handwerk & Manufaktur', 'hammer'], ['Kreativität & Kunst', 'pencil'], ['Musik & Kultur', 'disc-3'], ['Familie & Kinder', 'baby'], ['Spiele & Gemeinschaft', 'dices'], ['Natur & Abenteuer', 'sprout']];
const MOTIF = { drechseln: ['hammer', '#e9dcc3', '#f6efe2', '#d9a066'], barista: ['coffee', '#e2d2bc', '#f4ece0', '#c98d5a'], dj: ['disc-3', '#2c4a40', '#59734d', '#e8c27a'], mtb: ['bike', '#cfdcc7', '#eef3ea', '#e9b46b'], brettspiel: ['dices', '#dfe7da', '#f6f4ee', '#d59b62'], volleyball: ['volleyball', '#cfe0e3', '#f1f5f1', '#efbf6a'], familie: ['users', '#e6eedf', '#f8f5ec', '#eab56c'], default: ['sparkles', '#dfe7da', '#f7f5ef', '#e0b070'] };
const SAMPLE_IMGS = ['kraeuterwanderung', 'gastgeberin-kraeuter', 'sonnenaufgang-wanderin', 'gruppe-draussen', 'berghuette', 'keramik', 'weinverkostung', 'wanderin-portrait', 'anstossen-abendsonne'];
const NAMES = ['Anna K.', 'Lukas M.', 'Sophie B.', 'Jonas W.', 'Marie H.', 'Felix S.', 'Lea R.', 'Tobias F.', 'Clara N.', 'Max E.', 'Nina P.', 'Paul D.', 'Emma G.', 'Ben T.'];

// Datum relativ zu heute (lokal)
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const dayDate = (n) => { const d = today0(); d.setDate(d.getDate() + n); return d; };
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const MON = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
const MONL = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const fDay = (n) => { const d = dayDate(n); return `${WD[d.getDay()]}., ${d.getDate()}. ${MON[d.getMonth()]}`; };
const fOcc = (c) => `${fDay(c.day)} · ${c.t} Uhr`;
const money = (c) => c === 0 ? 'Kostenlos' : (c % 100 === 0 ? c / 100 + ' €' : (c / 100).toFixed(2).replace('.', ',') + ' €');
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayFromYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return Math.round((new Date(y, m - 1, d) - today0()) / 864e5); };
const code = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const initials = (n) => String(n).replace(/\(.*?\)/g, '').split(/[\s–-]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

// ───────────────────────── Zustand ─────────────────────────
function fresh() {
  const offers = (window.OFFERS || []).map((o) => ({ ...o, id: o.slug, status: 'published', owner: o.host.startsWith('Johannes') ? 'johannes' : 'other', occ: o.occ.map((c) => ({ ...c })) }));
  offers.unshift({
    id: 'kraeuterwanderung-pfronten', slug: 'kraeuterwanderung-pfronten', type: 'experience', status: 'pending_review', owner: 'johannes', title: 'Kräuterwanderung mit Kräutersalz', sd: 'Wildkräuter am Wegesrand erkennen, sammeln und zu eigenem Kräutersalz verarbeiten.',
    d: 'Auf einer gemütlichen Runde rund um Pfronten lernst du die häufigsten Wildkräuter kennen – mit allen Sinnen und ohne Fachchinesisch. Zum Schluss mischen wir gemeinsam ein Kräutersalz, das du mit nach Hause nimmst.',
    price: 3500, mp: 'Parkplatz Kurhaus Pfronten', dur: 150, fam: true, rain: false, setting: 'outdoor', diff: 'easy', minAge: 6, inc: ['Kräuterführung', 'Glas Kräutersalz zum Mitnehmen'], bring: ['Wetterfeste Kleidung', 'Kleiner Korb oder Stoffbeutel'],
    pt: 'Bar direkt vor Ort beim Veranstalter.', cp: 'Kostenfreie Stornierung bis 24 Stunden vorher über deinen Reservierungslink.', place: 'Pfronten', cat: 'Natur & Abenteuer', lat: 47.5833, lng: 10.55,
    host: 'Johannes – Demo-Bergführer', hostTag: 'Bergführer & Allgäu-Guide', img: ['img/kraeuterwanderung.jpg'], alt: ['Hand pflückt Kräuter auf einer Blumenwiese'], occ: [{ day: 8, t: '09:30', te: '12:00', min: 4, max: 10, g: false, st: 'scheduled', taken: 0 }],
  });
  return {
    role: 'guest', persona: 'johannes', me: null, favs: [], res: [], mails: [], reports: [], offers,
    hosts: [
      { id: 'johannes', name: 'Johannes – Demo-Bergführer', tag: 'Bergführer & Allgäu-Guide', place: 'Pfronten', status: 'approved', scope: 'Identität, Gewerbe und Bergwanderführer-Ausbildung geprüft', docs: [] },
      { id: 'verena', name: 'Kräuterwerkstatt Verena (Demo)', tag: 'Kräuterpädagogin', place: 'Nesselwang', status: 'submitted', type: 'freiberuflich', bio: 'Seit zwölf Jahren führe ich Gruppen durch Wiesen und Bergwälder rund um Nesselwang und zeige, welche Kräuter man wofür nutzen kann.', docs: [{ t: 'Identitätsnachweis', f: 'ausweis.pdf', st: 'pending' }, { t: 'Gewerbeanmeldung', f: 'gewerbe-2025.pdf', st: 'pending' }] },
    ],
    f: { q: '', when: '', place: '', cat: '', free: false, fam: false, rain: false, set: '', view: 'list' },
    calDay: null, calMonth: 0, onb: null, v: [{ n: 'home' }],
  };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { S = fresh(); }
if (!S.v || !S.offers) S = fresh();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ohne Speicher weiter */ } };
let sheet = null; // aktives Bottom-Sheet {n, ...}
let toastMsg = '';

const offer = (id) => S.offers.find((o) => o.id === id);
const hostOf = (o) => S.hosts.find((h) => h.id === o.owner);
const mineRes = (o, i) => S.res.filter((r) => r.offer === o.id && r.occ === i && r.status !== 'cancelled' && r.status !== 'expired');
function avail(o, i) {
  const c = o.occ[i];
  const taken = c.taken + mineRes(o, i).reduce((a, r) => a + r.seats, 0);
  const free = Math.max(0, c.max - taken);
  const past = c.day < 0;
  let exec = c.st === 'cancelled' ? 'cancelled' : c.st === 'confirmed' ? 'confirmed' : c.g ? 'guaranteed' : taken >= c.min ? 'min' : 'open';
  let book = c.st === 'cancelled' ? 'cancelled' : past ? 'past' : free <= 0 ? 'full' : (free <= 3 || free / c.max <= 0.25) ? 'few' : 'ok';
  return { taken, free, exec, book, missing: Math.max(0, c.min - taken), bookable: book === 'ok' || book === 'few' };
}
function statusTags(o, i) {
  const a = avail(o, i);
  const t = [];
  if (a.exec === 'cancelled') return '<span class="tag bad">Abgesagt</span>';
  if (a.exec === 'confirmed' || a.exec === 'guaranteed') t.push('<span class="tag good">Findet statt</span>');
  else if (a.exec === 'min') t.push('<span class="tag good">Mindestzahl erreicht</span>');
  else t.push(`<span class="tag sand">Noch ${a.missing} bis Mindestzahl</span>`);
  if (a.book === 'full') t.push('<span class="tag bad">Ausgebucht</span>');
  else if (a.book === 'few') t.push(`<span class="tag amber">Nur noch ${a.free} ${a.free === 1 ? 'Platz' : 'Plätze'}</span>`);
  return t.join(' ');
}
const nextOcc = (o) => { let best = -1; o.occ.forEach((c, i) => { if (c.day >= 0 && c.st !== 'cancelled' && (best < 0 || c.day < o.occ[best].day)) best = i; }); return best; };
const visible = () => S.offers.filter((o) => o.status === 'published');

function mail(to, subj, lines, action) {
  S.mails.unshift({ id: Date.now() + Math.random(), to, subj, lines, action, at: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), read: false });
}
const toast = (m) => { toastMsg = m; render(); setTimeout(() => { if (toastMsg === m) { toastMsg = ''; const t = $app.querySelector('.toast'); if (t) t.remove(); } }, 2600); };
const go = (n, p = {}) => { S.v.push({ n, ...p }); sheet = null; save(); render(true); };
const back = () => { if (S.v.length > 1) S.v.pop(); save(); render(true); };
const reset = (n) => { S.v = [{ n }]; sheet = null; save(); render(true); };
const cur = () => S.v[S.v.length - 1];

// ───────────────────────── Bilder ─────────────────────────
function pic(src, alt = '', extra = '') {
  if (!src || src.startsWith('illustration:')) {
    const m = MOTIF[(src || '').slice(13)] || MOTIF.default;
    const id = 'g' + Math.random().toString(36).slice(2, 7);
    return `<svg class="ill" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[2]}"/></linearGradient></defs><rect width="400" height="240" fill="url(#${id})"/><circle cx="300" cy="70" r="30" fill="${m[3]}" opacity=".55"/><path d="M0 170 L60 110 L100 140 L160 80 L215 135 L260 100 L330 150 L400 105 L400 240 L0 240Z" fill="#8ea283" opacity=".45"/><path d="M0 200 L70 150 L130 185 L190 140 L250 180 L320 145 L400 185 L400 240 L0 240Z" fill="#59734d" opacity=".55"/><path d="M0 225 L90 195 L180 220 L270 198 L400 222 L400 240 L0 240Z" fill="#24473a" opacity=".75"/><circle cx="200" cy="112" r="40" fill="#fffdf8" opacity=".9"/><g transform="translate(178 90) scale(1.85)" fill="none" stroke="#24473a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${IC[m[0]] || ''}</g></svg>${extra}`;
  }
  return `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">${extra}`;
}
const bsp = '<span class="bsp tag ink">Beispielbild</span>';

// ───────────────────────── Karten & Listen ─────────────────────────
function offerCard(o) {
  const i = nextOcc(o);
  const fav = S.favs.includes(o.id);
  const isNew = !(window.OFFERS || []).some((x) => x.slug === o.id) && o.id !== 'kraeuterwanderung-pfronten';
  return `<div class="oc" role="link" tabindex="0" data-a="open" data-id="${esc(o.id)}">
    <div class="ph">${pic(o.img[0], o.alt?.[0])}<div class="badges">${isNew ? '<span class="tag good">Neu</span>' : '<span class="tag ink">Demo</span>'}${o.type === 'meetup' ? '<span class="tag">Treffen</span>' : ''}</div>
      <button class="fav" data-a="fav" data-id="${esc(o.id)}" aria-pressed="${fav}" aria-label="Merken">${ic('heart', 's')}</button>${o.img[0]?.startsWith('img/') ? bsp : ''}</div>
    <div class="bd"><div class="meta">${esc(o.cat)} · ${esc(o.place)}</div><h3>${esc(o.title)}</h3>
      <div class="meta row">${ic('calendar', 's')} ${i >= 0 ? fOcc(o.occ[i]) : 'Derzeit keine Termine'}</div>
      <div class="ft"><span class="price">${o.price ? 'ab ' + money(o.price) : 'Kostenlos'}</span><span>${i >= 0 ? statusTags(o, i) : ''}</span></div></div></div>`;
}

function filtered() {
  const f = S.f;
  const q = f.q.trim().toLowerCase();
  const wd = today0().getDay();
  const range = { heute: [0, 0], morgen: [1, 1], wochenende: [(6 - wd + 7) % 7, (6 - wd + 7) % 7 + 1], woche: [0, 6] }[f.when];
  return visible().filter((o) => {
    if (q && !(o.title + ' ' + o.sd + ' ' + o.place + ' ' + o.cat).toLowerCase().includes(q)) return false;
    if (f.place && o.place !== f.place) return false;
    if (f.cat && o.cat !== f.cat) return false;
    if (f.free && o.price !== 0) return false;
    if (f.fam && !o.fam) return false;
    if (f.rain && !o.rain) return false;
    if (f.set && o.setting !== f.set && o.setting !== 'mixed') return false;
    if (range && !o.occ.some((c) => c.st !== 'cancelled' && c.day >= range[0] && c.day <= range[1])) return false;
    return true;
  }).sort((a, b) => { const x = nextOcc(a), y = nextOcc(b); return (x < 0 ? 999 : a.occ[x].day) - (y < 0 ? 999 : b.occ[y].day); });
}
const activeCount = () => ['when', 'place', 'cat', 'set'].filter((k) => S.f[k]).length + ['free', 'fam', 'rain'].filter((k) => S.f[k]).length + (S.f.q ? 1 : 0);
function filterChips() {
  const f = S.f;
  const c = (k, v, label, icon) => `<button class="chip" data-a="filt" data-k="${k}" data-v="${v}" aria-pressed="${k === 'when' || k === 'set' ? f[k] === v : !!f[k]}">${icon ? ic(icon, 's') : ''}${label}</button>`;
  return `<div class="chips">${c('when', 'heute', 'Heute', 'sun')}${c('when', 'morgen', 'Morgen')}${c('when', 'wochenende', 'Wochenende')}${c('when', 'woche', 'Diese Woche')}${c('free', 1, 'Kostenlos', 'wallet')}${c('fam', 1, 'Für Familien', 'baby')}${c('rain', 1, 'Bei Regen', 'cloud-rain')}${c('set', 'outdoor', 'Outdoor', 'route')}${c('set', 'indoor', 'Indoor', 'house')}</div>`;
}

// ───────────────────────── Gast-Ansichten ─────────────────────────
const V = {};
V.home = () => {
  const soon = visible().filter((o) => o.type === 'experience').sort((a, b) => a.occ[nextOcc(a)]?.day - b.occ[nextOcc(b)]?.day).slice(0, 6);
  const meet = visible().filter((o) => o.type === 'meetup').slice(0, 4);
  return { top: `<div class="logo">${logo()}Allgäu Offline Club</div>`, body: `
  <section class="hero"><img src="img/hero-wandergruppe.jpg" alt="Gruppe beim Wandern in den Bergen">
    <h2>Das echte Leben wartet draußen.</h2><p>Entdecke besondere Erlebnisse, gemeinsame Aktivitäten und neue Menschen in deiner Nähe.</p>
    <button class="search" data-a="tab" data-n="explore">${ic('search')} Was möchtest du erleben?</button>
    <span class="tiny" style="opacity:.75;margin-top:10px">Beispielbild aus dem Designentwurf</span></section>
  <div class="trust"><div>${ic('shield-check', 's')}<b>Geprüfte Gastgeber</b>Nachweise im angegebenen Umfang geprüft</div><div>${ic('wallet', 's')}<b>Ohne Vorkasse</b>Du zahlst direkt beim Veranstalter</div><div>${ic('users', 's')}<b>Kleine Gruppen</b>Persönlich, nah und echt</div></div>
  <div class="chips">${[['heute', 'Heute', 'sun'], ['morgen', 'Morgen', 'calendar'], ['wochenende', 'Wochenende', 'calendar-days']].map(([v, l, i]) => `<button class="chip" data-a="quick" data-k="when" data-v="${v}">${ic(i, 's')}${l}</button>`).join('')}<button class="chip" data-a="quick" data-k="free" data-v="1">${ic('wallet', 's')}Kostenlos</button><button class="chip" data-a="quick" data-k="fam" data-v="1">${ic('baby', 's')}Für Familien</button><button class="chip" data-a="quick" data-k="rain" data-v="1">${ic('cloud-rain', 's')}Bei Regen</button></div>
  <div class="sec-h"><h2>Bald im Allgäu</h2><button class="link" data-a="tab" data-n="explore">Alle ansehen</button></div>
  <div class="hscroll">${soon.map(offerCard).join('')}</div>
  <div class="sec-h"><h2>Kostenlos gemeinsam</h2><button class="link" data-a="tab" data-n="meetups">Alle Treffen</button></div>
  <div class="hscroll">${meet.map(offerCard).join('')}</div>
  <div class="sec-h"><h2>Kategorien</h2></div>
  <div class="cats">${CATS.slice(0, 8).map(([c, i]) => `<button data-a="cat" data-v="${esc(c)}">${ic(i)}${esc(c)}</button>`).join('')}</div>
  <div class="cta"><h3>Teile, was du liebst.</h3><p class="small" style="margin:0 0 14px;opacity:.9">Biete Erlebnisse an – kostenlos in Phase 1, ohne Provision. Die Bezahlung läuft direkt zwischen dir und deinen Gästen.</p><button class="btn light" data-a="becomeHost">Gastgeber werden ${ic('arrow-right', 's')}</button></div>
  <div class="foot">Klick-Prototyp der App mit den Demo-Inhalten. Nichts wird gespeichert, versendet oder bezahlt – alles bleibt auf diesem Gerät.<br><button class="link" data-a="resetAll">Prototyp zurücksetzen</button></div>` };
};
V.explore = () => {
  const f = S.f;
  const places = Object.keys(PLACES);
  return { top: `<h1>Erlebnisse entdecken</h1>`, body: `
  <label class="sbox">${ic('search', 's')}<input id="q" type="search" placeholder="Suche, z. B. Wandern, Kaffee …" value="${esc(f.q)}" data-in="q" enterkeyhint="search"></label>
  <div class="selrow"><select class="in" id="fplace" data-ch="place" aria-label="Ort"><option value="">Ganzes Allgäu</option>${places.map((p) => `<option ${f.place === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
  <select class="in" id="fcat" data-ch="cat" aria-label="Kategorie"><option value="">Alle Kategorien</option>${CATS.map(([c]) => `<option ${f.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
  ${filterChips()}
  <div class="seg">${[['list', 'Liste', 'list'], ['map', 'Karte', 'map'], ['cal', 'Kalender', 'calendar']].map(([v, l, i]) => `<button data-a="view" data-v="${v}" aria-pressed="${f.view === v}">${ic(i, 's')}${l}</button>`).join('')}</div>
  <div id="results">${results()}</div>` };
};
function results() {
  const list = filtered(), f = S.f;
  const main = f.view === 'list' ? (list.length ? `<div class="list">${list.map(offerCard).join('')}</div>` : emptyFilter()) : f.view === 'map' ? mapView(list) : calView(list);
  return `<div class="count row between"><span>${list.length} ${list.length === 1 ? 'Angebot' : 'Angebote'}${activeCount() ? ` · ${activeCount()} ${activeCount() === 1 ? 'Filter' : 'Filter'} aktiv` : ''}</span>${activeCount() ? '<button class="link" data-a="clearF">Filter löschen</button>' : ''}</div>${main}`;
}
const emptyFilter = () => `<div class="empty">${ic('search')}<b>Keine passenden Angebote</b><p class="small">Versuche es mit weniger Filtern oder einem anderen Zeitraum.</p><button class="btn sec sm" data-a="clearF">Filter zurücksetzen</button></div>`;
function mapView(list) {
  const B = { s: 47.36, n: 48.03, w: 9.95, e: 10.86 };
  const X = (lng) => ((lng - B.w) / (B.e - B.w)) * 400, Y = (lat) => ((B.n - lat) / (B.n - B.s)) * 500;
  const selList = S.mapSel ? list.filter((o) => o.place === S.mapSel) : [];
  const groups = {};
  list.forEach((o) => { const k = o.place; (groups[k] = groups[k] || []).push(o); });
  const towns = Object.entries(PLACES).map(([n, [la, ln]]) => `<circle cx="${X(ln)}" cy="${Y(la)}" r="2.5" fill="#8a9384"/><text x="${X(ln) + 5}" y="${Y(la) + 12}" font-size="10.5" fill="#5b655e" style="paint-order:stroke;stroke:#e7eee2;stroke-width:3px">${esc(n.replace(' (Allgäu)', ''))}</text>`).join('');
  const pins = Object.values(groups).map((g) => { const o = g[0]; const x = X(o.lng), y = Y(o.lat); const on = S.mapSel === o.place; const lbl = g.length > 1 ? g.length + ' Angebote' : (o.price ? money(o.price) : 'Kostenlos'); const w = lbl.length * 6.6 + 18; return `<g class="pin" data-a="pin" data-id="${esc(o.place)}" transform="translate(${x} ${y})"><path d="M0 0 l-6 -9 h12z" fill="${on ? '#c2553f' : '#24473a'}"/><rect x="${-w / 2}" y="-31" width="${w}" height="23" rx="11.5" fill="${on ? '#c2553f' : '#24473a'}"/><text y="-15.5" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${esc(lbl)}</text></g>`; }).join('');
  return `<div class="mapbox"><svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Schematische Karte des Allgäus">
    <rect width="400" height="500" fill="#e7eee2"/><path d="M0 420 L40 380 L80 405 L120 360 L160 400 L200 352 L240 392 L290 350 L330 396 L370 362 L400 384 L400 500 L0 500Z" fill="#cfdcc7"/><path d="M0 455 L50 425 L100 448 L150 418 L210 450 L260 420 L320 452 L400 428 L400 500 L0 500Z" fill="#b8c9ad"/>
    <ellipse cx="${X(10.71)}" cy="${Y(47.62)}" rx="14" ry="26" fill="#bcd4dc" transform="rotate(-12 ${X(10.71)} ${Y(47.62)})"/><text x="${X(10.71) + 14}" y="${Y(47.64)}" font-size="9.5" fill="#557a86" font-style="italic">Forggensee</text>
    <path d="M0 330 Q30 300 18 270 L0 262Z" fill="#bcd4dc"/><text x="4" y="318" font-size="9.5" fill="#557a86" font-style="italic">Bodensee</text>${towns}${pins}</svg></div>
    ${selList.length ? `<div class="list">${selList.map(offerCard).join('')}</div>` : `<p class="count" style="padding:10px 16px 24px">Tippe auf eine Markierung. Schematische Karte ohne Drittanbieter – keine Cookies, kein Tracking.</p>`}`;
}
function calView(list) {
  const base = today0(); base.setDate(1); base.setMonth(base.getMonth() + S.calMonth);
  const first = (base.getDay() + 6) % 7;
  const daysIn = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const offs = (dnum) => list.filter((o) => o.occ.some((c) => c.day === dnum && c.st !== 'cancelled'));
  let cells = '';
  for (let k = 0; k < first; k++) cells += '<button class="out" disabled></button>';
  for (let d = 1; d <= daysIn; d++) {
    const dt = new Date(base.getFullYear(), base.getMonth(), d);
    const dn = Math.round((dt - today0()) / 864e5);
    const os = offs(dn);
    const cls = [os.length ? (os.every((o) => o.price === 0) ? 'has free' : 'has') : '', dn === 0 ? 'today' : ''].join(' ');
    cells += `<button class="${cls}" ${dn < 0 ? 'disabled style="color:#b9b4a8"' : ''} data-a="calDay" data-v="${dn}" aria-pressed="${S.calDay === dn}" aria-label="${d}. ${MONL[base.getMonth()]}, ${os.length} Angebote">${d}</button>`;
  }
  const day = S.calDay ?? null;
  const dayList = day === null ? [] : offs(day);
  return `<div class="card cal"><div class="row between" style="margin-bottom:8px"><button class="ib" data-a="calM" data-v="-1" ${S.calMonth <= 0 ? 'disabled' : ''} aria-label="Vorheriger Monat">${ic('chevron-left')}</button><b>${MONL[base.getMonth()]} ${base.getFullYear()}</b><button class="ib" data-a="calM" data-v="1" aria-label="Nächster Monat">${ic('chevron-right')}</button></div>
    <div class="gr">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((w) => `<span>${w}</span>`).join('')}${cells}</div>
    <div class="row tiny muted" style="margin-top:8px;gap:14px"><span class="row" style="gap:5px"><i style="width:8px;height:8px;border-radius:50%;background:var(--olive)"></i>Erlebnisse</span><span class="row" style="gap:5px"><i style="width:8px;height:8px;border-radius:50%;background:#c98d3a"></i>nur kostenlose Treffen</span></div></div>
    ${day === null ? '<p class="count" style="padding:12px 16px 24px">Tippe auf einen Tag mit Punkt.</p>' : `<div class="sec-h"><h2>${fDay(day)}</h2></div>${dayList.length ? `<div class="list" style="padding-top:0">${dayList.map(offerCard).join('')}</div>` : '<p class="count" style="padding:0 16px 24px">An diesem Tag gibt es keine passenden Angebote.</p>'}`}`;
}
V.meetups = () => {
  const list = visible().filter((o) => o.type === 'meetup');
  return { top: '<h1>Gemeinsam treffen</h1>', body: `<div class="pad"><div class="note">${ic('users', 's')}<span>Kostenlose Treffen von Menschen aus der Region – ohne kommerzielle Absicht. Zum Mitmachen brauchst du ein bestätigtes Konto, damit alle wissen, mit wem sie sich treffen.</span></div></div>
  <div class="list" style="padding-top:0">${list.map(offerCard).join('')}</div>
  <div class="pad"><button class="btn sec w" data-a="newMeetup">${ic('plus', 's')} Eigenes Treffen vorschlagen</button></div>` };
};
V.favs = () => {
  const list = S.favs.map(offer).filter((o) => o && o.status === 'published');
  return { top: '<h1>Merkliste</h1>', body: list.length ? `<div class="list">${list.map(offerCard).join('')}</div><p class="count" style="padding:0 16px 20px">Die Merkliste liegt nur auf diesem Gerät – ohne Konto, ohne Tracking.</p>` : `<div class="empty">${ic('heart')}<b>Noch nichts gemerkt</b><p class="small">Tippe auf das Herz bei einem Angebot, um es hier zu sammeln.</p><button class="btn sec sm" data-a="tab" data-n="explore">Erlebnisse entdecken</button></div>` };
};
V.account = () => {
  const me = S.me;
  const my = S.res.filter((r) => r.by === 'me').slice().reverse();
  const hostMe = S.hosts.find((h) => h.id === 'me');
  let head;
  if (!me) head = `<div class="card pad"><h2 style="font-size:22px;margin-bottom:6px">Willkommen!</h2><p class="small muted" style="margin:0 0 12px">Für Erlebnisse brauchst du kein Konto – du bestätigst einfach per E-Mail. Für kostenlose Treffen und deinen Gastgeber-Bereich legst du ein Konto an.</p><button class="btn w" data-a="sheet" data-n="register">Kostenlos registrieren</button></div>`;
  else head = `<div class="card pad row"><span class="av">${esc(initials(me.name))}</span><div style="flex:1"><b>${esc(me.name)}</b><div class="small muted">${esc(me.email)}</div>${me.verified ? '<span class="tag good" style="margin-top:4px">E-Mail bestätigt</span>' : '<span class="tag amber" style="margin-top:4px">E-Mail noch nicht bestätigt</span>'}</div></div>${me.verified ? '' : `<div class="note" style="margin-top:10px">${ic('mail', 's')}<span>Wir haben dir einen Bestätigungslink geschickt. <button class="link" data-a="inbox">Zum Demo-Postfach</button></span></div>`}`;
  return { top: '<h1>Mein Konto</h1>', body: `<div class="pad">${head}</div>
  <div class="sec-h" style="padding-top:6px"><h2>Meine Reservierungen</h2></div>
  <div class="pad" style="padding-top:0">${my.length ? `<div class="card">${my.map((r) => { const o = offer(r.offer); const c = o.occ[r.occ]; return `<button class="li" data-a="go" data-n="myres" data-id="${r.code}"><span class="th ph">${pic(o.img[0])}</span><span class="tx"><b>${esc(o.title)}</b><span>${fOcc(c)} · ${r.seats} ${r.seats === 1 ? 'Person' : 'Personen'}</span></span>${resTag(r, o)}</button>`; }).join('')}</div>` : `<div class="card empty" style="padding:24px">${ic('ticket')}<b>Noch keine Reservierungen</b><p class="small">Wenn du ein Erlebnis reservierst, erscheint es hier.</p></div>`}</div>
  <div class="sec-h"><h2>Gastgeber</h2></div>
  <div class="pad" style="padding-top:0">${hostMe ? `<div class="card pad"><div class="row between"><b>${esc(hostMe.name)}</b>${hostTag(hostMe.status)}</div><p class="small muted" style="margin:6px 0 12px">${{ approved: 'Dein Profil ist freigegeben. Du kannst Erlebnisse veröffentlichen.', draft: 'Du organisierst kostenlose Treffen. Für bezahlte Erlebnisse: Gastgeber werden.', changes: 'Das Prüfteam bittet um Änderungen.' }[hostMe.status] || 'Dein Profil wird geprüft. Angebote kannst du schon vorbereiten.'}</p><button class="btn sec w" data-a="asHost">Zum Gastgeber-Bereich</button></div>` : `<div class="card pad"><p class="small" style="margin:0 0 12px">Du möchtest selbst Erlebnisse anbieten? Registrierung in 4 Schritten, Prüfung durch unser Team.</p><button class="btn sec w" data-a="becomeHost">Gastgeber werden</button></div>`}</div>
  <div class="sec-h"><h2>Datenschutz</h2></div>
  <div class="pad" style="padding-top:0"><div class="card pad small"><label class="chk"><input type="checkbox" id="nl" data-a="nl" ${me?.nl ? 'checked' : ''} ${me ? '' : 'disabled'}><span>Newsletter mit neuen Erlebnissen (freiwillig, getrennt von der Registrierung, jederzeit abbestellbar)</span></label><p class="muted" style="margin:0">Kein Tracking, keine Werbe-Cookies. In der echten App: Datenexport und Konto löschen.</p>${me ? '<button class="btn ghost sm" data-a="logout">Abmelden</button>' : ''}</div></div>
  <div class="foot"><button class="link" data-a="resetAll">Prototyp zurücksetzen</button></div>` };
};
const resTag = (r, o) => r.status === 'pending' ? '<span class="tag amber">Bestätigung offen</span>' : r.status === 'cancelled' ? '<span class="tag bad">Storniert</span>' : o.occ[r.occ].st === 'cancelled' ? '<span class="tag bad">Termin abgesagt</span>' : '<span class="tag good">Reserviert</span>';
const hostTag = (s) => ({ approved: '<span class="tag good">Geprüft</span>', submitted: '<span class="tag amber">In Prüfung</span>', changes: '<span class="tag sand">Änderungen erbeten</span>', rejected: '<span class="tag bad">Abgelehnt</span>', draft: '<span class="tag sand">Entwurf</span>' }[s] || '');

V.detail = (p) => {
  const o = offer(p.id);
  if (!o) return { top: '<h1>Nicht gefunden</h1>', body: '<div class="empty">Dieses Angebot gibt es nicht mehr.</div>' };
  const preview = o.status !== 'published';
  const fav = S.favs.includes(o.id);
  const h = hostOf(o);
  const occs = o.occ.map((c, i) => ({ c, i })).filter(({ c }) => c.day >= 0);
  const diff = { easy: 'Leicht', medium: 'Mittel', hard: 'Anspruchsvoll' }[o.diff];
  return {
    top: `<button class="ib" data-a="back" aria-label="Zurück">${ic('chevron-left')}</button><h1>${esc(o.title)}</h1><button class="ib" data-a="fav" data-id="${esc(o.id)}" aria-pressed="${fav}" aria-label="Merken" style="${fav ? 'color:#c2553f' : ''}">${ic('heart')}</button>`,
    body: `${preview ? `<div class="note" style="border-radius:0">${ic('eye', 's')}<span><b>Vorschau</b> – noch nicht öffentlich (${o.status === 'draft' ? 'Entwurf' : 'in Prüfung'}).</span></div>` : ''}
    <div style="position:relative"><div class="gal" data-gal>${o.img.map((s, k) => `<div class="ph">${pic(s, o.alt?.[k])}${s.startsWith('img/') || s.startsWith('data:') ? bsp : ''}</div>`).join('')}</div>${o.img.length > 1 ? `<div class="dots">${o.img.map((_, k) => `<i class="${k ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>
    <div class="dh"><div class="row wrap" style="gap:6px"><span class="tag">${esc(o.cat)}</span>${o.type === 'meetup' ? '<span class="tag sand">Kostenloses Treffen</span>' : ''}<span class="tag ink">Demo</span></div>
      <h1>${esc(o.title)}</h1><div class="row muted small">${ic('map-pin', 's')}${esc(o.place)} · ${esc(o.mp)}</div></div>
    <div class="facts"><div>${ic('clock', 's')}${Math.floor(o.dur / 60) ? Math.floor(o.dur / 60) + ' Std. ' : ''}${o.dur % 60 ? (o.dur % 60) + ' Min.' : ''}</div><div>${ic('euro', 's')}${o.price ? money(o.price) + ' p. P.' : 'Kostenlos'}</div>${diff ? `<div>${ic('route', 's')}${diff}</div>` : ''}<div>${ic(o.setting === 'indoor' ? 'house' : 'sun', 's')}${{ indoor: 'Drinnen', outdoor: 'Draußen', mixed: 'Drinnen & draußen' }[o.setting] || ''}</div>${o.fam ? `<div>${ic('baby', 's')}Familienfreundlich</div>` : ''}${o.minAge ? `<div>${ic('user', 's')}Ab ${o.minAge} Jahren</div>` : ''}${o.rain ? `<div>${ic('cloud-rain', 's')}Auch bei Regen</div>` : ''}</div>
    ${o.price ? `<div class="pad" style="padding-block:4px"><div class="note">${ic('wallet', 's')}<span><b>Die Bezahlung erfolgt direkt beim Veranstalter.</b> Über diese Plattform wird keine Zahlung abgewickelt. ${esc(o.pt || '')}</span></div></div>` : ''}
    <div class="blk"><h2>Darum geht's</h2>${String(o.d).split(/\n+/).map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    ${o.inc?.length ? `<div class="blk"><h2>Inklusive</h2><ul class="ul">${o.inc.map((x) => `<li>${ic('check')}${esc(x)}</li>`).join('')}</ul></div>` : ''}
    ${o.bring?.length ? `<div class="blk"><h2>Bitte mitbringen</h2><ul class="ul">${o.bring.map((x) => `<li>${ic('check')}${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <div class="blk"><h2>Termine</h2>${occs.length ? `<div class="card">${occs.map(({ c, i }) => { const a = avail(o, i); const d = dayDate(c.day); return `<div class="occ"><div class="d"><small>${WD[d.getDay()]}</small><b>${d.getDate()}</b><small>${MON[d.getMonth()]}</small></div><div style="flex:1"><b class="small">${c.t}–${c.te} Uhr</b><div class="row wrap" style="gap:4px;margin-top:4px">${statusTags(o, i)}</div><div class="tiny muted" style="margin-top:4px">${a.taken} von ${c.max} Plätzen vergeben · ab ${c.min} Personen</div></div></div>`; }).join('')}</div>` : '<p class="muted">Derzeit keine Termine.</p>'}
      <p class="tiny muted" style="margin-top:8px">„Findet statt“ heißt: die Mindestzahl ist erreicht oder der Gastgeber hat bestätigt. Wird sie bis zur Entscheidungsfrist nicht erreicht, wird automatisch abgesagt und alle werden informiert.</p></div>
    <div class="blk"><h2>${o.type === 'meetup' ? 'Organisiert von' : 'Dein Gastgeber'}</h2><div class="card host"><span class="av">${esc(initials(o.host))}</span><div style="flex:1"><b>${esc(o.host)}</b><div class="small muted">${esc(o.hostTag)}</div>${(o.owner === 'other' || h?.status === 'approved') && o.type === 'experience' ? `<span class="tag good" style="margin-top:4px">${ic('badge-check', 's')}Geprüft</span>` : ''}</div></div>${h?.scope ? `<p class="tiny muted" style="margin-top:6px">Geprüft: ${esc(h.scope)}.</p>` : ''}<p class="tiny muted">Noch keine Bewertungen – wir zeigen keine erfundenen Sterne.</p></div>
    ${o.cp ? `<div class="blk"><h2>Stornierung</h2><p class="small">${esc(o.cp)}</p></div>` : ''}
    <div class="blk row wrap"><button class="btn sec sm" data-a="shareInfo">${ic('share-2', 's')}Teilen</button><button class="btn ghost sm" data-a="sheet" data-n="report" data-id="${esc(o.id)}">${ic('flag', 's')}Inhalt melden</button></div><div style="height:10px"></div>`,
    after: preview ? '' : `<div class="sticky"><div class="p"><b>${o.price ? money(o.price) : 'Kostenlos'}</b><span class="tiny muted">${o.price ? 'p. P. · Zahlung vor Ort' : 'Kostenloses Treffen'}</span></div><button class="btn" data-a="book" data-id="${esc(o.id)}" ${occs.some(({ i }) => avail(o, i).bookable) ? '' : 'disabled'}>${o.type === 'meetup' ? 'Teilnehmen' : 'Platz reservieren'}</button></div>`,
  };
};
V.myres = (p) => {
  const r = S.res.find((x) => x.code === p.id);
  if (!r) return { top: '<h1>Reservierung</h1>', body: '<div class="empty">Nicht gefunden.</div>' };
  const o = offer(r.offer), c = o.occ[r.occ], a = avail(o, r.occ);
  return {
    top: `<button class="ib" data-a="back" aria-label="Zurück">${ic('chevron-left')}</button><h1>Deine Reservierung</h1>`,
    body: `<div class="pad stack"><div class="card" style="overflow:hidden"><div class="ph" style="aspect-ratio:16/8">${pic(o.img[0])}</div><div class="pad"><div class="row between"><span class="small muted">Code <span class="code">${r.code}</span></span>${resTag(r, o)}</div><h2 style="font-size:22px;margin:8px 0 4px">${esc(o.title)}</h2>
      <dl class="sum" style="margin-top:12px"><dt>Termin</dt><dd>${fOcc(c)}</dd><dt>Treffpunkt</dt><dd>${esc(o.mp)}</dd><dt>Personen</dt><dd>${r.seats}</dd><dt>Preis</dt><dd>${r.price ? money(r.price * r.seats) + ' (vor Ort)' : 'Kostenlos'}</dd><dt>Status Termin</dt><dd>${c.st === 'cancelled' ? 'Abgesagt' : a.exec === 'confirmed' || a.exec === 'guaranteed' || a.exec === 'min' ? 'Findet statt' : 'Noch ' + a.missing + ' bis Mindestzahl'}</dd></dl></div></div>
      ${c.st === 'cancelled' ? `<div class="note red">${ic('info', 's')}<span>Der Gastgeber hat abgesagt: „${esc(c.reason || '')}“</span></div>` : ''}
      ${r.status === 'pending' ? `<div class="note">${ic('mail', 's')}<span>Bitte bestätige deine E-Mail-Adresse – sonst werden die Plätze nach 30 Minuten wieder freigegeben. <button class="link" data-a="inbox">Zum Demo-Postfach</button></span></div>` : ''}
      ${r.price ? `<div class="note">${ic('wallet', 's')}<span>Die Bezahlung erfolgt direkt beim Veranstalter. Diese Reservierung ist keine Zahlungsbestätigung.</span></div>` : ''}
      ${r.status !== 'cancelled' && c.st !== 'cancelled' ? `<button class="btn sec w" data-a="sheet" data-n="cancelRes" data-id="${r.code}">Reservierung stornieren</button>` : ''}
      <button class="btn ghost w" data-a="open" data-id="${esc(o.id)}">Zum Angebot</button></div>`,
  };
};

// ───────────────────────── Gastgeber-Ansichten ─────────────────────────
const persona = () => S.hosts.find((h) => h.id === S.persona) || S.hosts[0];
const myOffers = () => S.offers.filter((o) => o.owner === S.persona);
const OST = { draft: ['Entwurf', 'sand'], pending_review: ['In Prüfung', 'amber'], published: ['Veröffentlicht', 'good'], changes: ['Änderungen erbeten', 'sand'], rejected: ['Abgelehnt', 'bad'] };
const oTag = (s) => `<span class="tag ${OST[s]?.[1] || ''}">${OST[s]?.[0] || s}</span>`;
function hostTop(title) {
  const me = S.hosts.find((h) => h.id === 'me');
  return `<h1>${title}</h1>${me ? `<select class="in" style="width:auto;min-height:40px;padding:6px 8px;font-size:14px" data-ch="persona" aria-label="Gastgeber wählen"><option value="johannes" ${S.persona === 'johannes' ? 'selected' : ''}>Johannes</option><option value="me" ${S.persona === 'me' ? 'selected' : ''}>Du</option></select>` : ''}`;
}
V.dash = () => {
  const h = persona();
  const os = myOffers();
  const occs = [];
  os.filter((o) => o.status === 'published').forEach((o) => o.occ.forEach((c, i) => { if (c.day >= 0 && c.st !== 'cancelled') occs.push({ o, c, i }); }));
  occs.sort((a, b) => a.c.day - b.c.day || a.c.t.localeCompare(b.c.t));
  const seats14 = occs.filter((x) => x.c.day <= 14).reduce((s, x) => s + avail(x.o, x.i).taken, 0);
  const noMin = occs.filter((x) => ['open'].includes(avail(x.o, x.i).exec)).length;
  return { top: hostTop('Gastgeber-Bereich'), body: `
  <div class="welcome"><img src="img/sonnenaufgang-gruppe.jpg" alt=""><h2>Willkommen zurück, ${esc(h.id === 'me' ? S.me?.name?.split(' ')[0] || 'du' : 'Johannes')}!</h2><div class="row wrap"><button class="btn light sm" data-a="newOffer" data-t="experience">${ic('plus', 's')}Neues Erlebnis</button><button class="btn sm" style="background:rgba(255,255,255,.16)" data-a="newOffer" data-t="meetup">${ic('plus', 's')}Kostenloses Treffen</button></div></div>
  ${h.status === 'draft' ? `<div class="pad" style="padding-top:0"><div class="note">${ic('info', 's')}<span>Für kostenlose Treffen brauchst du keine Gastgeber-Prüfung. Für bezahlte Erlebnisse: <button class="link" data-a="becomeHost">Gastgeber werden</button></span></div></div>` : h.status !== 'approved' ? `<div class="pad" style="padding-top:0"><div class="note">${ic('info', 's')}<span>Dein Profil ist <b>in Prüfung</b>. Du kannst Angebote vorbereiten und einreichen – veröffentlicht werden Erlebnisse erst nach der Freigabe.</span></div></div>` : ''}
  <div class="stats"><div class="stat">${ic('users', 's')}<b>${seats14}</b><span>Reservierte Plätze (14 Tage)</span></div><div class="stat">${ic('calendar', 's')}<b>${occs.length}</b><span>Kommende Termine${noMin ? ` · ${noMin} ohne Mindestzahl` : ''}</span></div><div class="stat">${ic('mountain', 's')}<b>${os.filter((o) => o.status === 'published').length}</b><span>Veröffentlichte Angebote</span></div><div class="stat">${ic('message-circle', 's')}<b>0</b><span>Offene Fragen</span></div></div>
  <div class="sec-h"><h2>Nächste Termine</h2></div>
  <div class="pad" style="padding-top:0">${occs.length ? `<div class="card">${occs.slice(0, 6).map(({ o, c, i }) => { const a = avail(o, i); return `<button class="li" data-a="go" data-n="hocc" data-id="${esc(o.id)}" data-i="${i}"><span class="th ph">${pic(o.img[0])}</span><span class="tx"><b>${esc(o.title)}</b><span>${fOcc(c)}</span><span class="bar"><i style="width:${Math.min(100, (a.taken / c.max) * 100)}%"></i></span></span><span class="tag ${a.exec === 'open' ? 'sand' : 'good'}">${a.taken}/${c.max}</span></button>`; }).join('')}</div>` : `<div class="card empty" style="padding:24px">${ic('calendar')}<b>Noch keine Termine</b><p class="small">Lege ein Angebot an und füge Termine hinzu.</p></div>`}</div>
  <p class="foot" style="padding-top:10px">Phase 1: keine Auszahlungen, keine Provision. Reservierungswerte sind keine Umsätze – bezahlt wird vor Ort.</p>` };
};
V.hoffers = () => {
  const os = myOffers();
  return { top: hostTop('Meine Angebote'), body: `<div class="pad row"><button class="btn sm" data-a="newOffer" data-t="experience">${ic('plus', 's')}Erlebnis</button><button class="btn sec sm" data-a="newOffer" data-t="meetup">${ic('plus', 's')}Treffen</button></div>
  <div class="pad" style="padding-top:0">${os.length ? `<div class="card">${os.map((o) => `<button class="li" data-a="go" data-n="hoffer" data-id="${esc(o.id)}"><span class="th ph">${pic(o.img[0])}</span><span class="tx"><b>${esc(o.title || 'Ohne Titel')}</b><span>${o.type === 'meetup' ? 'Treffen' : 'Erlebnis'} · ${o.occ.filter((c) => c.day >= 0).length} Termine</span></span>${oTag(o.status)}</button>`).join('')}</div>` : `<div class="card empty">${ic('mountain')}<b>Noch keine Angebote</b><p class="small">Mit dem Assistenten bist du in 5 Schritten fertig.</p></div>`}</div>` };
};
V.hoffer = (p) => {
  const o = offer(p.id);
  if (!o) return { top: '<h1>–</h1>', body: '' };
  const tab = p.tab || 'termine';
  return {
    top: `<button class="ib" data-a="back" aria-label="Zurück">${ic('chevron-left')}</button><h1>${esc(o.title || 'Neues Angebot')}</h1>`,
    body: `<div class="pad" style="padding-bottom:0"><div class="row wrap">${oTag(o.status)}<span class="small muted">${o.type === 'meetup' ? 'Kostenloses Treffen' : money(o.price) + ' p. P.'}</span></div>
    <div class="seg" style="margin:12px 0 0"><button data-a="htab" data-v="termine" aria-pressed="${tab === 'termine'}">${ic('calendar', 's')}Termine</button><button data-a="htab" data-v="info" aria-pressed="${tab === 'info'}">${ic('pencil', 's')}Angebot</button></div></div>
    ${tab === 'termine' ? `<div class="pad">${o.occ.length ? `<div class="card">${o.occ.map((c, i) => { const a = avail(o, i); return c.day < 0 ? '' : `<button class="li" data-a="go" data-n="hocc" data-id="${esc(o.id)}" data-i="${i}"><span class="tx"><b>${fOcc(c)}</b><span>${a.taken}/${c.max} Plätze · ab ${c.min}</span></span>${c.st === 'cancelled' ? '<span class="tag bad">Abgesagt</span>' : a.exec === 'open' ? '<span class="tag sand">Offen</span>' : '<span class="tag good">Findet statt</span>'}</button>`; }).join('')}</div>` : '<p class="muted small">Noch keine Termine.</p>'}
      <button class="btn sec w" style="margin-top:12px" data-a="sheet" data-n="addOcc" data-id="${esc(o.id)}">${ic('plus', 's')}Termine hinzufügen</button>
      ${o.status === 'published' ? '' : `<div class="note" style="margin-top:12px">${ic('info', 's')}<span>${o.status === 'pending_review' ? 'Das Angebot liegt beim Prüfteam. Wechsle oben auf „Admin“, um die Prüfung selbst durchzuspielen.' : 'Noch nicht eingereicht.'}</span></div>`}</div>`
      : `<div class="pad stack"><div class="card pad small"><dl class="sum"><dt>Kategorie</dt><dd>${esc(o.cat)}</dd><dt>Ort</dt><dd>${esc(o.place)}</dd><dt>Treffpunkt</dt><dd>${esc(o.mp)}</dd><dt>Dauer</dt><dd>${o.dur} Min.</dd><dt>Preis</dt><dd>${money(o.price)}</dd><dt>Bilder</dt><dd>${o.img.length}</dd></dl></div>
      <button class="btn sec w" data-a="wizard" data-id="${esc(o.id)}">${ic('pencil', 's')}Im Assistenten bearbeiten</button><button class="btn ghost w" data-a="open" data-id="${esc(o.id)}">${ic('eye', 's')}${o.status === 'published' ? 'Öffentliche Seite ansehen' : 'Vorschau ansehen'}</button></div>`}`,
  };
};
V.hocc = (p) => {
  const o = offer(p.id), i = +p.i, c = o.occ[i], a = avail(o, i);
  const mine = mineRes(o, i);
  const demo = [];
  let left = c.taken, k = (o.id.length + i) % NAMES.length;
  while (left > 0) { const s = Math.min(left, left > 3 ? 2 : 1); demo.push({ name: NAMES[k % NAMES.length], seats: s }); left -= s; k += 3; }
  return {
    top: `<button class="ib" data-a="back" aria-label="Zurück">${ic('chevron-left')}</button><h1>Termin</h1>`,
    body: `<div class="pad stack"><div class="card pad"><b>${esc(o.title)}</b><div class="small muted">${fOcc(c)} – ${c.te} Uhr · ${esc(o.mp)}</div><div class="row wrap" style="gap:4px;margin-top:8px">${statusTags(o, i)}</div><div class="bar" style="height:8px;margin-top:12px"><i style="width:${Math.min(100, (a.taken / c.max) * 100)}%"></i></div><div class="tiny muted" style="margin-top:6px">${a.taken} von ${c.max} Plätzen · Mindestzahl ${c.min}</div></div>
    ${c.st === 'cancelled' ? `<div class="note red">${ic('info', 's')}<span>Abgesagt: „${esc(c.reason)}“ – alle Teilnehmenden wurden informiert.</span></div>` : `<div class="row">${c.st !== 'confirmed' && !c.g ? `<button class="btn sm" data-a="confirmOcc" data-id="${esc(o.id)}" data-i="${i}">${ic('circle-check', 's')}Durchführung bestätigen</button>` : '<span class="tag good">Durchführung bestätigt</span>'}<button class="btn ghost sm" style="color:var(--danger)" data-a="sheet" data-n="cancelOcc" data-id="${esc(o.id)}" data-i="${i}">Absagen</button></div>`}
    <div class="row between"><h2 style="font-size:21px">Teilnehmende</h2><span class="small muted">${a.taken} Plätze</span></div>
    <div class="card">${mine.map((r) => `<div class="li"><span class="av" style="width:40px;height:40px">${esc(initials(r.name))}</span><span class="tx"><b>${esc(r.name)}</b><span>${esc(r.email)}${r.phone ? ' · ' + esc(r.phone) : ''}${r.note ? ' · „' + esc(r.note) + '“' : ''}</span></span><span class="tag ${r.status === 'pending' ? 'amber' : 'good'}">${r.seats}× ${r.status === 'pending' ? 'unbestätigt' : ''}</span></div>`).join('')}${demo.map((d) => `<div class="li"><span class="av" style="width:40px;height:40px">${esc(initials(d.name))}</span><span class="tx"><b>${esc(d.name)}</b><span>Demo-Teilnehmer</span></span><span class="tag">${d.seats}×</span></div>`).join('')}${!mine.length && !demo.length ? '<div class="empty" style="padding:20px">Noch keine Reservierungen.</div>' : ''}</div>
    <div class="note">${ic('printer', 's')}<span>In der echten App: Teilnehmerliste drucken und als CSV exportieren (geschützt gegen Formel-Injection, im Audit-Log protokolliert).</span></div></div>`,
  };
};
V.hres = () => {
  const ids = myOffers().map((o) => o.id);
  const list = S.res.filter((r) => ids.includes(r.offer)).slice().reverse();
  return { top: hostTop('Reservierungen'), body: `<div class="pad">${list.length ? `<div class="card">${list.map((r) => { const o = offer(r.offer); return `<button class="li" data-a="go" data-n="hocc" data-id="${esc(o.id)}" data-i="${r.occ}"><span class="av" style="width:40px;height:40px">${esc(initials(r.name))}</span><span class="tx"><b>${esc(r.name)} · ${r.seats}×</b><span>${esc(o.title)} · ${fDay(o.occ[r.occ].day)}</span></span>${resTag(r, o)}</button>`; }).join('')}</div>` : `<div class="card empty">${ic('list-checks')}<b>Noch keine neuen Reservierungen</b><p class="small">Tipp: Wechsle oben auf „Gast“ und reserviere die Sonnenaufgangswanderung – sie erscheint dann hier.</p></div>`}
  <p class="tiny muted" style="margin-top:10px">Bestehende Demo-Teilnehmende siehst du direkt im jeweiligen Termin.</p></div>` };
};
V.hmat = () => {
  const os = myOffers().filter((o) => o.status === 'published');
  const o = offer(S.matSel) && offer(S.matSel).owner === S.persona ? offer(S.matSel) : os[0];
  const fmt = S.matFmt || 'feed';
  if (!o) return { top: hostTop('Werbematerial'), body: `<div class="empty">${ic('megaphone')}<b>Noch kein veröffentlichtes Angebot</b><p class="small">Sobald ein Angebot freigegeben ist, erstellst du hier Bilder zum Teilen.</p></div>` };
  const i = nextOcc(o);
  const ratio = { feed: '4/5', story: '9/16', og: '1200/630' }[fmt];
  const text = `${o.title}\n${i >= 0 ? fOcc(o.occ[i]) + ' · ' : ''}${o.place}\n${o.price ? money(o.price) + ' p. P. – Zahlung direkt vor Ort' : 'Kostenlos'}\nJetzt Platz reservieren im Allgäu Offline Club`;
  return { top: hostTop('Werbematerial'), body: `<div class="pad stack">
    <select class="in" data-ch="matSel" aria-label="Angebot">${os.map((x) => `<option value="${esc(x.id)}" ${x.id === o.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>
    <div class="seg" style="margin:0">${[['feed', 'Feed 4:5'], ['story', 'Story 9:16'], ['og', 'Link-Vorschau']].map(([v, l]) => `<button data-a="matFmt" data-v="${v}" aria-pressed="${fmt === v}">${l}</button>`).join('')}</div>
    <div class="share" style="aspect-ratio:${ratio};width:${fmt === 'story' ? '62%' : '100%'}"><div class="ph">${pic(o.img[0])}</div><div class="ov"></div><div class="tx"><span class="tag light" style="background:#fff;color:var(--forest)">${esc(o.cat)}</span><h3>${esc(o.title)}</h3><div class="small">${i >= 0 ? fOcc(o.occ[i]) + ' · ' : ''}${esc(o.place)}</div><div class="row between" style="margin-top:10px"><b>${o.price ? money(o.price) + ' p. P.' : 'Kostenlos'}</b><span class="tiny" style="opacity:.85">allgaeu-offline-club</span></div></div></div>
    <p class="tiny muted">Erstellt aus den echten Angebotsdaten – keine erfundenen Zahlen oder Bewertungen. Herunterladen geht in der echten App.</p>
    <label class="f"><span>Text für Social Media</span><textarea class="in" id="captxt" readonly>${esc(text)}</textarea></label><button class="btn sec w" data-a="copy">${ic('copy', 's')}Text kopieren</button></div>` };
};

// ───────────────────────── Admin-Ansichten ─────────────────────────
const queueHosts = () => S.hosts.filter((h) => h.status === 'submitted');
const queueOffers = () => S.offers.filter((o) => o.status === 'pending_review');
V.adash = () => ({ top: '<h1>Admin</h1>', body: `<div class="pad"><div class="note">${ic('lock', 's')}<span>Nur für das Plattform-Team. Alle Entscheidungen landen im Audit-Log.</span></div></div>
  <div class="stats"><button class="stat" style="text-align:left" data-a="tab" data-n="ahosts"><b>${queueHosts().length}</b><span>Gastgeber zu prüfen</span></button><button class="stat" style="text-align:left" data-a="tab" data-n="aoffers"><b>${queueOffers().length}</b><span>Angebote zu prüfen</span></button><button class="stat" style="text-align:left" data-a="tab" data-n="areports"><b>${S.reports.filter((r) => !r.done).length}</b><span>Offene Meldungen</span></button><div class="stat"><b>${visible().length}</b><span>Veröffentlichte Angebote</span></div></div>
  <div class="sec-h"><h2>Weitere Bereiche</h2></div><div class="pad" style="padding-top:0"><div class="card">${[['tag', 'Kategorien & Orte'], ['users', 'Benutzer & Rollen'], ['qr-code', 'Partner, QR-Codes & Aushänge'], ['house', 'Startseiten-Inhalte'], ['file-text', 'Audit-Log'], ['trash-2', 'Demo-Daten entfernen']].map(([i, l]) => `<div class="li"><span class="tx"><b>${l}</b><span>In der echten App vorhanden</span></span></div>`).join('')}</div></div>
  <div class="foot"><button class="link" data-a="resetAll">Prototyp zurücksetzen</button></div>` });
V.ahosts = () => {
  const list = S.hosts.filter((h) => h.id !== 'johannes');
  return { top: '<h1>Gastgeber prüfen</h1>', body: `<div class="pad">${list.length ? `<div class="card">${list.map((h) => `<button class="li" data-a="go" data-n="ahost" data-id="${h.id}"><span class="av" style="width:42px;height:42px">${esc(initials(h.name))}</span><span class="tx"><b>${esc(h.name)}</b><span>${esc(h.tag || '')} · ${esc(h.place || '')}</span></span>${hostTag(h.status)}</button>`).join('')}</div>` : '<div class="empty">Keine Anfragen.</div>'}<p class="tiny muted" style="margin-top:10px">Tipp: Als Gast „Gastgeber werden“ durchlaufen – deine Anfrage erscheint dann hier.</p></div>` };
};
V.ahost = (p) => {
  const h = S.hosts.find((x) => x.id === p.id);
  const allOk = h.docs.length && h.docs.every((d) => d.st === 'ok');
  return {
    top: `<button class="ib" data-a="back" aria-label="Zurück">${ic('chevron-left')}</button><h1>Gastgeber prüfen</h1>`,
    body: `<div class="pad stack"><div class="card pad"><div class="row between"><b>${esc(h.name)}</b>${hostTag(h.status)}</div><div class="small muted">${esc(h.tag || '')} · ${esc(h.place || '')} · ${esc(h.type || '')}</div><p class="small" style="margin:10px 0 0">${esc(h.bio || '')}</p></div>
    <h2 style="font-size:21px">Nachweise</h2><div class="card">${h.docs.map((d, k) => `<div class="li"><span class="tx"><b>${esc(d.t)}</b><span>${esc(d.f)} · geschützt gespeichert</span></span>${d.st === 'ok' ? '<span class="tag good">Akzeptiert</span>' : d.st === 'no' ? '<span class="tag bad">Abgelehnt</span>' : `<button class="btn sec sm" data-a="doc" data-id="${h.id}" data-k="${k}" data-v="ok">Akzeptieren</button><button class="btn ghost sm" data-a="doc" data-id="${h.id}" data-k="${k}" data-v="no" style="color:var(--danger)">Ablehnen</button>`}</div>`).join('')}</div>
    <p class="tiny muted">Dokumente sind nur für Admins abrufbar, jeder Abruf wird protokolliert.</p>
    ${h.status === 'submitted' ? `<form data-form="reviewHost" data-id="${h.id}"><label class="f"><span>Geprüfter Umfang (wird öffentlich angezeigt)</span><input class="in" id="scope" name="scope" placeholder="z. B. Identität und Gewerbeanmeldung geprüft"></label><div class="err" id="e-scope"></div>
      <div class="row wrap"><button class="btn" name="d" value="approve" ${allOk ? '' : 'disabled'}>Freigeben</button><button class="btn sec" name="d" value="changes">Änderungen erbitten</button></div>${allOk ? '' : '<p class="hint">Freigabe erst, wenn alle Nachweise akzeptiert sind.</p>'}</form>` : ''}</div>`,
  };
};
V.aoffers = () => {
  const list = queueOffers();
  const done = S.offers.filter((o) => o.reviewed);
  return { top: '<h1>Angebote prüfen</h1>', body: `<div class="pad">${list.length ? `<div class="card">${list.map((o) => `<button class="li" data-a="go" data-n="aoffer" data-id="${esc(o.id)}"><span class="th ph">${pic(o.img[0])}</span><span class="tx"><b>${esc(o.title)}</b><span>${esc(o.host)}</span></span>${oTag(o.status)}</button>`).join('')}</div>` : `<div class="card empty">${ic('circle-check')}<b>Alles geprüft</b><p class="small">Neue Angebote von Gastgebern erscheinen hier.</p></div>`}
  ${done.length ? `<div class="sec-h" style="padding-inline:0"><h2>Zuletzt entschieden</h2></div><div class="card">${done.map((o) => `<button class="li" data-a="open" data-id="${esc(o.id)}"><span class="tx"><b>${esc(o.title)}</b><span>${esc(o.host)}</span></span>${oTag(o.status)}</button>`).join('')}</div>` : ''}</div>` };
};
V.aoffer = (p) => {
  const o = offer(p.id), h = hostOf(o);
  const checks = [['Titel, Kategorie und Beschreibung', o.title.length >= 5 && o.d.length >= 60], ['Öffentlicher Treffpunkt', o.mp.length >= 5], ['Mindestens ein Termin', o.occ.length > 0], ...(o.type === 'experience' ? [['Preis, Zahlungs- und Stornobedingungen', o.price >= 100 && !!o.pt && !!o.cp], ['Mindestens ein Foto', o.img.length > 0 && !o.img[0].startsWith('illustration:')]] : [])];
  const blocked = o.type === 'experience' && h?.status !== 'approved';
  return {
    top: `<button class="ib" data-a="back" aria-label="Zurück">${ic('chevron-left')}</button><h1>Angebot prüfen</h1>`,
    body: `<div class="pad stack"><div class="card" style="overflow:hidden"><div class="ph" style="aspect-ratio:16/8">${pic(o.img[0])}</div><div class="pad"><b>${esc(o.title)}</b><div class="small muted">${esc(o.host)} · ${hostTag(h?.status)}</div><p class="small">${esc(o.sd)}</p><button class="btn ghost sm" data-a="open" data-id="${esc(o.id)}">${ic('eye', 's')}Vorschau</button></div></div>
    <div class="card pad"><ul class="ul">${checks.map(([l, ok]) => `<li style="color:${ok ? 'inherit' : 'var(--danger)'}">${ic(ok ? 'check' : 'x')}${l}</li>`).join('')}</ul></div>
    ${blocked ? `<div class="note red">${ic('triangle-alert', 's')}<span>Der Gastgeber ist noch nicht freigegeben. Erlebnisse können erst nach der Gastgeber-Prüfung veröffentlicht werden.</span></div>` : ''}
    <div class="row wrap"><button class="btn" data-a="reviewOffer" data-id="${esc(o.id)}" data-v="publish" ${blocked || !checks.every((c) => c[1]) ? 'disabled' : ''}>Veröffentlichen</button><button class="btn sec" data-a="reviewOffer" data-id="${esc(o.id)}" data-v="changes">Änderungen erbitten</button></div></div>`,
  };
};
V.areports = () => ({ top: '<h1>Meldungen</h1>', body: `<div class="pad">${S.reports.length ? `<div class="card">${S.reports.map((r, k) => `<div class="li"><span class="tx"><b>${esc(offer(r.offer)?.title)}</b><span>${esc(r.reason)}${r.text ? ' – „' + esc(r.text) + '“' : ''}</span></span>${r.done ? '<span class="tag good">Erledigt</span>' : `<button class="btn sec sm" data-a="repDone" data-k="${k}">Erledigt</button>`}</div>`).join('')}</div>` : `<div class="card empty">${ic('flag')}<b>Keine Meldungen</b><p class="small">Melde als Gast einen Inhalt („Inhalt melden“ auf der Detailseite) – er erscheint dann hier.</p></div>`}</div>` });
V.amails = () => ({ top: '<h1>E-Mail-Protokoll</h1>', body: `<div class="pad"><div class="note">${ic('info', 's')}<span>Im Prototyp wird nichts versendet. Status: „nur protokolliert“. In der echten App erscheinen Mails hier als „versendet“, sobald ein Mailanbieter eingerichtet ist.</span></div></div>${mailList(S.mails)}` });

// ───────────────────────── Postfach ─────────────────────────
const mailList = (ms) => ms.length ? `<div>${ms.map((m) => `<button class="mail ${m.read ? '' : 'unread'}" data-a="go" data-n="mail" data-id="${m.id}"><div class="tiny muted">an ${esc(m.to)} · ${m.at}</div><b>${esc(m.subj)}</b></button>`).join('')}</div>` : `<div class="empty">${ic('inbox')}<b>Noch keine E-Mails</b><p class="small">Reserviere etwas oder registriere dich – die Mails erscheinen hier.</p></div>`;
V.inbox = () => ({ top: `<button class="ib" data-a="back" aria-label="Zurück">${ic('chevron-left')}</button><h1>Demo-Postfach</h1>`, body: `<div class="pad"><div class="note">${ic('mail', 's')}<span>Simuliertes Postfach: So sähen die E-Mails aus, die die App verschickt. Im Prototyp wird nichts wirklich versendet.</span></div></div>${mailList(S.mails)}` });
V.mail = (p) => {
  const m = S.mails.find((x) => String(x.id) === String(p.id));
  if (!m) return { top: '<h1>E-Mail</h1>', body: '' };
  if (!m.read) { m.read = true; save(); }
  return { top: `<button class="ib" data-a="back" aria-label="Zurück">${ic('chevron-left')}</button><h1>E-Mail</h1>`, body: `<div class="pad"><div class="tiny muted">Von: Allgäu Offline Club · An: ${esc(m.to)} · ${m.at}</div><h2 style="font-size:22px;margin:6px 0 14px">${esc(m.subj)}</h2><div class="mailbody">${m.lines.map((l) => `<p>${esc(l)}</p>`).join('')}${m.action ? `<button class="btn w" style="margin-top:6px" data-a="${m.action.a}" data-id="${esc(m.action.id)}">${esc(m.action.label)}</button>` : ''}<p class="tiny muted" style="margin-top:14px">Allgäu Offline Club · Kein Newsletter, keine Werbung.</p></div></div>` };
};

// ───────────────────────── Sheets ─────────────────────────
const SH = {};
SH.intro = () => ({ t: 'Willkommen im Prototyp', body: `<p style="margin-top:0">So sieht der <b>Allgäu Offline Club</b> auf dem Handy aus – mit allen Abläufen zum Ausprobieren.</p>
  <ul class="ul"><li>${ic('users')}<span>Oben wechselst du die Rolle: <b>Gast</b>, <b>Gastgeber</b> oder <b>Admin</b>.</span></li><li>${ic('ticket')}<span>Reserviere als Gast ein Erlebnis, z. B. die Sonnenaufgangswanderung.</span></li><li>${ic('mail')}<span>Bestätige im <b>Demo-Postfach</b> (Briefsymbol oben rechts) – dort landen alle E-Mails.</span></li><li>${ic('layout-dashboard')}<span>Als Gastgeber siehst du deine Reservierung sofort im Termin.</span></li><li>${ic('badge-check')}<span>Unter „Konto → Gastgeber werden“ registrierst du dich selbst und gibst dich als Admin frei.</span></li></ul>
  <p class="tiny muted">Alle Inhalte sind Demo-Daten. Nichts wird versendet, bezahlt oder auf einem Server gespeichert – alles bleibt in diesem Browser.</p>`, foot: '<button class="btn w" data-a="closeSheet">Los geht\'s</button>' });
SH.book = () => {
  const o = offer(sheet.id);
  const st = sheet.step;
  const occs = o.occ.map((c, i) => ({ c, i })).filter(({ c }) => c.day >= 0);
  const c = o.occ[sheet.occ], a = c ? avail(o, sheet.occ) : null;
  const titles = ['Termin wählen', 'Personen', 'Deine Angaben', 'Prüfen & reservieren'];
  let body = '', foot = '';
  if (o.type === 'meetup' && !(S.me && S.me.verified)) {
    return { t: 'Teilnehmen', body: `<div class="note">${ic('lock', 's')}<span>Für kostenlose Treffen brauchst du ein <b>bestätigtes Konto</b>. So wissen alle, mit wem sie sich treffen – und Fake-Anmeldungen haben keine Chance.</span></div><div style="height:14px"></div>${S.me ? `<p class="small">Bitte bestätige zuerst deine E-Mail-Adresse <b>${esc(S.me.email)}</b>.</p><button class="btn w" data-a="inbox">Zum Demo-Postfach</button>` : '<button class="btn w" data-a="sheet" data-n="register">Kostenlos registrieren</button>'}`, foot: '' };
  }
  if (st === 0) {
    body = occs.map(({ c: x, i }) => { const av = avail(o, i); return `<button class="radio" data-a="pickOcc" data-i="${i}" aria-pressed="${sheet.occ === i}" ${av.bookable ? '' : 'disabled'}><div style="flex:1"><b>${fOcc(x)}</b><div class="row wrap" style="gap:4px;margin-top:4px">${statusTags(o, i)}</div></div>${sheet.occ === i ? ic('circle-check') : ''}</button>`; }).join('');
    foot = `<button class="btn w" data-a="bstep" data-v="1" ${sheet.occ == null ? 'disabled' : ''}>Weiter</button>`;
  } else if (st === 1) {
    const max = Math.min(10, a.free, o.type === 'meetup' ? 4 : 10);
    body = `<div class="row between"><div><b>Personen</b><div class="small muted">${a.free} ${a.free === 1 ? 'Platz' : 'Plätze'} frei · max. ${max}</div></div><div class="stepper"><button data-a="seats" data-v="-1" aria-label="Weniger" ${sheet.seats <= 1 ? 'disabled' : ''}>${ic('minus')}</button><b>${sheet.seats}</b><button data-a="seats" data-v="1" aria-label="Mehr" ${sheet.seats >= max ? 'disabled' : ''}>${ic('plus')}</button></div></div>
      ${o.price ? `<div class="hr"></div><dl class="sum"><dt>${sheet.seats} × ${money(o.price)}</dt><dd>${money(o.price * sheet.seats)}</dd></dl><p class="tiny muted">Zahlung direkt beim Veranstalter vor Ort.</p>` : ''}`;
    foot = `<button class="btn sec" data-a="bstep" data-v="0">Zurück</button><button class="btn" style="flex:1" data-a="bstep" data-v="2">Weiter</button>`;
  } else if (st === 2) {
    const lock = S.me && S.me.verified;
    body = `<form data-form="contact" id="cform"><label class="f"><span>Name *</span><input class="in" id="bw-name" name="name" autocomplete="name" value="${esc(sheet.name ?? S.me?.name ?? '')}"></label><div class="err" id="e-name"></div>
      <label class="f"><span>E-Mail *</span><input class="in" id="bw-email" name="email" type="email" autocomplete="email" value="${esc(sheet.email ?? S.me?.email ?? '')}" ${lock ? 'readonly' : ''}></label><div class="err" id="e-email"></div>${lock ? '<p class="hint">Du bist angemeldet – keine weitere Bestätigung nötig.</p>' : '<p class="hint">Du bekommst einen Link, um die Reservierung zu bestätigen. Kein Konto nötig.</p>'}
      <label class="f"><span>Telefon (optional)</span><input class="in" id="bw-phone" name="phone" type="tel" autocomplete="tel" value="${esc(sheet.phone || '')}"></label>
      <label class="f"><span>Nachricht an den Gastgeber (optional)</span><textarea class="in" id="bw-note" name="note" style="min-height:80px">${esc(sheet.note || '')}</textarea></label></form>`;
    foot = `<button class="btn sec" data-a="bstep" data-v="1">Zurück</button><button class="btn" style="flex:1" data-a="contactNext">Weiter</button>`;
  } else {
    body = `<div class="card pad"><b>${esc(o.title)}</b><dl class="sum" style="margin-top:10px"><dt>Termin</dt><dd>${fOcc(c)}</dd><dt>Personen</dt><dd>${sheet.seats}</dd><dt>Name</dt><dd>${esc(sheet.name)}</dd><dt>E-Mail</dt><dd>${esc(sheet.email)}</dd><dt>Preis</dt><dd>${o.price ? money(o.price * sheet.seats) : 'Kostenlos'}</dd></dl></div>
      ${o.price ? `<div class="note" style="margin-top:12px">${ic('wallet', 's')}<span><b>Die Bezahlung erfolgt direkt beim Veranstalter. Über diese Plattform wird keine Zahlung abgewickelt.</b> Eine Reservierung ist keine Zahlungsbestätigung.</span></div>` : ''}
      ${a.exec === 'open' ? `<div class="note" style="margin-top:10px">${ic('users', 's')}<span>Findet ab ${c.min} Personen statt – noch ${a.missing} fehlen. Du wirst informiert, sobald feststeht, ob es stattfindet.</span></div>` : ''}
      <label class="chk"><input type="checkbox" id="terms" ${sheet.terms ? 'checked' : ''} data-a="terms"><span>Ich akzeptiere die Teilnahmebedingungen und die Stornobedingungen des Gastgebers.</span></label><div class="err" id="e-terms"></div>`;
    foot = `<button class="btn sec" data-a="bstep" data-v="2">Zurück</button><button class="btn" style="flex:1" data-a="reserve" id="reserveBtn">${o.type === 'meetup' ? 'Verbindlich teilnehmen' : 'Verbindlich reservieren'}</button>`;
  }
  return { t: titles[st], steps: 4, body, foot };
};
SH.booked = () => {
  const r = S.res.find((x) => x.code === sheet.code); const o = offer(r.offer);
  return { t: r.status === 'pending' ? 'Fast geschafft' : 'Reserviert!', body: `<div class="center"><div class="ok-big">${ic(r.status === 'pending' ? 'mail' : 'circle-check')}</div><h2 style="font-size:24px;margin-bottom:8px">${r.status === 'pending' ? 'Bitte bestätige deine E-Mail' : 'Dein Platz ist reserviert'}</h2>
    <p class="small muted">${r.status === 'pending' ? `Wir haben einen Link an <b>${esc(r.email)}</b> geschickt. Deine ${r.seats} ${r.seats === 1 ? 'Platz ist' : 'Plätze sind'} 30 Minuten für dich reserviert.` : `Code <span class="code">${r.code}</span> – die Bestätigung ist in deinem Postfach.`}</p></div>
    ${o.price ? `<div class="note">${ic('wallet', 's')}<span>Bezahlt wird direkt beim Veranstalter vor Ort.</span></div>` : ''}`, foot: `<button class="btn sec" data-a="closeSheet">Schließen</button><button class="btn" style="flex:1" data-a="inbox">Zum Demo-Postfach</button>` };
};
SH.register = () => ({ t: 'Konto erstellen', body: `<form data-form="register"><label class="f"><span>Name *</span><input class="in" id="r-name" name="name" autocomplete="name"></label><div class="err" id="e-rname"></div>
  <label class="f"><span>E-Mail *</span><input class="in" id="r-email" name="email" type="email" autocomplete="email" placeholder="du@beispiel.de"></label><div class="err" id="e-remail"></div>
  <label class="f"><span>Passwort *</span><input class="in" id="r-pw" name="pw" type="password" autocomplete="new-password"></label><p class="hint">Mindestens 10 Zeichen. Im Prototyp wird es nicht gespeichert.</p><div class="err" id="e-rpw"></div>
  <label class="chk"><input type="checkbox" id="r-terms" name="terms"><span>Ich akzeptiere die Teilnahmebedingungen und Community-Richtlinien und habe die Datenschutzerklärung gelesen.</span></label><div class="err" id="e-rterms"></div>
  <p class="tiny muted">Kein Newsletter, keine Werbung – außer du meldest dich ausdrücklich dafür an.</p></form>`, foot: '<button class="btn w" data-a="submitForm" data-f="register">Kostenlos registrieren</button>' });
SH.report = () => ({ t: 'Inhalt melden', body: `<form data-form="report"><div class="f"><span style="font-weight:600;display:block;margin-bottom:6px">Was ist das Problem?</span>${['Falsche oder irreführende Angaben', 'Sicherheitsbedenken', 'Unangemessener Inhalt', 'Verdacht auf Betrug', 'Sonstiges'].map((r, k) => `<label class="chk" style="margin:6px 0"><input type="radio" name="reason" value="${esc(r)}" ${k === 0 ? 'checked' : ''}><span>${esc(r)}</span></label>`).join('')}</div><label class="f"><span>Details (optional)</span><textarea class="in" id="rep-text" name="text"></textarea></label></form>`, foot: '<button class="btn w" data-a="submitForm" data-f="report">Meldung senden</button>' });
SH.cancelRes = () => ({ t: 'Reservierung stornieren', body: `<p>Möchtest du wirklich stornieren? Der Gastgeber wird informiert und die Plätze werden wieder frei.</p><p class="small muted">${esc(offer(S.res.find((r) => r.code === sheet.id).offer).cp || '')}</p>`, foot: '<button class="btn sec" data-a="closeSheet">Behalten</button><button class="btn danger" style="flex:1" data-a="doCancelRes">Stornieren</button>' });
SH.cancelOcc = () => ({ t: 'Termin absagen', body: `<form data-form="cancelOcc"><p class="small">Alle Teilnehmenden werden per E-Mail informiert. Bitte nenne einen Grund – er steht in der Nachricht.</p><label class="f"><span>Grund *</span><textarea class="in" id="reason" name="reason" placeholder="z. B. Unwetterwarnung für den Gipfelbereich"></textarea></label><div class="err" id="e-reason"></div></form>`, foot: '<button class="btn sec" data-a="closeSheet">Abbrechen</button><button class="btn danger" style="flex:1" data-a="submitForm" data-f="cancelOcc">Termin absagen</button>' });
SH.addOcc = () => { const d = dayDate(7); return { t: 'Termine hinzufügen', body: `<form data-form="addOcc"><label class="f"><span>Datum *</span><input class="in" id="o-date" name="date" type="date" min="${ymd(dayDate(1))}" value="${ymd(d)}"></label><div class="row"><label class="f" style="flex:1"><span>Beginn</span><input class="in" id="o-t" name="t" type="time" value="10:00"></label><label class="f" style="flex:1"><span>Ende</span><input class="in" id="o-te" name="te" type="time" value="12:00"></label></div>
  <div class="row"><label class="f" style="flex:1"><span>Mindestens</span><input class="in" id="o-min" name="min" type="number" min="1" max="50" value="3"></label><label class="f" style="flex:1"><span>Höchstens</span><input class="in" id="o-max" name="max" type="number" min="1" max="200" value="10"></label></div><div class="err" id="e-cap"></div>
  <label class="f"><span>Wiederholen</span><select class="in" id="o-rep" name="rep"><option value="0">Einmalig</option><option value="7">Wöchentlich</option><option value="14">Alle 2 Wochen</option></select></label><label class="f"><span>Anzahl Termine</span><input class="in" id="o-count" name="count" type="number" min="1" max="26" value="1"></label>
  <p class="hint">Entscheidungsfrist: 24 Stunden vor Beginn. Wird die Mindestzahl bis dahin nicht erreicht, sagt die App automatisch ab.</p></form>`, foot: '<button class="btn w" data-a="submitForm" data-f="addOcc">Termine speichern</button>' }; };
SH.wizard = () => {
  const o = offer(sheet.id);
  const st = sheet.step;
  const names = ['Grundlagen', 'Ort & Ablauf', o.type === 'meetup' ? 'Hinweise' : 'Preis & Bedingungen', 'Bilder', 'Prüfen'];
  let body = '';
  if (st === 0) body = `<label class="f"><span>Titel *</span><input class="in" id="w-title" name="title" maxlength="90" value="${esc(o.title)}" placeholder="z. B. Kräuterwanderung am Forggensee"></label><div class="err" id="e-title"></div>
    <label class="f"><span>Kategorie *</span><select class="in" id="w-cat" name="cat">${CATS.map(([c]) => `<option ${o.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    <label class="f"><span>Kurzbeschreibung *</span><input class="in" id="w-sd" name="sd" maxlength="160" value="${esc(o.sd)}" placeholder="Ein Satz, der neugierig macht"></label><div class="err" id="e-sd"></div>
    <label class="f"><span>Beschreibung *</span><textarea class="in" id="w-d" name="d" placeholder="Was erwartet die Gäste? Wie läuft es ab?">${esc(o.d)}</textarea></label><div class="err" id="e-d"></div>`;
  else if (st === 1) body = `<label class="f"><span>Ort *</span><select class="in" id="w-place" name="place">${Object.keys(PLACES).map((p) => `<option ${o.place === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
    <label class="f"><span>Öffentlicher Treffpunkt *</span><input class="in" id="w-mp" name="mp" value="${esc(o.mp)}" placeholder="z. B. Parkplatz am Seeufer, Infotafel"></label><div class="err" id="e-mp"></div>
    <label class="f"><span>Dauer in Minuten *</span><input class="in" id="w-dur" name="dur" type="number" min="15" max="1440" value="${o.dur || 120}"></label>
    <label class="f"><span>Drinnen oder draußen?</span><select class="in" id="w-set" name="setting"><option value="outdoor" ${o.setting === 'outdoor' ? 'selected' : ''}>Draußen</option><option value="indoor" ${o.setting === 'indoor' ? 'selected' : ''}>Drinnen</option><option value="mixed" ${o.setting === 'mixed' ? 'selected' : ''}>Beides</option></select></label>
    <label class="chk"><input type="checkbox" id="w-fam" name="fam" ${o.fam ? 'checked' : ''}><span>Familienfreundlich</span></label><label class="chk"><input type="checkbox" id="w-rain" name="rain" ${o.rain ? 'checked' : ''}><span>Findet auch bei Regen statt</span></label>`;
  else if (st === 2) body = o.type === 'meetup' ? `<div class="note">${ic('wallet', 's')}<span>Treffen sind immer kostenlos – das ist technisch festgelegt.</span></div><div style="height:12px"></div><label class="f"><span>Eigene Kosten (optional)</span><input class="in" id="w-own" name="own" value="${esc(o.own || '')}" placeholder="z. B. Getränke zahlt jede*r selbst"></label>`
    : `<label class="f"><span>Preis pro Person (€) *</span><input class="in" id="w-price" name="price" inputmode="decimal" value="${o.price ? String(o.price / 100).replace('.', ',') : ''}" placeholder="z. B. 35 oder 49,50"></label><div class="err" id="e-price"></div>
    <label class="f"><span>Wie wird bezahlt? *</span><input class="in" id="w-pt" name="pt" value="${esc(o.pt)}" placeholder="z. B. Bar oder EC-Karte vor Ort"></label><div class="err" id="e-pt"></div>
    <label class="f"><span>Stornobedingungen *</span><textarea class="in" id="w-cp" name="cp" style="min-height:80px" placeholder="z. B. Kostenlos bis 48 Stunden vorher">${esc(o.cp)}</textarea></label><div class="err" id="e-cp"></div>
    <div class="note">${ic('info', 's')}<span>Die Plattform wickelt keine Zahlung ab. Gäste sehen deinen Hinweis direkt beim Preis.</span></div>`;
  else if (st === 3) body = `<p class="small">Wähle Fotos aus oder lade ein eigenes hoch (max. 6). Bitte nur Bilder, an denen du die Rechte hast.</p>
    <div class="pick">${SAMPLE_IMGS.map((n) => { const src = 'img/' + n + '.jpg'; return `<button type="button" data-a="pickImg" data-v="${src}" aria-pressed="${o.img.includes(src)}" aria-label="Bild ${n}"><img src="${src}" alt=""></button>`; }).join('')}${o.img.filter((s) => s.startsWith('data:')).map((s) => `<button type="button" data-a="pickImg" data-v="${esc(s)}" aria-pressed="true"><img src="${esc(s)}" alt="Eigenes Foto"></button>`).join('')}</div>
    <label class="btn sec w" style="margin-top:12px">${ic('upload', 's')}Eigenes Foto hochladen<input type="file" accept="image/*" id="w-file" style="display:none" data-ch="upload"></label>
    <label class="chk"><input type="checkbox" id="w-rights" ${sheet.rights ? 'checked' : ''} data-a="rights"><span>Ich habe die Rechte an den Bildern und die Einwilligung abgebildeter Personen.</span></label><div class="err" id="e-img"></div>
    <p class="tiny muted">Beispielbilder sind als solche gekennzeichnet. Beim Hochladen entfernt die echte App Standortdaten (EXIF) automatisch.</p>`;
  else {
    const checks = [['Titel, Kategorie und Beschreibung', o.title.length >= 5 && o.d.length >= 60], ['Öffentlicher Treffpunkt', o.mp.length >= 5], ...(o.type === 'experience' ? [['Preis, Zahlungs- und Stornobedingungen', o.price >= 100 && !!o.pt && !!o.cp], ['Mindestens ein Foto', o.img.length > 0]] : [])];
    body = `<div class="card pad"><ul class="ul">${checks.map(([l, ok]) => `<li style="color:${ok ? 'inherit' : 'var(--danger)'}">${ic(ok ? 'check' : 'x')}${l}</li>`).join('')}</ul></div>
    <div class="card" style="overflow:hidden;margin-top:12px">${offerCard({ ...o, status: 'published' })}</div>
    ${hostOf(o)?.status !== 'approved' ? `<div class="note" style="margin-top:12px">${ic('info', 's')}<span>Dein Gastgeberprofil ist noch nicht freigegeben. Das Angebot wird gemeinsam mit dem Profil geprüft.</span></div>` : ''}
    <label class="chk"><input type="checkbox" id="w-rules" data-a="rules" ${sheet.rules ? 'checked' : ''}><span>Ich habe die Richtlinien gelesen. Die Angaben sind korrekt und ich führe das Angebot in eigener Verantwortung durch.</span></label><div class="err" id="e-rules"></div>
    <p class="tiny muted">Termine fügst du nach dem Einreichen im Reiter „Termine“ hinzu.</p>`;
    sheet.ok = checks.every((c) => c[1]);
  }
  return { t: `${st + 1}. ${names[st]}`, steps: 5, wiz: names, body: `<form data-form="wiz">${body}</form>`, foot: `${st ? '<button class="btn sec" data-a="wstep" data-v="-1">Zurück</button>' : '<button class="btn sec" data-a="closeSheet">Später</button>'}<button class="btn" style="flex:1" data-a="wstep" data-v="1">${st === 4 ? 'Zur Prüfung einreichen' : 'Speichern & weiter'}</button>` };
};
SH.onb = () => {
  const st = sheet.step; const d = S.onb || {};
  const names = ['Konto', 'Profil', 'Nachweise', 'Prüfung'];
  let body = '', foot = '';
  if (st === 0) {
    body = `<p>In 4 Schritten zum Gastgeber: Konto, Profil, Nachweise, Prüfung durch unser Team (meist 1–3 Werktage).</p><div class="card pad small"><ul class="ul"><li>${ic('check')}Kostenlos in Phase 1, keine Provision</li><li>${ic('check')}Du bestimmst Preise, Termine und Gruppengröße</li><li>${ic('check')}Bezahlung direkt zwischen dir und deinen Gästen</li></ul></div><div style="height:12px"></div>
      ${S.me?.verified ? `<div class="note green">${ic('circle-check', 's')}<span>Konto bestätigt: ${esc(S.me.email)}</span></div>` : S.me ? `<div class="note">${ic('mail', 's')}<span>Bitte bestätige zuerst deine E-Mail – Link im Demo-Postfach.</span></div>` : '<div class="note">' + ic('user', 's') + '<span>Zuerst brauchst du ein Konto.</span></div>'}`;
    foot = S.me?.verified ? '<button class="btn w" data-a="ostep" data-v="1">Weiter zum Profil</button>' : S.me ? '<button class="btn w" data-a="inbox">Zum Demo-Postfach</button>' : '<button class="btn w" data-a="sheet" data-n="register">Konto erstellen</button>';
  } else if (st === 1) {
    body = `<form data-form="onbProfile"><label class="f"><span>Öffentlicher Name *</span><input class="in" id="h-name" name="name" value="${esc(d.name || S.me?.name || '')}" placeholder="z. B. Kräuterwerkstatt Anna"></label><div class="err" id="e-hname"></div>
      <label class="f"><span>Was machst du? *</span><input class="in" id="h-tag" name="tag" value="${esc(d.tag || '')}" placeholder="z. B. Kräuterpädagogin"></label><div class="err" id="e-htag"></div>
      <label class="f"><span>Ort *</span><select class="in" id="h-place" name="place">${Object.keys(PLACES).map((p) => `<option ${d.place === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
      <label class="f"><span>Art der Tätigkeit *</span><select class="in" id="h-type" name="type">${['gewerblich', 'freiberuflich', 'verein'].map((t) => `<option ${d.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="f"><span>Über dich * (mind. 80 Zeichen)</span><textarea class="in" id="h-bio" name="bio">${esc(d.bio || '')}</textarea></label><div class="err" id="e-hbio"></div></form>`;
    foot = '<button class="btn sec" data-a="ostep" data-v="0">Zurück</button><button class="btn" style="flex:1" data-a="submitForm" data-f="onbProfile">Speichern & weiter</button>';
  } else if (st === 2) {
    const docs = d.docs || [];
    body = `<p class="small">Bitte lade einen <b>Identitätsnachweis</b> und eine <b>Gewerbeanmeldung</b> (oder Vereinsnachweis) hoch. Die Dateien sind nur für das Prüfteam sichtbar.</p>
      <div class="card">${docs.length ? docs.map((x, k) => `<div class="li"><span class="tx"><b>${esc(x.t)}</b><span>${esc(x.f)}</span></span><button class="ib" data-a="rmDoc" data-k="${k}" aria-label="Entfernen">${ic('trash-2', 's')}</button></div>`).join('') : '<div class="empty" style="padding:18px">Noch keine Nachweise.</div>'}</div><div style="height:12px"></div>
      <label class="f"><span>Art des Nachweises</span><select class="in" id="doc-type"><option>Identitätsnachweis</option><option>Gewerbeanmeldung</option><option>Qualifikation / Ausbildung</option><option>Versicherung</option></select></label>
      <label class="btn sec w">${ic('upload', 's')}Datei auswählen (PDF/Foto)<input type="file" id="doc-file" accept="application/pdf,image/*" style="display:none" data-ch="doc"></label><div class="err" id="e-docs"></div>`;
    foot = '<button class="btn sec" data-a="ostep" data-v="1">Zurück</button><button class="btn" style="flex:1" data-a="ostep" data-v="3">Weiter</button>';
  } else {
    body = `<div class="card pad small"><dl class="sum"><dt>Name</dt><dd>${esc(d.name)}</dd><dt>Tätigkeit</dt><dd>${esc(d.tag)}</dd><dt>Ort</dt><dd>${esc(d.place)}</dd><dt>Nachweise</dt><dd>${(d.docs || []).length}</dd></dl></div>
      <label class="chk"><input type="checkbox" id="o-truth" data-a="otruth" ${sheet.truth ? 'checked' : ''}><span>Meine Angaben sind wahrheitsgemäß. Änderungen (z. B. abgelaufene Versicherung) teile ich unverzüglich mit.</span></label>
      <label class="chk"><input type="checkbox" id="o-terms" data-a="oterms" ${sheet.terms ? 'checked' : ''}><span>Ich akzeptiere die Gastgeberbedingungen und führe meine Angebote in eigenem Namen und auf eigene Verantwortung durch.</span></label><div class="err" id="e-osub"></div>`;
    foot = '<button class="btn sec" data-a="ostep" data-v="2">Zurück</button><button class="btn" style="flex:1" data-a="onbSubmit">Zur Prüfung einreichen</button>';
  }
  return { t: `Gastgeber werden · ${names[st]}`, steps: 4, body, foot };
};

// ───────────────────────── Aktionen ─────────────────────────
const setErr = (id, m) => { const e = document.getElementById(id); if (e) e.textContent = m || ''; };
const A = {
  tab: (d) => { if (d.n === 'explore') S.mapSel = null; reset(d.n); },
  go: (d) => go(d.n, { id: d.id, i: d.i }),
  back: () => back(),
  open: (d) => go('detail', { id: d.id }),
  fav: (d) => { const k = S.favs.indexOf(d.id); if (k >= 0) S.favs.splice(k, 1); else S.favs.push(d.id); save(); render(); },
  quick: (d) => { Object.assign(S.f, { when: '', free: false, fam: false, rain: false }); S.f[d.k] = d.k === 'when' ? d.v : true; S.f.view = 'list'; reset('explore'); },
  cat: (d) => { S.f.cat = d.v; S.f.view = 'list'; reset('explore'); },
  filt: (d) => { if (d.k === 'when' || d.k === 'set') S.f[d.k] = S.f[d.k] === d.v ? '' : d.v; else S.f[d.k] = !S.f[d.k]; S.calDay = null; save(); render(); },
  clearF: () => { S.f = { q: '', when: '', place: '', cat: '', free: false, fam: false, rain: false, set: '', view: S.f.view }; save(); render(); },
  view: (d) => { S.f.view = d.v; S.mapSel = null; save(); render(); },
  pin: (d) => { S.mapSel = d.id; render(); },
  calDay: (d) => { S.calDay = +d.v; save(); render(); },
  calM: (d) => { S.calMonth = Math.max(0, S.calMonth + +d.v); S.calDay = null; save(); render(); },
  sheet: (d) => { sheet = { n: d.n, id: d.id, i: d.i, step: 0 }; render(); },
  closeSheet: () => { if (sheet?.n === 'intro') { S.seenIntro = true; save(); } sheet = null; render(); },
  inbox: () => { sheet = null; go('inbox'); },
  book: (d) => { const o = offer(d.id); const first = o.occ.findIndex((c, i) => c.day >= 0 && avail(o, i).bookable); sheet = { n: 'book', id: d.id, step: 0, occ: first >= 0 ? first : null, seats: 1 }; render(); },
  pickOcc: (d) => { sheet.occ = +d.i; sheet.seats = 1; render(); },
  bstep: (d) => { sheet.step = +d.v; render(); },
  seats: (d) => { sheet.seats = Math.max(1, sheet.seats + +d.v); render(); },
  terms: (d, el) => { sheet.terms = el.checked; },
  contactNext: () => {
    const f = document.getElementById('cform');
    const name = f.elements.name.value.trim(), email = f.elements.email.value.trim();
    let ok = true;
    setErr('e-name', name.length < 2 ? 'Bitte gib deinen Namen an.' : ''); if (name.length < 2) ok = false;
    const em = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email); setErr('e-email', em ? '' : 'Bitte gib eine gültige E-Mail-Adresse an.'); if (!em) ok = false;
    Object.assign(sheet, { name, email, phone: f.elements.phone.value.trim(), note: f.elements.note.value.trim() });
    if (ok) { sheet.step = 3; render(); }
  },
  reserve: () => {
    if (!sheet.terms) { setErr('e-terms', 'Bitte akzeptiere die Bedingungen.'); return; }
    if (sheet.busy) return; sheet.busy = true; // Doppelklick-Schutz
    const o = offer(sheet.id), i = sheet.occ, a = avail(o, i);
    if (sheet.seats > a.free) { sheet.busy = false; toast('Leider sind nicht mehr genug Plätze frei.'); return; }
    if (S.res.some((r) => r.offer === o.id && r.occ === i && r.email.toLowerCase() === sheet.email.toLowerCase() && ['pending', 'active'].includes(r.status))) { sheet.busy = false; toast('Mit dieser E-Mail gibt es für diesen Termin schon eine Reservierung.'); return; }
    const direct = S.me?.verified && S.me.email.toLowerCase() === sheet.email.toLowerCase();
    const r = { code: code(), offer: o.id, occ: i, seats: sheet.seats, name: sheet.name, email: sheet.email, phone: sheet.phone, note: sheet.note, price: o.price, status: direct ? 'active' : 'pending', by: 'me' };
    S.res.push(r);
    if (direct) confirmedMails(r); else mail(r.email, `Bitte bestätige deine Reservierung: ${o.title}`, [`Hallo ${r.name},`, `du hast ${r.seats} ${r.seats === 1 ? 'Platz' : 'Plätze'} für „${o.title}“ am ${fOcc(o.occ[i])} angefragt.`, 'Bitte bestätige deine E-Mail-Adresse innerhalb von 30 Minuten. Danach werden die Plätze wieder freigegeben.'], { label: 'Reservierung bestätigen', a: 'verifyRes', id: r.code });
    sheet = { n: 'booked', code: r.code }; save(); render();
  },
  verifyRes: (d) => {
    const r = S.res.find((x) => x.code === d.id);
    if (r.status === 'active') { go('myres', { id: r.code }); return; }
    if (r.status !== 'pending') { toast('Dieser Link ist nicht mehr gültig.'); return; }
    r.status = 'active'; confirmedMails(r); save(); toast('Reservierung bestätigt!'); S.role = 'guest'; S.v = [{ n: 'account' }, { n: 'myres', id: r.code }]; render(true);
  },
  sheetCancel: () => {},
  doCancelRes: () => {
    const r = S.res.find((x) => x.code === sheet.id); const o = offer(r.offer);
    r.status = 'cancelled';
    mail(r.email, `Storniert: ${o.title}`, [`Hallo ${r.name},`, `deine Reservierung ${r.code} für ${fOcc(o.occ[r.occ])} ist storniert.`]);
    mail(hostMail(o), `Stornierung: ${r.name} (${r.seats}×)`, [`${r.name} hat für „${o.title}“ am ${fOcc(o.occ[r.occ])} storniert.`, 'Die Plätze sind wieder frei.']);
    sheet = null; save(); toast('Reservierung storniert.');
  },
  becomeHost: () => { if (S.hosts.find((h) => h.id === 'me' && h.status !== 'draft')) { A.asHost(); return; } S.role = 'guest'; if (cur().n !== 'account') S.v = [{ n: 'account' }]; sheet = { n: 'onb', step: S.me?.verified ? 1 : 0 }; save(); render(true); },
  asHost: () => { S.role = 'host'; S.persona = 'me'; S.v = [{ n: 'dash' }]; sheet = null; save(); render(true); },
  ostep: (d) => {
    if (+d.v === 3 && cur()) { const docs = (S.onb?.docs || []).map((x) => x.t); if (!docs.includes('Identitätsnachweis') || !docs.includes('Gewerbeanmeldung')) { setErr('e-docs', 'Bitte Identitätsnachweis und Gewerbeanmeldung hochladen.'); return; } }
    sheet.step = +d.v; render();
  },
  rmDoc: (d) => { S.onb.docs.splice(+d.k, 1); save(); render(); },
  otruth: (d, el) => { sheet.truth = el.checked; }, oterms: (d, el) => { sheet.terms = el.checked; },
  onbSubmit: () => {
    if (!sheet.truth || !sheet.terms) { setErr('e-osub', 'Bitte beide Punkte bestätigen.'); return; }
    const d = S.onb;
    S.hosts = S.hosts.filter((h) => h.id !== 'me');
    S.hosts.push({ id: 'me', name: d.name, tag: d.tag, place: d.place, type: d.type, bio: d.bio, status: 'submitted', docs: d.docs.map((x) => ({ ...x, st: 'pending' })) });
    mail('team@allgaeu-offline-club (Admin)', `Neue Gastgeber-Prüfung: ${d.name}`, [`${d.name} (${d.tag}, ${d.place}) hat das Profil mit ${d.docs.length} Nachweisen eingereicht.`], { label: 'Im Admin prüfen', a: 'adminHost', id: 'me' });
    sheet = null; save(); toast('Eingereicht! Wechsle oben auf „Admin“, um die Prüfung durchzuspielen.');
  },
  adminHost: (d) => { S.role = 'admin'; S.v = [{ n: 'ahosts' }, { n: 'ahost', id: d.id }]; sheet = null; save(); render(true); },
  adminOffer: (d) => { S.role = 'admin'; S.v = [{ n: 'aoffers' }, { n: 'aoffer', id: d.id }]; sheet = null; save(); render(true); },
  openHost: () => { S.role = 'host'; S.persona = 'me'; S.v = [{ n: 'dash' }]; save(); render(true); },
  openOffer: (d) => { S.role = 'guest'; S.v = [{ n: 'explore' }, { n: 'detail', id: d.id }]; save(); render(true); },
  role: (d) => { S.role = d.v; sheet = null; S.v = [{ n: { guest: 'home', host: 'dash', admin: 'adash' }[d.v] }]; save(); render(true); },
  newMeetup: () => { if (!S.me?.verified) { sheet = { n: 'register' }; toast('Für eigene Treffen brauchst du ein bestätigtes Konto.'); return; } S.role = 'host'; if (!S.hosts.find((h) => h.id === 'me')) S.hosts.push({ id: 'me', name: S.me.name, tag: 'Organisiert von der Community', place: 'Füssen', status: 'draft', docs: [] }); S.persona = 'me'; S.v = [{ n: 'hoffers' }]; A.newOffer({ t: 'meetup' }); },
  newOffer: (d) => {
    const h = persona();
    if (d.t === 'experience' && h.status === 'draft') { toast('Für bezahlte Erlebnisse brauchst du ein geprüftes Gastgeberprofil.'); S.role = 'guest'; S.v = [{ n: 'account' }]; S.wantHost = true; sheet = { n: 'onb', step: 1 }; save(); render(true); return; }
    const o = { id: 'neu-' + Date.now().toString(36), slug: '', type: d.t, status: 'draft', owner: h.id, title: '', sd: '', d: '', price: 0, mp: '', dur: 120, fam: false, rain: false, setting: 'outdoor', diff: '', minAge: 0, inc: [], bring: [], pt: '', cp: d.t === 'meetup' ? 'Bitte melde dich ab, wenn du nicht kommen kannst – so wird dein Platz wieder frei.' : '', place: h.place || 'Füssen', cat: d.t === 'meetup' ? 'Spiele & Gemeinschaft' : 'Wandern & Berge', lat: 0, lng: 0, host: h.name, hostTag: h.tag || '', img: d.t === 'meetup' ? ['illustration:default'] : [], alt: [], occ: [] };
    S.offers.push(o); save(); S.v.push({ n: 'hoffer', id: o.id, tab: 'info' }); sheet = { n: 'wizard', id: o.id, step: 0 }; render(true);
  },
  wizard: (d) => { sheet = { n: 'wizard', id: d.id, step: 0 }; render(); },
  htab: (d) => { cur().tab = d.v; save(); render(); },
  pickImg: (d) => { const o = offer(sheet.id); o.img = o.img.filter((s) => !s.startsWith('illustration:')); const k = o.img.indexOf(d.v); if (k >= 0) o.img.splice(k, 1); else if (o.img.length < 6) o.img.push(d.v); if (!o.img.length && o.type === 'meetup') o.img = ['illustration:default']; save(); render(); },
  rights: (d, el) => { sheet.rights = el.checked; }, rules: (d, el) => { sheet.rules = el.checked; },
  wstep: (d) => {
    const o = offer(sheet.id), f = document.querySelector('[data-form=wiz]'), st = sheet.step, dir = +d.v;
    const v = (n) => (f.elements[n]?.value ?? '').trim();
    if (dir > 0) {
      if (st === 0) {
        const e = { title: v('title').length < 5 ? 'Mindestens 5 Zeichen.' : '', sd: v('sd').length < 20 ? 'Mindestens 20 Zeichen.' : '', d: v('d').length < 60 ? 'Bitte mindestens 60 Zeichen – erzähl, was die Gäste erwartet.' : '' };
        Object.entries(e).forEach(([k, m]) => setErr('e-' + k, m)); if (Object.values(e).some(Boolean)) return;
        Object.assign(o, { title: v('title'), cat: v('cat'), sd: v('sd'), d: v('d') });
      } else if (st === 1) {
        if (v('mp').length < 5) { setErr('e-mp', 'Bitte einen öffentlichen Treffpunkt angeben.'); return; }
        const [la, ln] = PLACES[v('place')];
        Object.assign(o, { place: v('place'), mp: v('mp'), dur: Math.max(15, +v('dur') || 120), setting: v('setting'), fam: f.elements.fam.checked, rain: f.elements.rain.checked, lat: la + 0.004, lng: ln + 0.004 });
      } else if (st === 2) {
        if (o.type === 'experience') {
          const raw = v('price').replace(/\s|€/g, '').replace(',', '.');
          const cents = /^\d{1,4}(\.\d{1,2})?$/.test(raw) ? Math.round(parseFloat(raw) * 100) : null;
          const e = { price: cents === null || cents < 100 ? 'Bitte einen Preis ab 1 € angeben (z. B. 49 oder 49,50).' : '', pt: v('pt').length < 5 ? 'Bitte angeben, wie und wann vor Ort bezahlt wird.' : '', cp: v('cp').length < 10 ? 'Bitte deine Stornobedingungen angeben.' : '' };
          Object.entries(e).forEach(([k, m]) => setErr('e-' + k, m)); if (Object.values(e).some(Boolean)) return;
          Object.assign(o, { price: cents, pt: v('pt'), cp: v('cp') });
        } else { o.price = 0; o.own = v('own'); }
      } else if (st === 3) {
        const real = o.img.filter((s) => !s.startsWith('illustration:'));
        if (o.type === 'experience' && !real.length) { setErr('e-img', 'Bitte mindestens ein Foto wählen.'); return; }
        if (real.length && !sheet.rights) { setErr('e-img', 'Bitte bestätige die Bildrechte.'); return; }
        o.alt = o.img.map(() => o.title);
      } else if (st === 4) {
        if (!sheet.ok) { setErr('e-rules', 'Bitte ergänze zuerst die rot markierten Punkte.'); return; }
        if (!sheet.rules) { setErr('e-rules', 'Bitte bestätige die Richtlinien.'); return; }
        o.status = 'pending_review'; o.slug = o.id;
        mail('team@allgaeu-offline-club (Admin)', `Neues Angebot zur Prüfung: ${o.title}`, [`${o.host} hat „${o.title}“ eingereicht.`], { label: 'Im Admin prüfen', a: 'adminOffer', id: o.id });
        sheet = null; cur().tab = 'termine'; save(); toast('Eingereicht! Füge jetzt Termine hinzu – danach im Admin prüfen.'); return;
      }
      save();
    }
    sheet.step = Math.max(0, Math.min(4, st + dir)); render();
  },
  doc: (d) => { const h = S.hosts.find((x) => x.id === d.id); h.docs[+d.k].st = d.v; save(); render(); },
  reviewOffer: (d) => {
    const o = offer(d.id); o.reviewed = true;
    if (d.v === 'publish') { o.status = 'published'; mail(hostMail(o), `Veröffentlicht: ${o.title}`, [`Gute Nachricht: „${o.title}“ ist jetzt öffentlich sichtbar.`, o.occ.length ? 'Gäste können ab sofort reservieren.' : 'Tipp: Füge Termine hinzu, damit Gäste reservieren können.'], { label: 'Angebot ansehen', a: 'openOffer', id: o.id }); toast('Veröffentlicht – das Angebot ist jetzt unter „Entdecken“ sichtbar.'); }
    else { o.status = 'changes'; mail(hostMail(o), `Bitte überarbeiten: ${o.title}`, ['Unser Prüfteam bittet um kleine Änderungen, bevor das Angebot online geht.']); toast('Änderungen erbeten.'); }
    save(); back();
  },
  repDone: (d) => { S.reports[+d.k].done = true; save(); render(); },
  confirmOcc: (d) => {
    const o = offer(d.id), c = o.occ[+d.i]; c.st = 'confirmed';
    mineRes(o, +d.i).filter((r) => r.status === 'active').forEach((r) => mail(r.email, `Es geht los: ${o.title} findet statt`, [`Hallo ${r.name},`, `der Gastgeber hat bestätigt: „${o.title}“ am ${fOcc(c)} findet statt.`, `Treffpunkt: ${o.mp} (${o.place})`], { label: 'Reservierung ansehen', a: 'verifyRes', id: r.code }));
    save(); toast('Bestätigt – alle Teilnehmenden wurden informiert.');
  },
  matFmt: (d) => { S.matFmt = d.v; save(); render(); },
  copy: () => { const t = document.getElementById('captxt').value; if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Text kopiert.'), () => toast('Kopieren nicht möglich – bitte Text markieren.')); else toast('Kopieren nicht möglich – bitte Text markieren.'); },
  shareInfo: () => toast('In der echten App: Teilen über dein Handy-Menü oder Link kopieren.'),
  nl: (d, el) => { if (S.me) { S.me.nl = el.checked; if (el.checked) mail(S.me.email, 'Bitte bestätige deine Newsletter-Anmeldung', ['Du hast dich für den Newsletter angemeldet. Bitte bestätige das (Double-Opt-in).']); save(); toast(el.checked ? 'Bestätigungsmail für den Newsletter gesendet (Demo-Postfach).' : 'Newsletter abbestellt.'); } },
  logout: () => { S.me = null; save(); toast('Abgemeldet.'); },
  resetAll: () => { S = fresh(); S.seenIntro = true; sheet = null; save(); render(true); toast('Prototyp zurückgesetzt.'); },
  verifyAcc: () => { if (S.me) { S.me.verified = true; save(); toast('E-Mail bestätigt – willkommen!'); S.role = 'guest'; sheet = null;
    if (S.wantHost && !S.hosts.find((h) => h.id === 'me')) { S.v = [{ n: 'account' }]; sheet = { n: 'onb', step: 1 }; }
    else if (S.afterVerify) { S.v = [{ n: 'meetups' }, { n: 'detail', id: S.afterVerify }]; S.afterVerify = null; setTimeout(() => toast('Jetzt kannst du teilnehmen.'), 50); }
    else S.v = [{ n: 'account' }];
    S.wantHost = false; save(); render(true); } },
  submitForm: (d) => FORMS[d.f](document.querySelector(`[data-form=${d.f}]`)),
};
const hostMail = (o) => o.owner === 'me' ? (S.me?.email || 'du') : o.owner === 'johannes' ? 'johannes@demo (Gastgeber)' : 'gastgeber@demo';
function confirmedMails(r) {
  const o = offer(r.offer), c = o.occ[r.occ];
  mail(r.email, `Reservierung bestätigt: ${o.title}`, [`Hallo ${r.name},`, `deine Reservierung ist bestätigt. Code: ${r.code}`, `${fOcc(c)} · Treffpunkt: ${o.mp} (${o.place})`, `Personen: ${r.seats}${o.price ? ` · Preis: ${money(o.price * r.seats)} – zahlbar direkt beim Veranstalter. Über diese Plattform wird keine Zahlung abgewickelt.` : ''}`, 'Über den Button kannst du die Reservierung ansehen oder stornieren.'], { label: 'Reservierung verwalten', a: 'verifyRes', id: r.code });
  mail(hostMail(o), `Neue Reservierung: ${r.name} (${r.seats}×)`, [`${r.name} hat ${r.seats} ${r.seats === 1 ? 'Platz' : 'Plätze'} für „${o.title}“ am ${fOcc(c)} reserviert.`, r.note ? `Nachricht: „${r.note}“` : ''].filter(Boolean), o.owner === 'johannes' || o.owner === 'me' ? { label: 'Im Gastgeber-Bereich ansehen', a: 'hostOcc', id: o.id + '~' + r.occ } : undefined);
}
A.hostOcc = (d) => { const [id, i] = d.id.split('~'); const o = offer(id); S.role = 'host'; S.persona = o.owner; S.v = [{ n: 'dash' }, { n: 'hocc', id, i }]; save(); render(true); };
const FORMS = {
  register: (f) => {
    const name = f.elements.name.value.trim(), email = f.elements.email.value.trim();
    const e = { rname: name.length < 2 ? 'Bitte gib deinen Namen an.' : '', remail: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? '' : 'Bitte gib eine gültige E-Mail-Adresse an.', rpw: f.elements.pw.value.length < 10 ? 'Mindestens 10 Zeichen.' : '', rterms: f.elements.terms.checked ? '' : 'Bitte akzeptiere die Bedingungen.' };
    Object.entries(e).forEach(([k, m]) => setErr('e-' + k, m)); if (Object.values(e).some(Boolean)) return;
    S.me = { name, email, verified: false };
    S.afterVerify = cur().n === 'detail' ? cur().id : null;
    mail(email, 'Bitte bestätige deine E-Mail-Adresse', [`Hallo ${name},`, 'willkommen im Allgäu Offline Club! Bitte bestätige deine E-Mail-Adresse, damit dein Konto aktiv wird.'], { label: 'E-Mail-Adresse bestätigen', a: 'verifyAcc', id: '1' });
    sheet = null; if (!S.afterVerify) S.v = [{ n: 'account' }]; save(); render(true); toast('Konto angelegt – bitte bestätige deine E-Mail im Demo-Postfach.');
  },
  report: (f) => { S.reports.unshift({ offer: sheet.id, reason: f.elements.reason.value, text: f.elements.text.value.trim(), done: false }); mail('team@allgaeu-offline-club (Admin)', 'Neue Meldung', [`Meldung zu „${offer(sheet.id).title}“: ${f.elements.reason.value}`]); sheet = null; save(); toast('Danke! Unser Team sieht sich das an.'); },
  cancelOcc: (f) => {
    const reason = f.elements.reason.value.trim(); if (reason.length < 5) { setErr('e-reason', 'Bitte einen Grund angeben.'); return; }
    const o = offer(sheet.id), i = +sheet.i, c = o.occ[i]; c.st = 'cancelled'; c.reason = reason;
    const affected = mineRes(o, i);
    affected.forEach((r) => mail(r.email, `Abgesagt: ${o.title} am ${fDay(c.day)}`, [`Hallo ${r.name},`, `leider muss „${o.title}“ am ${fOcc(c)} entfallen.`, `Grund: ${reason}`, o.price ? 'Da über die Plattform nichts bezahlt wurde, ist keine Erstattung nötig.' : ''].filter(Boolean)));
    sheet = null; save(); toast(`Abgesagt – ${affected.length + (c.taken ? ' + ' + c.taken + ' Demo-' : ' ')}Teilnehmende informiert.`);
  },
  addOcc: (f) => {
    const min = +f.elements.min.value, max = +f.elements.max.value, count = Math.min(26, Math.max(1, +f.elements.count.value || 1)), rep = +f.elements.rep.value;
    if (!f.elements.date.value) { setErr('e-cap', 'Bitte ein Datum wählen.'); return; }
    if (!(min >= 1 && max >= min)) { setErr('e-cap', 'Höchstzahl muss mindestens so groß sein wie die Mindestzahl.'); return; }
    const o = offer(sheet.id), d0 = dayFromYmd(f.elements.date.value);
    if (d0 < 1) { setErr('e-cap', 'Bitte ein Datum in der Zukunft wählen.'); return; }
    for (let k = 0; k < (rep ? count : 1); k++) o.occ.push({ day: d0 + k * rep, t: f.elements.t.value || '10:00', te: f.elements.te.value || '12:00', min, max, g: false, st: 'scheduled', taken: 0 });
    o.occ.sort((a, b) => a.day - b.day);
    sheet = null; save(); toast(`${rep ? count : 1} ${rep && count > 1 ? 'Termine' : 'Termin'} gespeichert.`);
  },
  onbProfile: (f) => {
    const d = { name: f.elements.name.value.trim(), tag: f.elements.tag.value.trim(), place: f.elements.place.value, type: f.elements.type.value, bio: f.elements.bio.value.trim() };
    const e = { hname: d.name.length < 2 ? 'Bitte einen Namen angeben.' : '', htag: d.tag.length < 3 ? 'Bitte kurz beschreiben, was du machst.' : '', hbio: d.bio.length < 80 ? `Bitte mindestens 80 Zeichen (bisher ${d.bio.length}).` : '' };
    Object.entries(e).forEach(([k, m]) => setErr('e-' + k, m)); if (Object.values(e).some(Boolean)) return;
    S.onb = { ...(S.onb || {}), ...d, docs: S.onb?.docs || [] }; save(); sheet.step = 2; render();
  },
  reviewHost: (f, btn) => {
    const h = S.hosts.find((x) => x.id === f.dataset.id);
    const scope = f.elements.scope.value.trim();
    if (btn === 'approve') {
      if (scope.length < 5) { setErr('e-scope', 'Bitte den geprüften Umfang angeben.'); return; }
      h.status = 'approved'; h.scope = scope;
      if (h.id === 'me') mail(S.me?.email || 'du', 'Dein Gastgeberprofil ist freigegeben', [`Hallo ${h.name},`, 'dein Profil wurde geprüft und freigegeben. Deine Erlebnisse können jetzt veröffentlicht werden.', `Geprüft: ${scope}`], { label: 'Zum Gastgeber-Bereich', a: 'openHost', id: 'me' });
      toast('Gastgeber freigegeben.');
    } else { h.status = 'changes'; toast('Änderungen erbeten.'); }
    save(); back();
  },
};
FORMS.wiz = () => {};

// ───────────────────────── Rendern ─────────────────────────
function logo() { return '<svg width="34" height="22" viewBox="0 0 34 22" aria-hidden="true"><path d="M1 20 L11 6 L17 13 L23 4 L33 20" fill="none" stroke="#24473a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg>'; }
const TABS = {
  guest: [['home', 'Start', 'house'], ['explore', 'Entdecken', 'search'], ['meetups', 'Treffen', 'users'], ['favs', 'Merkliste', 'heart'], ['account', 'Konto', 'user-round']],
  host: [['dash', 'Übersicht', 'layout-dashboard'], ['hoffers', 'Angebote', 'mountain'], ['hres', 'Reservierungen', 'list-checks'], ['hmat', 'Werbung', 'megaphone']],
  admin: [['adash', 'Übersicht', 'layout-dashboard'], ['ahosts', 'Gastgeber', 'badge-check'], ['aoffers', 'Angebote', 'mountain'], ['areports', 'Meldungen', 'flag'], ['amails', 'E-Mails', 'mail']],
};
const ROOTS = { home: 'home', explore: 'explore', meetups: 'meetups', favs: 'favs', account: 'account', dash: 'dash', hoffers: 'hoffers', hres: 'hres', hmat: 'hmat', adash: 'adash', ahosts: 'ahosts', aoffers: 'aoffers', areports: 'areports', amails: 'amails' };
function render(toTop) {
  const v = cur();
  const fn = V[v.n] || V.home;
  const r = fn(v);
  const unread = S.mails.filter((m) => !m.read).length;
  const rootTab = ROOTS[S.v[0].n];
  let sh = '';
  if (sheet && SH[sheet.n]) {
    const s = SH[sheet.n]();
    sh = `<div class="veil" data-a="veil"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(s.t)}"><div class="sh"><h2>${esc(s.t)}</h2><button class="ib" data-a="closeSheet" aria-label="Schließen">${ic('x')}</button></div>${s.steps ? `<div class="steps" style="padding-top:10px">${Array.from({ length: s.steps }, (_, k) => `<i class="${k <= (sheet.step || 0) ? 'on' : ''}"></i>`).join('')}</div>` : ''}<div class="sb">${s.body}</div>${s.foot ? `<div class="sf">${s.foot}</div>` : ''}</div></div>`;
  }
  const scrollEl = $app.querySelector('.scroll');
  const keep = !toTop && scrollEl ? scrollEl.scrollTop : 0;
  const focusId = document.activeElement?.id;
  const sel = document.activeElement?.selectionStart;
  $app.innerHTML = `<div class="demo"><b>Prototyp</b><div class="roles" role="group" aria-label="Rolle">${[['guest', 'Gast'], ['host', 'Gastgeber'], ['admin', 'Admin']].map(([k, l]) => `<button data-a="role" data-v="${k}" aria-pressed="${S.role === k}">${l}</button>`).join('')}</div><button class="mailbtn" data-a="inbox" aria-label="Demo-Postfach${unread ? `, ${unread} ungelesen` : ''}">${ic('mail', 's')}${unread ? `<i>${unread}</i>` : ''}</button></div>
    <header class="top">${r.top}</header><main class="scroll">${r.body}</main>${r.after || ''}
    <nav class="tabs" aria-label="Navigation">${TABS[S.role].map(([n, l, i]) => `<button data-a="tab" data-n="${n}" aria-current="${rootTab === n}">${ic(i)}${l}</button>`).join('')}</nav>${sh}${toastMsg ? `<div class="toast" role="status">${esc(toastMsg)}</div>` : ''}`;
  const ns = $app.querySelector('.scroll'); if (ns) ns.scrollTop = keep;
  if (focusId) { const el = document.getElementById(focusId); if (el && el.tagName === 'INPUT' && el.type === 'search') { el.focus(); try { el.setSelectionRange(sel, sel); } catch { /* */ } } }
  const g = $app.querySelector('[data-gal]');
  if (g) g.addEventListener('scroll', () => { const k = Math.round(g.scrollLeft / g.clientWidth); $app.querySelectorAll('.dots i').forEach((d, j) => d.classList.toggle('on', j === k)); }, { passive: true });
}

// ───────────────────────── Ereignisse ─────────────────────────
$app.addEventListener('click', (e) => {
  const t = e.target.closest('[data-a]');
  if (!t || t.disabled) return;
  if (t.dataset.a === 'veil') { if (e.target === t) A.closeSheet(); return; }
  if (t.dataset.a === 'fav') e.stopPropagation();
  if (t.tagName === 'INPUT' && t.type === 'checkbox') { A[t.dataset.a]?.(t.dataset, t); return; }
  if (t.closest('.fav') && t.dataset.a === 'open') return;
  e.preventDefault();
  const fn = A[t.dataset.a];
  if (fn) fn({ ...t.dataset }, t);
});
$app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[role=link]')) A.open(e.target.dataset); if (e.key === 'Enter' && e.target.dataset.in === 'q') e.target.blur(); });
$app.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; const btn = e.submitter?.value; if (f.dataset.form === 'reviewHost') FORMS.reviewHost(f, btn); });
$app.addEventListener('input', (e) => { if (e.target.dataset.in === 'q') { S.f.q = e.target.value; S.calDay = null; save(); const r = document.getElementById('results'); if (r) r.innerHTML = results(); } });
$app.addEventListener('change', (e) => {
  const t = e.target, k = t.dataset.ch;
  if (!k) return;
  if (k === 'place' || k === 'cat') { S.f[k] = t.value; S.calDay = null; S.mapSel = null; save(); render(); }
  if (k === 'persona') { S.persona = t.value; S.v = [{ n: S.v[0].n }]; save(); render(true); }
  if (k === 'matSel') { S.matSel = t.value; save(); render(); }
  if (k === 'doc') { const file = t.files[0]; if (!file) return; S.onb = S.onb || {}; S.onb.docs = S.onb.docs || []; S.onb.docs.push({ t: document.getElementById('doc-type').value, f: file.name }); save(); render(); }
  if (k === 'upload') {
    const file = t.files[0]; if (!file) return;
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const c = document.createElement('canvas'); const s = Math.min(1, 900 / img.width); c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const data = c.toDataURL('image/jpeg', 0.72); URL.revokeObjectURL(url); const o = offer(sheet.id); o.img = o.img.filter((x) => !x.startsWith('illustration:')); if (o.img.length < 6) o.img.push(data); save(); render(); };
    img.onerror = () => toast('Dieses Bild konnte nicht gelesen werden.');
    img.src = url;
  }
});
// Gastgeber werden ohne Konto: nach Registrierung weiter im Ablauf
const origBecome = A.becomeHost;
A.becomeHost = () => { S.wantHost = true; origBecome(); };
if (!S.seenIntro) sheet = { n: 'intro' };
render(true);
}
