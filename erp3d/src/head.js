import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import DESK_URL from '../assets/desk.glb';
import TREE2_URL from '../assets/opt/arbre.glb';
import TOWER_URL from '../assets/opt/tour.glb';
import CAR_A_URL from '../assets/tripo/car_a.glb';
import CAR_B_URL from '../assets/tripo/car_b.glb';
import VAN_A_URL from '../assets/tripo/van_a.glb';
import VAN_B_URL from '../assets/tripo/van_b.glb';
import FOOD_PAIN from '../assets/tripo/food_pain.glb';
import FOOD_PAST from '../assets/tripo/food_past.glb';
import FOOD_VIEN from '../assets/tripo/food_vien.glb';
import VAN_D_URL from '../assets/tripo/van_d.glb';
import LIFT_F from '../assets/lift/lift_frame.glb';
import LIFT_C from '../assets/lift/lift_carriage.glb';
import TOW from '../assets/truck/towtruck.glb';
import CB4 from '../assets/city/b4.glb';
import CB14 from '../assets/city/b14.glb';
import CB16 from '../assets/city/b16.glb';
import CB20 from '../assets/city/b20.glb';
import CB23 from '../assets/city/b23.glb';
import CB26 from '../assets/city/b26.glb';
import CB27 from '../assets/city/b27.glb';
import CB51 from '../assets/city/b51.glb';
import AC_trash from '../assets/acc/acc_trash.glb';
import PPL_BM from '../assets/ppl/business-man.glb';
import AV_W1 from '../assets/tripo/av_w1.glb';
import AV_M from '../assets/tripo/av_m.glb';
import AV_W2 from '../assets/tripo/av_w2.glb';
import AV_W3 from '../assets/tripo/av_w3.glb';
import AV_W4 from '../assets/tripo/av_w4.glb';
import AV_M3 from '../assets/tripo/av_m3.glb';
import AV_T1 from '../assets/tripo/av_t1.glb';
import BK_M1 from '../assets/tripo/bk_m1.glb';
import BK_F1 from '../assets/tripo/bk_f1.glb';
import BK_M2 from '../assets/tripo/bk_m2.glb';
import AV_M2 from '../assets/tripo/av_m2.glb';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import AC_cone from '../assets/acc/acc_cone.glb';
import AC_barrier from '../assets/acc/acc_barrier.glb';
import AC_solar from '../assets/acc/acc_solar.glb';
import AC_couchA from '../assets/acc/acc_couchA.glb';
import AC_plant2 from '../assets/acc/acc_plant2.glb';
import AC_plant3 from '../assets/acc/acc_plant3.glb';
import AC_forklift from '../assets/acc/acc_forklift.glb';
import AC_cooler from '../assets/acc/acc_cooler.glb';
import AC_vending from '../assets/acc/acc_vending.glb';
import AC_printer from '../assets/acc/acc_printer.glb';
import AC_box1 from '../assets/acc/acc_box1.glb';
import AC_box2 from '../assets/acc/acc_box2.glb';
import AC_box3 from '../assets/acc/acc_box3.glb';
import AC_shelves from '../assets/acc/acc_shelves.glb';
import AC_mailbox from '../assets/acc/acc_mailbox.glb';
import AC_palletB from '../assets/acc/acc_palletB.glb';
import AC_coffee from '../assets/acc/acc_coffee.glb';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* =====================================================================
   FynUp+ CONSULTING · Entreprise 3D
   Démo : données fictives. Prête à lire une table Supabase (kpi_3d).
   ===================================================================== */

