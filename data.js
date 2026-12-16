// ===== Dados da viagem (edite aqui se algo mudar) =====
window.TRIP = {
  name: { pt: "Europa em Família 🎄", en: "Family Europe Trip 🎄" },
  start: "2026-12-25",
  end: "2027-01-05",
  fx: 6.2, // EUR -> BRL (cotação estimada, editável em Configurações)
};

// Locais (para a previsão do tempo)
window.PLACES = {
  bra: { name: "Brasil", lat: -23.55, lon: -46.63, clim: [20, 28] },
  vie: { name: "Viena", lat: 48.2082, lon: 16.3738, clim: [-1, 4] },
  wac: { name: "Dürnstein & Melk", lat: 48.395, lon: 15.52, clim: [-2, 3] },
  lnz: { name: "Linz", lat: 48.306, lon: 14.286, clim: [-3, 2] },
  bud: { name: "Budapeste", lat: 47.4979, lon: 19.0402, clim: [-1, 4] },
  kom: { name: "Komárom", lat: 47.74, lon: 18.12, clim: [-2, 3] },
  bts: { name: "Bratislava", lat: 48.1486, lon: 17.1077, clim: [-2, 3] },
  lis: { name: "Lisboa", lat: 38.7223, lon: -9.1393, clim: [8, 15] },
};

