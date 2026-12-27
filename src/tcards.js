// v2.187.0 탑 이변 카드 (순수 함수): 20층마다 쉼터에서 3장 중 1장을 골라 그 판이 끝날 때까지 유지 · 같은 카드는 한 번만
// 켜지는 조건: 탑 시즌 규칙의 ev (tseason.js tsHasCards, 시즌 3부터) → 시즌이 아닌 탑 · 챕터 · 레이드에는 영향 없음
// a = 공격 배율 { e 원소, c 화학 · 속성 조합, j 비밀 } · t = 받는 피해 배율 · gob = 고블린 체력 · drop = 지급 간격 · cat = 층마다 촉매 · cat0 = 바로 받는 촉매 · base = 거점 최대 체력 · f = 특수 규칙
import { CFG, JOKES } from './data.js';
const JK = new Set(JOKES.map(j => j.key)), all = v => ({ e: v, c: v, j: v });
export const EV_MAX = 10, EV_AUTO_SEC = 10;                          // 한 판에 고르는 최대 장수 · 자동 모드 선택 대기(초)
export const EV = { dup: 0.2, burst: 8, heal: 0.3, weakUp: 1.2, resDown: 0.8, bossUp: 1.5, bossDown: 0.95, rushSec: 15, rushUp: 1.5, rushDown: 0.92, lastAt: 0.5, lastUp: 1.35, twinUp: 1.25, twinDown: 0.9 };
const pc = v => `${v >= 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`;
export const TCARDS = {
  react: { g: 0, icon: '⚗️', name: '화학 반응 촉진', up: '화학 · 속성 조합 공격 +25%', down: '원소 공격 −15%', a: { c: 1.25, e: 0.85 } },
  mix: { g: 0, icon: '🌈', name: '다양한 실험', up: '필드의 조합 종류마다 전체 공격 +4% (최대 +32%)', down: '전체 공격 −8%', a: all(0.92), div: [0.04, 0.32] },
  twin: { g: 0, icon: '🧬', name: '짝꿍 실험', up: `같은 조합이 2마리 이상이면 그 조합 공격 ${pc(EV.twinUp)}`, down: `혼자인 조합 공격 ${pc(EV.twinDown)}`, f: 'twin' },
  dup: { g: 0, icon: '🎁', name: '이중 합성', up: `조합할 때 ${EV.dup * 100}% 확률로 같은 조합이 하나 더 나옴`, down: '슬라임 지급 간격 +8%', f: 'dup', drop: 1.08 },
  recyc: { g: 0, icon: '♻️', name: '재료 회수', up: '조합할 때마다 새 슬라임 1마리 지급', down: '조합 공격 −8%', f: 'recyc', a: { c: 0.92, j: 0.92 } },
  secret: { g: 0, icon: '✨', name: '비밀 공명', up: '비밀 슬라임 공격 +60%', down: '화학 · 속성 조합 공격 −10%', a: { j: 1.6, c: 0.9 } },
  bond: { g: 0, icon: '🛡️', name: '단단한 결합', up: '모든 조합이 받는 피해 −40%', down: '원소가 받는 피해 +10%', t: { c: 0.6, j: 0.6, e: 1.1 } },
  burst: { g: 0, icon: '💥', name: '잔류 반응', up: `조합이 쓰러지면 그 칸 고블린에게 공격력 ${EV.burst}배 피해`, down: '조합이 받는 피해 +5%', f: 'burst', t: { c: 1.05, j: 1.05 } },
  mheal: { g: 1, icon: '🌟', name: '별의 축복', up: `메가를 만들 때마다 모든 슬라임 체력 ${EV.heal * 100}% 회복`, down: '전체 공격 −4%', f: 'mheal', a: all(0.96) },
  weak: { g: 1, icon: '🎯', name: '약점 연구', up: `약점 속성으로 주는 피해 ${pc(EV.weakUp)}`, down: `내성 속성으로 주는 피해 ${pc(EV.resDown)}`, f: 'weak' },
  boss: { g: 1, icon: '👑', name: '보스 사냥꾼', up: `보스에게 주는 피해 ${pc(EV.bossUp)}`, down: `일반 고블린에게 주는 피해 ${pc(EV.bossDown)}`, f: 'boss' },
  rush: { g: 1, icon: '🌊', name: '선제 공격', up: `층이 시작되고 ${EV.rushSec}초 동안 전체 공격 ${pc(EV.rushUp)}`, down: `그 뒤에는 전체 공격 ${pc(EV.rushDown)}`, f: 'rush' },
  last: { g: 1, icon: '🔥', name: '배수진', up: `거점 체력이 ${EV.lastAt * 100}% 이하이면 전체 공격 ${pc(EV.lastUp)}`, down: '거점 최대 체력 −15%', f: 'last', base: 0.85 },
  swift: { g: 1, icon: '⚡', name: '한계 돌파', up: '모든 슬라임 공격 +20%', down: '모든 슬라임이 받는 피해 +20%', a: all(1.2), t: all(1.2) },
  guard: { g: 2, icon: '🏰', name: '거점 보수', up: '거점 체력 전부 회복, 모든 슬라임이 받는 피해 −10%', down: '전체 공격 −5%', heal: 1, a: all(0.95), t: all(0.9) },
  supply: { g: 2, icon: '⏩', name: '빠른 보급', up: '슬라임 지급 간격 −15%', down: '고블린 체력 +8%', drop: 0.85, gob: 1.08 },
  cata: { g: 2, icon: '🧪', name: '촉매 창고', up: '촉매 +15개, 층마다 +1개', down: '거점 최대 체력 −10%', cat0: 15, cat: 1, base: 0.9 },
};
export const EV_GROUPS = ['조합을 키우는 카드', '전투를 바꾸는 카드', '버티고 준비하는 카드'];

