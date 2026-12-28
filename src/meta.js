// 성장(메타) 시스템: 재화·강화·연구·덱·무한의 탑·환생·오프라인 보상
// DOM 의존 없음 (Node 시뮬레이터·테스트에서도 사용). 저장은 호출측이 storage 객체로 넘긴다.
import { sanitizeTs } from './tseason.js';
import { CFG, ELEMENTS, ATTRS, CHAPTERS, RECIPES, JOKES } from './data.js';
import { RANDOM_TITLES } from './titles.js';
import { HOW, MISSIONS, sanitizeSt } from './titlemissions.js';
import { rollSlimeTrait, applySlimeTrait, sanitizeSlimeTarget, fxMaxOf, sanitizeSlimeTr, TRAIT_POOL, traitName, SLIME_TR_STEP, traitPoolFor, growPoolFor } from './slimetrait.js';
export { rollSlimeTrait, applySlimeTrait, fxMaxOf, TRAIT_POOL, traitName, SLIME_TR_STEP, traitPoolFor, growPoolFor };

export const PROFILE_KEY = 'esd.profile.v1';
export const DECK_MIN = 8, DECK_MAX = 10;   // 덱 편성 종류 수 (v2.151.0 8종 고정 → 8~10종)
export const OFFLINE_MAX_SEC = 8 * 3600;    // 오프라인 보상 최대 8시간 (v2.17.1)
export const OFFLINE_MAX_GOLD = 200000;     // 오프라인 보상 최대 금액 (v2.17.1)
// 오프라인 보상 상한: 탑 최고 층 x 1만 (최소 5만 · 최대 20만) → 5층 5만 · 10층 10만 · 20층부터 20만 (v2.17.2)
export const OFFLINE_FLOOR_GOLD = 10000, OFFLINE_MIN_GOLD = 50000;
export const offlineCap = p => Math.min(OFFLINE_MAX_GOLD, Math.max(OFFLINE_MIN_GOLD, (p.towerBest || 0) * OFFLINE_FLOOR_GOLD));
export const OFFLINE_RATE = 0.2;            // 오프라인 보상 = 최근 분당 골드의 20%
export const PRESTIGE_MIN_FLOOR = 10;       // 환생 가능 최소 탑 층

// 골드 강화: cost = base x growth^lv, max 없으면 무제한
export const UPGRADES = {
  atk:   { name: '슬라임 공격력', icon: '⚔', base: 30,  growth: 1.45,  desc: lv => `+${lv * 10}%` },
  hp:    { name: '슬라임 체력',   icon: '❤', base: 25,  growth: 1.42, desc: lv => `+${lv * 10}%` },
  drop:  { name: '지급 속도',     icon: '⏱', base: 400, growth: 3.2,  max: 6, desc: lv => `${dropEvery(lv)}초마다` },
  cat:   { name: '촉매 공급',     icon: '🧪', base: 300, growth: 2.6,  max: 5, desc: lv => `라운드당 +${1 + lv}` },
  base:  { name: '거점 체력',     icon: '🏰', base: 40,  growth: 1.55, desc: lv => `${CFG.BASE_HP + lv * 5}` },
  start: { name: '시작 슬라임',   icon: '🫧', base: 250, growth: 2.4,  max: 5, desc: lv => `${CFG.START_SLIMES + lv * 2}마리` },
  // v2.30.0: 추가 강화 (extra: 시뮬레이션 기준 강화 레벨·난이도 기준 계산에서는 제외)
  twin:  { name: '쌍둥이 소환',   icon: '👯', base: 20000, growth: 3,  max: 8, extra: true, needs: { drop: 4 }, desc: lv => (lv ? `소환할 때 ${lv * 10}% 확률로 1마리 더` : '없음') },
};
// 해금 조건 (needs: { 강화키: 레벨 })
export const upgradeLocked = (p, key) => { const n = UPGRADES[key].needs; return n ? Object.entries(n).find(([k, lv]) => (p.upgrades[k] || 0) < lv) || null : null; };
export const dropEvery = lv => Math.max(1, CFG.DROP_EVERY - 0.5 * lv); // 4초 -> 최대 강화 시 2초

// 속성 연구 (원소 결정): 레벨당 해당 속성 슬라임 공격 +10%
export const RESEARCH_PER = 0.1;
export const researchCost = lv => 1 + lv;
// v2.120.0 Lv30부터 확률 진행 (메가 강화 방식): 기본 성공률 + 실패마다 보정(최대 pityMax회) · 실패해도 레벨 유지, 💎은 소모 · 속성별 실패 횟수 p.resFail
//   v2.165.0 확정 게이지: 실패가 쌓여 sure번째 도전이면 반드시 성공 (p.resFail = 연속 실패 횟수, 확률 보정은 pityMax까지만)
export const RESEARCH_PROB = { from: 30, rate: 0.2, pity: 0.01, pityMax: 5, sure: 15 };   // v2.165.1 10 → 15
export const researchRate = (p, attr) => {
  const lv = Math.max(0, p?.research?.[attr] | 0); if (lv < RESEARCH_PROB.from || (p?.resFail?.[attr] | 0) >= RESEARCH_PROB.sure - 1) return 1;
  return Math.min(1, RESEARCH_PROB.rate + RESEARCH_PROB.pity * Math.min(RESEARCH_PROB.pityMax, Math.max(0, p?.resFail?.[attr] | 0)));
};

// v2.98.0 슬라임 사용 집계: 판이 끝날 때 그 판에서 만든 슬라임 수를 프로필에 더한다 (키는 영문·숫자·기호만, 칸 수 제한)
export const USE_MAX_KEYS = 160, USE_MAX_COUNT = 999999;
export function sanitizeUse(u) {
  const out = {};
  if (u && typeof u === 'object' && !Array.isArray(u)) for (const [k, v] of Object.entries(u)) {
    const n = Math.floor(+v);
    if (typeof k === 'string' && k.length > 0 && k.length <= 16 && /^[\w+-]+$/.test(k) && n > 0 && Object.keys(out).length < USE_MAX_KEYS) out[k] = Math.min(USE_MAX_COUNT, n);
  }
  return out;
}
export function tallyUse(p, made) {
  if (!p || !made || typeof made !== 'object') return false;
  const add = sanitizeUse(made); if (!Object.keys(add).length) return false;
  p.use = sanitizeUse(p.use);
  for (const [k, n] of Object.entries(add)) { if (!(k in p.use) && Object.keys(p.use).length >= USE_MAX_KEYS) continue; p.use[k] = Math.min(USE_MAX_COUNT, (p.use[k] || 0) + n); }
  p.useRuns = Math.min(USE_MAX_COUNT, (p.useRuns | 0) + 1);
  return true;
}
// 운영자 전송용: 많이 쓴 순서대로 "키:횟수,키:횟수" (상위 40종, 문자열 하나라 Firebase 키 제한을 피함)
export const useString = (p, top = 40) => Object.entries(sanitizeUse(p?.use)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, top).map(([k, n]) => `${k}:${n}`).join(',');
export function parseUse(str) {
  const out = {}; if (typeof str !== 'string') return out;
  for (const part of str.split(',')) { const [k, v] = part.split(':'); const n = Math.floor(+v); if (k && n > 0 && /^[\w+-]+$/.test(k)) out[k] = n; }
  return out;
}
// v2.100.0 🕳 구덩이 확장 (연구): 메가 구역 칸에 구덩이가 두 층이 된다 (슬라임층 + 메가층 = 칸당 최대 2마리)
//   레벨마다 입구에서 5칸씩 열림 (Lv1 5칸 … Lv5 25칸) · 챕터 6~10을 차례로 클리어해야 해금 · 확률 없음 · 환생해도 유지
export const PIT_UP = { max: 5, cells: [0, 5, 10, 15, 20, 25], cost: [200, 500, 1250, 3100, 7800], chapter: [6, 7, 8, 9, 10] };
// v2.106.0 ⏩ 배속 이용권: ×1·×2·×3 무료, ×5 · ×10 은 이용권(1일 / 7일)을 골드로 구매. 상위 등급은 하위 배속을 모두 포함한다.
//   p.speedPass = { 5: 만료 시각(ms), 10: … } · 같은 등급을 또 사면 남은 기간 뒤로 이어서 늘어남
export const SPEED_FREE = [1, 2, 3];
export const SPEED_TIERS = [5, 10];   // v2.112.0 판매 등급: 최대 ×10
export const SPEED_LEGACY = [20, 50, 100];   // 판매 종료: 이미 산 이용권은 만료일까지 그대로 사용 (새로 살 수 없음)
export const SPEED_ALL = [...SPEED_TIERS, ...SPEED_LEGACY];
export const SPEED_PASS_MS = { day: 86400000, week: 7 * 86400000 };
export const SPEED_PASS_PRICE = { 5: { day: 2000000, week: 10000000 }, 10: { day: 5000000, week: 25000000 } };
export const speedUntil = (p, tier) => { const v = +p?.speedPass?.[tier]; return v > 0 && Number.isFinite(v) ? v : 0; };
export const speedLeftMs = (p, tier, now = Date.now()) => Math.max(0, speedUntil(p, tier) - now);
// 지금 쓸 수 있는 가장 높은 등급 (없으면 0)
// v2.121.0 운영자 계정(서버에서 admins 등록 확인된 경우에만 main.js가 켬): 배속 ×100까지 이용권 없이 사용
let ADMIN_MODE = false;
export const setAdminMode = on => { ADMIN_MODE = !!on; };
export const ADMIN_GOLD = 1e100, ADMIN_CRYSTALS = 1e9;   // v2.121.2 비용이 1조를 넘어가므로 상향 · v2.145.0 공격 · 체력 Lv140대 비용이 1e24를 넘어 구매가 막혀 1e100으로
export const speedMaxTier = (p, now = Date.now()) => ADMIN_MODE ? Math.max(...SPEED_ALL) : SPEED_ALL.reduce((m, t) => (speedUntil(p, t) > now ? Math.max(m, t) : m), 0);
// 순환 · 선택에 쓰는 허용 배속 목록: 무료 + 보유한 가장 높은 등급까지의 모든 등급
export const allowedSpeeds = (p, now = Date.now()) => { const mx = speedMaxTier(p, now); return [...SPEED_FREE, ...SPEED_ALL.filter(t => t <= mx)]; };
// 기억해 둔 배속이 지금도 쓸 수 있으면 그대로, 아니면 쓸 수 있는 가장 가까운 낮은 배속
export const clampSpeed = (p, v, now = Date.now()) => { const a = allowedSpeeds(p, now); v = +v; if (a.includes(v)) return v; return [...a].reverse().find(x => x <= v) || 1; };
export function buySpeedPass(p, tier, kind, now = Date.now()) {
  const price = SPEED_PASS_PRICE[tier]?.[kind];
  if (!price) return { ok: false, msg: '알 수 없는 이용권입니다.' };
  if ((p.gold || 0) < price) return { ok: false, msg: `골드가 부족합니다. (💰 ${price.toLocaleString()} 필요)` };
  p.gold -= price;
  const sp = p.speedPass && typeof p.speedPass === 'object' ? p.speedPass : (p.speedPass = {});
  sp[tier] = Math.max(now, speedUntil(p, tier)) + SPEED_PASS_MS[kind];
  return { ok: true, until: sp[tier], price };
}
export function sanitizeSpeedPass(sp, now = Date.now()) {
  const out = {}; if (!sp || typeof sp !== 'object') return out;
  for (const t of SPEED_ALL) { const v = +sp[t]; if (v > now && v < now + 400 * 86400000) out[t] = Math.floor(v); }   // 만료됐거나 비정상(1년 이상)인 값은 버림 (판매 종료 등급도 만료일까지 유지)
  return out;
}
export const pitLv = p => Math.max(0, Math.min(PIT_UP.max, p?.pitLv | 0));
export const pitCells = p => PIT_UP.cells[pitLv(p)];
// 다음 단계 정보: cleared(챕터번호) = 그 챕터를 클리어했는지
export function pitNext(p, cleared = () => false) {
  const lv = pitLv(p); if (lv >= PIT_UP.max) return null;
  const chapter = PIT_UP.chapter[lv], cost = PIT_UP.cost[lv];
  return { lv: lv + 1, cells: PIT_UP.cells[lv + 1], cost, chapter, locked: !cleared(chapter) };
}
export function buyPit(p, cleared = () => false) {
  const nx = pitNext(p, cleared);
  if (!nx) return { ok: false, msg: '구덩이 확장이 최대 레벨입니다.' };
  if (nx.locked) return { ok: false, msg: `챕터 ${nx.chapter}을(를) 클리어하면 열립니다.` };
  if ((p.crystals | 0) < nx.cost) return { ok: false, msg: `원소 결정이 부족합니다 (💎${nx.cost} 필요)` };
  p.crystals -= nx.cost; p.pitLv = nx.lv;
  return { ok: true, msg: `🕳 구덩이 확장 Lv${nx.lv} (입구에서 ${nx.cells}칸)` };
}
// v2.104.0 📮 우체통: 운영자 지급을 받을 때까지 프로필에 보관 (최대 MAIL_MAX통, 가장 오래된 것부터 밀려남)
export const MAIL_MAX = 100;
export function sanitizeMail(arr) {
  const out = [];
  if (!Array.isArray(arr)) return out;
  for (const m of arr) {
    if (!m || typeof m !== 'object' || !(+m.at > 0) || typeof m.id !== 'string' || !m.id) continue;
    const n = (v, max) => Math.max(0, Math.min(max, Math.floor(+v || 0)));
    const o = { id: m.id.slice(0, 20), at: +m.at, gold: n(m.gold, 1e9), crystals: n(m.crystals, 10000), stones: n(m.stones, 1000), boxes: n(m.boxes, 9999), grow: n(m.grow, 1000), rpiece: n(m.rpiece, 400), emerald: n(m.emerald, 100), raid: !!m.raid, quest: !!m.quest, memo: String(m.memo || '').slice(0, 120) };
    if (m.titles && typeof m.titles === 'object') { const t = {}; for (const [k, v] of Object.entries(m.titles)) { const c = n(v, 10); if (c && /^[a-z0-9]{1,8}$/.test(k)) t[k] = c; } if (Object.keys(t).length) o.titles = t; }
    if (m.recipes && typeof m.recipes === 'object') { const r = {}; for (const [k, v] of Object.entries(m.recipes)) if (v && /^[\w+-]{1,16}$/.test(k)) r[k] = true; if (Object.keys(r).length) o.recipes = r; }
    if (!out.some(x => x.id === o.id)) out.push(o);
  }
  return out.slice(-MAIL_MAX);
}
export function addMail(p, g) {
  p.mail = sanitizeMail(p.mail);
  const id = String(Math.floor(+g?.at || 0)); if (!(+id > 0)) return false;
  if (p.mail.some(m => m.id === id)) return false;
  p.mail = sanitizeMail([...p.mail, { ...g, id, at: +g.at }]);
  return true;
}
// v2.189.3 ☁ 계정과 이 기기의 진행 비교. 저장 시각은 새 기기에서 앱을 켜기만 해도 '방금'이 되므로, 줄지 않는 값(환생 · 탑 최고 · 누적 골드)으로 판단한다
const sumOf = o => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0);
const progNums = p => [+p?.prestiges || 0, +p?.towerBest || 0, +p?.totalGold || 0];
export const blankProgress = p => !p || (progNums(p).every(v => !(v > 0)) && !(+p.stones > 0) && !sumOf(p.upgrades) && !sumOf(p.research));   // 아직 플레이하지 않은 진행
export function cloudAhead(local, cloud) {   // 계정 쪽 진행이 확실히 더 많은가 (한쪽씩 앞서면 false → 시각으로 판단)
  if (blankProgress(cloud)) return false; if (blankProgress(local)) return true;
  const a = progNums(local), b = progNums(cloud);
  return a.every((v, i) => v <= b[i]) && a.some((v, i) => v < b[i]);
}
export function newProfile() {
  return {
    v: 1, gold: 0, crystals: 0, stones: 0, prestiges: 0, recipes: null,   // recipes: 보유 비밀 레시피 키 (v2.38.0, null = 아직 이전 전)
    upgrades: Object.fromEntries(Object.keys(UPGRADES).map(k => [k, 0])),
    research: Object.fromEntries(Object.keys(ATTRS).map(k => [k, 0])),
    deck: ['FIRE', 'ELEC', 'O', 'H', 'C', 'N', 'Fe', 'He'], deckSlots: [null, null, null, null, null], cxFav: [],
    towerBest: 0, totalGold: 0, goldRate: 0, lastSeen: Date.now(),
    mail: [],   // v2.104.0 📮 우체통 (받기 전 운영자 지급)
    pitLv: 0,   // v2.100.0 구덩이 확장 레벨
    speedPass: {},   // v2.106.0 ⏩ 배속 이용권 { 등급: 만료 ms }
    use: {}, useRuns: 0,   // v2.98.0 슬라임 사용 횟수 { 키: 만든 횟수 } · 집계한 판 수 (운영자 사용 현황용)
    codex: [], codexTier: 0,   // v2.65.0 도감 완성도: 만들어 본(필드에 나온) 슬라임 키 · 받은 20% 단계 수
    titles: {}, titleCnt: {}, st: {}, titleOn: '', t50Cycle: false, t100Cycle: false, emStock: 0,   // v2.68.0 👑 칭호 · v2.69.0 💚 보유 에메랄드
  };
}
// v2.65.0 도감 완성도 보상: 20%마다 박스 10개 (최대 5단계 = 50개)
export const CODEX_STEP = 20, CODEX_BOX = 10;
export const codexTierOf = (made, total) => (total > 0 ? Math.min(Math.floor(100 / CODEX_STEP), Math.floor((made / total) * 100 / CODEX_STEP + 1e-9)) : 0);
// 새로 만든 슬라임 키를 기록 → { added, boxes(이번에 받을 박스), tier }. keys = 도감에 있는 키만 넘길 것
export function codexMark(p, keys, total) {
  if (!Array.isArray(p.codex)) p.codex = [];
  const set = new Set(p.codex); let added = 0;
  for (const k of keys) if (k && !set.has(k)) { set.add(k); added++; }
  if (added) p.codex = [...set];
  const tier = codexTierOf(set.size, total), prev = p.codexTier | 0;
  const boxes = tier > prev ? (tier - prev) * CODEX_BOX : 0;
  if (tier > prev) p.codexTier = tier;
  return { added, boxes, tier, made: set.size };
}