// Roteiro dia a dia. type ajuda nas sugestões de roupa.
window.DAYS = [
  { date: "2026-12-25", place: "bra", type: "flight", icon: "✈️",
    title: { pt: "Partiu Europa!", en: "Off to Europe!" },
    items: [
      { pt: "Voo noturno do Brasil para Viena (confira horário e conexão no bilhete)", en: "Overnight flight from Brazil to Vienna (check time and connection on your ticket)" },
      { pt: "Chegar ao aeroporto 3h antes. Passaportes na mão!", en: "Be at the airport 3h early. Passports in hand!" },
    ] },
  { date: "2026-12-26", place: "vie", type: "city", icon: "🏰",
    title: { pt: "Chegada em Viena", en: "Arrival in Vienna" },
    items: [
      { pt: "Chegada ao Aeroporto Internacional de Viena (VIE)", en: "Arrival at Vienna International Airport (VIE)" },
      { pt: "Transfer privativo aeroporto → hotel", en: "Private transfer airport → hotel" },
      { pt: "Hospedagem: Anantara Palais Hansen Vienna", en: "Stay: Anantara Palais Hansen Vienna" },
      { pt: "Noite livre: descanso ou primeiro passeio (Ringstrasse, Stephansdom)", en: "Free evening: rest or first stroll (Ringstrasse, Stephansdom)" },
    ] },
  { date: "2026-12-27", place: "vie", type: "tour", icon: "👑",
    title: { pt: "City tour em Viena + Palácio de Schönbrunn", en: "Vienna city tour + Schönbrunn Palace" },
    items: [
      { pt: "Tour panorâmico pelos principais pontos de Viena", en: "Panoramic tour of Vienna's highlights" },
      { pt: "Visita guiada ao Palácio de Schönbrunn (residência de verão dos Habsburgo)", en: "Guided visit to Schönbrunn Palace (Habsburg summer residence)" },
      { pt: "Hospedagem: Anantara Palais Hansen Vienna", en: "Stay: Anantara Palais Hansen Vienna" },
    ] },
  { date: "2026-12-28", place: "vie", type: "cruise", icon: "🛳️",
    title: { pt: "Embarque no cruzeiro do Danúbio", en: "Boarding the Danube cruise" },
    items: [
      { pt: "Check-out do hotel e ida ao porto por conta própria (táxi/Uber)", en: "Hotel check-out and own way to the pier (taxi/Uber)" },
      { pt: "Embarque: cruzeiro fluvial All-Inclusive (refeições, bebidas e excursões)", en: "Boarding: all-inclusive river cruise (meals, drinks and shore excursions)" },
      { pt: "Partida de Viena", en: "Departure from Vienna" },
    ] },
  { date: "2026-12-29", place: "wac", type: "cruise", icon: "🍇",
    title: { pt: "Vale do Wachau: Dürnstein & Melk", en: "Wachau Valley: Dürnstein & Melk" },
    items: [
      { pt: "Paisagens do Vale do Wachau (terra de vinhos brancos!)", en: "Wachau Valley scenery (white-wine country!)" },
      { pt: "Visita à Abadia de Melk e sua biblioteca barroca", en: "Visit Melk Abbey and its baroque library" },
    ] },
  { date: "2026-12-30", place: "lnz", type: "cruise", icon: "🎻",
    title: { pt: "Linz", en: "Linz" },
    items: [
      { pt: "Passeios culturais pela região", en: "Cultural tours in the region" },
      { pt: "Noite a bordo", en: "Night on board" },
    ] },
  { date: "2026-12-31", place: "bud", type: "party", icon: "🎆",
    title: { pt: "Budapeste + Réveillon no Danúbio", en: "Budapest + New Year's Eve on the Danube" },
    items: [
      { pt: "Chegada a Budapeste, capital da Hungria", en: "Arrival in Budapest, capital of Hungary" },
      { pt: "Réveillon a bordo com vista do Parlamento iluminado 🥂", en: "New Year's Eve on board facing the lit Parliament 🥂" },
    ] },
  { date: "2027-01-01", place: "bud", type: "cruise", icon: "🌉",
    title: { pt: "Feliz 2027 em Budapeste!", en: "Happy 2027 in Budapest!" },
    items: [
      { pt: "Pontos históricos: Bastião dos Pescadores, Ponte das Correntes", en: "Historic sights: Fisherman's Bastion, Chain Bridge" },
      { pt: "Dica: banhos termais (Széchenyi) para quem gosta de piscina", en: "Tip: thermal baths (Széchenyi) for pool lovers" },
    ] },
  { date: "2027-01-02", place: "kom", type: "cruise", icon: "🏞️",
    title: { pt: "Komárom", en: "Komárom" },
    items: [
      { pt: "Cidade encantadora na fronteira Hungria–Eslováquia", en: "Charming town on the Hungary–Slovakia border" },
    ] },
  { date: "2027-01-03", place: "bts", type: "cruise", icon: "🏯",
    title: { pt: "Bratislava → Viena", en: "Bratislava → Vienna" },
    items: [
      { pt: "Tour histórico pela capital da Eslováquia", en: "Historic tour of Slovakia's capital" },
      { pt: "Navegação de volta a Viena para encerramento", en: "Sailing back to Vienna to wrap up" },
    ] },
  { date: "2027-01-04", place: "vie", type: "flight", icon: "🇵🇹",
    title: { pt: "Viena → Lisboa", en: "Vienna → Lisbon" },
    items: [
      { pt: "Desembarque do navio e ida ao Aeroporto de Viena por conta própria", en: "Disembark and own way to Vienna Airport" },
      { pt: "Voo para Lisboa", en: "Flight to Lisbon" },
      { pt: "Hotel Meliá Lisboa Aeroporto (em frente ao terminal)", en: "Hotel Meliá Lisboa Aeroporto (across from the terminal)" },
    ], placeEnd: "lis" },
  { date: "2027-01-05", place: "lis", type: "flight", icon: "🏠",
    title: { pt: "Volta pra casa", en: "Heading home" },
    items: [
      { pt: "Check-out e apresentação no Aeroporto de Lisboa", en: "Check-out and airport check-in in Lisbon" },
      { pt: "Voo de retorno ao Brasil", en: "Flight back to Brazil" },
    ] },
];
window.CRUISE_NOTE = {
  pt: "A ordem das paradas do cruzeiro é uma estimativa. Confira no programa da armadora e ajuste se precisar.",
  en: "Cruise stop order is an estimate. Check the cruise line's program and adjust if needed.",
};

// ===== Perfis da família =====
window.PROFILES = {
  pai: { emoji: "😎", defName: "Cristiano", age: 51, role: { pt: "Pai", en: "Dad" },
    vibe: { pt: "Diretor financeiro de férias: carro antigo, cerveja gelada, boa mesa e a família por perto.", en: "CFO on vacation: classic cars, cold beer, great food and family around." } },
  mae: { emoji: "💃", defName: "Mãe", age: 51, role: { pt: "Mãe", en: "Mom" },
    vibe: { pt: "Treino, um bom livro, vinho de respeito e o melhor de cada lugar.", en: "Workouts, a good book, fine wine and the best of every place." } },
  filha: { emoji: "📸", defName: "Filha", age: 18, role: { pt: "Filha", en: "Daughter" },
    vibe: { pt: "A fotógrafa oficial da viagem. Bora fazer amigos e bombar no feed!", en: "The trip's official photographer. Make friends and light up the feed!" } },
  filho: { emoji: "🏊", defName: "Filho", age: 10, role: { pt: "Filho", en: "Son" },
    vibe: { pt: "Nadador, gamer e parceiro dos pais. Aventura garantida!", en: "Swimmer, gamer and Mom & Dad's buddy. Adventure guaranteed!" } },
};

