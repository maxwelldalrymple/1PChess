// The 15 extra worlds. Each has six piece models + a room you play inside, fitted by tools/prep.py
// (settings in tools/worlds.json, credits in vendor/models/CREDITS.md). sets.js merges these into SETS.
import * as THREE from 'three';

const DIR = './vendor/models/worlds/';
const rgb = (c) => new THREE.Color(c);
const std = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, ...o });
const metal = (color, rough = 0.38) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough });
const glow = (color, k = 1.6) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: color, emissiveIntensity: k, roughness: 0.6 });

// ---------- pieces ----------
const PACKS = {}; // pack id -> { k: Object3D, ... }
export async function loadPack(id, loadGLTF) {
  const p = {};
  await Promise.all('kqbnrp'.split('').map(async (t) => {
    try { p[t] = unmirror((await loadGLTF(`${DIR}${id}/${t}.glb`)).scene, true); } catch (e) { console.warn('piece failed', id, t, e); }
  }));
  PACKS[id] = p;
}
// Side colour: blend a wash over the model's own texture, keeping its light and dark detail.
// old "specular/gloss" models arrive as perfect mirrors (ior 1000): give them ordinary surfaces, keeping the shine colour where the base is black
export function unmirror(root, lit) {
  if (lit) root.traverse((o) => { if (o.material?.isMeshBasicMaterial) { const b = o.material; o.material = new THREE.MeshStandardMaterial({ map: b.map, color: b.color, roughness: 0.7, transparent: b.transparent, alphaTest: b.alphaTest, side: b.side, vertexColors: b.vertexColors }); } }); // pieces take the room's light
  root.traverse((o) => { for (const m of [].concat(o.material || [])) {
    if (!(m.ior > 10)) continue;
    const dark = !m.map && m.color.r + m.color.g + m.color.b < 0.05, s = m.specularColor;
    if (dark && (m.specularColorMap || s.r + s.g + s.b > 0.05)) { m.color.copy(s); m.map = m.specularColorMap; m.metalness = 0.6; m.roughness = Math.max(m.roughness, 0.35); }
    m.ior = 1.5; m.specularColor.setRGB(1, 1, 1); m.specularColorMap = null; m.needsUpdate = true;
  } });
  return root;
}
function washed(m, [color, amount, shine, power = 0.6]) {
  const c = m.clone();
  if (shine !== undefined) { c.emissive = rgb(shine); c.emissiveIntensity = power; if (c.transparent) c.opacity = Math.max(c.opacity, 0.72); }
  c.onBeforeCompile = (s) => {
    s.uniforms.uWash = { value: rgb(color) }; s.uniforms.uAmt = { value: amount };
    s.fragmentShader = 'uniform vec3 uWash; uniform float uAmt;\n' + s.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n float lum = dot(diffuseColor.rgb, vec3(.3,.59,.11));\n diffuseColor.rgb = mix(diffuseColor.rgb, uWash * (0.45 + 0.9 * sqrt(lum)), uAmt);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance = mix(totalEmissiveRadiance, uWash * dot(totalEmissiveRadiance, vec3(.3,.59,.11)), uAmt);');
  };
  c.customProgramCacheKey = () => 'wash2';
  return c;
}
const BASE = [[0, 0], [0.4, 0], [0.41, 0.015], [0.4, 0.04], [0.375, 0.052], [0.37, 0.066], [0.385, 0.078], [0.375, 0.1], [0.34, 0.108], [0, 0.108]].map(([x, y]) => new THREE.Vector2(x, y));
const baseGeo = new THREE.LatheGeometry(BASE, 48), rimGeo = new THREE.TorusGeometry(0.377, 0.011, 8, 56).rotateX(Math.PI / 2).translate(0, 0.066, 0);
const made = new Map();
function packPiece(world, type, color) {
  const w = WORLDS[world], side = w.sides[color], key = world + type + color;
  if (!made.has(key)) {
    const src = PACKS[w.pack || world]?.[type]; if (!src) return null;
    const g = new THREE.Group(), body = src.clone(), cache = new Map();
    body.traverse((o) => {
      if (!o.isMesh) return;
      const one = (m) => { if (!cache.has(m)) cache.set(m, side.mat ? side.mat(m, type) : side.wash ? washed(m, side.washBy?.[type] || side.wash) : m); return cache.get(m); };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
    body.rotation.y = Math.PI; // files face +z, the game wants -z
    g.add(body);
    if (!w.noBase) { body.position.y = 0.106; g.add(new THREE.Mesh(baseGeo, side.base()), new THREE.Mesh(rimGeo, side.rim())); }
    made.set(key, g);
  }
  return made.get(key).clone();
}

// ---------- scenery extras ----------
function stars(n = 2600, r = 170, seed = 5) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, q = Math.sqrt(1 - z * z); p.set([q * Math.cos(a) * r, z * r, q * Math.sin(a) * r], i * 3);
    const b = 0.25 + 0.75 * rnd() ** 3, t = rnd(); c.set([b * (0.8 + 0.2 * t), b * 0.92, b * (1 - 0.2 * t)], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false }));
}
const NOISE = `float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
 float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;
function sky(frag, r = 180) { // a painted dome; frag sets vec3 col from vec3 d (direction) and float t
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 vd; void main(){ vd = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 vd; uniform float t; ${NOISE} void main(){ vec3 d = normalize(vd); vec3 col; ${frag} gl_FragColor = vec4(col,1.); #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }`.replace(' #include <tonemapping', '\n#include <tonemapping') });
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m); o.renderOrder = -10; o.userData.tick = (t) => { m.uniforms.t.value = t; }; return o;
}
const earth = (at, r) => { // the Earth from orbit: seas, land, moving cloud, blue rim
  const m = new THREE.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 vp, vn, ve; void main(){ vp = normalize(position); vec4 w = modelMatrix*vec4(position,1.); vn = normalize(mat3(modelMatrix)*normal); ve = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vp, vn, ve; uniform float t; ${NOISE}
      void main(){ float c = cos(t*.006), s = sin(t*.006); vec3 p = vec3(vp.x*c+vp.z*s, vp.y, -vp.x*s+vp.z*c);
      float l = smoothstep(.5,.54,fbm(p*2.3+3.)); float dry = fbm(p*5.+20.);
      vec3 col = mix(vec3(.01,.06,.2), mix(vec3(.05,.17,.06), vec3(.42,.32,.18), smoothstep(.42,.62,dry)), l); col = mix(col, vec3(.85), smoothstep(.82,.92,abs(p.y)+.08*dry));
      float cl = smoothstep(.48,.72,fbm(p*4.+vec3(t*.01,fbm(p*3.)*1.6,0.))); col = mix(col, vec3(1.), cl*.9);
      float sun = clamp(dot(vn, normalize(vec3(.5,.55,.6)))*1.25+.12,0.,1.); float rim = pow(1.-max(dot(vn,ve),0.),3.);
      gl_FragColor = vec4(col*sun*1.15 + vec3(.25,.55,1.)*rim*(.25+sun),1.);
      #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), m); o.position.set(...at); o.userData.tick = (t) => { m.uniforms.t.value = t; }; return o;
};
const BLACK_HOLE = `vec3 f = normalize(vec3(0.,.12,-1.)), u = normalize(vec3(.18,1.,.1)), rr = normalize(cross(f,u)); u = cross(rr,f);
  float z = dot(d,f); vec2 p = vec2(dot(d,rr),dot(d,u))/max(z,.001); float q = length(p); float a = atan(p.y,p.x);
  vec3 b = d; if(z>0.) b = normalize(d - (p.x*rr+p.y*u)*(.09/(q*q+.02))); float st = step(.9972,h(floor(b*260.))); vec3 neb = vec3(.09,.04,.16)*pow(fbm(b*3.),2.)*2.6 + vec3(.02,.06,.13)*fbm(b*5.+9.);
  col = neb + st*vec3(.9,.95,1.);
  if(z>0.){ float ring = q; vec2 e = vec2(p.x, p.y*5.2); float er = length(e); float ea = atan(e.y,e.x);
    float turb = fbm(vec3(er*9., cos(ea-t*.35/er)*3., sin(ea-t*.35/er)*3.)); float dop = 1.+.75*(-p.x/max(er,.1));
    vec3 hot = mix(vec3(1.,.36,.07), vec3(1.,.88,.65), smoothstep(.85,.28,er));
    float disk = smoothstep(.27,.33,er)*smoothstep(1.05,.45,er)*(.35+1.2*turb);
    float lens = smoothstep(.2,.225,ring)*smoothstep(.37,.24,ring)*(.6+.8*fbm(vec3(ring*30.,cos(a+t*.2)*2.,sin(a+t*.2)*2.)));
    col *= smoothstep(.2,.3,ring); col += hot*lens*1.7*dop; if(ring>.2||p.y<0.) col = mix(col, hot*dop*1.9, clamp(disk,0.,1.));
    col += vec3(1.,.85,.6)*.9*exp(-pow((ring-.207)*110.,2.)); }`;
function drift(n, box, color, size, vel, op = 0.8, seed = 3) { // snow, plankton, fireflies, dust: specks that drift and wrap round
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(rnd() - 0.5) * box[0], rnd() * box[1], (rnd() - 0.5) * box[2]], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 500);
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.4, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const o = new THREE.Points(g, new THREE.PointsMaterial({ color, size, map: new THREE.CanvasTexture(cv), transparent: true, opacity: op, depthWrite: false }));
  let last = 0; o.userData.tick = (t) => {
    const dt = Math.min(0.1, t - last); last = t;
    for (let i = 0; i < n; i++) { const k = i * 3; p[k] += (vel[0] + Math.sin(t * 0.5 + i) * 0.12) * dt; p[k + 1] += vel[1] * dt * (0.6 + (i % 7) / 9); p[k + 2] += (vel[2] + Math.cos(t * 0.4 + i * 1.7) * 0.12) * dt;
      if (p[k + 1] < 0) p[k + 1] += box[1]; else if (p[k + 1] > box[1]) p[k + 1] -= box[1];
      for (const j of [0, 2]) if (Math.abs(p[k + j]) > box[j] / 2) p[k + j] -= Math.sign(p[k + j]) * box[j]; }
    g.attributes.position.needsUpdate = true; };
  return o;
}
const lamp = (color, power, at, dist = 0) => { const l = new THREE.PointLight(color, power, dist, 1.6); l.position.set(...at); return l; };
const flicker = (l, amt = 0.18) => { const p = l.intensity; l.userData.tick = (t) => { l.intensity = p * (1 - amt / 2 + amt * (Math.sin(t * 11 + l.position.x) * 0.3 + Math.sin(t * 23.7 + l.position.z) * 0.2 + 0.5)); }; return l; };
const all = (...o) => { const g = new THREE.Group(); g.add(...o.filter(Boolean)); return g; };