/* ============================== SECTEUR (même moteur, vocabulaire et chiffres par métier) ============================== */
const SECTOR = (typeof __SECTOR__ !== 'undefined') ? __SECTOR__ : 'general';
const SECTORS = {
  general: {},
  service: {
    company: 'Éclair Électricité', trade: true, bolt: true, brand: { name: 'Éclair', sub: 'ÉLECTRICITÉ' },
    theme: { main: 0xffb000, sofa: 0x7a5a2e, deep: 0xd98200, mainS: '#ffb000', led1: 0xffe08a, led2: 0xffb100, band: '1.0,0.85,0.4', dark: 0xc97f00, glow: 0xffc247, glowS: '#ffc247', rimS: '#ffd36b', lightS: '#fff0c8', panelS: '#1a1204', roofS: ['#ffe36b', '#ffc21a', '#ff9500'], ink: '#8a5200', bolt: '#ffb000', signPanel: 0x1c1305, wallInk: '#1f1400', slogan: 'Votre énergie, notre métier', rgb: '1.0,0.72,0.18' },
    title: 'Entreprise de services',
    sites: ['Chantier Les Prés', 'Chantier Route du Lac', 'Chantier Centre-ville'],
    depts: { ventes: { name: 'Ventes & accueil' }, devis: { name: 'Devis' }, planning: { name: 'Planning des interventions', short: 'Planning' }, stock: { name: 'Stock matériel', short: 'Stock' } },
    data: {
      ventes: { ca_mois: 38600, objectif: 45000, demandes: 9 },
      devis: { envoyes: 14, acceptes: 6, en_attente: 5 },
      planning: { interventions: 18, retards: 1, capacite: 86 },
      stock: { niveau: 58, articles_bas: 2 },
      facturation: { impayes: 1700, retards: 2 },
      direction: { marge: 33, tresorerie: 21400 },
      site1: { avancement: 80, retard_jours: 0 },
      site2: { avancement: 45, retard_jours: 1 },
      site3: { avancement: 92, retard_jours: 0 },
    },
  },
  boulangerie: {
    company: 'Maison Levain', brand: { name: 'Maison Levain', sub: 'BOULANGERIE' },
    theme: { main: 0x15171a, dark: 0xf4f4f1, fx: 0xe2b25a, glow: 0xe2b25a, glowS: '#e2b25a', rimS: '#e2b25a', lightS: '#ffffff', panelS: '#0d0e10', roofS: ['#ffffff', '#f5f1e8', '#e6dfd0'], ink: '#15171a', signPanel: 0x0d0e10, wallInk: '#ffffff', slogan: 'Le goût du pain, avec exigence', rgb: '0.89,0.70,0.35', band: '1.0,0.9,0.6', deep: 0x1b1d20, mainS: '#2b2f36', led1: 0xffe9b8, led2: 0xe2b25a, sofa: 0x1fb3a6 },
    title: 'Boulangerie-pâtisserie',
    noSites: true, bakery: true,
    depts: {
      ventes: { name: 'Boutique & caisse', short: 'Boutique' },
      devis: { name: 'Commandes spéciales', short: 'Commandes' },
      planning: { name: 'Production & fournées', short: 'Production' },
      stock: { name: 'Matières premières', short: 'Matières' },
    },
    kDevis: 'Commandes confirmées', bDevis: 'Cmdes', bStock: 'Matières', bCa: 'CA',
    data: {
      ventes: { ca_mois: 38600, objectif: 45000, demandes: 12 },
      devis: { envoyes: 16, acceptes: 11, en_attente: 3 },
      planning: { interventions: 42, retards: 1, capacite: 78 },
      stock: { niveau: 61, articles_bas: 2 },
      facturation: { impayes: 1800, retards: 2 },
      direction: { marge: 31, tresorerie: 14500 },
      site1: { avancement: 0, retard_jours: 0 }, site2: { avancement: 0, retard_jours: 0 }, site3: { avancement: 0, retard_jours: 0 },
    },
    ev: { demande: 'Nouvelle commande en ligne', devisEnv: 'Commande spéciale reçue', devisAcc: 'Commande confirmée', stockOut: 'Sortie de farine et beurre pour la production', delay: 'Fournée décalée', catch: 'Fournée rattrapée' },
    logic: {
      ventes: { rows: (s) => [['CA du mois', chf(s.ca_mois)], ['Objectif', chf(s.objectif)], ['Objectif atteint', pct(s.ca_mois, s.objectif) + ' %', pct(s.ca_mois, s.objectif)], ['Commandes en ligne', String(s.demandes)]],
        todo: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Pousser les produits du jour pour combler l\'écart.', bad: 'Écart important : revoir l\'assortiment et les horaires de vitrine.' } },
      devis: { sub: (s) => `${s.acceptes}/${s.envoyes} confirmées · ${s.en_attente} en attente`,
        rows: (s) => [['Commandes reçues', String(s.envoyes)], ['Commandes confirmées', String(s.acceptes)], ['En attente du client', String(s.en_attente)], ['Taux de confirmation', pct(s.acceptes, s.envoyes) + ' %', pct(s.acceptes, s.envoyes)]],
        todo: { ok: 'Bon taux de confirmation.', warn: 'Appeler les clients qui n\'ont pas confirmé.', bad: 'Revoir les délais et les prix des commandes perdues.' } },
      planning: { sub: (s) => `${s.interventions} fournées · ${s.retards} retard${s.retards > 1 ? 's' : ''}`,
        rows: (s) => [['Fournées (semaine)', String(s.interventions)], ['Retards de production', String(s.retards)], ['Capacité des fours', s.capacite + ' %', s.capacite]],
        todo: { ok: 'Production tenue.', warn: 'Un retard : prévenir la boutique avant l\'ouverture.', bad: 'Plusieurs retards : réorganiser les fournées.' } },
      stock: { sub: (s) => `Niveau ${s.niveau} % · ${s.articles_bas} matière${s.articles_bas > 1 ? 's' : ''} basse${s.articles_bas > 1 ? 's' : ''}`,
        rows: (s) => [['Niveau global', s.niveau + ' %', s.niveau], ['Matières sous le seuil', String(s.articles_bas)]],
        todo: { ok: 'Matières premières suffisantes.', warn: 'Préparer la commande de farine, beurre, œufs.', bad: 'Commande urgente à valider.' } },
      facturation: { rows: (s) => [['Montant impayé', chf(s.impayes)], ['Factures en retard (clients pro)', String(s.retards)]] },
    },
  },
};
/* boutique : mêmes données et même métier que la boulangerie, mais bâtiment de commerce, vente devant, laboratoire et bureaux derrière */
SECTORS.boutique = Object.assign({}, SECTORS.boulangerie, {
  shop: true, cityK: 0.5, theme: undefined, company: 'Boulangerie', brand: { name: 'Boulangerie', sub: 'PÂTISSERIE' },
  depts: Object.assign({}, SECTORS.boulangerie.depts, {
    devis: { name: 'Commandes spéciales', short: 'Commandes', x: -10, z: 5 },
    facturation: { name: 'Administration', short: 'Admin', x: -10, z: -5 },
    planning: { name: 'Laboratoire & fournées', short: 'Laboratoire' },
  }),
});
/* ---- secteurs « maquette sur mesure » : même moteur, vocabulaire, chiffres, intérieurs (extra.js) par métier ---- */
function mkSec(o) {
  const v = o.voc;
  const rows4 = (a, b, c3, d) => (s) => [a(s), b(s), c3(s), d(s)];
  return {
    company: o.company, brand: o.brand, theme: o.theme, title: o.title, extra: o.key, trade: !!o.trade, noSites: true, cy: o.cy, decalInk: o.decalInk, decalSub: o.decalSub,
    depts: o.depts, data: o.data, ev: o.ev, kDevis: v.kDevis, bDevis: v.bDevis, bStock: v.bStock, bCa: 'CA', slogan: o.theme.slogan,
    logic: {
      ventes: { rows: (s) => [['CA du mois', chf(s.ca_mois)], ['Objectif', chf(s.objectif)], ['Objectif atteint', pct(s.ca_mois, s.objectif) + ' %', pct(s.ca_mois, s.objectif)], [v.dem, String(s.demandes)]], todo: v.tV },
      devis: { sub: (s) => `${s.acceptes}/${s.envoyes} ${v.dAcc} · ${s.en_attente} en attente`,
        rows: (s) => [[v.dEnv, String(s.envoyes)], [v.dAccL, String(s.acceptes)], ['En attente du client', String(s.en_attente)], [v.dTaux, pct(s.acceptes, s.envoyes) + ' %', pct(s.acceptes, s.envoyes)]], todo: v.tD },
      planning: { sub: (s) => `${s.interventions} ${v.pU} · ${s.retards} retard${s.retards > 1 ? 's' : ''}`,
        rows: (s) => [[v.pRow, String(s.interventions)], ['Retards', String(s.retards)], [v.pCap, s.capacite + ' %', s.capacite]], todo: v.tP },
      stock: { sub: (s) => `Niveau ${s.niveau} % · ${s.articles_bas} ${v.sU}${s.articles_bas > 1 ? 's' : ''} bas`,
        rows: (s) => [['Niveau global', s.niveau + ' %', s.niveau], [v.sRow, String(s.articles_bas)]], todo: v.tS },
      facturation: { rows: (s) => [['Montant impayé', chf(s.impayes)], ['Factures en retard', String(s.retards)]] },
    },
  };
}
const FACT = { name: 'Administration', short: 'Admin' };
SECTORS.garage = mkSec({
  key: 'garage', company: 'Mécanova', brand: { name: 'Mécanova', sub: 'GARAGE AUTO' }, title: 'Garage automobile',
  theme: { main: 0xe5412a, deep: 0xb8301d, dark: 0x8f2415, sofa: 0x3a3f47, glow: 0xff6b4d, glowS: '#ff6b4d', rimS: '#ff8f78', lightS: '#ffd9cf', panelS: '#190806', roofS: ['#ffb7a8', '#ff6b4d', '#e5412a'], mainS: '#e5412a', led1: 0xffc2b5, led2: 0xff6b4d, band: '1.0,0.5,0.4', ink: '#b8301d', bolt: '#e5412a', signPanel: 0x1b1d21, wallInk: '#ffffff', slogan: 'Votre voiture entre de bonnes mains', rgb: '1.0,0.42,0.3' },
  depts: { ventes: { name: 'Accueil & vente', short: 'Accueil' }, devis: { name: 'Devis & réception', short: 'Devis' }, planning: { name: 'Atelier mécanique', short: 'Atelier' }, stock: { name: 'Pièces & pneus', short: 'Pièces' }, facturation: FACT },
  data: { ventes: { ca_mois: 52400, objectif: 60000, demandes: 11 }, devis: { envoyes: 18, acceptes: 9, en_attente: 6 }, planning: { interventions: 26, retards: 2, capacite: 84 }, stock: { niveau: 47, articles_bas: 4 }, facturation: { impayes: 1450, retards: 2 }, direction: { marge: 36, tresorerie: 28700 }, site1: { avancement: 0, retard_jours: 0 }, site2: { avancement: 0, retard_jours: 0 }, site3: { avancement: 0, retard_jours: 0 } },
  ev: { demande: 'Nouvelle demande de rendez-vous', devisEnv: 'Devis de réparation envoyé', devisAcc: 'Devis accepté par le client', stockOut: 'Sortie de pièces pour une réparation', delay: 'Véhicule en retard à l\'atelier', catch: 'Retard rattrapé' },
  voc: { kDevis: 'Devis acceptés', bDevis: 'Devis', bStock: 'Pièces', dem: 'Demandes de rendez-vous', dAcc: 'acceptés', dEnv: 'Devis envoyés', dAccL: 'Devis acceptés', dTaux: 'Taux d\'acceptation', pU: 'véhicules', pRow: 'Véhicules en atelier (semaine)', pCap: 'Charge de l\'atelier', sU: 'référence', sRow: 'Références sous le seuil',
    tV: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Relancer les clients dont l\'entretien arrive à échéance.', bad: 'Écart important : lancer une campagne d\'entretien.' },
    tD: { ok: 'Bon taux d\'acceptation.', warn: 'Relancer les devis sans réponse (à valider avant envoi).', bad: 'Revoir les prix des devis refusés.' },
    tP: { ok: 'Atelier tenu.', warn: 'Un retard : prévenir le client concerné.', bad: 'Plusieurs retards : réorganiser les ponts.' },
    tS: { ok: 'Pièces et pneus en stock.', warn: 'Préparer la commande de pièces et de pneus.', bad: 'Commande urgente à valider.' } },
});
SECTORS.fitness = mkSec({
  key: 'fitness', company: 'Kinetika', brand: { name: 'Kinetika', sub: 'FITNESS' }, title: 'Salle de fitness',
  theme: { main: 0x6d4be0, deep: 0x4b30b5, dark: 0x3a2490, sofa: 0x3b3f58, glow: 0x9b82ff, glowS: '#9b82ff', rimS: '#b6a3ff', lightS: '#e0d8ff', panelS: '#0e0a24', roofS: ['#cbbfff', '#9b82ff', '#6d4be0'], mainS: '#6d4be0', led1: 0xcbbfff, led2: 0x9b82ff, band: '0.7,0.6,1.0', ink: '#4b30b5', bolt: '#9b82ff', signPanel: 0x16112e, wallInk: '#ffffff', slogan: 'Votre énergie, chaque jour', rgb: '0.6,0.5,1.0' },
  depts: { ventes: { name: 'Accueil & abonnements', short: 'Accueil' }, devis: { name: 'Cours collectifs', short: 'Cours' }, planning: { name: 'Plateau musculation & cardio', short: 'Plateau' }, stock: { name: 'Boutique & vestiaires', short: 'Boutique' }, facturation: FACT },
  data: { ventes: { ca_mois: 71800, objectif: 80000, demandes: 23 }, devis: { envoyes: 44, acceptes: 29, en_attente: 9 }, planning: { interventions: 58, retards: 0, capacite: 72 }, stock: { niveau: 64, articles_bas: 2 }, facturation: { impayes: 940, retards: 4 }, direction: { marge: 34, tresorerie: 41200 }, site1: { avancement: 0, retard_jours: 0 }, site2: { avancement: 0, retard_jours: 0 }, site3: { avancement: 0, retard_jours: 0 } },
  ev: { demande: 'Nouvelle inscription en ligne', devisEnv: 'Réservation de cours reçue', devisAcc: 'Abonnement signé', stockOut: 'Sortie de boissons et compléments', delay: 'Cours complet, liste d\'attente', catch: 'Place libérée' },
  voc: { kDevis: 'Réservations confirmées', bDevis: 'Cours', bStock: 'Boutique', dem: 'Nouvelles inscriptions', dAcc: 'confirmées', dEnv: 'Réservations reçues', dAccL: 'Réservations confirmées', dTaux: 'Taux de remplissage', pU: 'séances', pRow: 'Séances encadrées (semaine)', pCap: 'Fréquentation du plateau', sU: 'article', sRow: 'Articles sous le seuil',
    tV: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Relancer les prospects de l\'essai gratuit.', bad: 'Écart important : lancer une offre de parrainage.' },
    tD: { ok: 'Les cours se remplissent bien.', warn: 'Proposer un créneau supplémentaire aux cours complets.', bad: 'Revoir la grille des cours peu fréquentés.' },
    tP: { ok: 'Plateau fluide.', warn: 'Forte affluence : prévoir un coach en plus.', bad: 'Saturation aux heures de pointe : réorganiser.' },
    tS: { ok: 'Boutique et vestiaires approvisionnés.', warn: 'Préparer la commande de boissons et de serviettes.', bad: 'Commande urgente à valider.' } },
});
SECTORS.logistique = mkSec({
  key: 'logistique', trade: true, company: 'Cargolac', brand: { name: 'Cargolac', sub: 'LOGISTIQUE' }, title: 'Entreprise de logistique', decalInk: '#0f2a5c', decalSub: '#1f6feb', cy: '#1650b5',
  theme: { main: 0x1f6feb, deep: 0x1650b5, dark: 0x123f8c, sofa: 0x2e3b52, glow: 0x5aa2ff, glowS: '#5aa2ff', rimS: '#8cbcff', lightS: '#d6e7ff', panelS: '#06101f', roofS: ['#b9d6ff', '#5aa2ff', '#1f6feb'], mainS: '#1f6feb', led1: 0xb9d6ff, led2: 0x5aa2ff, band: '0.4,0.7,1.0', ink: '#1650b5', bolt: '#ffc400', signPanel: 0x0f1a2e, wallInk: '#ffffff', slogan: 'Chaque colis à bon port', rgb: '0.35,0.62,1.0' },
  depts: { ventes: { name: 'Exploitation & dispatch', short: 'Dispatch' }, devis: { name: 'Réception & expéditions', short: 'Expéditions' }, planning: { name: 'Quais & chargement', short: 'Quais' }, stock: { name: 'Entrepôt', short: 'Entrepôt' }, facturation: FACT },
  data: { ventes: { ca_mois: 184000, objectif: 210000, demandes: 31 }, devis: { envoyes: 62, acceptes: 41, en_attente: 14 }, planning: { interventions: 138, retards: 3, capacite: 81 }, stock: { niveau: 72, articles_bas: 3 }, facturation: { impayes: 6200, retards: 5 }, direction: { marge: 22, tresorerie: 96300 }, site1: { avancement: 0, retard_jours: 0 }, site2: { avancement: 0, retard_jours: 0 }, site3: { avancement: 0, retard_jours: 0 } },
  ev: { demande: 'Nouvelle demande de transport', devisEnv: 'Offre de transport envoyée', devisAcc: 'Transport confirmé', stockOut: 'Sortie de palettes pour expédition', delay: 'Camion en retard au quai', catch: 'Retard rattrapé' },
  voc: { kDevis: 'Offres acceptées', bDevis: 'Offres', bStock: 'Entrepôt', dem: 'Demandes de transport', dAcc: 'acceptées', dEnv: 'Offres envoyées', dAccL: 'Offres acceptées', dTaux: 'Taux d\'acceptation', pU: 'tournées', pRow: 'Tournées (semaine)', pCap: 'Remplissage des camions', sU: 'zone', sRow: 'Zones d\'entrepôt saturées',
    tV: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Relancer les clients dont le volume baisse.', bad: 'Écart important : revoir les contrats clients.' },
    tD: { ok: 'Bon taux d\'acceptation.', warn: 'Relancer les offres sans réponse (à valider avant envoi).', bad: 'Revoir les tarifs des offres refusées.' },
    tP: { ok: 'Quais fluides.', warn: 'Retards aux quais : prévenir les destinataires.', bad: 'Plusieurs retards : réorganiser les tournées.' },
    tS: { ok: 'Entrepôt bien dimensionné.', warn: 'Libérer des emplacements : zone presque pleine.', bad: 'Saturation : déplacer des palettes d\'urgence.' } },
});
SECTORS.stores = mkSec({
  key: 'stores', trade: true, company: 'Paresol', brand: { name: 'Paresol', sub: 'STORES SOLAIRES' }, title: 'Stores et protection solaire', decalInk: '#5a2310', decalSub: '#d9693a', cy: '#a94a22',
  theme: { main: 0xd9693a, deep: 0xa94a22, dark: 0x86391a, sofa: 0x2f7f79, glow: 0xff9b6b, glowS: '#ff9b6b', rimS: '#ffb995', lightS: '#ffe3d4', panelS: '#1c0e08', roofS: ['#ffd2bd', '#ff9b6b', '#d9693a'], mainS: '#d9693a', led1: 0xffd2bd, led2: 0xff9b6b, band: '1.0,0.7,0.5', ink: '#a94a22', bolt: '#d9693a', signPanel: 0x2a1710, wallInk: '#ffffff', slogan: 'L\'ombre qui vous ressemble', rgb: '1.0,0.6,0.4' },
  depts: { ventes: { name: 'Showroom & accueil', short: 'Showroom' }, devis: { name: 'Devis & métrés', short: 'Devis' }, planning: { name: 'Atelier & poses', short: 'Atelier' }, stock: { name: 'Stock toiles & stores', short: 'Stock' }, facturation: FACT },
  data: { ventes: { ca_mois: 63400, objectif: 75000, demandes: 14 }, devis: { envoyes: 21, acceptes: 9, en_attente: 8 }, planning: { interventions: 17, retards: 1, capacite: 79 }, stock: { niveau: 55, articles_bas: 3 }, facturation: { impayes: 1100, retards: 2 }, direction: { marge: 38, tresorerie: 33800 }, site1: { avancement: 0, retard_jours: 0 }, site2: { avancement: 0, retard_jours: 0 }, site3: { avancement: 0, retard_jours: 0 } },
  ev: { demande: 'Nouvelle demande de devis', devisEnv: 'Devis envoyé après métré', devisAcc: 'Devis accepté', stockOut: 'Sortie de toile et de coffres pour une pose', delay: 'Pose décalée', catch: 'Pose rattrapée' },
  voc: { kDevis: 'Devis acceptés', bDevis: 'Devis', bStock: 'Stock', dem: 'Demandes de devis', dAcc: 'acceptés', dEnv: 'Devis envoyés', dAccL: 'Devis acceptés', dTaux: 'Taux d\'acceptation', pU: 'poses', pRow: 'Poses planifiées (semaine)', pCap: 'Charge de l\'atelier', sU: 'référence', sRow: 'Toiles et coffres sous le seuil',
    tV: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Relancer les clients avant la saison des stores.', bad: 'Écart important : lancer une action avant l\'été.' },
    tD: { ok: 'Bon taux d\'acceptation.', warn: 'Relancer les devis sans réponse (à valider avant envoi).', bad: 'Revoir les prix des devis refusés.' },
    tP: { ok: 'Poses tenues.', warn: 'Une pose décalée : prévenir le client.', bad: 'Plusieurs retards : réorganiser les équipes de pose.' },
    tS: { ok: 'Toiles et coffres suffisants.', warn: 'Préparer la commande de toile et de moteurs.', bad: 'Commande urgente à valider.' } },
});
SECTORS.immobilier = mkSec({
  key: 'immobilier', company: 'Régie Belvédère', brand: { name: 'Régie Belvédère', sub: 'RÉGIE IMMOBILIÈRE' }, title: 'Régie immobilière',
  theme: { main: 0x1e3a8a, deep: 0x16306f, dark: 0x10255a, sofa: 0x1e3a8a, glow: 0x5b7bd1, glowS: '#5b7bd1', rimS: '#8aa3e6', lightS: '#dbe3fa', panelS: '#070d22', roofS: ['#c7d4f5', '#5b7bd1', '#1e3a8a'], mainS: '#1e3a8a', led1: 0xffe08a, led2: 0xd4a017, band: '0.8,0.7,0.4', ink: '#1e3a8a', bolt: '#d4a017', signPanel: 0x0b1430, wallInk: '#ffffff', slogan: 'Votre bien, notre engagement', rgb: '0.35,0.48,0.82' },
  depts: { ventes: { name: 'Accueil & vente', short: 'Accueil' }, devis: { name: 'Mandats & dossiers', short: 'Mandats' }, planning: { name: 'Visites & rendez-vous', short: 'Visites' }, stock: { name: 'Archives & clés', short: 'Archives' }, facturation: FACT },
  data: { ventes: { ca_mois: 142000, objectif: 160000, demandes: 27 }, devis: { envoyes: 19, acceptes: 11, en_attente: 5 }, planning: { interventions: 34, retards: 1, capacite: 76 }, stock: { niveau: 58, articles_bas: 3 }, facturation: { impayes: 1650, retards: 3 }, direction: { marge: 41, tresorerie: 118000 }, site1: { avancement: 0, retard_jours: 0 }, site2: { avancement: 0, retard_jours: 0 }, site3: { avancement: 0, retard_jours: 0 } },
  ev: { demande: 'Nouvelle demande de bien', devisEnv: 'Mandat proposé au propriétaire', devisAcc: 'Mandat signé', stockOut: 'Sortie de dossier pour une visite', delay: 'Visite décalée', catch: 'Visite rattrapée' },
  voc: { kDevis: 'Mandats signés', bDevis: 'Mandats', bStock: 'Archives', dem: 'Demandes de biens', dAcc: 'signés', dEnv: 'Mandats proposés', dAccL: 'Mandats signés', dTaux: 'Taux de signature', pU: 'visites', pRow: 'Visites (semaine)', pCap: 'Agenda rempli', sU: 'dossier', sRow: 'Dossiers incomplets',
    tV: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Relancer les propriétaires en attente de mandat.', bad: 'Écart important : lancer une campagne de prospection.' },
    tD: { ok: 'Bon taux de signature.', warn: 'Relancer les mandats sans réponse (à valider avant envoi).', bad: 'Revoir les honoraires des mandats refusés.' },
    tP: { ok: 'Agenda tenu.', warn: 'Une visite décalée : prévenir les candidats.', bad: 'Plusieurs retards : réorganiser les visites.' },
    tS: { ok: 'Dossiers et clés à jour.', warn: 'Compléter les dossiers incomplets.', bad: 'Dossiers manquants : relance urgente à valider.' } },
});
SECTORS.barbier = mkSec({
  key: 'barbier', company: 'Barberousse', brand: { name: 'Barberousse', sub: 'BARBIERS' }, title: 'Salon de barbier',
  theme: { main: 0x9b1c2e, deep: 0x761423, dark: 0x5a0f1b, sofa: 0x2b2024, glow: 0xe0566b, glowS: '#e0566b', rimS: '#ff8a9a', lightS: '#ffd9de', panelS: '#1a0609', roofS: ['#ffc2cb', '#e0566b', '#9b1c2e'], mainS: '#9b1c2e', led1: 0xffe3a3, led2: 0xd4a017, band: '1.0,0.55,0.6', ink: '#9b1c2e', bolt: '#d4a017', signPanel: 0x1a0f12, wallInk: '#ffffff', slogan: 'Le style, jusqu’au bout de la barbe', rgb: '0.88,0.34,0.42' },
  depts: { ventes: { name: 'Accueil & caisse', short: 'Accueil' }, devis: { name: 'Rendez-vous', short: 'RDV' }, planning: { name: 'Salon de coupe', short: 'Salon' }, stock: { name: 'Produits & linge', short: 'Produits' }, facturation: FACT },
  data: { ventes: { ca_mois: 24800, objectif: 30000, demandes: 38 }, devis: { envoyes: 120, acceptes: 96, en_attente: 14 }, planning: { interventions: 214, retards: 3, capacite: 82 }, stock: { niveau: 52, articles_bas: 3 }, facturation: { impayes: 380, retards: 1 }, direction: { marge: 44, tresorerie: 17600 }, site1: { avancement: 0, retard_jours: 0 }, site2: { avancement: 0, retard_jours: 0 }, site3: { avancement: 0, retard_jours: 0 } },
  ev: { demande: 'Nouveau client en ligne', devisEnv: 'Réservation reçue', devisAcc: 'Réservation confirmée', stockOut: 'Sortie de produits et de serviettes', delay: 'Client en attente au fauteuil', catch: 'Attente rattrapée' },
  voc: { kDevis: 'Réservations confirmées', bDevis: 'RDV', bStock: 'Produits', dem: 'Nouveaux clients', dAcc: 'confirmées', dEnv: 'Réservations reçues', dAccL: 'Réservations confirmées', dTaux: 'Taux de confirmation', pU: 'coupes', pRow: 'Coupes et barbes (semaine)', pCap: 'Fauteuils occupés', sU: 'produit', sRow: 'Produits sous le seuil',
    tV: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Proposer une offre fidélité aux clients réguliers.', bad: 'Écart important : lancer une promotion sur les créneaux creux.' },
    tD: { ok: 'Bon taux de confirmation.', warn: 'Rappeler les clients qui n’ont pas confirmé.', bad: 'Trop d’annulations : activer les rappels par SMS.' },
    tP: { ok: 'Salon fluide.', warn: 'Attente au fauteuil : ajuster les créneaux.', bad: 'Retards en cascade : réorganiser les rendez-vous.' },
    tS: { ok: 'Produits et linge suffisants.', warn: 'Préparer la commande de produits de barbe et de serviettes.', bad: 'Commande urgente à valider.' } },
});
SECTORS.football = mkSec({
  key: 'football', company: 'Dribble Lab', brand: { name: 'Dribble Lab', sub: 'CENTRE DE FORMATION' }, title: 'Centre de formation de football',
  theme: { main: 0x1f9d55, deep: 0x17793f, dark: 0x105a2f, sofa: 0x1f6b43, glow: 0x4ade80, glowS: '#4ade80', rimS: '#86efac', lightS: '#d6f8e1', panelS: '#04170d', roofS: ['#b7efca', '#4ade80', '#1f9d55'], mainS: '#1f9d55', led1: 0xc9f7d9, led2: 0x4ade80, band: '0.5,0.95,0.6', ink: '#17793f', bolt: '#ffffff', signPanel: 0x0a1f14, wallInk: '#ffffff', slogan: 'Le talent se travaille', rgb: '0.3,0.87,0.5' },
  depts: { ventes: { name: 'Accueil & secrétariat', short: 'Accueil' }, devis: { name: 'Salle de théorie', short: 'Théorie' }, planning: { name: 'Terrain & entraînements', short: 'Terrain' }, stock: { name: 'Équipements', short: 'Équipements' }, facturation: FACT },
  data: { ventes: { ca_mois: 86000, objectif: 100000, demandes: 18 }, devis: { envoyes: 40, acceptes: 31, en_attente: 6 }, planning: { interventions: 64, retards: 1, capacite: 88 }, stock: { niveau: 66, articles_bas: 2 }, facturation: { impayes: 2100, retards: 4 }, direction: { marge: 31, tresorerie: 52400 }, site1: { avancement: 0, retard_jours: 0 }, site2: { avancement: 0, retard_jours: 0 }, site3: { avancement: 0, retard_jours: 0 } },
  ev: { demande: 'Nouvelle inscription', devisEnv: 'Convocation envoyée', devisAcc: 'Inscription confirmée', stockOut: 'Sortie de maillots et de ballons', delay: 'Séance décalée', catch: 'Séance rattrapée' },
  voc: { kDevis: 'Inscriptions confirmées', bDevis: 'Inscriptions', bStock: 'Équipements', dem: 'Nouvelles inscriptions', dAcc: 'confirmées', dEnv: 'Convocations envoyées', dAccL: 'Inscriptions confirmées', dTaux: 'Taux de confirmation', pU: 'séances', pRow: 'Séances (semaine)', pCap: 'Terrain occupé', sU: 'article', sRow: 'Équipements sous le seuil',
    tV: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Relancer les familles pour les inscriptions en attente.', bad: 'Écart important : organiser des journées de détection.' },
    tD: { ok: 'Bon taux de confirmation.', warn: 'Relancer les familles sans réponse (à valider avant envoi).', bad: 'Revoir les tarifs et les horaires proposés.' },
    tP: { ok: 'Terrain bien utilisé.', warn: 'Une séance décalée : prévenir les entraîneurs.', bad: 'Plusieurs retards : réorganiser le planning du terrain.' },
    tS: { ok: 'Équipements suffisants.', warn: 'Préparer la commande de maillots et de ballons.', bad: 'Commande urgente à valider.' } },
});
SECTORS.btp = mkSec({
  key: 'btp', trade: true, company: 'Rénovex', brand: { name: 'Rénovex', sub: 'RÉNOVATION' }, title: 'Entreprise de rénovation',
  theme: { main: 0x2f4b66, deep: 0x243a50, dark: 0x1a2b3b, sofa: 0x2f4b66, glow: 0x6f9bc4, glowS: '#6f9bc4', rimS: '#9dbddb', lightS: '#dbe8f4', panelS: '#080f16', roofS: ['#c3d6e8', '#6f9bc4', '#2f4b66'], mainS: '#2f4b66', led1: 0xffc89a, led2: 0xff7a00, band: '1.0,0.62,0.2', ink: '#2f4b66', bolt: '#ff7a00', signPanel: 0x111b26, wallInk: '#ffffff', slogan: 'Vos travaux, notre savoir-faire', rgb: '0.43,0.61,0.77' },
  depts: { ventes: { name: 'Accueil & showroom', short: 'Showroom' }, devis: { name: 'Devis & métrés', short: 'Devis' }, planning: { name: 'Chantiers & équipes', short: 'Chantiers' }, stock: { name: 'Dépôt matériaux', short: 'Dépôt' }, facturation: FACT },
  data: { ventes: { ca_mois: 94000, objectif: 110000, demandes: 12 }, devis: { envoyes: 22, acceptes: 9, en_attente: 8 }, planning: { interventions: 7, retards: 2, capacite: 83 }, stock: { niveau: 49, articles_bas: 4 }, facturation: { impayes: 1500, retards: 3 }, direction: { marge: 33, tresorerie: 31800 }, site1: { avancement: 0, retard_jours: 0 }, site2: { avancement: 0, retard_jours: 0 }, site3: { avancement: 0, retard_jours: 0 } },
  ev: { demande: 'Nouvelle demande de rénovation', devisEnv: 'Devis envoyé après métré', devisAcc: 'Devis accepté', stockOut: 'Sortie de matériaux pour un chantier', delay: 'Chantier en retard', catch: 'Retard rattrapé' },
  voc: { kDevis: 'Devis acceptés', bDevis: 'Devis', bStock: 'Dépôt', dem: 'Demandes de rénovation', dAcc: 'acceptés', dEnv: 'Devis envoyés', dAccL: 'Devis acceptés', dTaux: 'Taux d’acceptation', pU: 'chantiers', pRow: 'Chantiers actifs', pCap: 'Charge des équipes', sU: 'matériau', sRow: 'Matériaux sous le seuil',
    tV: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Relancer les clients dont le projet n’est pas signé.', bad: 'Écart important : revoir le plan commercial.' },
    tD: { ok: 'Bon taux d’acceptation.', warn: 'Relancer les devis sans réponse (à valider avant envoi).', bad: 'Revoir les prix des devis refusés.' },
    tP: { ok: 'Chantiers tenus.', warn: 'Un chantier en retard : prévenir le client.', bad: 'Plusieurs retards : réorganiser les équipes.' },
    tS: { ok: 'Matériaux suffisants.', warn: 'Préparer la commande de matériaux.', bad: 'Commande urgente à valider.' } },
});
SECTORS.dentaire = mkSec({
  key: 'dentaire', company: 'Dentelia', brand: { name: 'Dentelia', sub: 'CABINET DENTAIRE' }, title: 'Cabinet dentaire',
  theme: { main: 0x19b38a, deep: 0x128a6a, dark: 0x0d6a51, sofa: 0x2a7f77, glow: 0x4de0bd, glowS: '#4de0bd', rimS: '#8cf0d6', lightS: '#d6faf1', panelS: '#03140f', roofS: ['#b9f3e3', '#4de0bd', '#19b38a'], mainS: '#19b38a', led1: 0xc9fbef, led2: 0x4de0bd, band: '0.4,0.95,0.8', ink: '#128a6a', bolt: '#ffffff', signPanel: 0x0a1f1a, wallInk: '#ffffff', slogan: 'Votre sourire, notre métier', rgb: '0.3,0.88,0.72' },
  depts: { ventes: { name: 'Accueil & salle d’attente', short: 'Accueil' }, devis: { name: 'Imagerie & devis', short: 'Devis' }, planning: { name: 'Cabinets de soins', short: 'Soins' }, stock: { name: 'Stérilisation & stock', short: 'Stérilisation' }, facturation: FACT },
  data: { ventes: { ca_mois: 96500, objectif: 105000, demandes: 29 }, devis: { envoyes: 26, acceptes: 18, en_attente: 5 }, planning: { interventions: 148, retards: 2, capacite: 87 }, stock: { niveau: 61, articles_bas: 2 }, facturation: { impayes: 820, retards: 2 }, direction: { marge: 38, tresorerie: 44100 }, site1: { avancement: 0, retard_jours: 0 }, site2: { avancement: 0, retard_jours: 0 }, site3: { avancement: 0, retard_jours: 0 } },
  ev: { demande: 'Nouveau rendez-vous demandé', devisEnv: 'Plan de traitement envoyé', devisAcc: 'Plan de traitement accepté', stockOut: 'Sortie de matériel stérile', delay: 'Patient en retard', catch: 'Retard rattrapé' },
  voc: { kDevis: 'Plans acceptés', bDevis: 'Plans', bStock: 'Stock', dem: 'Demandes de rendez-vous', dAcc: 'acceptés', dEnv: 'Plans proposés', dAccL: 'Plans de traitement acceptés', dTaux: 'Taux d’acceptation', pU: 'soins', pRow: 'Soins (semaine)', pCap: 'Fauteuils occupés', sU: 'article', sRow: 'Articles sous le seuil',
    tV: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Rappeler les patients en retard de contrôle.', bad: 'Écart important : proposer des créneaux de prévention.' },
    tD: { ok: 'Bon taux d’acceptation.', warn: 'Relancer les plans sans réponse (à valider avant envoi).', bad: 'Revoir la présentation des devis refusés.' },
    tP: { ok: 'Agenda tenu.', warn: 'Un retard : prévenir le patient suivant.', bad: 'Plusieurs retards : réorganiser l’agenda.' },
    tS: { ok: 'Stock et stérilisation à jour.', warn: 'Préparer la commande de consommables.', bad: 'Commande urgente à valider.' } },
});
const SX = SECTORS[SECTOR] || {};
/* thème de couleurs par secteur (FynUp = turquoise ; Service = jaune-orange) */
const TH = Object.assign({ main: 0x12aec6, dark: 0x0e93aa, glow: 0x35d3e8, glowS: '#35d3e8', rimS: '#4fe6f5', lightS: '#a6f1fa', panelS: '#03141d', roofS: ['#06384b', '#0a6a8a', '#0e86ad'], sofa: 0x2f6f7a, deep: 0x0b7285, mainS: '#12aec6', led1: 0x7fe3f2, led2: 0x2fd0e6, band: '0.35,0.95,1.0', ink: '#1A7A99', bolt: '#ffb000', signPanel: 0xd2eaf4, wallInk: '#ffffff', slogan: 'Du potentiel au réel', rgb: '0.21,0.83,0.91' }, SX.theme || {});
if (TH.fx == null) TH.fx = TH.main;

