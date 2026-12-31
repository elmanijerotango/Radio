# Pinta la ciudad de dia que se ve por las ventanas (3072x768, se repite a lo ancho): cielo, nubes, rio de edificios en capas
import numpy as np,cv2,random
from PIL import Image,ImageDraw,ImageFilter
W,H=3072,768;S=2;rng=np.random.default_rng(4);random.seed(9)
y=np.linspace(0,1,H)[:,None];a,b,c=[np.array(q,float) for q in((9,15,40),(24,34,74),(104,76,92))]
t=np.clip(y/.80,0,1);g=np.where(t<.6,a+(b-a)*(t/.6),b+(c-b)*((t-.6)/.4));cie=np.repeat(g[:,None,:],W,1)
def ruido(fx,fy,o,s):
    r=np.random.default_rng(s);z=np.zeros((H,W),np.float32);am=1;T=0
    for k in range(o):
        q=r.random((fy*2**k,fx*2**k),np.float32);q=np.pad(q,((2,2),(2,2)),mode='wrap');e=cv2.resize(q,None,fx=W/(fx*2**k),fy=H/(fy*2**k),interpolation=cv2.INTER_CUBIC);oy,ox=int(2*H/(fy*2**k)),int(2*W/(fx*2**k));z+=am*e[oy:oy+H,ox:ox+W];T+=am;am*=.55
    return z/T
