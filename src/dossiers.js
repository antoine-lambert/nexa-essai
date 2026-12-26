import { POSTES } from './journees.js';

// La teinte d'un fragment indique comment on sait ; c'est toujours écrit aussi.
export const ORIGINES = {
  observe: { dit: 'Vu par', teinte: [0.92, 0.868, 0.785] },
  trace: { dit: 'Capté par', teinte: [0.79, 0.822, 0.85] },
  declare: { dit: 'Inscrit sur', teinte: [0.885, 0.81, 0.785] },
};
// Un relevé montre une personne (« Qui ») ou une chose (« Quoi ») : liste fermée des choses, contrôlée par outils/verifier.mjs.
export const CHOSES = /^(Téléphone|Carte|Badge|Compte|Taxi|Voiture|Studio|Logement|Volets|Annonce|Voix) |^Voix,|, signé /;
// Toujours les mêmes motifs : ils n'aident pas à deviner ce qui cloche.
export const MOTIFS = ['Identité', 'Relevés', 'Décision'];

// Calendrier du jeu, indépendant du jour réel : on commence un mercredi, un jour passe par journée de travail,
// et chaque poste commence un lundi, quatre semaines après le précédent.
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export function premierJour(t = new Date()) {
  const d = plus(t, (13 - t.getDay()) % 7 - 3);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()];
}
export function dateDuJeu([a, m, j], poste, jour) {
  return plus(new Date(a, m - 1, j), poste === 1 ? jour : 28 * (poste - 1) - 2 + jour);
}
const ecrire = (d, o) => { const t = d.toLocaleDateString('fr-FR', o); return t[0].toUpperCase() + t.slice(1); };
// Un avis passé, retrouvé par son poste, sa journée et le nom du dossier.
export const contestes = releve => (poste, jour, dossier) => releve.some(a => a.poste === poste && a.jour === jour && a.dossier === dossier && a.decision === 'ouvert');
const aides = (d, releve = []) => ({
  conteste: contestes(releve),
  ilYA: n => ecrire(plus(d, -n), { day: 'numeric', month: 'short', year: 'numeric' }),
  des: n => `Dès le ${ecrire(plus(d, -n), { day: 'numeric', month: 'short' }).replace(/^1 /, '1er ')}`,
  mois: n => ecrire(new Date(d.getFullYear(), d.getMonth() - n, 1), { month: 'short', year: 'numeric' }),
  semaine: n => ecrire(plus(d, -n), { weekday: 'short' }),
  age: (a, m, j) => `${d.getFullYear() - a - (d < new Date(d.getFullYear(), m - 1, j) ? 1 : 0)} ans`,
});

// Dossiers d'une journée ; rien au-delà de la dernière écrite.
export function journee(debut, poste, jour, releve) {
  const p = POSTES(aides(dateDuJeu(debut, poste, jour), releve))[poste - 1], dossiers = p?.jours[jour];
  return dossiers && { nom: p.nom, but: p.but, dossiers, poste, jour, jours: p.jours.length, derniere: jour === p.jours.length - 1, total: p.jours.flat().length };
}
const longueurs = POSTES(aides(new Date())).map(p => p.jours.length);
export const apres = (poste, jour) => jour + 1 < longueurs[poste - 1] ? { poste, jour: jour + 1 } : { poste: poste + 1, jour: 0 };

// Dossier zéro : l'agent consolide sa propre identité, et apprend le geste. Le badge porte l'heure réelle de la connexion.
export const priseDePoste = debut => {
  const t = new Date();
  return { zero: true, dossiers: [{
    nom: 'Prise de poste', qui: 'Agent 7-114', fiche: 'grade 1', mission: 'Prise de poste, premier jour',
    champ: 'Numéro', confiance: 99,
    a: ['declare', 'Contrat', '7-114', aides(dateDuJeu(debut, 1, 0)).ilYA(1), 'Agent de qualification'],
    b: ['trace', 'Lecteur', '7-114', `Ce jour, ${t.getHours()} h ${String(t.getMinutes()).padStart(2, '0')}`, 'Badge d’agent'],
    titre: 'Agent consolidé', mesure: 'Prise de poste enregistrée', note: ['Écart', 'Aucun'], seam: [0.1, 0.16, 0.12, 0.05, 1, 0],
  }] };
};
