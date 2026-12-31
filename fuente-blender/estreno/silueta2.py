import bpy,math
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;bpy.ops.import_scene.gltf(filepath='/home/claude/esc/pareja.glb')
m=bpy.data.materials.new('n');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0,0,0,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1
from mathutils import Vector
P=[]
for o in sc.objects:
    if o.type=='MESH':
        o.data.materials.clear();o.data.materials.append(m);P+=[o.matrix_world@Vector(c) for c in o.bound_box]
a=[min(p[i] for p in P) for i in range(3)];b=[max(p[i] for p in P) for i in range(3)];print('CAJA',a,b);c=[(x+y)/2 for x,y in zip(a,b)]
C=bpy.data.cameras.new('c');K=bpy.data.objects.new('c',C);sc.collection.objects.link(K);sc.camera=K;C.type='ORTHO';C.ortho_scale=(b[2]-a[2])*1.04
an=math.radians(35);K.location=(c[0]+6*math.sin(an),c[1]-6*math.cos(an),c[2]);K.rotation_euler=(math.pi/2,0,an)
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.render.film_transparent=True;sc.render.resolution_x=420;sc.render.resolution_y=420;sc.render.image_settings.color_mode='RGBA';sc.render.filepath='/home/claude/esc/estreno/sil.png';bpy.ops.render.render(write_still=True)
