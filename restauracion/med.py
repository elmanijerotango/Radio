import subprocess,sys,glob,os,re,numpy as np
from scipy import signal as S
def leer(f):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar','44100','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2);return a
def med(f):
    a=leer(f);x=a.mean(1);d=(a[:,0]-a[:,1])
    e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1]);LRA=float(re.findall(r'LRA:\s+([\d.]+)',e)[-1]);pk=float(re.findall(r'Peak:\s+(-?[\d.]+|-inf)',e)[-1])
    F,T,Z=S.stft(x,44100,nperseg=2048,noverlap=1024);P=np.abs(Z)**2
    act=P.sum(0);act_ok=act>act.max()*1e-9;P=P[:,act_ok]
    db=lambda v:10*np.log10(v+1e-14)
    def b(lo,hi,q):s=P[(F>=lo)&(F<hi)].sum(0);return db(np.percentile(s,q))
    med_=db(P.mean(1));top=med_[(F>300)&(F<2000)].mean()
    bw=F[np.where(med_>top-45)[0].max()]
    snr=b(300,3000,90)-b(300,3000,3);sop=b(4000,9000,5)-b(300,3000,90);gr=b(20,60,50)-b(300,3000,90)
    h=S.sosfilt(S.butter(4,5000,'high',fs=44100,output='sos'),x);m=S.medfilt(np.abs(h)[:44100*60:1],1);env=np.sqrt(np.convolve(h**2,np.ones(441)/441,'same'))+1e-6
    pk_i=S.find_peaks(np.abs(h)/env,height=7,distance=200)[0];clk=len(pk_i)/(len(x)/44100)
    return dict(I=I,LRA=LRA,pk=pk,bw=int(bw),snr=round(snr,1),soplido=round(sop,1),retumbe=round(gr,1),clicks=round(clk,2),mono=round(float(np.sqrt((d**2).mean())/np.sqrt((x**2).mean()+1e-12)),3),dur=round(len(x)/44100))
if __name__=='__main__':
    for f in sys.argv[1:]:print(os.path.basename(f)[:44].ljust(45),med(f))
