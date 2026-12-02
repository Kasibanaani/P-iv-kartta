'use strict';
const frame = document.getElementById('kysely');
const shell = document.getElementById('viewport');
const visual = window.visualViewport;
const viewport = document.querySelector('meta[name=viewport]');
const viewportDefault = viewport.content;
const templateKey = 'kyselyt-pohjat-v2';
const settingsKey = 'kyselyt-asetukset-v1';
const validCode = code => typeof code === 'string' && /^[0-9]{1,4}$/.test(code);
let inputFocused = false, stableHeight = 0, lastWidth = 0, pending = 0, lastGeometry = '';
function layout() {
  pending = 0;
  if (!visual || Math.abs(visual.scale-1)>.01) return;
  const {height,width,offsetTop} = visual;
  if (Math.abs(width-lastWidth)>15) {stableHeight=height;lastWidth=width;}
  if (!inputFocused) stableHeight=Math.max(height,stableHeight);
  const keyboard=stableHeight-height>120;
  shell.style.height=Math.round(height)+'px';
  // The keyboard can pan Safari's outer viewport even though only the inner page scrolls.
  shell.style.transform=keyboard ? 'translateY('+Math.round(Math.max(0,offsetTop))+'px)' : '';
  const styles=getComputedStyle(shell);
  const geometry={type:'kyselyt-geometry',keyboard,height:keyboard ? Math.round(height) : 0};
  for (const edge of ['top','right','bottom','left']) geometry[edge]=parseFloat(styles.getPropertyValue('--safe-'+edge))||0;
  if (keyboard) geometry.bottom=0;
  const signature=JSON.stringify(geometry);
  if (signature!==lastGeometry) {
    frame.contentWindow.postMessage(geometry,'*');
    lastGeometry=signature;
  }
}
function resize() {
  if (!pending) pending=requestAnimationFrame(layout);
}
visual?.addEventListener('resize',resize);
visual?.addEventListener('scroll',resize);
window.addEventListener('resize',resize);
resize();
function templates() {
  try {
    const saved=JSON.parse(localStorage.getItem(templateKey)||'[]');
    return Array.isArray(saved) ? saved.slice(-60) : [];
  } catch (_) {return [];}
}
// Appin yhteiset asetukset: lopetuskoodi (1–4 numeroa), oletuksena ei käytössä.
function settings() {
  try {
    const saved=JSON.parse(localStorage.getItem(settingsKey)||'{}');
    return {koodi:validCode(saved?.koodi) ? saved.koodi : ''};
  } catch (_) {return {koodi:''};}
}
frame.addEventListener('load',()=>{
  if (!frame.hasAttribute('srcdoc')) return;
  lastGeometry='';
  resize();
  frame.contentWindow.postMessage({type:'kyselyt-templates',templates:templates()},'*');
  frame.contentWindow.postMessage({type:'kyselyt-settings',settings:settings()},'*');
});

if ('serviceWorker' in navigator) {
  const ready = () => {
    if (navigator.serviceWorker.controller) frame.contentWindow.postMessage('kyselyt-offline-ready', '*');
  };
  frame.addEventListener('load', ready);
  navigator.serviceWorker.addEventListener('controllerchange', ready);
  navigator.serviceWorker.register('./sw.js').then(ready).catch(() => {});
}

// Fetch only application markup in the shell so offline reload works even when
// the isolated iframe cannot be controlled by the scoped service worker.
fetch('./appi.html', {credentials:'omit'}).then(response => {
  if (!response.ok) throw Error('Työtilaa ei löytynyt');
  return response.text();
}).then(html => {frame.srcdoc = html;}).catch(() => {
  document.getElementById('virhe').hidden = false;
});

// The workspace sends viewport state, explicitly saved templates and explicit exports.
window.addEventListener('message', event => {
  if (event.source !== frame.contentWindow || event.origin !== 'null') return;
  const file = event.data;
  if (file?.type==='kyselyt-input-focus') {
    inputFocused=file.focused===true;
    resize();
    return;
  }
  if (file?.type==='kyselyt-fill-lock') {
    const locked=file.locked===true;
    document.documentElement.toggleAttribute('data-respondent-lock',locked);
    viewport.content=viewportDefault+(locked?', maximum-scale=1, user-scalable=no':'');
    return;
  }
  if (file?.type==='kyselyt-save-settings') {
    const code=file.settings?.koodi;
    if (code!=='' && !validCode(code)) return;
    try {
      if (code) localStorage.setItem(settingsKey,JSON.stringify({koodi:code}));
      else localStorage.removeItem(settingsKey);
    } catch (_) {/* The code then stays in effect only until the app is closed. */}
    frame.contentWindow.postMessage({type:'kyselyt-settings',settings:code ? {koodi:code} : settings()},'*');
    return;
  }
  if (file?.type==='kyselyt-save-template') {
    const t=file.template;
    let ok=false;
    try {
      if (t?.muoto==='kyselypohja' && t.versio===2 && typeof t.pohja?.id==='string' &&
          Array.isArray(t.pohja.questions) && Array.isArray(t.pohja.results) && Array.isArray(t.pohja.sections) &&
          JSON.stringify(t).length<=500000) {
        const updated=templates().filter(saved=>saved?.pohja?.id!==t.pohja.id);
        if (updated.length>=60) throw Error('Kyselypohjien tallennustila on täynnä.');
        localStorage.setItem(templateKey,JSON.stringify([...updated,t]));
        ok=true;
      }
    } catch (_) {/* An explicit file export is available if local storage is full. */}
    frame.contentWindow.postMessage({type:'kyselyt-template-saved',ok},'*');
    return;
  }
  if (file?.type !== 'kyselyt-download' || typeof file.name !== 'string' ||
      !(file.blob instanceof Blob) || file.blob.size > 20_000_000) return;
  const json = /^kysely(?:vastaus|pohja)-[0-9a-f]{12,16}\.json$/.test(file.name) &&
    file.blob.type === 'application/json';
  const pdf = /^kysely(?:lomake|kooste-[0-9a-f]{16})\.pdf$/.test(file.name) &&
    file.blob.type === 'application/pdf';
  if (!json && !pdf) return;
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
});
