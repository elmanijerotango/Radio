"""Una página por publicación (m/ID/) para que al mandar el link por WhatsApp se vea su flyer, nombre, día y lugar.
La corre GitHub sola cada 15 minutos: solo toca lo que cambió. Usa nada más que lo que ya es público en la guía."""
import datetime, hashlib, html, io, json, os, re, shutil, sys, urllib.request
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
WEB, VERSION = 'https://estudiotango.com/', '1'
API = 'https://script.google.com/macros/s/AKfycbw1x9KMW1ZH3QBmVk_dickovUFfNmeHo7IcJtGeNq8RITfBFaKG83jkG8tbm7wxQMxEsQ/exec?action=guia'
UNO = dict(m='Milonga', p='Práctica', f='Festival', s='Show', t='Teatro', c='Clase', r='Profesor', e='Escuela', z='Zapatos', i='Indumentaria', l='Libros', d='Sala de ensayo', j='Tango DJ', x='Tango', o='Orquesta')
DIAS = ['Domingos', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábados']
MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
HOY = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).date()

def bajar(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
def fecha(s):
    d = datetime.date.fromisoformat(s); return f"{['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'][d.weekday()]} {d.day} de {MESES[d.month - 1]}"
def hora(a, b): return (', ' + a + (' a ' + b if b else '')) if a else ''
def cuando(x):
    if x.get('w'):
        w = [DIAS[d] for d in (1, 2, 3, 4, 5, 6, 0) if d in x['w']]
        return ('Todos los días' if len(w) == 7 else w[0] if len(w) == 1 else ', '.join(w[:1] + [z.lower() for z in w[1:-1]]) + ' y ' + w[-1].lower()) + hora(x.get('h1'), x.get('h2'))
    if x.get('fs'):
        no = x.get('no') or []; f = [z for z in x['fs'] if z[0] >= HOY.isoformat() and z[0] not in no] or [z for z in x['fs'] if z[0] >= HOY.isoformat()] or x['fs'][-1:]
        return fecha(f[0][0]) + hora(f[0][1], f[0][2] if len(f[0]) > 2 else '')
    if x.get('desde'):
        return fecha(x['desde']) + (' al ' + fecha(x['hasta']).lower() if x.get('hasta') and x['hasta'] != x['desde'] else hora(x.get('h1'), x.get('h2')))
    return x.get('fo') or x.get('at') or ''
def donde(x):
    l = str(x.get('l') or ''); c = str(x.get('c') or ''); return l + ', ' + c if l and not re.match('consultar', l, re.I) and c.lower() not in l.lower() else c

_t = io.BytesIO(); _f = TTFont(R + 'fuentes/marcellus.woff2'); _f.flavor = None; _f.save(_t); _tiene = set(_f.getBestCmap())
def letra(n): return ImageFont.truetype(io.BytesIO(_t.getvalue()), n)
def limpio(s): return ' '.join(''.join(c for c in str(s) if ord(c) in _tiene or c.isspace()).split())
def renglones(d, s, ancho, tam, minimo, tope):
    while True:
        f, L, a = letra(tam), [], ''
        for p in limpio(s).split():
            if a and d.textlength(a + ' ' + p, font=f) > ancho: L.append(a); a = p
            else: a = (a + ' ' + p).strip()
        L.append(a)
        if tam <= minimo or (len(L) <= tope and all(d.textlength(z, font=f) <= ancho for z in L)): break
        tam -= 3
    if len(L) > tope: L = L[:tope]; L[-1] = L[-1].rstrip(' ,.') + '…'
    return f, L, tam
def tarjeta(x, foto):
    T = Image.new('RGB', (1200, 630), '#2b0d08'); izq = 0
    if foto:
        F = ImageOps.exif_transpose(Image.open(io.BytesIO(foto))).convert('RGB')
        T.paste(Image.blend(ImageOps.fit(F, (1200, 630)).filter(ImageFilter.GaussianBlur(40)), Image.new('RGB', (1200, 630), '#2b0d08'), .72))
        F.thumbnail((600, 630), Image.LANCZOS) if F.width > 600 or F.height > 630 else None
        k = min(600 / F.width, 630 / F.height); F = F.resize((round(F.width * k), round(F.height * k)), Image.LANCZOS)
        T.paste(F, (0, (630 - F.height) // 2)); izq = F.width
    d = ImageDraw.Draw(T); a = izq + 56; ancho = 1200 - a - 50
    if not foto: d.rectangle((24, 24, 1175, 605), outline='#d9a765', width=3); a, ancho = 90, 1020
    B = [(UNO.get(x['k'], 'Tango').upper(), 27, 22, 1, '#d9a765', 14), (x['n'], 74 if foto else 92, 38, 3, '#fff3d6', 26), (cuando(x), 40, 28, 3, '#ffcf72', 16), (donde(x), 32, 24, 3, '#e8d3ae', 0)]
    P = [(renglones(d, s, ancho, t, m, n), c, e) for s, t, m, n, c, e in B if s]
    y = (560 - sum(len(L) * t * 1.14 + e for (_, L, t), _, e in P)) / 2
    for (f, L, t), c, e in P:
        for z in L: d.text((a, y), z, font=f, fill=c); y += t * 1.14
        y += e
    M = Image.open(R + 'img/el-manijero.png').convert('RGBA').crop((0, 0, 178, 145)); M.thumbnail((90, 66)); f = letra(30); w = d.textlength('ESTUDIO TANGO', font=f); b = 630 - M.height - (24 if foto else 44)
    T.paste(M, (round(1200 - w - M.width - 58), b), M); d.text((1200 - w - 50, b + 22), 'ESTUDIO TANGO', font=f, fill='#d9a765')
    s = io.BytesIO(); T.save(s, 'JPEG', quality=84, optimize=True, progressive=True); return s.getvalue()

def main():
    L = json.loads(bajar(API))['l']; hay = {i for i in os.listdir(R + 'm') if os.path.isdir(R + 'm/' + i)}
    if len(L) < max(1, len(hay) // 2): sys.exit('La guía contestó incompleta: no se toca nada')
    h = lambda s: html.escape(re.sub(r'\s+', ' ', str(s)).strip(), quote=True); van = set(); hechas = 0
    for x in L:
        i = str(x['id'])
        if not re.fullmatch(r'[\w-]{4,20}', i): continue
        van.add(i); D = R + 'm/' + i + '/'
        cara = hashlib.sha1(json.dumps([VERSION, x['k'], x['n'], cuando(x), donde(x), x.get('f')]).encode()).hexdigest()[:10]
        vieja = open(D + 'index.html', encoding='utf8').read() if os.path.exists(D + 'index.html') else ''
        if 't.jpg?v=' + cara not in vieja or not os.path.exists(D + 't.jpg'):
            foto = None
            if x.get('f'):
                try: foto = bajar('https://lh3.googleusercontent.com/d/' + x['f'] + '=w1000')
                except Exception as e: print('sin flyer', i, e); 
            try: jpg = tarjeta(x, foto)
            except Exception as e: print('flyer raro', i, e); jpg = tarjeta(x, None)
            os.makedirs(D, exist_ok=True); open(D + 't.jpg', 'wb').write(jpg); hechas += 1
        titulo = h(x['n'] + ' · ' + UNO.get(x['k'], 'Tango') + ' en ' + str(x.get('c') or 'Argentina')); b = re.sub(r'\s+', ' ', str(x.get('b') or ''))
        dice = h('. '.join(z for z in [cuando(x), donde(x), b[:140].rsplit(' ', 1)[0] + '…' if len(b) > 140 else b] if z)); va = ('#orquesta-' if x['k'] == 'o' else '#guia-') + i
        nueva = f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#2b0d08">
<title>{titulo}</title><meta name="description" content="{dice}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Estudio Tango"><meta property="og:title" content="{titulo}"><meta property="og:description" content="{dice}"><meta property="og:url" content="{WEB}m/{i}/">
<meta property="og:image" content="{WEB}m/{i}/t.jpg?v={cara}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="../../img/icono.png">
<script>location.replace('../../{va}');</script><style>body {{ background: #2b0d08; font: 18px sans-serif; text-align: center; padding: 20vh 20px; }} a {{ color: #f3d08c; }}</style></head>
<body><a href="../../{va}">{h(x['n'])}</a></body></html>
'''
        if nueva != vieja: open(D + 'index.html', 'w', encoding='utf8').write(nueva)
    for i in hay - van: shutil.rmtree(R + 'm/' + i)
    print(len(van), 'publicaciones,', hechas, 'tarjetas nuevas,', len(hay - van), 'sacadas')
if __name__ == '__main__': main()
