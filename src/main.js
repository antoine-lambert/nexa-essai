import { createWorld, HX, HY, PIV } from './physics.js';
import { createGlass } from './glass.js';
import { apres, dateDuJeu, journee, priseDePoste, MOTIFS, ORIGINES } from './dossiers.js';
import { career, PAR_AVIS, SERIE } from './career.js';
import { edition, mettreEnPage } from './gazette.js';
import { createInk } from './ink.js';
import { MATERIALS } from './materials.js';
import { createSound } from './sound.js';
import { loadSettings, bindSettings } from './settings.js';

const $ = id => document.getElementById(id);
const canvas = $('scene'), panel = $('panneau'), hint = $('indice'), next = $('suivant');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cfg = loadSettings(), world = createWorld(cfg), sound = createSound(cfg), ink = createInk();
const { A, B } = world;
if (!(MATERIALS[career.finition]?.grade <= career.grade)) career.finition = 'givre';

let glass;
// Habille le plan de travail ; sur une matière sombre, l'interface passe en clair.
function dresser() { const m = MATERIALS[career.finition]; glass.table(m); document.body.classList.toggle('sombre', !!m.sombre); document.body.dataset.finition = career.finition; }
try { glass = createGlass(canvas); }
catch (e) { $('accueil').textContent = `Cet appareil ne peut pas afficher le prototype (${e.message}).`; throw e; }

let view, cssUnit = 1, cssC = [0, 0], quality = Math.min(devicePixelRatio || 1, 2);
let index = 0, phase = 'profil', leaving = false, raf = 0, last = 0;
let fusion = 0, reorg = 0, clear = 0, wave = -1, lockAge = 0, vis = 0, lift = 0;
const calmOn = () => cfg.calme || calm.matches;
// Carte de profil, puis espace de travail à ouvrir sur le poste.
const tile = { vis: 0, hold: 0, down: false, out: false, delay: 0 };
// Espace Presse, sur le poste : numero = l'édition du moment, lit = ouvert, ouvre = avancée de l'ouverture, vise = sous le doigt.
const presse = { numero: null, page: null, lit: false, ouvre: 0, vise: false, depuis: 0 };
const FINI = { nom: 'Fin de la version d’essai', dossiers: [], fini: true };
const journeeCourante = () => journee(career.debut, career.poste, career.jour, career.releve) || FINI;
let file = journeeCourante();
const CARTES = {
  profil: [['Profil d’agent', 0.075, 400, 0.68, -0.36], ['Agent 7-114', 0.16, 300, 1, -0.08], ['Qualification des risques', 0.085, 400, 0.78, 0.1], ['Grade 1', 0.075, 400, 0.68, 0.37]],
  poste: [['', 0.095, 400, 0.68, -0.34], ['Traitement', 0.19, 300, 1, -0.03], ['', 0.095, 400, 0.78, 0.2]],
};
const PROFIL = 'Maintenez le doigt sur votre profil', OUVRIR = 'Maintenez pour ouvrir';
const touch = { x: 0, y: 0, p: 0, id: null }, fingers = new Map();
// Contestation : resisted = le joueur a lutté contre l'aimant ; flagged = fragment déposé dans le réceptacle.
// place : avancée des consignes vers le vide laissé entre les fragments.
let resisted = false, flagged = null, apart = 0, toolOn = 0, place = 0, toolPiece = B, dull = 0, delay = 0;
const stats = { fusions: 0, separations: 0, valides: 0, anomalies: 0, fps: 0, slow: 0, n: 0, vib: '—' };

function layout() {
  const W = innerWidth, H = innerHeight, free = H - (panel.hidden ? 0 : panel.offsetHeight);
  // Les fragments au repos tiennent entre l'en-tête du dossier et la consigne du bas.
  const haut = 174, place = free - haut - 104;
  cssUnit = Math.min(W / 2, 230, panel.hidden ? place / 2.34 : free / 2.6);
  cssC = [W / 2, panel.hidden ? haut + place / 2 - 0.04 * cssUnit : free * 0.49];
  world.bounds.x = W / 2 / cssUnit; world.bounds.y = free / 2 / cssUnit;
  const q = quality;
  view = { w: Math.round(W * q), h: Math.round(H * q), cx: cssC[0] * q, cy: cssC[1] * q, unit: cssUnit * q };
  glass.resize(view);
  drawInk();
  wake();
}
function drawInk() {
  CARTES.profil[3][0] = `Grade ${career.grade}`;
  if (phase === 'poste') {
    file = journeeCourante();
    const faits = career.avis.length, n = file.dossiers.length - faits, s = n > 1 ? 's' : '';
    CARTES.poste[0][0] = file.fini ? file.nom : `Jour ${file.jour + 1} sur ${file.jours}`;
    CARTES.poste[2][0] = file.fini ? 'Aucun dossier à signer' : !n ? 'Bilan de la journée' : faits ? `${n} dossier${s} restant${s}` : `${n} dossier${s} à signer`;
    presenter(n);
  }
  presse.numero = phase === 'poste' ? edition(career) : null;
  $('presse').hidden = !presse.numero;
  let cartes = CARTES[phase];
  if (presse.numero) {
    presse.page = mettreEnPage(presse.numero, Math.min(innerWidth - 24, 460), cssUnit); cartes = [...cartes, ...presse.page.lignes];
    $('lecture').innerHTML = `<h2>L’Estacade, ${presse.numero.date}</h2>` + presse.numero.breves.map(([t, x]) => `<p>${t}. ${x}</p>`).join('');
  }
  ink.build(cartes || file.dossiers[index] || [], view.unit, MATERIALS[career.finition].ceramique, glass.limite); glass.setAtlas(ink.canvas); placeCard();
}
// Même forme à chaque poste : le changement de mission n'est pas annoncé. La consigne ne paraît que le tout premier jour.
function presenter(reste) {
  const fini = !!file.fini;
  $('service').hidden = $('but').hidden = fini; $('titre-poste').textContent = fini ? 'Bonjour' : file.nom;
  $('but').textContent = fini ? '' : reste ? file.but : 'Tous vos avis sont enregistrés.';
  $('premier').hidden = fini || !reste || file.poste > 1 || file.jour > 0;
  const [[jour], [nom], [dossiers]] = CARTES.poste;
  $('carte').setAttribute('aria-label', `${fini ? nom : `Ouvrir ${nom}`}, ${jour.toLowerCase()}, ${dossiers.toLowerCase()}`);
}
// Vrai bouton, transparent, posé sur la carte dessinée : utilisable au clavier et au lecteur d'écran.
function placeCard() {
  const s = cssUnit * (phase === 'poste' ? 0.8 : 1), b = $('carte').style, { y, carte } = etages(presse.lit ? 1 : 0);
  b.width = `${2 * HX * s}px`; b.height = `${2 * HY * s}px`; b.left = `${cssC[0] - HX * s}px`; b.top = `${cssC[1] + y * cssUnit - HY * s}px`;
  if (phase === 'poste') document.body.style.setProperty('--carte', `${cssC[1] + (etages(0).y - HY * 0.8) * cssUnit}px`);
  if (!carte) return;
  const p = $('presse'), [, cy, w, h] = carte.map(v => v * cssUnit);
  Object.assign(p.style, { width: `${2 * w}px`, height: `${2 * h}px`, left: `${cssC[0] - w}px`, top: `${cssC[1] + cy - h}px` });
  p.setAttribute('aria-expanded', String(presse.lit)); p.setAttribute('aria-label', presse.lit ? 'Refermer l’espace Presse' : `Ouvrir l’espace Presse, L’Estacade, ${presse.numero.date}${presse.numero.neuve ? ', nouvelle édition' : ''}`);
  // Un numéro jamais lu entoure sa carte d'un halo bleu ; sans animations, il reste allumé.
  p.classList.toggle('neuve', presse.numero.neuve && !presse.lit); p.classList.toggle('fixe', calmOn());
  $('lecture').hidden = !presse.lit;
}
// Les deux cartes du poste, en unités du monde : Traitement d'abord, Presse en bande fine dessous. En s'ouvrant (e : 0 à 1),
// Presse grandit vers le haut et fait remonter Traitement, à écart constant.
function etages(e) {
  if (phase !== 'poste') return { y: 0 };
  const hx = HX * 0.8, hy = HY * 0.8, jeu = 0.07, hb = 0.17;
  // Au centre, ou un peu plus haut si l'écran est court : les finitions, à 200 px du bas, restent dégagées.
  // La place est la même avec ou sans Presse : son arrivée ne déplace pas Traitement.
  const repos = Math.min(0, (innerHeight - 216 - cssC[1]) / cssUnit - hy - jeu - 2 * hb);
  if (!presse.numero) return { y: repos };
  const { w, h } = presse.page, mix = (a, b) => a + (b - a) * e;
  const haut = (60 - cssC[1]) / cssUnit, libre = (innerHeight - 80) / cssUnit - h - jeu - 2 * hy, cime = haut + Math.max(0, libre / 2);
  return { y: mix(repos, cime + hy), carte: [0, mix(repos + hy + jeu + hb, cime + 2 * hy + jeu + h / 2), mix(hx, w / 2), mix(hb, h / 2)] };
}
function setPhase(p) { phase = p; document.body.dataset.phase = p; }

