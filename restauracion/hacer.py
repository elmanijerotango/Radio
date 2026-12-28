import sys,time;sys.path.insert(0,'/tmp/mus')
from limpiar import *
from med import med
from soplo2 import soplido2
import glob
refs=[curva(leer(f))[1] for f in glob.glob('/tmp/mus/o/*.mp3')];c=curva(leer(glob.glob('/tmp/mus/o/*.mp3')[0]))[0];m=(c>200)&(c<3000);ref=np.median([r-r[m].mean() for r in refs],0);ref=N.gaussian_filter1d(ref,1)
T={'Juan_DArienzo_Con_Alma_De_Tango':(7,12,1.6),'Osvaldo_Pugliese_bien_compadre':(8,16,1.9),'Osvaldo_Pugliese_si_nace_chancleta':(14,12,1.6)}
for n,(u,db,so) in T.items():
    if len(sys.argv)>1 and sys.argv[1] not in n:continue
    t=time.time();x=leer(f'o/{n}.mp3').copy();print(n)
    mid=x.mean(1);sd=(x[:,0]-x[:,1])/2;b=S.butter(4,[200,4000],'band',fs=SR,output='sos');co=np.corrcoef(S.sosfilt(b,x[:,0]),S.sosfilt(b,x[:,1]))[0,1];print('   parecido izq/der',round(co,3))
    if co>.97:x=np.stack([mid],1)      # grabacion mono: lo distinto entre lados es solo ruido
    x=S.sosfiltfilt(S.butter(3,38,'high',fs=SR,output='sos'),x,axis=0)
    y,k=chasq(x,u);print('   chasquidos/seg sacados',round(k,2))
    y=soplido2(y,db,.7 if so<1.9 else .85)
    if y.shape[1]==1:y=np.repeat(y,2,1)
    y=ecualizar(y,ref);y=parejo(y)
    guardar(y,f's/{n}_mejorado.mp3');guardar(parejo(leer(f'o/{n}.mp3')),f's/{n}_antes.mp3')
    print('   antes ',med(f's/{n}_antes.mp3'));print('   despues',med(f's/{n}_mejorado.mp3'));print('   seg',round(time.time()-t))
