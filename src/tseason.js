// v2.173.0 무한의 탑 시즌 (순수 함수: 게임 · 운영자 페이지 공용)
// - 일정 (v2.190.0): 첫 시즌인 시즌 3 = 2026-12-30(수) 05:00 ~ 2027-01-18(월) 05:00 KST, 시즌 4부터 4주씩 (레이드 시즌이 바뀌는 날과 같음 · 번호는 레이드보다 1 큼)
// - 규칙: 시즌마다 정해진 원소 5종은 메가 공격 · 체력 ×TS_ON_MEGA (v2.184.0), 다른 원소 메가는 ×TS_OFF_MEGA (v2.183.0, 그 전에는 메가 불가)
// - v2.179.0 시즌 추천 조합 4종(시즌 4부터 화학 2 + 속성 2)은 어떤 덱으로 만들어도 ×TS_STAR_BUFF
// - 최고 기록(towerBest)은 그대로 두고 시즌 기록(p.ts.best)만 시즌마다 새로 시작
import { ELEMENTS, RECIPES, FUSIONS } from './data.js';
import { fusionWays } from './fusion.js';
import { seasonNo, seasonId, seasonStart, sidOfNo, DAY, WEEK, SEASON1_WEEKS, WEEKS_PER_SEASON } from './season.js';

export const TS_FIRST = 3, TS_STAR_BUFF = 2.5, TS_PREVIEW_MS = 7 * DAY, TS_OFF_MEGA = 0.8, TS_ON_MEGA = 1.2;
const TS_SHOW_AT = { 3: Date.UTC(2026, 11, 25, 20) };   // 첫 시즌은 2026-12-26 05:00 KST부터 미리 공개 (v2.183.0 사전 공지)
// 뽑기 대상을 고정 목록으로 둔다: 새 원소를 추가해도 이미 공개한 시즌의 5종이 바뀌지 않는다 (추가할 때는 목록 대신 시즌별 예외로)
export const TS_POOL = ['FIRE', 'ELEC', 'O', 'H', 'C', 'N', 'Fe', 'He', 'Na', 'Cl', 'S', 'U', 'Li', 'F', 'Ca', 'I', 'Ti', 'Ra', 'Si', 'Mg', 'Cu', 'Hg', 'P', 'Ag', 'Br', 'Co'];
const TS_FIXED = { 3: ['Fe', 'ELEC', 'N', 'O', 'U'] };   // 첫 시즌은 밸런스를 확인한 5종
const TS_FIXED_MATS = { 3: ['H', 'S', 'P'] };
const ATTR = Object.fromEntries(ELEMENTS.map(e => [e.sym, e.attr]));

const TS_OPEN = Date.UTC(2026, 11, 29, 20);          // v2.190.0 시즌 3 시작 = 2026-12-30(수) 05:00 KST (원래 2027-01-18이던 것을 앞당김)
const raidStart = r => seasonStart(sidOfNo(r <= 1 ? 1 : SEASON1_WEEKS + (r - 2) * WEEKS_PER_SEASON + 1));   // 레이드 시즌 r이 시작하는 월요일 05:00
export const tsStart = no => (no === TS_FIRST ? TS_OPEN : raidStart(no > TS_FIRST ? no - 1 : no));   // 탑 시즌 4 = 레이드 시즌 3이 시작하는 2027-01-18
export const tsEnd = no => tsStart(no + 1);
export const tsNo = (now = Date.now()) => (now < TS_OPEN ? Math.min(TS_FIRST - 1, seasonNo(seasonId(now))) : Math.max(TS_FIRST, seasonNo(seasonId(now)) + 1));
export const tsWeek = (now = Date.now()) => Math.max(1, Math.floor((now - tsStart(tsNo(now))) / WEEK) + 1);
export const tsWeeks = no => Math.round((tsEnd(no) - tsStart(no)) / WEEK);   // 시즌 길이 (주, 반올림)
// 첫 시즌 준비 시간: 시작 2시간 전(03:00)부터 시작(05:00)까지 탑에 들어갈 수 없음. 이미 하던 판은 끝까지 할 수 있다
export const TS_LOCK_MS = 2 * 3600000;
export const tsLocked = (now = Date.now()) => !OFF && now >= TS_OPEN - TS_LOCK_MS && now < TS_OPEN;
export const tsDaysLeft = (no, now = Date.now()) => Math.max(0, Math.ceil((tsEnd(no) - now) / DAY));

