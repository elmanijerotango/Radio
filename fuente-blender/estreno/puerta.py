# La puerta de calle del salón, de noche. Hace la fachada (con el hueco transparente) y una hoja suelta
import bpy,math,sys,random
from mathutils import Vector
M=math;bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;R=random.Random(4)
MODO=sys.argv[1];PX=int(sys.argv[2]);S=int(sys.argv[3])
def mat(n,c,r=.5,m=0,e=None,ef=0,bump=0,esc=20,var=0):
    k=bpy.data.materials.new(n);k.use_nodes=True;t=k.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m
    if e:b.inputs['Emission Color'].default_value=(*e,1);b.inputs['Emission Strength'].default_value=ef
    if bump or var:
        g=t.nodes.new('ShaderNodeTexCoord');z=t.nodes.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=esc;z.inputs['Detail'].default_value=8;t.links.new(g.outputs['Object'],z.inputs['Vector'])
        if bump:q=t.nodes.new('ShaderNodeBump');q.inputs['Strength'].default_value=bump;q.inputs['Distance'].default_value=.02;t.links.new(z.outputs['Fac'],q.inputs['Height']);t.links.new(q.outputs['Normal'],b.inputs['Normal'])
        if var:
            y=t.nodes.new('ShaderNodeValToRGB');y.color_ramp.elements[0].color=(*[v*(1-var) for v in c],1);y.color_ramp.elements[1].color=(*[min(1,v*(1+var)) for v in c],1);y.color_ramp.elements[0].position=.35;y.color_ramp.elements[1].position=.65;t.links.new(z.outputs['Fac'],y.inputs['Fac']);t.links.new(y.outputs['Color'],b.inputs['Base Color'])
    return k
def madera():
    k=mat('madera',(.12,.028,.012),.28);t=k.node_tree;b=t.nodes['Principled BSDF'];g=t.nodes.new('ShaderNodeTexCoord');p=t.nodes.new('ShaderNodeMapping');p.inputs['Scale'].default_value=(9,9,.55);z=t.nodes.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=5;z.inputs['Detail'].default_value=9;z.inputs['Distortion'].default_value=1.2
    y=t.nodes.new('ShaderNodeValToRGB');y.color_ramp.elements[0].color=(.045,.009,.004,1);y.color_ramp.elements[1].color=(.27,.070,.024,1);y.color_ramp.elements[0].position=.3;y.color_ramp.elements[1].position=.72
    t.links.new(g.outputs['Object'],p.inputs['Vector']);t.links.new(p.outputs['Vector'],z.inputs['Vector']);t.links.new(z.outputs['Fac'],y.inputs['Fac']);t.links.new(y.outputs['Color'],b.inputs['Base Color']);b.inputs['Coat Weight'].default_value=.7;b.inputs['Coat Roughness'].default_value=.12;return k
MD=madera();PI=mat('piedra',(.30,.255,.21),.82,bump=.5,esc=26,var=.22);PO=mat('piedra2',(.20,.17,.145),.85,bump=.6,esc=30,var=.25);OR=mat('laton',(.95,.60,.22),.2,1);HI=mat('hierro',(.02,.02,.022),.4,.8);VE=mat('vereda',(.09,.085,.085),.22,bump=.35,esc=14,var=.3)
def vidrio():
    # vidrio esmerilado, con el salón encendido del otro lado
    k=bpy.data.materials.new('vid');k.use_nodes=True;t=k.node_tree;b=t.nodes['Principled BSDF'];g=t.nodes.new('ShaderNodeTexCoord');z=t.nodes.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=2.1;z.inputs['Detail'].default_value=2;y=t.nodes.new('ShaderNodeValToRGB')
    y.color_ramp.elements[0].color=(.62,.19,.035,1);y.color_ramp.elements[1].color=(1,.50,.13,1);y.color_ramp.elements[0].position=.32;y.color_ramp.elements[1].position=.70
    t.links.new(g.outputs['Object'],z.inputs['Vector']);t.links.new(z.outputs['Fac'],y.inputs['Fac']);t.links.new(y.outputs['Color'],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=.80;b.inputs['Base Color'].default_value=(.3,.12,.04,1);b.inputs['Roughness'].default_value=.25;return k
VI=vidrio();LZ=mat('luz',(1,.8,.5),.5,e=(1,.62,.26),ef=26)
def caja(x0,x1,y0,y1,z0,z1,m,bv=.012,col=None):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.scale=(x1-x0,y1-y0,z1-z0);o.location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);bpy.ops.object.transform_apply(location=False,scale=True);o.data.materials.append(m)
    if bv:q=o.modifiers.new('b','BEVEL');q.width=min(bv,(x1-x0)*.4,(y1-y0)*.4,(z1-z0)*.4);q.segments=3
    return o
