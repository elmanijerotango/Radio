# Junta lo horneado (ho/) y arma los archivos livianos de la pagina en radio/3d
import os;os.environ["OPENCV_IO_ENABLE_OPENEXR"]="1"
import numpy as np,json,struct,subprocess,sys,cv2,io
os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
from PIL import Image
H=sys.argv[1] if len(sys.argv)>1 else '/home/claude/esc/hod/';S='/home/claude/radio/3d/';os.makedirs(S,exist_ok=True);T='/home/claude/tres/'
RG,GA=8.,2.4
def exr(n):
    import OpenEXR
    with OpenEXR.File(H+n+'.exr') as f:
        c=f.channels();q=next(iter(c.values())).pixels if len(c)==1 else np.stack([c[x].pixels for x in 'RGB'],-1);return np.asarray(q)[...,:3].astype(np.float32)
enc=lambda e,R=RG:(np.clip(e/R,0,1)**(1/GA)*255).round().astype(np.uint8)
yup=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1)
DJ=np.array([.83867*9-.54464*-4.4-1.2,.54464*9+.83867*-4.4+.3])
zonas={'salon':[],'mesa':[],'dj':[],'pareja':[]}
def limpiar(luz,F):
    # un poco de suavizado entre vecinos, para sacar el ruido
    n=len(luz);E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);bien=np.isfinite(luz).all(1);l=np.where(bien[:,None],np.minimum(np.nan_to_num(luz),30.),0)
    for k in range(6):
        s=np.zeros((n,3));c=np.zeros(n)
        for a,b in((0,1),(1,0)):q=bien[E[:,b]];np.add.at(s,E[q,a],l[E[q,b]]);np.add.at(c,E[q,a],1)
        m=s/np.maximum(c,1)[:,None]
        if bien.all() or k>=4:l=np.where((c>0)[:,None],l*.6+.4*m,l);
        else:l=np.where(bien[:,None],l,m);bien|=c>0
        if bien.all() and k>0:break
    return l
def enderezar(P,N,luz,F):
    # normales prolijas en las cajas de madera y luz emparejada entre vecinos de la misma cara
    g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);u,i=np.unique(F.reshape(-1),return_inverse=True);k,j=np.unique(np.round(P[u]*20000).astype(np.int64),axis=0,return_inverse=True);j=j.reshape(-1)
    ca=np.repeat(np.arange(len(F)),3);pos=j[i];o=np.argsort(pos,kind='stable');ini=np.searchsorted(pos[o],np.arange(len(k)+1));gu=g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-12);N2=N.copy()
    for q,v in enumerate(u):
        c=ca[o[ini[j[q]]:ini[j[q]+1]]];d=gu[c]@N[v];sg=np.sign(d);w=np.abs(d)>.78
        if w.any():
            n=(g[c[w]]*sg[w][:,None]).sum(0);l=np.linalg.norm(n)
            if l>1e-12:N2[v]=n/l
    E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);E=E[(N2[E[:,0]]*N2[E[:,1]]).sum(1)>.9];l=luz.copy();n=len(l)
    for _ in range(5):
        s=np.zeros((n,3));c=np.zeros(n)
        for a,b in((0,1),(1,0)):np.add.at(s,E[:,a],l[E[:,b]]);np.add.at(c,E[:,a],1)
        l=np.where((c>0)[:,None],l*.4+.6*s/np.maximum(c,1)[:,None],l)
    return N2,l
CAJAS=('Boiserie','Madera mesa','Madera radio','Madera oscura','Laca','Negro','Tela parlante','Marfil','Papel','Revista')
def pieza(z,nombre,mat,P,N,F,luz=None,uv=None,uv2=None,M=None):
    u,i=np.unique(F.reshape(-1),return_inverse=True);d=dict(nombre=nombre,mat=mat,P=yup(P[u]),N=yup(N[u]),F=i.reshape(-1,3),M=M)
    if luz is not None:d['C']=np.concatenate([enc(luz[u]),np.full((len(u),1),255,np.uint8)],1)
    if uv is not None:d['U']=uv[u]
    if uv2 is not None:d['V']=uv2[u]
    zonas[z].append(d)
