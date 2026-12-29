import bpy,bmesh,math,os,random
from math import sin,cos,pi,radians as R
from mathutils import Vector,Matrix
DIR=globals().get('DIR') or os.path.dirname(os.path.abspath(__file__))
random.seed(7)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
sc=bpy.context.scene
def col(n):
    c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
SAL,MES=col('Salon'),col('Mesa')
ACT=SAL
def root(n,c):
    o=bpy.data.objects.new(n,None);c.objects.link(o);return o
RS=root('SALON',SAL)
PADRE=RS
def normales(o):
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(o.data);b.free();return o
def grupo(n,loc=(0,0,0),rot=(0,0,0),s=1):
    o=root(n,ACT);o.location=loc;o.rotation_euler=[R(a) for a in rot];o.scale=(s,s,s);o.parent=PADRE;return o
# ---------- materiales
def PBR(t):return next(q for q in t.nodes if q.type=='BSDF_PRINCIPLED')
def mat(n,color=(.8,.8,.8),met=0,rug=.5,emi=None,fue=0,coat=0,sheen=0,trans=0,ior=1.45,nodos=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=PBR(m.node_tree);i=b.inputs
    i['Base Color'].default_value=(*color,1);i['Metallic'].default_value=met;i['Roughness'].default_value=rug;i['IOR'].default_value=ior
    if emi:i['Emission Color'].default_value=(*emi,1);i['Emission Strength'].default_value=fue
    i['Coat Weight'].default_value=coat;i['Coat Roughness'].default_value=.08;i['Sheen Weight'].default_value=sheen;i['Transmission Weight'].default_value=trans
    if sheen:i['Sheen Roughness'].default_value=.35;i['Sheen Tint'].default_value=(*[min(1,c*3+.1) for c in color],1)
    if nodos:nodos(m.node_tree,b)
    return m
def veta(a,b,esc=(1,14,14),bump=.06):
    def f(t,p):
        N=t.nodes.new;L=t.links.new;tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=esc
        n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.5;n.inputs['Detail'].default_value=8;n.inputs['Distortion'].default_value=1.2
        r=N('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.32;r.color_ramp.elements[1].position=.72
        r.color_ramp.elements[0].color=(*a,1);r.color_ramp.elements[1].color=(*b,1)
        bp=N('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.002
        L(tc.outputs['Object'],mp.inputs[0]);L(mp.outputs[0],n.inputs['Vector']);L(n.outputs[0],r.inputs[0]);L(r.outputs[0],p.inputs['Base Color']);L(n.outputs[0],bp.inputs['Height']);L(bp.outputs[0],p.inputs['Normal'])
    return f
def parquet(t,p):
    N=t.nodes.new;L=t.links.new;tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,0,R(45));mp.inputs['Scale'].default_value=(1,1,1)
    br=N('ShaderNodeTexBrick');br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=.62;br.inputs['Row Height'].default_value=.115;br.inputs['Mortar Size'].default_value=.0035
    br.inputs['Color1'].default_value=(.16,.045,.014,1);br.inputs['Color2'].default_value=(.075,.02,.007,1);br.inputs['Mortar'].default_value=(.012,.004,.002,1);br.offset=.37
    n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.2;n.inputs['Detail'].default_value=6
    mr=N('ShaderNodeMapRange');mr.inputs[3].default_value=.13;mr.inputs[4].default_value=.33
    n2=N('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=3;m2=N('ShaderNodeMapping');m2.inputs['Scale'].default_value=(3,40,1);m2.inputs['Rotation'].default_value=(0,0,R(45))
    mx=N('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.55
    bp=N('ShaderNodeBump');bp.inputs['Strength'].default_value=.12;bp.inputs['Distance'].default_value=.003;bp.invert=True
    L(tc.outputs['Object'],mp.inputs[0]);L(mp.outputs[0],br.inputs[0]);L(tc.outputs['Object'],n.inputs['Vector']);L(n.outputs[0],mr.inputs[0]);L(mr.outputs[0],p.inputs['Roughness'])
    L(tc.outputs['Object'],m2.inputs[0]);L(m2.outputs[0],n2.inputs['Vector'])
    L(br.outputs['Color'],mx.inputs[6]);L(n2.outputs['Color'],mx.inputs[7]);L(mx.outputs[2],p.inputs['Base Color']);L(br.outputs['Fac'],bp.inputs['Height']);L(bp.outputs[0],p.inputs['Normal'])
MADERA=mat('Madera radio',rug=.22,coat=.8,nodos=veta((.055,.012,.004),(.24,.065,.018)))
MESAM=mat('Madera mesa',rug=.25,coat=.5,nodos=veta((.07,.017,.006),(.25,.075,.024),(1.2,16,16)))
PANEL=mat('Boiserie',rug=.38,nodos=veta((.05,.014,.007),(.17,.05,.019),(9,9,.7),.03))
OSCURA=mat('Madera oscura',(.022,.008,.005),rug=.4)
PISO=mat('Parquet',rug=.2,coat=.35,nodos=parquet)
ORO=mat('Oro',(.95,.56,.2),1,.2);LATON=mat('Laton viejo',(.55,.29,.1),1,.33);PLATA=mat('Cromo calido',(.86,.68,.48),1,.17)
NEGRO=mat('Negro',(.006,.005,.005),rug=.45);LACA=mat('Laca',(.006,.005,.005),rug=.12,coat=1);CUERO=mat('Cuero',(.011,.009,.008),rug=.42)
TERCIO=mat('Terciopelo',(.26,.006,.010),rug=.75,sheen=.9);MANTEL=mat('Mantel',(.27,.008,.012),rug=.7,sheen=.4);CINTA=mat('Cinta',(.42,.006,.02),rug=.45,sheen=.3)
FIELTRO=mat('Fieltro',(.035,.027,.025),rug=.95,sheen=.6)
OPAL=mat('Opalina',(1,.8,.5),rug=.3,emi=(1,.62,.26),fue=2.6);BOMBITA=mat('Bombita',(1,.8,.5),emi=(1,.60,.24),fue=16);PANTA=mat('Pantallita',(1,.7,.4),emi=(1,.50,.17),fue=9)
CRISTAL=mat('Cristal arana',(1,.8,.5),rug=.2,emi=(1,.5,.17),fue=2.4)
VIDRIO=mat('Vidrio',(1,1,1),rug=0,trans=1,ior=1.45);WHISKY=mat('Whisky',(.9,.30,.05),rug=0,trans=1,ior=1.34,emi=(1,.22,.02),fue=.10);HIELO=mat('Hielo',(.95,.95,1),rug=.12,trans=1,ior=1.31)
HOJA=mat('Hoja',(.035,.085,.018),rug=.4,sheen=.1);TELA=mat('Tela parlante',(.05,.022,.01),rug=.9);HIERRO=mat('Hierro',(.03,.018,.012),.8,.4)
# ---------- geometria
def pon(o,m,p=None,suave=True,loc=None,rot=None):
    if o.name not in ACT.objects:
        for c in o.users_collection:c.objects.unlink(o)
        ACT.objects.link(o)
    if m:
        o.data.materials.clear();o.data.materials.append(m)
    o.parent=p or PADRE
    if loc is not None:o.location=loc
    if rot is not None:o.rotation_euler=[R(a) for a in rot]
    if suave and o.type=='MESH':
        for f in o.data.polygons:f.use_smooth=True
    return o
def malla(n,v,f,m,p=None,suave=True,loc=None,rot=None):
    d=bpy.data.meshes.new(n);d.from_pydata([tuple(x) for x in v],[],f);d.update();return pon(bpy.data.objects.new(n,d),m,p,suave,loc,rot)
def caja(n,s,loc,m,p=None,bis=0,seg=3,rot=None):
    x,y,z=[a/2 for a in s];v=[(i,j,k) for i in(-x,x) for j in(-y,y) for k in(-z,z)]
    o=malla(n,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,p,bis>0,loc,rot)
    if bis:
        b=o.modifiers.new('b','BEVEL');b.width=bis;b.segments=seg;b.limit_method='ANGLE';w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def torno(n,perfil,m,p=None,loc=None,rot=None,seg=48,f=None):
    v=[];k=len(perfil)
    for i in range(seg):
        a=2*pi*i/seg
        for r,z in perfil:
            q=f(a,r,z) if f else (r*cos(a),r*sin(a),z);v.append(q)
    c=[(i*k+j,((i+1)%seg)*k+j,((i+1)%seg)*k+j+1,i*k+j+1) for i in range(seg) for j in range(k-1)]
    o=malla(n,v,c,m,p,True,loc,rot);return o
def esfera(n,r,loc,m,p=None,s=(1,1,1),seg=20):
    return torno(n,[(max(1e-5,r*sin(pi*i/12)*1),-r*cos(pi*i/12)*s[2]) for i in range(13)],m,p,loc,seg=seg)
def tubo(n,pts,r,m,p=None,loc=None,rot=None,cierra=False,suave=True,res=2,plano=None):
    d=bpy.data.curves.new(n,'CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=res;d.use_fill_caps=True
    s=d.splines.new('NURBS' if suave else 'POLY');s.points.add(len(pts)-1)
    for q,w in zip(s.points,pts):q.co=(*w,1)
    s.use_cyclic_u=cierra
    if suave:s.order_u=3;s.use_endpoint_u=not cierra
    o=bpy.data.objects.new(n,d);return pon(o,m,p,False,loc,rot)
def rrect(w,h,r,y=0,n=8):
    P=[]
    for cx,cz,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        P+=[(cx+r*cos(R(a0+90*i/n)),y,cz+r*sin(R(a0+90*i/n))) for i in range(n+1)]
    return P
def copia(o,loc,rot=(0,0,0),p=None,s=1):
    hijos=[o]+list(o.children_recursive);mp={}
    for h in hijos:
        q=h.copy();ACT.objects.link(q);mp[h]=q
    for h in hijos:
        if h.parent in mp:mp[h].parent=mp[h.parent];mp[h].matrix_parent_inverse=h.matrix_parent_inverse
    q=mp[o];q.location=loc;q.rotation_euler=[R(a) for a in rot];q.scale=(s,)*3;q.parent=p or PADRE;return q
def luz(n,tipo,loc,w,color=(1,.55,.24),r=.1,p=None,rot=None,**k):
    d=bpy.data.lights.new(n,tipo);d.energy=w;d.color=color
    if tipo=='AREA':d.size=r
    else:d.shadow_soft_size=r
    for a,b in k.items():setattr(d,a,b)
    o=bpy.data.objects.new(n,d);ACT.objects.link(o);o.parent=p or PADRE;o.location=loc
    if rot:o.rotation_euler=[R(a) for a in rot]
    return o
# ---------- logo en relieve
def hacer_logo():
    antes=set(bpy.data.objects);cs=set(bpy.data.collections)
    try:bpy.ops.preferences.addon_enable(module='io_curve_svg')
    except Exception:pass
    bpy.ops.import_curve.svg(filepath=os.path.join(DIR,'logo.svg'))
    nue=[o for o in bpy.data.objects if o not in antes]
    d=bpy.data.curves.new('Logo','CURVE');d.dimensions='2D';d.fill_mode='BOTH';P=[]
    for o in nue:
        if o.type!='CURVE':continue
        for s in o.data.splines:
            q=[o.matrix_world@b.co for b in s.bezier_points]
            if len(q)<3 or max(max(a.x for a in q)-min(a.x for a in q),max(a.y for a in q)-min(a.y for a in q))<.0012:continue
            P.append([(o.matrix_world@b.co,o.matrix_world@b.handle_left,o.matrix_world@b.handle_right) for b in s.bezier_points])
    for o in nue:bpy.data.objects.remove(o,do_unlink=True)
    for c in list(bpy.data.collections):
        if c not in cs:bpy.data.collections.remove(c)
    X=[a[0].x for q in P for a in q];Y=[a[0].y for q in P for a in q];cx,cy=(min(X)+max(X))/2,(min(Y)+max(Y))/2;k=1/(max(Y)-min(Y))
    f=lambda v:((v.x-cx)*k,(v.y-cy)*k,0)
    for q in P:
        s=d.splines.new('BEZIER');s.bezier_points.add(len(q)-1);s.use_cyclic_u=True
        for b,(c,l,r) in zip(s.bezier_points,q):
            b.handle_left_type=b.handle_right_type='FREE';b.co=f(c);b.handle_left=f(l);b.handle_right=f(r)
    d.extrude=.006;d.offset=.0042;d.resolution_u=4;return d
LOGO=hacer_logo();OROL=mat('Oro logo',(1,.58,.2),.6,.42,emi=(1,.50,.14),fue=.55)
def logo(p,loc,alto,rot=(90,0,0),m=None):
    o=bpy.data.objects.new('Logo',LOGO);pon(o,None,p,False,loc,rot)
    if not LOGO.materials:LOGO.materials.append(m or OROL)
    o.scale=(alto,)*3;return o
# ================= SALON (x: a lo largo, y: hacia las ventanas)
X0,X1,YV,H=-7,15,8.2,6.6
piso=malla('Piso',[(X0,-9,0),(X1,-9,0),(X1,YV,0),(X0,YV,0)],[(0,1,2,3)],PISO,suave=False)
malla('Techo',[(X0,-9,H),(X1,-9,H),(X1,YV,H),(X0,YV,H)],[(3,2,1,0)],OSCURA,suave=False)
for y in range(-8,9,2):caja('Viga',(X1-X0,.22,.26),((X0+X1)/2,y,H-.13),PANEL,bis=.02)
for x in range(-6,16,3):caja('Viga2',(.18,17,.2),(x,-.4,H-.1),PANEL,bis=.02)
# pared con ventanas en arco
VX=[-4.6,.2,5.0,9.8];AN,BA,AR=2.5,1.35,3.7 # ancho, antepecho, arranque del arco
def arco(cx,w,ba,ar,n=20):return [(cx-w/2,ba),(cx+w/2,ba)]+[(cx+w/2*cos(pi*i/n),ar+w/2*sin(pi*i/n)) for i in range(n+1)]
import bmesh
def pared(n,largo0,largo1,alto,huecos,m,mk):
    from mathutils.geometry import tessellate_polygon
    lo=[[Vector((largo0,0,0)),Vector((largo1,0,0)),Vector((largo1,alto,0)),Vector((largo0,alto,0))]]+[[Vector((a,b,0)) for a,b in h][::-1] for h in huecos]
    v=[q for l in lo for q in l];return malla(n,[mk(q.x,q.y) for q in v],[tuple(t) for t in tessellate_polygon(lo)],m,suave=False)
hu=[arco(c,AN,BA,AR) for c in VX]
pared('Pared ventanas',X0,X1,H,hu,PANEL,lambda a,b:(a,YV,b))
CIU=mat('Ciudad',(0,0,0),rug=1)
def ciudad(t,p):
    N=t.nodes.new;L=t.links.new
    g=N('ShaderNodeVertexColor');g.layer_name='c';L(g.outputs[0],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=1
ciudad(CIU.node_tree,PBR(CIU.node_tree))
def color_v(o,fn):
    a=o.data.color_attributes.new('c','FLOAT_COLOR','CORNER')
    for l in o.data.loops:a.data[l.index].color=(*fn(o.data.vertices[l.vertex_index].co,l.index),1)
c=malla('Cielo',[(-40,YV+30,-8),(60,YV+30,-8),(60,YV+30,6),(-40,YV+30,6),(60,YV+30,24),(-40,YV+30,24)],[(0,1,2,3),(3,2,4,5)],CIU,suave=False)
color_v(c,lambda q,i:(.20,.10,.20) if q.z<0 else (.085,.075,.21) if q.z<10 else (.018,.032,.13))
v=[];f=[];cc=[]
def quad(x0,x1,z0,z1,y,k):
    b=len(v);v.extend([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)]);f.append((b,b+1,b+2,b+3));cc.append(k)
for capa,(y,al,k) in enumerate(((YV+26,8.0,(.040,.032,.085)),(YV+22,5.6,(.022,.017,.045)))):
    x=-34
    while x<52:
        w=random.uniform(1.3,3);h=al*random.uniform(.35,1);quad(x,x+w,-8,h-1,y-capa*.1,k)
        if random.random()<.3:quad(x+w*.3,x+w*.7,h-1,h+.8,y-capa*.1,k)
        zz=-3
        while zz<h-1.4:
            xx=x+.15
            while xx<x+w-.2:
                if random.random()<.34:quad(xx,xx+.13,zz,zz+.17,y-.3,random.choice([(1.6,.85,.35),(1.9,1.2,.6),(1,.55,.3)]))
                xx+=.29
            zz+=.42
        x+=w+random.uniform(-.2,.35)
o=malla('Edificios',v,f,CIU,suave=False);a=o.data.color_attributes.new('c','FLOAT_COLOR','CORNER')
for pl in o.data.polygons:
    for l in pl.loop_indices:a.data[l].color=(*cc[pl.index],1)
for c in VX:
    # marco, derrame y herrajes
    P=arco(c,AN,BA,AR);n=len(P);malla('Derrame',[(a,YV,b) for a,b in P]+[(a,YV+.35,b) for a,b in P],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],PANEL,suave=False)
    for w,r,y in((AN+.16,.085,-.03),(AN+.44,.05,-.02),(AN,.05,.2)):tubo('Marco',[(a,YV+y,b) for a,b in arco(c,w,BA-.03,AR)],r,PANEL if y<.1 else OSCURA,cierra=True,suave=False)
    for x in(-.42,.42):tubo('Parante',[(c+x,YV+.2,BA),(c+x,YV+.2,AR+.55)],.022,OSCURA,suave=False)
    for z in(2.15,2.95,AR):tubo('Travesano',[(c-AN/2,YV+.2,z),(c+AN/2,YV+.2,z)],.022,OSCURA,suave=False)
    tubo('Arquito',[(c+.62*cos(pi*i/12),YV+.2,AR+.62*sin(pi*i/12)) for i in range(13)],.02,OSCURA,suave=False)
    for a in(45,90,135):tubo('Rayo',[(c+.62*cos(R(a)),YV+.2,AR+.62*sin(R(a))),(c+AN/2*cos(R(a)),YV+.2,AR+AN/2*sin(R(a)))],.02,OSCURA,suave=False)
    caja('Alfeizar',(AN+.5,.3,.09),(c,YV-.1,BA-.09),PANEL,bis=.02)
    caja('Tablero bajo',(AN-.1,.05,.8),(c,YV-.03,.68),PANEL,bis=.02);caja('Tablero bajo2',(AN-.45,.05,.5),(c,YV-.06,.68),PANEL,bis=.02)
for c in[(a+b)/2 for a,b in zip([-9.4]+VX,VX+[14.6])]:
    caja('Pilastra',(1.15,.22,H),(c,YV-.08,H/2),PANEL,bis=.03);caja('Zocalo pil',(1.3,.32,1.15),(c,YV-.1,.57),PANEL,bis=.03);caja('Capitel',(1.35,.36,.28),(c,YV-.1,5.75),PANEL,bis=.05)
    tubo('Moldura',[(c+a,YV-.2,b) for a,b in((-.36,1.5),(.36,1.5),(.36,5.3),(-.36,5.3))],.022,LATON,cierra=True,suave=False)
caja('Zocalo',(X1-X0,.12,.22),((X0+X1)/2,YV-.05,.11),PANEL,bis=.02);caja('Guarda',(X1-X0,.1,.1),((X0+X1)/2,YV-.05,1.14),PANEL,bis=.02);caja('Cornisa',(X1-X0,.4,.3),((X0+X1)/2,YV-.15,H-.4),PANEL,bis=.08)
# pared del fondo con balcon
malla('Pared fondo',[(X1,-9,0),(X1,YV,0),(X1,YV,H),(X1,-9,H)],[(3,2,1,0)],PANEL,suave=False);malla('Pared izq',[(X0,-9,0),(X0,YV,0),(X0,YV,H),(X0,-9,H)],[(0,1,2,3)],PANEL,suave=False)
for y in(6.2,2.4,-1.4,-5.2):
    caja('Pil fondo',(.2,.8,H),(X1-.08,y,H/2),PANEL,bis=.03)
    if y>-5:
        tubo('Mold fondo',[(X1-.04,y-1.9+a,b) for a,b in((-1.1,.5),(1.1,.5),(1.1,2.7),(-1.1,2.7))],.03,PANEL,cierra=True,suave=False)
B=[(X1-2.6-.5*sin(pi*i/24),6.9-13*i/24) for i in range(25)]
n=len(B);vv=[(x,y,3.05) for x,y in B]+[(x,y,3.42) for x,y in B]+[(X1,y,3.05) for x,y in B]+[(X1,y,3.42) for x,y in B]
malla('Losa balcon',vv,[q for i in range(n-1) for q in((i,i+1,n+i+1,n+i),(2*n+i,2*n+i+1,i+1,i),(n+i,n+i+1,3*n+i+1,3*n+i))],PANEL)
for z,r in((3.05,.05),(3.42,.06),(3.55,.02),(4.32,.035)):tubo('Baranda',[(x,y,z) for x,y in B],r,LATON if z>3.5 else PANEL)
for i in range(0,24):
    (x0,y0),(x1,y1)=B[i],B[i+1]
    tubo('Balaustre',[(x0,y0,3.45),(x0,y0,4.32)],.014,LATON,suave=False)
    tubo('Rulo',[(x0+(x1-x0)*t,y0+(y1-y0)*t,z) for t,z in((.1,3.6),(.9,3.75),(.9,4.1),(.5,4.25),(.1,4.1),(.1,3.75),(.9,3.6))],.009,LATON)
for y in(5.6,1.5,-2.6):caja('Columna',(.32,.32,3.05),(X1-2.7,y,1.52),PANEL,bis=.04)
for y in(4.8,2,-.8):
    esfera('Farol balcon',.13,(X1-2.9,y,4.5),BOMBITA);esfera('Plafon',.2,(X1-1.5,y,3.0),BOMBITA,s=(1,1,.5))
luz('L balcon','POINT',(X1-1.6,3.5,2.6),90,r=.3);luz('L balcon2','POINT',(X1-1.4,3,4.7),60,r=.3)
# arana
A=grupo('ARANA',(5.7,4.9,4.12))
tubo('Cadena',[(0,0,.9),(0,0,2.2)],.035,LATON,A,suave=False)
torno('Cuenco',[(.02,-.75),(.10,-.73),(.13,-.62),(.2,-.6),(.45,-.47),(.68,-.25),(.8,0)],CRISTAL,A,seg=48)
torno('Remate',[(.001,-.98),(.05,-.93),(.03,-.86),(.09,-.8),(.05,-.74),(.17,-.62),(.15,-.58)],ORO,A)
for z,r,g in((0,.82,.04),(-.25,.69,.018),(.05,.84,.02),(-.47,.46,.014)):tubo('Aro',[(r*cos(2*pi*i/32),r*sin(2*pi*i/32),z) for i in range(32)],g,ORO,A,cierra=True)
for i in range(16):
    a=2*pi*i/16;tubo('Nervio',[(r*cos(a),r*sin(a),z) for r,z in((.81,0),(.69,-.25),(.46,-.47),(.2,-.6))],.009,ORO,A)
for i in range(12):
    a=2*pi*i/12;k=cos(a),sin(a);z=.42 if i%2 else .28;tubo('Brazo',[(r*k[0],r*k[1],h) for r,h in((.8,0),(1.0,-.16),(1.24,-.06),(1.3,z-.12))],.02,ORO,A);tubo('Tirante',[(r*k[0],r*k[1],h) for r,h in((.8,.02),(.4,.45),(.05,1.05))],.011,ORO,A)
    torno('Copa',[(.02,-.15),(.07,-.12),(.08,-.09)],ORO,A,(1.3*k[0],1.3*k[1],z),seg=16);esfera('Globo',.125,(1.3*k[0],1.3*k[1],z),BOMBITA,A)
luz('L arana','POINT',(0,0,.35),760,(1,.56,.25),.9,A).visible_glossy=False;luz('L arana abajo','POINT',(0,0,-1.15),330,(1,.52,.22),.5,A).visible_glossy=False
# apliques
def aplique(loc,rot=0):
    g=grupo('Aplique',loc,(0,0,rot));torno('Placa',[(.001,-.02),(.07,-.015),(.09,0)],ORO,g,(0,-.02,0),(90,0,0),24)
    tubo('Bajada',[(0,-.06,-.32),(0,-.1,-.2),(0,-.08,0)],.016,ORO,g)
    for s in(-1,1):
        tubo('Brazo ap',[(0,-.08,-.05),(s*.1,-.17,-.16),(s*.19,-.2,-.06),(s*.19,-.2,.04)],.014,ORO,g);torno('Tulipa',[(.035,0),(.075,.04),(.085,.13),(.075,.2)],PANTA,g,(s*.19,-.2,.06),seg=20);torno('Copita',[(.01,0),(.05,.02),(.05,.05)],ORO,g,(s*.19,-.2,.03),seg=16)
    luz('L aplique','POINT',(0,-.4,.2),62,(1,.5,.2),.12,g);return g
for c in(-2.2,2.6,7.4,12.2):aplique((c,YV-.2,2.75))
# reflectores con haz
HAZ=bpy.data.materials.new('Haz');HAZ.use_nodes=True;t=HAZ.node_tree;t.nodes.clear();N=t.nodes.new;L=t.links.new
ou=N('ShaderNodeOutputMaterial');mx=N('ShaderNodeMixShader');tr=N('ShaderNodeBsdfTransparent');em=N('ShaderNodeEmission');at=N('ShaderNodeVertexColor');at.layer_name='c';lw=N('ShaderNodeLayerWeight');lw.inputs[0].default_value=.5
iv=N('ShaderNodeMath');iv.operation='SUBTRACT';iv.inputs[0].default_value=1;pw=N('ShaderNodeMath');pw.operation='POWER';pw.inputs[1].default_value=2.2;mu=N('ShaderNodeMath');mu.operation='MULTIPLY'
L(lw.outputs['Facing'],iv.inputs[1]);L(iv.outputs[0],pw.inputs[0]);L(pw.outputs[0],mu.inputs[0]);L(at.outputs['Alpha'],mu.inputs[1]);L(mu.outputs[0],mx.inputs[0]);L(tr.outputs[0],mx.inputs[1]);L(em.outputs[0],mx.inputs[2]);L(at.outputs[0],em.inputs[0]);L(mx.outputs[0],ou.inputs[0])
def reflector(loc,hacia,color,w,largo=3.4):
    d=(Vector(hacia)-Vector(loc)).normalized();g=grupo('Reflector',loc);g.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    torno('Tacho',[(.001,.22),(.1,.21),(.13,.1),(.14,-.12),(.16,-.13),(.16,-.17),(.12,-.17)],NEGRO,g,seg=28);torno('Lente',[(.001,-.12),(.12,-.12)],mat('Lente',emi=color,fue=22),g,seg=24)
    tubo('Horquilla',[(-.17,0,0),(-.17,0,.3),(.17,0,.3),(.17,0,0)],.015,NEGRO,g,suave=False)
    o=torno('Haz',[(.12+.24*z*.62,-.15-z*largo/8) for z in range(9)],HAZ,g,seg=40);a=o.data.color_attributes.new('c','FLOAT_COLOR','CORNER')
    for l in o.data.loops:
        z=-(o.data.vertices[l.vertex_index].co.z+.15)/largo;a.data[l.index].color=(*color,.32*max(0,1-z)**1.6)
    o.visible_shadow=False;o.visible_diffuse=False;o.visible_glossy=False
    luz('Spot','SPOT',(0,0,-.2),w,color,.08,g,spot_size=R(38),spot_blend=.7)
for x0 in(1.6,):caja('Riel',(16,.07,.07),(4,5.4,5.5),NEGRO)
reflector((-1.4,5.4,5.25),(1.5,3,0),(1,.6,.3),260,1.7);reflector((1.4,5.4,5.25),(3,3,0),(1,.6,.3),260,1.7);reflector((7.0,5.4,5.25),(6.2,3.4,0),(.55,.38,1),620);reflector((10,4.6,5.35),(7.4,2.4,0),(1,.62,.36),760)
# mesas y sillas
def mesita(loc,r=.46):
    g=grupo('Mesita',loc)
    torno('Mantel',[(.001,.76),(r*.5,.76),(r*.97,.76),(r*1.01,.74),(r*1.03,.6),(r*1.07,.3),(r*1.12,.03)],MANTEL,g,seg=96,f=lambda a,q,z:((q+(.76-z)*.075*sin(a*13+sin(a*3)))*cos(a),(q+(.76-z)*.075*sin(a*13+sin(a*3)))*sin(a),z))
    torno('Pie velador',[(.055,.76),(.05,.775),(.012,.79),(.012,.97)],ORO,g,seg=16);torno('Pantalla',[(.105,.95),(.065,1.1)],PANTA,g,seg=20);torno('Velita',[(.001,.76),(.028,.76),(.03,.84)],PANTA,g,(.2,-.12,0),seg=12)
    luz('L velador','POINT',(0,0,1.16),14,(1,.5,.2),.06,g);return g
def silla(loc,rot):
    g=grupo('Silla',loc,(0,0,rot));torno('Asiento',[(.001,.49),(.17,.49),(.2,.47),(.2,.45),(.001,.45)],MANTEL,g,seg=24)
    tubo('Aro asiento',[(.205*cos(2*pi*i/16),.205*sin(2*pi*i/16),.455) for i in range(16)],.017,HIERRO,g,cierra=True)
    for a in(45,135):tubo('Pata',[(.17*cos(R(a)),-.17*sin(R(a)),.45),(.22*cos(R(a)),-.24*sin(R(a)),0)],.014,LATON,g,suave=False)
    tubo('Respaldo',[(-.2,.26,0),(-.17,.17,.45),(-.18,.22,.8),(-.13,.25,.95),(.13,.25,.95),(.18,.22,.8),(.17,.17,.45),(.2,.26,0)],.015,LATON,g);tubo('Respaldo2',[(-.1,.18,.45),(-.1,.22,.75),(0,.235,.84),(.1,.22,.75),(.1,.18,.45)],.011,LATON,g);return g
m0=mesita((-1.9,6.3,0));s0=silla((-2.65,6.1,0),75)
for x in(.0,1.9,3.8,5.7,7.6,9.6,11.4):copia(m0,(x+random.uniform(-.1,.1),6.35+random.uniform(-.25,.2),0),(0,0,random.uniform(0,90)))
for x in(-1.9,0,1.9,3.8,5.7,7.6,9.6,11.4):
    if x>-1.9:copia(s0,(x-.72,6.2+random.uniform(-.1,.1),0),(0,0,80+random.uniform(-14,14)))
    copia(s0,(x+.74,6.35+random.uniform(-.1,.1),0),(0,0,-85+random.uniform(-14,14)))
for y in(3.6,1.2,-1.2):
    copia(m0,(12.6,y,0));copia(s0,(12.55,y+.75,0),(0,0,-5));copia(s0,(12.6,y-.75,0),(0,0,185))
# telon y plantas
def telon(n,ancho,alto,loc,rot,recoge,pl=11,p=None):
    nx,nz=150,36;v=[];f=[]
    for j in range(nz+1):
        t=j/nz
        for i in range(nx+1):
            u=i/nx;rx=recoge(t);x=u*ancho*rx;fr=1/max(rx,.25)**.5
            v.append((x,.11*fr*sin(u*pi*2*pl+.7*sin(t*3+u*4))*(.55+.45*t)+.03*sin(u*47+t*5),alto*(1-t)))
    for j in range(nz):
        for i in range(nx):a=j*(nx+1)+i;f.append((a,a+1,a+nx+2,a+nx+1))
    return malla(n,v,f,TERCIO,p,True,loc,rot)
telon('Telon derecho',-3.4,6.4,(12.2,-1.6,.02),(0,0,60),lambda t:1-.62*sin(min(1,t/.8)*pi/2)**2+.12*max(0,t-.8))
def palma(loc,s=1,n=13,p=None,maceta=True,abre=1.0):
    g=grupo('Palma',loc,(0,0,random.uniform(0,360)),s);g.parent=p or PADRE
    if maceta:torno('Maceta',[(.001,0),(.2,0),(.26,.42),(.28,.44),(.24,.44),(.23,.38),(.001,.38)],LATON,g)
    v=[];f=[]
    for k in range(n):
        a=2*pi*k*.382+random.uniform(-.2,.2);el=random.uniform(.6,1.35);la=random.uniform(.9,1.35);dr=Vector((cos(a),sin(a),0));pts=[]
        for i in range(19):
            t=i/18;pts.append(Vector((0,0,.4))+dr*(la*abre*t*cos(el)*(1+.25*t))+Vector((0,0,la*(t*sin(el)-.62*t*t))))
        lat=Vector((-dr.y,dr.x,0))
        for i in range(3,19):
            tg=(pts[i]-pts[i-1]).normalized();lg=.42*sin(pi*min(1,(i-1)/18*.93+.07))+.05
            for sg in(-1,1):
                d=(lat*sg*.8+tg*.75+Vector((0,0,-.22))).normalized();q=pts[i];w=tg*.017;b=len(v);m=q+d*lg*.5+Vector((0,0,.015));e=q+d*lg+Vector((0,0,-.05-.1*random.random()))
                v.extend([q-w,q+w,m+w*1.1,m-w*1.1,e]);f.extend([(b,b+1,b+2,b+3),(b+3,b+2,b+4)])
        tubo('Tallo',pts[::3],.006,HOJA,g)
    malla('Hojas',v,f,HOJA,g,False);return g
palma((10.2,2.6,0),1.45);palma((-3.4,7.2,0),1.2)
RS.rotation_euler=(0,0,R(33));RS.location=(-1.2,.3,0)
# ================= MESA (camara en 0,0 mirando +Y)
ACT=MES;RM=root('MESA',MES);PADRE=RM;RM.location=(.02,.36,0)
Zb,Za=.86,1.0
caja('Tapa baja',(1.9,.62,.045),(-.86,.93,Zb-.022),MESAM,bis=.016,seg=4);caja('Cuerpo bajo',(1.8,.54,.7),(-.86,.95,Zb-.4),MESAM,bis=.01);caja('Filete',(1.84,.57,.018),(-.86,.945,Zb-.06),LATON,bis=.004)
caja('Tapa alta',(1.7,.52,.04),(-.98,1.44,Za-.02),MESAM,bis=.014,seg=4);caja('Cuerpo alto',(1.62,.46,.6),(-.98,1.45,Za-.34),MESAM,bis=.01)
for x in(-.95,-.42):tubo('Cajon',[(x+a,1.215,Za-.12+b) for a,b in((-.24,-.07),(.24,-.07),(.24,.045),(-.24,.045))],.005,LATON,cierra=True,suave=False)
# radio
def radio(loc,rot):
    g=grupo('RADIO',loc,(0,0,rot));W,D,Hh=.50,.21,.285
    P=rrect(W,Hh,.075,0,10);P=[(x,y,z+(.018*(1-(2*x/W)**2) if z>0 else 0)) for x,y,z in P];n=len(P);pro=[(-D/2-.006,.93),(-D/2-.012,.965),(-D/2-.004,.992),(-D/2+.016,1),(D/2-.02,1),(D/2,.95)];v=[];f=[]
    for y,s in pro:v+=[(x*(1-(1-s)*Hh/W),y,z*s) for x,_,z in P]
    for j in range(len(pro)-1):f+=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)]
    f.append(tuple((len(pro)-1)*n+i for i in range(n)));o=malla('Gabinete',v,f,MADERA,g,True,(0,0,Hh/2+.012))
    fr=-D/2;z0=Hh/2+.012
    malla('Frente',[(x*.955,fr+.004,z*.94) for x,_,z in P],[tuple(range(n))[::-1]],MADERA,g,False,(0,0,z0))
    for e,r,m in((.95,.0042,ORO),(.885,.0022,ORO)):tubo('Filete radio',[(x*e,fr-.004,z*(e-.02)) for x,_,z in P],r,m,g,(0,0,z0),cierra=True,suave=False)
    # rejilla
    gx,gz0,gz1=.205,.0,.112
    caja('Tela',(2*gx,.004,gz1-gz0+.004),(0,fr-.002,z0+(gz0+gz1)/2),TELA,g)
    for i in range(35):
        x=-gx+2*gx*i/34;tubo('Reja v',[(x,fr-.008,z0+gz0),(x,fr-.008,z0+gz1)],.0019 if i%2 else .0028,LATON,g,suave=False,res=1)
    for i in range(6):
        z=gz0+(gz1-gz0)*i/5;tubo('Reja h',[(-gx,fr-.0105,z0+z),(gx,fr-.0105,z0+z)],.0021,ORO,g,suave=False,res=1)
    # medallon
    e=grupo('Medallon',(0,fr-.012,z0+.012));e.parent=g
    torno('Disco',[(.001,.012),(.079,.012),(.081,.0)],LACA,e,rot=(90,0,0),seg=72);torno('Aro medallon',[(.077,.0),(.077,.014),(.081,.020),(.088,.020),(.093,.013),(.094,0)],ORO,e,rot=(90,0,0),seg=72);logo(e,(0,-.0129,.001),.122)
    # dial
    DI=mat('Dial',(.9,.4,.1),emi=(1,.27,.03),fue=1.1);caja('Dial',(.135,.006,.055),(-.148,fr-.004,z0-.066),DI,g,bis=.003);tubo('Marco dial',[(x-.148,y+fr-.009,z+z0-.066) for x,y,z in rrect(.142,.062,.008)],.0028,ORO,g,cierra=True,suave=False)
    for i in range(27):
        x=-.148-.06+.12*i/26
        for zz in(.012,-.014):tubo('Raya',[(x,fr-.0085,z0-.066+zz-(.007 if i%5==0 else .004)),(x,fr-.0085,z0-.066+zz+(.007 if i%5==0 else .004))],.0006,OSCURA,g,suave=False,res=0)
    for zz in(0,.022,-.024):tubo('Linea dial',[(-.21,fr-.0085,z0-.066+zz),(-.086,fr-.0085,z0-.066+zz)],.0009,OSCURA,g,suave=False,res=0)
    caja('Aguja',(.0022,.003,.05),(-.125,fr-.010,z0-.066),CINTA,g)
    for x,r in((.158,.026),):
        torno('Perilla',[(.001,.032),(r*.62,.032),(r*.75,.029),(r*.8,.012),(r,.010),(r*1.08,.004),(r*1.08,0)],ORO,g,(x,fr-.002,z0-.066),(90,0,0),64,f=lambda a,q,z:((q+(.0009*sin(a*32) if .012<z<.031 and q>.012 else 0))*cos(a),(q+(.0009*sin(a*32) if .012<z<.031 and q>.012 else 0))*sin(a),z))
        torno('Centro perilla',[(.001,.0335),(r*.42,.0335),(r*.46,.031)],LATON,g,(x,fr-.002,z0-.066),(90,0,0),32)
    for x in(.105,-.055+.16):pass
    caja('Zocalo dorado',(.43,.012,.012),(0,fr-.006,z0-.115),ORO,g,bis=.004)
    for x in(-.19,.19):caja('Pie',(.05,.15,.014),(x,0,.007),NEGRO,g,bis=.004)
    luz('L dial','POINT',(-.148,fr-.07,z0-.066),.35,(1,.4,.08),.03,g);return g
radio((-.60,1.43,Za),9)
# microfono
def micro(loc,rot):
    g=grupo('MICROFONO',loc,(0,0,rot));Hm,Wm,Dm=.158,.047,.040
    torno('Base',[(.001,.024),(.022,.024),(.026,.02),(.05,.014),(.064,.010),(.066,.004),(.064,0),(.001,0)],PLATA,g,seg=64)
    torno('Pie',[(.021,.02),(.019,.035),(.0125,.04),(.0125,.046),(.018,.05),(.0165,.085),(.0145,.118),(.016,.121),(.016,.127),(.010,.131),(.010,.15)],PLATA,g,seg=40)
    c=grupo('Cabeza',(0,0,.158),(-7,0,0));c.parent=g;caja('Horquilla m',(.026,.022,.026),(0,0,-.002),PLATA,c,bis=.005);torno('Tornillo',[(.001,.02),(.008,.02),(.009,.016),(.009,-.016),(.008,-.02),(.001,-.02)],ORO,c,(0,0,.0),(0,90,0),24)
    ex=2.7
    def sec(t):return max(.02,(1-abs(2*t-1)**3.4))**.42
    def pt(a,t,k=1):
        s=sec(t)*k;ca,sa=cos(a),sin(a);return (Wm*s*math.copysign(abs(ca)**(2/ex),ca),Dm*s*math.copysign(abs(sa)**(2/ex),sa),.012+Hm*(.5+(t-.5)*(1 if k>=1 else .985)))
    nt,na=30,56;v=[pt(2*pi*i/na,.004+.992*j/nt,.9) for j in range(nt+1) for i in range(na)];f=[(j*na+i,j*na+(i+1)%na,(j+1)*na+(i+1)%na,(j+1)*na+i) for j in range(nt) for i in range(na)];malla('Alma',v,f,NEGRO,c)
    def banda(t0,t1,a0,a1,m,k=1.0,gr=.07,n=40,cierra=False,sub=6):
        v=[];f=[]
        for q in(k,k-gr):
            for j in range(sub+1):
                for i in range(n+1):v.append(pt(a0+(a1-a0)*i/n,t0+(t1-t0)*j/sub,q))
        M=(sub+1)*(n+1);ix=lambda q,j,i:q*M+j*(n+1)+i
        for j in range(sub):
            for i in range(n):f+=[(ix(0,j,i),ix(0,j,i+1),ix(0,j+1,i+1),ix(0,j+1,i)),(ix(1,j,i),ix(1,j+1,i),ix(1,j+1,i+1),ix(1,j,i+1))]
        for i in range(n):f+=[(ix(0,0,i),ix(1,0,i),ix(1,0,i+1),ix(0,0,i+1)),(ix(0,sub,i),ix(0,sub,i+1),ix(1,sub,i+1),ix(1,sub,i))]
        for j in range(sub):f+=[(ix(0,j,0),ix(0,j+1,0),ix(1,j+1,0),ix(1,j,0)),(ix(0,j,n),ix(1,j,n),ix(1,j+1,n),ix(0,j+1,n))]
        o=malla('Costilla',v,f,m,c);b=o.modifiers.new('b','BEVEL');b.width=.0009;b.segments=2;b.limit_method='ANGLE';o.modifiers.new('w','WEIGHTED_NORMAL')
    for i in range(8):
        t=.17+.66*i/7;banda(t-.027,t+.027,0,2*pi,PLATA,n=72,sub=2)
    for a in(270,90):banda(.02,.98,R(a-9),R(a+9),PLATA,1.035,.1,6,sub=30)
    for a in(0,180):banda(.02,.98,R(a-20),R(a+20),PLATA,1.03,.1,8,sub=30)
    banda(.0,.085,0,2*pi,PLATA,1.03,.09,72,sub=6);banda(.915,1,0,2*pi,PLATA,1.03,.09,72,sub=6)
    for a in range(200,341,14):
        if abs(a-270)>12:banda(.86,.97,R(a-3.4),R(a+3.4),PLATA,1.0,.07,3,sub=8);banda(.03,.14,R(a-3.4),R(a+3.4),PLATA,1.0,.07,3,sub=8)
    return g
micro((-.245,1.37,Za),12)
# lampara
def lampara(loc):
    g=grupo('LAMPARA',loc)
    torno('Pie lampara',[(.075,0),(.075,.012),(.06,.02),(.035,.03),(.022,.05),(.03,.075),(.042,.10),(.038,.13),(.02,.155),(.016,.18),(.026,.2),(.026,.215),(.014,.225),(.014,.29),(.03,.3),(.03,.31),(.001,.315)],ORO,g,seg=56)
    pf=[(.165-.0*i,.30) for i in(0,)]+[(.165*cos(R(a)),.30+.115*sin(R(a))) for a in range(6,87,8)]
    torno('Pantalla lampara',pf,OPAL,g,seg=72)
    for i in range(8):
        a=2*pi*i/8;tubo('Varilla',[(r*1.006*cos(a),r*1.006*sin(a),z+.001) for r,z in pf],.0022,ORO,g)
    torno('Aro lampara',[(.160,.288),(.168,.286),(.171,.296),(.169,.308),(.163,.308),(.160,.288)],ORO,g,seg=72);torno('Remate lampara',[(.03,.412),(.028,.42),(.01,.424),(.012,.436),(.001,.45)],ORO,g,seg=32)
    luz('L lampara','POINT',(0,0,.27),9,(1,.55,.23),.07,g);return g
lampara((-1.02,1.56,Za))
# sombrero
def sombrero(loc,rot):
    g=grupo('SOMBRERO',loc,(0,0,rot))
    def cop(a,q,z):
        t=z/.125;rx,ry=q*1.16,q*.94;x,y=rx*cos(a),ry*sin(a);zz=z
        if t>.75:zz-=.034*math.exp(-(y/.028)**2)*(1-min(1,(x/.125)**2)*.45)*((t-.75)/.25)
        if t>.4:
            k=(t-.4)/.6;y*=1-.24*k*math.exp(-((x+.085)/.045)**2)
        return(x,y,zz+.010*(x/.1)*t)
    pc=[(.091,0),(.0905,.03),(.089,.06),(.086,.085),(.081,.104),(.072,.117),(.058,.1235),(.04,.125),(.02,.125),(.001,.125)]
    torno('Copa sombrero',pc,FIELTRO,g,(0,0,.012),seg=96,f=cop)
    torno('Cinta sombrero',[(.0925,.002),(.0932,.004),(.0925,.034),(.0915,.0355)],CINTA,g,(0,0,.012),seg=96,f=lambda a,q,z:(q*1.16*cos(a),q*.94*sin(a),z+.010*cos(a)*1.0*z/.125))
    def ala(a,q,z):
        t=(q-.09)/.062;s=.022*t*t*(abs(sin(a))**1.5)-.012*t*max(0,cos(a))**2+.012*t*max(0,-cos(a));return(q*1.16*cos(a),q*.98*sin(a),z+s)
    torno('Ala',[(.088,.014),(.1,.0125),(.115,.012),(.13,.012),(.145,.012),(.151,.013),(.152,.0115),(.15,.0095),(.13,.009),(.1,.0095),(.088,.011)],FIELTRO,g,seg=96,f=ala);return g
sombrero((-.62,.93,Zb),-18)
# vaso
def vaso(loc):
    g=grupo('VASO',loc);normales(torno('Vidrio vaso',[(.001,0),(.032,0),(.034,.003),(.0375,.09),(.0363,.0915),(.0352,.09),(.0322,.014),(.001,.012)],VIDRIO,g,seg=64))
    normales(torno('Whisky',[(.001,.0125),(.0318,.0145),(.0335,.047),(.001,.047)],WHISKY,g,seg=64))
    normales(caja('Hielo1',(.023,.022,.022),(.008,.006,.045),HIELO,g,bis=.004,rot=(20,14,30)));normales(caja('Hielo2',(.021,.021,.02),(-.012,-.007,.043),HIELO,g,bis=.004,rot=(-18,25,60)));return g
vaso((-.375,.90,Zb))
# auriculares
def auris(loc,rot):
    g=grupo('AURICULARES',loc,(0,0,rot))
    def copa(p,s):
        torno('Almohadilla',[(.03,.0),(.05,.0),(.059,.006),(.061,.014),(.056,.022),(.05,.024)],CUERO,p,(0,0,-.024),seg=64);torno('Casco',[(.052,0),(.054,.004),(.053,.016),(.05,.02),(.001,.02)],LACA,p,seg=64);torno('Aro casco',[(.0465,.0195),(.0475,.0245),(.052,.0245),(.0555,.018),(.056,.008),(.054,.004)],ORO,p,seg=72)
        torno('Tapa casco',[(.001,.0222),(.047,.0222)],NEGRO,p,seg=64)
        if s:logo(p,(0,0,.0228),.066,(0,0,0))
    a=grupo('Copa der',(0,0,.057),(78,0,-14));a.parent=g;copa(a,1)
    b=grupo('Copa izq',(.055,.165,.057),(-84,0,20));b.parent=g;copa(b,0)
    v=[];f=[];n=60;A0,A1=Vector((.052,.012,.052)),Vector((.105,.168,.05));C=[]
    for i in range(n+1):
        t=i/n;ang=-pi/2+pi*t;C.append(Vector((.075+.035*t*0+.135*cos(ang),.09+.082*sin(ang),.03+.018*abs(sin(ang)))))
    for i,c in enumerate(C):
        tg=(C[min(n,i+1)]-C[max(0,i-1)]).normalized();no=Vector((tg.y,-tg.x,0))
        for w,h in((.0045,-.016),(.006,0),(.0045,.016),(-.0045,.016),(-.0065,0),(-.0045,-.016)):v.append(c+no*w+Vector((0,0,h)))
    for i in range(n):
        for k in range(6):f.append((i*6+k,i*6+(k+1)%6,(i+1)*6+(k+1)%6,(i+1)*6+k))
    o=malla('Vincha',v,f,CUERO,g);o.modifiers.new('s','SUBSURF').render_levels=2
    for i in(5,55):
        c=C[i];tg=(C[i+1]-C[i-1]).normalized();caja('Pasador',(.03,.0155,.038),tuple(c),ORO,g,bis=.002,rot=(0,0,math.degrees(math.atan2(tg.y,tg.x))))
    tubo('Brazo au1',[(.0,.005,.057),(.045,.0,.05),(.08,.008,.05)],.0035,PLATA,g);tubo('Brazo au2',[(.055,.16,.057),(.085,.172,.05),(.1,.17,.05)],.0035,PLATA,g);return g
auris((-.22,.80,Zb),6)
# revistas
REV=mat('Revista',(.5,.25,.12),rug=.35,coat=.3,nodos=veta((.10,.035,.02),(.62,.33,.16),(5,7,1),0));PAP=mat('Papel',(.7,.5,.32),rug=.8)
for i,(x,y,r) in enumerate(((-.56,.72,-8),(-.52,.70,5))):caja('Hojas rev',(.27,.19,.006),(x,y,Zb+.0035+i*.0072),PAP,rot=(0,0,r));caja('Tapa rev',(.273,.193,.0012),(x,y,Zb+.007+i*.0072),REV,rot=(0,0,r))
# panuelo rojo que cae
nx,ny=90,70;v=[];f=[]
for j in range(ny+1):
    for i in range(nx+1):
        u,w=i/nx,j/ny;s=u*.45;ba=max(0,s-.268);an=min(1,ba/.055);x=-.19+min(s,.268)+.038*sin(an*pi/2);z=Zb+.004+.006*abs(sin(w*9+u*5))*max(0,1-ba/.02)+.004*sin(u*17+w*4)**2-(.036*(1-cos(an*pi/2)) if ba<.055 else ba-.019)
        y=.70+w*.25*(1-.18*u)+.02*sin(u*6)+(.010*sin(w*26+u*3)*min(1,ba/.08) if ba>0 else 0);x+=(.014*(1+sin(w*22+1.5))*min(1,ba/.10) if ba>0 else 0);v.append((x+.06*w*max(0,1-u*1.7),y,z))
for j in range(ny):
    for i in range(nx):a=j*(nx+1)+i;f.append((a,a+1,a+nx+2,a+nx+1))
o=malla('Panuelo',v,f,TERCIO);o.modifiers.new('s','SOLIDIFY').thickness=.0025
# telon y palmas de primer plano
telon('Telon izq',2.35,4.1,(-2.35,2.55,.1),(0,0,-6),lambda t:1-.62*t**1.3,9)
HOJA2=mat('Hoja clara',(.075,.17,.03),rug=.36,sheen=.15)
def palmera(loc,alto,n=17,semilla=3):
    # palma de interior: tallos largos que suben y se abren en arco, para que se lea la silueta
    rr=random.Random(semilla);g=grupo('Palma',loc);v=[];f=[]
    torno('Maceta',[(.001,0),(.13,0),(.17,.26),(.185,.28),(.16,.28),(.15,.25),(.001,.25)],LATON,g)
    for k in range(n):
        a=2*pi*k*.382+rr.uniform(-.25,.25);ab=rr.uniform(.35,.95);h=alto*rr.uniform(.72,1.08);dr=Vector((cos(a),sin(a)*.8,0));lat=Vector((-dr.y,dr.x,0));pts=[]
        for i in range(25):
            t=i/24;pts.append(Vector((0,0,.25))+dr*(ab*.62*t**1.7)+Vector((0,0,h*(1.25*t-.42*t**2.6)*(1-.28*ab*t))))
        for i in range(8,25):
            tg=(pts[i]-pts[i-1]).normalized();u=(i-8)/16;lg=.30*sin(pi*min(1,u*.86+.14))**.8+.03
            for sg in(-1,1):
                d=(lat*sg*.85+tg*.7).normalized();q=pts[i];w=tg*.0135;b=len(v);m=q+d*lg*.5+Vector((0,0,.012));e=q+d*lg+Vector((0,0,-.045-.05*rr.random()))
                v.extend([q-w*.6,q+w*.6,m+w,m-w,e]);f.extend([(b,b+1,b+2,b+3),(b+3,b+2,b+4)])
        tubo('Tallo',pts[::4],.0055,HOJA2,g)
    malla('Hojas',v,f,HOJA2,g,False);return g
palmera((-.86,2.02,.72),1.25)
luz('Luz palma','AREA',(-.35,1.15,2.35),13,(1,.78,.5),.4,rot=(62,0,30)).visible_glossy=False
# luces de primer plano
luz('Contra','AREA',(1.0,2.6,2.3),8,(1,.62,.35),.6,rot=(-55,0,160)).visible_glossy=False;luz('Relleno','AREA',(.6,-.5,2.2),11,(1,.55,.3),1.2,rot=(38,0,18));luz('Frente radio','AREA',(-.9,.1,1.75),11,(1,.66,.4),.35,rot=(62,0,-14))
luz('Vaso luz','AREA',(-.1,1.25,1.25),1.6,(1,.6,.3),.15,rot=(80,0,130))
luz('Telon luz','AREA',(-.3,1.2,2.9),8,(1,.5,.3),.6,rot=(60,0,38))
# ---------- mundo, camara y render
w=bpy.data.worlds.new('Mundo') if not sc.world else sc.world;sc.world=w;w.use_nodes=True
bg=[q for q in w.node_tree.nodes if q.type=='BACKGROUND'][0];bg.inputs[0].default_value=(.03,.012,.012,1);bg.inputs[1].default_value=.35
cd=bpy.data.cameras.new('Camara');cam=bpy.data.objects.new('Camara',cd);sc.collection.objects.link(cam);sc.camera=cam
cd.lens=23;cam.location=(0,0,1.40);cam.rotation_euler=(R(89.2),0,R(0));cd.dof.use_dof=True;cd.dof.focus_distance=1.68;cd.dof.aperture_fstop=5.0;cd.clip_start=.02
r=sc.render;r.engine='CYCLES';r.resolution_x,r.resolution_y=1920,1080;r.film_transparent=False
cy=sc.cycles;cy.samples=128;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.03;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=7;cy.diffuse_bounces=3;cy.glossy_bounces=4;cy.transmission_bounces=7;cy.transparent_max_bounces=10;cy.caustics_reflective=False;cy.caustics_refractive=False;cy.sample_clamp_indirect=4;cy.use_light_tree=True
sc.view_settings.view_transform='AgX'
try:sc.view_settings.look='AgX - Medium High Contrast'
except Exception:pass
sc.view_settings.exposure=.35

c2=bpy.data.cameras.new('Camara_celu');k2=bpy.data.objects.new('Camara_celu',c2);sc.collection.objects.link(k2);c2.lens=24;k2.location=(-.10,.12,1.42);k2.rotation_euler=(R(87),0,R(9));c2.shift_y=-.02;c2.clip_start=.02
c2.dof.use_dof=True;c2.dof.focus_distance=1.6;c2.dof.aperture_fstop=5.0

def capa(o):
    n=[];q=o
    while q:n.append(q.name.split('.')[0]);q=q.parent
    if SAL in o.users_collection:return 'arana' if 'ARANA' in n else 'sala'
    if 'Telon izq' in n:return 'telon'
    if 'Palma' in n:return 'planta'
    if any(x in('RADIO','MICROFONO','LAMPARA') for x in n):return 'radio'
    if any(x in('Tapa alta','Cuerpo alto','Cajon') for x in n):return 'alta'
    if any(x in('SOMBRERO','VASO','AURICULARES') for x in n):return 'cosas'
    return 'baja'
CAPAS=('sala','arana','telon','planta','alta','radio','baja','cosas');OVER=1.24
# placas con margen: la camara de la pagina se mueve dentro de ellas
def placa(nombre):
    d=nombre=='compu';c=cam if d else k2;sc.camera=c;c.data.dof.use_dof=False;c.data.shift_y=0;c.data.lens=(23 if d else 24)/OVER
    r.resolution_x,r.resolution_y=(2048,1152) if d else (1152,2048);return c
def solo(cp):
    r.film_transparent=cp!='sala';r.image_settings.color_mode='RGBA'
    for o in sc.objects:
        if o.type in('MESH','CURVE'):o.visible_camera=capa(o)==cp
# ===== segunda toma: ya adentro del salon, frente a la pista
def capa2(o):
    n=[];q=o
    while q:n.append(q.name.split('.')[0]);q=q.parent
    if SAL not in o.users_collection:return 'nada'
    return 'arana' if 'ARANA' in n else 'mesas' if ('Mesita' in n or 'Silla' in n) else 'sala'
CAPAS2=('sala','arana','mesas');OVER2=1.38
B1=bpy.data.cameras.new('Camara_pista');KB=bpy.data.objects.new('Camara_pista',B1);sc.collection.objects.link(KB);B1.clip_start=.05
ACT=SAL;PADRE=RS
PISTA=luz('L pista','SPOT',(5.4,3.9,6.2),0,(1,.66,.36),.5,spot_size=R(44),spot_blend=.85);PISTA.visible_glossy=False
def placa2(nombre):
    d=nombre=='compu';sc.camera=KB;PISTA.data.energy=950
    KB.location=(.75,2.3,1.5);KB.rotation_euler=(R(91.5 if d else 92.5),0,-.05);B1.lens=(19 if d else 21)/OVER2
    r.resolution_x,r.resolution_y=(2304,1296) if d else (1296,2304);return KB
def solo2(cp):
    r.film_transparent=cp!='sala';r.image_settings.color_mode='RGBA'
    for o in sc.objects:
        if o.type in('MESH','CURVE'):o.visible_camera=capa2(o)==cp