export function loadProfile(storage) {
  try {
    const p = JSON.parse(storage?.getItem(PROFILE_KEY) || 'null');
    if (!p || p.v !== 1) return newProfile();
    const base = newProfile();
    const out = { ...base, ...p, upgrades: { ...base.upgrades, ...p.upgrades }, research: { ...base.research, ...p.research } };
    sweepProfileClean(out);   // v2.124.0 ⚡ 빠른 클리어 기록
    out.resFail = Object.fromEntries(Object.keys(base.research).map(k => [k, Math.max(0, Math.min(RESEARCH_PROB.sure - 1, Math.floor(+(p.resFail && p.resFail[k]) || 0)))]));
    // v2.38.0 비밀 조합 감각(jsense) 폐지: 들인 골드를 돌려줌 (기본 5,000 · ×2.5)
    if (out.upgrades.jsense > 0) { let g = 0; for (let l = 0; l < out.upgrades.jsense; l++) g += Math.round(5000 * Math.pow(2.5, l)); out.gold = (out.gold || 0) + g; out.jsenseRefund = g; }
    delete out.upgrades.jsense;
    // v2.4.0: 덱에서 지급되지 않는 슬라임(물) 제거 -> 덱에 없는 슬라임으로 채움
    out.deck = (Array.isArray(out.deck) ? out.deck : base.deck).filter(sym => DECK_POOL.includes(sym));
    out.deck = [...new Set(out.deck)].slice(0, DECK_MAX);
    for (const sym of DECK_POOL) { if (out.deck.length >= DECK_MIN) break; if (!out.deck.includes(sym)) out.deck.push(sym); } // 최소 8종
    out.codex = Array.isArray(out.codex) ? [...new Set(out.codex.filter(k => typeof k === 'string'))] : [];
    out.codexTier = Math.max(0, Math.min(5, out.codexTier | 0));
    out.mail = sanitizeMail(out.mail);   // v2.104.0
    out.pitLv = Math.max(0, Math.min(PIT_UP.max, out.pitLv | 0));   // v2.100.0
    out.speedPass = sanitizeSpeedPass(out.speedPass);   // v2.106.0
    out.use = sanitizeUse(out.use); out.useRuns = Math.max(0, out.useRuns | 0);   // v2.98.0
    sanitizeGen(out);   // v2.154.0 지급 레벨
    sanitizeGrade(out);   // v2.166.0 비밀 슬라임 등급
    sanitizeTitles(out);   // v2.68.0 칭호
    sanitizeTs(out);   // v2.173.0 탑 시즌 기록
    sanitizeDeckSlots(out); sanitizeCxFav(out);   // v2.77.0 덱 슬롯 · 도감 즐겨찾기
    return out;
  } catch { return newProfile(); }
}
export function saveProfile(storage, p) {
  try { storage?.setItem(PROFILE_KEY, JSON.stringify(p)); } catch { /* 저장 불가 환경 무시 */ }
}

export const upgradeCost = (key, lv) => Math.round(UPGRADES[key].base * Math.pow(UPGRADES[key].growth, lv));
export const isMaxed = (key, lv) => UPGRADES[key].max !== undefined && lv >= UPGRADES[key].max;

export function buyUpgrade(p, key) {
  const lv = p.upgrades[key];
  if (isMaxed(key, lv)) return { ok: false, msg: '최대 레벨입니다.' };
  { const lk = upgradeLocked(p, key); if (lk) return { ok: false, msg: `${UPGRADES[lk[0]].name} Lv${lk[1]} 이후 열립니다.` }; }
  const cost = upgradeCost(key, lv);
  if (p.gold < cost) return { ok: false, msg: `골드가 부족합니다 (${fmt(cost)} 필요)` };
  p.gold -= cost; p.upgrades[key] = lv + 1;
  return { ok: true, msg: `${UPGRADES[key].name} Lv${lv + 1}` };
}
export function buyResearch(p, attr, rnd = Math.random()) {
  if (!p.research || !(attr in p.research)) return { ok: false, msg: '알 수 없는 속성입니다.' };
  const lv = p.research[attr], cost = researchCost(lv);
  if (p.crystals < cost) return { ok: false, msg: `원소 결정이 부족합니다 (${cost} 필요)` };
  const rate = researchRate(p, attr);
  p.crystals -= cost;
  if (!p.resFail || typeof p.resFail !== 'object') p.resFail = {};
  if (rnd < rate) { p.research[attr] = lv + 1; p.resFail[attr] = 0; return { ok: true, success: true, rate, msg: `${ATTRS[attr].label} 연구 Lv${lv + 1}` }; }
  p.resFail[attr] = Math.min(RESEARCH_PROB.sure - 1, (p.resFail[attr] | 0) + 1);
  return { ok: true, success: false, rate, msg: `💥 ${ATTRS[attr].label} 연구 실패 (Lv${lv} 유지 · 다음 성공률 ${+(researchRate(p, attr) * 100).toFixed(1)}%)` };
}

