// Figure sets sculpted in code (no downloaded models): A queens, C Greek, E medieval.
// Everything faces local -z (toward the opponent). y = up, units = board squares.
import * as THREE from 'three';

// ---------- materials ----------
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
export const MAT = {
  gold: () => phys({ color: 0xe0b04a, metalness: 1, roughness: 0.26 }),
  oldGold: () => phys({ color: 0xb8893a, metalness: 1, roughness: 0.38 }),
  silver: () => phys({ color: 0xdedee4, metalness: 1, roughness: 0.22 }),
  ivory: () => phys({ color: 0xf6f1e7, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }),
  ebony: () => phys({ color: 0x0b0b0d, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }),
  jewel: (c) => phys({ color: c, roughness: 0.05, transmission: 0.3, clearcoat: 1, metalness: 0.1 }),
};

// ---------- primitives ----------
const V2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y));
export const lathe = (pts, m, seg = 40) => new THREE.Mesh(new THREE.LatheGeometry(V2(pts), seg), m);
export const ball = (r, m, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), m); o.scale.set(sx, sy, sz); return o; };
export const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
export const cyl = (rt, rb, h, m, seg = 24) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
export const cone = (r, h, m, seg = 12) => new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m);
export const torus = (R, r, m, arc = Math.PI * 2) => new THREE.Mesh(new THREE.TorusGeometry(R, r, 10, 32, arc), m);
const UP = new THREE.Vector3(0, 1, 0);
// a rounded limb between two points
export function limb(a, b, r, m, r2 = r) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A), len = d.length();
  const o = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, len, 14), m);
  o.add(shaft, ball(r, m).translateY(-len / 2), ball(r2, m).translateY(len / 2));
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(UP, d.normalize());
  return o;
}
const put = (g, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); g.add(o); return o; };

// stepped round base, two materials alternating (body + trim rings)
export function steppedBase(m, t, r = 0.3, h = 0.16, steps = 3) {
  const g = new THREE.Group();
  const pts = [[0, 0], [r, 0]];
  for (let i = 0; i < steps; i++) {
    const y0 = (h / steps) * i, y1 = (h / steps) * (i + 1), rr = r - i * r * 0.12;
    pts.push([rr, y0 + 0.004], [rr, y1 - 0.01], [rr - r * 0.06, y1]);
    put(g, torus(rr - 0.004, 0.009, t).rotateX(Math.PI / 2), 0, y1 - 0.012);
  }
  pts.push([0, h]);
  g.add(lathe(pts, m));
  g.userData.top = h;
  return g;
}

