  // Näkyvä aurinko laskee solan viereen. Maaston maalausvalo tulee samasta suunnasta korkeammalta.
  const sun=unit([-.50,.115,.86]),lamp=unit([-.56,.60,.57]);

  /* ---- WebGL 2 ---- */
  const glsl=v=>'vec3('+v.map(n=>n.toFixed(5)).join(',')+')';
  const sideways=unit(cross(lamp,Y)),upward=cross(sideways,lamp);
  const head=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
uniform vec3 eye;uniform mat3 view;uniform vec2 lens;uniform float clock;
uniform float air;uniform vec4 mood;uniform vec3 MIST,GLOW,KEY,lampP,lampD;uniform vec4 spot[4];
${iso?`#define ISO
uniform vec2 origo,sijainti;
uniform sampler2D pohja,laaksoraja;
bool vanha(vec2 uv){
  return all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.)))&&textureLod(laaksoraja,uv,0.).r>.999;
}
// 8 × 8 vaihtuvaa palaa. Pinta toistuu vain tekstuurimuistissa.
// Kuosin vaihe pidetään pienenä myös hyvin kaukana laaksosta.
vec2 kuvio(vec2 p){return p+mod(origo,10000.);}
vec2 ruutu(vec2 p){return (p+mod(origo,2048.))/2048.;}
float vaihtuu(vec2 p){return 1.-smoothstep(480.,650.,distance(p,eye.xz));}
`:''}const vec3 SUN=${glsl(sun)},LAMP=${glsl(lamp)};
vec3 rim(vec2 d){float s=max(dot(normalize(d),normalize(SUN.xz)),0.);return mix(MIST,GLOW,.92*s*s*s*s+.10*s);}
`;
  const place=`
vec4 place(vec3 q){vec3 c=view*(q-eye);return vec4(c.xy*lens,1.000015*c.z-.24,c.z);}
vec4 mist(vec3 q){
  vec3 d=q-eye;float l=length(d);
  float low=exp(-max(q.y-5.,0.)*.055)*(1.-exp(-l*.0024))*.50*air;l*=air;
  float all=1.-exp(-l*(.00036+.00026*mood.x)-l*l*.00000022);
  return vec4(rim(d.xz),clamp(1.-(1.-low)*(1.-all),0.,.985));
}
`;
  // Sama teksti käännetään vain kerran: ajat jakavat ohjelmat, joissa ei ole eroa.
  const ready=new Map();
  function program(vert,frag){
    const key=vert+'|'+frag;if(ready.has(key))return ready.get(key);
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,head+src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p));
    const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;
    for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}
    const made={p,u};ready.set(key,made);return made;
  }
  function texture(w,h,data,o={}){
    const t=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,o.inner||gl.RGBA8,w,h,0,o.format||gl.RGBA,o.type||gl.UNSIGNED_BYTE,data);
    const wrap=o.clamp?gl.CLAMP_TO_EDGE:gl.REPEAT;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,o.round?gl.REPEAT:wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.plain?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
    if(!o.plain)gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }
  const sharp=gl.getExtension('EXT_texture_filter_anisotropic');
  const {X0,Z0,X1,Z1}=maps,mapScale='vec2('+(1/(X1-X0)).toFixed(8)+','+(1/(Z1-Z0)).toFixed(8)+')',mapFrom='vec2('+X0.toFixed(1)+','+Z0.toFixed(1)+')';
  const attributes=`
layout(location=0) in vec3 at;layout(location=1) in vec4 dir;layout(location=2) in vec4 paint;
layout(location=3) in vec4 m0;layout(location=4) in vec4 m1;layout(location=5) in vec4 m2;layout(location=6) in vec4 mark;
// Karkeamman mallin lähin kohta: tarkka puu liukuu siihen etäisyyden mukaan, joten vaihto ei näy.
layout(location=7) in vec4 toAt;layout(location=8) in vec3 toDir;layout(location=9) in vec3 toHue;uniform float near1;
`;
  const hex=n=>'vec3('+[16,8,0].map(s=>((n>>s&255)/255).toFixed(3)).join(',')+')';
  // Sarja A: zombien paidat 0–7, autot 8–12, talot 13–16, hiukkaset 17–24, veri 25–26. B housut, C iho.
  const dyes=(autot,talot)=>({A:[0x8f4a42,0x6f7f86,0xb99a5c,0x59705c,0x7d5f86,0xc9bfa8,0x44566e,0xa2603a, ...autot, ...talot, 0xcfa673,0x8a7f8c,0xbfa9a4,0x43313f,0xff9a3c,0xffe08a,0xfff6e0,0x9db7c4, 0xa3141f,0x5f0f1a],
    B:[0x3d4254,0x4e4640,0x32414a,0x5b5148,0x2f3346,0x6a5a4c,0x3b3a45,0x45505a],C:[0x9aa37c,0x8d9a86,0xa7a07a,0x7f8f7c,0x94957a,0x8a8f90,0xa2996f,0x86977f]});

  /* ---- Ohjelmat ajan väreillä ----
     V, L ja T ovat ajan valo, luonto ja talot (osat/ajat/<aika>/). Piirtotapa on kaikille ajoille sama, vain värit vaihtuvat. */
  function ohjelmat(V,L,T){
  const n=v=>v.toFixed(5),c=(v,t)=>Array.isArray(v[0])?'mix('+glsl(v[0])+','+glsl(v[1])+','+t+')':glsl(v);
  const savy=q=>'mix(c,vec3(g),'+n(q.harmaus)+')*'+c(q.kerroin)+(q.lisa?'+'+c(q.lisa):'');
  const H=V.hetket,S=V.savy,m=L.varit.maa,t=L.varit.tie;
  // Sävyt ovat valmiita ruudun värejä iltaruskossa. Ilta ja yö värjäävät ne yhdessä paikassa.
  const tone=`