// v2.165.0 ⚡ 골드 강화 여러 단계: 한 항목을 n단계(want = Infinity면 살 수 있는 만큼) 올릴 때의 단계 수와 비용
export function upgradeBulk(p, key, want = 1) {
  let n = 0, cost = 0; const lv = p.upgrades[key] | 0;
  if (upgradeLocked(p, key)) return { n, cost };
  while (n < want && n < 2000 && !isMaxed(key, lv + n)) {
    const c = upgradeCost(key, lv + n); if (want === Infinity && cost + c > p.gold) break;
    cost += c; n++;
  }
  return { n, cost };
}
export function buyUpgradeN(p, key, want = 1) {
  if (want === 1) return buyUpgrade(p, key);
  const { n, cost } = upgradeBulk(p, key, want);
  if (!n) return buyUpgrade(p, key);   // 최대 · 잠김 · 골드 부족 안내
  if (p.gold < cost) return { ok: false, msg: `골드가 부족합니다 (${fmt(cost)} 필요)` };
  p.gold -= cost; p.upgrades[key] += n;
  return { ok: true, n, cost, msg: `${UPGRADES[key].name} +${n} (Lv${p.upgrades[key]})` };
}
// 한 번에 강화: 잠기지 않은 항목 중 가장 싼 것부터 가진 골드로 살 수 있을 때까지 → { add: { 키: 단계 }, n, cost }
export function planUpgrades(p) {
  const lv = { ...p.upgrades }, add = {}; let gold = p.gold, cost = 0, n = 0;
  while (n < 5000) {
    let key = '', best = Infinity;
    for (const k of Object.keys(UPGRADES)) { if (isMaxed(k, lv[k] | 0) || upgradeLocked({ upgrades: lv }, k)) continue; const c = upgradeCost(k, lv[k] | 0); if (c < best) { best = c; key = k; } }
    if (!key || best > gold) break;
    gold -= best; cost += best; lv[key] = (lv[key] | 0) + 1; add[key] = (add[key] || 0) + 1; n++;
  }
  return { add, n, cost };
}
export function buyUpgradeAll(p) {
  const r = planUpgrades(p); if (!r.n) return { ok: false, msg: '지금 살 수 있는 강화가 없습니다.' };
  p.gold = Math.max(0, p.gold - r.cost); for (const [k, v] of Object.entries(r.add)) p.upgrades[k] = (p.upgrades[k] | 0) + v;
  return { ok: true, ...r, msg: `한 번에 강화 +${r.n}` };
}
// v2.165.0 속성 연구 연속: 100% 구간은 최대 want단계(확률 구간 전까지), 확률 구간은 성공하면 멈춤 → 이번에 할 횟수와 최대 비용
export function researchBulk(p, attr, want = 10) {
  const lv = p.research[attr] | 0, sureLv = lv < RESEARCH_PROB.from, most = sureLv ? RESEARCH_PROB.from - lv : RESEARCH_PROB.sure - (p.resFail?.[attr] | 0);
  let n = 0, cost = 0; const top = Math.min(want, most);
  while (n < top) { const c = researchCost(sureLv ? lv + n : lv); if (cost + c > p.crystals) break; cost += c; n++; }
  return { n, cost, sureLv };
}
export function buyResearchN(p, attr, want = 10, rnd = Math.random) {
  if (!p.research || !(attr in p.research)) return { ok: false, msg: '알 수 없는 속성입니다.' };
  const { n, sureLv } = researchBulk(p, attr, want); if (!n) return buyResearch(p, attr, rnd());
  const from = p.research[attr], had = p.crystals; let tries = 0, r = null;
  while (tries < n) { r = buyResearch(p, attr, rnd()); tries++; if (r.success && !sureLv) break; }
  return { ...r, tries, spent: had - p.crystals, from, to: p.research[attr] };
}

// ---------- 무한의 탑 시작층 구매 (골드 소모처) ----------
// 11 · 21 · 31 …층부터 시작 (앞 층 건너뛰기), 최고 기록보다 10층 이상 낮은 곳까지만 · 💰50,000부터 10층마다 x4
export const TOWER_SKIP = { step: 10, base: 50000, growth: 4 };
export function towerStartOptions(p) {
  const out = [{ floor: 1, price: 0 }];
  for (let f = TOWER_SKIP.step + 1; f + TOWER_SKIP.step - 1 <= (p.towerBest || 0); f += TOWER_SKIP.step) {
    out.push({ floor: f, price: Math.round(TOWER_SKIP.base * Math.pow(TOWER_SKIP.growth, (f - 1) / TOWER_SKIP.step - 1)) });
  }
  return out;
}

// 덱: DECK_MIN~DECK_MAX종, 균등 지급 (8종 미만이면 같은 슬라임이 너무 자주 나와 난이도가 무너짐)
export const DECK_POOL = ELEMENTS.filter(e => !e.noDrop).map(e => e.sym); // 물은 H₂O로만 얻으므로 덱에서 제외
// 덱 편집 (편집 중에는 0~10종, 게임 입장은 8~10종일 때만: deckReady)
export function toggleDeck(p, sym) {
  if (!DECK_POOL.includes(sym)) return { ok: false, msg: '덱에 넣을 수 없는 슬라임입니다.' };
  const i = p.deck.indexOf(sym);
  if (i >= 0) { p.deck.splice(i, 1); return { ok: true }; }
  if (p.deck.length >= DECK_MAX) return { ok: false, msg: `덱은 최대 ${DECK_MAX}종입니다. 먼저 하나를 빼세요.` };
  p.deck.push(sym); return { ok: true };
}
export const deckReady = deck => Array.isArray(deck) && deck.length >= DECK_MIN && deck.length <= DECK_MAX && new Set(deck).size === deck.length && deck.every(x => DECK_POOL.includes(x));
// v2.77.0 ⭐ 덱 즐겨찾기 슬롯 1~5: p.deckSlots = [ { n: 이름, d: [8~10종] } | null ] × 5
export const DECK_SLOTS = 5, DECK_SLOT_NAME_MAX = 10;
export function sanitizeDeckSlots(p) {
  const src = Array.isArray(p.deckSlots) ? p.deckSlots : [];
  p.deckSlots = Array.from({ length: DECK_SLOTS }, (_, i) => {
    const v = src[i]; if (!v || !deckReady(v.d)) return null;
    const n = String(v.n || '').replace(/[<>]/g, '').trim().slice(0, DECK_SLOT_NAME_MAX);
    return { n: n || `덱 ${i + 1}`, d: v.d.slice() };
  });
  return p;
}
export function saveDeckSlot(p, i, deck, name) {
  if (!(i >= 0 && i < DECK_SLOTS)) return { ok: false, msg: '슬롯 번호가 올바르지 않습니다.' };
  if (!deckReady(deck)) return { ok: false, msg: `${DECK_MIN}~${DECK_MAX}종을 골라야 저장할 수 있습니다.` };
  sanitizeDeckSlots(p);
  const n = String(name || '').replace(/[<>]/g, '').trim().slice(0, DECK_SLOT_NAME_MAX) || `덱 ${i + 1}`;
  p.deckSlots[i] = { n, d: deck.slice() };
  return { ok: true, msg: `⭐${i + 1} '${n}'에 저장했습니다.` };
}
// v2.77.0 ⭐ 도감 즐겨찾기: p.cxFav = [슬라임 키]
export function sanitizeCxFav(p) {
  p.cxFav = [...new Set((Array.isArray(p.cxFav) ? p.cxFav : []).filter(k => typeof k === 'string' && /^[A-Za-z0-9_]{1,16}$/.test(k)))].slice(0, 300);
  return p;
}
export function toggleCxFav(p, key) {
  sanitizeCxFav(p);
  const i = p.cxFav.indexOf(key);
  if (i >= 0) p.cxFav.splice(i, 1); else p.cxFav.push(key);
  return i < 0;
}

