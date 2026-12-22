// v2.144.0 지급 속도 · 쌍둥이 상향 시뮬레이션: node tools/up_sim.mjs [판수=4]
//   같은 강화 단계에서 지급 속도 · 쌍둥이 레벨만 바꿔 탑 도달층 · 철벽 방패 레이드 피해를 비교한다.
import { createGame, step, autoPlay, tankDps } from '../src/engine.js';
import { CFG } from '../src/data.js';
import { newProfile, modsOf, UPGRADES } from '../src/meta.js';
const N = +process.argv[2] || 4;
const prof = (up, res, stones, drop, twin) => {
  const p = newProfile();
  for (const k of Object.keys(p.upgrades)) if (!UPGRADES[k].extra) p.upgrades[k] = UPGRADES[k].max !== undefined ? Math.min(UPGRADES[k].max, up) : up;
  p.upgrades.drop = Math.min(drop, UPGRADES.drop.max); p.upgrades.twin = Math.min(twin, UPGRADES.twin.max);
  for (const k of Object.keys(p.research)) p.research[k] = res;
  p.stones = stones; return { p, mods: modsOf(p), deck: p.deck.slice() };
};
const run = s => { let t = 0; while (s.phase !== 'over' && s.phase !== 'won' && t++ < 6000) { autoPlay(s); step(s); } return s; };
const avg = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
for (const lv of [[25, 10, 90], [40, 20, 300]]) {
  for (const [drop, twin] of [[4, 5], [5, 5], [6, 5], [6, 8]]) {
    const pl = prof(...lv, drop, twin), fl = [], dm = [];
    for (let i = 1; i <= N; i++) fl.push(run(createGame(i * 7919, { tower: 1, mods: pl.mods, deck: pl.deck })).round);
    for (let i = 1; i <= N; i++) { const s = run(createGame(i * 7919, { chapter: 5, raid: 'shield', mods: pl.mods, deck: pl.deck, raidScale: { hp: 1, spd: 1 } })); if (s.tank) dm.push(s.tank.dmg); }
    console.log(`PLV ${lv} · 지급 Lv${drop}(${pl.mods.dropEvery}초) · 쌍둥이 Lv${twin}: 탑 평균 ${avg(fl).toFixed(1)}층 · 레이드 피해 ${Math.round(avg(dm)).toLocaleString()}`);
  }
}
