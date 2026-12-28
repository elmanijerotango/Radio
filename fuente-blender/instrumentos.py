# Los instrumentos del escenario: bandoneon en la silla, contrabajo en su soporte, violin en otra silla y atril. Se exec-uta al final de mundo.py
ACT=SAL;PADRE=RS;ZT=.38
BARNIZ=mat('Barniz',rug=.2,coat=.8,nodos=veta((.16,.036,.009),(.40,.12,.03),(1.2,14,14)));BARNIZ2=mat('Barniz claro',(.45,.22,.08),rug=.35);CUERDA=PLATA
FUELLE=mat('Fuelle',(.10,.008,.01),rug=.6);MARF=bpy.data.materials['Marfil']
def suaviza(P,n):
    # curva que pasa por los puntos
    o=[]
    for i in range(len(P)-1):
        p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for k in range(n):
            t=k/n;o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) for a,b,c,d in zip(p0,p1,p2,p3)))
    return o+[P[-1]]
VIOLIN=[(0,.05),(.012,.13),(.05,.225),(.12,.282),(.20,.293),(.28,.270),(.34,.232),(.372,.236),(.392,.200),(.44,.163),(.50,.156),(.56,.170),(.602,.200),(.622,.216),(.66,.212),(.74,.234),(.81,.235),(.89,.205),(.95,.145),(.985,.075),(1,.03)]
BAJO=[(0,.06),(.012,.15),(.05,.235),(.12,.292),(.20,.303),(.28,.278),(.34,.240),(.368,.240),(.39,.205),(.44,.172),(.50,.166),(.56,.178),(.60,.204),(.622,.214),(.66,.208),(.72,.218),(.78,.205),(.84,.168),(.90,.118),(.95,.072),(.985,.045),(1,.035)]
def cuerpo(nom,g,perfil,L,fondo,arco,mango,ancho_m,cuerdas=4,pal=1.0):
    """Familia del violin parado: y=0 al medio, z hacia arriba, el frente mira a +y (al publico)"""
    C=suaviza([(z*L,w*L) for z,w in perfil],5);n=len(C);M=16
    def tapa(nm,s):
        v=[];f=[]
        for z,w in C:
            for j in range(M+1):
                u=-1+2*j/M;e=min(1,z/(.13*L),(L-z)/(.10*L));e=sin(max(0,e)*pi/2);h=arco*e*(1-abs(u)**2.4)-arco*.10*e*(max(0,abs(u)-.72)/.28);v.append((u*w,s*(fondo/2+h),z))
        for i in range(n-1):
            for j in range(M):
                a=i*(M+1)+j;q=(a,a+1,a+M+2,a+M+1);f.append(q if s<0 else q[::-1])
        o=malla(nm,v,f,BARNIZ,g);o.modifiers.new('s','SOLIDIFY').thickness=.0045*L;return o
    tapa(nom+' tapa',1);tapa(nom+' fondo',-1)
    B=[(w*.965,z) for z,w in C]+[(-w*.965,z) for z,w in reversed(C)];v=[(x,y,z) for y in(-fondo/2,fondo/2) for x,z in B];m=len(B)
    malla(nom+' aro',v,[(i,(i+1)%m,m+(i+1)%m,m+i) for i in range(m)],BARNIZ,g)
    # filete oscuro cerca del borde
    F=[(w*.93,z) for z,w in C[2:-2]];tubo(nom+' filete',[(x,fondo/2+arco*.13,z) for x,z in F]+[(-x,fondo/2+arco*.13,z) for x,z in reversed(F)],.0022*L,OSCURA,g,cierra=True,suave=False,res=0)
    sup=lambda x,z:fondo/2+arco*(1-min(1,abs(x)/(.2*L))**2.4)
    # efes
    for s in(-1,1):
        P=[(.062,.555),(.078,.565),(.082,.545),(.074,.515),(.088,.47),(.108,.425),(.112,.395),(.100,.380),(.088,.392)]
        Q=suaviza([(s*x*L,sup(s*x*L,z*L)+.003*L,z*L) for x,z in P],4);tubo(nom+' efe',Q,.0062*L,NEGRO,g,suave=False,res=1)
        for x,z in(P[1],P[-1]):esfera(nom+' punto',.012*L,(s*x*L,sup(s*x*L,z*L)+.001*L,z*L),NEGRO,g,seg=12)
    # mango, diapason, clavijero y voluta
    y0=fondo/2+arco*.55;ti=L+mango;cj=(.030 if L>.6 else .036)*L*pal
    dz=L*.62;di=fondo/2+arco+.052*L;de=y0+.030*L
    def tira(nm,zs,ws,ys,gr,mt):
        v=[];f=[]
        for z,w,y in zip(zs,ws,ys):v+=[(-w,y,z),(-w*.6,y+gr*.5,z),(w*.6,y+gr*.5,z),(w,y,z),(w*.7,y-gr,z),(-w*.7,y-gr,z)]
        k=len(zs)
        for i in range(k-1):
            for j in range(6):f.append((i*6+j,i*6+(j+1)%6,i*6+6+(j+1)%6,i*6+6+j))
        f+=[tuple(range(5,-1,-1)),tuple(range((k-1)*6,k*6))];return malla(nm,v,f,mt,g,False)
    tira(nom+' diapason',(dz,ti),(ancho_m*1.35,ancho_m*.82),(di,de+.012*L),.018*L,NEGRO)
    tira(nom+' mango',(L*.93,L*1.0,L+mango*.15,ti),(ancho_m*1.4,ancho_m*1.15,ancho_m*.95,ancho_m*.85),(y0-.02*L,y0,y0+.004*L,de-.004*L),.042*L*pal,BARNIZ)
    ca=.30*L*pal*.75;tira(nom+' clavijero',(ti,ti+ca*.55,ti+ca),(ancho_m*.85,ancho_m*.78,ancho_m*.55),(de+.002*L,de-.016*L,de-.045*L),.05*L*pal,BARNIZ);caja(nom+' cejilla',(ancho_m*1.7,.02*L,.012*L),(0,de+.012*L,ti),MARF,g)
    V=[]
    for i in range(40):
        a=-pi*.35+i/39*pi*3.6;rr=(.052*(1-i/39)+.012)*L*pal;V.append((0,de-.055*L+rr*sin(a)*1.0,ti+ca+.02*L+rr*cos(a)*1.0))
    for s in(-1,0,1):tubo(nom+' voluta',[(s*ancho_m*(.35+.3*i/39),y,z) for i,(x,y,z) in enumerate(V)],.0145*L*pal,BARNIZ,g,suave=False,res=2)
    for i in range(4):
        s=1 if i%2 else -1;z=ti+ca*(.18+.2*i);y=de-.02*L-.03*L*(i/4)
        if L>.6:
            tubo(nom+' clavija',[(s*ancho_m*.5,y,z),(s*ancho_m*1.9,y,z)],.0055*L,LATON,g,suave=False,res=1);caja(nom+' llave',(.008*L,.045*L,.03*L),(s*ancho_m*2.0,y,z),LATON,g,bis=.003)
        else:
            tubo(nom+' clavija',[(-s*ancho_m*.8,y,z),(s*ancho_m*1.7,y,z)],.010*L,NEGRO,g,suave=False,res=1);esfera(nom+' llave',.034*L,(s*ancho_m*2.1,y,z),NEGRO,g,(1,1,1),seg=14)
    # puente, cordal y cuerdas
    zp=.455*L;yp=fondo/2+arco;hp=.105*L
    v=[];f=[];pf=[(-.075,0),(-.05,0),(-.045,.3),(-.018,.38),(.018,.38),(.045,.3),(.05,0),(.075,0),(.07,.45),(.055,.8),(.03,.95),(0,1),(-.03,.95),(-.055,.8),(-.07,.45)]
    k=len(pf)
    for d in(-.007,.007):v+=[(x*L,yp+q*hp-.004*L,zp+d*L) for x,q in pf]
    f=[tuple(range(k-1,-1,-1)),tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)];malla(nom+' puente',v,f,BARNIZ2,g,False)
    tira(nom+' cordal',(.03*L,.16*L,.30*L),(.022*L,.045*L,.062*L),(yp*.55+.02*L,yp+.045*L,yp+.060*L),.014*L,NEGRO)
    for i in range(cuerdas):
        u=(i-(cuerdas-1)/2)/((cuerdas-1)/2);x=u*.038*L;top=yp+hp*(1-.10*u*u)
        tubo(nom+' cuerda',[(x*1.05,yp+.062*L,.29*L),(x,top,zp),(u*ancho_m*.62,de+.022*L,ti),(u*ancho_m*.3,de-.03*L,ti+ca*.6)],.0022*L if L>.6 else .0028*L,CUERDA,g,suave=False,res=0)
    return ti+ca
