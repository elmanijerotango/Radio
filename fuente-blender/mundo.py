# El salon completo para la pagina en 3D: escena.py + paredes de atras + pareja + consola de Tango DJ
import os
DIR=globals().get('DIR') or '/home/claude/esc'
exec(compile(open(os.path.join(DIR,'escena.py'),encoding='utf-8').read(),'escena.py','exec'))
ACT=SAL;PADRE=RS;random.seed(11)
PISTA.data.energy=950
for n in('Pared fondo','Pared izq'):pass
YS=-9
# pared del fondo (sur) con boiserie, y la izquierda
malla('Muro sur',[(X0,YS,0),(X1,YS,0),(X1,YS,H),(X0,YS,H)],[(3,2,1,0)],PANEL,suave=False)
caja('Zocalo s',(X1-X0,.12,.22),((X0+X1)/2,YS+.05,.11),PANEL,bis=.02);caja('Guarda s',(X1-X0,.1,.1),((X0+X1)/2,YS+.05,1.14),PANEL,bis=.02);caja('Cornisa s',(X1-X0,.4,.3),((X0+X1)/2,YS+.15,H-.4),PANEL,bis=.08)
for x in(-6.3,-3.2,0.2,7.8,11.2,14.3):
    caja('Pilastra s',(.8,.2,H),(x,YS+.08,H/2),PANEL,bis=.03);caja('Zocalo ps',(.95,.3,1.15),(x,YS+.1,.57),PANEL,bis=.03);caja('Capitel s',(1.0,.34,.28),(x,YS+.1,5.75),PANEL,bis=.05)
for x in(-4.75,-1.5,9.5,12.75):
    for a,b,c,d in((-1.0,1.45,1.0,4.9),(-1.0,.3,1.0,.98)):tubo('Moldura s',[(x+a,YS+.03,b),(x+c,YS+.03,b),(x+c,YS+.03,d),(x+a,YS+.03,d)],.028,PANEL if d<1 else LATON,cierra=True,suave=False)
    ESP=bpy.data.materials.get('Espejo') or mat('Espejo',(.75,.62,.48),1,.06)
    caja('Espejo',(1.7,.03,2.9),(x,YS+.03,3.15),ESP)
caja('Zocalo i',(.12,YV-YS,.22),(X0+.05,(YV+YS)/2,.11),PANEL,bis=.02);caja('Guarda i',(.1,YV-YS,.1),(X0+.05,(YV+YS)/2,1.14),PANEL,bis=.02);caja('Cornisa i',(.4,YV-YS,.3),(X0+.15,(YV+YS)/2,H-.4),PANEL,bis=.08)
for y in(-8.2,-4.6,-1,2.6,6.2):caja('Pilastra i',(.2,.8,H),(X0+.08,y,H/2),PANEL,bis=.03);caja('Capitel i',(.34,1,.28),(X0+.1,y,5.75),PANEL,bis=.05)
for y in(-6.4,-2.8,.8,4.4):tubo('Moldura i',[(X0+.03,y+a,b) for a,b in((-1.1,1.45),(1.1,1.45),(1.1,4.9),(-1.1,4.9))],.028,LATON,cierra=True,suave=False)
def aplique_en(loc,rot):return aplique(loc,rot)
for x in(-3.2,.2,7.8,11.2):aplique((x,YS+.2,2.9),180)
for y in(-4.6,-1,2.6):aplique((X0+.2,y,2.9),90)
# escenario de la orquesta, con telon
caja('Tarima',(6.6,2.2,.38),(4,YS+1.15,.19),MESAM,bis=.03);caja('Tarima filo',(6.7,.05,.05),(4,YS+2.27,.36),LATON,bis=.01)
telon('Telon s1',-3.6,5.3,(4.05,YS+.45,.4),(0,0,0),lambda t:1-.5*sin(min(1,t/.75)*pi/2)**2+.1*max(0,t-.75));telon('Telon s2',3.6,5.3,(3.95,YS+.45,.4),(0,0,0),lambda t:1-.5*sin(min(1,t/.75)*pi/2)**2+.1*max(0,t-.75))
bpy.data.objects['Telon s1'].location.x=.35+3.6;bpy.data.objects['Telon s2'].location.x=4.05
for o,sg,x in((bpy.data.objects['Telon s1'],1,.45),(bpy.data.objects['Telon s2'],-1,7.55)):
    o.scale=(-1 if sg==1 else -1,1,1);o.location.x=x
