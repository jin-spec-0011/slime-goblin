// 스펙별 승률 평탄화 보정표: 챕터마다 '전투력 비율(ln) → 고블린 배율(ln)' 점을 찾는다 (목표 승률 TARGET, 자동 모드)
// 사용: CH=2 N=24 IT=7 OFF=-2,0,4,8,16 TARGET=0.475 node tools/tune_table.mjs
import { runBatch, modsAt } from './sim.mjs';
import { PLAN_LV, planMods, powerOf, newProfile, adaptBase } from '../src/meta.js';
const N = +(process.env.N || 24), IT = +(process.env.IT || 7), TARGET = +(process.env.TARGET || 0.475);
const ch = +(process.env.CH || 1);
const offs = (process.env.OFF || '-2,0,4,8,16').split(',').map(Number);
const deck = newProfile().deck, planP = powerOf(planMods(PLAN_LV[ch]), null);
const pts = [];
for (const off of offs) {
  const lv = Math.max(0, PLAN_LV[ch] + off), mods = modsAt(lv, Math.floor(lv / 3)), ratio = powerOf(mods, deck) / planP;
  let lo = Math.log(0.05), hi = Math.log(40), best = null;
  for (let it = 0; it < IT; it++) {
    const mid = (lo + hi) / 2, m = Math.exp(mid);
    const diff = { diffHp: m, diffAtk: Math.sqrt(m), diffGold: Math.sqrt(m), diffBase: adaptBase(mods, ch, ratio) };
    const r = runBatch(N, ch, 'auto', { ...mods, ...diff, __fixedDiff: true }).wins / N;
    if (!best || Math.abs(r - TARGET) < Math.abs(best.r - TARGET)) best = { m, r };
    if (r > TARGET) lo = mid; else hi = mid;
  }
  pts.push([+Math.log(ratio).toFixed(3), +Math.log(best.m).toFixed(3)]);
  console.log(`챕터${ch} ${off >= 0 ? '+' : ''}${off}(Lv${lv}) 비율 ${ratio.toFixed(2)} → 배율 ${best.m.toFixed(2)} (승률 ${Math.round(best.r * 100)}%)`);
}
console.log(`TABLE ${ch} ${JSON.stringify(pts)}`);
