# Pasa el salon a una version liviana para la pagina: une piezas, hornea la luz de Cycles en vertices y en un mapa, y guarda todo en ho/
import sys,time,os;T00=time.time();DIR=sys.argv[-2];Q=float(sys.argv[-1])  # carpeta y calidad
exec(compile(open(os.path.join(DIR,'mundo.py'),encoding='utf-8').read(),'mundo.py','exec'))
exec(compile(open(os.path.join(DIR,'dia.py'),encoding='utf-8').read(),'dia.py','exec'))
import numpy as np,json;OUT=os.path.join(DIR,os.environ.get('SAL','hod'),'');os.makedirs(OUT,exist_ok=True)
def L_(*a):
    print('>>',*a,round(time.time()-T00),flush=True);open(OUT+'avance.txt','a').write(' '.join(map(str,a))+' '+str(round(time.time()-T00))+'\n')
if len(sys.argv)>3 and '--' in sys.argv:r.threads_mode='FIXED';r.threads=10
for o in sc.objects:
    if o.type=='LIGHT' and o.data.type=='AREA':o.visible_glossy=False
LOGO.resolution_u=2
for o in sc.objects:
    if o.type=='CURVE' and o.data!=LOGO:
        d=o.data;d.resolution_u=4 if d.bevel_depth>.012 else 3
        if d.bevel_depth<.02:d.bevel_resolution=1
        if d.bevel_depth<.0013:d.bevel_resolution=0
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
ARQ=('Piso','Techo','Viga','Viga2','Pared','Pilastra','Zocalo','Capitel','Guarda','Cornisa','Derrame','Alfeizar','Tablero','Losa','Columna','Tarima','Pil')
MADERAS={'Boiserie':1.6,'Madera mesa':.9,'Madera radio':.9,'Parquet':2.48,'Barniz':.55,'Madera oscura':1.6,'Crema':1,'Crema techo':1,'Yeso':1}
def linaje(o):
    n=[]
    while o:n.append(o.name.split('.')[0]);o=o.parent
    return n
B={}  # clave -> listas
luces=[];CN={}
def suma(k,P,N,U,F,M):
    b=B.setdefault(k,dict(P=[],N=[],U=[],F=[],M=[],n=0));b['P'].append(P);b['N'].append(N);b['U'].append(U);b['F'].append(F+b['n']);b['M']+=M;b['n']+=len(P)
def cortar(m,lim):
    b=bmesh.new();b.from_mesh(m)
    for _ in range(7):
        e=[x for x in b.edges if x.calc_length()>lim]
        if not e or len(b.verts)>60000:break
        bmesh.ops.subdivide_edges(b,edges=e,cuts=1,use_grid_fill=True)
    bmesh.ops.triangulate(b,faces=b.faces);b.to_mesh(m);b.free()
