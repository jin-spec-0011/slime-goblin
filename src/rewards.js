// v2.61.0 운영자 페이지 💰 보상 조회: 챕터 · 무한의 탑(층별) · 보스 레이드의 고정 보상 계산 (순수 함수 · 엔진 공식과 같은 값)
//   기준: 강화 · 연구 · 버닝 없음 (골드 배율 ×1). 고블린 처치 골드 · 오우거/폭식 처치 💎는 판마다 달라 제외하고 따로 표시
import { CFG, CHAPTERS, TOWER } from './data.js';
import { stonesAt, recipeDropRate, EMERALD_STEP, EMERALD_MAX } from './meta.js';
import { goldBase, runReward, TIERS, DIA_PER_DAY, RANK_DIA, PART_DAYS, PART_MUL, seasonAttTiers, seasonAttCount, seasonId, GOLD_DEFAULT } from './season.js';

// 라운드(층) 클리어 골드 — engine.goldFor(s, 6 × 라운드) 와 같은 식
export function chapterRoundGold(ch, round, manual = false) {
  const c = CHAPTERS.find(x => x.id === ch); if (!c) return 0;
  const g = 6 * round * (1 + 0.2 * (round - 1)) * c.goldMul * CFG.GOLD_SCALE;
  return Math.round(Math.round(g) * (manual && round >= CFG.ROUNDS ? 1.5 : 1));
}
export function chapterRewards(ch) {
  const c = CHAPTERS.find(x => x.id === ch); if (!c) return null;
  const rounds = Array.from({ length: CFG.ROUNDS }, (_, i) => ({ round: i + 1, gold: chapterRoundGold(ch, i + 1), manual: i + 1 === CFG.ROUNDS ? chapterRoundGold(ch, i + 1, true) : null }));
  const total = rounds.reduce((a, r) => a + r.gold, 0);
  return {
    id: c.id, name: c.name, goldMul: c.goldMul, rounds, total, totalManual: total - rounds.at(-1).gold + rounds.at(-1).manual,
    crystals: ch, crystalsManual: Math.round(ch * 1.5), recipePct: Math.round(recipeDropRate(ch) * 1000) / 10,
    emerald: ch === 10 ? { step: EMERALD_STEP, max: EMERALD_MAX } : null,
  };
}
export function towerFloorGold(f) {
  return Math.round(6 * f * (1 + 0.2 * (CFG.ROUNDS - 1)) * TOWER.goldMul * Math.pow(CFG.TOWER_GOLD_GROWTH, f - 1) * CFG.GOLD_SCALE);
}
export function towerRewards(from, count = 10) {
  const a = Math.max(1, Math.floor(+from || 1)), n = Math.max(1, Math.min(50, Math.floor(+count || 10)));
  return Array.from({ length: n }, (_, i) => {
    const f = a + i;
    return { floor: f, gold: towerFloorGold(f), crystals: f % 5 === 0 ? 1 : 0, frag: f % 10 === 0 ? 1 : 0, stones: stonesAt(f), rest: f % CFG.TOWER_REST_EVERY === 0 };
  });
}
export function raidRewards(att = 0, cfg = GOLD_DEFAULT) {
  const base = goldBase(att, cfg);
  const tiers = [...TIERS.map((p, i) => ({ label: `${p}% 이상`, gold: runReward({ pct: p, killed: false, sec: 0, att, cfg }).gold })),
    { label: '처치 (180초 소요)', gold: runReward({ pct: 100, killed: true, sec: 180, att, cfg }).gold },
    { label: '처치 (90초 만에)', gold: runReward({ pct: 100, killed: true, sec: 90, att, cfg }).gold }];
  return {
    base, tiers, diaPerDay: DIA_PER_DAY, rankDia: RANK_DIA, partDays: PART_DAYS, part: base * PART_MUL,
    season: seasonAttTiers(seasonId()).map(t => ({ days: t.days, of: seasonAttCount(seasonId()), gold: base * t.mul, dia: t.dia, boxes: t.boxes })),
  };
}
