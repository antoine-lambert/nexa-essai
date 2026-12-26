import { PIV } from './physics.js';
import { ORIGINES, CHOSES } from './dossiers.js';

const L = -0.65, R = 0.65, C = -0.31;
// Marge vide autour de chaque texte dans l'atlas, pour son relief.
const M = 0.012;
// Avancées de la fusion où les textes qui sautent ont disparu, puis réapparaissent.
const DEPART = 0.2, ARRIVEE = 0.88;
// La fiche : quatre champs, toujours au même endroit. À la fusion, elle devient un tableau : un relevé par colonne,
// et « Vu par », « Capté par » ou « Inscrit sur » ne sont plus que « Source ». De même, « Congé » et « Fermés » ne sont plus que « Durée »,
// et « Quoi » n'est plus que « Qui ».
// src : place dans le fragment ; dst : place dans la donnée consolidée, sur la ligne de base. al : 0 gauche, 1 droite.
// k : taille après la fusion ; « Dès le 28 sept. » se resserre un peu plus, pour tenir à deux par ligne.
// saut : à la fusion, le texte s'efface puis se regrave à sa nouvelle place, au lieu de glisser à travers les autres.
function layout(d) {
  const texte = (text, size, weight, tone, side, src, dst, o) => ({ text, size, weight, tone, side, src, dst, al: 0, a0: 1, a1: 1, ...o });
  const nom = (text, side, src, dst, o) => texte(text, 0.067, 400, 0.64, side, src, dst, o);
  const fiche = (side, [origine, source, valeur, quand, qui, quoi], ys) => {
    const A = side < 0, col = { al1: A ? 0 : 1 }, x = A ? C : R, efface = { a1: 0, saut: 1 };
    return [
      nom(quoi || d.champ, side, [L, ys[0]], [L, -0.225], A && !quoi ? {} : efface), texte(valeur, 0.112, 400, 1, side, [C, ys[0]], [x, -0.225], { ...col, k: 0.78 }),
      nom('Quand', side, [L, ys[1]], [L, -0.112], A ? {} : efface), texte(quand, 0.08, 400, 0.9, side, [C, ys[1]], [x, -0.112], { ...col, k: quand.startsWith('Dès') ? 0.84 : 0.9 }),
      nom(CHOSES.test(qui) ? 'Quoi' : 'Qui', side, [L, ys[2]], [L, 0.152], efface), texte(qui, 0.08, 400, 0.9, side, [C, ys[2]], [C, A ? 0.152 : 0.261], { k: 0.95, saut: 1 }),
      nom(ORIGINES[origine].dit, side, [L, ys[3]], [L, -0.003], efface), texte(source, 0.08, 400, 0.9, side, [C, ys[3]], [x, -0.003], { ...col, k: 0.9, saut: 1 }),
    ];
  };
  const apparait = { a0: 0, saut: 1 }, fixe = (x, y) => [[x, y], [x, y]];
  return [
    ...fiche(-1, d.a, [-0.418, -0.314, -0.218, -0.122]), ...fiche(1, d.b, [0.262, 0.366, 0.462, 0.558]),
    texte(d.decision || d.titre, 0.085, 500, 1, 0, ...fixe(L, -0.4), apparait), nom('Source', 0, ...fixe(L, -0.003), apparait), nom('Qui', 0, ...fixe(L, 0.152), apparait),
    ...(d.a[5] ? [nom(d.champ, 0, ...fixe(L, -0.225), apparait)] : []),
    nom(d.note[0], 0, ...fixe(L, 0.416), apparait), texte(d.note[1], 0.076, 400, 0.9, 0, ...fixe(C, 0.416), apparait),
  ];
}

// Surface unique : carte de profil ou espace de travail. Lignes : [texte, taille, graisse, ton, y],
// ou celles de la plaque Presse, déjà mises en page (volet).
const card = lines => lines.map(l => l.volet ? l : (([text, size, weight, tone, y]) =>
  ({ text, size, weight, tone, side: 0, src: [L, y + 0.35 * size], dst: [L, y + 0.35 * size], al: 0, a0: 1, a1: 1 }))(l));

