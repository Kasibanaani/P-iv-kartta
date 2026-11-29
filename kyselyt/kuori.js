'use strict';
const frame = document.getElementById('kysely');
const resize = () => {
  if (window.visualViewport?.scale === 1) frame.style.height = Math.round(window.visualViewport.height) + 'px';
};
window.visualViewport?.addEventListener('resize', resize);
window.addEventListener('resize', resize);
resize();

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

// Only explicit file exports cross the frame boundary. This adapter lets Safari
// download from the top-level page. It never reads, stores or transmits file bytes.
window.addEventListener('message', event => {
  const file = event.data;
  if (event.source !== frame.contentWindow || event.origin !== 'null' ||
      file?.type !== 'kyselyt-download' || typeof file.name !== 'string' ||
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