const matte = (r = 0.75, m = 0.15, tint) => (root) => { for (const x of mats(root)) { // no glare patches on floors
  if ('roughness' in x) { x.roughness = Math.max(x.roughness, r); x.roughnessMap = null; x.metalness = Math.min(x.metalness, m); x.metalnessMap = null; }
  if (tint !== undefined && x.color && !x.map && x.color.r > 0.5 && !x.emissive?.getHex()) x.color.multiply(rgb(tint));
} };
const mats = (root) => { const S = new Set(); root.traverse((o) => { for (const x of [].concat(o.material || [])) S.add(x); }); return S; }; // each material once (meshes share them)
const scan = (tint = 0xffffff, gain = 1) => (root) => { for (const x of mats(root)) { x.color.multiply(rgb(tint)).multiplyScalar(gain); x.emissive?.multiply(rgb(tint)); x.side = THREE.DoubleSide; } }; // photo scans: mood tint, and no pinholes from flipped triangles
const lift = (g) => (root) => { for (const x of mats(root)) { x.side = THREE.DoubleSide; x.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n diffuseColor.rgb = pow(diffuseColor.rgb, vec3(${g.toFixed(2)}));`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance = pow(totalEmissiveRadiance, vec3(${g.toFixed(2)}));`); }; x.customProgramCacheKey = () => 'lift' + g; } }; // open up the shadows of a scan whose photos were taken in shade
const icy = (root) => { const M = new Map(); root.traverse((o) => { if (!o.isMesh) return; if (!M.has(o.material)) { const c = washed(o.material, [0x7fc4ec, 0.93]); c.roughness = 0.35; c.metalness = 0; M.set(o.material, c); } o.material = M.get(o.material); }); }; // any cave becomes an ice cave
const ground = (a, b, y, r0 = 0, r = 260, rep = 60) => { // mottled earth, grass or snow out to the horizon, for scenes that stop at an edge
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 256, 256); let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  x.fillStyle = b; for (let i = 0; i < 2600; i++) { x.globalAlpha = 0.08 + rnd() * 0.3; const q = 1 + rnd() * 7; x.beginPath(); x.ellipse(rnd() * 256, rnd() * 256, q, q * (0.3 + rnd()), rnd() * 3, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = new THREE.Mesh(new THREE.RingGeometry(r0, r, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.y = y; g.receiveShadow = true; return g; };
const winterWindow = () => { // the hall's open end becomes a tall window on a snowy night
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2014, roughness: 0.6 }), g = new THREE.Group(), bar = (w, h, d, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, 24); g.add(m); };
  for (let i = 0; i <= 8; i++) bar(i % 4 ? 0.35 : 0.9, 24, 0.7, -22.6 + i * 5.95, 12); for (const [y, h] of [[1.2, 2.6], [8, 0.35], [14, 0.35], [20, 0.35], [23.6, 0.9]]) bar(48, h, 0.6, 1.2, y);
  const snow = drift(900, [110, 45, 60], 0xffffff, 0.38, [0.4, -1.6, 0.2], 0.9); snow.position.z = 56; g.add(snow, ground('#c9d6ea', '#9fb2d2', -1.2)); return g; };