// Dicas personalizadas por perfil (aparecem no Início e no Roteiro)
window.TIPS = {
  pai: [
    { day: "2026-12-26", pt: "Primeira noite: um Wiener Schnitzel com cerveja austríaca (tente uma Stiegl ou Ottakringer) 🍺", en: "First night: Wiener Schnitzel with an Austrian beer (try Stiegl or Ottakringer) 🍺" },
    { day: "2026-12-27", pt: "Fã de carro antigo? O Technisches Museum de Viena tem uma coleção de automóveis históricos 🚗", en: "Classic car fan? Vienna's Technisches Museum has a historic car collection 🚗" },
    { day: "2026-12-31", pt: "Réveillon romântico: separe um brinde a dois no deck antes da meia-noite ❤️", en: "Romantic NYE: save a toast for two on deck before midnight ❤️" },
    { day: "2027-01-01", pt: "Termas Széchenyi: piscina quente ao ar livre no inverno. Leve o filhão! ♨️", en: "Széchenyi baths: hot outdoor pool in winter. Bring your boy! ♨️" },
    { day: "2027-01-04", pt: "Última noite: jantar com vista e um bom vinho do Douro em Lisboa 🍷", en: "Last night: dinner with a view and a good Douro wine in Lisbon 🍷" },
  ],
  mae: [
    { day: "2026-12-26", pt: "O Goldenes Quartier (lojas de luxo) fica a poucos passos do hotel 🛍️", en: "Goldenes Quartier (luxury shops) is steps away from the hotel 🛍️" },
    { day: "2026-12-27", pt: "Café Central ou Demel para um café com Sachertorte e um bom livro ☕", en: "Café Central or Demel for coffee, Sachertorte and a good book ☕" },
    { day: "2026-12-29", pt: "Wachau = vinhos Grüner Veltliner e Riesling. E a biblioteca de Melk é de tirar o fôlego 📚🍷", en: "Wachau = Grüner Veltliner and Riesling wines. And Melk's library is breathtaking 📚🍷" },
    { day: "2026-12-28", pt: "Treino a bordo: veja os horários da academia e do spa do navio 🏋️‍♀️", en: "Workout on board: check the ship's gym and spa hours 🏋️‍♀️" },
    { day: "2027-01-01", pt: "Prove um Tokaji, o vinho de sobremesa húngaro 🍯", en: "Try a Tokaji, Hungary's dessert wine 🍯" },
  ],
  filha: [
    { day: "2026-12-26", pt: "Foto noturna na Stephansdom iluminada = feed garantido ✨", en: "Night shot at the lit Stephansdom = feed guaranteed ✨" },
    { day: "2026-12-27", pt: "Suba até a Gloriette em Schönbrunn: melhor vista para foto 📸", en: "Climb to the Gloriette at Schönbrunn: best photo view 📸" },
    { day: "2026-12-28", pt: "No navio tem gente do mundo todo. Bora fazer amizade no bar do lounge! 🌍", en: "People from all over the world on board. Go make friends at the lounge! 🌍" },
    { day: "2027-01-01", pt: "Bastião dos Pescadores ao entardecer: a foto mais bonita de Budapeste 🌅", en: "Fisherman's Bastion at sunset: Budapest's prettiest shot 🌅" },
    { day: "2027-01-03", pt: "Desafio: postar um story de cada país (Áustria, Hungria, Eslováquia, Portugal) 🗺️", en: "Challenge: post a story from each country (Austria, Hungary, Slovakia, Portugal) 🗺️" },
  ],
  filho: [
    { day: "2026-12-26", pt: "Baixe seus jogos offline antes do voo. Internet no avião é fraquinha! 🎮", en: "Download offline games before the flight. Plane Wi-Fi is weak! 🎮" },
    { day: "2026-12-27", pt: "Peça para ir na roda-gigante do Prater e no Museu de História Natural (tem dinossauros!) 🦖", en: "Ask to ride the Prater Ferris wheel and see the Natural History Museum (dinosaurs!) 🦖" },
    { day: "2026-12-29", pt: "Missão: contar quantas pontes o navio passa por baixo hoje 🌉", en: "Mission: count how many bridges the ship goes under today 🌉" },
    { day: "2027-01-01", pt: "Piscina quentinha ao ar livre com neve em volta nas termas de Budapeste! 🏊", en: "Warm outdoor pool with snow around at Budapest's baths! 🏊" },
    { day: "2027-01-04", pt: "Mande uma foto da viagem para os amigos do jogo 👾", en: "Send a trip photo to your gaming friends 👾" },
  ],
};

