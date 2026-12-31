  // Koetien luonnos. Paikat ja teiden taitepisteet metreinä laakson omasta nollasta.
  // Tien varren paikat viittaavat taitepisteisiin, joten risteykseen ei jää rakoa.
  function koeluettelo(){
    const haka=[640,8460],haara=[1580,19020],niemi=[-980,31900],selka=[2540,42700],ranta=[4740,19720];
    return {
      siemen:394117,
      paikat:[
        {id:'laakso',laji:'laakso',nimi:'Laakso',x:0,z:0,r:930},
        {id:'haka',laji:'kyla',nimi:'Lepohaka',p:haka,r:225,tie:'koetie'},
        {id:'haara',laji:'risteys',nimi:'Kahiseva',p:haara,r:75,tie:'koetie'},
        {id:'niemi',laji:'kyla',nimi:'Vaskiainen',p:niemi,r:190,tie:'koetie'},
        {id:'selka',laji:'paa',nimi:'Kaarreselkä',p:selka,r:90,tie:'koetie'},
        {id:'ranta',laji:'paa',nimi:'Kaislampi',p:ranta,r:60,tie:'haara'},
        {id:'selanne',laji:'jarvi',nimi:'Päivänväli',x:-940,z:5670,r:790},
        {id:'sulku',laji:'jarvi',nimi:'Pieniselkä',x:2250,z:14550,r:940},
        {id:'lampi',laji:'jarvi',nimi:'Kaislampi',x:5180,z:19750,r:370},
        {id:'salmi',laji:'jarvi',nimi:'Kellosalmi',x:-2280,z:31400,r:1080},
        {id:'saari',laji:'jarvi',nimi:'Utuvälke',x:3900,z:42520,r:1210}
      ],
      polut:[
        {id:'koetie',nimi:'Koetie',kind:0,w:3.7,pts:[
          [58,930],[38,1160],[115,1430],[310,1690],[380,2020],[275,2470],[-130,2830],[-270,3240],[-165,3650],[150,4010],
          [230,4740],[-20,5380],[-10,5860],[195,6340],[165,6960],[580,7610],haka,[420,9230],[-180,9680],[-390,10350],
          [-240,11240],[280,11780],[870,12060],[1220,12540],[1430,13220],[1090,14100],[1190,14650],[980,15080],[825,15800],
          [1170,16520],[1880,17090],[2050,17700],[1680,18460],haara,[1610,19740],[1940,20560],[1820,21290],[1100,21860],
          [740,22400],[320,23600],[-700,24440],[-1040,25150],[-690,25900],[-1130,26800],[-1280,27800],[-880,28340],
          [-240,28700],[140,29500],[-140,30300],[-900,31010],niemi,[-1160,32520],[-1070,33400],[-350,34000],[570,34480],
          [980,35140],[850,35810],[380,36780],[690,37600],[760,38540],[1450,39180],[2310,39400],[2890,40100],[2950,41000],
          [2340,41800],[2410,42320],selka
        ]},
        {id:'haara',nimi:'Kaislankuja',kind:2,w:1.95,pts:[
          haara,[1770,19020],[1950,19080],[2130,19220],[2320,19210],[2520,19050],[2700,19020],[2900,19110],
          [3020,19380],[3300,19460],[3440,19390],[3650,19170],[3930,19160],[4180,19420],[4380,19550],[4550,19570],ranta
        ]}
      ]
    };
  }
