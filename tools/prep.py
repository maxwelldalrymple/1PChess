# Turn raw downloaded models into light, game-ready ones.
#   blender -b -P tools/prep.py -- <rawdir> <world> [role ...]
# Reads tools/worlds.json: { world: { role: {options} } }. Writes vendor/models/worlds/<world>/<role>.glb
# Piece options:  turn (deg about up, after which the front faces +z in glTF), pre (deg about up) then tilt [x,y,z] deg, both applied before turn, faces (limit), tex (max px),
#                 h (height in squares), w (max width), keep / drop (regex on object names), src (another raw file), rest, bind (false when a rigged model comes in folded up), weld (join seams before thinning), mirror, upright, arms (deg to lower T-posed arms), stack (collapse gaps between stacked parts)
# Scene options:  scene: true, faces, tex, drop
import bpy, sys, os, json, math, re
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
raw, world, *roles = sys.argv[sys.argv.index('--') + 1:]
cfg = json.load(open(os.path.join(HERE, 'worlds.json')))[world]
H = dict(k=1.42, q=1.3, b=1.18, n=1.02, r=0.98, p=0.8)

def bounds(ms):
    pts = [o.matrix_world @ v.co for o in ms for v in o.data.vertices]
    return Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])

for role in roles or list(cfg):
    o_ = cfg[role]; src = o_.get('src', f'1pcw-{world}-{role}.glb'); scene = o_.get('scene', False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(raw, src), guess_original_bind_pose=o_.get('bind', True))
    if o_.get('rest'): # skinned models whose stored pose is crumpled: use the pose they were modelled in
        for a in bpy.data.armatures: a.pose_position = 'REST'
        bpy.context.view_layer.update()
    if o_.get('arms'):
        for a in [x for x in bpy.context.scene.objects if x.type == 'ARMATURE']:
            for b in a.pose.bones:
                n = b.name.lower()
                if re.search(o_.get('armbone', r'(upper.?arm|(left|right)arm|^arm)'), n):
                    side = 1 if (a.matrix_world @ b.head).x > 0 else -1
                    m = a.matrix_world @ b.matrix; piv = m.translation.copy()
                    R = Matrix.Translation(piv) @ Matrix.Rotation(math.radians(o_['arms']) * side, 4, 'Y') @ Matrix.Translation(-piv)
                    b.matrix = a.matrix_world.inverted() @ (R @ m); bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); ms = []
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH' or not len(o.data.polygons): continue
        if re.search(r'^Icosphere', o.name) and any(a.type == 'ARMATURE' for a in bpy.data.objects): continue # bone display shape the importer adds
        if o_.get('drop') and re.search(o_['drop'], o.name): continue
        if o_.get('keep') and not re.search(o_['keep'], o.name): continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        me.transform(o.matrix_world); n = bpy.data.objects.new(o.name, me); ms.append(n)
    if o_.get('maxx'): # loose props laid out beside the room: drop everything centred past this fraction of the width
        lo, hi = bounds(ms); lim_ = lo.x + (hi.x - lo.x) * o_['maxx']; ms = [n for n in ms if sum(bounds([n]), Vector()).x / 2 < lim_]
    for o in list(bpy.data.objects):
        if o not in ms: bpy.data.objects.remove(o)
    for n in ms: bpy.context.scene.collection.objects.link(n)
    bpy.context.view_layer.update()
    if o_.get('stack'): # parts pulled apart for display: centre each part on the axis, then close the vertical gaps
        big = max(ms, key=lambda n: n.dimensions.z); lo, hi = bounds([big]); ax = (lo + hi) / 2
        info = []
        for n in ms:
            lo, hi = bounds([n]); c = (lo + hi) / 2
            if abs(c.x - ax.x) > o_['stack'] or abs(c.y - ax.y) > o_['stack']: n.data.transform(Matrix.Translation((ax.x - c.x, ax.y - c.y, 0)))
            info.append([lo.z, hi.z, n])
        info.sort(key=lambda t: t[0]); top = info[0][1]; shift = 0
        for lo_, hi_, n in info:
            if lo_ - shift > top: shift = lo_ - top
            n.data.transform(Matrix.Translation((0, 0, -shift))); top = max(top, hi_ - shift)
    total = sum(len(n.data.polygons) for n in ms); lim = o_.get('faces', 400000 if scene else 24000)
    if o_.get('weld'): # the file splits every triangle apart, which tears holes when it is thinned: join the seams first
        import bmesh
        for n in ms:
            bm = bmesh.new(); bm.from_mesh(n.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=max(n.dimensions) * 2e-5); bm.to_mesh(n.data); bm.free()
            if n.data.has_custom_normals:
                bpy.context.view_layer.objects.active = n; bpy.ops.mesh.customdata_custom_splitnormals_clear()
            n.data.set_sharp_from_angle(angle=math.radians(50))
    if total > lim:
        for n in ms:
            if len(n.data.polygons) < 60: continue
            md = n.modifiers.new('d', 'DECIMATE'); md.ratio = lim / total; md.use_collapse_triangulate = True
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        for n in ms:
            if n.modifiers: me = bpy.data.meshes.new_from_object(n.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); n.modifiers.clear(); n.data = me
    if not scene:
        for o in bpy.context.scene.objects: o.select_set(True)
        bpy.context.view_layer.objects.active = ms[0]
        if len(ms) > 1: bpy.ops.object.join()
        ob = bpy.context.view_layer.objects.active; ob.name = role; ms = [ob]
        if o_.get('mirror'): # half a model: reflect it across its open side ('-y' = the side facing the front in Blender)
            import bmesh
            ax = 'xyz'.index(o_['mirror'][1]); lo, hi = bounds(ms); pl = (lo if o_['mirror'][0] == '-' else hi)[ax] + o_.get('overlap', 0) * (hi - lo)[ax] * (1 if o_['mirror'][0] == '-' else -1)
            bm = bmesh.new(); bm.from_mesh(ob.data); d = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:])['geom']
            for v in [g for g in d if isinstance(g, bmesh.types.BMVert)]: v.co[ax] = 2 * pl - v.co[ax]
            bmesh.ops.reverse_faces(bm, faces=[g for g in d if isinstance(g, bmesh.types.BMFace)]); bm.to_mesh(ob.data); bm.free()
        if o_.get('upright'): # a piece lying or leaning: stand its longest axis up, wide end down
            import numpy as np
            P = np.array([v.co[:] for v in ob.data.vertices]); c = P.mean(0); w_, V = np.linalg.eigh(np.cov((P - c).T)); a = Vector(V[:, 2]); h_ = (P - c) @ V[:, 2]
            r_ = np.linalg.norm((P - c) - np.outer(h_, V[:, 2]), axis=1); m_ = (h_.min() + h_.max()) / 2; wide = lambda q: np.percentile(r_[q], 95)
            if wide(h_ > m_) > wide(h_ < m_): a = -a
            ob.data.transform(a.rotation_difference(Vector((0, 0, 1))).to_matrix().to_4x4() @ Matrix.Translation(-Vector(c)))
        t = o_.get('tilt', [0, 0, 0]) # glTF axes: x right, y up, z toward you -> Blender x, z, -y
        M = Matrix.Rotation(math.radians(o_.get('turn', 0)), 4, 'Z') @ Matrix.Rotation(math.radians(-t[2]), 4, 'Y') @ Matrix.Rotation(math.radians(t[1]), 4, 'Z') @ Matrix.Rotation(math.radians(t[0]), 4, 'X') @ Matrix.Rotation(math.radians(o_.get('pre', 0)), 4, 'Z')
        ob.data.transform(M); lo, hi = bounds(ms); s = hi - lo
        k = min(o_.get('h', H.get(role, 1)) / s.z, o_.get('w', 0.84) / max(s.x, s.y))
        ob.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)))
    for im in list(bpy.data.images): # palette PNGs make the exporter drop the texture: repaint them as plain RGBA
        if im.depth == 8 and im.has_data and im.size[0]:
            n = bpy.data.images.new(im.name + '_rgba', im.size[0], im.size[1], alpha=True); n.colorspace_settings.name = im.colorspace_settings.name
            n.pixels = im.pixels[:]; n.pack(); im.user_remap(n); bpy.data.images.remove(im)
    if o_.get('weld'): # scans are full of pinholes that show the sky through a wall: patch the small ones with the colour beside them
        import bmesh
        for n in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.data.uv_layers]:
            bm = bmesh.new(); bm.from_mesh(n.data); u = bm.loops.layers.uv.active; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
            new = bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=o_.get('holes', 40))['faces']; S = set(new)
            for f in new:
                near = next((l[u].uv.copy() for v in f.verts for l in v.link_loops if l.face not in S), None)
                if near is not None:
                    for l in f.loops: l[u].uv = near
                f.material_index = next((g.material_index for v in f.verts for g in v.link_faces if g not in S), 0)
            bmesh.ops.triangulate(bm, faces=new); bm.to_mesh(n.data); bm.free(); print('PATCHED', n.name, len(new))
    if o_.get('weld'): # thinning can stretch a triangle between two patches of the photo atlas, which shows as a dark fleck: give such a triangle one flat colour
        import numpy as np
        for n in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.data.uv_layers]:
            me = n.data; me.calc_loop_triangles(); T = len(me.loop_triangles); li = np.empty(T * 3, np.int32); me.loop_triangles.foreach_get('loops', li); vi = np.empty(T * 3, np.int32); me.loop_triangles.foreach_get('vertices', vi)
            co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi].reshape(-1, 3, 3)
            ul = me.uv_layers.active.data; uv = np.empty(len(ul) * 2, np.float32); ul.foreach_get('uv', uv); uv = uv.reshape(-1, 2); q = uv[li].reshape(-1, 3, 2)
            e = lambda z: np.linalg.norm(z - np.roll(z, 1, axis=1), axis=2).max(1)
            rt = e(q) / np.maximum(e(co), 1e-9); bad = rt > 3.5 * np.median(rt); lt = li.reshape(-1, 3)[bad]; uv[lt[:, 1]] = uv[lt[:, 0]]; uv[lt[:, 2]] = uv[lt[:, 0]]; ul.foreach_set('uv', uv.ravel()); print('MENDED', n.name, int(bad.sum()), 'of', T)
    tex = o_.get('tex', 2048 if scene else 1024)
    for im in bpy.data.images:
        if max(im.size) > tex: r = tex / max(im.size); im.scale(max(1, int(im.size[0] * r)), max(1, int(im.size[1] * r)))
    if o_.get('bleed'): # photo-scan atlases have black gaps between the patches, which show as dark specks once thinned: fill them from the neighbouring colours
        import numpy as np
        for im in bpy.data.images:
            W, H_ = im.size
            if W < 512: continue
            a = np.empty(W * H_ * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(H_, W, 4); ok = (a[..., :3].sum(-1) > 0.03).astype(np.float32)
            lv = [(a[..., :3] * ok[..., None], ok)]
            while min(lv[-1][1].shape) > 4: # shrink, averaging only real pixels
                c_, w_ = lv[-1]; f = lambda q: q[0::2, 0::2] + q[1::2, 0::2] + q[0::2, 1::2] + q[1::2, 1::2]
                w2 = f(w_); c2 = f(c_) / np.maximum(w2, 1e-6)[..., None]; k2 = (w2 > 0).astype(np.float32); lv.append((c2 * k2[..., None], k2))
            fill = lv[-1][0]
            for c_, w_ in reversed(lv[:-1]): fill = np.where(w_[..., None] > 0, c_, fill.repeat(2, 0).repeat(2, 1))
            a[..., :3] = fill; im.pixels.foreach_set(a.ravel()); im.update(); im.pack()
    out = os.path.join(ROOT, 'vendor/models/worlds', world); os.makedirs(out, exist_ok=True); p = f'{out}/{role}.glb'
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_image_format='WEBP', export_image_quality=o_.get('q', 82), export_animations=False, export_skins=False,
                              export_morph=False, export_cameras=False, export_lights=False, export_yup=True)
    raw_ = open(p, 'rb').read(); j = json.loads(raw_[20:20 + int.from_bytes(raw_[12:16], 'little')]) # never ship a model the game can't load
    bad = [i for i, t in enumerate(j.get('textures', [])) if t.get('source') is None and not t.get('extensions')]
    if bad: print('BROKEN TEXTURES', world, role, bad)
    lo, hi = bounds(ms)
    print('PREP', world, role, f'{os.path.getsize(p)/1e6:.1f}MB', 'faces', total, '->', sum(len(n.data.polygons) for n in ms), 'mats', len({m.name for n in ms for m in n.data.materials if m}), 'size', [round(v, 2) for v in hi - lo])
