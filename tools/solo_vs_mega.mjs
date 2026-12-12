// 히든 슬라임: 같은 Lv5 3마리를 "단독 3마리"로 둘 때와 "메가 1마리"로 합칠 때 비교 (v2.102.0)
//   node tools/solo_vs_mega.mjs [판수=10]   환경 변수: PLV · START · ZONES(기본 3) · PIT(기본 25) · KEYS=A,B,.. (기본 전체 히든) · SHARD=i/n (분할 실행)
import { createGame, step, autoPlay, makeMega, __putJokeForTest } from '../src/engine.js';
import { JOKES } from '../src/data.js';
import { newProfile, modsOf, UPGRADES } from '../src/meta.js';
import * as ENG from '../src/engine.js';

const N = +process.argv[2] || 10, START = +process.env.START || 60, ZONES = Math.max(0, Math.min(6, +(process.env.ZONES ?? 3))), PIT = +(process.env.PIT ?? 25);
const [up, res, stones] = (process.env.PLV || '200,10,5000').split(',').map(Number);
let KEYS = (process.env.KEYS || JOKES.map(j => j.key).join(',')).split(',');
if (process.env.SHARD) { const [i, n] = process.env.SHARD.split('/').map(Number); KEYS = KEYS.filter((_, k) => k % n === i); }
const p = newProfile();
for (const k of Object.keys(p.upgrades)) if (!UPGRADES[k].extra) p.upgrades[k] = UPGRADES[k].max !== undefined ? Math.min(UPGRADES[k].max, up) : up;
for (const k of Object.keys(p.research)) p.research[k] = res;
p.stones = stones;
const mods = { ...modsOf(p), pitMega: PIT }, deck = p.deck.slice();
const ZPOS = [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1], [1, 0]], LINE = [[1, 4], [2, 4], [3, 4]];
const run = (key, mode, i) => {
  const s = createGame(i * 7919, { tower: START, mods, deck, autoField: false });
  s.megaFirst = true;
  for (const x of [0, 1, 2]) for (let k = 0; k < 5; k++) { s.queue.unshift({ id: 9e6 + Math.random(), sym: 'Fe' }); ENG.placeFromQueue(s, 0, x, 2, 0); }
  makeMega(s, [{ x: 1, y: 2, z: 0 }, { x: 0, y: 2, z: 0 }, { x: 2, y: 2, z: 0 }]);
  const tpl = s.megas[0]; s.megas = [];
  for (let z = 0; z < ZONES; z++) s.megas.push({ ...tpl, id: s.nextId++, key: 'FeM' + z, zx: ZPOS[z][0], zy: ZPOS[z][1], hp: tpl.maxhp, cd: 0 });
  s.knownJokes = JOKES.map(j => j.key);
  for (const [x, y] of LINE) __putJokeForTest(s, key, x, y, 5);
  if (mode === 'mega') { const r = makeMega(s, LINE.map(([x, y]) => ({ x, y, z: 0 }))); if (!r.ok) return null; }
  let t = 0; while (s.phase !== 'over' && s.phase !== 'won' && t++ < 12000) { autoPlay(s); step(s); }
  return s.round;
};
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
for (const key of KEYS) {
  const so = [], me = [];
  for (let i = 1; i <= N; i++) { const a = run(key, 'solo', i), b = run(key, 'mega', i); if (a != null && b != null) { so.push(a); me.push(b); } }
  const d = me.map((v, i) => v - so[i]), m = mean(d), sd = Math.sqrt(mean(d.map(v => (v - m) ** 2)));
  console.log(`${key}\t${mean(so).toFixed(1)}\t${mean(me).toFixed(1)}\t${m >= 0 ? '+' : ''}${m.toFixed(2)}\t${(sd / Math.sqrt(d.length || 1)).toFixed(2)}\t${so.length}`);
}