def cil(p,r,h,m,eje='z',seg=40):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=seg,location=p,rotation=(0,0,0) if eje=='z' else (M.pi/2,0,0) if eje=='y' else (0,M.pi/2,0));o=bpy.context.object;o.data.materials.append(m);bpy.ops.object.shade_smooth();return o
def esf(p,r,m,e=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=p,segments=36,ring_count=20);o=bpy.context.object;o.scale=e;o.data.materials.append(m);bpy.ops.object.shade_smooth();return o
def arco(r0,r1,y0,y1,zc,m,a0=0,a1=180,n=64,cx=0):
    v=[];f=[]
    for i in range(n+1):
        a=M.radians(a0+(a1-a0)*i/n)
        for r,y in((r0,y0),(r1,y0),(r1,y1),(r0,y1)):v.append((cx+r*M.cos(a),y,zc+r*M.sin(a)))
    for i in range(n):
        for j in range(4):f.append((i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j))
    f+=[(3,2,1,0),(n*4,n*4+1,n*4+2,n*4+3)];q=bpy.data.meshes.new('a');q.from_pydata(v,[],f);o=bpy.data.objects.new('a',q);sc.collection.objects.link(o);q.materials.append(m);return o
W2,HP=1.05,2.75   # media abertura y alto de las hojas; arriba va el medio punto
Z0=.30            # altura del umbral (dos escalones)
def hoja(s):
    a=len(bpy.data.objects);O=set(bpy.data.objects);x=lambda u:(-W2+u if s<0 else W2-u);an=W2-.004
    def C(u0,u1,y0,y1,z0,z1,m,bv=.01):
        p,q=sorted((x(u0),x(u1)));return caja(p,q,y0,y1,Z0+z0,Z0+z1,m,bv)
    C(.004,.15,0,.07,0,HP,MD);C(an-.15,an,0,.07,0,HP,MD);C(.15,an-.15,0,.07,0,.24,MD);C(.15,an-.15,0,.07,.98,1.14,MD);C(.15,an-.15,0,.07,HP-.17,HP,MD)
    C(.15,an-.15,.035,.06,.24,.98,MD);C(.205,an-.205,.012,.05,.30,.92,MD,.028);C(.27,an-.27,.0,.03,.37,.85,MD,.02)
    C(.15,an-.15,.035,.045,1.14,HP-.17,VI,0)
    m=an/2
    for u in(.15,an-.15):C(u-.012 if u>m else u,u if u>m else u+.012,.0,.05,1.14,HP-.17,OR,.004)
    for z in(1.14,HP-.182):C(.15,an-.15,0,.05,z,z+.012,OR,.004)
    # reja de bronce: dos verticales, dos horizontales y un rombo
    for u in(m-.17,m+.17):C(u-.008,u+.008,.012,.034,1.14,HP-.17,OR,.003)
    for z in(1.40,2.32):C(.15,an-.15,.012,.034,z-.008,z+.008,OR,.003)
    for g in range(4):
        q=caja(-.18,.18,-.009,.009,-.008,.008,OR,.003);q.rotation_euler=(0,M.radians(60 if g in(0,2) else -60),0);q.location=(x(m)+(.085 if g in(0,3) else -.085),.02,Z0+1.86+(.145 if g<2 else -.145))
    esf((x(m),.012,Z0+1.86),.035,OR)
    # manijón
    u=an-.075
    for z in(1.02,1.62):cil((x(u),-.035,Z0+z),.013,.09,OR,'y');esf((x(u),-.08,Z0+z),.026,OR)
    cil((x(u),-.08,Z0+1.32),.017,.62,OR);C(u-.04,u+.04,-.004,.004,.92,1.72,OR,.003)
    C(.05,an-.02,-.006,.002,.03,.20,OR,.004)
    return [o for o in bpy.data.objects if o not in O]
