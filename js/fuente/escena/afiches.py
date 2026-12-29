# Atlas 1536x1536: tres afiches (512x768 arriba), tapa de disco (768x768 abajo izq) y segunda tapa (abajo der)
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageOps,ImageChops
import numpy as np,random,os
D='/home/claude/esc/dia/'
def fu(t,p=None):
    f='/tmp/marc.ttf'
    if not os.path.exists(f):
        from fontTools.ttLib import TTFont;x=TTFont('/home/claude/radio/fuentes/marcellus.woff2');x.flavor=None;x.save(f)
    return ImageFont.truetype(f,t)
def pareja(i,alto,osc,rojo,piel):
    a=Image.open(D+f'sil{i}.png').convert('RGBA');a=a.crop(a.getbbox());a=a.resize((round(a.width*alto/a.height),alto),Image.LANCZOS);x=np.asarray(a).astype(float)/255;r,g,b,al=[x[...,k] for k in range(4)]
    sm=lambda q:np.asarray(Image.fromarray((q*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)))>127
    R=sm((r>.28)&(g<.22)&(r>2.2*g));P=sm((r>.40)&(g>.26)&(r>b*1.15));Lz=sm((r>.17)&~R&~P);RO=sm((r>.18)&(r<.45)&(g<.12)&(r>2.4*g))&~R
    o=np.zeros((*al.shape,4));o[...,:3]=osc;o[Lz,:3]=np.array(osc)*.55+np.array(piel)*.22;o[RO,:3]=np.array(rojo)*.55;o[R,:3]=rojo;o[P,:3]=piel;o[...,3]=al;return Image.fromarray((o*255).clip(0,255).astype(np.uint8))
h=lambda s:tuple(int(s[i:i+2],16)/255 for i in(0,2,4));hh=lambda s:'#'+s
def centro(d,y,t,f,c,W,esp=0):
    w=sum(d.textlength(q,font=f)+esp for q in t)-esp;x=(W-w)/2
    for q in t:d.text((x,y),q,font=f,fill=c);x+=d.textlength(q,font=f)+esp
def rayos(W,H,cx,cy,c1,c2,n=28):
    import math;S=2;i=Image.new('RGB',(W*S,H*S),c1);d=ImageDraw.Draw(i)
    for k in range(n):
        a=2*math.pi*k/n;b=a+math.pi/n;d.polygon([(cx*S,cy*S),((cx+2000*math.cos(a))*S,(cy+2000*math.sin(a))*S),((cx+2000*math.cos(b))*S,(cy+2000*math.sin(b))*S)],fill=c2)
    return i.resize((W,H),Image.LANCZOS)
def filete(d,W,H,c,m=16):
    d.rectangle((m,m,W-m,H-m),outline=c,width=4);d.rectangle((m+9,m+9,W-m-9,H-m-9),outline=c,width=1)
    for x,y in((m+4,m+4),(W-m-4,m+4),(m+4,H-m-4),(W-m-4,H-m-4)):d.ellipse((x-11,y-11,x+11,y+11),fill=c)
def viejo(i,s):
    a=np.asarray(i).astype(float);r=np.random.default_rng(s);n=np.asarray(Image.fromarray((r.random((i.height//6,i.width//6))*255).astype(np.uint8)).resize(i.size,Image.BICUBIC)).astype(float)/255;a*=(.93+.12*n[...,None])*(1+.03*r.standard_normal(a.shape[:2])[...,None]);return Image.fromarray(a.clip(0,255).astype(np.uint8))
A=Image.new('RGB',(1536,1536))
# 1: crema
W,H=512,768;i=rayos(W,H,256,470,'#ecd2a0','#f4e2bd');d=ImageDraw.Draw(i);d.ellipse((76,200,436,560),fill='#d98a2e');p=pareja(2,470,h('241310'),h('b3201c'),h('f0c79a'));i.paste(p,((W-p.width)//2,190),p);centro(d,60,'TANGO',fu(100),'#8c1a17',W,6);d.rectangle((40,668,W-40,672),fill='#8c1a17');centro(d,684,'ESTUDIO TANGO',fu(33),'#3a1a10',W,4);filete(d,W,H,'#8c1a17');A.paste(viejo(i,1),(0,0))
# 2: bordo de noche
i=Image.new('RGB',(W,H),'#5d1210');d=ImageDraw.Draw(i);d.polygon([(120,0),(230,0),(470,640),(40,640)],fill='#87241c');d.ellipse((30,590,482,690),fill='#e3a64a');p=pareja(1,500,h('1a0c0a'),h('d5342a'),h('f3cd9f'));i.paste(p,((W-p.width)//2,160),p);centro(d,46,'MILONGA',fu(82),'#f3d39a',W,5);centro(d,700,'EL MANIJERO',fu(30),'#f3d39a',W,5);filete(d,W,H,'#e3a64a');A.paste(viejo(i,2),(512,0))
# 3: verde
i=rayos(W,H,256,768,'#17493c','#1f5a4a',36);d=ImageDraw.Draw(i);d.ellipse((106,150,406,450),fill='#efd9a8');p=pareja(5,480,h('14100e'),h('c42d22'),h('eec293'));i.paste(p,((W-p.width)//2,180),p);centro(d,56,'BUENOS AIRES',fu(56),'#efd9a8',W,3);centro(d,690,'GRAN BAILE',fu(44),'#e3a64a',W,5);filete(d,W,H,'#e3a64a');A.paste(viejo(i,3),(1024,0))
# tapa de disco
W=H=768;i=rayos(W,H,384,900,'#e9c88f','#f1d9ab',40);d=ImageDraw.Draw(i);d.ellipse((184,170,584,570),fill='#c94a2a');p=pareja(2,530,h('231210'),h('9c1614'),h('f3cd9f'));i.paste(p,((W-p.width)//2,190),p);centro(d,46,'ESTUDIO TANGO',fu(72),'#6d1412',W,3);centro(d,130,'PARA BAILAR',fu(30),'#6d1412',W,8);filete(d,W,H,'#6d1412',14);A.paste(viejo(i,4),(0,768))
i=Image.new('RGB',(W,H),'#3c0d0c');d=ImageDraw.Draw(i);l=Image.open('/home/claude/radio/img/manijero.png').convert('RGBA');l=l.crop(l.getbbox());l=l.resize((430,round(l.height*430/l.width)),Image.LANCZOS);i.paste(l,((W-430)//2,170),l);centro(d,560,'EL MANIJERO',fu(66),'#e9b56a',W,4);filete(d,W,H,'#c9924a',14);A.paste(viejo(i,5),(768,768))
A.save(D+'afiches.png');A.resize((768,768)).save('/tmp/a.png')