CONUV=('Afiche','Barniz','Boiserie','Madera mesa','Madera radio','Parquet','Madera oscura','Vinilo','Etiqueta','Vumetro')
giros={}
for k in('mate','mesa2','nuevo','muro','metal','vidrio','pareja','mueve_GIRA1','mueve_GIRA2','mueve_AGUJA1','mueve_AGUJA2'):
    d=np.load(H+k+'.npz',allow_pickle=True);P,N,U,F,ix,ns=d['P'],d['N'],d['U'],d['F'],d['ix'],[str(x) for x in d['ns']]
    if k=='mate': # donde la guarda atravesaba el telon del fondo quedaron sombras: se rellenan con las vecinas
        ay=np.array([-.54464,.83867,0]);ax=np.array([.83867,.54464,0]);w=P@ay-(1.2*.54464+.3*.83867);q=P@ax+1.2*.83867-.3*.54464;t=np.unique(F[ix==ns.index('Terciopelo')]);m=np.zeros(len(P),bool);m[t]=True;m&=(w<-8.6)&(q>.6)&(q<7.4)&(abs(P[:,2]-1.14)<.24);l=d['luz'].astype(float);l[m]=np.nan;print('sombras',m.sum());d=dict(d);d['luz']=l
    luz=limpiar(d['luz'],F) if len(d['luz']) else None
    if k=='mate' and os.path.exists(H+'nuevo.npz'): # el panuelo viejo se cambia por el nuevo
        c=P[F].mean(1);t=ns.index('Terciopelo');q=(ix==t)&(c[:,0]>-.3)&(c[:,0]<.35)&(c[:,1]>.9)&(c[:,1]<1.45)&(c[:,2]<.9)&(c[:,2]>.5);print('panuelo viejo',q.sum());F,ix=F[~q],ix[~q]
    if k=='mate' and os.path.exists(H+'mesa2.npz'): # la mesa se calculo de nuevo con los discos separados del sombrero
        c=P[F].mean(1);q=(c[:,0]>-2.6)&(c[:,0]<.35)&(c[:,1]>.6)&(c[:,1]<2.2)&(c[:,2]<1.62)&~np.isin(ix,[i for i,n in enumerate(ns) if n in('Hoja','Hoja clara','Terciopelo')]);print('mesa vieja',q.sum());F,ix=F[~q],ix[~q]
    if k in('mate','mesa2'):
        for m,n in enumerate(ns):
            if n in CAJAS or n.startswith('Tapa'):
                f=F[ix==m];vv=np.unique(f);N2,l2=enderezar(P,N,luz,f);N[vv]=N2[vv];luz[vv]=l2[vv]
    if k=='pareja':U=np.stack([U[:,0],1-U[:,1]],1);pieza('pareja','pareja','Pareja',P,N,F,luz,U);continue
    if k.startswith('mueve'):
        A=d['mat'];Ai=np.linalg.inv(A);P=P@Ai[:3,:3].T+Ai[:3,3];N=N@Ai[:3,:3].T;C=np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1.]]);giros[k[6:]]=(C@A@C.T).T.reshape(-1).tolist()
    if 'Afiche' in ns:
        v_=np.unique(F[ix==ns.index('Afiche')]);l0=luz[v_].copy()
        for i_,q_ in enumerate(v_):cer=np.linalg.norm(P[v_]-P[q_],axis=1)<.6;luz[q_]=np.maximum(np.percentile(l0[cer],85,axis=0),.30)
        v_=np.unique(F[ix==ns.index('Afiche')]);U=U.copy();U[v_,1]=1-U[v_,1]
    c=P[F].mean(1);z=np.where((c[:,0]>-4)&(c[:,0]<.7)&(c[:,1]>.4)&(c[:,1]<3.2),'mesa',np.where(np.hypot(c[:,0]-DJ[0],c[:,1]-DJ[1])<2.3,'dj','salon'))
    if k.startswith('mueve'):z[:]='dj'
    for zz in set(z):
        for m,n in enumerate(ns):
            q=(ix==m)&(z==zz)
            if n!='Haz' and q.any():pieza(zz,k if k.startswith('mueve') else k,n,P,N,F[q],luz,U if n in CONUV else None)
for k in('arq','piso'):
    d=dict(np.load(H+k+'.npz',allow_pickle=True));li=np.load(H+k+'_li.npy');u2=np.load(H+k+'_uv2.npy');P,N,U=d['P'][li],d['N'][li],d['U'][li];F=np.arange(len(li)).reshape(-1,3)
    ky=np.concatenate([d['P'][li]*5000,N*100,U*4000,u2*8192],1).round().astype(np.int64);_,i,inv=np.unique(ky,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1);F=inv[F];P,N,U,u2=P[i],N[i],U[i],u2[i]
    c=P[F].mean(1);yl=-.54464*(c[:,0]+1.2)+.83867*(c[:,1]-.3);sur=(np.ptp(-.54464*P[F][:,:,0]+.83867*P[F][:,:,1],axis=1)<.002)&(np.abs(yl+9)<.004)&(np.abs(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])).max(1)>20)
    if k=='arq': # la guarda de la pared asomaba por el telon del escenario: se la mete contra la pared
        ax=np.array([.83867,.54464,0]);ay=np.array([-.54464,.83867,0]);pt=P[F]@ax;g=(abs(c[:,2]-1.14)<.07)&(abs(yl+8.95)<.08)&(np.ptp(pt,axis=1)>1)&False;vv=np.unique(F[g]);w=P[vv]@ay-(1.2*.54464+.3*.83867);print('guarda',g.sum(),'');P=P.copy();P[vv]-=np.maximum(w+8.997,0)[:,None]*ay
    print(k,'pared vieja',sur.sum())
    for m,n in enumerate(d['ns']):
        q=(d['ix']==m)&~sur
        if q.any():pieza('salon',k,('LM ' if k=='arq' else '')+str(n),P,N,F[q],None,U,np.stack([u2[:,0],1-u2[:,1]],1))