fach=[];ant=set()
LEAFS=hoja(-1)+(hoja(1) if MODO=='todo' else [])
ant=set(bpy.data.objects)
# marco de madera y travesaño
for s in(-1,1):caja(*sorted((s*W2,s*(W2+.10))),-.05,.16,Z0,Z0+HP+.02,MD,.015)
caja(-W2-.10,W2+.10,-.08,.16,Z0+HP,Z0+HP+.20,MD,.02);caja(-W2-.10,W2+.10,-.10,-.06,Z0+HP+.01,Z0+HP+.03,OR,.004);caja(-W2-.10,W2+.10,-.10,-.06,Z0+HP+.17,Z0+HP+.19,OR,.004)
ZC=Z0+HP+.20;RA=W2+.0
arco(RA,RA+.10,-.05,.16,ZC,MD)
# abanico de vidrio
arco(0.001,RA,.06,.07,ZC,VI)
for g in(36,72,108,144):
    a=M.radians(g);q=caja(0,RA-.30,-.012,.012,-.011,.011,OR,.003);q.location=(M.cos(a)*(RA+.30)/2,.03,ZC+M.sin(a)*(RA+.30)/2);q.rotation_euler=(0,-a,0)
arco(.29,.315,.015,.045,ZC,OR);arco(RA-.025,RA,.0,.05,ZC,OR);arco(.66,.676,.02,.04,ZC,OR)
# letras de bronce en el travesaño
F=bpy.data.fonts.load('/home/claude/esc/estreno/m.ttf');c=bpy.data.curves.new('t','FONT');c.body='ESTUDIO TANGO';c.font=F;c.size=.155;c.space_character=1.22;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.012;c.bevel_depth=.002
o=bpy.data.objects.new('t',c);sc.collection.objects.link(o);o.rotation_euler=(M.pi/2,0,0);o.location=(0,-.095,Z0+HP+.10);LG=mat('letras',(1,.62,.24),.25,1,e=(1,.5,.15),ef=1.1);c.materials.append(LG)
# muro: sillares, con el hueco
X0=W2+.10;fil=.46
z=0;k=0
while z<6.6:
    for s in(-1,1):
        x=X0+.34;j=0;first=.45 if k%2 else .9
        while x<6.4:
            w=first if j==0 else .92;caja(*sorted((s*x,s*(x+w-.012))),-.02+R.uniform(-.004,.004),.25,z+.006,z+fil-.006,PI,.016);x+=w;j+=1
    z+=fil;k+=1
# pilastras a los lados y arco de piedra con dovelas
for s in(-1,1):
    caja(*sorted((s*X0,s*(X0+.34))),-.12,.25,.0,.55,PO,.03);caja(*sorted((s*(X0+.0),s*(X0+.30))),-.08,.25,.55,ZC-.16,PI,.02)
    caja(*sorted((s*(X0+.06),s*(X0+.24))),-.10,.0,.72,ZC-.36,PI,.02);caja(*sorted((s*(X0-.0),s*(X0+.36))),-.15,.25,ZC-.16,ZC+.0,PO,.03)
for i in range(13):
    a0,a1=180*i/13+.35,180*(i+1)/13-.35;kk=i==6;arco(X0+.0,X0+(.50 if kk else .38),-.19 if kk else -.11,.25,ZC,PO if kk else PI,a0,a1,10)