telon('Cenefa',7.2,1.0,(.4,YS+.62,5.0),(0,0,0),lambda t:1,16);telon('Telon fondo',7.0,5.2,(.5,YS+.2,.4),(0,0,0),lambda t:1,14)
# piano vertical y contrabajo sugeridos: piano
pn=grupo('PIANO',(2.6,YS+1.25,.38),(0,0,180-14));caja('Piano c',(1.45,.42,1.2),(0,0,.6),LACA,pn,bis=.02);caja('Piano t',(1.38,.34,.08),(0,-.34,.7),LACA,pn,bis=.015);caja('Teclas',(1.22,.14,.02),(0,-.42,.75),mat('Marfil',(.75,.66,.5),rug=.35),pn);caja('Atril',(.7,.03,.25),(0,-.24,.98),LACA,pn,bis=.008)
for i in range(36):
    if i%7 not in(2,6):caja('Tecla n',(.016,.085,.018),(-.6+1.2*i/35,-.395,.768),NEGRO,pn)
torno('Banqueta',[(.001,.5),(.17,.5),(.18,.47),(.17,.44),(.03,.42),(.03,.06),(.2,.02),(.2,0)],CUERO,pn,(0,-.85,0),seg=28)
luz('L escena','SPOT',(4,YS+4.6,5.6),520,(1,.55,.3),.3,rot=(38,0,180),spot_size=R(80),spot_blend=.8)
for x in(-5.2,-2.9,-.9,9.4,11.6,13.4):
    copia(m0,(x,YS+1.75,0),(0,0,random.uniform(0,90)));copia(s0,(x-.72,YS+1.8,0),(0,0,80+random.uniform(-14,14)));copia(s0,(x+.74,YS+1.75,0),(0,0,-85+random.uniform(-14,14)))
for y in(-5.6,-2.0,1.4):copia(m0,(X0+1.5,y,0));copia(s0,(X0+1.5,y+.75,0),(0,0,-5));copia(s0,(X0+1.55,y-.75,0),(0,0,185))
luz('L sur','POINT',(1.5,-4.6,4.6),260,(1,.55,.25),.8).visible_glossy=False;luz('L sur2','POINT',(10,-5.2,4.4),200,(1,.55,.25),.8).visible_glossy=False
# ===== la pareja
PJ=(5.6,2.4)
gp=grupo('PAREJA',(PJ[0],PJ[1],0),(0,0,0));antes=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(DIR,'pareja.glb'))
PAR=[o for o in bpy.data.objects if o not in antes and o.type=='MESH'][0];PAR.name='Pareja';bpy.context.view_layer.update()
pon(PAR,None,gp,False);PAR.rotation_mode='XYZ';PAR.rotation_euler=(0,0,0)
b=[Vector(c) for c in PAR.bound_box];print('CAJA',[round(min(c[i] for c in b),3) for i in range(3)],[round(max(c[i] for c in b),3) for i in range(3)])
# el importador deja la malla en ejes de Blender (Z arriba)
z0=min(c.z for c in b);PAR.scale=(1.76,)*3;PAR.location=(0,0,-z0*1.76+.002)
# ===== consola de Tango DJ (se mira desde -y hacia +y)
DJ=(9.0,-4.4);dj=grupo('TDJ',(DJ[0],DJ[1],0),(0,0,26));Zc=.90
NOGAL=MADERA
caja('DJ cuerpo',(2.0,.62,.42),(0,0,Zc-.21),NOGAL,dj,bis=.03,seg=4);caja('DJ tapa',(2.08,.68,.035),(0,0,Zc+.012),NOGAL,dj,bis=.012,seg=4);caja('DJ filo',(2.03,.65,.012),(0,0,Zc-.012),ORO,dj,bis=.003);caja('DJ filo2',(2.02,.64,.012),(0,0,Zc-.40),ORO,dj,bis=.003)
for x in(-.86,.86):
    for y in(-.22,.22):torno('DJ pata',[(.034,0),(.026,-.12),(.02,-.36),(.014,-.47),(.001,-.47)],NOGAL,dj,(x,y,Zc-.42),seg=20);torno('DJ puntera',[(.0165,0),(.0165,-.05),(.001,-.05)],ORO,dj,(x,y,.05),seg=20)
