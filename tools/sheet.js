// Dev check: open http://localhost:8765/?shot=<world>&film , then run (await import('/tools/sheet.js')).sheet('<name>')
// Renders 8 views into one 2x4 sheet and posts it to the snapshot helper on :8779.
// Order: overview, White's view, Black's view, side of the armies | from the board centre: north, east, south, west
export async function sheet(name, cams) {
  const F = window.__film, id = F.THREE && new URLSearchParams(location.search).get('shot');
  for (let i = 0; i < 400 && !F.ready(id); i++) await new Promise((r) => setTimeout(r, 100));
  await new Promise((r) => setTimeout(r, 1200));
  const S = (await import('/sets.js?v=' + document.documentElement.innerHTML.match(/sets\.js\?v=(\d+)/)[1])).SETS[id];
  cams ||= [[7, 5.5, 9, 0, 0, 0], [0, 1.75, 5.2, 0, 0.4, -2], [0, 1.75, -5.2, 0, 0.4, 2], [6.2, 1.5, 0, 0, 0.4, 0], [0, 1.6, 0, 0, 2.2, -10], [0, 1.6, 0, 10, 2.2, 0], [0, 1.6, 0, 0, 2.2, 10], [0, 1.6, 0, -10, 2.2, 0]];
  const c = document.createElement('canvas'), W = 480, H = 270; c.width = W * 4; c.height = H * Math.ceil(cams.length / 4); const g = c.getContext('2d');
  F.renderer.setPixelRatio(1); F.renderer.setSize(960, 540, false); F.camera.aspect = 16 / 9; F.camera.updateProjectionMatrix();
  F.scene.traverse((o) => o.userData.tick && o.userData.tick(12));
  cams.forEach((v, i) => { F.camera.position.set(v[0], v[1], v[2]); F.camera.lookAt(v[3], v[4], v[5]); F.camera.updateMatrixWorld(); F.renderer.render(F.scene, F.camera); g.drawImage(F.renderer.domElement, (i % 4) * W, Math.floor(i / 4) * H, W, H); });
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
  const r = await fetch('http://127.0.0.1:8779/save?name=x' + name, { method: 'POST', body: b });
  const pos = F.scene.children.map((o) => o.type).length;
  return JSON.stringify({ ok: r.ok, eye: F.eye, tris: F.renderer.info.render.triangles, calls: F.renderer.info.render.calls, tex: F.renderer.info.memory.textures, title: S.title });
}
