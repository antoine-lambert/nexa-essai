const KEY = 'nexa.reglages';
export const DEFAULTS = { attraction: 0.32, portee: 0.55, inertie: 0.7, deformation: 2, separation: 0.9, volume: 0.85, vibration: 47, calme: false };
const FIELDS = [
  ['attraction', 'Attraction', 0, 0.35, 0.01],
  ['portee', 'Portée de l’attraction', 0.2, 0.9, 0.05],
  ['inertie', 'Inertie', 0, 1, 0.05],
  ['deformation', 'Déformation', 0, 2, 0.1],
  ['separation', 'Effort pour séparer', 0.15, 0.9, 0.01],
  ['volume', 'Volume', 0, 1, 0.05],
  ['vibration', 'Vibration (ms)', 0, 60, 1],
];

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    delete saved.v; delete saved.matiere;
    return { ...DEFAULTS, ...saved };
  } catch { return { ...DEFAULTS }; }
}

export function bindSettings(cfg, onChange, releve) {
  const box = document.getElementById('curseurs'), note = document.getElementById('copie');
  box.innerHTML = FIELDS.map(([k, label, min, max, step]) =>
    `<label for="r-${k}"><span>${label}</span><output id="o-${k}"></output><input id="r-${k}" type="range" min="${min}" max="${max}" step="${step}"></label>`).join('');
  const calme = document.getElementById('r-calme');
  calme.addEventListener('change', () => { cfg.calme = calme.checked; save(); onChange('calme'); });
  const show = () => {
    calme.checked = cfg.calme;
    FIELDS.forEach(([k]) => {
    document.getElementById(`r-${k}`).value = cfg[k];
    document.getElementById(`o-${k}`).textContent = String(cfg[k]).replace('.', ',');
    });
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* stockage indisponible */ } };
  FIELDS.forEach(([k]) => document.getElementById(`r-${k}`).addEventListener('input', e => {
    cfg[k] = Number(e.target.value); show(); save(); onChange(k);
  }));
  document.getElementById('defaut').addEventListener('click', () => { Object.assign(cfg, DEFAULTS); show(); save(); onChange(); });
  document.getElementById('copier').addEventListener('click', async () => {
    const text = JSON.stringify({ reglages: cfg, releve: releve() });
    try { await navigator.clipboard.writeText(text); note.textContent = 'Copié.'; }
    catch { note.textContent = text; }
  });
  show();
}
