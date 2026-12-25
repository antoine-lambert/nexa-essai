// Unités : 1 = demi-largeur utile de l'écran, y vers le bas.
// La position d'un fragment est celle de l'origine de la pièce assemblée :
// les deux fragments sont emboîtés quand A.pos === B.pos.
export const HX = 0.8, HY = 0.62, PIV = 0.31;
const LOCK_DIST = 0.03;
// Rapport entre la traction du doigt et l'ouverture du joint verrouillé (voir step).
const PULL_RATIO = 13.5;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function piece(side) {
  return { side, x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, ang: 0, va: 0, baseAng: 0, held: null };
}

export function createWorld(cfg) {
  const A = piece(-1), B = piece(1);
  const w = {
    A, B, locked: false, dist: 1, tension: 0, sep: 0, squash: 0, vSquash: 0, cooldown: 0, elan: 0,
    bounds: { x: 1, y: 2 }, souplesse: 1,
    onLock() {}, onBreak() {},
  };

  w.reset = () => {
    Object.assign(A, { x: -0.06, y: -0.2, ax: -0.06, ay: -0.46, vx: 0, vy: 0, ang: 0, va: 0, baseAng: -0.05, held: null });
    Object.assign(B, { x: 0.07, y: 0.24, ax: 0.07, ay: 0.54, vx: 0, vy: 0, ang: 0, va: 0, baseAng: 0.06, held: null });
    w.locked = false; w.cooldown = 0.5; w.sep = 0; w.squash = 0; w.vSquash = 0; w.elan = 0;
  };

  w.rest = () => { A.ax = -0.06; A.ay = -0.46; B.ax = 0.07; B.ay = 0.54; };

  // Réceptacle d'anomalie : du côté opposé à l'autre fragment.
  w.socket = p => ({ x: 0, y: p.side * Math.max(1.1, Math.min(1.18, w.bounds.y - 0.85)) });
  w.overSocket = p => { const s = w.socket(p); return Math.hypot((p.x - s.x) * 0.6, p.y + p.side * PIV - s.y) < 0.2; };
  w.dock = p => { const s = w.socket(p); w.rest(); p.ax = s.x; p.ay = s.y - p.side * PIV; };

  w.pick = (x, y) => {
    const d = p => Math.hypot(Math.max(Math.abs(x - p.x) - HX, 0), Math.max(Math.abs(y - p.y - p.side * PIV) - PIV, 0));
    const [near, far] = d(A) <= d(B) ? [A, B] : [B, A];
    if (d(near) > 0.12) return null;
    return near.held ? (d(far) < 0.12 && !far.held ? far : null) : near;
  };

  w.grab = (p, x, y) => {
    p.held = { x, y, ox: p.x - x, oy: p.y - y, tx: p.x, ty: p.y, vx: 0, vy: 0 };
  };

  w.release = p => {
    p.held = null;
    if (w.locked) { if (!A.held && !B.held) A.ax = A.ay = B.ax = B.ay = 0; }
    else { p.ax = clamp(p.x, -0.45, 0.45); p.ay = clamp(p.y, -w.bounds.y + 0.6, w.bounds.y - 0.6); }
  };

  function lock() {
    w.locked = true;
    const cx = (A.x + B.x) / 2, cy = (A.y + B.y) / 2, held = A.held || B.held;
    for (const p of [A, B]) {
      p.ax = held ? cx : 0; p.ay = held ? cy : 0;
      if (p.held) { p.held.ox = p.x - p.held.x; p.held.oy = p.y - p.held.y; }
    }
    // L'aimant amène toujours les pièces à la même vitesse : la force du choc vient de l'élan du doigt.
    const force = clamp(Math.log(Math.max(w.elan, 1e-3) / 0.5) / Math.log(10), 0, 1);
    w.vSquash += 0.7 + 1.5 * force;
    w.onLock(force);
  }

  function unlock() {
    w.locked = false; w.cooldown = 0.25;
    for (const p of [A, B]) if (!p.held) { p.ax = p.x; p.ay = p.y + p.side * 0.22; }
    w.onBreak();
  }

  function step(dt) {
    const om = 45 - 31 * cfg.inertie, kF = om * om;
    let rx = B.x - A.x, ry = B.y - A.y;
    const D = Math.hypot(rx, ry);
    const anyHeld = A.held || B.held;
    w.dist = D;
    w.cooldown = Math.max(0, w.cooldown - dt);

    // Force mutuelle, orientée de A vers B.
    let fx = 0, fy = 0, inRange = false;
    if (w.locked) {
      const c = 2 * 0.5 * Math.sqrt(3 * kF);
      fx = 3 * kF * rx + c * (B.vx - A.vx) * 0.5;
      fy = 3 * kF * ry + c * (B.vy - A.vy) * 0.5;
      const rb = cfg.separation / PULL_RATIO;
      w.sep = (Math.max(ry, 0) + 0.6 * Math.abs(rx)) / rb;
      if (anyHeld && w.sep > 1) unlock();
    } else {
      w.sep = 0;
      const x = D / cfg.portee;
      if (x < 1 && w.cooldown === 0) {
        inRange = true;
        const f = cfg.attraction * kF * Math.min(1, D / 0.04)
          * (0.4 * (1 - x) ** 2 + 1.2 * Math.exp(-((D / 0.13) ** 2)));
        fx = f * rx / (D || 1); fy = f * ry / (D || 1);
      }
      // Les fragments glissent l'un contre l'autre plutôt que de se traverser.
      if (ry < 0 && ry > -0.4 && Math.abs(rx) < 1.2) fy += 0.5 * kF * ry;
      if (D < LOCK_DIST && w.cooldown === 0) lock();
    }

    for (const p of [A, B]) {
      const s = p === A ? 1 : -1;
      let ax = s * fx, ay = s * fy, c;
      if (p.held) {
        const h = p.held;
        c = 1.6 * om;
        ax += kF * (h.tx - p.x) + c * 0.6 * h.vx;
        ay += kF * (h.ty - p.y) + c * 0.6 * h.vy;
        if (w.locked) { ax += 0.5 * kF * (p.ax - p.x); ay += 0.5 * kF * (p.ay - p.y); }
      } else {
        const k = w.locked ? (anyHeld ? 0.5 * kF : 60) : anyHeld ? 0.7 * kF : inRange ? 0 : 60;
        c = k === 60 ? 15 : 1.5 * om * (k ? 0.8 : 0.6);
        ax += k * (p.ax - p.x); ay += k * (p.ay - p.y);
      }
      p.vx += (ax - c * p.vx) * dt; p.vy += (ay - c * p.vy) * dt;
    }
    for (const p of [A, B]) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      const t = p.baseAng * (w.locked ? 0 : 1 - w.tension) + clamp(p.vx * 0.012, -0.05, 0.05) * cfg.deformation * w.souplesse * (w.locked ? 0.3 : 1);
      p.va += (220 * (t - p.ang) - 24 * p.va) * dt; p.ang += p.va * dt;
    }
    w.vSquash += (-1500 * w.squash - 34 * w.vSquash) * dt; w.squash += w.vSquash * dt;
    w.tension = w.locked ? 0 : w.cooldown > 0 ? 0 : 1 - smooth(0.04, cfg.portee, D);
  }

  w.advance = dt => {
    w.elan *= Math.exp(-6 * dt);
    for (const p of [A, B]) if (p.held) {
      const h = p.held, nx = h.x + h.ox, ny = h.y + h.oy;
      h.vx += ((nx - h.tx) / dt - h.vx) * 0.5; h.vy += ((ny - h.ty) / dt - h.vy) * 0.5;
      h.tx = nx; h.ty = ny;
      w.elan = Math.max(w.elan, Math.hypot(h.vx, h.vy));
    }
    const n = Math.max(1, Math.round(dt * 240));
    for (let i = 0; i < n; i++) step(dt / n);
  };

  w.energy = () => [A, B].reduce((e, p) => e + Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.va), 0) + Math.abs(w.vSquash);

  // Matrice locale -> monde : rotation, étirement selon la vitesse, écrasement au verrouillage.
  w.matrix = p => {
    const v = Math.hypot(p.vx, p.vy), s = Math.min(v * 0.018, 0.07) * cfg.deformation * w.souplesse;
    const ux = v > 1e-4 ? p.vx / v : 1, uy = v > 1e-4 ? p.vy / v : 0, k = 1.5 * s, b = 1 - 0.5 * s;
    const q = w.squash * cfg.deformation * w.souplesse, qx = 1 + 0.5 * q, qy = 1 - q;
    const m00 = (b + k * ux * ux) * qx, m01 = k * ux * uy * qy, m10 = k * ux * uy * qx, m11 = (b + k * uy * uy) * qy;
    const c = Math.cos(p.ang), n = Math.sin(p.ang);
    return [m00 * c + m01 * n, -m00 * n + m01 * c, m10 * c + m11 * n, -m10 * n + m11 * c];
  };

  w.reset();
  return w;
}
