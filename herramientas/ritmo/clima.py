# Clima de cada tema: huella del modelo CLAP (licencia libre) en 10 momentos del tema + tono, contrastes, ligado y estabilidad del pulso
import json,subprocess,sys,tempfile,os,re,urllib.request,concurrent.futures as cf
import numpy as np,torch
from transformers import ClapModel,ClapProcessor
p,tot=int(sys.argv[1]),int(sys.argv[2]);L=json.load(open('herramientas/ritmo/lista.json'))[p::tot]
N='laion/clap-htsat-unfused';M=ClapModel.from_pretrained(N).eval();Pr=ClapProcessor.from_pretrained(N);W=10
from faster_whisper import WhisperModel
Wh=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4)
def voz(d): # escucha tres tramos de 30 s: cuántas palabras entiende y con qué seguridad
    x=d[:len(d)//3*3].reshape(-1,3).mean(1).astype(np.float32);o=[]
    for c in(.42,.6,.8):
        a=int(max(0,len(x)*c-240000));g,_=Wh.transcribe(x[a:a+480000],language='es',beam_size=1,condition_on_previous_text=False,temperature=0);g=list(g)
        o.append([' '.join(s.text.strip() for s in g),round(float(np.mean([s.avg_logprob for s in g])),2) if g else -9,round(float(np.mean([s.no_speech_prob for s in g])),2) if g else 1])
    return o
VZ={}
def t2(x):return x if torch.is_tensor(x) else x.pooler_output
def baja(x):
    k,u=x
    for v in range(4):
        f=tempfile.mktemp('.mp3')
        try:
            open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 EstudioTango'}),timeout=90).read())
            d=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32)
            if len(d)>48000*40:return k,d
        except Exception as e:print(k,str(e)[:80],flush=True)
        finally:
            if os.path.exists(f):os.remove(f)
    return k,None
def dsp(d):
    x=d[:len(d)//4*4].reshape(-1,4).mean(1);sr=12000;n=4096;h=1200
    fr=np.lib.stride_tricks.sliding_window_view(x,n)[::h];S=np.abs(np.fft.rfft(fr*np.hanning(n),axis=1));q=np.fft.rfftfreq(n,1/sr)
    b=(q>110)&(q<2000);pc=np.round(12*np.log2(q[b]/440)+69).astype(int)%12;C=np.zeros(12)
    SS=S[:,b]/(S[:,b].sum(1,keepdims=True)+1e-6)
    for i in range(12):C[i]=SS[:,pc==i].sum()
    Ma=np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]);Mi=np.array([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
    r=[max(np.corrcoef(C,np.roll(m,i))[0,1] for i in range(12)) for m in(Ma,Mi)]
    e=np.sqrt((x[:len(x)//600*600].reshape(-1,600)**2).mean(1))+1e-5;db=20*np.log10(e);g=np.convolve(db,np.ones(60)/60,'valid') # 3 s
    on=np.maximum(0,np.diff(db));cen=(S*q).sum(1)/(S.sum(1)+1e-6)
    return [float(z) for z in(r[0]-r[1],np.percentile(g,95)-np.percentile(g,10),np.std(db-np.convolve(db,np.ones(20)/20,'same')),on.mean(),(on>3).mean()*20,np.median(cen),np.std(cen)/np.mean(cen),20*np.log10(np.sqrt((x**2).mean())+1e-6))]
ks=[];E=[];D=[]
with cf.ThreadPoolExecutor(4) as ex,torch.no_grad():
    for a in range(0,len(L),8):
        for k,d in ex.map(baja,L[a:a+8]):
            if d is None:print('FALLA',k);continue
            sr=480000;ps=np.linspace(len(d)*.06,len(d)*.92-sr,W).astype(int)
            i=Pr.feature_extractor([d[max(0,s):max(0,s)+sr] for s in ps],sampling_rate=48000,return_tensors='pt')
            v=t2(M.get_audio_features(**i));v=torch.nn.functional.normalize(v,dim=-1).numpy()
            ks.append(k);E.append((v*400).clip(-127,127).astype(np.int8));D.append(dsp(d));VZ[k]=voz(d)
        print(a,len(ks),flush=True)
    os.makedirs('herramientas/ritmo/clima',exist_ok=True);np.savez_compressed(f'herramientas/ritmo/clima/c{p}.npz',k=ks,e=np.array(E),d=np.array(D))
    json.dump(VZ,open(f'herramientas/ritmo/clima/v{p}.json','w'),ensure_ascii=False)
    if p==0:
        T=json.load(open('herramientas/ritmo/frases.json'));i=Pr(text=T,return_tensors='pt',padding=True)
        v=t2(M.get_text_features(input_ids=i['input_ids'],attention_mask=i['attention_mask']));np.save('herramientas/ritmo/clima/t.npy',torch.nn.functional.normalize(v,dim=-1).numpy())