vec3 grade(vec3 c){
${S.paiva?'  {float g=dot(c,vec3(.32,.46,.22));c='+savy(S.paiva)+';}\n':''}  float g=dot(c,vec3(.32,.46,.22));
  vec3 d=${savy(S.hamara)},k=${savy(S.yo)};
  return mood.x<.5?mix(c,d,mood.x*2.):mix(d,k,mood.x*2.-1.);
}
// Ajovalo on kaksi selvärajaista keilaa, katuvalot ja tynnyrit kaksi rengasta.
vec3 lights(vec3 P,vec3 n,float wrapped){
  vec3 d=P-lampP;float l=length(d);d/=max(l,.01);
  float c=dot(d,lampD),face=mix(max(dot(n,-d),0.),1.,wrapped);
  float s=(smoothstep(.880,.905,c)*.34+smoothstep(.962,.972,c)*.62)*(1.-smoothstep(26.,96.,l))*smoothstep(.2,1.4,l)*face*mood.z;
  vec3 o=vec3(1.,.90,.66)*s*1.25;
  for(int i=0;i<4;i++){
    vec3 e=spot[i].xyz-P;float r=length(e)/abs(spot[i].w),f=mix(max(dot(n,normalize(e)),0.),1.,wrapped*.7);
    float k=(smoothstep(1.,.93,r)*.30+smoothstep(.56,.50,r)*.42)*f*mood.y;
    o+=(spot[i].w<0.?vec3(1.,.55,.20):vec3(1.,.80,.46))*k;
  }
  return o;
}
`;
  /* ---- Maasto ---- */
  const landProgram=program(place+`
uniform vec4 tile;uniform vec2 fade;
layout(location=0) in vec2 at;layout(location=1) in vec2 high;layout(location=2) in vec4 dir;
out vec3 P,N;out vec4 F;
void main(){
  vec2 q=tile.xy+at*tile.z;
  float d=distance(q,eye.xz),t=clamp((d-fade.x)*fade.y,0.,1.);
  P=vec3(q.x,mix(high.x,high.y,t),q.y);N=dir.xyz;F=mist(P);gl_Position=place(P);
}`,tone+`
in vec3 P,N;in vec4 F;out vec4 o;
uniform sampler2D grain,ground,cover;uniform sampler2DShadow veil;uniform vec4 under;uniform vec3 center;
const vec3 A=${glsl(sideways)},B=${glsl(upward)};
void main(){
  vec3 n=normalize(N);vec2 q=P.xz;
#ifdef ISO
  q=kuvio(q);
#endif
  float d=gl_FragCoord.w>0.?1./gl_FragCoord.w:1.,near=1./(1.+d*.022);
  vec4 broad=texture(grain,q*.0031),wide=texture(grain,q*vec2(.021,.0165)),fine=texture(grain,vec2(q.x*.17+q.y*.03,q.y*.13-q.x*.02)),tiny=texture(grain,vec2(q.x*.71+q.y*.08,q.y*.55));
  vec2 uv=(q-${mapFrom})*${mapScale};
#ifdef ISO
  uv=(P.xz+origo-${mapFrom})*${mapScale};
#endif

  bool inside=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))>.004;
#ifdef ISO
  inside=inside&&vanha(uv);
  // Kaukaiset harjut rikkovat lähikuvion toiston myös tunturilta katsottaessa.
  vec4 harju=texture(grain,mat2(.0004,.0003,-.0003,.0004)*q);
  broad=mix(broad,harju,smoothstep(300.,1050.,d));
#endif
  vec4 g=inside?texture(ground,uv):vec4(1.,0.,0.,1.),k=inside?texture(cover,uv):vec4(0.);
  float steep=n.y+(fine.z-.5)*.16+(wide.z-.5)*.20;
  // Kartan ulkopuolella metsä on maalattu rinteisiin.
  float far=smoothstep(.46,.52,broad.z*.55+wide.z*.45+.10*(n.y-.6))*(1.-smoothstep(200.,265.,P.y+60.*(broad.z-.5)))*smoothstep(.40,.62,n.y);
#ifdef ISO
  far=smoothstep(.36,.64,broad.z*.85+wide.z*.15)*(1.-smoothstep(180.,260.,P.y));
#endif
  if(!inside)k.b=far;
#ifdef ISO
  vec4 paikka=texture(pohja,ruutu(P.xz));
  float osuus=paikka.r>0.?vaihtuu(P.xz):0.,suo=paikka.a*osuus;
  if(!inside){
    k.gb=mix(vec2(0.,far),paikka.gb,osuus);
    g.r=mix(1.,paikka.r,osuus);
  }else suo=0.;