def soporte(nm,g,z,ab,mt=None):
    mt=mt or HIERRO
    for a in(90,210,330):tubo(nm+' pata',[(0,0,.16*z+.05),(cos(R(a))*ab,sin(R(a))*ab,.012)],.011,mt,g,suave=False,res=2);esfera(nm+' goma',.018,(cos(R(a))*ab,sin(R(a))*ab,.015),GOMA,g,seg=12)
YE=-9
# contrabajo: 1,80 m, un poco echado hacia atras sobre su soporte
cb=grupo('CONTRABAJO',(5.95,YE+1.32,ZT),(0,0,-14));ci=grupo('Contra inclina',(0,.02,.20),(5,0,0));ci.parent=cb
cuerpo('Contrabajo',ci,BAJO,1.10,.19,.045,.36,.030);tubo('Puntal',[(0,0,.02),(0,0,-.17)],.008,PLATA,ci,suave=False);esfera('Puntal goma',.014,(0,0,-.175),GOMA,ci,seg=12)
sp=grupo('Soporte contra',(0,-.17,0));sp.parent=cb;soporte('Soporte c',sp,1.2,.40);tubo('Soporte c poste',[(0,0,.2),(0,-.02,.92)],.014,HIERRO,sp,suave=False)
for s in(-1,1):tubo('Soporte c brazo',[(0,-.02,.90),(s*.12,.0,.90),(s*.205,.06,.89),(s*.215,.22,.885)],.010,HIERRO,sp);tubo('Soporte c goma',[(s*.208,.09,.888),(s*.215,.225,.885)],.017,GOMA,sp,suave=False);tubo('Soporte c base',[(0,0,.24),(s*.14,.03,.235),(s*.17,.27,.23)],.010,HIERRO,sp);tubo('Soporte c goma',[(s*.165,.12,.233),(s*.17,.275,.23)],.017,GOMA,sp,suave=False)
# silla con el bandoneon
def silla(x,y,a):return copia(s0,(x,y,ZT),(0,0,a))
bpy.context.view_layer.update()
def alto_asiento(o):
    m=0
    for h in o.children_recursive:
        if h.type=='MESH' and h.material_slots and h.material_slots[0].material and 'Terciopelo' in h.material_slots[0].material.name or h.name.startswith('Asiento'):m=max(m,max((h.matrix_world@Vector(c)).z for c in h.bound_box))
    return m