// ---------- crowns & headgear ----------
export function crown(m, jewel, r = 0.06, kind = 'queen') {
  const g = new THREE.Group();
  put(g, cyl(r, r * 0.92, r * 0.5, m), 0, 0, 0);                      // band
  put(g, torus(r * 0.98, r * 0.08, m).rotateX(Math.PI / 2), 0, -r * 0.24);
  const n = kind === 'king' ? 5 : 8;
  for (let i = 0; i < n; i++) {                                        // points with pearls
    const a = (i / n) * Math.PI * 2;
    put(g, cone(r * 0.16, r * 0.55, m, 6), Math.cos(a) * r * 0.92, r * 0.5, Math.sin(a) * r * 0.92);
    put(g, ball(r * 0.1, jewel), Math.cos(a) * r * 0.92, r * 0.8, Math.sin(a) * r * 0.92);
  }
  put(g, ball(r * 0.85, m, 1, 0.55, 1), 0, r * 0.35);                  // velvet cap/dome
  if (kind === 'king') { put(g, box(r * 0.14, r * 0.7, r * 0.14, m), 0, r * 1.05); put(g, box(r * 0.45, r * 0.14, r * 0.14, m), 0, r * 1.15); }
  else put(g, ball(r * 0.18, jewel), 0, r * 0.95);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; put(g, ball(r * 0.09, jewel), Math.cos(a) * r, 0, Math.sin(a) * r); }
  return g;
}
export function laurel(m, r = 0.058) {
  const g = new THREE.Group();
  put(g, torus(r, r * 0.07, m).rotateX(Math.PI / 2), 0, 0);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; if (Math.abs(a - Math.PI * 1.5) < 0.4) continue; const l = put(g, ball(r * 0.18, m, 1, 0.45, 1.8), Math.cos(a) * r, 0.006, Math.sin(a) * r); l.rotation.y = -a; }
  return g;
}
function helmetGreek(m, r = 0.06) {
  const g = new THREE.Group();
  put(g, ball(r * 1.08, m, 1, 1.1, 1.08), 0, r * 0.05);
  put(g, box(r * 0.25, r * 0.7, r * 0.5, m), 0, -r * 0.55, -r * 0.85);   // nose/cheek guard
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.25, r * 0.22, 20, 1, false, 0, Math.PI), m);
  crest.rotation.z = Math.PI / 2; crest.rotation.y = Math.PI / 2; put(g, crest, 0, r * 0.75, 0.0);
  return g;
}
function helmetMedieval(m, t, r = 0.06) {
  const g = new THREE.Group();
  put(g, cyl(r * 1.0, r * 1.05, r * 1.4, m), 0, r * 0.1);
  put(g, ball(r, m, 1, 0.6, 1), 0, r * 0.8);
  put(g, box(r * 1.6, r * 0.08, r * 0.06, t), 0, r * 0.05, -r * 1.02);  // visor slit
  put(g, ball(r * 0.35, t, 0.6, 1.4, 1.2), 0, r * 1.35, 0.01);            // plume
  return g;
}
function kettleHat(m, r = 0.06) {
  const g = new THREE.Group();
  put(g, ball(r * 1.05, m, 1, 0.75, 1), 0, r * 0.25);
  put(g, cyl(r * 1.7, r * 1.7, r * 0.08, m), 0, r * 0.05);
  return g;
}

