// 🎰 슬라임 고유 특성 강화 영향 측정 (v2.107.0 설계용): 같은 슬라임 3마리(Lv5)를 놓고 강화 횟수 n = 0 · 20 · 60 일 때 도달 층 비교
//   node tools/trait_sim.mjs [판수=8]   환경: PLV(기본 200,10,5000) · START(기본 60) · ZONES(기본 3) · PIT(기본 25) · NS=20,60 · KEYS=A,B,.. · SHARD=i/n
import { createGame, step, autoPlay, makeMega, __putAnyForTest } from '../src/engine.js';
import { JOKES } from '../src/data.js';
import { newProfile, modsOf, UPGRADES } from '../src/meta.js';
import { TRAIT_POOL, traitEffect } from '../src/slimetrait.js';
import * as ENG from '../src/engine.js';

const N = +process.argv[2] || 8, START = +process.env.START || 60, ZONES = Math.max(0, Math.min(6, +(process.env.ZONES ?? 3))), PIT = +(process.env.PIT ?? 25);
const NS = (process.env.NS || '20,60').split(',').map(Number);
const [up, res, stones] = (process.env.PLV || '200,10,5000').split(',').map(Number);
let KEYS = (process.env.KEYS || TRAIT_POOL.map(t => t.key).join(',')).split(',');
if (process.env.SHARD) { const [i, n] = process.env.SHARD.split('/').map(Number); KEYS = KEYS.filter((_, k) => k % n === i); }
const p = newProfile();
for (const k of Object.keys(p.upgrades)) if (!UPGRADES[k].extra) p.upgrades[k] = UPGRADES[k].max !== undefined ? Math.min(UPGRADES[k].max, up) : up;
for (const k of Object.keys(p.research)) p.research[k] = res;
p.stones = stones; p.recipes = JOKES.map(j => j.key);
const base = { ...modsOf(p), pitMega: PIT }, deck = p.deck.slice();
const ZPOS = [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1], [1, 0]], LINE = [[1, 4], [2, 4], [3, 4]];
const run = (key, n, i) => {
  const mods = { ...base, slimeTr: n ? { [key]: n } : {} };
  const s = createGame(i * 7919, { tower: START, mods, deck, autoField: false });
  s.megaFirst = true;
  for (const x of [0, 1, 2]) for (let k = 0; k < 5; k++) { s.queue.unshift({ id: 9e6 + Math.random(), sym: 'Fe' }); ENG.placeFromQueue(s, 0, x, 2, 0); }
  makeMega(s, [{ x: 1, y: 2, z: 0 }, { x: 0, y: 2, z: 0 }, { x: 2, y: 2, z: 0 }]);
  const tpl = s.megas[0]; s.megas = [];
  for (let z = 0; z < ZONES; z++) s.megas.push({ ...tpl, id: s.nextId++, key: 'FeM' + z, zx: ZPOS[z][0], zy: ZPOS[z][1], hp: tpl.maxhp, cd: 0 });
  s.knownJokes = JOKES.map(j => j.key);
  for (const [x, y] of LINE) if (!__putAnyForTest(s, key, x, y, 5)) return null;
  let t = 0; while (s.phase !== 'over' && s.phase !== 'won' && t++ < 12000) { autoPlay(s); step(s); }
  return s.round;
};
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const nameOf = Object.fromEntries(TRAIT_POOL.map(t => [t.key, t.name]));
for (const key of KEYS) {
  const b = [], rows = Object.fromEntries(NS.map(n => [n, []]));
  for (let i = 1; i <= N; i++) { const r0 = run(key, 0, i); if (r0 == null) continue; b.push(r0); for (const n of NS) rows[n].push(run(key, n, i)); }
  if (!b.length) { console.log(`${key}\t${nameOf[key]}\t-`); continue; }
  const cols = NS.map(n => { const d = rows[n].map((v, i) => v - b[i]), m = mean(d); return `${m >= 0 ? '+' : ''}${m.toFixed(2)}`; });
  console.log(`${key}\t${nameOf[key]}\t${traitEffect(key)}\t${mean(b).toFixed(1)}\t${cols.join('\t')}`);
}