// 켜기/끄기: 운영자 페이지 config/tseason = { on, at }. 값이 없으면 시즌 3부터 자동으로 켜짐 · on:false 면 예전 탑으로
let OFF = false, EV_OFF = false;   // v2.188.0 EV_OFF: 이변 카드만 끄기 (config/tseason.ev === false)
export const validTsConf = c => !!c && typeof c === 'object' && typeof c.on === 'boolean';
export const setTsConfig = c => { OFF = validTsConf(c) && !c.on; EV_OFF = validTsConf(c) && c.ev === false; return !OFF; };
// 지금 적용할 시즌 번호 (0 = 시즌 규칙 없음). preview: 운영자 미리 해보기 (시작 전 · 꺼짐 상태에서도 다음 시즌 규칙으로)
export function tsLive(now = Date.now(), preview = false) {
  const no = tsNo(now), on = !OFF && no >= TS_FIRST;
  return preview ? Math.max(TS_FIRST, no, Math.min(no + 2, Math.floor(+preview) || 0)) : on ? no : 0;   // v2.187.0 preview에 시즌 번호를 주면 그 시즌으로 (두 시즌 뒤까지)
}
// 시작 7일 전부터 다음 시즌 5종 공개 · 첫 시즌은 TS_SHOW_AT부터 (0 = 공개할 시즌 없음)
export function tsUpcoming(now = Date.now()) {
  const no = tsNo(now) + 1;
  return !OFF && no >= TS_FIRST && now >= (TS_SHOW_AT[no] ?? tsStart(no) - TS_PREVIEW_MS) ? no : 0;
}