// ---------- people ----------
// o: { m, t (trim), jewel, h (figure height), robe, female, beard, muscle, head: 'crown-king'|'crown-queen'|'laurel'|'helmetGreek'|'helmetMed'|'kettle'|'mitre'
//      hold: { spear, sword, shield, crossbow, staff, lance, scroll }, armRaise }
export function person(o) {
  const g = new THREE.Group(), m = o.m, t = o.t || m;
  const s = (o.h || 0.62) / 0.62; // design height 0.62
  const f = new THREE.Group(); g.add(f); f.scale.setScalar(s);
  const wide = o.muscle ? 1.25 : o.female ? 0.9 : 1;
  // legs or robe
  if (o.robe) {
    f.add(lathe([[0, 0], [0.13, 0], [0.125, 0.02], [0.11, 0.12], [0.095, 0.24], [0.085, 0.33], [0, 0.34]], m));
    put(f, torus(0.128, 0.008, t).rotateX(Math.PI / 2), 0, 0.012);
    if (o.female) put(f, torus(0.07, 0.008, t).rotateX(Math.PI / 2), 0, 0.33); // girdle
  } else {
    f.add(limb([-0.045, 0.02, 0], [-0.05, 0.2, 0], 0.026, m, 0.032), limb([0.045, 0.02, 0], [0.05, 0.2, 0], 0.026, m, 0.032));
    f.add(limb([-0.05, 0.2, 0], [-0.05, 0.33, 0], 0.033, m, 0.04), limb([0.05, 0.2, 0], [0.05, 0.33, 0], 0.033, m, 0.04));
    put(f, cyl(0.03, 0.03, 0.025, t), -0.045, 0.012, -0.01); put(f, cyl(0.03, 0.03, 0.025, t), 0.045, 0.012, -0.01); // feet
    if (o.armor) { put(f, cyl(0.09 * wide, 0.11 * wide, 0.08, t), 0, 0.33); } // skirt / tasset
  }
  // torso
  const torso = put(f, ball(0.075, m, 1.15 * wide, 1.35, 0.8), 0, 0.42);
  if (o.female) { put(f, ball(0.028, m), -0.032, 0.45, -0.05); put(f, ball(0.028, m), 0.032, 0.45, -0.05); }
  if (o.muscle) { put(f, ball(0.035, m, 1.1, 0.7, 0.6), -0.034, 0.46, -0.045); put(f, ball(0.035, m, 1.1, 0.7, 0.6), 0.034, 0.46, -0.045); }
  if (o.armor) put(f, ball(0.08, t, 1.2 * wide, 1.3, 0.85), 0, 0.43, -0.005); // breastplate
  // shoulders + neck + head
  put(f, ball(0.032 * wide, o.armor ? t : m), -0.085 * wide, 0.5, 0); put(f, ball(0.032 * wide, o.armor ? t : m), 0.085 * wide, 0.5, 0);
  put(f, cyl(0.022, 0.026, 0.05, m), 0, 0.53);
  const head = put(f, ball(0.045, m, 0.92, 1.12, 1), 0, 0.585);
  put(f, ball(0.012, m), 0, 0.58, -0.046); // nose
  if (o.female) { // hair down the back + bun or braid
    put(f, ball(0.048, m, 1, 1.05, 1.05), 0, 0.592, 0.008);
    if (o.braid) for (let i = 0; i < 7; i++) put(f, ball(0.016 - i * 0.0012, t), 0, 0.56 - i * 0.03, 0.05 + i * 0.004);
    else put(f, ball(0.026, m), 0, 0.6, 0.048);
  }
  if (o.beard) { put(f, ball(0.03, m, 1.1, 1.4, 0.9), 0, 0.548, -0.03); put(f, ball(0.047, m, 1, 0.9, 1), 0, 0.6, 0.006); }
  if (o.cape) { const c = lathe([[0, 0], [0.12, 0], [0.1, 0.25], [0.075, 0.5], [0, 0.51]], t, 24); c.scale.set(1, 1, 0.5); put(f, c, 0, 0.02, 0.035); }
  switch (o.head) {
    case 'crown-king': put(f, crown(t, o.jewel || t, 0.044, 'king'), 0, 0.64); break;
    case 'crown-queen': put(f, crown(t, o.jewel || t, 0.044, 'queen'), 0, 0.64); break;
    case 'laurel': put(f, laurel(t, 0.046), 0, 0.615); break;
    case 'helmetGreek': put(f, helmetGreek(m, 0.046), 0, 0.59); break;
    case 'helmetMed': put(f, helmetMedieval(m, t, 0.046), 0, 0.575); break;
    case 'kettle': put(f, kettleHat(m, 0.046), 0, 0.6); break;
    case 'mitre': { put(f, ball(0.05, t, 0.85, 1.7, 0.6), 0, 0.66); put(f, box(0.006, 0.08, 0.07, m), 0, 0.67, 0); break; }
  }
  // arms: left arm (x<0) usually holds shield; right arm holds weapon
  const H = o.hold || {};
  const rHand = o.armRaise ? [0.12 * wide, 0.62, -0.02] : [0.11 * wide, 0.36, -0.06];
  const lHand = H.shield ? [-0.1 * wide, 0.4, -0.08] : o.female ? [-0.05, 0.4, -0.08] : [-0.11 * wide, 0.33, -0.02];
  f.add(limb([-0.085 * wide, 0.5, 0], [-0.1 * wide, 0.42, -0.02], 0.021 * wide, m), limb([-0.1 * wide, 0.42, -0.02], lHand, 0.019 * wide, m));
  f.add(limb([0.085 * wide, 0.5, 0], [0.105 * wide, 0.43, -0.02], 0.021 * wide, m), limb([0.105 * wide, 0.43, -0.02], rHand, 0.019 * wide, m));
  if (H.shield) { const sh = put(f, cyl(0.085, 0.085, 0.012, t, 28), lHand[0] - 0.01, lHand[1], lHand[2] - 0.02); sh.rotation.x = Math.PI / 2; put(f, ball(0.022, m), lHand[0] - 0.01, lHand[1], lHand[2] - 0.03); put(f, torus(0.06, 0.005, m), lHand[0] - 0.01, lHand[1], lHand[2] - 0.027); }
  if (H.spear) { f.add(limb([rHand[0], 0.05, rHand[2]], [rHand[0], 0.78, rHand[2]], 0.006, t)); put(f, cone(0.014, 0.05, t), rHand[0], 0.8, rHand[2]); }
  if (H.staff) { f.add(limb([rHand[0], 0.02, rHand[2]], [rHand[0], 0.74, rHand[2]], 0.008, t)); put(f, ball(0.02, o.jewel || t), rHand[0], 0.76, rHand[2]); }
  if (H.sword) { put(f, box(0.012, 0.26, 0.004, t), rHand[0], rHand[1] - 0.12, rHand[2] - 0.01); put(f, box(0.06, 0.01, 0.012, t), rHand[0], rHand[1] + 0.012, rHand[2] - 0.01); }
  if (H.crossbow) { const cb = new THREE.Group(); put(cb, box(0.018, 0.018, 0.16, t), 0, 0, 0); put(cb, torus(0.07, 0.006, t, Math.PI).rotateZ(Math.PI), 0, 0, -0.07); put(f, cb, 0.0, 0.42, -0.1); }
  if (H.scroll) put(f, cyl(0.012, 0.012, 0.09, t).rotateZ(Math.PI / 2), 0, 0.4, -0.08);
  if (H.lyre) { put(f, torus(0.035, 0.006, t, Math.PI).rotateZ(Math.PI), lHand[0], lHand[1] + 0.03, lHand[2] - 0.01); }
  return g;
}

