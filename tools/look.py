# Look at raw models before fitting them: blender -b -P tools/look.py -- <outdir> a.glb b.glb ...
# Writes <name>.png: the model from the front (-y in Blender = +z in glTF), right, back and left, plus a line of facts.
import bpy, sys, os, math
from mathutils import Vector
out, *files = sys.argv[sys.argv.index('--') + 1:]
for f in files:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f)
    ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    c, s = (lo + hi) / 2, hi - lo
    name = os.path.splitext(os.path.basename(f))[0]
    print('FACTS', name, 'size', [round(v, 3) for v in s], 'faces', sum(len(o.data.polygons) for o in ms), 'meshes', len(ms), 'anims', len(bpy.data.actions),
          'imgs', [(i.name[:18], tuple(i.size)) for i in bpy.data.images][:8])
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
    sc.render.resolution_x = sc.render.resolution_y = 300; sc.render.film_transparent = False
    sc.world = bpy.data.worlds.new('w'); sc.world.color = (.35, .38, .42)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(s) * 1.35; R = max(s) * 4; cam.data.clip_end = R * 4; cam.data.clip_start = R / 1000
    fs = []
    for i, a in enumerate((0, 90, 180, 270)):
        a = math.radians(a - 90); d = Vector((math.cos(a), math.sin(a), 0.3)).normalized()
        cam.location = c + d * R; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = f'{out}/{name}.{i}.png'; bpy.ops.render.render(write_still=True); fs.append(sc.render.filepath)
