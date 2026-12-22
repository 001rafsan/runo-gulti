// The Gulti stage on the table: a sky behind, a tower of wood, ice and stone blocks with masked thief goblins,
// a slingshot, the bird that flies along the engine's path, and dotted arcs for each power while you aim.
import { THREE, PI, V, INK, ink, lights, slab, piece, clock, boardRoot, inkText, sign } from './kit3d.js';
import { SLING, G as GRAV } from './engine.js';
import { aim, POWERS } from './aim.js';

export const SEAT = ['#e5233a', '#21a447', '#f6c915', '#1f78e0'];
const S = .3, X0 = .3, W = 7.4, D = 2.3, MATC = { w: '#c8843a', i: '#a8e6ff', s: '#8d8d97' };
const wx = cx => X0 + cx * S + S / 2, wy = cy => .13 + cy * S + S / 2;
function paint(g, w, h) {
  g.fillStyle = '#7a5230'; g.fillRect(0, 0, w, h); g.fillStyle = '#5fbf4a'; g.fillRect(0, 0, w, h * .55);
  g.strokeStyle = '#3f8f30'; g.lineWidth = 6; for (let x = 0; x < w; x += 26) { g.beginPath(); g.moveTo(x, h * .55); g.lineTo(x + 8, h * .45); g.stroke(); }
  g.lineWidth = 9; g.strokeStyle = INK; g.strokeRect(4, 4, w - 8, h - 8);
}
function sky(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4fb3ff'); gr.addColorStop(1, '#c9f0ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; for (const [x, y, r] of [[.15, .25, .07], [.22, .22, .09], [.3, .26, .06], [.62, .18, .08], [.7, .2, .1], [.78, .17, .07]]) { g.beginPath(); g.arc(x * w, y * h, r * w * .5, 0, 7); g.fill(); }
  g.fillStyle = '#8fd17a'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += w / 8) g.lineTo(x, h * (.78 + Math.sin(x / w * 9) * .05)); g.lineTo(w, h); g.fill();
  inkText(g, 'RUNO গুলতি', w * .5, h * .12, h * .1, '#fff06a', '"Lilita One","Anek Bangla",sans-serif');
  g.lineWidth = 12; g.strokeStyle = INK; g.strokeRect(6, 6, w - 12, h - 12);
}
function goblin() {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 14), new THREE.MeshLambertMaterial({ color: '#7fd35a' })), o = new THREE.Mesh(body.geometry, ink);
  o.scale.setScalar(1.12); g.add(o, body);
  const mask = new THREE.Mesh(new THREE.TorusGeometry(.105, .03, 8, 24), new THREE.MeshBasicMaterial({ color: INK })); mask.position.set(0, .03, 0); mask.rotation.x = PI / 2; mask.scale.set(1, 1, .6); g.add(mask);
  for (const x of [-.045, .045]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); e.position.set(x, .035, .1); g.add(e); }
  const hat = new THREE.Mesh(new THREE.ConeGeometry(.08, .1, 12), new THREE.MeshLambertMaterial({ color: '#3a2a5c' })); hat.position.y = .13; g.add(hat);
  return g;
}
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .45), C = clock(); slab(root, W, D, paint, { edge: '#4a2e18', px: 1400 });
  const back = sign(sky, { w: W, h: 2.6, px: 1400 }); back.material.transparent = false; back.material.depthWrite = true; back.position.set(0, 1.42, -D / 2 + .02); root.add(back);
  // the slingshot: a Y of wood with a rubber band
  const sx = X0 + SLING[0] * S, sy = .13 + SLING[1] * S, sling = new THREE.Group(), woodM = new THREE.MeshLambertMaterial({ color: '#7a4a22' });
  for (const [x, y, h, r] of [[0, .22, .44, 0], [-.07, .52, .22, .35], [.07, .52, .22, -.35]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, h, 10), woodM), o = new THREE.Mesh(m.geometry, ink); o.scale.set(1.3, 1.04, 1.3); m.position.set(x, y, 0); m.rotation.z = r; o.position.copy(m.position); o.rotation.z = r; sling.add(o, m); }
  sling.position.set(sx, .13, 0); root.add(sling);
  const bird = new THREE.Group(); const bb = piece(SEAT[0], 'ball', { scale: .75 }); bb.position.y = -.12; bird.add(bb);
  for (const x of [-.04, .04]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); e.position.set(x + .05, .02, .1); bird.add(e); }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.035, .08, 8), new THREE.MeshLambertMaterial({ color: '#ffb020' })); beak.rotation.z = -PI / 2; beak.position.set(.13, -.01, .03); bird.add(beak);
  bird.position.set(sx, sy, 0); root.add(bird);
  // dotted arcs, one per power
  const dotGeo = new THREE.SphereGeometry(.022, 6, 4), arcs = POWERS.map(([, , , col]) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: col }); for (let i = 0; i < 16; i++) g.add(new THREE.Mesh(dotGeo, m)); root.add(g); g.visible = false; return g; });
  const meshes = new Map(); let aiming = false, flying = false;
  function blockMesh(k) {
    if (k === 'g') { const g = goblin(); root.add(g); return g; }
    const m = new THREE.Mesh(new THREE.BoxGeometry(S * .95, S * .95, S * .95), new THREE.MeshLambertMaterial({ color: MATC[k], transparent: k === 'i', opacity: k === 'i' ? .82 : 1 })), o = new THREE.Mesh(m.geometry, ink); o.scale.setScalar(1.08); m.add(o); root.add(m); return m;
  }
  function build(cells, drop) {
    for (const [k, m] of meshes) { if (!cells[k] || m.userData.k !== cells[k].k) { root.remove(m); meshes.delete(k); } }
    for (const [k, c] of Object.entries(cells)) {
      let m = meshes.get(k); const [x, y] = k.split(',').map(Number);
      if (!m) { m = blockMesh(c.k); m.userData.k = c.k; meshes.set(k, m); if (drop) { m.position.set(wx(x), wy(y) + 2.5, 0); const t = V(wx(x), wy(y) - (c.k === 'g' ? S * .38 : 0), 0); const a = m.position.clone(); C.tween(.5 + y * .04, e => m.position.lerpVectors(a, t, e)); continue; } }
      m.position.set(wx(x), wy(y) - (c.k === 'g' ? S * .38 : 0), 0); m.scale.setScalar(1); m.visible = true;
      if (c.hp !== undefined && m.material) m.material.color.set(MATC[c.k]).multiplyScalar(.55 + .45 * Math.max(.2, c.hp / ({ w: 2, i: 1, s: 4 })[c.k]));
    }
  }
  function drawArcs() {
    const on = aiming && !flying; arcs.forEach((g, j) => { g.visible = on; if (!on) return; const v = 10 + POWERS[j][1] * 16, vx = Math.cos(aim.a) * v, vy = Math.sin(aim.a) * v;
      g.children.forEach((d, i) => { const t = (i + 1) * .045; const x = SLING[0] + vx * t, y = SLING[1] + vy * t - GRAV * t * t / 2; d.position.set(X0 + x * S, .13 + y * S, .02); d.visible = y > 0; }); });
  }
  async function fly(res, me) {
    flying = true; drawArcs(); const P = res.path, n = P.length, gone = new Set();
    await C.tween(n / 40, e => {
      const f = e * (n - 1), k = Math.floor(f), t = f - k, a = P[k], b = P[Math.min(n - 1, k + 1)];
      bird.position.set(X0 + (a[0] + (b[0] - a[0]) * t) * S, .13 + (a[1] + (b[1] - a[1]) * t) * S, 0); bird.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0] || 1e-3);
      for (const h of res.hits) if (h.at <= f && !gone.has(h)) { gone.add(h); if (h.k === 'g' || h.broke) { const m = meshes.get(h.x + ',' + h.y); if (m) { meshes.delete(h.x + ',' + h.y); C.tween(.25, q => m.scale.setScalar(1 + q * .6 - q * q * 1.6)).then(() => root.remove(m)); } } }
    });
    for (const f of res.falls) { const m = meshes.get(f.x + ',' + f.from); if (!m) continue; meshes.delete(f.x + ',' + f.from); const a = m.position.clone(), b = V(a.x, wy(f.to) - (f.k === 'g' ? S * .38 : 0), 0); C.tween(.12 * Math.sqrt(f.from - f.to) + .1, e => m.position.lerpVectors(a, b, e * e)).then(() => { if (f.broke) C.tween(.2, q => m.scale.setScalar(1 - q)).then(() => root.remove(m)); else meshes.set(f.x + ',' + f.to, m); }); }
    await C.wait(res.falls.length ? .7 : .3); flying = false;
  }
  return {
    root,
    async sync(G, me, { instant = false, res, a, p } = {}) {
      bb.userData.m.color.set(SEAT[(p ?? G.turn) % 4]);
      if (!instant && res?.path) { await fly(res, me); if (res.newTower) { await C.wait(.5); for (const [k, m] of meshes) root.remove(m); meshes.clear(); } }
      build(G.cells, !instant && !!res?.newTower);
      bird.position.set(sx, sy, 0); bird.rotation.z = 0; bb.userData.m.color.set(SEAT[G.turn % 4]); drawArcs();
    },
    hilite(G, me, on) { aiming = on; drawArcs(); },
    pointer(type, { x, y, can }) {
      if (!can || !aiming || type === 'up') return type === 'move' ? '' : false;
      // the vertical plane through the sling: z = 0 in the stage
      const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
      const inv = root.matrixWorld.clone().invert(), o = r.ray.origin.clone().applyMatrix4(inv), d = r.ray.direction.clone().transformDirection(inv);
      if (Math.abs(d.z) < 1e-6) return false; const t = -o.z / d.z, px = o.x + d.x * t, py = o.y + d.y * t;
      const a = Math.atan2(py - sy, px - sx); if (px > sx) { aim.a = Math.max(-.3, Math.min(1.5, a)); drawArcs(); }
      return type === 'move' ? 'crosshair' : true;
    },
    drag: () => aiming,
    update(dt, T) { C.update(dt); if (aiming && !flying) drawArcs(); for (const m of meshes.values()) if (m.userData.k === 'g') m.rotation.y = Math.sin(T * 2 + m.position.x * 3) * .4; },
    clear() { aiming = false; drawArcs(); },
  };
}
