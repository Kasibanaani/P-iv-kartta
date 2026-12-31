  /* Moottoripyörä. Kaikki sen ajoluvut ovat tässä. Uusi ajoneuvo = uusi tiedosto samoilla kentillä.
     Luvut ovat Karkun commitista d4c9bcf ja Emilin hyväksymää tuntumaa: testit/vartio.cjs vahtii niitä. */
  Ajoneuvot.pyora={
    nimi:'Moottoripyörä',
    // Kiloa kuskeineen, ja törmäyskapseli: puolet pituudesta ja säde metreinä.
    paino:290,kapseli:{puoli:.72,sade:.40},
    // Huiput m/s: asfaltti 180, hiekkatie 140 ja pelto 110 km/h.
    huippu:{tie:50.02,hiekka:38.9,pelto:30.6,taakse:2.4},
    // Veto paikaltaan ja huipussa m/s², käyrän jyrkkyys ja pidon osuus.
    veto:{alku:15,loppu:5,kayra:.75,pohja:.55,pito:.45,moottorijarru:-6.2,vaste:11},
    jarru:{pito:13.5,pohja:1.2},
    ohjaus:{vaste:15,hidas:3.2,raja:3.3},
    kallistus:{hidas:.16,nopea:.76,vauhti:15,vaste:8.6,hidastuu:2,nakyva:.50,nakyvaVaste:6.5},
    kaarre:1.95,
    pito:{raja:25.5,jarrussa:13,kaasulla:4},
    // kulma: perän suurin kulma (rad) hitaasti ja lujaa. sivu ja vauhti: luisu ulos ja vauhdin menetys. kaanto: paljonko kääntyminen tiukkenee.
    sladi:{kulma:[.74,.46],pehmea:.10,sivu:[4,.10],vauhti:[.6,.05],kaanto:.28},
    // Kohtisuora vauhti m/s, josta kaadutaan: kaide, pehmeä este, muu este, toisen kuskin kylki ja perä.
    kestaa:{kaide:12.5,pehmea:16,muu:9.6,kylki:6.4,pera:10.5},
    // osuma: mistä kohdista (eteen, taakse) ja kuinka leveästi esteisiin osutaan. keula: keulimisen määrä. horju: kuinka paljon osuma horjuttaa.
    osuma:{eteen:.80,taakse:-.42,sade:.33},keula:1,horju:1,liidin:true,
    // Bottien rohkeus mutkassa ja lisäväli toiseen kuskiin. keho: kuskin nivelet kyydissä, null on pyörän asento (peli.js, riding).
    botti:{pito:1,tila:0},keho:null
  };
