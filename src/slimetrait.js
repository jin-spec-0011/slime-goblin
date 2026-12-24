// v2.73.0 🎰 슬라임 고유 특성 강화
// 메가 강화 Lv6부터 성공할 때마다 전체 슬라임(원소 · 화학 족보 · 속성 합성 · 비밀 족보) 중 무작위 1종의 고유 능력 +2%
//   p.slimeTr = { 슬라임 키: 강화 횟수 } · 능력 배율 = 1 + 0.02 × 횟수
//   강해지는 값: 상태 이상 피해 배율(mul) · 방어 감소량(val) · 특수 능력 수치(피해 감소 · 회피 · 가시 · 오라 · 회복 · 처치 골드 …)
//   v2.73.2 수치가 없는 상태 이상(감속 · 질식 · 빙결 · 기절 · 부양)은 지속 시간 ×배율 (소수점은 적용마다 누적 → 평균이 정확히 +2%씩)
//   회피 · 피해 감소 · 처형은 상한 있음 · 발동 주기(every)는 그대로 · 붕괴(decay) 폭발 대기시간은 늘리지 않음
import { ELEMENTS, RECIPES, FUSIONS, JOKES, STATUS } from './data.js';

export const SLIME_TR_STEP = 0.02;
const FX_SCALE = ['guard', 'auraAtk', 'thorns', 'thornsRanged', 'auraDef', 'killGold', 'dodge', 'roundGold', 'regen', 'railMul', 'eliteDmg', 'execute', 'focus', 'union', 'auraJoke', 'plate', 'gamma'];
const FX_CAP = { dodge: 0.6, guard: 0.8, execute: 0.5 };
// v2.107.0 골드 효과(처치 골드 · 라운드 골드)는 강화 1회당 +1% (나머지는 +2%)
export const GOLD_FX = ['killGold', 'roundGold'];
export const GOLD_RATE = 0.5;
const ST_SCALE = ['mul', 'val'];

const stList = st => (Array.isArray(st) ? st : st ? [st] : []).filter(x => x && x.name);
const boostable = d => stList(d.st).some(x => ST_SCALE.some(k => typeof x[k] === 'number') || typeof x.dur === 'number')
  || (d.fx && (FX_SCALE.some(k => typeof d.fx[k] === 'number') || d.fx.rage || d.fx.crowd)) || (d.healAura > 0);

// 추첨 대상: 강해질 능력이 있는 모든 슬라임 { key, name, kind }
export const TRAIT_POOL = [
  ...ELEMENTS.filter(boostable).map(e => ({ key: e.sym, name: (e.label || e.sym) !== e.name ? `${e.name}(${e.label || e.sym})` : e.name, kind: 'element' })),
  ...RECIPES.filter(boostable).map(r => ({ key: r.key, name: r.name, kind: 'compound' })),
  ...FUSIONS.filter(boostable).map(f => ({ key: f.key, name: f.label, kind: 'fusion' })),
  ...JOKES.filter(boostable).map(j => ({ key: j.key, name: j.name, kind: 'joke' })),
];
const POOL_MAP = new Map(TRAIT_POOL.map(t => [t.key, t]));
export const traitName = key => POOL_MAP.get(key)?.name || DEF_MAP.get(key)?.name || key;   // 강화할 효과가 없는 비밀 슬라임도 이름은 표시
// v2.73.3 특성 칩 표시용: 무엇이 강해지는지 짧게 (예: '감속 지속', '화상 피해', '특수 능력')
const DEF_MAP = new Map([...ELEMENTS.map(e => [e.sym, e]), ...RECIPES.map(r => [r.key, r]), ...FUSIONS.map(f => [f.key, f]), ...JOKES.map(j => [j.key, j])]);
export function traitEffect(key) {
  const d = DEF_MAP.get(key); if (!d) return '';
  const out = [];
  for (const x of stList(d.st)) {
    const lb = STATUS[x.name]?.label; if (!lb) continue;
    const t = `${lb} ${ST_SCALE.some(k => typeof x[k] === 'number') ? (x.name === 'defdown' ? '효과' : '피해') : '지속'}`;
    if (!out.includes(t)) out.push(t);
  }
  if (!out.length || d.fx || d.healAura > 0) if ((d.fx && Object.keys(d.fx).length) || d.healAura > 0) out.push('특수 능력');
  return out.slice(0, 2).join(' · ');
}

// v2.165.0 효과 강화 상한: 기본 Lv50(+100%) · 주변 공격을 올리는 오라형은 여러 마리가 겹쳐 쌓이므로 Lv15(+30%)
export const FX_MAX = 50, FX_MAX_AURA = 15;
export const fxMaxOf = key => { const f = DEF_MAP.get(key)?.fx; return f && (f.auraAtk || f.auraJoke) ? FX_MAX_AURA : FX_MAX; };
export const trMul = n => 1 + SLIME_TR_STEP * Math.max(0, n | 0);