const CONFIG = {
  company: SX.company || 'FynUp Consulting',
  mode: 'demo', // 'demo' | 'supabase'
  supabase: { url: '', anonKey: '', table: 'kpi_3d', refreshMs: 15000 },
};
const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
try {
  const saved = JSON.parse(localStorage.getItem('erp3d_cfg') || 'null');
  if (saved && saved.url) {
    Object.assign(CONFIG.supabase, { url: saved.url, anonKey: saved.anonKey, table: saved.table || 'kpi_3d' });
    if (saved.active) CONFIG.mode = 'supabase';
  }
} catch (e) { /* stockage indisponible : on reste en démo */ }

const $ = (s) => document.querySelector(s);
const SC = { ok: 0x2fbf71, warn: 0xf5a524, bad: 0xe5484d };
const SCSS = { ok: '#2fbf71', warn: '#f5a524', bad: '#e5484d' };
const STXT = { ok: 'OK', warn: 'À surveiller', bad: 'Urgent' };
const FONT = '"Fira Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';


/* ============================== DONNÉES ============================== */
const DEMO0 = () => SX.data ? JSON.parse(JSON.stringify(SX.data)) : ({
  ventes: { ca_mois: 41200, objectif: 50000, demandes: 7 },
  devis: { envoyes: 12, acceptes: 4, en_attente: 5 },
  planning: { interventions: 14, retards: 1, capacite: 82 },
  stock: { niveau: 34, articles_bas: 3 },
  facturation: { impayes: 2400, retards: 3 },
  direction: { marge: 31, tresorerie: 18200 },
  site1: { avancement: 72, retard_jours: 0 },
  site2: { avancement: 35, retard_jours: 2 },
  site3: { avancement: 90, retard_jours: 0 },
});
const EMPTY = () => { const d = DEMO0(); for (const k of Object.keys(d)) for (const f of Object.keys(d[k])) d[k][f] = f === 'objectif' ? 1 : 0; return d; };
let S = DEMO0();

