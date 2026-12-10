// ZUSÄTZLICHE BEISPIELDATEN („Demo-Füllung“) – damit Karte und Listen allgäuweit gefüllt wirken.
// Alle Gastgeber*innen, Betriebe und Angebote hier sind frei erfunden (keine echten Personen oder Firmen).
// Jeder Eintrag trägt fill: true. Ausblenden: als Betreiber → Übersicht → „Beispielangebote“.
// Ganz entfernen: diese Datei löschen und die Zeile <script src="data-demo.js"> in index.html entfernen.
(function () {
  const C = window.CATALOG, EN = window.CATALOG_EN = window.CATALOG_EN || {};
  EN.hosts = EN.hosts || {}; EN.offers = EN.offers || {};

  Object.assign(C.places, {
    'Seeg': [47.654, 10.609], 'Oy-Mittelberg': [47.637, 10.42], 'Oberstaufen': [47.555, 10.023], 'Fischen': [47.458, 10.272],
    'Ottobeuren': [47.941, 10.3], 'Isny': [47.692, 10.039], 'Hopfen am See': [47.603, 10.681], 'Lindau': [47.546, 9.684],
    'Memmingen': [47.984, 10.181], 'Bad Wörishofen': [48.006, 10.597], 'Obergünzburg': [47.845, 10.416], 'Altusried': [47.807, 10.214],
    'Balderschwang': [47.468, 10.105], 'Lechbruck': [47.701, 10.8], 'Scheidegg': [47.582, 9.846], 'Rettenberg': [47.574, 10.295],
    'Tannheim (Tirol)': [47.499, 10.517], 'Reutte (Tirol)': [47.484, 10.719], 'Riezlern (Kleinwalsertal)': [47.356, 10.188],
  });

  // Termin-Helfer: jede Woche am Wochentag w (0=So … 6=Sa), n Wochen lang; bzw. feste Sommertermine.
  const wk = (w, t, te, taken) => taken.map((x, k) => ({ w, k, t, te, taken: x }));
  const fix = (days, t, te, taken) => days.map((d, i) => ({ abs: d, t, te, taken: (taken || [])[i] || 0 }));

  const H = (id, de, en) => { C.hosts.push(Object.assign({ id, since: '2026', fill: true }, de)); if (en) EN.hosts[id] = en; };
  const O = (de, en) => { C.offers.push(Object.assign({ fill: true }, de)); if (en) EN.offers[de.id] = en; };

  // ---------- Gastgeber*innen (erfunden) ----------
  H('thomas', { name: 'Thomas Reiter', first: 'Thomas', role: 'Zertifizierter Sommelier im Hotel am Panoramablick', place: 'Seeg', status: 'approved', scope: 'Identität, Gewerbe und Sommelier-Zertifikat (IHK) geprüft', langs: 'Deutsch, Englisch', bio: 'Ich leite den Weinkeller unseres Hotels oberhalb von Seeg. Von der Terrasse sieht man an klaren Tagen von der Zugspitze bis zum Säuling – der schönste Ort, den ich mir für eine Weinprobe vorstellen kann.' },
    { role: 'Certified sommelier at a panorama hotel', scope: 'Identity, business registration and sommelier certificate (IHK) verified', langs: 'German, English', bio: 'I run the wine cellar of our hotel above Seeg. On clear days the terrace looks out from the Zugspitze to the Säuling – the most beautiful place I can imagine for a wine tasting.' });
  H('bergteam', { name: 'Bergtouren-Team Oy', first: 'Bergtouren-Team Oy', role: 'Bergtouren-Anbieter mit staatlich geprüften Bergführer*innen', place: 'Oy-Mittelberg', status: 'approved', scope: 'Gewerbe, Haftpflichtversicherung und Bergführer-Ausbildungen geprüft', langs: 'Deutsch, Englisch', bio: 'Wir sind ein kleines Team aus vier Bergführer*innen und bieten von Mai bis Oktober geführte Touren im Oberallgäu und Tannheimer Tal an – vom Familienausflug bis zur ersten Gipfeltour mit Kletterstellen.' },
    { role: 'Mountain tour operator with state-certified guides', scope: 'Business registration, liability insurance and guide qualifications verified', langs: 'German, English', bio: 'We are a small team of four mountain guides offering guided tours in the Oberallgäu and the Tannheim valley from May to October – from family outings to your first summit with easy scrambling.' });
  H('marlene', { name: 'Marlene Hörmann', first: 'Marlene', role: 'Käsesommelière in der Dorfsennerei', place: 'Oberstaufen', status: 'approved', scope: 'Identität, Gewerbe und Lebensmittelhygiene geprüft', langs: 'Deutsch', bio: 'In unserer Sennerei wird seit 1912 Bergkäse gemacht. Ich erzähle gern, warum Heumilch, Zeit und Geduld den Unterschied machen.' },
    { role: 'Cheese sommelier at the village dairy', scope: 'Identity, business registration and food hygiene verified', langs: 'German', bio: 'Our dairy has been making mountain cheese since 1912. I love explaining why hay milk, time and patience make all the difference.' });
  H('rosa', { name: 'Rosa Kling', first: 'Rosa', role: 'Köchin & Gastwirtin', place: 'Fischen', status: 'approved', scope: 'Identität, Gewerbe und Lebensmittelhygiene geprüft', langs: 'Deutsch, Englisch', bio: 'In unserem Gasthaus koche ich seit 20 Jahren Allgäuer Küche. Kässpatzen sind keine Kunst – aber es gibt ein paar Tricks.' },
    { role: 'Cook & innkeeper', scope: 'Identity, business registration and food hygiene verified', langs: 'German, English', bio: 'I have been cooking Allgäu food in our inn for 20 years. Cheese spätzle are not rocket science – but there are a few tricks.' });
  H('hannah', { name: 'Hannah Vogel', first: 'Hannah', role: 'Yogalehrerin (500 h)', place: 'Hopfen am See', status: 'approved', scope: 'Identität, Gewerbe und Yoga-Ausbildung geprüft', langs: 'Deutsch, Englisch', bio: 'Ich unterrichte ruhiges Hatha-Yoga – im Winter im Studio, im Sommer auf der Wiese mit Blick auf den Hopfensee.' },
    { role: 'Yoga teacher (500 h)', scope: 'Identity, business registration and yoga training verified', langs: 'German, English', bio: 'I teach gentle hatha yoga – in winter in the studio, in summer on the meadow overlooking Lake Hopfensee.' });
  H('ines', { name: 'Ines Wagner', first: 'Ines', role: 'Keramikerin', place: 'Kempten', status: 'approved', scope: 'Identität und Gewerbe geprüft', langs: 'Deutsch, Englisch', bio: 'Mein Atelier liegt in einem alten Gewölbe in Kempten. Abends wird es zur offenen Töpferwerkstatt.' },
    { role: 'Ceramic artist', scope: 'Identity and business registration verified', langs: 'German, English', bio: 'My studio is in an old vaulted cellar in Kempten. In the evenings it becomes an open pottery workshop.' });
  H('monika', { name: 'Monika Fendt', first: 'Monika', role: 'Kerzenmacherin', place: 'Obergünzburg', status: 'approved', scope: 'Identität und Gewerbe geprüft', langs: 'Deutsch', bio: 'Seit 15 Jahren ziehe ich in unserer Werkstatt Kerzen. Im Advent kommen Familien aus dem ganzen Ostallgäu.' },
    { role: 'Candle maker', scope: 'Identity and business registration verified', langs: 'German', bio: 'I have been drawing candles in our workshop for 15 years. In Advent families come from all over the eastern Allgäu.' });
  H('josef', { name: 'Josef Mayr', first: 'Josef', role: 'Landwirt mit Hofkäserei', place: 'Altusried', status: 'approved', scope: 'Identität, Gewerbe und Lebensmittelhygiene geprüft', langs: 'Deutsch', bio: 'Auf unserem Hof leben 35 Kühe. Kinder dürfen bei uns streicheln, füttern und zuschauen, wie Käse entsteht.' },
    { role: 'Farmer with farm dairy', scope: 'Identity, business registration and food hygiene verified', langs: 'German', bio: 'There are 35 cows on our farm. Children can pet them, feed them and watch how cheese is made.' });
  H('max', { name: 'Max T.', first: 'Max', role: 'Organisiert Treffen in Kaufbeuren', place: 'Kaufbeuren', status: 'community', langs: 'Deutsch, Englisch', bio: 'Ich bin selbst vor zwei Jahren ins Allgäu gezogen und weiß, wie schwer der Anfang sein kann.' },
    { role: 'Organises meetups in Kaufbeuren', langs: 'German, English', bio: 'I moved to the Allgäu two years ago myself and know how hard the start can be.' });
  H('toni', { name: 'Toni H.', first: 'Toni', role: 'Organisiert Treffen in Sonthofen', place: 'Sonthofen', status: 'community', langs: 'Deutsch', bio: 'Samstags wandere ich gern – lieber in netter Runde als allein.' },
    { role: 'Organises meetups in Sonthofen', langs: 'German', bio: 'I like hiking on Saturdays – better in good company than alone.' });

  H('martina', { name: 'Martina Albrecht', first: 'Martina', role: 'Zertifizierte Gästeführerin', place: 'Kempten', status: 'approved', scope: 'Identität, Gewerbe und Gästeführer-Zertifikat geprüft', langs: 'Deutsch, Englisch', bio: 'Kempten ist eine der ältesten Städte Deutschlands. Ich erzähle seine Geschichte am liebsten abends, wenn die Gassen still werden.' },
    { role: 'Certified city guide', scope: 'Identity, business registration and guide certificate verified', langs: 'German, English', bio: 'Kempten is one of the oldest towns in Germany. I like telling its story in the evening, when the lanes go quiet.' });
  H('andreas', { name: 'Andreas Kolb', first: 'Andreas', role: 'Braumeister einer kleinen Hausbrauerei', place: 'Kempten', status: 'approved', scope: 'Identität, Gewerbe, Meisterbrief und Lebensmittelhygiene geprüft', langs: 'Deutsch', bio: 'In unserem Sudhaus in der Altstadt brauen wir 1.000 Liter im Monat – genug für Stammgäste und Neugierige.' },
    { role: 'Master brewer at a small brewpub', scope: 'Identity, business registration, master certificate and food hygiene verified', langs: 'German', bio: 'In our brewhouse in the old town we brew 1,000 litres a month – enough for regulars and the curious.' });
  H('kilian', { name: 'Kilian Huber', first: 'Kilian', role: 'Kunstschmied', place: 'Kempten', status: 'approved', scope: 'Identität, Gewerbe und Meisterbrief geprüft', langs: 'Deutsch, Englisch', bio: 'In meiner Schmiede in Sankt Mang brennt das Feuer seit drei Generationen. Heute schmiede ich Messer, Tore und Geländer.' },
    { role: 'Artist blacksmith', scope: 'Identity, business registration and master certificate verified', langs: 'German, English', bio: 'The fire in my forge in Sankt Mang has burned for three generations. Today I forge knives, gates and railings.' });
  H('sepp', { name: 'Sepp Wanner', first: 'Sepp', role: 'Natur- und Landschaftsführer', place: 'Kempten', status: 'approved', scope: 'Identität, Gewerbe und Ausbildung zum Natur- und Landschaftsführer geprüft', langs: 'Deutsch', bio: 'Ich zeige die Natur direkt vor der Haustür – an der Iller, in den Tobeln und auf den Hügeln rund um Kempten.' },
    { role: 'Nature and landscape guide', scope: 'Identity, business registration and nature guide training verified', langs: 'German', bio: 'I show the nature right on your doorstep – along the Iller, in the gorges and on the hills around Kempten.' });
  H('nora', { name: 'Nora Seidl', first: 'Nora', role: 'Fotografin', place: 'Kempten', status: 'approved', scope: 'Identität und Gewerbe geprüft', langs: 'Deutsch, Englisch', bio: 'Ich fotografiere Hochzeiten und Menschen in der Region – und zeige gern, wie viel ein Handy kann, wenn man weiß, wohin man schaut.' },
    { role: 'Photographer', scope: 'Identity and business registration verified', langs: 'German, English', bio: 'I photograph weddings and people in the region – and love showing how much a phone can do when you know where to look.' });
  H('sophie', { name: 'Sophie Brenner', first: 'Sophie', role: 'Köchin mit eigener Kochschule', place: 'Kempten', status: 'approved', scope: 'Identität, Gewerbe und Lebensmittelhygiene geprüft', langs: 'Deutsch, Englisch, Französisch', bio: 'Nach Stationen in Lyon und Salzburg koche ich heute Allgäuer Küche – mit Respekt vor dem Original und Freude am Neuen.' },
    { role: 'Chef with her own cookery school', scope: 'Identity, business registration and food hygiene verified', langs: 'German, English, French', bio: 'After working in Lyon and Salzburg I now cook Allgäu food – respecting the original and enjoying something new.' });
  H('miriam', { name: 'Miriam Roth', first: 'Miriam', role: 'Yogalehrerin (200 h)', place: 'Kempten', status: 'approved', scope: 'Identität, Gewerbe und Yoga-Ausbildung geprüft', langs: 'Deutsch, Englisch', bio: 'In meinem kleinen Dachstudio über der Altstadt unterrichte ich ruhiges Yoga für alle, die gerade keinen Sport, sondern Pause brauchen.' },
    { role: 'Yoga teacher (200 h)', scope: 'Identity, business registration and yoga training verified', langs: 'German, English', bio: 'In my small attic studio above the old town I teach gentle yoga for anyone who needs a pause rather than a workout.' });
  H('vroni', { name: 'Vroni Kustermann', first: 'Vroni', role: 'Chorleiterin & Volksmusikantin', place: 'Altusried', status: 'approved', scope: 'Identität und Gewerbe geprüft', langs: 'Deutsch', bio: 'Ich singe, seit ich laufen kann, und leite zwei Chöre. Jodeln ist keine Hexerei – nur ein bisschen Mut.' },
    { role: 'Choir leader & folk musician', scope: 'Identity and business registration verified', langs: 'German', bio: 'I have sung since I could walk and lead two choirs. Yodelling isn’t magic – it just takes a little courage.' });

  // ---------- Angebote (erfunden) ----------
  const PAY = 'Bar oder EC-Karte vor Ort', PAY_EN = 'Cash or debit card on site';
  const C48 = 'Kostenlos stornieren bis 48 Stunden vor Beginn.', C48_EN = 'Free cancellation up to 48 hours before the start.';
  const C24 = 'Kostenlos stornieren bis 24 Stunden vor Beginn.', C24_EN = 'Free cancellation up to 24 hours before the start.';
  const SUMMER = ['2027-06-05', '2027-06-19', '2027-07-03'], SUMMER2 = ['2027-06-12', '2027-06-26', '2027-07-10'], SUMMER3 = ['2027-05-29', '2027-06-20', '2027-07-18'];

  O({ id: 'weinprobe-seeg', geo: [47.6575, 10.6152], type: 'exp', host: 'thomas', title: 'Weinverkostung mit Alpenpanorama', tags: ['genuss'], place: 'Seeg', price: 6900, dur: 150, min: 4, max: 14,
    sub: 'Sechs Weine aus Österreich, Südtirol und vom Bodensee – mit Blick auf die Allgäuer Alpen.',
    desc: ['Im Panoramasaal unseres Hotels verkosten wir sechs Weine, die zur Landschaft passen: vom frischen Grünen Veltliner bis zum kräftigen Lagrein. Ich erkläre, worauf es beim Probieren ankommt – verständlich und ohne Fachchinesisch.', 'Dazu gibt es kleine Häppchen aus unserer Küche. Bei klarem Wetter beginnen wir auf der Terrasse zum Sonnenuntergang.'],
    inc: ['6 Weine (je 0,05 l)', 'Häppchen und Wasser', 'Verkostungsnotizen zum Mitnehmen'], bring: ['Nichts – nur Neugier'],
    mp: 'Hotel am Panoramablick, Rezeption', addr: 'Ortsrand Seeg (genaue Adresse nach Reservierung)', setting: 'Drinnen, bei schönem Wetter Terrasse', age: 'ab 18 Jahren',
    pay: PAY, cancel: C48, imgs: ['img/kaeserei.jpg', 'img/weinabend.jpg'], dates: wk(5, '18:30', '21:00', [9, 4, 0, 2]) },
    { title: 'Wine tasting with an Alpine panorama', sub: 'Six wines from Austria, South Tyrol and Lake Constance – with a view of the Allgäu Alps.',
      desc: ['In our hotel’s panorama room we taste six wines that suit the landscape: from a fresh Grüner Veltliner to a powerful Lagrein. I explain what matters when tasting – clearly and without jargon.', 'Small bites from our kitchen are included. In clear weather we start on the terrace at sunset.'],
      inc: ['6 wines (0.05 l each)', 'Small bites and water', 'Tasting notes to take home'], bring: ['Nothing – just curiosity'], mp: 'Panorama hotel, reception', addr: 'Edge of Seeg (exact address after reservation)', setting: 'Indoors, terrace in good weather', age: '18+', pay: PAY_EN, cancel: C48_EN });
  O({ id: 'weinmenue-seeg', geo: [47.6569, 10.6141], type: 'exp', host: 'thomas', title: 'Fünf Gänge, fünf Weine: Sommelier-Abend', tags: ['genuss', 'kochen'], place: 'Seeg', price: 11900, dur: 210, min: 6, max: 20,
    sub: 'Ein Menü der Hotelküche – zu jedem Gang erklärt der Sommelier den passenden Wein.',
    desc: ['Einmal im Monat kochen unser Küchenchef und ich gemeinsam: fünf Gänge aus regionalen Zutaten, dazu fünf Weine. Zwischen den Gängen erzähle ich, warum genau dieser Wein passt.', 'Ein Abend für Genießer*innen und alle, die wissen wollen, wie Essen und Wein zusammenspielen. Vegetarisch auf Anfrage.'],
    inc: ['5-Gänge-Menü', '5 Weine (je 0,1 l), Wasser, Kaffee'], bring: ['Bitte Unverträglichkeiten bei der Reservierung angeben'],
    mp: 'Hotel am Panoramablick, Restaurant', addr: 'Ortsrand Seeg (genaue Adresse nach Reservierung)', setting: 'Drinnen', age: 'ab 18 Jahren',
    pay: PAY, cancel: 'Kostenlos stornieren bis 5 Tage vor Beginn.', imgs: [], cover: { icon: 'wine' }, dates: [{ w: 6, k: 1, t: '18:30', te: '22:00', taken: 12 }, { w: 6, k: 5, t: '18:30', te: '22:00', taken: 3 }] },
    { title: 'Five courses, five wines: a sommelier evening', sub: 'A menu from the hotel kitchen – the sommelier explains the matching wine for every course.',
      desc: ['Once a month our head chef and I cook together: five courses made from regional produce, paired with five wines. Between courses I explain why exactly this wine works.', 'An evening for food lovers and anyone curious about how food and wine play together. Vegetarian on request.'],
      inc: ['5-course menu', '5 wines (0.1 l each), water, coffee'], bring: ['Please mention any intolerances when reserving'], mp: 'Panorama hotel, restaurant', addr: 'Edge of Seeg (exact address after reservation)', setting: 'Indoors', age: '18+', pay: PAY_EN, cancel: 'Free cancellation up to 5 days before the start.' });

  O({ id: 'gipfeltour-gruenten', geo: [47.5435, 10.3045], type: 'exp', host: 'bergteam', title: 'Geführte Gipfeltour auf den Grünten', tags: ['wandern'], place: 'Rettenberg', price: 4900, dur: 360, min: 4, max: 10, season: 'Bergsommer Mai bis Oktober',
    sub: 'Auf den „Wächter des Allgäus“ – mit Bergführer, Gipfelbrotzeit und Weitblick bis zum Bodensee.',
    desc: ['Wir steigen in gemütlichem Tempo rund 900 Höhenmeter zum Gipfel auf. Unterwegs erklärt dein*e Bergführer*in Wetter, Gelände und die Geschichte des Grünten.', 'Am Gipfel gibt es eine Brotzeit, bevor es über einen anderen Weg zurück ins Tal geht. Gute Grundkondition reicht.'],
    inc: ['Staatlich geprüfte*r Bergführer*in', 'Gipfelbrotzeit', 'Leihstöcke auf Wunsch'], bring: ['Feste Bergschuhe', 'Regenjacke, 1,5 l Wasser'],
    mp: 'Wanderparkplatz Rettenberg', addr: 'Wanderparkplatz, 87549 Rettenberg', setting: 'Draußen', age: 'ab 12 Jahren',
    pay: 'Bar oder per Überweisung', cancel: C48 + ' Bei Gewitter-Gefahr verschieben wir.', imgs: [], cover: { icon: 'mountain' }, dates: fix(SUMMER, '08:00', '14:00', [6, 2]) },
    { title: 'Guided summit tour up the Grünten', sub: 'Up the “guardian of the Allgäu” – with a guide, a summit snack and views as far as Lake Constance.',
      desc: ['We climb about 900 metres to the summit at a comfortable pace. On the way your guide explains weather, terrain and the history of the Grünten.', 'At the top there is a snack before we take a different path back down. Basic fitness is enough.'],
      inc: ['State-certified mountain guide', 'Summit snack', 'Hiking poles on request'], bring: ['Sturdy hiking boots', 'Rain jacket, 1.5 l of water'], mp: 'Hikers’ car park Rettenberg', addr: 'Hikers’ car park, 87549 Rettenberg', setting: 'Outdoors', age: '12+', pay: 'Cash or bank transfer', cancel: C48_EN + ' We postpone if thunderstorms are likely.' });
  O({ id: 'familienwanderung-oy', geo: [47.6411, 10.4262], type: 'exp', host: 'bergteam', title: 'Familienwanderung zum Rottachsee', tags: ['wandern', 'familie', 'natur'], place: 'Oy-Mittelberg', price: 1900, dur: 180, min: 4, max: 16,
    sub: 'Eine kurze Tour mit Spielen, Tierspuren und Picknick am See – für Kinder ab 5 Jahren.',
    desc: ['Auf flachen Wegen wandern wir zum Rottachsee. Unterwegs suchen die Kinder Tierspuren, bauen ein Floß aus Ästen und lernen, wie man sich im Wald orientiert.', 'Am See machen wir Picknick. Kinderwagen-tauglich ist die Strecke nicht, Trage geht gut.'],
    inc: ['Wanderführer*in', 'Kleines Entdecker-Heft für Kinder'], bring: ['Picknick und Getränke', 'Wetterfeste Kleidung'],
    mp: 'Kurpark Oy', addr: 'Kurpark, 87466 Oy-Mittelberg', setting: 'Draußen', age: 'Kinder ab 5 Jahren (Preis pro Person)',
    pay: 'Bar vor Ort', cancel: C24, imgs: ['img/familie-kraeuter.jpg', 'img/bergtour-gruppe.jpg'], dates: fix(SUMMER3, '10:00', '13:00', [8, 2]) },
    { title: 'Family hike to Lake Rottachsee', sub: 'A short tour with games, animal tracks and a picnic by the lake – for children aged 5 and up.',
      desc: ['On flat paths we walk to Lake Rottachsee. On the way the children look for animal tracks, build a raft from sticks and learn how to find their way in the forest.', 'We have a picnic by the lake. The route is not suitable for pushchairs; a baby carrier works well.'],
      inc: ['Hiking guide', 'Little explorer booklet for children'], bring: ['Picnic and drinks', 'Weatherproof clothing'], mp: 'Spa park Oy', addr: 'Spa park, 87466 Oy-Mittelberg', setting: 'Outdoors', age: 'Children 5+ (price per person)', pay: 'Cash on site', cancel: C24_EN });

  O({ id: 'kaeseseminar-oberstaufen', geo: [47.5562, 10.0251], type: 'exp', host: 'marlene', title: 'Käseseminar in der Dorfsennerei', tags: ['genuss', 'huette'], place: 'Oberstaufen', price: 4500, dur: 120, min: 4, max: 12,
    sub: 'Vom Kessel bis zum Reifekeller – mit Verkostung von sechs Bergkäsen.',
    desc: ['Wir schauen dem Senn beim Käsen zu, gehen in den Reifekeller und lernen, woran man guten Bergkäse erkennt.', 'Zum Schluss verkosten wir sechs Käse unterschiedlichen Alters mit Brot und Most.'],
    inc: ['Führung durch Sennerei und Keller', '6 Käse, Brot, Apfelmost'], bring: ['Warme Jacke für den Keller'],
    mp: 'Dorfsennerei, Laden', addr: 'Ortsmitte, 87534 Oberstaufen', setting: 'Drinnen', age: 'für alle Altersgruppen',
    pay: PAY, cancel: C24, imgs: [], cover: { icon: 'utensils' }, dates: wk(3, '10:00', '12:00', [7, 3, 0, 1]) },
    { title: 'Cheese seminar at the village dairy', sub: 'From the copper kettle to the ripening cellar – with a tasting of six mountain cheeses.',
      desc: ['We watch the cheesemaker at work, visit the ripening cellar and learn how to recognise good mountain cheese.', 'Finally we taste six cheeses of different ages with bread and cider.'],
      inc: ['Tour of the dairy and cellar', '6 cheeses, bread, apple cider'], bring: ['Warm jacket for the cellar'], mp: 'Village dairy, shop', addr: 'Village centre, 87534 Oberstaufen', setting: 'Indoors', age: 'All ages', pay: PAY_EN, cancel: C24_EN });

  O({ id: 'kaesspatzen-fischen', geo: [47.4588, 10.2705], type: 'exp', host: 'rosa', title: 'Kässpatzen-Kochkurs im Gasthaus', tags: ['kochen', 'genuss'], place: 'Fischen', price: 5900, dur: 180, min: 4, max: 10,
    sub: 'Spätzle schaben, Käse schichten, Zwiebeln rösten – und danach gemeinsam essen.',
    desc: ['In der Gasthausküche zeige ich dir, wie echte Allgäuer Kässpatzen gelingen: der richtige Teig, das Schaben vom Brett und welche Käse hineingehören.', 'Danach sitzen wir zusammen in der Stube und essen, was wir gekocht haben. Dazu ein Salat aus dem Garten.'],
    inc: ['Alle Zutaten', 'Gemeinsames Essen mit Getränk', 'Rezeptkarte'], bring: ['Schürze, wenn vorhanden'],
    mp: 'Gasthaus, Hintereingang Küche', addr: 'Ortsmitte, 87538 Fischen im Allgäu', setting: 'Drinnen', age: 'ab 10 Jahren',
    pay: PAY, cancel: C48, imgs: ['img/kochkurs-2.jpg', 'img/kochkurs.jpg'], dates: wk(4, '17:00', '20:00', [6, 2, 0]) },
    { title: 'Cheese spätzle cooking class at the inn', sub: 'Scrape spätzle, layer the cheese, fry the onions – then eat together.',
      desc: ['In the inn’s kitchen I show you how to make real Allgäu cheese spätzle: the right dough, scraping it off the board and which cheeses belong in it.', 'Afterwards we sit together in the parlour and eat what we cooked, with a salad from the garden.'],
      inc: ['All ingredients', 'Shared meal with a drink', 'Recipe card'], bring: ['An apron, if you have one'], mp: 'Inn, kitchen back entrance', addr: 'Village centre, 87538 Fischen im Allgäu', setting: 'Indoors', age: '10+', pay: PAY_EN, cancel: C48_EN });

  O({ id: 'yoga-hopfensee', geo: [47.6038, 10.6797], type: 'exp', host: 'hannah', title: 'Yoga am Hopfensee', tags: ['yoga', 'natur'], place: 'Hopfen am See', price: 2200, dur: 75, min: 3, max: 15, season: 'Sommer',
    sub: 'Sanftes Hatha-Yoga auf der Wiese – mit Blick über den See bis zu den Königsschlössern.',
    desc: ['Wir üben in Ruhe auf der Uferwiese: Atem, sanfte Haltungen und eine lange Entspannung. Für Anfänger*innen geeignet.', 'Matten bringe ich mit. Bei Regen weichen wir ins Studio aus.'],
    inc: ['Yogamatte und Decke', 'Tee nach der Stunde'], bring: ['Bequeme Kleidung'],
    mp: 'Uferwiese beim Kurpark', addr: 'Uferpromenade, 87629 Hopfen am See', setting: 'Draußen', age: 'ab 14 Jahren',
    pay: 'Bar vor Ort', cancel: C24, imgs: ['img/yoga-wiese.jpg'], dates: fix(SUMMER3, '08:00', '09:15', [6, 3]) },
    { title: 'Yoga by Lake Hopfensee', sub: 'Gentle hatha yoga on the meadow – looking across the lake to the royal castles.',
      desc: ['We practise calmly on the lakeside meadow: breathing, gentle poses and a long relaxation. Suitable for beginners.', 'I bring the mats. If it rains we move into the studio.'],
      inc: ['Yoga mat and blanket', 'Tea after class'], bring: ['Comfortable clothes'], mp: 'Lakeside meadow by the spa park', addr: 'Lakeside promenade, 87629 Hopfen am See', setting: 'Outdoors', age: '14+', pay: 'Cash on site', cancel: C24_EN });
  O({ id: 'yoga-abend-hopfen', geo: [47.6025, 10.6825], type: 'exp', host: 'hannah', title: 'Abendyoga im Studio', tags: ['yoga'], place: 'Hopfen am See', price: 1800, dur: 75, min: 2, max: 10,
    sub: 'Den Tag ausklingen lassen: ruhiges Yoga im warmen Holzstudio.',
    desc: ['Eine ruhige Stunde für alle Niveaus mit Fokus auf Rücken und Schultern. Danach gibt es Tee am Kachelofen.', 'Auch für Urlaubsgäste ohne Vorerfahrung.'],
    inc: ['Matte, Decke und Kissen', 'Tee'], bring: ['Warme Socken'],
    mp: 'Yogastudio im Ort', addr: 'Ortsmitte, 87629 Hopfen am See', setting: 'Drinnen', age: 'ab 14 Jahren',
    pay: 'Bar vor Ort', cancel: C24, imgs: [], cover: { icon: 'sunrise' }, dates: wk(3, '19:00', '20:15', [4, 2, 1, 0]) },
    { title: 'Evening yoga in the studio', sub: 'Wind down the day: calm yoga in a warm wooden studio.',
      desc: ['A quiet hour for all levels focusing on back and shoulders. Afterwards there is tea by the tiled stove.', 'Also for holiday guests without experience.'],
      inc: ['Mat, blanket and cushion', 'Tea'], bring: ['Warm socks'], mp: 'Yoga studio in the village', addr: 'Village centre, 87629 Hopfen am See', setting: 'Indoors', age: '14+', pay: 'Cash on site', cancel: C24_EN });

  O({ id: 'toepferabend-kempten', geo: [47.7251, 10.3172], type: 'exp', host: 'ines', title: 'Töpferabend für Einsteiger*innen', tags: ['kreativ'], place: 'Kempten', price: 4500, dur: 150, min: 3, max: 8,
    sub: 'Nach Feierabend an die Scheibe – mit Tee, Musik und einem eigenen Becher.',
    desc: ['Im Gewölbeatelier probierst du die Töpferscheibe aus oder baust frei mit den Händen. Ich helfe, bis der erste Becher steht.', 'Dein Stück wird glasiert und gebrannt – nach drei Wochen kannst du es abholen.'],
    inc: ['Ton, Glasur und Brand für 1 Stück', 'Tee'], bring: ['Kleidung, die schmutzig werden darf'],
    mp: 'Atelier im Gewölbe', addr: 'Altstadt, 87435 Kempten (Allgäu)', setting: 'Drinnen', age: 'ab 16 Jahren',
    pay: PAY, cancel: C48, imgs: ['img/toepfern-2.jpg', 'img/toepfern.jpg'], dates: wk(3, '18:30', '21:00', [6, 3, 0]) },
    { title: 'Pottery evening for beginners', sub: 'Off work and onto the wheel – with tea, music and a cup of your own.',
      desc: ['In the vaulted studio you try the potter’s wheel or build freely by hand. I help until your first cup stands.', 'Your piece is glazed and fired – you can pick it up after three weeks.'],
      inc: ['Clay, glaze and firing for 1 piece', 'Tea'], bring: ['Clothes that can get dirty'], mp: 'Vaulted studio', addr: 'Old town, 87435 Kempten (Allgäu)', setting: 'Indoors', age: '16+', pay: PAY_EN, cancel: C48_EN });

  O({ id: 'kerzenziehen-oberguenzburg', geo: [47.8462, 10.4185], type: 'exp', host: 'monika', title: 'Kerzenziehen im Advent', tags: ['kreativ', 'familie'], place: 'Obergünzburg', price: 1500, dur: 90, min: 2, max: 16,
    sub: 'Schicht für Schicht zur eigenen Kerze – mit Punsch und Plätzchen.',
    desc: ['In der warmen Werkstatt tauchst du den Docht immer wieder ins farbige Wachs, bis deine Kerze dick genug ist. Kinder lieben es.', 'Pro Person ziehen wir zwei Kerzen. Dazu gibt es Kinderpunsch und Plätzchen.'],
    inc: ['Wachs für 2 Kerzen', 'Kinderpunsch und Plätzchen'], bring: ['Alte Kleidung'],
    mp: 'Kerzenwerkstatt Fendt', addr: 'Ortsmitte, 87634 Obergünzburg', setting: 'Drinnen', age: 'Kinder ab 4 Jahren mit Begleitung (Preis pro Person)',
    pay: 'Bar vor Ort', cancel: C24, imgs: [], cover: { icon: 'flame' }, dates: wk(6, '14:00', '15:30', [12, 7, 2]) },
    { title: 'Candle dipping in Advent', sub: 'Layer by layer to your own candle – with punch and cookies.',
      desc: ['In the warm workshop you dip the wick into coloured wax again and again until your candle is thick enough. Children love it.', 'Everyone makes two candles. Children’s punch and cookies are included.'],
      inc: ['Wax for 2 candles', 'Children’s punch and cookies'], bring: ['Old clothes'], mp: 'Fendt candle workshop', addr: 'Village centre, 87634 Obergünzburg', setting: 'Indoors', age: 'Children 4+ with an adult (price per person)', pay: 'Cash on site', cancel: C24_EN });
  O({ id: 'hofkaeserei-altusried', geo: [47.8048, 10.2105], type: 'exp', host: 'josef', title: 'Bauernhof & Käserei für Familien', tags: ['familie', 'genuss', 'natur'], place: 'Altusried', price: 1200, dur: 120, min: 4, max: 20,
    sub: 'Kälber streicheln, Kühe füttern und zuschauen, wie aus Milch Käse wird.',
    desc: ['Wir gehen gemeinsam durch den Stall, die Kinder füttern die Kälber und dürfen auf den Traktor.', 'In der Hofkäserei zeige ich, wie Käse entsteht – und am Ende probieren alle.'],
    inc: ['Hofführung', 'Käseprobe und Milch'], bring: ['Gummistiefel oder feste Schuhe'],
    mp: 'Hof Mayr, Hofeinfahrt', addr: 'Ortsteil bei Altusried (Adresse nach Reservierung)', setting: 'Drinnen und draußen', age: 'für alle Altersgruppen (Preis pro Person)',
    pay: 'Bar vor Ort', cancel: C24, imgs: [], cover: { icon: 'baby' }, dates: wk(3, '15:00', '17:00', [9, 5, 0]) },
    { title: 'Farm & dairy for families', sub: 'Pet the calves, feed the cows and watch milk turn into cheese.',
      desc: ['We walk through the barn together; the children feed the calves and can climb onto the tractor.', 'In the farm dairy I show how cheese is made – and at the end everyone gets a taste.'],
      inc: ['Farm tour', 'Cheese tasting and milk'], bring: ['Wellies or sturdy shoes'], mp: 'Mayr farm, entrance', addr: 'Hamlet near Altusried (address after reservation)', setting: 'Indoors and outdoors', age: 'All ages (price per person)', pay: 'Cash on site', cancel: C24_EN });

  // Kempten (Startgebiet) – ohne eigenes Foto: Kategorie-Motiv statt Bild
  O({ id: 'laternenfuehrung-kempten', geo: [47.7262, 10.3149], type: 'exp', host: 'martina', title: 'Laternenführung: 2000 Jahre Kempten', tags: ['kultur', 'familie'], place: 'Kempten', price: 1500, dur: 90, min: 6, max: 20,
    sub: 'Von den Römern bis zur Fürstäbtischen Residenz – Geschichte im Laternenschein.',
    desc: ['Wir starten am Rathausplatz und gehen durch die Altstadt bis zur Residenz. Unterwegs erzähle ich von Cambodunum, von Fürstäbten und Bürgern – und warum Kempten lange zwei Städte war.', 'Jede*r bekommt eine Laterne. Die Führung ist gemütlich, ohne Steigungen und auch für Kinder ab 8 Jahren spannend.'],
    inc: ['Laterne', 'Kleiner Stadtplan zum Mitnehmen'], bring: ['Warme Kleidung'],
    mp: 'Rathausplatz, am Brunnen', addr: 'Rathausplatz, 87435 Kempten (Allgäu)', setting: 'Draußen', age: 'für alle ab 8 Jahren',
    pay: 'Bar vor Ort', cancel: C24, imgs: [], cover: { icon: 'landmark' }, dates: wk(5, '18:00', '19:30', [11, 6, 2, 0]) },
    { title: 'Lantern tour: 2,000 years of Kempten', sub: 'From the Romans to the prince-abbots’ residence – history by lantern light.',
      desc: ['We start at Rathausplatz and walk through the old town to the residence. On the way I tell you about Cambodunum, prince-abbots and citizens – and why Kempten was two towns for a long time.', 'Everyone gets a lantern. The walk is easy, without climbs, and exciting for children aged 8 and up.'],
      inc: ['Lantern', 'Small town map to take home'], bring: ['Warm clothes'], mp: 'Rathausplatz, by the fountain', addr: 'Rathausplatz, 87435 Kempten (Allgäu)', setting: 'Outdoors', age: 'everyone 8+', pay: 'Cash on site', cancel: C24_EN });

  O({ id: 'bierseminar-kempten', geo: [47.7278, 10.3166], type: 'exp', host: 'andreas', title: 'Bierseminar in der Hausbrauerei', tags: ['genuss'], place: 'Kempten', price: 3900, dur: 150, min: 6, max: 16,
    sub: 'Vom Malz zum Hellen: Sudhaus ansehen, sechs Biere probieren, Brauer fragen.',
    desc: ['Zuerst zeige ich dir das Sudhaus und erkläre, was Malz, Hopfen, Hefe und Zeit mit dem Geschmack machen. Du darfst an Malz knabbern und Hopfen riechen.', 'Danach probieren wir sechs Biere – vom Hellen bis zum Winterbock – mit einer Brotzeit aus der Region. Alkoholfreie Alternativen gibt es auch.'],
    inc: ['Führung durchs Sudhaus', '6 Biere (je 0,1 l)', 'Allgäuer Brotzeit'], bring: ['Durst und Fragen'],
    mp: 'Hausbrauerei, Eingang Hof', addr: 'Altstadt, 87435 Kempten (Allgäu)', setting: 'Drinnen', age: 'ab 18 Jahren',
    pay: PAY, cancel: C48, imgs: [], cover: { icon: 'beer' }, dates: wk(4, '19:00', '21:30', [12, 7, 3]) },
    { title: 'Beer seminar at the brewpub', sub: 'From malt to lager: see the brewhouse, taste six beers, ask the brewer.',
      desc: ['First I show you the brewhouse and explain what malt, hops, yeast and time do to the taste. You can nibble malt and smell hops.', 'Then we taste six beers – from lager to winter bock – with a regional snack platter. Alcohol-free alternatives are available.'],
      inc: ['Brewhouse tour', '6 beers (100 ml each)', 'Allgäu snack platter'], bring: ['Thirst and questions'], mp: 'Brewpub, courtyard entrance', addr: 'Old town, 87435 Kempten (Allgäu)', setting: 'Indoors', age: '18+', pay: PAY_EN, cancel: C48_EN });

  O({ id: 'messer-schmieden-kempten', geo: [47.7395, 10.3302], type: 'exp', host: 'kilian', title: 'Dein eigenes Messer schmieden', tags: ['kreativ'], place: 'Kempten', price: 14900, dur: 420, min: 2, max: 4,
    sub: 'Ein Tag am Feuer – am Abend hältst du dein eigenes Küchenmesser in der Hand.',
    desc: ['Aus einem Stück Stahl schmiedest du unter meiner Anleitung die Klinge, härtest sie und schleifst sie scharf. Danach baust du einen Griff aus heimischem Holz.', 'Die Gruppe ist klein, damit jede*r genug Zeit am Amboss hat. Mittags gibt es eine Brotzeit in der Werkstatt.'],
    inc: ['Stahl, Holz und Werkzeug', 'Schutzausrüstung', 'Brotzeit und Getränke', 'Lederscheide'], bring: ['Feste Schuhe', 'Kleidung aus Baumwolle'],
    mp: 'Schmiede Huber', addr: 'Sankt Mang, 87437 Kempten (Allgäu)', setting: 'Drinnen', age: 'ab 16 Jahren',
    pay: 'Per Überweisung nach Bestätigung', cancel: 'Kostenlos stornieren bis 7 Tage vor Beginn.', imgs: [], cover: { icon: 'hammer' }, dates: wk(6, '09:00', '16:00', [3, 2, 0]) },
    { title: 'Forge your own knife', sub: 'A day by the fire – by evening you hold your own kitchen knife.',
      desc: ['From a piece of steel you forge the blade under my guidance, harden it and grind it sharp. Then you make a handle from local wood.', 'The group is small so everyone gets enough time at the anvil. At midday there is a snack in the workshop.'],
      inc: ['Steel, wood and tools', 'Safety gear', 'Snack and drinks', 'Leather sheath'], bring: ['Sturdy shoes', 'Cotton clothing'], mp: 'Huber forge', addr: 'Sankt Mang, 87437 Kempten (Allgäu)', setting: 'Indoors', age: '16+', pay: 'Bank transfer after confirmation', cancel: 'Free cancellation up to 7 days before the start.' });

  O({ id: 'fackelwanderung-kempten', geo: [47.7105, 10.3035], type: 'exp', host: 'sepp', title: 'Fackelwanderung an der Iller', tags: ['wandern', 'natur', 'familie'], place: 'Kempten', price: 1900, dur: 120, min: 6, max: 20,
    sub: 'Durch den winterlichen Auwald – mit Fackeln, Geschichten und heißem Punsch am Ende.',
    desc: ['Wir gehen im Dunkeln am Illerufer entlang. Ich erzähle von Bibern, Eisvögeln und davon, wie die Iller früher Holz aus den Bergen brachte.', 'Am Ende wartet ein kleines Feuer mit Kinderpunsch und Glühwein. Die Strecke ist flach, rund 4 Kilometer.'],
    inc: ['Fackel', 'Punsch oder Glühwein'], bring: ['Feste Schuhe', 'Warme Kleidung'],
    mp: 'Parkplatz Illerdamm Süd', addr: 'Illerdamm, 87439 Kempten (Allgäu)', setting: 'Draußen', age: 'für alle ab 6 Jahren',
    pay: 'Bar vor Ort', cancel: C24 + ' Bei Sturm sagen wir ab.', imgs: [], cover: { icon: 'flame' }, dates: wk(6, '17:00', '19:00', [14, 9, 4, 1]) },
    { title: 'Torchlight walk along the Iller', sub: 'Through the wintry riverside forest – with torches, stories and hot punch at the end.',
      desc: ['We walk along the Iller in the dark. I tell you about beavers, kingfishers and how the river once carried timber from the mountains.', 'At the end a small fire awaits with children’s punch and mulled wine. The route is flat, about 4 kilometres.'],
      inc: ['Torch', 'Punch or mulled wine'], bring: ['Sturdy shoes', 'Warm clothes'], mp: 'Illerdamm South car park', addr: 'Illerdamm, 87439 Kempten (Allgäu)', setting: 'Outdoors', age: 'everyone 6+', pay: 'Cash on site', cancel: C24_EN + ' We cancel in case of storms.' });

  O({ id: 'fotowalk-kempten', geo: [47.7255, 10.3138], type: 'exp', host: 'nora', title: 'Fotowalk: Bessere Bilder mit dem Handy', tags: ['kreativ'], place: 'Kempten', price: 3500, dur: 150, min: 3, max: 8,
    sub: 'Licht, Perspektive, Bildaufbau – in zweieinhalb Stunden durch die Altstadt.',
    desc: ['Wir laufen durch die Altstadt und üben an echten Motiven: Gassen, Spiegelungen, Menschen. Ich zeige einfache Regeln, die sofort wirken.', 'Zum Schluss bearbeiten wir im Café je zwei Bilder mit kostenlosen Apps. Du brauchst nur dein Handy.'],
    inc: ['Kurze Anleitung als PDF', 'Heißgetränk im Café'], bring: ['Geladenes Handy'],
    mp: 'St.-Mang-Platz', addr: 'St.-Mang-Platz, 87435 Kempten (Allgäu)', setting: 'Draußen', age: 'ab 14 Jahren',
    pay: 'Bar vor Ort', cancel: C24, imgs: [], cover: { icon: 'camera' }, dates: wk(0, '10:30', '13:00', [5, 2, 0]) },
    { title: 'Photo walk: better pictures with your phone', sub: 'Light, perspective, composition – two and a half hours through the old town.',
      desc: ['We walk through the old town and practise on real subjects: lanes, reflections, people. I show simple rules that work right away.', 'At the end we edit two pictures each in a café with free apps. All you need is your phone.'],
      inc: ['Short guide as PDF', 'Hot drink at the café'], bring: ['Charged phone'], mp: 'St.-Mang-Platz', addr: 'St.-Mang-Platz, 87435 Kempten (Allgäu)', setting: 'Outdoors', age: '14+', pay: 'Cash on site', cancel: C24_EN });

  O({ id: 'kochkurs-kempten', geo: [47.7241, 10.3121], type: 'exp', host: 'sophie', title: 'Allgäuer Klassiker neu gekocht', tags: ['kochen', 'genuss'], place: 'Kempten', price: 6900, dur: 210, min: 4, max: 10,
    sub: 'Krautkrapfen, Kässpatzen, Apfelküchle – und was eine Profiköchin daran ändern würde.',
    desc: ['Wir kochen gemeinsam ein Menü aus drei Allgäuer Klassikern. Ich zeige Handgriffe aus der Profiküche, die du zu Hause sofort nutzen kannst.', 'Danach essen wir zusammen an einer langen Tafel. Die Rezepte bekommst du zum Mitnehmen.'],
    inc: ['Alle Zutaten', '3-Gänge-Menü', 'Wasser, Saft und ein Glas Wein', 'Rezepte'], bring: ['Lust aufs Kochen'],
    mp: 'Kochschule Brenner', addr: 'Innenstadt, 87435 Kempten (Allgäu)', setting: 'Drinnen', age: 'ab 16 Jahren',
    pay: PAY, cancel: C48, imgs: [], cover: { icon: 'utensils' }, dates: wk(5, '18:00', '21:30', [7, 4, 0]) },
    { title: 'Allgäu classics, freshly cooked', sub: 'Cabbage rolls, cheese spätzle, apple fritters – and what a professional chef would change.',
      desc: ['Together we cook a menu of three Allgäu classics. I show you techniques from the professional kitchen that you can use at home right away.', 'Then we eat together at a long table. You take the recipes home.'],
      inc: ['All ingredients', '3-course menu', 'Water, juice and a glass of wine', 'Recipes'], bring: ['An appetite for cooking'], mp: 'Brenner cookery school', addr: 'City centre, 87435 Kempten (Allgäu)', setting: 'Indoors', age: '16+', pay: PAY_EN, cancel: C48_EN });

  O({ id: 'yoga-dachstudio-kempten', geo: [47.7268, 10.3158], type: 'exp', host: 'miriam', title: 'Sonntagsyoga im Dachstudio', tags: ['yoga'], place: 'Kempten', price: 1800, dur: 75, min: 3, max: 10,
    sub: 'Ruhiges Hatha-Yoga über den Dächern der Altstadt – mit Tee danach.',
    desc: ['Eine Stunde sanftes Yoga für alle Level: Atmen, Dehnen, zur Ruhe kommen. Ich zeige Varianten für jede Übung.', 'Danach trinken wir gemeinsam Tee und schauen über die Dächer bis zu den Bergen.'],
    inc: ['Matte und Hilfsmittel', 'Tee'], bring: ['Bequeme Kleidung'],
    mp: 'Dachstudio, 3. Stock', addr: 'Altstadt, 87435 Kempten (Allgäu)', setting: 'Drinnen', age: 'ab 16 Jahren',
    pay: 'Bar vor Ort', cancel: C24, imgs: [], cover: { icon: 'sunrise' }, dates: wk(0, '09:30', '10:45', [6, 4, 1, 0]) },
    { title: 'Sunday yoga in the attic studio', sub: 'Gentle hatha yoga above the rooftops of the old town – with tea afterwards.',
      desc: ['An hour of gentle yoga for all levels: breathing, stretching, slowing down. I show variations for every pose.', 'Afterwards we drink tea together and look over the rooftops to the mountains.'],
      inc: ['Mat and props', 'Tea'], bring: ['Comfortable clothes'], mp: 'Attic studio, 3rd floor', addr: 'Old town, 87435 Kempten (Allgäu)', setting: 'Indoors', age: '16+', pay: 'Cash on site', cancel: C24_EN });

  O({ id: 'jodelkurs-altusried', geo: [47.8061, 10.2148], type: 'exp', host: 'vroni', title: 'Jodeln für Einsteiger*innen', tags: ['kultur', 'gemeinschaft'], place: 'Altusried', price: 2500, dur: 120, min: 5, max: 15,
    sub: 'Zwei Stunden, drei Jodler, null Vorkenntnisse – und erstaunlich viel Gelächter.',
    desc: ['Wir lockern die Stimme, lernen den Kehlkopfschlag und singen drei einfache Jodler aus dem Allgäu. Noten braucht niemand.', 'Am Ende singen wir alle zusammen – und du wirst überrascht sein, wie gut das klingt.'],
    inc: ['Liedblätter', 'Tee mit Honig'], bring: ['Wasserflasche'],
    mp: 'Probenraum im Gemeindehaus', addr: 'Ortsmitte, 87452 Altusried', setting: 'Drinnen', age: 'ab 12 Jahren',
    pay: 'Bar vor Ort', cancel: C24, imgs: [], cover: { icon: 'music' }, dates: wk(3, '19:00', '21:00', [9, 5, 0]) },
    { title: 'Yodelling for beginners', sub: 'Two hours, three yodels, no experience needed – and a surprising amount of laughter.',
      desc: ['We warm up the voice, learn the yodel break and sing three simple yodels from the Allgäu. Nobody needs sheet music.', 'At the end we all sing together – and you will be surprised how good it sounds.'],
      inc: ['Song sheets', 'Tea with honey'], bring: ['Water bottle'], mp: 'Rehearsal room in the community hall', addr: 'Village centre, 87452 Altusried', setting: 'Indoors', age: '12+', pay: 'Cash on site', cancel: C24_EN });

  // Kostenlose Treffen der Community
  const MEET = { type: 'meet', price: 0, inc: [], cancel: 'Bitte melde dich ab, wenn du nicht kommen kannst.' }, MEET_EN = { cancel: 'Please cancel if you can’t make it.' };
  O(Object.assign({}, MEET, { id: 'neu-im-allgaeu-kaufbeuren', geo: [47.8812, 10.6235], host: 'max', title: 'Neu im Allgäu: Kaffee-Treff', tags: ['gemeinschaft'], place: 'Kaufbeuren', dur: 120, min: 2, max: 20,
    sub: 'Für alle, die neu in der Gegend sind und Anschluss suchen.', desc: ['Einmal im Monat treffen wir uns zum Kaffee: Zugezogene, Rückkehrer*innen und alle, die neue Leute kennenlernen wollen.', 'Tipps für Vereine, Wanderwege und Ärzt*innen gibt es gratis dazu.'],
    bring: [], own: 'Getränke zahlt jede*r selbst', mp: 'Café in der Altstadt', addr: 'Kaiser-Max-Straße, 87600 Kaufbeuren', setting: 'Drinnen', age: 'ab 18 Jahren', imgs: [], cover: { icon: 'coffee' }, dates: [{ w: 6, k: 0, t: '15:00', te: '17:00', taken: 9 }, { w: 6, k: 4, t: '15:00', te: '17:00', taken: 2 }] }),
    Object.assign({}, MEET_EN, { title: 'New to the Allgäu: coffee meetup', sub: 'For everyone new to the area who would like to connect.', desc: ['Once a month we meet for coffee: newcomers, returners and anyone who wants to meet new people.', 'Tips on clubs, hiking trails and doctors come free.'], bring: [], own: 'Everyone pays for their own drinks', mp: 'Café in the old town', setting: 'Indoors', age: '18+' }));
  O(Object.assign({}, MEET, { id: 'wanderrunde-sonthofen', geo: [47.5162, 10.2845], host: 'toni', title: 'Offene Wanderrunde am Samstag', tags: ['gemeinschaft', 'wandern'], place: 'Sonthofen', dur: 240, min: 2, max: 12, season: 'Mai bis Oktober',
    sub: 'Gemeinsam wandern statt allein – mittelschwere Touren rund um Sonthofen.', desc: ['Jeden Samstag gehen wir eine Tour mit 3–4 Stunden Gehzeit. Die Route steht jeweils am Donnerstag in den Nachrichten.', 'Kein geführtes Angebot – alle gehen auf eigene Verantwortung.'],
    bring: ['Wanderschuhe, Proviant'], own: 'Einkehr zahlt jede*r selbst', mp: 'Bahnhof Sonthofen', addr: 'Bahnhofplatz, 87527 Sonthofen', setting: 'Draußen', age: 'ab 16 Jahren', imgs: [], cover: { icon: 'mountain' }, dates: fix(['2027-05-08', '2027-05-15', '2027-05-22'], '09:00', '13:00', [5, 2]) }),
    Object.assign({}, MEET_EN, { title: 'Open Saturday hiking group', sub: 'Hike together instead of alone – moderate tours around Sonthofen.', desc: ['Every Saturday we do a 3–4 hour hike. The route is posted in Messages each Thursday.', 'Not a guided tour – everyone takes part at their own risk.'], bring: ['Hiking boots, food'], own: 'Everyone pays for their own food', mp: 'Sonthofen station', setting: 'Outdoors', age: '16+' }));
  // Beispielpartner (erfunden) – erscheinen unten auf der Startseite unter „Möglich gemacht von“
  C.partners = (C.partners || []).concat([
    { name: 'Hotel am Panoramablick', mono: 'HP', kind: 'Hauptpartner · Seeg', kindEn: 'Main partner · Seeg', tier: 'main', fill: true },
    { name: 'Bergtouren-Team Oy', mono: 'BO', kind: 'Partner · Oy-Mittelberg', kindEn: 'Partner · Oy-Mittelberg', fill: true },
    { name: 'Dorfsennerei Oberstaufen', mono: 'DS', kind: 'Partner · Oberstaufen', kindEn: 'Partner · Oberstaufen', fill: true },
    { name: 'Hausbrauerei in der Altstadt', mono: 'HA', kind: 'Treffpunkt-Partner · Kempten', kindEn: 'Venue partner · Kempten', fill: true },
    { name: 'Kerzenwerkstatt Fendt', mono: 'KF', kind: 'Unterstützer · Obergünzburg', kindEn: 'Supporter · Obergünzburg', fill: true },
  ]);

  // Auf der Startseite zeigen
  C.featured.splice(1, 0, { id: 'weinprobe-seeg', kick: 'Neu: mit Alpenpanorama' });
  EN.featured = Object.assign({}, EN.featured, { 'weinprobe-seeg': 'New: with an Alpine panorama', 'gipfeltour-gruenten': 'With a mountain guide' });
})();