#endif
  // Muodot liioitellaan: poikkeama tasaisesta ratkaisee sävyn. Sivellinvedot rikkovat rajan.
  vec3 m=normalize(n+(n-vec3(0.,1.,0.))*vec3(1.15,.2,1.15));
  float lit=smoothstep(.46,.60,g.r);
  vec3 r=P-center;vec2 s=vec2(dot(r,A),dot(r,B));
  if(max(abs(s.x),abs(s.y))<2.9)lit*=texture(veil,vec3(s/5.8+.5,clamp(.5-dot(r,LAMP)/9.-.004,0.,.999)));
  vec2 e=${iso?'P.xz':'q'}-under.xy;lit*=1.-under.w*exp(-dot(e,e)*under.z);
  float l=dot(m,LAMP)+dot((wide.xy-.5)*.26+(fine.xy-.5)*(.10+.42*near)+(tiny.xy-.5)*.34*near*near,vec2(-.55,.62))-smoothstep(.54,.72,fine.z*.6+wide.z*.4)*(.05+.09*near);
  float soft=.050+d*.00016;
  float hi=smoothstep(.50-soft,.50+soft,l)*lit,mid=smoothstep(.23-soft,.23+soft,l)*mix(.62,1.,lit);
  // Maalajien kolme sävyä: valo, puolivalo ja varjo.
  float dry=smoothstep(.44,.52,broad.z*.6+wide.z*.4);
  vec3 L=mix(${c(m.niitty.valo[0])},${c(m.niitty.valo[1])},dry),M=mix(${c(m.niitty.puoli[0])},${c(m.niitty.puoli[1])},dry),D=mix(${c(m.niitty.varjo[0])},${c(m.niitty.varjo[1])},dry);
  float edge=(fine.z-.5)*.55+(tiny.z-.5)*.35*near;
  float w=smoothstep(.42,.54,k.b+edge*.6);
  L=mix(L,${c(m.metsa.valo)},w);M=mix(M,${c(m.metsa.puoli)},w);D=mix(D,${c(m.metsa.varjo)},w);
  if(!inside||d>330.){float t=w*smoothstep(250.,420.,d);float c=step(.5,texture(grain,q*vec2(.046,.032)).z);
#ifdef ISO
    c=mix(c,harju.z,smoothstep(330.,720.,d));
#endif
    L=mix(L,mix(${c(m.kaukometsa.valo[0])},${c(m.kaukometsa.valo[1])},c),t);M=mix(M,mix(${c(m.kaukometsa.puoli[0])},${c(m.kaukometsa.puoli[1])},c),t);D=mix(D,${c(m.kaukometsa.varjo)},t);}
  float c=smoothstep(.45,.55,k.g+edge*.5),row=smoothstep(-.25,.25,sin(q.x*2.05+q.y*.35+wide.z*2.)+(tiny.z-.5)*.9);
  float rows=mix(.55,row,near);
  L=mix(L,mix(${c(m.pelto.valo[0])},${c(m.pelto.valo[1])},rows),c);M=mix(M,mix(${c(m.pelto.puoli[0])},${c(m.pelto.puoli[1])},rows),c);D=mix(D,${c(m.pelto.varjo)},c);
  float a=smoothstep(.40,.56,k.a+edge*.7);
  L=mix(L,${c(m.sora.valo)},a);M=mix(M,${c(m.sora.puoli)},a);D=mix(D,${c(m.sora.varjo)},a);
  float t=smoothstep(.40,.56,k.r+edge*.62);
  L=mix(L,${c(m.tienpohja.valo)},t);M=mix(M,${c(m.tienpohja.puoli)},t);D=mix(D,${c(m.tienpohja.varjo)},t);
#ifdef ISO
  float rahka=smoothstep(.38,.80,suo+edge*.6);
  L=mix(L,vec3(.81,.54,.28),rahka);M=mix(M,vec3(.55,.39,.29),rahka);D=mix(D,vec3(.25,.29,.32),rahka);
#endif
  // Kallio lohkeaa jyrkänteessä, laella on lunta.
  float bare=smoothstep(.70,.655,steep);
  if(bare>0.){
    float mip=clamp(log2(d*.045),0.,6.);
    // Kolme mittakaavaa eri suuntiin: kuvio ei toistu ruudukkona kaukaisessa seinämässä.
    vec2 wall=vec2(P.x-P.z*.8,P.y*1.5)+(broad.xy-.5)*34.,lean=mat2(.83,.56,-.56,.83)*wall;float close=smoothstep(420.,120.,d);
    float crag=mix(.5,textureLod(grain,wall*.041,mip).z,close)*.62+textureLod(grain,lean*.0127,mip*.6).z*.42+textureLod(grain,wall.yx*vec2(.0052,.0031),0.).z*.18;
    float face=smoothstep(.55,.62,crag+.30*(l-.25));
    L=mix(L,mix(${c(m.kallio.valo[0])},${c(m.kallio.valo[1])},face),bare);M=mix(M,mix(${c(m.kallio.puoli[0])},${c(m.kallio.puoli[1])},face),bare);D=mix(D,mix(${c(m.kallio.varjo[0])},${c(m.kallio.varjo[1])},face),bare);
  }
#ifndef ISO
  float snow=smoothstep(372.,390.,P.y+70.*(broad.z-.5)+34.*(wide.z-.5))*smoothstep(.45,.60,steep);
  L=mix(L,${c(m.lumi.valo)},snow);M=mix(M,${c(m.lumi.puoli)},snow);D=mix(D,${c(m.lumi.varjo)},snow);
#endif
  vec3 u=mix(mix(D,M,mid),L,hi);
#ifdef ISO
  u=mix(u,mix(vec3(.40,.34,.36),vec3(.75,.53,.35),harju.z),smoothstep(600.,1800.,d)*.33);
#endif
  // Lyhyet ruohonvedot antavat vauhdille vastinpinnan.
  float dash=smoothstep(.63,.69,tiny.z)*near*(1.-bare)*(1.-t*.6);
  u=mix(u,mix(D,L,hi*.7+.15),dash*.42);
  u*=1.-.20*smoothstep(.08,.30,g.g)*(1.-hi*.5);
  u=grade(u)+mix(M,L,.55)*lights(P,n,.35);
  o=vec4(mix(u,F.rgb,F.a),1.);
}`);

  /* ---- Tie: oma terävä nauha maan päällä ---- */
  const roadProgram=program(place+`
layout(location=0) in vec3 at;layout(location=1) in vec4 b;out vec3 P;out vec4 T,F;
void main(){P=at;
#ifdef ISO
  P.xz+=sijainti;
#endif
  T=b;F=mist(P);gl_Position=place(P);gl_Position.z-=.24*(.03/max(gl_Position.w,1.)+.0125)*(1.+.12*b.w);}`,tone+`
