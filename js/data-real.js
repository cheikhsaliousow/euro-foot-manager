/* ============================================================
   Euro Foot Manager - donnees reelles europeennes (bundle classic)
   Genere depuis data-leagues.js, data-clubs-*.js, data-stadiums*.js
   ============================================================ */
(function () {
  'use strict';
/* ---- data-stadiums-more.js ---- */
/* Stades et capacités — Espagne, Italie, Allemagne, France, Pays-Bas,
   Portugal, Belgique, Turquie, Pologne. Capacité 0 = non confirmée. */const STADIUMS_MORE = {
  /* Espagne · LaLiga */
  'Real Madrid': ['Santiago Bernabéu', 83186],
  'FC Barcelona': ['Spotify Camp Nou', 62652],
  'Athletic Club': ['San Mamés', 53289],
  'Atlético de Madrid': ['Riyadh Air Metropolitano', 70813],
  'Valencia CF': ['Mestalla', 49430],
  'Real Betis': ['Estadio La Cartuja', 71374],
  'Sevilla FC': ['Ramón Sánchez-Pizjuán', 43883],
  'Villarreal CF': ['Estadio de la Cerámica', 23500],
  'Real Sociedad': ['Reale Arena', 39500],
  'Celta de Vigo': ['Abanca Balaídos', 24870],
  'Getafe CF': ['Coliseum', 16500],
  'Rayo Vallecano': ['Estadio de Vallecas', 14708],
  'CA Osasuna': ['El Sadar', 23516],
  'Deportivo Alavés': ['Mendizorrotza', 19840],
  'RCD Espanyol': ['RCDE Stadium', 40000],
  'Levante UD': ['Ciutat de València', 26354],
  'Elche CF': ['Martínez Valero', 31388],
  'Girona FC': ['Montilivi', 14624],
  'Málaga CF': ['La Rosaleda', 30044],
  'Racing de Santander': ['El Sardinero', 22222],
  'Deportivo de La Coruña': ['Riazor', 32660],

  /* Espagne · Segunda */
  'UD Las Palmas': ['Gran Canaria', 32392],
  'Real Oviedo': ['Carlos Tartiere', 30500],
  'Sporting de Gijón': ['El Molinón', 29371],
  'Real Valladolid': ['José Zorrilla', 27618],
  'RCD Mallorca': ['Son Moix', 25736],
  'Celta de Vigo B': ['Abanca Balaídos', 24870],
  'CD Tenerife': ['Heliodoro Rodríguez López', 22824],
  'Granada CF': ['Nuevo Los Cármenes', 21600],
  'Córdoba CF': ['Nuevo Arcángel', 20989],
  'Cádiz CF': ['Nuevo Mirandilla', 20724],
  'Albacete Balompié': ['Carlos Belmonte', 17524],
  'UD Almería': ['UD Almería Stadium', 17400],
  'CD Castellón': ['Nou Castalia', 15500],
  'CD Leganés': ['Butarque', 14500],
  'Burgos CF': ['El Plantío', 12194],
  'CE Sabadell': ['Nova Creu Alta', 11981],
  'SD Eibar': ['Ipurua', 8164],
  'CD Eldense': ['Nuevo Pepico Amat', 5776],
  'AD Ceuta FC': ['Alfonso Murube', 5500],
  'FC Andorra': ['Estadi de la FAF', 5108],
  'Real Sociedad B': ['Zubieta', 2500],

  /* Italie · Serie A */
  'AC Milan': ['San Siro', 80018],
  'Inter Milan': ['San Siro', 80018],
  'AS Roma': ['Stadio Olimpico', 68530],
  'Lazio': ['Stadio Olimpico', 68530],
  'SSC Napoli': ['Diego Armando Maradona', 60240],
  'Juventus': ['Allianz Stadium', 45666],
  'Fiorentina': ['Artemio Franchi', 43147],
  'Bologna FC': ["Renato Dall'Ara", 39279],
  'Genoa CFC': ['Luigi Ferraris', 36703],
  'US Lecce': ['Via del Mare', 33876],
  'Torino FC': ['Olimpico Grande Torino', 27958],
  'Udinese': ['Bluenergy Stadium', 25952],
  'Sassuolo': ['Mapei Stadium', 23717],
  'Parma': ['Ennio Tardini', 22885],
  'Atalanta': ['Gewiss Stadium', 21300],
  'AC Monza': ['U-Power Stadium', 18568],
  'Cagliari': ['Unipol Domus', 16416],
  'Frosinone Calcio': ['Benito Stirpe', 16310],
  'Como 1907': ['Giuseppe Sinigaglia', 13602],
  'Venezia FC': ['Pier Luigi Penzo', 11150],

  /* Italie · Serie B */
  'Arezzo': ['Città di Arezzo', 13128],
  'Ascoli': ['Cino e Lillo Del Duca', 12461],
  'Avellino': ['Partenio-Adriano Lombardi', 26000],
  'Benevento': ['Ciro Vigorito', 16867],
  'Carrarese': ['Stadio dei Marmi', 4194],
  'Catanzaro': ['Nicola Ceravolo', 14650],
  'AC Cesena': ['Dino Manuzzi', 20194],
  'US Cremonese': ['Giovanni Zini', 20641],
  'Empoli': ['Carlo Castellani', 16284],
  'Hellas Verona': ['Marcantonio Bentegodi', 39211],
  'Juve Stabia': ['Romeo Menti', 7642],
  'Mantova': ['Danilo Martelli', 14884],
  'Modena': ['Alberto Braglia', 21151],
  'Padova': ['Euganeo', 32420],
  'Palermo': ['Renzo Barbera', 36365],
  'Pisa': ['Arena Garibaldi', 12508],
  'Sampdoria': ['Luigi Ferraris', 33205],
  'Südtirol': ['Marco Druso', 5539],
  'Vicenza': ['Romeo Menti', 12000],
  'Virtus Entella': ['Stadio Comunale', 5535],

  /* Allemagne · Bundesliga */
  'Borussia Dortmund': ['Signal Iduna Park', 81365],
  'FC Bayern München': ['Allianz Arena', 75000],
  'FC Schalke 04': ['Veltins-Arena', 62271],
  'VfB Stuttgart': ['MHPArena', 60058],
  'Eintracht Frankfurt': ['Deutsche Bank Park', 59500],
  'Hamburger SV': ['Volksparkstadion', 57000],
  'Borussia Mönchengladbach': ['Borussia-Park', 54057],
  '1. FC Köln': ['RheinEnergieStadion', 49698],
  'RB Leipzig': ['Red Bull Arena', 47800],
  'SV Werder Bremen': ['Weserstadion', 42100],
  'SC Freiburg': ['Europa-Park Stadion', 34700],
  '1. FSV Mainz 05': ['MEWA Arena', 33305],
  'FC Augsburg': ['WWK Arena', 30660],
  'Bayer 04 Leverkusen': ['BayArena', 30210],
  'TSG Hoffenheim': ['PreZero Arena', 30150],
  '1. FC Union Berlin': ['Stadion An der Alten Försterei', 22012],
  'SC Paderborn 07': ['Home Deluxe Arena', 15000],
  'SV Elversberg': ['Ursapharm-Arena', 10000],

  /* Allemagne · 2. Bundesliga */
  'Hertha BSC': ['Olympiastadion', 74649],
  'Hannover 96': ['Heinz von Heiden Arena', 49000],
  '1. FC Kaiserslautern': ['Fritz-Walter-Stadion', 49327],
  '1. FC Nürnberg': ['Max-Morlock-Stadion', 49923],
  'Karlsruher SC': ['BBBank Wildpark', 34302],
  'Dynamo Dresden': ['Rudolf-Harbig-Stadion', 32249],
  '1. FC Magdeburg': ['Avnet Arena', 30098],
  'FC St. Pauli': ['Millerntor-Stadion', 29546],
  'Arminia Bielefeld': ['SchücoArena', 27332],
  'VfL Bochum': ['Vonovia Ruhrstadion', 26000],
  'Eintracht Braunschweig': ['Eintracht-Stadion', 23325],
  'Energie Cottbus': ['LEAG Energie Stadion', 22528],
  'SV Darmstadt 98': ['Merck-Stadion am Böllenfalltor', 17650],
  'SpVgg Greuther Fürth': ['Sportpark Ronhof', 16626],
  'VfL Osnabrück': ['Bremer Brücke', 15741],
  '1. FC Heidenheim': ['Voith-Arena', 15000],
  'Holstein Kiel': ['Holstein-Stadion', 15034],
  'VfL Wolfsburg': ['Volkswagen Arena', 30000],

  /* France · Ligue 1 */
  'Olympique de Marseille': ['Stade Vélodrome', 67394],
  'Olympique Lyonnais': ['Groupama Stadium', 59186],
  'Lille OSC': ['Stade Pierre-Mauroy', 50186],
  'Paris Saint-Germain': ['Parc des Princes', 47926],
  'RC Lens': ['Stade Bollaert-Delelis', 38223],
  'OGC Nice': ['Allianz Riviera', 36178],
  'Toulouse FC': ['Stadium de Toulouse', 33150],
  'RC Strasbourg Alsace': ['Stade de la Meinau', 32000],
  'Stade Rennais FC': ['Roazhon Park', 29778],
  'Le Havre AC': ['Stade Océane', 25181],
  'Le Mans FC': ['Stade Marie-Marvingt', 25064],
  'ESTAC Troyes': ["Stade de l'Aube", 21877],
  'Paris FC': ['Stade Jean-Bouin', 20000],
  'Angers SCO': ['Stade Raymond-Kopa', 19800],
  'AJ Auxerre': ["Stade de l'Abbé-Deschamps", 17897],
  'FC Lorient': ['Stade du Moustoir', 18110],
  'AS Monaco': ['Stade Louis-II', 16360],
  'Stade Brestois 29': ['Stade Francis-Le Blé', 15220],

  /* France · Ligue 2 */
  'AS Saint-Étienne': ['Geoffroy-Guichard', 42000],
  'FC Nantes': ['Stade de la Beaujoire', 35322],
  'FC Metz': ['Saint-Symphorien', 28786],
  'Montpellier HSC': ['Stade de la Mosson', 22000],
  'Stade de Reims': ['Auguste-Delaune', 21029],
  'AS Nancy Lorraine': ['Marcel-Picot', 20087],
  'Grenoble Foot 38': ['Stade des Alpes', 20068],
  'FC Sochaux-Montbéliard': ['Auguste-Bonal', 20005],
  'EA Guingamp': ['Stade du Roudourou', 19060],
  'Clermont Foot 63': ['Gabriel-Montpied', 17200],
  'Dijon FCO': ['Gaston-Gérard', 15459],
  'FC Annecy': ['Parc des Sports', 13699],
  'US Boulogne': ['Stade de la Libération', 6000],
  'Pau FC': ['Nouste Camp', 4500],
  'Red Star FC': ['Stade Bauer', 0],
  'USL Dunkerque': ['Marcel-Tribut', 0],
  'Rodez AF': ['Paul-Lignon', 0],
  'Stade Lavallois': ['Francis-Le Basser', 0],

  /* Pays-Bas · Eredivisie */
  'Ajax': ['Johan Cruyff Arena', 55865],
  'Feyenoord': ['De Kuip', 47500],
  'PSV Eindhoven': ['Philips Stadion', 35000],
  'FC Twente': ['De Grolsch Veste', 30205],
  'SC Heerenveen': ['Abe Lenstra Stadion', 26100],
  'FC Utrecht': ['Stadion Galgenwaard', 23750],
  'FC Groningen': ['Euroborg', 22550],
  'AZ Alkmaar': ['AFAS Stadion', 19478],
  'Willem II': ['Koning Willem II Stadion', 15220],
  'ADO Den Haag': ['WerkTalent Stadion', 15000],
  'SC Cambuur': ['Kooi Stadion', 15000],
  'PEC Zwolle': ['MAC³PARK Stadion', 14000],
  'NEC Nijmegen': ['Goffertstadion', 12650],
  'Fortuna Sittard': ['Fortuna Sittard Stadion', 12000],
  'Sparta Rotterdam': ['Sparta Stadion', 11026],
  'Go Ahead Eagles': ['De Adelaarshorst', 10000],
  'SC Telstar': ['BUKO Stadion', 5338],
  'Excelsior Rotterdam': ['Van Donge & De Roo Stadion', 4500],

  /* Pays-Bas · Eerste Divisie */
  'Vitesse': ['GelreDome', 25500],
  'Roda JC': ['Parkstad Limburg Stadion', 19979],
  'NAC Breda': ['Rat Verlegh Stadion', 19000],
  'Heracles Almelo': ['Asito Stadion', 12080],
  'De Graafschap': ['De Vijverberg', 12600],
  'MVV Maastricht': ['De Geusselt', 10000],
  'FC Den Bosch': ['De Vliert', 9000],
  'FC Emmen': ['De Oude Meerdijk', 8600],
  'VVV-Venlo': ['De Koel', 8000],
  'RKC Waalwijk': ['Mandemakers Stadion', 7508],
  'FC Volendam': ['Kras Stadion', 7384],
  'FC Eindhoven': ['Jan Louwers Stadion', 5400],
  'TOP Oss': ['Frans Heesen Stadion', 4700],
  'Almere City FC': ['Yanmar Stadion', 4501],
  'FC Dordrecht': ['M-Scores Stadion', 4235],
  'Helmond Sport': ['GS Staalwerken Stadion', 4200],
  'Jong PSV': ['De Herdgang', 4000],
  'Jong AZ': ['AFAS Trainingscomplex', 3000],
  'Jong Ajax': ['Sportpark De Toekomst', 2250],
  'Jong FC Utrecht': ['Sportcomplex Zoudenbalch', 1014],

  /* Portugal · Primeira Liga */
  'SL Benfica': ['Estádio da Luz', 68100],
  'Sporting CP': ['Estádio José Alvalade', 52095],
  'FC Porto': ['Estádio do Dragão', 50033],
  'SC Braga': ['Estádio Municipal de Braga', 30286],
  'Vitória SC': ['Estádio D. Afonso Henriques', 30029],
  'Casa Pia AC': ['Estádio Municipal de Rio Maior', 7000],
  'Académico de Viseu': ['Estádio Municipal do Fontelo', 6912],
  'FC Alverca': ['Complexo Desportivo FC Alverca', 6932],
  'FC Arouca': ['Estádio Municipal de Arouca', 5000],
  'GD Estoril Praia': ['Estádio António Coimbra da Mota', 5094],
  'FC Famalicão': ['Estádio Municipal de Famalicão', 5186],
  'Gil Vicente FC': ['Estádio Cidade de Barcelos', 12046],
  'CS Marítimo': ['Estádio do Marítimo', 10600],
  'Moreirense FC': ['Estádio Comendador Joaquim de Almeida Freitas', 6150],
  'CD Nacional': ['Estádio da Madeira', 5200],
  'Rio Ave FC': ['Estádio dos Arcos', 5300],
  'CD Santa Clara': ['Estádio de São Miguel', 12500],
  'CF Estrela Amadora': ['Estádio José Gomes', 9288],

  /* Portugal · Segunda Liga */
  'Académica de Coimbra': ['Estádio Cidade de Coimbra', 29622],
  'UD Leiria': ['Estádio Dr. Magalhães Pessoa', 23888],
  'GD Chaves': ['Estádio Municipal Eng. Manuel Branco Teixeira', 8400],
  'FC Felgueiras': ['Estádio Dr. Machado de Matos', 7540],
  'SC Farense': ['Estádio de São Luís', 7000],
  'AVS Futebol SAD': ['Estádio do Clube Desportivo das Aves', 6230],
  'Leixões SC': ['Estádio do Mar', 6000],
  'FC Vizela': ['Estádio do Futebol Clube de Vizela', 6000],
  'CD Feirense': ['Estádio Marcolino de Castro', 5401],
  'FC Penafiel': ['Estádio Municipal 25 de Abril', 5230],
  'Amarante FC': ['Estádio Municipal de Amarante', 5000],
  'CD Tondela': ['Estádio João Cardoso', 5000],
  'Portimonense SC': ['Estádio Municipal de Portimão', 4961],
  'Lusitânia FC': ['Estádio do Lusitânia de Lourosa', 4900],
  'FC Porto B': ['Estádio Luís Filipe Menezes', 3800],
  'SL Benfica B': ['Benfica Campus', 2644],
  'SCU Torreense': ['Estádio Manuel Marques', 2431],
  'Sporting CP B': ['Estádio Aurélio Pereira', 1180],

  /* Belgique · Pro League */
  'Club Brugge': ['Jan Breydelstadion', 29062],
  'Cercle Brugge': ['Jan Breydelstadion', 29062],
  'RSC Anderlecht': ['Lotto Park', 28063],
  'Standard de Liège': ['Stade Maurice Dufrasne', 27670],
  'KRC Genk': ['Cegeka Arena', 24956],
  'Royal Antwerp FC': ['Bosuilstadion', 23057],
  'KAA Gent': ['Planet Group Arena', 20185],
  'Sporting Charleroi': ['Stade du Pays de Charleroi', 18000],
  'KV Mechelen': ['AFAS Stadion', 16715],
  'Sint-Truidense VV': ['Stayen', 14600],
  'RAAL La Louvière': ['Stade Communal du Tivoli', 13500],
  'Lommel SK': ['Soeverein Stadion', 12911],
  'OH Leuven': ['King Power at Den Dreef', 12500],
  'SV Zulte Waregem': ['Elindus Arena', 12300],
  'Union Saint-Gilloise': ['Stade Joseph Mariën', 9400],
  'KV Kortrijk': ['Guldensporenstadion', 9399],
  'KSK Beveren': ['Freethielstadion', 8235],
  'KVC Westerlo': ['Het Kuipje', 8035],

  /* Belgique · Challenger Pro League */
  'RSCA Futures': ['Stade Roi Baudouin', 50093],
  'Jong KRC Genk': ['Cegeka Arena', 24956],
  'Lierse SK': ['Herman Vanderpoortenstadion', 14538],
  'RFC Seraing': ['Stade du Pairay', 14326],
  'K Beerschot VA': ['Olympisch Stadion', 13405],
  'KSC Lokeren': ['Daknamstadion', 12136],
  'Club NXT': ['The NEST', 9593],
  'Sporting Hasselt': ['Stedelijk Sportstadion', 8800],
  'Francs Borains': ['Stade Robert Urbain', 8500],
  'KAS Eupen': ['Kehrwegstadion', 8363],
  'RFC Liège': ['Stade de Rocourt', 8000],
  'Jong KAA Gent': ['Chillax Arena', 6500],
  'Patro Eisden': ['Patrostadion', 6490],
  'FCV Dender EH': ['DENDER Football Complex', 6429],
  'Excelsior Virton': ['Stade Yvan Georges', 4572],

  /* Turquie · Süper Lig */
  'Galatasaray SK': ['RAMS Park', 53387],
  'Fenerbahçe SK': ['Chobani Stadium', 47911],
  'Beşiktaş JK': ['Tüpraş Stadyumu', 42684],
  'Konyaspor': ['MEDAŞ Konya Büyükşehir', 41135],
  'Trabzonspor': ['Papara Park', 41061],
  'Kocaelispor': ['Kocaeli Stadium', 34829],
  'Samsunspor': ['Samsun Yeni 19 Mayıs', 34346],
  'Amedspor': ['Diyarbakır Stadium', 30480],
  'Gaziantep FK': ['Gaziantep Stadium', 30320],
  'Göztepe': ['Gürsel Aksel Stadium', 23376],
  'Erzurumspor FK': ['Kazım Karabekir Stadium', 21374],
  'Gençlerbirliği': ['Eryaman Stadium', 20000],
  'İstanbul Başakşehir FK': ['Fatih Terim Stadium', 17067],
  'Çaykur Rizespor': ['Çaykur Didi Stadium', 14879],
  'Kasımpaşa SK': ['Recep Tayyip Erdoğan Stadium', 13797],
  'Çorum FK': ['Çorum City Stadium', 13119],
  'Alanyaspor': ['Alanya Oba Stadium', 9785],
  'Eyüpspor': ['Esenyurt Necmi Kadıoğlu Stadium', 4274],

  /* Turquie · TFF 1. Lig */
  'Fatih Karagümrük': ['Atatürk Olympic Stadium', 76092],
  'Bursaspor': ['Yüzüncü Yıl Atatürk Sütaş', 45000],
  'Antalyaspor': ['Corendon Airlines Park', 33032],
  'Kayserispor': ['RHG Enertürk Enerji', 32864],
  'Sivasspor': ['BG Group 4 Eylül', 27532],
  'Esenler Erokspor': ['Esenler Erokspor Stadium', 16500],
  'Bandırmaspor': ['17 Eylül Stadium', 12725],
  'Vanspor FK': ['Van Atatürk Stadium', 11500],
  'Boluspor': ['Bolu Atatürk Stadium', 8881],
  'İstanbulspor': ['Esenyurt Necmi Kadıoğlu', 7500],
  'Mardin 1969 SK': ['21 Kasım Stadium', 6600],
  'Muğlaspor': ['Muğla Atatürk Stadium', 6250],
  'Batman Petrolspor': ['16 Mayıs Stadium', 4900],
  'Ankara Keçiörengücü': ['Aktepe Stadium', 4883],
  'Sarıyer SK': ['Maltepe Hasan Polat Stadium', 4600],
  'Pendikspor': ['Siltaş Yapı Pendik Stadium', 4000],
  'Ümraniyespor': ['Ümraniye Hekimbaşı Stadium', 3513],
  'Bodrum FK': ['Bodrum District Stadium', 3000],
  'Manisa FK': ['Mümin Özkasap Stadium', 3000],
  'Iğdır FK': ['Iğdır City Stadium', 2700],

  /* Pologne · Ekstraklasa */
  'Lech Poznań': ['Enea Stadium', 42837],
  'Śląsk Wrocław': ['Tarczyński Arena', 42771],
  'Wisła Kraków': ['Henryk Reyman Stadium', 33326],
  'Legia Warszawa': ['Polish Army Stadium', 31103],
  'Górnik Zabrze': ['Ernest Pohl Stadium', 28236],
  'Jagiellonia Białystok': ['Chorten Arena', 22432],
  'Pogoń Szczecin': ['Florian Krygier Stadium', 21163],
  'Widzew Łódź': ['Widzew Łódź Stadium', 18018],
  'Zagłębie Lubin': ['KGHM Zagłębie Arena', 16068],
  'Motor Lublin': ['Motor Lublin Arena', 15247],
  'Korona Kielce': ['Exbud Arena', 15122],
  'Cracovia': ['Marshal Józef Piłsudski Stadium', 15016],
  'GKS Katowice': ['Arena Katowice', 15048],
  'Wisła Płock': ['Kazimierz Górski Orlen Stadium', 15004],
  'Radomiak Radom': ['Czachor Brothers Stadium', 14440],
  'Piast Gliwice': ['Piotr Wieczorek Stadium', 10037],
  'Raków Częstochowa': ['Miejski Stadion Piłkarski Raków', 5500],
  'Wieczysta Kraków': ['Henryk Reyman Stadium', 33326],

  /* Pologne · I Liga (capacités non confirmées) */
  'Arka Gdynia': ['GOSiR Stadium', 0],
  'Bruk-Bet Termalica Nieciecza': ['Bruk-Bet Stadium', 0],
  'Chrobry Głogów': ['GOS Stadium', 0],
  'Lechia Gdańsk': ['Polsat Plus Arena', 0],
  'ŁKS Łódź': ['Władysław Król Stadium', 0],
  'Miedź Legnica': ['White Eagle Stadium', 0],
  'Odra Opole': ['Itaka Arena', 0],
  'Podbeskidzie Bielsko-Biała': ['BBOSiR Stadium', 0],
  'Pogoń Grodzisk Mazowiecki': ['Stade à confirmer', 0],
  'Pogoń Siedlce': ['ROSRRiT Stadium', 0],
  'Polonia Bytom': ['Polonia Bytom Stadium', 0],
  'Polonia Warszawa': ['General Kazimierz Sosnkowski Stadium', 0],
  'Puszcza Niepołomice': ['Puszcza Stadium', 0],
  'Ruch Chorzów': ['Superauto.pl Silesian Stadium', 0],
  'Stal Mielec': ['Grzegorz Lato Stadium', 0],
  'Stal Rzeszów': ['Stal Stadium', 0],
  'Unia Skierniewice': ['Municipal Stadium', 0],
  'Warta Poznań': ['Ogródek', 0]
};

/* ---- data-stadiums.js ---- */
/* Stades et capacités réelles — relevés 2026-2027.
   Clé = nom du club tel qu'utilisé dans data-clubs-real.js. */const STADIUMS = {
  /* ── Angleterre · Premier League ── */
  'Manchester United': ['Old Trafford', 74158],
  'Tottenham Hotspur': ['Tottenham Hotspur Stadium', 62850],
  'Liverpool': ['Anfield', 61276],
  'Manchester City': ['Etihad Stadium', 61038],
  'Arsenal': ['Emirates Stadium', 60704],
  'Everton': ['Hill Dickinson Stadium', 52769],
  'Newcastle United': ["St James' Park", 52729],
  'Sunderland': ['Stadium of Light', 48095],
  'Chelsea': ['Stamford Bridge', 40044],
  'Leeds United': ['Elland Road', 37633],
  'Aston Villa': ['Villa Park', 36887],
  'Coventry City': ['Coventry Building Society Arena', 32609],
  'Brighton & Hove Albion': ['Amex Stadium', 32176],
  'Nottingham Forest': ['City Ground', 31212],
  'Ipswich Town': ['Portman Road', 30056],
  'Fulham': ['Craven Cottage', 28107],
  'Crystal Palace': ['Selhurst Park', 25194],
  'Hull City': ['MKM Stadium', 24983],
  'Brentford': ['Gtech Community Stadium', 17250],
  'AFC Bournemouth': ['Vitality Stadium', 12357],

  /* ── Angleterre · Championship ── */
  'Birmingham City': ["St Andrew's", 29409],
  'Blackburn Rovers': ['Ewood Park', 31367],
  'Bolton Wanderers': ['Toughsheet Community Stadium', 28723],
  'Bristol City': ['Ashton Gate', 26462],
  'Burnley': ['Turf Moor', 21990],
  'Cardiff City': ['Cardiff City Stadium', 33280],
  'Charlton Athletic': ['The Valley', 27111],
  'Derby County': ['Pride Park Stadium', 33597],
  'Lincoln City': ['LNER Stadium', 11400],
  'Middlesbrough': ['Riverside Stadium', 34742],
  'Millwall': ['The Den', 20146],
  'Norwich City': ['Carrow Road', 27359],
  'Portsmouth': ['Fratton Park', 20867],
  'Preston North End': ['Deepdale', 23408],
  'Queens Park Rangers': ['Loftus Road', 18439],
  'Sheffield United': ['Bramall Lane', 32050],
  'Southampton': ["St Mary's Stadium", 32384],
  'Stoke City': ['bet365 Stadium', 30089],
  'Swansea City': ['Swansea.com Stadium', 21088],
  'Watford': ['Vicarage Road', 22200],
  'West Bromwich Albion': ['The Hawthorns', 26850],
  'West Ham United': ['London Stadium', 62500],
  'Wolverhampton Wanderers': ['Molineux', 31750],
  'Wrexham': ['Racecourse Ground', 10771]
};function stadiumFor(clubName) {
  return STADIUMS[clubName] || STADIUMS_MORE[clubName] || null;
}

/* ---- data-clubs-real.js ---- */
/* Clubs réels — saison 2026-2027 (379 clubs, 20 championnats). */const REAL_CLUBS = {
  en: ['AFC Bournemouth', 'Arsenal', 'Aston Villa', 'Brentford', 'Brighton & Hove Albion', 'Chelsea', 'Coventry City', 'Crystal Palace', 'Everton', 'Fulham', 'Hull City', 'Ipswich Town', 'Leeds United', 'Liverpool', 'Manchester City', 'Manchester United', 'Newcastle United', 'Nottingham Forest', 'Sunderland', 'Tottenham Hotspur'],
  en2: ['Birmingham City', 'Blackburn Rovers', 'Bolton Wanderers', 'Bristol City', 'Burnley', 'Cardiff City', 'Charlton Athletic', 'Derby County', 'Lincoln City', 'Middlesbrough', 'Millwall', 'Norwich City', 'Portsmouth', 'Preston North End', 'Queens Park Rangers', 'Sheffield United', 'Southampton', 'Stoke City', 'Swansea City', 'Watford', 'West Bromwich Albion', 'West Ham United', 'Wolverhampton Wanderers', 'Wrexham'],
  es: ['Athletic Club', 'Atlético de Madrid', 'CA Osasuna', 'Celta de Vigo', 'Deportivo Alavés', 'Deportivo de La Coruña', 'Elche CF', 'FC Barcelona', 'Getafe CF', 'Levante UD', 'Málaga CF', 'Racing de Santander', 'Rayo Vallecano', 'RCD Espanyol', 'Real Betis', 'Real Madrid', 'Real Sociedad', 'Sevilla FC', 'Valencia CF', 'Villarreal CF'],
  es2: ['AD Ceuta FC', 'Albacete Balompié', 'Burgos CF', 'Cádiz CF', 'CD Castellón', 'CD Eldense', 'CD Leganés', 'CD Tenerife', 'CE Sabadell', 'Celta de Vigo B', 'Córdoba CF', 'FC Andorra', 'Girona FC', 'Granada CF', 'RCD Mallorca', 'Real Oviedo', 'Real Sociedad B', 'Real Valladolid', 'SD Eibar', 'Sporting de Gijón', 'UD Almería', 'UD Las Palmas'],
  it: ['AC Milan', 'AS Roma', 'Atalanta', 'Bologna FC', 'Cagliari', 'Como 1907', 'Fiorentina', 'Frosinone Calcio', 'Genoa CFC', 'Inter Milan', 'Juventus', 'Lazio', 'AC Monza', 'Parma', 'Sassuolo', 'SSC Napoli', 'Torino FC', 'Udinese', 'US Lecce', 'Venezia FC'],
  it2: ['AC Cesena', 'Arezzo', 'Ascoli', 'Avellino', 'Benevento', 'Carrarese', 'Catanzaro', 'Empoli', 'Hellas Verona', 'Juve Stabia', 'Mantova', 'Modena', 'Padova', 'Palermo', 'Pisa', 'Sampdoria', 'Südtirol', 'US Cremonese', 'Vicenza', 'Virtus Entella'],
  de: ['1. FC Köln', 'Bayer 04 Leverkusen', 'FC Bayern München', 'Borussia Dortmund', 'Borussia Mönchengladbach', 'Eintracht Frankfurt', 'FC Augsburg', 'FC Schalke 04', '1. FC Union Berlin', 'Hamburger SV', '1. FSV Mainz 05', 'RB Leipzig', 'SC Freiburg', 'SC Paderborn 07', 'SV Elversberg', 'TSG Hoffenheim', 'VfB Stuttgart', 'SV Werder Bremen'],
  de2: ['1. FC Kaiserslautern', '1. FC Nürnberg', 'Arminia Bielefeld', 'Dynamo Dresden', 'Eintracht Braunschweig', 'Energie Cottbus', '1. FC Heidenheim', 'Holstein Kiel', '1. FC Magdeburg', 'FC St. Pauli', 'Hannover 96', 'Hertha BSC', 'Karlsruher SC', 'SpVgg Greuther Fürth', 'SV Darmstadt 98', 'VfL Bochum', 'VfL Osnabrück', 'VfL Wolfsburg'],
  fr: ['AJ Auxerre', 'Angers SCO', 'AS Monaco', 'FC Lorient', 'Le Havre AC', 'Le Mans FC', 'Lille OSC', 'OGC Nice', 'Olympique Lyonnais', 'Olympique de Marseille', 'Paris FC', 'Paris Saint-Germain', 'RC Lens', 'RC Strasbourg Alsace', 'Stade Brestois 29', 'Stade Rennais FC', 'Toulouse FC', 'ESTAC Troyes'],
  fr2: ['AS Nancy Lorraine', 'AS Saint-Étienne', 'Clermont Foot 63', 'Dijon FCO', 'EA Guingamp', 'FC Annecy', 'FC Metz', 'FC Nantes', 'FC Sochaux-Montbéliard', 'Grenoble Foot 38', 'Montpellier HSC', 'Pau FC', 'Red Star FC', 'Rodez AF', 'Stade Lavallois', 'Stade de Reims', 'US Boulogne', 'USL Dunkerque'],
  pt: ['Académico de Viseu', 'SL Benfica', 'Casa Pia AC', 'CD Nacional', 'CD Santa Clara', 'CF Estrela Amadora', 'CS Marítimo', 'FC Alverca', 'FC Arouca', 'FC Famalicão', 'FC Porto', 'GD Estoril Praia', 'Gil Vicente FC', 'Moreirense FC', 'Rio Ave FC', 'SC Braga', 'Sporting CP', 'Vitória SC'],
  pt2: ['Académica de Coimbra', 'Amarante FC', 'AVS Futebol SAD', 'SL Benfica B', 'CD Feirense', 'CD Tondela', 'FC Felgueiras', 'FC Penafiel', 'FC Porto B', 'FC Vizela', 'GD Chaves', 'Leixões SC', 'Lusitânia FC', 'Portimonense SC', 'SC Farense', 'SCU Torreense', 'Sporting CP B', 'UD Leiria'],
  nl: ['ADO Den Haag', 'Ajax', 'AZ Alkmaar', 'SC Cambuur', 'Excelsior Rotterdam', 'FC Groningen', 'FC Twente', 'FC Utrecht', 'Feyenoord', 'Fortuna Sittard', 'Go Ahead Eagles', 'NEC Nijmegen', 'PEC Zwolle', 'PSV Eindhoven', 'SC Heerenveen', 'SC Telstar', 'Sparta Rotterdam', 'Willem II'],
  nl2: ['Almere City FC', 'De Graafschap', 'FC Den Bosch', 'FC Dordrecht', 'FC Eindhoven', 'FC Emmen', 'FC Volendam', 'Helmond Sport', 'Heracles Almelo', 'Jong Ajax', 'Jong AZ', 'Jong FC Utrecht', 'Jong PSV', 'MVV Maastricht', 'NAC Breda', 'RKC Waalwijk', 'Roda JC', 'TOP Oss', 'Vitesse', 'VVV-Venlo'],
  be: ['Cercle Brugge', 'Sporting Charleroi', 'Club Brugge', 'KAA Gent', 'KSK Beveren', 'KV Kortrijk', 'KV Mechelen', 'KVC Westerlo', 'Lommel SK', 'OH Leuven', 'RAAL La Louvière', 'KRC Genk', 'Royal Antwerp FC', 'RSC Anderlecht', 'Sint-Truidense VV', 'Standard de Liège', 'SV Zulte Waregem', 'Union Saint-Gilloise'],
  be2: ['Club NXT', 'Excelsior Virton', 'FCV Dender EH', 'Francs Borains', 'Jong KAA Gent', 'Jong KRC Genk', 'K Beerschot VA', 'Patro Eisden', 'KAS Eupen', 'KSC Lokeren', 'Lierse SK', 'RFC Liège', 'RFC Seraing', 'RSCA Futures', 'Sporting Hasselt'],
  tr: ['Alanyaspor', 'Amedspor', 'Beşiktaş JK', 'Çaykur Rizespor', 'Çorum FK', 'Erzurumspor FK', 'Eyüpspor', 'Fenerbahçe SK', 'Galatasaray SK', 'Gaziantep FK', 'Gençlerbirliği', 'Göztepe', 'İstanbul Başakşehir FK', 'Kasımpaşa SK', 'Kocaelispor', 'Konyaspor', 'Samsunspor', 'Trabzonspor'],
  tr2: ['Ankara Keçiörengücü', 'Antalyaspor', 'Bandırmaspor', 'Batman Petrolspor', 'Bodrum FK', 'Boluspor', 'Bursaspor', 'Esenler Erokspor', 'Fatih Karagümrük', 'Iğdır FK', 'İstanbulspor', 'Kayserispor', 'Manisa FK', 'Mardin 1969 SK', 'Muğlaspor', 'Pendikspor', 'Sarıyer SK', 'Sivasspor', 'Ümraniyespor', 'Vanspor FK'],
  pl: ['GKS Katowice', 'Górnik Zabrze', 'Jagiellonia Białystok', 'Korona Kielce', 'Cracovia', 'Lech Poznań', 'Legia Warszawa', 'Motor Lublin', 'Piast Gliwice', 'Pogoń Szczecin', 'Radomiak Radom', 'Raków Częstochowa', 'Śląsk Wrocław', 'Widzew Łódź', 'Wieczysta Kraków', 'Wisła Kraków', 'Wisła Płock', 'Zagłębie Lubin'],
  pl2: ['Arka Gdynia', 'Chrobry Głogów', 'Lechia Gdańsk', 'ŁKS Łódź', 'Bruk-Bet Termalica Nieciecza', 'Miedź Legnica', 'Odra Opole', 'Podbeskidzie Bielsko-Biała', 'Pogoń Grodzisk Mazowiecki', 'Pogoń Siedlce', 'Polonia Bytom', 'Polonia Warszawa', 'Puszcza Niepołomice', 'Ruch Chorzów', 'Stal Mielec', 'Stal Rzeszów', 'Unia Skierniewice', 'Warta Poznań']
};const REAL_TOTAL = Object.values(REAL_CLUBS).reduce((sum, list) => sum + list.length, 0);

/* ---- data-clubs-fake.js ---- */
/* Noms fictifs des 379 clubs (même ordre que data-clubs-real.js). */const FAKE_CLUBS = {
  en: ['AFC Bournemouthe', 'Arsenall', 'Aston Viller', 'Brentfort', 'Brighton & Hove Albian', 'Chelsey', 'Coventray City', 'Crystal Palass', 'Everthon', 'Fulhame', 'Hulls City', 'Ipswitch Town', 'Leed United', 'Liverpool', 'Manchestar City', 'Manchestar United', 'Newcastel United', 'Nottinghame Forest', 'Sunderlan', 'Tottensham Hotspur'],
  en2: ['Birminghame City', 'Blackbourn Rovers', 'Bolten Wanderers', 'Bristoll City', 'Burnley FC', 'Cardif City', 'Charlton Athletik', 'Derbey County', 'Linkoln City', 'Middlesbro', 'Millwall FC', 'Norwitch City', 'Portsmouthe', 'Preston Northe End', 'Queens Park Rangors', 'Sheffild United', 'Southamptone', 'Stok City', 'Swanseay City', 'Watfort', 'West Bromwitch Albian', 'West Hame United', 'Wolverhamptone Wanderers', 'Wrexhame'],
  es: ['Athletik Club', 'Atlétiko de Madrid', 'CA Osasunna', 'Celta de Viguo', 'Deportiva Alaves', 'Deportivo de La Coruna', 'Elche FC', 'FC Barzelona', 'Getafe FC', 'Levante UTD', 'Malagga CF', 'Racing de Santandor', 'Rayo Vallekano', 'RCD Espanol', 'Real Betiss', 'Real Madriz', 'Real Sociedat', 'Sevillia FC', 'Valensia CF', 'Villareal CF'],
  es2: ['AD Ceutta FC', 'Albacete Balompie', 'Burgoss CF', 'Cadiz FC', 'CD Castellon', 'CD Eldensse', 'CD Leganes', 'CD Teneriffe', 'CE Sabadel', 'Celta de Viguo B', 'Cordoba CF', 'FC Andorrae', 'Gerona FC', 'Granadda CF', 'RCD Mallorka', 'Real Oviado', 'Real Sociedat B', 'Real Valladolit', 'SD Eibarre', 'Sporting de Gijon', 'UD Almeria', 'UD Las Palmaz'],
  it: ['AC Milane', 'AS Romma', 'Atalanta Bergam', 'Bolonia FC', 'Cagliarri', 'Como 1908', 'Fiorentinna', 'Frosinone Calcioo', 'Genova CFC', 'Inter Milane', 'Juventuss', 'Lazzio', 'AC Monzza', 'Parmma', 'Sassuollo', 'SSC Napolli', 'Torinno FC', 'Udinense', 'US Leccia', 'Venezzia FC'],
  it2: ['AC Cessena', 'Arezzo FC', 'Ascolli', 'Avellinno', 'Beneventto', 'Carraresse', 'Catanzarro', 'Empolli', 'Hellas Veronna', 'Juve Stabbia', 'Mantovva', 'Modenna', 'Padovva', 'Palermmo', 'Pissa', 'Sampdoria FC', 'Sudtiroll', 'US Cremonessa', 'Vicenzza', 'Virtus Entella FC'],
  de: ['1. FC Koln', 'Bayer 04 Leverkussen', 'FC Bayern Munchen', 'Borussia Dortmound', 'Borussia Monchengladbach', 'Eintracht Frankfort', 'FC Augsbourg', 'FC Schalke 05', '1. FC Union Berlyn', 'Hambourger SV', '1. FSV Mainzz 05', 'RB Leipzich', 'SC Freibourg', 'SC Paderborn 08', 'SV Elversberk', 'TSG Hoffenheim FC', 'VfB Stuttgard', 'SV Werder Bremmen'],
  de2: ['1. FC Kaiserslauten', '1. FC Nurnberg', 'Arminia Bielefeldt', 'Dynamo Dresde', 'Eintracht Braunschweig FC', 'Energie Cottbuss', '1. FC Heidenhaim', 'Holstein Kiehl', '1. FC Magdebourg', 'FC St. Pauly', 'Hannovver 96', 'Hertha BSK', 'Karlsruher SK', 'SpVgg Greuther Furth', 'SV Darmstad 98', 'VfL Bochumm', 'VfL Osnabruck', 'VfL Wolfsbourgh'],
  fr: ['AJ Auxerre FC', 'Angers SKO', 'AS Monako', 'FC Lorientt', 'Le Havre AK', 'Le Manss FC', 'Lille OSK', 'OGC Nissa', 'Olympique Lyonnais FC', 'Olympique de Marseillia', 'Pariss FC', 'Paris Saint-Germainn', 'RC Lenz', 'RC Strasbourgh Alsace', 'Stade Brestois 30', 'Stade Rennais SK', 'Toulousse FC', 'ESTAC Troyess'],
  fr2: ['AS Nancy Lorrain', 'AS Saint-Etienne FC', 'Clermont Foot 64', 'Dijonn FCO', 'EA Guingamp FC', 'FC Annecyy', 'FC Metzz', 'FC Nantess', 'FC Sochaux-Montbeliard', 'Grenoble Foot 39', 'Montpellier HSK', 'Pau FC Sud', 'Red Star SK', 'Rodez AFF', 'Stade Lavalloise', 'Stade de Reimss', 'US Boulogne FC', 'USL Dunkerque FC'],
  pt: ['Academico de Viseu FC', 'SL Benfika', 'Casa Pya AC', 'CD Nacionale', 'CD Santa Clarra', 'CF Estrela Amadorra', 'CS Maritimo FC', 'FC Alvercca', 'FC Aroukka', 'FC Famalicao', 'FC Portto', 'GD Estoril Praïa', 'Gil Vicentte FC', 'Moreirensse FC', 'Rio Avve FC', 'SC Bragga', 'Sportting CP', 'Vitoria SK'],
  pt2: ['Academika de Coimbra', 'Amarantte FC', 'AVS Futebol SUD', 'SL Benfika B', 'CD Feirensse', 'CD Tondella', 'FC Felgueirass', 'FC Penafiel FC', 'FC Portto B', 'FC Vizzela', 'GD Chavess', 'Leixoes SK', 'Lusitania FC', 'Portimonensse SC', 'SC Farenze', 'SCU Torrenze', 'Sportting CP B', 'UD Leirria'],
  nl: ['ADO Den Haage', 'Ajaxx', 'AZ Alkmarr', 'SC Cambuur FC', 'Excelsior Rotterdamm', 'FC Groninghen', 'FC Twentte', 'FC Utrechtt', 'Feyenord', 'Fortuna Sittard FC', 'Go Ahead Eagels', 'NEC Nijmegan', 'PEC Zwollé', 'PSV Eindhovenn', 'SC Heerenveenn', 'SC Telstarr', 'Sparta Rotterdamm', 'Willem III'],
  nl2: ['Almere Citty FC', 'De Graafschapp', 'FC Den Bosche', 'FC Dordrechtt', 'FC Eindhovenn', 'FC Emmenn', 'FC Volendamm', 'Helmond Sportt', 'Herakles Almelo', 'Jong Ajaxx', 'Jong AZ FC', 'Jong FC Utrechtt', 'Jong PSV FC', 'MVV Maastrich', 'NAC Bredda', 'RKC Waalwyk', 'Roda JCC', 'TOP Osse', 'Vitessee', 'VVV-Venlo FC'],
  be: ['Cercle Brugge FC', 'Sporting Charleroy', 'Club Bruges', 'KAA Gendt', 'KSK Beverenn', 'KV Kortryck', 'KV Mechelen FC', 'KVC Westerloo', 'Lommel SK FC', 'OH Louvain', 'RAAL La Louviere', 'KRC Genck', 'Royal Anvers FC', 'RSC Anderleckt', 'Sint-Truidense VVV', 'Standard de Liege', 'SV Zulte Wareghem', 'Union Saint-Gilloize'],
  be2: ['Club NXT FC', 'Excelsior Virtonn', 'FCV Denderr EH', 'Francs Borainss', 'Jong KAA Gendt', 'Jong KRC Genck', 'K Beerschott VA', 'Patro Eissden', 'KAS Euppen', 'KSC Lokerrren', 'Lierse SK FC', 'RFC Liege', 'RFC Seraingg', 'RSCA Futurres', 'Sporting Hasseltt'],
  tr: ['Alanyasspor', 'Amedsporr', 'Besiktass JK', 'Caykur Rizesporr', 'Corum FK', 'Erzurumsporr FK', 'Eyupsporr', 'Fenerbahce SKK', 'Galatasaray SKK', 'Gaziantepp FK', 'Genclerbirligi FC', 'Goztepe FC', 'Istanbul Basaksehir FK', 'Kasimpassa SK', 'Kocaelisspor', 'Konyasspor', 'Samsunsporr', 'Trabzonsporr'],
  tr2: ['Ankara Keciorengucu', 'Antalyasspor', 'Bandirmasspor', 'Batman Petrollspor', 'Bodrum FKK', 'Bolusporr', 'Bursasspor', 'Esenler Eroksport', 'Fatih Karagumruk', 'Igdir FKK', 'Istanbulsporr', 'Kayserisspor', 'Manisa FKK', 'Mardin 1968 SK', 'Muglasspor', 'Pendiksporr', 'Sariyer SKK', 'Sivassporr', 'Umraniyesspor', 'Vanspor FKK'],
  pl: ['GKS Katowitze', 'Gornik Zabrze FC', 'Jagiellonia Bialystok', 'Koronna Kielce', 'Cracovvia', 'Lech Poznan FC', 'Legia Warszawwa', 'Motor Lublinn', 'Piast Gliwice FC', 'Pogon Szczecin', 'Radomiak Radomm', 'Rakow Czestochowa', 'Slask Wroclaw', 'Widzew Lodz', 'Wieczysta Krakow FC', 'Wisla Krakow', 'Wisla Plock', 'Zaglebie Lubinn'],
  pl2: ['Arka Gdynnia', 'Chrobry Glogow', 'Lechia Gdansk', 'LKS Lodz', 'Bruk-Bet Termalika Nieciecza', 'Miedz Legnica', 'Odra Opolle', 'Podbeskidzie Bielsko-Biala', 'Pogon Grodzisk Mazowiecki', 'Pogon Siedlce', 'Polonia Bytomm', 'Polonia Warszawwa', 'Puszcza Niepolomice', 'Ruch Chorzow', 'Stal Mielecc', 'Stal Rzeszow', 'Unia Skierniewitze', 'Warta Poznan FC']
};

/* ---- data-leagues.js ---- */
/* ============================================================
   Euro Foot Manager — championnats européens (v2)
   Nombre de clubs = format officiel de chaque championnat.
   Les clubs « core » sont nommés ; les autres sont générés à
   partir de villes réelles pour compléter l'effectif du championnat.
   ============================================================ */
const CODES = { fr: 'FR', en: 'GB', es: 'ES', it: 'IT', de: 'DE', tr: 'TR', pt: 'PT', nl: 'NL', be: 'BE', sct: 'GB', ch: 'CH', gr: 'GR', pl: 'PL' };

function club(id, country, name, city, stadium, capacity, budget, strength) {
  return { id, country, name, city, stadium, capacity, budgetM: budget, strength };
}

const SUFFIX = ['FC', 'United', 'Sporting', 'Athletic', 'City', 'Rovers', 'SC', 'Town'];

const RAW = [
  {
    id: 'fr', country: 'France', name: 'Ligue 1', size: 18,
    d2: { name: 'Ligue 2', size: 18 },
    core: [
      ['Olympique de Valmy', 'Lyon', 'Stade de Valmy', 48000, 15, 78],
      ['AS Fontvieille', 'Monaco', 'Stade Fontvieille', 18500, 22, 82],
      ['Provence Sporting', 'Marseille', 'Stade Provence', 60000, 18, 80],
      ['Nord Métropole', 'Lille', 'Stade Nord', 50000, 12, 76],
      ['Côte d’Azur FC', 'Nice', 'Allianz Azur', 36000, 11, 74],
      ['FC Estuaire', 'Nantes', 'Stade Estuaire', 37000, 9, 70],
      ['Bordeaux Atlantique', 'Bordeaux', 'Matmut Atlantique', 42000, 10, 72],
      ['Racing Sevran', 'Sevran', 'Parc Sevran', 32000, 9, 71]
    ],
    cities: ['Rennes', 'Reims', 'Toulouse', 'Montpellier', 'Strasbourg', 'Lens', 'Brest', 'Auxerre', 'Le Havre', 'Angers', 'Metz', 'Lorient']
  },
  {
    id: 'en', country: 'Angleterre', name: 'Premier League', size: 20,
    d2: { name: 'Championship', size: 24 },
    core: [
      ['London City', 'Londres', 'City Ground', 60000, 40, 88],
      ['Mersey Rovers', 'Liverpool', 'Mersey Park', 54000, 34, 85],
      ['Manchester Union', 'Manchester', 'Union Stadium', 62000, 42, 89],
      ['Thames Athletic', 'Londres', 'Thames Arena', 48000, 26, 81],
      ['Tyneside United', 'Newcastle', 'Tyneside Park', 52000, 24, 80],
      ['Midlands Rovers', 'Birmingham', 'Midlands Ground', 42000, 18, 76]
    ],
    cities: ['Leeds', 'Brighton', 'Bristol', 'Sheffield', 'Nottingham', 'Norwich', 'Southampton', 'Leicester', 'Wolverhampton', 'Everton', 'Fulham', 'Brentford', 'Crystal Palace', 'Bournemouth']
  },
  {
    id: 'es', country: 'Espagne', name: 'LaLiga', size: 20,
    d2: { name: 'Segunda División', size: 22 },
    core: [
      ['Real Alcázar', 'Séville', 'Estadio Alcázar', 57000, 30, 86],
      ['Catalunya FC', 'Barcelone', 'Camp Catalunya', 81000, 38, 88],
      ['Madrid Unión', 'Madrid', 'Estadio Unión', 76000, 40, 89],
      ['Valencia CF', 'Valence', 'Mestalla Nueva', 49000, 18, 78],
      ['Bilbao Athletic', 'Bilbao', 'San Mamés Nueva', 53000, 16, 77]
    ],
    cities: ['Málaga', 'Vigo', 'Saragosse', 'Valladolid', 'Las Palmas', 'Murcie', 'Oviedo', 'Grenade', 'Elche', 'Getafe', 'Osasuna', 'Rayo', 'Alavés', 'Mallorca', 'Cadix']
  },
  {
    id: 'it', country: 'Italie', name: 'Serie A', size: 20,
    d2: { name: 'Serie B', size: 20 },
    core: [
      ['Lombardia FC', 'Milan', 'San Siro Lombardia', 75000, 34, 87],
      ['Piemonte Calcio', 'Turin', 'Stadio Piemonte', 41000, 26, 82],
      ['Roma Capitale', 'Rome', 'Stadio Olimpico', 70000, 28, 84],
      ['Napoli Partenopei', 'Naples', 'San Paolo', 60000, 22, 81],
      ['Toscana FC', 'Florence', 'Artemio Franchi', 43000, 14, 74]
    ],
    cities: ['Venise', 'Gênes', 'Bologne', 'Palerme', 'Bari', 'Cagliari', 'Vérone', 'Bergame', 'Udine', 'Lecce', 'Parme', 'Côme', 'Monza', 'Salerne', 'Turin']
  },
  {
    id: 'de', country: 'Allemagne', name: 'Bundesliga', size: 18,
    d2: { name: '2. Bundesliga', size: 18 },
    core: [
      ['Bayern Süd', 'Munich', 'Süd Arena', 75000, 45, 90],
      ['Ruhr Verein', 'Dortmund', 'Ruhrstadion', 81000, 30, 85],
      ['Rheinstadt FC', 'Cologne', 'Rheinstadion', 50000, 24, 82],
      ['Sachsen United', 'Leipzig', 'Sachsen Arena', 47000, 22, 80],
      ['Schwaben FC', 'Stuttgart', 'Schwaben Arena', 60000, 20, 78]
    ],
    cities: ['Hambourg', 'Francfort', 'Berlin', 'Brême', 'Hanovre', 'Fribourg', 'Mayence', 'Augsbourg', 'Wolfsburg', 'Mönchengladbach', 'Hoffenheim', 'St-Pauli', 'Heidenheim']
  },
  {
    id: 'tr', country: 'Turquie', name: 'Süper Lig', size: 18,
    d2: { name: 'TFF 1. Lig', size: 20 },
    core: [
      ['Istanbul Boğaz', 'Istanbul', 'Boğaz Arena', 52000, 20, 79],
      ['Galata SK', 'Istanbul', 'Galata Park', 52000, 18, 78],
      ['Fener Sahil', 'Istanbul', 'Sahil Stadı', 50000, 17, 77],
      ['Ankara Başkent', 'Ankara', 'Başkent Arena', 45000, 12, 73],
      ['İzmir Ege', 'Izmir', 'Ege Stadı', 42000, 10, 71]
    ],
    cities: ['Bursa', 'Trabzon', 'Antalya', 'Adana', 'Konya', 'Gaziantep', 'Kayseri', 'Samsun', 'Rizespor', 'Alanya', 'Kasımpaşa', 'Karagümrük', 'Sivasspor']
  },
  {
    id: 'pt', country: 'Portugal', name: 'Primeira Liga', size: 18,
    d2: { name: 'Segunda Liga', size: 18 },
    core: [
      ['Lisboa Águias', 'Lisbonne', 'Estádio Águias', 65000, 22, 82],
      ['Porto Douro', 'Porto', 'Estádio Douro', 50000, 20, 81],
      ['Braga Minho', 'Braga', 'Minho Arena', 30000, 12, 75],
      ['Sporting Tejo', 'Lisbonne', 'Tejo Stadium', 50000, 18, 79]
    ],
    cities: ['Guimarães', 'Coimbra', 'Faro', 'Aveiro', 'Setúbal', 'Leiria', 'Funchal', 'Ponta Delgada', 'Viseu', 'Chaves', 'Estoril', 'Rio Ave', 'Arouca', 'Moreirense']
  },
  {
    id: 'nl', country: 'Pays-Bas', name: 'Eredivisie', size: 18,
    d2: { name: 'Eerste Divisie', size: 20 },
    core: [
      ['Amstel Rovers', 'Amsterdam', 'Amstel Arena', 55000, 20, 80],
      ['Rotterdam Haven', 'Rotterdam', 'Haven Stadion', 51000, 18, 78],
      ['Eindhoven Licht', 'Eindhoven', 'Licht Arena', 35000, 15, 76]
    ],
    cities: ['Utrecht', 'Alkmaar', 'Twente', 'Heerenveen', 'Groningue', 'Nimègue', 'Arnhem', 'Breda', 'Sittard', 'Zwolle', 'Almelo', 'Leeuwarden', 'Kerkrade', 'Volendam', 'Waalwijk']
  },
  {
    id: 'be', country: 'Belgique', name: 'Pro League', size: 18,
    d2: { name: 'Challenger Pro League', size: 15 },
    core: [
      ['Royal Meuse', 'Liège', 'Stade de la Meuse', 27000, 9, 74],
      ['Bruxelles Union', 'Bruxelles', 'Union Park', 28000, 12, 76],
      ['Flandre FC', 'Bruges', 'Flandre Arena', 29000, 13, 76]
    ],
    cities: ['Anvers', 'Gand', 'Charleroi', 'Genk', 'Malines', 'Louvain', 'Courtrai', 'Saint-Trond', 'Westerlo', 'Eupen', 'Ostende', 'Beveren', 'Dender']
  },
  {
    id: 'sct', country: 'Écosse', name: 'Scottish Premiership', size: 12,
    core: [
      ['Glasgow Celtic', 'Glasgow', 'Celtic Park', 60000, 12, 77],
      ['Glasgow Rangers', 'Glasgow', 'Ibrox', 50000, 11, 76],
      ['Edinburgh Hearts', 'Édimbourg', 'Tynecastle', 20000, 5, 68]
    ],
    cities: ['Aberdeen', 'Dundee', 'Motherwell', 'Kilmarnock', 'Perth', 'Livingston', 'Paisley', 'Falkirk']
  },
  {
    id: 'ch', country: 'Suisse', name: 'Super League', size: 12,
    core: [
      ['Bâle Rheinstadt', 'Bâle', 'St. Jakob', 38000, 12, 75],
      ['Zurich FC', 'Zurich', 'Letzigrund', 26000, 10, 74],
      ['Genève Servette', 'Genève', 'Stade de Genève', 30000, 9, 72]
    ],
    cities: ['Berne', 'Lucerne', 'Saint-Gall', 'Lugano', 'Sion', 'Lausanne', 'Yverdon', 'Winterthour', 'Zurich']
  },
  {
    id: 'gr', country: 'Grèce', name: 'Super League', size: 14,
    core: [
      ['Athènes Olympique', 'Athènes', 'Olympic Arena', 45000, 10, 74],
      ['Le Pirée FC', 'Le Pirée', 'Karaiskakis', 32000, 9, 73],
      ['Thessalonique FC', 'Thessalonique', 'Toumba', 28000, 7, 70]
    ],
    cities: ['Patras', 'Héraklion', 'Larissa', 'Volos', 'Ioannina', 'Kalamata', 'Rhodes', 'Serres', 'Trieste', 'Kifisia', 'Panetolikos']
  },
  {
    id: 'pl', country: 'Pologne', name: 'Ekstraklasa', size: 18,
    d2: { name: 'I Liga', size: 18 },
    core: [
      ['Varsovie Legia', 'Varsovie', 'Stadion Legii', 31000, 8, 71],
      ['Cracovie Wisla', 'Cracovie', 'Stadion Wisly', 33000, 7, 70],
      ['Poznan Lech', 'Poznań', 'Stadion Miejski', 42000, 7, 70]
    ],
    cities: ['Gdańsk', 'Wrocław', 'Katowice', 'Łódź', 'Lublin', 'Szczecin', 'Białystok', 'Zabrze', 'Chorzów', 'Radom', 'Kielce', 'Częstochowa', 'Płock', 'Gliwice']
  }
];

const LEAGUE_ORDERS = {
  en: ['Liverpool', 'Arsenal', 'Manchester City', 'Chelsea', 'Manchester United', 'Tottenham Hotspur', 'Newcastle United', 'Aston Villa', 'Brighton & Hove Albion', 'Crystal Palace', 'Nottingham Forest', 'Everton', 'Fulham', 'Brentford', 'AFC Bournemouth', 'Leeds United', 'Sunderland', 'Ipswich Town', 'Hull City', 'Coventry City'],
  en2: ['West Ham United', 'Wolverhampton Wanderers', 'Southampton', 'Norwich City', 'Middlesbrough', 'West Bromwich Albion', 'Sheffield United', 'Burnley', 'Watford', 'Stoke City', 'Swansea City', 'Queens Park Rangers', 'Bristol City', 'Preston North End', 'Millwall', 'Derby County', 'Portsmouth', 'Cardiff City', 'Charlton Athletic', 'Blackburn Rovers', 'Bolton Wanderers', 'Birmingham City', 'Lincoln City', 'Wrexham'],
  es: ['Real Madrid', 'FC Barcelona', 'Atlético de Madrid', 'Athletic Club', 'Villarreal CF', 'Real Betis', 'Real Sociedad', 'Sevilla FC', 'Valencia CF', 'Celta de Vigo', 'CA Osasuna', 'Rayo Vallecano', 'Getafe CF', 'RCD Espanyol', 'Deportivo Alavés', 'Elche CF', 'Levante UD', 'Málaga CF', 'Racing de Santander', 'Deportivo de La Coruña'],
  es2: ['Real Valladolid', 'UD Las Palmas', 'RCD Mallorca', 'Granada CF', 'Cádiz CF', 'Real Oviedo', 'Sporting de Gijón', 'UD Almería', 'CD Leganés', 'SD Eibar', 'Girona FC', 'Real Sociedad B', 'Celta de Vigo B', 'Albacete Balompié', 'Burgos CF', 'Córdoba CF', 'FC Andorra', 'CD Tenerife', 'CD Castellón', 'CD Eldense', 'AD Ceuta FC', 'CE Sabadell'],
  it: ['Inter Milan', 'SSC Napoli', 'Juventus', 'AC Milan', 'Atalanta', 'AS Roma', 'Lazio', 'Fiorentina', 'Bologna FC', 'Torino FC', 'Udinese', 'Genoa CFC', 'Como 1907', 'Parma', 'Cagliari', 'US Lecce', 'Sassuolo', 'AC Monza', 'Venezia FC', 'Frosinone Calcio'],
  it2: ['Sampdoria', 'Palermo', 'Empoli', 'Hellas Verona', 'US Cremonese', 'Pisa', 'Catanzaro', 'Modena', 'Padova', 'Avellino', 'Benevento', 'Ascoli', 'Carrarese', 'Juve Stabia', 'Mantova', 'Südtirol', 'Vicenza', 'Virtus Entella', 'AC Cesena', 'Arezzo'],
  de: ['FC Bayern München', 'Bayer 04 Leverkusen', 'Borussia Dortmund', 'RB Leipzig', 'VfB Stuttgart', 'Eintracht Frankfurt', 'SC Freiburg', 'TSG Hoffenheim', '1. FSV Mainz 05', 'SV Werder Bremen', '1. FC Union Berlin', 'Borussia Mönchengladbach', 'FC Augsburg', '1. FC Köln', 'Hamburger SV', 'FC Schalke 04', 'SC Paderborn 07', 'SV Elversberg'],
  de2: ['VfL Wolfsburg', 'VfL Bochum', 'Hertha BSC', '1. FC Heidenheim', 'FC St. Pauli', 'Hannover 96', '1. FC Nürnberg', '1. FC Kaiserslautern', 'Karlsruher SC', 'SpVgg Greuther Fürth', 'SV Darmstadt 98', 'Holstein Kiel', '1. FC Magdeburg', 'Arminia Bielefeld', 'Dynamo Dresden', 'Eintracht Braunschweig', 'Energie Cottbus', 'VfL Osnabrück'],
  fr: ['Paris Saint-Germain', 'Olympique de Marseille', 'AS Monaco', 'Lille OSC', 'Olympique Lyonnais', 'OGC Nice', 'RC Lens', 'Stade Rennais FC', 'RC Strasbourg Alsace', 'Stade Brestois 29', 'Toulouse FC', 'AJ Auxerre', 'Angers SCO', 'FC Lorient', 'Le Havre AC', 'Paris FC', 'ESTAC Troyes', 'Le Mans FC'],
  fr2: ['FC Nantes', 'Montpellier HSC', 'Stade de Reims', 'AS Saint-Étienne', 'FC Metz', 'FC Sochaux-Montbéliard', 'Grenoble Foot 38', 'USL Dunkerque', 'Red Star FC', 'Rodez AF', 'Stade Lavallois', 'Pau FC', 'Clermont Foot 63', 'Dijon FCO', 'EA Guingamp', 'FC Annecy', 'AS Nancy Lorraine', 'US Boulogne'],
  pt: ['SL Benfica', 'FC Porto', 'Sporting CP', 'SC Braga', 'Vitória SC', 'FC Famalicão', 'FC Arouca', 'GD Estoril Praia', 'Gil Vicente FC', 'Moreirense FC', 'Rio Ave FC', 'CD Santa Clara', 'CS Marítimo', 'CD Nacional', 'Casa Pia AC', 'CF Estrela Amadora', 'FC Alverca', 'Académico de Viseu'],
  pt2: ['SC Farense', 'Portimonense SC', 'GD Chaves', 'FC Vizela', 'UD Leiria', 'CD Tondela', 'FC Penafiel', 'Leixões SC', 'Académica de Coimbra', 'SCU Torreense', 'FC Felgueiras', 'AVS Futebol SAD', 'Amarante FC', 'CD Feirense', 'SL Benfica B', 'FC Porto B', 'Sporting CP B', 'Lusitânia FC'],
  nl: ['PSV Eindhoven', 'Ajax', 'Feyenoord', 'AZ Alkmaar', 'FC Twente', 'FC Utrecht', 'SC Heerenveen', 'NEC Nijmegen', 'Go Ahead Eagles', 'Sparta Rotterdam', 'FC Groningen', 'Fortuna Sittard', 'PEC Zwolle', 'Willem II', 'Excelsior Rotterdam', 'SC Cambuur', 'ADO Den Haag', 'SC Telstar'],
  nl2: ['Heracles Almelo', 'NAC Breda', 'RKC Waalwijk', 'Vitesse', 'FC Volendam', 'FC Emmen', 'Roda JC', 'MVV Maastricht', 'De Graafschap', 'VVV-Venlo', 'TOP Oss', 'Helmond Sport', 'FC Eindhoven', 'FC Den Bosch', 'FC Dordrecht', 'Almere City FC', 'Jong PSV', 'Jong Ajax', 'Jong AZ', 'Jong FC Utrecht'],
  be: ['Club Brugge', 'Union Saint-Gilloise', 'RSC Anderlecht', 'KRC Genk', 'Royal Antwerp FC', 'KAA Gent', 'Standard de Liège', 'KV Mechelen', 'KVC Westerlo', 'Sporting Charleroi', 'Cercle Brugge', 'Sint-Truidense VV', 'OH Leuven', 'KV Kortrijk', 'SV Zulte Waregem', 'KSK Beveren', 'Lommel SK', 'RAAL La Louvière'],
  be2: ['KAS Eupen', 'K Beerschot VA', 'RFC Seraing', 'Lierse SK', 'Patro Eisden', 'RFC Liège', 'KSC Lokeren', 'RSCA Futures', 'Club NXT', 'Jong KRC Genk', 'Jong KAA Gent', 'FCV Dender EH', 'Francs Borains', 'Excelsior Virton', 'Sporting Hasselt'],
  tr: ['Galatasaray SK', 'Fenerbahçe SK', 'Beşiktaş JK', 'Trabzonspor', 'İstanbul Başakşehir FK', 'Samsunspor', 'Konyaspor', 'Kasımpaşa SK', 'Alanyaspor', 'Çaykur Rizespor', 'Göztepe', 'Gaziantep FK', 'Kocaelispor', 'Eyüpspor', 'Gençlerbirliği', 'Erzurumspor FK', 'Çorum FK', 'Amedspor'],
  tr2: ['Antalyaspor', 'Kayserispor', 'Sivasspor', 'Bursaspor', 'Fatih Karagümrük', 'İstanbulspor', 'Pendikspor', 'Boluspor', 'Manisa FK', 'Ümraniyespor', 'Ankara Keçiörengücü', 'Bandırmaspor', 'Bodrum FK', 'Esenler Erokspor', 'Iğdır FK', 'Mardin 1969 SK', 'Muğlaspor', 'Sarıyer SK', 'Vanspor FK', 'Batman Petrolspor'],
  pl: ['Lech Poznań', 'Legia Warszawa', 'Raków Częstochowa', 'Jagiellonia Białystok', 'Pogoń Szczecin', 'Śląsk Wrocław', 'Cracovia', 'Wisła Kraków', 'Górnik Zabrze', 'Piast Gliwice', 'Widzew Łódź', 'Motor Lublin', 'Radomiak Radom', 'Korona Kielce', 'Zagłębie Lubin', 'GKS Katowice', 'Wisła Płock', 'Wieczysta Kraków'],
  pl2: ['Stal Mielec', 'Puszcza Niepołomice', 'Ruch Chorzów', 'Polonia Warszawa', 'Arka Gdynia', 'Lechia Gdańsk', 'ŁKS Łódź', 'Miedź Legnica', 'Odra Opole', 'Stal Rzeszów', 'Warta Poznań', 'Chrobry Głogów', 'Podbeskidzie Bielsko-Biała', 'Bruk-Bet Termalica Nieciecza', 'Polonia Bytom', 'Pogoń Grodzisk Mazowiecki', 'Pogoń Siedlce', 'Unia Skierniewice']
};

function makeClubs(raw, leagueId, size, core, baseStrength) {
  const real = REAL_CLUBS[leagueId];
  if (Array.isArray(real) && real.length) {
    const fake = FAKE_CLUBS[leagueId] || [];
    return real.map((name, index) => {
      const displayName = fake[index] || name;
      const city = raw.cities[index % raw.cities.length];
      const order = LEAGUE_ORDERS[leagueId] || [];
      const rank = order.indexOf(name) >= 0 ? order.indexOf(name) : order.length + index;
      const isSecond = /2$/.test(leagueId);
      const top = isSecond ? 70 : 88;
      const bottom = isSecond ? 50 : 58;
      const span = Math.max(1, real.length - 1);
      const strength = Math.max(bottom, Math.min(top, Math.round(top - (top - bottom) * Math.min(1, rank / span))));
      const realStadium = stadiumFor(name);
      return club(
        leagueId + (index + 1),
        raw.country,
        displayName,
        city,
        realStadium ? realStadium[0] : `${city} Arena`,
        realStadium ? realStadium[1] : 15000 + (index % 6) * 6000,
        Math.max(2, Math.round(Math.pow(Math.max(0, strength - 45), 2) / 35) + (index % 4)),
        strength
      );
    });
  }

  const clubs = [];
  raw.core && core.forEach((row, index) => {
    const [name, city, stadium, capacity, budget, strength] = row;
    clubs.push(club(leagueId + (index + 1), raw.country, name, city, stadium, capacity, budget, strength));
  });

  let cityIndex = 0;
  while (clubs.length < size) {
    const city = raw.cities[cityIndex % raw.cities.length];
    const suffix = SUFFIX[Math.floor(cityIndex / raw.cities.length) % SUFFIX.length];
    cityIndex += 1;
    const n = clubs.length;
    const strength = Math.min(84, baseStrength + (n % 7) * 3);
    const capacity = 12000 + (n % 6) * 5000;
    const budget = Math.max(1, Math.round(baseStrength / 12) + (n % 6));
    clubs.push(club(
      leagueId + (n + 1),
      raw.country,
      `${city} ${suffix}`,
      city,
      `${city} Arena`,
      capacity,
      budget,
      strength
    ));
  }

  return clubs;
}

function buildLeague(raw, div) {
  const isSecond = div === 2;
  const id = isSecond ? raw.id + '2' : raw.id;
  const name = isSecond ? raw.d2.name : raw.name;
  const size = isSecond ? raw.d2.size : raw.size;
  const core = isSecond ? [] : raw.core;
  const baseStrength = isSecond ? 48 : 60;

  return {
    id,
    country: raw.country,
    name,
    code: CODES[raw.id],
    division: div,
    size,
    clubs: makeClubs(raw, id, size, core, baseStrength)
  };
}

const ORDER = ['en', 'es', 'it', 'de', 'fr', 'pt', 'nl', 'be', 'tr', 'pl'];const LEAGUES = ORDER
  .flatMap(id => {
    const raw = RAW.find(league => league.id === id);
    return raw ? [buildLeague(raw, 1), buildLeague(raw, 2)] : [];
  });const LEAGUE_BY_ID = Object.fromEntries(LEAGUES.map(l => [l.id, l]));const TOTAL_CLUBS = LEAGUES.reduce((sum, l) => sum + l.clubs.length, 0);function leagueClubs(leagueId) {
  return (LEAGUE_BY_ID[leagueId] || LEAGUES[0]).clubs;
}function clubById(leagueId, clubId) {
  return leagueClubs(leagueId).find(c => c.id === clubId) || null;
}

  window.EFM = window.EFM || {};
  window.EFM.real = {
    LEAGUES, LEAGUE_BY_ID, TOTAL_CLUBS, leagueClubs, clubById,
    REAL_CLUBS, REAL_TOTAL, FAKE_CLUBS, STADIUMS, stadiumFor
  };
})();
