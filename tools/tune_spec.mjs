// 스펙별 승률 측정: 챕터마다 기준 강화 레벨(PLAN_LV) 대비 오프셋별 자동 모드 승률 (적응형 난이도 적용)
// 사용: CH=1,2 OFF=-2,0,4,8,16 N=40 node tools/tune_spec.mjs
import { runBatch, modsAt } from './sim.mjs';
import { PLAN_LV } from '../src/meta.js';
const N = +(process.env.N || 40);
const chs = (process.env.CH || '1,2,3,4,5').split(',').map(Number);
const offs = (process.env.OFF || '-2,0,4,8,16').split(',').map(Number);
for (const ch of chs) {
  const cells = [];
  for (const off of offs) {
    const lv = Math.max(0, PLAN_LV[ch] + off), r = runBatch(N, ch, 'auto', modsAt(lv, Math.floor(lv / 3)));
    cells.push(`${off >= 0 ? '+' : ''}${off}(Lv${lv}) ${Math.round(r.wins / N * 100)}%`);
  }
  console.log(`챕터 ${ch}: ${cells.join(' · ')}`);
}
