// 핵심 규칙 단위 테스트: node tools/test.mjs
import { towerGemAt, CFG, ROUND_TABLE, GOBLINS, CHAPTERS, FUSIONS, RECIPES, ATTRS, JOKES, ELEMENTS } from '../src/data.js';
const ELEMENTS_U = ELEMENTS.find(e => e.sym === 'U');
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as META from '../src/meta.js';
import * as ON from '../src/online.js';
import * as NOTES from '../src/notes.js';
import { setMods, towerRound } from '../src/engine.js';
import * as ENG from '../src/engine.js';
import * as SIM from './sim.mjs';
const TOWER_HP = f => (1 + (1.05 - 1)) * Math.pow(1.14, f - 1);
import { createGame, step, affinity, autoPlay, placeFromQueue, moveSlime, combine, makeMega, recipeHint, getCell, PATH } from '../src/engine.js';
let pass = 0, fail = 0;
// 기존 규칙 테스트는 빈 필드를 전제로 하므로 자동 배치를 끄고 실행
const cg = seed => createGame(seed, { autoField: false });
const t = (name, cond) => { cond ? pass++ : (fail++, console.log('FAIL', name)); };
const INTRO_STAGES_TEXT = () => readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/data.js', import.meta.url), 'utf8');
const put = (s, sym, x, y, z) => { s.queue.unshift({ id: 9e6 + Math.random(), sym }); return placeFromQueue(s, 0, x, y, z); };

let s = cg(1);
t('배치', put(s, 'H', 0, 0, 0).ok && getCell(s, 0, 0, 0).key === 'H');
t('겹치기 Lv2', put(s, 'H', 0, 0, 0).ok && getCell(s, 0, 0, 0).lv === 2);
t('다른 원소 겹치기 거부', !put(s, 'O', 0, 0, 0).ok);
put(s, 'H', 1, 0, 0);
t('이동 겹치기 Lv3', moveSlime(s, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }).ok && getCell(s, 0, 0, 0).lv === 3);
s = cg(2);
put(s, 'H', 0, 0, 0); put(s, 'H', 1, 0, 0); put(s, 'O', 2, 0, 0);
const L = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }];
t('족보 일치 힌트', recipeHint(s, L).state === 'match');
const c0 = s.catalysts;
t('H2O 합성', combine(s, L).ok && getCell(s, 0, 0, 0).key === 'H2O' && getCell(s, 0, 0, 0).kind === 'compound' && s.catalysts === c0 - 1);
// 속성 합성은 2마리 전용 -> 족보가 아닌 3마리 조합은 혼합물
put(s, 'C', 3, 0, 0); put(s, 'N', 4, 0, 0); put(s, 'U', 0, 1, 0);
const L2 = [{ x: 3, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }];
t('혼합물 (족보 아닌 3마리)', combine(s, L2).ok && getCell(s, 3, 0, 0).kind === 'mixture');
s.catalysts = 0; put(s, 'C', 0, 1, 0); put(s, 'O', 1, 1, 0);
t('촉매 없으면 거부', !combine(s, [{ x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }]).ok);
// 속성 합성: 물 + 불 = 수증기, H(불 속성) + 물 = 수증기, 전기 + 불 = 플라즈마
s = cg(8); s.catalysts = 5; s.knownJokes = [];   // v2.39.0 온천(불+물) 레시피가 없을 때만 수증기
put(s, 'WATER', 0, 0, 0); put(s, 'FIRE', 1, 0, 0);
t('물+불 = 수증기 (온천 레시피 없을 때)', combine(s, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }]).ok && getCell(s, 0, 0, 0).key === 'STEAM' && getCell(s, 0, 0, 0).kind === 'fusion');
put(s, 'H', 2, 0, 0); put(s, 'WATER', 3, 0, 0);
t('H(불 속성)+물 = 수증기', combine(s, [{ x: 2, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }]).ok && getCell(s, 2, 0, 0).key === 'STEAM');
{ // v2.76.0 규소(Si) 조합
  const z = cg(8); z.catalysts = 20; z.knownJokes = ['SIPU', 'SISOL', 'SILICONE'];
  const C2 = (a, b, y) => { put(z, a, 0, y, 0); put(z, b, 1, y, 0); combine(z, [{ x: 0, y, z: 0 }, { x: 1, y, z: 0 }]); return getCell(z, 0, y, 0)?.key; };
  t('v2.76.0 규소+불 = 용융 규소 · 규소+전기 = 활성 규소 · 규소+염소(독) = 다공성 규소 · 규소+탄소 = 탄화규소',
    C2('Si', 'FIRE', 0) === 'Si_FIRE' && C2('Si', 'ELEC', 1) === 'Si_ELEC' && C2('Si', 'Cl', 2) === 'Si_POISON' && C2('Si', 'C', 3) === 'SiC');
  const z2 = cg(8); z2.catalysts = 20; z2.knownJokes = ['SIPU', 'SISOL', 'SILICONE'];
  put(z2, 'Si', 0, 0, 0); put(z2, 'Si', 1, 0, 0); put(z2, 'ELEC', 2, 0, 0); combine(z2, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }]);
  put(z2, 'Si', 0, 1, 0); put(z2, 'O', 1, 1, 0); put(z2, 'O', 2, 1, 0); combine(z2, [{ x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 2, y: 1, z: 0 }]);
  t('v2.76.0 Si×2+전기 = 반도체 칩(SiPU) · Si+O×2 = 이산화규소', getCell(z2, 0, 0, 0)?.key === 'SIPU' && getCell(z2, 0, 1, 0)?.key === 'SiO2');
  const z3 = cg(8); z3.catalysts = 20; z3.knownJokes = [];
  t('v2.76.0 일반 대지+불(탄소+불)은 그대로 용암 (규소 전용 합성 아님)', (put(z3, 'C', 0, 0, 0), put(z3, 'FIRE', 1, 0, 0), combine(z3, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }]), getCell(z3, 0, 0, 0)?.key === 'LAVA'));
}
put(s, 'ELEC', 0, 1, 0); put(s, 'FIRE', 1, 1, 0);
t('전기+불 = 플라즈마(관통)', combine(s, [{ x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }]).ok && getCell(s, 0, 1, 0).pierce === true);
t('화학 족보가 속성 합성보다 우선(H2O)', (() => { put(s, 'H', 2, 1, 0); put(s, 'H', 3, 1, 0); put(s, 'O', 4, 1, 0); combine(s, [{ x: 2, y: 1, z: 0 }, { x: 3, y: 1, z: 0 }, { x: 4, y: 1, z: 0 }]); return getCell(s, 2, 1, 0).key === 'H2O'; })());
// 상성: 기마는 물 약점(x1.5), 바람 내성(x0.5)
const rider = { weak: GOBLINS.rider.weak, resist: GOBLINS.rider.resist };
put(s, 'WATER', 0, 2, 0); put(s, 'O', 1, 2, 0); put(s, 'C', 2, 2, 0);
t('기마 vs 물 = 약점 1.5', affinity(getCell(s, 0, 2, 0), rider) === 1.5);
t('기마 vs 산소(바람) = 내성 0.5', affinity(getCell(s, 1, 2, 0), rider) === 0.5);
t('기마 vs 탄소(대지) = 보통 1', affinity(getCell(s, 2, 2, 0), rider) === 1);
// 개편 고블린 능력
s = cg(9); s.queue = []; s.prepLeft = 1; step(s); s.spawnList = [];
const mk = (type, idx) => { const d = GOBLINS[type]; const g = { id: 1e6 + idx, type, name: d.name, hp: 10, maxhp: 100, atk: d.atk, def: d.def, spd: 0, leak: 1, multi: 1, range: 0, aura: false, evade: 0, cleanse: false, weak: d.weak, resist: d.resist, immune: d.immune || [], heal: d.heal || 0, feast: d.feast || 0, atkBuff: 1, idx, pit: false, st: {}, fights: 0, dead: false, mv: 0 }; s.goblins.push(g); return g; };
const sh = mk('shaman', 10), ally = mk('normal', 11);
s.tick = 1; step(s);
t('주술사: 주변 고블린 회복', ally.hp > 10 && sh.hp > 10);
s.goblins = []; const ck = mk('cook', 5), friend = mk('fighter', 6);
ck.hp = 1; s.cells[0][PATH[5][1]][PATH[5][0]] = null;
put(s, 'FIRE', PATH[5][0], PATH[5][1], 0); getCell(s, PATH[5][0], PATH[5][1], 0).lv = 5;
ck.pit = true; step(s);
t('요리사: 쓰러지면 주변 회복 + 공격 버프', ck.dead && friend.hp > 10 && friend.atkBuff === 1.2);
s.goblins = []; const gm = mk('gasmask', 15);
put(s, 'Cl', PATH[15][0], PATH[15][1], 0); gm.pit = true; gm.hp = 100; step(s);
t('방독: 독 면역', !gm.st.poison);
// 메가
s = cg(3);
for (const x of [0, 1, 2]) for (let i = 0; i < 5; i++) put(s, 'Fe', x, 2, 0);
const M = [{ x: 1, y: 2, z: 0 }, { x: 0, y: 2, z: 0 }, { x: 2, y: 2, z: 0 }];
s.round = CFG.MEGA_ROUND - 1;
t(`메가 ${CFG.MEGA_ROUND}라운드 전 거부`, !makeMega(s, M).ok);
s.round = CFG.MEGA_ROUND;
t('메가 생성', makeMega(s, M).ok && s.megas.length === 1 && !getCell(s, 1, 2, 0));
// 함정 규칙: 슬라임 없는 칸 통과, 있는 칸에서 빠짐, 일반 고블린 무공격
s = cg(4); s.queue = [];
put(s, 'Fe', PATH[3][0], PATH[3][1], 0);
s.prepLeft = 1; step(s);
const fe = getCell(s, PATH[3][0], PATH[3][1], 0); const hp0 = fe.hp;
for (let i = 0; i < 4; i++) step(s);
const g = s.goblins.find(v => v.idx === 3);
t('슬라임 칸에서 구덩이 빠짐', g && g.pit);
t('일반 고블린은 슬라임 공격 안 함', fe.hp === hp0);
// 1칸씩 빠지기: 1번 칸 구덩이에 1마리가 빠져 있으면 뒤 고블린은 지나쳐 진행
s = cg(7); s.queue = [];
put(s, 'Fe', PATH[0][0], PATH[0][1], 0); getCell(s, PATH[0][0], PATH[0][1], 0).lv = 5;
s.prepLeft = 1; step(s); step(s); step(s); step(s);
const inPit = s.goblins.filter(v => v.pit && v.idx === 0).length;
const passed = s.goblins.filter(v => !v.pit && v.idx > 0).length;
t('구덩이에는 1마리만', inPit === 1);
t('뒤 고블린은 다음 칸으로 진행', passed >= 1);
// 빈 맵 → 전원 통과 → 거점 피해
s = cg(5); s.queue = []; s.prepLeft = 1;
let n = 0; while (s.phase !== 'prep' || n < 2) { step(s); n++; if (n > 200) break; s.queue = []; }
const leakR1 = ROUND_TABLE[0].reduce((a, [type, n]) => a + GOBLINS[type].leak * n, 0); // 기본 단계: 물량 x1
t(`빈 맵 통과 시 거점 -${leakR1} (거점 배율 없음)`, s.baseHp === CFG.BASE_HP - leakR1);
// 패배 판정
s = cg(6); s.baseHp = 1; s.prepLeft = 1; n = 0;
while (s.phase !== 'over' && n++ < 200) { s.queue = []; step(s); }
t('거점 0 → 패배', s.phase === 'over');
// 자동 배치: 시작 슬라임은 필드로, 필드가 가득 차면 그때부터 덱으로
{
  const a = createGame(11);
  t('시작 슬라임 필드 랜덤 배치', a.cells.flat(2).filter(Boolean).length === CFG.START_SLIMES && a.queue.length === 0);
  let guard = 0;
  while (a.cells.flat(2).filter(Boolean).length < CFG.W * CFG.H && guard++ < 500) step(a);
  t('지급 슬라임은 필드 빈칸부터 채움 (덱 비어 있음)', a.cells.flat(2).filter(Boolean).length === CFG.W * CFG.H && a.queue.length === 0);
  a.goblins = []; a.spawnList = ['normal']; // 슬라임이 쓰러지지 않게 고블린 제거
  const lvSum = () => a.cells.flat(2).filter(Boolean).reduce((n, c) => n + c.lv, 0), lv0 = lvSum(), lost0 = a.lost;
  for (let i = 0; i < CFG.DROP_EVERY * 3; i++) step(a);
  t('필드가 가득 차면 덱에 쌓지 않고 같은 원소에 자동 겹치기 (없으면 지급 생략)', a.queue.length === 0 && a.cells.flat(2).filter(Boolean).length === CFG.W * CFG.H && (lvSum() > lv0 || a.lost > lost0));
}
// 오우거: 5라운드부터 챕터 번호만큼(최대 5) 매 라운드 등장, 빙결·기절 면역
{
  const ok = CHAPTERS.every(c => c.rounds.every((r, i) => {
    const g = (r.find(([k]) => k === 'giant') || [0, 0])[1];
    return g === (i + 1 >= 5 ? 1 : 0);
  }));
  t('오우거 편성: 5라운드부터 매 라운드 1마리', ok);
  t('탑 오우거: 층마다 1마리', towerRound(1).find(([k]) => k === 'giant')[1] === 1 && towerRound(30).find(([k]) => k === 'giant')[1] === 1);
  t('오우거 빙결·기절 면역', GOBLINS.giant.immune.includes('freeze') && GOBLINS.giant.immune.includes('stun'));
  t('오우거 속성 상성 없음', !GOBLINS.giant.weak.length && !GOBLINS.giant.resist.length);
}
// 조합 메가: 같은 조합 슬라임 Lv5 x3, 동시에 1마리만, 파괴되면 다시 가능
{
  const mk = (s, x, y, sym) => { for (let l = 0; l < 5; l++) { s.queue.unshift({ id: Math.random(), sym }); placeFromQueue(s, 0, x, y, 0); } };
  const s = cg(21); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.round = 6; s.catalysts = 9;
  const made = [];
  for (let k = 0; k < 6; k++) {                    // 뇌운(전기+바람) Lv5 6마리
    const y = Math.floor(k / 2) + (k >= 4 ? 1 : 0), x0 = (k % 2) * 2;
    mk(s, x0, y, 'ELEC'); mk(s, x0 + 1, y, 'O');
    const r = combine(s, [{ x: x0, y, z: 0 }, { x: x0 + 1, y, z: 0 }]);
    if (r.ok) made.push({ x: x0, y, z: 0 });
  }
  t('조합 슬라임 Lv5 생성', made.length === 6 && getCell(s, made[0].x, made[0].y, 0).lv === 5);
  const r1 = makeMega(s, made.slice(0, 3));
  t('조합 메가 생성', r1.ok && s.megas.length === 1 && s.megas[0].combo);
  const r2 = makeMega(s, made.slice(3, 6));
  t('같은 조합 메가를 또 만들면 새 구역 대신 ★2 (v2.31.0)', r2.ok && s.megas.length === 1 && s.megas[0].star === 2);
}
// 교착 방지: 얼음 내성 주술사 2마리가 질소(빙결) 슬라임에 갇혀 서로 회복해도 결국 쓰러짐
{
  const s2 = cg(21); s2.prepLeft = 1; step(s2); s2.spawnList = [];
  for (const i of [4, 6]) { put(s2, 'N', PATH[i][0], PATH[i][1], 0); getCell(s2, PATH[i][0], PATH[i][1], 0).lv = 5; }
  const d = GOBLINS.shaman;
  for (const i of [4, 6]) s2.goblins.push({ id: 5e6 + i, type: 'shaman', name: d.name, hp: 90, maxhp: 90, atk: 3, def: 0, spd: 0, leak: 2, multi: 1, range: 0, aura: false, evade: 0, cleanse: false, weak: d.weak, resist: d.resist, immune: [], heal: d.heal, feast: 0, atkBuff: 1, idx: i, pit: true, st: {}, fights: 0, dead: false, mv: 0 });
  let n = 0; while (s2.goblins.length && n++ < 200) step(s2);
  t('교착 방지: 서로 회복하는 갇힌 주술사도 200초 안에 쓰러짐', s2.goblins.length === 0);
}
// 조합 확장: 8속성 28쌍 전부 결과 존재, 모든 조합 슬라임에 전용 그림 존재
{
  const GEN = FUSIONS.filter(f => !f.needEl), A = Object.keys(ATTRS), pairs = new Set(GEN.map(f => [...f.pair].sort().join('+')));
  let all = true; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (!pairs.has([A[i], A[j]].sort().join('+'))) all = false;
  t('속성 합성: 28쌍 모두 결과 존재 (라듐 전용 합성 제외)', all && GEN.length === 28);
  const missing = [...FUSIONS.map(f => f.key), ...RECIPES.map(r => r.key)].filter(k => !existsSync(new URL(`../assets/slime_${k}.png`, import.meta.url)));
  t(`조합 슬라임 전용 그림 (${FUSIONS.length + RECIPES.length}종)`, missing.length === 0);
  // v2.63.0 라듐
  const sr = cg(63); sr.catalysts = 20; sr.knownJokes = [];
  const RC = (...c) => combine(sr, c.map(([x, y]) => ({ x, y, z: 0 })));
  put(sr, 'Ra', 0, 0, 0); put(sr, 'Fe', 1, 0, 0); RC([0, 0], [1, 0]);
  t('Ra + 철(대지) = 라듐 광석 (레시피 없을 때)', getCell(sr, 0, 0, 0)?.key === 'RAORE');
  put(sr, 'Ra', 2, 0, 0); put(sr, 'O', 3, 0, 0); RC([2, 0], [3, 0]);
  t('Ra + 산소(바람) = 라듐 안개', getCell(sr, 2, 0, 0)?.key === 'RAMIST');
  put(sr, 'Ra', 4, 0, 0); put(sr, 'Na', 0, 1, 0); RC([4, 0], [0, 1]);
  t('Ra + 나트륨(전기) = 라듐 열선 (alt 쌍)', getCell(sr, 4, 0, 0)?.key === 'RAHEAT' && getCell(sr, 4, 0, 0).pierce);
  put(sr, 'Ra', 1, 1, 0); put(sr, 'Cl', 2, 1, 0); put(sr, 'Cl', 3, 1, 0); RC([1, 1], [2, 1], [3, 1]);
  t('Ra + Cl×2 = 염화라듐 (효과 2개)', getCell(sr, 1, 1, 0)?.key === 'RaCl2' && getCell(sr, 1, 1, 0).status.length === 2);
  put(sr, 'U', 4, 1, 0); put(sr, 'C', 0, 2, 0); RC([4, 1], [0, 2]);
  t('Ra 아닌 방사(U) + 대지 = 기존 일반 합성 유지', getCell(sr, 4, 1, 0)?.key === 'ORE');
  sr.knownJokes = null; put(sr, 'Ra', 1, 2, 0); put(sr, 'Fe', 2, 2, 0);
  t('Ra + Fe: 레시피 보유 시 비밀 족보 RARE 우선', recipeHint(sr, [{ x: 1, y: 2, z: 0 }, { x: 2, y: 2, z: 0 }]).joke?.key === 'RARE');
  // v2.64.0 티타늄
  const st2 = cg(65); st2.catalysts = 20; st2.knownJokes = [];
  const TC = (...c) => combine(st2, c.map(([x, y]) => ({ x, y, z: 0 })));
  put(st2, 'Ti', 0, 0, 0); put(st2, 'Fe', 1, 0, 0); TC([0, 0], [1, 0]);
  t('Ti + Fe = 티타늄 합금 (같은 대지 속성도 화학 족보)', getCell(st2, 0, 0, 0)?.key === 'TIALLOY' && getCell(st2, 0, 0, 0).fx?.thorns > 0);
  put(st2, 'Ti', 2, 0, 0); put(st2, 'U', 3, 0, 0); TC([2, 0], [3, 0]);
  t('Ti + U = 방사 장갑 (속성 합성보다 화학 족보 우선)', getCell(st2, 2, 0, 0)?.key === 'TIARMOR');
  put(st2, 'Ti', 4, 0, 0); put(st2, 'FIRE', 0, 1, 0); TC([4, 0], [0, 1]);
  t('Ti + 불: 레시피 없으면 일반 속성 합성(용암)', getCell(st2, 4, 0, 0)?.key === 'LAVA');
  st2.knownJokes = null; put(st2, 'Ti', 1, 1, 0); put(st2, 'FIRE', 2, 1, 0);
  t('Ti + 불: 레시피 보유 시 프라이팬', recipeHint(st2, [{ x: 1, y: 1, z: 0 }, { x: 2, y: 1, z: 0 }]).joke?.key === 'TIPAN');
  t('Ti 원소: 받는 피해 -20% 효과 보유', ENG.codexSlime('element', 'Ti').fx?.guard === 0.2);
  // 방어 효과: 같은 고블린 공격 30초 동안 받은 피해 비교
  const tank = (kind, key) => { const s = createGame(66, { autoField: false }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.round = 3; s.phase = 'run'; s.spawnList = []; s.dropAcc = -1e9;
    const [x, y] = PATH[4]; const sl = ENG.codexSlime(kind, key, s.mods, 3); sl.id = s.nextId++; sl.maxhp = sl.hp = 1e6; sl.atk = 0; sl.status = []; s.cells[0][y][x] = sl;
    const g = ENG.__makeGoblinForTest(s, 'fighter'); g.maxhp = g.hp = 1e9; g.atk = 40; g.idx = 4; g.pit = true; g.hold = 0; s.goblins = [g];
    for (let i = 0; i < 30; i++) { step(s); s.phase = 'run'; } return { taken: 1e6 - sl.hp, back: 1e9 - g.hp }; };
  const fe = tank('element', 'Fe'), ti = tank('element', 'Ti'), can = tank('joke', 'TINCAN'), pan = tank('joke', 'TIPAN'), tooth = tank('joke', 'TITOOTH');
  t('티타늄: 철보다 받는 피해 적음', ti.taken < fe.taken);
  t('통조림: 주기 무적으로 받는 피해 감소', can.taken < fe.taken);
  t('프라이팬: 받은 공격 반사', pan.back > 0);
  t('임플란트: 자가 회복으로 체력 유지', tooth.taken < fe.taken);
  // 붕괴: 표식 누적 후 3초 뒤 폭발 (앞뒤 1칸 포함)
  const sd = createGame(64, { autoField: false }); sd.cells.forEach(f => f.forEach(r => r.fill(null))); sd.queue = []; sd.round = 3; sd.phase = 'run'; sd.spawnList = []; sd.dropAcc = -1e9;
  const [rx, ry] = PATH[3]; put(sd, 'Ra', rx, ry, 0);
  const g1 = ENG.__makeGoblinForTest(sd, 'normal'), g2 = ENG.__makeGoblinForTest(sd, 'normal');
  g1.maxhp = g1.hp = g2.maxhp = g2.hp = 1e7; g1.atk = g2.atk = 0; g1.idx = 3; g1.pit = true; g2.idx = 2; g2.spd = 0; sd.goblins = [g1, g2];
  const log = []; for (let i = 0; i < 6; i++) { sd.fx = []; ENG.step(sd); log.push(sd.fx.some(f => f.k === 'decay')); }
  t('붕괴: 첫 표식 후 3초 뒤 1회 폭발 · 뒤 칸 고블린도 피해', log.indexOf(true) === 3 && log.filter(Boolean).length === 1 && g2.hp < g2.maxhp);
  const s3 = cg(31); s3.catalysts = 9;
  put(s3, 'H', 0, 0, 0); put(s3, 'Cl', 1, 0, 0);
  t('H + Cl = 염산(화학 족보가 속성 합성보다 우선)', combine(s3, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }]).ok && getCell(s3, 0, 0, 0).key === 'HCl');
  put(s3, 'FIRE', 2, 0, 0); put(s3, 'Fe', 3, 0, 0);
  t('불 + 철(대지) = 용암', combine(s3, [{ x: 2, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }]).ok && getCell(s3, 2, 0, 0).key === 'LAVA');
}
// 비밀 족보(말장난)
{
  const s4 = cg(41); s4.catalysts = 20;
  const C = (...cells) => combine(s4, cells.map(([x, y]) => ({ x, y, z: 0 })));
  put(s4, 'He', 0, 0, 0); put(s4, 'He', 1, 0, 0);
  const r1 = C([0, 0], [1, 0]);
  t('He + He = 헤헤 (같은 원소끼리도 비밀 족보)', r1.ok && r1.joke === 'HEHE' && getCell(s4, 0, 0, 0).kind === 'joke');
  const hp0 = s4.baseHp; put(s4, 'S', 2, 0, 0); put(s4, 'O', 3, 0, 0); put(s4, 'S', 4, 0, 0);
  t('S + O + S = 구조 신호 (거점 +3)', C([2, 0], [3, 0], [4, 0]).joke === 'SOS' && s4.baseHp === hp0 + 3);
  const c0 = s4.catalysts; ['H', 'O', 'H', 'O', 'H'].forEach((k, i) => put(s4, k, i, 1, 0)); put(s4, 'O', 0, 2, 0);
  t('H×3 + O×3 = 산타 (촉매 +2, 사용 1)', C([0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [0, 2]).joke === 'HOHOHO' && s4.catalysts === c0 - 1 + 2);
  put(s4, 'Na', 1, 2, 0); put(s4, 'WATER', 2, 2, 0); put(s4, 'WATER', 3, 2, 0);
  t('Na + 물 = 감전수 (먼저 있던 속성 합성 우선)', recipeHint(s4, [{ x: 1, y: 2, z: 0 }, { x: 2, y: 2, z: 0 }]).state === 'fusion');
  t('Na + 물×2 = 나트륨 다이빙 (v2.39.0 재료 변경)', C([1, 2], [2, 2], [3, 2]).joke === 'NADIVE');
  put(s4, 'FIRE', 0, 3, 0); put(s4, 'WATER', 1, 3, 0); put(s4, 'ELEC', 2, 3, 0);
  t('불 + 물 + 전기 = 전기밥솥', C([0, 3], [1, 3], [2, 3]).joke === 'COOKER');
  put(s4, 'Fe', 1, 4, 0); const nb = getCell(s4, 1, 4, 0); nb.hp = 1;
  put(s4, 'C', 0, 4, 0); s4.cells[0][4][0] = s4.cells[0][3][0]; s4.cells[0][3][0] = null; // 밥솥을 (0,4)로 옮겨 Fe 옆에 둠
  s4.prepLeft = 99; s4.phase = 'run'; s4.spawnList = []; s4.goblins = []; step(s4);
  t('전기밥솥: 옆 슬라임 회복', nb.hp > 1);
  const miss = JOKES.map(j => j.key).filter(k => !existsSync(new URL(`../assets/slime_${k}.png`, import.meta.url)));
  t(`비밀 족보 ${JOKES.length}종 전용 그림`, miss.length === 0);
}
// 자동 조합 모드
{
  const s5 = cg(51); s5.catalysts = 0; s5.queue = []; // 덱 비우기 (시작 카드가 먼저 처리되지 않게)
  put(s5, 'C', PATH[0][0], PATH[0][1], 0); put(s5, 'C', PATH[10][0], PATH[10][1], 0);
  const s5b = cg(55); s5b.catalysts = 0; s5b.queue = [];
  put(s5b, 'C', PATH[0][0], PATH[0][1], 0); put(s5b, 'C', PATH[10][0], PATH[10][1], 0);
  t('자동: 빈칸이 안 채워지는 조건에선 겹치지 않음 (Lv1 둘 > Lv2 하나)', autoPlay(s5b).length === 0);
  s5.autoField = true; // 실제 게임처럼 빈칸이 다시 채워지는 조건에서만 겹치기가 이득
  const d = autoPlay(s5);
  t('자동: 같은 슬라임을 경로 앞쪽으로 겹침', d.length >= 1 && getCell(s5, PATH[0][0], PATH[0][1], 0).lv === 2 && !getCell(s5, PATH[10][0], PATH[10][1], 0));
  const s6 = cg(52); s6.catalysts = 1; s6.queue = [];
  put(s6, 'H', 0, 0, 0); put(s6, 'Cl', 1, 0, 0);
  const d2 = autoPlay(s6);
  t('자동: 촉매가 있으면 이득이 큰 조합 실행 (H+Cl=염산)', d2.some(x => /HCl/.test(x.msg)) && s6.catalysts === 0);
  const s7 = cg(53); s7.catalysts = 1; s7.queue = [];
  put(s7, 'He', 0, 0, 0); put(s7, 'He', 1, 0, 0); const d3 = autoPlay(s7);
  t('자동: 비밀 족보 vs 겹치기 중 이득이 큰 쪽 선택 (He+He)', d3.some(x => x.joke === 'HEHE') || getCell(s7, 0, 0, 0)?.lv === 2);
  // 자동 모드로 챕터 1 전체를 방치해도 오류 없이 끝남
  const g = createGame(54, { chapter: 1 }); let n = 0;
  while (g.phase !== 'over' && g.phase !== 'won' && n++ < 3000) { autoPlay(g); step(g); }
  t('자동: 챕터 1 방치 플레이가 끝까지 진행', g.phase === 'won' || g.phase === 'over');
}
// 성장(메타) 시스템
{
  const p = META.newProfile(); p.gold = 1000;
  const c0 = META.upgradeCost('atk', 0);
  t('강화 구매: 골드 차감 + 레벨업', META.buyUpgrade(p, 'atk').ok && p.upgrades.atk === 1 && p.gold === 1000 - c0);
  t('강화 비용은 레벨마다 증가', META.upgradeCost('atk', 5) > META.upgradeCost('atk', 4));
  p.upgrades.drop = 4; t('최대 레벨 강화는 구매 불가', !META.buyUpgrade(p, 'drop').ok);
  const g1 = createGame(61, { chapter: 1, autoField: false });
  const g2 = createGame(61, { chapter: 1, autoField: false, mods: META.modsOf({ ...META.newProfile(), upgrades: { ...META.newProfile().upgrades, atk: 10 } }) });
  put(g1, 'FIRE', 0, 0, 0); put(g2, 'FIRE', 0, 0, 0);
  t('공격력 강화 10레벨 = 슬라임 공격 2배', Math.abs(getCell(g2, 0, 0, 0).atk / getCell(g1, 0, 0, 0).atk - 2) < 0.01);
  const prof = META.newProfile(); prof.upgrades.hp = 5; setMods(g1, META.modsOf(prof));
  t('게임 중 강화 즉시 반영 (체력 +50%)', Math.abs(getCell(g1, 0, 0, 0).maxhp / getCell(g2, 0, 0, 0).maxhp - 1.5) < 0.05);
  const d = createGame(62, { chapter: 2, deck: ['FIRE', 'WATER', 'ELEC', 'N'] });
  for (let i = 0; i < 60; i++) step(d);
  t('덱 편성: 덱에 있는 슬라임만 지급', d.cells.flat(2).filter(Boolean).every(sl => ['FIRE', 'WATER', 'ELEC', 'N'].includes(sl.key) || sl.kind !== 'element') && d.queue.every(q => ['FIRE', 'WATER', 'ELEC', 'N'].includes(q.sym)));
  const tw = createGame(63, { tower: 1, autoField: false }); tw.prepLeft = 1; step(tw); tw.spawnList = []; tw.goblins = []; step(tw);
  t('무한의 탑: 층을 깨면 다음 층으로 (끝나지 않음)', tw.tower && tw.round === 2 && tw.phase === 'prep');
  const w1 = createGame(64, { tower: 1 }), w9 = createGame(64, { tower: 9 });
  for (const w of [w1, w9]) { w.prepLeft = 1; step(w); w.spawnList = ['fighter']; step(w); }
  t('무한의 탑: 높은 층 고블린이 더 강함', w9.goblins[0].maxhp > w1.goblins[0].maxhp * 2);
  const pr = META.newProfile(); pr.towerBest = 20; pr.gold = 999; pr.upgrades.atk = 7; pr.research.fire = 2;
  const r = META.prestige(pr);
  t('환생: 현자의 돌 획득, 골드·강화 초기화, 연구 유지', r.ok && pr.stones === 8 && pr.gold === 0 && pr.upgrades.atk === 0 && pr.research.fire === 2);
  t('환생: 같은 기록으로 반복 환생 불가', !META.prestige(pr).ok);
  const of = META.newProfile(); of.goldRate = 120; of.lastSeen = Date.now() - 3600 * 1000;
  t('오프라인 보상: 1시간 x 분당 120 x 20% = 1440', META.offlineReward(of).gold === 1440);
  of.lastSeen = Date.now() - 10 * 3600 * 1000;
  t('오프라인 보상: 최대 8시간에서 잘림', META.offlineReward(of).gold === 120 * 8 * 60 * 0.2);
  t('숫자 줄임 표시', META.fmt(1234) === '1.2K' && META.fmt(2500000) === '2.5M' && META.fmt(999) === '999');
  t('숫자 줄임 표시: Qa · Sp · 지수 표기 (v2.145.0)', META.fmt(1.5e15) === '1.5Qa' && META.fmt(1.17e24) === '1.2Sp' && META.fmt(1e45) === '1e45' && META.fmt(Infinity) === '∞' && META.fmt(999e12) === '999T');
  t('운영자 골드가 공격 · 체력 Lv500 비용 이상', META.ADMIN_GOLD > META.upgradeCost('atk', 500) / 1e20 && META.ADMIN_GOLD >= 1e100);
  const gg = createGame(65, { chapter: 1 }); let n2 = 0; while (gg.phase !== 'over' && gg.phase !== 'won' && n2++ < 3000) { autoPlay(gg); step(gg); }
  t('챕터 플레이로 골드 획득', gg.gold > 0);
}
// 그림 목록: 모든 고블린·슬라임 그림이 게임 로드 목록에 있고 파일도 존재
{
  const { ASSET_NAMES } = await import('../src/sprites.js');
  const need = [...Object.keys(GOBLINS).map(k => 'goblin_' + k), ...FUSIONS.map(f => 'slime_' + f.key), ...RECIPES.map(r => 'slime_' + r.key), ...JOKES.map(j => 'slime_' + j.key)];
  const notListed = need.filter(n => !ASSET_NAMES.includes(n));
  t(`게임 그림 목록에 고블린 ${Object.keys(GOBLINS).length}종·조합 슬라임 전부 포함${notListed.length ? ' (빠짐: ' + notListed.join(',') + ')' : ''}`, notListed.length === 0);
  const noFile = ASSET_NAMES.filter(n => !existsSync(new URL(`../assets/${n}.png`, import.meta.url)));
  t(`그림 목록의 파일이 모두 존재${noFile.length ? ' (없음: ' + noFile.join(',') + ')' : ''}`, noFile.length === 0);
}
// 챕터: 경로 유효성, 라운드 수, 난이도 상승, 환경 효과
for (const c of CHAPTERS) {
  const g = createGame(1, { chapter: c.id, autoField: false });
  const uniq = new Set(PATH.map(p => p.join(','))).size;
  const linked = PATH.every((p, i) => !i || Math.abs(p[0] - PATH[i - 1][0]) + Math.abs(p[1] - PATH[i - 1][1]) === 1);
  t(`챕터 ${c.id} 경로 25칸 한붓그리기`, PATH.length === 25 && uniq === 25 && linked);
  t(`챕터 ${c.id} 라운드 10개`, c.rounds.length === 10 && g.chapter === c.id);
}
{
  const g1 = createGame(1, { chapter: 1, autoField: false }), g5 = createGame(1, { chapter: 5, autoField: false });
  g1.round = g5.round = 8; g1.prepLeft = g5.prepLeft = 1; step(g1); step(g5);
  g1.spawnList = ['fighter']; g5.spawnList = ['fighter']; step(g1); step(g5);
  t('챕터 5 고블린 체력 >= 챕터 1', g5.goblins[0] && g1.goblins[0] && g5.goblins[0].maxhp >= g1.goblins[0].maxhp);
  // 챕터 난이도는 주로 구성에서 나온다: 같은 라운드의 일반 고블린 비율이 챕터 5가 더 낮음
  const normalShare = c => { const r = CHAPTERS[c - 1].rounds[7]; const tot = r.reduce((a, [, n]) => a + n, 0); return (r.find(([k]) => k === 'normal')?.[1] || 0) / tot; };
  t('챕터 5 8라운드는 챕터 1보다 강한 고블린 비율이 높음', normalShare(5) < normalShare(1));
}
// 온라인: 닉네임·내부 이메일·랭킹 점수 (네트워크 없이 순수 함수만)
{
  t('닉네임 한글 허용', ON.validNick('슬라임장인').ok);
  t('닉네임 1자 거부', !ON.validNick('슬').ok);
  t('닉네임 13자 거부', !ON.validNick('가나다라마바사아자차카타파').ok);
  t('닉네임 특수문자 거부', !ON.validNick('slime!').ok && !ON.validNick('a b').ok && !ON.validNick('ㅅㅅ').ok);
  t('닉네임 금칙어 거부', !ON.validNick('관리자킴').ok && !ON.validNick('AdminKim').ok);
  t('닉네임 키는 대소문자 무시', ON.nickKey('SlimeKim') === ON.nickKey('slimekim'));
  const em = ON.nickEmail('가나다라마바사아자차카타');
  t('내부 이메일 아이디 64자 이내 (한글 12자)', em.split('@')[0].length <= 64 && em.endsWith('@slime-goblin.firebaseapp.com'));
  t('내부 이메일 대소문자 무시·1:1', ON.nickEmail('Kim01') === ON.nickEmail('kim01') && ON.nickEmail('kim01') !== ON.nickEmail('kim02'));
  t('내부 이메일 형식', /^n[a-z2-7]+@/.test(ON.nickEmail('슬라임')));
  const t0 = Date.UTC(2026, 10, 26);
  t('랭킹: 높은 층이 위', ON.rankScore(20, t0 + 9e9) > ON.rankScore(19, t0));
  t('랭킹: 같은 층이면 먼저 달성이 위', ON.rankScore(20, t0) > ON.rankScore(20, t0 + 1000));
  t('랭킹 점수 범위 (규칙과 동일)', ON.rankScore(999, t0) < 1000 * 1e10 && ON.rankScore(999, t0) <= Number.MAX_SAFE_INTEGER && ON.rankScore(5, t0) >= 5e10);
  const list = ON.parseRanking({ a: { nick: 'A', floor: 10, at: t0, score: ON.rankScore(10, t0) }, b: { nick: 'B', floor: 12, at: t0, score: ON.rankScore(12, t0) }, bad: { nick: 1 } });
  t('랭킹 파싱·정렬·불량 데이터 제외', list.length === 2 && list[0].nick === 'B');
  t('계정 저장 왕복', (() => { const m = new Map(); const st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; ON.saveAccount(st, { uid: 'u1', refreshToken: 'r', nick: 'k' }); const ok1 = ON.loadAccount(st)?.uid === 'u1'; ON.clearAccount(st); return ok1 && ON.loadAccount(st) === null; })());
}
// v2.4.0: 물 슬라임은 H₂O로만 얻고, H₂O가 물 재료 역할을 한다
{
  const w = cg(71); w.cells.forEach(f => f.forEach(r => r.fill(null))); w.queue = []; w.catalysts = 9; w.round = 6;
  put(w, 'H', 0, 0, 0); put(w, 'H', 1, 0, 0); put(w, 'O', 2, 0, 0);
  const r1 = combine(w, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }]);
  const h2o = getCell(w, 0, 0, 0);
  t('H₂O 생성, 물 속성', r1.ok && h2o.key === 'H2O' && h2o.attrs[0] === 'water');
  put(w, 'FIRE', 1, 0, 0);
  w.knownJokes = []; t('H₂O + 불 = 수증기 (온천 레시피 없을 때)', recipeHint(w, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }]).fusion?.key === 'STEAM'); w.knownJokes = null;
  put(w, 'Na', 2, 0, 0);
  t('Na + H₂O = 감전수 (H₂O도 물 역할 · 속성 합성)', recipeHint(w, [{ x: 2, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }]).state === 'fusion');
  t('다른 화합물은 여전히 조합 재료 불가', (() => { put(w, 'H', 3, 3, 0); put(w, 'Cl', 4, 3, 0); combine(w, [{ x: 3, y: 3, z: 0 }, { x: 4, y: 3, z: 0 }]); return recipeHint(w, [{ x: 3, y: 3, z: 0 }, { x: 1, y: 0, z: 0 }]).state === 'bad'; })());
  const d = createGame(72, { chapter: 2 }); let water = 0;
  for (let i = 0; i < 400; i++) { step(d); d.queue = []; }
  for (const sl of d.cells.flat(2)) if (sl && sl.key === 'WATER') water++;
  t('물 슬라임은 지급되지 않음', water === 0 && !META.DECK_POOL.includes('WATER'));
  const mem = new Map([[META.PROFILE_KEY, JSON.stringify({ ...META.newProfile(), deck: ['FIRE', 'WATER', 'ELEC', 'O', 'H', 'C', 'N', 'Fe'] })]]);
  const mp = META.loadProfile({ getItem: k => mem.get(k) ?? null, setItem: () => {} });
  t('기존 덱의 물은 다른 슬라임으로 교체 (8장 유지)', mp.deck.length === 8 && !mp.deck.includes('WATER') && new Set(mp.deck).size === 8);
}
// v2.9.0: 오우거는 모든 슬라임 칸에서 멈춰 싸우고, 모든 슬라임에게 피해를 받는다
{
  const mk = (lv) => { const g = cg(73); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.round = 5;
    const [x, y] = PATH[2]; for (let k = 0; k < lv; k++) put(g, 'Fe', x, y, 0);
    g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['giant']; return { g, x, y }; };
  { const { g } = mk(3); let pitted = false, hurtO = false;
    for (let i = 0; i < 12; i++) { step(g); const o = g.goblins.find(v => v.type === 'giant'); if (o?.pit && o.idx === 2) pitted = true; if (o && o.hp < o.maxhp) hurtO = true; }
    t('오우거: Lv3 칸에서도 멈춰 싸움', pitted);
    t('오우거: Lv3 슬라임에게 피해를 받음', hurtO); }
  t('오우거: 체력 1200 (v2.9.0 3배)', GOBLINS.giant.hp === 1200 && !GOBLINS.giant.lv5Only);
}
// v2.4.0: 쿠폰 코드 (순수 함수) · 업데이트 노트
{
  t('쿠폰: 소문자·하이픈 정규화', ON.normCode('open-2026 ev') === 'OPEN2026EV' && ON.validCode('open-2026').ok);
  t('쿠폰: 길이·문자 검사', !ON.validCode('ab').ok && !ON.validCode('A'.repeat(21)).ok && !ON.validCode('쿠폰123').ok);
  const now = Date.now(), base = { active: true, maxUses: 0, used: 0, expires: 0, gold: 500 };
  t('쿠폰: 사용 가능', ON.codeState(base, now).ok);
  t('쿠폰: 중지·만료·소진·없음 거부', !ON.codeState({ ...base, active: false }, now).ok && !ON.codeState({ ...base, expires: now - 1 }, now).ok && !ON.codeState({ ...base, maxUses: 3, used: 3 }, now).ok && !ON.codeState(null, now).ok);
  t('쿠폰: 보상 정리 (음수·소수 방지)', JSON.stringify(ON.rewardOf({ gold: 1000.7, crystals: -3, stones: '2' })) === JSON.stringify({ gold: 1000, crystals: 0, stones: 2, boxes: 0 }));
  t('쿠폰: 무작위 코드 형식', /^[A-Z2-9]{10}$/.test(ON.randomCode()) && ON.randomCode() !== ON.randomCode());
  t('업데이트 노트: 최신 버전 = 게임 버전', NOTES.NOTES[0].v === NOTES.LATEST_NOTE && NOTES.NOTES.every(n => n.v && n.items.length));
}
// 오우거 세기 고정: 챕터 1에서는 챕터 배율과 무관하게 기본 능력치 (라운드 성장만)
{
  const g = cg(81); g.round = 5; g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['giant']; step(g);
  const o = g.goblins.find(v => v.type === 'giant');
  const want = Math.round(GOBLINS.giant.hp * Math.pow(CFG.HP_GROWTH, 4));
  t('오우거: 챕터 1 체력 = 기본 x 라운드 성장 (챕터 배율 미적용)', o && Math.abs(o.maxhp - want) <= 1, `${o?.maxhp} vs ${want}`);
  const g2 = createGame(81, { chapter: 3, autoField: false, unlocked: 5 }); g2.round = 5; g2.prepLeft = 1; step(g2); g2.goblins = []; g2.spawnList = ['giant']; step(g2);
  const o2 = g2.goblins.find(v => v.type === 'giant');
  t('오우거: 챕터와 무관하게 같은 능력치 (v2.9.2)', o2 && o2.maxhp === o.maxhp);
}
// 덱은 8~10종: 편집 중 빼기 가능, 11번째 추가 불가, 입장 조건 deckReady, 짧은 저장 덱은 8종으로 채움
{
  const p = META.newProfile();
  t('덱: 기본 덱 8종 입장 가능', META.deckReady(p.deck));
  { const add = () => META.toggleDeck(p, META.DECK_POOL.find(x => !p.deck.includes(x))), d8 = p.deck.slice();
    const a = add().ok && META.deckReady(p.deck), b = add().ok && META.deckReady(p.deck), c = add();
    t('덱: 9 · 10종 입장 가능, 11번째 추가 불가', a && b && !c.ok && p.deck.length === 10 && !META.deckReady([...p.deck, META.DECK_POOL.find(x => !p.deck.includes(x))]));
    const d10 = p.deck.slice(), r = META.saveDeckSlot(p, 0, d10, '열');
    const lp = META.loadProfile({ getItem: () => JSON.stringify(p), setItem() {} });
    t('덱: 10종 덱과 슬롯이 저장 후에도 유지', r.ok && lp.deck.join() === d10.join() && lp.deckSlots[0]?.d.length === 10);
    t('덱: 중복이 있으면 입장 불가', !META.deckReady([...d8, d8[0]]));
    const s = createGame(5, { chapter: 1, deck: d10 }), seen = new Set(); for (let i = 0; i < 600; i++) seen.add(ENG.__dropForTest(s).sym);
    t('덱: 10종이 모두 지급됨', seen.size === 10 && [...seen].every(x => d10.includes(x)));
    p.deck = d8; p.deckSlots[0] = null; }
  META.toggleDeck(p, p.deck[0]);
  t('덱: 빼면 7종 → 입장 불가', p.deck.length === 7 && !META.deckReady(p.deck));
  t('덱: 중복·물 포함은 입장 불가', !META.deckReady(['FIRE', 'FIRE', 'ELEC', 'O', 'H', 'C', 'N', 'Fe']) && !META.deckReady(['WATER', 'FIRE', 'ELEC', 'O', 'H', 'C', 'N', 'Fe']));
  const mem = new Map([[META.PROFILE_KEY, JSON.stringify({ ...META.newProfile(), deck: ['FIRE', 'ELEC', 'O', 'H'] })]]);
  const lp = META.loadProfile({ getItem: k => mem.get(k) ?? null, setItem: () => {} });
  t('덱: 저장된 4종 덱은 8종으로 자동 채움', META.deckReady(lp.deck) && ['FIRE', 'ELEC', 'O', 'H'].every(x => lp.deck.includes(x)));
}
// v2.4.2: 오우거 피폭 지속 피해는 50%만 받는다
{
  const setup = (sym, lv, at = 2) => { const g = cg(91); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.round = 5;
    const [x, y] = PATH[at]; for (let k = 0; k < lv; k++) put(g, sym, x, y, 0);
    g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['giant']; return { g, x, y }; };
  { const { g, x, y } = setup('U', 5); const sl = getCell(g, x, y, 0); let v = null;
    for (let i = 0; i < 20 && v === null; i++) { step(g); const o = g.goblins.find(q => q.type === 'giant'); if (o?.st?.radiate?.v) v = o.st.radiate.v; }
    const st = ELEMENTS_U.st, want = sl.atk * (st.mul || 0.5) * 0.5; // 상성 없음(x1) · 피폭 50%
    t('오우거: 피폭 지속 피해 50%', v !== null && Math.abs(v - want) < 0.01); }
}
// v2.5.0: 적응형 난이도 (챕터 전용) — 기준 이하 강화는 영향 없음, 기준보다 강하면 고블린·보상이 함께 오름
{
  const base = META.planMods(META.PLAN_LV[4]);
  const d0 = META.adaptiveDiff(base, 4, null);
  t('적응형(v2.28.3 보정표): 기준 레벨이면 표의 기준값 · 골드 배율 1', Math.abs(d0.diffHp - Math.exp(META.ADAPT_TABLE[4].find(p => p[0] === 0)[1])) < 1e-9 && Math.abs(d0.diffGold - 1) < 1e-9);
  const weak = META.adaptiveDiff(META.planMods(1), 4, null);
  t('적응형(v2.28.3): 기준보다 약하면 쉬워짐 (승률 45~50% 목표)', weak.ratio < 1 && weak.diffHp < d0.diffHp);
  const strongX = META.adaptiveDiff(META.planMods(30), 4, null);
  t('적응형(v2.28.3): 표보다 강하면 마지막 기울기로 계속 강해짐', strongX.diffHp > Math.exp(META.ADAPT_TABLE[4].at(-1)[1]));
  const strong = META.adaptiveDiff(META.planMods(16), 4, null);
  t('적응형: 기준보다 강하면 고블린 체력·공격·보상 증가', strong.diffHp > 1.5 && strong.diffAtk > 1 && strong.diffGold > 1);
  t('적응형: 강할수록 챕터 거점 배율 감소 (기준이면 1)', strong.diffBase < 1 && d0.diffBase === 1);
  { const gb = createGame(96, { tower: 0, chapter: 5, autoField: false, unlocked: 5, mods: { diffBase: 0.5 } }), ga = createGame(96, { chapter: 5, autoField: false, unlocked: 5 }), g0 = createGame(96, { chapter: 1, autoField: false, mods: { diffBase: 0.5 } }), g0b = createGame(96, { chapter: 1, autoField: false });
    const bx = c => Math.round(CFG.BASE_HP * (ENG.chapterDebuffOf(c)?.baseHp || 1));
    t('거점 범핑 없음: 적응형과 무관하게 강화 거점 × 챕터 디버프만', gb.baseHp === bx(5) && ga.baseHp === bx(5) && g0.baseHp === bx(1)); }
  { const m0 = META.planMods(45), mk = tb => ({ ...m0, towerBest: tb }), base = META.adaptiveDiff(mk(0), 3, null).diffHp;
    t('v2.123.0 탑 연동: 탑 미개방(0층) · 환산층 이상이면 변화 없음', META.adaptiveDiff(mk(4), 3, null).diffHp === base && META.adaptiveDiff(mk(60), 3, null).diffHp === base);
    t('v2.123.0 탑 연동: 전투력보다 탑 기록이 낮으면 챕터가 쉬워짐 (낮을수록 더)', META.adaptiveDiff(mk(10), 3, null).diffHp < META.adaptiveDiff(mk(24), 3, null).diffHp && META.adaptiveDiff(mk(24), 3, null).diffHp < base);
    t('v2.123.0 탑 연동: 약한 스펙(기준 이하)은 영향 없음', META.adaptiveDiff({ ...META.planMods(1), towerBest: 10 }, 3, null).diffHp === META.adaptiveDiff(META.planMods(1), 3, null).diffHp && META.towerEquivLv(43) === 80); }
  { const m0 = META.planMods(45), d = tb => META.adaptiveDiff({ ...m0, towerBest: tb }, 8, null);
    t('v2.123.1 챕터 6~10 탑 연동: 탑 미개방 · 환산층 이상은 변화 없음, 탑 기록이 낮으면 완화', d(0).diffHp === 1 && d(60).diffHp === 1 && d(10).diffHp < d(24).diffHp && d(24).diffHp < 1 && d(10).diffAtk < 1); }
  { const p = META.newProfile(); p.crystals = 1000; p.towerBest = 20; p.burn = 2;
    const day = '20000', ok0 = META.doSweep(p, 3, day, { cleared: true });
    t('v2.124.0 빠른 클리어: 보상 기록도 추정도 없으면 불가', !ok0.ok && p.crystals === 1000);
    META.recordClear(p, 3, 1000, 2); META.recordClear(p, 3, 2000, 0); META.recordClear(p, 3, 3000, 4); META.recordClear(p, 3, 4000, 0);
    t('v2.124.0 기록은 최근 3회 평균', JSON.stringify(META.sweepExpect(p, 3)) === JSON.stringify({ gold: 3000, crys: 1, n: 3 }));
    t('v2.124.0 미클리어 챕터 불가', !META.doSweep(p, 3, day, { cleared: false }).ok);
    const bonus = META.burnBonus(20, 2, 3), r = META.doSweep(p, 3, day, { cleared: true, rnd: 0.99 });
    t('v2.124.0 비용 💎30 · 골드(기록 평균+버닝) · 다이아 지급 · 횟수 차감', r.ok && r.cost === 30 && r.gold === 3000 + bonus && p.crystals === 1000 - 30 + 1 && r.left === 4 && p.gold >= r.gold && p.burn === 2);
    for (let i = 0; i < 4; i++) META.doSweep(p, 3, day, { cleared: true, rnd: 0.99 });
    const r6 = META.doSweep(p, 3, day, { cleared: true, rnd: 0.99 }), left0 = META.sweepLeft(p, day), nextDay = META.doSweep(p, 3, '20001', { cleared: true, rnd: 0.99 });
    t('v2.124.0 하루 5회 한도 · 다음 날 초기화', !r6.ok && left0 === 0 && nextDay.ok && nextDay.left === 4);
    const q = META.newProfile(); q.crystals = 9; META.recordClear(q, 10, 5, 0);
    t('v2.124.0 챕터 10 💎100 · 다이아 부족 시 거절 · 운영자는 무료 무제한', META.sweepCost(10) === 100 && META.sweepCost(1) === 10 && !META.doSweep(q, 10, day, { cleared: true }).ok && q.crystals === 9 && META.doSweep(q, 10, day, { cleared: true, admin: true }).ok && q.crystals === 9);
    { const e = META.estimateClear(q, 1, META.modsOf(q), null), e5 = META.estimateClear(q, 5, META.modsOf(q), null), e10 = META.estimateClear(q, 10, META.modsOf(q), null);
      const z = META.newProfile(); z.crystals = 50; const rz = META.doSweep(z, 2, '20000', { cleared: true, rnd: 0.99, est: META.estimateClear(z, 2, META.modsOf(z), null) });
      t('v2.124.1 기록 없는 챕터: 추정 보상 지급 · 챕터가 높을수록 큼 · 보수적(×0.9)', e.est && e.gold > 0 && e.gold < 795 && e5.gold > e.gold && e10.gold > e5.gold && rz.ok && rz.base > 0 && z.crystals === 50 - 20 + rz.crys && !(z.clearRef && z.clearRef[2])); }
    const bad = { clearRef: { 3: [{ g: -5, c: 'x' }], 99: [{ g: 1 }], __proto__x: 1 }, sweep: { d: 5, n: 999 } }; META.sweepProfileClean(bad);
    { const G = towerGemAt;
      t('v2.125.0 탑 💎 신기록 층은 5층마다 1개', G(90, 85, 0).gem === 1 && G(90, 85, 0).rep === 0 && G(5, 0, 0).gem === 1 && G(92, 85, 0).gem === 0);
      t('v2.125.0 탑 💎 이미 도달한 층은 25층마다 1개 · 그 외 0', G(25, 87, 20).gem === 1 && G(25, 87, 20).rep === 1 && G(50, 87, 20).gem === 1 && G(30, 87, 20).gem === 0 && G(85, 87, 20).gem === 0);
      t('v2.125.0 탑 💎 하루 한도 소진 시 반복분 0 · 신기록은 계속', G(25, 87, 0).gem === 0 && G(90, 87, 0).gem === 1);
      let used = 0, tot = 0; for (let run = 0; run < 100; run++) for (let f = 5; f <= 85; f += 5) { const r = G(f, 87, 20 - used); tot += r.gem; used += r.rep; }
      t('v2.125.0 87층 정체 100런 하루 💎20 상한', tot === 20 && used === 20);
      const q = META.newProfile(); q.towerGem = { d: '100', n: 7 };
      t('v2.125.0 하루 남은 한도 · 날짜 바뀌면 초기화', META.towerGemLeft(q, '100') === 13 && META.towerGemLeft(q, '101') === 20 && META.towerGemLeft({}, '1') === 20);
      const bad = { towerGem: { d: 5, n: 99999 } }; META.sweepProfileClean(bad); t('v2.125.0 저장값 정리', bad.towerGem.n === 999);
    }
    t('v2.124.0 저장값 정리', bad.clearRef['3'][0].g === 0 && !bad.clearRef['99'] && bad.sweep.n === 99); }
  t('적응형: 무한의 탑은 적용 안 함', META.adaptiveDiff(META.planMods(30), 6, null).diffHp === 1);
  const g1 = createGame(95, { chapter: 4, autoField: false }), g2 = createGame(95, { chapter: 4, autoField: false, mods: { diffHp: 2, diffAtk: 1.4, diffGold: 1.4 } });
  for (const g of [g1, g2]) { g.round = 6; g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['fighter']; step(g); }
  const f1 = g1.goblins[0], f2 = g2.goblins[0];
  t('적응형: 엔진에 체력 2배 반영', f1 && f2 && Math.abs(f2.maxhp / f1.maxhp - 2) < 0.02);
  setMods(g2, META.modsOf(META.newProfile()));
  t('적응형: 게임 중 강화해도 난이도 유지', g2.mods.diffHp === 2);
}
// v2.5.1: 오우거 짓밟기 — 메가 구역에서는 칸의 슬라임 대신 메가를 2배 피해로 공격
{
  const g = cg(97); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.round = 5;
  put(g, 'Fe', 1, 0, 0); for (let k = 0; k < 4; k++) put(g, 'Fe', 1, 0, 0);          // (1,0)에 Lv5 철
  g.megas = [{ id: 'M', kind: 'mega', key: 'FeM', label: '철', name: '메가 철', els: ['Fe'], attrs: ['earth'], lv: 6, maxhp: 5000, hp: 5000, atk: 1, def: 0, status: [], color: '#888', zx: 1, zy: 0, cd: 0, sealed: 0 }];
  g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['giant'];
  const sl = getCell(g, 1, 0, 0), slHp = sl.hp; let o = null;
  for (let i = 0; i < 10; i++) { step(g); o = g.goblins.find(v => v.type === 'giant') || o; }
  const lost = 5000 - g.megas[0].hp, perHit = Math.round(o.atk * CFG.GIANT_STOMP_MUL);
  t('오우거 짓밟기: 메가가 피해를 받음', lost > 0 && o.pit);
  t('오우거 짓밟기: 1회 피해 = 공격 x2', lost % perHit === 0 || Math.abs(lost / Math.round(lost / perHit) - perHit) <= 1);
  const shock = Math.max(1, Math.round(o.atk * CFG.GIANT_STOMP_SPLASH - sl.def)), lostSl = slHp - sl.hp;
  t('오우거 짓밟기: 칸의 슬라임은 직접 공격 대신 충격파(50%)만 받음', lostSl > 0 && lostSl % shock === 0);
}
// v2.5.2: 오우거를 제외한 고블린 공격력 +30%
{
  const g = cg(99); g.round = 1; g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['fighter']; step(g);
  const f = g.goblins.find(v => v.type === 'fighter');
  const c1 = CHAPTERS[0], ramp = 0.3, want = GOBLINS.fighter.atk * (1 + (c1.atkMul - 1) * ramp) * CFG.GOBLIN_ATK_MUL;
  t('일반 고블린 공격력 x1.3 적용', f && Math.abs(f.atk - want) < 1e-6);
  t('오우거는 공격력 배율 미적용', CFG.GOBLIN_ATK_MUL === 1.3 && GOBLINS.giant.chAnchor);
}
// v2.5.3: 짓밟기 충격파 — 오우거 위치 + 상하좌우 슬라임 전부(레벨 무관) 피해, 대각선은 안전
{
  const g = cg(98); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.round = 5;
  g.megas = [{ id: 'M', kind: 'mega', key: 'FeM', label: '철', name: '메가 철', els: ['Fe'], attrs: ['earth'], lv: 6, maxhp: 99999, hp: 99999, atk: 1, def: 0, status: [], color: '#888', zx: 1, zy: 0, cd: 0, sealed: 0 }];
  put(g, 'Fe', 1, 1, 0); put(g, 'Fe', 2, 0, 0); put(g, 'Fe', 0, 1, 0);       // (1,0) 기준 아래·오른쪽 = +, (0,1) = 대각선
  for (let k = 0; k < 2; k++) put(g, 'Fe', 1, 1, 0);                          // 아래 칸은 Lv3
  const down = getCell(g, 1, 1, 0), right = getCell(g, 2, 0, 0), diag = getCell(g, 0, 1, 0);
  const h = [down.hp, right.hp, diag.hp];
  g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['giant'];
  let o = null; for (let i = 0; i < 6; i++) { step(g); o = g.goblins.find(v => v.type === 'giant') || o; }
  t('충격파: 오우거가 (1,0) 메가 구역에서 짓밟는 중', o && o.pit && PATH[o.idx][0] === 1 && PATH[o.idx][1] === 0);
  t('충격파: 아래(Lv3)·오른쪽(Lv1) 슬라임 피해', (getCell(g, 1, 1, 0)?.hp ?? -1) < h[0] && (getCell(g, 2, 0, 0)?.hp ?? -1) < h[1]);
  t('충격파: 대각선 슬라임은 안전', getCell(g, 0, 1, 0) === diag && diag.hp === h[2]);
}
// v2.6.0: 폭식 고블린 — Lv2 이하 슬라임은 먹고 지나가며 회복, Lv3 이상에서는 갇힘
{
  const mk = lv => { const g = cg(101); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.round = 6;
    const [x, y] = PATH[2]; for (let k = 0; k < lv; k++) put(g, 'Fe', x, y, 0);
    g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['glutton']; return { g, x, y }; };
  { const { g, x, y } = mk(2); let pitted = false, o = null;
    for (let i = 0; i < 6; i++) { step(g); o = g.goblins.find(v => v.type === 'glutton') || o; if (o?.pit) pitted = true; }
    t('폭식: Lv2 슬라임을 먹어 없앰', getCell(g, x, y, 0) === null);
    t('폭식: 먹고 갇히지 않고 지나감', !pitted && o && o.idx > 2); }
  { const { g, x, y } = mk(3); let pitted = false;
    for (let i = 0; i < 6; i++) { step(g); if (g.goblins.some(v => v.type === 'glutton' && v.pit && v.idx === 2)) pitted = true; }
    t('폭식: Lv3 슬라임은 못 먹고 갇힘', pitted && getCell(g, x, y, 0) !== null); }
  { const g = cg(102); g.round = 6; g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['glutton']; step(g);
    const o = g.goblins[0]; o.hp = o.maxhp * 0.5; const sl = { kind: 'element', lv: 1, label: 'X', key: 'Fe', els: ['Fe'], attrs: ['earth'], status: [], hp: 1, maxhp: 1, atk: 0, def: 0, cd: 0, sealed: 0 };
    const [x, y] = PATH[o.idx + 1] || PATH[1]; g.cells[0][y][x] = sl; step(g);
    t('폭식: 먹으면 체력 20% 회복', o.hp >= o.maxhp * 0.69); }
  t('폭식: 챕터 1은 6라운드부터 등장', CHAPTERS[0].rounds.slice(0, 5).every(r => !r.some(([k]) => k === 'glutton')) && CHAPTERS[0].rounds[5].some(([k]) => k === 'glutton'));
  t('폭식: 그림·걷기 시트 존재', existsSync('assets/goblin_glutton.png') && existsSync('assets/goblin_glutton_walk.png'));
}
// v2.6.2: 방어 투자(슬라임 체력·거점)가 기준보다 높으면 고블린 공격력 추가 상승
{
  const base = META.planMods(META.PLAN_LV[4]);
  { const d1 = META.adaptiveDiff(base, 4, null); t('방어 연동: 기준 레벨이면 공격 배율 = sqrt(체력 배율)', Math.abs(d1.diffAtk - Math.sqrt(d1.diffHp)) < 1e-9); }
  const tank = { ...base, hp: base.hp * 2, baseHp: base.baseHp * 2 };
  const d = META.adaptiveDiff(tank, 4, null), want = Math.pow(2 * Math.sqrt(2), META.ADAPT_DEF_EXP);
  t('방어 연동: 체력·거점 2배면 공격 배율에 (방어 비율)^0.7 곱함', d.defRatio > 2.8 && Math.abs(d.diffAtk / Math.sqrt(d.diffHp) - want) < 1e-6);
  const weakTank = { ...META.planMods(1), hp: 3, baseHp: 100 };
  const w = META.adaptiveDiff(weakTank, 4, null);
  t('방어 연동: v2.9.2부터 해제 (방어 과투자여도 추가 공격 배율 없음)', META.ADAPT_DEF_EXP === 0 && Math.abs(w.diffAtk - Math.sqrt(w.diffHp)) < 1e-9);
}
// v2.6.3: 폭식 고블린은 Lv2 이하 슬라임의 피해·효과를 받지 않음 (옆 칸 폭발 포함)
{
  const g = cg(103); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.round = 6;
  const [x3, y3] = PATH[3]; for (let k = 0; k < 3; k++) put(g, 'Fe', x3, y3, 0);     // 3번 칸 Lv3 철 -> 폭식이 갇힘
  const nb = [[x3, y3 + 1], [x3, y3 - 1]].find(([x, y]) => y >= 0 && y < CFG.H && !PATH.slice(0, 4).some(p => p[0] === x && p[1] === y)) || [x3, y3 + 1];
  put(g, 'Na', nb[0], nb[1], 0); put(g, 'Na', nb[0], nb[1], 0);                     // 옆 칸 Lv2 나트륨(폭발)
  g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['glutton'];
  let o = null; for (let i = 0; i < 8; i++) { step(g); o = g.goblins.find(v => v.type === 'glutton') || o; }
  const na = getCell(g, nb[0], nb[1], 0);
  t('폭식: Lv2 이하 슬라임 무시 규칙 적용', o && o.eatLv === 2);
  t('폭식: Lv3 칸에 갇혀 싸우는 중 (Lv3의 피해는 받음)', o && o.pit && o.hp < o.maxhp);
  t('폭식: 옆 칸 Lv2 슬라임은 남아 있음 (먹지 않은 칸)', !!na && na.lv === 2);
}
{
  const glut = { eatLv: 2 }, ogre = { lv5Only: !!GOBLINS.giant.lv5Only }, normal = {};
  const sl = lv => ({ kind: 'element', lv }), mega = { kind: 'mega', lv: 6 };
  t('면역 규칙: 폭식은 Lv1·Lv2 무시, Lv3부터 피해', ENG.ignores(glut, sl(1)) && ENG.ignores(glut, sl(2)) && !ENG.ignores(glut, sl(3)) && !ENG.ignores(glut, mega));
  t('면역 규칙: 오우거는 무시 없음 (v2.9.0)', !ENG.ignores(ogre, sl(1)) && !ENG.ignores(ogre, sl(5)) && !ENG.ignores(ogre, mega));
  t('면역 규칙: 일반 고블린은 무시 없음', !ENG.ignores(normal, sl(1)));
}
// v2.10.0: 챕터 1~9라운드 기본 · X-5 중간 보스 · X-10 랜덤 이벤트 (오우거/폭식/군단/물량 2배) · 탑은 10층 단계
{
  const H = (seed, chapter) => createGame(seed, { autoField: false, chapter });
  const spawnAt = (gm, r, ev) => { gm.cells.forEach(f => f.forEach(rw => rw.fill(null))); gm.queue = []; gm.round = r; ENG.rollRound(gm); if (ev) { gm.event = ev; gm.boss = ev === 'ogre' ? 'giant' : ev === 'glutton' ? 'glutton' : null; gm.bossRound = gm.boss ? r : 0; } gm.prepLeft = 1; gm.phase = 'prep'; gm.spawnList = []; gm.goblins = []; step(gm); return [...gm.spawnList, ...gm.goblins.map(o => o.type)]; };
  const n0 = H(107, 3); t('1~9라운드: 1초 1마리·칸당 1마리', ENG.surfaceCap(n0) === 1 && !ENG.feat(n0).horde);
  const r6 = spawnAt(H(108, 4), 6); t('1~9라운드: 오우거·폭식 없음 (폭식 자리는 일반)', !r6.includes('giant') && !r6.includes('glutton'));
  t('물량 x1: 1-3 18마리', spawnAt(H(107, 1), 3).length === 18);
  for (const c of [1, 3, 5]) t(`중간 보스: ${c}-5에 고블린 왕`, spawnAt(H(110 + c, c), 5).includes('king'));
  t('중간 보스: 5라운드 외에는 없음', !spawnAt(H(120, 5), 4).includes('king') && !spawnAt(H(121, 5), 6).includes('king'));
  const g10 = H(130, 2); g10.round = 10; g10.fx = []; ENG.rollRound(g10);
  t('10라운드: 5종 중 하나 랜덤 이벤트 + 경고', ENG.EVENTS.includes(g10.event) && g10.fx.some(f => f.k === 'event' && f.e === g10.event));
  const seen = new Set(); for (let sd = 1; sd <= 80; sd++) { const g = H(200 + sd, 3); g.round = 10; ENG.rollRound(g); seen.add(g.event); }
  t('10라운드 이벤트: 5종 모두 나옴 (80판)', seen.size === 5);
  t('이벤트 오우거: 10라운드에 오우거 1마리 (폭식 없음)', (l => l.filter(x => x === 'giant').length === 1 && !l.includes('glutton'))(spawnAt(H(140, 2), 10, 'ogre')));
  t('이벤트 폭식: 10라운드에 폭식 1마리 (오우거 없음)', (l => l.filter(x => x === 'glutton').length === 1 && !l.includes('giant'))(spawnAt(H(140, 3), 10, 'glutton')));
  t('중간 보스: 5라운드 고블린 왕 1마리', spawnAt(H(144, 4), 5).filter(x => x === 'king').length === 1);
  const gl = spawnAt(H(141, 3), 10, 'glutton'), gn = spawnAt(H(141, 3), 10, 'horde');
  t('이벤트 폭식: 폭식 등장 (다른 이벤트에는 없음)', gl.includes('glutton') && !gn.includes('glutton') && !gn.includes('giant'));
  const d1 = spawnAt(H(142, 4), 10, 'horde').filter(x => x !== 'giant' && x !== 'king').length, d2 = spawnAt(H(142, 4), 10, 'double').filter(x => x !== 'giant' && x !== 'king').length;
  const rows4 = CHAPTERS[3].rounds[9].filter(([k]) => k !== 'giant'), sumN = f => rows4.reduce((a, [, n]) => a + f(n), 0);
  t('이벤트 물량 2배 (미니언 x2)', d2 === sumN(n => Math.round(n * CFG.SPAWN_COUNT_MUL)));
  t('이벤트 군단: 미니언 절반', d1 === sumN(n => Math.max(1, Math.round(n * CFG.BOSS_MINION_MUL))));
  { const r5 = CHAPTERS[1].rounds[4].filter(([k]) => k !== 'giant'), l5 = spawnAt(H(145, 2), 5);
    t('중간 보스 라운드: 미니언 절반 + 고블린 왕', l5.filter(x => x !== 'king').length === r5.reduce((a, [, n]) => a + Math.max(1, Math.round(n * CFG.BOSS_MINION_MUL)), 0) && l5.includes('king'));
    const r4 = CHAPTERS[1].rounds[3].filter(([k]) => k !== 'giant'), l4 = spawnAt(H(146, 2), 4);
    t('평소 라운드: 미니언 그대로', l4.length === r4.reduce((a, [, n]) => a + n, 0)); }
  const hg = H(143, 1); spawnAt(hg, 10, 'horde'); step(hg);
  t('이벤트 군단: 1초 3마리·칸당 3마리', ENG.surfaceCap(hg) === CFG.SURFACE_CAP && hg.goblins.length === CFG.SPAWN_PER_TICK);
  t('보스: 탑 편성표에는 없음', !towerRound(20).some(([k]) => k === 'king'));
}
// v2.10.2: 무한의 탑 보스 — 10층 왕 · 20층 오우거 · 30층 폭식 · 40층 왕 … 해당 층에만 1마리
{
  const tw = createGame(9, { tower: 1, autoField: false });
  const at = f => { tw.cells.forEach(a => a.forEach(r => r.fill(null))); tw.round = f; ENG.rollRound(tw); tw.prepLeft = 1; tw.phase = 'prep'; tw.spawnList = []; tw.goblins = []; step(tw); return [...tw.spawnList, ...tw.goblins.map(o => o.type)]; };
  const bosses = ['king', 'giant', 'glutton', 'shield'], cnt = (l, k) => l.filter(x => x === k).length;
  const ok = [[10, 'king'], [20, 'shield'], [30, 'giant'], [40, 'glutton'], [50, 'king'], [60, 'shield']].every(([f, k]) => { const l = at(f); return cnt(l, k) === 1 && bosses.filter(b => b !== k).every(b => cnt(l, b) === 0); });
  t('탑 보스: 10 왕 · 20 오우거 · 30 폭식 · 30 오우거 · 40 폭식 · 50 왕 · 60 방패, 각 1마리', ok);
  t('탑 보스: 보스 층 외에는 보스 없음', [9, 21, 35, 47].every(f => bosses.every(b => !at(f).includes(b))));
}
// v2.10.3: 탑 보스 층(오우거·폭식)은 보스 혼자 · 10층 왕 강화 · 층별 랜덤 필드 디버프
{
  const tw = createGame(9, { tower: 1, autoField: false });
  const at = f => { tw.cells.forEach(a => a.forEach(r => r.fill(null))); tw.round = f; ENG.rollRound(tw); tw.prepLeft = 1; tw.phase = 'prep'; tw.spawnList = []; tw.goblins = []; step(tw); return [...tw.spawnList, ...tw.goblins.map(o => o.type)]; };
  t('탑 20층: 방패 혼자', JSON.stringify(at(20)) === '["shield"]');
  t('탑 30층: 오우거 혼자', JSON.stringify(at(30)) === '["giant"]');
  const l10 = at(10); t('탑 10층: 고블린 왕 + 무리 (보스 없음)', l10.filter(x => x === 'king').length === 1 && l10.length > 1 && !l10.includes('giant') && !l10.includes('glutton'));
  const kt = createGame(9, { tower: 1, autoField: false }); kt.round = 10; kt.debuff = null; kt.goblins = []; kt.spawnList = ['king']; kt.phase = 'run'; step(kt);
  const kc = createGame(9, { chapter: 1, autoField: false }); kc.round = 10; kc.goblins = []; kc.spawnList = ['king']; kc.phase = 'run'; step(kc);
  const k1 = kt.goblins.find(o => o.type === 'king');
  t('탑 고블린 왕 체력 강화 (TOWER_KING_HP)', k1 && Math.abs(k1.maxhp - Math.round(GOBLINS.king.hp * Math.pow(CFG.HP_GROWTH, 9) * TOWER_HP(10) * CFG.TOWER_KING_HP)) <= 2, `${k1?.maxhp}`);
  const ks = new Set(); for (let f = 1; f <= 400; f++) { tw.round = f; ENG.rollRound(tw); if (tw.debuff) ks.add(tw.debuff.k); }
  t('탑 디버프: 5종 모두 나옴', ks.size === Object.keys(ENG.TOWER_DEBUFFS).length);
  { const g5 = createGame(21, { tower: 1, autoField: false }), seq = [];
    for (let f = 1; f <= 21; f++) { g5.round = f; g5.debuffNew = false; ENG.rollRound(g5); seq.push({ f, k: JSON.stringify(g5.debuff), nw: g5.debuffNew }); }
    const same = (a, b) => seq[a - 1].k === seq[b - 1].k;
    t('탑 디버프: 5층 단위 (1~4 · 5~9 · 10~14 · 15~19 같은 효과)', same(1, 4) && same(5, 9) && same(10, 14) && same(15, 19) && same(20, 21));
    t('탑 디버프 알림: 1·5·10·15·20층에서만', seq.filter(x => x.nw).every(x => x.f === 1 || x.f % 5 === 0));
    t('탑 디버프 알림: 플레이어 약화(속성 약화·보급 지연)만', seq.filter(x => x.nw).every(x => ['attrDown', 'slowDrop'].includes(JSON.parse(x.k).k))); }
  t('고블린 강화(체력·공격·방어)는 문구 없음', ['gobHp', 'gobAtk', 'gobDef'].every(k => ENG.debuffText({ k }) === '') && ENG.debuffText({ k: 'slowDrop' }).includes('보급 지연'));
  const dd = createGame(9, { tower: 1, autoField: false }); dd.debuff = { k: 'gobDef' }; dd.goblins = []; dd.spawnList = ['fighter']; dd.phase = 'run'; step(dd);
  const d0 = createGame(9, { tower: 1, autoField: false }); d0.debuff = { k: 'gobHp' }; d0.goblins = []; d0.spawnList = ['fighter']; d0.phase = 'run'; step(d0);
  t('탑 디버프: 철갑 방어 +3', dd.goblins[0] && d0.goblins[0] && dd.goblins[0].def - d0.goblins[0].def === CFG.DEBUFF_DEF);
  t('챕터에는 디버프 없음', createGame(1, { chapter: 2 }).debuff === null);
}
// v2.9.0: 비밀 족보 슬라임 공격·방어 x1.3
{
  t('비밀 족보 공격·방어 추가 배율 1.3', CFG.JOKE_ATK_BUFF === 1.3 && CFG.JOKE_DEF_BUFF === 1.3);
}
// v2.9.0 튜토리얼 추천 조합: 필드에서 만들 수 있는 화학 족보만, 비밀 족보와 겹치는 조합은 숨김
{
  const g = cg(130); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = [];
  const [a, b, c] = [PATH[4], PATH[1], PATH[7]];
  put(g, 'H', a[0], a[1], 0); put(g, 'H', b[0], b[1], 0); put(g, 'O', c[0], c[1], 0);
  const cr = ENG.craftable(g), h2o = cr.find(v => v.recipe.key === 'H2O');
  t('추천 조합: H×2+O → H₂O 추천', !!h2o && h2o.list.length === 3);
  t('추천 조합: 결과 자리는 경로 가장 앞 재료', h2o && h2o.list[0].x === b[0] && h2o.list[0].y === b[1]);
  const cat0 = g.catalysts, r = combine(g, h2o.list);
  t('추천 조합 실행 → H₂O 생성, 촉매 1 소모', r.ok && getCell(g, b[0], b[1], 0)?.key === 'H2O' && g.catalysts === cat0 - 1);
  const hiddenKeys = RECIPES.filter(rc => JOKES.some(j => Object.keys({ ...j.need, ...rc.need }).every(k => (j.need[k] || 0) === (rc.need[k] || 0)))).map(rc => rc.key);
  t('추천 조합: 비밀 족보와 같은 재료 조합은 숨김', ENG.craftable(g).every(v => !hiddenKeys.includes(v.recipe.key)));
}
// v2.9.5: 보스 경고 메시지 (준비 단계 시작 · 입장 직전 · 입장)
{
  const tw = createGame(7, { tower: 1, autoField: false }); tw.round = 10; tw.fx = []; ENG.rollBoss(tw);
  t('보스 경고: 보스 층 준비 단계에서 경고', tw.bossRound === 10 && tw.fx.some(f => f.k === 'boss' && f.t === 'prep'));
  tw.prepLeft = 1; tw.phase = 'prep'; tw.spawnList = []; tw.goblins = []; let near = false, enter = false;
  for (let i = 0; i < 120 && !enter; i++) { tw.fx = []; step(tw); near ||= tw.fx.some(f => f.k === 'boss' && f.t === 'near'); enter ||= tw.fx.some(f => f.k === 'boss' && f.t === 'enter'); }
  t('보스 경고: 입장 직전·입장 알림', near && enter);
  const t9 = createGame(7, { tower: 1, autoField: false }); t9.round = 9; t9.fx = []; ENG.rollBoss(t9);
  t('보스 경고: 보스 층이 아니면 경고 없음', t9.bossRound === 0 && !t9.fx.some(f => f.k === 'boss'));
}
// v2.11.0: 보유 현황 동기화 데이터 정리 (음수·소수 방지)
{ const st = ON.statsOf({ gold: 1234.9, crystals: -3, stones: '2', towerBest: 21, recipes: ['A', 'B'], emerald: 2, chCleared: 5 });
  t('보유 현황: 정수·0 이상으로 정리 + 진행 현황 (v2.40.0)', st.gold === 1234 && st.crystals === 0 && st.stones === 2 && st.towerBest === 21 && st.recipes === 2 && st.emerald === 2 && st.chCleared === 5 && st.preChance === 0); }
// v2.13.0: 일시정지 저장·복원 — 복원한 게임은 원본과 똑같이 이어진다
{
  for (const opts of [{ chapter: 3 }, { tower: 1 }]) {
    const a = createGame(777, { ...opts, mods: {} }); let n = 0;
    while (a.phase !== 'over' && n++ < 140) { autoPlay(a); step(a); }
    const b = ENG.restoreGame(ENG.serializeGame(a));
    for (let i = 0; i < 160 && a.phase !== 'over'; i++) { autoPlay(a); step(a); autoPlay(b); step(b); }
    const pick = g => JSON.stringify([g.round, g.tick, g.baseHp, g.gold, g.kills, g.rs, g.goblins.map(o => [o.type, o.hp, o.idx]), g.cells.flat(2).map(c => c && [c.key, c.lv, Math.round(c.hp)])]);
    t(`저장·복원 후 동일 진행 (${opts.tower ? '탑' : '챕터'})`, pick(a) === pick(b));
  }
  let bad = false; try { ENG.restoreGame('{"v":0}'); } catch { bad = true; }
  t('잘못된 저장 데이터는 거부', bad);
}
// v2.14.0: 전투 중 상점 — 3가지, 가격 따로, 같은 판에서 살 때마다 x1.5
{
  const g = createGame(301, { chapter: 2 });
  t('상점 첫 가격: 촉매 2000 · 수리 5000 · 슬라임 5000(챕터) / 탑 5000 · 50층 25000', ENG.shopPrice(g, 'cat') === 2000 && ENG.shopPrice(g, 'repair') === 5000 && ENG.shopPrice(g, 'slime') === 5000 && ENG.shopPrice(createGame(1, { tower: 1 }), 'slime') === 5000 && ENG.shopPrice(createGame(1, { tower: 50 }), 'slime') === 25000);
  const c0 = g.catalysts; ENG.shopApply(g, 'cat');
  t('촉매 +1 · 다음 가격 3000 (다른 상품 가격은 그대로)', g.catalysts === c0 + 1 && ENG.shopPrice(g, 'cat') === 3000 && ENG.shopPrice(g, 'repair') === 5000);
  t('거점 가득이면 수리 불가', !ENG.shopApply(g, 'repair').ok && ENG.shopPrice(g, 'repair') === 5000);
  g.baseHp = 5; ENG.shopApply(g, 'repair');
  t('거점 수리: 최대치 20% 회복', g.baseHp === 5 + Math.ceil(g.mods.baseHp * 0.2));
  const n0 = g.cells.flat(2).filter(Boolean).length; ENG.shopApply(g, 'slime');
  const newSl = g.cells.flat(2).filter(Boolean);
  t('슬라임 즉시 지급 (챕터: Lv5)', newSl.length === n0 + 1 && newSl.some(c => c.lv === 5) && ENG.shopPrice(g, 'slime') === 7500);
  const full = createGame(304, { chapter: 2 }); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (!full.cells[0][y][x]) put(full, 'C', x, y, 0);
  t('챕터 상점 슬라임: 빈칸 없으면 구매 불가', !ENG.shopCheck(full, 'slime').ok);
  const tw = createGame(305, { tower: 1 }); const lv0 = tw.cells.flat(2).filter(Boolean).map(c => c.lv).join(); ENG.shopApply(tw, 'slime');
  t('v2.31.2: 탑 상점 슬라임도 Lv5', tw.cells.flat(2).filter(Boolean).some(c => c.lv === 5));
  const twf = createGame(306, { tower: 10 }); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (!twf.cells[0][y][x]) put(twf, 'C', x, y, 0);
  t('v2.31.2: 탑도 25/25면 구매 불가 (골드 소모 없음)', !ENG.shopCheck(twf, 'slime').ok && !ENG.shopApply(twf, 'slime').ok);
  t('새 판이면 가격 초기화', ENG.shopPrice(createGame(302, { chapter: 2 }), 'cat') === 2000);
}
// v2.15.1: 골드 → 💎 교환 제거 · v2.197.0: 골드로 사던 시작층 → 빠른 등반 (climb.js)
{
  t('골드 시작층 구매 없음', META.towerStartOptions === undefined);
  const tg = createGame(5, { tower: 21 }); t('탑 21층부터 시작', tg.round === 21 && tg.tower);
  t('💎 교환 기능 없음', META.buyCrystal === undefined && META.exchangeState === undefined);
}
// v2.15.4: 현자의 돌 골드 보너스 1개당 +10%
{ const p = META.newProfile(); p.stones = 8; t('현자의 돌 8개 → 골드 x1.8', Math.abs(META.modsOf(p).goldMul - 1.8) < 1e-9 && META.STONE_GOLD === 0.1); }
// v2.15.5/6: 보스가 있는 칸에는 새 슬라임이 떨어지지 않음 (메가 구역 보스 정지 방지), 일반 고블린 칸은 그대로
{
  const g = createGame(401, { chapter: 3, autoField: true }), [ex, ey] = PATH[6];
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) if (!g.cells[0][y][x]) put(g, 'C', x, y, 0);
  g.cells[0][ey][ex] = null;                                     // 빈칸은 경로 6번 칸 하나
  g.goblins = []; g.spawnList = []; g.phase = 'run'; g.queue = [];
  g.goblins.push({ id: 999, type: 'king', idx: 6, hp: 1e9, maxhp: 1e9, atk: 0, def: 0, spd: 0, leak: 1, st: {}, weak: [], resist: [], immune: ['stun', 'freeze', 'slow'], pit: true, multi: 1, range: 0, atkBuff: 1, mv: 0 });
  let landed = false; for (let i = 0; i < 40; i++) { step(g); if (g.cells[0][ey][ex]) landed = true; }
  t('보스가 있는 빈칸에는 새 슬라임이 떨어지지 않음', !landed);
  const h = createGame(402, { chapter: 3, autoField: true }); h.cells.forEach(f => f.forEach(r => r.fill(null))); h.goblins = []; h.spawnList = []; h.queue = [];
  for (let i = 0; i < 12; i++) step(h);
  t('고블린이 없으면 빈칸에 정상 지급', h.cells.flat(2).filter(Boolean).length > 0);
  const n = createGame(403, { chapter: 3, autoField: true }), [nx, ny] = PATH[6];
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) if (!n.cells[0][y][x]) put(n, 'C', x, y, 0);
  n.cells[0][ny][nx] = null; n.goblins = []; n.spawnList = []; n.phase = 'run'; n.queue = [];
  n.goblins.push({ id: 998, type: 'fighter', idx: 6, hp: 1e9, maxhp: 1e9, atk: 0, def: 0, spd: 0, leak: 1, st: {}, weak: [], resist: [], immune: ['stun', 'freeze', 'slow'], pit: true, multi: 1, range: 0, atkBuff: 1, mv: 0 });
  let got = false; for (let i = 0; i < 40; i++) { step(n); if (n.cells[0][ny][nx]) got = true; }
  t('일반 고블린 칸에는 새 슬라임이 떨어짐 (보스만 제외)', got);
}
// v2.17.0: 2~5챕터 환경 매일 08:00(한국 시간) 랜덤 변경 · 1챕터는 그대로
{
  const kst = (y, m, d, h, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
  const a = kst(2026, 11, 30, 7, 59), b = kst(2026, 11, 30, 8, 0), c = kst(2026, 12, 1, 7, 30);
  t('환경: 같은 날(08:00 전후 기준)이면 같은 결과', JSON.stringify(ENG.chapterBoost(CHAPTERS[1], b)) === JSON.stringify(ENG.chapterBoost(CHAPTERS[1], c)));
  { const SS = await import('../src/season.js'), k = s => Date.parse(s + '+09:00'), H = 3600000;
    t('v2.189.1 레이드 하루: 매일 05:00에 바뀌고, 월 05시~토 17시는 정확히 6일', SS.raidDay(k('2027-01-05T04:59:59')) + 1 === SS.raidDay(k('2027-01-05T05:00:00')) && (() => { const s = SS.seasonStart(2974), d = new Set(); for (let x = s; x < SS.seasonClose(2974); x += H) d.add(SS.raidDay(x)); return d.size === 6; })());
    t('v2.189.1 레이드 하루: 08:00에는 바뀌지 않고, 08시 이후 번호는 예전 저장값(envDay)과 같음', SS.raidDay(k('2027-01-04T05:00:00')) === SS.raidDay(k('2027-01-04T08:00:00')) && [8, 12, 23, 28].every(h => { const x = k('2026-12-28T00:00:00') + h * H; return SS.raidDay(x) === ENG.envDay(x); }) && SS.raidDay(k('2026-12-28T06:00:00')) === ENG.envDay(k('2026-12-28T06:00:00')) + 1); }
  t('환경: 08:00에 하루가 바뀜', ENG.envDay(a) + 1 === ENG.envDay(b) && ENG.nextEnvChange(a) === b);
  t('환경: 1챕터는 고정 (없음)', JSON.stringify(ENG.chapterBoost(CHAPTERS[0], b)) === '{}');
  const ok = [2, 3, 4, 5].every(id => { const e = ENG.chapterBoost(CHAPTERS[id - 1], b), v = Object.values(e).sort(); return Object.keys(e).length === 2 && v[0] === ENG.ENV_DAILY[id].down && v[1] === ENG.ENV_DAILY[id].up; });
  t('환경: 2~5챕터 약화 1 + 강화 1 (서로 다른 속성)', ok);
  const seen = new Set(); for (let d = 0; d < 30; d++) seen.add(JSON.stringify(ENG.chapterBoost(CHAPTERS[2], b + d * 86400000)));
  t('환경: 날마다 바뀜 (30일 중 여러 조합)', seen.size >= 10);
  const g = createGame(5, { chapter: 3, now: b }); t('게임에 오늘 환경 적용', JSON.stringify(g.envBoost) === JSON.stringify(ENG.chapterBoost(CHAPTERS[2], b)));
}
// v2.17.1: 오프라인 보상 최대 8시간 · 최대 💰200,000
{
  const now = Date.now(), p = META.newProfile(); p.goldRate = 10000; p.lastSeen = now - 20 * 3600 * 1000;
  const r = META.offlineReward(p, now);
  t('오프라인: 최대 8시간', r.sec === 8 * 3600);
  t('오프라인: 탑 전이면 상한 💰50,000', r.gold === 50000 && r.capped);
  const cap = f => META.offlineCap({ towerBest: f });
  t('오프라인 상한: 5층 5만 · 10층 10만 · 15층 15만 · 20층 20만 · 50층도 20만', [cap(5), cap(10), cap(15), cap(20), cap(50)].join() === '50000,100000,150000,200000,200000');
  p.towerBest = 30; t('오프라인: 탑 30층이어도 최대 💰200,000', META.offlineReward(p, now).gold === 200000);
  const q = META.newProfile(); q.goldRate = 100; q.lastSeen = now - 2 * 3600 * 1000;
  t('오프라인: 상한 아래면 그대로 (분당 100 x 20% x 120분 = 2,400)', META.offlineReward(q, now).gold === 2400 && !META.offlineReward(q, now).capped);
}
// v2.18.0: 챕터 골드 버닝 (승리 +1 · 패배 -1 · 0~5단계 · 챕터만)
{
  const p = META.newProfile();
  t('버닝: 시작 0단계 x1', META.burnLevel(p) === 0 && META.modsOf(p).burnMul === 1);
  for (let i = 0; i < 7; i++) META.burnAfter(p, true);
  t('버닝: 승리마다 +1, 최대 5단계 x3', p.burn === 5 && META.modsOf(p).burnMul === 3);
  META.burnAfter(p, false); t('버닝: 패배 -1', p.burn === 4 && META.modsOf(p).burnMul === 2.5);
  const q = META.newProfile(); META.burnAfter(q, false); t('버닝: 0단계에서 패배해도 0', q.burn === 0);
  const g0 = createGame(9, { chapter: 2, mods: { burnMul: 1 } }), g3 = createGame(9, { chapter: 2, mods: { burnMul: 3 } });
  for (const g of [g0, g3]) { g.goblins = []; g.spawnList = []; g.phase = 'run'; step(g); }
  t('버닝: 챕터 라운드 골드 x3', g3.gold === Math.round(g0.gold / 1) * 3 || Math.abs(g3.gold - g0.gold * 3) <= 2);
  const t0 = createGame(9, { tower: 1, mods: { burnMul: 1 } }), t3 = createGame(9, { tower: 1, mods: { burnMul: 3 } });
  for (const g of [t0, t3]) { g.goblins = []; g.spawnList = []; g.phase = 'run'; step(g); }
  t('버닝: 탑에는 적용 안 됨', t0.gold === t3.gold && t0.gold > 0);
  const pr = META.newProfile(); pr.burn = 3; pr.towerBest = 30; pr.gold = 10; META.prestige(pr); t('버닝: 환생해도 유지', pr.burn === 3);
}
// v2.19.0: 랭킹에 현자의 돌 개수 표시
{
  const l = ON.parseRanking({ a: { nick: 'A', floor: 20, at: 1, score: 20e10, stones: 14 }, b: { nick: 'B', floor: 25, at: 1, score: 25e10 }, c: { nick: 'C', floor: 5, at: 1, score: 5e10, stones: -3 } });
  t('랭킹: 돌 개수 읽기 (없거나 음수면 0)', l[0].nick === 'B' && l[0].stones === 0 && l[1].stones === 14 && l[2].stones === 0);
  const R = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'));
  t('보안 규칙: 랭킹 stones 0~999 숫자만', /isNumber\(\) && newData.val\(\) >= 0 && newData.val\(\) <= 999/.test(R.rules.ranking.$uid.stones['.validate']));
}
// v2.20.0: 메가 1라운드부터 · 자동 '메가 우선'이면 조합보다 메가 먼저
{
  t('메가: 1라운드부터 가능', CFG.MEGA_ROUND === 1);
  const mk = mf => { const g = cg(501); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.catalysts = 5; g.round = 1; g.megaFirst = mf;
    for (const i of [0, 1, 2]) { const [x, y] = PATH[i]; for (let k = 0; k < 5; k++) put(g, 'H', x, y, 0); }
    for (const i of [3, 4]) { const [x, y] = PATH[i]; put(g, 'H', x, y, 0); }  // H Lv1 2개
    const [ox, oy] = PATH[5]; put(g, 'O', ox, oy, 0);                          // H2O 재료도 있음
    return g; };
  const a = mk(true); const r = autoPlay(a, 1);
  t('자동 메가 우선: 첫 행동이 메가', a.megas.length === 1 && /메가/.test(r[0]?.msg || ''));
  const b = mk(true); for (let i = 0; i < 3; i++) autoPlay(b, 1);
  t('자동 메가 우선: Lv5 원소를 조합 재료로 쓰지 않음', b.megas.length === 1);
}
// v2.21.0: 공성 고블린 — 탑 40층부터, 필드의 메가 수만큼, 메가 공격 x4
{
  const mega = i => ({ id: 'M' + i, kind: 'mega', key: 'FeM', label: '철', name: '메가 철', els: ['Fe'], attrs: ['earth'], lv: 6, maxhp: 5000, hp: 5000, atk: 1, def: 0, status: [], color: '#888', zx: 1, zy: 1, cd: 0, sealed: 0 });
  const at = (f, nm) => { const g = createGame(11, { tower: 1, autoField: false }); g.megas = Array.from({ length: nm }, (_, i) => mega(i)); g.round = f; ENG.rollRound(g); g.prepLeft = 1; g.phase = 'prep'; g.spawnList = []; g.goblins = []; step(g); return [...g.spawnList, ...g.goblins.map(o => o.type)]; };
  t('공성: 39층에는 없음', !at(39, 5).includes('siege'));
  t('공성: 41층, 메가 5개 → 5마리', at(41, 5).filter(x => x === 'siege').length === 5);
  t('공성: 메가 0개면 없음', !at(41, 0).includes('siege'));
  t('공성: 최대 20마리', at(43, 30).filter(x => x === 'siege').length === CFG.SIEGE_MAX);
  t('공성: 50층(고블린 왕 층)은 절반', at(50, 6).filter(x => x === 'siege').length === 3);
  t('공성: 40층 폭식 · 60층 방패 단독 층에는 없음', JSON.stringify(at(40, 6)) === '["glutton"]' && JSON.stringify(at(60, 6)) === '["shield"]');
  t('공성: 일반 탑 편성·챕터 편성에는 없음', !towerRound(45).some(([k]) => k === 'siege') && CHAPTERS.every(c => c.rounds.every(r => !r.some(([k]) => k === 'siege'))));
  // 메가 직접 공격 x4
  const g = createGame(12, { tower: 41, autoField: false }); g.cells.forEach(f => f.forEach(r => r.fill(null)));
  const [mx, my] = PATH[3]; put(g, 'Fe', mx, my, 0);
  g.megas = [{ ...mega(0), zx: Math.max(0, Math.min(CFG.W - 3, mx - 1)), zy: Math.max(0, Math.min(CFG.H - 3, my - 1)), maxhp: 99999, hp: 99999 }];
  g.prepLeft = 1; step(g); g.goblins = []; g.spawnList = ['siege'];
  let o = null; for (let i = 0; i < 12; i++) { step(g); o = g.goblins.find(v => v.type === 'siege') || o; }
  const lost = 99999 - g.megas[0].hp;
  t('공성: 메가 구역에서 메가를 직접 공격 (x4)', o && lost > 0 && o.megaMul === 4);
}
// v2.23.0: 수동 더블탭 → 가장 가까운 같은 슬라임에 겹치기 (찾아가는 쪽이 사라지고 대상이 Lv+)
{
  const g = cg(601); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = [];
  put(g, 'H', 0, 0, 0); put(g, 'H', 0, 4, 0); put(g, 'H', 3, 0, 0); put(g, 'H', 3, 0, 0);  // (1,1) Lv1 · (1,5) Lv1 · (4,1) Lv2
  const r = ENG.mergeToNearest(g, { x: 0, y: 0, z: 0 });
  t('더블탭: 가장 가까운 같은 원소(거리 3, Lv2)에 합쳐짐', r.ok && !getCell(g, 0, 0, 0) && getCell(g, 3, 0, 0).lv === 3 && getCell(g, 0, 4, 0).lv === 1);
  const h = cg(602); h.cells.forEach(f => f.forEach(rw => rw.fill(null))); put(h, 'H', 0, 0, 0); put(h, 'H', 0, 4, 0);
  const r2 = ENG.mergeToNearest(h, { x: 0, y: 0, z: 0 });
  t('더블탭: (1,1) Lv1 → (1,5) Lv1 = Lv2', r2.ok && !getCell(h, 0, 0, 0) && getCell(h, 0, 4, 0).lv === 2);
  const k = cg(603); k.cells.forEach(f => f.forEach(rw => rw.fill(null))); put(k, 'H', 0, 0, 0); for (let i = 0; i < 5; i++) put(k, 'H', 1, 0, 0); put(k, 'O', 2, 0, 0);
  t('더블탭: Lv5 초과·다른 원소는 대상 아님', !ENG.mergeToNearest(k, { x: 0, y: 0, z: 0 }).ok && getCell(k, 0, 0, 0).lv === 1);
}
// v2.26.0: 다층 전장 (1F·2F·3F, 보이는 층만 전투, 고블린 위치 유지)
{
  t('열리는 층: 챕터1=1 · 챕터2=2 · 챕터3+=3 · 탑=3', createGame(1, { chapter: 1, floors: true }).floorsOpen === 1 && createGame(1, { chapter: 2, floors: true }).floorsOpen === 2 && createGame(1, { chapter: 4, floors: true }).floorsOpen === 3 && createGame(1, { tower: 1, floors: true }).floorsOpen === 3);
  t('다층 전장 플래그 꺼짐(기본): 모든 챕터·탑 1개 층', createGame(1, { chapter: 4 }).floorsOpen === 1 && createGame(1, { tower: 1 }).floorsOpen === 1);
  t('챕터 1은 2F 전환 불가', !ENG.switchFloor(createGame(2, { chapter: 1 }), 1).ok);
  // 1F 가득 → 2F 자동 지급
  const a = createGame(701, { chapter: 3, floors: true }); a.goblins = []; a.spawnList = [];
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) if (!a.cells[0][y][x]) a.cells[0][y][x] = { ...a.cells.flat(2).find(Boolean) };
  const n2 = ENG.floorCount(a, 1); for (let i = 0; i < 12; i++) step(a);
  t('1F 가득 → 새 슬라임은 2F 빈칸에 지급', ENG.floorCount(a, 0) === CFG.CAP && ENG.floorCount(a, 1) > n2 && ENG.floorCount(a, 2) === 0);
  // 화살표로 이동
  const b = cg(702); b.floorsOpen = 3; b.cells.forEach(f => f.forEach(r => r.fill(null))); put(b, 'H', 2, 2, 0);
  const sl = getCell(b, 2, 2, 0), r = ENG.moveToFloor(b, 2, 2, 1);
  t('슬라임을 2F 화살표로 → 2F 같은 좌표로 이동', r.ok && !getCell(b, 2, 2, 0) && ENG.floorGrid(b, 1)[2][2] === sl);
  t('같은 층·잠긴 층으로는 이동 불가', !ENG.moveToFloor(b, 2, 2, 0).ok && (() => { const c = cg(703); put(c, 'H', 0, 0, 0); return !ENG.moveToFloor(c, 0, 0, 1).ok; })());
  // 전환: 고블린 유지, 2F 슬라임이 보이는 판, 쿨타임
  b.goblins = [{ id: 1, type: 'normal', idx: 4, hp: 50, maxhp: 50, pit: false, st: {}, dead: false }];
  const s1 = ENG.switchFloor(b, 1);
  t('2F로 전환: 보이는 판 = 2F, 고블린 위치 그대로', s1.ok && b.floor === 1 && getCell(b, 2, 2, 0) === sl && b.goblins[0].idx === 4 && ENG.floorGrid(b, 0)[2][2] === null);
  t('전환 쿨타임 3초', !ENG.switchFloor(b, 0).ok && b.floorCd === CFG.FLOOR_CD);
  // 쉬는 층 회복
  const c = cg(704); c.floorsOpen = 3; c.cells.forEach(f => f.forEach(r2 => r2.fill(null))); put(c, 'O', 1, 1, 0);
  const o = getCell(c, 1, 1, 0); ENG.moveToFloor(c, 1, 1, 2); o.hp = 1; step(c);
  t('쉬는 층 슬라임은 초당 최대 체력 5% 회복', Math.abs(o.hp - (1 + o.maxhp * CFG.FLOOR_REST_HEAL)) < 1e-6);
  // 플래그 꺼짐: 1F 가득 → 기존처럼 같은 원소에 겹치기 (다른 층으로 안 감) · 2F 저장 판은 1F로 되돌림
  const off = createGame(702, { chapter: 3 }); off.goblins = []; off.spawnList = [];
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) if (!off.cells[0][y][x]) off.cells[0][y][x] = { ...off.cells.flat(2).find(Boolean) };
  for (let i = 0; i < 12; i++) step(off);
  t('플래그 꺼짐: 1F가 가득 차도 2F에 지급 안 됨', ENG.floorCount(off, 1) === 0 && ENG.floorCount(off, 2) === 0);
  const z = cg(706); z.floorsOpen = 3; z.cells.forEach(f => f.forEach(r => r.fill(null))); put(z, 'H', 1, 1, 0); ENG.switchFloor(z, 1);
  ENG.disableFloors(z);
  t('플래그 꺼짐으로 불러오면 1F로 복귀·층 닫힘', z.floor === 0 && z.floorsOpen === 1 && getCell(z, 1, 1, 0)?.key === 'H');
  // 저장·복원 + v1 호환
  const d = ENG.restoreGame(ENG.serializeGame(b));
  t('저장/복원: 층·쉬는 층 슬라임 유지', d.floor === 1 && d.floorStore[0] && d.floorStore[1] === null && getCell(d, 2, 2, 0).key === 'H');
  const v1 = JSON.parse(ENG.serializeGame(cg(705))); v1.v = 1; delete v1.floor; delete v1.floorStore; delete v1.floorsOpen; delete v1.floorCd;
  const e = ENG.restoreGame(v1);
  t('이전 저장(v1) 불러오기 → 1F', e.floor === 0 && e.floorStore.length === 3 && e.floorStore[0] === null && e.floorsOpen >= 1);
}
// 슬라임 정보: 강화 버프 출처별 배율 (골드 강화 · 환생)
{
  const p = META.newProfile(); p.upgrades.atk = 3; p.stones = 4; const m = META.modsOf(p);
  t('강화 버프 출처: 골드 공격 ×1.3 · 환생 ×1.2 · 합계 = atk', Math.abs(m.atkUp - 1.3) < 1e-9 && Math.abs(m.stoneAtk - 1.2) < 1e-9 && Math.abs(m.atk - m.atkUp * m.stoneAtk) < 1e-9);
}
// v2.26.9: 판 도중 강화 → 이미 만든 메가(쉬는 층 포함)에도 반영, 받은 피해는 유지
{
  const g = cg(801); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.catalysts = 5; g.round = 6; g.floorsOpen = 3;
  for (const x of [0, 1, 2]) for (let i = 0; i < 5; i++) put(g, 'H', x, 0, 0);
  const r = makeMega(g, [0, 1, 2].map(x => ({ x, y: 0, z: 0 })));
  const mg = g.megas[0], a0 = mg.atk, h0 = mg.maxhp; mg.hp = h0 - 100;
  setMods(g, { atk: 1.5, hp: 1.2, attrAtk: { [mg.attrs[0]]: 1.2 } });
  t('메가: 강화 사면 공격 ×1.5×1.2 반영', r.ok && Math.abs(mg.atk - a0 * 1.8) < 1e-6);
  t('메가: 최대 체력 ×1.2, 받은 피해(100) 유지', mg.maxhp === Math.round(h0 * 1.2) && mg.hp === mg.maxhp - 100);
  ENG.switchFloor(g, 1);                                       // 메가는 1F에 남아 쉬는 층으로
  setMods(g, { atk: 3, hp: 1.2, attrAtk: { [mg.attrs[0]]: 1.2 } });
  t('메가: 쉬는 층 메가에도 강화 반영', Math.abs(mg.atk - a0 * 3.6) < 1e-6 && g.floorStore[0].megas[0] === mg);
}
// v2.27.0: 도감 슬라임 = 강화 반영 능력치 (게임 안 슬라임과 같은 계산)
{
  const mods = { atk: 1.8, hp: 1.3, attrAtk: { fire: 1.2 } };
  const b = ENG.codexSlime('element', 'FIRE', {}, 1), s = ENG.codexSlime('element', 'FIRE', mods, 1), s5 = ENG.codexSlime('element', 'FIRE', mods, 5);
  t('도감: 불 슬라임 공격 = 기본 × 1.8 × 1.2, HP = 기본 × 1.3', Math.abs(s.atk - b.atk * 1.8 * 1.2) < 1e-9 && s.maxhp === Math.round(b.maxhp / (b.modHp || 1) * 1.3));
  t('도감: Lv5가 Lv1보다 강함 · 화학/합성/비밀 족보도 생성', s5.atk > s.atk && ENG.codexSlime('compound', RECIPES[0].key) && ENG.codexSlime('fusion', FUSIONS[0].key) && ENG.codexSlime('joke', JOKES[0].key) && !ENG.codexSlime('element', 'NOPE'));
}
// v2.28.0: 신규 원소 4종 · 화학 족보 5종 · 비밀 족보 8종 — 조합으로 만들어지고 그림이 있음
{
  const mk = (need) => { const g = cg(910); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.catalysts = 9; g.round = 9; let i = 0;
    for (const [sym, n] of Object.entries(need)) for (let k = 0; k < n; k++) { put(g, sym, i % 5, Math.floor(i / 5), 0); i++; }
    const cells = []; for (let j = 0; j < i; j++) cells.push({ x: j % 5, y: Math.floor(j / 5), z: 0 });
    const r = combine(g, cells); return r.ok ? getCell(g, 0, 0, 0) : null; };
  const newR = ['LiOH', 'HF', 'CaO', 'CaCO3', 'HI'], newJ = ['NACHO', 'CHOCO', 'NOON', 'COCO', 'LION', 'UFO', 'CAN', 'HIHI'];
  const okR = newR.every(k => mk(RECIPES.find(r => r.key === k).need)?.key === k), okJ = newJ.every(k => mk(JOKES.find(j => j.key === k).need)?.key === k);
  t('신규 화학 족보 5종 조합 성공', okR);
  t('신규 비밀 족보 8종 조합 성공', okJ);
  t('신규 원소·족보 그림 파일 17개 존재', ['Li', 'F', 'Ca', 'I', ...newR, ...newJ].every(k => existsSync(`assets/slime_${k}.png`)));
  t('신규 원소는 덱에 넣어야 지급 (기본 덱에 없음)', !META.newProfile().deck.some(s => ['Li', 'F', 'Ca', 'I'].includes(s)) && META.DECK_POOL.includes('Li'));
}
// v2.29.1: 버닝 보너스 = 탑 최고 층 × 20,000 × 버닝 단계 × 챕터/5
{
  const EV = META.BURN_EVENT_END - 1, AFTER = META.BURN_EVENT_END + 1;
  t('버닝 보너스(이벤트 5배): 40층 · 5단계 · 챕터5 = 💰4,000,000', META.burnBonus(40, 5, 5, EV) === 4000000);
  t('버닝 보너스(이벤트 후 3배): 40층 · 5단계 · 챕터5 = 💰2,400,000', META.burnBonus(40, 5, 5, AFTER) === 2400000);
  t('이벤트 종료 = 2026-12-08 08:00 한국 시간', new Date(META.BURN_EVENT_END + 9 * 3600e3).toISOString() === '2026-12-08T08:00:00.000Z');
  t('버닝 보너스: 40층 · 1단계 · 챕터1 = 💰160,000 (이벤트, 챕터 1은 20%)', META.burnBonus(40, 1, 1, EV) === 160000);
  t('버닝 보너스: 탑 기록 없음 또는 버닝 0단계면 0', META.burnBonus(0, 5, 5) === 0 && META.burnBonus(40, 0, 5) === 0);
}
// v2.30.0: 쌍둥이 소환 · 비밀 조합 감각
{
  const p = META.newProfile(); p.gold = 1e9;
  t('쌍둥이 소환: 지급 속도 최대 전에는 잠김', !META.buyUpgrade(p, 'twin').ok && META.upgradeLocked(p, 'twin'));
  p.upgrades.drop = 4; const r = META.buyUpgrade(p, 'twin');
  t('쌍둥이 소환: 지급 속도 4단계 후 구매 · 1단계 = 10%', r.ok && Math.abs(META.modsOf(p).twin - 0.1) < 1e-9);
  // 쌍둥이 50%면 같은 시간 동안 지급 수가 늘어남
  const cnt = tw => { const g = createGame(5, { chapter: 1, mods: { twin: tw } }); g.goblins = []; g.spawnList = []; let n = 0;
    for (let i = 0; i < 60; i++) { const a = g.cells.flat(2).filter(Boolean).reduce((s, c) => s + c.lv, 0) + g.lost; step(g); n += g.cells.flat(2).filter(Boolean).reduce((s, c) => s + c.lv, 0) + g.lost - a; } return n; };
  t('쌍둥이 50%: 60초 지급량이 약 1.5배', cnt(0.5) > cnt(0) * 1.25);
  t('시뮬레이션 기준 강화(modsAt)에는 추가 강화 미포함', SIM.modsAt(30, 10).twin === 0 && !SIM.modsAt(30, 10).jokeAuto);
  // 비밀 조합 감각 100%: 가치와 상관없이 비밀 족보 먼저
  const g = cg(920); g.cells.forEach(f => f.forEach(rw => rw.fill(null))); g.queue = []; g.catalysts = 5; g.round = 6;
  // v2.38.0 비밀 레시피 보유제: 레시피가 없으면 비밀 족보가 되지 않음 (일반 규칙 → 혼합물 등)
  put(g, 'S', 0, 0, 0); put(g, 'U', 1, 0, 0); put(g, 'N', 2, 0, 0);
  const sel = [[0, 0], [1, 0], [2, 0]].map(([x, y]) => ({ x, y, z: 0 }));
  g.knownJokes = []; t('레시피 없음: S+U+N은 비밀 족보 아님', ENG.recipeHint(g, sel).state !== 'joke');
  const r0 = combine(g, sel); t('레시피 없음: 조합하면 혼합물', r0.ok && getCell(g, 0, 0, 0)?.kind === 'mixture');
  g.cells.forEach(f => f.forEach(rw => rw.fill(null))); g.catalysts = 5;
  put(g, 'S', 0, 0, 0); put(g, 'U', 1, 0, 0); put(g, 'N', 2, 0, 0); g.knownJokes = ['SUN'];
  t('레시피 보유: S+U+N = 태양', ENG.recipeHint(g, sel).state === 'joke' && combine(g, sel).joke === 'SUN');
  t('레시피 제한 없음(null): 테스트 · 시뮬레이션은 예전처럼', ENG.jokeKnown({ knownJokes: null }, 'SUN'));
  const st = { getItem: () => JSON.stringify({ v: 1, gold: 100, upgrades: { jsense: 2 } }) }, lp = META.loadProfile(st);
  t('비밀 조합 감각 폐지: 들인 골드 환불 (5,000 + 12,500)', lp.gold === 100 + 17500 && lp.jsenseRefund === 17500 && !('jsense' in lp.upgrades) && !META.UPGRADES.jsense);
}
// v2.31.0: 메가 ★ 단계 · 구역 최대 2개
{
  const g = cg(930); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.round = 6;
  const lv5 = (sym, x, y) => { for (let i = 0; i < 5; i++) put(g, sym, x, y, 0); };
  const three = (sym, y) => { lv5(sym, 0, y); lv5(sym, 1, y); lv5(sym, 2, y); return [0, 1, 2].map(x => ({ x, y, z: 0 })); };
  makeMega(g, three('H', 0)); const m = g.megas[0], a0 = m.atk, h0 = m.maxhp;
  const r2 = makeMega(g, three('H', 1));
  t('메가 ★2: 공격 · 최대 체력 ×1.6, 구역은 그대로 1개', r2.ok && g.megas.length === 1 && m.star === 2 && Math.abs(m.atk - a0 * 1.6) < 1e-6 && m.maxhp === Math.round(h0 * 1.6));
  { const mx = m.maxhp; m.hp = Math.round(mx * 0.2); const mx3 = Math.round(mx * 2.2 / 1.6), hp3 = Math.min(mx3, m.hp + (mx3 - mx)), want = Math.min(mx3, hp3 + (mx3 - hp3) * 0.5 * 6 / 9);
    makeMega(g, three('H', 2));
    t('v2.87.0 메가 겹치기: 회복은 겹친 칸 수에 비례 (6/9 × 50%)', CFG.MEGA_STACK_HEAL === 0.5 && Math.abs(m.hp - want) < 1e-6 && m.hp < m.maxhp && m.hp > hp3); }
  t('메가 ★3: 공격 ×2.2', m.star === 3 && Math.abs(m.atk - a0 * 2.2) < 1e-6);
  t('v2.31.2: ★ 상한 없음 · ★4 = ×2.8', makeMega(g, three('H', 1)).ok && m.star === 4 && Math.abs(m.atk - a0 * 2.8) < 1e-6);
  g.cells.forEach(f => f.forEach(r => r.fill(null)));
  makeMega(g, three('O', 0));
  t('다른 메가는 두 번째 구역', g.megas.length === 2);
  { const g2 = cg(931); g2.cells.forEach(f => f.forEach(r => r.fill(null))); g2.queue = []; g2.round = 6;
    const l5 = (sym, x, y) => { for (let i = 0; i < 5; i++) put(g2, sym, x, y, 0); };
    const tri = (sym, x0, y) => { for (let i = 0; i < 3; i++) l5(sym, x0 + i, y); return [0, 1, 2].map(i => ({ x: x0 + i, y, z: 0 })); };
    makeMega(g2, tri('H', 1, 1)); t('v2.87.0 같은 메가 · 구역이 멀리 떨어지면(겹침 0) 새 구역', makeMega(g2, [{ x: 4, y: 4, z: 0 }, ...[0, 1].map(i => ({ x: 4 - i - 1, y: 4, z: 0 }))].map(p => (l5('H', p.x, p.y), p))).ok && g2.megas.length === 2 && g2.megas.every(m => (m.star || 1) === 1));
    const a = g2.megas[0], b = g2.megas[1]; const ov = (m1, m2) => Math.max(0, 3 - Math.abs(m1.zx - m2.zx)) * Math.max(0, 3 - Math.abs(m1.zy - m2.zy));
    t('v2.87.0 두 구역은 겹침 6칸 미만', ov(a, b) < 6);
    makeMega(g2, tri('H', 1, 1)); t('v2.87.0 같은 종류 2구역이 차면 가장 많이 겹치는 구역에 ★ 합체', g2.megas.length === 2 && a.star === 2 && (b.star || 1) === 1); }
  t('v2.31.1: 구역 제한 없음 · 세 번째 종류도 생성 (겹침 허용)', makeMega(g, three('N', 1)).ok && g.megas.length === 3);
  t('자동 후보 판정: 같은 메가는 항상 ★ 가능', ENG.megaAllowed(g, 'O', false) && ENG.megaAllowed(g, 'C', false) && ENG.megaAllowed(g, 'H', false));
}
// v2.31.0: 탑 20층 쉼터
{
  const g = createGame(940, { tower: 20 }); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.phase = 'run'; g.spawnList = []; g.goblins = []; g.baseHp = 10;
  step(g);
  t('탑 20층 클리어 → 쉼터 60초 · 거점 30% 회복', g.round === 21 && g.rest && g.prepLeft === CFG.TOWER_REST_TICKS && g.baseHp > 10);
  const n0 = g.cells.flat(2).filter(Boolean).length; for (let i = 0; i < 10; i++) step(g);
  t('쉼터 중 슬라임 지급은 계속 · 고블린 없음', g.cells.flat(2).filter(Boolean).length > n0 && g.goblins.length === 0 && g.phase === 'prep');
  const r = ENG.skipPrep(g); step(g);
  t('[시작]으로 쉼터 바로 끝내고 출발', r.ok && r.msg.includes('쉼터') && g.phase === 'run' && !g.rest);
  const h = createGame(941, { tower: 19 }); h.phase = 'run'; h.spawnList = []; h.goblins = []; step(h);
  t('19층 클리어 뒤에는 쉼터 없음', h.round === 20 && !h.rest && h.prepLeft === CFG.TOWER_PREP);
}
// v2.31.0: 보스 레이드
{
  const mk = (boss, seed = 950) => { const g = createGame(seed, { chapter: 5, raid: boss }); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; return g; };
  const g = mk('giant'); g.prepLeft = 1; step(g);
  t('레이드: 시작하면 보스 1마리만', g.phase === 'run' && g.spawnList.length + g.goblins.length === 1 && [...g.spawnList, ...g.goblins.map(o => o.type)][0] === 'giant');
  for (let i = 0; i < 3; i++) step(g);
  const boss = g.goblins[0], normal = createGame(950, { chapter: 5 });
  normal.round = 10; normal.boss = 'giant'; normal.bossRound = 10;
  t('레이드: 보스 체력 = 보스별 배율 (오우거 ×' + CFG.RAID_HP_MUL.giant + ')', boss && boss.maxhp > 0 && Math.abs(boss.maxhp / ENG.__makeGoblinForTest(normal, 'giant').maxhp - CFG.RAID_HP_MUL.giant) < 0.05);
  // 거점에 닿으면 입구로 돌아가 계속 (죽지 않음)
  boss.idx = PATH.length - 1; boss.pit = false; g.baseHp = 999; const hp0 = g.baseHp;
  for (let i = 0; i < 4; i++) step(g);
  t('레이드: 보스가 거점에 닿으면 피해 후 입구로 돌아감', g.baseHp < hp0 && g.goblins.length === 1 && g.goblins[0].idx < PATH.length - 1);
  // 시간 초과
  g.raidStart = g.tick - CFG.RAID_TIME; step(g);
  t('레이드: 제한 시간이 지나면 실패', g.phase === 'over' && g.raidTimeout);
  // 처치 → 승리, 기록 = 걸린 시간
  const w = mk('king', 951); w.prepLeft = 1; step(w); step(w); w.goblins.forEach(o => { o.dead = true; }); w.goblins = []; w.spawnList = []; step(w);
  t('레이드: 처치하면 승리 · 기록(초)', w.phase === 'won' && w.raidTime >= 1 && w.raidTime <= CFG.RAID_TIME);
}
// v2.31.1: 레이드 보스 역방향 · 전투력 보정
{
  const g = createGame(960, { chapter: 5, raid: 'giant' }); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.prepLeft = 1; step(g); step(g); step(g);
  const b = g.goblins[0]; b.idx = PATH.length - 1; b.pit = false; b.spd = 1; g.baseHp = 999;
  for (let i = 0; i < 3; i++) step(g);
  t('레이드: 거점에 닿으면 경로를 거꾸로 (idx 감소)', b.rev === true && b.idx < PATH.length - 1);
  b.idx = 0; step(g);
  t('레이드: 입구에 닿으면 다시 거점 방향', !b.rev && b.idx >= 1);
  const base = createGame(961, { chapter: 5, raid: 'king' }), strong = createGame(961, { chapter: 5, raid: 'king', raidScale: { hp: 2, spd: 1.5 } });
  const hpOf = s => { s.cells.forEach(f => f.forEach(r => r.fill(null))); s.prepLeft = 1; step(s); step(s); return (s.goblins[0] || {}).maxhp; };
  t('레이드 전투력 보정: 체력 ×2 · 공격 속도 1.5', Math.abs(hpOf(strong) / hpOf(base) - 2) < 0.02 && strong.goblins[0].atkSpd === 1.5);
}
// v2.35.0 레이드 돌파: 칸당 최대 RAID_HOLD초 붙잡힌 뒤 빠져나가고, 같은 칸은 방향이 바뀔 때까지 다시 안 붙잡힘
{
  const s = createGame(31, { chapter: 5, raid: 'king' }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.prepLeft = 1; step(s); step(s);
  const g = s.goblins.find(o => o.type === 'king');
  const i = 3, [x, y] = PATH[i]; s.cells[0][y][x] = { key: 'FIRE', label: '불', kind: 'element', lv: 5, hp: 1e9, maxhp: 1e9, atk: 1, def: 99, attrs: [], status: [] };
  g.idx = i; g.pit = true; g.mv = 0;
  for (let k = 0; k < CFG.RAID_HOLD; k++) step(s);
  t('레이드 돌파: ' + CFG.RAID_HOLD + '초 뒤 빠져나감', !g.pit && g.broke?.[i] === 1);
  g.idx = i - 1; g.pit = false; g.rev = false; step(s);
  t('레이드 돌파: 같은 방향에서는 같은 칸에 다시 안 붙잡힘', !(g.pit && g.idx === i));
}
// v2.33.0 레이드 패턴: 분노 · 왕 호위병 · 오우거 지진 · 폭식 Lv3 · 보스 처치 즉시 승리
{
  const run = (boss, fn) => { const s = createGame(77, { chapter: 5, raid: boss }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.prepLeft = 1; step(s); step(s); const g = s.goblins.find(o => o.type === boss); fn(s, g); return s; };
  run('giant', (s, g) => {
    const spd = g.spd, atk = g.atkSpd; g.hp = g.maxhp * 0.4; step(s);
    t('레이드 분노 1단계: 체력 50% 이하 → 이동 · 공격 속도 ×1.5', g.rage === 1 && Math.abs(g.spd / spd - 1.5) < 1e-9 && Math.abs(g.atkSpd / atk - 1.5) < 1e-9);
    g.hp = g.maxhp * 0.2; step(s);
    t('레이드 분노 2단계: 25% 이하 → ×2.25', g.rage === 2 && Math.abs(g.spd / spd - 2.25) < 1e-9);
  });
  run('king', (s, g) => {
    t('레이드 왕: 회복 1% · 피로 내성', g.heal === CFG.RAID_KING_REGEN && g.fatigue === CFG.RAID_FATIGUE);
    g.patT = CFG.RAID_KING_EVERY - 1; const n0 = s.spawnList.length; step(s);
    t('레이드 왕: 주기마다 호위병 소환', s.spawnList.length + s.goblins.filter(o => o.type === CFG.RAID_KING_GUARD).length >= n0 + CFG.RAID_KING_GUARDS);
    g.hp = 0; g.dead = true; step(s);
    t('레이드: 보스가 쓰러지면 호위병이 남아도 즉시 승리', s.phase === 'won' && !s.goblins.length);
  });
  run('giant', (s, g) => {
    const [px, py] = PATH[g.idx];
    const [cx, cy] = [[px + 1, py + 1], [px - 1, py + 1], [px + 1, py - 1], [px - 1, py - 1]].find(([x, y]) => x >= 0 && y >= 0 && x < CFG.W && y < CFG.H); s.cells[0][cy][cx] = { key: 'FIRE', label: '불', lv: 5, hp: 1e6, maxhp: 1e6, atk: 1, def: 0, attrs: [] };
    g.patT = CFG.RAID_OGRE_EVERY - 1; step(s);
    t('레이드 오우거: 지진이 주변 슬라임을 기절시킴', (s.cells[0][cy][cx]?.sealed || 0) >= CFG.RAID_OGRE_SEAL - 1);
  });
  t('레이드 폭식: Lv3 이하를 먹음', ENG.__makeGoblinForTest(createGame(5, { chapter: 5, raid: 'glutton' }), 'glutton').eatLv === CFG.RAID_GLUTTON_EAT);
}
// v2.32.0 ☁ 클라우드 저장: 규칙 + 저장/불러오기 왕복 (fetch 가짜)
{
  const { readFileSync } = await import('node:fs');
  const rules = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')).rules;
  const sv = rules.users.$uid.save;
  t('규칙: 레이드 랭킹 초기화는 운영자 삭제만', /admins/.test(rules.raid.$boss['.write']) && /!newData\.exists\(\)/.test(rules.raid.$boss['.write']));
  t('규칙: 운영자는 탑 · 레이드 랭킹 쓰기 불가 (삭제만 허용)', [rules.ranking.$uid['.write'], rules.raid.$boss.$uid['.write']].every(w => /admins/.test(w) && /!newData\.exists\(\)/.test(w)));
  t('규칙: users/$uid/save 본인만 쓰기 · 크기 제한', sv && /auth\.uid === \$uid/.test(sv['.write']) && /30000/.test(sv['.validate']) && /hasChildren/.test(sv['.validate']));
  const db = {}, realFetch = globalThis.fetch;
  globalThis.fetch = async (url, o = {}) => {
    const path = String(url).split('.firebasedatabase.app/')[1]?.split('.json')[0];
    if (o.method === 'PUT') db[path] = JSON.parse(o.body);
    return { ok: true, status: 200, json: async () => (o.method === 'PUT' ? db[path] : db[path] ?? null), text: async () => '' };
  };
  const acc = { uid: 'u1', nick: '테스트', idToken: 'tok', refreshToken: 'r', exp: Date.now() + 3600e3 };
  const empty = await ON.loadCloud(acc);
  t('클라우드: 저장 없으면 empty', empty.ok && empty.empty);
  const payload = { v: 1, prof: { gold: 12345, towerBest: 42, upgrades: { twin: 2 } }, unlocked: '6', best: { 1: '21' }, jokes: ['FeFeFe'] };
  const w = await ON.saveCloud(acc, payload);
  t('클라우드: 저장 성공 · 서버 구조 {v, at, json}', w.ok && db['saves/u1']?.v === 1 && typeof db['saves/u1'].json === 'string' && db['saves/u1'].at === w.at);
  const r = await ON.loadCloud(acc);
  t('클라우드: 불러오기 왕복 일치', r.ok && r.at === w.at && JSON.stringify(r.data) === JSON.stringify(payload));
  const big = await ON.saveCloud(acc, { pad: 'x'.repeat(ON.CLOUD_MAX) });
  t('클라우드: 30,000자 초과는 보내지 않음', !big.ok && db['saves/u1'].at === w.at);
  { const acc2 = { ...acc, uid: 'u2' }; db['users/u2/save'] = { v: 1, at: 5, json: JSON.stringify({ v: 1, prof: { gold: 9 } }) };
    const lg = await ON.loadCloud(acc2); t('클라우드: 예전 위치(users/uid/save)도 불러옴', lg.ok && lg.at === 5 && lg.data.prof.gold === 9); }
  t('클라우드: 비로그인 거부', !(await ON.saveCloud(null, payload)).ok && !(await ON.loadCloud(null)).ok);
  db['config/raidReset'] = undefined;
  t('레이드 횟수 초기화: 값 없으면 0', (await ON.fetchRaidReset()) === 0);
  globalThis.fetch = async (url, o = {}) => { const path = String(url).split('.firebasedatabase.app/')[1]?.split('.json')[0]; if (o.method === 'PUT') db[path] = JSON.parse(o.body)['.sv'] ? 1764590000000 : JSON.parse(o.body); return { ok: true, status: 200, json: async () => db[path] ?? null, text: async () => '' }; };
  const rr = await ON.resetRaidCount(acc);
  t('레이드 횟수 초기화: 서버 시각 기록 · 조회', rr.ok && rr.at === 1764590000000 && (await ON.fetchRaidReset()) === 1764590000000);
  t('규칙: config/raidReset 누구나 읽기 · 운영자만 쓰기', rules.config.raidReset['.read'] === true && /admins/.test(rules.config.raidReset['.write']));
  globalThis.fetch = realFetch;
}
// v2.189.3 ☁ 계정과 이 기기의 진행 비교
{
  const { newProfile, blankProgress, cloudAhead } = await import('../src/meta.js'), P = o => ({ ...newProfile(), ...o }), big = P({ towerBest: 149, prestiges: 20, totalGold: 1e12 });
  t('☁ 비교: 새 프로필은 빈 진행 · 조금이라도 하면 아님', blankProgress(newProfile()) && blankProgress(null) && !blankProgress(P({ totalGold: 5 })) && !blankProgress(P({ upgrades: { atk: 1 } })) && !blankProgress(P({ stones: 1 })));
  t('☁ 비교: 새 기기 · 진행이 적은 기기면 계정이 앞섬', cloudAhead(newProfile(), big) && cloudAhead(P({ totalGold: 900, towerBest: 3 }), big));
  t('☁ 비교: 같거나 이 기기가 앞서거나 서로 엇갈리면 계정 우선 아님', !cloudAhead(big, big) && !cloudAhead(P({ ...big, totalGold: 2e12 }), big) && !cloudAhead(P({ towerBest: 150, totalGold: 1 }), big));
  t('☁ 비교: 계정 저장이 비어 있으면 계정 우선 아님', !cloudAhead(newProfile(), newProfile()) && !cloudAhead(big, null));
}
// v2.189.2 레이드 점수 자동 재등록 (서버 규칙 흉내: n은 정확히 +1, 점수는 판당 160까지)
{
  const RQ = await import('../src/raidq.js'), SS = await import('../src/season.js'), realFetch = globalThis.fetch, realNow = Date.now;
  const T0 = SS.seasonStart(2974) + 3600e3; Date.now = () => T0;
  const db = {}; let mode = '';                        // get: 조회 실패 · put: 보내기 실패 · lost: 등록됐지만 응답 끊김
  globalThis.fetch = async (url, o = {}) => {
    const path = String(url).split('.firebasedatabase.app/')[1].split('.json')[0], put = o.method === 'PUT';
    if (mode === 'get' || (mode === 'put' && put)) throw new Error('net');
    if (put) { const v = JSON.parse(o.body), c = db[path]; if (v.n !== (c ? c.n + 1 : 1) || v.score < (c?.score || 0) || v.score > (c?.score || 0) + 160) return { ok: false, status: 401, json: async () => null }; db[path] = v; if (mode === 'lost') throw new Error('net'); }
    return { ok: true, status: 200, json: async () => db[path] ?? null };
  };
  const acc = { uid: 'u1', nick: '테스트', idToken: 'k', refreshToken: 'r', exp: T0 + 9e6 }, P = 'season/2974/king/u1';
  let mem = ''; const q = RQ.makeRaidQueue({ get: () => mem, set: v => { mem = v; } }, (x, on) => ON.submitSeason(acc, x.sid, x.boss, x, '', on));
  let no = 0; const run = (score, o = {}) => ({ id: `r${++no}`, uid: 'u1', sid: 2974, boss: 'king', score, killed: true, sec: 30, dayBit: 1, att: 3, ...o }), is = (n, s, left) => (db[P]?.n || 0) === n && (db[P]?.score || 0) === s && q.count('u1') === left;
  q.add(run(100)); await q.flush('u1'); t('레이드 재등록: 정상이면 바로 등록되고 대기열이 빔', is(1, 100, 0) && q.result('r1').ok);
  mode = 'get'; q.add(run(110)); await q.flush('u1'); const a = is(1, 100, 1) && !q.result('r2').ok; mode = 'put'; q.add(run(120)); await q.flush('u1'); const b = is(1, 100, 2);
  mode = ''; await Promise.all([q.flush('u1'), q.flush('u1')]); t('레이드 재등록: 끊긴 동안 쌓인 판을 순서대로, 동시에 불러도 한 번씩만 등록', a && b && is(3, 330, 0));
  mode = 'lost'; q.add(run(130)); await q.flush('u1'); const c = is(4, 460, 1); mode = ''; await q.flush('u1'); t('레이드 재등록: 등록됐는데 응답만 끊긴 판은 다시 더하지 않음', c && is(4, 460, 0));
  mode = 'put'; q.add(run(90)); await q.flush('u1'); mode = ''; db[P] = { ...db[P], n: 5, score: 500 }; await q.flush('u1'); t('레이드 재등록: 그사이 다른 기기에서 등록해도 내 판이 더해짐', is(6, 590, 0));
  mode = 'put'; q.add(run(80)); await q.flush('u1'); mode = ''; delete db[P]; await q.flush('u1'); t('레이드 재등록: 운영자가 기록을 지운 뒤에도 보관한 판은 등록', is(1, 80, 0));
  q.add(run(70, { uid: 'u2' })); await q.flush('u1'); t('레이드 재등록: 다른 계정의 판은 보내지 않음', is(1, 80, 0) && q.count('u2') === 1);
  mode = 'get'; q.add(run(60)); await q.flush('u1'); mode = ''; Date.now = () => SS.seasonClose(2974) + 6 * 60000; await q.flush('u1'); t('레이드 재등록: 마감이 지난 점수는 보내지 않고 버림', is(1, 80, 0));
  t('레이드 재등록: 손상된 저장값에도 오류 없음', RQ.rqParse('{x').length === 0 && RQ.rqParse('[null,1,{"id":3}]').length === 0);
  globalThis.fetch = realFetch; Date.now = realNow;
}
// v2.34.0 운영 기능: 검증 함수 · 버닝 설정 · 규칙
{
  t('공지: 켜기는 내용 필수', !ON.validNotice({ on: true, text: '  ' }).ok && ON.validNotice({ on: true, text: '점검 안내' }).ok && ON.validNotice({ text: 'x'.repeat(300) }).notice.text.length === 200);
  t('버닝 설정: 범위 검사', ON.validBurn({ event: 24000, normal: 12000, end: 1 }).ok && !ON.validBurn({ event: -1, normal: 0, end: 0 }).ok && !ON.validBurn({ event: 300000, normal: 0, end: 0 }).ok);
  t('개별 지급: 빈 지급 거부 · 상한', !ON.validGrant({}).ok && ON.validGrant({ raid: true }).ok && !ON.validGrant({ gold: 2e9 }).ok && ON.validGrant({ gold: 5e4, memo: 'x'.repeat(99) }).grant.memo.length === 60);
  const T0 = Date.UTC(2026, 11, 1);
  META.setBurnConfig({ event: 24000, normal: 8000, end: T0 + 1000 });
  t('버닝 서버 설정: 종료 전 이벤트 값 · 후 평상시 값', META.burnBonusPerFloor(T0) === 24000 && META.burnBonusPerFloor(T0 + 2000) === 8000 && META.burnEventTimes() === 6);
  META.setBurnConfig({ event: 'x' });
  t('버닝 서버 설정: 잘못된 값이면 기본값', META.burnBonusPerFloor(META.BURN_EVENT_END - 1) === META.BURN_BONUS_EVENT && META.burnBonusPerFloor(META.BURN_EVENT_END + 1) === META.BURN_BONUS_NORMAL);
  META.setBurnConfig(null);
  const R = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')).rules;
  t('규칙: 랭킹 · 레이드 운영자 개별 삭제', /admins.*!newData\.exists\(\)\)\)$/.test(R.ranking.$uid['.write']) && /admins.*!newData\.exists\(\)\)\)$/.test(R.raid.$boss.$uid['.write']));
  t('규칙: saves 본인 · 지급 운영자 쓰기/본인 삭제 · 공지/버닝 공개 읽기 · 이용 지표 운영자 읽기',
    /auth.uid === \$uid/.test(R.saves.$uid['.write']) && /admins/.test(R.users.$uid.grant['.write']) && /!newData\.exists/.test(R.users.$uid.grant['.write'])
    && R.config.notice['.read'] === true && R.config.burn['.read'] === true && /admins/.test(R.activity['.read']) && /auth.uid === \$uid/.test(R.activity.$day.$uid['.write']));
}
// v2.35.0 레이드 주간 시즌 · 단계 보상 · 정산
{
  const SE = await import('../src/season.js');
  const mon5 = Date.UTC(2026, 10, 29, 20, 0, 0);   // 2026-11-30(월) 05:00 KST
  t('시즌: 월 05:00 시작 · 토 17:00 마감', SE.seasonStart(SE.seasonId(mon5)) === mon5 && SE.seasonClose(SE.seasonId(mon5)) === Date.UTC(2026, 11, 5, 8, 0, 0));
  t('시즌: 월 04:59 닫힘 · 05:00 열림 · 토 16:59 열림 · 17:00 닫힘', !SE.raidOpen(mon5 - 60000) && SE.raidOpen(mon5) && SE.raidOpen(Date.UTC(2026, 11, 5, 7, 59)) && !SE.raidOpen(Date.UTC(2026, 11, 5, 8, 0)));
  t('시즌: 닫힌 동안 정산 대상 = 방금 마감된 시즌, 열린 동안 = 지난 시즌', SE.settleTarget(Date.UTC(2026, 11, 5, 9, 0)) === SE.seasonId(mon5) && SE.settleTarget(mon5 + 3600e3) === SE.seasonId(mon5) - 1);
  t('판 점수: 체력 % + 처치 보너스(3초당 1, 최대 60)', SE.runScore(73, false, 0) === 73 && SE.runScore(0, true, 90) === 130 && SE.runScore(0, true, 1) === 159 && SE.runScore(0, true, 0) === 160);
  t('골드 기본: 1만 × (1 + 접속일/10), 최대 ×5', SE.goldBase(0) === 10000 && SE.goldBase(10) === 20000 && SE.goldBase(30) === 40000 && SE.goldBase(99) === 50000);
  let day = { dia: 0, got60: false }; const rw = []; for (const [p, k] of [[65, 0], [70, 0], [95, 0], [100, 1], [100, 1], [100, 1]]) { const r = SE.runReward({ pct: p, killed: !!k, sec: 120, att: 0, day }); day = r.day; rw.push(r.dia); }
  t('💎: 60% 하루 첫 1 · 90% 이상 판마다 1 · 하루 최대 4', rw.join(',') === '1,0,1,1,1,0' && day.dia === 4);
  t('판 💰: 30%=×1 · 처치=×4 + 속도', SE.runReward({ pct: 35, killed: false, sec: 0, att: 0, day: {} }).gold === 10000 && SE.runReward({ pct: 100, killed: true, sec: 90, att: 0, day: {} }).gold === 40000 + 20000);
  const st = SE.settle({ king: { a: { nick: 'A', score: 9, days: 0b111, att: 0, at: 2 }, b: { nick: 'B', score: 9, days: 1, att: 0, at: 1 }, c: { nick: 'C', score: 5, days: 0, att: 0, at: 0 }, d: { nick: 'D', score: 1, days: 0, att: 0, at: 0 }, adm: { nick: 'X', score: 99, days: 127, att: 0, at: 0 } } }, SE.GOLD_DEFAULT, new Set(['adm']));
  t('정산: 동점은 먼저 기록한 사람 위 · 운영자 제외 · 💎20·5·3', st.winners.king.map(w => w.nick + w.dia).join(',') === 'B20,A5,C3');
  t('정산: 주간 보스 지정 시 그 보스에만 순위 💎 (다른 보스 순위 보상 없음 · 참가상은 유지)', (() => { const e = { king: { a: { nick: 'A', score: 9, days: 0b111, att: 0, at: 1 } }, giant: { b: { nick: 'B', score: 7, days: 1, att: 0, at: 1 } } }; const x = SE.settle(e, SE.GOLD_DEFAULT, new Set(), 'giant'); return x.winners.king.length === 0 && x.winners.giant[0].dia === 20 && x.grants.a.gold === 100000 && !x.grants.a.crystals; })());
  t('정산: 3일 이상만 참가상 (기본 ×10)', st.grants.a.gold === 100000 && !st.grants.b.gold && st.participants === 1);
  const R2 = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')).rules;
  const sw = R2.season.$sid.$boss.$uid;
  t('규칙: 시즌 기록 판마다 +1 · 점수 증가 160 이하 · 운영자 등록 불가', /data.child\('n'\).val\(\) \+ 1/.test(sw['.validate']) && /\? 100000 : 160/.test(sw['.validate']) && /!== true/.test(sw['.write']) && R2.season.$sid.$boss['.indexOn'].includes('score'));
}
// v2.36.0 탑 조각 · 챕터 6~10 · 에메랄드
{
  t('조각: 10층마다 1개 (1층→40층 = 4개)', META.fragsOf(1, 40) === 4 && META.fragsOf(1, 9) === 0 && META.fragsOf(1, 10) === 1 && META.fragsOf(1, 59) === 5);
  t('조각: 31층부터 시작하면 40 · 50층만 (2개)', META.fragsOf(31, 50) === 2 && META.fragsOf(31, 39) === 0);
  const p = META.newProfile(); p.stones = 3; const got = META.addFrags(p, 23);
  t('조각: 10개마다 환생 기회 1회 · 잔량은 이어짐', got === 2 && p.preChance === 2 && p.stones === 3 && p.frag === 3 && META.addFrags(p, 7) === 1 && p.preChance === 3 && p.frag === 0);
  { const q = META.newProfile(); q.towerBest = 20; q.stonesFromBest = 8; q.preChance = 3; q.stones = 8;
    t('환생 기회: 기록을 못 넘겨도 환생 가능 · 1회당 🔮 +1 · 사용 후 0', META.recordGain(q) === 0 && META.stoneGain(q) === 3 && META.prestige(q).gain === 3 && q.stones === 11 && q.preChance === 0 && q.stonesFromBest === 8); }
  { const q = META.newProfile(); t('환생 기회 없고 기록도 없으면 환생 불가', !META.prestige(q).ok); }
  { const st = { getItem: () => JSON.stringify({ v: 1, frag: 7 }) }; t('예전 조각 잔량 유지', META.loadProfile(st).frag === 7); }
  t('챕터: 10개 · 6~10은 적응형 난이도 없음 · 고난도', CHAPTERS.length === 10 && CHAPTERS.slice(5).every(c => c.floorEq && c.hpMul > CHAPTERS[4].hpMul) && META.adaptiveDiff(SIM.modsAt(30, 10), 7, null).diffHp === 1);
  t('챕터 6~10: 뒤로 갈수록 강해짐', CHAPTERS.slice(5).every((c, i, a) => !i || (c.hpMul > a[i - 1].hpMul && c.atkMul > a[i - 1].atkMul)));
  const e = META.newProfile();
  t('에메랄드: 없으면 메가 ×1', META.modsOf(e).megaMul === 1);
  e.emerald = 3; t('칭호: 1단계당 +1% (v2.113.0)', Math.abs(META.modsOf(e).megaMul - 1.03) < 1e-9);
  e.emerald = 30; t('칭호: 합계 +30% 상한', Math.abs(META.modsOf(e).megaMul - 1.3) < 1e-9); e.emerald = 45; t('칭호: 상한 초과분은 무시', Math.abs(META.modsOf(e).megaMul - 1.3) < 1e-9); e.emerald = 30;
  e.emeraldCycle = true; e.towerBest = 20; META.prestige(e);
  t('에메랄드: 환생하면 회차 지급 표시만 초기화 (보유 유지)', e.emeraldCycle === false && e.emerald === 30);
  const g = createGame(5, { chapter: 1, mods: { ...META.modsOf(e) } }); g.cells.forEach(f => f.forEach(r => r.fill(null)));
  const cells = [[0, 0], [1, 0], [2, 0]]; for (const [x, y] of cells) { const c = ENG.codexSlime('element', 'H', g.mods, 5); c.id = g.nextId++; g.cells[0][y][x] = c; }
  const e0 = { ...e, emerald: 0 }; const g2 = createGame(5, { chapter: 1, mods: { ...META.modsOf(e0) } }); g2.cells.forEach(f => f.forEach(r => r.fill(null)));
  for (const [x, y] of cells) { const c = ENG.codexSlime('element', 'H', g2.mods, 5); c.id = g2.nextId++; g2.cells[0][y][x] = c; }
  makeMega(g, cells.map(([x, y]) => ({ x, y, z: 0 }))); makeMega(g2, cells.map(([x, y]) => ({ x, y, z: 0 })));
  t('에메랄드: 메가 공격 · 체력 ×1.3 반영', g.megas[0] && g2.megas[0] && Math.abs(g.megas[0].atk / g2.megas[0].atk - 1.3) < 0.01 && Math.abs(g.megas[0].maxhp / g2.megas[0].maxhp - 1.3) < 0.02);
}
{ // v2.68.0 👑 칭호 (에메랄드 대체)
  const p = META.newProfile();
  t('칭호: 새 프로필은 없음 · 메가 ×1', META.titleCount(p) === 0 && p.titleOn === '' && META.modsOf(p).megaMul === 1);
  const r = META.grantTitle(p, 'ch10');
  t('칭호: 지급 → 단계 1 · 자동 장착 · 메가 +1%', r.first && r.lv === 1 && p.titleOn === 'ch10' && Math.abs(META.modsOf(p).megaMul - 1.01) < 1e-9);
  META.grantTitle(p, 'ch10'); META.grantTitle(p, 't50');
  t('칭호: 같은 칭호 재획득 = 단계 상승 (Ⅱ) · 장착 유지', META.titleLv(p, 'ch10') === 2 && p.titleOn === 'ch10' && META.titleName('ch10', 2).endsWith('Ⅱ') && META.titleCount(p) === 3);
  META.grantTitle(p, 'luck', 5);
  t('칭호: 같은 칭호는 Ⅲ(3단계)까지 · 환생 칭호는 누적 횟수 기록', META.titleLv(p, 'luck') === 3 && META.titleCount(p) === 6 && Math.abs(META.modsOf(p).megaMul - 1.06) < 1e-9 && META.titleCnt(p, 'luck') === 5);
  t('칭호: 잘못된 id · 0개 지급 무시', META.grantTitle(p, 'nope') === null && META.grantTitle(p, 'gm', 0) === null);
  p.emeraldCycle = true; p.t50Cycle = true; p.t100Cycle = true; p.towerBest = 20; META.prestige(p);
  t('칭호: 환생하면 챕터10 · 탑50 · 탑100 회차 지급만 초기화 (칭호 유지)', !p.emeraldCycle && !p.t50Cycle && !p.t100Cycle && META.titleCount(p) === 6);
  const old = META.loadProfile({ getItem: () => JSON.stringify({ v: 1, titles: { t50: 7, r5: 9 } }) });
  t('칭호: 예전 환생 칭호 7단계 → 효과 Ⅲ · 누적 7회 기록 · 일반 칭호는 Ⅲ 상한', META.titleLv(old, 't50') === 3 && META.titleCnt(old, 't50') === 7 && META.titleLv(old, 'r5') === 3 && old.emerald === 6);
  const bad = META.loadProfile({ getItem: () => JSON.stringify({ v: 1, titles: { ch10: 2, hack: 50, t50: -3 }, titleOn: 'hack' }) });
  t('칭호: 불러올 때 모르는 칭호 · 음수 제거, 장착 보정', JSON.stringify(bad.titles) === '{"ch10":2}' && bad.titleOn === 'ch10' && bad.emerald === 2);
  const v = ON.validGrant({ titles: { gm: 2 } });
  t('운영자 지급: 칭호 지급은 폐지 (v2.113.0)', !v.ok && !ON.validGrant({ gold: 5, titles: { r1: 1 } }).grant.titles);
  t('운영자 지급: 에메랄드 지급도 폐지', !ON.validGrant({ emerald: 3 }).ok && !('emerald' in ON.validGrant({ gold: 1, emerald: 3 }).grant));
  { const q = META.newProfile();
    const ld = META.loadProfile({ getItem: () => JSON.stringify({ v: 1, titles: { r5: 1, ch10: 1 }, emStock: 4, crystals: 7 }) });
    t('v2.113.0 에메랄드 환급: 남은 개수 × 💎10 · 한 번 · 보유 0', ld.crystals === 47 && ld.emStock === 0 && ld.emRefund === 4 && META.loadProfile({ getItem: () => JSON.stringify(ld) }).crystals === 47);
    t('v2.70.0 랭킹 칭호 코드: 만들기 · 해석 · 잘못된 값 거부', ON.titleCode('r34', 2) === 'r34:2' && ON.titleCode('', 1) === '' && ON.parseTitleCode('ch10:3').lv === 3 && ON.parseTitleCode('<b>:1') === null && ON.parseTitleCode('r1:0') === null && ON.parseTitleCode(5) === null);
    t('v2.70.0 랭킹 칭호: 탑 랭킹 응답의 칭호 읽기 (잘못된 값은 비움)', ON.parseRanking({ a: { nick: 'A', floor: 3, ttl: 'r5:1' }, b: { nick: 'B', floor: 2, ttl: '<script>' } }).map(e => e.ttl).join('|') === 'r5:1|');
    t('v2.70.0 플레이어 삭제 시 공개 칭호도 삭제', ON.deletePathsOf('U', 'N')['titles/U'] === null);
  t('v2.70.0 문법 검사: src/*.js 모두 통과 (브라우저 전용 파일 포함)', readdirSync(new URL('../src/', import.meta.url)).filter(f => f.endsWith('.js')).every(f => spawnSync(process.execPath, ['--check', new URL(`../src/${f}`, import.meta.url).pathname]).status === 0));
  t('v2.113.0 소급 지급 폐지: 탑 50층 기록만으로는 칭호 없음', META.titleLv(META.loadProfile({ getItem: () => JSON.stringify({ v: 1, towerBest: 62 }) }), 't50') === 0);
  { const q = META.newProfile(); META.grantTitle(q, 't50', 8);
    t('v2.113.0 같은 칭호 Ⅲ(3단계)까지 · 누적 횟수는 계속 기록', META.titleLv(q, 't50') === 3 && META.titleCnt(q, 't50') === 8 && META.titleEffCount(q) === 3 && Math.abs(META.modsOf(q).megaMul - 1.03) < 1e-9 && META.titleName('t50', 3).endsWith('Ⅲ'));
    for (const id of ['ch10', 'luck', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10', 'r11']) META.setTitleLv(q, id, 3); t('v2.113.0 합계 상한 +30%', META.titleEffCount(q) === 42 && Math.abs(META.modsOf(q).megaMul - 1.3) < 1e-9);
    t('v2.113.0 한 번 오른 단계는 내려가지 않음', META.setTitleLv(q, 'r1', 1).lv === 3);
    const ld = META.loadProfile({ getItem: () => JSON.stringify({ v: 1, titles: { ch10: 7 }, emerald: 5 }) });
    t('v2.113.0 불러올 때 효과 단계 재계산 (7 → Ⅲ = +3%)', ld.emerald === 3 && Math.abs(META.modsOf(ld).megaMul - 1.03) < 1e-9); }
  { const TM = await import('../src/titlemissions.js'); const q = META.newProfile(); q.use = { ALCH: 7, POWDER: 60 }; q.towerBest = 51;
    TM.recordBoxes(q, 3, { day: 'd1', bulk: true, gold: 500, rp: 2, legend: 1 }); TM.recordBoxes(q, 5, { day: 'd1', gold: 100 }); TM.recordBoxes(q, 2, { day: 'd2' });
    t('v2.113.0 박스 기록: 누적 · 일괄 · 하루 최고', q.st.boxes === 10 && q.st.boxBulk === 1 && q.st.boxGold === 600 && q.st.boxRp === 2 && q.st.boxLeg === 1 && q.st.boxDayBest === 8);
    const got = TM.checkTitleMissions(q, { chapters: 4, codexPct: 85, qTotal: 0 }, META.titleLv, META.setTitleLv), ids = got.map(x => x.id);
    t('v2.113.0 미션: 달성한 칭호만 지급 (연금 첫 조합 · 화약통 50 · 탑 50 · 도감 80%)', ['r77', 'r84', 'r41', 'r72', 'r98'].every(id => ids.includes(id)) && !ids.includes('r28') && !ids.includes('r94') && META.titleLv(q, 'r84') === 3 && META.titleLv(q, 'r77') === 2 && META.titleLv(q, 'r41') === 1 && TM.checkTitleMissions(q, { chapters: 4, codexPct: 85, qTotal: 0 }, META.titleLv, META.setTitleLv).length === 0);
    t('v2.113.0 미션 100종 문구 · 1차 미션 목록 정상', Object.keys(TM.HOW).length === 100 && Object.entries(TM.MISSIONS).every(([id, m]) => TM.HOW[id] && m.goals.length === 3 && m.goals[0] < m.goals[1] && m.goals[1] < m.goals[2]) && META.RANDOM_TITLES.slice(0, 100).every(t2 => t2.how === TM.HOW[t2.id]));
    { const w = META.newProfile();
      TM.recordBoxes(w, 5, { day: 'd', bulk: true, pre: 12, hour: 1, legend: 2, kinds: [{ kind: 'gold', w: 18 }, { kind: 'gold', w: 12 }, { kind: 'crystals', w: 5 }, { kind: 'crystals', w: 1 }, { kind: 'frag', w: 5 }] });
      t('v2.114.0 박스 연속 기록: 골드 연속 · 희귀 연속 · 미출현 · 심야 · 12개 일괄', w.st.goldRunBest === 2 && w.st.rareRunBest === 3 && w.st.dryBest === 2 && w.st.boxNight === 5 && w.st.bulk10 === 1 && w.st.legMax === 2 && w.st.kGold === 2 && w.st.kDia === 2 && w.st.kFrag === 1);
      TM.mergeCombat(w, { kk: { RAGE: 4, C: 9, 'bad key!': 3 }, ek: { RARE: 2 }, gk: { GLOW: 1 } }); TM.mergeCombat(w, { kk: { RAGE: 1 } });
      t('v2.114.0 처치 기록: 미션 슬라임만 저장 · 합산', w.st.kk.RAGE === 5 && !('C' in w.st.kk) && w.st.ek.RARE === 2 && w.st.gk.GLOW === 1 && TM.statValue(w, 'kk.RAGE') === 5);
      t('v2.115.1 비밀 미션: 레시피 모르면 숨김 · 알면 공개 · 일반 미션은 항상 공개', TM.isSecretHidden('r28', ['HEHE']) && !TM.isSecretHidden('r28', ['ALCH']) && !TM.isSecretHidden('r1', []) && Object.keys(TM.SECRET_OF).every(id => TM.MISSIONS[id]));
      { const z = META.newProfile(); TM.recordBoxes(z, 10, { kinds: [...Array(10)].map(() => ({ kind: 'gold', w: 18 })) }); TM.recordBoxes(z, 1, { kinds: [{ kind: 'frag', w: 12 }] });
        TM.recordBoxes(z, 10, { bulk: true, pre: 10, kinds: [...Array(10)].map((_, i) => ({ kind: 'crystals', w: i < 5 ? 5 : 18 })) });
        t('v2.115.2 박스: 일반 10연속 뒤 고급 · 일괄 10개 중 절반 희귀', z.st.norm10 === 1 && z.st.bulkRare === 1);
        TM.mergeCombat(z, { ct: { decayBurst: 25, decayMax: 3 } }); TM.recordWin(z, [[[{ key: 'RAIL' }, { key: 'RAIL' }, { key: 'RAIL' }], [{ key: 'LEAK' }, { key: 'LEAK' }, { key: 'LEAK' }]]], 1, 20);
        t('v2.115.2 붕괴 20회↑ 판 · 일렬 RAIL 3 · 누전 3 · 거점 10% 이하', z.st.ct.decay20 === 1 && z.st.ct.decayMax === 3 && z.st.winRail3 === 1 && z.st.winLeak3 === 1 && z.st.winLow === 1 && z.st.winDef0 === 0); }
      TM.mergeCombat(w, { ct: { powder3: 3, healTooth: 500, hack: 9 }, kk: { R_TIPAN: 2 } });
      t('v2.115.0 효과 카운터 저장: 허용 이름만 · 슬라임 반사 처치', w.st.ct.powder3 === 3 && w.st.ct.healTooth === 500 && !('hack' in w.st.ct) && w.st.kk.R_TIPAN === 2 && TM.statValue(w, 'ct.powder3') === 3 && TM.MISSIONS.r29 && Object.keys(TM.MISSIONS).length === 85);
      { const u = {}; TM.recordBoxes(u, 1, { day: '20000', kinds: [{ kind: 'gold', w: 3 }] }); TM.recordBoxes(u, 1, { day: '20001', kinds: [{ kind: 'gold', w: 3 }] }); TM.recordBoxes(u, 1, { day: '20001', kinds: [{ kind: 'gold', w: 3 }] }); TM.recordBoxes(u, 1, { day: '20003', kinds: [{ kind: 'gold', w: 3 }] });
        t('v2.118.0 r22 희귀 보상 연속 일수: 같은 날 중복 제외 · 하루 건너뛰면 초기화', u.st.rareDaysBest === 2 && u.st.rareDays === 1);
        const v = {}; TM.recordTry(v, false, 5); TM.recordTry(v, false, 5); TM.recordTry(v, false, 5); TM.recordTry(v, true, 5); TM.recordTry(v, false, 5); TM.recordTry(v, false, 5); TM.recordTry(v, false, 9); TM.recordTry(v, false, 9); TM.recordTry(v, false, 9); TM.recordTry(v, true, 5);
        t('v2.118.0 r68 3연패 후 같은 덱 승리만 인정', v.st.revenge === 1 && v.st.lossRun === 0);
        const c1 = { key: 'COIN', attrs: ['x'] }, w = {}; TM.recordWin(w, [[[c1, c1]]], 5, 20, 5);
        const f1 = { key: 'FIRE', attrs: ['fire'] }, f2 = { key: 'H', attrs: ['fire'] }, f3 = { key: 'O', attrs: ['wind'] }, x = {}, y = {};
        TM.recordWin(x, [[[f1, f2]]], 5, 20, 5); TM.recordWin(y, [[[f1, f3]]], 5, 20, 5);
        t('v2.118.0 r24 COIN만 · r69 챕터5 단일 속성', w.st.winCoinOnly === 1 && w.st.winMono5 === 1 && x.st.winMono5 === 1 && y.st.winMono5 === 0 && !x.st.winCoinOnly && TM.MISSIONS.r92 && TM.MISSIONS.r68); }
      const mk = (key, kind = 'joke') => ({ key, kind }), grid = [[[mk('ALCH'), mk('ALCH'), mk('ALCH'), mk('COIN'), mk('LEAK'), mk('TITOOTH'), mk('PASTE'), mk('RAGE'), mk('RARE')]]];
      TM.recordWin(w, grid, 1); t('v2.114.0 클리어 기록: 연금 3 · COIN+연금+누전 · 서로 다른 족보 6 · 치과 · 거점 1', w.st.winAlch3 === 1 && w.st.winTrio === 1 && w.st.winJoke6 === 1 && w.st.winDent === 1 && w.st.winEdge === 1 && w.st.winCoin4 === 0); }
    t('v2.113.0 칭호 st 정리: 음수 · 쓰레기값 보정', TM.sanitizeSt({ boxes: -5, boxGold: 'x', day: { d: 'a', n: 3 } }).boxes === 0 && TM.sanitizeSt(null).day.n === 0); }
  { const ST = await import('../src/slimetrait.js');   // v2.107.0 🎯 효과 강화 대상 지정
    const q = META.newProfile(); q.megaUp = 5; q.crystals = 1000; q.recipes = [];
    t('v2.107.0 지정: 풀에 없는 키 거부', !META.setSlimeTarget(q, 'NOPE').ok && !q.slimeTarget);
    t('v2.107.0 지정: 보유하지 않은 비밀 족보 거부', (() => { const j = ST.TRAIT_POOL.find(x => x.kind === 'joke'); return !META.setSlimeTarget(q, j.key).ok; })());
    const key = ST.TRAIT_POOL.find(x => x.kind === 'element').key;
    t('v2.107.0 지정: 원소 지정 성공', META.setSlimeTarget(q, key).ok && q.slimeTarget === key);
    const r0 = META.buyMegaUp(q, 0); t('v2.166.1 메가 Lv6 성공: 고른 슬라임 효과 +2%', r0.success && q.megaUp === 6 && r0.trait.key === key && r0.trait.beforePct === 0 && r0.trait.pct === 2 && q.slimeTr[key] === 1);
    { const L = o => META.loadProfile({ getItem: () => JSON.stringify({ ...META.newProfile(), slimeTrRetro: 1, recipes: [], ...o }) }), tot = p => Object.values(p.slimeTr).reduce((a, b) => a + b, 0), max = META.fxMaxOf(key);
      const a = L({ megaUp: 9, slimeTr: { [key]: 1 } }); t('v2.166.3 소급: 메가 Lv9 · 효과 1 → 받을 수 3 (바로 지급하지 않음)', a.megaTrOwe === 3 && tot(a) === 1);
      t('v2.166.3 소급: 지정 전에는 받지 못함 · 수 유지', !META.claimMegaTraits(a).ok && a.megaTrOwe === 3 && tot(a) === 1);
      META.setSlimeTarget(a, key); const c1 = META.claimMegaTraits(a); t('v2.166.3 소급: 지정한 슬라임에 3레벨 · 한 번만', c1.ok && c1.n === 3 && a.slimeTr[key] === 4 && a.megaTrOwe === 0 && !META.claimMegaTraits(a).ok);
      const b = META.loadProfile({ getItem: () => JSON.stringify(a) }), b2 = META.loadProfile({ getItem: () => JSON.stringify(L({ megaUp: 9 })) }); t('v2.166.3 소급: 다시 불러와도 다시 생기지 않음 · 안 받은 수는 유지', b.megaTrOwe === 0 && tot(b) === 4 && b2.megaTrOwe === 4);
      t('v2.166.3 소급: 이미 받았거나 직접 더 올렸으면 없음', [4, 9].every(n => L({ megaUp: 9, slimeTr: { [key]: n } }).megaTrOwe === 0));
      t('v2.166.3 소급: Lv5 이하 · v2.166.2에서 이미 받은 플레이어는 없음', [0, 5].every(n => L({ megaUp: n }).megaTrOwe === 0) && L({ megaUp: 20, megaTrFix: 1 }).megaTrOwe === 0);
      const d = L({ megaUp: 60, slimeTr: { [key]: max - 2 }, slimeTarget: key }), o = d.megaTrOwe, r = META.claimMegaTraits(d); t('v2.166.3 소급: 최대 레벨까지만 · 남은 수는 유지', r.n === 2 && d.slimeTr[key] === max && d.megaTrOwe === o - 2 && META.claimMegaTraits(d).why === 'max');
      const e = L({ megaUp: 9, recipes: null }); t('v2.166.3 소급: 레시피 이전 전이면 보류', !e.megaTrFix && e.megaTrOwe === 0);
      t('v2.166.3 소급: 예전 소급과 겹치지 않음', L({ megaUp: 9, slimeTrRetro: 0 }).megaTrOwe === 0); }
    { const p = Object.assign(META.newProfile(), { megaUp: 4, crystals: 1000, recipes: ['SONIC'] }), sum = () => Object.values(p.slimeTr || {}).reduce((a, b) => a + b, 0), c0 = () => p.crystals;
      t('v2.166.3 메가 Lv5까지는 지정 없이 도전 가능 · 효과 없음', META.buyMegaUp(p, 0).trait === null && p.megaUp === 5 && sum() === 0);
      const same = why => { const c = c0(), m = p.megaUp, f = p.megaFail | 0, s0 = sum(), r = META.buyMegaUp(p, 0), n = META.buyMegaUpN(p, 10, () => 0); return !r.ok && r.need === why && !n.ok && n.need === why && c0() === c && p.megaUp === m && (p.megaFail | 0) === f && sum() === s0; };
      t('v2.166.3 지정하지 않으면 도전 거절 · 💎 그대로', same('pick'));
      META.setSlimeTarget(p, key); t('v2.166.1 메가 실패는 효과 없음', !META.buyMegaUp(p, 0.999).trait && sum() === 0);
      let ok = true; for (let i = 0; i < 20; i++) { const r = META.buyMegaUp(p, 0); if (r.trait.key !== key) ok = false; } t('v2.166.3 20번 성공 모두 지정한 슬라임에 (무작위 없음)', ok && p.slimeTr[key] === 20 && sum() === 20);
      p.slimeTr = { [key]: META.fxMaxOf(key) }; t('v2.166.3 지정한 슬라임이 최대면 거절 · 💎 그대로', same('max'));
      t('v2.167.0 고유 효과가 없는 비밀 슬라임은 특성 대상으로 고를 수 없음', !META.setSlimeTarget(p, 'SONIC').ok && p.slimeTarget === key);
      p.slimeTr = Object.fromEntries(ST.TRAIT_POOL.map(x => [x.key, META.fxMaxOf(x.key)])); const d = JSON.stringify(p.slimeTr), e = META.buyMegaUp(p, 0); t('v2.166.1 모두 최대면 메가만 오름', e.success && e.trait === null && JSON.stringify(p.slimeTr) === d);
      const n = Object.assign(META.newProfile(), { megaUp: 10, crystals: 1e6, recipes: [], slimeTarget: key }), r = META.buyMegaUpN(n, 10, () => 0); t('v2.166.1 연속 도전도 성공 1번에 +1', r.success && r.trait.key === key && n.slimeTr[key] === 1); }
    const rA = META.buyFx(q, key), rB = META.buyFx(q, key), rF = META.buyMegaUp(q, 0.99);
    t('v2.165.0 효과 강화: 고른 슬라임에 +2%씩 · 💎15 → 20', rA.ok && rA.pct === 4 && rA.cost === 15 && rB.pct === 6 && rB.cost === 20 && q.slimeTr[key] === 3);
    t('v2.107.0 실패해도 지정 유지', !rF.success && q.slimeTarget === key);
    const q3 = META.newProfile(); q3.megaUp = 5; q3.crystals = 100; q3.recipes = [];
    const c3 = q3.crystals; t('v2.165.0 효과 강화: 메가 Lv6 전에는 잠김 · 💎 그대로', !META.buyFx(q3, key).ok && q3.crystals === c3);
    const q4 = META.newProfile(); q4.recipes = []; q4.slimeTarget = ST.TRAIT_POOL.find(x => x.kind === 'joke').key; ST.sanitizeSlimeTarget(q4);
    t('v2.107.0 비밀 족보 레시피가 없으면 지정 해제', q4.slimeTarget === '');
    const q5 = META.newProfile(); q5.recipes = null; q5.slimeTarget = ST.TRAIT_POOL.find(x => x.kind === 'joke').key; ST.sanitizeSlimeTarget(q5);
    t('v2.107.0 레시피 미이전(null)이면 지정 유지', q5.slimeTarget !== '');
    const g1 = ST.boostFx({ killGold: 1, dodge: 0.2, roundGold: 100 }, 10);
    t('v2.107.0 골드 효과는 절반 효율 (n=10: 골드 +10% · 회피 +20%)', Math.abs(g1.killGold - 1.1) < 1e-9 && Math.abs(g1.roundGold - 110) < 1e-9 && Math.abs(g1.dodge - 0.24) < 1e-9);
    t('v2.107.0 statsOf 강화 분포 필드', ON.statsOf({ trStr: 'H:3,He:1', trTot: 4, trTarget: 'H' }).trStr === 'H:3,He:1' && ON.statsOf({ trTot: 4 }).trTot === 4); }
  { const ST = await import('../src/slimetrait.js');
    const q = META.newProfile(); q.megaUp = 5; q.crystals = 1000; q.slimeTarget = 'FIRE';
    const r1 = META.buyMegaUp(q, 0);
    t('메가 강화 Lv6 성공: 메가 +30% · 소급 지급 대상에서 제외', r1.success && q.megaUp === 6 && q.slimeTrRetro === 1 && Math.abs(META.megaUpBonus(q) - 0.3) < 1e-9);
    t('v2.73.0 🎰 추첨 대상: 능력 있는 전체 슬라임 (원소 · 화학 · 합성 · 비밀 족보)', ST.TRAIT_POOL.length > 100 && ['element', 'compound', 'fusion', 'joke'].every(k => ST.TRAIT_POOL.some(x => x.kind === k)));
    const bs = ST.boostStatus([{ name: 'burn', every: 2, dur: 3, mul: 0.5 }], 5), bf = ST.boostFx({ dodge: 0.55, guard: 0.3, rage: { step: 0.1, max: 1 }, knock: 3 }, 10);
    t('v2.73.0 🎰 강화 계산: 피해 배율 ×1.1 (5회) · 회피 상한 60% · 발동 주기 그대로', Math.abs(bs[0].mul - 0.55) < 1e-9 && bs[0].every === 2 && bs[0].dur === 3 && bf.dodge === 0.6 && Math.abs(bf.guard - 0.36) < 1e-9 && bf.knock === 3 && Math.abs(bf.rage.max - 1.2) < 1e-9);
    { const sl = ST.boostStatus([{ name: 'slow', every: 1, dur: 2 }, { name: 'suffocate', every: 1, dur: 2 }], 1), bu = ST.boostStatus([{ name: 'burn', every: 1, dur: 3, mul: 0.7 }], 1)[0], dc = ST.boostStatus([{ name: 'decay', every: 1, dur: 3, mul: 0.6 }], 5)[0];
      t('v2.73.2 🎰 감속 · 질식: 1회부터 지속 시간 ×1.02 (정수 지속값은 그대로)', sl.every(x => Math.abs(x.durMul - 1.02) < 1e-9 && x.dur === 2));
      t('v2.73.2 🎰 화상: 피해 배율만 ×1.02 · 지속 그대로', Math.abs(bu.mul - 0.714) < 1e-9 && bu.dur === 3 && !bu.durMul);
      t('v2.73.2 🎰 붕괴: 폭발 대기시간 늘리지 않음', dc.dur === 3 && !dc.durMul && Math.abs(dc.mul - 0.66) < 1e-9);
      t('v2.73.2 🎰 도감 설명: 감속 지속 시간', ST.boostedStatusInfo(sl).map(i => i.label + i.what).join() === '감속지속 시간,질식지속 시간'); }
    const fire = ELEMENTS.find(e => e.sym === 'FIRE'), base = ENG.codexSlime('element', 'FIRE', {}, 1), up = ENG.codexSlime('element', 'FIRE', { slimeTr: { FIRE: 10 } }, 1);
    t('v2.73.0 🎰 강화된 슬라임 생성 시 반영 · 원본 데이터 불변', up.status[0].mul && Math.abs(up.status[0].mul / base.status[0].mul - 1.2) < 1e-9 && fire.st.mul === base.status[0].mul);
    { const ST2 = ST, pj = { recipes: ['SUN'] }, pool = ST2.traitPoolFor(pj), jk = pool.filter(t => t.kind === 'joke').map(t => t.key);
      t('v2.74.1 🎰 효과 강화: 레시피 없는 비밀 족보 제외 (보유한 것만)', jk.length === 1 && jk[0] === 'SUN' && pool.length === ST2.TRAIT_POOL.filter(t => t.kind !== 'joke').length + 1);
      let ok = true; const pp = { recipes: [] }; for (let i = 0; i < 300; i++) { const r = ST2.rollSlimeTrait(pp, Math.random); if (r.kind === 'joke') ok = false; } t('v2.74.1 🎰 레시피 0개면 비밀 족보는 절대 안 뽑힘 (300회)', ok);
      const pm = META.newProfile(); pm.crystals = 100; pm.megaUp = 7; pm.recipes = []; pm.slimeTarget = 'FIRE'; const rr2 = META.buyMegaUp(pm, 0);
      t('v2.74.1 🌀 성공 결과: Lv · 수치 전후', rr2.success && rr2.fromLv === 7 && rr2.toLv === 8 && rr2.to > rr2.from); }
    const q4 = META.newProfile(); q4.megaUp = 9; q4.megaTr = { atk: 0.05 }; const rr = META.retroSlimeTraits(q4, () => 0.5);
    t('v2.73.0 🎰 기존 Lv9 → 슬라임 특성 4회 소급 · 예전 특성 6종 삭제 (1회만)', rr.length === 4 && !q4.megaTr && Object.values(q4.slimeTr).reduce((a, b) => a + b, 0) === 4 && META.retroSlimeTraits(q4).length === 0);
    const ld = META.loadProfile({ getItem: () => JSON.stringify({ v: 1, slimeTr: { FIRE: 3, HACK: 9, O: -1 }, slimeTrRetro: 1 }) });
    t('v2.73.0 🎰 불러올 때 잘못된 슬라임 키 · 음수 제거', JSON.stringify(ld.slimeTr) === '{"FIRE":3}' && META.modsOf(ld).slimeTr.FIRE === 3); }
  t('칭호 이름 200종 중복 없음', new Set(META.RANDOM_TITLES.map(t2 => t2.name)).size === 200); }
  t('운영자 지급: 모르는 칭호 · 범위 밖 거부', !ON.validGrant({ titles: { hack: 1 } }).ok && !ON.validGrant({ titles: { gm: 11 } }).ok && !ON.validGrant({ titles: { gm: 0 } }).ok);

}
// v2.37.0 챕터 디버프: 1 → 10 점진 · 탑 · 레이드 제외 · 게임 중 강화 후에도 유지
{
  const { CHAPTER_DEBUFF } = await import('../src/data.js');
  const sev = d => (d.drop || 1) / ((d.slimeHp || 1) * (d.baseHp || 1) * (d.atk || 1));
  t('챕터 디버프: 10개 모두 있고 뒤로 갈수록 강하거나 같음', Object.keys(CHAPTER_DEBUFF).length === 10 && [2, 3, 4, 5, 6, 7, 8, 9, 10].every(c => sev(CHAPTER_DEBUFF[c]) >= sev(CHAPTER_DEBUFF[c - 1])) && sev(CHAPTER_DEBUFF[10]) > sev(CHAPTER_DEBUFF[1]) * 2);
  const g = createGame(3, { chapter: 10 }), tw = createGame(3, { tower: 5 }), rd = createGame(3, { chapter: 5, raid: 'king' });
  t('챕터 디버프: 챕터 10 지급 ×1.3 · 체력 ×0.75 · 거점 ×0.8 · 공격 ×0.75', Math.abs(g.mods.dropEvery / CFG.DROP_EVERY - 1.3) < 1e-9 && g.mods.hp === 0.75 && g.baseHp === Math.round(CFG.BASE_HP * 0.8) && g.mods.atk === 0.75);
  t('챕터 디버프: 탑 · 레이드에는 없음', !tw.chd && !rd.chd && tw.mods.dropEvery === CFG.DROP_EVERY && rd.mods.atk === 1);
  setMods(g, { atk: 2, hp: 1, baseHp: CFG.BASE_HP, dropEvery: CFG.DROP_EVERY });
  t('챕터 디버프: 게임 중 강화해도 유지', g.mods.atk === 1.5 && g.mods.hp === 0.75);
}
// v2.39.0 신규 비밀 족보 20종: 데이터 · 그림 · 특수 효과
{
  const NEW = ['CAFE','COIN','FISH','CHEF','ONION','SUSHI','SONIC','FOCUS','FIN','UNION','UHUH','OHOH','LILI','CLCL','SS','ONSEN','LEAK','ALCH','POWDER','PASTE'];
  t('신규 족보 20종 · 라듐 5종 · 티타늄 8종 · 규소 3종 · 마그네슘 3종 · 총 79종 (방벽 5종 포함) · 그림 파일 있음', JOKES.length === 79 && NEW.every(k => JOKES.some(j => j.key === k) && existsSync(new URL(`../assets/slime_${k}.png`, import.meta.url))));
  { const SI = ['Si', 'SiO2', 'SiC', 'Si3N4', 'Si_FIRE', 'Si_ELEC', 'Si_POISON', 'SIPU', 'SISOL', 'SILICONE'], HINT = ['SIPU', 'SISOL', 'SILICONE'];
    t('v2.76.0 규소 10종 그림 + 비밀 족보 3종 실루엣 그림', SI.every(k => existsSync(new URL(`../assets/slime_${k}.png`, import.meta.url))) && HINT.every(k => existsSync(new URL(`../assets/hint/slime_${k}.png`, import.meta.url))));
    const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
    t('v2.76.0 규소 그림 오프라인 캐시(sw.js) 등록', SI.every(k => sw.includes(`slime_${k}.png`)) && HINT.every(k => sw.includes(`hint/slime_${k}.png`)));
    t('v2.76.0 규소: 원소 · 덱 후보 · 화학 족보 3종 · 전용 합성 3종', ELEMENTS.some(e => e.sym === 'Si' && e.attr === 'earth') && ['SiO2', 'SiC', 'Si3N4'].every(k => RECIPES.some(r => r.key === k)) && FUSIONS.filter(f => f.needEl === 'Si').length === 3); }
  const key = n => JSON.stringify(Object.entries(n).sort());
  t('족보끼리 재료 중복 없음', new Set(JOKES.map(j => key(j.need))).size === JOKES.length);
  const attrOf = k => ELEMENTS.find(e => e.sym === k).attr, NEWK = new Set(NEW);
  t('모든 비밀 족보가 화학 족보 · 속성 합성(서로 다른 속성 2마리)을 가리지 않음 (먼저 있던 합성 우선 · 라듐 히든은 레시피 보유 시 우선)', JOKES.filter(j => !j.need.Ra && !j.need.Ti).every(j => !RECIPES.some(r => key(r.need) === key(j.need)) && !(Object.keys(j.need).length === 2 && Object.values(j.need).every(v => v === 1) && attrOf(Object.keys(j.need)[0]) !== attrOf(Object.keys(j.need)[1]))));
  t('모든 재료가 원소 · 순수 속성', JOKES.every(j => Object.keys(j.need).every(k => ELEMENTS.some(e => e.sym === k))));
  // 조합: 온천(불+물) · 누전(물+전기)
  const mk = () => { const s = cg(77); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.catalysts = 9; s.round = 3; s.phase = 'run'; s.spawnList = ['normal']; s.dropAcc = -1e9; return s; };
  const at = (s, x, y) => getCell(s, x, y, 0);
  let s = mk(); put(s, 'FIRE', 0, 0, 0); put(s, 'WATER', 1, 0, 0); put(s, 'S', 2, 0, 0); combine(s, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }]);
  t('불 + 물 + S = 온천 (레시피 보유)', at(s, 0, 0)?.key === 'ONSEN' && at(s, 0, 0).healAura > 0);
  s = mk(); put(s, 'WATER', 0, 0, 0); put(s, 'ELEC', 1, 0, 0); put(s, 'Li', 2, 0, 0); combine(s, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }]);
  t('물 + 전기 + Li = 누전', at(s, 0, 0)?.key === 'LEAK' && at(s, 0, 0).decay);
  // 오라 · 유니온 · 오호: bonus 배율 (fight 피해로 비교)
  const jk = (s, k, x, y) => { s.cells[0][y][x] = ENG.codexSlime('joke', k, s.mods, 3); s.cells[0][y][x].id = s.nextId++; };
  const dmgOf = (setup) => { const s = mk(); setup(s); ENG.computeCounts?.(s); const g = ENG.__makeGoblinForTest(s, 'normal'); g.maxhp = g.hp = 1e7; const [x, y] = PATH[2]; g.idx = 2; g.pit = true; s.goblins = [g];
    if (!at(s, x, y)) jk(s, 'FIN', x, y); const before = g.hp; step(s); return { d: before - g.hp, s, g }; };
  const [px, py] = PATH[2];
  const base = dmgOf(() => {}).d;
  const nbCell = () => { for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const x = px + dx, y = py + dy; if (x >= 0 && y >= 0 && x < CFG.W && y < CFG.H) return [x, y]; } };
  const [nx, ny] = nbCell();
  t('카페: 옆 슬라임 공격 +25%', dmgOf(s => jk(s, 'CAFE', nx, ny)).d > base * 1.15);
  t('오호: 옆이 비밀 족보면 공격 +40%', dmgOf(s => jk(s, 'OHOH', nx, ny)).d > base * 1.3);
  // 엔딩: 체력 20% 이하 일반 고블린 처형 · 보스 제외
  { const s = mk(); jk(s, 'FIN', px, py); const g = ENG.__makeGoblinForTest(s, 'fighter'); g.maxhp = 1000; g.hp = 210; g.idx = 2; g.pit = true; s.goblins = [g]; step(s);
    t('엔딩: 20% 이하 일반 고블린 즉시 처형', g.dead);
    const s2 = mk(); jk(s2, 'FIN', px, py); const k = ENG.__makeGoblinForTest(s2, 'king'); k.maxhp = 1000; k.hp = 150; k.idx = 2; k.pit = true; s2.goblins = [k]; step(s2);
    t('엔딩: 보스는 처형 안 함', !k.dead); }
  // 소닉: 2회 공격
  { const one = dmgOf(s => jk(s, 'FIN', px, py)).d, two = dmgOf(s => { jk(s, 'SONIC', px, py); }); t('소닉: 1초에 2번 공격', two.s.fx.filter(f => f.k === 'dmg' && f.who === 'g').length >= 2); void one; }
  // 초점: 같은 대상 연속 공격 시 피해 증가
  { const s = mk(); jk(s, 'FOCUS', px, py); const g = ENG.__makeGoblinForTest(s, 'normal'); g.maxhp = g.hp = 1e7; g.idx = 2; g.pit = true; s.goblins = [g];
    const ds = []; for (let i = 0; i < 4; i++) { const h = g.hp; step(s); ds.push(h - g.hp); } t('초점: 연속 공격마다 피해 증가', ds[3] > ds[0] * 1.3); }
  // 코인: 처치 시 추가 골드
  { const s = mk(); jk(s, 'COIN', px, py); const g = ENG.__makeGoblinForTest(s, 'normal'); g.maxhp = g.hp = 1; g.idx = 2; g.pit = true; s.goblins = [g];
    const s2 = mk(); jk(s2, 'FIN', px, py); const g2 = ENG.__makeGoblinForTest(s2, 'normal'); g2.maxhp = g2.hp = 1; g2.idx = 2; g2.pit = true; s2.goblins = [g2];
    step(s); step(s2); t('코인: 처치 시 골드 더 많이', g.dead && g2.dead && s.gold > s2.gold); }
  // 어허: 빠른 고블린 정지
  { const s = mk(); jk(s, 'UHUH', px, py); const g = ENG.__makeGoblinForTest(s, 'rider'); g.maxhp = g.hp = 1e7; g.idx = 2; g.pit = true; s.goblins = [g]; step(s);
    t('어허: 기마 고블린 기절', (g.st.stun?.t || 0) > 0); }
  // 찰칵: 6초마다 주변 기절
  { const s = mk(); jk(s, 'CLCL', px, py); jk(s, 'HEHE', PATH[3][0], PATH[3][1]); const g = ENG.__makeGoblinForTest(s, 'normal'); g.maxhp = g.hp = 1e7; g.idx = 3; g.pit = true; s.goblins = [g];
    let stunned = false; for (let i = 0; i < 6; i++) { step(s); if ((g.st.stun?.t || 0) > 0) stunned = true; } t('찰칵: 플래시로 주변 고블린 기절', stunned); }
  // 스스슥: 무시 효과 꿰뚫음
  { const ss = ENG.codexSlime('joke', 'SS', {}, 1), glut = { lv5Only: false, eatLv: 2 }; t('스스슥: 폭식의 Lv2 이하 무시를 꿰뚫음', !ENG.ignores(glut, ss) && ENG.ignores(glut, ENG.codexSlime('joke', 'FIN', {}, 1))); }
  // 셰프 · 온천 · 치약: 봉인 해제
  { const s = mk(); jk(s, 'CHEF', px, py); jk(s, 'FIN', nx, ny); at(s, nx, ny).sealed = 5; step(s); t('셰프: 옆 슬라임 봉인 해제', !(at(s, nx, ny).sealed > 0)); }
  // 연금술 실패작: 라운드를 넘기면 골드
  { const a = mk(), b = mk(); jk(a, 'ALCH', 0, 4); for (const s of [a, b]) { s.phase = 'run'; s.spawnList = []; s.goblins = []; s.gold = 0; step(s); }
    t('연금술 실패작: 라운드 종료 시 골드 추가', a.gold > b.gold); }
}
// v2.40.1 레시피별 조각: 아직 없는 레시피 중 무작위 하나의 조각 · 같은 레시피 4개 = 완성
{
  const p = META.newProfile(), U = ['a', 'b', 'c'];
  const r1 = META.recipeDrop(p, 0.04, U, 0, 0.75);
  t('레시피 조각: 6% 미만이면 무작위 레시피 조각 +1', r1.piece && r1.key === 'b' && p.rpieces.b === 1 && !META.recipeDrop(p, 0.06, U, 0, 0.5).piece && META.piecesTotal(p) === 1);
  META.recipeDrop(p, 0, U, 0, 0.75); META.recipeDrop(p, 0, U, 0, 0.1); const r = META.recipeDrop(p, 0, U, 0, 0.4);
  t('레시피 조각: 같은 레시피 4개면 그 레시피 완성 · 조각 정리', r.complete && r.key === 'b' && !('b' in p.rpieces));
  const r2 = META.recipeDrop(p, 0, U, 0, 0.99);
  t('레시피 조각: 다른 레시피 조각은 따로 쌓임', r2.key === 'c' && p.rpieces.c === 1 && !r2.complete);
  t('레시피 조각: 모두 보유하면 안 나옴', !META.recipeDrop(p, 0, [], 0).piece && META.piecesTotal(p) === 1);
  t('레시피 조각 기본 확률 6% · 4개', META.RECIPE_DROP === 0.06 && META.RECIPE_PIECES === 4);
  const rt = META.RECIPE_DROP_BY_CH;
  t('챕터별 확률: 1~10 모두 있고 어려울수록 높거나 같음', [1,2,3,4,5,6,7,8,9,10].every(c => rt[c] > 0) && [2,3,4,5,6,7,8,9,10].every(c => rt[c] >= rt[c - 1]));
  t('챕터별 확률: 1~5 평균 6%', Math.abs(([1,2,3,4,5].reduce((s, c) => s + rt[c], 0) / 5) - 0.06) < 1e-9);
  { const q = META.newProfile(); t('챕터 1은 4% 미만에서만 · 챕터 10은 26% 미만이면', !META.recipeDrop(q, 0.04, U, 1).piece && META.recipeDrop(q, 0.25, U, 10).piece); }
  // 시뮬: 39종 · 첫 레시피 완성까지 필요한 조각 수 평균 (v2.169.0 절반은 가장 많이 모은 레시피로: 약 38 → 7)
  let sum = 0; const N = 4000;
  for (let i = 0; i < N; i++) { const q = {}; const K = Array.from({ length: 39 }, (_, k) => 'k' + k); let n = 0; for (;;) { n++; if (META.recipeDrop(q, 0, K).complete) break; } sum += n; }
  t(`첫 레시피 완성 평균 조각 ${(sum / N).toFixed(1)}개 (5~9)`, sum / N > 5 && sum / N < 9);
}
// v2.42.0 💎 메가 강화
{
  const M = META, p = M.newProfile(); p.crystals = 1000;
  p.slimeTarget = 'FIRE';
  t('메가 강화: Lv0→1 100% · 💎20', M.megaUpRate(p) === 1 && M.buyMegaUp(p, 0.999).success && p.megaUp === 1 && p.crystals === 980);
  t('메가 강화: Lv1→2 80% (0.8 이상이면 실패 · 레벨 유지 · 누적 없음)', M.megaUpRate(p) === 0.8 && !M.buyMegaUp(p, 0.8).success && p.megaUp === 1 && (p.megaFail | 0) === 0);
  p.megaUp = 5;
  t('메가 강화: Lv5 이후 5%', Math.abs(M.megaUpRate(p) - 0.05) < 1e-9);
  for (let i = 0; i < 7; i++) M.buyMegaUp(p, 0.99);
  t('메가 강화: 실패마다 +1%p, 최대 10%', p.megaFail === 7 && Math.abs(M.megaUpRate(p) - 0.10) < 1e-9 && p.megaUp === 5);
  { const z = { crystals: 999, megaUp: 30, slimeTarget: 'FIRE' }; M.buyMegaUp(z, 0.99); M.buyMegaUp(z, 0.99); t('v2.119.0 메가 강화 Lv30~: 실패 보정 1%p → 0.1%p', z.megaFail === 2 && Math.abs(M.megaUpRate(z) - 0.052) < 1e-9 && M.megaPity(29) === 0.01); for (let i = 0; i < 9; i++) M.buyMegaUp(z, 0.99); t('v2.119.0 Lv30~ 최대 5.5%', Math.abs(M.megaUpRate(z) - 0.055) < 1e-9); }
  { const r = M.newProfile ? M.newProfile() : null; if (r) { r.crystals = 9999; r.research.fire = 29; const a = M.buyResearch(r, 'fire', 0.99); t('v2.120.0 속성 연구 Lv29→30은 100%', a.success && r.research.fire === 30 && M.researchRate(r, 'fire') === 0.2);
    const b = M.buyResearch(r, 'fire', 0.5); t('v2.120.0 Lv30~ 실패: 레벨 유지 · 💎 소모 · 보정 +1%p', !b.success && r.research.fire === 30 && r.resFail.fire === 1 && Math.abs(M.researchRate(r, 'fire') - 0.21) < 1e-9 && r.crystals === 9999 - 30 - 31);
    for (let i = 0; i < 6; i++) M.buyResearch(r, 'fire', 0.99); t('v2.120.0 보정 최대 5회(25%)', Math.abs(M.researchRate(r, 'fire') - 0.25) < 1e-9);
    t('v2.120.0 성공하면 보정 초기화', M.buyResearch(r, 'fire', 0.1).success && r.research.fire === 31 && r.resFail.fire === 0); } }
  { const q = M.newProfile(); const before = M.allowedSpeeds(q).includes(100); M.setAdminMode(true); const on = M.allowedSpeeds(q); M.setAdminMode(false);
    t('v2.121.0 운영자 모드: 배속 ×100까지 허용 · 해제하면 원래대로', !before && on.includes(100) && on.includes(50) && !M.allowedSpeeds(q).includes(5) && M.clampSpeed(q, 100) === 3); }
  t('v2.121.2 운영자 잔고 바닥: 조 단위 비용을 감당', M.ADMIN_GOLD >= 1e21 && M.ADMIN_CRYSTALS >= 1e8);
  t('메가 강화: 성공하면 실패 누적 초기화', M.buyMegaUp(p, 0.05).success && p.megaUp === 6 && p.megaFail === 0);
  t('메가 강화: 레벨당 메가 +5% (칭호 1%와 합산)', (() => { const q = M.newProfile(); q.megaUp = 4; q.emerald = 2; return Math.abs(M.modsOf(q).megaMul - 1.22) < 1e-9; })());
  t('메가 강화: 다이아 부족이면 실패 · 차감 없음', (() => { const q = M.newProfile(); q.crystals = 19; const r = M.buyMegaUp(q, 0); return !r.ok && q.crystals === 19 && !q.megaUp; })());
  t('메가 강화: 환생해도 유지', (() => { const q = M.newProfile(); q.megaUp = 3; q.towerBest = 60; M.prestige(q); return q.megaUp === 3; })());
}
// v2.42.1 조합 메가 제한 해제 · 균등 지급
{
  const s = createGame(21, { chapter: 1 }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.round = 6; s.catalysts = 99;
  const mk = (x, y, sym) => { for (let l = 0; l < 5; l++) { s.queue.unshift({ id: Math.random(), sym }); placeFromQueue(s, 0, x, y, 0); } };
  const build = (a, b, rows) => { const out = []; for (const y of rows) for (const x0 of [0, 2]) { mk(x0, y, a); mk(x0 + 1, y, b); combine(s, [{ x: x0, y, z: 0 }, { x: x0 + 1, y, z: 0 }]); out.push({ x: x0, y, z: 0 }); } return out; };
  const A = build('ELEC', 'O', [0, 1]), B = build('FIRE', 'C', [2, 3]);
  const r1 = makeMega(s, A.slice(0, 3)), r2 = makeMega(s, B.slice(0, 3));
  t('조합 메가 제한 해제: 서로 다른 조합 메가 2마리', r1.ok && r2.ok && s.megas.filter(m => m.combo).length === 2);
  const g = createGame(5, { chapter: 1, deck: ['FIRE', 'ELEC', 'O', 'H', 'C', 'N', 'Fe', 'U'] }); const seen = new Set();
  for (let i = 0; i < 400; i++) seen.add(ENG.__dropForTest(g).sym);
  t('균등 지급: 챕터 1 · 1라운드에도 덱의 U(예전 7R 해금)가 나옴', g.round === 1 && seen.has('U') && seen.size === 8);
}
// v2.42.2 추천 조합: 비밀 족보 먼저 · 메가 포함 · 강한 순
{
  const s = createGame(31, { chapter: 5, raid: 'king' }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.round = 3;
  const put = (k, sym, lv) => { const [x, y] = PATH[k]; s.queue.unshift({ id: Math.random(), sym }); placeFromQueue(s, 0, x, y, 0); getCell(s, x, y, 0).lv = lv; };
  const j = JOKES.find(v => Object.keys(v.need).every(k => ELEMENTS.some(e => e.sym === k && !e.noDrop)));
  let k = 0; for (const [sym, n] of Object.entries(j.need)) for (let q = 0; q < n; q++) put(k++, sym, 2);
  put(k++, 'Fe', 5); put(k++, 'Fe', 5); put(k++, 'Fe', 5);
  s.knownJokes = [j.key];
  const cr = ENG.craftable(s);
  t('추천: 보유 레시피 비밀 족보가 맨 앞', cr[0]?.type === 'joke' && cr[0].recipe.key === j.key);
  t('추천: Lv5 같은 슬라임 3개면 메가 추천', cr.some(v => v.type === 'mega' && v.recipe.key === 'FeM' && v.list.length === 3));
  const rest = cr.filter(v => v.type !== 'joke');
  t('추천: 비밀 족보 다음은 강한 순', rest.every((v, i) => !i || rest[i - 1].power >= v.power));
  s.knownJokes = [];
  t('추천: 레시피 없는 비밀 족보는 추천 안 함', !ENG.craftable(s).some(v => v.type === 'joke'));
  const m = ENG.craftable(s).find(v => v.type === 'mega'), r = makeMega(s, m.list);
  t('추천 메가 실행 → 메가 생성', r.ok && s.megas.length === 1);
}
// v2.171.0 조합 슬라임 2마리 메가 (챕터 v2.171.0 · 탑 v2.172.0 · 레이드와 입문은 3마리)
{
  const mk = opts => { const s = createGame(77, opts); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.round = 3; s.catalysts = 9; return s; };
  const put = (s, k, key, lv = 5) => { const [x, y] = PATH[k], j = JOKES.some(v => v.key === key); const sl = j ? ENG.__putJokeForTest(s, key, x, y, lv) : null; if (!j) { s.queue.unshift({ id: Math.random(), sym: key }); placeFromQueue(s, 0, x, y, 0); getCell(s, x, y, 0).lv = lv; } return { x, y, z: 0, sl }; };
  const pos = ps => ps.map(({ x, y, z }) => ({ x, y, z })), megas = s => ENG.craftable(s).filter(v => v.type === 'mega');
  const c = mk({ chapter: 2 }), cp = [put(c, 0, 'SUSHI'), put(c, 1, 'SUSHI')];
  t('2마리 메가: 챕터는 조합 슬라임 2마리로 추천 · 맨 앞', ENG.craftable(c)[0]?.type === 'mega' && megas(c)[0].list.length === 2);
  t('2마리 메가: 챕터 생성', makeMega(c, pos(cp)).ok && c.megas.length === 1 && c.megas[0].combo && ENG.slimeCount(c) === 0);
  const c3 = mk({ chapter: 2 }), p3 = [0, 1, 2].map(k => put(c3, k, 'SUSHI'));
  t('2마리 메가: 3마리를 골라도 2마리만 쓰고 1마리는 남음', makeMega(c3, pos(p3)).ok && ENG.slimeCount(c3) === 1);
  const e = mk({ chapter: 2 }), ep = [put(e, 0, 'Fe'), put(e, 1, 'Fe')];
  t('2마리 메가: 원소는 챕터에서도 3마리', !megas(e).length && !makeMega(e, pos(ep)).ok);
  const l = mk({ chapter: 2 }), lp = [put(l, 0, 'SUSHI', 4), put(l, 1, 'SUSHI', 5)];
  t('2마리 메가: Lv5가 아니면 안 됨', !megas(l).length && !makeMega(l, pos(lp)).ok);
  const d = mk({ chapter: 2 }), dp = [put(d, 0, 'SUSHI'), put(d, 1, 'SOS')];
  t('2마리 메가: 서로 다른 조합 슬라임은 안 됨', !makeMega(d, pos(dp)).ok);
  t('2마리 메가: 빈 선택은 오류만 돌려줌', makeMega(mk({ chapter: 2 }), []).ok === false);
  const w = mk({ tower: 1 }), wp = [put(w, 0, 'SUSHI'), put(w, 1, 'SUSHI')];
  t('2마리 메가: 탑도 조합 슬라임 2마리로 추천 · 맨 앞', ENG.craftable(w)[0]?.type === 'mega' && megas(w)[0].list.length === 2);
  t('2마리 메가: 탑 생성 · 챕터와 같은 능력', makeMega(w, pos(wp)).ok && w.megas.length === 1 && Math.abs(w.megas[0].atk / c.megas[0].atk - 1) < 0.01 && Math.abs(w.megas[0].maxhp / c.megas[0].maxhp - 1) < 0.01);
  const we = mk({ tower: 1 }), wep = [put(we, 0, 'Fe'), put(we, 1, 'Fe')];
  t('2마리 메가: 원소는 탑에서도 3마리', !megas(we).length && !makeMega(we, pos(wep)).ok);
  const wa = mk({ tower: 1 }); put(wa, 0, 'SUSHI'); put(wa, 1, 'SUSHI'); wa.megaFirst = true; autoPlay(wa);
  t('2마리 메가: 탑 자동도 2마리로 만듦', wa.megas.some(m => m.key === 'SUSHIM'));
  for (const raid of ['king', 'shield']) {
    const s = mk({ chapter: 5, raid }), at = PATH.slice(0, 3).map((_, k) => put(s, k, 'SUSHI')), two = pos(at.slice(0, 2));
    t(`2마리 메가: 레이드(${raid})는 그대로 3마리`, !makeMega(s, two).ok && megas(s).every(v => v.list.length === 3) && makeMega(s, pos(at)).ok && s.megas.length === 1);
    if (raid === 'king') t('2마리 메가: 챕터 조합 메가는 레이드보다 공격 2배 · 체력 3배', Math.abs(c.megas[0].atk / s.megas[0].atk - 2) < 0.01 && Math.abs(c.megas[0].maxhp / s.megas[0].maxhp - 3) < 0.05);
  }
  const a = mk({ chapter: 2 }); put(a, 0, 'SUSHI'); put(a, 1, 'SUSHI'); a.megaFirst = true; autoPlay(a);
  t('2마리 메가: 자동(메가 우선)도 2마리로 만듦', a.megas.some(m => m.key === 'SUSHIM'));
}
// v2.42.3 겹치기 전용 자동: 조합 · 메가는 하지 않음
{
  const s = createGame(41, { chapter: 2 }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.round = 3; s.catalysts = 9; s.knownJokes = [];
  const put = (k, sym, lv) => { const [x, y] = PATH[k]; s.queue.unshift({ id: Math.random(), sym }); placeFromQueue(s, 0, x, y, 0); getCell(s, x, y, 0).lv = lv; };
  put(0, 'H', 2); put(1, 'H', 2); put(2, 'O', 2); put(3, 'Fe', 5); put(4, 'Fe', 5); put(5, 'Fe', 5); put(6, 'C', 1); put(7, 'C', 1);
  s.autoMergeOnly = true; s.queue = [];
  for (let i = 0; i < 6; i++) autoPlay(s, 4);
  const kinds = PATH.map(([x, y]) => getCell(s, x, y, 0)).filter(Boolean);
  t('겹치기 전용: 조합 · 메가 안 함 (촉매 그대로 · 메가 0)', s.catalysts === 9 && s.megas.length === 0 && kinds.every(c => c.kind === 'element'));
  t('겹치기 전용: 같은 슬라임은 겹침 (C Lv1+Lv1 → Lv2)', kinds.some(c => c.key === 'C' && c.lv === 2));
  s.autoMergeOnly = false; for (let i = 0; i < 6; i++) autoPlay(s, 4);
  t('자동(전부): 조합 · 메가를 함', s.catalysts < 9 || s.megas.length > 0);
}
// v2.43.0 🫧 겹치기 이용권
{
  const M = META, p = M.newProfile(), now = 1e12;
  M.setMergePassConfig(null);
  t('이용권 기본값 💎9000 · 60분', M.mergePassConfig().price === 9000 && M.mergePassConfig().minutes === 60);
  p.crystals = 8999; t('이용권: 💎 부족이면 실패 · 차감 없음', !M.buyMergePass(p, now).ok && p.crystals === 8999 && !M.mergePassLeft(p, now));
  p.crystals = 20000; t('이용권: 구매 시 60분', M.buyMergePass(p, now).ok && p.crystals === 11000 && M.mergePassLeft(p, now) === 3600000);
  t('이용권: 남은 시간에 이어서 연장', M.buyMergePass(p, now + 600000).ok && M.mergePassLeft(p, now) === 7200000);
  t('이용권: 운영자 설정 적용 (💎100 · 30분)', M.setMergePassConfig({ price: 100, minutes: 30 }).price === 100 && (() => { const q = M.newProfile(); q.crystals = 100; M.buyMergePass(q, now); return q.crystals === 0 && M.mergePassLeft(q, now) === 1800000; })());
  t('이용권: 잘못된 설정은 기본값', M.setMergePassConfig({ price: -1, minutes: 0 }).price === 9000);
  M.setMergePassConfig(null);
}
// v2.45.0 플레이어 삭제 (운영자)
{
  const ON = await import('../src/online.js');
  const m = ON.deletePathsOf('UID1', 'Kim잔', [5, 6], ['20400']);
  t('삭제 경로: 계정 · 저장 · 닉네임(소문자) · 랭킹', m['users/UID1'] === null && m['saves/UID1'] === null && m['nicknames/kim잔'] === null && m['ranking/UID1'] === null);
  t('삭제 경로: 레이드 3보스 · 시즌 기록 · 접속 기록', ['king', 'giant', 'glutton'].every(b => m[`raid/${b}/UID1`] === null && m[`season/5/${b}/UID1`] === null && m[`season/6/${b}/UID1`] === null) && m['activity/20400/UID1'] === null);
  t('삭제 경로: 삭제 표시(deleted) 남김', m['deleted/UID1'].nick === 'Kim잔' && m['deleted/UID1'].at['.sv'] === 'timestamp');
  const rules = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')).rules;
  t('규칙: 운영자 삭제 허용 (users · saves · nicknames · activity · deleted)', [rules.users.$uid['.write'], rules.saves.$uid['.write'], rules.nicknames.$nick['.write'], rules.activity.$day.$uid['.write'], rules.deleted.$uid['.write']].every(w => w.includes("admins")));
  t('규칙: 운영자 계정 · 본인은 삭제 대상 아님', rules.users.$uid['.write'].includes('$uid !== auth.uid') && rules.users.$uid['.write'].includes("root.child('admins').child($uid)"));
}
// v2.52.0 플레이어 본인 계정 삭제
{
  const ON = await import('../src/online.js');
  const m = ON.selfDeletePaths('UID1', 'Kim잔', [5], [20400]);
  t('본인 삭제: 계정 · 저장 · 닉네임 · 랭킹 · 레이드 · 시즌 · 접속', m['users/UID1'] === null && m['saves/UID1'] === null && m['nicknames/kim잔'] === null && m['ranking/UID1'] === null && m['raid/king/UID1'] === null && m['season/5/glutton/UID1'] === null && m['activity/20400/UID1'] === null);
  t('본인 삭제: 삭제 표시(deleted)는 쓰지 않음 (운영자 전용 경로)', !('deleted/UID1' in m));
  t('본인 삭제: 쿠폰 사용 기록(redeemed)은 남김', !Object.keys(m).some(k => k.startsWith('redeemed')));
  const DAY = 86400000, now = 1000 * DAY, dayOf = x => Math.floor(x / DAY), sidOf = x => Math.floor(x / (7 * DAY));
  const r = ON.selfDeleteRanges(now - 10 * DAY, now, dayOf, sidOf);
  t('본인 삭제 범위: 가입 전날 ~ 오늘 접속 기록', r.days[0] === 989 && r.days.at(-1) === 1000 && r.days.length === 12);
  t('본인 삭제 범위: 가입 주 ~ 이번 주 시즌', r.sids[0] === sidOf(now - 11 * DAY) && r.sids.at(-1) === sidOf(now));
  const r2 = ON.selfDeleteRanges(undefined, now, dayOf, sidOf);
  t('본인 삭제 범위: 가입 정보 없음 → 최근 2년', r2.days.length === ON.SELF_DELETE_MAX_DAYS + 1 && r2.sids[0] >= 0);
  const rules = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')).rules;
  t('규칙: 본인 삭제 허용 (users · saves · nicknames · ranking · raid · season · activity)', [rules.users.$uid['.write'], rules.saves.$uid['.write'], rules.nicknames.$nick['.write'], rules.ranking.$uid['.write'], rules.raid.$boss.$uid['.write'], rules.season.$sid.$boss.$uid['.write'], rules.activity.$day.$uid['.write']].every(w => w.includes('auth.uid === $uid') || w.includes('data.val() === auth.uid')));
  t('규칙: 쿠폰 사용 기록은 본인도 지울 수 없음 (재사용 방지)', rules.redeemed.$uid.$code['.write'].includes('newData.exists()'));
  let calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, o = {}) => {
    calls.push([String(url), o.method || 'GET', o.body]);
    const body = url.includes('signInWithPassword') ? { localId: 'UID1', idToken: 'T', refreshToken: 'R', expiresIn: '3600' } : url.includes('/admins/') ? null : url.includes('/users/') ? { nick: 'Kim잔', joined: Date.now() - 3 * DAY } : {};
    return { ok: true, status: 200, json: async () => body };
  };
  const d = await ON.deleteMyAccount({ uid: 'UID1', nick: 'kim잔' }, 'pw1234', dayOf, sidOf);
  const patch = calls.find(c => c[1] === 'PATCH' && c[2].includes('nicknames/')), del = calls.findIndex(c => c[0].includes('accounts:delete'));
  t('본인 삭제: 비밀번호 확인 → 기록 삭제 → 로그인 계정 삭제 순서', d.ok && calls[0][0].includes('signInWithPassword') && del > calls.indexOf(patch) && JSON.parse(patch[2])['nicknames/kim잔'] === null);
  calls = [];
  globalThis.fetch = async (url, o = {}) => { calls.push([String(url), o.method || 'GET']); return { ok: !url.includes('signInWithPassword'), status: 400, json: async () => ({ error: { message: 'INVALID_LOGIN_CREDENTIALS' } }) }; };
  const bad = await ON.deleteMyAccount({ uid: 'UID1', nick: 'kim잔' }, 'wrong', dayOf, sidOf);
  t('본인 삭제: 비밀번호 틀리면 아무것도 지우지 않음', !bad.ok && calls.length === 1);
  calls = [];
  globalThis.fetch = async (url, o = {}) => { calls.push([String(url), o.method || 'GET']); const b = url.includes('signInWithPassword') ? { localId: 'UID1', idToken: 'T' } : url.includes('/admins/') ? true : null; return { ok: true, status: 200, json: async () => b }; };
  const adm = await ON.deleteMyAccount({ uid: 'UID1', nick: 'kim잔' }, 'pw', dayOf, sidOf);
  t('본인 삭제: 운영자 계정은 거부', !adm.ok && !calls.some(c => c[1] === 'PATCH'));
  globalThis.fetch = realFetch;
}
// v2.56.0 쿠폰 보상 📦 상자
{
  const ON = await import('../src/online.js');
  t('쿠폰 상자: 보상에 포함', ON.rewardOf({ gold: 10, boxes: 3 }).boxes === 3);
  t('쿠폰 상자: 없으면 0 · 음수/소수 보정', ON.rewardOf({ gold: 1 }).boxes === 0 && ON.rewardOf({ boxes: -2 }).boxes === 0 && ON.rewardOf({ boxes: 2.7 }).boxes === 2);
  t('쿠폰 상자: 50개 제한 해제 (상한 9,999)', ON.rewardOf({ boxes: 999 }).boxes === 999 && ON.rewardOf({ boxes: 1e6 }).boxes === ON.COUPON_BOX_MAX && ON.COUPON_BOX_MAX === 9999);
  t('쿠폰 상자: 안내 문구', ON.rewardText({ gold: 0, crystals: 0, stones: 0, boxes: 2 }) === '📦 박스 2' && ON.rewardText(ON.rewardOf({ gold: 5, boxes: 1 })) === '💰 골드 5 · 📦 박스 1');
  const rules = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')).rules;
  t('쿠폰 상자: 규칙 변경 없이 저장 가능 (codes에 추가 필드 허용)', !JSON.stringify(rules.codes).includes('$other'));
}
// v2.57.0 운영자 지원 📦 박스
{
  const ON = await import('../src/online.js');
  const v = ON.validGrant({ boxes: 3 });
  t('지원 박스: 박스만 보내도 됨', v.ok && v.grant.boxes === 3);
  t('지원 박스: 50개 제한 해제 · 범위 밖 거부 (10,000개 · 음수)', ON.validGrant({ boxes: 51 }).ok && !ON.validGrant({ boxes: 10000 }).ok && !ON.validGrant({ boxes: -1 }).ok);
  { const M = META, p = M.newProfile(), gv = ON.validGrant({ grow: 7 }); t('v2.176.0 육성 조각 지원: 단독 지급 가능 · 1,000개까지', gv.ok && gv.grant.grow === 7 && ON.validGrant({ grow: 1000 }).ok && !ON.validGrant({ grow: 1001 }).ok && !ON.validGrant({ grow: -1 }).ok && ON.validGrant({ gold: 1 }).grant.grow === 0);
    M.addMail(p, { grow: 7, at: 1700000000000 }); t('v2.176.0 육성 조각 지원: 우편에 보관 · 저장 후 유지', p.mail[0].grow === 7 && M.loadProfile({ getItem: () => JSON.stringify(p) }).mail[0].grow === 7 && M.sanitizeMail([{ id: 'a', at: 1, grow: 1e9 }])[0].grow === 1000); }
  { const M = META, p = M.newProfile(); t('v2.178.0 레시피 조각 지원: 단독 지급 · 400개까지', ON.validGrant({ rpiece: 4 }).grant.rpiece === 4 && ON.validGrant({ rpiece: 400 }).ok && !ON.validGrant({ rpiece: 401 }).ok && !ON.validGrant({ rpiece: -1 }).ok);
    M.addMail(p, { rpiece: 9, at: 1700000000000 }); t('v2.178.0 레시피 조각 지원: 우편에 보관 · 저장 후 유지', M.loadProfile({ getItem: () => JSON.stringify(p) }).mail[0].rpiece === 9);
    const g = { recipes: ['SUSHI', 'LION'], grade: { SUSHI: 3, LION: 21, SONIC: 9 }, growPc: 17 }, s = M.gradeString(g), st = ON.statsOf({ ...g, gradeStr: s });
    t('v2.178.0 육성 현황: 높은 순 · 보유한 레시피만 · 통계에 포함', s === 'LION:21,SUSHI:3' && st.growPc === 17 && M.parseGrades(st.gradeStr).map(x => x.key + x.n).join() === 'LION21,SUSHI3' && !M.parseGrades('X:3,SUSHI:0,').length);
    const D = await import('../src/data.js'), full = Object.fromEntries(D.JOKES.map(j => [j.key, 24])), fs = M.gradeString({ recipes: D.JOKES.map(j => j.key), grade: full }); t('v2.178.0 육성 현황: 79종을 모두 올려도 잘리지 않음', M.parseGrades(ON.statsOf({ gradeStr: fs }).gradeStr).length === D.JOKES.length); }
  t('지원 박스: 없으면 0', ON.validGrant({ gold: 10 }).grant.boxes === 0);
  let sent = null; const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, o = {}) => { if (o.method === 'PUT') sent = JSON.parse(o.body); const b = !o.method || o.method === 'GET' ? { gold: 5, crystals: 0, stones: 0, boxes: 49, grow: 4, rpiece: 2, raid: false, at: 1 } : {}; return { ok: true, status: 200, json: async () => b }; };
  const r = await ON.sendGrant({ uid: 'A', idToken: 'T', exp: Date.now() + 1e6 }, 'U2', { boxes: 3 });
  t('지원 박스: 받기 전 재지급은 합산 (49 + 3 = 52)', r.ok && sent.boxes === 52 && sent.gold === 5);
  t('v2.176.0 육성 조각 지원: 다른 지급을 보내도 받기 전 조각 유지', sent.grow === 4);
  await ON.sendGrant({ uid: 'A', idToken: 'T', exp: Date.now() + 1e6 }, 'U2', { grow: 6, rpiece: 3 }); t('v2.176.0 육성 조각 지원: 받기 전 재지급은 합산 (4 + 6 = 10)', sent.grow === 10 && sent.rpiece === 5 && sent.boxes === 49);
  sent = null;
  globalThis.fetch = async (url, o = {}) => { if (o.method === 'PUT') sent = JSON.parse(o.body); return { ok: true, status: 200, json: async () => null }; };
  await ON.sendGrant({ uid: 'A', idToken: 'T', exp: Date.now() + 1e6 }, 'U2', { gold: 100 });
  t('지원 박스: 0개면 boxes 항목을 쓰지 않음', sent && !('boxes' in sent) && !('grow' in sent) && !('rpiece' in sent) && sent.gold === 100);
  globalThis.fetch = realFetch;
}
// v2.60.0 CSP (콘텐츠 보안 정책, 메타 태그)
{
  const rd = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const pages = ['index.html', 'admin.html', 'privacy.html'];
  const csp = h => (h.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  t('CSP: 세 페이지 모두 메타 태그 있음 · 동일 정책', pages.every(f => csp(rd(f))) && new Set(pages.map(f => csp(rd(f)))).size === 1);
  const c = csp(rd('index.html'));
  t("CSP: script-src는 'self'만 (unsafe-inline · unsafe-eval 없음)", /script-src 'self';/.test(c) && !/script-src[^;]*unsafe/.test(c));
  t("CSP: object-src none · base-uri self · form-action self", c.includes("object-src 'none'") && c.includes("base-uri 'self'") && c.includes("form-action 'self'"));
  t('CSP: 연결 허용은 Firebase 3개 호스트뿐 (와일드카드 없음)', (c.match(/connect-src ([^;]+)/)?.[1] || '').split(' ').filter(x => x.startsWith('http')).sort().join() === ['https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com', 'https://slime-goblin-default-rtdb.asia-southeast1.firebasedatabase.app'].sort().join() && !c.includes('*'));
  t('CSP: HTML에 인라인 <script> 본문 없음', pages.every(f => ![...rd(f).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].some(m => !/\bsrc=/.test(m[1]) || m[2].trim())));
  const srcFiles = readdirSync(new URL('../src/', import.meta.url)).filter(f => f.endsWith('.js'));
  const bad = [...pages.map(f => [f, rd(f)]), ...srcFiles.map(f => [`src/${f}`, rd(`src/${f}`)])].filter(([, x]) => /\son(error|click|load|input|change|submit|mouse\w+|key\w+)\s*=\s*["']/.test(x)).map(([f]) => f);
  t('CSP: 인라인 이벤트 속성(onerror= 등) 없음', bad.length === 0, bad.join(','));
  t('CSP: eval · new Function 사용 없음', srcFiles.every(f => !/\beval\(|new Function\(/.test(rd(`src/${f}`))));
  t('CSP: admin.html은 외부 파일 스크립트 사용', /<script type="module" src="src\/admin\.js"><\/script>/.test(rd('admin.html')) && existsSync(new URL('../src/admin.js', import.meta.url)));
}
// v2.45.1 히든 슬라임 대체 그림
{
  const miss = JOKES.filter(j => !existsSync(new URL(`../assets/hint/slime_${j.key}.png`, import.meta.url))).map(j => j.key);
  t('대체 그림: 히든 슬라임 39종 모두 있음', miss.length === 0, miss.join(','));
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  t('대체 그림: 오프라인 캐시 목록에 포함', JOKES.every(j => sw.includes(`./assets/hint/slime_${j.key}.png`)));
}
// v2.46.0 조합 버튼 하나로 메가: Lv5 Fe ×3은 FEFEFE 레시피가 있으면 두 가지 가능
{
  const s = createGame(51, { chapter: 2 }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.round = 3; s.catalysts = 5;
  const put = k => { const [x, y] = PATH[k]; s.queue.unshift({ id: Math.random(), sym: 'Fe' }); placeFromQueue(s, 0, x, y, 0); getCell(s, x, y, 0).lv = 5; return { x, y, z: 0 }; };
  const list = [put(0), put(1), put(2)];
  s.knownJokes = [];
  t('Fe ×3 (레시피 없음): 조합 불가 → 메가만', recipeHint(s, list).state === 'bad' && ENG.makeMega(createGame(1, {}), []).ok === false);
  s.knownJokes = ['FEFEFE'];
  t('Fe ×3 (FEFEFE 레시피 보유): 조합도 가능', recipeHint(s, list).state === 'joke' && recipeHint(s, list).joke.key === 'FEFEFE');
  const r = makeMega(s, list);
  t('같은 선택으로 메가도 만들어짐', r.ok && s.megas.length === 1);
}
// v2.48.0 고블린 속성 조정: 방사 약점은 주술사만, 3보스는 방사 내성(초대형은 방사 지속 피해 감소)
{
  const weakRad = Object.entries(GOBLINS).filter(([, g]) => (g.weak || []).includes('rad')).map(([k]) => k);
  t('방사 약점은 주술사만', weakRad.length === 1 && weakRad[0] === 'shaman');
  t('왕 · 폭식은 방사 내성, 초대형은 방사 지속 피해 50% 감소', GOBLINS.king.resist.includes('rad') && GOBLINS.glutton.resist.includes('rad') && GOBLINS.giant.stRes?.radiate === 0.5);
  t('레이드 체력 배율: 왕 0.35(전투력 지수 0.8) · 오우거 5 · 폭식 0.13', CFG.RAID_HP_MUL.king === 0.35 && CFG.RAID_SCALE_HP.king === 0.8 && CFG.RAID_HP_MUL.giant === 5 && CFG.RAID_HP_MUL.glutton === 0.13);
  const txt = JSON.stringify(Object.values(GOBLINS).map(g => g.desc || ''));
  t('고블린 설명에 히든 슬라임 이름이 없음 (도감에서 유추 불가)', !JOKES.some(j => txt.includes(j.key) || txt.includes(j.name)));
}
// v2.49.0 메가 강화 연출 · 레이드 시작 전 상점
{
  const miss = Array.from({ length: 105 }, (_, i) => i).filter(i => !existsSync(new URL(`../assets/megafx/m${String(i).padStart(3, '0')}.png`, import.meta.url)));
  t('메가 강화 연출 그림 105장 있음', miss.length === 0, miss.join(','));
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  t('연출 모듈 · 그림이 오프라인 캐시 목록에 포함', sw.includes('./src/megafx.js') && Array.from({ length: 105 }, (_, i) => `./assets/megafx/m${String(i).padStart(3, '0')}.png`).every(p => sw.includes(p)));
  { const mm = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');   // v2.112.2 입문 메가 클리어 그림 = 원본 슬라임 (FeM.png 없음)
    t('v2.112.2 입문 메가 클리어 그림: 메가 키(FeM)가 아닌 원본 그림 사용', /mg\.artKey \|\| mg\.els\?\.\[0\]/.test(mm) && !/slime_\$\{escHtml\(mg\.key/.test(mm)); }
  { const mm = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');   // v2.111.0 입문 3단계 보상 = HeHe 고정 (이미 있으면 무작위)
    t('v2.111.0 입문 보상: HeHe 우선 지급 · 없으면 무작위 대체', /grantRecipe\('HEHE'\)/.test(mm) && /left\.find\(x => x\.key === prefer\) \|\| left\[/.test(mm) && JOKES.some(j => j.key === 'HEHE' && j.need.He === 2)); }
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  t('레이드: 시작 전 상점 → 닫으면 준비 5초', main.includes('ui.raidPre = true; showShop(') && main.includes('ui.g.prepLeft = Math.min(ui.g.prepLeft, 5)'));
  t('운영자: 챕터 10까지 · 레이드 횟수 무제한 · 탑 500층', main.includes('isAdminNow() ? CHAPTERS.length') && main.includes('isAdminNow() ? 999') && main.includes('ADMIN_TOWER_MAX = 500'));
}
// v2.50.0 주간 레이드 보스
{
  const S = await import('../src/season.js');
  t('주간 보스: 이번 주(시즌 2969) = 오우거', S.raidBossOfSeason(2969) === 'giant' && S.raidBossOfSeason(2900) === 'giant');
  const seq = Array.from({ length: 300 }, (_, i) => S.raidBossOfSeason(2970 + i));
  t('주간 보스: 같은 시즌은 항상 같은 보스 (결정적)', S.raidBossOfSeason(2975) === S.raidBossOfSeason(2975) && seq[5] === S.raidBossOfSeason(2975));
  t('주간 보스: 전주와 같은 보스가 연속으로 나오지 않음', seq.every((b, i) => b !== (i ? seq[i - 1] : 'giant')));
  const cnt = {}; seq.forEach(b => { cnt[b] = (cnt[b] || 0) + 1; });
  t('주간 보스: 3보스가 모두 나오고 한쪽으로 쏠리지 않음', ['king', 'giant', 'glutton'].every(b => cnt[b] > 70), JSON.stringify(cnt));
}
// v2.62.0 무한의 탑 박스 (층마다 3% · 하루 최대 3개)
{
  const M = await import('../src/meta.js');
  const p = {}; let got = 0;
  for (let k = 0; k < 10; k++) if (M.towerBoxRoll(p, 100, 0.01)) got++;
  t('탑 박스: 당첨이어도 하루 최대 3개 · 퀘스트 박스에 더함', got === 3 && p.quest.boxes === 3 && p.tbox.n === 3);
  t('탑 박스: 다음 날 다시 3개 · 꽝(3% 이상)은 지급 없음', M.towerBoxRoll(p, 101, 0.01) && !M.towerBoxRoll(p, 101, 0.5) && p.quest.boxes === 4 && p.tbox.n === 1);
}
// v2.61.0 보상 조회 (운영자 페이지)
{
  const R = await import('../src/rewards.js'), S = await import('../src/season.js');
  const c1 = R.chapterRewards(1), c5 = R.chapterRewards(5);
  t('보상 조회: 챕터 라운드 💰 증가 · 보스 직접 지휘 1.5배 · 💎 = 챕터 번호', c1.rounds.every((r, i) => !i || r.gold > c1.rounds[i - 1].gold) && c5.totalManual > c5.total && c5.crystals === 5 && c5.crystalsManual === 8 && R.chapterRewards(11) === null);
  const tw = R.towerRewards(1, 20);
  t('보상 조회: 탑 5층마다 💎1 · 10층마다 조각 1 · 20층 쉼터 · 🔮 기록', tw.filter(r => r.crystals).length === 4 && tw.filter(r => r.frag).length === 2 && tw[19].rest && tw[9].stones === 2 && tw[8].stones === 0);
  const rr = R.raidRewards(0);
  t('보상 조회: 레이드 단계 💰 = 기본 ×1/2/3/4 · 시즌 출석 3단계', rr.tiers[0].gold === rr.base && rr.tiers[3].gold === rr.base * 4 && rr.tiers[4].gold > rr.tiers[3].gold && rr.season.length === 3 && rr.season[2].boxes === 1);
  const N = await import('../src/notes.js');
  t('업데이트 노트: v2.61.0 운영자 항목은 플레이어에게 안 보임', !N.NOTES.some(n => n.admin || /운영자 페이지/.test(n.title)) && /^v2\.(6[1-9]|[7-9]\d|\d{3})/.test(N.LATEST_NOTE));
}
// v2.60.1 운영자 관련 업데이트 노트는 플레이어에게 숨김
{
  const N = await import('../src/notes.js');
  t('업데이트 노트: admin 표시 항목은 플레이어 목록에서 빠짐 · 최신 버전도 공개 노트 기준', N.NOTES.every(n => !n.admin) && N.NOTES_ALL.some(n => n.admin) && N.NOTES.length < N.NOTES_ALL.length && N.LATEST_NOTE === N.NOTES[0].v && !N.NOTES.some(n => /운영자 (지원|페이지)/.test(n.title)));
}
// v2.58.0 시즌 출석 보상
{
  const S = await import('../src/season.js');
  const k = S.seasonAttDays(2971);
  t('시즌 출석: 20일 · 연속 · 3주차도 같은 시즌 창', k.length === 20 && k.every((d, i) => !i || d === k[i - 1] + 1) && S.seasonAttDays(2969)[0] === k[0] && S.isSeasonLastWeek(2971) && !S.isSeasonLastWeek(2970));
  const r = c => S.seasonAttReward(c, 0);
  t('시즌 출석: 6일 이하 보상 없음 · 7/14/20일 단계', r(6) === null && r(7).gold === S.goldBase(0) * 20 && r(14).crystals === 10 && r(19).tier === 14 && r(20).crystals === 20 && r(20).boxes === 1);
}
// v2.50.1 시즌 번호는 1부터
{
  const S = await import('../src/season.js');
  t('시즌 번호: 3주 = 1시즌 (1~3주 시즌1, 4주 시즌2)', S.seasonNo(2969) === 1 && S.seasonNo(2971) === 1 && S.seasonNo(2972) === 2 && S.weekInSeason(2972) === 1 && S.sidOfNo(1) === 2969);
  t('시즌 번호: 오늘(2026-12-03)은 시즌 1 · 1주차', S.seasonLabel(S.seasonId(Date.UTC(2026, 11, 3))) === '시즌 1 · 1주차');
  t('주간 보스: 시즌 1(3주)은 예전 그대로 · 오우거 → 왕 → 폭식', ['giant', 'king', 'glutton'].every((x, k) => S.raidBossOfSeason(2969 + k) === x));
  t('시즌 길이: 시즌 1 = 3주 · 시즌 2부터 4주 · 시즌 2 = 2972~2975', S.seasonLen(2970) === 3 && S.seasonLen(2972) === 4 && S.seasonNo(2975) === 2 && S.seasonNo(2976) === 3 && S.weekInSeason(2975) === 4 && S.isSeasonLastWeek(2975) && !S.isSeasonLastWeek(2974) && S.isSeasonLastWeek(2971));
  t('주간 보스: 시즌 2부터 4보스가 한 번씩 · 시즌 경계 연속 없음', (() => { let prev = S.raidBossOfSeason(2971); for (let c = 0; c < 60; c++) { const b = [0, 1, 2, 3].map(k => S.raidBossOfSeason(2972 + c * 4 + k)); if (new Set(b).size !== 4 || !b.includes('shield') || b[0] === prev) return false; prev = b[3]; } return true; })());
  t('시즌 출석: 4주 시즌 = 27일 · 9/18/25일 단계', S.seasonAttDays(2973).length === 27 && S.seasonAttDays(2972)[0] === S.seasonAttDays(2975)[0] && S.seasonAttReward(9, 0, undefined, 2973)?.tier === 9 && S.seasonAttReward(8, 0, undefined, 2973) === null && S.seasonAttReward(24, 0, undefined, 2975).tier === 18 && [25, 26, 27].every(n => { const r = S.seasonAttReward(n, 0, undefined, 2975); return r.tier === 25 && r.crystals === 20 && r.boxes === 1; }) && S.seasonAttReward(7, 0, undefined, 2970).tier === 7);
  t('철벽 방패: 레이드 보스 목록 · 기절 · 빙결 면역 · 방어 높음', ENG.BOSS_INFO.shield && GOBLINS.shield.immune.includes('stun') && GOBLINS.shield.def >= 10 && CFG.RAID_HP_MUL.shield > 0);

}
// v2.51.0 🎯 일일 퀘스트 · 📦 박스
{
  const S = await import('../src/season.js'), M = META;
  t('박스: 탑 조각 14% · 육성 조각 +1 8% · +3 3% (v2.169.0)', S.BOX_TABLE.filter(r => r.kind === 'frag').reduce((a, r) => a + r.w, 0) === 14 && S.BOX_TABLE.filter(r => r.kind === 'grow').map(r => r.n + ':' + r.w).join() === '1:8,3:3' && S.rollBox(() => 0.5).grow !== undefined);
  t('박스: 확률 합계 100%', S.BOX_TABLE.reduce((a, r) => a + r.w, 0) === 100);
  t('박스: 에메랄드 삭제 (v2.113.0)', !S.BOX_TABLE.some(r => r.kind === 'emerald') && S.rollBox(() => 0.9999).emerald === undefined);
  let seed = 7; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const N = 200000, cnt = {}; let gold = 0, dia = 0, frag = 0, rp = 0;
  for (let i = 0; i < N; i++) { const b = S.rollBox(rnd, 10000); cnt[b.id] = (cnt[b.id] || 0) + 1; gold += b.gold; dia += b.crystals; frag += b.frag; rp += b.rpiece; }
  t('박스: 실제 추첨 비율이 표와 ±1%p 이내', S.BOX_TABLE.every(r => Math.abs(cnt[r.id] / N * 100 - r.w) < 1), JSON.stringify(cnt));
  t(`박스: 기대값 (💰 기본의 ${(gold / N / 10000).toFixed(1)}배 · 💎 ${(dia / N).toFixed(2)} · 🧩 ${(frag / N).toFixed(2)} · 📜 ${(rp / N).toFixed(2)})`, gold / N / 10000 < 5 && dia / N < 2 && frag / N < 2 && rp / N < 0.5);
  { const q0 = M.newProfile(); const Ds = 20009; let r0;   // 일요일: 레이드 휴식 → 챕터 3회만으로 별 1개
    for (let i = 0; i < 4; i++) M.questProgress(q0, Ds, 'chap'); const r4 = M.questProgress(q0, Ds, 'chap'); r0 = r4;
    t('v2.105.0 챕터 5회 클리어만으로 별 1개 + 박스 1개 (레이드 불필요)', r0.stamped && r0.box && q0.quest.stamps === 1 && q0.quest.boxes === 1 && M.QUEST.chap === 5 && M.QUEST.raid === 0);
    const q1 = M.newProfile(); for (let i = 0; i < 4; i++) M.questProgress(q1, Ds, 'chap');
    t('v2.105.0 챕터 4회까지는 별 없음 · 레이드 진행은 무시', !q1.quest.done && q1.quest.stamps === 0 && !M.questProgress(q1, Ds, 'raid').stamped && !q1.quest.done); }
  const p = M.newProfile(); const D = 20003;   // 월요일 (v2.84.0 주 단위)
  M.questProgress(p, D, 'chap'); M.questProgress(p, D, 'chap');
  t('퀘스트: 챕터 5회 전에는 도장 없음', p.quest.stamps === 0 && !p.quest.done);
  M.questProgress(p, D, 'chap'); M.questProgress(p, D, 'chap');
  const r3 = M.questProgress(p, D, 'chap'), r4 = M.questProgress(p, D, 'chap');
  t('퀘스트: 챕터 5회 → 별 1개 + 박스 1개 (같은 날 추가 진행은 없음)', r3.stamped && r3.box && p.quest.stamps === 1 && p.quest.boxes === 1 && p.quest.done && !r4.stamped && p.quest.chap === 5);
  for (let d = 1; d <= 4; d++) { for (let i = 0; i < 5; i++) M.questProgress(p, D + d, 'chap'); }
  t('퀘스트: 별 5개 = 박스 5개 (같은 주 안에서 누적, 진행은 매일 초기화)', p.quest.boxes === 5 && p.quest.stamps === 5 && p.quest.total === 5);
  M.questProgress(p, D + 9, 'chap');
  t('퀘스트: 새 하루가 되면 진행 · 완료만 초기화 (박스 유지)', p.quest.chap === 1 && !p.quest.done && p.quest.boxes === 5);
}
// v2.52.0 접속 신호(presence)
{
  const ON = await import('../src/online.js'), now = 1e12;
  t('접속 상태: 2분 이내 🟢 · 10분 이내 🟡 · 그 외/없음 ⚪', ON.presenceState(now - 30e3, now) === 'on' && ON.presenceState(now - 119e3, now) === 'on' && ON.presenceState(now - 5 * 60e3, now) === 'recent' && ON.presenceState(now - 11 * 60e3, now) === 'off' && ON.presenceState(0, now) === 'off');
  const R = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')).rules;
  t('규칙: presence 본인만 쓰기 · 운영자만 읽기 · 숫자 시각만', /admins/.test(R.presence['.read']) && /auth.uid === \$uid/.test(R.presence.$uid['.write']) && /isNumber/.test(R.presence.$uid['.validate']));
  t('플레이어 삭제 시 접속 신호도 삭제', ON.deletePathsOf('U', 'N')['presence/U'] === null);
}
// v2.54.0 퀘스트: 레이드 잠금 중 면제 · 통계 · 해금 기준
{
  const M = META, p = M.newProfile(), D = 30000;
  for (let i = 0; i < 4; i++) M.questProgress(p, D, 'chap');
  const r = M.questProgress(p, D, 'chap');
  t('퀘스트: 레이드 해금 여부와 무관하게 챕터 5회로 완료', r.stamped && p.quest.done && p.quest.stamps === 1 && p.quest.raid === 0);
  const ON = await import('../src/online.js');
  const st = ON.statsOf({ gold: 1, crystals: 1, stones: 1, towerBest: 1, quest: { day: D, raid: 2, chap: 3, done: false, stamps: 4, boxes: 1 } });
  t('통계: 오늘 퀘스트 진척 필드', st.qDay === D && st.qRaid === 2 && st.qChap === 3 && st.qDone === 0 && st.qStamps === 4 && st.qBoxes === 1);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  t('해금: 보스 레이드 챕터 3 · 무한의 탑 챕터 3 · 잠겨도 순위는 열람', main.includes('RAID_UNLOCK_CH = 3') && main.includes('unlocked() > RAID_UNLOCK_CH') && main.includes('unlocked() > TOWER_UNLOCK_CH') && main.includes('TOWER_UNLOCK_CH = 3') && main.includes("$('hRaid').onclick = () => { closeModal(); showRaid(); }"));
}
// v2.54.0 박스 열기 연출
{
  const CF = await import('../src/chestfx.js');
  t('박스 연출 등급: 1% 전설 · 5% 희귀 · 12% 이하 고급 · 그 외 일반', CF.chestTier(1) === 3 && CF.chestTier(5) === 2 && CF.chestTier(12) === 1 && CF.chestTier(8) === 1 && CF.chestTier(18) === 0 && CF.chestTier(20) === 0);
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  t('박스 연출 모듈이 오프라인 캐시 목록에 포함', sw.includes('./src/chestfx.js'));
}
// v2.64.2 운영자 도감: 게임 데이터 전체 · 모든 그림 존재 · 플레이어 노트에 안 보임
{
  const CD = await import('../src/codexdata.js');
  const rows = CD.codexRows();
  t(`운영자 도감: 슬라임 ${rows.length}종 = 원소 + 화학 + 합성 + 비밀 족보 전부`, rows.length === ELEMENTS.length + RECIPES.length + FUSIONS.length + JOKES.length);
  t('운영자 도감: 모든 카드 그림 · 조합법 · 효과 있음', rows.every(r => existsSync(new URL(`../assets/slime_${r.key}.png`, import.meta.url)) && r.recipe && r.eff));
  { const sd = createGame(1, { deck: ['FIRE', 'ELEC', 'O', 'H', 'C', 'N', 'Ti', 'Ra'], autoField: false }); sd.round = 1; const got = new Set(); for (let i = 0; i < 400; i++) got.add(ENG.__dropForTest(sd).sym);
    t('라듐 · 티타늄: 덱에 넣으면 챕터 1라운드부터 지급 (해금 제한 없음)', got.has('Ti') && got.has('Ra') && got.size === 8); }
  const NT = await import('../src/notes.js');
  t('운영자 도감 노트는 플레이어 업데이트 노트에서 숨김', NT.NOTES_ALL.some(n => n.v === 'v2.64.2-admin' && n.admin) && !NT.NOTES.some(n => n.v === 'v2.64.2-admin'));
}
// v2.65.0 도감 완성도 · 도움말 표 · 연출 중 시간 정지
{
  const M = await import('../src/meta.js');
  const p = M.newProfile(), T = 129;
  const r1 = M.codexMark(p, Array.from({ length: 25 }, (_, i) => 'k' + i), T);
  t('도감 완성도: 20% 미만이면 보상 없음', r1.boxes === 0 && r1.tier === 0);
  const r2 = M.codexMark(p, Array.from({ length: 30 }, (_, i) => 'k' + i), T);
  t('도감 완성도: 20% 달성 시 박스 10개 (한 번만)', r2.boxes === 10 && M.codexMark(p, ['k0'], T).boxes === 0);
  const r3 = M.codexMark(p, Array.from({ length: T }, (_, i) => 'k' + i), T);
  t('도감 완성도: 100% 달성 시 남은 단계 한꺼번에 (총 50개)', r3.boxes === 40 && p.codexTier === 5);
  const lp = M.loadProfile({ getItem: () => JSON.stringify({ v: 1, codex: ['FIRE', 3, 'FIRE'], codexTier: 9 }) });
  t('도감 완성도: 저장값 정리 (중복 · 잘못된 값 제거 · 단계 최대 5)', lp.codex.length === 1 && lp.codexTier === 5);
  t('도감 완성도: 새 프로필 기본값', Array.isArray(M.newProfile().codex) && M.newProfile().codexTier === 0);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  t('도움말 표: 효과가 여러 개인 족보도 표시 (배열 st)', main.includes('stLabels(r.st)') && main.includes('stLabels(e.st)') && !main.includes('STATUS[r.st.name]'));
  t('홈에서 박스 열기 · 메가 연출 · 스토리 중 게임 시간 정지', main.includes("document.getElementById('storyView')") && main.includes("$('chestFx'), $('megaFx')"));
  t('모든 원소 · 화학 족보 효과 라벨 존재', [...RECIPES, ...ELEMENTS].every(r => [].concat(r.st).every(x => x && x.name)));
}
// v2.66.0 메가 특수 능력 계승
{
  const kindOf = k => JOKES.some(j => j.key === k) ? 'joke' : RECIPES.some(r => r.key === k) ? 'compound' : FUSIONS.some(f => f.key === k) ? 'fusion' : 'element';
  const mk = (key, seed = 3) => {
    const g = createGame(seed, { autoField: false }); g.tower = true; g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.round = 12; g.phase = 'run'; g.spawnList = []; g.dropAcc = -1e9;
    const pos = [[2, 2], [0, 0], [4, 4]];
    for (const [x, y] of pos) { const sl = ENG.codexSlime(kindOf(key), key, g.mods, 5); sl.id = g.nextId++; g.cells[0][y][x] = sl; }
    const r = makeMega(g, pos.map(([x, y]) => ({ x, y, z: 0 })));
    return { g, m: g.megas[0], ok: r.ok };
  };
  const gob = (g, idx, atk = 0, type = 'normal') => { const o = ENG.__makeGoblinForTest(g, type); o.maxhp = o.hp = 1e8; o.atk = atk; o.spd = 0; o.idx = idx; o.pit = true; o.hold = 0; o.trapT = -1e9; o.cleanse = false; o.heal = 0; return o; };
  const run = (g, n) => { for (let i = 0; i < n; i++) { ENG.step(g); g.phase = 'run'; } };
  const J = k => JOKES.find(j => j.key === k);
  { const { m, ok } = mk('SONIC'); t('메가 계승: 비밀 족보 메가가 fx 복사 (원본과 별개 객체)', ok && m.fx && m.fx.hits === 2 && m.fx !== J('SONIC').fx); }
  { const { m } = mk('COOKER'); t('메가 계승: 회복 오라 복사', m.healAura === J('COOKER').healAura); }
  { const { m } = mk('Ti'); t('메가 계승: 원소 메가도 원소 고유 효과(티타늄 피해 감소)', m.fx && m.fx.guard === 0.2); }
  { const { m } = mk('LEAK'); t('메가 계승: 누전 자해 패널티는 계승 안 함', !m.decay); }
  // 연타: hits 2 → 같은 조건에서 피해 2배 이상
  { const a = mk('SONIC'), b = mk('SONIC'); b.m.fx = null;
    a.g.goblins = [gob(a.g, 12)]; b.g.goblins = [gob(b.g, 12)]; run(a.g, 1); run(b.g, 1);
    t('메가 계승: 연타(hits 2)는 대상마다 2번 공격', (1e8 - a.g.goblins[0].hp) >= 1.9 * (1e8 - b.g.goblins[0].hp)); }
  // 폭발·연쇄: 대상마다 추가 피해
  { const a = mk('ELEC'); const o = mk('ELEC'); o.m.status = [];
    a.g.goblins = [gob(a.g, 12)]; o.g.goblins = [gob(o.g, 12)]; run(a.g, 1); run(o.g, 1);
    t('메가 계승: 연쇄 상태는 대상마다 추가 폭발 피해', (1e8 - a.g.goblins[0].hp) > (1e8 - o.g.goblins[0].hp)); }
  // 넉백: 선두 1마리만
  { const { g } = mk('TIRE'); g.goblins = [gob(g, 18), gob(g, 12), gob(g, 7)]; g.megas[0].fx.knock = 1; run(g, 1);
    t('메가 계승: 넉백은 구역 선두 1마리만', g.goblins[0].idx === 17 && g.goblins[1].idx === 12 && g.goblins[2].idx === 7); }
  // 오라: 구역 + 바깥 1칸
  { const { g, m } = mk('CAFE'); t('메가 오라 범위: 구역 안 · 테두리 1칸 포함, 모서리 대각선 · 2칸 밖 제외', ENG.nearMega(m, 2, 2) && ENG.nearMega(m, 4, 1) && ENG.nearMega(m, 2, 0) && !ENG.nearMega(m, 0, 0) && !ENG.nearMega(m, 4, 4) && m.zx === 1 && m.zy === 1); void g; }
  { const { m } = mk('CAFE'); t('v2.79.0 메가 버프 범위: 구역 3×3 안만 (테두리 · 바깥 제외)', ENG.inMegaZone(m, 1, 1) && ENG.inMegaZone(m, 3, 3) && ENG.inMegaZone(m, 2, 2) && !ENG.inMegaZone(m, 4, 1) && !ENG.inMegaZone(m, 2, 0) && !ENG.inMegaZone(m, 0, 0)); }
  { const dmg = (cx, cy, idx, aura) => { const x = mk('CAFE'); if (!aura) x.m.fx = null; const sl = ENG.codexSlime('element', 'Fe', x.g.mods, 5); sl.id = x.g.nextId++; sl.maxhp = sl.hp = 1e9; x.g.cells[0][cy][cx] = sl; x.g.megas[0].sealed = 1e9; x.g.goblins = [gob(x.g, idx)]; run(x.g, 3); return 1e8 - x.g.goblins[0].hp; };
    t('v2.79.0 메가 공격 오라: 구역 안 슬라임 공격 증가', dmg(3, 1, 6, true) > dmg(3, 1, 6, false) * 1.15);
    t('v2.79.0 메가 공격 오라: 테두리 슬라임은 증가 없음', Math.abs(dmg(4, 1, 5, true) - dmg(4, 1, 5, false)) < 1e-6); }
  // 방어: 무적·감소·반사가 메가 자신에게
  { const a = mk('TIPAN'), b = mk('TIPAN'); b.m.fx = null;
    for (const x of [a, b]) { x.m.atk = 0; x.m.status = []; x.g.goblins = [gob(x.g, 12, 30, 'fighter')]; run(x.g, 3); }
    t('메가 계승: 반사(thorns)로 메가를 때린 고블린이 피해', a.g.goblins[0].hp < b.g.goblins[0].hp); }
  { const a = mk('Ti'), b = mk('Ti'); b.m.fx = null;
    for (const x of [a, b]) { x.m.atk = 0; x.m.status = []; x.m.def = 0; x.g.goblins = [gob(x.g, 12, 50, 'fighter')]; run(x.g, 3); }
    t('메가 계승: 피해 감소(guard)로 메가가 덜 맞음', a.m.maxhp - a.m.hp < b.m.maxhp - b.m.hp); }
  // 회복: 메가 자신 절반 · 주변 감쇄
  { const { g, m } = mk('COOKER'); m.hp = m.maxhp * 0.5; const mkFe = () => { const sl = ENG.codexSlime('element', 'Fe', g.mods, 5); sl.id = g.nextId++; sl.hp = sl.maxhp * 0.5; return sl; };
    const sl = mkFe(), out = mkFe(); g.cells[0][1][3] = sl; g.cells[0][1][4] = out; run(g, 1);
    t('메가 회복 오라: 메가 자신 ×0.5 · 구역 안 슬라임 ×' + CFG.MEGA_HEAL_RING, Math.abs(m.hp - m.maxhp * (0.5 + m.healAura * CFG.MEGA_SELF_HEAL)) < 1e-6 && Math.abs(sl.hp - sl.maxhp * (0.5 + m.healAura * CFG.MEGA_HEAL_RING)) < 1e-6);
    t('v2.80.0 메가 회복 오라: 구역 바깥 테두리 슬라임은 회복 없음', Math.abs(out.hp - out.maxhp * 0.5) < 1e-6); }
  { const { g } = mk('CHEF'); const inS = ENG.codexSlime('element', 'Fe', g.mods, 5), outS = ENG.codexSlime('element', 'Fe', g.mods, 5); inS.id = g.nextId++; outS.id = g.nextId++; inS.sealed = outS.sealed = 5; g.cells[0][1][3] = inS; g.cells[0][1][4] = outS; run(g, 1);
    t('v2.80.0 메가 정화: 구역 안 슬라임만 봉인 해제', inS.sealed === 0 && outS.sealed > 0); }
  // 정화: 메가 봉인 해제
  { const { g, m } = mk('CHEF'); m.sealed = 3; run(g, 1); t('메가 계승: 정화는 메가 봉인 즉시 해제', m.sealed === 0); }
  // 이전 저장 메가: 복원 시 특수 능력 채움
  { const { g, m } = mk('SONIC'); delete m.fx; delete m.healAura; const r = ENG.restoreGame(ENG.serializeGame(g));
    t('메가 계승: v2.65 이전 저장 메가도 복원 시 능력 채움', r.megas[0].fx && r.megas[0].fx.hits === 2); }
  // 라운드 골드: 메가도 포함
  { const main = readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8'); t('메가 계승: 라운드 골드(연금술 실패작) 메가 포함', main.includes('[...allSlimes(s), ...allMegas(s)].reduce((a, c) => a + (c.fx?.roundGold')); }
  t('v2.66.0 노트: 메가 계승 안내 · 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.66.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
}
// v2.67.0 현자의 돌 체력 보너스 (운영자 설정 가능)
{
  const M = await import('../src/meta.js');
  const p = M.newProfile(); p.stones = 10;
  t('돌 체력: 기본 1개당 2% (10개 → 체력 ×1.2)', M.STONE_HP_DEFAULT === 0.02 && Math.abs(M.modsOf(p).hp - 1.2) < 1e-9);
  t('돌 체력: 운영자 설정 5% 적용 · 잘못된 값은 기본값', M.setStoneHpConfig(0.05) === 0.05 && Math.abs(M.modsOf(p).hp - 1.5) < 1e-9 && M.setStoneHpConfig(0.5) === 0.02 && M.setStoneHpConfig('x') === 0.02 && M.setStoneHpConfig(undefined) === 0.02);
  t('돌 체력: 0이면 끔', M.setStoneHpConfig(0) === 0 && Math.abs(M.modsOf(p).hp - 1) < 1e-9); M.setStoneHpConfig(undefined);
  t('돌 체력: 공격 보너스는 그대로 (1개당 5%)', Math.abs(M.modsOf(p).atk - 1.5) < 1e-9);
  const rules = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'));
  t('돌 체력: 보안 규칙 config/stoneHp (운영자만 쓰기 · 0~0.1)', JSON.stringify(rules).includes('"stoneHp"') && JSON.stringify(rules.rules.config.stoneHp).includes('0.1'));
  const ah = readFileSync(new URL('../admin.html', import.meta.url), 'utf8'), aj = readFileSync(new URL('../src/admin.js', import.meta.url), 'utf8');
  t('돌 체력: 운영자 페이지 입력 · 저장 · 기본값 버튼', ['shPct', 'shSave', 'shReset', 'shPrev'].every(id => ah.includes(`id="${id}"`)) && aj.includes('loadStoneHp()'));
  const mainSrc = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  t('돌 체력: 앱 설정 적용 · 환생 탭 표시', mainSrc.includes('setStoneHpConfig(CONF?.stoneHp)') && mainSrc.includes('❤ 체력 +${Math.round(STONE_HP.v * 100 * stonesLeft(PROF))}%'));
  t('돌 체력: 운영자 노트는 플레이어에게 숨김', NOTES.NOTES_ALL.some(n => n.v === 'v2.67.0-admin' && n.admin) && !NOTES.NOTES.some(n => n.v === 'v2.67.0-admin') && NOTES.NOTES.some(n => n.v === 'v2.67.0'));
}
// v2.77.0 자동 세부 설정 (메가 · 조합) · 덱 슬롯 · 도감 즐겨찾기
{
  const mk = () => { const s = createGame(41, { chapter: 2 }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.round = 12; s.catalysts = 9; s.knownJokes = [];
    const put = (k, sym, lv) => { const [x, y] = PATH[k]; s.queue.unshift({ id: Math.random(), sym }); placeFromQueue(s, 0, x, y, 0); getCell(s, x, y, 0).lv = lv; };
    put(0, 'H', 2); put(1, 'H', 2); put(2, 'O', 2); put(3, 'Fe', 5); put(4, 'Fe', 5); put(5, 'Fe', 5); put(6, 'C', 1); put(7, 'C', 1); s.queue = []; return s; };
  const cells = s => PATH.map(([x, y]) => getCell(s, x, y, 0)).filter(Boolean);
  { const s = mk(); s.autoNoCombo = true; const r = autoPlay(s, 4);
    t('자동·메가: 겹치기 먼저 → 메가 (행동 순서)', r.length === 3 && /Lv/.test(r[0].msg) && /Lv/.test(r[1].msg) && /메가/.test(r[2].msg));
    for (let i = 0; i < 8; i++) autoPlay(s, 4);
    t('자동·메가: 조합 안 함 (촉매 그대로) · 메가는 만듦', s.catalysts === 9 && s.megas.length === 1); }
  { const s = mk(); s.autoNoMega = true; const r = autoPlay(s, 4);
    t('자동·조합: 겹치기가 조합보다 먼저', r.length >= 2 && /Lv/.test(r[0].msg) && r.findIndex(v => !/Lv/.test(v.msg)) !== 0);
    for (let i = 0; i < 8; i++) autoPlay(s, 4);
    t('자동·조합: 메가 안 함 · 조합은 함', s.megas.length === 0 && s.catalysts < 9); }
  { const s = mk(); s.autoNoMega = true; s.autoNoCombo = true; for (let i = 0; i < 8; i++) autoPlay(s, 4);
    t('자동·겹치기(둘 다 끔): 조합 · 메가 안 함', s.catalysts === 9 && s.megas.length === 0 && cells(s).every(c => c.kind === 'element')); }
  const M = META, p = M.newProfile();
  t('덱 슬롯: 새 프로필 5칸 비어 있음 · 즐겨찾기 빈 목록', p.deckSlots.length === 5 && p.deckSlots.every(v => v === null) && Array.isArray(p.cxFav) && !p.cxFav.length);
  const deck = ['FIRE', 'ELEC', 'O', 'H', 'C', 'N', 'Fe', 'He'];
  t('덱 슬롯: 8종 아니면 저장 거부', !M.saveDeckSlot(p, 0, deck.slice(0, 7), 'x').ok && p.deckSlots[0] === null);
  t('덱 슬롯: 저장 · 이름 10자 제한 · 태그 제거', M.saveDeckSlot(p, 2, deck, '<b>불전기산소수소탄소질소</b>').ok && p.deckSlots[2].n.length <= 10 && !/[<>]/.test(p.deckSlots[2].n) && p.deckSlots[2].d.join() === deck.join());
  t('덱 슬롯: 이름 비우면 "덱 N" · 범위 밖 슬롯 거부', M.saveDeckSlot(p, 4, deck, '  ').ok && p.deckSlots[4].n === '덱 5' && !M.saveDeckSlot(p, 5, deck, 'x').ok);
  const q = { deckSlots: [{ n: 'a', d: deck }, { n: 'b', d: ['FIRE'] }, 'x', null, { n: 'c', d: deck }, { n: 'z', d: deck }] }; M.sanitizeDeckSlots(q);
  t('덱 슬롯: 정리 = 5칸 · 잘못된 덱 제거', q.deckSlots.length === 5 && q.deckSlots[0].n === 'a' && q.deckSlots[1] === null && q.deckSlots[2] === null && q.deckSlots[4].n === 'c');
  t('도감 즐겨찾기: 추가 → 제외 토글', M.toggleCxFav(p, 'Si') === true && p.cxFav.includes('Si') && M.toggleCxFav(p, 'Si') === false && !p.cxFav.includes('Si'));
  const f = { cxFav: ['Fe', 'Fe', '<x>', 3, 'SiO2'] }; M.sanitizeCxFav(f);
  t('도감 즐겨찾기: 정리 = 중복 · 잘못된 키 제거', f.cxFav.join() === 'Fe,SiO2');
  const mainSrc = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), ah = readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
  t('v2.77.0: 겹치기 이용권 상점 행 제거 · 운영자 카드 숨김', mainSrc.includes("const passRow = '';") && /<section class="card" hidden>[\s\S]{0,400}겹치기 이용권/.test(ah));
  t('v2.77.0: 자동 길게 누르기 설정 · 덱 슬롯 · 도감 즐겨찾기 탭', mainSrc.includes('showAutoSettings') && mainSrc.includes('id="dSlots"') && mainSrc.includes("['fav', '⭐ 즐겨찾기']"));
  t('v2.77.0 노트: 승률 언급 없음 · 운영 노트 숨김', NOTES.NOTES.some(n => n.v === 'v2.77.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))) && !NOTES.NOTES.some(n => n.v === 'v2.77.0-admin'));
}
// v2.78.0 마그네슘(Mg) 10종
{
  const MG = ['Mg', 'MgO', 'MgCl2', 'MgS', 'Mg_FIRE', 'Mg_WATER', 'Mg_ICE', 'MGSHUT', 'MGBIKE', 'MGTORCH'], HINT = ['MGSHUT', 'MGBIKE', 'MGTORCH'];
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  t('v2.78.0 마그네슘 10종 그림 + 실루엣 3종 · 오프라인 캐시 등록', MG.every(k => existsSync(new URL(`../assets/slime_${k}.png`, import.meta.url)) && sw.includes(`slime_${k}.png`)) && HINT.every(k => existsSync(new URL(`../assets/hint/slime_${k}.png`, import.meta.url)) && sw.includes(`hint/slime_${k}.png`)));
  t('v2.78.0 마그네슘: 원소(대지) · 화학 족보 3종 · 전용 합성 3종 · 비밀 족보 3종', ELEMENTS.some(e => e.sym === 'Mg' && e.attr === 'earth') && ['MgO', 'MgCl2', 'MgS'].every(k => RECIPES.some(r => r.key === k)) && FUSIONS.filter(f => f.needEl === 'Mg').length === 3 && HINT.every(k => JOKES.some(j => j.key === k)));
  const z = createGame(8, { chapter: 1 }); z.cells.forEach(f => f.forEach(r => r.fill(null))); z.queue = []; z.catalysts = 30; z.knownJokes = HINT;
  const put = (sym, x, y) => { z.queue.unshift({ id: Math.random(), sym }); placeFromQueue(z, 0, x, y, 0); };
  const C = (syms, y) => { z.cells.forEach(f => f.forEach(r => r.fill(null))); syms.forEach((m, i) => put(m, i, y)); combine(z, syms.map((_, i) => ({ x: i, y, z: 0 }))); return getCell(z, 0, y, 0)?.key; };
  t('v2.78.0 Mg+O = MgO · Mg+Cl×2 = MgCl₂ · Mg+S = MgS', C(['Mg', 'O'], 0) === 'MgO' && C(['Mg', 'Cl', 'Cl'], 1) === 'MgCl2' && C(['Mg', 'S'], 2) === 'MgS');
  t('v2.78.0 Mg+불 = 백열 · Mg+N(얼음) = 서리', C(['Mg', 'FIRE'], 3) === 'Mg_FIRE' && C(['Mg', 'N'], 0) === 'Mg_ICE');
  { const w = getCell(z, 0, 0, 0); t('v2.78.0 서리 마그네슘: 반사(thorns) 특수 효과 적용', w?.fx?.thorns === 0.2); }
  t('v2.78.0 Mg+불+전기 = 셔터 · Mg+Ti+He = 바이크 · Mg+불+U = 횃불', C(['Mg', 'FIRE', 'ELEC'], 1) === 'MGSHUT' && C(['Mg', 'Ti', 'He'], 2) === 'MGBIKE' && C(['Mg', 'FIRE', 'U'], 3) === 'MGTORCH');
  t('v2.78.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.78.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
}
{
  // v2.81.0 합체 · 조합 이펙트: 엔진 이벤트에 칸 좌표가 실린다 (그리기 전용 정보 · 상태 불변)
  const z = createGame(9, { chapter: 1 }); z.cells.forEach(f => f.forEach(r => r.fill(null))); z.queue = []; z.catalysts = 5; z.fx = [];
  z.queue.push({ id: 1, sym: 'C' }, { id: 2, sym: 'C' }); placeFromQueue(z, 0, 1, 2, 0); z.fx = [];
  placeFromQueue(z, 0, 1, 2, 0);
  { const f = z.fx.find(e => e.k === 'merge'); t('v2.81.0 겹치기 이벤트: 칸 좌표 · 레벨 포함', !!f && f.x === 1 && f.y === 2 && f.lv === 2); }
  z.queue.push({ id: 3, sym: 'C' }); placeFromQueue(z, 0, 3, 2, 0); z.fx = [];
  moveSlime(z, { x: 3, y: 2, z: 0 }, { x: 1, y: 2, z: 0 });
  { const f = z.fx.find(e => e.k === 'merge'); t('v2.81.0 끌어서 합치기 이벤트: 도착 칸 · 출발 칸 포함', !!f && f.x === 1 && f.y === 2 && f.from?.x === 3 && f.from?.y === 2 && f.lv === 3); }
  z.cells.forEach(f => f.forEach(r => r.fill(null))); z.queue.push({ id: 4, sym: 'Fe' }, { id: 5, sym: 'O' }); placeFromQueue(z, 0, 0, 0, 0); placeFromQueue(z, 0, 1, 0, 0); z.fx = [];
  combine(z, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }]);
  { const f = z.fx.find(e => e.k === 'combo'); t('v2.81.0 조합 이벤트: 결과 칸 · 재료 칸 목록 포함', !!f && f.x === 0 && f.y === 0 && f.list?.length === 2 && f.joke === false); }
  t('v2.81.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.81.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
}
{
  // v2.82.0 히든 슬라임 필살기
  const { ULT_CFG, ULT_TYPES, ULT_ASSIGN } = await import('../src/data.js');
  const mkG = (opts = {}) => { const s = createGame(11, { chapter: 1, ...opts }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.phase = 'run'; s.spawnList = []; s.goblins = []; s.rng = () => 0; return s; };
  const jk = (s, k, i = 0) => { const [x, y] = PATH[i]; const sl = ENG.codexSlime('joke', k, s.mods, 3); sl.id = s.nextId++; s.cells[0][y][x] = sl; return sl; };
  const gob = (s, idx, type = 'normal', hp = 1000) => { const g = ENG.__makeGoblinForTest(s, type); g.maxhp = g.hp = hp; g.idx = idx; g.spd = 0; s.goblins.push(g); return g; };
  t('v2.82.0 필살기 유형 10종 정의 · 배정 슬라임은 모두 히든 슬라임', Object.keys(ULT_TYPES).length === 10 && Object.entries(ULT_ASSIGN).every(([k, ty]) => ULT_TYPES[ty] && JOKES.some(j => j.key === k)));
  { const s = mkG(); jk(s, 'UFO'); const a = gob(s, 23), b = gob(s, 22), c = gob(s, 21), d = gob(s, 20), k = gob(s, 24, 'king'); step(s);
    t('v2.82.0 UFO 후퇴: 선두 3마리가 입구 쪽으로 되돌아감 · 4번째와 보스는 제자리', a.idx <= 18 && b.idx <= 17 && c.idx <= 16 && d.idx >= 19 && k.idx >= 23 && s.fx.some(f => f.k === 'ult' && f.t === 'retreat')); }
  { const s = mkG(); jk(s, 'UFO'); gob(s, 12); step(s); t('v2.82.0 UFO: 고블린이 거점 2칸 밖이면 발동하지 않음', !s.fx.some(f => f.k === 'ult')); }
  { const s = mkG(); jk(s, 'UFO'); gob(s, 23); s.rng = () => 0.99; step(s); t('v2.82.0 확률에서 빗나가면 발동하지 않음 (조건만으로는 불가)', !s.fx.some(f => f.k === 'ult') && s.ult.cnt === 0); }
  { const s = mkG(); jk(s, 'LILI'); const gs = [5, 5, 6, 6].map(i => gob(s, i)); const kg = gob(s, 6, 'giant', 5000); step(s); const hp1 = gs.map(g => g.hp); step(s);
    t('v2.82.0 LILI 혼란: 고블린끼리 최대 체력 15% 피해 · 보스는 맞지 않음', gs.every(g => g.confuse >= 0) && gs.some((g, i) => g.hp <= hp1[i] - 140) && kg.hp === 5000); }
  { const s = mkG(); jk(s, 'HOHOHO'); const g = gob(s, 8), k = gob(s, 9, 'king', 5000); step(s); t('v2.126.0 HOHOHO 정지: 거점 체력과 상관없이 고블린이 있으면 발동 · 전체 고블린 정지 (보스는 절반 시간)', s.fx.some(f => f.k === 'ult' && f.t === 'freeze') && ((g.st.freeze?.t || 0) > (k.st.freeze?.t || 0) || k.immune?.includes('freeze'))); }
  { const s = mkG(); jk(s, 'POWDER'); const gs = [10, 11, 12, 13, 14].map(i => gob(s, i)); const far = gob(s, 3); step(s);
    t('v2.82.0 POWDER 폭발: 뭉친 5마리 최대 체력 45% 피해 · 먼 고블린은 무사', gs.every(g => g.hp <= 560) && far.hp === 1000); }
  { const s = mkG(); jk(s, 'POWDER'); [10, 11, 12, 13].forEach(i => gob(s, i)); step(s); t('v2.82.0 POWDER: 4마리만 뭉치면 발동 안 함', !s.fx.some(f => f.k === 'ult')); }
  { const s = mkG(); jk(s, 'SOS'); const o = jk(s, 'FEFEFE', 5); o.hp = 10; gob(s, 8); step(s); t('v2.126.0 SOS 구조: 거점 체력과 상관없이 발동 · 슬라임 체력 50% 회복', s.fx.some(f => f.k === 'ult' && f.t === 'rescue') && o.hp >= 10 + o.maxhp * 0.5 - 1); }
  { const s = mkG(); const [x, y] = PATH[0]; const sl = ENG.codexSlime('element', 'FIRE', s.mods, 3); sl.id = s.nextId++; s.cells[0][y][x] = sl; gob(s, 0).pit = true; let d = null; for (let i = 0; i < 6 && !d; i++) { step(s); d = s.fx.find(f => f.k === 'dmg' && f.who === 'g') || null; }
    t('v2.127.0 슬라임 공격 피해 이벤트에 속성(가장 앞) 포함', !!d && d.a === 'fire'); }
  { const s = mkG(); const [x, y] = PATH[0]; const sl = ENG.codexSlime('joke', 'UFO', s.mods, 3); sl.id = s.nextId++; sl.attrs = ['ice', 'fire']; s.cells[0][y][x] = sl; gob(s, 0).pit = true; let d = null; for (let i = 0; i < 6 && !d; i++) { step(s); d = s.fx.find(f => f.k === 'dmg' && f.who === 'g') || null; }
    t('v2.127.0 속성이 여러 개면 가장 앞 속성', !!d && d.a === 'ice'); }
  { const s = mkG(); jk(s, 'BARB'); gob(s, 8); step(s); t('v2.126.0 BARB 방벽: 거점 체력이 가득해도 고블린이 있으면 발동', s.fx.some(f => f.k === 'ult' && f.t === 'barrier')); }
  { const s = mkG(); jk(s, 'SONIC'); [8, 9, 10, 11].forEach(i => gob(s, i)); step(s); t('v2.82.0 SONIC 가속: 4마리 이상에서 발동 · 3초 지속', s.ult.t.haste === ULT_CFG.hasteSec - 1); }
  { const s = mkG(); jk(s, 'UFO'); gob(s, 23); step(s); const n = s.ult.cnt; s.goblins.forEach(g => { g.idx = 23; }); for (let i = 0; i < 5; i++) step(s); t('v2.82.0 한 슬라임은 한 런에 1회만', n === 1 && s.ult.cnt === 1); }
  { const s = mkG(); jk(s, 'UFO', 0); jk(s, 'LILI', 1); jk(s, 'SONIC', 2); [20, 21, 22, 23].forEach(i => gob(s, i)); step(s); step(s); t('v2.82.0 한 런 총 2회 상한', s.ult.cnt === ULT_CFG.perRun); }
  { const s = createGame(11, { chapter: 5, raid: 'king' }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.phase = 'run'; s.spawnList = []; s.goblins = []; s.rng = () => 0; jk(s, 'UFO'); gob(s, 23); step(s); t('v2.82.0 레이드(시간 기록)에서는 필살기를 쓰지 않음', !s.fx.some(f => f.k === 'ult')); }
  { const s = mkG(); jk(s, 'UFO'); gob(s, 23); step(s); const r = ENG.restoreGame(ENG.serializeGame(s)); t('v2.82.0 저장 · 복원: 사용 기록 유지 (새로고침으로 재사용 불가)', r.ult.cnt === 1 && Object.keys(r.ult.used).length === 1);
    const old = JSON.parse(ENG.serializeGame(s)); delete old.ult; t('v2.82.0 이전 저장 불러오기: 필살기 상태 자동 생성', ENG.restoreGame(old).ult.cnt === 0); }
  { const s = mkG({ tower: 1 }); s.ult = { cnt: 2, used: { 1: 1 }, t: {} }; s.round = 2; ENG.rollRound(s); t('v2.82.0 탑: 층이 바뀌면 필살기 다시 사용 가능', s.ult.cnt === 0); }
  { const s = mkG(); jk(s, 'UFO'); gob(s, 23); step(s); const sl = s.cells[0][PATH[0][1]][PATH[0][0]]; t('v2.82.0 필살기를 써도 슬라임은 남아 있음 (소모 없음)', !!sl && sl.key === 'UFO' && !ENG.ultReady(s, sl)); }
  { const keys = Object.keys(ULT_ASSIGN), cnt = {}; for (const v of Object.values(ULT_ASSIGN)) cnt[v] = (cnt[v] || 0) + 1;
    t('v2.82.1 히든 슬라임 59종 전부 필살기 배정 (누락 · 중복 · 없는 슬라임 없음)', keys.length === JOKES.length && JOKES.every(j => ULT_ASSIGN[j.key]) && new Set(keys).size === keys.length);
    t('v2.82.1 유형별 배정 수: 후퇴5 혼란5 정지8 폭발8 구조9 가속6 방벽14 약화9 증폭11 보너스4', ['retreat:5', 'confuse:5', 'freeze:8', 'blast:8', 'rescue:9', 'haste:6', 'barrier:14', 'weaken:9', 'amp:11', 'bonus:4'].every(x => cnt[x.split(':')[0]] === +x.split(':')[1])); }
  { const run = key => { const s = mkG(); const a = jk(s, key, 3), nb = jk(s, 'UFO', 2); nb.hp = nb.maxhp * 0.5; const hp0 = nb.hp, a0 = a.hp; const gb = gob(s, 3); gb.atk = 80; gb.pit = true; gb.idx = 3; step(s); return { nbGain: nb.hp - hp0, aLoss: a0 - a.hp }; };
    const oz = run('OZONE'), ctl = run('UFO');
    t('v2.96.0 오존수 세정: 받는 피해 일부가 주변 슬라임 치유로 변환 (자신은 피해 감소 · 이웃은 회복)', oz.nbGain > ctl.nbGain && oz.aLoss < ctl.aLoss); }
  { // 유형별 조건 · 발동이 오류 없이 돌아가는지 (59종 전부 한 번씩 넣고 여러 상황에서 100틱)
    let ok = true;
    for (const j of JOKES) { try {
      const s = mkG(); s.rng = () => 0; jk(s, j.key); [18, 19, 20, 21, 22, 23].forEach(i => gob(s, i)); gob(s, 24, 'captain'); s.baseHp = Math.floor(s.mods.baseHp * 0.25);
      for (let i = 0; i < 6; i++) step(s);
      if (!Number.isFinite(s.baseHp) || s.goblins.some(g => !Number.isFinite(g.hp) || !Number.isFinite(g.idx))) ok = false;
    } catch (e) { ok = false; } }
    t('v2.82.1 59종 모두 발동 · 지속 효과에서 오류 · 수치 이상(NaN) 없음', ok); }
  t('v2.82.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.82.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))) && NOTES.NOTES.some(n => n.v === 'v2.82.1' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
}
{
  // v2.83.0 입문 코스
  const { INTRO_STAGES, INTRO_ROUNDS } = await import('../src/data.js');
  const adj = p => p.every((c, i) => !i || Math.abs(c[0] - p[i - 1][0]) + Math.abs(c[1] - p[i - 1][1]) === 1);
  const lens = [], oks = [];
  for (const st of INTRO_STAGES) { const g = createGame(3, { intro: st.n }); lens.push(PATH.length); oks.push(adj(PATH) && PATH.every(([x, y]) => x >= 0 && y >= 0 && x < CFG.W && y < CFG.H) && new Set(PATH.map(p => p.join())).size === PATH.length && g.intro === st.n); }
  t('v2.83.0 입문 판 경로: ㅡ자 5칸 · ㄷ자 7칸 · 작은 ㄹ자 12칸 (이어지고 중복 없음)', lens.join() === '5,7,12' && oks.every(Boolean));
  { const g = createGame(3, { intro: 1 }); g.queue.push({ id: 7, sym: 'H' });
    const offX = [0, 1, 2, 3, 4].find(x => !PATH.some(p => p[0] === x && p[1] === 0));
    t('v2.83.0 입문: 길이 아닌 칸에는 놓을 수 없음', !placeFromQueue(g, 0, offX, 0, 0).ok && !ENG.onPath(0, 0) && ENG.onPath(0, 2));
    for (let i = 0; i < 40; i++) step(g);
    const cells = []; g.cells[0].forEach((r, y) => r.forEach((c, x) => { if (c) cells.push([x, y]); }));
    t('v2.83.0 입문: 자동 지급 슬라임은 길 위에만 놓임', cells.length > 0 && cells.every(([x, y]) => ENG.onPath(x, y)));
    const a = cells[0]; t('v2.83.0 입문: 슬라임을 길 밖 칸으로 옮길 수 없음', !moveSlime(g, { x: a[0], y: a[1], z: 0 }, { x: offX, y: 0, z: 0 }).ok); }
  { const gs = INTRO_STAGES.map(st => createGame(4, { intro: st.n }));
    t('v2.83.0 입문: 단계 촉매 0/5/0 · 보스 · 이벤트 없음', gs.map(g => g.catalysts).join() === '0,5,0' && gs.every(g => !g.boss && !g.event)); }
  { const g = createGame(6, { intro: 3 }); const free = ['slime', 'slime', 'slime'].map(() => ENG.shopPrice(g, 'slime')); const ps = [];
    for (let i = 0; i < 3; i++) ENG.shopApply(g, 'slime');
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const c = g.cells[0][y][x]; if (c && c.lv === 5) ps.push({ x, y, z: 0 }); }
    t('v2.85.0 입문 상점은 전부 무료 · Lv5 슬라임 3마리', free.every(v => v === 0) && ps.length === 3 && ENG.shopPrice(g, 'cat') === 0);
    const first = makeMega(g, ps).ok && g.ip.mega === 1 && g.phase !== 'won';   // v2.95.0 메가 2마리가 목표: 1마리로는 클리어되지 않음
    for (let i = 0; i < 3; i++) ENG.shopApply(g, 'slime');
    const ps2 = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const c = g.cells[0][y][x]; if (c && c.lv === 5 && c.kind === 'element') ps2.push({ x, y, z: 0 }); }
    t('v2.85.0 입문 3단계: 메가 2마리를 만들면 목표 달성 즉시 클리어 (1마리로는 클리어 안 됨)', first && ps2.length >= 3 && makeMega(g, ps2.slice(0, 3)).ok && g.ip.mega === 2 && g.phase === 'won' && ENG.introDoneSteps(g) === 1); }
  { const g = createGame(7, { intro: 1 }); for (let i = 0; i < 300 && g.phase !== 'won'; i++) { step(g); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (g.cells[0][y][x]) ENG.mergeToNearest(g, { x, y, z: 0 }); }
    t('v2.85.0 입문 1단계: 더블탭으로 합쳐 Lv5를 만들면 클리어 (v2.95.0)', g.phase === 'won' && g.ip.maxlv >= 1); }
  { const g = createGame(8, { intro: 2 }); for (let i = 0; i < 400 && g.phase !== 'won'; i++) { step(g); const L = ENG.craftable(g).filter(c => c.type !== 'mega'); if (L.length) ENG.combine(g, L[0].list); }
    t('v2.85.0 입문 2단계: 조합 2번이면 클리어 (촉매 5개로 충분)', g.phase === 'won' && g.ip.combo >= 2); }
  { const g = createGame(9, { intro: 1 }); g.round = 9; t('v2.85.0 입문: 라운드 목록을 넘어도 다음 라운드가 계속 나옴 (보스 클리어 없음)', ENG.rollRound(g) === undefined && g.phase !== 'won'); }
  { let wins = 0, gold = 0, crys = 0, n = 0;
    for (const st of INTRO_STAGES) for (let seed = 1; seed <= 8; seed++) { const g = createGame(seed, { intro: st.n }); n++;
      for (let i = 0; i < 4000 && g.phase !== 'won' && g.phase !== 'over'; i++) { step(g); autoPlay(g); }
      if (g.phase === 'won') { wins++; gold += g.gold; crys += g.crystals; } }
    t('v2.83.0 입문: 자동 진행으로 전 단계 클리어 · 골드 · 💎 보상 없음', wins === n && gold === 0 && crys === 0); }
  { const g = createGame(5, { intro: 3 }); for (let i = 0; i < 30; i++) step(g); const r = ENG.restoreGame(ENG.serializeGame(g));
    t('v2.83.0 입문 저장 · 복원: 같은 판과 경로로 이어짐', r.intro === 3 && PATH.length === 12 && r.ch.name === g.ch.name);
    const c = createGame(5, { chapter: 1 }); t('v2.83.0 입문 뒤 일반 챕터는 원래 25칸 경로', PATH.length === 25 && !c.intro && ENG.onPath(0, 0) && c.catalysts === CFG.CATALYST_START); }
  t('v2.83.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.83.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.85.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.85.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.86.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.86.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.86.1 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.86.1' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.86.2 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.86.2' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.87.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.87.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.88.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.88.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.89.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.89.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.90.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.90.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.90.1 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.90.1' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.90.2 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.90.2' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.91.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.91.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.92.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.92.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.92.1 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.92.1' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.93.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.93.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.93.1 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.93.1' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.94.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.94.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.94.1 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.94.1' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.95.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.95.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  t('v2.96.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.96.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
  { const oz = JOKES.find(j => j.key === 'OZONE'); t('v2.96.0 오존수: 히든 슬라임 · 재료 물 1 + 전기 1 + 산소 2 + 질소 1 · 세정 능력 · 필살기 배정 · 그림', !!oz && oz.need.WATER === 1 && oz.need.ELEC === 1 && oz.need.O === 2 && oz.need.N === 1 && oz.fx.purify === 0.4 && (await import('../src/data.js')).ULT_ASSIGN.OZONE === 'rescue' && existsSync(new URL('../assets/slime_OZONE.png', import.meta.url)) && existsSync(new URL('../assets/hint/slime_OZONE.png', import.meta.url))); }
  { const { validGrant } = await import('../src/online.js');
    const ok = validGrant({ recipes: { OZONE: true }, memo: 'x' }), bad = validGrant({ recipes: { NOPE: true } }), none = validGrant({ recipes: { OZONE: false } });
    t('v2.97.0 운영자 비밀 슬라임 지급: 유효한 키만 통과 · 알 수 없는 키/빈 선택 거부', ok.ok && ok.grant.recipes.OZONE === true && !bad.ok && !none.ok); }
  { // v2.98.0 슬라임 사용 현황 수집
    const g = cg(11); g.catalysts = 6; put(g, 'H', 0, 0, 0); put(g, 'H', 1, 0, 0); put(g, 'O', 2, 0, 0);
    combine(g, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }]);
    put(g, 'C', 3, 0, 0); put(g, 'N', 4, 0, 0); put(g, 'U', 0, 1, 0);
    combine(g, [{ x: 3, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }]);   // 혼합물은 세지 않음
    t('v2.98.0 판 집계: 조합 결과만 센다 (혼합물 제외)', g.made?.H2O === 1 && Object.keys(g.made).length === 1);
    const m = cg(3); for (const x of [0, 1, 2]) for (let i = 0; i < 5; i++) put(m, 'Fe', x, 2, 0); m.round = CFG.MEGA_ROUND;
    makeMega(m, [{ x: 1, y: 2, z: 0 }, { x: 0, y: 2, z: 0 }, { x: 2, y: 2, z: 0 }]);
    t('v2.98.0 판 집계: 메가 생성도 센다 (키 FeM)', m.made?.FeM === 1);
    const back = ENG.restoreGame(ENG.serializeGame(m));
    t('v2.98.0 판 집계: 저장·복원에도 유지, 옛 저장(집계 없음)도 안전', back.made?.FeM === 1 && (() => { const o = JSON.parse(ENG.serializeGame(m)); delete o.made; const r = ENG.restoreGame(o); ENG.tallyMade(r, 'X'); return r.made.X === 1; })());
    const p = META.newProfile();
    META.tallyUse(p, { H2O: 2, FeM: 1, 'bad key': 5, '': 3, NEG: -4 }); META.tallyUse(p, { H2O: 1 });
    t('v2.98.0 프로필 집계: 합산 · 잘못된 키와 음수 거부 · 판 수', p.use.H2O === 3 && p.use.FeM === 1 && Object.keys(p.use).length === 2 && p.useRuns === 2);
    const q = META.newProfile(); META.tallyUse(q, Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['K' + i, i + 1])));
    t('v2.98.0 프로필 집계: 키 수 상한', Object.keys(q.use).length <= META.USE_MAX_KEYS);
    const us = META.useString(p, 40), back2 = META.parseUse(us);
    t('v2.98.0 전송 문자열: 많이 쓴 순서 · 되읽기 일치', us === 'H2O:3,FeM:1' && back2.H2O === 3 && back2.FeM === 1 && Object.keys(META.parseUse('x:1,y:abc,:3,z z:2')).join() === 'x');
    const st = ON.statsOf({ gold: 1, crystals: 1, stones: 1, towerBest: 1, deckStr: 'FIRE,ELEC,O,H,C,N,Fe,He', useStr: us, useRuns: 2 });
    t('v2.98.0 stats: 덱 · 사용 문자열 포함, 길이 제한', st.deck === 'FIRE,ELEC,O,H,C,N,Fe,He' && st.use === us && st.useRuns === 2 && ON.statsOf({ gold: 1, crystals: 1, stones: 1, towerBest: 1, useStr: 'a'.repeat(900) }).use.length === 600);
    t('v2.98.0 기본 프로필: use 비어 있음', Object.keys(META.newProfile().use).length === 0 && META.newProfile().useRuns === 0); } 
  { // v2.99.0 구덩이 두 층 (슬라임층 + 메가층)
    const mk = on => { const s = cg(5); for (const x of [0, 1, 2]) for (let i = 0; i < 5; i++) put(s, 'Fe', x, 2, 0);
      s.round = CFG.MEGA_ROUND; makeMega(s, [{ x: 1, y: 2, z: 0 }, { x: 0, y: 2, z: 0 }, { x: 2, y: 2, z: 0 }]);
      s.queue = []; s.phase = 'run'; s.spawnList = []; s.dropAcc = -1e9; s.mods = { ...s.mods, pitMega: on ? 25 : 0 };
      const m = s.megas[0]; m.atk = 10; m.sealed = 0; m.maxhp = m.hp = 1e12;
      const cx = m.zx + 1, cy = m.zy + 1, idx = PATH.findIndex(q => q[0] === cx && q[1] === cy);
      put(s, 'H', cx, cy, 0); const sl = getCell(s, cx, cy, 0); sl.atk = 1e6; sl.maxhp = sl.hp = 1e12; sl.status = [];
      const mkg = at => { const g = ENG.__makeGoblinForTest(s, 'normal'); g.maxhp = g.hp = 1e12; g.atk = 0; g.idx = at; g.hold = 0; return g; };
      const gA = mkg(idx - 1), gB = mkg(idx - 1); s.goblins = [gA, gB];   // 같은 칸에서 나란히 도착
      return { s, m, idx, gA, gB, run: n => { for (let i = 0; i < n; i++) { step(s); s.phase = 'run'; } } }; };
    const off = mk(false); off.run(1);
    t('v2.99.0 두 층 꺼짐: 메가 구역도 칸마다 1마리 (뒤따르는 고블린은 통과)', off.gA.pit && off.gA.pl === 's' && !off.gB.pit && off.gB.idx === off.idx);
    const on = mk(true); on.run(1);
    t('v2.99.0 두 층 켜짐: 두 번째 고블린은 메가층에 빠진다', on.gA.pit && on.gA.pl === 's' && on.gB.pit && on.gB.pl === 'm' && on.gB.idx === on.idx);
    CFG.PIT_M_SHARE = false;
    const a0 = on.gA.hp, b0 = on.gB.hp; on.run(3);
    t('v2.99.0 메가층 고블린은 슬라임과 싸우지 않고 메가만 상대 (공유 끔: 슬라임층은 슬라임+메가)', (a0 - on.gA.hp) > 1e5 && (b0 - on.gB.hp) > 0 && (b0 - on.gB.hp) < 1e5);
    CFG.PIT_M_SHARE = true;
    { // v2.100.0 반반: 기본값 = 공유 + 나눔
      t('v2.100.0 기본값: 메가층 공유 · 반반 켜짐', CFG.PIT_M_SHARE === true && CFG.PIT_SPLIT === true);
      const sp = mk(true); sp.run(1); sp.gA.atk = 100; sp.gB.atk = 100; const sl = getCell(sp.s, PATH[sp.idx][0], PATH[sp.idx][1], 0); sl.atk = 1000; sl.def = 0; sl.maxhp = sl.hp = 1e9; sl.fx = {}; sl.status = [];
      sp.s.megas[0].atk = 0; sp.s.megas[0].fx = {};
      const ha = sp.gA.hp, hb = sp.gB.hp, sh = sl.hp; sp.run(1);
      const da = ha - sp.gA.hp, db = hb - sp.gB.hp;
      CFG.PIT_SPLIT = false; const un = mk(true); un.run(1); un.gA.atk = 100; un.gB.atk = 100; const sl2 = getCell(un.s, PATH[un.idx][0], PATH[un.idx][1], 0); sl2.atk = 1000; sl2.def = 0; sl2.maxhp = sl2.hp = 1e9; sl2.fx = {}; sl2.status = []; un.s.megas[0].atk = 0; un.s.megas[0].fx = {};
      const ua = un.gA.hp, ub = un.gB.hp, ush = sl2.hp; un.run(1); CFG.PIT_SPLIT = true;
      t('v2.100.0 반반: 두 고블린이 슬라임에게 각각 절반씩 맞는다', da > 0 && db > 0 && Math.abs(da - db) <= 2 && Math.abs((ua - un.gA.hp) - 2 * da) <= 4);
      t('v2.100.0 반반: 슬라임이 받는 피해는 한 마리와 싸울 때와 같다 (나눔 끔 = 2배)', (sh - sl.hp) > 0 && Math.abs((ush - sl2.hp) - 2 * (sh - sl.hp)) <= 4);
    }
    on.s.megas = []; on.run(1);
    t('v2.99.0 메가가 사라지면 메가층 고블린은 풀려나 계속 걷는다', !on.gB.pit);
    // 메가 구역 밖 칸 · 입구 N칸 밖은 메가층이 없다
    const out = mk(true); const [ox, oy] = [4, 0], oi = PATH.findIndex(q => q[0] === ox && q[1] === oy);
    put(out.s, 'H', ox, oy, 0); const sl2 = getCell(out.s, ox, oy, 0); sl2.atk = 0; sl2.maxhp = sl2.hp = 1e12;
    const h1 = ENG.__makeGoblinForTest(out.s, 'normal'), h2 = ENG.__makeGoblinForTest(out.s, 'normal');
    for (const h of [h1, h2]) { h.maxhp = h.hp = 1e12; h.atk = 0; h.hold = 0; } h1.idx = oi - 1; h2.idx = oi - 1; out.s.goblins = [h1, h2]; out.run(1);
    t('v2.99.0 메가 구역 밖 칸에는 메가층이 없다 (일반 칸은 기존과 동일)', h1.pit && h1.pl === 's' && !h2.pit);
    const lim = mk(true); lim.s.mods.pitMega = lim.idx; lim.run(1);
    t('v2.99.0 개방 범위(입구에서 N칸) 밖의 칸은 메가층이 없다', lim.gA.pit && !lim.gB.pit);
    { // v2.100.0 구덩이 확장 (연구)
      const p = META.newProfile(); const none = () => false, upto = n => id => id <= n;
      t('v2.100.0 새 프로필: Lv0 · 열린 칸 0 · modsOf.pitMega 0', META.pitLv(p) === 0 && META.pitCells(p) === 0 && META.modsOf(p).pitMega === 0);
      p.crystals = 1e6;
      t('v2.100.0 챕터 6 미클리어면 구매 불가 (결정 그대로)', !META.buyPit(p, upto(5)).ok && p.crystals === 1e6 && META.pitNext(p, upto(5)).locked);
      const r1 = META.buyPit(p, upto(6));
      t('v2.100.0 챕터 6 클리어 → Lv1 · 💎200 · 입구 5칸', r1.ok && META.pitLv(p) === 1 && p.crystals === 1e6 - 200 && META.modsOf(p).pitMega === 5);
      t('v2.100.0 Lv2는 챕터 7 필요', !META.buyPit(p, upto(6)).ok && META.buyPit(p, upto(7)).ok && META.pitCells(p) === 10 && p.crystals === 1e6 - 700);
      for (const n of [8, 9, 10]) META.buyPit(p, upto(n));
      t('v2.100.0 Lv5 = 25칸 · 총 💎12,850 · 최대 이후 구매 불가', META.pitLv(p) === 5 && META.pitCells(p) === 25 && p.crystals === 1e6 - 12850 && !META.buyPit(p, upto(10)).ok && META.pitNext(p, upto(10)) === null);
      const q = META.newProfile(); q.crystals = 100; t('v2.100.0 결정 부족이면 구매 불가', !META.buyPit(q, upto(10)).ok && META.pitLv(q) === 0);
      const st = { v: 1 }; const mem = { getItem: () => JSON.stringify({ v: 1, pitLv: 99 }), setItem() {} };
      t('v2.100.0 저장된 pitLv는 0~5로 보정', META.loadProfile(mem).pitLv === 5 && META.loadProfile({ getItem: () => JSON.stringify({ v: 1, pitLv: -3 }) }).pitLv === 0);
      const pz = META.newProfile(); pz.pitLv = 3; pz.stones = 0; pz.towerBest = 100; META.prestige(pz); t('v2.100.0 환생해도 구덩이 확장 유지', META.pitLv(pz) === 3);
      const rg = createGame(3, { raid: 'king', mods: { pitMega: 25 }, knownJokes: [] }); t('v2.100.0 레이드는 구덩이 확장 제외', (rg.mods.pitMega || 0) === 25 && ENG.__pitCellsForTest(rg) === 0 && ENG.__pitCellsForTest(createGame(3, { mods: { pitMega: 25 }, knownJokes: [] })) === 25);
    }
    t('v2.99.0 기본값은 꺼짐 (CFG.PIT_MEGA 0)', CFG.PIT_MEGA === 0 && (cg(1).mods.pitMega ?? 0) === 0); }
  { // v2.106.0 ⏩ 배속 이용권
    const M = META, now = 1e12, p = M.newProfile();
    t('v2.106.0 이용권 없음: 1·2·3만', JSON.stringify(M.allowedSpeeds(p, now)) === '[1,2,3]' && M.speedMaxTier(p, now) === 0);
    p.gold = 100000000;
    const r = M.buySpeedPass(p, 10, 'day', now);
    t('v2.106.0 ×10 1일: 5,000,000 차감 · 1,2,3,5,10 순환', r.ok && p.gold === 95000000 && JSON.stringify(M.allowedSpeeds(p, now + 1000)) === '[1,2,3,5,10]');
    t('v2.106.0 만료되면 다시 3까지', JSON.stringify(M.allowedSpeeds(p, now + 86400000 + 1)) === '[1,2,3]' && M.clampSpeed(p, 10, now + 86400000 + 1) === 3);
    p.gold = 200000000;
    const r2 = M.buySpeedPass(p, 10, 'week', now + 1000);
    t('v2.106.0 같은 등급 재구매: 남은 기간 뒤로 이어서 늘어남 · 25,000,000 차감', r2.ok && M.speedUntil(p, 10) === now + 86400000 + 7 * 86400000 && p.gold === 175000000);
    const q = M.newProfile(); q.gold = 1000;
    const rb = M.buySpeedPass(q, 5, 'day', now);
    t('v2.106.0 골드 부족이면 구매 거부 · 골드 그대로', !rb.ok && q.gold === 1000 && M.speedUntil(q, 5) === 0);
    t('v2.112.0 가격표: ×5 2M/10M · ×10 5M/25M · 상위 등급 없음', M.SPEED_PASS_PRICE[5].day === 2e6 && M.SPEED_PASS_PRICE[5].week === 1e7 && M.SPEED_PASS_PRICE[10].day === 5e6 && M.SPEED_PASS_PRICE[10].week === 2.5e7 && !M.SPEED_PASS_PRICE[20] && M.SPEED_TIERS.join() === '5,10');
    const h = M.newProfile(); h.gold = 1e9; M.buySpeedPass(h, 10, 'week', now);
    t('v2.112.0 ×10 보유: 1,2,3,5,10 (하위 등급 포함) · 최대 ×10', JSON.stringify(M.allowedSpeeds(h, now + 1)) === '[1,2,3,5,10]' && M.clampSpeed(h, 100, now + 1) === 10 && M.clampSpeed(h, 7, now + 1) === 5);
    t('v2.112.0 저장 정리: 만료 · 비정상 제거, 예전 ×20 · ×50 · ×100은 만료일까지 그대로 유지', JSON.stringify(M.sanitizeSpeedPass({ 5: now - 1, 10: 'x', 20: now + 5000, 50: now + 9000, 100: now + 999 * 86400000 }, now)) === JSON.stringify({ 20: now + 5000, 50: now + 9000 }));
    const lg = M.newProfile(); lg.speedPass = { 50: now + 86400000 };
    t('v2.112.0 기존 ×50 보유자: 만료 전까지 1,2,3,5,10,20,50 · 만료 후 3까지 · 새로 구매 불가', JSON.stringify(M.allowedSpeeds(lg, now + 1)) === '[1,2,3,5,10,20,50]' && M.clampSpeed(lg, 50, now + 1) === 50 && JSON.stringify(M.allowedSpeeds(lg, now + 86400000 + 1)) === '[1,2,3]' && !M.buySpeedPass((lg.gold = 1e9, lg), 50, 'day', now).ok);
  }
  { // v2.105.2 🔑 비밀번호 변경
    const realFetch = globalThis.fetch, seen = [];
    globalThis.fetch = async (url, o = {}) => {
      const u = String(url), body = o.body ? JSON.parse(o.body) : {}; seen.push({ u, body });
      const ok = b => ({ ok: true, status: 200, json: async () => b, text: async () => JSON.stringify(b) });
      if (u.includes('accounts:signInWithPassword')) return body.password === 'oldpass' ? ok({ idToken: 'T1', refreshToken: 'R1', localId: 'u9', expiresIn: '3600' }) : { ok: false, status: 400, json: async () => ({ error: { message: 'INVALID_LOGIN_CREDENTIALS' } }), text: async () => '' };
      if (u.includes('accounts:update')) return ok({ idToken: 'T2', refreshToken: 'R2', localId: 'u9', expiresIn: '3600' });
      return ok({});
    };
    const acc = { uid: 'u9', nick: 'KHJ', idToken: 'x', refreshToken: 'r', exp: 0, submitted: 3 };
    try {
      t('v2.105.2 비밀번호 변경: 새 비밀번호가 짧으면 거부 (서버 호출 없음)', !(await ON.changePassword(acc, 'oldpass', '12345')).ok && seen.length === 0);
      t('v2.105.2 비밀번호 변경: 현재와 같으면 거부', !(await ON.changePassword(acc, 'oldpass', 'oldpass')).ok);
      t('v2.105.2 비밀번호 변경: 현재 비밀번호가 틀리면 거부 · 갱신 요청 없음', !(await ON.changePassword(acc, 'wrong1', 'newpass1')).ok && !seen.some(s => s.u.includes('accounts:update')));
      const r = await ON.changePassword(acc, 'oldpass', 'newpass1');
      const up = seen.find(s => s.u.includes('accounts:update'));
      t('v2.105.2 비밀번호 변경: 성공 → 새 토큰 · uid/닉네임/기록 유지', r.ok && r.account.idToken === 'T2' && r.account.refreshToken === 'R2' && r.account.uid === 'u9' && r.account.nick === 'KHJ' && r.account.submitted === 3 && up.body.password === 'newpass1' && up.body.idToken === 'T1');
      t('v2.105.2 비밀번호 변경: 로그인 없이는 거부', !(await ON.changePassword(null, 'a', 'newpass1')).ok);
    } finally { globalThis.fetch = realFetch; }
  }
  { // v2.105.1 ☁ 운영자: 플레이어 저장 확인 (읽기 전용)
    const realFetch = globalThis.fetch, calls = [], db = { 'saves/u1': { v: 1, at: 1764590000000, json: JSON.stringify({ v: 1, prof: { gold: 777, towerBest: 12 }, unlocked: '4', best: { 1: '11' } }) }, 'saves/u3': { v: 1, at: 5, json: '{broken' } };
    globalThis.fetch = async (url, o = {}) => { const path = String(url).split('.firebasedatabase.app/')[1]?.split('.json')[0]; calls.push(o.method || 'GET'); return { ok: true, status: 200, json: async () => db[path] ?? null, text: async () => '' }; };
    const acc = { uid: 'adm', idToken: 'x', exp: Date.now() + 3e6 };
    try {
      const r1 = await ON.fetchSaveAdmin(acc, 'u1'), r2 = await ON.fetchSaveAdmin(acc, 'u2'), r3 = await ON.fetchSaveAdmin(acc, 'u3');
      t('v2.105.1 저장 확인: 저장 있음 → 내용 · 시각 · 크기', r1.ok && !r1.empty && r1.data.prof.gold === 777 && r1.at === 1764590000000 && r1.size > 0);
      t('v2.105.1 저장 확인: 저장 없음 → empty', r2.ok && r2.empty === true);
      t('v2.105.1 저장 확인: 손상된 JSON → 오류 (원본은 보존)', !r3.ok && r3.raw === '{broken');
      t('v2.105.1 저장 확인은 읽기 전용 (GET만)', calls.every(m => m === 'GET'));
    } finally { globalThis.fetch = realFetch; }
  }
  { // v2.104.3 🎯 운영자: 오늘의 미션 클리어 처리
    const p = META.newProfile(), D = 20010;
    const r1 = META.questForceClear(p, D);
    t('v2.104.3 미션 강제 클리어: 별 1 · 박스 1 · 완료', r1.ok && r1.box && p.quest.done && p.quest.stamps === 1 && p.quest.boxes === 1);
    const r2 = META.questForceClear(p, D);
    t('v2.104.3 이미 완료면 무시 (별 중복 없음)', !r2.ok && r2.already && p.quest.stamps === 1 && p.quest.boxes === 1);
    const q = META.newProfile(); META.questState(q, D); q.quest.stamps = 5;
    const r3 = META.questForceClear(q, D);
    t('v2.104.3 주 5개 상한: 완료는 되지만 박스 없음', r3.ok && !r3.box && q.quest.done && q.quest.boxes === 0);
    t('v2.104.3 우편에 quest 보존', META.sanitizeMail([{ id: 'q', at: 1, quest: true }])[0].quest === true);
    t('v2.104.3 지급 검증: quest 만으로도 유효', ON.validGrant({ quest: true }).ok && ON.validGrant({ quest: true }).grant.quest === true && !ON.validGrant({}).ok);
  }
  { // v2.104.0 📮 우체통
    const p = META.newProfile(); t('v2.104.0 새 프로필: 우체통 비어 있음', Array.isArray(p.mail) && p.mail.length === 0);
    t('v2.104.0 addMail: 지급 한 건이 우편 한 통으로 쌓임', META.addMail(p, { gold: 500, crystals: 3, memo: '점검 보상', at: 1700000000000 }) && p.mail.length === 1 && p.mail[0].gold === 500 && p.mail[0].memo === '점검 보상');
    t('v2.104.0 addMail: 같은 지급(at)은 중복으로 쌓이지 않음', !META.addMail(p, { gold: 500, at: 1700000000000 }) && p.mail.length === 1);
    META.addMail(p, { stones: 5, recipes: { BARB: true }, titles: { t50: 2 }, at: 1700000100000 });
    t('v2.104.0 레시피 · 칭호도 우편에 보관', p.mail.length === 2 && p.mail[1].recipes.BARB === true && p.mail[1].titles.t50 === 2);
    t('v2.104.0 sanitizeMail: 잘못된 항목 제거 · 값 상한', META.sanitizeMail([null, 5, { id: 'x' }, { id: 'a', at: 1, gold: 9e12, memo: 'm'.repeat(500) }]).length === 1 && META.sanitizeMail([{ id: 'a', at: 1, gold: 9e12, memo: 'm'.repeat(500) }])[0].gold === 1e9 && META.sanitizeMail([{ id: 'a', at: 1, memo: 'm'.repeat(500) }])[0].memo.length === 120);
    const many = []; for (let i = 1; i <= 130; i++) many.push({ id: 'm' + i, at: i, gold: 1 });
    t('v2.104.0 우편은 최대 100통 (오래된 것부터 밀림)', META.sanitizeMail(many).length === META.MAIL_MAX && META.sanitizeMail(many)[0].id === 'm31');
    const store = { getItem: () => JSON.stringify({ v: 1, mail: [{ id: 'z', at: 5, gold: 7 }, 'bad'] }), setItem() {} };
    t('v2.104.0 저장된 우편은 불러올 때 정리됨', META.loadProfile(store).mail.length === 1 && META.loadProfile(store).mail[0].gold === 7);
  }
  { // v2.101.0 방벽 슬라임 5종
    const J = (s, key, x, y) => ENG.__putJokeForTest(s, key, x, y, 1);
    const { ULT_ASSIGN } = await import('../src/data.js');
    const defs = ['BARB', 'CONC', 'BULK', 'BWALL', 'GATE'].map(k => JOKES.find(j => j.key === k));
    t('v2.101.0 방벽 5종 등록 · 그림 · 힌트 그림 · 필살기 배정', defs.every(j => j && ULT_ASSIGN[j.key] && existsSync(new URL(`../assets/slime_${j.key}.png`, import.meta.url)) && existsSync(new URL(`../assets/hint/slime_${j.key}.png`, import.meta.url))));
    t('v2.101.0 방벽 레시피는 서로 · 기존과 겹치지 않음', (() => { const sig = n => Object.entries(n).sort().map(([k, v]) => k + v).join(','); const all = JOKES.map(j => sig(j.need)); return new Set(all).size === all.length; })());
    const mkShare = withConc => { const s = cg(21); s.round = 1; put(s, 'H', 2, 2, 0); if (withConc) J(s, 'CONC', 3, 2); const h = getCell(s, 2, 2, 0); h.maxhp = h.hp = 1e6; h.def = 0; h.status = [];
      const c = withConc ? getCell(s, 3, 2, 0) : null; if (c) { c.maxhp = c.hp = 1e6; c.def = 0; }
      const idx = PATH.findIndex(q => q[0] === 2 && q[1] === 2); const g = ENG.__makeGoblinForTest(s, 'normal'); g.maxhp = g.hp = 1e12; g.atk = 1000; g.idx = idx; g.pit = true; g.pl = 's'; g.hold = 0; s.goblins = [g]; s.queue = []; s.phase = 'run'; s.spawnList = []; s.dropAcc = -1e9; h.atk = 0;
      step(s); return { h, c, loss: 1e6 - h.hp, cLoss: c ? 1e6 - c.hp : 0 }; };
    const sA = mkShare(false), sB = mkShare(true);
    t('v2.101.0 콘크리트: 이웃이 받는 피해의 25%를 대신 받는다', sA.loss > 0 && sB.cLoss > 0 && Math.abs(sB.cLoss / sA.loss - 0.25) < 0.03 && Math.abs((sB.loss + sB.cLoss) - sA.loss) <= 2);
    { const s = cg(22); put(s, 'H', 2, 2, 0); const h = getCell(s, 2, 2, 0); const b = J(s, 'BULK', 3, 2); s.tick = 100;
      h.hp = 0; const r1 = ENG.__removeSlimeForTest(s, h); t('v2.101.0 비상 격벽: 첫 치명타는 체력 1로 버틴다', r1 === false && h.hp === 1 && getCell(s, 2, 2, 0) === h);
      h.hp = 0; const r2 = ENG.__removeSlimeForTest(s, h); t('v2.101.0 비상 격벽: 재사용 대기 중에는 쓰러진다', r2 === true && !getCell(s, 2, 2, 0));
      put(s, 'H', 2, 2, 0); const h2 = getCell(s, 2, 2, 0); s.tick = 100 + b.fx.lastStand; h2.hp = 0; t('v2.101.0 비상 격벽: 30초 뒤에는 다시 버틴다', ENG.__removeSlimeForTest(s, h2) === false && h2.hp === 1); }
    const walk = withGate => { const s = cg(23); s.round = 1; if (withGate) J(s, 'GATE', 2, 2); s.queue = []; s.phase = 'run'; s.spawnList = []; s.dropAcc = -1e9;
      const g = ENG.__makeGoblinForTest(s, 'normal'); g.spd = 1; g.maxhp = g.hp = 1e12; g.atk = 0; g.idx = 0; s.goblins = [g]; for (let i = 0; i < 10; i++) { step(s); s.phase = 'run'; } return g.idx; };
    t('v2.101.0 차단기: 지나가는 고블린이 느려진다', walk(true) < walk(false));
    // 방파제(v2.102.0 재설계): 이웃 칸에 갇힌 고블린이 받는 피해 +25%
    const hitLoss = withB => { const s = cg(24); s.round = 1; put(s, 'H', 2, 2, 0); if (withB) J(s, 'BWALL', 3, 2); const h = getCell(s, 2, 2, 0); h.maxhp = h.hp = 1e9; h.def = 0; h.status = []; h.atk = 500; h.sealed = 0;
      const idx = PATH.findIndex(q => q[0] === 2 && q[1] === 2); const g = ENG.__makeGoblinForTest(s, 'normal'); g.maxhp = g.hp = 1e9; g.def = 0; g.atk = 0; g.idx = idx; g.pit = true; g.pl = 's'; g.hold = 0; s.goblins = [g]; s.queue = []; s.phase = 'run'; s.spawnList = []; s.dropAcc = -1e9;
      step(s); return 1e9 - g.hp; };
    const l0 = hitLoss(false), l1 = hitLoss(true);
    t('v2.102.0 방파제: 이웃 칸에 갇힌 고블린이 받는 피해 +25%', l0 > 0 && Math.abs(l1 / l0 - 1.25) < 0.03);
    { // v2.103.0 방벽 메가 계승: 같은 효과가 메가 구역(3×3) 전체에 적용
      const mkM = (key, seed) => { const s = cg(seed); s.round = CFG.MEGA_ROUND; s.mods.pitMega = 0; for (const [x, y] of [[1, 4], [2, 4], [3, 4]]) ENG.__putJokeForTest(s, key, x, y, 5);
        const r = makeMega(s, [1, 2, 3].map(x => ({ x, y: 4, z: 0 }))); const m = s.megas[0]; m.atk = 0; m.maxhp = m.hp = 1e9; m.sealed = 0;
        put(s, 'H', 1, 3, 0); const h = getCell(s, 1, 3, 0); h.maxhp = h.hp = 1e9; h.def = 0; h.atk = 0; h.status = []; h.sealed = 0;
        const idx = PATH.findIndex(q => q[0] === 1 && q[1] === 3); const g = ENG.__makeGoblinForTest(s, 'normal'); g.maxhp = g.hp = 1e9; g.def = 0; g.atk = 500; g.idx = idx; g.pit = true; g.pl = 's'; g.hold = 0;
        s.goblins = [g]; s.queue = []; s.phase = 'run'; s.spawnList = []; s.dropAcc = -1e9; return { s, m, h, g, ok: r.ok }; };
      const ex = mkM('BWALL', 31); step(ex.s); t('v2.103.0 방파제 메가: 구역 안 고블린 노출', ex.ok && ex.g.exposeT >= ex.s.tick && ex.g.exposeAmt === 0.25);
      const sh = mkM('CONC', 32); step(sh.s); t('v2.103.0 콘크리트 메가: 구역 안 슬라임이 받는 피해를 메가가 대신 받음', sh.ok && sh.m.hp < 1e9 && sh.h.hp < 1e9 && Math.abs((1e9 - sh.m.hp) / (1e9 - sh.h.hp + 1e9 - sh.m.hp) - 0.25) < 0.04);
      const ls = mkM('BULK', 33); ls.s.tick = 50; ls.h.hp = 0; const a1 = ENG.__removeSlimeForTest(ls.s, ls.h); ls.m.hp = 0; ls.s.tick = 100; const m1 = ENG.__megaDownForTest(ls.s, ls.m), hp1 = ls.m.hp; ls.m.hp = 0; const m2 = ENG.__megaDownForTest(ls.s, ls.m);
      t('v2.103.0 비상 격벽 메가: 구역 안 슬라임 · 자신 모두 한 번 버팀, 대기 중에는 파괴', ls.ok && a1 === false && ls.h.hp === 1 && m1 === false && hp1 === 1 && m2 === true && !ls.s.megas.length);
      const walkG = withM => { const s = cg(34); s.round = CFG.MEGA_ROUND; s.mods.pitMega = 0; if (withM) { for (const [x, y] of [[1, 4], [2, 4], [3, 4]]) ENG.__putJokeForTest(s, 'GATE', x, y, 5); makeMega(s, [1, 2, 3].map(x => ({ x, y: 4, z: 0 }))); s.megas[0].zx = 0; s.megas[0].zy = 0; s.megas[0].atk = 0; }
        s.queue = []; s.phase = 'run'; s.spawnList = []; s.dropAcc = -1e9; const g = ENG.__makeGoblinForTest(s, 'normal'); g.spd = 1; g.maxhp = g.hp = 1e12; g.atk = 0; g.idx = 0; g.broke = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1 }; s.goblins = [g]; for (let i = 0; i < 6; i++) { step(s); s.phase = 'run'; } return g.idx; };
      t('v2.103.0 차단기 메가: 구역 안을 걷는 고블린이 느려진다', walkG(true) < walkG(false));
    }
  }
  { const g = createGame(5, { intro: 1, mods: {}, knownJokes: [] }); let n = 0; const posList = () => ENG.PATH.map(([x, y]) => ({ x, y, z: 0 }));
    while (g.phase !== 'won' && g.phase !== 'over' && n++ < 3000) { step(g); for (const p of posList()) if (g.cells[0][p.y][p.x] && ENG.mergeToNearest(g, p).ok) break; }
    t('v2.95.0 입문 1: 더블탭 합치기로 Lv5를 만들면 클리어', g.phase === 'won' && g.ch.goal[0][0] === 'maxlv' && (g.ip.maxlv || 0) >= 1); }
  { const c3 = INTRO_STAGES_TEXT(); t('v2.95.0 입문 3: 메가 2마리 · 입문 2 예시 안내', /goal: \[\['mega', 2\]\]/.test(c3) && /나오는 슬라임은 판마다 달라요/.test(c3)); }
  { const b = readFileSync(new URL('../assets/slime_TIFOIL.png', import.meta.url)); t('v2.94.1 은박지(TIFOIL) 그림: 176×144 PNG', b.readUInt32BE(16) === 176 && b.readUInt32BE(20) === 144); }
  { const keys = ['SANDSTORM', 'LILI', 'LiOH', 'LION', 'TOXICICE', 'UO2', 'ORE', 'PERMAFROST', 'PLASMA', 'NOON', 'GAMMA', 'NACHO', 'LEAK'];
    t('v2.94.0 새 슬라임 그림 13종: 176×144 PNG', keys.every(k => { const b = readFileSync(new URL(`../assets/slime_${k}.png`, import.meta.url)); return b.readUInt32BE(16) === 176 && b.readUInt32BE(20) === 144; })); }
  { const g = createGame(81, { chapter: 5, raid: 'shield', mods: {}, deck: ['U'] }); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.autoField = false;
    for (let i = 0; i < 5; i++) put(g, 'U', 2, 2, 0); g.prepLeft = 1; const sl = () => g.cells[0][2][2]; const hp0 = sl()?.hp; for (let i = 0; i < 40; i++) step(g);
    t('v2.93.1 철벽 방패 레이드: 방사성 슬라임도 체력을 잃지 않음', !!sl() && sl().hp === hp0 && g.tank.dmg > 0); }
  { const bgs = 'forest volcano snow swamp castle desert plateau sea ruins emperor tower grass meadow sakura'.split(' '), swt = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
    t('v2.93.0 배경 그림 14종 파일 · 서비스 워커 캐시 등록', bgs.every(n => existsSync(new URL(`../assets/bg_${n}.webp`, import.meta.url)) && swt.includes(`bg_${n}.webp`))); }
  t('v2.92.1 입문: 최대 Lv5를 처음부터 안내', /최대 Lv5/.test(INTRO_STAGES_TEXT()) && CFG.MAX_LV === 5);
  { const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8'), js = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    t('v2.92.0 입문 팝업: 3단계 예시 애니메이션 · 시작 시 팝업 · 재도전은 생략', ['d1', 'd2', 'd3'].every(k => css.includes('.' + k + ' ')) && /showIntroStage\(n\)/.test(js) && /newIntro\(n, true\)/.test(js)); }
  { const pl = { mods: {}, deck: ['Fe', 'Ca', 'F', 'Na'] }; const dps = ENG.tankDps(pl.mods, pl.deck);
    const hpOf = sc => { const g = createGame(3, { chapter: 5, raid: 'giant', mods: pl.mods, deck: pl.deck, raidScale: sc }); g.prepLeft = 1; let n = 0, b; while (!(b = g.goblins.find(o => o.type === 'giant')) && n++ < 400) step(g); return b?.maxhp; };
    t('v2.91.0 탱커 딜량 > 0', dps > 0);
    t('v2.189.0 레이드 보스 체력: 탱커 1등 딜이면 기준 체력 그대로', hpOf({ hp: 1, spd: 1, dps: CFG.RAID_TOP.dps }) === CFG.RAID_TOP.hp.giant);
    t('v2.189.0 레이드 보스 체력: 딜이 셀수록 체력은 높고, 체력 ÷ 딜은 줄어 더 빨리 잡음 (초보 구간은 같은 비율)', ['king', 'giant', 'glutton'].every(b => { const D = [500, 5000, 34000, 1e5, 675000, 3272000, 9e6], H = D.map(d => ENG.raidTopHp(b, d)), q = D.map((d, i) => H[i] / d); return H.every((h, i) => !i || h > H[i - 1]) && q.every((x, i) => !i || (i <= 2 ? Math.abs(x / q[0] - 1) < 0.01 : x < q[i - 1])); }));
    t('v2.189.0 레이드 보스 체력: 잘못된 딜 값에도 1 이상', [0, -5, NaN, undefined].every(d => ENG.raidTopHp('king', d) >= 1));
    t('v2.91.0 dps 없으면(시즌 1) 기존 체력 방식 유지', hpOf({ hp: 1, spd: 1 }) !== hpOf({ hp: 1, spd: 1, dps: 1000 })); }
  { const g = createGame(77, { chapter: 5, raid: 'shield', mods: {}, deck: ['Fe'] }); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.autoField = false;
    const lv5 = (x, y) => { for (let i = 0; i < 5; i++) put(g, 'Fe', x, y, 0); }; [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2]].forEach(([x, y]) => lv5(x, y)); g.prepLeft = 1;
    const n0 = g.cells.flat(2).filter(Boolean).length; for (let i = 0; i < 120; i++) step(g);
    t('v2.90.2 철벽 방패는 공격하지 않음: 슬라임이 쓰러지지 않고 피해만 쌓임', !CFG.RAID_TANK_HARM && g.cells.flat(2).filter(Boolean).length === n0 && g.tank.dmg > 0); }
  { const g = createGame(78, { chapter: 5, raid: 'shield', mods: {}, deck: ['Fe'] }); g.autoField = false; g.prepLeft = 1; const seen = new Set(); let ok = true;
    for (let i = 0; i < 120; i++) { step(g); const b = g.goblins.find(o => o.type === 'shield'); if (b) { const [x, y] = ENG.PATH[b.idx]; seen.add(b.idx); if (x < 1 || x > 3 || y < 1 || y > 3) ok = false; } }
    t('v2.90.0 철벽 방패는 3×3 전장 안에서만 돌아다님 (여러 칸 이동)', ok && seen.size >= 4); }
  { const mk = () => { const g = createGame(77, { chapter: 5, raid: 'shield', mods: {}, deck: ['Fe'] }); g.cells.forEach(f => f.forEach(r => r.fill(null))); g.queue = []; g.autoField = false; return g; };
    const lv5 = (g, x, y) => { for (let i = 0; i < 5; i++) put(g, 'Fe', x, y, 0); };
    const run = (g, n) => { for (let i = 0; i < n; i++) step(g); const b = g.goblins.find(o => o.type === 'shield'); return b; };
    { const g = mk(); g.prepLeft = 1; const b = run(g, 3);
      t('v2.89.0 탱커 레이드: 보스는 3×3 전장 안에 있음 · 경로는 5×5 전체', g.tank && b && (([x, y]) => x >= 1 && x <= 3 && y >= 1 && y <= 3)(ENG.PATH[b.idx]) && ENG.PATH.length === 25 && b.pit); }
    { const g = mk(); lv5(g, 4, 4); g.prepLeft = 1; run(g, 20); t('v2.89.0 탱커 레이드: 전장 밖 슬라임은 피해를 주지 않음', g.tank.dmg === 0); }
    { const g = mk(); lv5(g, 2, 1); lv5(g, 1, 2); g.prepLeft = 1; const b = run(g, 20);
      t('v2.89.0 탱커 레이드: 전장 안 슬라임이 피해를 주고 보스 체력은 매 틱 되채워짐', g.tank.dmg > 0 && b.hp === b.maxhp && !b.dead && g.raidPct >= 0); }
    { const g = mk(); [[0, 0], [1, 0], [2, 0]].forEach(([x, y]) => lv5(g, x, y)); g.prepLeft = 1; run(g, 3);
      const r = makeMega(g, [0, 1, 2].map(x => ({ x, y: 0, z: 0 })));
      t('v2.89.0 탱커 레이드: 바깥 칸에서 만든 메가는 항상 3×3 전장 구역', r.ok && g.megas[0].zx === CFG.RAID_TANK_ZX && g.megas[0].zy === CFG.RAID_TANK_ZY); }
    { const g = mk(); [[2, 1], [1, 2], [3, 2]].forEach(([x, y]) => lv5(g, x, y)); g.prepLeft = 1; run(g, 3);
      makeMega(g, [{ x: 2, y: 1, z: 0 }, { x: 1, y: 2, z: 0 }, { x: 3, y: 2, z: 0 }]); const d0 = g.tank.dmg; run(g, 15);
      t('v2.89.0 탱커 레이드: 전장 메가도 보스에게 피해', g.tank.dmg > d0); }
    { const g = mk(); lv5(g, 2, 1); g.prepLeft = 1; run(g, CFG.RAID_TIME + 10);
      t('v2.89.0 탱커 레이드: 시간이 끝나면 종료(처치 아님) · 피해 = 점수 기준', g.phase === 'won' && g.raidTimeout !== true && g.tank.dmg > 0 && g.raidPct <= 100); } }
  t('v2.87.0 탑 조각 절반 규칙: 10층 0 · 20층 1 · 30층 1 · 40층 2', [10, 20, 30, 40].map(f => Math.floor(META.fragsOf(1, f) / 2)).join() === '0,1,1,2');
}
{
  // v2.84.0 별 1개 = 박스 1개 · 주 5개
  const M = META, p = M.newProfile(), mon = (() => { let d = 25000; while ((d + 3) % 7 !== 0) d++; return d; })();   // 월요일인 envDay
  const done = (d) => { let r; for (let i = 0; i < 5; i++) r = M.questProgress(p, d, 'chap'); return r; };
  const rs = []; for (let i = 0; i < 7; i++) rs.push(done(mon + i));
  t('v2.84.0 한 주에 별 5개 · 박스 5개까지 (6번째 · 7번째 날은 박스 없음)', p.quest.stamps === 5 && p.quest.boxes === 5 && rs.slice(0, 5).every(r => r.box) && rs[5].stamped && !rs[5].box && rs[5].capped && rs[6].capped && p.quest.total === 7);
  const r8 = done(mon + 7);
  t('v2.84.0 월요일에 별 초기화 · 박스는 유지 · 다시 1개 받음', r8.box && p.quest.stamps === 1 && p.quest.boxes === 6);
  t('v2.84.0 일요일(주 마지막 날)과 월요일은 다른 주', M.questWeek(mon - 1) !== M.questWeek(mon) && M.questWeek(mon) === M.questWeek(mon + 6));
  const old = M.newProfile(); old.quest = { day: mon, raid: 0, chap: 0, done: false, stamps: 3, boxes: 1, total: 8 };
  const q = M.questState(old, mon);
  t('v2.84.0 이전 도장은 1개당 박스 1개로 전환 (한 번만)', q.boxes === 4 && q.stamps === 0 && M.questState(old, mon).boxes === 4);
  t('v2.84.0 노트: 승률 언급 없음', NOTES.NOTES.some(n => n.v === 'v2.84.0' && !/승률|난이도 보정|적응/.test(JSON.stringify(n))));
}
// v2.137.0 구리 · 수은 · 인
{
  const mk = () => { const s = createGame(41, { chapter: 5, tower: 1, autoField: false }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.goblins = []; s.spawnList = []; s.phase = 'run'; return s; };
  const put = (s, i, def, extra = {}) => { const [x, y] = PATH[i]; s.cells[0][y][x] = { key: def.key || def.sym, label: 'X', kind: 'element', lv: 5, hp: 1e9, maxhp: 1e9, atk: 10, def: 99, attrs: [], cd: 0, sealed: 0, ...def, ...extra }; };
  const gob = (s, i, type, hp) => { const g = ENG.__makeGoblinForTest(s, type); g.maxhp = g.hp = hp; g.atk = 0; g.spd = 0; g.idx = i; g.pit = true; g.hold = 0; g.cleanse = false; g.heal = 0; s.goblins.push(g); return g; };
  // 수은: 일반 고블린은 최대 체력 비율, 보스는 ×PCT_BOSS, 1틱 상한 = 공격 × PCT_CAP
  const sA = mk(); put(sA, 3, { key: 'Hg', status: [{ name: 'mercury', every: 1, dur: 3, pct: 0.02 }], fx: {} }); const gA = gob(sA, 3, 'normal', 10000); step(sA); step(sA);
  t('수은: 최대 체력 비율 피해 (1틱 상한 공격×' + CFG.PCT_CAP + ')', gA.maxhp - gA.hp >= 100 && gA.maxhp - gA.hp <= 2 * 10 * CFG.PCT_CAP + 10);
  const sB = mk(); put(sB, 3, { key: 'Hg', status: [{ name: 'mercury', every: 1, dur: 3, pct: 0.02 }], fx: {} }); const gB = gob(sB, 3, 'king', 1e7); step(sB); step(sB);
  t('수은: 보스에게는 낮은 비율 · 1틱 상한 (공격×' + CFG.PCT_CAP + ')', gB.maxhp - gB.hp > 0 && gB.maxhp - gB.hp <= 2 * 10 * CFG.PCT_CAP + 1);
  // 인: 독 + 화상 발화는 인 계열이 건 화상일 때만
  const sC = mk(); put(sC, 3, { key: 'P', status: [{ name: 'burn', every: 1, dur: 3, mul: 0.7 }], fx: { ignite: 1 } }); put(sC, 4, { key: 'PX', status: [{ name: 'poison', every: 1, dur: 3, mul: 0.5 }], fx: {} });
  const gC = gob(sC, 3, 'normal', 1e6); const sD = mk(); put(sD, 3, { key: 'FIRE', status: [{ name: 'burn', every: 1, dur: 3, mul: 0.7 }], fx: {} }); put(sD, 4, { key: 'PX', status: [{ name: 'poison', every: 1, dur: 3, mul: 0.5 }], fx: {} });
  const gD = gob(sD, 3, 'normal', 1e6); gC.st.poison = { t: 5, v: 5, fresh: false }; gD.st.poison = { t: 5, v: 5, fresh: false };
  for (let k = 0; k < 4; k++) { step(sC); step(sD); gC.st.poison.t = 5; gD.st.poison.t = 5; }
  t('인: 독 + 인의 화상 → 발화로 추가 피해 (일반 불은 해당 없음)', gC.maxhp - gC.hp > gD.maxhp - gD.hp);
  // 구리: 이웃 구리 계열이 연쇄 위력을 올림
  const cn = conduct => { const s = mk(); put(s, 3, { key: 'ELEC', status: [{ name: 'chain', every: 1, mul: 1 }], fx: {} }); if (conduct) put(s, 4, { key: 'Cu', status: [], fx: { conduct } }); const g = gob(s, 3, 'normal', 1e6); step(s); return g.maxhp - g.hp; };
  t('구리: 이웃 구리가 있으면 연쇄 피해 증가', cn(0.5) > cn(0));
  t('신규 원소 3종이 덱 후보에 있음', ['Cu', 'Hg', 'P'].every(k => META.DECK_POOL.includes(k)));
  // v2.146.0 은 · 브로민 · 코발트
  const pl = (n, name = 'burn') => { const s = mk(); put(s, 3, { key: 'FIRE', status: [{ name, every: 1, dur: 3, mul: 0.7, pct: 0.01 }], fx: {} }); [2, 4].slice(0, n).forEach(i => put(s, i, { key: 'Ag', status: [], fx: { plate: 0.15 } })); const g = gob(s, 3, 'normal', 1e6); step(s); return g.st[name]; };
  t('은도금: 이웃 은이 있으면 지속 +1초 · 지속 피해 +15%', pl(1).t === pl(0).t + CFG.PLATE_DUR && Math.abs(pl(1).v / pl(0).v - 1.15) < 1e-9);
  t('은도금: 은이 2마리여도 중첩되지 않음', pl(2).t === pl(1).t && pl(2).v === pl(1).v);
  t('은도금: 기절 시간은 늘리지 않음', pl(1, 'stun').t === pl(0, 'stun').t);
  const hc = on => { const s = mk(); const g = gob(s, 3, 'shaman', 1000); g.hp = 500; g.heal = 0.1; g.pit = false; if (on) g.st.healcut = { t: 9, v: 0, fresh: false }; for (let k = 0; k < 2; k++) step(s); return g.hp - 500; };
  t('재생 차단: 고블린 회복량 절반', hc(false) > 0 && Math.abs(hc(true) / hc(false) - 0.5) < 1e-9);
  const gm = fx => { const s = mk(); put(s, 8, { key: 'Co', status: [], fx }); gob(s, 8, 'normal', 1e6); const o = [7, 6, 5, 9].map(i => { const g = gob(s, i, 'normal', 1e6); g.pit = false; g.hold = 99; return g; }); let first = 0; for (let k = 1; k <= 3; k++) { step(s); if (!first && s.goblins.some(g => o.includes(g) && g.hp < g.maxhp)) first = k; } return { first, hit: o.map(g => g.hp < g.maxhp) }; };
  { const a = gm({ gamma: 0.6 }), b = gm({}); t('감마 관통: 3번째 공격에 처음 발동 · 없으면 뒤쪽 피해 없음', a.first === 3 && a.hit.some(Boolean) && !b.hit.some(Boolean)); }
  { const s = mk(); put(s, 3, { key: 'P', attrs: ['poison'], status: [{ name: 'burn', every: 1, dur: 3, mul: 0.7 }], fx: { ignite: 1 } }); const g = gob(s, 3, 'normal', 1e6); g.weak = ['poison']; g.resist = []; step(s); t('인 발화: 약점 고블린에게도 적용 (v2.146.0 수정)', g.st.burn.ign === true); }
  t('v2.146.0 신규 18종 그림 · 캐시 등록', ['Ag', 'Br', 'Co', 'AgCl', 'AgI', 'Ag2S', 'HBr', 'NaBr', 'AgBr', 'CoO', 'CoCl2', 'CoS', 'MIRROR', 'SILVERSPOON', 'CAMERA', 'EXTINGUISHER', 'BATTERY', 'BLUEGLASS'].every(k => existsSync(new URL(`../assets/slime_${k}.png`, import.meta.url)) && readFileSync(new URL('../sw.js', import.meta.url), 'utf8').includes(`'./assets/slime_${k}.png'`)));
}
{ // v2.148.0 자동 조합: 즐겨찾기를 Lv5로 먼저
  const mk = (list, o = {}) => { const s = createGame(43, { chapter: 5, tower: 1, autoField: false }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.goblins = []; s.spawnList = []; s.phase = 'run'; s.catalysts = 5;
    list.forEach(([k, lv], i) => { const [x, y] = PATH[i]; s.cells[0][y][x] = ENG.__makeElementForTest(s, k, lv); }); return Object.assign(s, o); };
  const all = s => s.cells[0].flat().filter(Boolean), has = (s, k, lv) => all(s).some(c => c.key === k && (!lv || c.lv === lv));
  { const s = mk([['C', 5], ['O', 5], ['Na', 5], ['Cl', 5]], { autoFav: ['NaCl'] }); ENG.autoPlay(s, 1); t('자동 즐겨찾기: Lv5로 만들 수 있으면 다른 행동보다 먼저 조합', has(s, 'NaCl', 5) && s.catalysts === 4); }
  { const s = mk([['Na', 2], ['Cl', 2]], { autoFav: ['NaCl'] }); ENG.autoPlay(s); t('자동 즐겨찾기: 결과가 Lv5가 안 되면 기다림 (재료 · 촉매 유지)', !has(s, 'NaCl') && has(s, 'Na') && has(s, 'Cl') && s.catalysts === 5); }
  { const s = mk([['C', 1], ['C', 1], ['Na', 2], ['Na', 3], ['Cl', 5]], { autoFav: ['NaCl'] }); ENG.autoPlay(s, 1); const a = has(s, 'Na', 5); ENG.autoPlay(s, 1); t('자동 즐겨찾기: 재료를 먼저 겹쳐 Lv5로 올린 뒤 조합', a && has(s, 'NaCl', 5)); }
  { const s = mk([['Na', 5], ['Cl', 5]], { autoFav: ['NaCl'], autoNoMega: true }); ENG.autoPlay(s, 1); t('자동 즐겨찾기: 조합만 켠 자동에서도 작동', has(s, 'NaCl', 5)); }
  { const s = mk([['Na', 5], ['Cl', 5]], { autoFav: ['NaCl'], autoNoCombo: true }); ENG.autoPlay(s); t('자동 즐겨찾기: 조합을 끈 자동에서는 만들지 않음', !has(s, 'NaCl') && s.catalysts === 5); }
  { const s = mk([['Na', 5], ['Cl', 5]], { autoFav: ['NaCl'], catalysts: 0 }); ENG.autoPlay(s); t('자동 즐겨찾기: 촉매가 없으면 만들지 않음', !has(s, 'NaCl')); }
  { const L = [['Na', 1], ['FIRE', 1]], a = mk(L, { autoFav: ['NaCl'], tower: 0 }), b = mk(L, { tower: 0 }); ENG.autoPlay(a); ENG.autoPlay(b); t('자동 즐겨찾기: 재료를 다른 자동 조합에 쓰지 않음', has(a, 'Na') && !has(b, 'Na')); }
  { // v2.155.0 탑 자동 조합: Lv5 결과만 · 도핑용 촉매 15개 남김
    const L3 = [['FIRE', 3], ['ELEC', 3]], L5 = [['FIRE', 5], ['ELEC', 5]], go = (L, o) => { const s = mk(L, o); for (let i = 0; i < 5; i++) ENG.autoPlay(s); return [all(s).some(c => c.kind !== 'element'), s.catalysts].join(); };
    t('탑 자동 조합: 낮은 레벨 결과는 만들지 않음 · 챕터는 그대로', go(L3, { catalysts: 40 }) === 'false,40' && go(L3, { catalysts: 40, tower: 0 }) === 'true,39');
    t('탑 자동 조합: Lv5 결과는 만듦', go(L5, { catalysts: 16 }) === 'true,15');
    t('탑 자동 조합: 촉매 15개는 남김 · 챕터는 그대로 · 즐겨찾기는 예외', go(L5, { catalysts: 15 }) === 'false,15' && go(L5, { catalysts: 15, tower: 0 }) === 'true,14' && go([['Na', 5], ['Cl', 5]], { catalysts: 5, autoFav: ['NaCl'] }) === 'true,4');
    const h = mk(L3, { catalysts: 5 }), c = PATH.slice(0, 2).map(([x, y]) => ({ x, y, z: 0 })); t('탑: 직접 하는 조합은 레벨 · 촉매 제한 없음', ENG.combine(h, c).ok && h.catalysts === 4); }
  { const L = [['H', 5], ['H', 5], ['O', 5], ['FIRE', 1], ['ELEC', 1]], run = o => { const s = mk(L, { tower: 0, ...o }); for (let i = 0; i < 5; i++) ENG.autoPlay(s); return all(s).every(c => c.kind === 'element'); };
    t('자동 즐겨찾기: 즐겨찾기가 있으면 다른 조합은 하지 않음 · 없으면(또는 레시피 미보유만 있으면) 기존대로', run({ autoFav: ['NaCl'] }) && !run({}) && !run({ autoFav: ['BATTERY'], knownJokes: [] })); }
  { // v2.193.0 속성 합성 즐겨찾기
    const decks = [['Fe', 'ELEC', 'N', 'O', 'U', 'H', 'S', 'P'], ['FIRE', 'ELEC', 'O', 'H', 'C', 'N', 'Fe', 'He'], ['I', 'Hg', 'P', 'Cl', 'Cu', 'H', 'ELEC', 'Li'], ['Ra', 'Si', 'Mg', 'WATER', 'FIRE', 'ELEC', 'Na', 'S', 'N', 'O']]; let bad = [];
    for (const known of [null, []]) for (const d of decks) { const got = new Set(); for (const a of d) for (const b of d) if (a < b) { const s = mk([[a, 5], [b, 5]], { knownJokes: known }), h = recipeHint(s, [0, 1].map(i => ({ x: PATH[i][0], y: PATH[i][1], z: 0 }))); if (h.state === 'fusion') got.add(h.fusion.key); }
      const w = Object.keys(ENG.fusionWays(d, known)); if (w.length !== got.size || w.some(k => !got.has(k))) bad.push(d.join()); }
    t('속성 합성 목록 = 덱의 모든 재료 쌍을 실제로 조합한 결과', !bad.length);
    t('시즌 3 추천 덱: 속성 합성 21종', Object.keys(ENG.fusionWays(decks[0], [])).length === 21);
    t('조합 재료: 물이 없고 수소 · 산소가 있으면 H₂O 포함', ENG.deckIngs(['H', 'O']).includes('WATER') && !ENG.deckIngs(['H', 'C']).includes('WATER') && ENG.deckIngs(['WATER', 'H', 'O']).length === 3);
    const D = { deck: ['Fe', 'ELEC', 'N', 'O', 'U', 'H', 'S', 'P'] };
    { const s = mk([['Fe', 5], ['ELEC', 5], ['N', 5]], { ...D, autoFav: ['MAGNET'] }); ENG.autoPlay(s, 1); t('자동 즐겨찾기: 속성 합성도 Lv5로 만듦', has(s, 'MAGNET', 5) && s.catalysts === 4 && has(s, 'N', 5)); }
    { const s = mk([['Fe', 2], ['ELEC', 2]], { ...D, autoFav: ['MAGNET'] }); ENG.autoPlay(s); t('자동 즐겨찾기: 속성 합성도 Lv5가 될 때까지 기다림', !has(s, 'MAGNET') && s.catalysts === 5); }
    { const s = mk([['Fe', 5], ['ELEC', 5]], { ...D, autoFav: ['STORM'] }); ENG.autoPlay(s); t('자동 즐겨찾기: 고르지 않은 속성 합성은 만들지 않음', !has(s, 'MAGNET')); }
    { const s = mk([['H', 5], ['H', 5], ['O', 5], ['ELEC', 5]], { ...D, autoFav: ['SHOCK'] }); ENG.autoPlay(s, 2); t('자동 즐겨찾기: 물이 없는 덱은 H₂O를 만든 뒤 이어서 조합', has(s, 'SHOCK', 5) && s.catalysts === 3); }
    { const s = mk([['H', 5], ['H', 5], ['O', 5], ['ELEC', 5]], { ...D, autoFav: ['MAGNET'] }); ENG.autoPlay(s, 2); t('자동 즐겨찾기: 물이 필요 없으면 H₂O를 만들지 않음', !has(s, 'H2O')); }
  }
  { const s = mk([['Na', 5], ['Cl', 5], ['Na', 5], ['Cl', 5], ['C', 5], ['O', 5], ['O', 5]], { autoFav: ['NaCl', 'CO2'] }); ENG.autoPlay(s, 2); t('자동 즐겨찾기: 여러 개면 필드에 적은 것부터', has(s, 'NaCl', 5) && has(s, 'CO2', 5)); }
  { const s = mk([['Li', 5], ['Co', 5], ['O', 5]], { autoFav: ['BATTERY'], knownJokes: [] }); ENG.autoPlay(s, 1); t('자동 즐겨찾기: 레시피가 없는 비밀 족보는 만들지 않음', !has(s, 'BATTERY')); }
}
{ // v2.147.0 촉매 도핑
  const mk = (o = { tower: 1 }) => { const s = createGame(41, { chapter: 5, autoField: false, ...o }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.goblins = []; s.spawnList = ['normal']; s.phase = 'run'; s.catalysts = 40; s.debuff = null; return s; };
  const put = (s, i) => { const [x, y] = PATH[i]; return (s.cells[0][y][x] = { id: 900 + i, key: 'FIRE', label: 'X', kind: 'element', lv: 5, hp: 1e6, maxhp: 1e6, atk: 10, def: 0, attrs: [], cd: 0, sealed: 0, status: [], fx: {} }); };
  const gob = (s, i, pit = true) => { const g = ENG.__makeGoblinForTest(s, 'normal'); Object.assign(g, { maxhp: 1e6, hp: 1e6, atk: 100, def: 0, idx: i, pit, weak: [], resist: [], evade: 0 }); s.goblins.push(g); return g; };
  { const s = mk(); const r = ENG.useDope(s); t('도핑: 촉매 15개를 쓰고 20초 시작 · 도핑 중에는 다시 못 씀', r.ok && s.catalysts === 25 && s.dopeT === 20 && !ENG.useDope(s).ok && s.catalysts === 25); }
  { const a = mk({}), b = mk(), c = mk(), d = mk({ raid: 'king' }); b.phase = 'prep'; c.catalysts = 14; t('도핑: 챕터 · 레이드 · 준비 중 · 촉매 부족이면 거절 (촉매 소모 없음)', [a, b, c, d].every(s => { const n = s.catalysts; return !ENG.useDope(s).ok && s.catalysts === n && !s.dopeT; })); }
  const hit = on => { const s = mk(), sl = put(s, 5), g = gob(s, 5); if (on) ENG.useDope(s); step(s); return { d: 1e6 - g.hp, back: 1e6 - sl.hp }; };
  t('도핑: 공격 3배 · 반격 절반', Math.abs(hit(true).d / hit(false).d - 3) < 0.01 && Math.abs(hit(true).back / hit(false).back - 0.5) < 0.02);
  { const s = mk(); put(s, 5); const a = gob(s, 5), b = gob(s, 5); ENG.useDope(s); step(s); t('도핑: 한 칸의 두 마리를 나누지 않고 온전히 공격', 1e6 - a.hp === 30 && 1e6 - b.hp === 30); }
  const fill = on => { const s = mk(); put(s, 5); for (let k = 0; k < 4; k++) gob(s, 4, false); if (on) ENG.useDope(s); for (let k = 0; k < 2; k++) step(s); return s.goblins.filter(g => g.pit && g.idx === 5).length; };
  t('도핑: 구덩이 한 칸에 2마리 (평소 1마리)', fill(false) === 1 && fill(true) === 2);
  { const s = mk(); put(s, 5); gob(s, 5).atk = 0; ENG.useDope(s); for (let k = 0; k < 20; k++) step(s); const on = s.dopeOn; step(s); t('도핑: 정확히 20초 뒤 끝남', on && s.dopeT === 0 && !s.dopeOn); }
  { const s = mk(); ENG.useDope(s); s.phase = 'prep'; s.prepLeft = 5; step(s); t('도핑: 준비 시간에는 줄지 않음 · 저장 후 이어하기 유지', s.dopeT === 20 && ENG.restoreGame(ENG.serializeGame(s)).dopeT === 20); }
  { const s = mk(); s.catalysts = 500; for (let k = 0; k < 30; k++) { ENG.autoPlay(s); step(s); } t('도핑: 자동 모드는 쓰지 않음', !s.dopeN); }
}
{ // v2.153.0 도핑 대가: 최대 거점 체력의 5%
  const mk = (base, max = 520) => { const s = createGame(44, { chapter: 5, autoField: false, tower: 1 }); s.phase = 'run'; s.catalysts = 40; s.mods = { ...s.mods, baseHp: max }; s.baseHp = base; return s; };
  { const s = mk(520), r = ENG.useDope(s); t('도핑: 거점 체력이 최대치의 5% 감소 · 줄어든 값을 알려 줌', r.ok && s.baseHp === 494 && r.hp === 26); }
  { const s = mk(100), r = ENG.useDope(s); t('도핑: 거점이 닳아 있어도 감소량은 최대치 기준', r.ok && s.baseHp === 74); }
  { const s = mk(26), r = ENG.useDope(s); t('도핑: 거점이 감소량 이하이면 거절 (촉매 · 거점 소모 없음)', !r.ok && s.baseHp === 26 && s.catalysts === 40 && !s.dopeT && /거점/.test(r.msg)); }
  { const s = mk(27); t('도핑: 도핑으로 거점이 무너지지 않음', ENG.useDope(s).ok && s.baseHp === 1 && s.phase === 'run'); }
}
{ // v2.182.1 업데이트 노트 취소선 (원문 보존)
  const { NOTES_ALL: A, NOTES: P, noteHtml: H } = await import('../src/notes.js');
  const vs = A.map(n => n.v.replace('-admin', '')), later = (n, v) => vs.includes(v) && vs.indexOf(v) < A.indexOf(n);
  t('노트 취소선: 취소 · 변경 버전은 실제로 있는 이후 버전, 바뀐 원문은 그 항목에 그대로 있음', A.every(n => (!n.off || later(n, n.off)) && (n.fix || []).every(([i, from, to, v]) => (from === true ? !!n.items[i] && !to : n.items[i]?.[1].split(from).length === 2 && !!to) && later(n, v))));
  const f = v => A.find(n => n.v === v), off = H(f('v2.181.0')), fx = H(f('v2.180.0')), plain = P.filter(n => !n.off && !n.fix);
  t('노트 취소선: v2.181.0 전체 취소, v2.180.0 숫자만 변경, 나머지는 그대로', off.includes('note off') && off.includes('v2.181.1에서 취소') && f('v2.181.0').items.every(([, x]) => off.includes(x)) && (fx.match(/<s>/g) || []).length === 2 && fx.includes('<b>2배</b>') && !fx.includes('note off') && plain.length > 100 && plain.every(n => !/<s>|nfix|note off/.test(H(n))));
  t('노트 취소선: 표시한 수만큼 취소선이 나오고 원문 글자는 하나도 빠지지 않음', A.filter(n => n.fix).every(n => { const h = H(n); return (h.match(/<s>/g) || []).length === n.fix.length && n.items.every(([, x], i) => { let o = h.split('<li>')[i + 1].split('</span><span>')[1]; for (const [k, , to] of n.fix) if (k === i && to) o = o.replace(`</s> <b>${to}</b>`, '</s>'); return o.replace(/<\/?s>/g, '').startsWith(x); }); }));
}
{ // v2.182.0 비밀 슬라임 범위 확장
  const { WIDE_CFG: W, wideOf, AURA_FX } = await import('../src/data.js');
  const cnt = {}; for (const j of JOKES) { const r = wideOf(j.key); cnt[r] = (cnt[r] || 0) + 1; }
  t('범위 확장: 비밀 슬라임 전부 배정 (주변 8칸 26 · 상하좌우 53), 화학 · 원소는 없음', cnt.aura === 26 && cnt.cross === 53 && cnt.aura + cnt.cross === JOKES.length && !wideOf('NH3') && !wideOf('FIRE') && JOKES.every(j => (wideOf(j.key) === 'aura') === !!(j.healAura || AURA_FX.some(k => j.fx?.[k]))));
  t('범위 확장: 주변 8칸 슬라임의 효과 설명에 상하좌우가 남지 않음', JOKES.every(j => wideOf(j.key) !== 'aura' || !/상하좌우/.test(j.effect || '')));
  const mk = (o = {}) => { const s = createGame(11, { chapter: 5, autoField: false, ...o }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.phase = 'run'; s.spawnList = []; s.goblins = []; s.megas = []; s.rng = () => 0.99; if (s.ult) s.ult.cnt = 99; return s; };
  const at = (s, kind, k, x, y) => { const sl = ENG.codexSlime(kind, k, s.mods, 5); sl.id = s.nextId++; s.cells[0][y][x] = sl; return sl; };
  const gob = (s, x, y, o = {}) => { const g = ENG.__makeGoblinForTest(s, o.type || 'normal'), i = PATH.findIndex(q => q[0] === x && q[1] === y); g.maxhp = g.hp = 1e7; g.def = 0; g.weak = []; g.resist = []; g.idx = i; g.spd = 0; g.atk = 0; g.home = i; if (o.pit) g.pit = true; s.goblins.push(g); return g; };
  const hold = s => { for (const g of s.goblins) { g.idx = g.home; g.trapT = 0; } }, lost = g => g.maxhp - g.hp, C = [2, 2], CR = [[1, 2], [3, 2], [2, 1], [2, 3]], DG = [[1, 1], [3, 3], [1, 3], [3, 1]];
  const hit = (kind, key, o) => { const s = mk(o); at(s, kind, key, ...C); const c = gob(s, ...C, { pit: true }), a = CR.map(p => gob(s, ...p)), d = DG.map(p => gob(s, ...p)); step(s); return { s, c, a, d }; };
  { const r = hit('joke', 'FOCUS'); t('상하좌우 공격: 옆 4칸에 50% 피해, 대각선은 무사', lost(r.c) > 0 && r.a.every(g => Math.abs(lost(g) - lost(r.c) * W.mul) <= 1) && r.d.every(g => lost(g) === 0)); t('상하좌우 공격: 숫자를 숨기는 표시(q)', r.s.fx.filter(f => f.k === 'dmg' && f.q).length === 4 && !r.s.quiet); }
  { const r = hit('compound', 'NH3'); t('상하좌우 공격: 화학 슬라임은 자기 칸만', lost(r.c) > 0 && r.a.every(g => !Object.values(g.st).some(e => e.t > 0))); }
  { const r = hit('joke', 'SS'); t('상태 효과: 독이 상하좌우 고블린에게도 걸림, 대각선은 아님', r.a.every(g => g.st.poison?.t > 0) && r.d.every(g => !(g.st.poison?.t > 0))); }
  { const s = mk(); at(s, 'joke', 'HUSH', ...C); gob(s, ...C, { pit: true }); const a = gob(s, 1, 2), k = gob(s, 3, 2, { type: 'king' }); const tk = []; let kl = 0; for (let i = 0; i < 24; i++) { const b = a.wlT; step(s); hold(s); kl = Math.max(kl, lost(k)); if (a.wlT !== b) tk.push(a.wlT); } t('상태 효과: 옆 칸 기절은 5초에 1번 · 보스는 제외', tk.length >= 2 && tk.every((v, i) => !i || v - tk[i - 1] >= W.lockGap) && k.wlT === undefined && kl > 0); }
  const buffed = (key, x, y, o) => { const s = mk(o), sl = at(s, 'compound', 'NH3', ...C), g = gob(s, ...C, { pit: true }); if (key) at(s, 'joke', key, x, y); step(s); return lost(g); };
  { const b = buffed(null), p = buffed('CAFE', 1, 2), q = buffed('CAFE', 1, 1), f = buffed('CAFE', 0, 2); t('버프 범위: CaFe +25%가 대각선에도 같음, 2칸 밖은 없음', Math.abs(p / b - 1.25) < 0.05 && p === q && f === b); }
  { const f = l => { const s = mk(), sl = at(s, 'compound', 'NH3', ...C), g = gob(s, ...C, { pit: true }); l.forEach(p => at(s, 'joke', 'CAFE', ...p)); step(s); return lost(g); }; t('버프 범위: 같은 버프는 4개까지 중첩 (8개 = 상하좌우 4개)', f([...CR, ...DG]) === f(CR) && f(CR) > f(CR.slice(1))); }
  { const s = mk(); at(s, 'joke', 'ONSEN', ...C); const o = [...CR, ...DG].map(p => at(s, 'compound', 'NH3', ...p)); o.forEach(x => { x.hp = 1; }); step(s); t('회복 범위: 온천이 주변 8칸을 모두 회복', o.every(x => x.hp > 1)); }
  { const s = mk(); at(s, 'joke', 'ONSEN', 0, 0); const o = [[1, 0], [0, 1], [1, 1]].map(p => at(s, 'compound', 'NH3', ...p)); o.forEach(x => { x.sealed = 50; x.hp = 1; }); step(s); t('버프 범위: 구석에서도 3칸 (봉인 해제 포함)', o.every(x => x.hp > 1 && !x.sealed)); }
  { const r = CFG.COMBO_BUFF_RAID_AT, f = now => { const h = hit('joke', 'FOCUS', { raid: 'king', now }); return h.a.some(g => lost(g) > 0); }; t('범위 확장: 레이드는 12/28 05:00 시작하는 주부터', !f(r - 1) && f(r) && buffed('CAFE', 1, 1, { raid: 'king', now: r - 1 }) === buffed(null, 0, 0, { raid: 'king', now: r - 1 })); }
  { const mg = (kind, key) => { const s = mk({ tower: 1 }); s.cells[0][1][1] = null; const l = [[0, 0], [1, 0]].map(([x, y]) => { at(s, kind, key, x, y); return { x, y, z: 0 }; }); const r = makeMega(s, l), m = s.megas[0]; s.cells.forEach(f => f.forEach(q => q.fill(null))); m.zx = 1; m.zy = 0; for (const [x, y] of [[4, 1], [2, 3], [4, 3]]) at(s, 'element', 'H', x, y).sealed = 99; const inn = gob(s, 2, 1, { pit: true }), rim = gob(s, 4, 1, { pit: true }), low = gob(s, 2, 3, { pit: true }), cor = gob(s, 4, 3, { pit: true }); step(s); return r.ok && [inn, rim, low, cor].map(g => lost(g) > 0).join(); };
    // v2.182.0 조합 받는 피해 감소 · 비밀 방어 효과 나눔
    const tank = (kind, key, nb, o = {}) => { const s = mk(o), sl = at(s, kind, key, ...C); sl.def = 0; sl.maxhp = 1e6; sl.hp = 5e5; if (nb) { const q = at(s, 'joke', nb, ...(o.p || CR[0])); q.attrs = []; q.sealed = o.sealed || 0; } const g = gob(s, ...C, { pit: true }); g.atk = 10000; step(s); return { hurt: 5e5 - sl.hp, gob: lost(g) }; };
    const pre = { raid: 'king', now: CFG.COMBO_BUFF_RAID_AT - 1 }, e0 = tank('element', 'N'), c0 = tank('compound', 'NH3'), c1 = tank('compound', 'NH3', null, pre);
    t('조합 방어: 화학은 받는 피해 -25%, 원소는 그대로, 레이드는 12/28 05:00 시작 주부터', CFG.COMBO_GUARD === 0.25 && c1.hurt > 0 && Math.abs(c0.hurt / e0.hurt - 0.75) < 0.01 && tank('element', 'N', null, pre).hurt > 0);
    const G = JOKES.find(j => j.key === 'TITAN').fx.guard, near = tank('element', 'N', 'TITAN');
    t('비밀 방어 나눔: 티탄의 피해 감소 절반이 상하좌우에, 대각선 · 봉인 중에는 없음', Math.abs(near.hurt / e0.hurt - (1 - G * W.def)) < 0.01 && tank('element', 'N', 'TITAN', { p: DG[0] }).hurt === e0.hurt && tank('element', 'N', 'TITAN', { sealed: 9 }).hurt === e0.hurt);
    t('비밀 방어 나눔: 반사 절반 · 매초 회복 절반', Math.abs(tank('element', 'N', 'TIPAN').gob - e0.gob - 10000 * JOKES.find(j => j.key === 'TIPAN').fx.thorns * W.def) < 60 && Math.abs(e0.hurt - tank('element', 'N', 'TITOOTH').hurt - 1e6 * JOKES.find(j => j.key === 'TITOOTH').fx.regen * W.def) < 60);
    t('비밀 메가: 3×3 구역의 상하좌우로 1칸 더, 모서리는 제외', mg('joke', 'FOCUS') === 'true,true,true,false'); t('화학 메가: 3×3 구역 그대로', mg('compound', 'NH3') === 'true,false,false,false'); }
}
{ // v2.150.0 도핑 중 필살기 일제 발동
  const mk = (o = { tower: 1 }) => { const s = createGame(43, { chapter: 5, autoField: false, ...o }); s.cells.forEach(f => f.forEach(r => r.fill(null))); s.queue = []; s.goblins = []; s.spawnList = ['normal']; s.phase = 'run'; s.catalysts = 40; s.debuff = null; s.ult = { cnt: 2, used: {}, t: {} }; return s; };
  const base = key => ({ key, label: 'X', name: key, hp: 1e6, maxhp: 1e6, atk: 0, def: 0, attrs: [], els: [], cd: 0, sealed: 0, status: [], fx: {}, lv: 5 });
  const jk = (s, key, i, id = 800 + i) => { const [x, y] = PATH[i]; return (s.cells[0][y][x] = { ...base(key), id, kind: 'joke' }); };
  const mg = (s, key) => { const m = { ...base(key + 'M'), id: 700, kind: 'mega', combo: true, artKey: key, zx: 0, zy: 0 }; s.megas.push(m); return m; };
  const gob = (s, i) => { const g = ENG.__makeGoblinForTest(s, 'normal'); Object.assign(g, { maxhp: 1e6, hp: 1e6, atk: 0, def: 0, idx: i, pit: true, weak: [], resist: [], evade: 0, speed: 0 }); s.goblins.push(g); return g; };
  const run = (s, n) => { const at = []; for (let k = 0; k < n; k++) { step(s); for (const f of s.fx) if (f.k === 'ult' && f.vol) at.push([k, f.t]); } return at; };
  { const s = mk(); jk(s, 'BARB', 6); gob(s, 6); ENG.useDope(s); const a = run(s, 25); t('도핑 필살기: 5초마다 4번 · 층당 2회를 다 쓴 뒤에도 나가고 횟수를 쓰지 않음', a.map(e => e[0]).join() === '0,5,10,15' && s.ult.cnt === 2); }
  { const s = mk(); jk(s, 'BARB', 6); gob(s, 6); t('도핑 필살기: 도핑하지 않으면 없음', run(s, 10).length === 0); }
  { const s = mk(); jk(s, 'BARB', 6); jk(s, 'CONC', 7); jk(s, 'SOS', 8); gob(s, 6); ENG.useDope(s); t('도핑 필살기: 같은 유형은 한 번에 하나만', run(s, 1).map(e => e[1]).sort().join() === 'barrier,rescue'); }
  { const s = mk(); jk(s, 'CON', 6); jk(s, 'SONIC', 7); for (let k = 0; k < 4; k++) gob(s, 6); ENG.useDope(s); t('도핑 필살기: 발동 조건은 그대로 (폭발은 5마리 이상) · 가속은 나가지 않음', run(s, 1).length === 0); }
  { const s = mk(); mg(s, 'BARB'); gob(s, 23); ENG.useDope(s); t('도핑 필살기: 비밀 슬라임 메가도 발동', run(s, 1).map(e => e[1]).join() === 'barrier'); }
  { const s = mk(); s.ult.cnt = 0; mg(s, 'BARB'); gob(s, 23); let n = 0; for (let k = 0; k < 30; k++) { step(s); n += s.fx.filter(f => f.k === 'ult').length; } t('메가 필살기: 도핑이 아닐 때는 쓰지 않음', n === 0); }
  { const s = mk(), b = jk(s, 'BARB', 6); b.sealed = 99; gob(s, 6); ENG.useDope(s); t('도핑 필살기: 봉인된 슬라임은 쓰지 않음', run(s, 1).length === 0); }
  { const s = mk(); jk(s, 'BARB', 6); jk(s, 'SOS', 8); gob(s, 6); ENG.useDope(s); const n = s.log.filter(l => /필살기/.test(l)).length; run(s, 1); t('도핑 필살기: 알림은 한 줄로 묶음', s.log.filter(l => l.startsWith('⚡ 도핑 필살기')).length === 1 && s.log.filter(l => /필살기/.test(l)).length === n + 1); }
}
{ // v2.139.0 즐겨찾기 부족 개수 계산
  const s = createGame(); const c0 = ENG.fieldCounts(s);
  t('fieldCounts: 개수 합이 필드 슬라임 수 이하', Object.values(c0).reduce((a, b) => a + b, 0) <= ENG.slimeCount(s));
  const [x, y] = PATH[0]; 
  const g2 = createGame(); g2.cells[0][y][x] = null; const before = ENG.fieldCounts(g2).H || 0, r2 = put(g2, 'H', x, y, 0);
  t('fieldCounts: 놓은 원소 1개를 센다', !r2.ok || (ENG.fieldCounts(g2).H || 0) === before + 1);
}
{ // v2.141.0 탱커 레이드 점수 곡선
  const SE = await import('../src/season.js');
  t('탱커 점수: 피해 1억 → 2,000', SE.tankScore(1e8) === 2000);
  t('탱커 점수: 피해 213억 → 29,252 (상한에 걸리지 않음)', SE.tankScore(21391317042) === 29252);
  t('탱커 점수: 피해가 클수록 점수가 같거나 높음', [0, 1e3, 1e5, 1e7, 1e9, 1e11, 1e13].map(SE.tankScore).every((v, i, a) => !i || v >= a[i - 1]));
  t('탱커 점수: 상한 100,000 · 음수/NaN은 0', SE.tankScore(1e15) === 100000 && SE.tankScore(-5) === 0 && SE.tankScore(NaN) === 0);
}
META.setGenHold(false);   // 각성 규칙 테스트는 보류를 풀고 확인
{ // v2.154.0 🫧 각성 (탑 지급 레벨) · v2.170.0 미션 방식
  const M = META, rc = n => JOKES.slice(0, n).map(j => j.key), mk = (tower, mega, n, o = {}) => Object.assign(M.newProfile(), { towerBest: tower, megaUp: mega, recipes: rc(n), stones: 500, gold: 777, crystals: 888, ...o });
  t('각성 미션: 조건은 단계마다 올라가고 레시피는 전체 종 수를 넘지 않음', [3, 4, 5].every(l => ['tower', 'mega', 'rcp'].every(k => M.GEN_MISSION[l][k] > M.GEN_MISSION[l - 1][k])) && M.GEN_MISSION[5].rcp <= JOKES.length && M.GEN_MAX === 5);
  { const p = mk(50, 5, 10), r = M.awaken(p); t('각성 미션: 3개를 채우면 100% 성공 · 재화는 그대로', r.ok && r.from === 1 && r.to === 2 && M.genLv(p) === 2 && p.stones === 500 && M.stonesLeft(p) === 500 && p.gold === 777 && p.crystals === 888 && M.modsOf(p).genLv === 2); }
  t('각성 미션: 하나라도 모자라면 각성하지 않음', [[49, 5, 10], [50, 4, 10], [50, 5, 9]].every(a => { const p = mk(...a); return !M.genReady(p) && !M.awaken(p).ok && M.genLv(p) === 1; }));
  t('각성 미션: 없는 레시피 · 중복은 세지 않음', !M.genReady(mk(50, 5, 9, { recipes: [...rc(9), rc(1)[0], 'NOPE'] })));
  { const p = mk(999, 999, JOKES.length); let n = 0; while (M.awaken(p).ok && n < 9) n++; t('각성 미션: 한 번에 한 단계씩 Lv5까지', n === 4 && M.genLv(p) === 5 && M.genGoals(p).length === 0 && !M.genReady(p)); }
  { const p = mk(50, 5, 10); M.awaken(p); p.preChance = 1; M.prestige(p); const q = M.loadProfile({ getItem: () => JSON.stringify({ ...p, v: 1 }), setItem() {} }); t('각성: 환생하고 다시 불러와도 유지', M.genLv(p) === 2 && M.genLv(q) === 2); }
  { const p = M.sanitizeGen({ genV: 4, genLv: 99, spDeck: 'x' }), q = M.sanitizeGen({ genV: 4, genLv: -3 }); t('각성: 저장값 정리', p.genLv === 5 && p.spDeck.length === 0 && q.genLv === 1); }
  const game = (o, g) => { const s = createGame(5, { ...o, mods: { ...M.modsOf(M.newProfile()), genLv: g } }); for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) s.cells[0][y][x] = null; return s; };
  const lay = (s, i, sym, lv) => { const [x, y] = PATH[i]; s.queue.push({ id: 9000 + i, sym }); ENG.placeFromQueue(s, s.queue.length - 1, x, y, 0); const c = s.cells[0][y][x]; c.lv = lv; return { x, y, z: 0 }; };
  const lvAt = (s, p) => s.cells[0][p.y][p.x]?.lv ?? 0;
  const merge = (o, g, a, b) => { const s = game(o, g), A = lay(s, 0, 'H', a), B = lay(s, 1, 'H', b), r = ENG.moveSlime(s, A, B); return [r.ok, lvAt(s, B), lvAt(s, A)].join(); };
  t('각성 겹치기: Lv3+Lv3 → Lv5 · Lv1, Lv4+Lv4 → Lv5 · Lv3', merge({ tower: 1 }, 3, 3, 3) === 'true,5,1' && merge({ tower: 1 }, 4, 4, 4) === 'true,5,3');
  t('각성 겹치기: 합이 5 이하면 예전과 같음 · Lv5와는 겹치지 않음', merge({ tower: 1 }, 2, 2, 2) === 'true,4,0' && merge({ tower: 1 }, 2, 5, 2) === 'false,2,5');
  t('각성 겹치기: 각성 전이거나 챕터면 예전처럼 거절', merge({ tower: 1 }, 1, 3, 3) === 'false,3,3' && merge({}, 3, 3, 3) === 'false,3,3');
  const dropLvs = (o, g) => { const s = createGame(5, { ...o, mods: { ...M.modsOf(M.newProfile()), genLv: g } }); s.cells = s.cells.map(f => f.map(r => r.map(() => null))); s.fx = []; const out = new Set(); for (let k = 0; k < 40 && !out.size; k++) { step(s); for (const c of s.cells[0].flat()) if (c) out.add(c.lv); } return [...out].join(); };
  t('각성 지급: 탑은 시작 레벨대로, 챕터는 Lv1', dropLvs({ tower: 1 }, 3) === '3' && dropLvs({}, 3) === '1' && dropLvs({ tower: 1 }, 1) === '1');
}
{ // v2.161.0 각성 칸 (Lv4 1칸 · Lv5 2칸 · 비밀/화학 덱)
  const M = META, mk = (lv, sp, rec = ['LION', 'SUN']) => Object.assign(M.newProfile(), { genLv: lv, spDeck: sp, recipes: rec, genV: 4 });
  t('각성 칸: Lv3까지 0 · Lv4 1개 · Lv5 2개', M.spDeckOf(mk(3, ['LION', 'SUN'])).length === 0 && M.spDeckOf(mk(4, ['LION', 'SUN'])).join() === 'LION' && M.spDeckOf(mk(5, ['LION', 'SUN'])).join() === 'LION,SUN');
  t('각성 칸: 레시피 없는 비밀 · 없는 슬라임 · 원소는 제외, 화학은 허용', M.spDeckOf(mk(5, ['RAD', 'NOPE'])).length === 0 && M.spDeckOf(mk(5, ['H', 'PH3'])).join() === 'PH3');
  t('각성 칸: 최대 2종 · 중복 제거', M.spDeckOf(mk(5, ['LION', 'LION', 'SUN', 'PH3'])).join() === 'LION,SUN');
  t('각성 칸: 저장값 정리', M.sanitizeGen(mk(5, 'x')).spDeck.length === 0 && M.sanitizeGen(mk(5, ['LION', 3, 'SUN', 'PH3'])).spDeck.join() === 'LION,SUN');
  const DK = ['FIRE', 'ELEC', 'O', 'H', 'C', 'N', 'Fe', 'He'];
  const gob0 = Object.keys((await import('../src/data.js')).GOBLINS)[0];
  const run = (o, lv, sp, mid) => { let s = createGame(11, { ...o, deck: DK, spDeck: sp, mods: { ...M.modsOf(M.newProfile()), genLv: lv } }); const cnt = {}; let n = 0, bad = 0;
    for (let k = 0; k < 6000 && n < 1500; k++) { s.phase = 'run'; s.goblins = []; s.spawnList = [gob0, gob0]; s.baseHp = 99; s.cells = s.cells.map(f => f.map(r => r.map(() => null))); if (mid && k === 50) s = ENG.restoreGame(ENG.serializeGame(s)); step(s); for (const c of s.cells[0].flat()) if (c) { n++; cnt[c.key] = (cnt[c.key] || 0) + 1; if (sp.includes(c.key) && c.lv !== lv) bad++; } }
    return { cnt, n, bad, sp: sp.reduce((a, k) => a + (cnt[k] || 0), 0) }; };
  { const r = run({ tower: 1 }, 5, ['LION', 'PH3'], true); t('각성 칸: 탑에서 두 종 모두 Lv5로, 원소와 비슷한 확률(합 약 20%)로 지급 · 이어하기 후에도 유지', r.n > 300 && r.cnt.LION > 0 && r.cnt.PH3 > 0 && r.bad === 0 && Math.abs(r.sp / r.n - 0.2) < 0.06, JSON.stringify(r)); }
  { const r = run({ tower: 1 }, 4, ['LION']); t('각성 칸: 각성 Lv4면 Lv4로 지급', r.sp > 0 && r.bad === 0); }
  t('각성 칸: 각성 전이거나 챕터면 나오지 않음', run({ tower: 1 }, 1, ['LION']).sp === 0 && run({}, 5, ['LION']).sp === 0);
  t('자동 모드: 자동 행동 알림을 띄우지 않음', !(await import('node:fs')).readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').includes('ui.msg = `🤖 ${d.msg}`'));
}
{ // v2.163.0 표시용 닉네임 · 플레이어 카드
  const ON = await import('../src/online.js'), real = globalThis.fetch, acc = { uid: 'A', nick: 'aaa', idToken: 'T', refreshToken: 'R', exp: Date.now() + 1e6 };
  let db = {}, calls = [], deny = false;
  globalThis.fetch = async (url, o = {}) => {
    const path = decodeURIComponent(new URL(url).pathname).replace(/^\/|\.json$/g, ''), m = o.method || 'GET'; calls.push([m, path, o.body ? JSON.parse(o.body) : null]);
    if (deny) return { ok: false, status: 401, json: async () => ({ error: 'Permission denied' }) };
    if (m === 'PATCH') for (const [k, v] of Object.entries(JSON.parse(o.body))) { if (v === null) delete db[k]; else db[k] = v; }
    if (m === 'PUT') db[path] = JSON.parse(o.body);
    const kids = Object.entries(db).filter(([k]) => k.startsWith(path + '/')), v = db[path] ?? (m === 'GET' && kids.length ? Object.fromEntries(kids.map(([k, x]) => [k.slice(path.length + 1), x])) : null);
    return { ok: true, status: 200, json: async () => v };
  };
  const writes = () => calls.filter(c => c[0] !== 'GET').length;
  let r = await ON.setName(acc, 'Hero1');
  t('닉네임: 첫 변경은 무료 · 로그인 아이디 유지', r.ok && !r.paid && r.account.dname === 'Hero1' && r.account.nick === 'aaa' && db['names/A'].n === 'Hero1' && db['nameKeys/hero1'] === 'A');
  calls = []; r = await ON.setName(acc, 'Hero2'); t('닉네임: 이미 바꾼 적이 있으면 안내 없이 바꾸지 않음', !r.ok && r.needPay && writes() === 0);
  r = await ON.setName(acc, 'Hero2', true); t('닉네임: 유료 변경 시 옛 이름 반납', r.ok && r.paid && !('nameKeys/hero1' in db) && db['nameKeys/hero2'] === 'A');
  db['nameKeys/other'] = 'B'; db['nicknames/bbb'] = 'B'; calls = [];
  t('닉네임: 다른 사람의 닉네임 · 아이디 · 금지어 · 형식 오류는 거절', !(await ON.setName(acc, 'OTHER', true)).ok && !(await ON.setName(acc, 'Bbb', true)).ok && !(await ON.setName(acc, '운영자1', true)).ok && !(await ON.setName(acc, 'a b', true)).ok && writes() === 0);
  db['names/X'] = { n: '<img>', at: 1 }; t('닉네임: 목록에서 잘못된 이름은 무시', (await ON.fetchNames(true)).byUid.A === 'Hero2' && !(await ON.fetchNames()).byUid.X);
  await ON.syncCard(acc, { v: 1, mega: 3 }); calls = []; await ON.syncCard(acc, { v: 1, mega: 3 });
  t('카드: 저장 후 읽기 · 같은 내용은 다시 보내지 않음', (await ON.fetchCard('A')).card.mega === 3 && writes() === 0 && (await ON.fetchCard('Z')).card === null);
  db['cards/Q'] = { json: '{깨진', at: 1 }; t('카드: 깨진 데이터는 카드 없음으로 처리', (await ON.fetchCard('Q')).ok && (await ON.fetchCard('Q')).card === null);
  r = await ON.dropPublic('T', 'A'); t('계정 삭제: 표시 이름 · 이름 예약 · 카드 삭제', r.ok && !Object.keys(db).some(k => k.endsWith('/A') || db[k] === 'A'));
  deny = true; t('규칙 게시 전: 삭제는 계속 진행 · 카드 없음 · 이름 변경은 준비 중', (await ON.dropPublic('T', 'A')).ok && (await ON.fetchCard('A')).card === null && !(await ON.fetchNames(true)).ok && (await ON.setName(acc, 'Hero3')).msg.includes('준비 중'));
  globalThis.fetch = real;
  const R = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')).rules;
  t('규칙: 이름 · 카드는 본인만 쓰기, 운영자는 삭제만, 카드는 1명씩 읽기', ['names', 'cards', 'titles'].every(k => R[k].$uid['.write'].includes('auth.uid === $uid') && R[k].$uid['.write'].includes('!newData.exists() && $uid !== auth.uid')) && R.cards['.read'] === undefined && R.cards.$uid['.read'] === true);
  t('규칙: 카드 길이 제한이 앱과 같음', R.cards.$uid['.validate'].includes(`<= ${ON.CARD_MAX}`));
}
{ // v2.164.0 화면 배치 (짧은 화면 · 폴드 펼침)
  const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), i = src.indexOf('const BOARD_MIN ='), body = src.slice(i, src.indexOf("window.addEventListener('resize', resize);"));
  const mk = (W, H, need) => { // need(tight) = 판을 뺀 나머지 높이
    const cls = new Set(), cv = { h: 0 }, st = { need };
    const cl = { add: k => cls.add(k), remove: k => cls.delete(k), toggle: (k, on) => (on ? cls.add(k) : cls.delete(k)) };
    const w = { innerWidth: W, innerHeight: H }, asp = 1.26, bw = W - 40;
    const f = new Function('window', '$', 'document', 'getComputedStyle', 'fitCanvas', 'boardCv', 'BOARD_ASPECT', 'pageOver', `${body}; return resize;`)(w, () => ({ style: { setProperty() {} } }), { body: { classList: cl } }, () => ({ paddingLeft: '12', paddingRight: '12', paddingTop: '26', paddingBottom: '8' }), (c, a) => { cv.h = Math.round(bw * a); }, { get clientHeight() { return cv.h; } }, asp, () => cv.h + st.need(cls.has('tight')) - w.innerHeight);
    return { f, cls, cv, st, w };
  };
  let s = mk(390, 844, () => 454); s.f(); t('화면 배치: 일반 폰은 기본 배치', !s.cls.has('tight') && !s.cls.has('side'));
  s = mk(460, 632, tight => (tight ? 291 : 412)); s.f(); t('화면 배치: 짧은 화면은 한 줄 배치로 넘침 없음', s.cls.has('tight') && s.cv.h + 291 <= 632);
  s.st.need = tight => (tight ? 291 : 300); s.f(); t('화면 배치: 전투 중 추천이 줄어도 같은 크기에서는 배치 유지', s.cls.has('tight'));
  s.w.innerWidth = 750; s.w.innerHeight = 700; s.f(); t('화면 배치: 펼치면 좌우 배치', s.cls.has('side') && !s.cls.has('tight'));
  s.w.innerWidth = 460; s.w.innerHeight = 900; s.f(); t('화면 배치: 다시 길어지면 기본 배치로 복귀', !s.cls.has('side') && !s.cls.has('tight'));
}
META.setGenHold(true);
{ // v2.165.0 강화 · 연구 개편
  const M = META, ST = await import('../src/slimetrait.js'), P = o => Object.assign(M.newProfile(), { recipes: [] }, o);
  { const a = P({ gold: 1e6 }), b = P({ gold: 1e6 }), pl = M.planUpgrades(a), r = M.buyUpgradeAll(a);
    let n = 0; for (;;) { const o = Object.keys(M.UPGRADES).filter(k => !M.isMaxed(k, b.upgrades[k]) && !M.upgradeLocked(b, k)).map(k => [M.upgradeCost(k, b.upgrades[k]), k]).sort((x, y) => x[0] - y[0])[0]; if (!o || !M.buyUpgrade(b, o[1]).ok) break; n++; }
    t('한 번에 강화: 싼 것부터 하나씩 산 결과와 같음', r.ok && r.n === n && pl.cost === r.cost && a.gold === b.gold && JSON.stringify(a.upgrades) === JSON.stringify(b.upgrades));
    t('한 번에 강화: 더 살 것이 없으면 골드 그대로', (() => { const g = a.gold, z = M.buyUpgradeAll(a); return !z.ok && a.gold === g; })()); }
  { const a = P({ gold: 1e5 }), b = P({ gold: 1e5 }); for (let i = 0; i < 10; i++) M.buyUpgrade(b, 'atk'); const r = M.buyUpgradeN(a, 'atk', 10);
    t('×10 강화: 한 단계씩 10번과 비용 · 레벨이 같음', r.ok && a.gold === b.gold && a.upgrades.atk === 10 && b.upgrades.atk === 10);
    const c = P({ gold: 100 }); t('×10 강화: 골드가 모자라면 사지 않음', !M.buyUpgradeN(c, 'atk', 10).ok && c.gold === 100 && c.upgrades.atk === 0);
    const d = P({ gold: 1e4 }); M.buyUpgradeN(d, 'atk', Infinity); t('최대 강화: 살 수 있는 만큼 · 골드 음수 없음', d.gold >= 0 && d.gold < M.upgradeCost('atk', d.upgrades.atk));
    const e = P({ gold: 1e9 }); M.buyUpgradeN(e, 'cat', 10); t('×10 강화: 최대 레벨을 넘지 않음', e.upgrades.cat === M.UPGRADES.cat.max && !M.buyUpgradeN(e, 'cat', 10).ok);
    t('×10 강화: 잠긴 항목은 거절', !M.buyUpgradeN(P({ gold: 1e9 }), 'twin', 10).ok); }
  { const worst = (lv, tries) => { const p = P({ crystals: 1e6, megaUp: lv, slimeTarget: 'FIRE' }); for (let i = 1; i <= tries; i++) { const r = M.buyMegaUp(p, 0.9999); if (r.success) return i; } return 0; };
    t('확정 게이지: 메가 Lv5~29는 40번째, Lv30부터 60번째에 반드시 성공', worst(5, 70) === 40 && worst(29, 70) === 40 && worst(30, 70) === 60);
    const p = P({ crystals: 1e6 }); p.research.fire = 30; let n = 0; while (!M.buyResearch(p, 'fire', 0.9999).success && n < 50) n++; t('확정 게이지: 속성 연구는 15번째에 성공 · 성공 뒤 초기화', n === 14 && p.research.fire === 31 && p.resFail.fire === 0);
    const q = P({ crystals: 1e6 }); q.research.fire = 30; q.resFail = { fire: 14 }; t('확정 게이지: 저장 후 불러와도 유지', M.loadProfile({ getItem: () => JSON.stringify(q) }).resFail.fire === 14); }
  { const p = P({ crystals: 1000, megaUp: 10, slimeTarget: 'FIRE' }), r = M.buyMegaUpN(p, 10, () => 0.9999); t('메가 연속 10회: 모두 실패하면 10회 · 💎200', !r.success && r.tries === 10 && r.spent === 200 && p.crystals === 800 && p.megaFail === 10);
    let k = 0; const s = M.buyMegaUpN(p, 10, () => (++k < 3 ? 0.9999 : 0)); t('메가 연속: 성공하면 바로 멈춤', s.success && s.tries === 3 && p.megaUp === 11 && p.crystals === 800 - 60);
    const z = P({ crystals: 44, megaUp: 10, slimeTarget: 'FIRE' }), y = M.buyMegaUpN(z, 10, () => 0.9999); t('메가 연속: 💎이 모자라면 가능한 횟수만', y.tries === 2 && z.crystals === 4);
    const u = P({ crystals: 9999 }); u.research.fire = 25; const v = M.buyResearchN(u, 'fire', 10, () => 0.9999); t('연구 연속: 100% 구간은 Lv30에서 멈춤 · 비용 합계', v.success && u.research.fire === 30 && v.tries === 5 && v.spent === 26 + 27 + 28 + 29 + 30);
    const w = M.buyResearchN(u, 'fire', 10, () => 0.9999); const w2 = M.buyResearchN(u, 'fire', 10, () => 0.9999); t('연구 연속: 확률 구간은 10회씩 · 남은 횟수만큼만 돌고 확정', !w.success && w.tries === 10 && w2.success && w2.tries === 5 && u.research.fire === 31); }
  { const p = P({ crystals: 1e6, megaUp: 6 }), r = M.buyFx(p, 'U', 5); t('효과 강화 +5: 비용 10+15+20+25+30', r.ok && r.cost === 100 && p.slimeTr.U === 5);
    M.buyFx(p, 'U', 999); t('효과 강화: 상한 Lv50 · 이후 구매 불가', p.slimeTr.U === 50 && 1e6 - p.crystals === 6625 && !M.buyFx(p, 'U').ok);
    const a = P({ crystals: 1e6, megaUp: 6, recipes: ['CAFE', 'OHOH'] }); M.buyFx(a, 'OHOH', 99); t('효과 강화: 오라형은 Lv15까지', a.slimeTr.OHOH === 15 && ST.fxMaxOf('CAFE') === 15 && ST.fxMaxOf('LION') === 50);
    const o = P({ crystals: 1000, megaUp: 6, recipes: ['OHOH'], slimeTr: { OHOH: 20 } }); t('효과 강화: 이미 상한을 넘긴 레벨은 유지', !M.buyFx(o, 'OHOH').ok && o.slimeTr.OHOH === 20 && o.crystals === 1000);
    t('효과 강화: 레시피 없는 비밀 슬라임은 거절', !M.buyFx(P({ crystals: 1000, megaUp: 6 }), 'OHOH').ok);
    const f = P({ crystals: 9, megaUp: 6 }); t('효과 강화: 💎 부족이면 그대로', !M.buyFx(f, 'U').ok && f.crystals === 9 && !M.fxLv(f, 'U')); }
}
{ // v2.166.0 비밀 슬라임 등급
  const M = META, D = await import('../src/data.js'), P = o => Object.assign(M.newProfile(), { recipes: ['SUSHI', 'LION', 'SONIC'] }, o), un = D.JOKES.map(j => j.key).filter(k => !['SUSHI', 'LION', 'SONIC'].includes(k));
  const seq = Array.from({ length: 25 }, (_, n) => { const g = M.gradeInfo(n); return g.name + g.star; });
  t('등급: A1~A5 → S1 … UR5, 25칸', seq.slice(0, 6).join() === 'A1,A2,A3,A4,A5,S1' && seq[10] === 'SR1' && seq[15] === 'SSR1' && seq[20] === 'UR1' && seq[24] === 'UR5');
  t('등급: 능력치 A5 +8 · S1 +10 · SR1 +20 · SSR1 +30 · UR1 +40 · UR5 +50', [4, 5, 10, 15, 20, 24].map(n => M.gradeInfo(n).pct).join() === '8,10,20,30,40,50');
  t('등급: A1에서 UR5까지 조각 42개', M.gradeLeft(P(), 'SUSHI') === 42);
  { const p = P(); const r = M.recipeDrop(p, 0, un, 10, 0); t('조각: 레시피 조각은 새 레시피에만', r.piece && un.includes(r.key) && M.growPieces(p) === 0 && !M.recipeDrop(p, 0, [], 10, 0).piece); }
  { const p = P(); t('육성 조각: 확률은 최대 20% · 챕터가 오를수록 같거나 높음', M.growRate(1) === 0.05 && M.growRate(10) === 0.2 && Array.from({ length: 9 }, (_, i) => M.growRate(i + 2) >= M.growRate(i + 1)).every(Boolean) && Math.max(...Object.values(M.GROW.rate)) === 0.2);
    t('육성 조각: 확률 경계', M.growDrop(p, 10, 1, 0.2).got === 0 && M.growDrop(p, 10, 1, 0.199).got === 1);
    M.growDrop(p, 10, 1, 0); M.growDrop(p, 10, 1, 0); const x = M.growDrop(p, 10, 1, 0); t('육성 조각: 하루 최대 3개', x.got === 0 && x.capped && M.growPieces(p) === 3);
    M.addGrow(p, 5); t('육성 조각: 박스 몫은 하루 최대에 세지 않음', M.growPieces(p) === 8 && M.growToday(p, 1) === 3);
    t('육성 조각: 다음 날 다시 받음 · 빠른 클리어의 문자열 날짜도 같은 날', M.growDrop(p, 10, 2, 0).got === 1 && M.growToday(p, '2') === 1); }
  { const p = P(); M.addGrow(p, M.gradeLeft(p, 'SUSHI'));
    let k = 0, ups = 0, r; while ((r = M.buyGrade(p, 'SUSHI', 0)).ok) { k++; if (r.up) ups++; } t('등급: 24번 올려 UR★5 · 등급 상승 4번 · 조각 0개', k === 24 && ups === 4 && p.grade.SUSHI === 24 && M.growPieces(p) === 0 && r.msg === '최대 등급입니다.'); }
  { const p = P(), L = o => M.loadProfile({ getItem: () => JSON.stringify({ ...M.newProfile(), recipes: ['SUSHI', 'SONIC'], ...o }) }); M.setSlimeTarget(p, 'Fe'); M.setGradeTarget(p, 'SUSHI');
    t('v2.167.0 특성 대상과 육성 대상은 따로', p.slimeTarget === 'Fe' && p.gradeTarget === 'SUSHI' && M.setSlimeTarget(p, 'LION').ok && p.gradeTarget === 'SUSHI' && M.setGradeTarget(p, '').ok && p.slimeTarget === 'LION');
    t('v2.167.0 육성: 레시피 없는 비밀 · 원소는 거절', !M.setGradeTarget(p, 'OHOH').ok && !M.setGradeTarget(p, 'Fe').ok);
    const a = L({ slimeTarget: 'SUSHI' }), b = L({ slimeTarget: 'SONIC' }), c = L({ slimeTarget: 'U', pieceTo: 'SUSHI' }), d = L({ slimeTarget: 'U' }), e = L({ slimeTarget: 'SUSHI', gradeTarget: '' });
    t('v2.167.0 예전 저장 이어받기: 육성 대상', a.gradeTarget === 'SUSHI' && a.slimeTarget === 'SUSHI' && b.gradeTarget === 'SONIC' && b.slimeTarget === '' && c.gradeTarget === 'SUSHI' && c.slimeTarget === 'U' && d.gradeTarget === '' && e.gradeTarget === ''); }
  { const p = P({ growPc: 5, grade: { SUSHI: 14 } }), f = M.buyGrade(p, 'SUSHI', 0.3), a = [f.ok, f.success, f.up, p.grade.SUSHI, p.growPc].join(), s = M.buyGrade(p, 'SUSHI', 0.299);
    t('등급: 실패하면 조각만 소모하고 등급 유지', a === 'true,false,false,14,3' && s.success && s.up && p.grade.SUSHI === 15 && p.growPc === 1);
    const at = (n, r) => M.buyGrade(P({ growPc: 9, grade: { SUSHI: n } }), 'SUSHI', r).success;
    t('v2.177.0 등급별 성공률: A 80 · S 50 · SR 30 · SSR 15 · UR 7 (도전할 때의 등급)', M.GRADES.map(g => g.rate).join() === '0.8,0.5,0.3,0.15,0.07' && [[0, .8], [4, .8], [5, .5], [9, .5], [10, .3], [14, .3], [15, .15], [19, .15], [20, .07], [23, .07]].every(([n, r]) => at(n, r - 1e-6) && !at(n, r)) && M.gradeInfo(24).rate === 0); }
  { const p = P({ growPc: 1, grade: { SUSHI: 10 } }); t('등급: 조각이 모자라면 그대로', !M.buyGrade(p, 'SUSHI').ok && p.grade.SUSHI === 10 && p.growPc === 1); }
  { const p = P({ grade: { SUSHI: 24 } }), a = ENG.codexSlime('joke', 'SUSHI', M.modsOf(P()), 5), b = ENG.codexSlime('joke', 'SUSHI', M.modsOf(p), 5), c = ENG.codexSlime('joke', 'LION', M.modsOf(P()), 5), d = ENG.codexSlime('joke', 'LION', M.modsOf(p), 5);
    t('등급: UR★5 공격 · 체력 ×1.5, 다른 슬라임은 그대로', Math.abs(b.atk / a.atk - 1.5) < 1e-9 && Math.abs(b.maxhp / a.maxhp - 1.5) < 0.01 && c.atk === d.atk && c.maxhp === d.maxhp);
    const mk = q => { const s = createGame(3, { chapter: 5, mods: M.modsOf(q) }); s.round = 60; for (let x = 0; x < 3; x++) { const v = ENG.codexSlime('joke', 'SUSHI', M.modsOf(q), 5); v.id = 9e5 + x; s.cells[0][0][x] = v; } const res = makeMega(s, [0, 1, 2].map(x => ({ x, y: 0, z: 0 }))); return { s, m: s.megas[0], res }; };
    const A = mk(P()), B = mk(p); t('등급: 메가에도 ×1.5', A.m && B.m && Math.abs(B.m.atk / A.m.atk - 1.5) < 1e-9 && Math.abs(B.m.maxhp / A.m.maxhp - 1.5) < 0.01);
    setMods(A.s, M.modsOf(p)); t('등급: 전투 중에 올려도 메가에 바로 반영', Math.abs(A.m.atk / B.m.atk - 1) < 1e-9 && Math.abs(A.m.maxhp - B.m.maxhp) <= 2); }
  { const L = o => M.loadProfile({ getItem: () => JSON.stringify({ ...M.newProfile(), recipes: ['SUSHI'], ...o }) });
    const q = L({ grade: { SUSHI: 7, Fe: 3, LION: 'x' }, gradePc: { SUSHI: 5, U: 3 }, pieceTo: 'SUSHI' }); t('등급: 저장 후 유지 · 잘못된 값 제거', q.grade.SUSHI === 7 && Object.keys(q.grade).length === 1);
    t('육성 조각: 예전 등급 조각을 1:1로 한 번만 전환', q.growPc === 5 && !('gradePc' in q) && !('pieceTo' in q) && L(q).growPc === 5 && q.gradeTarget === 'SUSHI');
    const z = L({ grade: { SUSHI: 999 }, gradePc: { SUSHI: 999 }, pieceTo: 'zz' }); t('등급: 과한 값은 상한으로', z.grade.SUSHI === 24 && z.growPc === 999 && L({ growPc: 1e9 }).growPc === M.GROW.max && L({ growPc: 'x' }).growPc === 0);
    const old = L({}); t('등급: 예전 저장도 정상', M.gradeStep(old, 'SUSHI') === 0 && M.growPieces(old) === 0 && !Object.keys(M.modsOf(old).slimeGr).length); }
  { const p = P({ crystals: 100, megaUp: 6 }); t('v2.167.0 육성: 효과가 없는 비밀 슬라임도 등급 대상으로 고를 수 있음 · 특성은 거절', M.setGradeTarget(p, 'SONIC').ok && p.gradeTarget === 'SONIC' && !M.setSlimeTarget(p, 'SONIC').ok && !M.buyFx(p, 'SONIC').ok && p.crystals === 100 && M.traitName('SONIC') === '소닉'); }
}
META.setGenHold(true);
{ // v2.162.0 각성 보류 → v2.170.0 운영자 페이지에서 켜기/끄기 · 예전 저장 이전
  const M = META, raw = o => ({ getItem: () => JSON.stringify({ ...M.newProfile(), v: 1, stones: 1000, recipes: ['LION', 'SUN'], genV: undefined, ...o }), setItem() {} }), again = p => M.loadProfile({ getItem: () => JSON.stringify(p), setItem() {} });
  t('각성 설정: 기본 · 없음 · 잘못된 값은 꺼짐', [undefined, null, {}, { on: 'true' }, { on: 1 }, { on: false }].every(c => !M.setAwakenConfig(c) && !M.genOpen()) && M.setAwakenConfig({ on: true }) && M.genOpen());
  const full = Object.assign(M.newProfile(), { v: 1, towerBest: 200, megaUp: 99, recipes: JOKES.map(j => j.key), genV: 4, genLv: 5, spDeck: ['LION', 'SUN'] });
  M.setAwakenConfig(null);
  t('각성 꺼짐: 조건을 채워도 각성 불가 · Lv1 취급 · 각성 칸 닫힘', !M.awaken(full).ok && M.genLv(full) === 1 && M.modsOf(full).genLv === 1 && M.spDeckOf(full).length === 0);
  const kept = again(full); M.setAwakenConfig({ on: true }); t('각성: 껐다가 다시 켜면 각성 단계와 칸이 그대로 이어짐', M.genLv(kept) === 5 && M.spDeckOf(kept).join() === 'LION,SUN'); M.setAwakenConfig(null);
  for (const [nm, o] of [['v2.161', { genV: 2, genLv: 5, stoneSpent: 700, genTry: 4, genMiss: 30, spDeck: ['LION'] }], ['v2.162 롤백됨', { genV: 3, genLv: 1, stoneSpent: 0, genBak: { lv: 5, spent: 700, tries: 4, miss: 30, sp: ['LION'] } }], ['v2.169 운영자', { genV: 3, genLv: 5, stoneSpent: 700, genTry: 4, spDeck: ['LION'] }]]) {
    const p = M.loadProfile(raw(o)); M.setAwakenConfig({ on: true }); const player = M.genLv(p) === 1 && M.stonesLeft(p) === 1000 && p.stoneSpent === 0 && p.spDeck.length === 0 && !('genTry' in p) && again(p).genBak.lv === 5; M.setAwakenConfig(null);
    const q = again(p); M.setAdminMode(true); const ok = M.restoreGen(q) && M.genLv(q) === 5 && M.spDeckOf(q).join() === 'LION' && M.stonesLeft(q) === 1000 && !M.restoreGen(q) && M.genLv(again(q)) === 5; M.setAdminMode(false);
    t(`각성 이전(${nm}): 플레이어는 Lv1 · 돌 전부 보유, 운영자는 단계 유지 · 쓴 돌 반환`, player && ok);
  }
  t('각성 이전: 각성하지 않은 저장은 변화 없음', (() => { const p = M.loadProfile(raw({})); return !p.genBak && p.stones === 1000 && M.stonesLeft(p) === 1000 && p.genLv === 1; })());
  const fsx = await import('node:fs'), rd = f => fsx.readFileSync(new URL(f, import.meta.url), 'utf8'), W = JSON.parse(rd('../database.rules.json')).rules.config.awaken;
  t('규칙: config/awaken 누구나 읽기 · 운영자만 쓰기 · on은 참/거짓', W['.read'] === true && /admins/.test(W['.write']) && /child\('on'\)\.isBoolean/.test(W['.validate']));
  t('각성 설정: 게임이 서버 설정을 받고 운영자 페이지에 켜기 버튼이 있음', /setAwakenConfig\(CONF\?\.awaken\)/.test(rd('../src/main.js')) && /id="awToggle"/.test(rd('../admin.html')) && /saveAwaken\(acc, next\)/.test(rd('../src/admin.js')));
}
{ // v2.173.0 무한의 탑 시즌
  const T = await import('../src/tseason.js'), SE = await import('../src/season.js'), M = META, HR = 3600000, at = s => Date.parse(s + '+09:00'), rd = f => readFileSync(new URL(f, import.meta.url), 'utf8');
  t('탑 시즌: 시즌 3 = 2026-12-30 05:00 ~ 2027-01-18 05:00, 시즌 4부터 4주씩 · 레이드 시즌이 바뀌는 날에 시작', T.tsStart(3) === at('2026-12-30T05:00:00') && T.tsEnd(3) === at('2027-01-18T05:00:00') && T.tsEnd(4) === at('2027-02-15T05:00:00') && [3, 4, 5, 9].every(n => T.tsNo(T.tsStart(n)) === n && T.tsNo(T.tsStart(n) - 1) === n - 1) && [4, 5, 9].every(n => SE.weekInSeason(SE.seasonId(T.tsStart(n))) === 1 && T.tsWeeks(n) === 4) && T.tsWeeks(3) === 3);
  t('탑 시즌: 주차는 시즌 시작부터 7일씩', T.tsWeek(T.tsStart(3)) === 1 && T.tsWeek(T.tsStart(3) + 7 * 24 * HR) === 2 && T.tsWeek(T.tsEnd(3) - 1) === 3 && T.tsWeek(T.tsStart(4)) === 1 && T.tsWeek(T.tsEnd(4) - 1) === 4);
  t('탑 시즌: 준비 시간은 12-30 03:00 ~ 05:00뿐 · 맛보기도 닫힘 · 시즌을 끄면 막지 않음', (() => { T.setTsConfig(null); const a = at('2026-12-30T03:00:00'), b = at('2026-12-30T05:00:00'), r = !T.tsLocked(a - 1) && T.tsLocked(a) && T.tsLocked(b - 1) && !T.tsLocked(b) && !T.tsLocked(T.tsStart(4) - 1) && T.tsTryNo(a - 1) === 3 && T.tsTryNo(a) === 0; T.setTsConfig({ on: false, at: 1 }); const off = !T.tsLocked(a); T.setTsConfig(null); return r && off; })());
  T.setTsConfig(null); const s3 = T.tsStart(3);
  t('탑 시즌: 시작 1초 전까지 꺼짐, 시작하면 자동으로 켜짐', T.tsLive(s3 - 1000) === 0 && T.tsLive(s3) === 3 && T.tsLive(T.tsStart(4)) === 4);
  { const s4 = T.tsStart(4), a3 = at('2026-12-26T05:00:00'); t('탑 시즌: 5종 공개는 시작 7일 전부터, 첫 시즌은 2026-12-26부터', T.tsUpcoming(a3 - 1) === 0 && T.tsUpcoming(a3) === 3 && T.tsUpcoming(s3 - 1) === 3 && T.tsUpcoming(s3) === 0 && T.tsUpcoming(s4 - 7 * 24 * HR - 1) === 0 && T.tsUpcoming(s4 - 7 * 24 * HR) === 4); }
  t('탑 시즌: 운영자 미리 해보기는 시작 전에도 시즌 3 규칙', T.tsLive(s3 - 30 * 24 * HR, true) === 3);
  t('탑 시즌: 운영자 설정 on:false면 꺼짐, 잘못된 값 · 없음 · on:true는 켜짐', !T.setTsConfig({ on: false, at: 1 }) && T.tsLive(s3) === 0 && T.tsUpcoming(s3 - HR) === 0 && [undefined, null, {}, { on: 'false' }, { on: true, at: 1 }].every(c => T.setTsConfig(c) && T.tsLive(s3) === 3));
  const attr = Object.fromEntries(ELEMENTS.map(e => [e.sym, e.attr])), ns = Array.from({ length: 40 }, (_, i) => i + 3);
  t('탑 시즌: 매 시즌 서로 다른 속성 5종 · 지난 시즌과 겹치지 않음', ns.every(n => { const f = T.tsFive(n); return f.length === 5 && new Set(f.map(k => attr[k])).size === 5 && f.every(k => T.TS_POOL.includes(k) && M.DECK_POOL.includes(k)) && !f.some(k => T.tsFive(n - 1).includes(k)); }));
  t('탑 시즌: 공개된 시즌 3 · 4의 5종 고정', T.tsFive(3).join() === 'Fe,ELEC,N,O,U' && T.tsFive(4).join() === 'Hg,Mg,F,FIRE,He');
  t('탑 시즌: 추천 덱 8종은 5종을 포함하고 화학 조합 7종 이상 (레시피 없이)', ns.every(n => { const d = T.tsDeck(n); return d.length === 8 && new Set(d).size === 8 && T.tsFive(n).every(k => d.includes(k)) && T.chemOf(d).length >= 7; }));
  // 엔진 규칙
  const mk = (tower, tse) => { const s = createGame(5, { ...(tower ? { tower: 1 } : { chapter: 5 }), autoField: false, tse }); s.round = 12; s.cells[0].forEach(r => r.fill(null)); s.queue = []; s.catalysts = 50; return s; };
  const lay = (s, syms, lv = 5) => syms.map((k, i) => { const [x, y] = PATH[i * 2]; put(s, k, x, y, 0); getCell(s, x, y, 0).lv = lv; return { x, y, z: 0 }; });
  const R3 = T.tsRules(3); { const M3 = (tse, k, chapter) => { const s = mk(!chapter, tse), r = makeMega(s, lay(s, [k, k, k])); return { s, r, m: s.megas[0] }; }, a = M3(null, 'H'), b = M3(R3, 'H'), c = M3(R3, 'Fe'), d = M3(null, 'Fe');
    t('v2.183.0 시즌 탑: 5종이 아닌 원소도 메가 가능 · 공격 · 체력 −20%, 5종은 +20%', b.r.ok && /−20%/.test(b.r.msg) && Math.abs(b.m.atk / a.m.atk - 0.8) < 1e-9 && Math.abs(b.m.maxhp / a.m.maxhp - 0.8) < 0.01 && b.m.hp === b.m.maxhp && b.m.def === a.m.def && Math.abs(c.m.atk / d.m.atk - 1.2) < 1e-9 && Math.abs(c.m.maxhp / d.m.maxhp - 1.2) < 0.01 && c.m.hp === c.m.maxhp && !/%/.test(c.r.msg));
    { const n = M3(null, 'H', true); t('v2.184.0 시즌 규칙이 없으면 메가 배율 1배', n.m.atk > 0 && ENG.tseMegaMul(n.s, 'H') === 1 && ENG.tseMegaMul(n.s, 'Fe') === 1); }
    const st = (tse, k) => { const s = mk(true, tse); makeMega(s, lay(s, [k, k, k])); const l = lay(s, [k, k, k]); makeMega(s, l); return s.megas[0]; }; t('v2.183.0 ★ 합체해도 배율 그대로 (두 번 적용되지 않음)', st(R3, 'H').star === 2 && Math.abs(st(R3, 'H').atk / st(null, 'H').atk - 0.8) < 1e-9 && Math.abs(st(R3, 'Fe').atk / st(null, 'Fe').atk - 1.2) < 1e-9);
    const s = mk(true, R3); lay(s, ['Fe', 'Fe', 'Fe', 'H', 'H', 'H', 'N']); const L = ENG.craftable(s), i = f => L.findIndex(f); t('v2.183.0 추천 목록: 시즌 메가 → 추천 조합 → 약한 메가 순서', i(c => c.recipe.key === 'FeM') === 0 && i(c => c.recipe.key === 'NH3') > 0 && i(c => c.weak) === L.length - 1 && L.at(-1).recipe.key === 'HM'); }
  { const s = mk(true, R3); t('시즌 탑: 시즌 원소는 3마리로 메가', makeMega(s, lay(s, ['Fe', 'Fe', 'Fe'])).ok && s.megas.length === 1); }
  { const s = mk(true, null); t('시즌이 아닌 탑: 모든 원소 메가 가능', !s.tse && makeMega(s, lay(s, ['H', 'H', 'H'])).ok); }
  { const s = mk(false, R3); t('챕터에는 시즌 규칙이 들어가지 않음', !s.tse && ENG.tseBuff(s, 'compound', 'NH3') === CFG.COMBO_BUFF && makeMega(s, lay(s, ['H', 'H', 'H'])).ok); }
  const comb = (tse, syms) => { const s = mk(true, tse), l = lay(s, syms), r = combine(s, l); return { s, r, c: getCell(s, l[0].x, l[0].y, 0) }; };
  { const a = comb(null, ['Fe', 'S']), b = comb(R3, ['Fe', 'S']), c = comb(null, ['H', 'U']), d = comb(R3, ['H', 'U']);
    t('v2.180.0 화학 · 속성 조합 2배: 시즌 탑과 시즌이 아닌 탑이 같고, 두 번 곱해지지 않음', CFG.COMBO_BUFF === 2 && a.c.kind === 'compound' && c.c.kind === 'fusion' && [[a, b, CFG.COMPOUND_MUL], [c, d, CFG.FUSION_MUL]].every(([x, y, m]) => x.c.atk === y.c.atk && x.c.maxhp === y.c.maxhp && Math.abs(x.c.kindMul - m * 2) < 1e-9));
    { const at0 = CFG.COMBO_BUFF_RAID_AT, mul = o => { const s = createGame(5, { chapter: 5, autoField: false, ...o }); s.cells[0].forEach(r => r.fill(null)); s.queue = []; s.catalysts = 50; const l = lay(s, ['Fe', 'S']); combine(s, l); return getCell(s, l[0].x, l[0].y, 0).kindMul / CFG.COMPOUND_MUL; };
      t('v2.180.0 화학 조합 2배: 챕터 · 레이드에도 적용, 레이드는 12/28 05:00 시작하는 주부터', at0 === at('2026-12-28T05:00:00') && mul({}) === 2 && mul({ raid: 'king', now: at0 }) === 2 && mul({ raid: 'shield', now: at0 - 1 }) === 1 && mul({ now: at0 - 1 }) === 2); }
    const M2 = q => { const s = q.s; s.cells[0].forEach(r => r.fill(null)); const l = [0, 2].map(i => { const [x, y] = PATH[i]; s.cells[0][y][x] = { ...q.c, id: s.nextId++ }; return { x, y, z: 0 }; }); makeMega(s, l); return s.megas[0]; };
    const x = M2(a), y = M2(b); const q = comb(null, ['Fe', 'S']); q.c.kindMul /= 2; q.c.atk /= 2; q.c.maxhp /= 2; const z = M2(q); t('v2.180.0 조합 메가에도 2배', x && y && z && x.atk === y.atk && Math.abs(x.atk / z.atk - 2) < 1e-9 && Math.abs(x.maxhp / z.maxhp - 2) < 0.02); }
  { t('v2.179.0 시즌 추천 조합: 시즌 3은 PH3 · UO2 · H2O2 · NH3, 매 시즌 추천 덱으로 만들 수 있는 4종', T.tsStars(3).join() === 'PH3,UO2,H2O2,NH3' && T.tsStars(2).length === 0 && ns.every(n => { const l = T.tsStars(n), c = T.chemOf(T.tsDeck(n)).map(r => r.key); return l.length === 4 && new Set(l).size === 4 && l.every(k => c.includes(k) || FUSIONS.some(f => f.key === k)); }));
    { // v2.194.0 시즌 4부터 화학 2 + 속성 2
      const S4 = Array.from({ length: 30 }, (_, i) => i + 4), isF = k => FUSIONS.some(f => f.key === k), W = n => ENG.fusionWays(T.tsDeck(n));
      t('시즌 4부터 추천 조합: 화학 2종 + 속성 2종 (추천 덱으로 레시피 없이 만들 수 있음)', S4.every(n => { const l = T.tsStars(n); return l.length === 4 && l.slice(0, 2).every(k => T.chemOf(T.tsDeck(n)).some(r => r.key === k)) && l.slice(2).every(k => isF(k) && W(n)[k]); }));
      t('시즌 4 추천 조합: HF · MgS · 백열 마그네슘 · 수은증기', T.tsStars(4).join() === 'HF,MgS,Mg_FIRE,Hg_FIRE');
      t('시즌 추천 조합: 최근 두 시즌과 겹치지 않음', S4.every(n => !T.tsStars(n).some(k => T.tsStars(n - 1).includes(k) || T.tsStars(n - 2).includes(k))), S4.filter(n => T.tsStars(n).some(k => T.tsStars(n - 1).includes(k) || T.tsStars(n - 2).includes(k))).join());
      t('화학 · 속성 조합 키는 서로 겹치지 않음', !FUSIONS.some(f => RECIPES.some(r => r.key === f.key)));
      const R4 = T.tsRules(4), p = comb(R4, ['Hg', 'FIRE']), q = comb(null, ['Hg', 'FIRE']), o = comb(R4, ['F', 'FIRE']);
      t('시즌 추천 속성 조합: 공격 · 체력 2.5배, 다른 속성 조합은 2배', p.c.key === 'Hg_FIRE' && Math.abs(p.c.atk / q.c.atk - 2.5 / 2) < 1e-9 && Math.abs(p.c.maxhp / q.c.maxhp - 2.5 / 2) < 0.03 && o.c.key === 'NAPALM' && ENG.tseBuff(o.s, 'fusion', 'NAPALM') === 2);
      const mg = v => { const s = v.s; s.cells[0].forEach(r => r.fill(null)); const l = [0, 2].map(i => { const [x, y] = PATH[i]; s.cells[0][y][x] = { ...v.c, id: s.nextId++ }; return { x, y, z: 0 }; }); makeMega(s, l); return s.megas[0]; }, m1 = mg(p), m2 = mg(q);
      t('시즌 추천 속성 조합: 메가도 2.5배', !!m1 && !!m2 && Math.abs(m1.atk / m2.atk - 2.5 / 2) < 1e-9);
      const z = mk(true, R4); lay(z, ['Hg', 'FIRE', 'Mg', 'He', 'F']); const C = ENG.craftable(z).map(c => c.recipe.key); t('추천 목록: 시즌 추천 속성 조합이 앞에 보임', ['Hg_FIRE', 'Mg_FIRE'].every(k => C.includes(k)) && C.indexOf('Hg_FIRE') < 3, C.join());
    }
    const a = comb(null, ['N', 'H', 'H', 'H']), b = comb(R3, ['N', 'H', 'H', 'H']); t('v2.179.0 시즌 추천 조합: 덱과 상관없이 공격 · 체력 2.5배, 저장 후에도 유지', a.c.key === 'NH3' && Math.abs(b.c.kindMul / CFG.COMPOUND_MUL - 2.5) < 1e-9 && Math.abs(b.c.atk / a.c.atk - 2.5 / 2) < 1e-9 && Math.abs(b.c.maxhp / a.c.maxhp - 2.5 / 2) < 0.03 && ENG.tseBuff(ENG.restoreGame(ENG.serializeGame(b.s)), 'compound', 'NH3') === 2.5);
    const mega = q => { const s = q.s; s.cells[0].forEach(r => r.fill(null)); const l = [0, 2].map(i => { const [x, y] = PATH[i]; s.cells[0][y][x] = { ...q.c, id: s.nextId++ }; return { x, y, z: 0 }; }); makeMega(s, l); return s.megas[0]; }, x = mega(a), y = mega(b); t('v2.179.0 시즌 추천 조합: 메가도 2.5배', x && y && Math.abs(y.atk / x.atk - 2.5 / 2) < 1e-9);
    t('v2.179.0 시즌 추천 조합: 나머지는 2배, 비밀 · 원소는 그대로', ENG.tseBuff(b.s, 'compound', 'H2O') === 2 && ENG.tseBuff(b.s, 'fusion', 'MAGNET') === 2 && ENG.tseBuff(b.s, 'joke', 'SUSHI') === 1 && ENG.tseBuff(b.s, 'element', 'N') === 1);
    const s = mk(true, R3); lay(s, ['N', 'H', 'H', 'H', 'S', 'O', 'O']); const L = ENG.craftable(s); t('v2.179.0 추천 목록: 추천 조합이 강한 순서로 맨 앞', L.slice(0, 2).map(c => c.recipe.key).join() === 'H2O2,NH3' && L.findIndex(c => c.recipe.key === 'NO2') > 1); }
  { const a = comb(null, ['S', 'U', 'N']), b = comb(R3, ['S', 'U', 'N']); t('시즌 탑: 비밀 족보는 버프 없음', b.c.kind === 'joke' && Math.abs(a.c.atk - b.c.atk) < 1e-9); }
  { const s = mk(true, R3); lay(s, ['Fe', 'S', 'U', 'N', 'O', 'H']); const L = ENG.craftable(s), i = f => L.findIndex(f), fu = L.filter(c => c.type === 'fusion');
    t('시즌 탑: 추천에 속성 합성 최대 3개, 버프 조합이 비밀 족보보다 앞', fu.length >= 1 && fu.length <= 3 && i(c => c.type === 'joke') > i(c => c.type === 'compound') && fu.every(c => ENG.recipeHint(s, c.list).state === 'fusion' && ENG.recipeHint(s, c.list).fusion.key === c.recipe.key));
    const n = mk(true, null); lay(n, ['Fe', 'S', 'U', 'N', 'O', 'H']); t('시즌이 아닌 탑: 추천은 예전 그대로', !ENG.craftable(n).some(c => c.type === 'fusion')); }
  { const s = mk(true, R3); lay(s, ['Fe', 'S']); const q = ENG.restoreGame(ENG.serializeGame(s)); t('시즌 탑: 일시정지 저장 후에도 규칙 유지', q.tse?.no === 3 && q.tse.five.length === 5 && ENG.tseMegaMul(q, 'H') === 0.8 && ENG.tseMegaMul(q, 'Fe') === 1.2 && ENG.megaAllowed(q, 'H', false)); }
  { const run = (tse, fav = ['SUN']) => { const s = mk(true, tse); s.knownJokes = ['SUN']; s.autoFav = fav; s.catalysts = 60; lay(s, ['Fe', 'Br']); for (let i = 0; i < 3; i++) autoPlay(s); return Object.keys(s.made || {}).length; };
    t('v2.185.0 시즌 탑 자동: 즐겨찾기가 있으면 즐겨찾기만 (시즌이 아닐 때와 같음)', run(R3) === 0 && run(null) === 0);
    t('v2.185.0 시즌 탑 자동: 즐겨찾기가 없으면 모든 조합', run(R3, []) > 0); }
  // 저장
  { const p = M.newProfile(); p.towerBest = 126; const a = T.tsRecord(p, 3, 40), b = T.tsRecord(p, 3, 30); t('시즌 기록: 더 높은 층만 · 최고 기록과 별개', a.isNew && !b.isNew && p.ts.best === 40 && p.towerBest === 126);
    p.ts.deck = T.tsDeck(3); const q = M.loadProfile({ getItem: () => JSON.stringify({ ...p, v: 1 }) }); t('시즌 기록: 저장 · 불러오기 유지', q.ts.no === 3 && q.ts.best === 40 && q.ts.deck.join() === T.tsDeck(3).join());
    t('시즌 기록: 새 시즌이면 0부터 · 예전 덱과 최고 기록은 그대로', T.tsGet(q, 4).best === 0 && T.tsOpen(q, 4).best === 0 && q.ts.no === 4 && q.towerBest === 126 && q.deck.join() === p.deck.join());
    const bad = o => M.loadProfile({ getItem: () => JSON.stringify({ ...M.newProfile(), ts: o }) }).ts; t('시즌 기록: 잘못된 값 정리', bad('x') === undefined && bad({ no: 1 }) === undefined && bad({ no: 3, best: 5000, deck: ['H', 'H'] }).best === 999 && bad({ no: 3, best: -4, deck: ['H'] }).deck === null && bad({ no: 3, best: -4 }).best === 0); }
  // 서버 규칙 · 앱 연결
  { const r = JSON.parse(rd('../database.rules.json')).rules, u = r.tseason.$no.$uid; t('규칙: 탑 시즌 순위 누구나 읽기 · 본인만 등록 · 운영자는 삭제만 · 층은 올라가기만', r.tseason['.read'] === true && r.tseason.$no['.indexOn'].includes('score') && u['.write'] === r.ranking.$uid['.write'] && u['.validate'] === r.ranking.$uid['.validate'] && />= data\.child\('floor'\)/.test(u['.validate']));
    t('규칙: config/tseason 운영자만 쓰기 · on은 참/거짓', r.config.tseason['.read'] === true && /admins/.test(r.config.tseason['.write']) && /isBoolean/.test(r.config.tseason['.validate'])); }
  t('탑 시즌: 게임 · 운영자 페이지 · 서비스 워커 연결', /setTsConfig\(CONF\?\.tseason\)/.test(rd('../src/main.js')) && /id="tsToggle"/.test(rd('../admin.html')) && /src\/tseason\.js/.test(rd('../sw.js')));
}
{ // v2.174.0 탑 시즌 보상
  const T = await import('../src/tseason.js'), M = META, p = M.newProfile(), rec = f => { T.tsRecord(p, 3, f); return T.tsClaim(p, 3); };
  const a = rec(29), b = rec(65), c = rec(70), d = rec(112), e = rec(150);
  t('시즌 층 보상: 단계마다 한 번만, 건너뛴 단계는 함께', a === null && b.floors.join() === '30,60' && b.dia === 10 && b.box === 1 && c === null && d.floors.join() === '110' && d.box === 1 && d.dia === 0 && e === null);
  { const q = M.loadProfile({ getItem: () => JSON.stringify({ ...p, v: 1 }) }); T.tsRecord(q, 3, 160); t('시즌 층 보상: 저장 후에도 다시 받지 않음 · 새 시즌에는 다시 받음', q.ts.got === 110 && T.tsClaim(q, 3) === null && (T.tsRecord(q, 4, 31), T.tsClaim(q, 4)).floors.join() === '30' && T.tsClaim(q, 3) === null); }
  { const q = M.newProfile(); let n = 0; for (let i = 0; i < 30; i++) if (T.tsGrowRoll(q, 3, 0.001)) n++;
    const s = M.loadProfile({ getItem: () => JSON.stringify(q) }), bad = M.loadProfile({ getItem: () => JSON.stringify({ ...M.newProfile(), ts: { no: 3, best: 1, gp: 99 } }) });
    t('시즌 육성 조각: 시즌에 10개까지 · 저장 후에도 유지 · 새 시즌에 다시', n === 10 && s.ts.gp === 10 && !T.tsGrowRoll(s, 3, 0) && T.tsGrowRoll(s, 4, 0) && s.ts.gp === 1 && bad.ts.gp === 10 && !T.tsGrowRoll(M.newProfile(), 3, 0.02)); }
  t('시즌 층 보상: 잘못 저장된 값은 0으로', M.loadProfile({ getItem: () => JSON.stringify({ ...M.newProfile(), ts: { no: 3, best: 50, got: 45 } }) }).ts.got === 0);
  t('시즌 순위 보상: 1 · 2 · 3위와 4~10위, 11위부터 없음 · 칭호 없음', [1, 2, 3, 4, 10].map(r => { const x = T.tsRankReward(r); return `${x.dia}/${x.box}`; }).join() === '30/3,20/2,10/1,5/0,5/0' && T.tsRankReward(11) === null && T.tsRankReward(0) === null && T.TS_RANKS.every(x => !('title' in x)));
  const end = T.tsEnd(3), ent = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`u${i}`, { nick: `P${i}`, floor: 120 - i, score: (120 - i) * 1e10, at: end - 5000 }]));
  ent.admin = { nick: '운영자', floor: 300, score: 300e10, at: end - 1 }; ent.late = { nick: '늦음', floor: 200, score: 200e10, at: end + 3600000 }; ent.u1.floor = 120; ent.u1.score = 120e10 + 5;   // 같은 층: 먼저 도달(점수 높음)이 위
  const s = T.tsSettle(ent, 3, new Set(['admin'])); t('시즌 정산: 10명 · 운영자와 시즌이 끝난 뒤 기록 제외 · 같은 층은 먼저 도달한 순', s.top.length === 10 && s.players === 13 && s.top[0].uid === 'u1' && s.top[1].uid === 'u0' && s.top[9].rank === 10 && T.tsSettle({}, 3).top.length === 0);
  // 정산 스크립트를 가짜 서버로 실행
  const fsy = await import('node:fs'), os = await import('node:os'), dir = fsy.mkdtempSync(`${os.tmpdir()}/tsea-`), f = `${dir}/db.json`, load = () => JSON.parse(fsy.readFileSync(f, 'utf8'));
  const pre = `import fs from 'node:fs';const F=${JSON.stringify(f)};const off=+process.env.T_NOW-Date.now(),dn=Date.now.bind(Date);Date.now=()=>dn()+off;
globalThis.fetch=async(url,o={})=>{const u=new URL(url),J=(b,s=200)=>new Response(JSON.stringify(b),{status:s}),m=o.method||'GET';if(u.host.includes('identitytoolkit'))return J({localId:'admin',idToken:'t',refreshToken:'r',expiresIn:'3600'});if(!u.host.includes('firebasedatabase'))return J({},404);
const db=JSON.parse(fs.readFileSync(F,'utf8')),k=u.pathname.slice(1).replace('.json','').split('/');let q=db;for(const x of k.slice(0,-1))q=(q[x]??=(m==='GET'?undefined:{}))??{};if(m==='GET')return J(q[k.at(-1)]??null);
if(process.env.T_FAIL&&u.pathname.includes('/users/'+process.env.T_FAIL+'/grant'))return J({error:'x'},500);const b=o.body?JSON.parse(o.body):null;if(b&&b.at)b.at=1;q[k.at(-1)]=b;fs.writeFileSync(F,JSON.stringify(db));return J(b)}`;
  fsy.writeFileSync(`${dir}/pre.mjs`, pre); const reset = () => fsy.writeFileSync(f, JSON.stringify({ admins: { admin: true }, users: { admin: { nick: '운영자' }, u0: { grant: { gold: 500, crystals: 7, stones: 0, raid: false, at: 1 } } }, tseason: { 3: ent } }));
  const run = (now, args = [], env = {}) => { const r = spawnSync(process.execPath, ['--import', `file://${dir}/pre.mjs`, new URL('./tseason.mjs', import.meta.url).pathname, ...args], { encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: '', FB_SERVER_KEY: '', ADMIN_NICK: '운영자계정', ADMIN_PW: 'pw123456', T_NOW: String(now), ...env } }); return { code: r.status, out: r.stdout + r.stderr }; };
  const after = end + 30 * 60000;
  reset(); { const x = run(end - 3600000), y = run(end - 3600000, ['--season', '3']), db = load(); t('시즌 정산 실행: 시즌 중에는 지급하지 않음', x.code === 0 && /끝난 탑 시즌이 없습니다/.test(x.out) && y.code === 1 && /진행 중/.test(y.out) && !db.seasonResult && !db.users.u1); }
  { const x = run(after, ['--dry']), db = load(); t('시즌 정산 실행: 시험 실행은 기록 · 지급 없음', x.code === 0 && /1위 P1 120층 · 💎30 📦3/.test(x.out) && !db.seasonResult && !db.users.u1); }
  { const x = run(after, [], { T_FAIL: 'u4' }), db = load(); t('시즌 정산 실행: 한 명이 실패하면 완료로 표시하지 않음', x.code === 1 && !db.seasonResult.t3.done && db.users.u1.grant.crystals === 30 && !db.users.u4);
    db.users.u1 = {}; fsy.writeFileSync(f, JSON.stringify(db)); const y = run(after + 7 * 864e5), d2 = load(); t('시즌 정산 실행: 다시 실행하면 못 받은 사람에게만 지급하고 완료', y.code === 0 && d2.seasonResult.t3.done === true && !d2.users.u1.grant && d2.users.u4.grant.crystals === 5);
    t('시즌 정산 실행: 받지 않은 레이드 우편과 합산 · 11위 이하와 운영자는 없음', d2.users.u0.grant.crystals === 27 && d2.users.u0.grant.gold === 500 && d2.users.u0.grant.boxes === 2 && !d2.users.u10 && !d2.users.u12 && !d2.users.late && !d2.users.admin.grant);
    const before = fsy.readFileSync(f, 'utf8'), z = run(after + 14 * 864e5); t('시즌 정산 실행: 완료된 시즌은 건너뜀', z.code === 0 && /이미 지급을 마친/.test(z.out) && fsy.readFileSync(f, 'utf8') === before); }
  fsy.rmSync(dir, { recursive: true, force: true });
  const w = readFileSync(new URL('../.github/workflows/tower-season.yml', import.meta.url), 'utf8'); t('시즌 정산 예약: 월요일 05:30 KST · 수동 실행은 시험이 기본 · 레이드 정산과 동시에 돌지 않음', w.includes("'30 20 * * 0'") && /default: true/.test(w) && /group: raid-season/.test(w));
}
{ // 레이드 주간 정산: 마감까지 대기 · 놓친 주 자동 지급 (가짜 서버)
  const R = await import('../src/season.js'), fsy = await import('node:fs'), os = await import('node:os'), dir = fsy.mkdtempSync(`${os.tmpdir()}/raids-`), f = `${dir}/db.json`, load = () => JSON.parse(fsy.readFileSync(f, 'utf8'));
  fsy.writeFileSync(`${dir}/pre.mjs`, `import fs from 'node:fs';const F=${JSON.stringify(f)};let off=+process.env.T_NOW-Date.now();const dn=Date.now.bind(Date),st=setTimeout;Date.now=()=>dn()+off;
globalThis.setTimeout=(fn,ms,...a)=>{if(ms>=3e4&&process.env.T_JUMP){off+=ms;return st(fn,0,...a)}return st(fn,ms,...a)};
globalThis.fetch=async(url,o={})=>{const u=new URL(url),J=(b,s=200)=>new Response(JSON.stringify(b),{status:s}),m=o.method||'GET';if(u.host.includes('identitytoolkit'))return J({localId:'admin',idToken:'t',refreshToken:'r',expiresIn:'36000'});if(!u.host.includes('firebasedatabase'))return J({},404);
const db=JSON.parse(fs.readFileSync(F,'utf8')),k=u.pathname.slice(1).replace('.json','').split('/');let q=db;for(const x of k.slice(0,-1))q=(q[x]??=(m==='GET'?undefined:{}))??{};if(m==='GET')return process.env.T_BAD&&u.pathname.includes('/season/'+process.env.T_BAD)?J({error:'x'},500):J(q[k.at(-1)]??null);
const fix=v=>v&&typeof v==='object'?(v['.sv']?Date.now():Object.fromEntries(Object.entries(v).map(([a,c])=>[a,fix(c)]))):v;q[k.at(-1)]=o.body?fix(JSON.parse(o.body)):null;fs.writeFileSync(F,JSON.stringify(db));return J({})}`);
  const W = R.sidOfNo(6), close = R.seasonClose(W), ent = (sid, uid, score) => ({ [R.raidBossOfSeason(sid)]: { [uid]: { nick: uid, score, at: R.seasonStart(sid) + 9e6, days: 1 } } }), done = { done: true, attPaid: true, at: 1 };
  const reset = res => fsy.writeFileSync(f, JSON.stringify({ admins: { admin: true }, users: { admin: { nick: '운영자' } }, season: { [W - 1]: ent(W - 1, 'old', 900), [W]: ent(W, 'cur', 700) }, seasonResult: res }));
  const run = (now, args = [], env = {}) => { const r = spawnSync(process.execPath, ['--import', `file://${dir}/pre.mjs`, new URL('./season.mjs', import.meta.url).pathname, ...args], { encoding: 'utf8', timeout: 20000, env: { ...process.env, GITHUB_STEP_SUMMARY: '', FB_SERVER_KEY: '', ADMIN_NICK: '운영자계정', ADMIN_PW: 'pw123456', T_JUMP: '1', T_NOW: String(now), ...env } }); return { code: r.status, out: r.stdout + r.stderr }; };
  const prevDone = { [W - 4]: done, [W - 3]: done, [W - 2]: done, [W - 1]: done };
  reset(prevDone); { const x = run(close - 3.8 * 36e5, ['--wait']), db = load(); t('레이드 정산: 마감 전에 시작하면 기다렸다가 이번 주를 지급', x.code === 0 && /기다렸다가/.test(x.out) && db.seasonResult[W].done === true && db.users.cur.grant.crystals === R.RANK_DIA[0] && !db.users.old);
    const a = fsy.readFileSync(f, 'utf8'), y = run(close + 36e5, ['--wait']); t('레이드 정산: 다음 예약은 건너뛰고 두 번 지급하지 않음', y.code === 0 && /이미 정산 완료/.test(y.out) && fsy.readFileSync(f, 'utf8') === a); }
  reset(prevDone); { const a = fsy.readFileSync(f, 'utf8'), x = run(close - 3 * 36e5), y = run(close - 5 * 36e5, ['--wait']); t('레이드 정산: 수동 실행이나 마감이 많이 남은 때는 기다리지도 지급하지도 않음', x.code === 0 && y.code === 0 && !/기다렸다가/.test(x.out + y.out) && fsy.readFileSync(f, 'utf8') === a); }
  reset({ [W - 3]: done, [W - 2]: done }); { const x = run(close + 36e5, ['--dry']), a = load(); t('레이드 정산: 시험 실행은 놓친 주도 계산만', x.code === 0 && /놓친 정산/.test(x.out) && !a.seasonResult[W - 1] && !a.seasonResult[W] && !a.users.old);
    const y = run(close + 36e5, ['--wait']), db = load(); t('레이드 정산: 놓친 주와 이번 주를 함께 지급', y.code === 0 && db.seasonResult[W - 1].done && db.seasonResult[W].done && db.users.old.grant.crystals === R.RANK_DIA[0] && db.users.cur.grant.crystals === R.RANK_DIA[0]); }
  reset({ [W - 3]: done, [W - 2]: done }); { const x = run(close + 36e5, ['--wait'], { T_BAD: String(W - 1) }), db = load(); t('레이드 정산: 놓친 주 처리가 실패해도 이번 주는 지급하고 실패로 알림', x.code === 1 && !db.seasonResult[W - 1] && db.seasonResult[W].done && db.users.cur.grant.crystals === R.RANK_DIA[0]); }
  reset({}); { const x = run(close + 36e5, ['--sid', '6']), db = load(); t('레이드 정산: 주차를 지정하면 그 주만', x.code === 0 && db.seasonResult[W].done && !db.seasonResult[W - 1] && !db.users.old); }
  fsy.rmSync(dir, { recursive: true, force: true });
  const w = readFileSync(new URL('../.github/workflows/raid-season.yml', import.meta.url), 'utf8'); t('레이드 정산 예약: 정각을 피해 토 13:07부터 일 07:07까지 6번 · 예약 실행만 대기 · 대기 시간보다 긴 제한', w.includes("'7 4,6,8,10,13,22 * * 6'") && /"\$EVENT" = "schedule" \]; then ARGS="\$ARGS --wait"/.test(w) && +/timeout-minutes: (\d+)/.exec(w)[1] >= 255);
}
{ // v2.186.0 즐겨찾기 편집: 전투 화면에 고정 버튼, 움직이는 추천 · 즐겨찾기 버튼에는 별을 두지 않음
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), h = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), bat = m.slice(m.indexOf('function renderFavs'), m.indexOf('// ---------- 다층 전장 (v2.26.0)'));
  t('즐겨찾기 편집: 전투 · 덱 화면에서 열리고 추천 버튼에는 별이 없음', h.includes('id="bFav"') && m.includes("$('dFav').onclick") && bat.length > 1000 && !/rstar|fstar|data-rs|data-fs/.test(bat));
}
{ // v2.187.0 탑 이변 카드 (v2.188.0 시즌 3부터)
  const C = await import('../src/tcards.js'), T = await import('../src/tseason.js'), K = Object.keys(C.TCARDS), R4 = T.tsRules(4);
  const mk = (o = {}) => { const s = createGame(5, { tower: 1, autoField: true, tse: R4, ...o }); return s; }, bare = s => { s.cells[0].forEach(r => r.fill(null)); s.queue = []; s.megas = []; s.catalysts = 50; return s; };
  const force = (s, ...ks) => { for (const k of ks) { s.offer = [k]; C.evPick(s, k); s.offer = null; } return s; };
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  t('이변 카드: 17장 · 이득만 있고 대가는 없음 (v2.195.0)', K.length === 17 && K.every(k => { const c = C.TCARDS[k]; return c.icon && c.name && c.up && !('down' in c) && C.EV_GROUPS[c.g] && [...Object.values(c.a || {}), c.gob ? 0 : 1, c.base ? 0 : 1].every(v => v >= 1) && Object.values(c.t || {}).every(v => v <= 1) && !(c.drop > 1); }) && K.length >= C.EV_MAX + 2);
  t('이변 카드: 시즌 3부터 모든 시즌에 유지', !T.tsHasCards(2) && [3, 4, 5, 9, 30].every(n => T.tsHasCards(n) && T.tsRules(n).ev === 1) && mk({ tower: 81, tse: T.tsRules(3) }).offer?.length === 3);
  { T.setTsConfig({ on: true, at: 1, ev: false }); const off = !T.tsHasCards(3) && !T.tsRules(4).ev && T.tsRules(4).five.length === 5 && !mk({ tower: 81, tse: T.tsRules(3) }).offer && T.tsLive(T.tsStart(3)) === 3;
    T.setTsConfig({ on: true, at: 1 }); const old = T.tsHasCards(3); T.setTsConfig({ on: true, at: 1, ev: true }); const on = T.tsHasCards(3); T.setTsConfig(null); t('이변 카드: 운영자가 카드만 끌 수 있고 시즌은 그대로 · 예전 설정값은 켜짐', off && old && on && T.tsHasCards(3)); }
  { const at = (y, m, d, h = 0) => Date.UTC(y, m - 1, d, h) - 9 * 3600000;
    t('맛보기: 시즌 3 시작 전에만 열리고 시즌 4부터는 없음', T.tsTryNo(at(2026, 12, 27, 20)) === 3 && T.tsTryNo(T.tsStart(3) - T.TS_LOCK_MS - 1) === 3 && T.tsTryNo(T.tsStart(3)) === 0 && T.tsTryNo(T.tsStart(4) - 1) === 0 && T.tsTryNo(T.tsStart(5) - 1) === 0);
    T.setTsConfig({ on: false, at: 1 }); const off = T.tsTryNo(at(2026, 12, 27, 20)) === 0; T.setTsConfig(null); t('맛보기: 탑 시즌을 끄면 함께 닫힘', off);
    t('맛보기: 시작 층은 최고 층의 절반 이하', [[0, 1], [19, 1], [61, 31], [117, 51], [126, 61], [145, 71]].every(([b, f]) => T.tsTryFloor(b) === f)); }
  t('이변 카드: 시즌 아님 · 챕터 · 레이드에는 나오지 않음', !mk({ tower: 81, tse: null }).offer && !createGame(5, { chapter: 5, tse: R4 }).offer && !createGame(5, { chapter: 5, raid: 'king', tse: R4 }).offer);
  t('이변 카드: 1 · 11층 시작은 없음, 21층부터 쉼터 수만큼 (최대 10장)', [[1, 0], [11, 0], [21, 1], [31, 1], [41, 2], [81, 4], [491, 10]].every(([f, n]) => { const s = mk({ tower: f }); let c = 0; while (s.offer) { if (s.offer.length !== 3 || new Set(s.offer).size !== 3 || s.offer.some(k => (s.cards || []).includes(k))) return false; if (!C.evPick(s, s.offer[1])) return false; c++; } return c === n && (s.cards || []).length === n; }));
  { const s = mk({ tower: 41 }), o = s.offer.join(), r = ENG.restoreGame(ENG.serializeGame(s)); t('이변 카드: 나갔다 이어해도 같은 3장, 목록에 없는 카드는 못 고름', r.offer.join() === o && C.evDeal(r).join() === o && !C.evPick(r, K.find(k => !r.offer.includes(k))) && !C.evPick(r, 'zzz') && C.evPick(r, r.offer[0]) && r.cards.length === 1 && r.offer.length === 3); }
  { const s = mk({ tower: 20 }); s.phase = 'run'; s.spawnList = []; s.goblins = []; s.tick = 5; for (let i = 0; i < 3 && s.round === 20; i++) step(s); t('이변 카드: 20층을 넘기면 쉼터에서 3장', s.round === 21 && s.rest && s.offer?.length === 3); }
  { const s = force(mk(), 'cata', 'last'), b0 = mk().mods.baseHp; t('이변 카드: 거점 최대 체력이 줄지 않음', s.mods.baseHp === b0 && s.baseHp === b0); }
  { const s = force(mk(), 'react', 'swift', 'supply', 'last', 'mix'), b0 = s.mods.baseHp; const old = JSON.parse(ENG.serializeGame(s)); old.ev = { ...old.ev, a: { e: 0.85 * 1.2, c: 1.25 * 1.2, j: 1.2 }, t: { e: 1.2, c: 1.2, j: 1.2 }, gob: 1.08, base: 0.85, div: [0.04, 0.32] }; old.mods.baseHp = Math.round(b0 * 0.85); old.baseHp = old.mods.baseHp;
    const r = ENG.restoreGame(JSON.stringify(old)), r2 = ENG.restoreGame(ENG.serializeGame(r)); t('이변 카드: 예전 규칙으로 고른 판도 이어하면 대가가 사라짐 (두 번 이어도 같음)', [r, r2].every(g => near(g.ev.a.e, 1.5) && near(g.ev.a.c, 3) && near(g.ev.t.e, 1) && g.ev.gob === 1 && near(g.ev.drop, 0.85) && g.ev.div.join() === C.TCARDS.mix.div.join() && g.ev.base === 1 && Math.abs(g.mods.baseHp - b0) <= 1 && g.baseHp === g.mods.baseHp && g.ev.f.last === 1)); }
  { const s = mk(), c0 = s.catalysts; force(s, 'cata'); s.baseHp = 5; force(s, 'guard'); t('이변 카드: 촉매 창고 +15 · 거점 보수는 전부 회복', s.catalysts === c0 + 15 && s.ev.cat === 1 && s.baseHp === s.mods.baseHp); }
  const el = { kind: 'element', key: 'Fe', atk: 10 }, co = { kind: 'compound', key: 'NH3' }, jo = { kind: 'joke', key: JOKES[0].key }, cm = { kind: 'mega', combo: true, artKey: 'NH3', key: 'NH3M' }, jm = { kind: 'mega', combo: true, artKey: JOKES[0].key, key: JOKES[0].key + 'M' };
  t('이변 카드: 원소 · 조합 · 비밀 구분 (메가는 원본을 따름)', [el, co, jo, cm, jm, { kind: 'mega', key: 'FeM' }].map(C.evCls).join('') === 'ecjcje');
  { const s = force(bare(mk()), 'react'); t('이변 카드: 화학 반응 촉진 · 비밀 공명 배율', near(C.evAtk(s, co), 2) && near(C.evAtk(s, el), 1) && near(C.evAtk(s, jo), 1) && near(C.evAtk(force(s, 'secret'), jo), 2) && near(C.evAtk(s, cm), 2)); }
  { const s = force(bare(mk()), 'bond'); t('이변 카드: 단단한 결합은 받는 피해만', near(C.evTaken(s, co), 0.5) && near(C.evTaken(s, el), 1) && near(C.evAtk(s, co), 1) && C.evTaken(bare(mk()), co) === 1); }
  { const s = force(bare(mk()), 'twin'), a = { ...co, attrs: [] }; s.cells[0][PATH[0][1]][PATH[0][0]] = a; const one = C.evAtk(s, a); s.tick++; s.megas.push({ ...cm }); t('이변 카드: 짝꿍 실험은 메가도 같은 조합으로 셈', near(one, 1) && near(C.evAtk(s, a), C.EV.twinUp) && near(C.evAtk(s, el), 1)); }
  { const s = force(bare(mk()), 'mix'); PATH.slice(0, 10).forEach(([x, y], i) => { s.cells[0][y][x] = { kind: 'compound', key: 'K' + i, attrs: [] }; }); const m = C.evAtk(s, el); s.tick++; PATH.slice(3, 10).forEach(([x, y]) => { s.cells[0][y][x] = null; }); t('이변 카드: 다양한 실험은 종류마다 +0.1배, 최대 2배', near(m, 2) && near(C.evAtk(s, el), 1.3)); }
  { const s = force(bare(mk()), 'rush', 'last'); s.evRun = 100; s.tick = 114; const a = C.evAtk(s, el); s.tick = 115; const b = C.evAtk(s, el); s.baseHp = s.mods.baseHp * 0.5; t('이변 카드: 선제 공격 15초 · 배수진 50%', near(a, C.EV.rushUp) && near(b, 1) && near(C.evAtk(s, el), C.EV.lastUp)); }
  { const s = force(mk(), 'weak', 'boss'); t('이변 카드: 약점 연구 · 보스 사냥꾼', near(C.evHit(s, 100, 1.5, false), 100 * C.EV.weakUp) && near(C.evHit(s, 100, 0.5, true), 100 * C.EV.bossUp) && near(C.evHit(s, 100, 0.5, false), 100) && C.evHit(mk(), 100, 1.5, true) === 100); }
  { const run = (k, roll) => { const s = bare(mk()); if (k) force(s, k); const l = ['Fe', 'S'].map((e, i) => { const [x, y] = PATH[i * 2]; put(s, e, x, y, 0); return { x, y, z: 0 }; }); s.rng = () => roll; const r = combine(s, l); return { n: s.cells.flat(2).filter(Boolean), r, s }; }, a = run('', 0), b = run('dup', 0), c = run('dup', 0.9), d = run('recyc', 0.5);
    t('이변 카드: 이중 합성은 확률로 하나 더, 재료 회수는 새 슬라임 1마리', a.n.length === 1 && b.n.length === 2 && b.n[0].key === b.n[1].key && /하나 더/.test(b.r.msg) && b.s.catalysts === a.s.catalysts && c.n.length === 1 && d.n.length === 2 && d.n.some(x => x.kind === 'element')); }
  { const s = force(bare(mk()), 'mheal'), l = ['Fe', 'Fe', 'Fe', 'H'].map((e, i) => { const [x, y] = PATH[i * 2]; put(s, e, x, y, 0); const c = getCell(s, x, y, 0); c.lv = 5; c.hp = 1; return { x, y, z: 0 }; }), h = getCell(s, l[3].x, l[3].y, 0); makeMega(s, l.slice(0, 3)); t('이변 카드: 별의 축복은 메가를 만들 때 회복', near(h.hp, 1 + h.maxhp * C.EV.heal)); }
  { const s = force(bare(mk()), 'react', 'mix', 'dup'); s.phase = 'run'; for (let i = 0; i < 40; i++) { ENG.autoPlay(s); step(s); } const r = ENG.restoreGame(ENG.serializeGame(s)); const same = near(C.evAtk(r, co), C.evAtk(s, co)); step(r); t('이변 카드: 저장했다 이어해도 효과 유지', same && r.ev.div[1] === 1 && r.ev.f.dup === 1 && r.cards.length === 3); }
  { const n = { e: 0, c: 10, j: 0, sum: 10, kinds: 1, pair: 1, base: 1 }; t('이변 카드: 내 전장 추천은 조합이 많으면 조합 카드, 원소만 있으면 화학 반응 촉진은 맨 뒤', ['react', 'twin', 'bond'].includes(K.slice().sort((a, b) => C.evScore(b, n) - C.evScore(a, n))[0]) && K.every(k => C.evScore(k, { ...n, e: 10, c: 0, kinds: 0, pair: 0 }) >= C.evScore('react', { ...n, e: 10, c: 0, kinds: 0, pair: 0 }))); }
  { const s4 = T.tsStart(4), d = 864e5; t('운영자 미리 해보기: 시즌 번호를 골라 켬 (시즌 진행 중에도 다음 시즌)', T.tsLive(T.tsStart(3) - 5 * d, 4) === 4 && T.tsLive(s4 - d, 4) === 4 && T.tsLive(s4 - d, 1) === 3 && T.tsLive(s4 - d, 0) === 3 && T.tsLive(T.tsStart(3) - 5 * d, 99) <= 4); }
  { const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), h = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), w = readFileSync(new URL('../sw.js', import.meta.url), 'utf8'); t('이변 카드: 화면 연결 · 오프라인 파일 목록', h.includes('id="evBadge"') && m.includes('if (g?.offer && !anyModal') && w.includes("'./src/tcards.js'")); }
}
{ // v2.187.1 레이드 화면의 시즌 출석 안내는 지급 기준(seasonAttTiers)에서 만든다
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), head = m.slice(m.indexOf('🎁 시즌 보상:'), m.indexOf('정산 때 지급)</small>'));
  t('레이드 안내: 시즌 출석 보상 일수를 직접 적지 않음', head.length > 50 && head.includes('seasonAttTiers(ss.sid)') && !/\d+일|\d주/.test(head));
}
{ // v2.191.0 🤖 풀오토
  const F = await import('../src/fullauto.js'), M = META, rd = f => readFileSync(new URL(f, import.meta.url), 'utf8'), prof = o => Object.assign(M.newProfile(), { recipes: [] }, o), D = () => F.faClean(null, true);
  t('풀오토 공개 범위: 기본 · 잘못된 값은 관리자만', [undefined, null, {}, { mode: 'x' }, { mode: 'admin' }].every(c => F.faOpenFor(c, true) && !F.faOpenFor(c, false)) && !F.faOpenFor({ mode: 'off' }, true) && F.faOpenFor({ mode: 'all' }, false));
  const c0 = D(); t('풀오토 설정: 처음에는 강화가 모두 꺼짐 · Lv5 슬라임 구매 꺼짐', !c0.up.on && ['mega', 'fx', 'res', 'grade'].every(k => !c0.up[k].on) && !c0.shop.slime.on && c0.shop.cat.on && c0.shop.repair.on);
  t('풀오토 설정: 플레이어는 많은 판 수를 고를 수 없음 · 잘못된 값 정리', F.faClean({ runs: { ch: 30, tower: 30 } }, false).runs.ch === 'quest' && F.faClean({ runs: { ch: 30, tower: 30 } }, false).runs.tower === 1 && F.faClean({ runs: { ch: 30, tower: 30 } }, true).runs.ch === 30 && [[], 'a', 5, { shop: 3, up: [], runs: null, keepD: -5, ch: 'x' }].every(v => JSON.stringify(F.faClean(v, true)) === JSON.stringify(c0)) && F.faClean({ shop: { cat: { on: true, n: 999 } } }).shop.cat.n === F.FA_LIMIT.cat);
  t('풀오토 설정: 저장하고 다시 읽어도 같음', (() => { const c = F.faClean({ where: 'tower', ch: 7, runs: { ch: 5, tower: 10 }, keepG: 1e8, keepD: 0, shop: { on: false, slime: { on: true, n: 2 } }, up: { on: true, mega: { on: true, n: 3 }, res: { on: true, n: 2, attr: 'fire' }, grade: { on: true, to: 0 } } }, true); return JSON.stringify(F.faClean(JSON.parse(JSON.stringify(c)), true)) === JSON.stringify(c) && c.up.grade.to === 0 && c.keepD === 0 && c.ch === 7; })());
  const env = o => ({ bought: { cat: 0, repair: 0, slime: 0 }, gold: 5e6, baseHp: 100, baseMax: 100, price: () => 2000, can: () => true, wantCat: () => true, ...o });
  t('풀오토 상점: 거점이 절반 아래면 수리 먼저 · 촉매는 필요할 때만', F.faShopPick(c0, env({ baseHp: 49 })) === 'repair' && F.faShopPick(c0, env()) === 'cat' && F.faShopPick(c0, env({ wantCat: () => false })) === '' && F.faShopPick(c0, env({ baseHp: 50, wantCat: () => false })) === '' && F.faShopPick(c0, env({ baseHp: 0, wantCat: () => false })) === '');
  t('풀오토 상점: 남겨 둘 골드 · 정한 횟수 · 끔을 지킴', F.faShopPick(c0, env({ gold: 1e6 + 1999 })) === '' && F.faShopPick(c0, env({ gold: 1e6 + 2000 })) === 'cat' && F.faShopPick(c0, env({ bought: { cat: 5, repair: 0, slime: 0 } })) === '' && F.faShopPick({ ...c0, shop: { ...c0.shop, on: false } }, env({ baseHp: 1 })) === '' && F.faShopPick(c0, env({ can: () => false })) === '');
  const up = o => { const c = D(); c.keepD = 500; c.up.on = true; for (const [k, v] of Object.entries(o)) Object.assign(c.up[k], { on: true }, v); return c; };
  { const p = prof({ crystals: 555 }), r = F.faUpgrade(p, up({ mega: { n: 10 } }), () => 0); t('풀오토 강화: 남겨 둘 💎 아래로 쓰지 않음', p.crystals === 515 && r[0].n === 2 && r[0].win === 2 && r[0].spent === 40 && r[0].to === 2 && r[0].why === 'dia'); }
  { const p = prof({ crystals: 9999, megaUp: 5 }), q = prof({ crystals: 9999, megaUp: 5, slimeTarget: 'Fe' }); const a = F.faUpgrade(p, up({ mega: { n: 3 }, fx: {}, res: { attr: '' }, grade: {} }), () => 0), b = F.faUpgrade(q, up({ mega: { n: 1 } }), () => 0); t('풀오토 강화: 대상을 고르지 않았으면 쓰지 않고 쉼 · 고르면 진행', p.crystals === 9999 && a.length === 4 && a.every(e => e.n === 0) && a[0].why === 'pick' && a[1].why === 'lock' && a[2].why === 'pick' && a[3].why === 'pick' && b[0].to === 6 && M.fxLv(q, 'Fe') === 1); }
  { const p = prof({ crystals: 9999 }), c = D(); c.up.mega.on = true; t('풀오토 강화: 전체 스위치가 꺼져 있으면 아무것도 하지 않음', F.faUpgrade(p, c, () => 0).length === 0 && p.crystals === 9999); }
  { const p = prof({ crystals: 99999, megaUp: 10, slimeTarget: 'Fe', slimeTr: { Fe: M.fxMaxOf('Fe') - 1 } }), r = F.faUpgrade(p, up({ fx: { n: 5 } }), () => 0)[0]; t('풀오토 강화: 특성은 최대 단계에서 멈춤', r.n === 1 && r.why === 'max' && M.fxLv(p, 'Fe') === M.fxMaxOf('Fe') && p.crystals === 99999 - M.fxCost(M.fxMaxOf('Fe') - 1) && Object.keys(p.slimeTr).length === 1); }
  { const p = prof({ crystals: 9999 }), r = F.faUpgrade(p, up({ res: { n: 2, attr: 'fire' } }), () => 0)[0]; t('풀오토 강화: 속성 연구는 고른 속성만 정한 횟수', r.n === 2 && p.research.fire === 2 && Object.values(p.research).reduce((a, v) => a + v, 0) === 2 && p.crystals === 9999 - 3 && r.spent === 3); }
  { const k = JOKES[0].key, mk = () => prof({ recipes: [k], gradeTarget: k, growPc: 200 }), p = mk(), q = mk(), z = mk(); z.growPc = 3; const r = F.faUpgrade(p, up({ grade: { to: 1 } }), () => 0)[0], f = F.faUpgrade(z, up({ grade: { to: 4 } }), () => 0.999)[0];
    t('풀오토 강화: 육성은 고른 등급의 ★5에서 멈춤 · 조각이 모자라면 멈춤', M.gradeInfo(M.gradeStep(p, k)).name === 'S' && M.gradeInfo(M.gradeStep(p, k)).star === 5 && r.why === 'to' && r.spent === r.n * 1 && f.why === 'pc' && f.win === 0 && M.growPieces(z) === 0 && F.faGradeStop(4) === M.GRADE.max && M.gradeStep(q, k) === 0); }
  { const g = F.faMerge(F.faMerge([], [{ k: 'mega', key: '', n: 5, win: 1, spent: 100, from: 3, to: 4, why: '' }]), [{ k: 'mega', key: '', n: 2, win: 0, spent: 40, from: 4, to: 4, why: 'dia' }]); t('풀오토 강화: 여러 판의 기록을 합침', g.length === 1 && g[0].n === 7 && g[0].spent === 140 && g[0].from === 3 && g[0].to === 4 && g[0].why === 'dia'); }
  const ses = (where, runs) => F.faNew(F.faClean({ where, runs: { [where]: runs } }, true)), run = (s, ...w) => { for (const x of w) F.faRecord(s, { won: !!x, gold: 10, floor: 3 }); return s; };
  t('풀오토 진행: 정한 판 수에서 끝남', F.faNext(run(ses('ch', 5), 1, 1, 1, 1)).go && F.faNext(run(ses('ch', 5), 1, 1, 1, 1, 1)).why === 'done' && F.faNext(run(ses('tower', 5), 0, 0, 0, 0)).go);
  t('풀오토 진행: 챕터는 2번 연속으로 지면 멈춤 (중간에 이기면 이어감)', F.faNext(run(ses('ch', 10), 1, 0, 0)).why === 'lose' && F.faNext(run(ses('ch', 10), 0, 1, 0)).go);
  t('풀오토 진행: 퀘스트까지는 남은 수가 0이면 끝 · 최대 10판', F.faNext(run(ses('ch', 'quest'), 1, 0, 1), 1).go && F.faNext(run(ses('ch', 'quest'), 1), 0).why === 'done' && F.faNext(run(ses('ch', 'quest'), 1, 0, 1, 0, 1, 0, 1, 0, 1, 0), 2).why === 'cap' && F.faTotal(run(ses('ch', 'quest'), 1), 4) === 5 && (() => { const s = run(ses('ch', 5), 1); s.stop = true; return F.faNext(s).why === 'stop'; })());
  { const g = createGame(7, { chapter: 1, deck: ['H', 'O', 'C', 'Fe', 'N', '불', 'He', '전기'].filter(x => ELEMENTS.some(e => e.sym === x)) }); g.catalysts = 0; let want = 0; const base = createGame(7, { chapter: 1, deck: g.deck }); base.catalysts = 0;
    for (let i = 0; i < 60; i++) { ENG.autoPlay(g); const a = JSON.stringify([g.cells, g.queue, g.catalysts]); if (ENG.autoWantsCat(g)) want++; if (JSON.stringify([g.cells, g.queue, g.catalysts]) !== a) want = -1e9; ENG.autoPlay(base); step(g); step(base); }
    const same = JSON.stringify(g.cells) === JSON.stringify(base.cells); g.catalysts = 1; const has = ENG.autoWantsCat(g); g.catalysts = 0; g.autoNoCombo = true;
    t('풀오토 상점: 촉매가 없어 조합을 못 하는지 확인해도 판은 그대로 · 촉매가 있거나 조합이 꺼져 있으면 사지 않음', want > 0 && same && !has && !ENG.autoWantsCat(g), JSON.stringify([want, same, has])); }
  { // v2.192.1 철벽 방패: 탑에서 잡지도 놓치지도 못해 판이 끝나지 않던 문제
    const run = opt => { const g = createGame(5, { ...opt, mods: { ...createGame(5, opt).mods, hp: 1e9 }, deck: ['H', 'O', 'C', 'Fe', 'N', 'He', 'U', 'S'] }); return g; };
    const g = run({ tower: 1 }); for (let i = 0; i < 40; i++) { ENG.autoPlay(g); if (g.phase === 'run') { g.spawnList = []; g.goblins = []; } step(g); }
    g.phase = 'prep'; g.round = 220; ENG.rollRound(g); g.prepLeft = 1; g.goblins = []; g.baseHp = g.mods.baseHp; let n = 0;
    while (n++ < 400 && g.round === 220 && g.phase !== 'over') step(g);
    t('철벽 방패(탑 220층): 튼튼한 슬라임에게 붙잡혀도 400초 안에 끝남', g.boss !== 'shield' || g.round > 220 || g.phase === 'over');
    t('철벽 방패(탑 220층): 거점에 닿지 않고 붙잡힌 채 쓰러짐', g.round === 221 && n < 400, `${g.round} ${n}`);
    const r = createGame(5, { chapter: 5, raid: 'shield', mods: { ...createGame(5, { chapter: 5 }).mods, hp: 1e9 } }); for (let i = 0; i < 90; i++) { ENG.autoPlay(r); step(r); }
    const b = r.goblins.find(x => x.type === 'shield'); t('철벽 방패(레이드): 갇혀도 체력이 저절로 줄지 않음', !!b && b.fatigue === 0);
  }
  { // v2.192.0 ⚡ 풀오토 도핑
    const dn = (foes, baseHp) => F.faDopeNow({ foes, baseHp, baseMax: 100 });
    t('풀오토 도핑: 거점 앞에 3마리 이상 몰렸을 때만 · 거점 20% 아래면 쉼', !dn(2, 100) && dn(3, 100) && dn(9, 20) && !dn(9, 19));
    t('풀오토 도핑: 설정은 참 · 거짓만 저장', F.faClean({ dope: false }).dope === false && F.faClean({ dope: true }).dope === true && F.faClean({ dope: 'x' }).dope === F.FA_DEFAULT.dope);
    const mk = o => { const g = createGame(11, { tower: 9, deck: ['H', 'O', 'C', 'Fe', 'N', 'He', 'U', 'S'] }); for (let i = 0; i < 25; i++) { ENG.autoPlay(g); step(g); } return Object.assign(g, o); };
    const spend = (keep, cat, fav = []) => { const g = mk({ autoKeep: keep, autoFav: fav }); let lo = 99; for (let i = 0; i < 12; i++) { g.catalysts = cat; ENG.autoPlay(g); lo = Math.min(lo, g.catalysts); step(g); } return lo; };
    t('도핑용 촉매: 풀오토가 정한 수만큼만 남기고 조합 · 정하지 않으면 예전처럼 탑은 15개', spend(null, 15) === 15 && spend(undefined, 15) === 15 && spend(15, 15) === 15 && spend(9, 9) === 9, JSON.stringify([spend(null, 15), spend(15, 15), spend(9, 9)]));
    const fv = keep => { const g = mk({ autoFav: ['H2O'], autoKeep: keep, catalysts: 5 }); g.cells[0].forEach(r => r.fill(null)); ['H', 'H', 'O'].forEach((e, i) => { const [x, y] = PATH[i]; g.queue = [{ id: 900 + i, sym: e }]; placeFromQueue(g, 0, x, y, 0); const q = getCell(g, x, y, 0); q.lv = 5; }); g.queue = []; ENG.autoPlay(g, 1); return g.catalysts; };
    t('도핑용 촉매: 즐겨찾기 조합도 정한 수를 남김 · 정하지 않으면 예전 그대로 모두 사용', fv(null) === 4 && fv(5) === 5 && fv(4) === 4, JSON.stringify([fv(null), fv(5), fv(4)]));
  }
  const m = rd('../src/main.js'), W = JSON.parse(rd('../database.rules.json')).rules.config.fullauto;
  t('풀오토 규칙: 누구나 읽기 · 운영자만 쓰기 · 세 가지 값만', W['.read'] === true && /admins/.test(W['.write']) && W['.validate'].includes('^(off|admin|all)$'));
  t('풀오토: 버튼은 공개 범위에 따라 보이고, 새 판 · 홈에서는 풀오토가 풀림 · 캐시 목록에 있음', /const faOpen = \(\) => faOpenFor\(CONF\?\.fullauto, isAdminNow\(\)\)/.test(m) && /function newGame[^\n]*\n  if \(ui\.fa\) faClear\(\)/.test(m) && /function showHome\(\) \{\n  if \(ui\.fa\) faClear\(\)/.test(m) && rd('../sw.js').includes('./src/fullauto.js'));
  t('풀오토: 플레이어 업데이트 노트에는 나오지 않음', !NOTES.NOTES.some(n => JSON.stringify(n).includes('풀오토')) && NOTES.NOTES_ALL.filter(n => JSON.stringify(n).includes('풀오토')).every(n => n.admin === true));
}
{ // v2.197.0 ⏩ 빠른 등반
  const L = await import('../src/climb.js'), T = await import('../src/tseason.js'), o = b => L.climbOptions(b).map(x => `${x.floor}:${x.dia}`).join(',');
  t('빠른 등반: 기록 50%까지 무료(가장 높은 층 1개), 70%까지 💎1부터 10층마다 +1', o(150) === '71:0,81:1,91:2,101:3' && o(100) === '51:0,61:1,71:2' && o(85) === '41:0,51:1' && o(20) === '11:0' && o(15) === '11:1' && o(14) === '' && o(0) === '' && o(undefined) === '');
  t('빠른 등반: 1~400 모든 기록에서 무료 ≤ 50% · 💎 ≤ 70% · 가격은 1부터 연속', Array.from({ length: 400 }, (_, i) => i + 1).every(b => { const l = L.climbOptions(b), p = l.filter(x => x.dia); return l.every(x => (x.floor - 1) % 10 === 0 && (x.floor - 1) * 10 <= b * (x.dia ? 7 : 5)) && p.every((x, i) => x.dia === i + 1); }));
  t('빠른 등반: 층별 가격 찾기 (무료 구간 아래층은 0)', L.climbDia(150, 91) === 2 && L.climbDia(150, 71) === 0 && L.climbDia(150, 41) === 0);
  const p = META.newProfile(); Object.assign(p.upgrades, { atk: 57, hp: 60, drop: 6, cat: 5, base: 43, twin: 8 }); p.megaUp = 24; p.stones = 435;
  const mk = (mods = META.modsOf(p)) => createGame(77, { tower: 1, tse: T.tsRules(3), deck: T.tsDeck(3), mods, towerGem: { best: 0, left: 20 }, knownJokes: [] }), go = (g, to, cap = 9000) => { const c = L.climbNew(g, to); let r = '', n = 0; while (!r && n++ < cap) r = L.climbTick(c); return { c, r }; };
  const { c, r } = go(mk(), 41), g = c.g, before = { gold: g.gold, cry: g.crystals, n: ENG.slimeCount(g), mega: g.megas.length, cat: g.catalysts };
  t('빠른 등반: 목표 층의 준비 단계에서 멈추고 전장 · 메가 · 촉매가 쌓여 있음', r === 'done' && g.round === 41 && g.phase === 'prep' && before.n >= 15 && before.mega >= 1 && before.cat > 2 && before.cry > 0 && !g.cards?.length, JSON.stringify(before));
  L.climbLand(g);
  t('빠른 등반: 도착하면 건너뛴 층의 💎 · 조각 · 제작 집계는 0, 골드와 전장은 그대로', g.crystals === 0 && g.gemRep === 0 && META.fragsOf(g.fragFrom, g.round) === 0 && META.fragsOf(g.fragFrom, 50) === 1 && !Object.keys(g.made).length && !g.cs && g.gold === before.gold && ENG.slimeCount(g) === before.n && g.megas.length === before.mega && g.prepLeft >= CFG.FIRST_PREP);
  { const C = await import('../src/tcards.js'); let n = 0; while (g.offer && n < 9) { C.evPick(g, g.offer[0]); n++; } t('빠른 등반: 지나온 쉼터만큼(41층 = 2장) 도착해서 카드를 고름', n === 2 && g.cards.length === 2); }
  { const r2 = ENG.restoreGame(ENG.serializeGame(g)); for (let i = 0; i < 30; i++) { ENG.autoPlay(r2); step(r2); } t('빠른 등반: 넘겨받은 판을 저장 · 이어하기해도 진행됨', r2.round >= 41 && r2.fragFrom === 41); }
  const weak = go(mk({ ...META.modsOf(META.newProfile()) }), 101), back = L.climbBack(weak.c);
  t('빠른 등반: 약하면 도중에 멈추고, 막힌 층보다 5층 이상 아래 전장만 돌려줌', weak.r === 'over' && weak.c.floor < 101 && (!back || (back[0] <= weak.c.floor - 5 && L.climbRestore(back).round === back[0])), `${weak.r} ${weak.c.floor} ${back?.[0]}`);
  { const s = mk(), k = L.climbNew(s, 101); s.phase = 'run'; s.spawnList = []; let x = '', n = 0; while (!x && n++ < 3000) { s.goblins = [{ id: 1, type: 'shaman', hp: 1e300, maxhp: 1e300, idx: 1, atk: 0, def: 1e9, spd: 0, leak: 0, st: {}, acc: 0 }]; s.spawnList = []; try { x = L.climbTick(k); } catch (e) { x = 'err ' + e.message; } } t('빠른 등반: 한 층이 끝나지 않으면 멈춘 것으로 처리 (무한 계산 없음)', x === 'stuck' || x === 'over', x); }
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), w = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  t('빠른 등반: 계산 중에는 화면 루프 · 일시정지가 판을 건드리지 않고, 💎은 도착 함수에서만 차감 · 오프라인 목록에 있음', m.includes('if (ui.climb) { requestAnimationFrame(frame); return; }') && m.includes('if (ui.climb) return;') && (m.match(/PROF\.crystals -= dia/g) || []).length === 1 && w.includes("'./src/climb.js'"));
}
{ // v2.198.0 📦 빠른 등반 작은 박스
  const L = await import('../src/climb.js'), S = await import('../src/season.js');
  t('작은 박스: 무료 구간 10층마다 1개, 💎 구간은 제외', L.climbFreeBoxes(200, 101) === 10 && L.climbFreeBoxes(200, 141) === 10 && L.climbFreeBoxes(60, 31) === 3 && L.climbFreeBoxes(20, 11) === 1 && L.climbFreeBoxes(15, 11) === 0 && L.climbFreeBoxes(0, 1) === 0);
  const p = {};
  t('작은 박스: 하루 3개까지, 다음 날 다시 3개', L.climbBoxTake(p, 100, 2) === 2 && L.climbBoxLeft(p, 100) === 1 && L.climbBoxTake(p, 100, 10) === 1 && L.climbBoxTake(p, 100, 1) === 0 && L.climbBoxLeft(p, 100) === 0 && L.climbBoxTake(p, 101, 5) === 3 && p.cbox.day === 101 && p.cbox.n === 3);
  const q = { tbox: { day: 100, n: 3 } };
  t('작은 박스: 탑 박스 상한과 따로 셈', L.climbBoxTake(q, 100, 3) === 3 && q.tbox.n === 3 && !q.quest);
  const tb = S.SMALL_BOX_TABLE, sum = tb.reduce((a, r) => a + r.w, 0);
  const roll = x => S.rollBox(() => x, 1000, tb);
  t('작은 박스: 확률 합 100 · 💎 없음', sum === 100 && !tb.some(r => r.kind === 'crystals') && Array.from({ length: 100 }, (_, i) => roll((i + 0.5) / 100)).every(b => b.crystals === 0));
  const c = {}; for (let i = 0; i < 100; i++) { const b = roll((i + 0.5) / 100); c[b.id] = (c[b.id] || 0) + 1; }
  t('작은 박스: 내용물 비율 40 · 15 · 20 · 5 · 10 · 10', c.sgold3 === 40 && c.sgold6 === 15 && c.sfrag1 === 20 && c.sfrag2 === 5 && c.sgp1 === 10 && c.srp1 === 10, JSON.stringify(c));
  t('작은 박스: 골드는 기본의 3배 · 6배', roll(0).gold === 3000 && roll(0.45).gold === 6000);
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  t('작은 박스: 목표 층 도착 때만 지급 (막혀서 아래층 시작은 제외)', m.includes("const box = floor === c.to ? climbBoxOpen(c.best, floor) : '';") && (m.match(/climbBoxOpen\(/g) || []).length === 2);
}
{ // v2.199.0 빠른 등반 도착 창
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), f = m.slice(m.indexOf('function climbEnd'), m.indexOf('function climbFail'));
  t('빠른 등반 도착 창: 저장한 뒤 보상을 보여 주고, 창을 닫아야 카드 고르기 · 전투로 넘어감', f.indexOf('saveProf(true)') > 0 && f.indexOf('saveProf(true)') < f.indexOf('showClimbDone(g, floor, dia, box)') && !f.includes('closeModal()') && /이변 카드 \$\{cards\}장 고르기/.test(f) && m.includes('climbRewNote(start.floor)'));
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
