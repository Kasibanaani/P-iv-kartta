"""Muunna Helsingin kaupungin WFS-aineistot laituri11/index.html:n kartaksi.
Käyttö: python3 kartta.py [hakemisto jossa WFS-vastaukset]. Ilman polkua lataa
viimeisimmät aineistot. Tulostaa JSONin. Tarkista peli ja tehtäväpisteet ennen vaihtoa.
Aineistot ja nimeäminen: katso TILA.md. Ei verkkokutsuja itse pelistä.
"""
import json, sys
from pathlib import Path
from urllib.request import urlopen

def records(name):
    if len(sys.argv)>1:
        data=json.loads((Path(sys.argv[1])/(name+'.json')).read_bytes())
    else:
        url='https://kartta.hel.fi/ws/geoserver/avoindata/wfs?service=WFS&version=1.0.0&request=GetFeature&typeName=avoindata:'+name+'&srsName=EPSG:3879&bbox=25496520,6672890,25497020,6673390,EPSG:3879&outputFormat=application/json'
        data=json.load(urlopen(url,timeout=60))
    for f in data['features']:
        yield f['properties'],f['geometry']['coordinates']

def pos(p):
    return [round(10*(p[0]-25496520)),round(10*(6673390-p[1]))]

def line(c):
    points=[]
    for p in c:
        v=pos(p)
        if points and points[-1]==v:continue
        if len(points)>1:
            a,b=points[-2:]
            if (v[0]-a[0])*(b[1]-a[1])==(v[1]-a[1])*(b[0]-a[0]): points.pop()
        points.append(v)
    return sum(points,[])

def poly(c):return [L for L in map(line,c) if len(L)>=8]

def surface(p):
    t,m=p["alatyyppi"],p["materiaali"] or ""
    if t=='Portaat':return 6
    if t in ['Pensasryhmät/massaistutukset','Puistokäytävät','Nurmikko','Istutusallas','Niitty']:return 5
    if m in ['Nupukivi','Noppakivi']:return 3 if p["paatyyppi"]=='Ajorata' else 4
    if 'Asfaltti' in m or 'Ajorata' in t:return 1
    if 'Graniitti' in m or 'Luonnonkivi' in m:return 7
    if 'pyörä' in t.lower():return 8
    return 2

def item(p):
    k=p['alatyyppi']
    return {'Valaisimet':'light','Irtopenkki':'bench','Kiintopenkki':'bench',
            'Jäteastiat':'bin','Pysäkkikatos':'shelter','Jakokaappi':'box',
            'Kaivot':'drain','Kulkuesteet (pollarit, puomit)':'post',
            'Patsaat, taideteokset':'statue','Pysäkki ilman katosta':'sign'}.get(k)
B=[poly(c) for p,c in records('Rakennukset_alue') if p.get('tila')=='voimassa']
G=[[surface(p),*poly(c)] for p,c in records('YLRE_Katu_ja_viherosat_kaikki_alue')]
T=[['tree',*pos(c)] for p,c in records('Puurekisteri_piste')]
O=[[item(p),*pos(c)] for p,c in records('YLRE_Katuosat_piste') if item(p)]
X=[line(c)for p,c in records('Liikennevaylat') if p['alatyyppi']=='Suojatie']
print(json.dumps(dict(b=B,g=G,t=T+O,x=X),separators=(',',':')))