for x in(-.66,0,.66):
    caja('DJ parlante',(.5,.012,.28),(x,-.312,Zc-.21),TELA,dj,bis=.004);tubo('DJ marco',[(a+x,-.322,b+Zc-.21) for a,_,b in rrect(.53,.31,.03)],.006,ORO,dj,cierra=True,suave=False)
    for i in range(17):tubo('DJ reja',[(x-.24+.48*i/16,-.322,Zc-.345),(x-.24+.48*i/16,-.322,Zc-.075)],.0028,LATON,dj,suave=False,res=1)
Zt=Zc+.03
VIN=mat('Vinilo',(.008,.008,.009),rug=.22,coat=.4);ETQ=mat('Etiqueta',(.42,.02,.02),rug=.5);GOMA=mat('Goma',(.02,.018,.016),rug=.8)
def bandeja(x,k):
    g=grupo('BANDEJA'+k,(x,-.01,Zt));g.parent=dj
    caja('Plinto',(.50,.42,.075),(0,0,.0475),LACA if 0 else NOGAL,g,bis=.014,seg=4);caja('Plinto filo',(.505,.425,.008),(0,0,.012),ORO,g,bis=.002);caja('Placa sup',(.47,.39,.006),(0,0,.0865),NEGRO,g,bis=.002)
    torno('Plato',[(.001,.112),(.158,.112),(.163,.109),(.164,.096),(.158,.092),(.02,.092)],ORO,g,(-.055,.0,0),seg=96)
    for i in range(72):
        a=2*pi*i/72;caja('Punto',(.003,.004,.006),(-.055+.1645*cos(a),.1645*sin(a),.1025),NEGRO,g,rot=(0,0,math.degrees(a)))
    p=grupo('GIRA'+k,(-.055,0,.112));p.parent=g
    torno('Vinilo',[(.052,.0042),(.056,.0036),(.146,.0036),(.150,.003),(.150,.001),(.02,.0005)],VIN,p,seg=128);torno('Etiqueta',[(.004,.0044),(.052,.0044)],ETQ,p,seg=64);torno('Eje',[(.001,.016),(.0025,.0155),(.0036,.012),(.0036,.0)],PLATA,p,seg=20)
    # brazo con pua
    bx,by=.185,.125
    torno('Brazo base',[(.001,.052),(.018,.052),(.02,.048),(.02,.02),(.034,.016),(.036,.0)],ORO,g,(bx,by,.0895),seg=36);torno('Brazo poste',[(.001,.022),(.009,.022),(.011,.018),(.011,0)],PLATA,g,(bx,by,.140),seg=24)
    q=grupo('PUA'+k,(bx,by,.152));q.parent=g
    d=Vector((-.150,-.205,0));u=d.normalized();n_=Vector((-u.y,u.x,0));L_=d.length
    C=[Vector((0,0,0))-u*.0,u*L_*.25+n_*.004,u*L_*.5+n_*.022,u*L_*.75+n_*.020,u*L_*.93+n_*.004+Vector((0,0,-.010)),u*L_+Vector((0,0,-.017))]
    tubo('Brazo tubo',[tuple(c) for c in C],.0048,PLATA,q,res=4)
    torno('Contrapeso',[(.001,-.028),(.017,-.028),(.019,-.025),(.019,.005),(.017,.008),(.001,.008)],ORO,q,tuple(-u*.045),(90,0,math.degrees(math.atan2(u.y,u.x))+90),seg=32);tubo('Brazo cola',[tuple(-u*.06),(0,0,0)],.0048,PLATA,q,suave=False,res=4)
    a=math.degrees(math.atan2(u.y,u.x));caja('Capsula',(.046,.019,.012),tuple(u*(L_+.016)+Vector((0,0,-.0185))),ORO,q,bis=.003,rot=(0,4,a+12));tubo('Pua',[tuple(u*(L_+.028)+Vector((0,0,-.024))),tuple(u*(L_+.031)+Vector((0,0,-.0355)))],.0012,PLATA,q,suave=False)
    for i,y in enumerate((-.15,-.115)):torno('Perilla dj',[(.001,.016),(.010,.016),(.012,.013),(.0125,0)],ORO,g,(.215,y,.0895),seg=28)
    return g
