// 고블린 밸런스 비교 시뮬레이션 (자동 모드 AI): 챕터 1~10 · 무한의 탑 · 보스 레이드
//   node tools/gob_sim.mjs <chapters|tower|raid> [판수=12]
//   환경 변수: CPATCH='{"2":0.9}' (챕터 숨은 체력 보정) · GPATCH='{"king":{"weak":[],"resist":["elec","rad"]}}' (고블린 속성 덮어쓰기) · RAIDHP=1.3 (레이드 보스 체력 배율) · PROF=mid|low (플레이어 성장 정도)
import { createGame, step, autoPlay, tankDps } from '../src/engine.js';
import { CFG, GOBLINS, CHAPTER_DEBUFF } from '../src/data.js';
import { newProfile, modsOf, UPGRADES, planMods, PLAN_LV, adaptiveDiff, powerOf } from '../src/meta.js';

const mode = process.argv[2] || 'chapters', N = +process.argv[3] || 12;
if (process.env.GPATCH) for (const [k, v] of Object.entries(JSON.parse(process.env.GPATCH))) Object.assign(GOBLINS[k], v);
if (process.env.CPATCH) for (const [ch, c] of Object.entries(JSON.parse(process.env.CPATCH))) CHAPTER_DEBUFF[ch].comp = c;   // 챕터별 숨은 체력 보정 덮어쓰기 {"2":0.9}
if (process.env.KMUL) CFG.RAID_HP_MUL.king = +process.env.KMUL;   // 레이드 왕 기본 체력 배율 덮어쓰기
if (process.env.KEXP) CFG.RAID_SCALE_HP.king = +process.env.KEXP;   // 레이드 왕 전투력 비례 지수 덮어쓰기
if (process.env.TRANGE) CFG.RAID_TANK_RANGE = process.env.TRANGE;   // 탱커 공격 범위 시험: all | cross | cell
if (process.env.RAIDHP) for (const k of Object.keys(CFG.RAID_HP_MUL)) CFG.RAID_HP_MUL[k] *= +process.env.RAIDHP;
const profile = (up, res, stones) => {
  const p = newProfile();
  for (const k of Object.keys(p.upgrades)) if (!UPGRADES[k].extra) p.upgrades[k] = UPGRADES[k].max !== undefined ? Math.min(UPGRADES[k].max, up) : up;
  for (const k of Object.keys(p.research)) p.research[k] = res;
  p.stones = stones; return { p, mods: modsOf(p), deck: p.deck.slice() };
};
const LV = process.env.PLV ? process.env.PLV.split(',').map(Number) : { mid: [25, 10, 90], low: [12, 4, 20] }[process.env.PROF || 'mid'];   // PLV=강화,연구,돌 로 직접 지정
const avg = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const run = s => { let t = 0; while (s.phase !== 'over' && s.phase !== 'won' && t++ < 6000) { autoPlay(s); step(s); } return s; };
const pct = (a, n) => `${a}/${n}`;

