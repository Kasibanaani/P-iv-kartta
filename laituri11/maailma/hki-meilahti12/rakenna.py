"""Rakennusten oma käsikirjoitus. Python 3.10+, ei verkkohakuja.
Aja tästä kansiosta. Oletus tarkistaa tuotoksen, --kirjoita tuottaa sisat.json.
Tietueet ovat käsin kirjoitettuja. Ovitunnuksia tai kerrosavaimia ei arvota.
"""
import json
import sys
from pathlib import Path
from random import Random

# Tunnus, katuovi, nimi, leveys, syvyys. Sen jälkeen tasot katutasosta ylöspäin.
# Kunkin tason kaksi siipeä on kirjoitettu pääkäytävän kulkusuunnassa.
RESEPTIT = """\
torni|-1676.8|-1652.4|Kalliorinteen sairaala|39|23|VOWKA/RRWLK:Vastaanotto|EREAO/VWDE:Poliklinikka|PPLOP/PWTPE:Koivun osasto|TTRWP/PLLPE:Kuntoutus|PHPEP/OPHWP:Meriosasto|LADO/KCMW:Henkilöstötilat
silta|-1852.1|-1688.6|Aallonsillan sairaala|38|25|OWVAR/WCRK:Aulapalvelut|ERWE/VTELO:Päiväkeskus|HPLHP/WPPE:Sataman osasto|TRKTM/ELRWO:Toimintaterapia|CWLK/DAMLA:Koulutus
kajuutta|-1406.6|148.3|Kajuutan kahvila|19|16|KC/WW:Kahvila|AD/LO:Paahtimo
pouta|-1160|471.1|Poutapäivän talo|24|18|JLO/RW:Talopesula|BHK/KLB:Eteläasunnot|KLH/BB:Yläasunnot
sarka|-1052.3|198.4|Saran kangaspuoti|22|16|SS/NA:Kankaat|MND/KL:Ompelimo|LB/KH:Kattohuoneisto
lanka|-1148|474.8|Lankakerän piha|18|17|NJ/WA:Käsityöt|LB/BK:Kotikerros
kaiku|-945.7|289.1|Kaiun musiikkitalo|30|21|VSW/SCC:Äänilevyt|YTY/MYY:Harjoitussalit|OO/DLY:Studiot
kirje|-721.4|318.6|Kirjepihan posti|24|18|VWA/SSA:Postisali|OD/DMA:Lajittelu
harju|-633.6|447.9|Harjun asuintalo|27|19|JJL/ADA:Yhteistila|HKB/KLB:Kulma-asunnot|BLK/BHB:Kaksioita|KBH/LK:Yläkerta
sumu|-590.7|147|Sumun hotelli|33|21|VWCK/MLC:Aula ja keittiö|BHBH/BLB:Huoneet|HBB/BLHB:Perhehuoneet|BLK/HBH:Sviitit
virta|-431.7|392.3|Virtalan huoltopaja|24|19|ANM/VS:Korjaamo|JDA/OK:Varaosat
nappi|-276.8|412|Napin ja Neulan talo|19|17|SN/NN:Myymälä|MK/ND:Vaatturit
lastu|-113.1|349.2|Lastun kirjasto|34|22|VQW/QCQ:Palvelutiski|QQD/MDQ:Lehtisali|QYL/QTL:Nuorten tila|DQM/OO:Tutkijasali
lautta|111.1|371.5|Lautan ruokala|25|20|CWC/KK:Ruokasali|KJA/LO:Valmistelu
ruutu|295.5|404.4|Ruudun elokuvatalo|32|21|VWC/YWW:Liput ja aula|YYY/MOY:Näytössalit|DY/ALL:Kerhohuoneet
paju|452.1|302.2|Pajun kukkakauppa|18|16|GF/SS:Kukkasali|NG/KL:Sidontahuone
vaski|489.1|43.8|Vasken verstas|26|18|ANA/VNS:Metallityöt|MAN/DL:Kokoonpano
sivellin|576.3|305.3|Siveltimen galleria|30|20|VGG/GGW:Näyttely|NNG/DNA:Ateljeet|BKL/GB:Taiteilijakoti
onni|765.7|215.3|Onnen palvelutalo|31|22|VCK/TLW:Olohuone|BHB/BLK:Asuinsiipi|HBKL/HLB:Pihasiipi|KLG/ML:Talvipuutarha
silmu|827.2|487.3|Silmun päiväkeskus|27|19|TVW/LTK:Kerhotilat|GNM/QYL:Kulttuuripaja
polku|932.8|125.4|Polun kenkäliike|21|16|SS/VA:Jalkineet|NN/AL:Suutarinpaja
seutu|1063.5|225.1|Seudun toimitus|31|20|VOD/CQW:Uutishuone|DODD/OMD:Toimitus|MDQ/OAL:Arkisto
luoto|1158.9|416.3|Luodon merikoulu|34|23|VAW/TNA:Välineet|MMD/QOM:Luokkasiipi|BTB/LKB:Asuntola
heinikko|1229.2|256.8|Heinikon majatalo|26|18|CWV/KL:Aamiaispuoli|BHB/BHB:Huonekerros|HLB/BL:Vierashuoneet
ikkuna|1236|336.9|Ikkunapihan asunnot|25|18|JAK/GLL:Tupa|BLK/HLB:Rappu A|KHB/BKL:Rappu B|LBG/KH:Ullakkokoti
valkama|1291.8|110.4|Valkaman leipomo|25|19|VCS/KK:Konditoria|AKK/JOL:Paistamo
tuuli|-1170.2|-226|Tuulen liikuntatalo|33|22|VTT/TJW:Liikuntasalit|TTG/MTL:Harjoitustilat|TWC/KL:Kerhotaso
runo|-1010.2|-200.5|Runon oppilaitos|34|23|VQW/CCK:Ruokala|MQM/MDM:Luokat|NYT/ONM:Taitotyöt|YYD/MLQ:Kielikeskus
sointu|-910.9|-314.3|Soinnun asuntola|32|19|JJW/LYC:Yhteistilat|BKBH/BHL:Asunnot|HBK/KBLB:Solukodit|HLBB/KHB:Kattoasunnot
kiulu|-749.4|-90.1|Kiulun pesula|20|17|JJ/VW:Pesuhalli|JA/KN:Kuivaus
ranta|-520.1|-311.5|Rantakujan ravintola|28|20|CCC/KVW:Ruokasali|LMK/CLC:Juhlasali
tammen|-479.1|-43.5|Tammen pienkustantamo|21|17|VQ/QS:Kirjapuoti|DO/MQ:Toimitus|NA/DL:Sitomo
kita|422.5|-265.8|Kidan soitinpaja|24|17|YS/VNA:Soittimet|NYM/OL:Huolto
kello|669.7|-374.2|Kellon korjaamo|20|17|VN/SA:Kellot|DN/ML:Työhuone
lyhty|834.8|-138.5|Lyhdyn valokuvatalo|28|21|VGG/SC:Näyttelytila|GNM/DNA:Kuvaamot|MLO/QD:Kurssit
kehra|1235.8|-91.9|Kehrän yhteistalo|32|21|LVC/GWK:Korttelitila|LBB/BKH:Asuinkerros|BBL/KHL:Piha-asunnot|QGN/LMM:Kerrosklubi
lehti|863.5|-280.6|Lehden puutarhamyymälä|26|20|GFS/SSG:Kasvihuone|AGK/VNL:Puutarhapaja
"""
TILAT = dict(
 V="Vastaanotto", O="Toimisto", W="Odotustila", K="Keittiö", A="Varastohuone",
 R="Vastaanottohuone", E="Tutkimushuone", P="Potilashuone", H="Lepohuone",
 T="Harjoitussali", L="Taukotila", D="Työhuone", M="Neuvotteluhuone",
 C="Ruokasali", B="Makuuhuone", J="Pesutupa", N="Työpaja", S="Myyntisali",
 Q="Lukusali", Y="Harjoitushuone", G="Valoisa sali", F="Kasvihuone")