// 환생: 골드·골드 강화 초기화, 현자의 돌 획득(영구 배율). 연구·덱·결정·탑 최고 기록은 유지
// 현자의 돌 = (탑 최고 층 / 5)^1.5 (예: 20층 8개, 40층 22개). 이미 받은 만큼은 빼고 지급
// v2.39.2 📜 레시피 조각: 챕터 승리 시 RECIPE_DROP 확률로 조각 1개, RECIPE_PIECES개 모으면 아직 없는 레시피 1개 (무작위)
// v2.39.3 챕터 난이도별 확률: 1~5챕터 3→7% (평균 5%), 고난도 6~10챕터 10→25%
export const RECIPE_DROP_BY_CH = { 1: 0.04, 2: 0.05, 3: 0.06, 4: 0.07, 5: 0.08, 6: 0.11, 7: 0.13, 8: 0.16, 9: 0.21, 10: 0.26 };   // v2.42.0 전 챕터 +1%p
export const RECIPE_DROP = 0.06, RECIPE_PIECES = 4;
export const recipeDropRate = ch => RECIPE_DROP_BY_CH[ch] ?? RECIPE_DROP;
// v2.40.1 레시피별 조각: 조각마다 아직 없는 레시피 중 하나(무작위)의 조각 · 같은 레시피 조각 RECIPE_PIECES개 = 그 레시피 완성
export function recipeDrop(p, rnd = Math.random(), unowned = [], ch = 0, rnd2 = Math.random()) {
  if (!unowned.length || rnd >= (ch ? recipeDropRate(ch) : RECIPE_DROP)) return { piece: false, complete: false };
  // 절반은 가장 많이 모은 레시피로, 나머지는 아직 없는 레시피 중 무작위
  const half = rnd2 < RECIPE_FOCUS, r2 = half ? rnd2 / RECIPE_FOCUS : (rnd2 - RECIPE_FOCUS) / (1 - RECIPE_FOCUS), top = Math.max(0, ...unowned.map(k => p.rpieces?.[k] | 0));
  const pool = half && top ? unowned.filter(k => (p.rpieces?.[k] | 0) === top) : unowned, key = pool[Math.min(pool.length - 1, Math.floor(r2 * pool.length))];
  p.rpieces ||= {}; p.rpieces[key] = (p.rpieces[key] | 0) + 1;
  if (p.rpieces[key] >= RECIPE_PIECES) { delete p.rpieces[key]; return { piece: true, complete: true, key, n: RECIPE_PIECES }; }
  return { piece: true, complete: false, key, n: p.rpieces[key] };
}
// v2.169.0 ⭐ 육성 조각: 레시피 조각과 따로 얻고, 레시피를 가진 어떤 비밀 슬라임이든 등급을 올릴 때 쓴다
//   p.growPc = 보유 수 · p.growDay = { d: envDay, n: 오늘 챕터에서 받은 수 } (박스에서 나온 것은 하루 최대에 세지 않음)
export const RECIPE_FOCUS = 0.5;
export const GROW = { rate: { 1: 0.05, 2: 0.05, 3: 0.10, 4: 0.10, 5: 0.13, 6: 0.15, 7: 0.15, 8: 0.18, 9: 0.18, 10: 0.20 }, perDay: 3, max: 99999 };
export const growRate = ch => GROW.rate[Math.max(1, Math.min(10, ch | 0))] || 0;
export const growPieces = p => Math.max(0, Math.min(GROW.max, p?.growPc | 0));
export const growToday = (p, day) => (String(p?.growDay?.d) === String(day) ? Math.max(0, p.growDay.n | 0) : 0);
export const addGrow = (p, n) => { p.growPc = Math.min(GROW.max, growPieces(p) + Math.max(0, n | 0)); return p.growPc; };
export function growDrop(p, ch, day, rnd = Math.random()) {
  const today = growToday(p, day);
  if (today >= GROW.perDay) return { got: 0, today, capped: true, have: growPieces(p) };
  if (rnd >= growRate(ch)) return { got: 0, today, capped: false, have: growPieces(p) };
  addGrow(p, 1); p.growDay = { d: String(day), n: today + 1 };
  return { got: 1, today: today + 1, capped: today + 1 >= GROW.perDay, have: growPieces(p) };
}
// v2.166.0 🎖 비밀 슬라임 등급: 레시피를 가진 비밀 슬라임을 ⭐ 육성 조각으로 A★1 → UR★5까지 키운다 (v2.176.0 · v2.177.0 성공률 = 지금 등급의 rate · 실패하면 조각만 소모, 등급은 유지)
//   p.grade = { 비밀 키: 단계 0~24 } · p.gradeTarget = 육성 화면에서 고른 비밀 키 (v2.169.0 gradePc · pieceTo는 공용 growPc로 전환)
//   단계 5개(★1~★5)마다 다음 등급 · 단계당 공격 · 체력 +step, 마지막 단계는 +last를 더해 +50%
export const GRADES = [{ name: 'A', color: '#8d7b69', cost: 1, rate: 0.8 }, { name: 'S', color: '#4f9e56', cost: 1, rate: 0.5 }, { name: 'SR', color: '#3f86d8', cost: 2, rate: 0.3 }, { name: 'SSR', color: '#9a5cf0', cost: 2, rate: 0.15 }, { name: 'UR', color: '#ffb83d', cost: 3, rate: 0.07 }];
export const GRADE = { stars: 5, max: 24, step: 0.02, last: 0.02 };
const gStep = v => Math.max(0, Math.min(GRADE.max, Math.floor(+v || 0)));
export const gradeStep = (p, key) => gStep(p?.grade?.[key]);
export const gradeMul = n => 1 + GRADE.step * gStep(n) + (gStep(n) >= GRADE.max ? GRADE.last : 0);
export const gradeInfo = n => { n = gStep(n); const i = Math.floor(n / GRADE.stars), g = GRADES[i]; return { n, i, name: g.name, color: g.color, star: n % GRADE.stars + 1, pct: Math.round((gradeMul(n) - 1) * 100), cost: n < GRADE.max ? g.cost : 0, rate: n < GRADE.max ? g.rate : 0 }; };
// v2.178.0 운영자 페이지용 육성 현황: 한 번이라도 올린 비밀 슬라임 'KEY:단계' (높은 순) ↔ [{ key, n }]
export const gradeString = p => Object.entries(p?.grade || {}).filter(([k, v]) => gStep(v) && gradeOwned(p, k)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k}:${gStep(v)}`).join(',');
export const parseGrades = str => String(str || '').split(',').map(x => x.split(':')).filter(([k, v]) => JOKES.some(j => j.key === k) && gStep(v)).map(([key, v]) => ({ key, n: gStep(v) }));
export const gradeOwned = (p, key) => JOKES.some(j => j.key === key) && Array.isArray(p?.recipes) && p.recipes.includes(key);
export const gradeLeft = (p, key) => { let c = 0; for (let n = gradeStep(p, key); n < GRADE.max; n++) c += gradeInfo(n).cost; return c; };   // 최대까지 필요한 조각 (실패가 없을 때)
export function buyGrade(p, key, rnd = Math.random()) {
  if (!gradeOwned(p, key)) return { ok: false, msg: '레시피를 가진 비밀 슬라임만 등급을 올릴 수 있습니다.' };
  const from = gradeInfo(gradeStep(p, key)); if (!from.cost) return { ok: false, msg: '최대 등급입니다.' };
  const have = growPieces(p); if (have < from.cost) return { ok: false, msg: `육성 조각이 부족합니다 (${have}/${from.cost})` };
  p.growPc = have - from.cost;
  if (!(rnd < from.rate)) return { ok: true, success: false, key, from, to: from, up: false, msg: `실패 (${from.name}★${from.star} 유지)` };
  p.grade = p.grade && typeof p.grade === 'object' ? p.grade : {}; p.grade[key] = from.n + 1;
  const to = gradeInfo(from.n + 1); return { ok: true, success: true, key, from, to, up: to.i > from.i, msg: `${to.name}★${to.star}` };
}
export function sanitizeGrade(p) {
  const g = {}, src = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), ok = k => JOKES.some(j => j.key === k);
  for (const [k, v] of Object.entries(src(p.grade))) if (ok(k) && gStep(v)) g[k] = gStep(v);
  p.grade = g;
  // 예전에 슬라임별로 모아 둔 등급 조각은 공용 육성 조각으로 1:1 전환 (한 번)
  let old = 0; for (const [k, v] of Object.entries(src(p.gradePc))) if (ok(k)) old += Math.max(0, Math.floor(+v || 0));
  p.growPc = growPieces(p); if (old) addGrow(p, old); delete p.gradePc;
  p.growDay = p.growDay && typeof p.growDay === 'object' ? { d: String(p.growDay.d ?? ''), n: Math.max(0, p.growDay.n | 0) } : { d: '', n: 0 };
  const to = typeof p.pieceTo === 'string' && ok(p.pieceTo) ? p.pieceTo : '';
  delete p.pieceTo;
  // v2.167.0 처음 한 번은 조각을 모으던 슬라임이나 고르던 비밀 슬라임을 이어받음
  const gt = typeof p.gradeTarget === 'string' ? p.gradeTarget : to || p.slimeTarget || '';
  p.gradeTarget = gradeOwned(p, gt) ? gt : '';
  return p;
}
export const piecesTotal = p => Object.values(p?.rpieces || {}).reduce((a, v) => a + (v | 0), 0);
export const recordGain = p => (p.towerBest >= PRESTIGE_MIN_FLOOR ? Math.max(0, Math.floor(Math.pow(p.towerBest / 5, 1.5)) - (p.stonesFromBest || 0)) : 0);
// v2.39.1 🧩 환생 기회: 탑 조각 10개 = 1회. 환생할 때 1회당 🔮 +1 (기록을 못 넘겨도 환생 가능) · 환생하면 모두 사용
export const chanceGain = p => Math.max(0, p.preChance | 0);
export const stoneGain = p => recordGain(p) + chanceGain(p);
export function prestige(p) {
  const rec = recordGain(p), ch = chanceGain(p), g = rec + ch;
  if (g <= 0) return { ok: false, msg: p.towerBest < PRESTIGE_MIN_FLOOR ? `무한의 탑 ${PRESTIGE_MIN_FLOOR}층 이상 도달하거나 🧩 환생 기회가 있어야 합니다.` : '탑 최고 기록을 더 올리거나 🧩 환생 기회(탑 조각 10개)를 모으세요.' };
  p.stones += g; p.prestiges++; p.gold = 0; p.stonesFromBest = (p.stonesFromBest || 0) + rec; p.preChance = 0;
  p.emeraldCycle = false; p.t50Cycle = false; p.t100Cycle = false;   // 새 회차: 챕터 10 · 탑 50층 · 100층 칭호를 다시 받을 수 있음
  for (const k of Object.keys(p.upgrades)) p.upgrades[k] = 0;
  return { ok: true, msg: `환생! 현자의 돌 +${g}`, gain: g };
}

// 🧩 탑 조각 (v2.39.1): 이번 판에 10층마다(10·20·30…) 조각 1개. 시작 층을 사서 31층부터면 40 · 50층…만
//  판이 정상 종료될 때 지급, 조각 10개 = 환생 기회 1회(환생할 때 🔮 1개) · 남은 조각은 이어짐 · 정지 후 나가거나 앱을 끄면 그 판 조각은 사라짐
export const stonesAt = f => (f >= 10 ? Math.floor(Math.pow(f / 5, 1.5)) : 0);
export function fragsOf(from, reached) {
  let n = 0;
  for (let m = Math.max(10, Math.ceil(Math.max(1, from) / 10) * 10); m <= reached; m += 10) n += 1;   // v2.39.1 10층마다 조각 1개
  return n;
}
// v2.39.1: 판이 끝나면 조각을 모으고 10개마다 🧩 환생 기회 1회 (남은 조각은 다음 판으로 이어짐)
export function addFrags(p, n) {
  p.frag = (p.frag | 0) + Math.max(0, n | 0);
  const c = Math.floor(p.frag / 10); p.frag -= c * 10;
  p.preChance = (p.preChance | 0) + c;
  return c;
}
// v2.36.0 💚 에메랄드 → v2.68.0 👑 칭호 → v2.113.0 칭호 미션제
//   칭호 1단계 = 메가 공격 · 체력 +1%, 같은 칭호는 3단계(Ⅰ~Ⅲ)까지 = 최대 +3%, 전체 합계 최대 +30%
//   p.titles = { id: 단계(0~3) } · p.emerald = 단계 합계(효과 계산 · 운영자 통계 호환) · p.titleOn = 장착 · p.titleCnt = { id: 환생 회차 누적 횟수 }
export const EMERALD_STEP = 0.01, EMERALD_MAX = 0.3;
export const emeraldBonus = p => Math.min(EMERALD_MAX, EMERALD_STEP * Math.max(0, (p?.emerald | 0)));
export const FIXED_TITLES = [
  { id: 'ch10', icon: '🗺', name: '챕터 10 정복자', how: '챕터 10 클리어 (환생 회차마다 누적 1회)', cycle: true },
  { id: 't50', icon: '🗼', name: '탑 50층 돌파자', how: '무한의 탑 50층 도달 (환생 회차마다 누적 1회)', cycle: true },
  { id: 't100', icon: '🏯', name: '탑 100층 정복자', how: '무한의 탑 100층 도달 (환생 회차마다 누적 1회)', cycle: true },
  { id: 'luck', icon: '🍀', name: '행운의 상자', how: '퀘스트 박스 (v2.68 한정)', hidden: true },   // 받은 사람만 표시
];
const RT = RANDOM_TITLES.map(t => { const i = +t.id.slice(1); return { ...t, how: HOW[t.id] || '준비 중', random: false, hidden: i > 100 }; });   // r101~r200 은 예전에 받은 사람에게만 표시
export { RT as RANDOM_TITLES };
export const MISSION_TITLES = RT.filter(t => MISSIONS[t.id]);
export const TITLES = [...FIXED_TITLES, ...RT];
export const TITLE_IDS = TITLES.map(t => t.id);
export const TITLE_MAX_LV = 3;
const ROMAN = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ'];
export const titleLv = (p, id) => Math.max(0, Math.min(TITLE_MAX_LV, (p?.titles?.[id] | 0)));
export const TITLE_EFF_MAX = 3;
export const titleEffCount = p => { let a = 0; for (const v of Object.values(p?.titles || {})) a += Math.max(0, Math.min(TITLE_EFF_MAX, v | 0)); return a; };
export const titleCount = titleEffCount;
const TITLE_MAP = new Map(TITLES.map(t => [t.id, t]));
export const titleCnt = (p, id) => Math.max(0, Math.min(99999, (p?.titleCnt?.[id] | 0)));
export function titleName(id, lv) { const t = TITLE_MAP.get(id); if (!t) return ''; return `${t.icon} ${t.name}${lv > 0 ? ' ' + (ROMAN[Math.min(3, lv)] || lv) : ''}`; }
// 환생 회차 칭호(챕터 10 · 탑 50 · 100): 받을 때마다 누적 횟수 +1, 단계 = min(3, 누적)
export function grantTitle(p, id, n = 1) {
  if (!TITLE_MAP.has(id) || !(n > 0)) return null;
  p.titles = p.titles && typeof p.titles === 'object' ? p.titles : {};
  p.titleCnt = p.titleCnt && typeof p.titleCnt === 'object' ? p.titleCnt : {};
  const before = titleLv(p, id);
  p.titleCnt[id] = Math.min(99999, titleCnt(p, id) + Math.floor(n));
  p.titles[id] = Math.min(TITLE_MAX_LV, Math.max(before, p.titleCnt[id]));
  p.emerald = titleEffCount(p);
  if (!p.titleOn || !titleLv(p, p.titleOn)) p.titleOn = id;
  return { id, lv: p.titles[id], first: before === 0, up: p.titles[id] > before, cnt: p.titleCnt[id], name: titleName(id, p.titles[id]) };
}
// 미션 달성: 단계를 직접 지정 (내려가지 않음)
export function setTitleLv(p, id, lv) {
  if (!TITLE_MAP.has(id)) return null;
  p.titles = p.titles && typeof p.titles === 'object' ? p.titles : {};
  p.titles[id] = Math.max(titleLv(p, id), Math.min(TITLE_MAX_LV, lv | 0));
  p.emerald = titleEffCount(p);
  if (!p.titleOn || !titleLv(p, p.titleOn)) p.titleOn = id;
  return { id, lv: p.titles[id], name: titleName(id, p.titles[id]) };
}
export const EM_REFUND_DIA = 10;   // v2.113.0 남은 에메랄드 1개 = 💎 10
export function sanitizeTitles(p) {
  const src = p.titles && typeof p.titles === 'object' ? p.titles : null, t = {}, cnt = p.titleCnt && typeof p.titleCnt === 'object' ? p.titleCnt : {}, tc = {};
  if (src) for (const id of TITLE_IDS) {
    const raw = Math.max(0, Math.min(99999, src[id] | 0)), v = Math.min(TITLE_MAX_LV, raw); if (v) t[id] = v;
    const c = Math.max(raw && TITLE_MAP.get(id).cycle ? raw : 0, Math.max(0, Math.min(99999, cnt[id] | 0))); if (c) tc[id] = c;   // 예전 단계 수 = 환생 회차 누적 횟수로 이관
  }
  p.titles = t; p.titleCnt = tc; p.emerald = titleEffCount(p);
  if (!p.titleOn || !t[p.titleOn]) p.titleOn = TITLE_IDS.find(id => t[id]) || '';
  p.st = sanitizeSt(p.st);
  // v2.113.0 에메랄드 칭호 뽑기 폐지: 남은 에메랄드는 💎로 한 번 환급 (안내는 홈에서 한 번)
  const em = Math.max(0, Math.min(9999, Math.floor(+p.emStock || 0)));
  if (em > 0) { p.crystals = (p.crystals || 0) + em * EM_REFUND_DIA; p.emRefund = (p.emRefund | 0) + em; }
  p.emStock = 0;
  sanitizeSlimeTr(p);
  if (!p.slimeTrRetro) { const got = retroSlimeTraits(p); if (got.length) p.slimeTrNew = got; }
  sanitizeSlimeTarget(p);
  fixMegaTraits(p);
  return p;
}
// v2.42.0 💎 메가 강화: 시도 1회 💎20 (v2.165.0~1은 💎18) · 레벨당 메가 공격 · 체력 +5% (상한 없음, 환생해도 유지)
//   성공률: Lv0→1 100% · 1→2 80% · 2→3 60% · 3→4 40% · 4→5 20% · Lv5 이후 5% (실패마다 +1%p, 최대 10%, 성공하면 초기화)
//   v2.165.0 확정 게이지 (v2.165.1 30 · 50 → 40 · 60): Lv5~29는 sure번째, Lv30부터는 sureHi번째 도전이면 반드시 성공 (p.megaFail = 연속 실패 횟수)
export const MEGA_UP = { cost: 20, sure: 40, sureHi: 60, step: 0.05, rates: [1, 0.8, 0.6, 0.4, 0.2], high: 0.05, pity: 0.01, pityMax: 5, pityHiFrom: 30, pityHi: 0.001 };   // v2.119.0 Lv30부터 실패 보정 +0.1%p
export const megaPity = lv => (lv >= MEGA_UP.pityHiFrom ? MEGA_UP.pityHi : MEGA_UP.pity);
export const megaUpLv = p => Math.max(0, p?.megaUp | 0);
export const megaSure = lv => (lv < MEGA_UP.rates.length ? 0 : lv < MEGA_UP.pityHiFrom ? MEGA_UP.sure : MEGA_UP.sureHi);
export const megaUpBonus = p => MEGA_UP.step * megaUpLv(p);
export function megaUpRate(p) {
  const lv = megaUpLv(p);
  if (lv < MEGA_UP.rates.length) return MEGA_UP.rates[lv];
  if ((p?.megaFail | 0) >= megaSure(lv) - 1) return 1;
  return MEGA_UP.high + megaPity(lv) * Math.min(MEGA_UP.pityMax, Math.max(0, p?.megaFail | 0));
}
// v2.72.0 메가 특성 6종 → v2.73.0 🎰 슬라임 고유 특성 강화 (src/slimetrait.js)
//   Lv6부터 강화에 성공할 때마다 전체 슬라임 중 무작위 1종의 고유 능력 +2% (기본 메가 +5%는 그대로)
//   v2.165.0 🎯 특성 강화 분리: 고른 슬라임을 💎으로 직접 강화 (성공률 100% · 메가 Lv6부터 · 이미 올린 효과는 유지)
export const TRAIT_FROM = 6;
// 이미 Lv6 이상인 플레이어 (v2.72.0 특성 6종을 받은 경우 포함): 특성 6종을 지우고 성공했던 단계만큼 슬라임 특성으로 1회 재추첨
export function retroSlimeTraits(p, rnd = Math.random) {
  if (p.slimeTrRetro) return [];
  p.slimeTrRetro = 1; delete p.megaTr; delete p.megaTrRetro; delete p.megaTrNew;
  const out = [];
  for (let l = TRAIT_FROM; l <= megaUpLv(p); l++) out.push(rollSlimeTrait(p, rnd));
  return out;
}
// v2.107.0 🎯 특성 강화 대상 지정 (무료 · 언제든 변경 · '' = 고르지 않음)
export function setSlimeTarget(p, key) {
  if (!key) { p.slimeTarget = ''; return { ok: true }; }
  if (!traitPoolFor(p).some(t => t.key === key)) return { ok: false, msg: '지정할 수 없는 슬라임입니다.' };
  p.slimeTarget = key; return { ok: true };
}
// v2.167.0 🎖 육성(등급) 대상은 특성 대상과 따로 저장
export function setGradeTarget(p, key) {
  if (key && !gradeOwned(p, key)) return { ok: false, msg: '레시피를 가진 비밀 슬라임만 고를 수 있습니다.' };
  p.gradeTarget = key || ''; return { ok: true };
}
// v2.166.3 🎯 메가 강화 성공 보너스: Lv6부터 성공할 때마다 '지정한' 슬라임 효과 +1레벨 (무작위 없음)
//   → { key, why } · key = 받을 슬라임('' = 없음) · why: '' 정상 · 'pick' 지정 안 함 · 'max' 최대 레벨 · 'none' 고유 효과 없음 · 'all' 모든 슬라임이 최대
export function megaTarget(p) {
  if (p.slimeTarget) sanitizeSlimeTarget(p);
  const k = p.slimeTarget || '', pool = traitPoolFor(p), room = t => fxLv(p, t.key) < fxMaxOf(t.key), hit = pool.find(t => t.key === k);
  if (hit && room(hit)) return { key: k, why: '' };
  if (!pool.some(room)) return { key: '', why: 'all' };
  return { key: '', why: !k ? 'pick' : hit ? 'max' : 'none' };
}
// 이번 도전 전에 슬라임을 골라야 하면 이유('pick' · 'max' · 'none'), 아니면 ''
export function megaNeedPick(p) {
  if (megaUpLv(p) + 1 < TRAIT_FROM) return '';
  const { why } = megaTarget(p); return why === 'all' ? '' : why;
}
// 🎁 v2.165.0~2.166.0에서 메가 강화에 성공했지만 받지 못한 효과: 수만 한 번 계산해 두고(p.megaTrOwe), 플레이어가 고른 슬라임에 받는다
//   모자란 수 = (메가 Lv - 5) - 효과 레벨 합계. 레시피 이전 전(null)이면 다음에 불러올 때 계산
export function fixMegaTraits(p) {
  p.megaTrOwe = Math.max(0, Math.min(999, Math.floor(+p.megaTrOwe || 0)));
  if (p.megaTrFix || !Array.isArray(p.recipes)) return p;
  p.megaTrFix = 1;
  const sum = Object.values(p.slimeTr || {}).reduce((a, v) => a + (v | 0), 0);
  p.megaTrOwe = Math.max(0, megaUpLv(p) - (TRAIT_FROM - 1) - sum);
  return p;
}
// 받을 수 있는 만큼 지정한 슬라임에 지급 (최대 레벨까지 · 남은 수는 유지)
export function claimMegaTraits(p) {
  const { key, why } = megaTarget(p), owe = p.megaTrOwe | 0;
  if (!owe) return { ok: false, msg: '받을 효과가 없습니다.' };
  if (why === 'all') { p.megaTrOwe = 0; return { ok: false, msg: '모든 슬라임의 특성이 최대 레벨입니다.' }; }
  if (!key) return { ok: false, why, msg: '특성을 받을 슬라임을 먼저 고르세요.' };
  const n = Math.min(owe, fxMaxOf(key) - fxLv(p, key)); let r = null;
  for (let i = 0; i < n; i++) r = applySlimeTrait(p, key);
  p.megaTrOwe = owe - n;
  return { ok: true, key, n, left: p.megaTrOwe, pct: r.pct, msg: `🎁 ${r.name} 효과 +${n}레벨` };
}
export function buyMegaUp(p, rnd = Math.random()) {
  if ((p.crystals | 0) < MEGA_UP.cost) return { ok: false, msg: `원소 결정이 부족합니다 (💎${MEGA_UP.cost} 필요)` };
  const need = megaNeedPick(p); if (need) return { ok: false, need, msg: '특성을 받을 슬라임을 먼저 고르세요.' };   // 💎을 쓰기 전에 확인
  const lv = megaUpLv(p), rate = megaUpRate(p);
  p.crystals -= MEGA_UP.cost;
  if (rnd < rate) {
    const before = megaUpBonus(p);
    p.megaUp = lv + 1; p.megaFail = 0;
    p.slimeTrRetro = 1;   // v2.73.0 소급 지급은 예전 방식으로 올린 레벨에만
    const trait = lv + 1 >= TRAIT_FROM && megaTarget(p).key ? applySlimeTrait(p, p.slimeTarget) : null;
    return { ok: true, success: true, rate, trait, fromLv: lv, toLv: lv + 1, from: before, to: megaUpBonus(p),
      msg: `✨ 메가 강화 성공! Lv${lv} → Lv${lv + 1} (메가 +${Math.round(before * 100)}% → +${Math.round(megaUpBonus(p) * 100)}%)${trait ? ` · 🎯 ${trait.name} ${trait.effect} +${trait.pct}%` : ''}` };
  }
  if (lv >= MEGA_UP.rates.length) p.megaFail = Math.min(megaSure(lv) - 1, (p.megaFail | 0) + 1);
  return { ok: true, success: false, rate, msg: `💥 메가 강화 실패 (Lv${lv} 유지 · 다음 성공률 ${+(megaUpRate(p) * 100).toFixed(1)}%)` };
}
// v2.165.0 연속 도전: 성공하면 멈춤 · 💎이 모자라거나 확정까지 남은 횟수가 적으면 그만큼만
export function megaBulk(p, want = 10) {
  const left = megaSure(megaUpLv(p)) ? megaSure(megaUpLv(p)) - (p.megaFail | 0) : want;
  const n = Math.max(0, Math.min(want, left, Math.floor((p.crystals | 0) / MEGA_UP.cost))); return { n, cost: n * MEGA_UP.cost };
}
export function buyMegaUpN(p, want = 10, rnd = Math.random) {
  const { n } = megaBulk(p, want); if (!n || megaNeedPick(p)) return buyMegaUp(p, rnd());
  let tries = 0, r = null; while (tries < n) { r = buyMegaUp(p, rnd()); tries++; if (r.success) break; }
  return { ...r, tries, spent: tries * MEGA_UP.cost };
}
// v2.165.0 🎯 특성 강화: 💎(base + 현재 레벨 × step) · 성공률 100% · 상한은 슬라임마다 fxMaxOf (이미 넘긴 레벨은 유지)
export const FX_UP = { base: 10, step: 5 };
export const fxLv = (p, key) => Math.max(0, p?.slimeTr?.[key] | 0);
export const fxCost = lv => FX_UP.base + FX_UP.step * lv;
export const fxOpen = p => megaUpLv(p) >= TRAIT_FROM;
export function fxBulk(p, key, want = 1) {
  const lv = fxLv(p, key), n = Math.max(0, Math.min(want, fxMaxOf(key) - lv)); let cost = 0;
  for (let i = 0; i < n; i++) cost += fxCost(lv + i);
  return { n, cost };
}
export function buyFx(p, key, want = 1) {
  if (!fxOpen(p)) return { ok: false, msg: `메가 강화 Lv${TRAIT_FROM}부터 열립니다.` };
  if (!traitPoolFor(p).some(t => t.key === key)) return { ok: false, msg: '강화할 수 없는 슬라임입니다.' };
  const { n, cost } = fxBulk(p, key, want);
  if (!n) return { ok: false, msg: '최대 레벨입니다.' };
  if ((p.crystals | 0) < cost) return { ok: false, msg: `원소 결정이 부족합니다 (💎${cost} 필요)` };
  p.crystals -= cost; let r = null; for (let i = 0; i < n; i++) r = applySlimeTrait(p, key);
  return { ok: true, n, cost, key, lv: r.n, pct: r.pct, msg: `🎯 ${r.name} 효과 Lv${r.n}` };
}
// v2.43.0 🫧 겹치기 이용권: 💎price로 minutes분 동안 '겹치기 전용 자동' 사용 (남은 시간에 이어서 연장)
//   운영자 페이지 config/mergePass = { price, minutes } 로 변경 (없거나 잘못되면 기본값)
export const MERGE_PASS_DEFAULT = { price: 9000, minutes: 60 };
export const validMergePass = c => !!c && Number.isFinite(+c.price) && +c.price >= 0 && +c.price <= 1000000 && Number.isFinite(+c.minutes) && +c.minutes >= 1 && +c.minutes <= 10080;
let MERGE_PASS = { ...MERGE_PASS_DEFAULT };
export function setMergePassConfig(c) { MERGE_PASS = validMergePass(c) ? { price: Math.floor(+c.price), minutes: Math.floor(+c.minutes) } : { ...MERGE_PASS_DEFAULT }; return MERGE_PASS; }
export const mergePassConfig = () => ({ ...MERGE_PASS });
export const mergePassLeft = (p, now = Date.now()) => Math.max(0, (+p?.mergeUntil || 0) - now);
export function buyMergePass(p, now = Date.now()) {
  const c = MERGE_PASS;
  if ((p.crystals | 0) < c.price) return { ok: false, msg: `원소 결정이 부족합니다 (💎${c.price.toLocaleString()} 필요)` };
  p.crystals -= c.price;
  p.mergeUntil = Math.max(now, +p.mergeUntil || 0) + c.minutes * 60000;
  return { ok: true, msg: `🫧 겹치기 이용권 +${c.minutes}분 (💎${c.price.toLocaleString()})` };
}
// v2.51.0 🎯 일일 퀘스트: 하루(08:00 한국 시간 기준 envDay)마다 ⚔ 레이드 3회 도전 + 🗺 챕터 3회 클리어(같은 챕터 반복 가능)를 모두 하면 출석 도장 1개.
//   v2.84.0: 별(도장) 1개 = 📦 박스 1개 · 한 주(월요일 08:00 한국 시간 시작)에 별 5개(박스 5개)까지. 별은 주가 바뀌면 0으로, 박스는 열 때까지 유지된다.
export const QUEST = { raid: 0, chap: 5, stamps: 5 };   // v2.105.0 레이드는 퀘스트에서 제외(raid 0) · 챕터 5회 클리어 → 별 1개   // stamps = 이번 주에 받을 수 있는 별(박스) 수
// 주 번호: envDay(08:00 KST 기준 날짜) 0 = 1970-01-01(목) → 월요일마다 +1
export const questWeek = day => Math.floor((day + 3) / 7);
// v2.62.0 무한의 탑 박스: 층을 클리어할 때마다 3% 확률로 📦 1개 (하루 최대 3개 · 같은 날 envDay 기준). 받은 박스는 퀘스트 박스에 더해진다
export const TOWER_BOX = { p: 0.03, perDay: 3 };
export function towerBoxRoll(p, day, rnd = Math.random()) {
  if (!p.tbox || p.tbox.day !== day) p.tbox = { day, n: 0 };
  if (p.tbox.n >= TOWER_BOX.perDay || !(rnd < TOWER_BOX.p)) return false;
  p.tbox.n++; questState(p, day).boxes++;
  return true;
}
export function questState(p, day) {
  const q = p.quest && typeof p.quest === 'object' ? p.quest : (p.quest = { day, raid: 0, chap: 0, done: false, stamps: 0, boxes: 0, total: 0 });
  if (q.day !== day) { q.day = day; q.raid = 0; q.chap = 0; q.done = false; }   // 새 하루: 진행만 초기화 (박스는 유지)
  q.stamps |= 0; q.boxes |= 0; q.total |= 0; q.raid |= 0; q.chap |= 0;
  const wk = questWeek(day);
  if (q.ver !== 2) { q.boxes += q.stamps; q.stamps = 0; q.ver = 2; q.wk = wk; q.migrated = (q.migrated | 0) + 1; }   // v2.84.0 이전에 모아 둔 도장은 1개당 박스 1개로 바꿔 지급
  else if (q.wk !== wk) { q.wk = wk; q.stamps = 0; }                                                                   // 새 주: 별 초기화
  return q;
}
// kind: 'raid' | 'chap' → { stamped(오늘 처음 완료), box(박스 획득) }
// needRaid=false: 보스 레이드가 아직 잠긴 플레이어(챕터 3 미클리어)는 챕터 3회 클리어만으로 완료
export function questProgress(p, day, kind, needRaid = true) {
  const q = questState(p, day), cap = QUEST[kind]; let stamped = false, box = false, capped = false;
  if (q[kind] < cap) q[kind]++;
  if (!q.done && (q.raid >= QUEST.raid || !needRaid) && q.chap >= QUEST.chap) {
    q.done = true; stamped = true; q.total++;
    if (q.stamps < QUEST.stamps) { q.stamps++; q.boxes++; box = true; }   // v2.84.0 별 1개 = 박스 1개 (주 5개까지)
    else capped = true;
  }
  return { stamped, box, capped, q };
}
// v2.104.3 운영자 지급: 오늘의 퀘스트를 강제로 클리어 처리 (오류로 완료되지 못한 플레이어용) → 오늘 아직 안 끝났다면 별 1개 · 박스 1개 (주 5개 상한)
export function questForceClear(p, day) {
  const q = questState(p, day);
  if (q.done) return { ok: false, already: true, q };
  q.done = true; q.total++; q.raid = Math.max(q.raid, QUEST.raid); q.chap = Math.max(q.chap, QUEST.chap);
  let box = false; if (q.stamps < QUEST.stamps) { q.stamps++; q.boxes++; box = true; }
  return { ok: true, box, capped: !box, q };
}
// 게임 엔진에 넘길 보정값
// 챕터 골드 버닝 (v2.18.0): 챕터를 이기면 +1단계, 지면 -1단계 (0~5) · 챕터 골드에만 적용
export const BURN_MULS = [1, 1.3, 1.6, 2, 2.5, 3];
export const BURN_MAX = BURN_MULS.length - 1;
export const burnLevel = p => Math.max(0, Math.min(BURN_MAX, p.burn | 0));
// v2.29.0: 버닝 보너스 — 챕터 승리 시 확정 지급 = 탑 최고 층 × 💰20,000 × 버닝 단계(승리 후) × (챕터 ÷ 5)
// 성장한 플레이어(탑 40층 등)에게도 체감되는 보상. 탑 기록이 없으면 0, 챕터 1은 20%만 (파밍 방지)
// v2.29.2: 5배 이벤트(층당 💰20,000)는 2026-12-08 08:00 (한국 시간)까지, 이후 자동으로 3배(층당 💰12,000)
export const BURN_EVENT_END = Date.UTC(2026, 11, 7, 23, 0, 0);   // = 2026-12-08 08:00 KST
export const BURN_BONUS_EVENT = 20000, BURN_BONUS_NORMAL = 12000;
// v2.34.0: 운영자 페이지에서 바꿀 수 있음 (config/burn = { event, normal, end }). 서버 값이 없으면 위 기본값
export const BURN_UNIT = 4000;   // "n배" 표기 기준 (v2.29.0 층당 💰4,000)
const BURN_DEFAULT = { event: BURN_BONUS_EVENT, normal: BURN_BONUS_NORMAL, end: BURN_EVENT_END };
let BURN_CFG = { ...BURN_DEFAULT };
export function setBurnConfig(c) {
  const ok = v => Number.isFinite(+v) && +v >= 0 && +v <= 200000;
  BURN_CFG = c && ok(c.event) && ok(c.normal) && Number.isFinite(+c.end) && +c.end >= 0 ? { event: Math.floor(+c.event), normal: Math.floor(+c.normal), end: Math.floor(+c.end) } : { ...BURN_DEFAULT };
  return BURN_CFG;
}
export const burnConfig = () => ({ ...BURN_CFG });
export const burnEventOn = (now = Date.now()) => now < BURN_CFG.end && BURN_CFG.event !== BURN_CFG.normal;
export const burnBonusPerFloor = (now = Date.now()) => (now < BURN_CFG.end ? BURN_CFG.event : BURN_CFG.normal);
export const burnEventTimes = () => +(BURN_CFG.event / BURN_UNIT).toFixed(1);
export const BURN_BONUS_PER_FLOOR = BURN_BONUS_EVENT;   // (이전 호환) 이벤트 기준값
// v2.124.0 ⚡ 빠른 클리어: 이미 클리어한 챕터를 💎(챕터 번호 × 10)로 바로 클리어 · 하루 5회 · 그 챕터의 최근 실제 클리어 보상(최대 3회 평균)을 지급
//   버닝 보너스(현재 단계 기준) · 레시피 조각 확률은 실제 클리어처럼 적용. 챕터 기록 · 퀘스트 · 칭호 미션 · 버닝 단계에는 반영하지 않는다.
export const SWEEP = { perDay: 5, costPer: 10, keep: 3 };
export const sweepCost = ch => SWEEP.costPer * Math.max(1, Math.min(10, ch | 0));
export const towerGemLeft = (p, day) => Math.max(0, CFG.TOWER_GEM_REPEAT_DAILY - (p?.towerGem && p.towerGem.d === String(day) ? Math.max(0, p.towerGem.n | 0) : 0));   // v2.125.0
export const sweepUsed = (p, day) => (p?.sweep && p.sweep.d === String(day) ? Math.max(0, p.sweep.n | 0) : 0);
export const sweepLeft = (p, day) => Math.max(0, SWEEP.perDay - sweepUsed(p, day));
// 실제 클리어 때 호출: 판에서 번 골드 · 다이아를 최근 3회까지 보관
export function recordClear(p, ch, gold, crys) {
  const k = String(Math.max(1, Math.min(10, ch | 0)));
  if (!p.clearRef || typeof p.clearRef !== 'object' || Array.isArray(p.clearRef)) p.clearRef = {};
  const arr = Array.isArray(p.clearRef[k]) ? p.clearRef[k] : [];
  arr.push({ g: Math.max(0, Math.floor(+gold || 0)), c: Math.max(0, Math.floor(+crys || 0)) });
  p.clearRef[k] = arr.slice(-SWEEP.keep);
}
export function sweepExpect(p, ch) {
  const arr = p?.clearRef?.[String(ch)]; if (!Array.isArray(arr) || !arr.length) return null;
  const n = arr.length, g = arr.reduce((a, r) => a + (+r.g || 0), 0) / n, c = arr.reduce((a, r) => a + (+r.c || 0), 0) / n;
  return { gold: Math.floor(g), crys: Math.floor(c), n };
}
// 기록이 없는 챕터(이 기능 이전에 클리어)용 보수적 추정 보상: 시뮬레이션(강화 60 · 자동 모드)의 챕터별 평균 골드 · 다이아 × 내 골드 배율 · 버닝 · 적응형 골드 × 0.9
const CLEAR_BASE = { 1: [795, 2.1], 2: [1373, 3.4], 3: [1927, 4.5], 4: [2723, 5.1], 5: [4175, 6.4] };
export function estimateClear(p, ch, mods, deck) {
  ch = Math.max(1, Math.min(10, Math.floor(+ch) || 1));
  const gm = CHAPTERS[ch - 1]?.goldMul || 1, b = CLEAR_BASE[ch] || [928 * gm, 6.4 * Math.sqrt(gm / 4.5)];
  const diff = ch <= 5 ? adaptiveDiff(mods, ch, deck).diffGold : 1;
  const gold = b[0] * (mods.goldMul || 1) * diff * (BURN_MULS[burnLevel(p)] || 1) * 0.9;
  return { gold: Math.max(0, Math.floor(gold)), crys: Math.max(0, Math.floor(b[1] * 0.9)), n: 0, est: true };
}
export function sweepProfileClean(p) {
  const ref = {};
  if (p.clearRef && typeof p.clearRef === 'object' && !Array.isArray(p.clearRef)) for (const k of Object.keys(p.clearRef)) {
    if (!/^([1-9]|10)$/.test(k) || !Array.isArray(p.clearRef[k])) continue;
    ref[k] = p.clearRef[k].slice(-SWEEP.keep).map(r => ({ g: Math.max(0, Math.min(1e12, Math.floor(+r?.g || 0))), c: Math.max(0, Math.min(1e6, Math.floor(+r?.c || 0))) }));
  }
  p.clearRef = ref;
  p.towerGem = p.towerGem && typeof p.towerGem === 'object' ? { d: String(p.towerGem.d || '').slice(0, 12), n: Math.max(0, Math.min(999, Math.floor(+p.towerGem.n || 0))) } : { d: '', n: 0 };
  p.sweep = p.sweep && typeof p.sweep === 'object' ? { d: String(p.sweep.d || '').slice(0, 12), n: Math.max(0, Math.min(99, Math.floor(+p.sweep.n || 0))) } : { d: '', n: 0 };
}
// 빠른 클리어 실행. day = envDay 문자열 · cleared = 그 챕터를 클리어한 적이 있는가 · unowned = 아직 없는 비밀 레시피 키 · admin = 운영자(💎 무료 · 횟수 무제한)
export function doSweep(p, ch, day, { cleared = false, unowned = [], rnd = Math.random(), rnd2 = Math.random(), rnd3 = Math.random(), admin = false, now = Date.now(), est = null } = {}) {
  ch = Math.floor(+ch); if (!(ch >= 1 && ch <= 10)) return { ok: false, msg: '알 수 없는 챕터입니다.' };
  if (!cleared) return { ok: false, msg: '클리어한 챕터만 빠른 클리어를 할 수 있습니다.' };
  const ex = sweepExpect(p, ch) || est; if (!ex) return { ok: false, msg: '보상 기록이 없어 빠른 클리어를 쓸 수 없습니다.' };
  if (!admin && sweepLeft(p, day) <= 0) return { ok: false, msg: `오늘 빠른 클리어를 모두 사용했습니다. (하루 ${SWEEP.perDay}회)` };
  const cost = admin ? 0 : sweepCost(ch);
  if ((p.crystals | 0) < cost) return { ok: false, msg: `다이아가 부족합니다 (💎${cost} 필요)` };
  p.crystals -= cost;
  if (!admin) p.sweep = { d: String(day), n: sweepUsed(p, day) + 1 };
  const bonus = burnBonus(p.towerBest, burnLevel(p), ch, now);
  const rd = recipeDrop(p, rnd, unowned, ch, rnd2), gd = growDrop(p, ch, day, rnd3);
  if (rd.complete) { p.recipes = Array.isArray(p.recipes) ? p.recipes : []; if (!p.recipes.includes(rd.key)) p.recipes.push(rd.key); }
  const gold = ex.gold + bonus;
  p.gold = (p.gold || 0) + gold; p.totalGold = (p.totalGold || 0) + gold; p.crystals += ex.crys;
  return { ok: true, ch, cost, gold, base: ex.gold, bonus, crys: ex.crys, rd, gd, left: admin ? SWEEP.perDay : sweepLeft(p, day) };
}
export const burnBonus = (towerBest, level, chapter, now = Date.now()) => Math.max(0, Math.round((towerBest | 0) * burnBonusPerFloor(now) * Math.max(0, level | 0) * Math.min(5, Math.max(1, chapter | 0)) / 5));
export function burnAfter(p, won) { const b0 = burnLevel(p); p.burn = Math.max(0, Math.min(BURN_MAX, b0 + (won ? 1 : -1))); return { from: b0, to: p.burn }; }
// 현자의 돌 1개당 골드 획득 보너스 (v2.15.4: 20% → 10% 하향)
export const STONE_GOLD = 0.1;
export const STONE_ATK = 0.05;      // 현자의 돌 1개당 슬라임 공격 보너스
// v2.67.0 현자의 돌 1개당 슬라임 체력 보너스: 기본 2% · 운영자 페이지(config/stoneHp)에서 0~10% 조정
export const STONE_HP_DEFAULT = 0.02, STONE_HP_MAX = 0.1;
export const validStoneHp = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= STONE_HP_MAX;
export const STONE_HP = { v: STONE_HP_DEFAULT };
export function setStoneHpConfig(v) { STONE_HP.v = validStoneHp(v) ? v : STONE_HP_DEFAULT; return STONE_HP.v; }
export function modsOf(p) {
  const u = p.upgrades, st = stonesLeft(p), stone = 1 + STONE_ATK * st;
  return {
    atk: (1 + 0.1 * u.atk) * stone, hp: (1 + 0.1 * u.hp) * (1 + STONE_HP.v * st),
    atkUp: 1 + 0.1 * u.atk, stoneAtk: stone,                     // 출처별 배율 (슬라임 정보에 표시용)
    attrAtk: Object.fromEntries(Object.entries(p.research).map(([a, lv]) => [a, 1 + RESEARCH_PER * lv])),
    dropEvery: dropEvery(u.drop), catPerRound: 1 + u.cat, baseHp: CFG.BASE_HP + 5 * u.base,
    startSlimes: CFG.START_SLIMES + 2 * u.start, goldMul: 1 + STONE_GOLD * st, burnMul: BURN_MULS[burnLevel(p)],
    genLv: genLv(p),   // v2.154.0 탑 지급 슬라임 시작 레벨
    towerBest: Math.max(0, p.towerBest | 0),   // v2.123.0 챕터 난이도의 탑 연동 (adaptiveDiff)
    twin: 0.1 * (u.twin || 0),   // v2.38.0 비밀 조합 감각(jsense) 폐지
    megaMul: 1 + emeraldBonus(p) + megaUpBonus(p),
    pitMega: pitCells(p),   // v2.100.0 메가층이 열린 구덩이 칸 수 (입구부터)
    slimeGr: Object.fromEntries(Object.entries(p.grade || {}).filter(([, n]) => n > 0).map(([k, n]) => [k, gradeMul(n)])),   // v2.166.0 비밀 슬라임 등급 (공격 · 체력 배율)
    slimeTr: { ...(p.slimeTr || {}) },                              // v2.73.0 🎰 슬라임 고유 특성 강화 횟수                  // v2.36.0 💚 에메랄드 + v2.42.0 💎 메가 강화: 메가 공격 · 체력
  };
}

// v2.154.0 🫧 각성 (탑 지급 레벨): 무한의 탑에서 새로 나오는 슬라임의 시작 레벨 (Lv1 → Lv5)
// v2.170.0 각성 미션: 단계마다 조건 3개(탑 최고 층 · 메가 강화 · 보유 비밀 레시피)를 모두 채우면 100% 각성. 골드 · 다이아 · 돌을 쓰지 않고 환생해도 유지
//   p.genLv = 각성 레벨 · p.spDeck = 각성 칸 · p.genV = 4: 미션 규칙으로 옮긴 저장 (예전 확률 규칙의 각성 레벨은 Lv1로, 쓴 돌은 전부 반환)
export const GEN_MAX = 5;
export const GEN_MISSION = { 2: { tower: 50, mega: 5, rcp: 10 }, 3: { tower: 90, mega: 20, rcp: 20 }, 4: { tower: 130, mega: 45, rcp: 45 }, 5: { tower: 160, mega: 75, rcp: 65 } };
export const stonesLeft = p => Math.max(0, (p.stones || 0) - (p.stoneSpent | 0));   // 보유 돌 (예전 각성 규칙이 돌을 썼음 · 지금은 쓰는 곳이 없어 누적과 같음)
// 각성 켜기/끄기: 운영자 페이지 config/awaken.on (기본 꺼짐). 꺼져 있으면 운영자 외에는 Lv1로 취급하되 저장된 각성 레벨은 지우지 않는다 → 다시 켜면 그대로 이어짐
let GEN_HOLD = true;
export const setGenHold = on => { GEN_HOLD = !!on; };
export const validAwaken = c => !!c && typeof c === 'object' && typeof c.on === 'boolean';
export const setAwakenConfig = c => { GEN_HOLD = !(validAwaken(c) && c.on); return !GEN_HOLD; };
export const genOpen = () => !GEN_HOLD || ADMIN_MODE;
const rawGenLv = p => Math.max(1, Math.min(GEN_MAX, p.genLv | 0 || 1));
export const genLv = p => (genOpen() ? rawGenLv(p) : 1);
export function genGoals(p, lv = rawGenLv(p) + 1) {
  const m = GEN_MISSION[lv]; if (!m) return [];
  const has = new Set(Array.isArray(p.recipes) ? p.recipes : []);
  return [{ id: 'tower', icon: '🗼', name: '탑 최고', unit: '층', cur: p.towerBest | 0, need: m.tower }, { id: 'mega', icon: '🌀', name: '메가 강화', unit: '', cur: megaUpLv(p), need: m.mega },
    { id: 'rcp', icon: '📜', name: '레시피', unit: '종', cur: JOKES.filter(j => has.has(j.key)).length, need: m.rcp }].map(g => ({ ...g, ok: g.cur >= g.need }));
}
export const genReady = p => { const g = genGoals(p); return g.length > 0 && g.every(v => v.ok); };
export function awaken(p) {
  if (!genOpen()) return { ok: false, msg: '각성은 지금 준비 중입니다.' };
  const from = rawGenLv(p);
  if (from >= GEN_MAX) return { ok: false, msg: `이미 최고 각성 단계(Lv${GEN_MAX})입니다.` };
  if (!genReady(p)) return { ok: false, msg: '아직 채우지 못한 미션이 있습니다.' };
  p.genLv = from + 1; p.genV = 4;
  return { ok: true, from, to: p.genLv, msg: `✨ 각성 성공! 탑 시작 레벨 Lv${from} → Lv${p.genLv}` };
}
// 불러올 때 운영자인지 알 수 없으므로 되돌리기 전 값은 p.genBak에 남긴다: 운영자는 로그인 확인 후 restoreGen으로 각성 레벨 · 각성 칸을 복원
export function restoreGen(p) {
  const b = p.genBak; if (!b || typeof b !== 'object') return false;
  delete p.genBak; p.genLv = Math.max(rawGenLv(p), b.lv | 0); if (Array.isArray(b.sp) && !p.spDeck?.length) p.spDeck = b.sp; sanitizeGen(p); return true;
}
export function sanitizeGen(p) {
  p.genLv = rawGenLv(p);
  p.spDeck = Array.isArray(p.spDeck) ? [...new Set(p.spDeck.filter(k => typeof k === 'string'))].slice(0, SP_SLOTS) : [];   // v2.161.0 각성 칸 (보유 여부는 spDeckOf에서 확인)
  if (p.genV !== 4) {   // 한 번만
    const old = p.genBak && typeof p.genBak === 'object' ? p.genBak : p.genLv > 1 || p.spDeck.length ? { lv: p.genLv, sp: p.spDeck } : null;
    if (old) p.genBak = { lv: old.lv | 0, sp: Array.isArray(old.sp) ? old.sp : [] }; else delete p.genBak;
    p.genLv = 1; p.spDeck = []; p.genV = 4;
  }
  p.stoneSpent = 0; delete p.genFail; delete p.genTry; delete p.genMiss;
  return p;
}
// v2.161.0 각성 칸: 덱과 별도로 비밀(레시피 보유) · 화학 슬라임을 넣는다 (v2.170.0 각성 Lv4 1칸 · Lv5 2칸). 무한의 탑에서만 각성 레벨로 지급 (엔진 spPick)
export const SP_SLOTS = 2;
export const genSlots = lv => (lv >= 5 ? 2 : lv >= 4 ? 1 : 0);
export const spOpen = p => genSlots(genLv(p)) > 0;
export const spOwned = (p, key) => RECIPES.some(r => r.key === key) || (JOKES.some(j => j.key === key) && Array.isArray(p.recipes) && p.recipes.includes(key));
export const spDeckOf = (p, owned = k => spOwned(p, k)) => (spOpen(p) && Array.isArray(p.spDeck) ? [...new Set(p.spDeck)].filter(owned).slice(0, genSlots(genLv(p))) : []);

// 오프라인 보상: 마지막 접속 이후 시간 x 최근 분당 골드 x OFFLINE_RATE (최대 OFFLINE_MAX_SEC)
export function offlineReward(p, now = Date.now()) {
  const sec = Math.min(OFFLINE_MAX_SEC, Math.max(0, (now - (p.lastSeen || now)) / 1000));
  if (sec < 60 || !p.goldRate) return { sec, gold: 0 };
  const raw = Math.floor((p.goldRate / 60) * sec * OFFLINE_RATE);
  const cap = offlineCap(p);
  return { sec, gold: Math.min(cap, raw), capped: raw > cap, cap };
}

// 숫자 줄여 표시: 1234 -> 1.2K
export function fmt(n) {
  n = Math.floor(n);
  if (!Number.isFinite(n)) return n > 0 ? '∞' : String(n);
  if (Math.abs(n) >= 1e36) return n.toExponential(1).replace(/\.0e/, 'e').replace('e+', 'e');   // v2.145.0 Dc(1e33) 넘어서는 지수 표기
  const u = [['Dc', 1e33], ['No', 1e30], ['Oc', 1e27], ['Sp', 1e24], ['Sx', 1e21], ['Qi', 1e18], ['Qa', 1e15], ['T', 1e12], ['B', 1e9], ['M', 1e6], ['K', 1e3]];   // v2.145.0 Qa(1e15) 이상 단위 추가
  for (const [s, v] of u) if (Math.abs(n) >= v) return (n / v).toFixed(n / v >= 100 ? 0 : 1).replace(/\.0$/, '') + s;
  return String(n);
}

// ---------- 적응형 난이도 (챕터 전용, 무한의 탑 제외) ----------
// 챕터마다 기준 강화 레벨(PLAN_LV)이 있다. 플레이어 전투력이 기준보다 높으면 그 비율만큼 고블린도 강해지고
// 보상 골드도 늘어난다. 기준보다 약할 때는 쉬워지지 않는다 (성장해서 깨는 구조 유지).
export const PLAN_LV = { 1: 1, 2: 2, 3: 5, 4: 8, 5: 12 };
export const ADAPT_ALPHA = 0.65;                  // 고블린 체력 배율 = (전투력 비율)^(ALPHA + CURVE x ln 비율) · tools/tune_adapt.mjs로 보정
const FOLLOW_ENV = typeof process !== 'undefined' && process.env ? process.env.FOLLOW : '';
export const ADAPT_FOLLOW = FOLLOW_ENV ? +FOLLOW_ENV : 0.95;                 // v2.122.0 챕터 1~5: 기준 이상 구간에서 고블린 배율 증가분(로그)의 95%만 반영
export const ADAPT_CURVE = 0.04;                  // 기준보다 훨씬 강할수록 조금 더 강하게 따라감
export function planMods(lv) {
  const p = newProfile();
  for (const k of Object.keys(p.upgrades)) if (!UPGRADES[k].extra) p.upgrades[k] = UPGRADES[k].max !== undefined ? Math.min(UPGRADES[k].max, lv) : lv;
  for (const k of Object.keys(p.research)) p.research[k] = Math.floor(lv / 3);
  return modsOf(p);
}
// 전투력: 공격 x 덱 속성 연구 평균 x sqrt(체력) x sqrt(지급 속도) x sqrt(거점 체력)
// 속성 연구는 덱 일부 슬라임에만 적용되고 거점 방어 위주의 승패에서 효과가 작아 가중치를 낮춘다 (v2.9.0)
const RES_ENV = typeof process !== 'undefined' && process.env ? process.env.RESX : '';
export const ADAPT_RES_EXP = RES_ENV ? +RES_ENV : 0.5;
// 쌍둥이 소환의 전투력 가중치 (소환량 (1+확률)^TWIN_POW) — 시뮬레이션으로 보정
const TWINP_ENV = typeof process !== 'undefined' && process.env ? process.env.TWINPOW : '';
export const TWIN_POW = TWINP_ENV ? +TWINP_ENV : 1.4;   // 시뮬레이션: 쌍둥이 50% 챕터2~5 평균 51% (쌍둥이 없음 50%)
export function powerOf(mods, deck) {
  const syms = deck && deck.length ? deck : newProfile().deck;
  const attrs = syms.map(sym => ELEMENTS.find(e => e.sym === sym)?.attr).filter(Boolean);
  const res = attrs.length ? attrs.reduce((a, at) => a + ((mods.attrAtk && mods.attrAtk[at]) || 1), 0) / attrs.length : 1;
  return (mods.atk || 1) * Math.pow(res, ADAPT_RES_EXP) * Math.sqrt(mods.hp || 1) * Math.sqrt(CFG.DROP_EVERY / (mods.dropEvery || CFG.DROP_EVERY)) * Math.pow(1 + (mods.twin || 0), TWIN_POW)
    * Math.sqrt((mods.baseHp || CFG.BASE_HP) / CFG.BASE_HP);
}
// 방어 투자 = 슬라임 체력 배율 x sqrt(거점 체력). 기준보다 높으면 고블린 공격력을 추가로 올린다 (탱커형 성장 견제)
const DEFX_ENV = typeof process !== 'undefined' && process.env ? process.env.DEFX : '';
export const ADAPT_DEF_EXP = DEFX_ENV ? +DEFX_ENV : 0;   // v2.9.2: 거점 범핑 제거 후 방어 투자 견제 해제
export let ADAPT_BASE_EXP = 0.1;                   // 챕터 거점 배율 = (전투력 비율)^-BASE_EXP x (거점 비율)^-BASE_HP_EXP · 강한 플레이어가 누수 0으로 손쉽게 이기지 않게
export const ADAPT_BASE_HP_EXP = 0.5;
export const defenseOf = mods => (mods.hp || 1) * Math.sqrt((mods.baseHp || CFG.BASE_HP) / CFG.BASE_HP);
// 거점 배율 (강한 플레이어가 누수 0으로 쉽게 이기지 않게) — 보정표 측정과 실제 게임이 같은 값을 쓰도록 분리
export function adaptBase(mods, chapter, ratio, baseExp = ADAPT_BASE_EXP) {
  const plan = planMods(PLAN_LV[chapter] || 1);
  const baseR = (mods.baseHp || CFG.BASE_HP) / (plan.baseHp || CFG.BASE_HP), baseFix = baseR > 1 ? Math.pow(baseR, -ADAPT_BASE_HP_EXP) : 1;
  return (ratio > 1 ? Math.pow(ratio, -baseExp) : 1) * baseFix;
}
// v2.28.3: 스펙별 보정표 — 챕터마다 '전투력 비율(ln) → 고블린 배율(ln)'. 어떤 스펙이든 승률 약 45~50% (tools/tune_table.mjs로 측정)
// 표 범위보다 약하면 맨 앞 값, 강하면 마지막 기울기로 이어서 늘림. 표가 없는 챕터는 이전 방식(강할 때만 ratio^alpha)
export const ADAPT_TABLE = {
  1: [[-0.321, -0.123], [0, 0.085], [0.635, 0.712], [1.087, 1.182], [1.709, 1.6], [2.166, 1.913], [2.547, 2.227]],
  2: [[-0.62, -0.489], [0, -0.071], [0.625, 0.66], [0.981, 0.869], [1.524, 1.182], [1.96, 1.548], [2.358, 1.856]],
  3: [[-0.452, -0.437], [0, -0.019], [0.332, 0.19], [0.622, 0.451], [1.08, 0.693], [1.46, 0.973], [1.817, 1.287]],
  4: [[-0.268, -0.332], [0, -0.071], [0.275, 0.085], [0.522, 0.242], [0.919, 0.555], [1.257, 0.833], [1.58, 1.13]],
  5: [[-0.247, -0.176], [0, -0.176], [0.189, 0.033], [0.397, 0.242], [0.735, 0.555], [1.058, 0.817], [1.319, 1.025]],
};
function tableAt(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0 || 1); }
  const [x0, y0] = pts[pts.length - 2], [x1, y1] = pts[pts.length - 1];
  return y1 + Math.max(0, (y1 - y0) / (x1 - x0 || 1)) * (x - x1);
}
// v2.123.0 챕터 난이도의 탑 연동: 무한의 탑 최고 층이 '그 층에 도달하는 강화 레벨'(자동 플레이 측정표)로 환산되고,
//   현재 전투력이 그 환산 전투력보다 높으면 초과분의 TOWER_LINK_W 만큼만 난이도에 반영한다 (탑을 안 올린 계정은 챕터가 쉬워짐 · 탑 개방 전(최고 0층)과 환생 직후처럼 전투력이 낮을 때는 변화 없음)
const TLW_ENV = typeof process !== 'undefined' && process.env ? process.env.TOWERW : '';
export const TOWER_LINK_W = TLW_ENV !== '' && TLW_ENV !== undefined ? +TLW_ENV : 0.5;
export const TOWER_LINK_MIN = 5;   // 탑 최고 층이 이 값 미만이면 연동 안 함
export const TOWER_LV_TABLE = [[5, 1], [13, 3], [15, 5], [17, 8], [20, 12], [24, 20], [28, 30], [34, 45], [38, 60], [43, 80]];   // [자동 플레이 도달 층, 강화 레벨] (tools/sim.mjs --tower=1)
export function towerEquivLv(floor) {
  const t = TOWER_LV_TABLE; if (floor <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (floor <= t[i][0]) { const [f0, l0] = t[i - 1], [f1, l1] = t[i]; return l0 + (l1 - l0) * (floor - f0) / (f1 - f0); }
  return t[t.length - 1][1] + (floor - t[t.length - 1][0]) * 4;
}
export function adaptiveDiff(mods, chapter, deck, alpha = ADAPT_ALPHA, defExp = ADAPT_DEF_EXP, baseExp = ADAPT_BASE_EXP) {
  const lv = PLAN_LV[chapter];
  if (!lv) {
    // v2.123.1 챕터 6~10: 전투력 비율 표는 없지만, 탑 기록이 현재 전투력보다 낮으면 같은 환산 상한으로 체력 · 공격을 낮춘다 (탑 개방 전 · 기록 이상이면 변화 없음)
    let f = 1;
    if (chapter > 5 && chapter <= 10 && (mods.towerBest | 0) >= TOWER_LINK_MIN && TOWER_LINK_W > 0) {
      const p5 = planMods(PLAN_LV[5]), pw = powerOf(p5, null), ratio5 = powerOf(mods, deck) / pw, cap5 = powerOf(planMods(towerEquivLv(mods.towerBest)), null) / pw;
      if (ratio5 > 1 && cap5 < ratio5) f = Math.pow(Math.max(1, cap5) / ratio5, TOWER_LINK_W);
    }
    return { diffHp: f, diffAtk: Math.sqrt(f), diffGold: 1, diffBase: 1, ratio: 1, defRatio: 1 };
  }
  const plan = planMods(lv); let ratio = powerOf(mods, deck) / powerOf(plan, null);
  if ((mods.towerBest | 0) >= TOWER_LINK_MIN && ratio > 1 && TOWER_LINK_W > 0) {
    const cap = Math.max(1, powerOf(planMods(towerEquivLv(mods.towerBest)), null) / powerOf(plan, null));
    if (cap < ratio) ratio = ratio * Math.pow(cap / ratio, TOWER_LINK_W);
  }
  const defRatio = defenseOf(mods) / defenseOf(plan), defAtk = defRatio > 1 ? Math.pow(defRatio, defExp) : 1;
  const diffBase = adaptBase(mods, chapter, ratio, baseExp), pts = ADAPT_TABLE[chapter];
  if (pts && pts.length >= 2) {
    const x = Math.log(ratio), y = tableAt(pts, x), y0 = tableAt(pts, 0), m = Math.exp(y), m0 = Math.exp(y0);
    const mf = Math.exp(x > 0 ? y0 + ADAPT_FOLLOW * (y - y0) : y);   // v2.122.0 기준보다 강한 만큼만 ADAPT_FOLLOW 비율로 고블린이 따라온다 → 강해진 게 체감됨
    return { diffHp: mf, diffAtk: Math.sqrt(mf) * defAtk, diffGold: Math.sqrt(m / m0), diffBase, ratio, defRatio };   // 골드는 기존 곡선 기준 스펙 대비 (보상은 그대로)
  }
  if (!(ratio > 1)) return { diffHp: 1, diffAtk: defAtk, diffGold: 1, diffBase, ratio, defRatio };
  const hp = Math.pow(ratio, alpha + ADAPT_CURVE * Math.log(ratio));
  return { diffHp: hp, diffAtk: Math.sqrt(hp) * defAtk, diffGold: Math.sqrt(hp), diffBase, ratio, defRatio };
}
