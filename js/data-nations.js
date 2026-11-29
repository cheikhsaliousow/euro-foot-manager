/* ============================================================
   Euro Foot Manager — sélections nationales (48 nations)
   UEFA (24) pour l'Euro · 24 nations des autres confédérations
   pour la Coupe du monde 2026 (48 équipes).
   ============================================================ */
(function () {
  'use strict';

  const LIST = [
    /* ── UEFA ─────────────────────────────────────────────── */
    { code: 'FR', name: 'France', strength: 88, conf: 'UEFA' },
    { code: 'ES', name: 'Espagne', strength: 88, conf: 'UEFA' },
    { code: 'ENG', name: 'Angleterre', strength: 87, conf: 'UEFA' },
    { code: 'DE', name: 'Allemagne', strength: 86, conf: 'UEFA' },
    { code: 'IT', name: 'Italie', strength: 85, conf: 'UEFA' },
    { code: 'PT', name: 'Portugal', strength: 85, conf: 'UEFA' },
    { code: 'NL', name: 'Pays-Bas', strength: 84, conf: 'UEFA' },
    { code: 'BE', name: 'Belgique', strength: 83, conf: 'UEFA' },
    { code: 'HR', name: 'Croatie', strength: 82, conf: 'UEFA' },
    { code: 'DK', name: 'Danemark', strength: 80, conf: 'UEFA' },
    { code: 'CH', name: 'Suisse', strength: 80, conf: 'UEFA' },
    { code: 'AT', name: 'Autriche', strength: 79, conf: 'UEFA' },
    { code: 'PL', name: 'Pologne', strength: 78, conf: 'UEFA' },
    { code: 'RS', name: 'Serbie', strength: 78, conf: 'UEFA' },
    { code: 'TR', name: 'Turquie', strength: 78, conf: 'UEFA' },
    { code: 'UA', name: 'Ukraine', strength: 77, conf: 'UEFA' },
    { code: 'CZ', name: 'Tchéquie', strength: 77, conf: 'UEFA' },
    { code: 'SE', name: 'Suède', strength: 77, conf: 'UEFA' },
    { code: 'GR', name: 'Grèce', strength: 76, conf: 'UEFA' },
    { code: 'NO', name: 'Norvège', strength: 76, conf: 'UEFA' },
    { code: 'SCO', name: 'Écosse', strength: 74, conf: 'UEFA' },
    { code: 'HU', name: 'Hongrie', strength: 74, conf: 'UEFA' },
    { code: 'RO', name: 'Roumanie', strength: 74, conf: 'UEFA' },
    { code: 'IE', name: 'Irlande', strength: 72, conf: 'UEFA' },

    /* ── CONMEBOL ─────────────────────────────────────────── */
    { code: 'BR', name: 'Brésil', strength: 90, conf: 'CONMEBOL' },
    { code: 'AR', name: 'Argentine', strength: 90, conf: 'CONMEBOL' },
    { code: 'UY', name: 'Uruguay', strength: 83, conf: 'CONMEBOL' },
    { code: 'CO', name: 'Colombie', strength: 83, conf: 'CONMEBOL' },
    { code: 'EC', name: 'Équateur', strength: 81, conf: 'CONMEBOL' },
    { code: 'PY', name: 'Paraguay', strength: 80, conf: 'CONMEBOL' },

    /* ── CONCACAF ─────────────────────────────────────────── */
    { code: 'US', name: 'États-Unis', strength: 82, conf: 'CONCACAF' },
    { code: 'MX', name: 'Mexique', strength: 82, conf: 'CONCACAF' },
    { code: 'CA', name: 'Canada', strength: 80, conf: 'CONCACAF' },
    { code: 'CR', name: 'Costa Rica', strength: 77, conf: 'CONCACAF' },
    { code: 'PA', name: 'Panama', strength: 76, conf: 'CONCACAF' },

    /* ── CAF ──────────────────────────────────────────────── */
    { code: 'MA', name: 'Maroc', strength: 85, conf: 'CAF' },
    { code: 'SN', name: 'Sénégal', strength: 84, conf: 'CAF' },
    { code: 'NG', name: 'Nigeria', strength: 83, conf: 'CAF' },
    { code: 'EG', name: 'Égypte', strength: 81, conf: 'CAF' },
    { code: 'DZ', name: 'Algérie', strength: 81, conf: 'CAF' },
    { code: 'TN', name: 'Tunisie', strength: 79, conf: 'CAF' },

    /* ── AFC ──────────────────────────────────────────────── */
    { code: 'JP', name: 'Japon', strength: 82, conf: 'AFC' },
    { code: 'KR', name: 'Corée du Sud', strength: 81, conf: 'AFC' },
    { code: 'IR', name: 'Iran', strength: 80, conf: 'AFC' },
    { code: 'AU', name: 'Australie', strength: 79, conf: 'AFC' },
    { code: 'SA', name: 'Arabie saoudite', strength: 78, conf: 'AFC' },
    { code: 'QA', name: 'Qatar', strength: 76, conf: 'AFC' },

    /* ── OFC ──────────────────────────────────────────────── */
    { code: 'NZ', name: 'Nouvelle-Zélande', strength: 75, conf: 'OFC' }
  ];

  const EXTRA = {
    HR: { first: ['Luka', 'Ivan', 'Marko', 'Ante', 'Josip', 'Mateo', 'Filip', 'Nikola'], last: ['Horvat', 'Kovačić', 'Babić', 'Marić', 'Jurić', 'Novak', 'Vuković', 'Perić'] },
    CH: { first: ['Luca', 'Noah', 'Leon', 'Elias', 'Julian', 'Nico', 'Fabian', 'Marco'], last: ['Müller', 'Meier', 'Schmid', 'Keller', 'Weber', 'Frei', 'Brunner', 'Baumann'] },
    AT: { first: ['Lukas', 'David', 'Florian', 'Jakob', 'Elias', 'Tobias', 'Michael', 'Stefan'], last: ['Gruber', 'Huber', 'Bauer', 'Wagner', 'Pichler', 'Steiner', 'Moser', 'Mayer'] },
    SCO: { first: ['Callum', 'Fraser', 'Angus', 'Hamish', 'Euan', 'Lewis', 'Scott', 'Duncan'], last: ['MacLeod', 'Campbell', 'Fraser', 'Stewart', 'Murray', 'Robertson', 'Grant', 'Douglas'] },
    UA: { first: ['Andriy', 'Taras', 'Oleksandr', 'Mykola', 'Serhiy', 'Dmytro', 'Bohdan', 'Vitalii'], last: ['Shevchenko', 'Kovalenko', 'Bondarenko', 'Tkachenko', 'Kravchenko', 'Oliynyk', 'Marchenko', 'Lysenko'] },
    CZ: { first: ['Jakub', 'Tomáš', 'Petr', 'Martin', 'Ondřej', 'Lukáš', 'David', 'Vojtěch'], last: ['Novák', 'Svoboda', 'Dvořák', 'Černý', 'Procházka', 'Kučera', 'Veselý', 'Horák'] },
    NO: { first: ['Magnus', 'Emil', 'Jonas', 'Sander', 'Kristian', 'Henrik', 'Mathias', 'Even'], last: ['Hansen', 'Johansen', 'Olsen', 'Larsen', 'Andersen', 'Nilsen', 'Berg', 'Haugen'] },
    HU: { first: ['Bence', 'Máté', 'Dávid', 'Zoltán', 'Gábor', 'Attila', 'Péter', 'Tamás'], last: ['Nagy', 'Kovács', 'Tóth', 'Szabó', 'Horváth', 'Varga', 'Kiss', 'Molnár'] },
    RO: { first: ['Andrei', 'Mihai', 'Alexandru', 'Ionuț', 'Vlad', 'Radu', 'Cătălin', 'Bogdan'], last: ['Popescu', 'Ionescu', 'Radu', 'Dumitru', 'Stan', 'Stoica', 'Constantin', 'Marin'] },
    SE: { first: ['Elias', 'Oscar', 'Hugo', 'Axel', 'Emil', 'Anton', 'Viktor', 'Linus'], last: ['Andersson', 'Johansson', 'Karlsson', 'Nilsson', 'Eriksson', 'Larsson', 'Olsson', 'Persson'] },
    IE: { first: ['Cian', 'Sean', 'Conor', 'Darragh', 'Eoin', 'Ronan', 'Niall', 'Padraig'], last: ['Murphy', 'Kelly', "O'Brien", 'Walsh', 'Byrne', 'Ryan', "O'Connor", 'McCarthy'] },

    AR: { first: ['Santiago', 'Mateo', 'Nicolás', 'Julián', 'Lautaro', 'Emiliano', 'Facundo', 'Gonzalo'], last: ['González', 'Rodríguez', 'Fernández', 'López', 'Martínez', 'Pérez', 'Gómez', 'Díaz'] },
    UY: { first: ['Federico', 'Martín', 'Nahitan', 'Rodrigo', 'Sebastián', 'Diego', 'Facundo', 'Manuel'], last: ['Suárez', 'Cavani', 'Godín', 'Giménez', 'Bentancur', 'Valverde', 'Núñez', 'Araújo'] },
    CO: { first: ['Juan', 'Carlos', 'Luis', 'Andrés', 'Santiago', 'Jhon', 'Yerry', 'Duván'], last: ['Rodríguez', 'Cuadrado', 'Sánchez', 'Mina', 'Muriel', 'Zapata', 'Arias', 'Ospina'] },
    EC: { first: ['Enner', 'Moisés', 'Pervis', 'Ángelo', 'Gonzalo', 'Jhegson', 'Leonardo', 'Byron'], last: ['Valencia', 'Caicedo', 'Estupiñán', 'Preciado', 'Plata', 'Méndez', 'Campana', 'Castillo'] },
    PY: { first: ['Miguel', 'Ángel', 'Gustavo', 'Derlis', 'Braian', 'Julio', 'Antonio', 'Alejandro'], last: ['Almirón', 'Romero', 'Gómez', 'Samudio', 'Cáceres', 'Balbuena', 'Espínola', 'Cubas'] },

    US: { first: ['Christian', 'Weston', 'Tyler', 'Brandon', 'Jordan', 'Ethan', 'Caleb', 'Logan'], last: ['Adams', 'McKennie', 'Turner', 'Robinson', 'Richards', 'Aaronson', 'Carter', 'Hayes'] },
    MX: { first: ['Santiago', 'Hirving', 'Edson', 'Raúl', 'Luis', 'Jesús', 'Diego', 'Alejandro'], last: ['Giménez', 'Lozano', 'Álvarez', 'Jiménez', 'Montes', 'Ochoa', 'Reyes', 'Vega'] },
    CA: { first: ['Alphonso', 'Jonathan', 'Tajon', 'Cyle', 'Stephen', 'Ismaël', 'Liam', 'Jacob'], last: ['Davies', 'David', 'Larin', 'Buchanan', 'Eustáquio', 'Koné', 'Miller', 'Osorio'] },
    PA: { first: ['Adalberto', 'Édgar', 'José', 'Aníbal', 'Michael', 'César', 'Freddy', 'Gabriel'], last: ['Carrasquilla', 'Bárcenas', 'Fajardo', 'Godoy', 'Murillo', 'Yanis', 'Cox', 'Torres'] },
    CR: { first: ['Keylor', 'Joel', 'Bryan', 'Manfred', 'Celso', 'Francisco', 'Kendall', 'Alonso'], last: ['Navas', 'Campbell', 'Ruiz', 'Bolaños', 'Borges', 'Calvo', 'Waston', 'Contreras'] },

    MA: { first: ['Achraf', 'Youssef', 'Hakim', 'Sofyan', 'Noussair', 'Azzedine', 'Brahim', 'Ayoub'], last: ['Hakimi', 'En-Nesyri', 'Ziyech', 'Amrabat', 'Mazraoui', 'Ounahi', 'Boufal', 'El Kaabi'] },
    SN: { first: ['Sadio', 'Kalidou', 'Édouard', 'Idrissa', 'Ismaïla', 'Boulaye', 'Nampalys', 'Pape'], last: ['Mané', 'Koulibaly', 'Mendy', 'Gueye', 'Sarr', 'Dia', 'Matar', 'Diatta'] },
    NG: { first: ['Victor', 'Ademola', 'Alex', 'Wilfred', 'Samuel', 'Kelechi', 'Calvin', 'Terem'], last: ['Osimhen', 'Lookman', 'Iwobi', 'Ndidi', 'Chukwueze', 'Iheanacho', 'Bassey', 'Moffi'] },
    EG: { first: ['Mohamed', 'Omar', 'Trézéguet', 'Mostafa', 'Ahmed', 'Mahmoud', 'Zizo', 'Emam'], last: ['Salah', 'Marmoush', 'Hassan', 'Mohamed', 'Hegazi', 'Elneny', 'Ashour', 'Fathy'] },
    DZ: { first: ['Riyad', 'Ismaël', 'Youcef', 'Ramy', 'Houssem', 'Aïssa', 'Baghdad', 'Farès'], last: ['Mahrez', 'Bennacer', 'Belaïli', 'Bensebaini', 'Aouar', 'Mandi', 'Bounedjah', 'Chaïbi'] },
    TN: { first: ['Wahbi', 'Youssef', 'Hannibal', 'Aïssa', 'Montassar', 'Ellyes', 'Seifeddine', 'Ali'], last: ['Khazri', 'Msakni', 'Mejbri', 'Laïdouni', 'Talbi', 'Skhiri', 'Jaziri', 'Abdi'] },

    JP: { first: ['Takefusa', 'Kaoru', 'Daichi', 'Ritsu', 'Wataru', 'Hidemasa', 'Ayase', 'Ko'], last: ['Kubo', 'Mitoma', 'Kamada', 'Doan', 'Endo', 'Morita', 'Ueda', 'Itakura'] },
    KR: { first: ['Heung-min', 'Min-jae', 'Kang-in', 'Woo-young', 'Jae-sung', 'In-beom', 'Hyeon-woo', 'Seung-ho'], last: ['Son', 'Kim', 'Lee', 'Jung', 'Hwang', 'Hong', 'Cho', 'Paik'] },
    IR: { first: ['Mehdi', 'Sardar', 'Alireza', 'Saeid', 'Ehsan', 'Milad', 'Ramin', 'Ali'], last: ['Taremi', 'Azmoun', 'Jahanbakhsh', 'Ezatolahi', 'Hajsafi', 'Mohammadi', 'Rezaeian', 'Karimi'] },
    AU: { first: ['Mathew', 'Jackson', 'Harry', 'Riley', 'Awer', 'Craig', 'Martin', 'Mitchell'], last: ['Ryan', 'Irvine', 'Souttar', 'McGree', 'Mabil', 'Goodwin', 'Boyle', 'Duke'] },
    SA: { first: ['Salem', 'Firas', 'Saud', 'Mohamed', 'Ali', 'Abdullah', 'Hassan', 'Nawaf'], last: ['Al-Dawsari', 'Al-Buraikan', 'Abdulhamid', 'Kanno', 'Al-Bulaihi', 'Al-Otaibi', 'Al-Tambakti', 'Al-Aqidi'] },
    QA: { first: ['Akram', 'Almoez', 'Hassan', 'Boualem', 'Homam', 'Tarek', 'Yusuf', 'Ismail'], last: ['Afif', 'Ali', 'Al-Haydos', 'Khoukhi', 'Ahmed', 'Salman', 'Abdurisag', 'Mohammad'] },

    NZ: { first: ['Chris', 'Michael', 'Liberato', 'Matthew', 'Joe', 'Marko', 'Ben', 'Elijah'], last: ['Wood', 'Boxall', 'Cacace', 'Garbett', 'Bell', 'Stamenić', 'Old', 'Just'] }
  };

  window.EFM = window.EFM || {};
  window.EFM.nations = { LIST, EXTRA };

  if (window.EFM.data && window.EFM.data.NAMES) {
    Object.keys(EXTRA).forEach(code => {
      if (!window.EFM.data.NAMES[code]) window.EFM.data.NAMES[code] = EXTRA[code];
    });
  }
})();