if (mode === 'newb') {   // 챕터 1~5를 성장 단계별 플레이어(PLV=강화,연구,돌 목록 ';'로 구분)로: 승률 · 이긴 판 평균 골드 · (선택) 탑 연동 TB=탑 최고 층
  const lk = process.env.TL ? JSON.parse(process.env.TL) : null;   // {"hp":0.85,"gold":0.8} 곱셈 보정 덮어쓰기
  for (const spec of (process.env.PLVS || '0,0,0;2,0,0;5,1,0;10,3,10;25,10,90').split(';')) {
    const [u, r2, s2] = spec.split(',').map(Number), pl = profile(u, r2, s2); const row = [];
    for (let ch = 1; ch <= 5; ch++) {
      const d0 = adaptiveDiff(pl.mods, ch, pl.deck), tl = lk, d = tl ? { ...d0, diffHp: d0.diffHp * tl.hp, diffGold: d0.diffGold * tl.gold } : d0;
      let win = 0, gold = 0;
      for (let i = 1; i <= N; i++) { const s = run(createGame(i * 7919, { chapter: ch, mods: { ...pl.mods, ...d }, deck: pl.deck, unlocked: ch - 1 })); if (s.phase === 'won') { win++; gold += s.gold; } }
      row.push(`${Math.round(win / N * 100)}%/${win ? Math.round(gold / win) : 0}`);
    }
    console.log(`강화${u} 연구${r2} 돌${s2}: ` + row.join('  ') + '   (챕터1~5 승률/이긴 판 평균 골드)');
  }
} else if (mode === 'chapters') {
  for (let ch = 1; ch <= 10; ch++) {
    const pl = ch <= 5 ? { mods: planMods(PLAN_LV[ch]), deck: newProfile().deck } : profile(...LV);
    const diff = ch <= 5 ? adaptiveDiff(pl.mods, ch, pl.deck) : {};
    let win = 0; const rounds = [];
    for (let i = 1; i <= N; i++) { const s = run(createGame(i * 7919, { chapter: ch, mods: { ...pl.mods, ...diff }, deck: pl.deck, unlocked: ch - 1 })); if (s.phase === 'won') win++; rounds.push(s.round); }
    console.log(`챕터 ${ch}: 승 ${pct(win, N)} · 평균 도달 R${avg(rounds).toFixed(1)}`);
  }
} else if (mode === 'tower') {
  const pl = profile(...LV), floors = [];
  for (let i = 1; i <= N; i++) { const s = run(createGame(i * 7919, { tower: 1, mods: pl.mods, deck: pl.deck })); floors.push(s.round); }
  console.log(`탑 (PLV ${LV}): 평균 ${avg(floors).toFixed(1)}층 (최소 ${Math.min(...floors)} · 최대 ${Math.max(...floors)})`);
} else {
  const pl = profile(...LV), base = powerOf(planMods(PLAN_LV[5]), null), r = Math.max(+process.env.RMIN || 1, powerOf(pl.mods, pl.deck) / base);
  console.log(`전투력 비율 ${(powerOf(pl.mods, pl.deck) / base).toFixed(2)} (PLV ${LV} · 하한 ${process.env.RMIN || 1})`);
  for (const boss of (process.env.BOSS ? [process.env.BOSS] : ['king', 'giant', 'glutton', 'shield'])) {
    const e = CFG.RAID_SCALE_HP[boss] || 0, sc = e ? { hp: Math.pow(r, e), spd: Math.min(CFG.RAID_SPD_MAX, Math.pow(r, CFG.RAID_SCALE_SPD)) } : { hp: 1, spd: 1 };
    if (process.env.S2 && boss !== 'shield') { const dps = tankDps(pl.mods, pl.deck); sc.dps = dps; if (process.env.CAL) CFG.RAID_TOP.hp[boss] = +process.env.CAL; console.log(`  (시즌 2 방식: 탱커 초당 딜 ${Math.round(dps).toLocaleString()} · 1등 기준 체력 ${CFG.RAID_TOP.hp[boss].toLocaleString()})`); }
    let kill = 0; const pcts = [], secs = [], dmgs = [];
    for (let i = 1; i <= N; i++) { const s = run(createGame(i * 7919, { chapter: 5, raid: boss, mods: pl.mods, deck: pl.deck, raidScale: sc })); if (s.tank) dmgs.push(s.tank.dmg); if (s.phase === 'won' && !s.tank) { kill++; secs.push(s.raidTime); } pcts.push(s.phase === 'won' && !s.tank ? 100 : (s.raidPct || 0)); }
    if (dmgs.length) { console.log(`레이드 ${boss} (탱커): 피해 평균 ${Math.round(avg(dmgs)).toLocaleString()} (최소 ${Math.round(Math.min(...dmgs)).toLocaleString()} · 최대 ${Math.round(Math.max(...dmgs)).toLocaleString()})`); continue; }
    console.log(`레이드 ${boss}: 처치 ${pct(kill, N)} · 평균 ${avg(pcts).toFixed(0)}%${secs.length ? ` · 처치 평균 ${avg(secs).toFixed(0)}초` : ''}`);
  }
}