const nf = new Intl.NumberFormat('fr-CH');
const CUR = (new URLSearchParams(location.search).get('cur') || SX.cur || 'CHF').toUpperCase(); /* devise : ?cur=EUR dans l'URL ou cur:'EUR' dans le secteur */
const chf = (v) => nf.format(Math.round(v)) + ' ' + CUR;
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

const DEPTS = {
  ventes: { name: 'Ventes & accueil', short: 'Ventes', x: 0, z: 5, tile: 0xd3ecdb, icon: 'store' },
  devis: { name: 'Devis', short: 'Devis', x: -10, z: -5, tile: 0xd0e6ef, icon: 'file' },
  planning: { name: 'Planning', short: 'Planning', x: 0, z: -5, tile: 0xdde2f2, icon: 'cal' },
  stock: { name: 'Stock', short: 'Stock', x: 10, z: -5, tile: 0xefe2cc, icon: 'box' },
  facturation: { name: 'Facturation', short: 'Facturation', x: -10, z: 5, tile: 0xf5dfd3, icon: 'receipt' },
  direction: { name: 'Direction', short: 'Direction', x: 10, z: 5, tile: 0xe0daf0, icon: 'chart' },
};
const SITES = true ? [] : [
  { id: 'site1', name: (SX.sites || [])[0] || 'Chantier Les Prés', x: 42, z: -6 },
  { id: 'site2', name: (SX.sites || [])[1] || 'Chantier Route du Lac', x: -42, z: 4 },
  { id: 'site3', name: (SX.sites || [])[2] || 'Chantier Centre-ville', x: 15.5, z: 35 },
];
if (SX.depts) for (const k in SX.depts) Object.assign(DEPTS[k], SX.depts[k]);