in vec3 P;in vec4 T,F;out vec4 o;uniform sampler2D grain,ground;uniform sampler2DShadow veil;uniform vec4 under;uniform vec3 center;
const vec3 A=${glsl(sideways)},B=${glsl(upward)};
float line(float x,float w){float f=fwidth(x)*.75+.004;return smoothstep(w+f,w-f,abs(x))*min(1.,w/f*.9+.25);}
void main(){
  float a=T.x,s=T.y,w=T.z,kind=T.w,u=abs(a);vec2 q=P.xz;
#ifdef ISO
  q=kuvio(q);
#endif
  float d=1./gl_FragCoord.w,near=1./(1.+d*.03);
  vec4 wide=texture(grain,q*.017),fine=texture(grain,q*.13),tiny=texture(grain,q*.63);
  float rag=(fine.z-.5)*.62+(tiny.z-.5)*.30;
  bool walk=u>w;
  if(kind<.5&&u>w-.12+rag*.55)discard;
  if(kind>.5&&u>w+2.05+rag*.25)discard;
#ifdef ISO
  if(kind>2.5){if(u<w-.18+rag*.55)kind=0.;else if(u>w+.95+rag*.75)discard;}
  else if(kind>1.5&&u>w+.48+rag*.75)discard;
#endif
  vec2 uv=(q-${mapFrom})*${mapScale};
#ifdef ISO
  uv=(P.xz+origo-${mapFrom})*${mapScale};
#endif
  float lit=smoothstep(.42,.58,texture(ground,uv).r);
#ifdef ISO
  if(!vanha(uv))
    lit=mix(1.,smoothstep(.40,.63,texture(pohja,ruutu(P.xz)).r),vaihtuu(P.xz));
#endif
  vec3 r=P-center;vec2 e=vec2(dot(r,A),dot(r,B));
  if(max(abs(e.x),abs(e.y))<2.9)lit*=texture(veil,vec3(e/5.8+.5,clamp(.5-dot(r,LAMP)/9.-.004,0.,.999)));
  vec2 g=${iso?'P.xz':'q'}-under.xy;lit*=1.-under.w*exp(-dot(g,g)*under.z);
  float worn=wide.z*.6+fine.z*.4;
  vec3 L=mix(${c(t.asfaltti.valo[0])},${c(t.asfaltti.valo[1])},smoothstep(.47,.53,worn)),D=mix(${c(t.asfaltti.varjo[0])},${c(t.asfaltti.varjo[1])},smoothstep(.47,.53,worn));
#ifdef ISO
  if(kind>1.5){
    // Sorapiennar ja metsätien kaksi painunutta ajouraa.
    float track=smoothstep(.48,.10,abs(u-.82)+rag*.15);
    L=${c(m.sora.valo)}*(.96+.35*rag-.16*track);D=${c(m.sora.varjo)}*(1.+rag*.25-.11*track);
    if(kind<2.5)L=mix(L,${c(m.niitty.valo[0])},.54*smoothstep(.38,.09,u+rag*.52));
  }else
#endif
  if(walk){L=${c(t.kaytava.valo)};D=${c(t.kaytava.varjo)};float seam=max(line(fract(s/1.1)-.5,.025),line(fract((u-w)/1.03)-.5,.03));L*=1.-.25*seam*near*1.6;D*=1.-.2*seam*near;}
  else{
    // Renkaiden kiillottamat urat, paikat ja halkeamat.
    float track=smoothstep(.55,.12,abs(u-w*.5));L=mix(L,L*vec3(.90,.89,.93),track*.8);
    float patchy=step(.64,texture(grain,vec2(floor(s/5.5)*.37,floor(a/1.9)*.21+.1)).a);
    L=mix(L,${c(t.paikka.valo)},patchy*.55);D=mix(D,${c(t.paikka.varjo)},patchy*.5);
    float crack=smoothstep(.020,.006,abs(texture(grain,q*.052).z-.5)*(.6+d*.012))*smoothstep(.45,.6,wide.z+${n(t.halkeamia)});
    L=mix(L,${c(t.halkeama.valo)},crack*.85*near*1.4);D=mix(D,${c(t.halkeama.varjo)},crack*.8*near);
    float paint=0.;
    if(w>3.){
      paint=line(a,.065)*step(fract(s/9.),.36)*step(${n(1-t.viivat)},fine.z);
      if(kind<.5)paint=max(paint,line(u-w+.42,.055)*step(${n(1.09-t.viivat)},fine.z*.7+wide.z*.4));
    }
    L=mix(L,${c(t.viiva.valo)},paint*.88);D=mix(D,${c(t.viiva.varjo)},paint*.85);
    if(kind>.5)L*=1.-.35*line(u-w,.09),D*=1.-.3*line(u-w,.09);
  }
  vec3 c=mix(D,L,lit);
  // Lätäköt peilaavat taivaan.
  float pool=smoothstep(.700,.708,texture(grain,q*vec2(.034,.029)+.37).z+(fine.z-.5)*.05)*(walk?0.:1.);
  vec3 sky=rim(P.xz-eye.xz);
  vec3 lum=lights(P,vec3(0.,1.,0.),.35);
  c=grade(c)+L*lum;
  c=mix(c,sky*mix(.96,.80,fine.z)+lum*.35,pool*.86);
  o=vec4(mix(c,F.rgb,F.a),1.);
}`);

  /* ---- Vesi ---- */
  const waterProgram=program(place+`
layout(location=0) in vec4 at;out vec3 P;out vec4 F;out float W;
void main(){P=at.xyz;
#ifdef ISO
  P.xz+=sijainti;
#endif
  W=at.w;F=mist(P);gl_Position=place(P);}`,tone+`
