import json,unicodedata,collections
H=json.load(open('/tmp/mus/hoja.json'));K=H[0].index;L=json.load(open('/home/claude/radio/restauracion/limpios.json'))
M={r[1][0]:r[2].get('I') for r in json.load(open('/tmp/mus/R2.json'))}
n=lambda s:''.join(c for c in unicodedata.normalize('NFD',s.lower()) if c.isalnum())
S={"Juan D'Arienzo|m":"Canaro en Paris;Derecho viejo;El Choclo;El Flete;El Irresistible;El Marne;El Cachafaz;El Internado;El Pollo Ricardo;El Huracan;Felicia;Gallo Ciego;Joaquina (Tango);Jueves;Independencia;La Bruja;La Mariposa;La Morocha;La Tablada;La Viruta;La Chautiva;Loca;Mandria;Nueve De Julio;Pimienta;Quejas De Bandoneon;Shusheta;Charamusca;Don Pacifico;El Triunfo;Este Es El Rey;Rie Payaso;Sentimiento Gaucho;Santa madrecita;A Media Luz;El Chupete;El Hipo;La cumparsita",
"Carlos Di Sarli|t":"BAHIA BLANCA;Cara sucia;Cascabelito;Champagne Tango;Comme il faut;Cuidado con los 50;Didi;Don Juan;El Amanecer;El Choclo;El Incencidio;El Once;El Pollitto;El Recodo;El abrojo;El ciruja;La Cachila;La Capilla Blanca;La Morocha;La racha;Los 33 orientales;Mañana Zarpa Un Barco;Nido Gaucho;Organito De La Tarde;Quejas de Bandoneon;Re Fa Si;Sonatina;Tristeza Marina;Verdemar;Viviani;Noche De Carnaval;Esta Noche De Luna;La Cumparsita",
"Anibal Troilo|v":"C.T.V.;Cachirulo;Cordon De Oro;Guapeando;Milongueando en el 40;La Tablada;La Maleva;Maragata;Uruguaya;Toda Mi Vida;Te Aconsejo Que Me Dejes;Yo Soy El Tango;Tabernero;Tinta roja;Total Pa' Que Sirvo;Una Carta;Malena;Gricel;Pa' que bailen los muchachos;Pajaro Ciego;No Te Apures Carablanca;Soy Un Muchacho De La Guardia;El Cuarte Ador;Mi Castigo;Percal;Equipaje;Colorao, Colorao;Barrio De Tango",
"Rodolfo Biagi|m":"Belgica;El 13;El Entrerriano;El Estribo;El Incendio;El Internado;El Irresistible;El Recodo;El Yaguaron;Gracias;Indiferencia;La Huella;La Maleva;La Marca del Fuego;La Viruta;Pajaro Ciego;Pura Clase;Racing Club;Re-Fa-Si;Son cosas del bandoneon;Tres horas;Tus labios me diran;Matala",
"D'Agostino - Vargas|t":"Agua Florida;Ahora no me conoces;Adios arrabal;Ave De Paso;Bailarin De Contrasena;Barrio De Tango;Caricias;De igual a igual;Esta noche en Buenos Aires;Hotel Victoria;Madreselva;Mano Blanca;Mi Vieja Viola;Muchacho;Ninguna;No vendra;Palais De Glace;Rondando Tu Esquina;Tres Esquinas;Trasnochando;Un tropezon;Un Lamento;Que Se Vayan;Viejo Coche",
"Ricardo Tanturi y Alberto Castillo|m":"Bailongo de los domingos;Cafe;Cuatro compases;Decile que vuelva;El Buey Solo;El tango es el tango;Ese sos vos;La copa del olvido;Moneda de cobre;Pocas palabras;Recuerdo malevo;Ya sale el tren;A otra cosa, che pebeta;Al compas de un tango",
"Alfredo de Angelis|t":"Pavadita;Pastora;Zorro Gris;Lunes;Mi Dolor;Felicia;El taladro;Re Fa Si;Don Juan;El Choclo;El Entrerriano;Marioneta;La Brisa;Flor de fango;Fumando Espero;Almagro;Carro Viejo;Mi malacara y yo;Misa de once;Medallita De La Suerte",
"Francisco Canaro|t":"El opio;La tablada;Nueve puntos;Queja indiana;Que me quiten lo bailao;Sentimiento gaucho;Charlemos;Confesion;Gricel;Mala Suerte;Toda mi vida;Tres amigos;Torrente;Uno;Cafe de los angelitos;Por las calles de la vida",
"Osvaldo Fresedo|t":"Aromas;Arrabalero;Cordobesita;Derecho viejo;El Once;El pollito;Isla de Capri;Niebla del Riachuelo;Nostalgias;Pampero;Pimienta;Re-fa-si;Siempre es carnaval;Sollozos;Tigre Viejo;Vida Mia;Tiempos Viejos",
"Pedro Laurenz|v":"Abandono;Al verla pasar;Amurado;Como dos extranos;Corazon que me maltratas;La beba;Orgullo criollo;Que nunca me falte;Vieja amiga",
"Osvaldo Pugliese|p":"La Yumba;Recuerdo;La Mariposa;Derecho Viejo;El Marne;Gallo Ciego;Farol;Mala junta;Flor de Tango;Tierra querida;Raza Criolla (El Taita);N.N.;Nochero soy;La cachila;Pata ancha;El arranque;El rodeo;Nueve De Julio"}
MI={"Francisco Canaro":"Milonga Criolla;Milonga De Mis Amores;Milonga Del 900;Milonga Sentimental","Juan D'Arienzo":"Meta Fierro;De Puro Curda;Candombe Oriental;El Firulete"}
O=collections.defaultdict(dict)
for r in H[1:]:
    if r[K('Activo')].upper()=='SI':O[r[K('Orquesta')]].setdefault(n(r[K('Titulo')]),r)