export function createInk() {
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  let items = [];
  return {
    canvas: cv,
    // Dessine chaque texte sur sa ligne de l'atlas, deux fois plus fin que l'écran : une ligne inclinée reste nette.
    // joint : la jointure reste visible après la fusion, les lignes s'écartent pour lui laisser le passage.
    // limite : plus grande texture acceptée par l'appareil ; au-delà, l'atlas perd en finesse plutôt que de disparaître.
    build(content, unit, joint, limite = 4096) {
      items = Array.isArray(content) ? card(content) : layout(content);
      if (joint && !Array.isArray(content)) for (const i of items) i.dst = [i.dst[0], i.dst[1] + (i.dst[1] < 0.05 ? -0.06 : 0.08)];
      const haut = items.reduce((h, i) => h + i.size * 1.6 + 2 * M, 0), u = Math.min(unit * 2, (limite - 2 * items.length - 1) / haut);
      cv.width = Math.ceil(u * Math.max(1.5, ...items.map(i => (i.large || 0) + 4 * M)));
      cv.height = Math.ceil(haut * u + 2 * items.length);
      let y = 0;
      for (const i of items) {
        const police = t => { g.font = `${i.weight} ${t * u}px ${i.police || '"Hanken Grotesk", system-ui, sans-serif'}`; return g.measureText(i.text); };
        // Un texte trop long pour la tuile se resserre un peu plutôt que d'en toucher le bord.
        let m = police(i.size);
        if (m.width > 0.98 * u && i.src?.[0] === C) m = police(i.size *= 0.98 * u / m.width);
        const h = (i.size * 1.6 + 2 * M) * u, bord = m.actualBoundingBoxLeft;
        i.b = i.size * 1.15 + M; // de la ligne de base au haut de la bande, capitales centrées
        g.textBaseline = 'alphabetic'; g.fillStyle = `rgba(0,0,0,${i.tone})`;
        g.fillText(i.text, M * u + bord, y + i.b * u); // la première lettre s'aligne sur son trait, pas sur son blanc
        i.l = (m.actualBoundingBoxRight + bord) / u; i.w = i.l + 2 * M; i.h = h / u;
        i.uv = [0, y / cv.height, i.w * u / cv.width, (y + h) / cv.height]; i.pas = [u / cv.width, u / cv.height];
        y += h + 2;
      }
    },
    // g : 0 = fragments séparés, 1 = donnée consolidée. Chaque texte suit la matrice de sa pièce : il tourne et plie avec elle.
    // presse : coin de la plaque et opacité, pour chacun de ses deux volets.
    place({ A, B }, mats, g, vis, presse) {
      const mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, vx: (A.vx + B.vx) / 2, vy: (A.vy + B.vy) / 2 };
      const uni = mats[0].map((v, j) => (v + mats[1][j]) / 2);
      const at = (p, m, side, [x, y]) => [p.x + m[0] * x + m[1] * (y - side * PIV), p.y + side * PIV + m[2] * x + m[3] * (y - side * PIV)];
      return items.map(i => {
        if (i.volet) {
          const [x, y] = presse.coins[i.volet - 1];
          return { x: x + i.x - i.al * i.l - M, y: y + i.y - i.b, w: i.w, h: i.h, m: [1, 0, 0, 1], uv: i.uv, pas: i.pas, a: vis * presse.voir(i), vx: 0, vy: 0, relief: 1 };
        }
        const [p, n] = i.side < 0 ? [A, mats[0]] : i.side > 0 ? [B, mats[1]] : [mid, uni];
        // Un texte qui saute n'est visible qu'au départ et à l'arrivée ; les autres glissent, toujours lisibles.
        const e = i.saut ? (g < 0.5 ? 0 : 1) : g, mix = (a, b) => a + (b - a) * e;
        const src = at(p, n, i.side, i.src), dst = at(mid, uni, 0, i.dst), m = n.map((v, j) => mix(v, uni[j]));
        // Un texte qui glisse rejoint sa colonne avant sa ligne : il passe à côté des autres, pas dessus.
        const cote = Math.min(1, e * 1.4), k = mix(1, i.k ?? 1), x = -((i.al + ((i.al1 ?? i.al) - i.al) * cote) * i.l + M) * k, y = -i.b * k;
        const alpha = !i.saut ? 1 : g < 0.5 ? i.a0 * Math.max(0, 1 - g / DEPART) : i.a1 * Math.max(0, (g - ARRIVEE) / (1 - ARRIVEE));
        return {
          x: src[0] + (dst[0] - src[0]) * cote + m[0] * x + m[1] * y, y: mix(src[1], dst[1]) + m[2] * x + m[3] * y,
          w: i.w * k, h: i.h * k, corps: i.size * k, marge: M * k, m, uv: i.uv, pas: i.pas, a: alpha * vis, vx: p.vx, vy: p.vy,
          relief: (1 - 2 * g) ** 2, // en chemin, l'encre quitte la matière ; elle s'y reprend une fois arrivée
        };
      });
    },
  };
}
