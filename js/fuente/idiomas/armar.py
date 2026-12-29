# Arma js/idiomas/en.js, fr.js, pt.js e it.js desde tabla.txt
import json,re,os
A=os.path.dirname(os.path.abspath(__file__));D=[{},{},{},{}]
for n,l in enumerate(open(A+'/tabla.txt'),1):
    l=l.strip()
    if not l or l.startswith('#'):continue
    p=[x.strip() for x in l.split('¦')]
    assert len(p)==5,(n,l[:80],len(p))
    assert p[0] not in D[0],('repetido',n,p[0])
    for k in(1,2,3,4):
        assert sorted(re.findall(r'\{.\}',p[0]))==sorted(re.findall(r'\{.\}',p[k])),(n,p[k])
        D[k-1][p[0]]=p[k]
L={c[0]+'|'+c[1] for c in json.load(open(A+'/../../../guia/ciudades.json'))};C=[{},{},{},{}]
for l in open(A+'/ciudades.txt'):
    if l.startswith('#') or ' = ' not in l:continue
    q,v=l.strip().split(' = ');v=v.split(', ');assert q in L and len(v)==4,l
    for k in(0,1,2,3):
        if v[k]!=q.split('|')[0]:C[k][q]=v[k]
for k,i in enumerate(('en','fr','pt','it')):open(A+'/../../idiomas/'+i+'.js','w').write('window.DIC='+json.dumps(D[k],ensure_ascii=False,separators=(',',':'))+';\nwindow.CIU='+json.dumps(C[k],ensure_ascii=False,separators=(',',':'))+';\n')
print(len(D[0]),'textos')