in vec3 P;in vec4 F;in float W;out vec4 o;uniform sampler2D grain;
void main(){
  vec3 d=P-eye;float l=length(d);d/=l;vec2 q=P.xz;
#ifdef ISO
  q=kuvio(q);
  vec2 uv=(P.xz+origo-${mapFrom})*${mapScale};
  if(vanha(uv)==(W < -90.))discard;
#endif
  vec4 a=texture(grain,q*vec2(.052,.090)+clock*vec2(.006,.011)),b=texture(grain,q*vec2(.013,.021)-clock*vec2(.0021,.003));
  vec3 n=normalize(vec3((a.x-.5)*.34+(b.x-.5)*.20,1.,(a.y-.5)*.34+(b.y-.5)*.20)),r=reflect(d,n);
  float up=clamp(r.y,0.,1.),face=pow(1.-max(-d.y,0.),3.);
  // Taivas kolmena vyöhykkeenä pinnassa.
  float e=up+(a.z-.5)*.16;
  vec3 low=rim(r.xz),sky=mix(low,mix(${c(V.vesi.keski[0])},${c(V.vesi.keski[1])},mood.x),smoothstep(.13,.17,e));
  sky=mix(sky,mix(${c(V.vesi.yla[0])},${c(V.vesi.yla[1])},mood.x),smoothstep(.36,.41,e));
  vec3 deep=grade(${c(L.varit.vesi.syva)});
  vec3 c=mix(deep,sky,.34+.62*face);
  float s=max(dot(normalize(vec3(r.x,max(r.y,.03)*.55,r.z)),SUN),0.);
  c+=${c(V.vesi.kimallus)}*(smoothstep(.9875,.9925,s)*.55+smoothstep(.955,.965,s)*.16)*(1.-smoothstep(.25,.75,mood.x));
  float foam=smoothstep(-1.3,-.25,W+(a.z-.5)*2.6+.35*sin(clock*1.1+q.x*.4));
  c=mix(c,grade(${c(L.varit.vesi.vaahto)}),foam*.55);
  c+=vec3(.75,.68,.50)*lights(P,n,.5)*.7;
  o=vec4(mix(c,F.rgb,F.a*.92),1.);
}`);

  /* ---- Kappaleet: puut, talot, ajoneuvot ja hahmot samalla ohjelmalla ---- */
  const D=dyes(L.varit.autot,T.varit),dyeText='const vec3 DA['+D.A.length+']=vec3[]('+D.A.map(hex).join(',')+');const vec3 DB[8]=vec3[]('+D.B.map(hex).join(',')+');const vec3 DC[8]=vec3[]('+D.C.map(hex).join(',')+');\n';
  const shape=dyeText+`
vec3 P,N;vec4 hue;float gloss,soft;uniform vec4 leike[24];
void form(){
  vec3 q=at,face=dir.xyz;hue=paint;gloss=dir.w;soft=0.;
  if(toAt.w>1.){
    float top=m1.w+length(vec3(m0.y,m1.y,m2.y)),e=length(vec3(m0.w-eye.x,max(eye.y-top,0.),m2.w-eye.z)),far=toAt.w*near1;
    soft=smoothstep(far*.42,far*.98,e);q=mix(q,toAt.xyz,soft);face=mix(face,toDir,soft);hue.rgb=mix(hue.rgb,toHue,soft);
  }
  int i=int(mark.y+.5);
  if(gloss>.95){hue.rgb*=DA[i];gloss=0.;}else if(gloss>.83&&gloss<.87){hue.rgb*=DB[i&7];gloss=0.;}else if(gloss>.68&&gloss<.72){hue.rgb*=DC[i&7];gloss=0.;}
  else if(gloss<-.9){hue.rgb*=DA[i];gloss=-1.;}
  if(mark.x>0.)q+=dir.xyz*sin(dot(at,vec3(43.,31.,37.))-clock*41.)*sin(at.y*29.+clock*23.)*.0042*mark.x;
  vec4 h=vec4(q,1.);
  P=vec3(dot(m0,h),dot(m1,h),dot(m2,h));
  // Tuuli taivuttaa latvaa ja ruohoa.
#ifdef ISO
  if(mark.x<0.){
    float b=at.y*at.y*-mark.x;
    vec3 vaihe=mod(vec3(origo.y*.07+origo.x*.05,origo.x*.7,origo.x*.09),6.283185);
    P.x+=b*(sin(clock*1.3+P.z*.07+P.x*.05+vaihe.x)+.5*sin(clock*3.1+P.x*.7+vaihe.y));
    P.z+=b*.6*sin(clock*1.7+P.x*.09+vaihe.z);
  }
#else
  if(mark.x<0.){float b=at.y*at.y*-mark.x;P.x+=b*(sin(clock*1.3+P.z*.07+P.x*.05)+.5*sin(clock*3.1+P.x*.7));P.z+=b*.6*sin(clock*1.7+P.x*.09);}
#endif
  vec3 k=vec3(dot(vec3(m0.x,m1.x,m2.x),vec3(m0.x,m1.x,m2.x)),dot(vec3(m0.y,m1.y,m2.y),vec3(m0.y,m1.y,m2.y)),dot(vec3(m0.z,m1.z,m2.z),vec3(m0.z,m1.z,m2.z)));
  vec3 n=face/k;N=normalize(vec3(dot(m0.xyz,n),dot(m1.xyz,n),dot(m2.xyz,n)));
  // Leikattu kappale: tason väärällä puolella olevat kärjet painuvat tasoon, joten leikkauspinta sulkeutuu itsestään.
  if(mark.w<-.5){vec4 c=leike[int(-mark.w-.5)];float e=dot(c.xyz,P)+c.w;if(e<0.){P-=c.xyz*e;N=-c.xyz;hue.rgb=vec3(.47,.035,.055);gloss=.5;}}
}
`;
  const solid=program(place+attributes+shape+`
