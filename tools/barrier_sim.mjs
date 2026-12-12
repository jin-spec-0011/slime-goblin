// 방벽 슬라임 5종 측정 (v2.101.0): 메가가 겹친 후반 필드에 방벽 슬라임 3마리(Lv5)를 놓고 같은 시드로 비교
//   node tools/barrier_sim.mjs [판수=12]    환경 변수: PLV=강화,연구,돌 · START(시작 층) · ZONES(메가 구역 수) · PIT=0|25 · KEYS=BARB,CONC,...
import { createGame, step, autoPlay, makeMega, __putJokeForTest } from '../src/engine.js';
import { CFG, JOKES } from '../src/data.js';
import { newProfile, modsOf, UPGRADES } from '../src/meta.js';
import * as ENG from '../src/engine.js';

const N = +process.argv[2] || 12, START = +process.env.START || 60, ZONES = Math.max(0, Math.min(6, +(process.env.ZONES ?? 5))), PIT = +(process.env.PIT ?? 25);
const [up, res, stones] = (process.env.PLV || '100,10,2000').split(',').map(Number);
const KEYS = (process.env.KEYS || 'FEFEFE,BARB,CONC,BULK,BWALL,GATE,MIX').split(',');
// 수치 조정 시험: TUNE=CONC.share=0.5,BULK.lastStand=15 (fx 값 덮어쓰기) · TUNE_HP=CONC=170 (체력)
for (const tv of (process.env.TUNE || '').split(',').filter(Boolean)) { const [path, v] = tv.split('='), [k, f] = path.split('.'); JOKES.find(j => j.key === k).fx[f] = +v; }
const p = newProfile();
for (const k of Object.keys(p.upgrades)) if (!UPGRADES[k].extra) p.upgrades[k] = UPGRADES[k].max !== undefined ? Math.min(UPGRADES[k].max, up) : up;
for (const k of Object.keys(p.research)) p.research[k] = res;
p.stones = stones;
const mods = { ...modsOf(p), pitMega: PIT }, deck = p.deck.slice();
const ZPOS = [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1], [1, 0]];
const SPOTS_ALL = [[3, 1], [1, 3], [4, 3], [0, 4], [2, 4], [4, 1], [3, 3], [1, 1], [0, 1], [4, 4]];   // 방벽 슬라임 자리 (앞쪽부터 COUNT칸)
const COUNT = Math.max(1, Math.min(SPOTS_ALL.length, +(process.env.COUNT || 3))), SPOTS = SPOTS_ALL.slice(0, COUNT);
const MIX = ['BARB', 'GATE', 'BULK', 'CONC', 'BWALL'];
const names = ['(없음)', ...KEYS];
const res2 = {}, stat = {};
for (const key of names) {
  const floors = []; let lost = 0, ticks = 0;
  for (let i = 1; i <= N; i++) {
    const s = createGame(i * 7919, { tower: START, mods, deck, autoField: false });
    s.megaFirst = true;
    for (const x of [0, 1, 2]) for (let k = 0; k < 5; k++) { s.queue.unshift({ id: 9e6 + Math.random(), sym: 'Fe' }); ENG.placeFromQueue(s, 0, x, 2, 0); }
    makeMega(s, [{ x: 1, y: 2, z: 0 }, { x: 0, y: 2, z: 0 }, { x: 2, y: 2, z: 0 }]);
    const tpl = s.megas[0]; s.megas = [];
    for (let z = 0; z < ZONES; z++) s.megas.push({ ...tpl, id: s.nextId++, key: 'FeM' + z, zx: ZPOS[z][0], zy: ZPOS[z][1], hp: tpl.maxhp, cd: 0 });
    if (key !== '(없음)') SPOTS.forEach(([x, y], n) => __putJokeForTest(s, key === 'MIX' ? MIX[n % MIX.length] : key, x, y));
    s.knownJokes = [...(s.knownJokes || []), ...KEYS];
    let t = 0, n0 = ENG.allSlimes ? ENG.allSlimes(s).length : 0;
    while (s.phase !== 'over' && s.phase !== 'won' && t++ < 12000) { autoPlay(s); step(s); }
    floors.push(s.round); ticks += t;
  }
  res2[key] = floors; stat[key] = ticks / N;
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, sd = a => Math.sqrt(mean(a.map(v => (v - mean(a)) ** 2)));
const base = res2['(없음)'];
console.log(`방벽 시험 · 배치 ${COUNT}마리 · 메가 구역 ${ZONES}개 · 구덩이 ${PIT}칸 · 시작 ${START}층 · PLV ${up},${res},${stones} · ${N}판`);
for (const [name, f] of Object.entries(res2)) { const d = f.map((v, i) => v - base[i]); console.log(`  ${name.padEnd(8)} 평균 ${mean(f).toFixed(1)} (sd ${sd(f).toFixed(1)}) · 없음 대비 ${mean(d) >= 0 ? '+' : ''}${mean(d).toFixed(2)}층 (±${(sd(d) / Math.sqrt(d.length)).toFixed(2)})`); }