bandeja(-.62,'1');bandeja(.62,'2')
mz=grupo('MEZCLA',(0,-.01,Zt));mz.parent=dj
caja('Mz caja',(.56,.42,.09),(0,0,.045),NOGAL,mz,bis=.014,seg=4);caja('Mz placa',(.52,.38,.006),(0,0,.0925),NEGRO,mz,bis=.002);tubo('Mz filo',[(x,z,.096) for x,_,z in rrect(.52,.38,.02)],.003,ORO,mz,cierra=True,suave=False)
VU=mat('Vumetro',(1,.75,.4),emi=(1,.62,.25),fue=1.5)
for s in(-1,1):
    v_=grupo('VU',(s*.125,.125,.093),(38,0,0));v_.parent=mz;caja('VU caja',(.2,.02,.1),(0,.01,.05),ORO,v_,bis=.006);caja('Vumetro',(.17,.003,.074),(0,-.002,.05),VU,v_)
    for i in range(11):
        a=R(140-10*i);tubo('VU raya',[(.062*cos(a),-.0045,.018+.062*sin(a)-.012),(.069*cos(a),-.0045,.018+.069*sin(a)-.012)],.0009,OSCURA if i<8 else CINTA,v_,suave=False,res=0)
    ag=grupo('AGUJA'+('1' if s<0 else '2'),(0,-.005,.008));ag.parent=v_;tubo('VU aguja',[(0,0,0),(0,0,.064)],.0011,CINTA,ag,suave=False,res=1)
def perilla(x,y,rr=.017,m=ORO):torno('Perilla mz',[(.001,.022),(rr*.72,.022),(rr*.8,.019),(rr*.84,.005),(rr,.003),(rr,0)],m,mz,(x,y,.0955),seg=36);tubo('Marca',[(x,y+rr*.2,.118),(x,y+rr*.68,.118)],.001,NEGRO,mz,suave=False,res=0)
for s in(-1,1):
    for i in range(3):perilla(s*(.09+.065*i),.035)
    for i in range(3):perilla(s*(.09+.065*i),-.02,.012,PLATA)
    caja('Ranura',(.006,.10,.002),(s*.2,-.11,.096),mat('Ranura',(.002,.002,.002)),mz);caja('Fader',(.03,.016,.018),(s*.2,-.095-.02*s,.104),ORO,mz,bis=.003)
    caja('Ranura',(.006,.10,.002),(s*.13,-.11,.096),bpy.data.materials['Ranura'],mz);caja('Fader',(.03,.016,.018),(s*.13,-.12+.02*s,.104),PLATA,mz,bis=.003)