def glb(ruta,L):
    B=b'';bv=[];ac=[];me=[];no=[];ma=[]
    def ad(a,t,ct,nz=False,tg=34962,mm=False):
        nonlocal B
        while len(B)%4:B+=b'\0'
        bv.append(dict(buffer=0,byteOffset=len(B),byteLength=a.nbytes,target=tg));B+=a.tobytes();x=dict(bufferView=len(bv)-1,componentType=ct,count=len(a) if t!='SCALAR' else a.size,type=t)
        if nz:x['normalized']=True
        if mm:x.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        ac.append(x);return len(ac)-1
    for p in L:
        if p['mat'] not in ma:ma.append(p['mat'])
        at=dict(POSITION=ad(p['P'].astype(np.float32),'VEC3',5126,mm=True),NORMAL=ad(p['N'].astype(np.float32),'VEC3',5126))
        if 'C' in p:at['COLOR_0']=ad(p['C'],'VEC4',5121,True)
        if 'U' in p:at['TEXCOORD_0']=ad(p['U'].astype(np.float32),'VEC2',5126)
        if 'V' in p:
            if 'U' not in p:at['TEXCOORD_0']=ad(np.zeros((len(p['P']),2),np.float32),'VEC2',5126)
            at['TEXCOORD_1']=ad(p['V'].astype(np.float32),'VEC2',5126)
        me.append(dict(primitives=[dict(attributes=at,indices=ad(p['F'].astype(np.uint32).reshape(-1),'SCALAR',5125,tg=34963),material=ma.index(p['mat']))]))
        n=dict(mesh=len(me)-1)
        if p['nombre'].startswith('mueve'):n['name']=p['nombre'][6:]+'~'+p['mat']
        no.append(n)
    j=json.dumps(dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=list(range(len(no))))],nodes=no,meshes=me,materials=[dict(name=m,doubleSided=True) for m in ma],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(B))])).encode()
    j+=b' '*(-len(j)%4);B+=b'\0'*(-len(B)%4);open(ruta,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(B))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(B),0x004E4942)+B)
