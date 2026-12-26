'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const C = require('../src/core.js');

let now = '2026-12-25T23:59:00';
const data = new Map();
const world = vm.createContext({
  window: { ZERO_CORE: C },
  localStorage: { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) },
  Date: class extends Date { constructor() { super(now); } },
});
const load = file => vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', file), 'utf8'), world);
load('storage.js');
const store = world.window.ZERO_STORAGE;
const game = { heroId: 'vanguard', difficultyId: 'standard', daily: store.today };
const record = score => store.recordDaily({ stats: { score, kills: 1, time: 10, rating: 'A' } }, game);
assert.deepEqual([60, 50, 40, 30, 20, 10, 20, 80].map(record), [1, 2, 3, 4, 5, 0, 0, 1]);
assert.equal(store.getDaily()['2026-12-25:standard'].length, 5);

let start;
const noop = () => {};
const rng = C.RNG(3);
Object.assign(world.window, {
  ZERO_GAME: { createGame: () => Object.assign(game, { rng, startRun: (hero, daily) => { game.daily = daily; } }) },
  ZERO_BOT: { createBot: noop }, ZERO_AUDIO: { init: noop, resume: noop },
  ZERO_UI: { init: deps => { start = deps.startRun; }, onRunStart: noop },
  ZERO_HUD: { init: noop }, ZERO_INPUT: { init: noop }, addEventListener: noop,
});
Object.assign(world, {
  document: { getElementById: () => ({ getContext: () => ({}) }), documentElement: { style: { setProperty: noop } } },
  performance: { now: () => 0 }, URLSearchParams, location: { search: '' },
  getComputedStyle: () => ({ getPropertyValue: () => '0' }), requestAnimationFrame: noop,
});
load('main.js');
now = '2026-12-26T00:01:00';
assert.equal(store.dailyBest(), null);
assert.equal(record(99), 1);
assert.equal(store.dailyBest('standard', '2026-12-25').score, 99);
start(false, true);
assert.equal(game.daily.date, '2026-12-26');
assert.equal(rng(), C.RNG(20261226)());
assert.equal(record(10), 1);
assert.equal(store.dailyBest().score, 10);
assert.equal(store.dailyBest('challenge'), null);
console.log('PASS: top five, tied cutoff, midnight settlement and fresh daily seed.');