// 슬라임 분류: e 원소(혼합물 포함) · c 화학 · 속성 조합 · j 비밀 (메가는 원본을 따름)
export const evCls = o => (o.kind === 'compound' || o.kind === 'fusion' ? 'c' : o.kind === 'joke' ? 'j' : o.kind === 'mega' && o.combo ? (JK.has(o.artKey) ? 'j' : 'c') : 'e');
const field = s => [...s.cells.flat(2), ...s.megas].filter(Boolean);
const baseKey = o => (o.kind === 'mega' ? o.key.replace(/M$/, '') : o.key);
export const evHas = (s, k) => !!s.ev?.f?.[k];

// 지금 층까지 골라야 하는 장수: 21층부터 1장, 41층부터 2장… (시작 층을 사서 건너뛴 쉼터도 포함)
export const evOwed = s => (s.tse?.ev ? Math.min(EV_MAX, Math.floor((s.round - 1) / CFG.TOWER_REST_EVERY)) : 0);
// 나올 3장을 정해 판에 저장한다 → 나갔다 이어해도 같은 3장
export function evDeal(s) {
  if (s.offer) return s.offer;
  const have = s.cards || []; if (have.length >= evOwed(s)) return (s.offer = null);
  const pool = Object.keys(TCARDS).filter(k => !have.includes(k)), out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(s.rng() * pool.length), 1)[0]);
  return (s.offer = out.length ? out : null);
}
export function evPick(s, k) {
  const c = TCARDS[k]; if (!c || !s.offer?.includes(k)) return false;
  s.offer = null; (s.cards ||= []).push(k);
  const v = s.ev ||= { a: all(1), t: all(1), gob: 1, drop: 1, cat: 0, base: 1, div: null, f: {} };
  for (const x of 'ecj') { v.a[x] *= c.a?.[x] ?? 1; v.t[x] *= c.t?.[x] ?? 1; }
  v.gob *= c.gob || 1; v.drop *= c.drop || 1; v.cat += c.cat || 0; v.base *= c.base || 1;
  if (c.div) v.div = c.div; if (c.f) v.f[c.f] = 1; if (c.cat0) s.catalysts += c.cat0;
  if (c.base) { s.mods = { ...s.mods, baseHp: Math.max(1, Math.round(s.mods.baseHp * c.base)) }; s.baseHp = Math.min(s.baseHp, s.mods.baseHp); }
  if (c.heal) s.baseHp = Math.max(s.baseHp, s.mods.baseHp);
  evDeal(s);
  return true;
}
// 공격 배율 (슬라임 · 메가 공통)
export function evAtk(s, o) {
  const v = s.ev; if (!v) return 1;
  const f = v.f, cls = evCls(o); let m = v.a[cls];
  if (f.rush) m *= s.tick - (s.evRun || 0) < EV.rushSec ? EV.rushUp : EV.rushDown;
  if (f.last && s.baseHp <= s.mods.baseHp * EV.lastAt) m *= EV.lastUp;
  if ((f.twin || v.div) && v.at !== s.tick) { v.at = s.tick; v.n = {}; for (const x of field(s)) if (evCls(x) !== 'e') { const k = baseKey(x); v.n[k] = (v.n[k] || 0) + 1; } }   // 1초에 한 번만 셈
  if (f.twin && cls !== 'e') m *= (v.n[baseKey(o)] || 0) >= 2 ? EV.twinUp : EV.twinDown;
  if (v.div) m *= 1 + Math.min(v.div[1], v.div[0] * Object.keys(v.n).length);
  return m;
}
export const evTaken = (s, o) => (s.ev ? s.ev.t[evCls(o)] : 1);
export function evHit(s, dmg, aff, isBoss) {
  const f = s.ev?.f; if (!f) return dmg;
  if (f.weak) dmg *= aff > 1 ? EV.weakUp : aff < 1 ? EV.resDown : 1;
  if (f.boss) dmg *= isBoss ? EV.bossUp : EV.bossDown;
  return dmg;
}