const hash = (no, sym) => { let h = Math.imul(no ^ 0x5bd1e995, 2654435761) >>> 0; for (const c of sym) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return h >>> 0; };
// 시즌 메가 원소 5종: 서로 다른 속성, 지난 시즌과 겹치지 않음. 시즌 번호만으로 정해져 모든 기기가 같다
const fiveMem = new Map();
export function tsFive(no) {
  if (TS_FIXED[no]) return TS_FIXED[no].slice();
  if (!(no > TS_FIRST)) return [];
  if (!fiveMem.has(no)) {
    const prev = tsFive(no - 1), out = [];
    for (const k of TS_POOL.filter(x => !prev.includes(x)).sort((a, b) => hash(no, a) - hash(no, b) || (a < b ? -1 : 1))) if (out.length < 5 && !out.some(x => ATTR[x] === ATTR[k])) out.push(k);
    fiveMem.set(no, out);
  }
  return fiveMem.get(no).slice();
}
// 이 덱으로 만들 수 있는 화학 조합 (강한 순)
export const chemOf = deck => RECIPES.filter(r => Object.keys(r.need).every(k => deck.includes(k))).sort((a, b) => b.atk - a.atk);
// 시즌 추천 덱: 5종 + 화학 조합이 가장 많이 나오는 재료 3종 (레시피가 없어도 누구나 같은 덱)
const deckMem = new Map();
export function tsDeck(no) {
  if (!deckMem.has(no)) {
    const five = tsFive(no); if (TS_FIXED_MATS[no]) { deckMem.set(no, [...five, ...TS_FIXED_MATS[no]]); return deckMem.get(no).slice(); }
    const rest = TS_POOL.filter(k => !five.includes(k)); let best = null;
    const can = RECIPES.map(r => ({ need: Object.keys(r.need).filter(k => !five.includes(k)), atk: r.atk })).filter(r => r.need.length <= 3 && r.need.every(k => rest.includes(k)));
    for (let a = 0; a < rest.length; a++) for (let b = a + 1; b < rest.length; b++) for (let c = b + 1; c < rest.length; c++) {
      const m = [rest[a], rest[b], rest[c]], L = can.filter(r => r.need.every(k => m.includes(k)));
      const score = L.length * 1000 + L.reduce((x, r) => x + r.atk, 0) / Math.max(1, L.length);
      if (!best || score > best.score) best = { score, m };
    }
    deckMem.set(no, five.length ? [...five, ...best.m] : []);
  }
  return deckMem.get(no).slice();
}
// 시즌 추천 조합 4종 (레시피 없이 추천 덱으로 누구나 만들 수 있는 것만, 강한 순)
//  시즌 3: 화학 4종 (재료 4개 이하 먼저) · v2.194.0 시즌 4부터: 화학 2종 + 속성 2종, 최근 두 시즌의 추천 조합은 제외
//  속성 2종은 서로 다른 재료로 만들 수 있게 고른다 (한 원소를 두 조합이 나눠 쓰지 않도록)
export const TS_MIX_FROM = 4;
export const starRec = k => RECIPES.find(r => r.key === k) || FUSIONS.find(f => f.key === k) || null;
function mixStars(no) {
  const deck = tsDeck(no), used = [...tsStars(no - 1), ...tsStars(no - 2)], fresh = L => [...L.filter(r => !used.includes(r.key)), ...L.filter(r => used.includes(r.key))];
  const L = chemOf(deck), few = r => Object.values(r.need).reduce((a, n) => a + n, 0) <= 4, chem = [...fresh(L.filter(few)), ...fresh(L.filter(r => !few(r)))].slice(0, 2);
  const ways = fusionWays(deck), fus = fresh(FUSIONS.filter(f => ways[f.key]).sort((a, b) => b.atk - a.atk)), one = fus[0];
  const two = fus.slice(1).find(f => ways[one.key].some(a => ways[f.key].some(b => !b.some(k => a.includes(k))))) || fus[1];
  return [...chem, one, two].filter(Boolean).map(r => r.key);
}
const starMem = new Map();
export function tsStars(no) {
  if (!(no >= TS_FIRST)) return [];
  if (!starMem.has(no) && no >= TS_MIX_FROM) starMem.set(no, mixStars(no));
  if (!starMem.has(no)) { const L = chemOf(tsDeck(no)), few = r => Object.values(r.need).reduce((a, n) => a + n, 0) <= 4; starMem.set(no, [...L.filter(few), ...L.filter(r => !few(r))].slice(0, 4).map(r => r.key)); }
  return starMem.get(no).slice();
}
// v2.188.0 이변 카드(tcards.js)는 첫 시즌부터 계속 유지 · 운영자 페이지에서 카드만 끌 수 있음
export const tsHasCards = no => no >= TS_FIRST && !EV_OFF;
// v2.188.0 🧪 시작 전 맛보기를 여는 시즌: 새 규칙이 처음 들어오는 시즌만 (예고가 공개된 동안 · 0 = 없음)
export const TS_TRY_SEASONS = [3];
export const tsTryNo = (now = Date.now()) => { const n = tsUpcoming(now); return TS_TRY_SEASONS.includes(n) && !tsLocked(now) ? n : 0; };
export const tsTryFloor = best => Math.max(1, Math.floor((best | 0) / 20) * 10 + 1);   // 최고 층의 절반 (10층 단위 + 1): 더 높으면 빈 전장으로 시작하자마자 진다
// 판에 넘기는 규칙: createGame(…, { tse: tsRules(no) })
export const tsRules = no => (no >= TS_FIRST ? { no, five: tsFive(no), star: tsStars(no), sb: TS_STAR_BUFF, om: TS_OFF_MEGA, sm: TS_ON_MEGA, ...(tsHasCards(no) ? { ev: 1 } : {}) } : null);