n=ruido(8,5,6,3);n=np.clip((n-.50)/.20,0,1)**1.2;n*=np.clip(1-np.abs(y[:,0]-.42)/.36,0,1)[:,None];som=np.roll(n,10,0);n=n*.30
nub=np.stack([96-som*20,82-som*20,112-som*16],-1);cie=cie*(1-n[...,None]*.85)+nub*n[...,None]*.85
im=Image.fromarray(cie.clip(0,255).astype(np.uint8)).resize((W*S,H*S),Image.LANCZOS)
niebla=np.array((52,44,72.));NOC=np.array((.17,.18,.30))
def capa(base,alto,an,mezcla,paleta,det,sem):
    global im
    R=random.Random(sem);d=ImageDraw.Draw(im);x=0
    while x<W-6:
        w=R.randint(*an);w=min(w,W-x);h=int(alto*R.uniform(.42,1)**1.1)
        if x+w>OB-LIB.get(sem,0) and x<OB+LIB.get(sem,0):h=min(h,int(alto*LB.get(sem,.3)*R.uniform(.8,1.1)))
        p=np.array(R.choice(paleta),float);f=lambda k:tuple(int(v) for v in (np.clip(p*k*NOC,0,255)*(1-mezcla)+niebla*mezcla))
        y0=H*base-h;la=int(w*R.uniform(.22,.4));luz,som=f(1.0),f(.66)
        B=(x*S,y0*S,(x+w)*S,H*S);d.rectangle(B,fill=luz);d.rectangle(((x+w-la)*S,y0*S,(x+w)*S,H*S),fill=som)
        tipo=R.random()
        if tipo<.30:   # retiro y tanque
            q=w*.24;d.rectangle(((x+q)*S,(y0-h*.07)*S,(x+w-q)*S,y0*S),fill=f(.94));d.rectangle(((x+w*.55)*S,(y0-h*.07)*S,(x+w-q)*S,y0*S),fill=f(.62))
            d.rectangle(((x+w*.4)*S,(y0-h*.12)*S,(x+w*.54)*S,(y0-h*.07)*S),fill=f(.75))
        elif tipo<.42:  # cupula porteña
            cx=x+w*.36;r=w*.2;d.rectangle(((cx-r)*S,(y0-r*.5)*S,(cx+r)*S,y0*S),fill=f(.95));d.ellipse(((cx-r)*S,(y0-r*1.7)*S,(cx+r)*S,(y0+r*.7)*S),fill=tuple(int(v) for v in np.array((112,132,124))*NOC*(1-mezcla)+niebla*mezcla));d.rectangle(((cx-r)*S,(y0-r*.45)*S,(cx+r)*S,(y0+2)*S),fill=f(.95));d.line((cx*S,(y0-r*2.6)*S,cx*S,(y0-r*1.6)*S),fill=f(.5),width=2*S)
        elif tipo<.55:d.line(((x+w*.3)*S,(y0-h*.2)*S,(x+w*.3)*S,y0*S),fill=f(.5),width=S)
        d.rectangle((x*S,y0*S,(x+w)*S,(y0+3)*S),fill=f(1.08))
        if det:
            vx,vy=R.choice(((9,13),(8,12),(11,14)));vw=R.uniform(.42,.6);cint=R.random()<.3
            for j in range(int((h-10)//vy)):
                yy=y0+9+j*vy
                if cint:d.rectangle(((x+3)*S,yy*S,(x+w-la-3)*S,(yy+vy*.45)*S),fill=f(.5) if R.random()>.35 else tuple(int(v) for v in np.array((255,204,124))*R.uniform(.45,.85)*(1-mezcla*.5)));d.rectangle(((x+w-la+3)*S,yy*S,(x+w-3)*S,(yy+vy*.45)*S),fill=f(.44));continue
                for i in range(int((w-6)//vx)):
                    xx=x+5+i*vx;lado=xx>x+w-la-2
                    if xx+vx*vw>x+w-2:continue
                    k=R.uniform(.40,.62)*(.72 if lado else 1);cc=f(k*.8) if R.random()>.42 else tuple(int(v) for v in np.array(R.choice(((255,206,120),(255,190,96),(255,224,160),(246,232,204),(255,176,84))))*R.uniform(.55,1)*(.8 if lado else 1)*(1-mezcla*.55)+niebla*mezcla*.4);d.rectangle((xx*S,yy*S,(xx+vx*vw)*S,(yy+vy*.55)*S),fill=cc)
        x+=w+(R.randint(-4,10) if det else 0)
OB=2362;LIB={1:120,2:115,5:88,6:70};LB={1:.35,2:.34,5:.30,6:.42}
PAL=[(214,190,160),(226,208,182),(196,170,146),(178,176,178),(206,196,186),(188,150,126),(232,220,200)]
capa(.80,250,(40,90),.60,PAL,False,1);capa(.84,235,(48,104),.36,PAL,True,2)
# el Obelisco: 67 m, cuatro caras, punta en piramide y ventanita arriba
def obelisco(cx,base,h,w):
    global im
    A=Image.new('RGBA',im.size,(0,0,0,0));d=ImageDraw.Draw(A);S_=S;b=base;t=b-h;wt=w*.60;pp=h*.075;q=.30
    X=lambda f,z:(cx+(f*(w+(wt-w)*z)))*S_
    luz_,som_=(255,240,212),(176,150,132)
    d.polygon([(X(-1,0),b*S_),(X(-1,1),(t+pp)*S_),(X(q,1),(t+pp)*S_),(X(q,0),b*S_)],fill=luz_)
    d.polygon([(X(q,0),b*S_),(X(q,1),(t+pp)*S_),(X(1,1),(t+pp)*S_),(X(1,0),b*S_)],fill=som_)
    d.polygon([(X(-1,1),(t+pp)*S_),(cx*S_,t*S_),(X(q,1),(t+pp)*S_)],fill=(255,242,208));d.polygon([(X(q,1),(t+pp)*S_),(cx*S_,t*S_),(X(1,1),(t+pp)*S_)],fill=(150,120,100))
    for k in range(1,26):  # juntas de la piedra
        z=k/26;y=b+(t+pp-b)*z;d.line((X(-1,z),y*S_,X(q,z),y*S_),fill=(232,204,160),width=1);d.line((X(q,z),y*S_,X(1,z),y*S_),fill=(148,120,102),width=1)
    y=t+pp*1.55;m=(X(-1,.97)+X(q,.97))/2/S_;d.rectangle(((m-w*.12)*S_,y*S_,(m+w*.12)*S_,(y+w*.42)*S_),fill=(92,84,82));m=(X(q,.97)+X(1,.97))/2/S_;d.rectangle(((m-w*.06)*S_,y*S_,(m+w*.06)*S_,(y+w*.42)*S_),fill=(74,68,68))
    im.paste(A,(0,0),A)
capa(.93,215,(56,128),.16,PAL,True,5);capa(1.02,170,(70,150),.06,PAL,True,6)
obelisco(OB,H*1.0,338,31)
# copas de arboles abajo
A=Image.new('RGBA',im.size,(0,0,0,0));d=ImageDraw.Draw(A);R=random.Random(3)
for k in range(2600):
    x=R.uniform(0,W);y=H*(.955+.05*R.random());r=R.uniform(4,15);c=R.choice(((12,18,16),(17,25,20),(24,32,24),(9,13,13)));d.ellipse(((x-r)*S,(y-r*.8)*S,(x+r)*S,(y+r*.8)*S),fill=(*c,255))
im.paste(A,(0,0),A);im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6))

# resplandor del Obelisco iluminado y estrellas
a_=np.array(im).astype(np.float32);h0=np.zeros((H,W),np.float32);h0[H-338:H,OB-16:OB+16]=1
g=cv2.GaussianBlur(h0,(0,0),26)*.55+cv2.GaussianBlur(h0,(0,0),70)*.9;a_+=g[...,None]*np.array((255,190,110))*.55
a_+=cv2.GaussianBlur(np.maximum(a_-130,0),(0,0),4)*.55
e=np.random.default_rng(7)
for k in range(260):
    xx,yy=e.integers(4,W-4),int(e.random()**1.3*H*.42);b=e.uniform(60,190)
    if a_[yy,xx].sum()<150:a_[yy,xx]+=b;a_[yy,xx+1]+=b*.4
im=Image.fromarray(a_.clip(0,255).astype(np.uint8))
import os;os.makedirs('/home/claude/esc/estreno',exist_ok=True);im.save('/home/claude/esc/estreno/ciudad.png');im.crop((1650,150,2938,768)).save('/tmp/ciu.png')