# relleno del muro alrededor del arco (con el hueco redondo)
n=48;v=[];f=[];RR=X0+.36
for i in range(n+1):
    a=M.pi*i/n;v+=[(RR*M.cos(a),.03,ZC+RR*M.sin(a))];t=min(3.2/max(abs(M.cos(a)),1e-6),(6.7-ZC)/max(M.sin(a),1e-6));v+=[(t*M.cos(a),.03,ZC+t*M.sin(a))]
for i in range(n):f.append((2*i,2*i+1,2*i+3,2*i+2))
q=bpy.data.meshes.new('w');q.from_pydata(v,[],f);o=bpy.data.objects.new('w',q);sc.collection.objects.link(o);q.materials.append(PI)
caja(-6.5,6.5,-.22,.2,6.0,6.25,PO,.04)
# escalones y vereda mojada
caja(-1.75,1.75,-.62,.3,0,.15,PO,.02);caja(-1.45,1.45,-.32,.3,.15,.30,PO,.02);caja(-8,8,-7,-.0,-.1,0,VE,0)
# faroles
for s in(-1,1):
    x=s*(X0+.86);z=2.45;caja(x-.06,x+.06,-.05,.0,z-.30,z+.10,HI,.01);cil((x,-.16,z-.22),.014,.26,HI,'y');cil((x,-.28,z-.17),.012,.10,HI)
    cil((x,-.28,z-.11),.105,.03,HI,seg=6);cil((x,-.28,z+.31),.125,.03,HI,seg=6);bpy.ops.mesh.primitive_cone_add(radius1=.14,radius2=.02,depth=.14,vertices=6,location=(x,-.28,z+.39));bpy.context.object.data.materials.append(HI);esf((x,-.28,z+.48),.025,HI)
    for g in range(6):a=M.radians(60*g);cil((x+.097*M.cos(a),-.28+.097*M.sin(a),z+.1),.006,.40,HI)
    esf((x,-.28,z+.08),.05,LZ,(1,1,1.5))
    l=bpy.data.lights.new('f','POINT');l.energy=46;l.color=(1,.60,.27);l.shadow_soft_size=.08;q=bpy.data.objects.new('f',l);q.location=(x,-.34,z+.08);sc.collection.objects.link(q)
def area(p,t,e,c,w,h):
    l=bpy.data.lights.new('a','AREA');l.energy=e;l.color=c;l.shape='RECTANGLE';l.size=w;l.size_y=h;q=bpy.data.objects.new('a',l);q.location=p;q.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(q);return q
area((-4,-6,7),(0,0,2),230,(.35,.5,1),4,4);area((0,-5,3.0),(0,0,1.8),42,(1,.72,.45),3,2)   # luna y luz de la calle
q=area((0,-.05,Z0+.012),(0,-3,0),9,(1,.55,.2),1.9,.02);  # lo que se cuela por debajo
fach=[o for o in bpy.data.objects if o not in ant and o.type!='LIGHT']
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.012,.02,.05,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7
C=bpy.data.cameras.new('c');K=bpy.data.objects.new('c',C);sc.collection.objects.link(K);sc.camera=K;C.type='ORTHO' if 0 else 'PERSP';D=16;K.location=(0,-D,2.3);K.rotation_euler=(M.pi/2,0,0);C.sensor_width=36
A,H=10.,6.2;C.lens=36*D/A;C.shift_y=(2.62-2.3)/A   # encuadre: 10 x 6,2 m, centrado a 2,62 m de alto
sc.render.engine='CYCLES';y=sc.cycles;y.samples=S;y.use_denoising=True;y.denoiser='OPENIMAGEDENOISE';y.max_bounces=6;sc.render.film_transparent=True;sc.render.resolution_x=PX;sc.render.resolution_y=round(PX*H/A);sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.35;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
if MODO=='fachada':
    for o in LEAFS:o.visible_camera=False
if MODO=='hoja':
    for o in fach:o.visible_camera=False
sc.render.filepath=f'/home/claude/esc/estreno/{MODO}.png';bpy.ops.render.render(write_still=True)