SAIR = dict(T="Kuntoutussali", H="Kahden hengen huone", L="Henkilökunnan taukotila",
           D="Kirjaamo", K="Jakelukeittiö", O="Osaston kanslia", W="Odotusaula")
# Kolme värisävyä. Esineen materiaali, tekstiilit ja valo vaihtelevat erikseen.
PALETIT = [
 ("#95bdb9","#486c79","#f8dca7"), ("#cba472","#7e5250","#ffca82"),
 ("#899eae","#4f5974","#d2e6fa"), ("#acb485","#5b7467","#eedc9d"),
 ("#b89c9e","#714965","#f9ccb3"), ("#c2aa8d","#486466","#f7e9bc")]
KOVAT = set("table chair sofa bed shelf counter desk cabinet crate plant sink stove lamp".split())
def num(x):
    return round(x,2)

def kerros(avain,nimi,ovi,w,h,taso,kuvaus,suunta):
    kuvio,otsikko = kuvaus.split(":")
    sairaala = avain in ("torni","silta")
    tunnus = f"{avain}-k{taso}"
    rng = Random(tunnus)
    kaista = 4.4 if sairaala else rng.choice([3.2,3.6,4])
    vaalea,tumma,valo = PALETIT[rng.randrange(len(PALETIT))]
    puu = rng.choice(["#a27657","#aa8668","#755949","#b99c7f"])
    harmaa = rng.choice(["#93a4ac","#78939c","#849290"])
    vihrea = rng.choice(["#58846e","#708554","#497a65"])
    lattia = ("tile" if sairaala else "concrete" if kuvio.count("A")+kuvio.count("N")>=2
        else "wood" if "B" in kuvio or "G" in kuvio else "tile" if "K" in kuvio or "J" in kuvio
        else "carpet" if any(c in kuvio for c in "DOYQ") else "wood")
    def piste(x,z):
        if suunta in (2,3):
            x,z = w-x,h-z
        if suunta in (1,3):
            x,z = z,w-x
        return [num(x),num(z)]
    seinat,esineet,paikat = [],[],[]
    def seina(x,z,u,v):
        seinat.append(piste(x,z)+piste(u,v))
    def este(m,x,z,a,b,c):
        if suunta in (1,3):
            a,b=b,a
        esineet.append([m,*piste(x,z),num(a),num(b),c])
    def tila(koodi,x0,x1,syvyys,puoli,i,yhteinen,aukot):
        # Sisusta ulkoseinästä käytävään. Vapaa tulolinja kulkee keskellä.
        leveys=x1-x0
        k=leveys/2
        peili=rng.choice([-1,1])
        def x(u):
            return x0+u if peili==1 else x1-u
        def z(v):
            return v if puoli==0 else h-v
        def es(m,u,v,a,b,c):
            # Jätä asunnon sivuoven eteen läpikulku peilauksesta riippumatta.
            if m in KOVAT and v+b/2>4.34 and v-b/2<6.26:
                if any(abs(x(u)-seina_x)<a/2+1.55 for seina_x in aukot):
                    return
            este(m,x(u),z(v),a,b,c)
        def tuoli(u,v):
            es("chair",u,v,.54,.55,tumma)
        def kasvi(u,v):
            es("plant",u,v,.56,.56,vihrea)
        def valaisin(u,v):
            es("lamp",u,v,.34,.34,valo)
        r=leveys
        d=syvyys
        aukko=rng.choice([1.6,1.8,2.0]) if koodi not in 'WGCT' else rng.choice([2.5,3,3.5])
        sivu=rng.choice([-.32,0,.32])
        if koodi in 'RHPE':
            aukko=2.0
        # Myynti- ja näyttelysaleihin avautuu leveä näkymä, asunnoissa
        # makuuhuoneeseen pääsee olohuoneen tai keittiön kautta.
        if yhteinen:
            seina(x(0),z(d),x(r),z(d))
        else:
            if koodi in "GSYCF" and not sairaala:
                aukko=r*.74
            for a,b in [(0,k+sivu-aukko/2),(k+sivu+aukko/2,r)]:
                seina(x(a),z(d),x(b),z(d))
        paikannimi=(SAIR if sairaala else {}).get(koodi,TILAT[koodi])
        paikat.append([('a' if puoli==0 else 'b')+str(i+1),paikannimi,*piste(x(k),z(d-1.25))])
        es("window",k,.11,min(3,r*.5),.15,"#91bbca")
        if not yhteinen:
            es("mat",k+sivu,d-.44,min(1.6,aukko-.2),.68,tumma)
        if koodi in "PHB":
            levea=1.5 if koodi=="B" else 1.02
            es("bed",1.28,1.62,levea,2.15,vaalea)
            es("cabinet",.6,3.38,.68,.64,puu)
            if koodi=="H":
                es("bed",r-1.36,1.62,1.02,2.15,vaalea)
                es("cabinet",r-.66,3.34,.65,.62,puu)
            else:
                es("desk",r-1.4,.87,1.75,.72,puu)
                tuoli(r-1.4,1.8)
                es("shelf",r-.45,d-1.44,.48,1.8,harmaa)
            es("rug",k,3.45,1.75,1.6,tumma)
            valaisin(.55,d-1)
            if koodi=="P":
                es("sink",r-.6,3.28,.75,.56,"#ced4cf")
                tuoli(1.4,d-1.32)
        elif koodi in "RE":
            es("bed",.98,1.68,1,2.12,vaalea)
            es("sink",.7,d-1,.92,.66,"#bad1d2")
            es("desk",r-1.53,1.34,1.93,.82,harmaa)
            tuoli(r-1.44,2.28)
            es("cabinet",r-.53,d-1.36,.62,1.66,vaalea)
            es("paper",r-1.46,1.32,.32,.25,"#e6dfc9")
            if koodi=="E":
                seina(x(.04),z(3.25),x(2.04),z(3.25))
            else:
                tuoli(1.54,3.64)
            valaisin(.36,.36)
        elif koodi in "VOSD":
            es("counter" if koodi in 'VS' else "desk",1.72,2.36,2.33,.84,puu)
            es("paper",1.56,2.3,.28,.36,"#ede7d0")
            tuoli(1.55,1.42)
            es("cabinet",.67,d-1,.82,.81,tumma)
            es("shelf",r-.46,1.85,.55,2.68,vaalea)
            if koodi=="S":
                es("shelf",r-1.82,d-1.83,.6,2.1,puu)
                es("crate",r-.71,d-.79,.76,.69,harmaa)
            else:
                tuoli(r-1.46,d-1.52)
                kasvi(r-.75,d-.72)
            valaisin(.47,.47)
        elif koodi in "WLY":
            es("rug",k,2.56,min(3.1,r-3),2.78,tumma)
            if koodi=="W":
                for j in range(3):
                    tuoli(.74,1+j*.87)
                es("table",r-1.36,1.56,1.58,.75,puu)
                es("book",r-1.62,1.57,.31,.24,tumma)
            else:
                es("sofa",1.04,2.34,.91,2.54,vaalea)
                es("table",2.32,2.27,.8,1.37,puu)
                es("cup",2.35,2.1,.12,.12,"#e2dcd1")
                if koodi=="Y":
                    es("rug",r-1.93,1.85,1.8,2.2,vaalea)
                    es("cabinet",r-.67,.87,.9,.72,puu)
            es("sofa",r-.88,d-2.15,.9,2.08,tumma)
            valaisin(.56,d-1.15)
            kasvi(r-.71,d-.65)
        elif koodi in "MC":
            for a in ([1.73,r-1.73] if koodi=="C" else [k]):
                p=1.46 if koodi=="C" else min(3.4,r*.48)
                es("table",a,2.3,p,.87,puu)
                for c in ([a] if koodi=="C" else [a-.78,a+.78]):
                    tuoli(c,1.36)
                    tuoli(c,3.2)
                es("cup",a,2.29,.12,.12,"#ebe3cf")
            es("shelf",.49,d-1.5,.5,1.69,vaalea)
            kasvi(r-.76,d-.78)
            valaisin(.36,.36)
        elif koodi in "KJ":
            es("sink",.76,.82,1,.65,"#c1d1d2")
            es("counter",.71,2.65,.76,2.56,harmaa)
            es("stove" if koodi=="K" else "cabinet",r-.8,.95,1,.87,tumma)
            es("counter",r-.78,2.87,.98,2.32,vaalea)
            if koodi=="K":
                es("cup",.64,2.74,.13,.13,puu)
                es("table",k,1.65,1.7,.82,puu)
            else:
                es("mat",k,1.92,2.1,1.55,vaalea)
                es("crate",1,d-.88,.71,.62,puu)
            valaisin(r-.54,d-.62)
        elif koodi in "ANQ":
            for u in [.57,r-.57]:
                es("shelf",u,1.95,.63,2.83,puu)
            if koodi=="A":
                for j in range(3):
                    es("crate",1.74,1+j*1.07,.82,.88,harmaa if j==0 else puu)
                es("cabinet",r-.84,d-1,.94,.8,harmaa)
            else:
                es("table",k,1.82,2.56,1,vaalea)
                tuoli(k,2.85)
                es("book" if koodi=="Q" else "paper",k+.62,1.77,.32,.24,tumma)
                es("cabinet",.83,d-1.16,.85,.86,harmaa)
                if koodi=="Q":
                    tuoli(r-1.25,d-1.24)
                else:
                    es("crate",r-1.07,d-1,.78,.89,puu)
            valaisin(.52,d-.4)
        elif koodi in "TFG":
            es("rug",k,2.8,r*.41,3,tumma)
            if koodi=="T":
                for j in range(2):
                    es("mat",k-.72+j*1.44,2.8,.92,2.09,vaalea)
                es("shelf",.58,1.64,.55,2.36,harmaa)
            else:
                for u in (.86,r-.86):
                    for v in ([1.02,2.42,3.82] if koodi=="F" else [1.02]):
                        kasvi(u,v)
                if koodi=="G":
                    es("poster",k,.36,1.86,.22,vaalea)
                    es("sofa",.85,d-2.25,.83,2,vaalea)
            valaisin(r-.56,d-.6)
        else:
            raise ValueError(koodi)
        if koodi in "PBH":
            es("book",.56,3.37,.25,.18,tumma)
            es("poster",k,.38,1.14,.22,vaalea)
        elif koodi in "VSDO":
            es("cup",1.05,2.35,.13,.13,vaalea)
        elif koodi=="Q":
            for j in range(3):
                es("book",.55,1.3+j*.32,.32,.27,[puu,tumma,vaalea][j])
        elif koodi=="G":
            es("poster",r-.19,2.65,.18,1.45,tumma)
    # Käytävän haarat. Ikkunoiden puolella on runsaasti syvyyttä, portailla oma tasanne.
    # Kerroskohtainen siirto tuo käytävään taskuja, mutta saapumispisteet pysyvät.
    puolikas=h/2
    tyyli=rng.randrange(4)
    for puoli,siipi in enumerate(kuvio.split("/")):
        lkm=len(siipi)
        reunat=[0]+[num(w*j/lkm+rng.uniform(-.54,.54)) for j in range(1,lkm)]+[w]
        # Aukio, syvennys, parihuone tai yhtenäinen osastokäytävä.
        depths=[num((h-kaista)/2 - (rng.choice([.75,1.2]) if
            ((tyyli==1 and (i+puoli)%2==0) or (tyyli==2 and i==lkm//2) or
             (tyyli==3 and i in (0,lkm-1))) and h>=18 else 0)) for i in range(lkm)]
        def zz(t):
            return t if puoli==0 else h-t
        sisempi=set()
        yhdista=set()
        for i,koodi in enumerate(siipi):
            if koodi=='B' and min(depths)>=7.05:
                for j in (i+1,i-1):
                    if 0<=j<lkm and siipi[j] in 'LK':
                        sisempi.add(i)
                        yhdista.add(max(i,j))
                        break
        for i,koodi in enumerate(siipi):
            a,b=reunat[i:i+2]
            if i:
                syv=max(depths[i-1],depths[i])
                if i in yhdista:
                    seina(a,zz(0),a,zz(3.84))
                    seina(a,zz(6.53),a,zz(syv))
                elif not sairaala and koodi in "GFS" and siipi[i-1] in "GFS":
                    # Myyntipisteet kiertävä yhtenäinen asiakasreitti.
                    seina(a,zz(0),a,zz(2.86))
                elif tyyli in (0,3) and syv>6.9 and i%2:
                    # Viereiset tilat yhdistävä ovi.
                    seina(a,zz(0),a,zz(syv-3.18))
                    seina(a,zz(syv-1.46),a,zz(syv))
                else:
                    seina(a,zz(0),a,zz(syv))
            tila(koodi,a,b,depths[i],puoli,i,i in sisempi,[reunat[j] for j in yhdista])
        for i,u in enumerate(reunat[1:-1]):
            if i%2!=puoli and tyyli==0:
                continue
            k=kaista/2-.58
            v=puolikas+(k if puoli else -k)
            if i%3==0:
                este("lamp",u,v,.34,.34,valo)
            elif tyyli==2:
                este("plant",u,v,.52,.52,vihrea)
            else:
                este("poster",u,v,.85,.18,tumma)
    if w>=26:
        if tyyli in (1,3):
            # Avokehä saarekkeen ympäri, toinen reitti kummallakin sivulla.
            este("rug",puolikas+w*.14,puolikas,3.5,.79,tumma)
            este("counter",puolikas+w*.14,puolikas,2.36,.64,puu)
            este("book",puolikas+w*.14,puolikas,.28,.21,vaalea)
        elif tyyli==2:
            # Lasiseinämäisen tuulikaapin aukot ovat sivuilla.
            seina(w*.41,puolikas-.42,w*.51,puolikas-.42)
            seina(w*.54,puolikas+.42,w*.62,puolikas+.42)
        else:
            este("rug",w*.48,puolikas,4.7,1.38,tumma)
    ovi_sisalla=piste(1.74,puolikas)
    portaat=piste(w-1.86,puolikas)
    if taso==0:
        este("mat",1.74,puolikas,1.54,1.72,tumma)
        este("plant",.56,puolikas+1.0,.56,.56,vihrea)
        este("lamp",.43,puolikas-.98,.32,.32,valo)
    else:
        este("window",.1,puolikas,.16,2.2,"#9bc4d8")
        este("sofa",.72,puolikas,.86,2.1,vaalea)
    for j in range(6):
        este("mat",w-2.61+.30*j,puolikas,.26,1.78,harmaa if j%2 else vaalea)
    este("lamp",w-.52,puolikas+1.03,.34,.34,valo)
    este("poster",w-.19,puolikas-.72,.17,.58,tumma)
    return dict(id=tunnus,name=nimi+" · "+otsikko,door=ovi,
        size=[h,w] if suunta in (1,3) else [w,h],entry=ovi_sisalla if taso==0 else portaat,
        floor=lattia,walls=seinat,items=esineet,buildingId=avain,level=taso,
        levelLabel=f"{taso+1}. {otsikko}",stairs=portaat,spaces=paikat)

def rakenna():
    kaikki=[]
    for rivi in RESEPTIT.splitlines():
        avain,p,q,nimi,w,h,*tasot=rivi.split("|")
        suunta=sum(map(ord,avain))%4
        for i,rivi in enumerate(tasot):
            kaikki.append(kerros(avain,nimi,[float(p),float(q)],int(w),int(h),i,rivi,suunta))
    return dict(schema=1,id="hki-meilahti12",city="hki",rooms=kaikki)

if __name__=="__main__":
    polku=Path(__file__).with_name("sisat.json")
    koko=rakenna()
    teksti=json.dumps(koko,ensure_ascii=False,separators=(",",":"))+"\n"
    if sys.argv[1:]==["--kirjoita"]:
        polku.write_text(teksti,encoding="utf8")
    elif polku.read_text(encoding="utf8")!=teksti:
        sys.exit("Sisältö ei vastaa reseptejä")
    tasot=koko["rooms"]
    print(len({t['buildingId'] for t in tasot}),"rakennusta,",len(tasot),"tasoa,",
          sum(len(t["spaces"]) for t in tasot),"huonetta,",len(teksti.encode()),"tavua")