// 상태 이상 목록 · 특수 능력 · 회복 오라를 강화 횟수 n만큼 키운 복사본 (원본 데이터는 건드리지 않음)
export function boostStatus(status, n) {
  if (!(n > 0) || !Array.isArray(status)) return status;
  const f = trMul(n);
  return status.map(x => {
    if (!x || !x.name) return x;
    const o = { ...x };
    let hit = false;
    for (const k of ST_SCALE) if (typeof o[k] === 'number') { o[k] = o[k] * f; hit = true; }
    if (!hit && STATUS[o.name]?.kind !== 'decay') o.durMul = f;   // 감속 · 질식 · 빙결 · 기절 · 부양 → 지속 시간 강화
    return o;
  });
}
export function boostFx(fx, n) {
  if (!(n > 0) || !fx) return fx;
  const f = trMul(n), o = { ...fx };
  const fg = 1 + (f - 1) * GOLD_RATE;   // v2.107.0 골드 효과는 절반 효율 (+1%)
  for (const k of FX_SCALE) if (typeof o[k] === 'number') { const m = GOLD_FX.includes(k) ? fg : f; o[k] = FX_CAP[k] ? Math.min(FX_CAP[k], o[k] * m) : o[k] * m; }
  if (o.rage) o.rage = { ...o.rage, step: o.rage.step * f, max: o.rage.max * f };
  if (o.crowd) o.crowd = { ...o.crowd, mul: 1 + (o.crowd.mul - 1) * f };
  return o;
}
export const boostHeal = (v, n) => (v > 0 && n > 0 ? v * trMul(n) : v);

// v2.74.1 추첨 대상: 레시피가 없는 비밀 족보는 제외 (p.recipes = 보유 레시피 키)
export const TRAIT_KIND = { element: '원소', compound: '화학 족보', fusion: '속성 합성', joke: '비밀 족보' };
export function traitPoolFor(p) {
  const own = new Set(Array.isArray(p?.recipes) ? p.recipes : []);
  return TRAIT_POOL.filter(t => t.kind !== 'joke' || own.has(t.key));
}
// v2.166.0 🎯 육성 대상: 효과를 강화할 수 있는 슬라임 + 효과는 없지만 등급을 올릴 수 있는 비밀 슬라임
const GROW_POOL = [...TRAIT_POOL, ...JOKES.filter(j => !POOL_MAP.has(j.key)).map(j => ({ key: j.key, name: j.name, kind: 'joke' }))];
export function growPoolFor(p) {
  const own = new Set(Array.isArray(p?.recipes) ? p.recipes : []);
  return GROW_POOL.filter(t => t.kind !== 'joke' || own.has(t.key));
}
// 무작위 1종 +1회 → { key, name, kind, kindName, effect, n(누적 횟수), pct(누적 %) }
export function rollSlimeTrait(p, rnd = Math.random) {
  const pool = traitPoolFor(p);
  const t = pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
  p.slimeTr = p.slimeTr && typeof p.slimeTr === 'object' ? p.slimeTr : {};
  const n = Math.min(999, (p.slimeTr[t.key] | 0) + 1); p.slimeTr[t.key] = n;
  return { key: t.key, name: t.name, kind: t.kind, kindName: TRAIT_KIND[t.kind], effect: traitEffect(t.key), n, pct: Math.round(SLIME_TR_STEP * n * 100) };
}
// v2.107.0 🎯 지정한 슬라임에 +1회 (지정이 없거나 유효하지 않으면 무작위) → rollSlimeTrait와 같은 결과 + before/after
export function applySlimeTrait(p, key, rnd = Math.random) {
  const pool = traitPoolFor(p), t = pool.find(x => x.key === key);
  const before = p.slimeTr && typeof p.slimeTr === 'object' ? (p.slimeTr[key] | 0) : 0;
  if (!t) { const r = rollSlimeTrait(p, rnd); return { ...r, picked: false, beforePct: Math.round(SLIME_TR_STEP * (r.n - 1) * 100) }; }
  p.slimeTr = p.slimeTr && typeof p.slimeTr === 'object' ? p.slimeTr : {};
  const n = Math.min(999, before + 1); p.slimeTr[key] = n;
  return { key, name: t.name, kind: t.kind, kindName: TRAIT_KIND[t.kind], effect: traitEffect(key), n, pct: Math.round(SLIME_TR_STEP * n * 100), picked: true, beforePct: Math.round(SLIME_TR_STEP * before * 100) };
}
export function sanitizeSlimeTarget(p) {
  const k = typeof p.slimeTarget === 'string' ? p.slimeTarget : '';
  const pool = Array.isArray(p.recipes) ? traitPoolFor(p) : TRAIT_POOL;   // 레시피 미이전(null)이면 비밀 족보 지정을 지우지 않음
  p.slimeTarget = pool.some(t => t.key === k) ? k : '';
  return p;
}
export function sanitizeSlimeTr(p) {
  const src = p.slimeTr && typeof p.slimeTr === 'object' ? p.slimeTr : {}, out = {};
  for (const [k, v] of Object.entries(src)) { const n = Math.min(999, Math.max(0, Math.floor(+v || 0))); if (n && POOL_MAP.has(k)) out[k] = n; }
  p.slimeTr = out; return p;
}

// 도감 표시용: 강화된 상태 이상별 설명 [{ label, what, pct }]
export function boostedStatusInfo(status) {
  return stList(status).filter(x => x.durMul > 1 || ST_SCALE.some(k => typeof x[k] === 'number')).map(x => ({
    label: STATUS[x.name]?.label || x.name,
    what: x.durMul > 1 ? '지속 시간' : typeof x.mul === 'number' ? (STATUS[x.name]?.kind === 'dot' ? '지속 피해' : '추가 피해') : '효과량',
  }));
}
