# El salon de dia. Se exec-uta despues de mundo.py: cambia paredes, plantas, luz y ciudad, y suma afiches y discos
ACT=SAL;PADRE=RS;random.seed(21)
def base(o):return o.name.split('.')[0]
def setm(m,c=None,rug=None,emi=None,fue=None,coat=None):
    i=PBR(m.node_tree).inputs
    if c:
        for l in list(i['Base Color'].links):m.node_tree.links.remove(l)
        i['Base Color'].default_value=(*c,1)
    if rug is not None:i['Roughness'].default_value=rug
    if fue is not None:i['Emission Strength'].default_value=fue
    if emi:i['Emission Color'].default_value=(*emi,1)
def rampa(m,a,b):
    for n in m.node_tree.nodes:
        if n.type=='VALTORGB':n.color_ramp.elements[0].color=(*a,1);n.color_ramp.elements[1].color=(*b,1)
CREMA=mat('Crema',(.66,.50,.35),rug=.6);CREMAT=mat('Crema techo',(.60,.46,.33),rug=.7);YESO=mat('Yeso',(.78,.63,.47),rug=.5)
rampa(PANEL,(.080,.021,.009),(.215,.062,.024));rampa(MESAM,(.095,.021,.007),(.265,.071,.022));rampa(MADERA,(.075,.016,.006),(.255,.064,.019))
setm(TERCIO,(.27,.005,.010));setm(MANTEL,(.30,.005,.010));setm(ETQ,(.30,.010,.012));setm(OPAL,fue=1.25);setm(PANTA,fue=4.5);setm(BOMBITA,fue=9);setm(CRISTAL,fue=1.4);setm(HOJA,(.075,.21,.030));setm(HOJA2,(.10,.27,.038));setm(FIELTRO,(.045,.036,.033))
MSILLA=mat('Madera silla',(.17,.055,.020),rug=.35)
for n in PISO.node_tree.nodes:
    if n.type=='TEX_BRICK':n.inputs['Color1'].default_value=(.285,.090,.030,1);n.inputs['Color2'].default_value=(.160,.046,.016,1);n.inputs['Mortar'].default_value=(.05,.017,.007,1)
# ---- paredes claras arriba, madera abajo
EN_CREMA=('Pared ventanas','Pared fondo','Pared izq','Muro sur','Pilastra','Pilastra s','Pilastra i','Pil fondo','Derrame','Losa balcon','Columna')
EN_YESO=('Capitel','Capitel s','Capitel i','Cornisa','Cornisa s','Cornisa i','Mold fondo','Marco','Alfeizar')
quitar=[]
for o in list(sc.objects):
    b=base(o);ms=o.material_slots
    if b in EN_CREMA or b in EN_YESO:
        if b=='Marco' and ms[0].material==OSCURA:continue
        m=CREMA if b in EN_CREMA else YESO
        if o.data.materials:o.data.materials[0]=m
    elif b=='Techo':o.data.materials[0]=CREMAT
    elif b in('Pata','Respaldo','Respaldo2','Aro asiento') and o.data.materials and o.data.materials[0] in(LATON,HIERRO):o.data.materials[0]=MSILLA
    elif b in('Reflector','Riel'):quitar.append(o)
    elif b in('Palma','Palmera'):quitar.append(o)
    elif b in('Hojas rev','Tapa rev','Guarda s','Zocalo s'):quitar.append(o)
for o in quitar:
    for h in list(o.children_recursive)+[o]:
        try:bpy.data.objects.remove(h,do_unlink=True)
        except ReferenceError:pass
# friso de madera con tableros, a lo largo de todas las paredes
def friso(a,b,fijo,eje,s):
    L=b-a;c=(a+b)/2;q=lambda u,p,z:((u,fijo+s*p,z) if eje=='x' else (fijo+s*p,u,z));t=lambda l,g,h:((l,g,h) if eje=='x' else (g,l,h))
    caja('Zocalo friso',t(L,.03,1.10),q(c,.015,.55),PANEL);n=max(1,round(L/1.1))
    for i in range(n):
        u=a+L*(i+.5)/n;caja('Tablero friso',t(L/n-.22,.03,.62),q(u,.035,.68),PANEL,bis=.018)
    caja('Guarda friso',t(L,.07,.07),q(c,.04,1.12),PANEL,bis=.02)