// ---------- horses ----------
// pose: 'stand' | 'rear'. Faces -z. Height ~0.55 at the head when standing.
export function horse(m, t, pose = 'stand') {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const legR = 0.021;
  put(body, ball(0.075, m, 0.9, 0.85, 1.75), 0, 0.33, 0);                       // barrel
  put(body, ball(0.062, m, 0.95, 0.9, 1), 0, 0.345, 0.1);                       // hindquarters
  put(body, ball(0.06, m, 0.9, 0.95, 1), 0, 0.35, -0.1);                         // chest
  body.add(limb([0, 0.38, -0.11], [0, 0.52, -0.18], 0.045, m, 0.035));          // neck
  const head = limb([0, 0.55, -0.19], [0, 0.49, -0.29], 0.032, m, 0.022); body.add(head);
  put(body, cone(0.012, 0.04, m), -0.015, 0.6, -0.18); put(body, cone(0.012, 0.04, m), 0.015, 0.6, -0.18); // ears
  for (let i = 0; i < 6; i++) put(body, ball(0.016, t, 0.6, 1, 1.4), 0, 0.42 + i * 0.024, -0.12 - i * 0.012); // mane
  body.add(limb([0, 0.36, 0.15], [0, 0.18, 0.2], 0.016, t, 0.024));             // tail
  const hips = [[-0.04, 0.3, 0.1], [0.04, 0.3, 0.1]], shoulders = [[-0.04, 0.3, -0.1], [0.04, 0.3, -0.1]];
  if (pose === 'rear') {
    for (const [x, y, z] of hips) { body.add(limb([x, y, z], [x, 0.16, z + 0.03], legR + 0.006, m, legR)); body.add(limb([x, 0.16, z + 0.03], [x, 0.0, z - 0.02], legR, m)); }
    for (const [x, y, z] of shoulders) { body.add(limb([x, y, z], [x, 0.24, z - 0.07], legR, m)); body.add(limb([x, 0.24, z - 0.07], [x, 0.3, z - 0.12], legR * 0.9, m)); }
    body.rotation.x = 0.62; body.position.set(0, -0.02, 0.06);                    // pivot up on the hind legs
    body.updateMatrixWorld();
  } else {
    for (const [x, y, z] of [...hips, ...shoulders]) { body.add(limb([x, y, z], [x, 0.15, z], legR + 0.005, m, legR)); body.add(limb([x, 0.15, z], [x, 0.0, z], legR * 0.85, m)); }
  }
  return g;
}
