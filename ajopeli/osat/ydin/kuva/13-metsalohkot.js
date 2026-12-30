  /* ---- Metsälohkot: kaukainen metsä yhdellä piirtokutsulla lohkoa kohti ---- */
  const patch=128;
  function woodsOf(trees,distantTree,simple){
  const groves=new Map();
  for(const t of trees){const i=floor((t.x-X0)/patch),j=floor((t.z-Z0)/patch),k=i*64+j;let g=groves.get(k);if(!g)groves.set(k,g={x:X0+(i+.5)*patch,z:Z0+(j+.5)*patch,list:[],low:1e9,high:-1e9});g.list.push(t);g.low=min(g.low,t.y);g.high=max(g.high,t.y+t.h)}
  const bakeGrove=(g,size,draw)=>{const s=sheet();s.shine=()=>.01;for(const t of g.list)if(t.k<3)draw(s,t);g.y=(g.low+g.high)/2;g.r=hypot(size*.71,(g.high-g.low)/2);g.size=size;g.model=model(s)};
  const tracts=new Map(),halves=new Map();
  for(const [k,g] of groves){
    bakeGrove(g,patch,(s,t)=>distantTree(s,t.k,t.i,[t.x,t.y,t.z],t.h,(t.a*7)%1));
    // Lohkot 128 m → 256 m → 512 m: kauempana sama metsä tulee harvemmalla piirtokutsulla.
    const m=floor(k/64/2)*64+floor(k%64/2);let h=halves.get(m);if(!h)halves.set(m,h={x:X0+(floor(k/64/2)+.5)*patch*2,z:Z0+(floor(k%64/2)+.5)*patch*2,list:[],parts:[],low:1e9,high:-1e9});h.list.push(...g.list);h.parts.push(g);h.low=min(h.low,g.low);h.high=max(h.high,g.high);
    const i=floor(k/64/4),j=floor(k%64/4),q=i*64+j;let u=tracts.get(q);if(!u)tracts.set(q,u={x:X0+(i+.5)*patch*4,z:Z0+(j+.5)*patch*4,list:[],parts:[],low:1e9,high:-1e9});
    u.list.push(...g.list);if(!u.parts.includes(h))u.parts.push(h);u.low=min(u.low,g.low);u.high=max(u.high,g.high);
  }
  for(const h of halves.values())bakeGrove(h,patch*2,(s,t)=>distantTree(s,t.k,t.i,[t.x,t.y,t.z],t.h,(t.a*7)%1));
  for(const u of tracts.values()){let n=0;bakeGrove(u,patch*4,(s,t)=>{if(n++%5<3)simple(s,t.k,[t.x,t.y,t.z],t.h*1.1,(t.a*7)%1)})}
  return {groves,tracts};
  }
  const {tracts,groves}=woodsOf(Maa.trees,LUONTO.kaukopuu,LUONTO.kaukometsa),wires=wiresOf(Maa.poles,LUONTO.johto),post=things.reunapaalu,meadow=new Map();
  const skies=skiesOf(panorama,hours),roofs=roofsOf(dome,hours),ground=groundOf(Maa.trees,Maa.blocks,Maa.poles,Maa.props,LUONTO.varjo);
