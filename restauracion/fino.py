import sys,json,os,subprocess,urllib.parse
sys.path.insert(0,'/tmp/mus');os.environ['OMP_NUM_THREADS']='1'
from limpiar import *
from multiprocessing import Pool
def fino(p):
    x=leer(p).mean(1);x=x[SR//2:SR*22];x=x-x.mean()
    F,T,Z=S.stft(x,SR,nperseg=2048,noverlap=1024);P=np.abs(Z)**2
    d=lambda v:10*np.log10(v+1e-13);hf=P[(F>4500)&(F<8500)];e=d(hf.sum(0));mu=d(P[(F>300)&(F<3000)].sum(0));lo=np.percentile(mu,90)
    c=e<np.percentile(e,15);flat=float(np.exp(np.log(hf[:,c].mean(1)+1e-14).mean())/hf[:,c].mean())
    cor=float(np.corrcoef(e,mu)[0,1])
    return dict(piso=float(np.percentile(e,8)-lo),mueve=float(np.percentile(e,85)-np.percentile(e,8)),flat=flat,cor=cor,chas=float(chasq(x[:,None].astype(np.float64),14)[1]),chas20=float(chasq(x[:,None].astype(np.float64),20)[1]))
def uno(z):
    i,l,m=z;p=f'/tmp/mus/p/{i}.mp3'
    try:
        if subprocess.run(['curl','-sSf','--retry','2','--max-time','60','-r','900000-1379999','-o',p,urllib.parse.quote(l[0],safe=':/%')],capture_output=True).returncode:return i,l,m
        m=dict(m,**fino(p))
    except Exception as e:m=dict(m,ef=str(e)[:80])
    if os.path.exists(p):os.remove(p)
    return i,l,m
if __name__=='__main__':
    C=[r for r in json.load(open('R2.json')) if 'error' not in r[2] and (r[2]['soplido']>-46 or r[2]['clicks']>.4 or 'Fierro' in r[1][2])];print(len(C),flush=True)
    with Pool(3) as P:json.dump([r for r in P.imap_unordered(uno,C)],open('R3.json','w'))
    print('FIN',flush=True)
