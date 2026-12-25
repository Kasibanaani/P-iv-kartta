'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const html = fs.readFileSync(__dirname + '/../index.html','utf8');
const code = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const S = new Function(code + '\nreturn Sudoku;')();

// Erillinen tarkistin laskee ratkaisut ilman generaattorin bittimaskeja.
const cells = Array.from({length:81},(_,i) => i);
const near = cells.map(i => cells.filter(j => i !== j && (
  Math.floor(i/9) === Math.floor(j/9) || i%9 === j%9 ||
  Math.floor(i/27) === Math.floor(j/27) && Math.floor(i%9/3) === Math.floor(j%9/3))));
function count(grid) {
  let index, best;
  for (const i of cells) {
    if (grid[i]) continue;
    const taken = new Set(near[i].map(j => grid[j]));
    const possible = [1,2,3,4,5,6,7,8,9].filter(n => !taken.has(n));
    if (!possible.length) return 0;
    if (!best || possible.length < best.length) {
      index = i; best = possible;
      if (best.length === 1) break;
    }
  }
  if (!best) return 1;
  let total = 0;
  for (const n of best) {
    grid[index] = n;
    total += count(grid);
    if (total >= 2) break;
  }
  grid[index] = 0;
  return total;
}
assert.equal(S.solve(Array(81).fill(0)),null);
assert.equal(S.solve([1,1,...Array(79).fill(0)]),null);
assert.deepEqual(S.levels.map(l => l.points),[100,200,400]);
for (const [level,settings] of S.levels.entries()) {
  const layouts = new Set();
  for (let k=0; k<=50; k++) {
    // Ensimmäisellä kierroksella testataan myös yritysrajan varatehtävä.
    const {puzzle,solution} = S.generate(level, k ? 24 : 0);
    assert.equal(puzzle.length,81);
    assert.equal(solution.length,81);
    const clues = puzzle.filter(Boolean).length;
    assert(clues >= settings.clues && clues <= settings.clues+1);
    for (const i of cells) {
      assert(!puzzle[i] || puzzle[i] === solution[i]);
      assert(solution[i] >= 1 && solution[i] <= 9);
      assert(near[i].every(j => solution[i] !== solution[j]));
    }
    assert.equal(count(puzzle.slice()),1,puzzle.join(''));
    assert.equal(S.grade(puzzle),level);
    layouts.add(puzzle.map(v => v ? '1' : '0').join(''));
  }
  assert(layouts.size > 30);
  console.log(settings.name + ' · 51 tehtävää tarkistettu, jokaisella yksi ratkaisu');
}
