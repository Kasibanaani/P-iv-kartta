#!/usr/bin/env python3
"""Kokoaa pelin osista yhdeksi tiedostoksi.

  python3 karku/kokoa.py              osat -> karku/index.html (vain liittäjä)
  python3 karku/kokoa.py <polku>      osat -> tilapäinen tiedosto, jota voi kuvata ja testata
  python3 karku/kokoa.py --tarkista   vastaako karku/index.html osia

index.html syntyy tästä. Sitä ei muokata käsin."""
import pathlib,sys
KARKU=pathlib.Path(__file__).resolve().parent
OSAT=KARKU/'osat'
def lue(*nimet):return ''.join((OSAT/n).read_text(encoding='utf-8') for n in nimet)
def kansio(polku,malli='*.js'):return [str(p.relative_to(OSAT)) for p in sorted((OSAT/polku).glob(malli))]
def lohkot():
    # Viisi ensimmäistä ovat sivun lohkot. Loput menevät merkkeihin näiden sisällä, joten järjestys on tärkeä.
    ulkoasu=[n for n in kansio('ajat','*/*.js') if n.split('/')[-1] in ('talot.js','luonto.js','valo.js')]
    return {'MAAILMA':lue('ydin/maa.js'),'PELI':lue('ydin/peli.js'),'KUVA':lue(*kansio('ydin/kuva')),'AANI':lue('ydin/aani.js'),'OHJAUS':lue('ydin/ohjaus.js'),
        'EROT':lue(*kansio('ajat','*/erot.js'),*kansio('ajat','*/mitat.js')),'KORTIT':lue(*kansio('hahmot','*/kortti.js')),
        'ULKONAOT':lue(*kansio('hahmot','*/ulkonako.js')),'AJAT':lue(*ulkoasu),'AANET':lue(*kansio('ajat','*/aanet.js'))}
def kokoa():
    sivu=lue('sivu.html')
    for nimi,koodi in lohkot().items():
        merkki='/*'+nimi+'*/'
        if sivu.count(merkki)!=1:sys.exit('sivu.html: merkki '+merkki+' puuttuu tai on kahdesti')
        sivu=sivu.replace(merkki,koodi.strip() if nimi in ('EROT','KORTIT','ULKONAOT','AJAT','AANET') else koodi)
    return sivu
if __name__=='__main__':
    arg=sys.argv[1] if len(sys.argv)>1 else None;peli=kokoa();kohde=KARKU/'index.html'
    if arg=='--tarkista':
        if kohde.read_text(encoding='utf-8')!=peli:sys.exit('index.html ei vastaa osia. Aja: python3 karku/kokoa.py')
        print('index.html vastaa osia')
    else:
        kohde=pathlib.Path(arg) if arg else kohde;kohde.write_text(peli,encoding='utf-8');print('koottu',kohde,round(len(peli.encode())/1024),'kt')