for o in list(sc.objects):
    if o.type not in('MESH','CURVE'):continue
    L=linaje(o);n0=o.name.split('.')[0].split(' ')[0];mn=(o.material_slots[0].material.name if o.material_slots and o.material_slots[0].material else 'Negro').split('.')[0]
    if n0 in('Cielo','Edificios','Haz','Lente'):
        if n0 in('Cielo','Edificios'):continue
    m=bpy.data.meshes.new_from_object(o.evaluated_get(dg));mw=o.matrix_world.copy();zona='dj' if 'TDJ' in L else 'mesa' if 'MESA' in L else 'salon'
    if not len(m.polygons):continue
    esarq=zona=='salon' and n0 in ARQ and mn in MADERAS
    giro=[q for q in L if q.startswith('GIRA') or q.startswith('AGUJA')]
    nuevo=n0=='Panuelo' or any(q in('CONTRABAJO','BANDONEON','VIOLIN','NUEVO1','NUEVO2') for q in L)
    if n0=='Pareja':clave='pareja'
    elif nuevo:clave='nuevo'
    elif os.environ.get('MESA2') and zona=='mesa' and mn not in('Vidrio','Whisky','Hielo','Oro','Laton viejo','Cromo calido','Oro logo','Espejo','Hierro','Hoja','Hoja clara') and not mn.startswith('Terciopelo'):clave='mesa2'
    elif giro:clave='mueve_'+giro[0]
    elif n0=='Piso':clave='piso'
    elif n0=='Muro':clave='muro'
    elif esarq:clave='arq'
    elif mn in('Vidrio','Whisky','Hielo','Haz'):clave='vidrio'
    else:clave='metal' if mn in('Oro','Laton viejo','Cromo calido','Oro logo','Espejo','Hierro') else 'mate'
    if not esarq and clave not in('pareja','vidrio'):
        # las caras grandes se parten para que la luz tenga detalle (en unidades del mundo)
        s=abs(mw.to_scale().x);cortar(m,(.06 if nuevo or zona!='salon' else .16 if n0=='Muro' else .42 if mn!='Terciopelo' else 9)/s)
    m.calc_loop_triangles();nv=len(m.vertices);nl=len(m.loops);nt=len(m.loop_triangles)
    co=np.empty(nv*3,np.float32);m.vertices.foreach_get('co',co);co=co.reshape(-1,3);li=np.empty(nl,np.int32);m.loops.foreach_get('vertex_index',li)
    no=np.empty(nl*3,np.float32);m.corner_normals.foreach_get('vector',no);no=no.reshape(-1,3);tl=np.empty(nt*3,np.int32);m.loop_triangles.foreach_get('loops',tl)
    fl=np.empty(nl,np.int32)
    if m.uv_layers and n0 in('Pareja','Afiche'):
        uv=np.empty(nl*2,np.float32);m.uv_layers[0].uv.foreach_get('vector',uv);uv=uv.reshape(-1,2)
    elif mn in MADERAS or n0 in('Vinilo','Etiqueta','Vumetro'):
        fn=np.empty((nl,3),np.float32)
        for p in m.polygons:fn[p.loop_start:p.loop_start+p.loop_total]=p.normal
        p=co[li];e=co.max(0)-co.min(0);S=MADERAS.get(mn,1)
        if mn=='Parquet':c_=.70710678;uv=np.stack([(p[:,0]*c_+p[:,1]*c_)/2.48,(-p[:,0]*c_+p[:,1]*c_)/1.84],1)
        elif n0 in('Vinilo','Etiqueta'):uv=p[:,:2]/.30+.5
        elif n0=='Vumetro':uv=np.stack([p[:,0]/.17+.5,p[:,2]/.074+.5],1)
        else:
            g=2 if n0 in('Pared','Pilastra','Columna') else int(np.argmax(e));ax=np.abs(fn).argmax(1);uv=np.empty((nl,2),np.float32);des=(hash(o.name)%97)/97
            for a in range(3):
                q=ax==a;r_=[i for i in range(3) if i!=a];ve=g if g in r_ else r_[1];u_=[i for i in r_ if i!=ve][0];uv[q]=np.stack([p[q][:,u_]/S+des,p[q][:,ve]/S+des*.7],1)
    else:uv=np.zeros((nl,2),np.float32)
    # al mundo (las piezas que giran quedan en su propio eje)
    if giro:
        ob=o
        while not ob.name.startswith(giro[0]):ob=ob.parent
        B.setdefault(clave,dict(P=[],N=[],U=[],F=[],M=[],n=0))['mat']=ob.matrix_world.copy()
    A=np.array(mw,np.float32);Pw=co[li]@A[:3,:3].T+A[:3,3];Nw=no@np.linalg.inv(A[:3,:3]);Nw/=np.maximum(np.linalg.norm(Nw,axis=1,keepdims=True),1e-9)
    if np.linalg.det(A[:3,:3])<0:tl=tl.reshape(-1,3)[:,::-1].reshape(-1)
    key=np.concatenate([np.round(Pw*20000),np.round(Nw*200),np.round(uv*8000)],1).astype(np.int64);_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
    F=inv[tl].reshape(-1,3);F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    if mn=='Haz' or n0=='Lente':
        k=np.array(o.parent.matrix_world.translation);L2=[q for q in o.parent.children if q.type=='LIGHT'][0].data.color
    CN[(zona,n0,mn)]=CN.get((zona,n0,mn),0)+len(ix);suma(clave,Pw[ix],Nw[ix],uv[ix],F,[(mn if n0!='Etiqueta' else 'Etiqueta')]*len(F));
    if mn in('Bombita','Pantallita','Opalina','Cristal arana') or n0=='Lente':
        c=Pw.mean(0);em=PBR(o.material_slots[0].material.node_tree).inputs['Emission Color'].default_value;luces.append([mn if n0!='Lente' else 'Lente',*[round(float(x),3) for x in c],round(float(np.linalg.norm(Pw-c,axis=1).max()),3),*[round(float(x),2) for x in em[:3]]])
