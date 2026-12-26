// Lautturi · Kierros 7. Tallennus ja lipun kulutus kuuluvat pelille.
(function (root) {
  'use strict';

  // Jokaisella välillä on sama tunnus molempiin suuntiin.
  const routes = [
    ['hki-tre', 'hki', 'tre', 'hki7-tre', 'tre7-hki'],
    ['tre-jyv', 'tre', 'jyv', 'tre7-jyv', 'jyv7-tre']
  ];
  const modes = ['auto', 'pyora', 'jalka'];
  const requestKeys = ['from', 'to', 'mode', 'token'];

  // Lue vain omat JSON-kentät. Älä kutsu syötteen gettereitä.
  function fields(input, keys) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
    return keys.every(key => {
      const property = Object.getOwnPropertyDescriptor(input, key);
      return property && property.enumerable && 'value' in property;
    });
  }

  function plan(input) {
    if (!fields(input, requestKeys)) return null;
    const { from, to, mode, token } = input;
    if (!modes.includes(mode) || typeof token !== 'string' || !token.trim()) return null;
    for (const [id, a, b, left, right] of routes) {
      const forward = from === a && to === b;
      if (!forward && !(from === b && to === a)) continue;
      const exit = forward ? left : right;
      const entry = forward ? right : left;
      return { v: 1, id, from, to, mode, token, exit, entry };
    }
    return null;
  }

  function accept(ticket, city, token) {
    const expected = plan(ticket);
    if (!expected || expected.to !== city || expected.token !== token) return null;
    const keys = Object.keys(expected);
    if (Reflect.ownKeys(ticket).length !== keys.length || !fields(ticket, keys)) return null;
    return keys.every(k => ticket[k] === expected[k]) ? expected : null;
  }

  const api = Object.freeze({ plan, accept });
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else root.LautturiSiirtyma = api;
})(globalThis);
