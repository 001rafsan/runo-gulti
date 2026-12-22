// RUNO Gulti (গুলতি): take turns with the slingshot at a tower of wood, ice and stone with thief goblins inside.
// Side view in grid cells: the sling at x = -12, the tower in columns 0..9, the ground at y = 0. Every shot is
// simulated here (projectile, breaking blocks, things falling), so the server and every device agree. Pure rules.
export const SLING = [-12, 2.2], COLS = 10, ROWS = 9, G = 20;
export const MAT = { w: { hp: 2, pts: 10, name: 'কাঠ' }, i: { hp: 1, pts: 5, name: 'বরফ' }, s: { hp: 4, pts: 20, name: 'পাথর' } };
export const GOBLIN = 100;
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r2 = v => Math.round(v * 100) / 100;

// a tower: two or three structures of blocks with goblins sitting in and on them
export function tower(rnd, level) {
  const cells = {}, put = (x, y, k) => { cells[x + ',' + y] = k === 'g' ? { k: 'g' } : { k, hp: MAT[k].hp }; };
  let x = 0; const parts = 3;
  for (let s = 0; s < parts && x < COLS - 1; s++) {
    const w = 2 + Math.floor(rnd() * 2), h = 3 + Math.floor(rnd() * (3 + Math.min(level, 2))), mat = ['w', 'w', 's', 'i', 's'][Math.floor(rnd() * 5)];
    for (let i = 0; i < w && x + i < COLS; i++) for (let y = 0; y < h; y++) {
      const edge = i === 0 || i === w - 1 || y === h - 1; if (!edge && rnd() < .6) { if (y === 0 || cells[(x + i) + ',' + (y - 1)]) put(x + i, y, 'g'); continue; }
      put(x + i, y, y === h - 1 && rnd() < .3 ? 'i' : mat);
    }
    put(x + Math.floor(rnd() * w), h, 'g'); // one on the roof
    x += w + 1 + (rnd() < .4 ? 1 : 0);
  }
  if (!Object.values(cells).some(c => c.k === 'g')) put(0, 0, 'g');
  return cells;
}
const key = (x, y) => x + ',' + y;
// one shot: returns the flight, what broke, what fell, and the points
export function simulate(cells0, angle, power) {
  const cells = JSON.parse(JSON.stringify(cells0)), v = 10 + Math.max(0, Math.min(1, power)) * 16;
  let x = SLING[0], y = SLING[1], vx = Math.cos(angle) * v, vy = Math.sin(angle) * v, t = 0, pts = 0;
  const path = [[r2(x), r2(y)]], hits = [], DT = 1 / 120;
  for (let step = 0; step < 120 * 5; step++) {
    vy -= G * DT; x += vx * DT; y += vy * DT; t += DT;
    if (step % 3 === 0) path.push([r2(x), r2(y)]);
    if (y <= 0) { y = 0; path.push([r2(x), 0]); break; }
    if (x > COLS + 4 || x < SLING[0] - 2) break;
    const cx = Math.floor(x), cy = Math.floor(y), c = cells[key(cx, cy)];
    if (!c) continue;
    const speed = Math.hypot(vx, vy);
    if (c.k === 'g') { delete cells[key(cx, cy)]; pts += GOBLIN; hits.push({ x: cx, y: cy, k: 'g', at: path.length - 1 }); vx *= .5; vy *= .5; if (Math.hypot(vx, vy) < 4) break; continue; }
    const dmg = speed / 9; c.hp -= dmg;
    if (c.hp <= 0) { delete cells[key(cx, cy)]; pts += MAT[c.k].pts; hits.push({ x: cx, y: cy, k: c.k, broke: true, at: path.length - 1 }); vx *= .42; vy *= .42; }
    else { hits.push({ x: cx, y: cy, k: c.k, at: path.length - 1 }); path.push([r2(x), r2(y)]); break; }
    if (Math.hypot(vx, vy) < 3) break;
  }
  // things with nothing under them fall; a fall of 2 or more pops a goblin and breaks ice and wood, landing on a goblin squashes it
  const falls = [];
  for (let pass = 0; pass < ROWS; pass++) {
    let moved = false;
    for (let yy = 1; yy < ROWS + 2; yy++) for (let xx = -1; xx <= COLS; xx++) {
      const c = cells[key(xx, yy)]; if (!c) continue;
      let to = yy; while (to > 0 && !cells[key(xx, to - 1)]) to--;
      if (to > 0 && cells[key(xx, to - 1)]?.k === 'g' && c.k !== 'g') { delete cells[key(xx, to - 1)]; pts += GOBLIN; hits.push({ x: xx, y: to - 1, k: 'g', squash: true, at: path.length }); to--; while (to > 0 && !cells[key(xx, to - 1)]) to--; }
      if (to === yy) continue;
      delete cells[key(xx, yy)]; moved = true; const drop = yy - to;
      if (drop >= 2 && (c.k === 'g' || c.k === 'i' || (c.k === 'w' && drop >= 3))) { pts += c.k === 'g' ? GOBLIN : MAT[c.k].pts; falls.push({ x: xx, from: yy, to, k: c.k, broke: true }); continue; }
      cells[key(xx, to)] = c; falls.push({ x: xx, from: yy, to, k: c.k });
    }
    if (!moved) break;
  }
  return { path, hits, falls, pts, cells };
}
export const goblins = cells => Object.values(cells).filter(c => c.k === 'g').length;

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = Math.max(2, Math.min(4, n | 0 || 2)); const quick = rules === 'quick';
    Object.assign(this, { n, rnd, rules, towers: quick ? 2 : 3, birds: quick ? 2 : 3, level: 0, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0,
      phase: 'aim', turn: Math.floor(rnd() * n), score: Array(n).fill(0), shots: 0, last: null });
    this.cells = tower(rnd, 0); this.left = this.birds * n;
  }
  shoot(p, a, pw) {
    if (this.over || p !== this.turn || !Number.isFinite(a) || !Number.isFinite(pw)) return false;
    const sim = simulate(this.cells, a, pw); this.cells = sim.cells; this.score[p] += sim.pts; this.left--; this.shots++;
    const res = { a, p: pw, path: sim.path, hits: sim.hits, falls: sim.falls, pts: sim.pts, gobs: goblins(sim.cells) };
    let next = false;
    if (!res.gobs) { this.score[p] += this.left * 30; res.bonus = this.left * 30; next = true; res.cleared = true; } // birds left over pay a bonus to the one who cleared it
    else if (this.left <= 0) next = true;
    this.turn = (p + 1) % this.n; if (this.turn === 0) this.round++;
    if (next) { this.level++; res.level = this.level; if (this.level >= this.towers) { this.finish(); res.end = true; } else { this.cells = tower(this.rnd, this.level); this.left = this.birds * this.n; res.newTower = true; } }
    this.last = { p, pts: res.pts, a, pw, cleared: res.cleared }; return res;
  }
  finish() {
    const m = Math.max(...this.score); this.phase = 'over'; this.over = true; this.winners = this.score.map((s, i) => s === m ? i : -1).filter(i => i >= 0); this.winner = this.winners[0]; this.turn = this.winner;
    this.gained = Math.round(m / 10); this.prize = Math.max(20, this.gained);
  }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) { return g.over || p !== g.turn ? [] : [{ t: 'shot', a: .6, p: .6 }]; }