// File de dossiers
let releve = [];
let since = 0, seps = 0;
function show() {
  const d = file.dossiers[index];
  $('nom').textContent = d.qui; $('fiche').textContent = d.fiche ? `, ${d.fiche}` : '';
  $('signe').textContent = d.signe ? `Signalement : ${d.signe}` : d.avant ? `Dossier précédent : ${d.avant}` : ''; $('fait').textContent = d.fait || '';
  const [, code, reste] = d.mission.match(/^([A-Z]-\d+), (.+)/) || [null, '', d.mission];
  $('mission').textContent = reste[0].toUpperCase() + reste.slice(1); $('code').textContent = code;
  $('confiance').textContent = `${d.decision ? 'Décision de Nexa, confiance' : 'Confiance'} ${d.confiance} %`;
  $('decision').textContent = d.decision || 'S’agit-il de la même personne ?';
  if (!said) say(rappel());
  $('file').innerHTML = file.dossiers.map((_, i) => `<i class="${releve[i] ? releve[i].decision : i === index ? 'encours' : ''}"></i>`).join('');
  $('file').classList.toggle('serre', file.dossiers.length > 6);
  $('file').setAttribute('aria-label', `Dossier ${index + 1} sur ${file.dossiers.length}`);
  document.body.classList.remove('passage');
  since = performance.now(); seps = 0;
}
// La consigne ouvre chaque journée ; le premier jour, elle revient à chaque dossier.
const consigne = () => file.dossiers[index].decision ? 'Rapprochez pour valider, écartez sinon' : 'Rapprochez les deux fragments';
const CONTESTER = 'Maintenez le fragment à l’écart pour contester';
const premierJour = () => file.poste === 1 && file.jour === 0, rappel = () => premierJour() ? consigne() : '';
// Le temps passé hors du jeu ne compte pas.
let absent = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) absent = performance.now(); else since += performance.now() - absent; });
function close(decision) {
  releve[index] = { dossier: file.dossiers[index].nom, decision, secondes: Math.round((performance.now() - since) / 1000), separations: seps, ...(motif && { motif }) };
  motif = null;
  if (!file.zero) career.noter(releve[index]);
  $('file').children[index].className = decision;
  document.body.classList.add('passage');
}
// Étapes différées d'un écran ; un appui les joue toutes d'un coup, sans bruit.
let timers = [], muet = false;
const later = (f, ms) => { const e = { f, id: setTimeout(() => { e.f = null; f(); }, calmOn() ? Math.min(ms, 300) : ms) }; timers.push(e); };
const annuler = () => { timers.forEach(e => clearTimeout(e.id)); timers = []; };
function presser() {
  const reste = timers.filter(e => e.f); annuler();
  muet = true; reste.forEach(e => e.f()); muet = false;
}
document.addEventListener('pointerdown', () => { if (phase === 'fin' || phase === 'prise') presser(); });
function gradeBar({ grade, part }, animate) {
  const bar = $('barre');
  if (!animate) { bar.style.transition = 'none'; bar.style.width = `${part}%`; void bar.offsetWidth; bar.style.transition = ''; } else bar.style.width = `${part}%`;
  $('g1').textContent = `Grade ${grade}`; $('g2').textContent = grade < 7 ? `Grade ${grade + 1}` : '';
}
// Première connexion seulement : trois phrases, puis le dossier zéro.
function accueillir() {
  annuler();
  file = priseDePoste(career.debut); index = 0; setPhase('prise'); say('');
  const pas = [...$('prise').querySelectorAll('.pas')];
  pas.forEach(p => p.classList.remove('la'));
  // La mention du sujet vient avec le bouton : personne ne commence sans avoir pu la lire.
  pas.forEach((p, i) => later(() => p.classList.add('la'), 500 + Math.min(i, 3) * 1500));
  wake();
}
function finish() {
  if (file.zero) { career.prise = releve[0].decision; arrive(); return; }
  setPhase('fin'); say('');
  const r = career.terminer(apres(file.poste, file.jour)), s = releve.reduce((t, d) => t + d.secondes, 0);
  // La première semaine finie, le poste gagne l'espace Presse ; c'est dit une fois, comme un avantage. Ensuite, chaque semaine annonce son numéro.
  const espace = file.derniere && !!edition(career); $('ouverture').hidden = !espace; $('fin').classList.toggle('espace', espace);
  $('ouverture').textContent = file.poste === 1 ? 'Votre poste s’agrandit. L’espace Presse est ouvert.' : 'Une nouvelle édition de L’Estacade vous attend.';
  $('titre-fin').textContent = file.derniere ? 'Semaine terminée' : `Jour ${file.jour + 1} sur ${file.jours} terminé`;
  $('bilan').textContent = file.derniere ? `${file.total} dossiers cette semaine` : `${r.total} dossiers traités en ${s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`}`;
  $('score').textContent = `${r.fiabilite} %`;
  const signe = n => (n < 0 ? '\u2212' : '+') + Math.abs(n);
  const ligne = (nom, avis, pts, cl = '') => `<li class="pas ${cl}"><span>${nom}</span><span>${avis}</span><b>${signe(pts)}</b></li>`;
  $('avis').innerHTML = releve.map(d => d.decision === 'valide' ? ligne(d.dossier, 'En accord', PAR_AVIS) : ligne(d.dossier, 'Divergent', -PAR_AVIS, 'ouvert')).join('')
    + (r.accords === r.total ? ligne('Série complète', '', SERIE) : '');
  const bande = $('avis'); bande.scrollTop = 0; bords();
  $('promo').textContent = ''; $('gain').textContent = signe(r.gain);
  // La pile garde la même hauteur quel que soit le nombre de dossiers ; un avis divergent y creuse un vide net.
  let z = 0;
  const pile = $('pile'), etages = releve.map(d => { const e = z; z += d.decision === 'valide' ? 1 : 2; return e; });
  pile.className = ''; pile.style.setProperty('--p', `${Math.min(12, 50 / Math.max(1, etages.at(-1)))}px`);
  pile.innerHTML = releve.map((d, n) => `<i class="${d.decision}" style="--z:${etages[n]}"></i>`).join('');
  gradeBar(r.avant);
  // Le bilan se dévoile de haut en bas : chaque avis et ses points, la fiabilité, puis le grade.
  relever();
  const pas = [...$('fin').querySelectorAll('.pas')], fin = [...pas.splice(-2), $('registre')];
  [...pas, ...fin].forEach(p => p.classList.remove('la'));
  let t = 600;
  for (const [n, p] of pas.entries()) {
    later(() => {
      p.classList.add('la');
      // Une plaque par dossier signé ; un avis divergent laisse un vide, et la pile ne se soude pas.
      if (n < r.total) pile.children[n].classList.add('la'); else if (n === r.total && r.accords === r.total) pile.className = 'bloc';
      if (p.tagName === 'LI') bande.scrollTo({ top: p.offsetTop + p.offsetHeight - bande.clientHeight, behavior: muet || calmOn() ? 'auto' : 'smooth' });
      if (!muet && p.tagName === 'LI' && !p.classList.contains('ouvert')) { sound.contact(); vibrate(cfg.vibration && Math.round(cfg.vibration * 0.3)); }
    }, t);
    t += p.tagName === 'LI' ? 220 : 480;
  }
  later(() => gradeBar(r.promu ? { ...r.avant, part: 100 } : r.apres, true), t);
  later(() => {
    if (r.promu) {
      startWave(0, 0.45, HX, 0.05); sound.validate(); vibrate(cfg.vibration && [Math.round(cfg.vibration * 0.5), 60, cfg.vibration]);
      // La barre se vide, puis repart avec les points en trop : sans ce retour à zéro, elle semble bloquée.
      gradeBar({ ...r.apres, part: 0 }); gradeBar(r.apres, true);
      const gain = Object.values(MATERIALS).find(m => m.grade === r.apres.grade);
      $('promo').textContent = `Grade ${r.apres.grade}. ${gain ? `Finition débloquée\u00a0: ${gain.nom}` : 'Félicitations'}`;
      wake();
    }
    fin.forEach(p => p.classList.add('la'));
  }, t + 1150);
}
// Relevé de vos avis : tout ce que l'agent a signé ou contesté, le plus récent d'abord. Il ne dit jamais qui avait raison.
const registre = $('registre'), tirette = $('tirette');
function relever() {
  deplier(false);
  const avis = career.releve.filter(a => a.decision), jours = [...new Set(avis.map(a => `${a.poste}.${a.jour}`))].reverse();
  $('lignes').innerHTML = jours.map(cle => {
    const [poste, jour] = cle.split('.').map(Number), dossiers = journee(career.debut, poste, jour - 1, career.releve)?.dossiers || [];
    const lignes = avis.filter(a => a.poste === poste && a.jour === jour).map(a => {
      const d = dossiers.find(x => x.nom === a.dossier), signe = a.decision === 'valide';
      return d ? `<article><b>${d.decision}</b><span>${signe ? 'Signé' : 'Contesté'}</span><span>${signe ? d.mesure : 'Nouvel examen sous 48 h'}</span><span>${a.secondes} s</span></article>` : '';
    }).join('');
    const date = dateDuJeu(career.debut, poste, jour - 1).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    return lignes && `<h2>${date[0].toUpperCase() + date.slice(1)}</h2>${lignes}`;
  }).join('');
}
function deplier(on) {
  if (on) $('lignes').scrollTop = 0;
  registre.classList.toggle('ouvert', on); registre.classList.remove('tire'); registre.style.transform = '';
  tirette.setAttribute('aria-expanded', String(on));
}
// La languette suit le doigt ; un simple appui l'ouvre ou la referme.
let tire = null, glisse = false;
tirette.addEventListener('pointerdown', e => {
  const h = registre.offsetHeight - tirette.offsetHeight; glisse = false;
  tirette.setPointerCapture(e.pointerId); tire = { y: e.clientY, d: 0, h, de: registre.classList.contains('ouvert') ? 0 : h };
});
tirette.addEventListener('pointermove', e => {
  if (!tire) return;
  tire.d = e.clientY - tire.y;
  if (!glisse && Math.abs(tire.d) < 6) return;
  glisse = true; registre.classList.add('tire');
  registre.style.transform = `translateY(${Math.min(tire.h, Math.max(0, tire.de + tire.d))}px)`;
});
for (const type of ['pointerup', 'pointercancel']) tirette.addEventListener(type, () => {
  if (tire && glisse) { deplier(tire.de ? tire.d < -40 : tire.d < 40); sound.contact(); }
  tire = null;
});
tirette.addEventListener('click', e => { if (glisse && e.detail) return; deplier(!registre.classList.contains('ouvert')); sound.contact(); });
document.addEventListener('pointerdown', e => { if (!registre.contains(e.target)) deplier(false); });
// La bande du bilan montre cinq lignes ; ses bords s'estompent là où elle continue.
function bords() {
  const b = $('avis');
  b.style.setProperty('--h', b.scrollTop > 4 ? '24px' : '0px');
  b.style.setProperty('--b', b.scrollTop + b.clientHeight < b.scrollHeight - 4 ? '24px' : '0px');
}
$('avis').addEventListener('scroll', bords);
// Reprend la journée là où l'agent l'a laissée.
function begin() {
  releve = file.zero ? [] : [...career.avis]; index = releve.length;
  if (index >= file.dossiers.length) { index--; finish(); drawInk(); wake(); return; }
  setPhase('traitement');
  world.reset(); drawInk(); show(); say(consigne()); wake();
}

function vibrate(ms) {
  if (!ms) return;
  stats.vib = navigator.vibrate ? (navigator.vibrate(ms) ? 'active' : 'refusée par le navigateur') : 'absente';
}

world.onLock = force => {
  stats.fusions++; startWave((A.x + B.x) / 2, (A.y + B.y) / 2, 0.001, 0.001, 0.45 + 0.65 * force); lockAge = 0;
  sound.tension(0); sound.lock(force); vibrate(Math.round(cfg.vibration * (0.4 + 0.9 * force)));
  resisted = false; flagged = null; apart = 0;
  say(stats.valides && !premierJour() ? 'Maintenez pour signer' : 'Maintenez pour signer, ou tirez pour séparer');
  // Réunir les fragments annule la contestation en cours, motif compris.
  askMotif(false); offer('Signer', true); report();
};
world.onBreak = () => { stats.separations++; seps++; wave = -1; sound.release(); resisted = true;
  say(stats.anomalies ? '' : CONTESTER); offer(); report(); };

// Contester demande de se justifier ; signer, non.
let motif = null;
function askMotif(on) { motif = null; $('motifs').classList.toggle('visible', on); if (on) next.classList.remove('fort'); }
$('motifs').innerHTML = MOTIFS.map(m => `<button type="button">${m}</button>`).join('');
$('motifs').addEventListener('click', e => {
  if (!flagged || leaving || e.target.tagName !== 'BUTTON') return;
  const choix = e.target.textContent;
  askMotif(false); motif = choix;
  say(`Motif : ${choix}`); offer('Contester');
});

// Bouton du bas : simple texte pour contester. Pour signer, on appuie sur la pièce ; le bouton « Signer »
// n'apparaît alors qu'au clavier, et reste accessible au lecteur d'écran.
function offer(label, strong) {
  next.classList.toggle('visible', !!label);
  if (label) { next.textContent = label; next.classList.toggle('fort', !!strong); next.classList.toggle('geste', label === 'Signer'); }
}

// Signature : appui maintenu sur la donnée consolidée. Relâcher annule ; bouger, c'est tirer.
let appui = null, sceau = 0, lueur = 1, cap = [0, 1];
function appuyer(x, y) {
  const dx = x - (A.x + B.x) / 2, dy = (y - (A.y + B.y) / 2) * 1.4, l = Math.hypot(dx, dy);
  appui = { x, y }; cap = l > 0.08 ? [dx / l, dy / l] : [0, 1];
}
function signer() {
  if (leaving || !world.locked) return;
  fingers.forEach(p => world.release(p)); fingers.clear(); touch.id = null; appui = null;
  // Dernière compression, onde, puis la plaque part se ranger dans la file.
  stats.valides++; sound.validate(); vibrate(cfg.vibration && [Math.round(cfg.vibration * 0.5), 60, cfg.vibration]);
  world.vSquash += 1.3; startWave((A.x + B.x) / 2, (A.y + B.y) / 2, HX, HY); delay = calmOn() ? 0.15 : 0.25;
  close('valide');
  const { mesure } = file.dossiers[index];
  if (file.zero) say(mesure); else annoncer('Suite donnée à votre avis', mesure);
  leaving = true; offer(); report(); wake();
}

// La suite n'apparaît qu'une fois l'avis enregistré, au centre, quand les pièces s'en vont.
// repit : temps qui lui est laissé, seule à l'écran, avant le dossier suivant. Un appui l'abrège.
let repit = 0, annonce = false;
function annoncer(titre, texte) {
  $('suite').firstElementChild.textContent = titre; $('effet').textContent = texte;
  annonce = true; repit = calmOn() ? 1.7 : 1.45; say('');
}
let said = '';
function say(t) { if (t !== said) { said = t; hint.textContent = t; } }
function report() {
  if (panel.hidden) return;
  $('mesures').textContent = `Fusions : ${stats.fusions}. Séparations : ${stats.separations}. Validations : ${stats.valides}. Anomalies : ${stats.anomalies}. Fluidité : ${stats.fps || '—'} images/s, netteté × ${quality}. Vibration : ${stats.vib}.`;
}

// Gestes
const toWorld = e => [(e.clientX - cssC[0]) / cssUnit, (e.clientY - cssC[1]) / cssUnit];
canvas.addEventListener('pointerdown', e => {
  sound.unlock();
  if (leaving) repit = 0;
  if (phase !== 'traitement' || leaving) return;
  const [x, y] = toWorld(e), p = world.pick(x, y);
  if (!p) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
  if (flagged === p) { flagged = null; resisted = true; offer(); askMotif(false); say(''); }
  if (world.locked && !fingers.size) appuyer(x, y); else appui = null;
  world.grab(p, x, y); fingers.set(e.pointerId, p);
  Object.assign(touch, { x, y, id: e.pointerId });
  sound.contact(); wake();
});
canvas.addEventListener('pointermove', e => {
  const p = fingers.get(e.pointerId);
  if (!p || !p.held) return;
  const [x, y] = toWorld(e);
  p.held.x = x; p.held.y = y;
  if (appui && Math.hypot(x - appui.x, y - appui.y) > 0.07) appui = null;
  if (touch.id === e.pointerId) { touch.x = x; touch.y = y; }
  wake();
});
const drop = e => {
  const p = fingers.get(e.pointerId);
  if (!p) return;
  fingers.delete(e.pointerId); world.release(p); appui = null;
  if (!world.locked && p === toolPiece && toolOn > 0.5 && world.overSocket(p)) {
    flagged = p; world.dock(p); sound.dock(); stats.anomalies++;
    say('Motif de l’anomalie'); offer(); askMotif(true); report();
  }
  if (touch.id === e.pointerId) touch.id = null;
  wake();
};
canvas.addEventListener('pointerup', drop);
canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('contextmenu', e => e.preventDefault());

// Boucle : elle s'arrête d'elle-même quand plus rien ne bouge.
function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
const ramp = (v, to, dur, dt) => v < to ? Math.min(to, v + dt / dur) : Math.max(to, v - dt / dur);
const s3 = t => t * t * (3 - 2 * t);

// L'onde vit indépendamment des écrans : elle finit toujours sa course hors du cadre.
const WAVE_SPEED = 2.4;
let front = [0, 0, 0, 0], waveEnd = 1, waveForce = 1;
function startWave(x, y, hx = 0.001, hy = 0.001, force = 1) {
  front = [x, y, hx, hy]; wave = 0; waveForce = force;
  waveEnd = Math.hypot(world.bounds.x + Math.abs(x) - hx, world.bounds.y + Math.abs(y) - hy) + 0.35;
}
function stepWave(dt) {
  if (wave < 0) return;
  wave += dt;
  if (calmOn() || wave * WAVE_SPEED > waveEnd) wave = -1;
}
const waveState = () => ({ front, force: waveForce, reach: [wave < 0 ? 0 : wave * WAVE_SPEED, waveEnd] });

const FLAT = [0, 0.1, 0.01, 0.005, 1, 0], NEUTRE = [0.93, 0.93, 0.915];
function tileFrame(dt) {
  const slow = calmOn(), profil = phase === 'profil';
  // Maintenir engage l'agent : se connecter, ouvrir son travail, signer. Tout part au bout du geste, sans relâcher.
  if (!tile.out && (profil || !file.fini)) {
    const tenu = tile.down && !presse.vise;
    tile.hold = ramp(tile.hold, tenu ? 1 : 0, tenu ? (slow ? 0.3 : 0.85) : 0.35, dt);
    if (tile.hold === 1) entrer();
  }
  tile.delay = Math.max(0, tile.delay - dt);
  const to = tile.out && !tile.delay ? 0 : 1;
  tile.vis = ramp(tile.vis, to, slow ? 0.15 : tile.out ? 0.45 : 0.65, dt);
  if (tile.out && tile.vis === 0) {
    touch.p = 0; touch.id = null; lire(false); presse.ouvre = 0;
    if (!profil) begin(); else if (career.prise) arrive(); else accueillir();
    return false;
  }
  if (tile.vis > 0 || !tile.out) presse.ouvre = ramp(presse.ouvre, presse.lit ? 1 : 0, slow ? 0.15 : presse.lit ? 0.62 : 0.45, dt);
  stepWave(dt);
  touch.p = ease(touch.p, tile.down ? 1 : 0, tile.down ? 26 : 12, dt);
  if (touch.p < 0.002) touch.p = 0;
  // Le profil s'élève et se résorbe ; l'espace de travail s'ouvre depuis sa propre surface.
  const e = s3(tile.vis), base = profil ? 1 : 0.8;
  const s = slow ? base : base * (tile.out ? (profil ? 1 : 1 + 0.45 * (1 - e)) : 0.93 + 0.07 * e) * (1 - 0.018 * (presse.vise ? 0 : touch.p));
  const o = presse.ouvre, { y: yT, carte } = etages(slow ? +presse.lit : s3(o)), y = yT + (profil && tile.out && !slow ? -0.4 * (1 - e) : 0);
  let volets;
  if (carte) {
    carte[1] += HY * (s - base); // Traitement s'ouvre : Presse s'écarte d'autant
    const haut = carte[1] - carte[3];
    if (presse.vise && !slow) { carte[2] -= 0.012 * touch.p; carte[3] -= 0.012 * touch.p; }
    const { w, rangs } = presse.page;
    volets = {
      coins: [[-carte[2], carte[1] - carte[3]], [-w / 2, haut]],
      // Le volet fermé s'efface d'abord ; les lignes de l'édition se gravent ensuite, de haut en bas.
      voir: i => Math.min(1, Math.max(0, i.volet === 1 ? 1 - o / 0.3 : (o - 0.55 - 0.25 * i.rang / rangs) / 0.2)),
    };
  }
  const A = { x: 0, y: y + PIV * (1 - s), vx: 0, vy: 0 }, B = { x: 0, y: y - PIV * (1 - s), vx: 0, vy: 0 }, m = [s, 0, 0, s];
  glass.draw({
    ...waveState(), A, B, mats: [m, m], k: 0, fusion: 1, vis: e, lift: 0, wave: -1, tension: 0, dull: 0, seam: FLAT, joint: 0, teintes: [NEUTRE, NEUTRE],
    sock: { x: 0, y: 9, z: 0 }, mat: MATERIALS[career.finition], clear: s3(tile.hold),
    touch: { ...touch, p: touch.p * (slow ? 0.3 : 1) }, items: ink.place({ A, B }, [m, m], 1, s3(Math.max(0, tile.vis * 1.6 - 0.6)), volets), carte,
  });
  return tile.vis !== to || presse.ouvre !== +presse.lit || tile.delay > 0 || tile.out || wave >= 0 || touch.p > 0 || tile.hold > 0;
}
function connect() {
  if (phase !== 'profil' || tile.out) return;
  Object.assign(tile, { hold: 1, down: false, out: true, delay: calmOn() ? 0 : 0.4 }); startWave(0, 0, HX, HY); say('');
  Promise.resolve(sound.unlock()).then(() => sound.validate()); vibrate(cfg.vibration && Math.round(cfg.vibration * 0.6));
  wake();
}
function arrive() {
  annuler(); lire(false); presse.ouvre = 0;
  setPhase('poste'); showFinitions(); Object.assign(tile, { vis: 0, hold: 0, down: false, out: false, delay: 0 });
  $('jour').textContent = dateDuJeu(career.debut, career.poste, career.jour).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  drawInk();
  say(file.fini ? 'La suite est en préparation' : OUVRIR); wake();
}
// Finitions du poste, une de plus à chaque grade.
// Sur le poste : celles qui sont débloquées, sans leur nom. Dans les réglages : toutes, à tout moment.
const choix = [$('finitions'), $('finitions-r')];
function showFinitions() {
  const toutes = Object.entries(MATERIALS).sort((a, b) => a[1].grade - b[1].grade);
  const suivante = toutes.find(([, m]) => m.grade > career.grade)?.[1];
  const bouton = ([k, m]) => { const libre = m.grade <= career.grade;
    return `<button type="button" class="${k}" data-f="${k}" aria-label="${m.nom}${libre ? '' : `, grade ${m.grade}`}" aria-pressed="${k === career.finition}"${libre ? '' : ' disabled'}></button>`; };
  choix[0].hidden = career.grade < 2;
  choix[0].innerHTML = toutes.filter(([, m]) => m.grade <= career.grade).map(bouton).join('');
  choix[1].innerHTML = `<p>Finition : ${MATERIALS[career.finition].nom}</p>` + toutes.map(bouton).join('') + (suivante ? `<p>Grade ${suivante.grade} : ${suivante.nom}</p>` : '');
}
choix.forEach(zone => zone.addEventListener('click', e => {
  const f = e.target.dataset.f;
  if (!f || f === career.finition || (phase === 'poste' && tile.out)) return;
  career.finition = f; dresser(); drawInk(); showFinitions(); sound.contact();
  zone.querySelector(`[data-f=${f}]`).focus({ preventScroll: true });
  if (phase === 'poste') startWave(0, etages(presse.lit ? 1 : 0).y, HX * 0.8, HY * 0.8);
  wake();
}));
// Ouvre ou referme l'espace Presse. Le relevé d'essai garde le temps de lecture.
function lire(on) {
  if (presse.lit === on) return;
  presse.lit = on; document.body.classList.toggle('lecture', on);
  if (on) presse.depuis = performance.now(); else career.lire({ presse: presse.numero.date, secondes: Math.round((performance.now() - presse.depuis) / 1000) });
  // Refermé, le numéro n'est plus nouveau : la carte se redessine.
  if (!on && phase === 'poste') drawInk(); else placeCard();
  wake();
}
function openSpace() {
  if (phase !== 'poste' || tile.out || file.fini) return;
  Object.assign(tile, { hold: 1, down: false, out: true, delay: 0 }); startWave(0, etages(presse.lit ? 1 : 0).y, HX * 0.8, HY * 0.8); say('');
  Promise.resolve(sound.unlock()).then(() => sound.contact()); wake();
}

// Pièce consolidée mise à l'échelle autour de son centre ; place donne une autre position.
function plaque(s, sy, place) {
  const mats = [A, B].map(p => { const [a, b, c, d] = world.matrix(p); return [a * s, b * sy, c * s, d * sy]; });
  const [a, b] = [A, B].map((p, i) => {
    const [x, y] = place ? place(p) : [p.x, p.y], v = place ? 0 : 1;
    return { x, y: y + (i ? -1 : 1) * PIV * (1 - sy), vx: p.vx * v, vy: p.vy * v };
  });
  return { mats, A: a, B: b };
}
// La plaque signée rapetisse jusqu'à sa place dans la file, en haut de l'écran.
function envol(q) {
  const r = $('file').children[index].getBoundingClientRect(), e = s3(q), mix = (a, b) => a + (b - a) * e;
  const x = (r.left + r.width / 2 - cssC[0]) / cssUnit, y = (r.top + r.height / 2 - cssC[1]) / cssUnit;
  return plaque(mix(1, r.width / (2 * HX * cssUnit)), mix(1, r.height / (2 * HY * cssUnit)), p => [mix(p.x, x), mix(p.y, y)]);
}

function frame(now) {
  raf = 0;
  const raw = last ? (now - last) / 1000 : 1 / 60, dt = Math.min(Math.max(raw, 0.001), 0.033);
  if (last) measure(raw);
  last = now;
  if (CARTES[phase]) { if (tileFrame(dt) && !raf) raf = requestAnimationFrame(frame); return; }

  const slow = calmOn();
  world.souplesse = slow ? 0.2 : 1;
  world.advance(dt);
  if (world.locked) {
    lockAge += dt;
    // La jointure se rouvre à mesure que l'on tire dessus.
    const strain = s3(Math.min(1, Math.max(0, (world.sep - 0.08) / 0.6)));
    fusion = ease(fusion, lockAge > 0.09 ? 1 - strain : 0, strain > 0.02 ? 22 : 7, dt);
    // Le givre se retire du joint vers les bords, et revient si l'on tire.
    if (lockAge > 0.12) clear = ramp(clear, 1 - strain, strain > 0.02 ? 0.3 : 0.9, dt);
    if (lockAge > 0.16) reorg = ramp(reorg, 1 - strain, slow ? 0.2 : 0.65, dt);
  } else {
    fusion = ease(fusion, 0, 30, dt); clear = ramp(clear, 0, 0.35, dt); reorg = ramp(reorg, 0, slow ? 0.15 : 0.28, dt);
  }
  if (leaving && world.locked) lueur = ramp(lueur, 0, 0.35, dt);
  else {
    if (!world.locked || world.sep > 0.5) appui = null;
    // La signature n'avance qu'une fois la donnée consolidée entièrement écrite.
    sceau = ramp(sceau, appui && reorg > 0.95 ? 1 : 0, appui ? (slow ? 0.3 : 0.8) : 0.25, dt);
    if (sceau === 1) signer();
  }
  stepWave(dt);
  const heldNow = !world.locked && !leaving && (A.held ? A : B.held ? B : null);
  if (heldNow && !(A.held && B.held)) {
    if (world.tension > 0.25) resisted = true;
    // Le réceptacle vient plus vite si le joueur a déjà lutté contre l'attraction.
    apart = world.dist > cfg.portee ? apart + dt * (resisted ? 3 : 1) : 0;
    if (toolOn === 0) toolPiece = heldNow;
  } else apart = 0;
  let wantTool = flagged ? 1 : apart > 1.2 && heldNow === toolPiece ? 1 : 0;
  // Le creux apparu, le fragment libre reprend sa place : le vide s'ouvre pour la consigne.
  if (wantTool && !flagged && toolOn === 0) world.rest();
  toolOn = ramp(toolOn, leaving && !world.locked ? vis : wantTool, 0.4, dt);
  dull = ease(dull, world.locked ? 0 : flagged ? 1 : Math.max(toolOn, resisted ? 0.55 : 0), world.locked ? 14 : 5, dt);
  delay = Math.max(0, delay - dt);
  vis = ramp(vis, phase === 'traitement' && !(leaving && !delay) ? 1 : 0, slow ? 0.15 : leaving ? (world.locked ? 0.5 : 0.7) : 0.6, dt);
  document.body.classList.toggle('suite', leaving && annonce && vis < (world.locked ? 0.6 : 0.3));
  if (leaving && vis === 0 && !(repit = Math.max(0, repit - dt))) {
    leaving = annonce = false; world.reset();
    if (index + 1 < file.dossiers.length) { index++; drawInk(); show(); } else finish();
    fusion = reorg = clear = toolOn = place = dull = sceau = wantTool = 0; lueur = 1; resisted = false; flagged = null;
  }
  const held = A.held || B.held;
  touch.p = ease(touch.p, touch.id !== null ? 1 : 0, touch.id !== null ? 26 : 12, dt);
  if (touch.p < 0.002) touch.p = 0;
  lift = ease(lift, held && !world.locked ? 1 : 0, 12, dt);
  // Un très court délai évite d'allumer le bord quand on veut seulement tirer.
  const avance = Math.max(0, (sceau - 0.12) / 0.88), enfonce = s3(avance) * lueur;
  sound.tension(world.locked ? (appui ? avance : 0) : held ? world.tension : 0);

  const vole = leaving && world.locked && !slow && !delay;
  const pose = vole ? envol(1 - vis) : plaque(1 - 0.035 * enfonce, 1 - 0.035 * enfonce), mats = pose.mats;
  // Les bords se tendent l'un vers l'autre sans jamais se toucher avant le déclic.
  const k = world.locked ? 0 : Math.min(0.75 * world.tension * cfg.deformation * world.souplesse, 0.9);
  const sock = world.socket(toolPiece);
  // Dépôt manqué : la consigne revient, tant que l'agent n'a jamais réussi à contester.
  if (wantTool && heldNow && !flagged) say('Déposez-le dans le creux pour signaler une anomalie');
  else if (said.startsWith('Déposez')) say(stats.anomalies ? '' : CONTESTER);
  // Consigne et motifs prennent place dans le vide laissé entre les deux fragments.
  const loge = phase === 'traitement' && (!!wantTool || (!world.locked && said === CONTESTER)), pied = $('indice').parentElement.style, bloc = $('objectif').style;
  document.body.classList.toggle('ecart', loge); place = ramp(place, loge ? 1 : 0, 0.25, dt);
  // Le milieu du vide suit les fragments, sans dépasser la position qu'ils ont une fois déposés.
  const haut = Math.max(A.y, world.socket(A).y + PIV), bas = Math.min(B.y, world.socket(B).y - PIV);
  const vide = cssC[1] + ((haut + bas) / 2 + 0.04) * cssUnit + (flagged ? 0 : 27), e = s3(place);
  if (loge) { pied.setProperty('--m', `${vide + 20}px`); pied.setProperty('--o', s3(Math.min(1, Math.max(0, (bas - haut - 0.35) / 0.2)))); }
  // Si l'on ramène les fragments l'un vers l'autre après un dépôt, motifs et décision s'effacent avant d'être touchés.
  const jeu = loge && flagged ? (bas - haut) * cssUnit : 999;
  document.body.classList.toggle('serre', jeu < 140);
  // La décision suit le milieu du vide et s'efface avant que les fragments ne la touchent ; si l'on conteste, elle reste au-dessus de la consigne et des motifs.
  bloc.setProperty('--y', `${(cssC[1] + ((A.y + B.y) / 2 + 0.04) * cssUnit) * (1 - e) + (vide - 54) * e}px`);
  document.body.style.setProperty('--c', `${cssC[1] + 0.08 * cssUnit}px`);
  bloc.opacity = s3(Math.min(1, Math.max(0, (jeu - 120) / 25))) * s3(Math.max(0, vis * 1.5 - 0.5)) * s3(Math.min(1, Math.max(0, (B.y - A.y - 0.5) / 0.25)));
  // Un fragment tiré ou déposé en haut peut recouvrir l'en-tête : il s'efface alors.
  const cime = Math.min(A.y - PIV, toolOn > 0 && toolPiece === A ? sock.y : 0);
  document.body.classList.toggle('masque', cssC[1] + (cime - 0.36) * cssUnit < $('dossier').offsetTop + $('dossier').offsetHeight);
  // Tiré plus haut encore, il efface la barre du haut.
  const barre = $('regler');
  document.body.classList.toggle('dessus', !!held && cssC[1] + (A.y - 0.62) * cssUnit < barre.offsetTop + barre.offsetHeight / 2 + 12);
  // De même en bas, pour la consigne, quand la pièce tirée descend dessus.
  document.body.classList.toggle('couvre', !!held && !loge && cssC[1] + (B.y + 0.62) * cssUnit > $('indice').parentElement.offsetTop + $('indice').offsetTop);
  glass.draw({
    ...waveState(),
    teintes: [ORIGINES[file.dossiers[index].a[0]].teinte, ORIGINES[file.dossiers[index].b[0]].teinte],
    sock: { ...sock, z: s3(toolOn) }, dull, clear, mat: MATERIALS[career.finition],
    A: pose.A, B: pose.B, mats, k, fusion, vis: vole ? Math.min(1, vis * 6) : s3(vis), lift: lift - 0.8 * enfonce, sceau: [...cap, avance, lueur], touch: { ...touch, p: touch.p * Math.min(cfg.deformation, 1.5) * world.souplesse },
    wave: leaving ? -1 : wave, // l'éclat du joint ne sert qu'à la fusion
    tension: world.tension, seam: file.dossiers[index].seam, items: ink.place(pose, mats, s3(reorg), s3(Math.max(0, vis * 1.6 - 0.6))),
  });

  const busy = held || place !== (loge ? 1 : 0) || sceau > 0 || world.energy() > 0.004 || (!world.locked && world.tension > 0) || leaving || vis !== (phase === 'traitement' ? 1 : 0)
    || wave >= 0 || toolOn !== (flagged ? 1 : 0) || (world.locked ? dull > 0.005 : flagged && dull < 0.99) || touch.p > 0 || lift > 0.01 || (world.locked ? fusion < 0.995 || reorg < 1 || clear < 1 : fusion > 0.005 || reorg > 0 || clear > 0);
  if (busy && !raf) raf = requestAnimationFrame(frame);
}

// Baisse la netteté si le téléphone ne suit pas, jamais pendant un geste.
function measure(dt) {
  if (dt > 0.25) return;
  stats.n++; stats.slow += dt;
  if (stats.n < 60) return;
  const avg = stats.slow / stats.n; stats.fps = Math.round(1 / avg); stats.n = stats.slow = 0; report();
  if (avg > 1 / 50 && quality > 1) measure.due = true;
  if (measure.due && !A.held && !B.held) { measure.due = false; quality = Math.max(1, quality - 0.25); layout(); }
}

next.addEventListener('click', () => {
  if (leaving || !(world.locked || (flagged && motif))) return;
  if (world.locked) { signer(); return; }
  delay = 0; close('ouvert'); annoncer('Avis divergent', 'Nouvel examen sous 48 h');
  leaving = true; offer(); report(); wake();
});
const carte = $('carte'), entrer = () => { if (phase === 'poste') openSpace(); else connect(); };
carte.addEventListener('pointerdown', e => {
  sound.unlock();
  if (tile.out) return;
  const [x, y] = toWorld(e); Object.assign(touch, { x, y }); tile.down = true; presse.vise = false; wake();
});
carte.addEventListener('pointermove', e => { if (tile.down) { [touch.x, touch.y] = toWorld(e); wake(); } });
// Certains téléphones n'autorisent le son qu'une fois le doigt levé.
carte.addEventListener('pointerup', () => { tile.down = false; sound.unlock(); wake(); });
carte.addEventListener('pointercancel', () => { tile.down = false; wake(); });
carte.addEventListener('contextmenu', e => e.preventDefault());
// Au clavier, un appui suffit.
carte.addEventListener('click', e => { if (e.detail === 0) entrer(); });
const bPresse = $('presse');
bPresse.addEventListener('pointerdown', e => {
  sound.unlock();
  if (tile.out) return;
  const [x, y] = toWorld(e); Object.assign(touch, { x, y }); tile.down = presse.vise = true; wake();
});
for (const type of ['pointerup', 'pointercancel']) bPresse.addEventListener(type, () => { tile.down = false; wake(); });
bPresse.addEventListener('contextmenu', e => e.preventDefault());
bPresse.addEventListener('click', () => {
  if (phase !== 'poste' || tile.out || !presse.numero) return;
  const { carte: [x, y, w, h] } = etages(presse.lit ? 1 : 0);
  if (!presse.lit) startWave(x, y, w, h);
  lire(!presse.lit); Promise.resolve(sound.unlock()).then(() => sound.contact());
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { lire(false); deplier(false); } });
// Après un appui long, un téléphone n'envoie pas toujours de clic : le lever du doigt le remplace, et le clic tardif est ignoré.
// La carte et la tirette ont leurs propres gestes.
let doigt = null, remplace = -1e9;
document.addEventListener('pointerdown', e => {
  const b = e.pointerType !== 'mouse' && e.isPrimary && e.target.closest('button:not(#carte, #tirette)');
  doigt = b ? { b, t: performance.now() } : null;
});
document.addEventListener('pointercancel', () => { doigt = null; });
document.addEventListener('pointerup', e => {
  const d = doigt; doigt = null;
  if (!d || !e.isPrimary || performance.now() - d.t < 300 || !d.b.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
  remplace = performance.now(); d.b.click();
});
document.addEventListener('click', e => { if (e.isTrusted && e.detail && performance.now() - remplace < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('contextmenu', e => { if (e.target.closest('button')) e.preventDefault(); });
$('reprendre').addEventListener('click', arrive);
$('commencer').addEventListener('click', begin);
const toggle = () => {
  lire(false); presse.ouvre = 0;
  showFinitions();
  panel.hidden = !panel.hidden; if (certain) hesiter();
  $('regler').setAttribute('aria-expanded', String(!panel.hidden));
  document.body.classList.toggle('reglage', !panel.hidden);
  if (!world.locked) { world.rest(); if (flagged) { flagged = null; offer(); askMotif(false); say(''); } }
  layout(); report();
};
$('regler').addEventListener('click', toggle);
$('fermer').addEventListener('click', toggle);
$('avancer').addEventListener('click', () => { career.avancer(); showFinitions(); $('copie').textContent = `Grade ${career.grade}. Choisissez la finition ci-dessus.`; });
function nettoyer() {
  releve = []; annuler();
  leaving = false; vis = fusion = reorg = clear = toolOn = place = dull = sceau = 0; annonce = false; lueur = 1; appui = null; flagged = null; resisted = false;
  fingers.clear(); world.reset(); offer(); askMotif(false);
  Object.assign(tile, { vis: 0, hold: 0, down: false, out: false, delay: 0 });
  document.body.classList.remove('passage', 'masque', 'ecart', 'dessus', 'couvre', 'serre');
}
$('sauter').addEventListener('click', () => {
  if (journeeCourante() === FINI) { $('copie').textContent = 'Fin de la version d’essai.'; return; }
  nettoyer(); career.sauter(apres(career.poste, career.jour)); arrive(); toggle();
});
// Pour faire essayer quelqu'un d'autre : grade 1, premier jour, relevé vide, retour à la connexion.
// Tout s'efface : il faut un second appui, dans les cinq secondes.
let certain = 0;
function hesiter() { clearTimeout(certain); certain = 0; $('nouveau').textContent = 'Nouvel agent'; $('copie').textContent = ''; }
$('nouveau').addEventListener('click', () => {
  if (!certain) { certain = setTimeout(hesiter, 5000); $('nouveau').textContent = 'Confirmer'; $('copie').textContent = 'La partie et le relevé seront effacés.'; return; }
  hesiter(); nettoyer(); career.reset(); dresser();
  $('carte').setAttribute('aria-label', 'Se connecter au profil Agent 7-114');
  setPhase('profil'); say(PROFIL); toggle();
});
bindSettings(cfg, k => {
  sound.unlock();
  if (k === 'vibration') vibrate(cfg.vibration);
  report(); wake();
}, () => career.releve);
addEventListener('resize', layout);
canvas.addEventListener('webglcontextrestored', () => location.reload());

dresser(); setPhase('profil'); say(PROFIL);
layout();
document.fonts?.load('300 40px "Hanken Grotesk"').then(() => document.fonts.ready).then(() => { drawInk(); wake(); }).catch(() => {});
Promise.all([400, 500].map(p => document.fonts?.load(`${p} 40px Newsreader`))).then(() => { if (presse.numero) { drawInk(); wake(); } }).catch(() => {});
