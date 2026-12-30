// Yksi kokeilukohtaus. Koko näkymä ja kuvan pyyntö syntyvät vasta ovella.
Kohtaukset.tupa={teksti:'Avaa ovi',avaa:avaaTupa};
function avaaTupa({juuri,palaa}){
  juuri.id='tupa';
  juuri.innerHTML=`
    <style>
      #tupa{display:flex;align-items:center;justify-content:center;overflow:auto;overscroll-behavior:contain;
        background:linear-gradient(145deg,#17283c,#1d1726 65%,#30202b);color:#fff7eb}
      #tupa article{width:min(100%,125vh);max-height:100%;display:flex;flex-direction:column}
      #tupa figure{margin:0;position:relative;overflow:hidden;flex:none}
      #tupa .piirros{width:100%;aspect-ratio:1402/1122;position:relative}
      #tupa img{display:block;width:100%;height:100%}
      #tupa .sade{position:absolute;inset:20% 64% 50% 1%;overflow:hidden;pointer-events:none}
      #tupa .sade i{position:absolute;top:-18%;height:14%;width:1.5px;border-radius:100%;
        background:linear-gradient(transparent,#f3fbff);animation:tupa-pisara 3.8s linear infinite}
      @keyframes tupa-pisara{0%{opacity:0}20%,75%{opacity:.7}100%{opacity:0;transform:translateY(850%)}}
      #tupa .valo{position:absolute;left:8%;top:-12%;width:51%;height:55%;pointer-events:none;
        background:radial-gradient(ellipse,#ffdd7d99,transparent 68%);animation:tupa-valo 5s ease-in-out infinite}
      @keyframes tupa-valo{0%,43%,55%,100%{opacity:.13}40%,66%{opacity:.35}49%{opacity:.22}}
      @media(prefers-reduced-motion:reduce){#tupa .sade,#tupa .valo{display:none}}
      #tupa .kohta{position:absolute;transform:translate(-50%,-50%);background:transparent;padding:0;
        min-width:44px;min-height:44px;border-radius:7px;outline-offset:-2px}
      #tupa .puhe{left:64%;top:32%;width:30%;height:48%}
      #tupa .muki{left:16%;top:78%;width:19%;height:20%}
      #tupa .lapanen{left:65%;top:82%;width:32%;height:19%}
      #tupa .kohta span{position:absolute;pointer-events:none;right:12%;top:15%;width:13px;height:13px;
        background:#fff6d5;box-shadow:0 0 0 2px #30202bd9,0 0 14px 4px #ffcf75b3;
        border:3px solid #fff6d5;border-radius:50%;transition:transform .15s}
      #tupa .lapanen span{top:48%}
      #tupa .puhe span{top:auto;bottom:2%;width:34px;height:34px;background:#1d1726e6;
        border:1px solid #ffdc96;box-shadow:0 2px 6px #160e1c99;display:grid;place-items:center}
      #tupa .puhe svg{width:21px;height:21px;color:#ffdc96}
      #tupa .kohta[data-loytyi] span{background:#241830a6;border:2px solid #ffdc96;box-shadow:0 1px 5px #1d1726}
      #tupa .kohta:focus-visible{outline:none}
      #tupa .kohta:focus-visible span{outline:2px solid #ffebc1;outline-offset:3px}
      #tupa .kohta:active span{transform:scale(1.18)}
      #tupa section{display:flex;flex-direction:column;justify-content:center;padding:clamp(16px,4vmin,40px) max(var(--right),6%) var(--bottom) max(var(--left),6%)}
      #tupa header{display:flex;align-items:center;justify-content:space-between;gap:12px}
      #tupa h1{font-size:clamp(23px,5.6vmin,38px);font-weight:620;letter-spacing:.015em;margin:0}
      #tupa .luku{color:var(--gold);font-size:14px;font-weight:620;white-space:nowrap}
      #tupa .teksti{margin:clamp(12px,3vmin,24px) 0;border-top:1px solid #ffeedd56;padding-top:14px;min-height:8.2em;
        font-size:clamp(16px,3.8vmin,21px);line-height:1.38}
      #tupa .teksti b{color:var(--gold);display:block;font-size:.84em;font-weight:650;margin-bottom:.35em}
      #tupa .teksti p{margin:0;white-space:pre-line}
      #tupa .ulos{min-height:48px;display:flex;width:100%;gap:8px;font-size:16px}
      #tupa .ulos svg{width:20px;height:20px}
      @media(max-aspect-ratio:4/5){
        #tupa article{width:min(100%,61vh);padding-top:env(safe-area-inset-top)}
        #tupa .piirros{width:115%;margin-left:-3%}
      }
      @media(min-aspect-ratio:4/5){
        #tupa article{width:min(100%,190vh);flex-direction:row;align-items:center}
        #tupa figure{width:65%;max-width:min(125vh,100% - 190px)}
        #tupa .piirros{width:100%;margin-left:0}
        #tupa section{flex:auto;min-width:0;padding:var(--top) max(3.2vw,var(--right)) var(--bottom) 3vw}
        #tupa .teksti{min-height:9em}
      }
      @media(max-aspect-ratio:3/5) and (min-height:700px){
        #tupa article{height:min(100%,183vw);justify-content:space-evenly}
        #tupa header{order:-1;padding:var(--top) 6% 0}
        #tupa section{display:contents}
        #tupa .teksti{margin:0 6%;border:none;padding-top:0;min-height:6.4em;font-size:18px}
        #tupa .ulos{width:88%;margin:0 6% var(--bottom)}
        #tupa h1{font-size:30px}
      }
      @media(max-height:460px){
        #tupa section{padding-left:16px;padding-right:max(16px,var(--right))}
        #tupa .teksti{font-size:15px;min-height:9.6em}
        #tupa .luku{font-size:13px}
      }
      @media(max-height:620px) and (orientation:portrait){
        #tupa .piirros{width:100%;margin-left:0}
        #tupa .teksti{min-height:7.8em;font-size:15px}
      }
    </style>
    <article>
      <figure>
        <div class="piirros">
          <img alt="Mies parsii punaista lapasta kahvimukin vieressä. Ikkunaan ropisee sade." width="1402" height="1122">
          <div class="valo"></div><div class="sade"></div>
          <button type="button" class="kohta puhe" aria-label="Juttele miehen kanssa">
            <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 17a8 8 0 0 1-2-5.5C3 7 7 4 12 4s9 3 9 7.5-4 7.5-9 7.5l-3-.4L4 21Z"/><path d="M8 11.5h.2m3.7 0h.2m3.7 0h.2"/></svg></span>
          </button>
          <button type="button" class="kohta muki" aria-label="Tutki mukia"><span></span></button>
          <button type="button" class="kohta lapanen" aria-label="Tutki lapasta"><span></span></button>
        </div>
      </figure>
      <section>
        <header><h1>Tupa</h1><span class="luku">Löydöt 0 / 2</span></header>
        <div class="teksti" role="status" aria-atomic="true"><b></b><p></p></div>
        <button type="button" class="main ulos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>Takaisin ulos</button>
      </section>
    </article>`;
  const hae=s=>juuri.querySelector(s),kuva=hae('img'),loydot=new Set();
  function kerro(otsikko,sanat){
    hae('.teksti b').textContent=otsikko;
    hae('.teksti p').textContent=sanat;
  }
  for(const [x,viive] of [[6,1],[23,3.1],[43,.5],[64,2.4],[87,1.9]]){
    const pisara=document.createElement('i');
    pisara.style.left=x+'%';
    pisara.style.animationDelay=-viive+'s';
    hae('.sade').append(pisara);
  }
  function esine(luokka,nimi,sanat){
    const nappi=hae('.'+luokka);
    nappi.onclick=()=>{
      loydot.add(luokka);
      nappi.dataset.loytyi='';
      nappi.setAttribute('aria-label',nimi+', tutkittu');
      hae('.luku').textContent='Löydöt '+loydot.size+' / 2';
      kerro(nimi,sanat);
    };
  }
  esine('muki','Kahvimuki','Emali on lohjennut korvan vierestä. Kahvi höyryää vielä.');
  esine('lapanen','Lapanen','Peukalo on parsittu ainakin kolmesti. Joka kerta eri punaisella.');
  hae('.puhe').onclick=()=>kerro('Juttutuokio',loydot.size===2?
    '– Kumpi on vanhempi, muki vai lapanen?\n– Kahvi.':
    '– Saako tähän jäädä sadetta pitämään?\n– Istu pois. Tässä ehtii parsia toisenkin.');
  hae('.ulos').onclick=palaa;
  kerro('Sateensuojassa','Napauta miestä, niin voitte jutella. Pöydällä on kaksi tutkittavaa esinettä.');
  kuva.onerror=()=>{
    hae('figure').hidden=true;
    hae('.luku').hidden=true;
    kerro('Kuva ei auennut','Palaa ulos ja kokeile uudelleen.');
    hae('.ulos').focus({preventScroll:true});
  };
  hae('.puhe').focus({preventScroll:true});
  kuva.src='kuvat/tupa.webp';
  return ()=>{kuva.onerror=null};
}