// ===== Checklist antes da viagem =====
window.PRECHECK = [
  { id: "pass", pt: "Passaportes válidos (mínimo 3 meses após 05/01/2027) para os 4", en: "Valid passports (at least 3 months after 05 Jan 2027) for all 4" },
  { id: "etias", pt: "Conferir ETIAS: previsto para 2027, hoje brasileiros só precisam do passaporte", en: "Check ETIAS: expected in 2027, today Brazilians only need a passport" },
  { id: "ees", pt: "Saber que a imigração usa o novo EES (foto e digitais): chegar com folga", en: "Know that border control uses the new EES (photo and fingerprints): allow extra time" },
  { id: "seguro", pt: "Seguro viagem Schengen (cobertura mínima €30 mil) impresso e no app", en: "Schengen travel insurance (min €30k cover) printed and in the app" },
  { id: "menor", pt: "Filho de 10 anos viajando com pai e mãe: levar certidão/RG (autorização não exigida com ambos)", en: "10-year-old traveling with both parents: bring ID (no authorization needed with both)" },
  { id: "voos", pt: "Bilhetes aéreos: Brasil→Viena, Viena→Lisboa, Lisboa→Brasil", en: "Flight tickets: Brazil→Vienna, Vienna→Lisbon, Lisbon→Brazil" },
  { id: "hoteis", pt: "Vouchers: Anantara Viena e Meliá Lisboa", en: "Vouchers: Anantara Vienna and Meliá Lisbon" },
  { id: "cruzeiro", pt: "Documentos do cruzeiro, horário e píer de embarque em Viena", en: "Cruise documents, boarding time and pier in Vienna" },
  { id: "transfer", pt: "Transfer privativo do aeroporto de Viena reservado", en: "Private transfer from Vienna airport booked" },
  { id: "tour", pt: "Tour privativo de Viena e Schönbrunn confirmado", en: "Private Vienna & Schönbrunn tour confirmed" },
  { id: "cartao", pt: "Avisar o banco da viagem e levar cartão multimoeda/euro", en: "Notify the bank and bring a multi-currency/euro card" },
  { id: "euro", pt: "Um pouco de euro em espécie (gorjetas, táxi). Hungria usa forint (HUF)", en: "Some cash in euros (tips, taxi). Hungary uses forint (HUF)" },
  { id: "esim", pt: "eSIM ou roaming internacional ativado nos 4 iPhones", en: "eSIM or international roaming active on all 4 iPhones" },
  { id: "carreg", pt: "Adaptador de tomada europeu (tipo C/F) e power banks", en: "European plug adapter (type C/F) and power banks" },
  { id: "remedios", pt: "Remédios de uso contínuo + receitas", en: "Regular medications + prescriptions" },
  { id: "casa", pt: "Casa: pets, plantas, correspondência, alarme e geladeira", en: "Home: pets, plants, mail, alarm and fridge" },
  { id: "copias", pt: "Cópias digitais de todos os documentos na aba Arquivos", en: "Digital copies of all documents in the Files tab" },
  { id: "app", pt: "App instalado e testado nos 4 iPhones, com código da família", en: "App installed and tested on all 4 iPhones, with the family code" },
];