const gilt = (root) => root.traverse((o) => { if (o.isMesh) { o.material = metal(0xe8c06a, 0.32); o.material.side = THREE.DoubleSide; o.castShadow = true; } });
const rm = (id, o) => [{ file: `${DIR}${id}/scene.glb`, at: [0, -0.15, 0], ...o }];

// see-through materials without real refraction (32 refracting pieces would crawl)
const crystal = (color, em, op = 0.72, rough = 0.08) => { let m; return () => (m ||= new THREE.MeshPhysicalMaterial({ color, emissive: em, emissiveIntensity: 0.35, roughness: rough, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.06, transparent: true, opacity: op, envMapIntensity: 2.2 })); };
const solid = (o) => { let m; return () => (m ||= new THREE.MeshPhysicalMaterial(o)); };

// ---------- the worlds ----------
export const WORLDS = {
  orbital: {
    title: 'Orbital Station', env: 'Space station module', blurb: 'Astronauts and shuttles face off inside a station, with Earth turning below.',
    sides: { w: { base: () => std(0xc9d0d8, { roughness: 0.5 }), rim: () => glow(0x4db8ff), wash: [0xf2f5fa, 0.25], washBy: { q: [0xeef3fb, 0.8], r: [0xe6ecf5, 0.8] } },
      b: { base: () => std(0x1b1d22, { roughness: 0.5 }), rim: () => glow(0xff5a2a), wash: [0x8c2a1a, 0.42], washBy: { q: [0x5a1710, 0.3], r: [0x7a2416, 0.4] } } },
    board: { light: std(0xaeb7c2, { roughness: 0.6, metalness: 0.2 }), dark: std(0x2a3340, { roughness: 0.55, metalness: 0.3 }), band: glow(0x4db8ff), borderMat: std(0x3a424d, { metalness: 0.5 }), letterMat: glow(0x9bd8ff), frameMat: std(0x98a1ac, { metalness: 0.6, roughness: 0.5 }), frameBead: glow(0x4db8ff, 1.1), boardName: 'Station panels, light strips' },
    room: [{ file: DIR + 'orbital/hangar.glb', at: [0, -0.15, 0], size: 60, floorRay: true, rayFromFrac: 0.5, tune: matte(0.8, 0.1, 0x7d8792) }],
    light: { sun: [0xffffff, 1.3], hemi: [0xe6efff, 0x59626e, 1.3], env: 0.5 }, sky: 0x02040a, music: 'staunton',
    extra: () => all(stars(), earth([0, -190, -60], 130)),
  },
  lunar: {
    title: 'Lunar Base', env: 'Surface of the Moon', blurb: 'Landers, rovers and moonwalkers on grey dust, Earth hanging overhead.',
    sides: { w: { base: () => metal(0xd9dde2, 0.4), rim: () => metal(0xffffff, 0.3), wash: [0xeef0f3, 0.35], washBy: { q: [0xf2f3f5, 0.7] } }, b: { base: () => metal(0xc7912f, 0.4), rim: () => metal(0xffc95a, 0.3), wash: [0xd29a35, 0.62], washBy: { k: [0xd29a35, 0.85], r: [0xd29a35, 0.8] } } },
    board: { light: std(0xc9ccd0), dark: std(0x43464b), band: metal(0xd9a744), borderMat: std(0x5c6066), letterMat: metal(0xe8c06a), frameMat: metal(0xaeb3b9, 0.5), frameBead: metal(0xd9a744), boardName: 'Aluminium & gold foil' },
    room: rm('lunar', { size: 260, floorRay: true, clear: 6 }),
    light: { sun: [0xfffaf0, 3.4], sunAt: [9, 7, 4], hemi: [0x8fa3c4, 0x2a2a2c, 0.35], env: 0.25 }, sky: 0x000002, music: 'staunton',
    extra: () => all(stars(3200), earth([-70, 62, -110], 15)),
  },
  blackhole: {
    title: 'Black Hole Observatory', env: 'Starship bridge', blurb: 'Crystal pieces on the bridge of a ship, a black hole filling the window.', noBase: true,
    sides: { w: { mat: crystal(0xdff1ff, 0x3a7fb8, 0.7) }, b: { mat: crystal(0x5a2a8c, 0x4a0f86, 0.86) } },
    board: { light: std(0x8fa3bd, { roughness: 0.5, metalness: 0.3 }), dark: std(0x14121f, { roughness: 0.45, metalness: 0.4 }), band: glow(0xff8a3a), borderMat: std(0x1c1a2a, { metalness: 0.5 }), letterMat: glow(0xffb27a), frameMat: std(0x35324a, { metalness: 0.6, roughness: 0.45 }), frameBead: glow(0xff7a2a, 1.2), boardName: 'Obsidian, ember light' },
    room: rm('blackhole', { size: 150, floorRay: true, rayFromFrac: 0.5, tune: matte(0.55, 0.3) }),
    light: { sun: [0xffc79a, 1.3], sunAt: [0, 7, -9], hemi: [0x8a8fd0, 0x2a1c30, 0.8], env: 0.7 }, sky: 0x020106, music: 'rosewood',
    extra: () => sky(BLACK_HOLE),
  },
  abyss: {
    title: 'The Abyss', env: 'Gun deck of a sunken warship', blurb: 'Nautilus, seahorse and crab, inside the wreck of the Vasa.',
    sides: { w: { base: () => std(0xe8dcc4, { roughness: 0.5 }), rim: () => metal(0xd9b56a), wash: [0xf4e3c4, 0.35], washBy: { q: [0xffd0c0, 0.6, 0xff9a80, 0.7], n: [0xf0c890, 0.7] } }, b: { base: () => std(0x0e2a33, { roughness: 0.5 }), rim: () => glow(0x2fd6c8), wash: [0x1f6f7c, 0.62], washBy: { q: [0x2fd6c8, 0.7, 0x18b0a8, 0.8], n: [0x1f8a98, 0.85] } } },
    board: { light: std(0x7f9486), dark: std(0x17414a), band: glow(0x35d6c4, 1.1), borderMat: std(0x20343a), letterMat: glow(0x8ff0e4, 1.2), frameMat: std(0x4c3a2a, { roughness: 0.8 }), frameBead: metal(0x8a7a4a, 0.5), boardName: 'Sea stone & driftwood' },
    room: rm('abyss', { size: 106, turn: -0.1355, unlit: true, floorRay: true, rayFromFrac: 0.4, flat: [6.6, 6.6, 1.2], cut: [[7, 7, 1, 9.6]], tune: scan(0x9fdfe4, 5) }), fog: [10, 70],
    light: { sun: [0xbff2f4, 2.4], sunAt: [2, 10, 4], hemi: [0x8fdce4, 0x1a4a50, 1.7], env: 0.5 }, sky: 0x06262e, music: 'lewis',
    extra: () => all(drift(500, [40, 9, 40], 0xc8fff4, 0.05, [0.05, 0.08, 0.02], 0.6), lamp(0x3fe0d0, 40, [-6, 4, -6], 30), lamp(0x3a9fe0, 30, [7, 4, 6], 30)),
  },
  looking: {
    title: 'Through the Looking-Glass', env: 'Walled garden', blurb: 'Red against White on the lawn of a hidden garden.', noBase: true,
    sides: { w: { mat: solid({ color: 0xf3efe6, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35 }) }, b: { mat: solid({ color: 0xa80f1c, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 }) } },
    board: { light: std(0xcfc6b2), dark: std(0x8c1420), band: metal(0xd9a744), borderMat: std(0x1f5a2c, { roughness: 0.8 }), letterMat: metal(0xf0cf7a), frameMat: std(0xe6dfcf), frameBead: metal(0xd9a744), boardName: 'Red & white, garden green' },
    room: rm('looking', { size: 84, at: [2.3, -0.15, -8.4], floorRay: true, rayFromFrac: 0.35, rayAt: [2.2, 11.4], cut: [[6, 6, 0.1, 9]], twin: [0, 17.9], tune: (m) => { matte(0.9, 0)(m); lift(0.58)(m); } }),
    light: { sun: [0xfff0d0, 1.9], sunAt: [6, 11, 4], hemi: [0xbfe0ff, 0x5a5a38, 0.65], env: 0.35 }, sky: 0xb8d6ed, fog: [45, 190], music: 'staunton',
    extra: () => all(ground('#4f7a34', '#2f5a22', -1.25, 17), sky('float y = d.y; col = mix(vec3(.72,.84,.93), vec3(.16,.42,.78), smoothstep(-.05,.65,y)); float c = smoothstep(.5,.78,fbm(vec3(d.xz/max(y+.18,.06)*1.3 + t*.008, t*.004))); col = mix(col, vec3(1.), c*.85*smoothstep(-.02,.2,y));')),
  },
  egypt: {
    title: "Pharaoh's Temple", env: 'Painted temple of the Nile', blurb: 'Gods and pharaohs of gold and lapis among painted columns.',
    sides: { w: { base: () => metal(0xd9a744), rim: () => std(0x1f4fa0), wash: [0xf0c466, 0.55] }, b: { base: () => std(0x14264f, { roughness: 0.45 }), rim: () => metal(0xd9a744), wash: [0x2450a8, 0.62] } },
    board: { light: std(0xcdb780), dark: std(0x1a386e), band: metal(0xd9a744), borderMat: std(0x8c2f1e), letterMat: metal(0xf0c860), frameMat: std(0xcfae74), frameBead: metal(0xd9a744), meander: false, boardName: 'Sandstone, lapis & gold' },
    room: rm('egypt', { size: 80, at: [0, -0.15, -18.7], floorRay: true, tune: matte(0.8, 0.1) }),
    light: { sun: [0xffe2b0, 2.6], sunAt: [6, 10, 5], hemi: [0xcfe4ff, 0x8a6a40, 0.9], env: 0.45 }, sky: 0x8fbfe6, music: 'greek',
    extra: () => sky('col = mix(vec3(.93,.82,.64), vec3(.24,.5,.82), smoothstep(-.02,.5,d.y));'),
  },
  shogun: {
    title: "Shogun's Castle", env: 'Tatami room', blurb: 'A carved samurai army in red and black lacquer on the tatami.', noBase: true,
    sides: { w: { mat: solid({ color: 0x9c1410, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25 }) }, b: { mat: solid({ color: 0x17161a, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25 }) } },
    board: { light: std(0xdcb878), dark: std(0x33231a), band: metal(0xc9992e), borderMat: std(0x7a1510, { roughness: 0.5 }), letterMat: metal(0xe0b64a), frameMat: std(0x1a1210, { roughness: 0.45 }), frameBead: metal(0xc9992e), boardName: 'Kaya wood & lacquer' },
    room: [{ file: DIR + 'shogun/scene.glb', at: [-1.04, -0.15, -11.2], size: 52, turn: Math.PI / 2, floorRay: true, rayFromFrac: 0.5 }],
    light: { sun: [0xffe0b0, 2.0], sunAt: [7, 8, 3], hemi: [0xfff0d8, 0x7a6040, 1.0], env: 0.45 }, sky: 0xd8c49a, music: 'lewis',
    extra: () => all(sky('float a = atan(d.x, -d.z), y = d.y; col = mix(vec3(1.,.83,.62), vec3(.55,.72,.84), smoothstep(-.02,.55,y)); float c = smoothstep(.5,.75,fbm(vec3(a*2.+t*.004, y*9., 1.))); col = mix(col, vec3(1.,.94,.9), c*.6*smoothstep(.05,.2,y)); float m = .30 - pow(abs(a+.12), .72)*.36; float snow = smoothstep(.17+.03*fbm(vec3(a*40.,1.,2.)), .2, y); if (y < m) col = mix(vec3(.36,.45,.6), vec3(.97,.97,1.), snow); float h1 = .055+.05*fbm(vec3(a*3.,3.,1.)); if (y < h1) col = mix(vec3(.42,.52,.55), vec3(.6,.66,.66), y/h1); float h2 = .01+.045*fbm(vec3(a*6.,7.,1.)); if (y < h2) col = vec3(.2,.31,.22)*(.7+.6*fbm(vec3(a*60.,y*90.,2.)));'), drift(60, [30, 9, 30], 0xffb7c8, 0.13, [0.25, -0.3, 0.1], 0.95)),
  },
  neon: {
    title: 'Neon Alley', env: 'Night street, light rain', blurb: 'Androids, mechs and drones under the signs of a city that never sleeps.',
    sides: { w: { base: () => std(0xd8dde4, { roughness: 0.4, metalness: 0.4 }), rim: () => glow(0x26e0ff, 2), wash: [0xe8eef6, 0.42], washBy: { q: [0xe8eef6, 0.75], n: [0xe8eef6, 0.92], b: [0xe8eef6, 0.75] } }, b: { base: () => std(0x121216, { roughness: 0.4, metalness: 0.4 }), rim: () => glow(0xff2a9a, 2), wash: [0x3a1030, 0.6], washBy: { k: [0x3a1030, 0.88], p: [0x3a1030, 0.8], r: [0x3a1030, 0.8] } } },
    board: { light: std(0x5f6f86, { metalness: 0.3 }), dark: std(0x14141c, { metalness: 0.3 }), band: glow(0xff2a9a), borderMat: std(0x1b1b26), letterMat: glow(0x5fe8ff), frameMat: std(0x2a2a36, { metalness: 0.5 }), frameBead: glow(0x26e0ff, 1.5), boardName: 'Wet steel & neon' },
    room: [{ file: DIR + 'neon/scene.glb', at: [-4, -0.15, -17.6], size: 128, turn: Math.PI, floorRay: true, rayFromFrac: 0.3 }],
    light: { sun: [0x9fb8ff, 0.9], hemi: [0x6a7ac0, 0x301a34, 1.0], env: 0.5 }, sky: 0x05060f, music: 'rosewood',
    extra: () => all(sky('float a = atan(d.x,-d.z)*9., y = d.y; col = mix(vec3(.22,.05,.24), vec3(.01,.01,.04), smoothstep(0.,.5,y)); for (int i=0;i<3;i++) { float fi = float(i), s = a*(1.+fi*.6)+fi*3.7, b = floor(s), f = fract(s), H = .42-.1*fi - .3*h(vec3(b,fi,1.)); if (y < H) { vec2 g = vec2(f*7., y*(60.+fi*30.)); float on = step(.62, h(vec3(floor(g), b+fi*9.))) * step(.25,fract(g.x))*step(.35,fract(g.y)); vec3 k = mix(vec3(1.,.75,.4), h(vec3(b,2.,fi))>.5 ? vec3(.2,.9,1.) : vec3(1.,.25,.7), step(.6,h(vec3(floor(g),4.)))); col = vec3(.015,.015,.035)*(1.+fi) + k*on*(.35+.3*fi); } }'), drift(900, [30, 16, 30], 0xaec8ff, 0.035, [0.1, -9, 0], 0.5), lamp(0xff2a9a, 50, [-6, 4, -4], 26), lamp(0x26c8ff, 50, [6, 4, 4], 26)),
  },
  ice: {
    title: 'Ice Palace', env: 'Crystal ice cavern', blurb: 'The Lewis chessmen carved in clear ice and sapphire.', lewis: true,
    sides: { w: { mat: crystal(0xe8f7ff, 0x5fb4e0, 0.82, 0.18) }, b: { mat: crystal(0x123f9e, 0x0a2a86, 0.9, 0.16) } },
    board: { light: std(0x88aabd, { roughness: 0.55 }), dark: std(0x1f4a7a, { roughness: 0.45 }), band: metal(0xe6eef4), borderMat: std(0x4f7f9c), letterMat: metal(0xffffff), frameMat: std(0x7fa9bf, { roughness: 0.55 }), frameBead: metal(0xe6eef4), boardName: 'Frost & sapphire' },
    room: rm('ice', { size: 47, floorRay: true, rayFromFrac: 0.5, flat: [7, 7, 1.5], cut: [[7.5, 7.5, 1.5, 9]], tune: icy }),
    light: { sun: [0xe6f6ff, 1.5], hemi: [0xa8dcff, 0x2a4a78, 0.7], env: 0.5 }, sky: 0x0b2440, music: 'staunton',
    extra: () => drift(500, [34, 12, 34], 0xffffff, 0.06, [0.15, -0.45, 0.05], 0.9),
  },
  forest: {
    title: 'Enchanted Forest', env: 'Moonlit road through the trees', blurb: 'A stag king, a treeman and mushroom folk under the moon.',
    sides: { w: { base: () => std(0xc9b48a, { roughness: 0.75 }), rim: () => glow(0xffe08a, 1.2), wash: [0xf0e2b8, 0.4] }, b: { base: () => std(0x20301f, { roughness: 0.75 }), rim: () => glow(0x5af08a, 1.2), wash: [0x1f4a2c, 0.6], washBy: { q: [0x1f4a2c, 0.85] } } },
    board: { light: std(0xcdbb8c), dark: std(0x2f4a2a), band: metal(0xb98a3a, 0.5), borderMat: std(0x4a3420, { roughness: 0.8 }), letterMat: metal(0xe0c070), frameMat: std(0x3a2817, { roughness: 0.85 }), frameBead: glow(0x7af0a0, 0.8), boardName: 'Moss & old oak' },
    room: rm('forest', { size: 330, at: [42, -0.15, -76.5], floorRay: true, clear: 6, flat: [6.2, 6.2, 2], tune: matte(0.85, 0.05) }), fog: [14, 90],
    light: { sun: [0xbcd0ff, 2.0], sunAt: [-7, 12, -3], hemi: [0x6a8ad0, 0x18281c, 0.9], env: 0.3 }, sky: 0x0c1830, music: 'lewis',
    extra: () => all(sky('col = mix(vec3(.07,.12,.22), vec3(.02,.035,.1), smoothstep(0.,.6,d.y)); vec3 m = normalize(vec3(-.5,.62,-.6)); float q = distance(d,m); col += vec3(.95,.97,1.)*smoothstep(.062,.056,q)*(.75+.3*fbm(d*22.)) + vec3(.3,.42,.7)*exp(-q*5.); col += step(.9975,h(floor(d*230.)))*.7*smoothstep(.1,.4,d.y);'), drift(140, [24, 4, 24], 0xd8ff7a, 0.1, [0.1, 0.05, 0.06], 1), lamp(0xffc86a, 16, [0, 3, 0], 14)),
  },
  sky: {
    title: 'Sky Galleon', env: "Captain's cabin", blurb: 'Brass and copper clockwork in the cabin of a flying galleon.', noBase: true,
    sides: { w: { wash: [0xf2c566, 0.45] }, b: { wash: [0x4a3a3a, 0.62] } },
    board: { light: metal(0xd2a75a, 0.55), dark: std(0x3a2418), band: metal(0xb87333), borderMat: std(0x4a2c1a), letterMat: metal(0xe8c27a), frameMat: metal(0x8a5a30, 0.55), frameBead: metal(0xe0b060), boardName: 'Brass, copper & teak' },
    room: rm('sky', { size: 92, at: [0, -0.15, -0.8], floorRay: true, rayFromFrac: 0.215, rayAt: [7, 0.8], cut: [[5.5, 7, 0.4, 7]], flat: [5.65, 5.65, 0.5], tune: scan(0xb08a68) }),
    light: { sun: [0xffe0b0, 2.0], hemi: [0xe8d8c0, 0x4a3020, 0.9], env: 0.6 }, sky: 0x9cc4e8, music: 'staunton',
    extra: () => sky('col = mix(vec3(.98,.78,.56), vec3(.2,.44,.78), smoothstep(-.1,.55,d.y)); float c = smoothstep(.42,.7,fbm(vec3(d.x*3.+t*.03, d.y*7., d.z*3.))); col = mix(col, vec3(1.,.95,.88), c*smoothstep(.45,-.25,d.y));'),
  },
  venice: {
    title: 'Venetian Masquerade', env: 'Palazzo salon', blurb: 'Ruby and emerald glass in a gilded panelled salon.', pack: 'blackhole', noBase: true,
    sides: { w: { mat: crystal(0xd01030, 0x7a0418, 0.88) }, b: { mat: crystal(0x0f8a4e, 0x04502a, 0.88) } },
    board: { light: std(0xb9a98a, { roughness: 0.6 }), dark: std(0x2a1020, { roughness: 0.5 }), band: metal(0xe0b04a), borderMat: std(0x5a1030, { roughness: 0.5 }), letterMat: metal(0xf4d080), frameMat: metal(0xb98a3a, 0.55), frameBead: metal(0xf0cc70), boardName: 'Ivory, plum & gilt' },
    room: [{ file: DIR + 'venice/scene.glb', at: [9.5, -0.15, -0.16], size: 119, turn: 1.876, unlit: true, floorRay: true, rayFromFrac: 0.22, cut: [[16, 9, 2.4, 48], [15.5, 6, 0.12, 2.4]], tune: scan() }, // the board stands on the billiard table
      { file: DIR + 'venice/mask.glb', at: [-10.5, -0.15, -3], size: 3, turn: 1.2, tune: gilt }, { file: DIR + 'venice/mask.glb', at: [10.5, -0.15, 3], size: 3, turn: -1.9, tune: gilt }],
    light: { sun: [0xffdcae, 1.6], hemi: [0xffe8cc, 0x5a3820, 0.9], env: 0.8 }, sky: 0x1a100c, music: 'rosewood',
    extra: () => { const cloth = new THREE.Mesh(new THREE.PlaneGeometry(29, 13.4), new THREE.MeshBasicMaterial({ color: 0x3f86b4 })); cloth.rotation.x = -Math.PI / 2; cloth.position.y = -0.3; return all(cloth, drift(70, [22, 8, 22], 0xffd890, 0.07, [0.1, -0.15, 0.05], 0.9)); }, // cloth: fills the gaps left by the cue and balls
  },
  jade: {
    title: 'Jade Pyramid', env: 'Walled temple court', blurb: 'Jaguar, maize god and turtle in jade and obsidian.',
    sides: { w: { base: () => std(0x2f8a5e, { roughness: 0.4, clearcoat: 0.5 }), rim: () => metal(0xe0b04a), wash: [0x4fc48a, 0.72] }, b: { base: () => std(0x141416, { roughness: 0.35, clearcoat: 0.6 }), rim: () => metal(0xe0b04a), wash: [0x2a2a30, 0.8] } },
    board: { light: std(0x8fc9a4, { roughness: 0.55 }), dark: std(0x1c3a30, { roughness: 0.5 }), band: metal(0xe0b04a), borderMat: std(0x6a6250, { roughness: 0.85 }), letterMat: metal(0xf0c860), frameMat: std(0x8a8068, { roughness: 0.9 }), frameBead: metal(0xe0b04a), meander: true, boardName: 'Jade, gold & temple stone' },
    room: rm('jade', { size: 110, at: [-32.4, -0.15, -21.7], floorRay: true, twin: [0, 9.3], tune: matte(0.9, 0.05) }),
    light: { sun: [0xffeccb, 2.4], sunAt: [6, 11, 3], hemi: [0xbfe0ff, 0x4a5a30, 0.9], env: 0.4 }, sky: 0xcfe4dc, fog: [45, 190], music: 'greek',
    extra: () => all(ground('#5b5d36', '#3f4a26', -0.35), sky('col = mix(vec3(.8,.9,.86), vec3(.18,.46,.8), smoothstep(-.05,.6,d.y)); float c = smoothstep(.52,.8,fbm(vec3(d.xz/max(d.y+.2,.08)*1.2 + t*.01, 2.))); col = mix(col, vec3(1.), c*.8*smoothstep(0.,.25,d.y));')),
  },
  nutcracker: {
    title: 'The Nutcracker', env: 'Panelled hall at Christmas', blurb: 'Toys that wake at midnight: a nutcracker, a ballerina, a jack-in-the-box.',
    sides: { w: { base: () => std(0xb0182a, { roughness: 0.4, clearcoat: 0.5 }), rim: () => metal(0xe8bc50), wash: [0xffffff, 0] }, b: { base: () => std(0x1c3b2a, { roughness: 0.4, clearcoat: 0.5 }), rim: () => metal(0xc8ccd4), wash: [0x2a3c74, 0.74] } },
    board: { light: std(0xf0e2c4), dark: std(0x8c1624), band: metal(0xe8bc50), borderMat: std(0x1c4a30, { roughness: 0.6 }), letterMat: metal(0xf4d080), frameMat: std(0x5a1a14, { roughness: 0.5 }), frameBead: metal(0xe8bc50), boardName: 'Toy-box red & green' },
    room: [...rm('nutcracker', { size: 106, at: [-6.5, -0.15, -29], floorRay: true, rayFromFrac: 0.5, rayAt: [13, 32], cut: [[6, 6.5, 0.05, 9]] }),
      { file: DIR + 'nutcracker/tree.glb', at: [15, -0.15, -13], size: 19 }, { file: DIR + 'nutcracker/globe.glb', at: [12, -0.15, 1], size: 5 }],
    light: { sun: [0xffdcae, 1.8], hemi: [0xffe6c8, 0x4a3020, 0.9], env: 0.5 }, sky: 0x101828, music: 'rosewood',
    extra: () => all(flicker(lamp(0xff9a4a, 40, [8, 3, 0], 30)), winterWindow(), sky('col = mix(vec3(.16,.2,.34), vec3(.02,.03,.09), smoothstep(-.05,.6,d.y)); col += vec3(step(.9975, h(floor(d*180.))))*.8*smoothstep(.05,.3,d.y);')),
  },
  haunted: {
    title: 'Haunted Manor', env: 'Crypt beneath the church', blurb: 'Reapers, weeping angels and restless ghosts among the gravestones.',
    sides: { w: { base: () => std(0xd8d2c0, { roughness: 0.7 }), rim: () => glow(0xffd890, 0.9), wash: [0xf0e8d0, 0.5] }, b: { base: () => std(0x15181c, { roughness: 0.6 }), rim: () => glow(0x5affc0, 1.4), mat: (m) => { const c = washed(m, [0x4fd8b0, 0.7]); c.emissive = rgb(0x0a5a48); c.emissiveIntensity = 0.7; c.transparent = true; c.opacity = 0.8; return c; } } },
    board: { light: std(0xb8b09c, { roughness: 0.8 }), dark: std(0x2a2628, { roughness: 0.75 }), band: metal(0x8a8f98, 0.5), borderMat: std(0x3a3438, { roughness: 0.85 }), letterMat: metal(0xc8ccd4), frameMat: std(0x4a4648, { roughness: 0.9 }), frameBead: metal(0x8a8f98, 0.5), boardName: 'Bone, slate & iron' },
    room: [{ file: DIR + 'haunted/scene.glb', at: [0, -0.15, -14.4], size: 164, unlit: true, floorRay: true, rayFromFrac: 0.4, flat: [6.5, 6.5, 1], tune: scan(0xc6cede) }], fog: [30, 190],
    light: { sun: [0x9fb4e0, 0.9], hemi: [0x6a7aa8, 0x1a1418, 0.7], env: 0.3 }, sky: 0x32281e, music: 'lewis',
    extra: () => all(flicker(lamp(0xff9a40, 34, [-5.8, 2.4, -5.8], 24)), flicker(lamp(0xff9a40, 34, [5.8, 2.4, 5.8], 24)), lamp(0x4fe0c0, 14, [0, 5, -9], 20), drift(260, [26, 5, 26], 0xa8c8c0, 0.09, [0.12, 0.03, 0.05], 0.28)),
  },
};

