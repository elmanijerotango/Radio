from limpiar import *
from functools import lru_cache
NF,HO=4096,1024
def _est(P):
    # el ruido se mira en los valles: entre nota y nota, y en los momentos mas callados
    a=N.uniform_filter1d(P,7,axis=1);v=N.percentile_filter(a[:,::4],20,size=(41,1));E=v.sum(0);ok=E>np.percentile(E,50)*1e-4
    r=np.percentile(v[:,ok],10,axis=1);return np.exp(N.gaussian_filter1d(np.log(r+1e-20),12))
@lru_cache
def _sesgo():
    w=np.random.default_rng(1).standard_normal(SR*30);Z=S.stft(w,SR,nperseg=NF,noverlap=NF-HO)[2];P=np.abs(Z)**2;return float(np.median(P.mean(1)[20:-20]/_est(P)[20:-20]))
def soplido2(x,maxdb=12,sobre=1.0,alfa=.96,info=None):
    out=[]
    for c in range(x.shape[1]):
        F,T,Z=S.stft(x[:,c],SR,nperseg=NF,noverlap=NF-HO);P=np.abs(Z)**2;R=(_est(P)*_sesgo()*sobre)[:,None]
        g=10**(-maxdb/20);G=np.empty_like(P);pr=np.ones(len(F));post=P/R
        from scipy.special import exp1
        for i in range(P.shape[1]):
            po=np.minimum(post[:,i],1e4);xi=np.maximum(alfa*pr+(1-alfa)*np.maximum(po-1,0),10**-2.5);v=np.maximum(xi/(1+xi)*po,1e-8)
            H=np.minimum(xi/(1+xi)*np.exp(.5*exp1(v)),1)
            q=1/(1+.5*(1+xi)*np.exp(-np.minimum(v,50)));G[:,i]=H**q*g**(1-q);pr=H**2*po   # ganancia OMLSA con piso
        G=np.maximum(G,g);w=np.clip((F-900)/1600,0,1)[:,None];G=1-w*(1-G)
        if info is not None:info.append((F,R[:,0]))
        y=S.istft(Z*G,SR,nperseg=NF,noverlap=NF-HO)[1];out.append(np.pad(y,(0,max(0,len(x)-len(y))))[:len(x)])
    return np.stack(out,1)