uniform sampler2D ground;
out vec3 n,v,Q,W;out vec4 C,F;out vec3 E;
void main(){
  form();
  vec2 uv=(P.xz-${mapFrom})*${mapScale};
#ifdef ISO
  uv=(P.xz+origo-${mapFrom})*${mapScale};
#endif
  float lit=mix(smoothstep(.36,.66,textureLod(ground,uv,1.).r),1.,min(mark.z,1.));
#ifdef ISO
  if(!vanha(uv))
    lit=mix(1.,textureLod(pohja,ruutu(P.xz),0.).r,vaihtuu(P.xz)*(1.-min(mark.z,1.)));
#endif
  n=N;v=normalize(eye-P);Q=at;W=P;C=hue;E=vec3(gloss,lit,mark.x<-.06?0.:1.);if(E.z<.5)C.rgb*=.86;F=mist(P);
  gl_Position=place(P);
}`,tone+`
in vec3 n,v,Q,W;in vec4 C,F;in vec3 E;out vec4 o;
uniform sampler2D grain;
void main(){
  vec3 m=normalize(n),a=C.rgb;
  if(E.x<-.05){
    // Hehkuva pinta: ikkuna, valo tai liekki.
    float on=E.x<-.8?1.:mix(.80,1.25,mood.x);
    o=vec4(mix(a*on,F.rgb,F.a*.55),1.);return;
  }
#ifdef ISO
  vec2 kuv=kuvio(W.xz);
  float gloss=E.x,brush=texture(grain,kuv*.21+W.y*vec2(.17,.31)).z*.6+texture(grain,vec2(kuv.x-kuv.y,W.y)*.9).z*.4;
#else
  float gloss=E.x,brush=texture(grain,W.xz*.21+W.y*vec2(.17,.31)).z*.6+texture(grain,vec2(W.x-W.z,W.y)*.9).z*.4;
#endif
  a*=.955+.09*smoothstep(.46,.54,brush);
  float d=dot(m,KEY)+(C.a-.86)*.9+(brush-.5)*.10;
  float light=smoothstep(.20,.30,d)*E.y,half_=smoothstep(-.30,-.18,d);
  // Lämmin väri varjostuu viininpunaiseen, viileä siniseen.
  float warm=clamp((a.r-a.b)*1.5,0.,1.);
  vec3 dark=a*mix(vec3(.420,.460,.740),vec3(.600,.440,.620),warm)+vec3(.020,.022,.062),dim=a*mix(vec3(.700,.700,.860),vec3(.830,.690,.740),warm)+vec3(.020,.018,.036);
  vec3 c=mix(mix(dark,dim,half_),a*vec3(1.12,1.00,.82)+vec3(.045,.018,0.),light);
  // Matala aurinko piirtää oranssin reunan.
  float edge=1.-max(dot(m,v),0.),day=1.-smoothstep(.30,.85,mood.x);
  c+=smoothstep(.56,.66,edge)*smoothstep(.0,.25,dot(m,normalize(SUN+vec3(0.,.2,0.))))*max(E.y,.25)*(vec3(.50,.25,.08)+a*.30)*day*E.z;
  c+=gloss*smoothstep(.80,.86,dot(reflect(-v,m),KEY))*vec3(.46,.40,.32);
  c=grade(c)+(a*.95+.04)*lights(W,m,.12)+gloss*.25*lights(W,m,.0);
  o=vec4(mix(c,F.rgb,F.a),1.);
}`);
  const inkProgram=program(place+attributes+shape+tone+`
uniform vec2 pixel;out vec4 K;
void main(){
  form();
  vec4 g=place(P);vec2 m=(view*N).xy;
  float w=g.w,wide=min(w,mark.w>0.?26.:17.)*(mark.w>0.?1.:smoothstep(60.,34.,w))*(1.-soft);
  g.xy+=m/max(length(m),.12)*pixel*wide;g.z+=.006+.0007*w;
  vec4 f=mist(P);
  K=vec4(mix(grade(hue.rgb*vec3(.22,.17,.27)+vec3(.050,.028,.075)),f.rgb,f.a),1.);
  gl_Position=g;
}`,'in vec4 K;out vec4 o;void main(){o=K;}');
  const shadow=program(attributes+shape+`
uniform vec3 center;const vec3 A=${glsl(sideways)},B=${glsl(upward)};
void main(){form();vec3 r=P-center;gl_Position=vec4(dot(r,A)/2.9,dot(r,B)/2.9,-dot(r,LAMP)/4.5,1.);}`,'out vec4 o;void main(){o=vec4(1.);}');
  // Zombien ja irtotavaran pehmeä varjo maahan.
  const blot=program(place+`