sal=[];orq=[]
for k,l in list(S.items())+[(o+'|x',l) for o,l in MI.items()]:
    o,e=k.split('|')
    if o not in orq:orq.append(o)
    for t in l.split(';'):
        r=O[o].get(n(t))
        if not r:print('NO ESTA',o,t);continue
        u=r[K('AudioURL')];u2=L.get(u,u);d=float(r[K('DuracionSeg')] or 0);I=-19.8 if u in L else M.get(u)
        if not 90<d<330 or I is None:print('sin datos',o,t,d,I);continue
        T=r[K('Titulo')];T=T if not (T.isupper() or T.islower()) else T.capitalize();T={'El Incencidio':'El incendio','El Pollitto':'El pollito','El Cuarte Ador':'El cuarteador','Bahia blanca':'Bahía Blanca','Bailarin De Contrasena':'Bailarín de contraseña','Joaquina (Tango)':'Joaquina'}.get(T,T)
        sal.append([r[K('ID')],T,orq.index(o),e,round(d),round(max(.45,min(1,10**((-21-I)/20))),2),u2.replace('https://res.cloudinary.com/h2fsftox/','')])
json.dump(dict(base='https://res.cloudinary.com/h2fsftox/',orq=orq,cortina='https://res.cloudinary.com/dwgwbdtud/video/upload/v1782434618/lyx8h43hmosyrz2jnjbk.mp3',temas=sal),open('/home/claude/radio/practica/temas.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(sal),collections.Counter((orq[s[2]],s[3]) for s in sal),'horas',round(sum(s[4] for s in sal)/3600,1))
# toda la biblioteca, para el buscador
orq2=[];T2=[]
for r in H[1:]:
    g=r[K('Genero')].lower();u=r[K('AudioURL')]
    if r[K('Activo')].upper()!='SI' or g=='cortina' or 'h2fsftox' not in u:continue
    o=r[K('Orquesta')];I=-19.8 if u in L else M.get(u);d=float(r[K('DuracionSeg')] or 0) or 180
    if o not in orq2:orq2.append(o)
    T=r[K('Titulo')].replace('.mp3','');T=T if not (T.isupper() or T.islower()) else T.capitalize()
    T2.append([r[K('ID')],T,orq2.index(o),{'milonga':'x','vals':'w'}.get(g,'v'),round(d),round(max(.45,min(1,10**((-21-(I or -19.8))/20))),2),L.get(u,u).replace('https://res.cloudinary.com/h2fsftox/','')])
json.dump(dict(base='https://res.cloudinary.com/h2fsftox/',orq=orq2,temas=T2),open('/home/claude/radio/practica/todos.json','w'),ensure_ascii=False,separators=(',',':'));print('todos',len(T2))