json.dump(luces,open(OUT+'luces.json','w'))
haz=[]
for o in sc.objects:
    if o.name.startswith('Haz'):
        mw=o.matrix_world;a=mw@Vector((0,0,-.15));b=mw@Vector((0,0,-3.55 if 0 else -3.55));sp=[q for q in o.parent.children if q.type=='LIGHT'][0].data.color;haz.append([*[round(x,3) for x in a],*[round(x,3) for x in (mw.to_3x3()@Vector((0,0,-1))).normalized()],*[round(x,2) for x in sp]])
json.dump(haz,open(OUT+'haz.json','w'))
for k,v in sorted(CN.items(),key=lambda x:-x[1])[:40]:print('N',k,v)
L_({k:(b['n'],sum(len(f) for f in b['F'])) for k,b in B.items()})
# se cambian los objetos originales por los unidos
mats={m.name:m for m in bpy.data.materials};ciudad_=[o for o in sc.objects if o.name.startswith(('Cielo','Edificios'))]
for o in list(sc.objects):
    if o.type in('MESH','CURVE') and o not in ciudad_:bpy.data.objects.remove(o,do_unlink=True)
LENTE=mat('LenteX',emi=(1,.6,.35),fue=22);obj={}
for k,b in B.items():
    P=np.concatenate(b['P']);N=np.concatenate(b['N']);U=np.concatenate(b['U']);F=np.concatenate(b['F']);b.update(P=P,N=N,U=U,F=F)
    me=bpy.data.meshes.new(k);me.from_pydata(P.tolist(),[],F.tolist());ns=list(dict.fromkeys(b['M']));b['ns']=ns
    for q in ns:me.materials.append(LENTE if q=='Lente' else mats.get(q) or mats.get('tripo_mat_f6362645-66fc-4dd5-97ac-23584e895c31'))
    ix=np.array([ns.index(q) for q in b['M']],np.int32);b['ix']=ix;me.polygons.foreach_set('material_index',ix);me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    ul=me.uv_layers.new(name='UVMap');ul.uv.foreach_set('vector',U[F.reshape(-1)].reshape(-1).astype(np.float32));me.update();me.normals_split_custom_set_from_vertices(N.tolist())
    ob=bpy.data.objects.new(k,me);SAL.objects.link(ob);obj[k]=ob
obj['vidrio'].visible_shadow=False;obj['vidrio'].visible_diffuse=False
bpy.context.view_layer.update()
def solo_sel(o):
    for q in sc.objects:q.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
r.bake.use_pass_direct=True;r.bake.use_pass_indirect=True;r.bake.use_pass_color=False;cy.use_adaptive_sampling=False;cy.sample_clamp_indirect=3
SOLO=os.environ.get('SOLO','').split(',') if os.environ.get('SOLO') else None
if SOLO==['nuevo']:luz('L orquesta','AREA',(4.6,-4.9,3.6),150,(1,.72,.46),1.4,rot=(52,0,180))
GRIS=mat('Gris',(.5,.5,.5),rug=1)
for k,ob in obj.items():
    if k in('arq','piso','vidrio') or (SOLO and k not in SOLO):continue
    me=ob.data;at=me.color_attributes.new('luz','FLOAT_COLOR','POINT');me.color_attributes.active_color=at
    old=list(me.materials)
    if k=='metal':
        for i in range(len(old)):me.materials[i]=GRIS
    elif k!='pareja':
        for i,q in enumerate(old):
            if (k=='nuevo' and q.name.split('.')[0] in('Laton viejo','Hierro')) or q.name=='Cromo calido' or q.name=='Oro':me.materials[i]=GRIS
    solo_sel(ob);r.bake.target='VERTEX_COLORS';cy.samples=int(256*Q);lados=[]
    for lado in(1,-1):
        me.normals_split_custom_set_from_vertices((B[k]['N']*lado).tolist());bpy.ops.object.bake(type='DIFFUSE')
        a=np.empty(len(me.vertices)*4,np.float32);me.color_attributes['luz'].data.foreach_get('color',a);lados.append(a.reshape(-1,4)[:,:3].copy());me.flip_normals()
    me.normals_split_custom_set_from_vertices(B[k]['N'].tolist())
    for i,q in enumerate(old):me.materials[i]=q
    g=lados[1].sum(1)>lados[0].sum(1);B[k]['luz']=np.where(g[:,None],lados[1],lados[0]);B[k]['N']=np.where(g[:,None],-B[k]['N'],B[k]['N']);L_('vertices',k,np.percentile(B[k]['luz'],(5,50,95)).round(3).tolist())