layout(location=0) in vec2 at;layout(location=1) in vec4 a;layout(location=2) in vec4 b;out vec2 T;out float K;flat out float G;
void main(){T=at;K=b.w;G=b.y;vec3 q=vec3(a.x+at.x*a.w,0.,a.z+at.y*a.w);q.y=a.y+.05-(q.x-a.x)*b.x-(q.z-a.z)*b.z;gl_Position=place(q);gl_Position.z-=.24*(.05/max(gl_Position.w,1.)+.004);}`,
  'in vec2 T;in float K;flat in float G;out vec4 o;void main(){float d=smoothstep(1.,.82,length(T));if(G>1.){float c=cos(G-10.),s=sin(G-10.),e=abs(T.x*c-T.y*s),z=T.x*s+T.y*c;d=max(smoothstep(.06,-.06,max(max(z-.42+.62*e,-z-.12-.34*e),e-.93)),smoothstep(1.1,.8,length(vec2(e/.15,(z+.05)/.60))));}o=vec4(vec3(.05,.05,.13)*K,K)*d;}');

  /* ---- Taivas ---- */
  const full='layout(location=0) in vec2 at;out vec2 T;void main(){T=at;gl_Position=vec4(at,.99999,1.);}';
  const cloudNoise=`
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float grid(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;
  return mix(mix(hash(n),hash(n+1.),f.x),mix(hash(n+57.),hash(n+58.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*grid(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
  // Kolme taivasta maalataan kerran kuviksi: iltarusko, sininen hetki ja yö.
  const panorama=program(full,cloudNoise+`
in vec2 T;out vec4 o;uniform int hour;
void main(){
  float az=T.x*3.14159,v=T.y*.5+.5,y=v*v*.9-.1;
  vec3 dir=normalize(vec3(sin(az),y,cos(az)));vec2 side=normalize(dir.xz);
  float s0=max(dot(side,normalize(SUN.xz)),0.),s=max(dot(dir,SUN),0.),glow=.92*s0*s0*s0*s0+.10*s0;
  vec3 low=mix(MIST,GLOW,glow),a,b,c0;
  if(hour==0){a=${c(H[0].taivas.ala,'s0*s0')};b=${c(H[0].taivas.keski,'s0*s0')};c0=${c(H[0].taivas.yla)};}
  else if(hour==1){a=${c(H[1].taivas.ala,'s0*s0*s0')};b=${c(H[1].taivas.keski,'s0*s0*s0')};c0=${c(H[1].taivas.yla)};}
  else{a=${c(H[2].taivas.ala,'s0*s0*s0')};b=${c(H[2].taivas.keski,'s0*s0*s0')};c0=${c(H[2].taivas.yla)};}
  // Kuvan reunat kohtaavat takana: pilvet ohenevat ja häive tasoittuu siinä, joten saumaa ei näy.
  float seam=smoothstep(2.45,3.1,abs(az)),e=y+.060*(fbm(vec2(az*3.1,y*5.)+3.)-.5)*(1.-seam);
  vec3 c=mix(low,a,smoothstep(.025,.115,e));c=mix(c,b,smoothstep(.12,.29,e));c=mix(c,c0,smoothstep(.30,.72,e));
  if(hour==0){
    c=1.-(1.-c)*(1.-${c(V.aurinko.hehku)}*(.55*smoothstep(.93,.998,s)+.30*smoothstep(.62,.94,s)));
    c=mix(c,${c(V.aurinko.kiekko)},smoothstep(.99885,.99900,s));
  }
  if(hour==2){
    vec2 q=vec2(az*62.,y*88.),i=floor(q);float h=hash(i.x*13.7+i.y*71.3);
    vec2 f=fract(q)-.5-.35*(vec2(hash(h*91.),hash(h*37.))-.5);
    c+=step(.86,h)*smoothstep(.085*h,.02,length(f))*smoothstep(.06,.30,y)*vec3(.85,.90,1.);
    vec3 moon=normalize(vec3(.62,.42,.70));float k=dot(dir,moon);
    c+=${c(V.kuu.hehku)}*smoothstep(.955,1.,k);
    float disk=smoothstep(.99925,.99935,k),bite=smoothstep(.99915,.99930,dot(dir,normalize(moon+vec3(.018,.012,0.))));
    c=mix(c,${c(V.kuu.kiekko)},disk*(1.-bite));
  }
  // Pitkät tasapohjaiset pilvet, alapuoli hehkuu.
  for(int i=0;i<4;i++){
    float k=float(i),h=.085+k*.085,thin=.016+.013*k;
    float x=az*(2.1-k*.36)+k*4.7,b2=fbm(vec2(x*1.5,k*9.))*1.05+.34*fbm(vec2(x*6.2,k*3.+2.))-.55*seam*seam;
    float top=(b2-${n(V.pilvetonta)})*thin*6.4,q=y-h,puffy=.009*fbm(vec2(az*34.,y*90.+k*5.));
    float body=smoothstep(0.,.003,top+puffy-q)*smoothstep(-.003,.002,q+.009*fbm(vec2(az*13.,k)));
    float lit=1.-smoothstep(.30,.42,q/max(top,.004)+.5*(fbm(vec2(az*21.,y*60.))-.5));
    vec3 w;
    if(hour==0)w=mix(mix(${c(H[0].pilvi.varjo)},low,.18),${c(H[0].pilvi.valo,'s0*s0')},lit);
    else if(hour==1)w=mix(${c(H[1].pilvi.varjo)},${c(H[1].pilvi.valo,'s0*s0*s0')},lit);
    else w=mix(${c(H[2].pilvi.varjo)},${c(H[2].pilvi.valo,'s0*s0*s0')},lit);
    c=mix(c,w,body*(.94-.15*k));
  }
  o=vec4(c,1.);
}`);
  // Taivaankansi: pilvet pään päällä samassa tyylissä. Sen näkee, kun katsoo suoraan ylös tai lentää selällään.
  const dome=program(full,cloudNoise+`
in vec2 T;out vec4 o;uniform int hour;
void main(){
  float r=length(T),k=min(r,1.4)*1.1345;vec2 u=T/max(r,1e-4),p=u*min(tan(min(k,1.45)),7.);
  vec2 q=vec2(p.x*1.9+p.y*.6,p.y*2.5-p.x*.7)+vec2(3.7,9.1),s0=normalize(SUN.xz)*.09;
  float puffy=.13*(1.-abs(2.*grid(p*9.)-1.))+.07*(1.-abs(2.*grid(p*21.+3.)-1.)),a=fbm(q)+puffy,b=fbm(q-vec2(s0.x*1.9+s0.y*.6,s0.y*2.5-s0.x*.7))+puffy*.6;
  float body=smoothstep(.675,.683,a),lit=smoothstep(.012,.030,a-b),rim=1.-smoothstep(.690,.700,a);
  vec3 w;
  if(hour==0)w=mix(${c(H[0].kansi.varjo)},${c(H[0].kansi.valo)},max(lit,rim*.6));
  else if(hour==1)w=mix(${c(H[1].kansi.varjo)},${c(H[1].kansi.valo)},max(lit*.8,rim*.4));
  else w=mix(${c(H[2].kansi.varjo)},${c(H[2].kansi.valo)},max(lit,rim*.5));
  if(hour==2){vec2 s=p*31.,i=floor(s);float h=hash(i.x*13.7+i.y*71.3);vec2 f=fract(s)-.5-.35*(vec2(hash(h*91.),hash(h*37.))-.5);
    float star=step(.88,h)*smoothstep(.12*h,.03,length(f))*(1.-body);w=mix(w,vec3(.85,.90,1.),star);body=max(body,star);}
  o=vec4(w,body*.92);
}`);
  const sky=program(full,`
in vec2 T;out vec4 o;uniform sampler2D far,far2,roof,roof2;uniform mat3 back;uniform float sink,part;
void main(){
  vec3 d=back*vec3(T/lens,1.);
  float y=d.y/length(d.xz);y=(y+sink*smoothstep(.55,.0,y)+.1)/.9;
  vec2 q=vec2(atan(d.x,d.z)/6.28318+.5,sqrt(clamp(y,0.,.998)));
  vec3 c=mix(textureLod(far,q,0.).rgb,textureLod(far2,q,0.).rgb,part);
  float up=smoothstep(.60,.86,d.y/length(d.xz));
  vec2 away=vec2(atan(-SUN.x,-SUN.z)/6.28318+.5,.995);
  c=mix(c,mix(textureLod(far,away,0.).rgb,textureLod(far2,away,0.).rgb,part),smoothstep(.70,1.5,d.y/length(d.xz)));
  if(up>0.){vec2 u=normalize(d.xz+1e-6)*acos(clamp(normalize(d).y,-1.,1.))/1.1345*.5+.5;vec4 w=mix(textureLod(roof,u,0.),textureLod(roof2,u,0.),part);c=mix(c,w.rgb,w.a*up);}
  o=vec4(c,1.);
}`);

  /* ---- Viima, renkaanjälki ja ajovalon keila ---- */
  const streak=program(place+`
layout(location=0) in vec2 at;layout(location=1) in vec4 a;uniform vec3 wind;uniform vec2 thin;
out float K;out vec2 T;out vec3 U;
void main(){
  vec3 size=vec3(26.,13.,34.),q=a.xyz*size+vec3(.7,-.35,.25)*clock+vec3(sin(clock*.9+a.w*40.),sin(clock*1.3+a.x*30.),0.)*.5;
#ifdef ISO
  q.xz-=mod(origo,size.xz);
#endif
  q=eye+mod(q-eye+size*.5,size)-size*.5;
  vec3 e=q-wind*(at.y*.5+.5);
  vec4 g=place(e),h=place(q-wind),k=place(q);
  vec2 d=normalize((h.xy/max(h.w,.2)-k.xy/max(k.w,.2))/lens.yx*vec2(lens.y,lens.x)+1e-5);
  float w=(.006+.010*a.w)*thin.x;
  g.xy+=vec2(-d.y,d.x)*at.x*w*lens*1.4;
  if(length(wind)<.03)g.xy+=d*at.y*w*lens*1.4;
  float z=k.w;K=smoothstep(.7,2.6,z)*smoothstep(17.,8.,z)*thin.y*(.35+.65*a.w);T=at;
  U=mix(mix(${c(V.lehdet[0])},${c(V.lehdet[1])},step(.72,a.w)),${c(V.lehdet[2])},mood.x*.8);
  gl_Position=min(h.w,k.w)<.3?vec4(2.,2.,2.,1.):g;
}`,'in float K;in vec2 T;in vec3 U;out vec4 o;void main(){float a=K*(1.-T.x*T.x);o=vec4(U*a,a);}');
  const trackProgram=program(place+tone+`
layout(location=0) in vec4 at;layout(location=1) in vec2 b;out vec2 T;out vec4 F;
void main(){T=vec2(at.w,b.x);F=vec4(grade(b.y>1.5?vec3(.47,.040,.065):mix(vec3(.13,.11,.17),vec3(.34,.25,.21),b.y)),mist(at.xyz).a);gl_Position=place(at.xyz);gl_Position.z-=.24*(.04/max(gl_Position.w,1.)+.0165);}`,`
in vec2 T;in vec4 F;out vec4 o;void main(){float a=T.y*smoothstep(1.,.75,abs(T.x))*(1.-F.a);o=vec4(F.rgb*a,a);}`);
  // Mailan vauhtiviuhka: terävä kaari, joka kapenee kärkeen päin.
  const smear=program(place+tone+`
layout(location=0) in vec4 at;layout(location=1) in float s;out vec2 T;out vec3 U;
void main(){T=vec2(at.w,s);U=grade(vec3(1.02,.95,.80))+.10;gl_Position=place(at.xyz);}`,`
in vec2 T;in vec3 U;out vec4 o;void main(){float a=smoothstep(0.,.05,T.y-(1.-T.x)*.92)*(.50+.36*step(.42,fract(T.y*4.6+.1)))*smoothstep(0.,.25,T.x);o=vec4(U*a,a);}`);
  // Veriroiske: nestekalvo, joka repeää ensin reunoista, sitten säikeiksi terän suuntaan ja lopulta pisaroiksi. b on [matka radalla, ikä 0–1, paksuus, siemen].
  const roiske=program(place+tone+`
layout(location=0) in vec4 at;layout(location=1) in vec4 b;out vec4 T;out vec3 U;out float X,M;
void main(){X=at.w;T=b;vec4 f=mist(at.xyz);U=grade(vec3(.56,.030,.055));M=f.a;gl_Position=place(at.xyz);}`,`
in vec4 T;in vec3 U;in float X,M;out vec4 o;
float h(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.3);return fract((p.x+p.y)*p.x*97.);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  float s=T.x,a=T.y,e=abs(X);vec2 q=vec2(s,X*.5)+T.w*vec2(7.3,3.1);
  // Isot aukot ja lieverreunat ensin, sitten pitkät säikeet radan suuntaan, lopuksi helmeily katkoo säikeet pisaroiksi.
  q.y+=(n(q*vec2(3.,2.))-.5)*.22;
  float aukko=n(q*vec2(3.2,5.)+9.),saie=n(q*vec2(2.6,17.)),helmi=n(q*vec2(21.,15.)+5.);
  float c=T.z*(1.08-e*e*.80)-aukko*(.62+.50*a)-saie*(.52+.50*a)-helmi*(.16+smoothstep(.06,.60,a)*.85)+.20*(1.-a);
  if(c<=0.)discard;
  float reuna=smoothstep(0.,.04,c);
  // Ohut reuna on kirkkaampi, paksu kohta tumma, ja kiilto on harva pitkä viiru vain paksussa kohdassa.
  vec3 k=mix(U*1.45+vec3(.05,.0,.0),U*.78,smoothstep(.05,.30,c));
  k+=vec3(.46,.20,.19)*smoothstep(.80,.86,n(q*vec2(3.5,23.)+31.))*smoothstep(.12,.26,c)*(1.-a);
  float v=reuna*(1.-M)*.97;o=vec4(k*v,v);
}`);
  const beam=program(place+`
layout(location=0) in vec3 at;uniform mat3 aim;out float K;
void main(){vec3 q=lampP+aim*(at*vec3(1.,1.,1.));K=(1.-at.z/15.)*mood.w;gl_Position=place(q);}`,'in float K;out vec4 o;void main(){o=vec4(vec3(1.,.86,.58)*K*.16,0.);}');
    return {landProgram,roadProgram,waterProgram,solid,inkProgram,shadow,blot,panorama,dome,sky,streak,trackProgram,smear,roiske,beam};
  }
