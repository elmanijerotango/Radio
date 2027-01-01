# Arma practica/temas.json (elegidos por orquesta) y todos.json (buscador) con la música nueva de Cloudflare
import json,glob,re,os
from collections import Counter
T0=json.load(open('herramientas/lote.json'));L=[x for x in T0 if x[4]!='Cortina'];U=json.load(open('/home/claude/pen/lufs.json'))
CL={"Juan D'Arienzo":'m','Rodolfo Biagi':'m','Ricardo Tanturi':'m','Enrique Rodríguez':'m','Donato Racciatti':'m','Carlos Di Sarli':'t','Miguel Caló':'t','Alfredo de Angelis':'t','Lucio Demare':'t','Anibal Troilo':'v','Ricardo Malerba':'v','Domingo Federico':'v','Florindo Sassone':'v','Osvaldo Pugliese':'p','Alfredo Gobbi':'p','Sexteto Milonguero':'v','Romántica Milonguera':'t','Sans Souci':'t','Sexteto Cristal':'v','Los Mancifesta':'m','Cortando Clavos':'m','Tango Bardo':'m','Misteriosa Buenos Aires':'v','Gente de Tango':'t','Color Tango':'p','El Arranque':'v','Los Reyes del Tango':'m','Sexteto Mayor':'v','Las del Abasto':'p','Pedro Laurenz':'v','Osvaldo Fresedo':'t',"D'Agostino - Vargas":'t','Ricardo Tanturi y Alberto Castillo':'m','Francisco Canaro':'m'}
B='https://musica.elmanijerotango.workers.dev/'
ya=set();orq=[];T=[];E=[];eo=[]
for x in L:
    I=U.get(x[1],-17)
    g=round(max(.4,min(1,10**((-18-I)/20))),2);o=x[3]
    if o not in orq:orq.append(o)
    e={'Vals':'w','Milonga':'x'}.get(x[4])
    T.append([x[1],x[2],orq.index(o),e or 'v',round(x[6]),g,x[1]+'.mp3'])
    if o in CL and 90<x[6]<260 and (o,x[2].lower()) not in ya:
        ya.add((o,x[2].lower()))
        if o not in eo:eo.append(o)
        E.append([x[1],x[2],eo.index(o),e or CL[o],round(x[6]),g,x[1]+'.mp3'])
C=['Wham_Wake_Me_Up_Before_You_Go_Go','The_Foundations_Build_Me_Up_Buttercup','Sinnerman_Nina_Simone','Shandi_He_s_A_Dream','Sergio_Mendes_Magalenha','Roy_Orbison_Oh_Pretty_woman','Ray_Charles_Hit_The_Road_Jack','Samba_De_Raiz_Conselho','Oscar_D_Leon_El_Manicero','Shaggy_Angel','Vince_Giordano_and_The_Nighthawks_Shake_taht_thing','Tears_For_Fears_Everybody_wants_to_rule_the_world']
w=lambda n,d:json.dump(d,open('practica/'+n,'w'),ensure_ascii=False,separators=(',',':'))
w('temas.json',dict(base=B,orq=eo,cortinas=[[x[1]+'.mp3',x[2]] for x in T0 if x[4]=='Cortina'],temas=E));w('todos.json',dict(base=B,orq=orq,temas=T))
print(len(E),Counter(x[3] for x in E),len(T),sum(x[5] for x in T)/len(T))
