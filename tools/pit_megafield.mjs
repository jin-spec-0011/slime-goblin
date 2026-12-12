// 메가가 여러 개 겹쳐 있는 후반 필드를 재현해 구덩이 두 층을 비교한다 (v2.99.x 4단계 보강)
//   node tools/pit_megafield.mjs [판수=20]    환경 변수: PLV · START(시작 층, 기본 60) · ZONES(메가 구역 수 1~6, 기본 5)
import { createGame, step, autoPlay, makeMega, PATH } from '../src/engine.js';
import { CFG } from '../src/data.js';
import { newProfile, modsOf, UPGRADES } from '../src/meta.js';
import * as ENG from '../src/engine.js';

const N = +process.argv[2] || 20, START = +process.env.START || 60, ZONES = Math.max(1, Math.min(6, +process.env.ZONES || 5));
const [up, res, stones] = (process.env.PLV || '100,10,2000').split(',').map(Number);
const p = newProfile();
for (const k of Object.keys(p.upgrades)) if (!UPGRADES[k].extra) p.upgrades[k] = UPGRADES[k].max !== undefined ? Math.min(UPGRADES[k].max, up) : up;
for (const k of Object.keys(p.research)) p.research[k] = res;
p.stones = stones;
const mods = modsOf(p), deck = p.deck.slice();
const ZPOS = [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1], [1, 0]];
const cfgs = {
  '꺼짐': { PIT_MEGA: 0, PIT_M_SHARE: false, PIT_SPLIT: false },
  '메가만 상대(25칸)': { PIT_MEGA: 25, PIT_M_SHARE: false, PIT_SPLIT: false },
  '슬라임도 상대(25칸)': { PIT_MEGA: 25, PIT_M_SHARE: true, PIT_SPLIT: false },
  '반반(25칸)': { PIT_MEGA: 25, PIT_M_SHARE: true, PIT_SPLIT: true },
};
const res2 = {};
for (const [name, c] of Object.entries(cfgs)) {
  Object.assign(CFG, c); const floors = [];
  for (let i = 1; i <= N; i++) {
    const s = createGame(i * 7919, { tower: START, mods, deck, autoField: false });
    s.megaFirst = true;
    // 메가 템플릿 1개를 만든 뒤 여러 구역으로 복제 (겹치는 구역 포함)
    for (const x of [0, 1, 2]) for (let k = 0; k < 5; k++) { s.queue.unshift({ id: 9e6 + Math.random(), sym: 'Fe' }); ENG.placeFromQueue(s, 0, x, 2, 0); }
    makeMega(s, [{ x: 1, y: 2, z: 0 }, { x: 0, y: 2, z: 0 }, { x: 2, y: 2, z: 0 }]);
    const tpl = s.megas[0]; s.megas = [];
    for (let z = 0; z < ZONES; z++) s.megas.push({ ...tpl, id: s.nextId++, key: 'FeM' + z, zx: ZPOS[z][0], zy: ZPOS[z][1], hp: tpl.maxhp, cd: 0 });
    let t = 0; while (s.phase !== 'over' && s.phase !== 'won' && t++ < 12000) { autoPlay(s); step(s); }
    floors.push(s.round);
  }
  res2[name] = floors;
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, sd = a => Math.sqrt(mean(a.map(v => (v - mean(a)) ** 2)));
const base = res2['꺼짐'];
console.log(`메가 구역 ${ZONES}개(겹침 포함) · 시작 ${START}층 · PLV ${up},${res},${stones} · ${N}판`);
for (const [name, f] of Object.entries(res2)) { const d = f.map((v, i) => v - base[i]); console.log(`  ${name}: 평균 ${mean(f).toFixed(1)} (sd ${sd(f).toFixed(1)}) · 같은 시드 대비 ${mean(d) >= 0 ? '+' : ''}${mean(d).toFixed(2)}층 (±${(sd(d) / Math.sqrt(d.length)).toFixed(2)})`); }
