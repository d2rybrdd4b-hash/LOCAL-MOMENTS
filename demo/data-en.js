// English content layer. Keys match the ids in data.js; anything missing falls back to German.
window.CATALOG_EN = {
  region: { name: 'Allgäu', in: 'in the Allgäu', country: 'Germany' },
  regions: { 'Allgäu': 'Germany', 'Bodensee': 'Germany · Austria · Switzerland', 'Tirol': 'Austria', 'Südtirol': 'Italy', 'Berner Oberland': 'Switzerland' },
  regionNames: { 'Bodensee': 'Lake Constance', 'Tirol': 'Tyrol', 'Südtirol': 'South Tyrol', 'Berner Oberland': 'Bernese Oberland' },
  featured: { 'weinabend-fuessen': 'Moment of the week', 'keramik-marktoberdorf': 'Made by hand', 'sonnenaufgang-pfronten': 'Plan your summer' },
  interests: { wandern: 'Hiking & mountains', genuss: 'Wine & food', kreativ: 'Arts & crafts', natur: 'Nature & herbs', gemeinschaft: 'Meet new people', huette: 'Alpine huts & snacks' },
  hosts: {
    stefanie: { role: 'Sommelier', scope: 'Identity, business registration and sommelier qualification (IHK) verified', langs: 'German, English', bio: 'I grew up in Füssen and worked in wine bars for ten years after my sommelier training. Today I show how well wine and Allgäu cheese go together – no jargon.' },
    johannes: { role: 'State-certified mountain guide', scope: 'Identity, business registration and mountain guide qualification verified', langs: 'German, English', bio: 'I have been exploring the Allgäu Alps for more than 15 years. Small groups matter to me – and that everyone makes it to the top.' },
    lena: { role: 'Ceramic artist', scope: 'Identity and business registration verified', langs: 'German', bio: 'In my workshop in Marktoberdorf I make bowls and cups for everyday use. At the wheel I show how much calm there is in clay.' },
    resi: { role: 'Alpine dairy farmer', scope: 'Identity, business registration and food hygiene verified', langs: 'German', bio: 'From June to September I live up on the alp with our cattle. On selected afternoons I invite guests for a snack – with cheese we make ourselves.' },
    annalena: { role: 'Herbal educator', scope: 'Identity, business registration and herbal educator training verified', langs: 'German', bio: 'I gather, dry and process herbs from the eastern Allgäu. In my workshop you learn what you can make from them yourself.' },
    paula: { role: 'Organises meetups in Füssen', langs: 'German', bio: 'I moved to Füssen a year ago and love going for walks – ideally in good company.' },
    mia: { role: 'Organises meetups in Kempten', langs: 'German, English', bio: 'I love board games and meeting new people. Every Thursday there is a table for anyone who wants to join in.' },
    verena: { role: 'Yoga teacher', langs: 'German', bio: 'I have taught yoga for eight years and want to offer yoga hikes with mountain views in summer. Training: 500 hours Yoga Alliance.' },
  },
  offers: {
    'weinabend-fuessen': {
      title: 'Wine evening with Allgäu cheese', sub: 'Five wines, five regional cheeses – and what makes them special together.',
      desc: ['Taste five selected wines – from fresh to full-bodied – paired with five cheeses from dairies in the eastern Allgäu. I explain why some pairs harmonise and others don’t.', 'We sit at a long table in a wine shop in Füssen’s old town. No prior knowledge needed, just curiosity. Non-alcoholic pairing available on request.'],
      inc: ['5 wines (50 ml each)', '5 Allgäu cheeses, bread and water', 'A small wine guide to take home'], bring: ['Good spirits – nothing else'],
      mp: 'Wine shop at Brotmarkt', setting: 'Indoors', age: '18+', pay: 'Cash or debit card on site', cancel: 'Free cancellation up to 48 hours before the start.',
    },
    'keramik-marktoberdorf': {
      title: 'Pottery at the wheel', sub: 'A morning of throwing and shaping – and two bowls of your own to take home.',
      desc: ['After a short introduction you sit at the wheel yourself. We centre the clay, pull up the walls and shape small bowls or cups. Mistakes are part of it – there’s plenty of laughter.', 'I glaze and fire your two best pieces. After about three weeks you can collect them from the workshop or have them shipped (shipping €8).'],
      inc: ['Clay, tools and apron', 'Glazing and firing of 2 pieces', 'Tea and coffee'], bring: ['Clothes that may get dirty', 'Short fingernails help'],
      mp: 'Hartmann workshop', setting: 'Indoors', age: '12+', pay: 'Cash or bank transfer after the class', cancel: 'Free cancellation up to 72 hours before the start.',
    },
    'brotzeit-alpe-wertach': {
      title: 'Alpine snack on the alp', sub: 'A short hike up to the alp, then a hearty snack with our own cheese – right among the cows.',
      desc: ['From the car park we walk about 40 minutes on a wide path up to our alp at 1,300 metres. Up top I show you the dairy and tell you how a summer with 40 cows works.', 'Afterwards we serve a snack on the terrace: mountain cheese in three ages, butter, bacon and wood-oven bread. If it rains we sit inside the hut.'],
      inc: ['Snack platter with our own cheese', 'Water, buttermilk and one drink of your choice', 'A look into the dairy'], bring: ['Sturdy shoes', 'Rain jacket'],
      mp: 'Car park Grüntenseestraße', setting: 'Outdoors', age: 'All ages', pay: 'Cash on site (no cards on the alp)', cancel: 'Free cancellation up to 24 hours before the start.', season: 'Alpine summer, June to September',
    },
    'kraeuterwerkstatt-nesselwang': {
      title: 'Herb workshop: balm & herb salt', sub: 'Make a marigold balm and your own herb salt from dried Allgäu herbs.',
      desc: ['Gathered in summer, processed now: we get to know seven local herbs, smell and taste them, and blend a herb salt to your own taste.', 'Then we stir a marigold balm together – ideal for dry winter hands. You take both home in jars.'],
      inc: ['All herbs and ingredients', '1 jar of balm and 1 jar of herb salt', 'Recipe cards'], bring: ['Nothing – everything is prepared'],
      mp: 'Herb workshop in the old rectory', setting: 'Indoors', age: '10+', pay: 'Cash on site', cancel: 'Free cancellation up to 48 hours before the start.',
    },
    'sonnenaufgang-pfronten': {
      title: 'Sunrise on the Breitenberg', sub: 'Set off in the dark, greet the sun at the summit – with a mountain guide and breakfast on top.',
      desc: ['We start with head torches at the trailhead and climb about 600 metres at a steady pace to the Breitenberg, arriving just in time for sunrise.', 'At the summit there is breakfast with bread, mountain cheese and hot tea. We descend via the Hochalpe. Sure-footedness and basic fitness are required.'],
      inc: ['Guided tour with a state-certified mountain guide', 'Summit breakfast', 'Head torch on loan if needed'], bring: ['Ankle-high hiking boots', 'Warm jacket (it’s cold on top)', 'At least 1 litre of water'],
      mp: 'Breitenbergbahn trailhead car park', setting: 'Outdoors', age: '12+', level: 'Moderate · 600 m ascent', pay: 'Cash or debit card on site', cancel: 'Free cancellation up to 48 hours before the start. In bad weather I cancel – at no cost to you.', season: 'Summer season, May to September',
    },
    'genusswanderung-schwangau': {
      title: 'Gourmet hike with wine stops', sub: 'An easy walk across alpine meadows with three wine stops and views of the royal castles.',
      desc: ['We walk leisurely about 7 kilometres across meadows above Schwangau. At three beautiful spots we stop and I pour a matching wine.', 'To finish there is a small snack with Allgäu cheese in the evening sun. The route is easy with no significant climbs.'],
      inc: ['3 wines (100 ml each)', 'Snack at the end', 'Water along the way'], bring: ['Comfortable walking shoes', 'Sun protection'],
      mp: 'Tegelbergbahn car park', setting: 'Outdoors', age: '18+', level: 'Easy · 7 km', pay: 'Cash or debit card on site', cancel: 'Free cancellation up to 48 hours before the start.', season: 'Summer season, May to September',
    },
    'lechfall-spaziergang': {
      title: 'Sunday walk to the Lech Falls', sub: 'A relaxed loop from Füssen station to the Lech Falls and back – open to anyone looking for company.',
      desc: ['Every Sunday we walk an easy loop of about 5 kilometres. Whether you’re new to the area or simply enjoy walking in company, you’re very welcome.', 'Afterwards some of us go for a coffee – everyone pays for themselves. The meetup is free and non-commercial.'],
      bring: ['Weatherproof shoes'], own: 'Maybe a coffee afterwards (everyone pays for themselves)', mp: 'In front of Füssen station', setting: 'Outdoors', age: 'Everyone', cancel: 'Please cancel if you can’t make it.',
    },
    'spieleabend-kempten': {
      title: 'Open board game night', sub: 'Board games for beginners and enthusiasts – just drop by, the games are there.',
      desc: ['Every Thursday three tables with games are set up in the back room of Café Lebensart: from card games to strategy games. Everything is explained – no one needs to know the rules.', 'Feel free to bring your own games. Drinks are ordered directly at the café.'],
      bring: ['Your favourite game, if you like'], own: 'Everyone pays for their own drinks at the café', mp: 'Café Lebensart, back room', setting: 'Indoors', age: '16+', cancel: 'Please cancel if you can’t make it.', cover: 'Game night',
    },
    'stammtisch-neu-fuessen': {
      title: 'New in the Allgäu – meetup', sub: 'For everyone new to the region: meet people and swap tips.',
      desc: ['Once a month we meet at an inn in the old town. There’s no agenda – just a reserved table and lots of tips from people who were once new too.', 'English-speaking newcomers are just as welcome.'],
      own: 'Everyone pays for their own food and drinks', mp: 'Gasthaus zum Schwanen', setting: 'Indoors', age: '18+', cancel: 'Please cancel if you can’t make it.', cover: 'Regulars’ table',
    },
    'gipfeltour-einsteiger': {
      title: 'Summit tour for beginners', sub: 'Your first Allgäu summit – with tips on gear, pace and navigation.',
      desc: ['Together we climb the Iseler (1,876 m). Along the way I show you how to choose the right pace, read the weather and navigate with map and app.', 'The tour suits beginners with basic fitness. We take the Iselerbahn back down (ticket not included).'],
      inc: ['Guided tour', 'Gear check beforehand'], bring: ['Hiking boots', 'Rain jacket', 'Snacks and 1.5 l of water'],
      mp: 'Iselerbahn valley station', setting: 'Outdoors', age: '14+', level: 'Moderate · 750 m ascent', pay: 'Cash or debit card on site', cancel: 'Free cancellation up to 48 hours before the start.', season: 'Summer season, June to September',
    },
  },
};
