import { contestes, dateDuJeu } from './dossiers.js';

// Espace Presse : Nexa met L'Estacade à disposition de ses agents, sans l'écrire. Facultatif.
// Une édition de trois brèves attend à l'arrivée au poste suivant, trois semaines après les avis.
// Certains avis changent une brève : rien ne le signale, ni sa place, ni sa forme. Textes et règles dans docs/LORE.md.
const EDITIONS = {
  2: conteste => [
    ['Hiver visible', 'La Ville a remis 2 300 manteaux rouges aux écoliers, pour qu’on les voie bien au bord des routes.'],
    ['Bonnet jaune', conteste(1, 3, 'Destination')
      ? 'Un ancien boulanger, sorti en pleine nuit, n’a été retrouvé qu’au matin, transi. Soigné à l’Hôpital, il porte désormais un bracelet.'
      : 'Un ancien boulanger, sorti en pleine nuit, a été ramené chez lui en vingt minutes, grâce à son bracelet.'],
    ['Retour en classe', conteste(1, 1, 'Destination')
      ? 'Cherché à la Gare Sud, l’enfant au manteau rouge a été retrouvé aux Salines dès le lendemain. Il a repris les cours.'
      : 'Cherché au Port Ouest, l’enfant au manteau rouge a été retrouvé aux Salines au bout de trois jours. Il a repris les cours.'],
  ],
  3: conteste => [
    ['Logement', 'Un trois-pièces s’est libéré Rue Haute. Une famille, inscrite depuis quatre ans, y emménage lundi.'],
    conteste(2, 1, 'Patrimoine')
      ? ['Compte retrouvé', 'M. Moreau, retraité des Bassins, a récupéré ses 38 400 euros après neuf jours. Sa banque évoque « un examen de routine ».']
      : ['Compte introuvable', 'M. Moreau, retraité des Bassins, n’a plus accès à ses 38 400 euros depuis trois semaines. Sa banque évoque « une consolidation d’identité ».'],
    ['Conservatoire', `Le grand piano, restauré, sera joué dimanche. L’accordeur y a passé trois nuits. ${conteste(1, 3, 'Identité')
      ? 'L’architecte de la salle a quitté la ville. Elle demande que son nom ne soit pas imprimé.'
      : 'La salle portera le nom de son architecte, Inès Delmas, 41 ans, tuée chez elle par son ancien conjoint.'}`],
  ],
};
const insecables = t => t.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(/(\d) (?=\d)/g, '$1\u00a0').replace('M. ', 'M.\u00a0');

export function edition(career) {
  const ecrire = EDITIONS[career.poste];
  if (!ecrire) return null;
  const date = dateDuJeu(career.debut, career.poste, -3).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  // neuve : jamais refermée après lecture. La carte s'éclaire ; la lecture reste facultative.
  return { date, neuve: !career.releve.some(l => l.presse === date), breves: ecrire(contestes(career.releve)).map(([t, x]) => [t, insecables(x)]) };
}

export const POLICE = 'Newsreader, Georgia, serif';
const g = document.createElement('canvas').getContext('2d');
// Lignes de la carte au repos (volet 1) puis en lecture (volet 2), placées depuis le coin haut gauche de la plaque.
// large : largeur de la plaque ouverte et u : unité du monde, en pixels. Le texte garde ainsi sa taille sur tous les écrans.
export function mettreEnPage({ date, breves }, large, u) {
  const repos = (text, size, weight, tone, y, police) => ({ text, size, weight, tone, police, volet: 1, x: 0.12, y, al: 0 });
  const lignes = [
    repos('Presse', 0.1, 400, 1, 0.15), repos('L’Estacade, édition complète', 0.08, 400, 0.8, 0.266, POLICE),
  ];
  const mesurer = (t, taille, poids) => { g.font = `${poids} ${taille}px ${POLICE}`; return g.measureText(t).width; };
  const marge = 22, corps = 17, pas = 24;
  let y = 46, rang = 0;
  const poser = (text, taille, weight, tone, x, al = 0) =>
    lignes.push({ text, size: taille / u, weight, tone, police: POLICE, volet: 2, rang, x: x / u, y: y / u, al, large: mesurer(text, taille, weight) / u });
  poser('L’Estacade', 30, 500, 1, marge); poser(date[0].toUpperCase() + date.slice(1), 15, 400, 0.74, large - marge, 1);
  for (const [titre, texte] of breves) {
    y += pas + 12; rang++;
    poser(`${titre}.`, corps, 500, 1, marge);
    let x = marge + mesurer(`${titre}. `, corps, 500), ligne = '';
    for (const mot of texte.split(' ')) {
      const essai = ligne ? `${ligne} ${mot}` : mot;
      if (ligne && x + mesurer(essai, corps, 400) > large - marge) { poser(ligne, corps, 400, 0.94, x); y += pas; rang++; x = marge; ligne = mot; } else ligne = essai;
    }
    poser(ligne, corps, 400, 0.94, x);
  }
  return { lignes, rangs: rang, w: large / u, h: (y + 24) / u };
}
