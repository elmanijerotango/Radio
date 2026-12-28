import sys,os,subprocess,re,numpy as np
from scipy import signal as S, ndimage as N
sys.path.insert(0,'/tmp/mus')
from med import leer
SR=44100
def ff(x,af,f=None):
    r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','44100','-ac','2','-i','-','-af',af,'-f','f32le','-ar','44100','-ac','2','-'],input=x.astype(np.float32).tobytes(),capture_output=True);assert r.returncode==0,r.stderr
    return np.frombuffer(r.stdout,np.float32).reshape(-1,2)
def chasq(x,umb):
    # busca picos cortitos que no pertenecen a la musica (error de prediccion) y los rellena
    y=x.copy();n=0
    for c in range(y.shape[1]):
        s=y[:,c];tot=len(s);L=4096;P=30
        for a in range(0,tot-L,L):
            i0=max(0,a-256);w=s[i0:a+L+256].astype(np.float64)
            r=np.correlate(w,w,'full')[len(w)-1:len(w)+P];
            if r[0]<1e-6:continue
            from scipy.linalg import solve_toeplitz
            r[0]*=1+1e-6;h=solve_toeplitz(r[:P],r[1:P+1]);e=S.lfilter(np.r_[1,-h],[1],w);sg=np.median(np.abs(e))/.6745+1e-9
            m=np.abs(e)>umb*sg
            m[:P]=False
            if not m.any():continue
            m=N.binary_closing(m,iterations=6);m=N.binary_dilation(m,iterations=3);lb,k=N.label(m)
            sal=[]
            for sl in N.find_objects(lb):
                if sl[0].stop-sl[0].start<=60:sal+=list(range(sl[0].start,sl[0].stop));n+=1
            sal=np.array([q for q in sal if P<=q<len(w)-P])
            if len(sal)==0 or len(sal)>700:continue
            # interpolacion AR por minimos cuadrados
            A=np.r_[-h[::-1],1.0];rows=np.unique(np.concatenate([np.arange(q,q+P+1) for q in sal]));rows=rows[(rows>=P)&(rows<len(w))]
            pos={q:j for j,q in enumerate(sal)};M=np.zeros((len(rows),len(sal)));b=np.zeros(len(rows));v=w.copy();v[sal]=0
            for ri,t in enumerate(rows):
                b[ri]=-A@v[t-P:t+1]
                for kk in range(P+1):
                    j=pos.get(t-P+kk)
                    if j is not None:M[ri,j]=A[kk]
            v[sal]=np.linalg.lstsq(M,b,rcond=None)[0];s[i0:a+L+256]=v
    return y,n/y.shape[1]/(len(x)/SR)
def soplido(x,maxdb,sobre):
    out=[]
    for c in range(x.shape[1]):
        F,T,Z=S.stft(x[:,c],SR,nperseg=4096,noverlap=3072);P=np.abs(Z)**2
        E=P.sum(0);ok=E>np.percentile(E,50)*1e-5
        Ps=N.uniform_filter1d(P,9,axis=1);ruido=np.percentile(Ps[:,ok],4,axis=1)*1.25;ruido=N.uniform_filter1d(ruido,15)
        g0=np.ones_like(P[:,0]);G=np.empty_like(P);piso=10**(-maxdb/20);pr=np.zeros(len(F))
        pb=N.uniform_filter1d(P,3,axis=0)
        for i in range(P.shape[1]):
            post=pb[:,i]/(ruido*sobre+1e-15);xi=.94*pr+.06*np.maximum(post-1,0);g=np.maximum(xi/(1+xi),piso);G[:,i]=g;pr=g**2*post
        G=N.uniform_filter1d(G,5,axis=0);
        # debajo de 200 Hz casi no se toca, para no sacarle cuerpo al contrabajo
        w=np.clip((F-120)/300,0,1)[:,None];G=1-w*(1-G)
        _,y=S.istft(Z*G,SR,nperseg=4096,noverlap=3072);out.append(np.pad(y,(0,max(0,len(x)-len(y))))[:len(x)])
    return np.stack(out,1)
def lufs(x):
    e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar','44100','-ac','2','-i','-','-af','ebur128=peak=true','-f','null','-'],input=x.astype(np.float32).tobytes(),capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
def parejo(x,obj=-16):
    y=x*10**((obj-lufs(x))/20);y=ff(y,'alimiter=limit=0.84:attack=4:release=120:level=false');return y*10**((obj-lufs(y))/20)
def guardar(x,p): 
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','2','-i','-','-b:a','256k',p],input=np.clip(x,-1,1).astype(np.float32).tobytes(),check=True)
def curva(x):
    F,P=S.welch(x.mean(1),SR,nperseg=8192);c=[40*2**(k/3) for k in range(26)];return np.array(c),np.array([10*np.log10(P[(F>=f/1.12)&(F<f*1.12)].mean()+1e-14) for f in c])
def ecualizar(x,ref,tope=4.5):
    c,a=curva(x);m=(c>200)&(c<3000);d=(ref-ref[m].mean())-(a-a[m].mean());d=N.gaussian_filter1d(d,1.5)*.6;d=np.clip(d,-tope,tope);d[c<55]=np.minimum(d[c<55],0);d[c>7500]=np.clip(d[c>7500],-3,1.5)
    h=S.firwin2(4097,np.r_[0,c,SR/2],10**(np.r_[d[0],d,d[-1]]/20),fs=SR);print('   tono',dict(zip(c.astype(int)[::3],d.round(1)[::3])))
    return np.stack([S.fftconvolve(x[:,k],h,'same') for k in (0,1)],1)