// ---------- 내 전장 추천 ----------
// 지금 필드에서 원소 · 조합 · 비밀이 차지하는 비중 (메가는 3마리로 셈) · 종류 수 · 2마리 이상 모인 조합의 비율
export function evFit(s) {
  const n = { e: 0, c: 0, j: 0 }, k = {}; let combo = 0;
  for (const x of field(s)) { const c = evCls(x); n[c] += x.kind === 'mega' ? 3 : 1; if (c !== 'e') { combo++; const b = baseKey(x); k[b] = (k[b] || 0) + 1; } }
  const v = Object.values(k); return { ...n, sum: n.e + n.c + n.j, kinds: v.length, pair: combo ? v.filter(x => x > 1).reduce((a, x) => a + x, 0) / combo : 0, base: s.baseHp / Math.max(1, s.mods.baseHp) };
}
export function evScore(k, n) {
  const c = TCARDS[k], sh = x => (n.sum ? n[x] / n.sum : 1 / 3); let v = 0;
  for (const x of 'ecj') v += sh(x) * (((c.a?.[x] ?? 1) - 1) + (1 - (c.t?.[x] ?? 1)) * 0.6);
  const co = sh('c') + sh('j');
  if (c.div) v += Math.min(c.div[1], c.div[0] * n.kinds);
  if (k === 'twin') v += co * (n.pair * (EV.twinUp - 1) - (1 - n.pair) * (1 - EV.twinDown));
  if (k === 'guard') v += (1 - Math.min(1, n.base)) * 0.2;
  return v + ({ dup: 0.02 + co * 0.08, recyc: 0.02 + co * 0.08, burst: co * 0.05 - 0.01, mheal: 0.08, weak: 0.04, boss: 0.06, rush: 0.05, last: 0.04, supply: 0.05, cata: 0.04 }[k] || 0);
}
export const evBest = (s, list = s.offer) => { const n = evFit(s); return [...list].sort((a, b) => evScore(b, n) - evScore(a, n))[0]; };
