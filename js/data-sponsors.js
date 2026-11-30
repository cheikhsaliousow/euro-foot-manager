/* ============================================================
   Euro Foot Manager — sponsors principaux
   30 marques fictives, sans catégorie de niveau.
   Le montant des offres dépend uniquement du club (réputation,
   classement, résultats), pas de la marque.
   ============================================================ */
(function () {
  'use strict';

  const SPONSORS = [
    { code: 'AEV', name: 'AeroVolt', sector: 'Énergie / recharge électrique', tagline: 'Power in motion.', c1: '#0EA5E9', c2: '#0F172A' },
    { code: 'AVM', name: 'Aevum Medical', sector: 'Santé / médical', tagline: 'Care, protected.', c1: '#14B8A6', c2: '#0F766E' },
    { code: 'AQV', name: 'AquaVera', sector: 'Eau minérale', tagline: 'Pure by nature.', c1: '#0284C7', c2: '#E0F2FE' },
    { code: 'AUF', name: 'Aurora Foodworks', sector: 'Agroalimentaire', tagline: 'Taste the nature.', c1: '#F59E0B', c2: '#15803D' },
    { code: 'BYR', name: 'ByteRealm', sector: 'Jeu vidéo / esport', tagline: 'Play beyond.', c1: '#7C3AED', c2: '#FDE047' },
    { code: 'CGX', name: 'CargoNex', sector: 'Logistique', tagline: 'Delivered together.', c1: '#0F766E', c2: '#F59E0B' },
    { code: 'CBT', name: 'Cobalt Core', sector: 'Technologie / cloud', tagline: 'The power of cloud.', c1: '#1D4ED8', c2: '#94A3B8' },
    { code: 'DLM', name: 'DeltaMove', sector: 'Mobilité / VTC', tagline: 'Move different.', c1: '#0D9488', c2: '#0F172A' },
    { code: 'ECH', name: 'Echora', sector: 'Audio / électronique', tagline: 'Hear the future.', c1: '#2563EB', c2: '#A5B4FC' },
    { code: 'FLX', name: 'FluxPay', sector: 'Fintech / paiement', tagline: 'Pay without limits.', c1: '#10B981', c2: '#0F172A' },
    { code: 'HRV', name: 'Harvesta', sector: 'Agriculture / food', tagline: 'From the ground up.', c1: '#166534', c2: '#A16207' },
    { code: 'HLG', name: 'Helios Guard', sector: 'Assurance', tagline: 'Protect tomorrow.', c1: '#F97316', c2: '#1E3A8A' },
    { code: 'KNQ', name: 'Kinetiq Sports', sector: 'Équipement sportif', tagline: 'Built to move.', c1: '#F59E0B', c2: '#111827' },
    { code: 'LMS', name: 'LumenStream', sector: 'Média / streaming', tagline: 'Every story. Everywhere.', c1: '#111827', c2: '#EF4444' },
    { code: 'NRV', name: 'Norvant', sector: 'Banque / finance', tagline: 'Banking forward.', c1: '#0F2A4A', c2: '#C9A227' },
    { code: 'NST', name: 'NovaStride', sector: 'Chaussures de sport', tagline: 'Your next step.', c1: '#FB7185', c2: '#1E293B' },
    { code: 'ORB', name: 'Orbital Telecom', sector: 'Télécoms', tagline: 'Always connected.', c1: '#6D28D9', c2: '#22D3EE' },
    { code: 'PTV', name: 'PetroVera', sector: 'Carburant / pétrole', tagline: 'Energy that moves.', c1: '#0F766E', c2: '#F59E0B' },
    { code: 'PLS', name: 'PulseApp', sector: 'Application mobile', tagline: 'Your world in one tap.', c1: '#EC4899', c2: '#FDE047' },
    { code: 'QNV', name: 'Quantiva', sector: 'IA / logiciel', tagline: 'Intelligence applied.', c1: '#7C3AED', c2: '#22D3EE' },
    { code: 'RLN', name: 'RailNex', sector: 'Transport ferroviaire', tagline: 'The future on rails.', c1: '#DC2626', c2: '#F8FAFC' },
    { code: 'SNX', name: 'SentinelX', sector: 'Cybersécurité', tagline: 'Stay untouchable.', c1: '#1E3A8A', c2: '#22C55E' },
    { code: 'SLV', name: 'Solvra Energy', sector: 'Énergie solaire', tagline: 'Sun for everyone.', c1: '#FACC15', c2: '#1F2937' },
    { code: 'TRS', name: 'TerraStruct', sector: 'Construction', tagline: 'Build what lasts.', c1: '#94A3B8', c2: '#EA580C' },
    { code: 'VNR', name: 'Vantia Retail', sector: 'Commerce / e-commerce', tagline: 'Shop the world.', c1: '#F59E0B', c2: '#111827' },
    { code: 'VTP', name: 'Vantora Pharma', sector: 'Pharmaceutique', tagline: 'Science for life.', c1: '#0EA5E9', c2: '#0F172A' },
    { code: 'VLX', name: 'Veloxis', sector: 'Équipement sportif', tagline: 'Faster. Further.', c1: '#111827', c2: '#A3E635' },
    { code: 'VYM', name: 'Veyra Motors', sector: 'Automobile', tagline: 'Drive the next.', c1: '#DC2626', c2: '#0F172A' },
    { code: 'VRN', name: 'Vireon', sector: 'Mode / textile', tagline: 'Wear the change.', c1: '#DB2777', c2: '#16A34A' },
    { code: 'ZYA', name: 'Zephyra Air', sector: 'Compagnie aérienne', tagline: 'Fly beyond.', c1: '#0EA5E9', c2: '#0F172A' }
  ];

  /* Les emplacements commerciaux d'un club.
     Référence : l'UEFA autorise 2 sponsors sur le maillot (torse + manche),
     l'équipementier est séparé, et les clubs vendent aussi le dos, le short,
     l'entraînement, le naming du stade et des partenariats officiels. */
  const SPONSOR_SLOTS = [
    { id: 'main', label: 'Maillot principal', short: 'Maillot', badge: 'Maillot', offerText: 'sponsor maillot principal', icon: 'shirt', weight: 1, matchFactor: 1, offerWeight: 1, sectors: null },
    { id: 'sleeve', label: 'Manche', short: 'Manche', badge: 'Manche', offerText: 'sponsor de manche', icon: 'shirt', weight: 0.45, matchFactor: 0.4, offerWeight: 0.9, sectors: null },
    { id: 'kit', label: 'Équipementier', short: 'Équipementier', badge: 'Kit', offerText: 'équipementier officiel', icon: 'shirt', weight: 0.8, matchFactor: 0, offerWeight: 0.65, sectors: ['Équipement sportif', 'Chaussures de sport'] },
    { id: 'training', label: 'Entraînement', short: 'Entraînement', badge: 'Entraîn.', offerText: 'sponsor de l\'entraînement', icon: 'dumbbell', weight: 0.3, matchFactor: 0, offerWeight: 0.7, sectors: ['Agroalimentaire', 'Eau minérale', 'Santé / médical', 'Équipement sportif'] },
    { id: 'stadium', label: 'Naming du stade', short: 'Stade', badge: 'Stade', offerText: 'partenaire naming du stade', icon: 'building-2', weight: 0.6, matchFactor: 0, offerWeight: 0.55, sectors: ['Construction', 'Télécoms', 'Banque / finance', 'Compagnie aérienne', 'Automobile', 'Énergie solaire'] },
    { id: 'back', label: 'Dos du maillot', short: 'Dos', badge: 'Dos', offerText: 'sponsor du dos du maillot', icon: 'shirt', weight: 0.3, matchFactor: 0.25, offerWeight: 0.5, sectors: null },
    { id: 'shorts', label: 'Short', short: 'Short', badge: 'Short', offerText: 'sponsor du short', icon: 'shirt', weight: 0.22, matchFactor: 0.18, offerWeight: 0.5, sectors: null },
    { id: 'official', label: 'Partenaire officiel', short: 'Officiel', badge: 'Officiel', offerText: 'partenaire officiel', icon: 'handshake', weight: 0.25, matchFactor: 0, offerWeight: 0.85, sectors: null }
  ];

  const BY_CODE = {};
  SPONSORS.forEach(s => {
    s.logo = 'assets/sponsors/' + s.code.toLowerCase() + '.png';
    BY_CODE[s.code] = s;
  });

  window.EFM = window.EFM || {};
  window.EFM.sponsors = { LIST: SPONSORS, BY_CODE, SLOTS: SPONSOR_SLOTS };
  if (window.EFM.data) {
    window.EFM.data.SPONSORS = SPONSORS;
    window.EFM.data.SPONSOR_SLOTS = SPONSOR_SLOTS;
  }
})();
