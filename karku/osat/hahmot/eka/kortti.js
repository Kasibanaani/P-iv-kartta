  // Ensimmäinen hahmo. Luvut ovat Emilin kokeilemaa tuntumaa: niitä ei muuteta ilman hänen pyyntöään.
  Hahmot.eka={
    tunnus:'eka',
    // Luiden pituudet, kun koko on 1. Vaatteet (ulkonako.js) on muotoiltu näihin mittoihin.
    koko:1.2,mitat:{neck:.17,shoulder:.15,torso:.36,hip:.085,upper:.215,fore:.225,thigh:.31,shin:.32},
    varit:{hood:0xebaf49,seam:0xc4812f,dark:0x9a5a26,jeans:0x4a5f86,knee:0x5a7199,cuff:0x8096b8,shoe:0xc8473a,sole:0xf4f0e4,
      skin:0xeeb68a,cheek:0xe39a72,lip:0xb8604c,hair:0x4a2c22,hat:0xb64d29,brim:0x82311f,eye:0x2a2430,pack:0x50645c,strap:0x3a4642,wood:0xd3a062,grip:0x3a3038},
    // Metriä sekunnissa. vauhtiin, seis ja kaannos kertovat, kuinka nopeasti hahmo vastaa.
    liike:{kavely:2.1,juoksu:5.7,vauhtiin:10,seis:13,kaannos:11},
    // Kertoimia: 1 on nykyinen. toipuminen on osuus voimista sekunnissa.
    voimat:{isku:1,vahinko:1,toipuminen:.045},
    taidot:{liidin:true},
    // Vasen isku on oikean peilikuva, ellei kortissa ole omaa.
    iskut:{
      oikea:{wind:.165,cycle:.47,keys:[[0,0],[.05,.080],[.125,.110],[.180,.222],[.34,.282],[.50,.47]],on:.120,off:.205,len:.50,push:6.6,lift:2.8,good:2,weak:1},
      nousu:{wind:.21,cycle:.56,keys:[[0,0],[.06,.066],[.145,.095],[.215,.262],[.36,.377],[.56,.56]],on:.140,off:.250,len:.56,push:4.8,lift:7.8,good:3,weak:1},
      lasku:{wind:.175,cycle:.47,keys:[[0,0],[.06,.056],[.155,.080],[.215,.230],[.36,.320],[.54,.47]],on:.150,off:.245,len:.54,push:3.8,lift:2.0,good:4,weak:2},
      pyorre:{wind:.68,cycle:1.2,keys:[[0,0],[.10,.126],[.24,.19],[.50,.72],[.58,.92],[.78,.984],[1.0,1.2]],on:.28,off:.59,len:1.0,push:9,lift:3.8,good:3,weak:1}
    }
  };
