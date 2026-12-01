// 보정점 미세 조정: 한 칸(챕터·오프셋)에서 고블린 배율 후보들을 N판씩 측정
// 사용: CH=3 OFF=8 MS=1.8,1.9,2.0 N=60 node tools/tune_scan.mjs
import { runBatch, modsAt } from './sim.mjs';
import { PLAN_LV, planMods, powerOf, newProfile, adaptBase } from '../src/meta.js';
const N = +(process.env.N || 60), ch = +process.env.CH, off = +process.env.OFF;
const lv = Math.max(0, PLAN_LV[ch] + off), mods = modsAt(lv, Math.floor(lv / 3)), ratio = powerOf(mods, newProfile().deck) / powerOf(planMods(PLAN_LV[ch]), null);
for (const m of process.env.MS.split(',').map(Number)) {
  const diff = { diffHp: m, diffAtk: Math.sqrt(m), diffGold: Math.sqrt(m), diffBase: adaptBase(mods, ch, ratio) };
  const r = runBatch(N, ch, 'auto', { ...mods, ...diff, __fixedDiff: true }).wins / N;
  console.log(`챕터${ch} +${off} lnRatio ${Math.log(ratio).toFixed(3)} 배율 ${m} (ln ${Math.log(m).toFixed(3)}) → 승률 ${Math.round(r * 100)}%`);
}