friso(X0,X1,YV,'x',-1);friso(X0,.3,-9,'x',1);friso(7.7,X1,-9,'x',1);friso(-9,YV,X1,'y',-1);friso(-9,YV,X0,'y',1)
# molduras de yeso en los pilares y encima de los arcos: clave y guirnalda
for c in VX:
    caja('Capitel clave',(.34,.22,.55),(c,YV-.08,AR+AN/2+.16),YESO,bis=.05)
for x in range(-7,15,1):caja('Capitel dentil',(.16,.14,.12),(x+.5,YV-.32,H-.62),YESO,bis=.015);caja('Capitel dentil',(.16,.14,.12),(x,YV-.32,H-.62),YESO,bis=.015)
# ---- afiches enmarcados
AFI=mat('Afiche',(.7,.55,.38),rug=.45);AT={0:(0,.5,1/3,1),1:(1/3,.5,2/3,1),2:(2/3,.5,1,1),3:(0,0,.5,.5),4:(.5,0,1,.5)}
def con_uv(o,k):
    u0,v0,u1,v1=AT[k];ul=o.data.uv_layers.new(name='UVMap')
    for i,q in enumerate(((u0,v0),(u1,v0),(u1,v1),(u0,v1))):ul.uv[i].vector=q
    return o
ti=AFI.node_tree.nodes.new('ShaderNodeTexImage');ti.image=bpy.data.images.load('/home/claude/esc/dia/afiches.png');AFI.node_tree.links.new(ti.outputs[0],PBR(AFI.node_tree).inputs['Base Color'])
def afiche(loc,rot,k,an=.62):
    al=an*1.5;g=grupo('Cuadro',loc,(0,0,rot));con_uv(malla('Afiche',[(-an/2,-.022,-al/2),(an/2,-.022,-al/2),(an/2,-.022,al/2),(-an/2,-.022,al/2)],[(0,1,2,3)],AFI,g,False),k)
    for s in(-1,1):caja('Cuadro lado',(.05,.045,al+.10),(s*(an/2+.02),-.02,0),MADERA,g,bis=.012);caja('Cuadro lado',(an+.09,.045,.05),(0,-.02,s*(al/2+.02)),MADERA,g,bis=.012)
    tubo('Cuadro filo',[(x,-.045,z) for x,z in((-an/2,-al/2),(an/2,-al/2),(an/2,al/2),(-an/2,al/2))],.006,ORO,g,cierra=True,suave=False)
for x,k in((-2.2,0),(2.6,1),(7.4,2),(12.2,0)):afiche((x,YV-.21,1.92),0,k)
for y,k in((4.3,1),(.5,0),(-3.3,2)):afiche((X1-.03,y,4.75),-90,k,.72)
for y,k in((4.3,2),(.5,0),(-3.3,1)):afiche((X1-.03,y,1.95),-90,k,.66)
for y,k in((-2.8,1),(.8,0),(4.4,2)):afiche((X0+.03,y,2.3),90,k,.8)
# ---- palmas areca: cada hoja se arquea y tiene foliolos finos doblados al medio
def areca(loc,alto,n,sem,abre=1.,hj=None,maceta=(.21,.40),lados=(0,360),fol=24):
    rr=random.Random(sem);g=grupo('Areca',loc);hj=hj or HOJA;v=[];f=[];R0,Hm=maceta
    if R0:torno('Maceta',[(.001,.0),(R0*.72,.0),(R0*.76,.02),(R0*.98,Hm*.93),(R0*1.05,Hm*.94),(R0*1.05,Hm),(R0*.93,Hm),(R0*.90,Hm*.9),(.001,Hm*.9)],LATON if R0<.2 else MACETA,g,seg=40)
    for k in range(n):
        a=R(lados[0])+R(lados[1]-lados[0])*((k*.382)%1)+rr.uniform(-.18,.18);j=k/n;cae=.25+.75*j;lg=alto*rr.uniform(.80,1.05)*(1-.22*j);d=Vector((cos(a),sin(a),0));lat=Vector((-d.y,d.x,0));P=[];M=26
        b0=Vector((0,0,Hm*.85))+d*R0*.45*rr.random()
        for i in range(M+1):
            t=i/M;P.append(b0+d*(lg*abre*cae*.80*t**1.45)+Vector((0,0,lg*(1.10*t-(.30+.42*cae)*t**2.5)))+lat*(.05*lg*sin(t*2.4)*rr.uniform(-1,1)*.4))
        tubo('Tallo',[tuple(p) for p in P[::3]]+[tuple(P[-1])],.0065*(alto/1.3)**.5,hj,g,res=1)
        for i in range(fol):
            t=.26+.74*(i+.5)/fol;x=t*M;q=min(int(x),M-1);p=P[q].lerp(P[q+1],x-q);tg=(P[min(M,q+2)]-P[max(0,q-1)]).normalized();up=lat.cross(tg).normalized()
            if up.z<0:up=-up
            u=(t-.26)/.74;LG=lg*.30*(sin(pi*min(1,.16+.80*u))**.75+.06);an=LG*.060+.0035
            for s in(-1,1):
                ab=1.05-.62*u;dd=(lat*s*sin(ab)+tg*cos(ab)+up*.22).normalized();gr=dd.cross(up).normalized()
                pts=[p,p+dd*LG*.34+up*LG*.045,p+dd*LG*.70-Vector((0,0,LG*.055)),p+dd*LG*rr.uniform(.95,1.05)-Vector((0,0,LG*rr.uniform(.22,.38)))];w=[an*.35,an,an*.78,0];b=len(v)
                for c,ww in zip(pts[:3],w):v+=[c-gr*ww+up*ww*.45,c,c+gr*ww+up*ww*.45]
                v.append(pts[3])
                for r_ in range(2):
                    for c_ in range(2):e=b+r_*3+c_;f.append((e,e+1,e+4,e+3))
                f+=[(b+6,b+7,b+9),(b+7,b+8,b+9)]
    malla('Hojas',v,f,hj,g,True);return g
