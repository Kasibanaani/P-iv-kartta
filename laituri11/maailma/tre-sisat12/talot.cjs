'use strict';
// Fiktiiviset rakennukset ja pelimaailman julkisivuankkurit. Koordinaatit ovat
// kaupungin metrejä. Avain, kerrostunnus ja pohja eivät riipu taulukon järjestyksestä.
// Kussakin rivissä on kerros, lyhyt nimi, materiaali, pohja ja huoneiden käyttötavat.
const talot = [
 ['kudelma','Kauppahuone Kudelma',[-515.5,335.5],[37,32],'teal',[
  [0,'Kauppakäytävä','tile','C','market florist bakery cafe counter'],
  [1,'Kangastori','wood','E','drape cloth tailor stock show'],
  [2,'Kodinosasto','carpet','A','bed living nursery kitchen advice'],
  [3,'Kattobistro','tile','G','dining kitchen lounge']]],
 ['viila','Konepaja Viila',[424.5,357.5],[34,30],'iron',[
  [0,'Kokoonpanohalli','concrete','G','bench tool stock'],
  [1,'Puusepät','wood','A','bench store repair design tool'],
  [2,'Malliverstas','concrete','D','show bench design drafting'],
  [3,'Suunnittelu','carpet','B','drafting office meeting file print break']]],
 ['sarka','Asuintalo Sarka',[4.5,194.5],[32,29],'brick',[
  [0,'Yhteistupa','tile','D','laundry locker living kitchen'],
  [1,'Päätykoti','wood','A','bed study kitchen nursery living'],
  [2,'Opiskelijakoti','wood','B','study bedroom kitchen bedroom studio lounge'],
  [3,'Viherhuoneisto','tile','E','living green bed kitchen plant'],
  [4,'Ullakkokerho','wood','C','game hobby storage lounge craft']]],
 ['kajastus','Elokuvatalo Kajastus',[766.5,210.5],[36,32],'plum',[
  [0,'Lippuaula','tile','C','ticket poster cafe lounge locker'],
  [1,'Suuri sali','carpet','G','cinema sound refresh'],
  [2,'Leikkaamot','carpet','B','edit studio sound photo film break'],
  [3,'Elokuva-arkisto','wood','E','poster file film reading show']]],
 ['paviljonki','Sorin tanssipaviljonki',[181.5,762.5],[33,26],'honey',[
  [0,'Ravintola','wood','E','dining kitchen cafe locker bar'],
  [1,'Parketti','wood','G','dance music lounge'],
  [2,'Puvusto','carpet','A','cloth tailor drape makeup rehearsal']]],
 ['kuulas','Kansanopisto Kuulas',[590.5,685.5],[38,36],'spruce',[
  [0,'Opintoneuvonta','tile','F','advice reading file cafe market office locker'],
  [1,'Luokkasiipi','wood','B','school school study meeting reading print'],
  [2,'Taideopetus','concrete','D','art kiln craft wash'],
  [3,'Äänistudiot','carpet','A','music sound edit rehearsal studio'],
  [4,'Luentosali','wood','G','lecture stage study']]],
 ['kide','Kidekirjasto',[1468.5,365.5],[35,31],'teal',[
  [0,'Lainaussali','tile','E','library lounge press advice loan'],
  [1,'Lastenosasto','carpet','C','nursery hobby story game library'],
  [2,'Kartat ja lehdet','wood','B','maps press reading file drafting reading'],
  [3,'Äänikirjat','carpet','D','listen edit record studio'],
  [4,'Hiljainen kerros','wood','A','library study reading study library']]],
 ['aalto','Käsityötalo Aalto',[-72.5,469.5],[31,27],'honey',[
  [0,'Painokauppa','wood','A','paper print bench counter show'],
  [1,'Grafiikkapajat','concrete','B','print wash photo art store bench'],
  [2,'Näyttely','wood','E','gallery gallery poster reading art']]],
 ['kaari','Liikuntatalo Kaari',[986.5,385.5],[39,34],'spruce',[
  [0,'Välinevuokraamo','tile','C','advice sport repair cafe locker'],
  [1,'Liikuntasali','wood','G','gym locker wash'],
  [2,'Pelihuoneet','tile','D','game sport rehearsal break'],
  [3,'Saunaosasto','tile','E','wash steam locker lounge tea']]],
 ['lyhty','Matkakoti Lyhty',[420.5,115.5],[30,32],'plum',[
  [0,'Vastaanotto','tile','C','lobby locker lounge breakfast kitchen'],
  [1,'Yhden hengen siipi','carpet','B','bedroom bed bedroom linen bed bedroom'],
  [2,'Perhehuoneet','wood','D','twin nursery twin living'],
  [3,'Retkeilymaja','wood','A','twin kitchen study twin laundry'],
  [4,'Ullakkosviitti','carpet','E','bed living study green dining']]],
 ['sillake','Osuuskonttori Sillake',[-244.5,1078.5],[32,27],'iron',[
  [0,'Asiointisali','tile','D','counter advice office lobby'],
  [1,'Kirjeenvaihto','concrete','B','post file print office store break'],
  [2,'Hallinto','carpet','A','meeting file office study lounge']]],
 ['tahka','Leipomo Tähkä',[1268.5,573.5],[34,31],'brick',[
  [0,'Myymälähalli','tile','E','bakery market tea cafe counter'],
  [1,'Taikinaosasto','concrete','G','oven wash stock'],
  [2,'Koekeittiöt','tile','B','kitchen oven store dining kitchen school'],
  [3,'Kahvipaahtimo','wood','D','coffee cafe tea stock']]]
];
// Pienet kivijalkatilat. P = kaksi peräkkäistä, Y = kaksi takahuonetta,
// L = sivuhuoneet ja etusali, U = yksittäinen huone ja valoa rajaava seinäke.
const pienet = [
 ['filmipaja','Pimiö Välke',[-318.5,154.5],[11,17],'iron','concrete','P','photo film'],
 ['solki','Suutari Solki',[-432.5,521.5],[10,9],'honey','wood','U','repair'],
 ['nuotti','Nuottivarasto',[-75.5,151.5],[16,18],'plum','wood','Y','music file paper'],
 ['suksi','Suksihuolto',[-506.5,739.5],[12,18],'spruce','concrete','P','sport tool'],
 ['kivi','Kivipaino',[-118.5,929.5],[18,16],'brick','concrete','Y','print wash poster'],
 ['kyna','Kirjoituskonekorjaamo',[39.5,540.5],[11,10],'iron','wood','U','bench'],
 ['kehra','Lankapuoti Kehrä',[118.5,392.5],[14,19],'brick','wood','L','cloth tailor'],
 ['kisko','Pienoismallikerho',[186.5,142.5],[17,17],'teal','wood','Y','hobby bench show'],
 ['sauna','Korttelisauna',[76.5,1012.5],[16,19],'honey','tile','Y','steam wash locker'],
 ['pesula','Itsepalvelupesula',[395.5,560.5],[11,13],'teal','tile','U','laundry'],
 ['poljin','Pyöräverstas Poljin',[503.5,158.5],[13,18],'iron','concrete','L','tool repair'],
 ['tiima','Kellosepän liike',[344.5,772.5],[10,17],'honey','wood','P','bench show'],
 ['savi','Savityöhuone',[626.5,371.5],[17,18],'brick','tile','Y','kiln wash craft'],
 ['rulla','Kasettikauppa Rulla',[822.5,333.5],[13,16],'plum','carpet','P','listen record'],
 ['kulho','Keittola Kulho',[991.5,92.5],[14,18],'spruce','tile','L','kitchen dining'],
 ['kukka','Kukkakioski',[791.5,627.5],[9,9],'spruce','tile','U','florist'],
 ['kahvi','Paahtimon maistamo',[1120.5,610.5],[10,16],'honey','wood','P','coffee tea'],
 ['valssi','Harmonikkahuone',[968.5,1084.5],[12,10],'plum','wood','U','rehearsal'],
 ['raami','Kehystämö Raami',[1356.5,159.5],[14,17],'iron','wood','L','bench gallery'],
 ['pirta','Kutomokerho Pirta',[1659.5,54.5],[16,19],'teal','wood','Y','drape cloth craft'],
 ['vaate','Pukuvuokraamo',[1586.5,465.5],[11,18],'plum','carpet','P','makeup drape'],
 ['pallo','Pöytäpelikellari',[1340.5,419.5],[18,17],'spruce','carpet','Y','game hobby refresh'],
 ['liima','Kirjansitomo',[1600.5,1071.5],[13,17],'brick','concrete','L','paper craft'],
 ['kirje','Postikorttikioski',[1452.5,1183.5],[9,10],'teal','tile','U','post']
];
module.exports={talot,pienet};