export function think(g, rnd = Math.random) {
  if (g.over) return null; let best = { t: 'shot', a: .6, p: .7 }, s = -1;
  for (let a = .15; a < 1.3; a += .09) for (let pw = .35; pw <= 1.001; pw += .13) { const r = simulate(g.cells, a, pw).pts + rnd() * 6; if (r > s) { s = r; best = { t: 'shot', a, p: pw }; } }
  best.a += (rnd() - .5) * .09; best.p = Math.max(.05, Math.min(1, best.p + (rnd() - .5) * .1)); // a human hand
  return best;
}
export function applyMove(g, p, a) { if (!a || a.t !== 'shot') return false; return g.shoot(p, +a.a, +a.p); }
export function sanitize(m) { if (String(m?.t) !== 'shot') return null; const a = +m.a, p = +m.p; if (!Number.isFinite(a) || !Number.isFinite(p)) return null; return { t: 'shot', a: Math.max(-.3, Math.min(1.5, Math.round(a * 1e4) / 1e4)), p: Math.max(.05, Math.min(1, Math.round(p * 1000) / 1000)) }; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; return 1200 + (res?.path?.length || 60) * 25 + (res?.falls?.length ? 700 : 0) + (res?.newTower ? 1200 : 0); }
export const GAME = { id: 'gulti', min: 2, max: 4, modes: [2, 3, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