if SOLO:
    for k in SOLO:b=B[k];np.savez(OUT+k+'.npz',P=b['P'],N=b['N'],U=b['U'],F=b['F'],ix=b['ix'],ns=np.array(b['ns']),luz=b['luz'],mat=np.eye(4))
    raise SystemExit
# paredes y techo por un lado, piso por otro: mapas de luz
for k,(RW,RH) in dict(piso=(1408,1088),arq=(2048,2048)).items():
    if Q<.3:RW//=2;RH//=2
    ob=obj[k];me=ob.data;solo_sel(ob);u2=me.uv_layers.new(name='LM');me.uv_layers.active=u2
    if k=='piso':
        co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);lv=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',lv);A=np.linalg.inv(np.array(RS.matrix_world));q=co@A[:3,:3].T+A[:3,3];q=np.stack([(q[:,0]-X0)/(X1-X0),(q[:,1]+9)/(YV+9)],1)[lv];u2.uv.foreach_set('vector',q.reshape(-1).astype(np.float32))
    else:
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=R(60),island_margin=.0012,area_weight=0,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
    im=bpy.data.images.new('LM'+k,RW,RH,float_buffer=True,alpha=False);im.colorspace_settings.name='Non-Color'
    for q in me.materials:
        n=q.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;q.node_tree.nodes.active=n
    r.bake.target='IMAGE_TEXTURES';r.bake.margin=4;cy.samples=int(400*Q);bpy.ops.object.bake(type='DIFFUSE')
    a=np.empty(RW*RH*4,np.float32);im.pixels.foreach_get(a);np.save(OUT+'lm_'+k+'.npy',a.reshape(RH,RW,4)[::-1,:,:3].astype(np.float16));L_('mapa',k)
    fl=np.empty(len(me.loops)*2,np.float32);me.uv_layers['LM'].uv.foreach_get('vector',fl);np.save(OUT+k+'_uv2.npy',fl.reshape(-1,2));lv=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',lv);np.save(OUT+k+'_li.npy',lv)
for k,b in B.items():np.savez(OUT+k+'.npz',P=b['P'],N=b['N'],U=b['U'],F=b['F'],ix=b['ix'],ns=np.array(b['ns']),luz=b.get('luz',np.zeros((0,3))),mat=np.array(b['mat']) if 'mat' in b else np.eye(4))
# reflejos: tres panoramas
C=bpy.data.cameras.new('pano');C.type='PANO';C.panorama_type='EQUIRECTANGULAR';C.clip_start=.02;K=bpy.data.objects.new('pano',C);sc.collection.objects.link(K);sc.camera=K;cy.use_adaptive_sampling=True;cy.samples=int(96*Q)+8
r.resolution_x,r.resolution_y=1024,512;r.resolution_percentage=100;r.image_settings.file_format='OPEN_EXR';r.image_settings.color_depth='32';r.film_transparent=False
W=RS.matrix_world
for n,p in(('mesa',Vector((-.35,.62,1.22))),('pista',W@Vector((5.6,2.4,1.5))),('dj',W@Vector((9.05,-4.55,1.28)))):
    if 'pareja' in obj:obj['pareja'].hide_render=n=='pista'
    K.location=p;K.rotation_euler=(R(90),0,0);r.filepath=OUT+'env_'+n+'.exr';bpy.ops.render.render(write_still=True);L_('reflejo',n)
# la ciudad de afuera
for q in obj.values():q.hide_render=True
K2=bpy.data.cameras.new('ciu');K2.type='ORTHO';K2.ortho_scale=64;K3=bpy.data.objects.new('ciu',K2);sc.collection.objects.link(K3);K3.parent=RS;K3.location=(4,-5,5);K3.rotation_euler=(R(90),0,0);sc.camera=K3;r.resolution_x,r.resolution_y=2048,768;cy.samples=16;r.filepath=OUT+'ciudad.exr';bpy.ops.render.render(write_still=True);L_('LISTO')
print('RS',[round(x,5) for q in RS.matrix_world for x in q])