// ===== Mala =====
window.PACK_BASE = [
  { pt: "Casaco de inverno impermeável (vai fazer 0°C!)", en: "Waterproof winter coat (it'll be 0°C!)" },
  { pt: "Segunda pele térmica (blusa e calça) x2", en: "Thermal base layer (top and bottoms) x2" },
  { pt: "Suéteres/fleece x3", en: "Sweaters/fleece x3" },
  { pt: "Calças x3 (uma mais arrumada)", en: "Pants x3 (one dressier)" },
  { pt: "Gorro, cachecol e luvas touch", en: "Beanie, scarf and touchscreen gloves" },
  { pt: "Bota confortável e impermeável", en: "Comfortable waterproof boots" },
  { pt: "Tênis para caminhar", en: "Walking sneakers" },
  { pt: "Meias grossas x7", en: "Thick socks x7" },
  { pt: "Roupa íntima x10", en: "Underwear x10" },
  { pt: "Pijama", en: "Pajamas" },
  { pt: "Roupa de banho (spa, termas e piscina)", en: "Swimwear (spa, baths and pool)" },
  { pt: "Look para o Réveillon 🥂", en: "New Year's Eve outfit 🥂" },
  { pt: "Hidratante labial e creme (frio resseca!)", en: "Lip balm and moisturizer (cold dries skin!)" },
  { pt: "Nécessaire e remédios", en: "Toiletry bag and meds" },
  { pt: "Carregador + power bank", en: "Charger + power bank" },
  { pt: "Óculos de sol", en: "Sunglasses" },
];
window.PACK_EXTRA = {
  pai: [
    { pt: "Blazer para os jantares e o Réveillon", en: "Blazer for dinners and NYE" },
    { pt: "Camisa social x2", en: "Dress shirts x2" },
    { pt: "Sapato social confortável", en: "Comfortable dress shoes" },
    { pt: "Bermuda e chinelo para spa/piscina", en: "Shorts and flip-flops for spa/pool" },
    { pt: "Carteira com cartões de viagem", en: "Wallet with travel cards" },
  ],
  mae: [
    { pt: "Roupa de academia e tênis de treino", en: "Gym clothes and training shoes" },
    { pt: "Vestido elegante para o Réveillon e salto confortável", en: "Elegant NYE dress and comfortable heels" },
    { pt: "Casaco de lã elegante para jantares", en: "Elegant wool coat for dinners" },
    { pt: "Livro/Kindle para o cruzeiro", en: "Book/Kindle for the cruise" },
    { pt: "Joias discretas e bolsa de mão", en: "Discreet jewelry and a clutch" },
  ],
  filha: [
    { pt: "Looks combináveis para fotos (tons neutros + um vermelho)", en: "Mix-and-match photo outfits (neutrals + one red)" },
    { pt: "Mini tripé/pau de selfie", en: "Mini tripod/selfie stick" },
    { pt: "Cabo extra e power bank grande", en: "Spare cable and big power bank" },
    { pt: "Maquiagem resistente ao frio", en: "Cold-proof makeup" },
    { pt: "Fone de ouvido", en: "Headphones" },
  ],
  filho: [
    { pt: "Óculos de natação e touca", en: "Swim goggles and cap" },
    { pt: "Console/tablet + jogos baixados offline", en: "Console/tablet + offline games" },
    { pt: "Fone de ouvido infantil", en: "Kid headphones" },
    { pt: "Luvas e gorro extras (criança perde!)", en: "Extra gloves and beanie (kids lose them!)" },
    { pt: "Lanchinhos para o voo", en: "Snacks for the flight" },
    { pt: "Roupa social simples para o Réveillon", en: "Simple dressy outfit for NYE" },
  ],
};

// ===== Ações necessárias (avisos) =====
window.ACTIONS = [
  { id: "a1", due: "2026-12-18T10:00", pt: "Reservar transfer privativo do aeroporto de Viena", en: "Book private transfer from Vienna airport" },
  { id: "a2", due: "2026-12-19T10:00", pt: "Reservar jantar de chegada em Viena (26/12)", en: "Book arrival dinner in Vienna (26 Dec)" },
  { id: "a3", due: "2026-12-19T12:00", pt: "Confirmar tour privativo de Viena e Schönbrunn (27/12)", en: "Confirm private Vienna & Schönbrunn tour (27 Dec)" },
  { id: "a4", due: "2026-12-20T10:00", pt: "Confirmar horário e píer de embarque do cruzeiro", en: "Confirm cruise boarding time and pier" },
  { id: "a5", due: "2026-12-23T20:00", pt: "Fazer check-in online do voo Brasil → Viena", en: "Do online check-in Brazil → Vienna" },
  { id: "a6", due: "2026-12-27T20:00", pt: "Agendar táxi do hotel ao porto (28/12)", en: "Book taxi from hotel to pier (28 Dec)" },
  { id: "a7", due: "2026-12-29T09:00", pt: "Reservar mesa/traje do Réveillon a bordo e spa do navio", en: "Book NYE table/dress code and ship spa" },
  { id: "a8", due: "2027-01-03T09:00", pt: "Fazer check-in online do voo Viena → Lisboa", en: "Do online check-in Vienna → Lisbon" },
  { id: "a9", due: "2027-01-03T18:00", pt: "Organizar transporte do navio ao aeroporto de Viena (04/01)", en: "Arrange ship-to-airport transport in Vienna (4 Jan)" },
  { id: "a10", due: "2027-01-04T08:00", pt: "Fazer check-in online do voo Lisboa → Brasil", en: "Do online check-in Lisbon → Brazil" },
  { id: "a11", due: "2027-01-04T10:00", pt: "Reservar jantar em Lisboa (04/01)", en: "Book dinner in Lisbon (4 Jan)" },
  { id: "a12", due: "2027-01-05T06:00", pt: "Checar peso das malas e documentos antes de sair do hotel", en: "Check bag weight and documents before leaving the hotel" },
];

