// Jokaisella huoneella on oma kalusteryhmänsä. Ryhmien paikat kiertävät
// pohjan mukaan. Ikkunoita tulee vain julkisivulle, oviaukkoihin jää näkymä.
const scenes={
 advice:['Neuvonta','tiski pääte pari valo'],
 art:['Ateljee','maalaus paperi viher taso'],
 bakery:['Leipätiski','kassa näyttö hylly kahvi'],
 bar:['Baarisaareke','tiski kahvi jakkara valo'],
 bed:['Makuuhuone','sänky kaappi sohva valo'],
 bedroom:['Yöhuone','peti hylly pääte valo'],
 bench:['Työpaja','verstas laatikot taso kaappi'],
 break:['Taukotila','kahvi sohva pari viher'],
 breakfast:['Aamiaishuone','tiski pöytä jakkara kahvi'],
 cafe:['Kahvila','kahvi pöytä pari viher'],
 cinema:['Katsomo','rivi rivi rivi rivi'],
 cloth:['Lankahuone','kangas hylly pöytä näyttö'],
 coffee:['Paahdinhuone','liesi laatikot taso kahvi'],
 counter:['Palvelutiski','tiski pääte kaappi odotus'],
 craft:['Käsityöhuone','kangas ompelu taso valo'],
 dance:['Tanssisali','pari sohva soitin valo'],
 design:['Mallihuone','näyttö paperi pääte viher'],
 dining:['Ruokasali','pöytä pöytä tarjoilu pari'],
 drafting:['Piirtämö','paperi pääte pöytä taso'],
 drape:['Vaatesali','rekki kangas kaappi pari'],
 edit:['Leikkaamo','miksaus pääte sohva teline'],
 file:['Arkisto','arkisto laatikot kaappi hylly'],
 film:['Filmivarasto','teline arkisto kaappi laatikot'],
 florist:['Kukkamyymälä','viher taimi tiski taimi'],
 gallery:['Kuvagalleria','taulu sohva taulu valo'],
 game:['Pelihuone','kortit sohva hylly pari'],
 green:['Viherhuone','viher taimi pari valo'],
 gym:['Liikuntasali','penkki patjat penkki patjat'],
 hobby:['Kerhohuone','malli pöytä viher hylly'],
 kiln:['Lasittamo','liesi taso varasto allas'],
 kitchen:['Keittiö','liesi allas tarjoilu pöytä'],
 laundry:['Pesutupa','allas pesu kori taso'],
 lecture:['Luentosali','pöytä rivi rivi pääte'],
 library:['Kirjasali','hylly hylly luku valo'],
 linen:['Liinavaatteet','kaappi kori kangas pesu'],
 listen:['Kuunteluhuone','sohva soitin teline valo'],
 living:['Olohuone','sohva hylly viher luku'],
 loan:['Lainauspiste','tiski pääte kirjat kori'],
 lobby:['Aula','tiski odotus viher valo'],
 locker:['Pukuhuone','kaappi penkki kaappi kori'],
 lounge:['Oleskelutila','sohva pari lehti valo'],
 makeup:['Pukuhuone','peili kaappi ompelu valo'],
 maps:['Karttakokoelma','kartta kaappi paperi hylly'],
 market:['Myymälä','kassa hylly kori näyttö'],
 meeting:['Kokoushuone','pöytä pari paperi viher'],
 music:['Soittoluokka','soitin rivi paperi teline'],
 nursery:['Lastenhuone','peti kirjat kori malli'],
 office:['Toimisto','pääte arkisto pari valo'],
 oven:['Paistosali','liesi tarjoilu taso varasto'],
 paper:['Paperikauppa','tiski paperi kirjat hylly'],
 photo:['Kuvahuone','allas taso taulu kaappi'],
 plant:['Taimihuone','taimi allas viher taimi'],
 post:['Lajittelu','arkisto kori paperi tiski'],
 poster:['Julistesali','taulu taulu lehti pari'],
 press:['Lehtisali','lehti hylly pari luku'],
 print:['Painosali','verstas paperi kaappi varasto'],
 reading:['Lukuhuone','luku kirjat lehti viher'],
 record:['Levyhyllyt','teline hylly soitin kassa'],
 refresh:['Kioski','kassa tarjoilu kori valo'],
 rehearsal:['Harjoitustila','peili pari soitin valo'],
 repair:['Korjaamo','verstas kaappi laatikot tiski'],
 school:['Luokkahuone','pöytä pääte pöytä kirjat'],
 show:['Näyttelytila','näyttö taulu näyttö pari'],
 sound:['Äänittämö','miksaus soitin rivi teline'],
 sport:['Välinehuone','rekki patjat penkki varasto'],
 stage:['Lavastepaja','kangas laatikot verstas taulu'],
 steam:['Löylyhuone','laude laude liesi valo'],
 stock:['Tavaravarasto','laatikot varasto laatikot kori'],
 storage:['Ullakkovarasto','arkisto rekki laatikot varasto'],
 store:['Tarvikehuone','hylly taso korit laatikot'],
 story:['Satuhuone','sohva kirjat pari valo'],
 studio:['Työhuone','pääte taso hylly valo'],
 study:['Lukusoppi','luku hylly pääte viher'],
 tailor:['Ompelimo','ompelu kangas rekki valo'],
 tea:['Teehuone','kahvi viher pari lehti'],
 ticket:['Lippuluukku','kassa taulu odotus valo'],
 tool:['Työkaluhuone','verstas varasto kaappi kori'],
 twin:['Kahden hengen huone','sänky sänky kaappi valo'],
 wash:['Pesuhuone','allas penkki allas kori']
};
const palettes={
 teal:['#286764','#be8540','#8f5b3c','#97def4'],
 brick:['#944f3a','#cb9651','#7c513a','#ffd092'],
 iron:['#465e6f','#ca7645','#806553','#a9ccea'],
 plum:['#704462','#ba8949','#624039','#ffc68b'],
 honey:['#91612e','#6c9498','#9b603b','#ffd983'],
 spruce:['#3a6250','#b26042','#836248','#d1e5c2']
};
const num=n=>Math.round(n*100)/100;
const seed=key=>Array.from(key).reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,23);
function group(put,kind,x,z,sx,sz,[a,b,oak,glow]){
 const metal='#889398',milk='#e1d8bc',ink='#313e4b',fern='#527650';
 const add=(k,u,v,w,d,t)=>put(k,x+sx*u,z+sz*v,w,d,t);
 const lamp=(u,v)=>add('lamp',u,v,.36,.36,glow);
 const chair=(u,v)=>add('chair',u,v,.53,.54,a);
 const mug=(u,v)=>add('cup',u,v,.14,.14,milk);
 const paper=(u,v)=>add('paper',u,v,.33,.26,milk);
 const book=(u,v,t=b)=>add('book',u,v,.26,.33,t);
 const plant=(u,v,w=.55)=>add('plant',u,v,w,w,fern);
 const box=(u,v,w)=>add('crate',u,v,w,w,oak);
 const cab=(u,v,w,d)=>add('cabinet',u,v,w,d,metal);
 const bar=(u,v,w,d,t=oak)=>add('counter',u,v,w,d,t);
 const table=(u,v,w,d,t=oak)=>add('table',u,v,w,d,t);
 switch(kind){
 case 'tiski':bar(0,.4,2.1,.68);chair(-.4,-.48);paper(.51,.4);break;
 case 'kassa':bar(0,.2,1.95,.74,a);chair(.53,-.59);add('book',-.5,.18,.46,.36,ink);paper(.4,.17);break;
 case 'pääte':add('desk',0,-.4,1.56,.74,oak);chair(.02,.42);mug(.54,-.43);lamp(-.87,.56);break;
 case 'pari':chair(-.62,-.37);chair(.61,-.37);table(0,.55,.76,.56);mug(.19,.55);break;
 case 'valo':lamp(-.76,-.74);plant(.31,-.61,.74);chair(-.55,.53);break;
 case 'maalaus':add('poster',0,-.97,1.72,.17,b);table(.05,0,1.74,.8);add('paper',.05,0,1.18,.55,milk);chair(-.29,.73);break;
 case 'paperi':table(0,-.27,1.98,1);paper(-.45,-.2);paper(.34,-.36);chair(-.24,.65);break;
 case 'viher':plant(-.49,-.52,.95);plant(.55,-.32,.57);lamp(.64,.6);break;
 case 'taso':bar(0,-.56,2.1,.76);add('cabinet',-.73,.38,.58,.95,oak);mug(.64,-.6);break;
 case 'näyttö':table(0,0,1.95,.95,a);book(-.54,0);book(.05,0,milk);book(.59,0,ink);break;
 case 'hylly':add('shelf',0,-.67,2.1,.4,oak);add('shelf',-.85,.29,.41,1.4,oak);break;
 case 'kahvi':table(-.13,-.05,1,.86);chair(.83,-.09);chair(-.18,.76);mug(-.27,-.06);mug(.17,.2);break;
 case 'jakkara':bar(0,-.44,2.05,.58,a);chair(-.61,.33);chair(.61,.33);mug(.62,-.47);break;
 case 'sänky':case 'peti':add('bed',-.35,0,kind==='sänky'?1.35:.94,2.04,a);lamp(.75,-.65);break;
 case 'kaappi':cab(0,-.51,1.95,.63);break;
 case 'sohva':add('sofa',0,-.38,2.04,.89,a);table(.1,.71,1.24,.52);book(-.18,.72);break;
 case 'verstas':bar(0,-.48,2.1,.79,metal);box(.59,.52,.83);chair(-.45,.44);paper(-.57,-.48);break;
 case 'laatikot':box(-.56,-.57,.89);box(.52,-.63,.79);box(-.36,.52,.81);break;
 case 'pöytä':table(0,0,1.75,.8);chair(.31,-.79);chair(-.23,.79);mug(-.47,0);break;
 case 'tarjoilu':bar(0,-.31,2.02,.83,milk);mug(-.71,-.48);mug(-.52,-.48);mug(.43,-.18);mug(.64,-.17);break;
 case 'rivi':case 'odotus':for(const u of [-.69,0,.69])chair(u,0);break;
 case 'kangas':table(0,0,2,.96);for(let j=0;j<4;j++)add('mat',-.75+.5*j,0,.39,.86,[a,milk,b,ink][j]);break;
 case 'liesi':add('stove',-.59,-.43,.82,.79,metal);bar(.5,-.43,.92,.79);break;
 case 'ompelu':add('desk',0,-.37,1.65,.78,oak);chair(.08,.38);add('paper',.45,-.37,.39,.44,b);break;
 case 'soitin':bar(.03,-.41,1.85,.68,ink);add('paper',.03,-.23,1.64,.24,milk);chair(0,.41);break;
 case 'rekki':add('shelf',-.67,0,.41,2,a);add('shelf',.67,0,.41,2,b);break;
 case 'miksaus':add('desk',0,-.33,1.96,.95,ink);chair(-.06,.63);book(.59,-.46);break;
 case 'teline':add('shelf',0,0,1.76,.6,a);break;
 case 'arkisto':cab(-.7,0,.56,1.98);cab(.7,0,.56,1.98);break;
 case 'taimi':plant(-.46,-.41,.82);plant(.56,-.49,.85);plant(.29,.55,.86);plant(-.61,.57,.5);break;
 case 'taulu':add('poster',0,-.92,1.91,.25,b);lamp(-.76,-.33);lamp(.75,-.33);break;
 case 'kortit':table(0,0,1.24,1.2,a);chair(.96,0);chair(-.96,0);paper(0,.29);book(.11,-.18);break;
 case 'penkki':bar(0,-.27,2.06,.5);break;
 case 'patjat':add('mat',-.48,0,.75,2,a);add('mat',.48,0,.75,2,b);break;
 case 'malli':table(0,0,1.95,1.36);add('mat',0,0,1.72,1.1,a);book(.11,0);break;
 case 'varasto':add('shelf',0,-.7,2.1,.54,metal);box(.23,.41,1);break;
 case 'allas':add('sink',0,-.43,1.34,.69,metal);break;
 case 'pesu':cab(-.54,-.55,.88,.77);cab(.51,-.55,.88,.77);break;
 case 'kori':case 'korit':box(-.54,-.41,.79);box(.47,-.44,.85);break;
 case 'luku':chair(-.19,.31);lamp(-.88,-.62);table(.65,.33,.64,.69);book(.63,.34);break;
 case 'kirjat':add('shelf',0,-.71,2,.52,oak);table(.16,.54,1.13,.58);book(.07,.54);break;
 case 'lehti':table(.05,.05,1.59,.91);paper(-.43,0);book(.13,.18);chair(.12,-.79);break;
 case 'peili':bar(0,-.54,1.8,.67,milk);lamp(-.85,.12);lamp(.85,.12);chair(0,.25);break;
 case 'kartta':table(0,0,2,1.23);add('paper',0,0,1.7,1,milk);break;
 case 'laude':bar(0,-.58,2.1,.72);bar(0,.1,2.1,.51,b);break;
 default:throw Error(kind);
 }
}
module.exports={scenes,palettes,num,seed,group};