caja('Ranura',(.15,.006,.002),(0,-.15,.096),bpy.data.materials['Ranura'],mz);caja('Fader',(.018,.03,.02),(-.02,-.15,.105),ORO,mz,bis=.003)
logo(mz,(0,-.075,.0958),.085,(0,0,0))
# bocina de gramofono, a la izquierda
gr=grupo('GRAMOFONO',(-1.42,.12,0),(0,0,-30));gr.parent=dj
caja('Gr mueble',(.5,.5,.78),(0,0,.39),NOGAL,gr,bis=.03,seg=4);caja('Gr caja',(.38,.38,.17),(0,0,.875),NOGAL,gr,bis=.02,seg=4);caja('Gr filo',(.40,.40,.014),(0,0,.80),ORO,gr,bis=.004);torno('Gr plato',[(.001,.975),(.15,.975),(.152,.965)],TERCIO,gr,seg=48)
CB=[Vector((0,.15,.96)),Vector((0,.2,1.12)),Vector((0,.2,1.27)),Vector((0,.13,1.38)),Vector((0,.02,1.45)),Vector((0,-.10,1.50)),Vector((0,-.22,1.545))];RB=[.018,.022,.03,.045,.075,.135,.27];v=[];f=[];sg=64
import numpy as _n
M_=40;T_=_n.linspace(0,len(CB)-1,M_)
def cr(P,t):
    i=min(int(t),len(P)-2);u=t-i;p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)];return p1*1+(p2-p0)*(.5*u)+(p0*2-p1*5+p2*4-p3)*(.5*u*u)+(p1*3-p0-p2*3+p3)*(.5*u**3)
for j,t in enumerate(T_):
    c=cr(CB,t);q=(cr(CB,min(t+.05,len(CB)-1.0001))-cr(CB,max(t-.05,0))).normalized();rd=max(.012,_n.interp(t,range(len(RB)),RB));n1=Vector((1,0,0));n2=q.cross(n1).normalized()
    for i in range(sg):
        a=2*pi*i/sg;k=rd*(1+(.045*abs(cos(a*4))-.02)*max(0,(t-4)/2));v.append(tuple(c+n1*cos(a)*k+n2*sin(a)*k))
f=[(j*sg+i,j*sg+(i+1)%sg,(j+1)*sg+(i+1)%sg,(j+1)*sg+i) for j in range(M_-1) for i in range(sg)]
o=malla('Bocina',v,f,LATON,gr);o.modifiers.new('s','SOLIDIFY').thickness=.004;tubo('Bocina filo',[v[(M_-1)*sg+i] for i in range(sg)],.007,ORO,gr,cierra=True)
# cajon con discos, a la derecha
cd_=grupo('DISCOS',(1.36,.06,0),(0,0,14));cd_.parent=dj
caja('Ds mueble',(.46,.44,.5),(0,0,.25),NOGAL,cd_,bis=.02,seg=3)
for a in((.44,.02,.22,0,-.2),(.44,.02,.22,0,.2)):caja('Ds lado',a[:3],(a[3],a[4],.61),MESAM,cd_,bis=.004)
for s in(-1,1):caja('Ds lado',(.02,.40,.22),(s*.21,0,.61),MESAM,cd_,bis=.004)
CT=[mat('Tapa%d'%i,c,rug=.45) for i,c in enumerate(((.35,.03,.03),(.45,.25,.08),(.04,.07,.10),(.5,.4,.26),(.09,.03,.05),(.05,.10,.06)))]
for i in range(17):caja('Tapa disco',(.31+.0*i,.0075,.31),(random.uniform(-.02,.02),-.165+.0205*i,.68+random.uniform(-.012,.012)),CT[random.randrange(6)],cd_,rot=(-9+random.uniform(-4,4),0,0))
g=lampara((0,0,0));g.parent=dj;g.location=(-.97,.21,Zt);
luz('L dj','AREA',(0,-.7,2.3),13,(1,.66,.4),.6,dj,rot=(18,0,0)).visible_glossy=False;luz('L dj2','AREA',(1.3,.9,2.0),9,(1,.55,.3),.5,dj,rot=(-40,0,150)).visible_glossy=False
# el whisky: mas lleno y con luz propia
for o in bpy.data.objects:
    if o.name.startswith('Whisky'):
        for q in o.data.vertices:
            if q.co.z>.03:q.co.z=.056;q.co.x*=1.02;q.co.y*=1.02
bpy.context.view_layer.update()
SILLA_B,SILLA_V,VIO=172,196,14
exec(compile(open(os.path.join(DIR,'instrumentos.py'),encoding='utf-8').read(),'instrumentos.py','exec'))