// ===== Custos estimados (EUR, família de 4). Tudo editável no app. =====
window.COSTS = [
  { day: "2026-12-25", cat: "✈️", pt: "Passagens Brasil→Viena + Lisboa→Brasil (4 pax, econômica)", en: "Flights Brazil→Vienna + Lisbon→Brazil (4 pax, economy)", eur: 4800 },
  { day: "2026-12-25", cat: "🛡️", pt: "Seguro viagem família", en: "Family travel insurance", eur: 250 },
  { day: "2026-12-25", cat: "📶", pt: "eSIM/dados para 4 celulares", en: "eSIM/data for 4 phones", eur: 90 },
  { day: "2026-12-26", cat: "🚐", pt: "Transfer privativo aeroporto → hotel", en: "Private transfer airport → hotel", eur: 95 },
  { day: "2026-12-26", cat: "🏨", pt: "Anantara Palais Hansen (noite 1, quarto família)", en: "Anantara Palais Hansen (night 1, family room)", eur: 900 },
  { day: "2026-12-26", cat: "🍽️", pt: "Jantar de chegada", en: "Arrival dinner", eur: 280 },
  { day: "2026-12-27", cat: "🏨", pt: "Anantara Palais Hansen (noite 2)", en: "Anantara Palais Hansen (night 2)", eur: 900 },
  { day: "2026-12-27", cat: "🎟️", pt: "Tour privativo Viena + Schönbrunn", en: "Private Vienna + Schönbrunn tour", eur: 600 },
  { day: "2026-12-27", cat: "🍽️", pt: "Almoço, café e jantar", en: "Lunch, coffee and dinner", eur: 400 },
  { day: "2026-12-28", cat: "🚕", pt: "Táxi hotel → porto", en: "Taxi hotel → pier", eur: 45 },
  { day: "2026-12-28", cat: "🛳️", pt: "Cruzeiro Danúbio all-inclusive, 7 noites (4 pax)", en: "Danube all-inclusive cruise, 7 nights (4 pax)", eur: 14000 },
  { day: "2026-12-29", cat: "🍷", pt: "Extras a bordo (vinhos especiais, lembranças)", en: "On-board extras (premium wine, souvenirs)", eur: 150 },
  { day: "2026-12-31", cat: "💆", pt: "Spa do navio", en: "Ship spa", eur: 200 },
  { day: "2027-01-01", cat: "♨️", pt: "Termas Széchenyi (4 pax)", en: "Széchenyi baths (4 pax)", eur: 160 },
  { day: "2027-01-03", cat: "💶", pt: "Gorjetas da tripulação (estimativa)", en: "Crew gratuities (estimate)", eur: 420 },
  { day: "2027-01-04", cat: "🚕", pt: "Táxi navio → aeroporto de Viena", en: "Taxi ship → Vienna airport", eur: 50 },
  { day: "2027-01-04", cat: "✈️", pt: "Voo Viena → Lisboa (4 pax)", en: "Flight Vienna → Lisbon (4 pax)", eur: 640 },
  { day: "2027-01-04", cat: "🏨", pt: "Meliá Lisboa Aeroporto (2 quartos)", en: "Meliá Lisboa Aeroporto (2 rooms)", eur: 320 },
  { day: "2027-01-04", cat: "🍽️", pt: "Jantar em Lisboa", en: "Dinner in Lisbon", eur: 220 },
  { day: "2027-01-05", cat: "🛍️", pt: "Compras e imprevistos (reserva)", en: "Shopping and contingency (reserve)", eur: 1500 },
];