export function makeWorlds({ ornateBoard, downloadedBoard, lewisPiece, playlists }) {
  const out = {};
  for (const [id, w] of Object.entries(WORLDS)) {
    const b = w.board, spec = { letters: true, steps: [[0.4, 0.05]], rosette: b.frameBead, seed: id.length * 7 + 3, ...b };
    const make = () => ornateBoard(spec);
    out[id] = {
      title: w.title, env: w.env, blurb: w.blurb, preview: `./previews/${id}.jpg`, name: `${w.title} · ${w.env}`,
      board: { light: b.light.color.getHex(), dark: b.dark.color.getHex(), frame: b.frameMat.color.getHex(), sky: w.sky },
      boards: [{ key: 'ornate', name: b.boardName, make }, { key: 'marble', name: 'Marble, gold letters', make: () => downloadedBoard('marble') }, { key: 'onyx', name: 'Onyx & marble', make: () => downloadedBoard('onyx') }],
      makeBoard: make, backdrop: w.room, extra: w.extra, view: { fog: w.fog ?? null, hideFloor: true, light: w.light },
      mats: () => ({}), pack: w.lewis ? null : (w.pack || id), playFrom: w.music,
      piece: (type, color) => (w.lewis ? lewisPiece(type, color, w.sides[color]) : packPiece(id, type, color)) || new THREE.Group(),
    };
  }
  return out;
}