MACETA=mat('Maceta',(.035,.033,.036),rug=.35)
for i,(x,y,h,n) in enumerate(((-2.95,7.45,2.3,15),(1.72,7.55,1.75,12),(3.45,7.55,1.9,13),(6.55,7.55,1.75,12),(8.3,7.55,1.95,13),(11.35,7.5,2.0,13),(13.9,6.9,2.5,15),(13.6,-7.6,2.4,14),(-5.9,-7.7,2.4,14),(-6.0,6.9,2.2,13),(.05,-7.9,2.0,12),(8.05,-7.9,2.0,12))):areca((x,y,0),h,n-1,40+i,fol=15)
for i,y in enumerate((5.6,2.0,-1.8)):areca((X1-.75,y,3.42),1.5,9,70+i,fol=13)
ACT=MES;PADRE=RM
areca((-1.78,2.35,.0),2.55,17,5,1.05,HOJA2,(.24,.46),fol=30)     # la grande de la izquierda
areca((-2.02,1.35,.35),1.75,15,8,1.1,HOJA2,(.19,.34),fol=28)     # adelante, al borde
# ---- discos sobre la mesa
def disco(x,y,z,rot=0):
    torno('Vinilo',[(.052,.0042),(.056,.0036),(.146,.0036),(.150,.003),(.150,.001),(.02,.0005)],VIN,None,(x,y,z),(0,0,rot),seg=96);torno('Etiqueta',[(.004,.0044),(.052,.0044)],ETQ,None,(x,y,z),(0,0,rot),seg=48)
def sobre(x,y,z,rot,k):
    a=.157;g=grupo('Sobre',(x,y,z),(0,0,rot));caja('Sobre hoja',(2*a,2*a,.004),(0,0,.002),PAP,g,bis=.001,seg=1);con_uv(malla('Afiche',[(-a,-a,.0046),(a,-a,.0046),(a,a,.0046),(-a,a,.0046)],[(0,1,2,3)],AFI,g,False),k)
disco(-1.115,.905,Zb+.002,20);sobre(-.985,.885,Zb+.006,-7,3);sobre(-1.46,.90,Zb,11,4)
# ---- ciudad pintada, afuera
for o in list(sc.objects):
    if base(o)=='Edificios':bpy.data.objects.remove(o,do_unlink=True)
    elif base(o)=='Cielo':bpy.data.objects.remove(o,do_unlink=True)
