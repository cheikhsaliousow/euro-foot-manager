/* ============================================================
   Euro Foot Manager — sélections nationales (Europe)
   ============================================================ */
(function () {
  'use strict';

  const LIST = [
    { code: 'FR', name: 'France', strength: 88 },
    { code: 'ES', name: 'Espagne', strength: 88 },
    { code: 'ENG', name: 'Angleterre', strength: 87 },
    { code: 'DE', name: 'Allemagne', strength: 86 },
    { code: 'IT', name: 'Italie', strength: 85 },
    { code: 'PT', name: 'Portugal', strength: 85 },
    { code: 'NL', name: 'Pays-Bas', strength: 84 },
    { code: 'BE', name: 'Belgique', strength: 83 },
    { code: 'HR', name: 'Croatie', strength: 82 },
    { code: 'DK', name: 'Danemark', strength: 80 },
    { code: 'CH', name: 'Suisse', strength: 80 },
    { code: 'AT', name: 'Autriche', strength: 79 },
    { code: 'PL', name: 'Pologne', strength: 78 },
    { code: 'RS', name: 'Serbie', strength: 78 },
    { code: 'TR', name: 'Turquie', strength: 78 },
    { code: 'UA', name: 'Ukraine', strength: 77 },
    { code: 'CZ', name: 'Tchéquie', strength: 77 },
    { code: 'SE', name: 'Suède', strength: 77 },
    { code: 'GR', name: 'Grèce', strength: 76 },
    { code: 'NO', name: 'Norvège', strength: 76 },
    { code: 'SCO', name: 'Écosse', strength: 74 },
    { code: 'HU', name: 'Hongrie', strength: 74 },
    { code: 'RO', name: 'Roumanie', strength: 74 },
    { code: 'IE', name: 'Irlande', strength: 72 }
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
    IE: { first: ['Cian', 'Sean', 'Conor', 'Darragh', 'Eoin', 'Ronan', 'Niall', 'Padraig'], last: ['Murphy', 'Kelly', "O'Brien", 'Walsh', 'Byrne', 'Ryan', "O'Connor", 'McCarthy'] }
  };

  window.EFM = window.EFM || {};
  window.EFM.nations = { LIST, EXTRA };

  if (window.EFM.data && window.EFM.data.NAMES) {
    Object.keys(EXTRA).forEach(code => {
      if (!window.EFM.data.NAMES[code]) window.EFM.data.NAMES[code] = EXTRA[code];
    });
  }
})();
