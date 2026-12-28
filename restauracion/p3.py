from prueba import *
from soplo2 import soplido2
from p2f import r2,m
import p2f
print('SOPLIDO: graves, medios, agudos (dB de parecido al original)')
for db in(-25,-18):
    A=[];B_=[]
    for n,x,ref,_ in casos:
        y,_m=ensuciar(ref,r2(len(ref)),db,0);A.append(m(ref,y));B_.append(m(ref,soplido2(y[:,None],14,.7)[:,0]))
    print(db,'sucio',np.mean(A,0).round(1),'limpio',np.mean(B_,0).round(1))
print('limpio sin tocar',[round(snr(x,soplido2(x[:,None],14,.7)[:,0]),1) for _,x,_,_ in casos])
print('CHASQUIDOS: en los pedacitos con chasquido')
for u in (5,7,10,14,20,30):
    o=[];mal=[]
    for n,x,ref,_ in casos:
        y,mm=ensuciar(ref,r2(len(ref)),-25,2);c,k=chasq(y[:,None],u);c=c[:,0];base=y.copy();
        o.append((10*np.log10((ref[mm]**2).sum()/((ref-y)[mm]**2).sum()),10*np.log10((ref[mm]**2).sum()/((ref-c)[mm]**2).sum())));mal.append((round(snr(x,chasq(x[:,None],u)[0][:,0]),1)))
    print(u,'sucio/limpio',np.mean(o,0).round(1),'dano en limpio',mal)