const LOGIC = {
  ventes: {
    status: (s) => { const r = s.ca_mois / s.objectif; return r >= 0.8 ? 'ok' : r >= 0.6 ? 'warn' : 'bad'; },
    sub: (s) => `${pct(s.ca_mois, s.objectif)} % de l'objectif`,
    rows: (s) => [
      ['CA du mois', chf(s.ca_mois)], ['Objectif', chf(s.objectif)],
      ['Objectif atteint', pct(s.ca_mois, s.objectif) + ' %', pct(s.ca_mois, s.objectif)],
      ['Nouvelles demandes', String(s.demandes)],
    ],
    todo: { ok: 'Objectif en bonne voie. Rien à traiter.', warn: 'Relancer les demandes en attente pour combler l\'écart.', bad: 'Écart important : revoir le plan d\'action cette semaine.' },
  },
  devis: {
    status: (s) => { const r = s.envoyes ? s.acceptes / s.envoyes : 1; return r >= 0.4 ? 'ok' : r >= 0.25 ? 'warn' : 'bad'; },
    sub: (s) => `${s.acceptes}/${s.envoyes} acceptés · ${s.en_attente} en attente`,
    rows: (s) => [
      ['Devis envoyés', String(s.envoyes)], ['Devis acceptés', String(s.acceptes)], ['En attente de réponse', String(s.en_attente)],
      ['Taux d\'acceptation', pct(s.acceptes, s.envoyes) + ' %', pct(s.acceptes, s.envoyes)],
    ],
    todo: { ok: 'Bon taux d\'acceptation.', warn: 'Relancer les devis sans réponse (à valider avant envoi).', bad: 'Revoir les prix et les délais des devis refusés.' },
  },
  planning: {
    status: (s) => (s.retards === 0 ? 'ok' : s.retards <= 2 ? 'warn' : 'bad'),
    sub: (s) => `${s.interventions} interventions · ${s.retards} retard${s.retards > 1 ? 's' : ''}`,
    rows: (s) => [
      ['Interventions (semaine)', String(s.interventions)], ['Retards', String(s.retards)],
      ['Capacité utilisée', s.capacite + ' %', s.capacite],
    ],
    todo: { ok: 'Planning tenu.', warn: 'Un retard : prévenir le client concerné.', bad: 'Plusieurs retards : réorganiser les interventions.' },
  },
  stock: {
    status: (s) => (s.niveau >= 50 ? 'ok' : s.niveau >= 25 ? 'warn' : 'bad'),
    sub: (s) => `Niveau ${s.niveau} % · ${s.articles_bas} article${s.articles_bas > 1 ? 's' : ''} bas`,
    rows: (s) => [['Niveau global', s.niveau + ' %', s.niveau], ['Articles sous le seuil', String(s.articles_bas)]],
    todo: { ok: 'Stock suffisant.', warn: 'Préparer une commande fournisseur.', bad: 'Commande urgente à valider.' },
  },
  facturation: {
    status: (s) => (s.impayes < 1000 ? 'ok' : s.impayes < 2000 ? 'warn' : 'bad'),
    sub: (s) => `${chf(s.impayes)} impayés`,
    rows: (s) => [['Montant impayé', chf(s.impayes)], ['Factures en retard', String(s.retards)]],
    todo: { ok: 'Aucun retard de paiement notable.', warn: 'Préparer les rappels.', bad: 'Rappels à valider aujourd\'hui.' },
  },
  direction: {
    status: (s) => (s.marge >= 30 ? 'ok' : s.marge >= 20 ? 'warn' : 'bad'),
    sub: (s) => `Marge ${s.marge} % · Trésorerie ${chf(s.tresorerie)}`,
    rows: (s) => [['Marge', s.marge + ' %', Math.min(100, s.marge * 2.5)], ['Trésorerie', chf(s.tresorerie)]],
    todo: { ok: 'Marge saine.', warn: 'Surveiller la marge ce mois-ci.', bad: 'Marge sous le seuil : revoir les coûts.' },
  },
};
if (SX.logic) for (const k in SX.logic) Object.assign(LOGIC[k], SX.logic[k]);
const siteStatus = (s) => (s.retard_jours === 0 ? 'ok' : s.retard_jours <= 3 ? 'warn' : 'bad');

/* ============================== ICÔNES (SVG) ============================== */
const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  store: '<path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  bad: '<path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z"/><path d="M12 7v6M12 16.5h.01"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const svg = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;


const ACC_URLS = { trash: AC_trash, cone: AC_cone, barrier: AC_barrier, solar: AC_solar, couchA: AC_couchA, plant2: AC_plant2, plant3: AC_plant3, forklift: AC_forklift, cooler: AC_cooler, vending: AC_vending, printer: AC_printer, box1: AC_box1, box2: AC_box2, box3: AC_box3, shelves: AC_shelves, mailbox: AC_mailbox, palletB: AC_palletB, coffee: AC_coffee };
