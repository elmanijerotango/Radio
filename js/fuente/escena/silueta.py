import bpy,sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='/home/claude/esc/pareja.glb')
o=[q for q in bpy.data.objects if q.type=='MESH'][0];bpy.context.view_layer.update();P=[o.matrix_world@Vector(c) for c in o.bound_box];c=sum(P,Vector())/8;h=max(p.z for p in P)-min(p.z for p in P)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=True;s.render.film_transparent=True;s.render.resolution_x,s.render.resolution_y=900,1000
C=bpy.data.cameras.new('c');C.type='ORTHO';C.ortho_scale=h*1.06;K=bpy.data.objects.new('c',C);s.collection.objects.link(K);s.camera=K
L=bpy.data.lights.new('s','SUN');L.energy=5;q=bpy.data.objects.new('s',L);s.collection.objects.link(q)
import math
for i,a in enumerate((200,250,300,20,70,130)):
    a=math.radians(a);K.location=c+Vector((math.cos(a),math.sin(a),.05))*h*3;K.rotation_euler=(c-K.location).to_track_quat('-Z','Y').to_euler();q.rotation_euler=(math.radians(55),0,a+math.radians(140));s.render.filepath=f'/home/claude/esc/dia/sil{i}.png';bpy.ops.render.render(write_still=True)