// ---------- 시즌 보상 (v2.174.0) ----------
// 층 보상: 단계마다 시즌에 1번, 판이 끝나는 즉시 · 순위 보상: 시즌이 끝난 뒤 tools/tseason.mjs 가 우편으로 지급
export const TS_FLOORS = [{ f: 30, dia: 5, box: 0 }, { f: 60, dia: 5, box: 1 }, { f: 110, dia: 0, box: 1 }];
// v2.174.1 육성 조각: 시즌 중 탑에서 층을 넘길 때마다 p 확률로 1개, 시즌에 모두 합쳐 max개까지
export const TS_GROW = { p: 0.02, max: 10 };
export function tsGrowRoll(p, no, rnd = Math.random()) {
  const t = tsOpen(p, no); if (t.gp >= TS_GROW.max || !(rnd < TS_GROW.p)) return false;
  t.gp++; return true;
}
export const TS_RANKS = [{ to: 1, dia: 30, box: 3 }, { to: 2, dia: 20, box: 2 }, { to: 3, dia: 10, box: 1 }, { to: 10, dia: 5, box: 0 }];
export const tsRankReward = rank => (rank >= 1 && TS_RANKS.find(r => rank <= r.to)) || null;
// 아직 안 받은 층 보상을 모두 받음 표시하고 합계를 돌려준다 (없으면 null)
export function tsClaim(p, no) {
  const t = p.ts; if (!t || t.no !== no) return null;
  const L = TS_FLOORS.filter(x => x.f > (t.got | 0) && x.f <= t.best); if (!L.length) return null;
  t.got = L[L.length - 1].f;
  return { floors: L.map(x => x.f), dia: L.reduce((a, x) => a + x.dia, 0), box: L.reduce((a, x) => a + x.box, 0) };
}
// 시즌 순위 정산 (순수 함수): entries = { uid: { nick, floor, score, at } }, 시즌이 끝난 뒤 늦게 도착한 기록은 10분까지만 인정
export const TS_LATE_MS = 10 * 60000;
export function tsSettle(entries, no, exclude = new Set()) {
  const list = Object.entries(entries || {}).filter(([uid, v]) => !exclude.has(uid) && v && +v.floor >= 1 && !(+v.at > tsEnd(no) + TS_LATE_MS)).map(([uid, v]) => ({ uid, nick: String(v.nick || '플레이어').slice(0, 12), floor: Math.floor(+v.floor), score: +v.score || 0 })).sort((a, b) => b.score - a.score || (a.uid < b.uid ? -1 : 1));
  const top = list.slice(0, TS_RANKS[TS_RANKS.length - 1].to).map((v, i) => ({ rank: i + 1, uid: v.uid, nick: v.nick, floor: v.floor, dia: tsRankReward(i + 1).dia, box: tsRankReward(i + 1).box }));
  return { players: list.length, top };
}

// ---------- 저장: p.ts = { no, best, sent(서버에 올린 층), got(받은 층 보상 중 가장 높은 층), gp(이번 시즌에 탑에서 나온 육성 조각 수), deck(시즌 덱 또는 null), seen(시작 안내를 봤는지) } ----------
const okDeck = (d, no) => Array.isArray(d) && d.length >= 8 && d.length <= 10 && new Set(d).size === d.length && d.every(k => TS_POOL.includes(k)) && no > 0;
export function sanitizeTs(p) {
  const t = p.ts; if (!t || typeof t !== 'object' || !(Math.floor(+t.no) >= TS_FIRST)) { delete p.ts; return; }
  const no = Math.floor(+t.no); p.ts = { no, best: Math.max(0, Math.min(999, Math.floor(+t.best) || 0)), sent: Math.max(0, Math.min(999, Math.floor(+t.sent) || 0)), got: TS_FLOORS.some(x => x.f === +t.got) ? +t.got : 0, gp: Math.max(0, Math.min(TS_GROW.max, Math.floor(+t.gp) || 0)), deck: okDeck(t.deck, no) ? t.deck.slice() : null, seen: t.seen === true };
}
export const tsGet = (p, no) => (p.ts?.no === no ? p.ts : { no, best: 0, sent: 0, got: 0, gp: 0, deck: null, seen: false });
export function tsOpen(p, no) { if (p.ts?.no !== no) p.ts = { no, best: 0, sent: 0, got: 0, gp: 0, deck: null, seen: false }; return p.ts; }   // 새 시즌이면 시즌 기록을 새로 시작
export function tsRecord(p, no, floor) { const t = tsOpen(p, no), prev = t.best; t.best = Math.max(prev, Math.min(999, Math.floor(floor) || 0)); return { prev, best: t.best, isNew: t.best > prev }; }
