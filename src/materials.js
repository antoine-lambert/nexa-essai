// Les fragments sont en verre, et la finition habille le plan de travail, dessous.
// Seule exception, le dernier grade écrit : des tuiles de céramique noire, que la fusion réunit par un joint d'or.
// optique : [déviation, flou au centre, flou au bord, teinte]
// surface : [voile laiteux, reflets larges, éclat, densité de l'arête]
// nature  : [largeur du biseau, irisation, passage du givre au limpide à la fusion, grain]
// base    : couleur du plan de travail (aucune : fond d'origine)
// motif   : 1 grès fin, 2 terre, 3 éclats de pierre, 4 laque
// voile   : ce qu'il reste de voile une fois le verre limpide, pour lire les textes
// sombre  : plan sombre, donc textes clairs
// lait, flou : présence du verre avant la fusion, à renforcer sur un motif marqué
// eclat   : couleur de la lumière à la fusion et à la signature (blanche par défaut)
// grade   : débloquée à ce grade, une seule finition par grade
const poste = (nom, grade, base, motif, { voile = 0.12, sombre = false, lait = sombre ? 0.29 : 0.5, flou = 3.6, eclat } = {}) => ({
  nom, grade, base: [...base, 1], motif, voile, sombre, eclat,
  optique: [1.1, flou, 2.6, 1], surface: [lait, 0.12, 0.5, 0.45], nature: [0.05, 0, 1, 0.012],
});
export const MATERIALS = {
  givre: { nom: 'Verre givré', grade: 1, optique: [0.7, 4.6, 3, 1], surface: [0.52, 0.12, 0.5, 0.45], nature: [0.05, 0, 1, 0.014] },
  terre: poste('Terre cuite', 2, [0.83, 0.67, 0.57], 2, { voile: 0.2 }),
  terrazzo: poste('Terrazzo bleu', 3, [0.03, 0.13, 0.5], 3, { voile: 0.04, sombre: true, lait: 0.37, flou: 5.4 }),
  noire: poste('Céramique noire', 4, [0.17, 0.18, 0.18], 1, { voile: 0.05, sombre: true }),
  or: { ...poste('Céramique à joints d’or', 5, [0.052, 0.051, 0.053], 4, { sombre: true, eclat: [1, 0.8, 0.42] }),
    ceramique: true, surface: [0, 0.32, 0.9, 0.3], nature: [0.06, 0, 0, 0.008] },
};