sb=silla(4.35,YE+1.30,SILLA_B);sv=silla(5.12,YE+1.55,SILLA_V);sb.name='NUEVO1';sv.name='NUEVO2';bpy.context.view_layer.update();ZA=alto_asiento(sb) or ZT+.47;print('ASIENTO',ZA)
bn=grupo('BANDONEON',(4.35,YE+1.33,ZA+.004),(0,0,-20));LB=.235;NF=15;an=.30
def marco(x,a,s=1):  # posicion y giro a lo largo del fuelle arqueado (cae a los costados)
    th=x/an*R(26);r=an/R(26);return Vector((r*sin(th),0,-(r*(1-cos(th))))),th
v=[];f=[];SC=2*NF
for i in range(SC+1):
    x=-an/2+an*i/SC;p,th=marco(x,0);k=(LB/2)*(1.0 if i%2==0 else .865)
    if i in(10,20):k=LB/2*1.02
    for a,b in((-1,-.93),(-.93,-1),(.93,-1),(1,-.93),(1,.93),(.93,1),(-.93,1),(-1,.93)):
        y,z=a*k,b*k;v.append(tuple(p+Vector((z*sin(th),y,z*cos(th)))))
for i in range(SC):
    for j in range(8):f.append((i*8+j,i*8+(j+1)%8,i*8+8+(j+1)%8,i*8+8+j))
