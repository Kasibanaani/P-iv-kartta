#!/usr/bin/env python3
"""Kokoaa pelin osista yhdeksi tiedostoksi.

  python3 ajopeli/kokoa.py              osat -> ajopeli/index.html
  python3 ajopeli/kokoa.py <polku>      osat -> tilapäinen tiedosto, jota voi kuvata ja testata
  python3 ajopeli/kokoa.py --tarkista   vastaako ajopeli/index.html osia

index.html syntyy tästä. Sitä ei muokata käsin."""
import pathlib,sys
KOTI=pathlib.Path(__file__).resolve().parent
OSAT=KOTI/'osat'
def lue(*nimet):return ''.join((OSAT/n).read_text(encoding='utf-8') for n in nimet)
def kansio(polku,malli='*.js'):return [str(p.relative_to(OSAT)) for p in sorted((OSAT/polku).glob(malli))]
def lohkot():
    # Kuusi ensimmäistä ovat sivun lohkot. Loput menevät merkkeihin näiden sisällä, joten järjestys on tärkeä.
    return {'MAAILMA':lue('ydin/pohja.js','ydin/lenkki.js',*kansio('maailmat')),'PELI':lue('ydin/peli.js'),'KISA':lue('ydin/kisa.js'),'KUVA':lue(*kansio('ydin/kuva')),'AANI':lue('ydin/aani.js'),'OHJAUS':lue('ydin/ohjaus.js'),
        'AJONEUVOT':lue(*kansio('ajoneuvot')),'MALLIT':lue(*kansio('ajoneuvot/mallit')),'KUSKIT':lue('kuskit/kuski.js'),'VAATTEET':lue('kuskit/vaatteet.js'),
        'MAISEMA':lue('maisema/talot.js','maisema/luonto.js','maisema/valo.js',*kansio('maisema/radat'))}
def kokoa():
    sivu=lue('sivu.html')
    for nimi,koodi in lohkot().items():
        merkki='/*'+nimi+'*/'
        if sivu.count(merkki)!=1:sys.exit('sivu.html: merkki '+merkki+' puuttuu tai on kahdesti')
        sivu=sivu.replace(merkki,koodi)
    return sivu
if __name__=='__main__':
    arg=sys.argv[1] if len(sys.argv)>1 else None;peli=kokoa();kohde=KOTI/'index.html'
    if arg=='--tarkista':
        if kohde.read_text(encoding='utf-8')!=peli:sys.exit('index.html ei vastaa osia. Aja: python3 ajopeli/kokoa.py')
        print('index.html vastaa osia')
    else:
        kohde=pathlib.Path(arg) if arg else kohde;kohde.write_text(peli,encoding='utf-8');print('koottu',kohde,round(len(peli.encode())/1024),'kt')
