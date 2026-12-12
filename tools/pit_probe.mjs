// 구덩이 기준선 측정 (v2.98.x 계획 2단계): 탑 판을 자동 플레이로 돌리며 구덩이 점유 · 통과(누수) · 메가 공격 범위를 집계한다
//   node tools/pit_probe.mjs [판수=4]       환경 변수: PLV=강화,연구,돌 (기본 100,10,2000) · MODE=tower|chapter · CH=챕터 번호 · FROM=집계 시작 층
import { createGame, step, autoPlay, PATH, columnSlimes, megaAt, towerStage } from '../src/engine.js';
import { CFG } from '../src/data.js';
import { newProfile, modsOf, UPGRADES, adaptiveDiff } from '../src/meta.js';

const N = +process.argv[2] || 4, MODE = process.env.MODE || 'tower', CH = +process.env.CH || 10, FROM = +process.env.FROM || 11;
if (process.env.PIT_CAP) CFG.PIT_CAP = +process.env.PIT_CAP;
if (process.env.SHARE === '1') CFG.PIT_M_SHARE = true;   // 메가층 고블린도 슬라임이 상대
if (process.env.PIT_MEGA) CFG.PIT_MEGA = +process.env.PIT_MEGA;   // 메가층 개방 칸 수(입구에서 N칸, 0 = 꺼짐)   // 구덩이 수용량 시험 (기본 1)
const [up, res, stones] = (process.env.PLV || '100,10,2000').split(',').map(Number);
const p = newProfile();
for (const k of Object.keys(p.upgrades)) if (!UPGRADES[k].extra) p.upgrades[k] = UPGRADES[k].max !== undefined ? Math.min(UPGRADES[k].max, up) : up;
for (const k of Object.keys(p.research)) p.research[k] = res;
p.stones = stones;
const mods = modsOf(p), deck = p.deck.slice();

