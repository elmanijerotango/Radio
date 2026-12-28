import sys,glob,itertools;sys.path.insert(0,'/tmp/mus')
from limpiar import *
rng=np.random.default_rng(5)
def snr(ref,y):
    y=y[:len(ref)];g=(ref*y).sum()/(y*y).sum();return 10*np.log10((ref**2).sum()/((ref-g*y)**2).sum())
def lsd(ref,y):
    f=lambda v:20*np.log10(np.abs(S.stft(v,SR,nperseg=2048)[2][5:330])+1e-5);return float(np.sqrt(((f(ref)-f(y))**2).mean(0)).mean())
# soplido real: el piso de ruido de "Bien compadre"
q=leer('/tmp/mus/o/Osvaldo_Pugliese_bien_compadre.mp3').mean(1);F,_,Z=S.stft(q,SR,nperseg=4096);P=np.abs(Z)**2;piso=np.percentile(P,6,axis=1);piso=N.gaussian_filter1d(piso,20)
def ruido(n):
    w=rng.standard_normal(n);h=S.firwin2(2049,np.linspace(0,SR/2,len(piso)),np.sqrt(piso/piso.max()),fs=SR);return S.fftconvolve(w,h,'same')
casos=[]
for f in sorted(glob.glob('/tmp/mus/f/*.mp3')):
    x=leer(f).mean(1)[SR*25:SR*65].astype(np.float64);x*=.1/np.sqrt((x**2).mean());ref=S.sosfiltfilt(S.butter(4,[70,7500],'band',fs=SR,output='sos'),x);r=ruido(len(ref));casos.append((f.split('_')[-1][:-4]+' '+f.split('/')[-1][:4],x,ref,r))
def ensuciar(ref,r,db,cps):
    y=ref+r/np.sqrt((r**2).mean())*np.sqrt((ref**2).mean())*10**(db/20)
    m=np.zeros(len(ref),bool)
    for p in rng.integers(2000,len(ref)-2000,int(cps*len(ref)/SR)):
        L=rng.integers(6,28);c=rng.choice([-1,1])*rng.uniform(.08,.35)*np.hanning(L)*np.cos(np.arange(L)*rng.uniform(.3,1.6));y[p:p+L]+=c;m[p-10:p+L+10]=True
    return y,m
