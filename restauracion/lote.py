import sys,json,os,subprocess,urllib.parse,time,glob
for k in('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS'):os.environ[k]='1'
sys.path.insert(0,'/tmp/mus')
import io,contextlib
from limpiar import *
from soplo2 import soplido2
from multiprocessing import Pool
S0='/home/claude/limpios/'
m0=None
def ref_():
    r=[curva(leer(f))[1] for f in glob.glob('/tmp/mus/o/*.mp3')];c=curva(leer(glob.glob('/tmp/mus/o/*.mp3')[0]))[0];m=(c>200)&(c<3000);return N.gaussian_filter1d(np.median([q-q[m].mean() for q in r],0),1)
def uno(f):
    nom=f['url'].split('/')[-1].replace('.mp3','');sal=S0+nom+'.mp3'
    if os.path.exists(sal):return nom,'ya'
    p='/tmp/mus/p/'+nom+'.mp3'
    try:
        t=time.time();subprocess.run(['curl','-sSf','--retry','3','--max-time','90','-o',p,urllib.parse.quote(f['url'],safe=':/%')],check=True,capture_output=True)
        x=leer(p).astype(np.float64);n0=len(x);b=S.butter(4,[200,4000],'band',fs=SR,output='sos');s0,s1=S.sosfilt(b,x[:,0]),S.sosfilt(b,x[:,1]);co=np.corrcoef(s0,s1)[0,1]
        if co>.97:x=x.mean(1)[:,None]
        x=S.sosfiltfilt(S.butter(3,38,'high',fs=SR,output='sos'),x,axis=0)
        y,k=chasq(x,7 if f['c'] else 14);y=soplido2(y,16 if f['s'] else 12,.85 if f['s'] else .7)
        if y.shape[1]==1:y=np.repeat(y,2,1)
        with contextlib.redirect_stdout(io.StringIO()):y=ecualizar(y,REF,3.5)
        y=y*10**((-19.8-lufs(y))/20);pk=np.abs(y).max()
        if pk>.89:y=ff(y,'alimiter=limit=0.89:attack=4:release=120:level=false')
        tmp=sal+'.tmp.mp3';subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','2','-i','-','-b:a','160k','-metadata','title='+f['t'],'-metadata','artist='+f['o'],tmp],input=np.clip(y,-1,1).astype(np.float32).tobytes(),check=True)
        os.rename(tmp,sal);os.remove(p);return nom,dict(seg=round(time.time()-t),co=round(float(co),3),clk=round(k,1),dur=round(n0/SR,1),nan=bool(np.isnan(y).any()),pk=round(float(pk),2))
    except Exception as e:return nom,'ERROR '+str(e)[:100]
REF=ref_()
if __name__=='__main__':
    F=sorted(json.load(open('fuleros.json')),key=lambda f:not f['g']);R={}
    with Pool(2) as P:
        for i,(n,r) in enumerate(P.imap_unordered(uno,F)):R[n]=r;print(i+1,n,r,flush=True);json.dump(R,open('lote.json','w'))
    print('FIN',flush=True)
