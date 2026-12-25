// La « fiabilité » mesure l'accord avec Nexa, jamais la justesse des avis.
// Deux progressions séparées : le grade récompense l'accord (finitions), les journées font avancer l'histoire pour tous.
import { premierJour } from './dossiers.js';

const KEY = 'nexa.carriere';
export const PAR_AVIS = 15, SERIE = 25;
// Points à réunir pour quitter chaque grade ; le septième est le dernier.
// Les trois premiers sont abaissés pour l'essai de cinq journées ; jeu complet : 400, 650, 800.
const SEUILS = [140, 200, 220, 800, 900, 650];
const debut = () => ({ grade: 1, points: 0, finition: 'givre', poste: 1, jour: 0, avis: [], journal: [], lectures: [] });
let etat = debut();
try {
  const { file, ...lu } = JSON.parse(localStorage.getItem(KEY)) || {};
  etat = { ...etat, ...lu };
} catch { /* stockage indisponible */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(etat)); } catch { /* idem */ } };
const part = e => Math.min(100, e.points / (SEUILS[e.grade - 1] ?? 1) * 100);

export const career = {
  get grade() { return etat.grade; },
  get poste() { return etat.poste; },
  get jour() { return etat.jour; },
  // Premier jour de travail, fixé au premier lancement : tout le calendrier du jeu en découle.
  get debut() { if (!etat.debut) { etat.debut = premierJour(); save(); } return etat.debut; },
  get finition() { return etat.finition; },
  set finition(f) { etat.finition = f; save(); },
  // Décision sur le dossier zéro ; absente tant que l'agent n'a pas pris son poste.
  get prise() { return etat.prise; },
  set prise(d) { etat.prise = d; save(); },
  // Avis de la journée en cours, gardés un à un : on peut quitter après chacun.
  get avis() { return etat.avis; },
  get releve() { return [...etat.journal, ...etat.avis, ...etat.lectures]; },
  // Ouvrir l'espace Presse est facultatif : le relevé d'essai dit s'il l'a été, et combien de temps.
  lire(lecture) { etat.lectures.push(lecture); save(); },
  noter(avis) { etat.avis.push({ poste: etat.poste, jour: etat.jour + 1, ...avis }); save(); },
  // Un désaccord retire autant qu'un accord rapporte. La barre s'arrête à zéro : on ne perd jamais un grade.
  terminer(suite) {
    const total = etat.avis.length, accords = etat.avis.filter(a => a.decision === 'valide').length;
    const avant = { grade: etat.grade, part: part(etat) };
    const gain = (2 * accords - total) * PAR_AVIS + (accords === total ? SERIE : 0);
    const seuil = SEUILS[etat.grade - 1] ?? Infinity, somme = Math.max(0, etat.points + gain), promu = somme >= seuil;
    etat = { ...etat, ...suite, grade: etat.grade + (promu ? 1 : 0), points: somme - (promu ? seuil : 0), journal: [...etat.journal, ...etat.avis], avis: [] };
    save();
    return { avant, apres: { grade: etat.grade, part: part(etat) }, gain, promu, accords, total, fiabilite: Math.round(accords / total * 100) };
  },
  // Essai seulement.
  avancer() { etat.grade = Math.min(etat.grade + 1, SEUILS.length + 1); etat.points = 0; save(); },
  sauter(suite) { etat = { ...etat, ...suite, prise: etat.prise || 'valide', avis: [] }; save(); },
  reset() { etat = debut(); save(); },
};