const agg = { games: 0, ticks: 0, floors: [], leaks: 0, leakHp: 0, satTicks: 0, trapTicks: 0, pitTicks: 0, capTicks: 0, megaGobTicks: 0, megaUnhitTicks: 0, megaZoneCells: 0, slimeCells: 0, megaCount: 0, megaTicks: 0, kills: 0 };
let satNow = 0, leakInSat = 0, leakAll = 0, hordeTicks = 0, leakInHorde = 0;
const leakBy = {}, leakRound = {}, satRound = {}, tickRound = {}, occRound = {};
const pitByThird = [0, 0, 0], cellPit = new Array(PATH.length).fill(0), cellTrap = new Array(PATH.length).fill(0);
let inMega = 0, inSlime = 0;
for (let i = 1; i <= N; i++) {
  const d = MODE === 'chapter' ? adaptiveDiff(mods, CH, deck) : {};
  const s = createGame(i * 7919, MODE === 'chapter' ? { chapter: CH, mods: { ...mods, ...d }, deck, unlocked: CH - 1 } : { tower: 1, mods, deck });
  if (process.env.MEGA === '1') s.megaFirst = true;   // 메가 우선 자동 플레이 (후반 메가 위주 필드 재현)
  let t = 0, lastHp = s.baseHp;
  while (s.phase !== 'over' && s.phase !== 'won' && t++ < 8000) {
    autoPlay(s); step(s);
    { let k = 0; for (const f of s.fx) if (f.k === 'leak') { agg.leaks++; k++; leakAll++; if (satNow > 0) { leakInSat++; } if (s.round >= FROM) { /* 집계 구간 */ } const rb = Math.floor((s.round || 0) / 10) * 10; leakRound[rb] = (leakRound[rb] || 0) + 1; }
      for (let j = s.log.length - 1; j >= 0 && k > 0; j--) { const m = /^(.*) 고블린이 거점에 도달/.exec(s.log[j]); if (m) { leakBy[m[1]] = (leakBy[m[1]] || 0) + 1; k--; } } }
    if (s.baseHp < lastHp) agg.leakHp += lastHp - s.baseHp; lastHp = s.baseHp;
    if (MODE === 'tower' && s.round < FROM) continue;
    agg.ticks++;
    const trap = PATH.map(([x, y]) => columnSlimes(s, x, y).length > 0 || !!megaAt(s, x, y));
    const live = s.goblins.filter(g => !g.dead);
    const pit = live.filter(g => g.pit), walk = live.filter(g => !g.pit);
    const trapN = trap.filter(Boolean).length, occ = new Set(pit.map(g => g.idx));
    { const rb = Math.floor((s.round || 0) / 10) * 10; tickRound[rb] = (tickRound[rb] || 0) + 1; occRound[rb] = (occRound[rb] || 0) + occ.size / (trapN || 1); }
    if (satNow > 0 && !(trapN && walk.length && [...Array(PATH.length).keys()].filter(k => trap[k]).every(k => occ.has(k)))) satNow--;
    agg.trapTicks += trapN; agg.pitTicks += pit.length; agg.capTicks += occ.size;
    if (trapN && walk.length && [...Array(PATH.length).keys()].filter(k => trap[k]).every(k => occ.has(k))) { { agg.satTicks++; satNow = 3; } const rb = Math.floor((s.round || 0) / 10) * 10; satRound[rb] = (satRound[rb] || 0) + 1; }   // 모든 함정 칸이 차 있는데 걷는 고블린이 남음
    const th = Math.ceil(PATH.length / 3);
    for (const g of pit) { pitByThird[Math.min(2, Math.floor(g.idx / th))]++; cellPit[g.idx]++; if (megaAt(s, ...PATH[g.idx])) inMega++; else inSlime++; }
    for (let k = 0; k < PATH.length; k++) if (trap[k]) cellTrap[k]++;
    // 메가 공격 범위: 메가마다 구역 안 빠진 고블린 중 idx 큰 순서 MEGA_MAX_TARGETS마리만 공격
    for (const m of s.megas) {
      const zone = pit.filter(g => { const [x, y] = PATH[g.idx]; return x >= m.zx && x < m.zx + 3 && y >= m.zy && y < m.zy + 3; });
      agg.megaGobTicks += zone.length; agg.megaUnhitTicks += Math.max(0, zone.length - CFG.MEGA_MAX_TARGETS);
    }
    agg.megaCount += s.megas.length; agg.megaTicks++;
  }
  agg.games++; agg.floors.push(s.round); agg.kills += s.kills || 0;
}
const per = (v, d) => (d ? v / d : 0), f1 = v => v.toFixed(1), pc = v => `${(v * 100).toFixed(1)}%`;
const tot = pitByThird.reduce((a, b) => a + b, 0) || 1;
console.log(`${MODE === 'tower' ? `탑 (PLV ${up},${res},${stones}) 집계 ${FROM}층~` : `챕터 ${CH}`} · ${agg.games}판 · 도달 평균 ${f1(agg.floors.reduce((a, b) => a + b, 0) / agg.games)} (${Math.min(...agg.floors)}~${Math.max(...agg.floors)})`);
console.log(`  FLOORS ${agg.floors.join(',')} LEAKS ${(agg.leaks / agg.games).toFixed(1)}`);
console.log(`  거점 누수: 판당 ${f1(agg.leaks / agg.games)}마리 · 거점 피해 판당 ${Math.round(agg.leakHp / agg.games)}`);
console.log(`  함정 칸 평균 ${f1(per(agg.trapTicks, agg.ticks))}칸 · 빠진 고블린 평균 ${f1(per(agg.pitTicks, agg.ticks))}마리 · 점유 칸 ${f1(per(agg.capTicks, agg.ticks))}칸 → 점유율 ${pc(per(agg.capTicks, agg.trapTicks))}`);
console.log(`  포화(모든 함정 칸이 차 있는데 걷는 고블린이 남음): ${pc(per(agg.satTicks, agg.ticks))} 틱`);
console.log(`  교전 위치(경로 앞/중/뒤 3등분): ${pitByThird.map(v => pc(v / tot)).join(' / ')}`);
console.log(`  빠진 고블린이 있는 칸: 메가 구역 ${pc(inMega / ((inMega + inSlime) || 1))} · 일반 슬라임 칸 ${pc(inSlime / ((inMega + inSlime) || 1))}`);
console.log(`  메가 평균 ${f1(per(agg.megaCount, agg.megaTicks))}마리 · 구역 안 고블린 평균 ${f1(per(agg.megaGobTicks, agg.ticks))}마리 · 공격 제한(${CFG.MEGA_MAX_TARGETS}) 밖 ${pc(per(agg.megaUnhitTicks, agg.megaGobTicks))}`);
console.log(`  누수 고블린 종류: ${Object.entries(leakBy).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${v}`).join(' · ') || '없음'}`);
console.log(`  누수 중 포화 직후(포화 틱 + 3틱 이내)에 발생한 비율: ${pc(leakAll ? leakInSat / leakAll : 0)} (전체 틱 중 포화 ${pc(per(agg.satTicks, agg.ticks))})`);
console.log(`  층대별(10층 단위) 누수 판당 / 포화 틱 / 점유율: ${Object.keys(tickRound).map(Number).sort((a, b) => a - b).map(b => `${b}대 ${f1((leakRound[b] || 0) / agg.games)}·${pc((satRound[b] || 0) / tickRound[b])}·${pc(occRound[b] / tickRound[b])}`).join(' | ')}`);
console.log(`  칸별 교전(경로 순서, 틱 비중): ${cellPit.map(v => Math.round(v / tot * 100)).join(' ')}`);