fu=grupo('Fuelle g',(0,0,LB/2+.035));fu.parent=bn;malla('Fuelle',v,f,FUELLE,fu,False)
for i in range(0,SC+1,2):   # cantoneras doradas en cada pliegue
    x=-an/2+an*i/SC;p,th=marco(x,0);k=LB/2*1.004
    for a in(-1,1):
        for b in(-1,1):caja('Cantonera',(.0045,.022,.022),tuple(p+Vector((b*k*.955*sin(th),a*k*.955,b*k*.955*cos(th)))),ORO,fu,rot=(0,math.degrees(th),0))
for s in(-1,1):
    p,th=marco(s*an/2,0);h=grupo('Caja band',tuple(p),(0,math.degrees(th),0));h.parent=fu
    caja('Band caja',(.115,LB*1.04,LB*1.04),(s*.0575,0,0),LACA,h,bis=.007,seg=3);caja('Band filo',(.006,LB*1.05,LB*1.05),(s*.004,0,0),ORO,h,bis=.002);caja('Band tapa',(.012,LB*.9,LB*.9),(s*.119,0,0),MADERA,h,bis=.004)
    for q in(-1,1):   # taraceas al frente y atras
        tubo('Taracea',[(s*(.018+a),q*(LB*.52+.0008),b) for a,b in((0,-.095),(.080,-.095),(.080,.095),(0,.095))],.0016,ORO,h,cierra=True,suave=False,res=0);tubo('Taracea2',[(s*.058+.022*cos(a)*(1+.5*cos(4*a)),q*(LB*.52+.0008),.034*sin(a)*(1+.5*cos(4*a))) for a in [2*pi*i/48 for i in range(48)]],.0016,ORO,h,cierra=True,suave=False,res=0)
        for a in(-1,1):esfera('Taracea p',.006,(s*.058,q*LB*.52,a*.066),MARF,h,seg=10)
    for i in range(6):
        for j in range(6 if i<5 else 4):torno('Boton',[(.001,.010),(.0052,.009),(.0062,.006),(.0062,0)],MARF,h,(s*.125,-.075+.026*j+.006*(i%2),-.075+.029*i),(0,90*s,0),seg=12)
    tubo('Correa',[(s*.12,-.09,.02),(s*.150,-.05,.03),(s*.158,.0,.03),(s*.150,.05,.03),(s*.12,.09,.02)],.0055,CUERO,h)
# violin parado en la silla, apoyado en el respaldo, con el arco
vg=grupo('VIOLIN',(5.12,YE+1.66,ZA+.004),(0,0,VIO));vi=grupo('Violin inclina',(0,.02,.0),(17,0,7));vi.parent=vg;cuerpo('Violin',vi,VIOLIN,.37,.033,.016,.132,.0125)
ar=grupo('ARCO',(.115,.035,.004),(15,-9,0));ar.parent=vg;tubo('Arco vara',[(0,0,0),(0,-.006,.25),(0,-.010,.45),(0,0,.73)],.0042,BARNIZ,ar);tubo('Arco cerdas',[(0,.018,.05),(0,.018,.725)],.0022,MARF,ar,suave=False,res=0);caja('Arco talon',(.011,.020,.045),(0,.011,.045),NEGRO,ar,bis=.002);caja('Arco punta',(.007,.022,.012),(0,.010,.728),MARF,ar,bis=.002)
bpy.context.view_layer.update()
