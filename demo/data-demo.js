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
  H('birgit', { name: 'Birgit Sailer', first: 'Birgit', role: 'Hauswirtschaftsmeisterin', place: 'Ottobeuren', status: 'approved', scope: 'Identität, Gewerbe und Meisterbrief geprüft', langs: 'Deutsch', bio: 'In meiner Kursküche auf dem Hof kochen wir saisonal – mit Gemüse aus dem Garten und Mehl aus der Mühle nebenan.' },
    { role: 'Master of home economics', scope: 'Identity, business registration and master certificate verified', langs: 'German', bio: 'In my farm kitchen we cook with the seasons – with vegetables from the garden and flour from the mill next door.' });
  H('eva', { name: 'Eva Brugger', first: 'Eva', role: 'Seifensiederin & Kräuterfrau', place: 'Isny', status: 'approved', scope: 'Identität und Gewerbe geprüft', langs: 'Deutsch', bio: 'In meiner Werkstatt in der Isnyer Altstadt siede ich Seifen mit Kräutern aus dem Westallgäu und ziehe Kerzen aus Bienenwachs.' },
    { role: 'Soap maker & herbalist', scope: 'Identity and business registration verified', langs: 'German', bio: 'In my workshop in Isny’s old town I make soaps with herbs from the western Allgäu and draw beeswax candles.' });
  H('hannah', { name: 'Hannah Vogel', first: 'Hannah', role: 'Yogalehrerin (500 h)', place: 'Hopfen am See', status: 'approved', scope: 'Identität, Gewerbe und Yoga-Ausbildung geprüft', langs: 'Deutsch, Englisch', bio: 'Ich unterrichte ruhiges Hatha-Yoga – im Winter im Studio, im Sommer auf der Wiese mit Blick auf den Hopfensee.' },
    { role: 'Yoga teacher (500 h)', scope: 'Identity, business registration and yoga training verified', langs: 'German, English', bio: 'I teach gentle hatha yoga – in winter in the studio, in summer on the meadow overlooking Lake Hopfensee.' });
  H('marco', { name: 'Marco Lenz', first: 'Marco', role: 'Barista-Trainer', place: 'Lindau', status: 'approved', scope: 'Identität, Gewerbe und Lebensmittelhygiene geprüft', langs: 'Deutsch, Englisch, Italienisch', bio: 'Ich habe in Triest und Wien als Barista gearbeitet und betreibe heute ein kleines Café am Lindauer Hafen.' },
    { role: 'Barista trainer', scope: 'Identity, business registration and food hygiene verified', langs: 'German, English, Italian', bio: 'I worked as a barista in Trieste and Vienna and today run a small café at Lindau harbour.' });
  H('peter', { name: 'Peter Albrecht', first: 'Peter', role: 'E-Bike-Guide', place: 'Lindau', status: 'approved', scope: 'Identität, Gewerbe und Guide-Ausbildung geprüft', langs: 'Deutsch, Englisch', bio: 'Zwischen Bodensee und Westallgäu kenne ich jeden Radweg – und die besten Plätze für eine Pause.' },
    { role: 'E-bike guide', scope: 'Identity, business registration and guide training verified', langs: 'German, English', bio: 'Between Lake Constance and the western Allgäu I know every cycle path – and the best spots for a break.' });
  H('nico', { name: 'Nico Baumann', first: 'Nico', role: 'Mountainbike-Trainer', place: 'Oberstaufen', status: 'approved', scope: 'Identität, Gewerbe und Trainerlizenz geprüft', langs: 'Deutsch', bio: 'Ich bringe Einsteiger*innen sicher aufs Bike – mit Fahrtechnik, die auch auf dem Weg zum Bäcker hilft.' },
    { role: 'Mountain bike coach', scope: 'Identity, business registration and coaching licence verified', langs: 'German', bio: 'I get beginners riding safely – with technique that also helps on the way to the bakery.' });
  H('clara', { name: 'Clara Neumann', first: 'Clara', role: 'Fotografin', place: 'Lindau', status: 'approved', scope: 'Identität und Gewerbe geprüft', langs: 'Deutsch, Englisch, Französisch', bio: 'Ich fotografiere Menschen und Orte am Bodensee und zeige gern, wie man mit dem Handy bessere Bilder macht.' },
    { role: 'Photographer', scope: 'Identity and business registration verified', langs: 'German, English, French', bio: 'I photograph people and places around Lake Constance and love showing how to take better pictures with your phone.' });
  H('ines', { name: 'Ines Wagner', first: 'Ines', role: 'Keramikerin', place: 'Kempten', status: 'approved', scope: 'Identität und Gewerbe geprüft', langs: 'Deutsch, Englisch', bio: 'Mein Atelier liegt in einem alten Gewölbe in Kempten. Abends wird es zur offenen Töpferwerkstatt.' },
    { role: 'Ceramic artist', scope: 'Identity and business registration verified', langs: 'German, English', bio: 'My studio is in an old vaulted cellar in Kempten. In the evenings it becomes an open pottery workshop.' });
  H('julia', { name: 'Julia Stöckl', first: 'Julia', role: 'Wanderführerin im Tannheimer Tal', place: 'Tannheim (Tirol)', status: 'approved', scope: 'Identität, Gewerbe und Tiroler Wanderführer-Ausbildung geprüft', langs: 'Deutsch, Englisch', bio: 'Ich bin im Tannheimer Tal aufgewachsen und zeige die stillen Ecken zwischen Vilsalpsee und Haldensee.' },
    { role: 'Hiking guide in the Tannheim valley', scope: 'Identity, business registration and Tyrolean hiking guide training verified', langs: 'German, English', bio: 'I grew up in the Tannheim valley and show the quiet corners between Lake Vilsalpsee and Lake Haldensee.' });
  H('florian', { name: 'Florian Strasser', first: 'Florian', role: 'Bergwanderführer', place: 'Reutte (Tirol)', status: 'approved', scope: 'Identität, Gewerbe und Bergwanderführer-Ausbildung geprüft', langs: 'Deutsch, Englisch', bio: 'Rund um Reutte gibt es Berge mit Blick auf zwei Länder. Am liebsten gehe ich am Abend los, wenn es ruhig wird.' },
    { role: 'Mountain hiking guide', scope: 'Identity, business registration and mountain hiking guide training verified', langs: 'German, English', bio: 'Around Reutte there are mountains with views into two countries. I like setting off in the evening when it gets quiet.' });
  H('nils', { name: 'Nils Fritz', first: 'Nils', role: 'Älpler & Wanderführer', place: 'Riezlern (Kleinwalsertal)', status: 'approved', scope: 'Identität, Gewerbe und Lebensmittelhygiene geprüft', langs: 'Deutsch', bio: 'Im Sommer bin ich auf der Alpe, im Winter Skilehrer. Die Walser Brotzeit ist mein Lieblingsthema.' },
    { role: 'Alpine farmer & hiking guide', scope: 'Identity, business registration and food hygiene verified', langs: 'German', bio: 'In summer I am up on the alp, in winter I teach skiing. A Walser mountain snack is my favourite topic.' });
  H('sabine', { name: 'Sabine Kopp', first: 'Sabine', role: 'Wanderführerin', place: 'Balderschwang', status: 'approved', scope: 'Identität, Gewerbe und Wanderführer-Ausbildung geprüft', langs: 'Deutsch', bio: 'Balderschwang ist das höchstgelegene Dorf Deutschlands – und ich kenne jede Hütte im Tal.' },
    { role: 'Hiking guide', scope: 'Identity, business registration and hiking guide training verified', langs: 'German', bio: 'Balderschwang is Germany’s highest village – and I know every hut in the valley.' });
  H('monika', { name: 'Monika Fendt', first: 'Monika', role: 'Kerzenmacherin', place: 'Obergünzburg', status: 'approved', scope: 'Identität und Gewerbe geprüft', langs: 'Deutsch', bio: 'Seit 15 Jahren ziehe ich in unserer Werkstatt Kerzen. Im Advent kommen Familien aus dem ganzen Ostallgäu.' },
    { role: 'Candle maker', scope: 'Identity and business registration verified', langs: 'German', bio: 'I have been drawing candles in our workshop for 15 years. In Advent families come from all over the eastern Allgäu.' });
  H('josef', { name: 'Josef Mayr', first: 'Josef', role: 'Landwirt mit Hofkäserei', place: 'Altusried', status: 'approved', scope: 'Identität, Gewerbe und Lebensmittelhygiene geprüft', langs: 'Deutsch', bio: 'Auf unserem Hof leben 35 Kühe. Kinder dürfen bei uns streicheln, füttern und zuschauen, wie Käse entsteht.' },
    { role: 'Farmer with farm dairy', scope: 'Identity, business registration and food hygiene verified', langs: 'German', bio: 'There are 35 cows on our farm. Children can pet them, feed them and watch how cheese is made.' });
  H('ben', { name: 'Ben S.', first: 'Ben', role: 'Organisiert Treffen in Memmingen', place: 'Memmingen', status: 'community', langs: 'Deutsch, Englisch', bio: 'Ich spiele leidenschaftlich gern Brettspiele und suche immer neue Mitspieler*innen.' },
    { role: 'Organises meetups in Memmingen', langs: 'German, English', bio: 'I am passionate about board games and always looking for new players.' });
  H('gerda', { name: 'Gerda L.', first: 'Gerda', role: 'Organisiert Treffen in Bad Wörishofen', place: 'Bad Wörishofen', status: 'community', langs: 'Deutsch', bio: 'Ich gehe jeden Sonntag spazieren und freue mich über Begleitung.' },
    { role: 'Organises meetups in Bad Wörishofen', langs: 'German', bio: 'I go for a walk every Sunday and am happy to have company.' });
  H('max', { name: 'Max T.', first: 'Max', role: 'Organisiert Treffen in Kaufbeuren', place: 'Kaufbeuren', status: 'community', langs: 'Deutsch, Englisch', bio: 'Ich bin selbst vor zwei Jahren ins Allgäu gezogen und weiß, wie schwer der Anfang sein kann.' },
    { role: 'Organises meetups in Kaufbeuren', langs: 'German, English', bio: 'I moved to the Allgäu two years ago myself and know how hard the start can be.' });
  H('toni', { name: 'Toni H.', first: 'Toni', role: 'Organisiert Treffen in Sonthofen', place: 'Sonthofen', status: 'community', langs: 'Deutsch', bio: 'Samstags wandere ich gern – lieber in netter Runde als allein.' },
    { role: 'Organises meetups in Sonthofen', langs: 'German', bio: 'I like hiking on Saturdays – better in good company than alone.' });
  H('lea', { name: 'Lea W.', first: 'Lea', role: 'Organisiert Treffen in Isny', place: 'Isny', status: 'community', langs: 'Deutsch, Englisch', bio: 'Ich singe in zwei Chören und finde: Singen sollte man öfter einfach so.' },
    { role: 'Organises meetups in Isny', langs: 'German, English', bio: 'I sing in two choirs and think people should sing just for fun more often.' });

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
    pay: PAY, cancel: C48, imgs: ['img/weinabend.jpg', 'img/kaeserei.jpg'], dates: wk(5, '18:30', '21:00', [9, 4, 0, 2]) },
    { title: 'Wine tasting with an Alpine panorama', sub: 'Six wines from Austria, South Tyrol and Lake Constance – with a view of the Allgäu Alps.',
      desc: ['In our hotel’s panorama room we taste six wines that suit the landscape: from a fresh Grüner Veltliner to a powerful Lagrein. I explain what matters when tasting – clearly and without jargon.', 'Small bites from our kitchen are included. In clear weather we start on the terrace at sunset.'],
      inc: ['6 wines (0.05 l each)', 'Small bites and water', 'Tasting notes to take home'], bring: ['Nothing – just curiosity'], mp: 'Panorama hotel, reception', addr: 'Edge of Seeg (exact address after reservation)', setting: 'Indoors, terrace in good weather', age: '18+', pay: PAY_EN, cancel: C48_EN });
  O({ id: 'weinmenue-seeg', geo: [47.6569, 10.6141], type: 'exp', host: 'thomas', title: 'Fünf Gänge, fünf Weine: Sommelier-Abend', tags: ['genuss', 'kochen'], place: 'Seeg', price: 11900, dur: 210, min: 6, max: 20,
    sub: 'Ein Menü der Hotelküche – zu jedem Gang erklärt der Sommelier den passenden Wein.',
    desc: ['Einmal im Monat kochen unser Küchenchef und ich gemeinsam: fünf Gänge aus regionalen Zutaten, dazu fünf Weine. Zwischen den Gängen erzähle ich, warum genau dieser Wein passt.', 'Ein Abend für Genießer*innen und alle, die wissen wollen, wie Essen und Wein zusammenspielen. Vegetarisch auf Anfrage.'],
    inc: ['5-Gänge-Menü', '5 Weine (je 0,1 l), Wasser, Kaffee'], bring: ['Bitte Unverträglichkeiten bei der Reservierung angeben'],
    mp: 'Hotel am Panoramablick, Restaurant', addr: 'Ortsrand Seeg (genaue Adresse nach Reservierung)', setting: 'Drinnen', age: 'ab 18 Jahren',
    pay: PAY, cancel: 'Kostenlos stornieren bis 5 Tage vor Beginn.', imgs: ['img/kochkurs.jpg', 'img/weinabend.jpg'], dates: [{ w: 6, k: 1, t: '18:30', te: '22:00', taken: 12 }, { w: 6, k: 5, t: '18:30', te: '22:00', taken: 3 }] },
    { title: 'Five courses, five wines: a sommelier evening', sub: 'A menu from the hotel kitchen – the sommelier explains the matching wine for every course.',
      desc: ['Once a month our head chef and I cook together: five courses made from regional produce, paired with five wines. Between courses I explain why exactly this wine works.', 'An evening for food lovers and anyone curious about how food and wine play together. Vegetarian on request.'],
      inc: ['5-course menu', '5 wines (0.1 l each), water, coffee'], bring: ['Please mention any intolerances when reserving'], mp: 'Panorama hotel, restaurant', addr: 'Edge of Seeg (exact address after reservation)', setting: 'Indoors', age: '18+', pay: PAY_EN, cancel: 'Free cancellation up to 5 days before the start.' });

  O({ id: 'gipfeltour-gruenten', geo: [47.5435, 10.3045], type: 'exp', host: 'bergteam', title: 'Geführte Gipfeltour auf den Grünten', tags: ['wandern'], place: 'Rettenberg', price: 4900, dur: 360, min: 4, max: 10, season: 'Bergsommer Mai bis Oktober',
    sub: 'Auf den „Wächter des Allgäus“ – mit Bergführer, Gipfelbrotzeit und Weitblick bis zum Bodensee.',
    desc: ['Wir steigen in gemütlichem Tempo rund 900 Höhenmeter zum Gipfel auf. Unterwegs erklärt dein*e Bergführer*in Wetter, Gelände und die Geschichte des Grünten.', 'Am Gipfel gibt es eine Brotzeit, bevor es über einen anderen Weg zurück ins Tal geht. Gute Grundkondition reicht.'],
    inc: ['Staatlich geprüfte*r Bergführer*in', 'Gipfelbrotzeit', 'Leihstöcke auf Wunsch'], bring: ['Feste Bergschuhe', 'Regenjacke, 1,5 l Wasser'],
    mp: 'Wanderparkplatz Rettenberg', addr: 'Wanderparkplatz, 87549 Rettenberg', setting: 'Draußen', age: 'ab 12 Jahren',
    pay: 'Bar oder per Überweisung', cancel: C48 + ' Bei Gewitter-Gefahr verschieben wir.', imgs: ['img/bergtour-gruppe.jpg', 'img/gipfel-sonnenaufgang.jpg'], dates: fix(SUMMER, '08:00', '14:00', [6, 2]) },
    { title: 'Guided summit tour up the Grünten', sub: 'Up the “guardian of the Allgäu” – with a guide, a summit snack and views as far as Lake Constance.',
      desc: ['We climb about 900 metres to the summit at a comfortable pace. On the way your guide explains weather, terrain and the history of the Grünten.', 'At the top there is a snack before we take a different path back down. Basic fitness is enough.'],
      inc: ['State-certified mountain guide', 'Summit snack', 'Hiking poles on request'], bring: ['Sturdy hiking boots', 'Rain jacket, 1.5 l of water'], mp: 'Hikers’ car park Rettenberg', addr: 'Hikers’ car park, 87549 Rettenberg', setting: 'Outdoors', age: '12+', pay: 'Cash or bank transfer', cancel: C48_EN + ' We postpone if thunderstorms are likely.' });
  O({ id: 'bergsteigen-einsteiger-oy', geo: [47.6352, 10.4178], type: 'exp', host: 'bergteam', title: 'Bergsteigen für Einsteiger*innen', tags: ['wandern'], place: 'Oy-Mittelberg', price: 12900, dur: 480, min: 3, max: 6, season: 'Bergsommer Juni bis September',
    sub: 'Ein Tag, an dem du lernst, sicher über Grate und leichte Kletterstellen zu gehen.',
    desc: ['Morgens üben wir im Klettergarten Tritttechnik und den Umgang mit Seil und Gurt. Nachmittags geht es auf eine leichte Gratwanderung im Tannheimer Tal, bei der du das Gelernte anwendest.', 'Maximal sechs Teilnehmende pro Bergführer*in – so bleibt Zeit für jede Frage.'],
    inc: ['Bergführer*in', 'Helm, Gurt und Seil', 'Fahrgemeinschaft ab Treffpunkt'], bring: ['Bergschuhe mit fester Sohle', 'Proviant für den Tag'],
    mp: 'Büro Bergtouren-Team, Ortsmitte', addr: 'Ortsmitte, 87466 Oy-Mittelberg', setting: 'Draußen', age: 'ab 14 Jahren',
    pay: 'Per Überweisung nach Bestätigung', cancel: 'Kostenlos stornieren bis 7 Tage vor Beginn.', imgs: ['img/wanderin-portrait.jpg', 'img/bergtour-gruppe.jpg'], dates: fix(SUMMER2, '08:00', '16:00', [3]) },
    { title: 'Mountaineering for beginners', sub: 'A day to learn how to move safely along ridges and over easy scrambles.',
      desc: ['In the morning we practise footwork and handling rope and harness at a climbing garden. In the afternoon we head out on an easy ridge walk in the Tannheim valley to put it all into practice.', 'A maximum of six participants per guide – so there is time for every question.'],
      inc: ['Mountain guide', 'Helmet, harness and rope', 'Car sharing from the meeting point'], bring: ['Hiking boots with stiff soles', 'Food for the day'], mp: 'Mountain tour office, village centre', addr: 'Village centre, 87466 Oy-Mittelberg', setting: 'Outdoors', age: '14+', pay: 'Bank transfer after confirmation', cancel: 'Free cancellation up to 7 days before the start.' });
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
    pay: PAY, cancel: C24, imgs: ['img/kaeserei.jpg', 'img/brotzeit-alpe.jpg'], dates: wk(3, '10:00', '12:00', [7, 3, 0, 1]) },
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

  O({ id: 'wintermenue-ottobeuren', geo: [47.9395, 10.3048], type: 'exp', host: 'birgit', title: 'Allgäuer Wintermenü kochen', tags: ['kochen'], place: 'Ottobeuren', price: 6500, dur: 210, min: 5, max: 10,
    sub: 'Drei Gänge aus Wintergemüse, Wild und Apfel – in der Hofküche.',
    desc: ['Wir kochen gemeinsam ein Menü, das man gut zu Hause nachmachen kann: Pastinakensuppe, Rehragout mit Knödeln und Apfelkücherl.', 'Danach essen wir an der großen Holztafel. Vegetarische Variante möglich.'],
    inc: ['Alle Zutaten', 'Menü mit Getränken', 'Rezepte zum Mitnehmen'], bring: ['Schürze'],
    mp: 'Hofküche Sailer', addr: 'Ortsteil bei Ottobeuren (Adresse nach Reservierung)', setting: 'Drinnen', age: 'ab 14 Jahren',
    pay: 'Bar vor Ort', cancel: C48, imgs: ['img/kochkurs.jpg', 'img/kochkurs-2.jpg'], dates: wk(5, '17:30', '21:00', [8, 4]) },
    { title: 'Cook an Allgäu winter menu', sub: 'Three courses with winter vegetables, venison and apple – in a farm kitchen.',
      desc: ['Together we cook a menu that is easy to recreate at home: parsnip soup, venison ragout with dumplings and apple fritters.', 'Then we eat at the big wooden table. A vegetarian version is possible.'],
      inc: ['All ingredients', 'Menu with drinks', 'Recipes to take home'], bring: ['Apron'], mp: 'Sailer farm kitchen', addr: 'Hamlet near Ottobeuren (address after reservation)', setting: 'Indoors', age: '14+', pay: 'Cash on site', cancel: C48_EN });
  O({ id: 'plaetzchen-ottobeuren', geo: [47.9412, 10.2976], type: 'exp', host: 'birgit', title: 'Plätzchen backen mit Kindern', tags: ['kochen', 'familie'], place: 'Ottobeuren', price: 1800, dur: 150, min: 4, max: 12,
    sub: 'Ausstechen, verzieren, naschen – und eine volle Dose mit nach Hause nehmen.',
    desc: ['Kinder und Eltern backen zusammen drei Sorten Plätzchen: Butterplätzchen, Vanillekipferl und Lebkuchen. Teig ist vorbereitet, damit genug Zeit fürs Verzieren bleibt.', 'Jede Familie nimmt eine Dose voller Plätzchen mit.'],
    inc: ['Zutaten und Deko', 'Plätzchendose', 'Kakao und Tee'], bring: ['Schürze'],
    mp: 'Hofküche Sailer', addr: 'Ortsteil bei Ottobeuren (Adresse nach Reservierung)', setting: 'Drinnen', age: 'Kinder ab 4 Jahren mit Begleitung (Preis pro Person)',
    pay: 'Bar vor Ort', cancel: C24, imgs: ['img/kochkurs-2.jpg'], dates: wk(0, '14:00', '16:30', [10, 6]) },
    { title: 'Christmas cookie baking with kids', sub: 'Cut out, decorate, nibble – and take home a full tin.',
      desc: ['Children and parents bake three kinds of cookies together: butter cookies, vanilla crescents and gingerbread. The dough is prepared so there is plenty of time for decorating.', 'Every family takes home a tin full of cookies.'],
      inc: ['Ingredients and decorations', 'Cookie tin', 'Hot chocolate and tea'], bring: ['Apron'], mp: 'Sailer farm kitchen', addr: 'Hamlet near Ottobeuren (address after reservation)', setting: 'Indoors', age: 'Children 4+ with an adult (price per person)', pay: 'Cash on site', cancel: C24_EN });

  O({ id: 'seife-isny', geo: [47.6935, 10.0418], type: 'exp', host: 'eva', title: 'Naturseife & Bienenwachskerzen', tags: ['kreativ', 'natur'], place: 'Isny', price: 3900, dur: 150, min: 3, max: 8,
    sub: 'Zwei eigene Seifen mit Kräutern aus dem Westallgäu und eine gezogene Kerze.',
    desc: ['Du mischst deine Seife aus Ölen, Kräutern und Düften selbst und gießt sie in Formen. Während sie fest wird, ziehen wir Kerzen aus Bienenwachs.', 'Die Seife reift bei dir zu Hause noch vier Wochen nach – eine Anleitung bekommst du mit.'],
    inc: ['Alle Materialien', '2 Seifen und 1 Kerze', 'Kräutertee'], bring: ['Lange Ärmel'],
    mp: 'Werkstatt in der Altstadt', addr: 'Altstadt, 88316 Isny im Allgäu', setting: 'Drinnen', age: 'ab 10 Jahren',
    pay: 'Bar vor Ort', cancel: C48, imgs: ['img/kerzen-seife.jpg'], dates: wk(6, '14:00', '16:30', [5, 2, 0]) },
    { title: 'Natural soap & beeswax candles', sub: 'Two soaps of your own with herbs from the western Allgäu, plus a hand-drawn candle.',
      desc: ['You blend your own soap from oils, herbs and scents and pour it into moulds. While it sets, we draw candles from beeswax.', 'The soap cures at home for another four weeks – you get instructions to take with you.'],
      inc: ['All materials', '2 soaps and 1 candle', 'Herbal tea'], bring: ['Long sleeves'], mp: 'Workshop in the old town', addr: 'Old town, 88316 Isny im Allgäu', setting: 'Indoors', age: '10+', pay: 'Cash on site', cancel: C48_EN });
  O({ id: 'kraeuter-isny', geo: [47.6862, 10.0335], type: 'exp', host: 'eva', title: 'Kräuterspaziergang im Moor', tags: ['natur', 'wandern'], place: 'Isny', price: 2500, dur: 120, min: 4, max: 14,
    sub: 'Wildkräuter erkennen, sammeln und zu Kräutersalz verarbeiten.',
    desc: ['Auf einem gemütlichen Rundweg am Rand des Moores lernst du zehn Wildkräuter kennen, die man sicher bestimmen kann.', 'Zum Schluss mischen wir daraus ein Kräutersalz für zu Hause.'],
    inc: ['Kräutersalz im Glas', 'Kleine Bestimmungskarte'], bring: ['Feste Schuhe'],
    mp: 'Parkplatz am Moorlehrpfad', addr: 'Moorlehrpfad, 88316 Isny im Allgäu', setting: 'Draußen', age: 'für alle Altersgruppen',
    pay: 'Bar vor Ort', cancel: C24, imgs: ['img/kraeuter-wiese.jpg'], dates: fix(SUMMER, '16:00', '18:00', [4]) },
    { title: 'Herb walk by the moor', sub: 'Identify and gather wild herbs, then turn them into herb salt.',
      desc: ['On an easy loop along the edge of the moor you get to know ten wild herbs that are safe to identify.', 'At the end we blend them into a herb salt to take home.'],
      inc: ['Herb salt in a jar', 'Small identification card'], bring: ['Sturdy shoes'], mp: 'Car park at the moor trail', addr: 'Moor trail, 88316 Isny im Allgäu', setting: 'Outdoors', age: 'All ages', pay: 'Cash on site', cancel: C24_EN });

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
    pay: 'Bar vor Ort', cancel: C24, imgs: ['img/yoga-huette.jpg'], dates: wk(3, '19:00', '20:15', [4, 2, 1, 0]) },
    { title: 'Evening yoga in the studio', sub: 'Wind down the day: calm yoga in a warm wooden studio.',
      desc: ['A quiet hour for all levels focusing on back and shoulders. Afterwards there is tea by the tiled stove.', 'Also for holiday guests without experience.'],
      inc: ['Mat, blanket and cushion', 'Tea'], bring: ['Warm socks'], mp: 'Yoga studio in the village', addr: 'Village centre, 87629 Hopfen am See', setting: 'Indoors', age: '14+', pay: 'Cash on site', cancel: C24_EN });

  O({ id: 'barista-lindau', geo: [47.5442, 9.6855], type: 'exp', host: 'marco', title: 'Barista-Kurs am Lindauer Hafen', tags: ['kochen', 'genuss'], place: 'Lindau', price: 4900, dur: 120, min: 2, max: 6,
    sub: 'Espresso, Milchschaum und Latte Art – an einer echten Siebträgermaschine.',
    desc: ['Du lernst, wie Mahlgrad, Menge und Zeit den Espresso verändern, und schäumst Milch für Cappuccino und Flat White.', 'Zum Schluss üben wir Herz und Tulpe. Mit Blick auf den Hafen.'],
    inc: ['Alle Getränke', 'Kleine Tüte Bohnen zum Mitnehmen'], bring: ['Nichts'],
    mp: 'Café am Hafen', addr: 'Hafenpromenade, 88131 Lindau (Bodensee)', setting: 'Drinnen', age: 'ab 14 Jahren',
    pay: PAY, cancel: C24, imgs: ['img/barista.jpg'], dates: wk(6, '09:00', '11:00', [4, 1, 0]) },
    { title: 'Barista class at Lindau harbour', sub: 'Espresso, milk foam and latte art – on a real portafilter machine.',
      desc: ['You learn how grind size, dose and time change the espresso, and steam milk for cappuccino and flat white.', 'At the end we practise hearts and tulips. With a view of the harbour.'],
      inc: ['All drinks', 'Small bag of beans to take home'], bring: ['Nothing'], mp: 'Harbour café', addr: 'Harbour promenade, 88131 Lindau (Lake Constance)', setting: 'Indoors', age: '14+', pay: PAY_EN, cancel: C24_EN });
  O({ id: 'ebike-bodensee', geo: [47.5512, 9.6992], type: 'exp', host: 'peter', title: 'E-Bike-Tour vom Bodensee ins Westallgäu', tags: ['rad', 'natur'], place: 'Lindau', price: 5900, dur: 270, min: 3, max: 8, season: 'Mai bis Oktober',
    sub: 'Vom Seeufer hinauf in die Hügel – mit Einkehr in einer Hofkäserei.',
    desc: ['Wir starten am Ufer und fahren auf ruhigen Wegen hinauf nach Scheidegg, mit Blick zurück auf den See und die Schweizer Berge.', 'Mittags kehren wir in einer Hofkäserei ein. Rund 45 km, das E-Bike macht die Steigungen leicht.'],
    inc: ['Guide', 'Leih-E-Bike und Helm (gegen Aufpreis 25 €)'], bring: ['Wetterfeste Kleidung', 'Geld für die Einkehr'],
    mp: 'Bahnhof Lindau-Insel, Vorplatz', addr: 'Bahnhofplatz, 88131 Lindau (Bodensee)', setting: 'Draußen', age: 'ab 14 Jahren',
    pay: PAY, cancel: C48, imgs: ['img/ebike-see.jpg'], dates: fix(SUMMER2, '10:00', '14:30', [5, 1]) },
    { title: 'E-bike tour from Lake Constance into the western Allgäu', sub: 'From the lakeshore up into the hills – with a stop at a farm dairy.',
      desc: ['We start on the shore and ride quiet paths up to Scheidegg, looking back over the lake and the Swiss mountains.', 'At lunchtime we stop at a farm dairy. About 45 km – the e-bike makes the climbs easy.'],
      inc: ['Guide', 'Rental e-bike and helmet (extra €25)'], bring: ['Weatherproof clothing', 'Money for lunch'], mp: 'Lindau-Insel station, forecourt', addr: 'Bahnhofplatz, 88131 Lindau (Lake Constance)', setting: 'Outdoors', age: '14+', pay: PAY_EN, cancel: C48_EN });
  O({ id: 'mtb-technik-oberstaufen', geo: [47.5528, 10.0178], type: 'exp', host: 'nico', title: 'Mountainbike-Fahrtechnik für Einsteiger*innen', tags: ['rad'], place: 'Oberstaufen', price: 4900, dur: 180, min: 3, max: 8, season: 'Mai bis Oktober',
    sub: 'Bremsen, Kurven, Wurzeln: in drei Stunden sicherer auf dem Bike.',
    desc: ['Auf einem Übungsgelände lernst du die Grundposition, dosiertes Bremsen und Kurventechnik. Danach fahren wir eine leichte Runde im Gelände.', 'Leihbikes gibt es beim Radverleih nebenan.'],
    inc: ['Trainer', 'Übungsgelände'], bring: ['Eigenes MTB oder Leihbike', 'Helm und Handschuhe'],
    mp: 'Talstation Hochgratbahn, Parkplatz', addr: 'Talstation, 87534 Oberstaufen', setting: 'Draußen', age: 'ab 12 Jahren',
    pay: 'Bar vor Ort', cancel: C48, imgs: ['img/mountainbike.jpg', 'img/mtb-trail.jpg'], dates: fix(SUMMER, '14:00', '17:00', [4, 1]) },
    { title: 'Mountain bike skills for beginners', sub: 'Braking, cornering, roots: more confident on the bike in three hours.',
      desc: ['On a practice area you learn the basic position, controlled braking and cornering. Then we ride an easy loop off-road.', 'Rental bikes are available at the bike shop next door.'],
      inc: ['Coach', 'Practice area'], bring: ['Your own MTB or a rental bike', 'Helmet and gloves'], mp: 'Hochgrat cable car valley station, car park', addr: 'Valley station, 87534 Oberstaufen', setting: 'Outdoors', age: '12+', pay: 'Cash on site', cancel: C48_EN });
  O({ id: 'mtb-scheidegg', geo: [47.5835, 9.8487], type: 'exp', host: 'nico', title: 'Trail-Runde im Westallgäu', tags: ['rad', 'natur'], place: 'Scheidegg', price: 5500, dur: 210, min: 3, max: 8, season: 'Mai bis Oktober',
    sub: 'Flowige Waldtrails und Wiesenwege rund um Scheidegg – mit Seeblick.',
    desc: ['Eine abwechslungsreiche Runde mit rund 35 km und 700 Höhenmetern für alle, die Grundtechnik beherrschen.', 'Unterwegs gibt es eine Pause am Aussichtspunkt mit Blick auf den Bodensee.'],
    inc: ['Guide', 'Pannenhilfe'], bring: ['MTB oder E-MTB', 'Helm, Handschuhe, Trinkflasche'],
    mp: 'Kurhaus Scheidegg, Parkplatz', addr: 'Kurhausstraße, 88175 Scheidegg', setting: 'Draußen', age: 'ab 14 Jahren',
    pay: 'Bar vor Ort', cancel: C48, imgs: ['img/mtb-trail.jpg'], dates: fix(SUMMER3, '09:30', '13:00', [2]) },
    { title: 'Trail loop in the western Allgäu', sub: 'Flowing forest trails and meadow paths around Scheidegg – with lake views.',
      desc: ['A varied loop of about 35 km and 700 metres of climbing for everyone with basic technique.', 'On the way we take a break at a viewpoint overlooking Lake Constance.'],
      inc: ['Guide', 'Puncture help'], bring: ['MTB or e-MTB', 'Helmet, gloves, water bottle'], mp: 'Scheidegg spa house, car park', addr: 'Kurhausstraße, 88175 Scheidegg', setting: 'Outdoors', age: '14+', pay: 'Cash on site', cancel: C48_EN });

  O({ id: 'fotowalk-lindau', geo: [47.5459, 9.6828], type: 'exp', host: 'clara', title: 'Fotospaziergang über die Lindauer Insel', tags: ['kreativ'], place: 'Lindau', price: 3900, dur: 120, min: 2, max: 8,
    sub: 'Bessere Bilder mit dem Handy: Licht, Perspektive und Bildaufbau – direkt am Hafen.',
    desc: ['Wir spazieren vom Hafen durch die Altstadt und üben an echten Motiven: Löwe und Leuchtturm, Gassen, Menschen.', 'Du lernst einfache Regeln, die sofort wirken, und wie du Fotos am Handy schnell bearbeitest.'],
    inc: ['Kleines Handout mit Tipps'], bring: ['Handy oder Kamera mit vollem Akku'],
    mp: 'Am Lindauer Löwen, Hafen', addr: 'Hafen, 88131 Lindau (Bodensee)', setting: 'Draußen', age: 'ab 12 Jahren',
    pay: 'Bar vor Ort', cancel: C24, imgs: ['img/fotokurs.jpg'], dates: wk(0, '15:00', '17:00', [5, 2, 0]) },
    { title: 'Photo walk on Lindau island', sub: 'Better phone photos: light, perspective and composition – right at the harbour.',
      desc: ['We walk from the harbour through the old town and practise on real subjects: the lion and lighthouse, alleys, people.', 'You learn simple rules that work straight away, and how to edit photos quickly on your phone.'],
      inc: ['Short handout with tips'], bring: ['Phone or camera with a full battery'], mp: 'At the Lindau lion, harbour', addr: 'Harbour, 88131 Lindau (Lake Constance)', setting: 'Outdoors', age: '12+', pay: 'Cash on site', cancel: C24_EN });

  O({ id: 'toepferabend-kempten', geo: [47.7251, 10.3172], type: 'exp', host: 'ines', title: 'Töpferabend für Einsteiger*innen', tags: ['kreativ'], place: 'Kempten', price: 4500, dur: 150, min: 3, max: 8,
    sub: 'Nach Feierabend an die Scheibe – mit Tee, Musik und einem eigenen Becher.',
    desc: ['Im Gewölbeatelier probierst du die Töpferscheibe aus oder baust frei mit den Händen. Ich helfe, bis der erste Becher steht.', 'Dein Stück wird glasiert und gebrannt – nach drei Wochen kannst du es abholen.'],
    inc: ['Ton, Glasur und Brand für 1 Stück', 'Tee'], bring: ['Kleidung, die schmutzig werden darf'],
    mp: 'Atelier im Gewölbe', addr: 'Altstadt, 87435 Kempten (Allgäu)', setting: 'Drinnen', age: 'ab 16 Jahren',
    pay: PAY, cancel: C48, imgs: ['img/toepfern-2.jpg', 'img/toepfern.jpg'], dates: wk(3, '18:30', '21:00', [6, 3, 0]) },
    { title: 'Pottery evening for beginners', sub: 'Off work and onto the wheel – with tea, music and a cup of your own.',
      desc: ['In the vaulted studio you try the potter’s wheel or build freely by hand. I help until your first cup stands.', 'Your piece is glazed and fired – you can pick it up after three weeks.'],
      inc: ['Clay, glaze and firing for 1 piece', 'Tea'], bring: ['Clothes that can get dirty'], mp: 'Vaulted studio', addr: 'Old town, 87435 Kempten (Allgäu)', setting: 'Indoors', age: '16+', pay: PAY_EN, cancel: C48_EN });

  O({ id: 'seenwanderung-tannheim', geo: [47.4985, 10.5157], type: 'exp', host: 'julia', title: 'Seenwanderung im Tannheimer Tal', tags: ['wandern', 'natur'], place: 'Tannheim (Tirol)', price: 3900, dur: 300, min: 4, max: 12, season: 'Juni bis Oktober',
    sub: 'Vom Vilsalpsee zum Traualpsee – türkisblaues Wasser und eine Hütte zur Einkehr.',
    desc: ['Wir wandern vom Vilsalpsee über den Steig hinauf zum Traualpsee und zur Landsberger Hütte. Rund 700 Höhenmeter, gut machbar mit Trittsicherheit.', 'Auf der Hütte ist Zeit für eine Einkehr, danach geht es zurück ins Tal.'],
    inc: ['Wanderführerin', 'Erste-Hilfe-Ausrüstung'], bring: ['Bergschuhe, Regenjacke', 'Geld für die Hütte'],
    mp: 'Parkplatz Vilsalpsee', addr: 'Vilsalpsee, 6675 Tannheim, Österreich', setting: 'Draußen', age: 'ab 10 Jahren',
    pay: 'Bar vor Ort', cancel: C48, imgs: ['img/wanderin-portrait.jpg', 'img/gipfel-sonnenaufgang.jpg'], dates: fix(SUMMER2, '09:00', '14:00', [7, 3]) },
    { title: 'Lakes hike in the Tannheim valley', sub: 'From Lake Vilsalpsee to Lake Traualpsee – turquoise water and a hut for a break.',
      desc: ['We hike from Lake Vilsalpsee up the trail to Lake Traualpsee and the Landsberger hut. About 700 metres of ascent, easily manageable if you are sure-footed.', 'There is time for a break at the hut, then we head back to the valley.'],
      inc: ['Hiking guide', 'First-aid kit'], bring: ['Hiking boots, rain jacket', 'Money for the hut'], mp: 'Vilsalpsee car park', addr: 'Vilsalpsee, 6675 Tannheim, Austria', setting: 'Outdoors', age: '10+', pay: 'Cash on site', cancel: C48_EN });
  O({ id: 'sonnenuntergang-reutte', geo: [47.4862, 10.6985], type: 'exp', host: 'florian', title: 'Sonnenuntergang am Hahnenkamm', tags: ['wandern'], place: 'Reutte (Tirol)', price: 4500, dur: 240, min: 3, max: 10, season: 'Juni bis September',
    sub: 'Mit der Bahn hinauf, zu Fuß zum Aussichtspunkt – und im letzten Licht zurück.',
    desc: ['Wir fahren mit der Reuttener Seilbahn hinauf und wandern über den Panoramaweg zum Gipfelkreuz. Von dort sieht man über das Lechtal bis ins Allgäu.', 'Nach Sonnenuntergang geht es mit Stirnlampe zurück zur Bergstation.'],
    inc: ['Bergwanderführer', 'Stirnlampe zum Ausleihen'], bring: ['Warme Jacke', 'Ticket für die Bahn (ca. 25 €)'],
    mp: 'Talstation Reuttener Seilbahn', addr: 'Talstation, 6600 Höfen bei Reutte, Österreich', setting: 'Draußen', age: 'ab 12 Jahren',
    pay: 'Bar vor Ort', cancel: C48 + ' Bei schlechter Sicht verschieben wir.', imgs: ['img/gipfel-sonnenaufgang.jpg'], dates: fix(SUMMER3, '17:30', '21:30', [5]) },
    { title: 'Sunset on the Hahnenkamm', sub: 'Up by cable car, on foot to the viewpoint – and back in the last light.',
      desc: ['We ride the Reutte cable car up and walk along the panorama trail to the summit cross. From there you look across the Lech valley into the Allgäu.', 'After sunset we head back to the top station with head torches.'],
      inc: ['Mountain hiking guide', 'Head torch to borrow'], bring: ['Warm jacket', 'Cable car ticket (approx. €25)'], mp: 'Reutte cable car valley station', addr: 'Valley station, 6600 Höfen near Reutte, Austria', setting: 'Outdoors', age: '12+', pay: 'Cash on site', cancel: C48_EN + ' We postpone if visibility is poor.' });
  O({ id: 'walser-alpe-riezlern', geo: [47.3592, 10.1923], type: 'exp', host: 'nils', title: 'Alpwanderung mit Walser Brotzeit', tags: ['huette', 'wandern', 'genuss'], place: 'Riezlern (Kleinwalsertal)', price: 4500, dur: 240, min: 4, max: 12, season: 'Alpsommer Juni bis September',
    sub: 'Hinauf zur Alpe, mitmelken – und danach Bergkäse, Speck und Buttermilch.',
    desc: ['Eine gemütliche Wanderung von Riezlern hinauf zu unserer Alpe. Oben zeige ich, wie der Alpalltag aussieht – wer will, darf beim Melken helfen.', 'Danach gibt es eine Walser Brotzeit auf der Bank vor der Hütte.'],
    inc: ['Führung', 'Walser Brotzeit mit Getränk'], bring: ['Feste Schuhe', 'Regenjacke'],
    mp: 'Walserhaus Riezlern', addr: 'Ortsmitte, 6991 Riezlern, Österreich', setting: 'Draußen', age: 'für alle Altersgruppen',
    pay: 'Bar vor Ort', cancel: C24, imgs: ['img/brotzeit-alpe.jpg', 'img/kaeserei.jpg'], dates: fix(SUMMER, '13:00', '17:00', [6, 2]) },
    { title: 'Alpine hike with a Walser snack', sub: 'Up to the alp, help with milking – then mountain cheese, bacon and buttermilk.',
      desc: ['An easy hike from Riezlern up to our alp. At the top I show what alpine life looks like – anyone who wants can help with the milking.', 'Afterwards there is a Walser snack on the bench in front of the hut.'],
      inc: ['Guided walk', 'Walser snack with a drink'], bring: ['Sturdy shoes', 'Rain jacket'], mp: 'Walserhaus Riezlern', addr: 'Village centre, 6991 Riezlern, Austria', setting: 'Outdoors', age: 'All ages', pay: 'Cash on site', cancel: C24_EN });
  O({ id: 'huettentour-balderschwang', geo: [47.4695, 10.1085], type: 'exp', host: 'sabine', title: 'Hüttentour durchs Balderschwanger Tal', tags: ['wandern', 'huette'], place: 'Balderschwang', price: 3500, dur: 300, min: 4, max: 12, season: 'Juni bis Oktober',
    sub: 'Drei Alpen, eine Einkehr und viel Ruhe im höchsten Dorf Deutschlands.',
    desc: ['Wir wandern auf Almwegen von Alpe zu Alpe und hören, wie hier oben gewirtschaftet wird. Rund 12 km und 500 Höhenmeter.', 'Auf der letzten Alpe kehren wir ein – Kässpatzen oder Brotzeit.'],
    inc: ['Wanderführerin'], bring: ['Bergschuhe', 'Geld für die Einkehr'],
    mp: 'Tourist-Info Balderschwang', addr: 'Ortsmitte, 87538 Balderschwang', setting: 'Draußen', age: 'ab 8 Jahren',
    pay: 'Bar vor Ort', cancel: C24, imgs: ['img/bergtour-gruppe.jpg', 'img/brotzeit-alpe.jpg'], dates: fix(SUMMER3, '09:30', '14:30', [4]) },
    { title: 'Hut hike through the Balderschwang valley', sub: 'Three alps, one break for food and lots of peace in Germany’s highest village.',
      desc: ['We hike on alpine paths from alp to alp and hear how farming works up here. About 12 km and 500 metres of ascent.', 'We stop for food at the last alp – cheese spätzle or a mountain snack.'],
      inc: ['Hiking guide'], bring: ['Hiking boots', 'Money for food'], mp: 'Tourist info Balderschwang', addr: 'Village centre, 87538 Balderschwang', setting: 'Outdoors', age: '8+', pay: 'Cash on site', cancel: C24_EN });

  O({ id: 'kerzenziehen-oberguenzburg', geo: [47.8462, 10.4185], type: 'exp', host: 'monika', title: 'Kerzenziehen im Advent', tags: ['kreativ', 'familie'], place: 'Obergünzburg', price: 1500, dur: 90, min: 2, max: 16,
    sub: 'Schicht für Schicht zur eigenen Kerze – mit Punsch und Plätzchen.',
    desc: ['In der warmen Werkstatt tauchst du den Docht immer wieder ins farbige Wachs, bis deine Kerze dick genug ist. Kinder lieben es.', 'Pro Person ziehen wir zwei Kerzen. Dazu gibt es Kinderpunsch und Plätzchen.'],
    inc: ['Wachs für 2 Kerzen', 'Kinderpunsch und Plätzchen'], bring: ['Alte Kleidung'],
    mp: 'Kerzenwerkstatt Fendt', addr: 'Ortsmitte, 87634 Obergünzburg', setting: 'Drinnen', age: 'Kinder ab 4 Jahren mit Begleitung (Preis pro Person)',
    pay: 'Bar vor Ort', cancel: C24, imgs: ['img/kerzen-seife.jpg'], dates: wk(6, '14:00', '15:30', [12, 7, 2]) },
    { title: 'Candle dipping in Advent', sub: 'Layer by layer to your own candle – with punch and cookies.',
      desc: ['In the warm workshop you dip the wick into coloured wax again and again until your candle is thick enough. Children love it.', 'Everyone makes two candles. Children’s punch and cookies are included.'],
      inc: ['Wax for 2 candles', 'Children’s punch and cookies'], bring: ['Old clothes'], mp: 'Fendt candle workshop', addr: 'Village centre, 87634 Obergünzburg', setting: 'Indoors', age: 'Children 4+ with an adult (price per person)', pay: 'Cash on site', cancel: C24_EN });
  O({ id: 'hofkaeserei-altusried', geo: [47.8048, 10.2105], type: 'exp', host: 'josef', title: 'Bauernhof & Käserei für Familien', tags: ['familie', 'genuss', 'natur'], place: 'Altusried', price: 1200, dur: 120, min: 4, max: 20,
    sub: 'Kälber streicheln, Kühe füttern und zuschauen, wie aus Milch Käse wird.',
    desc: ['Wir gehen gemeinsam durch den Stall, die Kinder füttern die Kälber und dürfen auf den Traktor.', 'In der Hofkäserei zeige ich, wie Käse entsteht – und am Ende probieren alle.'],
    inc: ['Hofführung', 'Käseprobe und Milch'], bring: ['Gummistiefel oder feste Schuhe'],
    mp: 'Hof Mayr, Hofeinfahrt', addr: 'Ortsteil bei Altusried (Adresse nach Reservierung)', setting: 'Drinnen und draußen', age: 'für alle Altersgruppen (Preis pro Person)',
    pay: 'Bar vor Ort', cancel: C24, imgs: ['img/kaeserei.jpg', 'img/familie-kraeuter.jpg'], dates: wk(3, '15:00', '17:00', [9, 5, 0]) },
    { title: 'Farm & dairy for families', sub: 'Pet the calves, feed the cows and watch milk turn into cheese.',
      desc: ['We walk through the barn together; the children feed the calves and can climb onto the tractor.', 'In the farm dairy I show how cheese is made – and at the end everyone gets a taste.'],
      inc: ['Farm tour', 'Cheese tasting and milk'], bring: ['Wellies or sturdy shoes'], mp: 'Mayr farm, entrance', addr: 'Hamlet near Altusried (address after reservation)', setting: 'Indoors and outdoors', age: 'All ages (price per person)', pay: 'Cash on site', cancel: C24_EN });

  // Kostenlose Treffen der Community
  const MEET = { type: 'meet', price: 0, inc: [], cancel: 'Bitte melde dich ab, wenn du nicht kommen kannst.' }, MEET_EN = { cancel: 'Please cancel if you can’t make it.' };
  O(Object.assign({}, MEET, { id: 'spieleabend-memmingen', tip: true, geo: [47.9861, 10.1812], host: 'ben', title: 'Brettspiel-Abend im Café', tags: ['gemeinschaft'], place: 'Memmingen', dur: 180, min: 3, max: 16,
    sub: 'Neue Spiele, nette Leute – jeden Freitag in der Altstadt.', desc: ['Ich bringe eine Kiste mit 30 Spielen mit, von schnellen Kartenspielen bis zu Strategiespielen. Erklärt wird alles.', 'Komm allein oder mit Freund*innen – Tische werden gemischt.'],
    bring: ['Gern ein Lieblingsspiel'], own: 'Getränke zahlt jede*r selbst', mp: 'Café am Marktplatz', addr: 'Marktplatz, 87700 Memmingen', setting: 'Drinnen', age: 'ab 16 Jahren', imgs: ['img/spieleabend.jpg'], dates: wk(5, '19:00', '22:00', [7, 3, 1]) }),
    Object.assign({}, MEET_EN, { title: 'Board game night at the café', sub: 'New games, nice people – every Friday in the old town.', desc: ['I bring a box of 30 games, from quick card games to strategy games. Everything is explained.', 'Come alone or with friends – tables get mixed.'], bring: ['Your favourite game, if you like'], own: 'Everyone pays for their own drinks', mp: 'Café on the market square', setting: 'Indoors', age: '16+' }));
  O(Object.assign({}, MEET, { id: 'sonntagsspaziergang-woerishofen', geo: [48.0071, 10.5988], host: 'gerda', title: 'Sonntagsspaziergang durch den Kurpark', tags: ['gemeinschaft', 'natur'], place: 'Bad Wörishofen', dur: 90, min: 2, max: 15,
    sub: 'Gemütlich gehen, plaudern und auf Wunsch ins Kneippbecken.', desc: ['Wir spazieren eine Runde durch Kurpark und Wald – in ruhigem Tempo, für alle geeignet.', 'Danach geht, wer mag, noch auf einen Kaffee ins Café am Park.'],
    bring: ['Bequeme Schuhe'], own: 'Kaffee zahlt jede*r selbst', mp: 'Kurhaus, Haupteingang', addr: 'Kurpark, 86825 Bad Wörishofen', setting: 'Draußen', age: 'für alle Altersgruppen', imgs: ['img/kraeuter-wiese.jpg'], dates: wk(0, '10:30', '12:00', [6, 4, 2]) }),
    Object.assign({}, MEET_EN, { title: 'Sunday walk through the spa park', sub: 'Stroll, chat and – if you like – a dip in the Kneipp pool.', desc: ['We walk a loop through the spa park and forest – at a gentle pace, suitable for everyone.', 'Afterwards anyone who wants can join for a coffee at the park café.'], bring: ['Comfortable shoes'], own: 'Everyone pays for their own coffee', mp: 'Spa house, main entrance', setting: 'Outdoors', age: 'All ages' }));
  O(Object.assign({}, MEET, { id: 'neu-im-allgaeu-kaufbeuren', geo: [47.8812, 10.6235], host: 'max', title: 'Neu im Allgäu: Kaffee-Treff', tags: ['gemeinschaft'], place: 'Kaufbeuren', dur: 120, min: 2, max: 20,
    sub: 'Für alle, die neu in der Gegend sind und Anschluss suchen.', desc: ['Einmal im Monat treffen wir uns zum Kaffee: Zugezogene, Rückkehrer*innen und alle, die neue Leute kennenlernen wollen.', 'Tipps für Vereine, Wanderwege und Ärzt*innen gibt es gratis dazu.'],
    bring: [], own: 'Getränke zahlt jede*r selbst', mp: 'Café in der Altstadt', addr: 'Kaiser-Max-Straße, 87600 Kaufbeuren', setting: 'Drinnen', age: 'ab 18 Jahren', imgs: ['img/barista.jpg'], dates: [{ w: 6, k: 0, t: '15:00', te: '17:00', taken: 9 }, { w: 6, k: 4, t: '15:00', te: '17:00', taken: 2 }] }),
    Object.assign({}, MEET_EN, { title: 'New to the Allgäu: coffee meetup', sub: 'For everyone new to the area who would like to connect.', desc: ['Once a month we meet for coffee: newcomers, returners and anyone who wants to meet new people.', 'Tips on clubs, hiking trails and doctors come free.'], bring: [], own: 'Everyone pays for their own drinks', mp: 'Café in the old town', setting: 'Indoors', age: '18+' }));
  O(Object.assign({}, MEET, { id: 'wanderrunde-sonthofen', geo: [47.5162, 10.2845], host: 'toni', title: 'Offene Wanderrunde am Samstag', tags: ['gemeinschaft', 'wandern'], place: 'Sonthofen', dur: 240, min: 2, max: 12, season: 'Mai bis Oktober',
    sub: 'Gemeinsam wandern statt allein – mittelschwere Touren rund um Sonthofen.', desc: ['Jeden Samstag gehen wir eine Tour mit 3–4 Stunden Gehzeit. Die Route steht jeweils am Donnerstag in den Nachrichten.', 'Kein geführtes Angebot – alle gehen auf eigene Verantwortung.'],
    bring: ['Wanderschuhe, Proviant'], own: 'Einkehr zahlt jede*r selbst', mp: 'Bahnhof Sonthofen', addr: 'Bahnhofplatz, 87527 Sonthofen', setting: 'Draußen', age: 'ab 16 Jahren', imgs: ['img/bergtour-gruppe.jpg'], dates: fix(['2027-05-08', '2027-05-15', '2027-05-22'], '09:00', '13:00', [5, 2]) }),
    Object.assign({}, MEET_EN, { title: 'Open Saturday hiking group', sub: 'Hike together instead of alone – moderate tours around Sonthofen.', desc: ['Every Saturday we do a 3–4 hour hike. The route is posted in Messages each Thursday.', 'Not a guided tour – everyone takes part at their own risk.'], bring: ['Hiking boots, food'], own: 'Everyone pays for their own food', mp: 'Sonthofen station', setting: 'Outdoors', age: '16+' }));
  O(Object.assign({}, MEET, { id: 'offenes-singen-isny', tip: true, geo: [47.6928, 10.0392], host: 'lea', title: 'Offenes Singen – ohne Noten', tags: ['gemeinschaft', 'kreativ'], place: 'Isny', dur: 90, min: 3, max: 30,
    sub: 'Einfach mitsingen: Volkslieder, Pop und Kanons – niemand muss vorsingen.', desc: ['Wir singen Lieder, die man schnell lernt. Texte werden an die Wand projiziert, eine Gitarre begleitet.', 'Ganz ohne Chorerfahrung – Hauptsache, es macht Spaß.'],
    bring: [], own: '', mp: 'Gemeindesaal', addr: 'Altstadt, 88316 Isny im Allgäu', setting: 'Drinnen', age: 'für alle Altersgruppen', imgs: ['img/gitarre.jpg'], dates: wk(1, '19:30', '21:00', [11, 6, 3]) }),
    Object.assign({}, MEET_EN, { title: 'Open singing – no sheet music', sub: 'Just sing along: folk songs, pop and rounds – nobody has to sing solo.', desc: ['We sing songs that are quick to learn. Lyrics are projected on the wall, accompanied by a guitar.', 'No choir experience needed – it’s all about having fun.'], bring: [], own: '', mp: 'Parish hall', setting: 'Indoors', age: 'All ages' }));

  // Beispielpartner (erfunden) – erscheinen unten auf der Startseite unter „Möglich gemacht von“
  C.partners = (C.partners || []).concat([
    { name: 'Hotel am Panoramablick', mono: 'HP', kind: 'Hauptpartner · Seeg', kindEn: 'Main partner · Seeg', tier: 'main', fill: true },
    { name: 'Bergtouren-Team Oy', mono: 'BO', kind: 'Partner · Oy-Mittelberg', kindEn: 'Partner · Oy-Mittelberg', fill: true },
    { name: 'Dorfsennerei Oberstaufen', mono: 'DS', kind: 'Partner · Oberstaufen', kindEn: 'Partner · Oberstaufen', fill: true },
    { name: 'Café am Hafen', mono: 'CH', kind: 'Treffpunkt-Partner · Lindau', kindEn: 'Venue partner · Lindau', fill: true },
    { name: 'Kerzenwerkstatt Fendt', mono: 'KF', kind: 'Unterstützer · Obergünzburg', kindEn: 'Supporter · Obergünzburg', fill: true },
  ]);

  // Auf der Startseite zeigen
  C.featured.splice(1, 0, { id: 'weinprobe-seeg', kick: 'Neu: mit Alpenpanorama' }, { id: 'gipfeltour-gruenten', kick: 'Mit Bergführer*in' });
  EN.featured = Object.assign({}, EN.featured, { 'weinprobe-seeg': 'New: with an Alpine panorama', 'gipfeltour-gruenten': 'With a mountain guide' });
})();