for z,L in zonas.items():
    glb(T+z+'.glb',L);si={'salon':'0.55','mesa':'0.6','dj':'0.7','pareja':'1'}[z]
    q=subprocess.run(['npx','gltfpack','-i',T+z+'.glb','-o',S+z+'.glb','-cc','-kn','-km','-kv','-vp','16' if z!='salon' else '15','-vtf','-vc','8','-si',si,'-se','0.0006' if z!='pareja' else '0.01','-v'],cwd=T,capture_output=True,text=True);print(z,os.path.getsize(S+z+'.glb')//1024,'KB',[l for l in (q.stdout+q.stderr).split('\n') if 'triangles' in l][-1:])
json.dump(dict(luces=json.load(open(H+'luces.json')),haz=json.load(open(H+'haz.json')),giros=giros),open(S+'datos.json','w'),separators=(',',':'))
def web(a,n,q=88):Image.fromarray(a).save(S+n+'.webp',quality=q,method=6);print(n,os.path.getsize(S+n+'.webp')//1024,'KB')
# mapas de luz
try:
    import oidn
except Exception:oidn=None
for k in('piso','arq'):
    a=np.nan_to_num(np.load(H+'lm_'+k+'.npy').astype(np.float32));a=np.minimum(a,12);v=(a.sum(2)>0)
    b=np.clip(a/RG,0,1)**(1/GA)
    for _ in range(3):b=cv2.bilateralFilter(b,9 if k=='piso' else 7,.10 if k=='piso' else .12,3)
    m=cv2.dilate(b,np.ones((5,5)));b=np.where(v[...,None],b,m);web((b*255).round().astype(np.uint8),'luz-'+k,92)
# reflejos con cuatro niveles de brillo
def direcciones(w,h):
    x=(np.arange(w)+.5)/w*2*np.pi-np.pi;y=np.pi/2-(np.arange(h)+.5)/h*np.pi;X,Y=np.meshgrid(x,y);return np.stack([np.cos(Y)*np.sin(X),np.sin(Y),-np.cos(Y)*np.cos(X)],-1).reshape(-1,3).astype(np.float32),np.cos(Y).reshape(-1).astype(np.float32)
RE=20.
for k in('mesa','pista','dj'):
    a=np.maximum(exr('env_'+k),0).astype(np.float32);a=np.minimum(a,40);L=[]
    for rg,W in((.10,512),(.28,128),(.5,64),(.85,64)):
        if rg==.10:o=cv2.GaussianBlur(cv2.resize(a,(512,256),interpolation=cv2.INTER_AREA),(0,0),1.0)
        else:
            e=cv2.resize(a,(128,64),interpolation=cv2.INTER_AREA).reshape(-1,3);di,wi=direcciones(128,64);do,_=direcciones(W,W//2);n=2/rg**4-2 if rg<.8 else 2;n=max(n*.25,1);o=np.empty((len(do),3),np.float32)
            for i in range(0,len(do),512):
                w=np.maximum(do[i:i+512]@di.T,0)**n*wi;o[i:i+512]=w@e/w.sum(1,keepdims=True)
            o=cv2.resize(o.reshape(W//2,W,3),(512,256),interpolation=cv2.INTER_CUBIC)
        L.append(np.maximum(o,0))
    web(enc(np.concatenate(L),RE),'reflejo-'+k,90)
web(np.asarray(Image.open('/home/claude/esc/dia/ciudad.png').convert('RGB')),'ciudad',86);web(np.asarray(Image.open('/home/claude/esc/dia/afiches.png').convert('RGB').resize((1024,1024),Image.LANCZOS)),'afiches',84)
# madera: una veta que se repite sin costura
rng=np.random.default_rng(5)
def ruido(w,h,fx,fy,oct=5,sem=0):
    o=np.zeros((h,w),np.float32);am=1.;r_=np.random.default_rng(sem);tot=0
    for k in range(oct):
        gx,gy=min(fx*2**k,w//2),min(fy*2**k,h//2);g=r_.random((gy,gx),np.float32);g=np.pad(g,2,mode='wrap');e=cv2.resize(g,((gx+4)*(w//gx),(gy+4)*(h//gy)),interpolation=cv2.INTER_CUBIC);q=e[2*(h//gy):2*(h//gy)+h,2*(w//gx):2*(w//gx)+w];o+=am*q;tot+=am;am*=.55
    return o/tot
w=ruido(1024,1024,32,2,5,1)*.65+ruido(1024,1024,128,4,3,2)*.25+ruido(1024,1024,4,2,3,3)*.35;w=(w-w.min())/(w.max()-w.min());lo,hi=np.percentile(w,(12,88));w=np.clip((w-lo)/(hi-lo),0,1);web((w*255).astype(np.uint8),'veta',80)
# parquet 2.48 x 1.84 m
PW,PH=1536,1152;c1,c2=np.array((.285,.090,.030)),np.array((.160,.046,.016));im=np.zeros((PH,PW,3),np.float32);al=PH//16;an=PW//4;g=ruido(PW,PH,4,48,5,7);g=(g-g.mean())/g.std()
for f in range(16):
    of=int(round(an*((f*.37)%1)))
    for i in range(4):
        t=rng.random();k=(c1*t+c2*(1-t))*rng.uniform(.8,1.2);x0=of+i*an;yy=slice(f*al,(f+1)*al);xs=np.arange(x0,x0+an)%PW;gg=np.roll(g,rng.integers(0,PW),1)[yy][:,xs];im[yy][:,xs]=0;b=k[None,None]*np.clip(1+.26*gg[...,None],.3,1.9)
        b[:2]*=.12;b[:,:2]*=.12;sub=im[yy];sub[:,xs]=b;im[yy]=sub
web((np.clip(im*2,0,1)**(1/2.2)*255).astype(np.uint8),'parquet',84)
# texturas de la pareja
f=open(T+'p1.glb','rb').read();n=struct.unpack('<I',f[12:16])[0];j=json.loads(f[20:20+n]);bb=f[28+n:]
mt=j['materials'][0]
for nm,t,tam in(('color',mt['pbrMetallicRoughness']['baseColorTexture'],2048),('normal',mt['normalTexture'],1024),('brillo',mt['pbrMetallicRoughness']['metallicRoughnessTexture'],512)):
    v=j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']];x=Image.open(io.BytesIO(bb[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB');print(nm,x.size);x=x.resize((min(tam,x.width),)*2,Image.LANCZOS);web(np.asarray(x),'pareja-'+nm,86)
