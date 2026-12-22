// v2.146.0 덱 비교 시뮬레이션: node tools/deck_sim.mjs "FIRE,ELEC,..." [판수=6] [강화,연구,돌]
//   탑 도달층 · 철벽 방패 레이드 피해 · 레이드 왕/폭식 (같은 초당 딜 기준 체력) 처치 시간과 깎은 체력
import { createGame, step, autoPlay, tankDps } from '../src/engine.js';
import { newProfile, modsOf, UPGRADES } from '../src/meta.js';
const deck = process.argv[2].split(','), N = +process.argv[3] || 6, [up, res, st] = (process.argv[4] || '25,10,90').split(',').map(Number);
const p = newProfile(); for (const k in p.upgrades) if (!UPGRADES[k].extra) p.upgrades[k] = Math.min(UPGRADES[k].max ?? up, up, k === 'drop' ? 4 : 1e9);
for (const k in p.research) p.research[k] = res; p.stones = st;
const mods = modsOf(p), run = s => { let t = 0; while (s.phase !== 'over' && s.phase !== 'won' && t++ < 6000) { autoPlay(s); step(s); } return s; };
const avg = a => a.reduce((x, y) => x + y, 0) / a.length, out = [];
const seeds = Array.from({ length: N }, (_, i) => (i + 1) * 7919);
out.push('탑 ' + avg(seeds.map(i => run(createGame(i, { tower: 1, mods, deck })).round)).toFixed(1));
out.push('방패 ' + Math.round(avg(seeds.map(i => run(createGame(i, { chapter: 5, raid: 'shield', mods, deck, raidScale: { hp: 1, spd: 1 } })).tank.dmg)) / 1000) + 'K');
const dps = +process.env.DPS || tankDps(mods, ['FIRE', 'ELEC', 'O', 'H', 'C', 'N', 'Fe', 'He']);   // 덱과 무관한 같은 보스 체력으로 비교
for (const b of ['king', 'glutton']) { const r = seeds.map(i => run(createGame(i, { chapter: 5, raid: b, mods, deck, raidScale: { hp: 1, spd: 1, dps } }))); out.push(`${b} 처치 ${r.filter(s => s.phase === 'won').length}/${N} ${avg(r.map(s => (s.phase === 'won' ? 100 : s.raidPct || 0))).toFixed(0)}% ${avg(r.map(s => s.raidTime || 180)).toFixed(0)}s`); }
console.log(deck.join(',').padEnd(34), out.join(' | '));