CIE=bpy.data.materials.new('Cielo dia');CIE.use_nodes=True;p=PBR(CIE.node_tree);p.inputs['Base Color'].default_value=(0,0,0,1);ti=CIE.node_tree.nodes.new('ShaderNodeTexImage');ti.image=bpy.data.images.load('/home/claude/esc/dia/ciudad.png');ti.extension='REPEAT';CIE.node_tree.links.new(ti.outputs[0],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=1.25
ACT=SAL;PADRE=RS
cielo=malla('Cielo',[(-60+4,YV+24,-3.6),(60+4,YV+24,-3.6),(60+4,YV+24,20.4),(-60+4,YV+24,20.4)],[(0,1,2,3)],CIE,suave=False);ul=cielo.data.uv_layers.new(name='UVMap')
for i,q in enumerate(((0,0),(1.25,0),(1.25,1),(0,1))):ul.uv[i].vector=q
cielo.visible_shadow=False;cielo.visible_diffuse=False
# ---- luz: sol que entra por las ventanas, cielo, y las lamparas prendidas pero suaves
for o in list(sc.objects):
    if o.type=='LIGHT':
        b=base(o);d=o.data
        if b in('L pista','L sur','L sur2','L escena','L balcon','L balcon2','Relleno','Contra','Telon luz','Frente radio','Luz palma','L arana abajo') or b.startswith('Spot'):bpy.data.objects.remove(o,do_unlink=True);continue
        if b=='L arana':d.energy=260
        elif b=='L aplique':d.energy=34
        elif b=='L velador':d.energy=9
        elif b=='L lampara':d.energy=7
sd=bpy.data.lights.new('Sol','SUN');sd.energy=17;sd.color=(1,.80,.56);sd.angle=R(1.1);sol=bpy.data.objects.new('Sol',sd);SAL.objects.link(sol);sol.parent=RS
SDIR=Vector((.42,-1,-.62)).normalized();sol.rotation_euler=SDIR.to_track_quat('-Z','Y').to_euler()
for c in VX:
    o=luz('L ventana','AREA',(c,YV+.45,3.1),280,(.72,.86,1),1,rot=(-90,0,0),shape='RECTANGLE',size=2.5);o.data.size_y=3.7;o.visible_glossy=False;o.visible_camera=False
def suave_(n,loc,w,c,s,rot):
    o=luz(n,'AREA',loc,w,c,s,rot=rot);o.visible_glossy=False;o.visible_camera=False;return o
suave_('L techo',(4,1.5,6.0),190,(1,.86,.68),6,(0,0,0));suave_('L fondo sur',(4,-5.2,5.6),190,(1,.84,.66),5,(0,0,0))
suave_('L balcon',(X1-2.2,1.5,5.9),110,(1,.80,.56),2.5,(0,0,0));suave_('L bajo balcon',(X1-1.6,1.5,2.95),40,(1,.74,.46),2,(0,0,0))
suave_('L orquesta',(4.6,-5.2,4.4),210,(1,.82,.60),1.6,(48,0,180))
ACT=MES;PADRE=RM
suave_('Frente',(-.2,-1.1,2.5),34,(1,.88,.72),1.4,(48,0,6));suave_('Contra d',(1.6,1.9,2.4),26,(1,.86,.66),.8,(-50,0,118));suave_('Hojas luz',(-.9,.7,2.7),22,(1,.93,.78),.9,(40,0,35))
ACT=SAL;PADRE=RS
bg.inputs[0].default_value=(.75,.80,.95,1);bg.inputs[1].default_value=.10
cy.sample_clamp_indirect=6
bpy.context.view_layer.update()
for o in sc.objects:
    if base(o)=='SOMBRERO':o.location.z+=.001
bpy.context.view_layer.update()
ACT=MES;PADRE=RM
caja('Pedestal',(.50,.50,.29),(-2.02,1.35,.185),MESAM,bis=.012);caja('Pedestal',(.56,.56,.04),(-2.02,1.35,.02),MESAM,bis=.01);caja('Pedestal',(.56,.56,.035),(-2.02,1.35,.333),MESAM,bis=.01)
for o in sc.objects:
    if base(o)=='Telon izq':o.location.z=.01
tubo('Barral',[(-2.75,2.55,4.13),(.35,2.42,4.13)],.03,ORO,suave=False)
ACT=SAL;PADRE=RS;bpy.context.view_layer.update()