// ===== Atalhos para apps externos =====
window.LINKS = [
  { group: { pt: "Companhias aéreas", en: "Airlines" }, items: [
    ["TAP", "https://www.flytap.com", "🇵🇹"], ["LATAM", "https://www.latamairlines.com/br/pt", "🛫"],
    ["Azul", "https://www.voeazul.com.br", "💙"], ["GOL", "https://www.voegol.com.br", "🧡"],
    ["Austrian", "https://www.austrian.com", "🇦🇹"], ["Lufthansa", "https://www.lufthansa.com", "🛩️"],
    ["Air Canada", "https://www.aircanada.com", "🍁"], ["United", "https://www.united.com", "🌐"],
    ["Iberia", "https://www.iberia.com", "🇪🇸"], ["Air France", "https://wwws.airfrance.com.br", "🇫🇷"],
    ["KLM", "https://www.klm.com.br", "🇳🇱"], ["Emirates", "https://www.emirates.com/br", "🌙"],
    ["Google Voos", "https://www.google.com/travel/flights", "🔎"],
  ] },
  { group: { pt: "Aluguel de carros", en: "Car rental" }, items: [
    ["Localiza", "https://www.localiza.com", "🚗"], ["Movida", "https://www.movida.com.br", "🚙"],
    ["Unidas", "https://www.unidas.com.br", "🚘"], ["Hertz", "https://www.hertz.com", "🟨"],
    ["Sixt", "https://www.sixt.com", "🟧"], ["Europcar", "https://www.europcar.com", "🟩"],
    ["Rentcars", "https://www.rentcars.com", "🔑"],
  ] },
  { group: { pt: "Ingressos e passeios", en: "Tickets & tours" }, items: [
    ["GetYourGuide", "https://www.getyourguide.com", "🎟️"], ["Viator", "https://www.viator.com", "🗺️"],
    ["Tiqets", "https://www.tiqets.com", "🎫"], ["Schönbrunn", "https://www.schoenbrunn.at", "👑"],
    ["Ópera de Viena", "https://www.wiener-staatsoper.at", "🎭"], ["Széchenyi", "https://www.szechenyibath.hu", "♨️"],
    ["OpenTable", "https://www.opentable.com", "🍽️"], ["TheFork", "https://www.thefork.com", "🍴"],
  ] },
  { group: { pt: "Transporte e hospedagem", en: "Transport & stays" }, items: [
    ["Uber", "https://m.uber.com", "🚖"], ["Bolt", "https://bolt.eu", "⚡"],
    ["FREENOW", "https://www.free-now.com", "🚕"], ["ÖBB Trem", "https://www.oebb.at", "🚆"],
    ["Booking", "https://www.booking.com", "🏨"], ["Airbnb", "https://www.airbnb.com.br", "🏠"],
  ] },
  { group: { pt: "Utilidades", en: "Utilities" }, items: [
    ["Google Maps", "https://maps.google.com", "📍"], ["Tradutor", "https://translate.google.com", "🈯"],
    ["Câmbio XE", "https://www.xe.com", "💱"], ["Wise", "https://wise.com", "💳"],
  ] },
];

window.MUSIC = [
  ["Apple Music", "https://music.apple.com", "🎵", "#fa2d48"],
  ["Spotify", "https://open.spotify.com", "🟢", "#1db954"],
  ["Amazon Music", "https://music.amazon.com", "📦", "#25d1da"],
  ["Shazam", "https://www.shazam.com", "🔵", "#0088ff"],
  ["YouTube Music", "https://music.youtube.com", "▶️", "#ff0000"],
];
window.MUSIC_MOOD = {
  pai: { pt: "Rock clássico para a estrada 🎸", en: "Classic rock road trip 🎸", q: "classic rock road trip" },
  mae: { pt: "Valsas de Strauss com um vinho 🍷", en: "Strauss waltzes with wine 🍷", q: "Strauss waltz" },
  filha: { pt: "Hits do momento para os stories ✨", en: "Today's hits for stories ✨", q: "top hits" },
  filho: { pt: "Trilhas de games 🎮", en: "Video game soundtracks 🎮", q: "video game soundtracks" },
};
