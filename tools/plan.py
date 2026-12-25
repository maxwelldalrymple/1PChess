# Floor plan of a fitted room, to choose where the board goes.  blender -b -P tools/plan.py -- <scene.glb> <out.png> [cut 0..1 = slice height as a fraction of the room]
# Prints the size in glTF axes. The picture is square, centred on the model's footprint: left/right = x, up = -z, side = the longest side. Red crosses every 10% of the side.
import bpy, sys
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; cut = float(a[2]) if len(a) > 2 else 0.35
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0]); sc = bpy.context.scene
P = [o.matrix_world @ Vector(c) for o in sc.objects if o.type == 'MESH' for c in o.bound_box]
lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); c = (lo + hi) / 2; s = max(hi.x - lo.x, hi.y - lo.y); zc = lo.z + (hi.z - lo.z) * cut
me = bpy.data.meshes.new('grid'); V = []; F = []
for i in range(11):
    for j in range(11):
        x = c.x + (i / 10 - .5) * s; y = c.y + (j / 10 - .5) * s; e = s * (.008 if i != 5 and j != 5 else .014); w = s * .0015; z = zc - s * .001
        for dx, dy in ((e, w), (w, e)):
            n = len(V); V += [(x - dx, y - dy, z), (x + dx, y - dy, z), (x + dx, y + dy, z), (x - dx, y + dy, z)]; F.append((n, n + 1, n + 2, n + 3))
me.from_pydata(V, [], F); g = bpy.data.objects.new('grid', me); m = bpy.data.materials.new('r'); m.diffuse_color = (1, 0, 0, 1); me.materials.append(m); sc.collection.objects.link(g)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = s
cam.location = (c.x, c.y, zc + s); cam.data.clip_start = s; cam.data.clip_end = s * 3 + hi.z - lo.z
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'FLAT'; sc.display.shading.color_type = 'TEXTURE'; sc.render.resolution_x = sc.render.resolution_y = 700; sc.view_settings.view_transform = 'Standard'
sc.render.filepath = a[1]; bpy.ops.render.render(write_still=True)
print('PLAN', a[0].split('/')[-2], 'x', round(hi.x - lo.x, 2), 'height', round(hi.z - lo.z, 2), 'z', round(hi.y - lo.y, 2))
for o in sorted((o for o in sc.objects if o.type == 'MESH' and o != g), key=lambda o: -max(o.dimensions))[:int(a[3]) if len(a) > 3 else 0]:
    q = [o.matrix_world @ Vector(k) for k in o.bound_box]; l = [min(p[i] for p in q) for i in range(3)]; h = [max(p[i] for p in q) for i in range(3)]
    print('  M', o.name[:30], 'x', round((l[0] + h[0]) / 2 - c.x, 2), 'z', round(c.y - (l[1] + h[1]) / 2, 2), 'y', round(l[2] - lo.z, 2), '..', round(h[2] - lo.z, 2), 'size', round(h[0] - l[0], 2), round(h[1] - l[1], 2), [m.name[:18] for m in o.data.materials if m][:2])
