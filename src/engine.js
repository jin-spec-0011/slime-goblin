// 헤드리스 게임 엔진 (DOM 의존 없음, Node에서 시뮬레이션 가능)
import { evDeal, evAtk, evTaken, evHit, evHas, evCls, EV } from './tcards.js';   // v2.187.0 탑 이변 카드
import { CFG, STATUS, ELEMENTS, RECIPES, FUSIONS, JOKES, ATTRS, GOBLINS, CHAPTERS, TOWER, GIANT_MAX, buildPath, CHAPTER_DEBUFF, ULT_CFG, ULT_TYPES, ULT_ASSIGN, WIDE_CFG, wideOf, INTRO_STAGES, INTRO_ROUNDS, towerGemAt } from './data.js';
import { boostStatus, boostFx, boostHeal } from './slimetrait.js';   // v2.73.0 🎰 슬라임 고유 특성 강화

// 경로는 챕터마다 바뀐다. 다른 모듈이 같은 배열을 참조하므로 내용만 교체한다
export const PATH = buildPath('rows');
function setPath(kind) { const p = buildPath(kind); PATH.length = 0; PATH.push(...p); }
export const onPath = (x, y) => PATH.length >= CFG.W * CFG.H || PATH.some(p => p[0] === x && p[1] === y);   // v2.83.0 입문 판: 길이 아닌 칸에는 놓을 수 없음
const EL = Object.fromEntries(ELEMENTS.map(e => [e.sym, e]));
const RC = Object.fromEntries(RECIPES.map(r => [r.key, r]));
export const lvMult = lv => 1 + CFG.LV_STEP * (lv - 1);

// 저장 가능한 난수 (mulberry32): 상태를 s.rs에 두어 일시정지 저장·복원 후에도 같은 순서로 이어진다
export function makeRng(s) {
  return function () {
    let a = s.rs | 0; a = (a + 0x6D2B79F5) | 0; s.rs = a;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// v2.37.0 챕터 디버프를 보정값에 반영 (탑 · 레이드 제외). 게임 중 강화(setMods)에도 다시 적용
export const chapterDebuffOf = (chapter, opts = {}) => (opts.tower || opts.raid || opts.noDebuff ? null : CHAPTER_DEBUFF[chapter] || null);
function applyDebuff(mods, d) {
  if (!d) return mods;
  return { ...mods, dropEvery: mods.dropEvery * (d.drop || 1), hp: (mods.hp || 1) * (d.slimeHp || 1), baseHp: Math.max(1, Math.round(mods.baseHp * (d.baseHp || 1))), atk: (mods.atk || 1) * (d.atk || 1) };
}
export function createGame(seed = Date.now(), opts = {}) {
  const tower = opts.tower ? Math.max(1, opts.tower) : 0;   // 무한의 탑 시작 층 (0 = 일반 챕터)
  const intro = !tower && INTRO_STAGES[(opts.intro | 0) - 1] ? opts.intro | 0 : 0;   // v2.83.0 입문 코스 단계 (0 = 아님)
  const chapter = intro ? 1 : tower ? CHAPTERS.length + 1 : Math.min(CHAPTERS.length, Math.max(1, opts.chapter || 1));
  const ch = intro ? INTRO_STAGES[intro - 1] : tower ? TOWER : CHAPTERS[chapter - 1];
  setPath(ch.path);
  const chd = chapterDebuffOf(chapter, opts);
  const mods = applyDebuff({ ...DEFAULT_MODS, ...(opts.mods || {}) }, chd);
  const s = {
    seed, rs: seed | 0, tick: 0, round: tower || 1, phase: 'prep', prepLeft: CFG.FIRST_PREP,
    envBoost: tower ? { ...(ch.boost || {}) } : chapterBoost(ch, opts.now ?? Date.now()), event: null, shop: { cat: 0, repair: 0, slime: 0 }, baseHp: mods.baseHp, catalysts: CFG.CATALYST_START, mods, deck: opts.deck || null, spDeck: Array.isArray(opts.spDeck) ? opts.spDeck.slice() : [], tower: !!tower,
    gemBest: opts.towerGem ? Math.max(0, opts.towerGem.best | 0) : -1, gemLeft: opts.towerGem ? Math.max(0, opts.towerGem.left | 0) : 0, gemRep: 0,
    gold: 0, crystals: 0, dropAcc: 0, autoRounds: new Set(),
    cells: Array.from({ length: CFG.D }, () => Array.from({ length: CFG.H }, () => Array(CFG.W).fill(null))),
    queue: [], goblins: [], spawnList: [], megas: [], made: {}, nextId: 1, kills: 0, lost: 0,
    log: [], fx: [], counts: {}, autoField: opts.autoField ?? CFG.AUTO_FIELD, chapter, ch,
    floor: 0, floorsOpen: opts.floors && !intro ? floorsOpenFor(tower, chapter) : 1,   // 다층 전장은 기능 플래그(opts.floors)일 때만 (v2.26.10: 운영 기본 꺼짐)
    floorCd: 0, floorStore: emptyStore(), chd,
    knownJokes: Array.isArray(opts.knownJokes) ? [...opts.knownJokes] : null,   // v2.38.0 보유 비밀 레시피
    ult: { cnt: 0, used: {}, t: {} },   // v2.82.0 필살기: 발동 횟수 · 사용한 슬라임 · 지속 효과 남은 초
    intro, ip: { merge: 0, combo: 0, mega: 0 },
    ...(tower && opts.tse && Array.isArray(opts.tse.five) ? { tse: { no: opts.tse.no | 0, five: opts.tse.five.slice(), star: [...(opts.tse.star || [])], sb: +opts.tse.sb || 1, om: +opts.tse.om || 0.8, sm: +opts.tse.sm || 1, ...(opts.tse.ev ? { ev: 1 } : {}) } } : {}),   // v2.173.0 탑 시즌 규칙 (tseason.js)
  };
  if (intro) { s.deck = ch.deck.slice(); s.catalysts = ch.catalysts; s.mods = { ...s.mods, catPerRound: 0 }; s.autoField = true; }   // v2.83.0 입문: 고정 덱 · 촉매는 3단계만
  s.rng = makeRng(s);
  // v2.31.0 보스 레이드: 챕터 5 전장에서 보스 1마리(체력 ×3)를 제한 시간 안에 처치. 고블린 왕은 5라운드, 오우거·폭식은 10라운드 세기
  if (opts.raid && (opts.now ?? Date.now()) < CFG.COMBO_BUFF_RAID_AT) s.comboBuff = 1;
  if (opts.raid && (opts.now ?? Date.now()) < CFG.COMBO_BUFF_RAID_AT) s.wideOff = true;   // v2.182.0 비밀 슬라임 범위 증가 · 조합 받는 피해 감소도 같은 때부터
  if (opts.raid && BOSS_INFO[opts.raid]) { s.raid = opts.raid; s.round = opts.raid === 'king' ? MID_BOSS_ROUND : CFG.ROUNDS; s.raidLeft = CFG.RAID_TIME;
    s.raidHp = opts.raidScale?.hp || 1; s.raidSpd = opts.raidScale?.spd || 1; s.raidDps = opts.raidScale?.dps || 0;
    if (opts.raid === 'shield') { s.tank = { dmg: 0 }; setPath('rows'); } }   // v2.89.0 탱커 레이드: 3×3 전장 · 죽지 않는 보스 · 점수 = 준 피해   // v2.31.1: 왕 · 오우거는 플레이어 전투력에 따라 체력 · 공격 속도 증가
  for (let i = 0; i < mods.startSlimes; i++) addQueue(s);
  rollRound(s); evDeal(s);   // v2.187.0 시작 층을 사서 건너뛴 쉼터만큼 이변 카드를 먼저 고른다
  // v2.26.13: 시작 안내 메시지(준비 단계…) 제거
  return s;
}

// ---------- 다층 전장 (v2.26.0) ----------
// 보이는(전투) 층 = s.cells[0] · s.megas. 쉬는 층은 s.floorStore[f] = { grid, megas } 에 보관 (보이는 층 자리는 null)
// 고블린은 층과 상관없이 경로 위치 그대로 → 전환하면 새 층 슬라임과 바로 싸움
// 열리는 층: 챕터 1 = 1F, 챕터 2 = 2F까지, 챕터 3 이상·무한의 탑 = 3F까지
export const floorsOpenFor = (tower, chapter) => tower ? CFG.FLOORS : Math.min(CFG.FLOORS, Math.max(1, chapter));
const emptyGrid = () => Array.from({ length: CFG.H }, () => Array(CFG.W).fill(null));
function emptyStore() { return Array.from({ length: CFG.FLOORS }, (_, f) => f === 0 ? null : { grid: emptyGrid(), megas: [] }); }
// 층 f의 판 (보이는 층이면 s.cells[0])
export function floorGrid(s, f) { return f === s.floor ? s.cells[0] : s.floorStore?.[f]?.grid || null; }
export function floorMegas(s, f) { return f === s.floor ? s.megas : s.floorStore?.[f]?.megas || []; }
export const floorCount = (s, f) => { const g = floorGrid(s, f); return g ? g.flat().filter(Boolean).length : 0; };
// 전체 층 슬라임 (강화 반영 등)
export function allSlimes(s) {
  const out = s.cells.flat(2).filter(Boolean);
  for (const st of s.floorStore || []) if (st) out.push(...st.grid.flat().filter(Boolean));
  return out;
}
// 다층 전장 끄기 (기능 플래그 꺼짐 상태에서 다층 저장 판을 불러올 때): 1F로 되돌리고 2F·3F는 닫음
export function disableFloors(s) {
  if (s.floor && s.floorStore?.[0]) {
    const to = s.floorStore[0];
    s.floorStore[s.floor] = { grid: s.cells[0], megas: s.megas };
    s.cells[0] = to.grid; s.megas = to.megas; s.floorStore[0] = null; s.floor = 0;
  }
  s.floorsOpen = 1; s.floorCd = 0; computeCounts(s);
}
// 층 전환: 쿨타임 FLOOR_CD초
export function switchFloor(s, f) {
  if (s.phase === 'over' || s.phase === 'won') return err('게임이 끝났습니다.');
  if (!Number.isInteger(f) || f < 0 || f >= CFG.FLOORS) return err('없는 층입니다.');
  if (f >= (s.floorsOpen || 1)) return err(`${f + 1}F는 챕터 ${f + 1}부터 열립니다.`);
  if (f === s.floor) return err(`이미 ${f + 1}F입니다.`);
  if ((s.floorCd || 0) > 0) return err(`층 전환 대기 ${s.floorCd}초`);
  const to = s.floorStore[f];
  s.floorStore[s.floor] = { grid: s.cells[0], megas: s.megas };
  s.cells[0] = to.grid; s.megas = to.megas; s.floorStore[f] = null;
  s.floor = f; s.floorCd = CFG.FLOOR_CD;
  computeCounts(s); s.fx.push({ k: 'floor', f });
  return ok(`🔁 ${f + 1}F로 전환!`);
}
// 보이는 층의 슬라임을 다른 층으로 이동: 같은 좌표가 비어 있으면 그 자리, 아니면 경로 앞쪽 빈칸
export function moveToFloor(s, x, y, f) {
  if (s.phase === 'over' || s.phase === 'won') return err('게임이 끝났습니다.');
  if (!Number.isInteger(f) || f < 0 || f >= CFG.FLOORS || f === s.floor) return err('옮길 층이 아닙니다.');
  if (f >= (s.floorsOpen || 1)) return err(`${f + 1}F는 챕터 ${f + 1}부터 열립니다.`);
  const sl = s.cells[0]?.[y]?.[x]; if (!sl) return err('옮길 슬라임이 없습니다.');
  const g = s.floorStore[f].grid, mz = s.floorStore[f].megas;
  const free = ([cx, cy]) => !g[cy][cx] && !mz.some(m => cx >= m.zx && cx < m.zx + 3 && cy >= m.zy && cy < m.zy + 3);
  let at = free([x, y]) ? [x, y] : null;
  if (!at) for (const p of PATH) if (free(p)) { at = p; break; }
  if (!at) for (let cy = 0; cy < CFG.H && !at; cy++) for (let cx = 0; cx < CFG.W; cx++) if (free([cx, cy])) { at = [cx, cy]; break; }
  if (!at) return err(`${f + 1}F가 가득 찼습니다.`);
  g[at[1]][at[0]] = sl; s.cells[0][y][x] = null; computeCounts(s);
  return ok(`➡ ${f + 1}F로 이동`);
}
// 보이는 층이 가득 차면 열린 다른 층(1F→2F→3F 순) 빈칸에 지급
function dropToOtherFloor(s, sym) {
  for (let f = 0; f < (s.floorsOpen || 1); f++) {
    if (f === s.floor) continue;
    const st = s.floorStore[f], empty = [];
    for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++)
      if (!st.grid[y][x] && !st.megas.some(m => x >= m.zx && x < m.zx + 3 && y >= m.zy && y < m.zy + 3)) empty.push([x, y]);
    if (!empty.length) continue;
    const [x, y] = empty[Math.floor(s.rng() * empty.length)];
    st.grid[y][x] = makeElement(s, sym); s.fx.push({ k: 'drop', f, x, y });
    return true;
  }
  return false;
}
// 쉬는 층: 초당 회복
function restFloors(s) {
  if (s.floorCd > 0) s.floorCd--;
  for (const st of s.floorStore || []) {
    if (!st) continue;
    for (const sl of st.grid.flat()) if (sl) { if (sl.hp < sl.maxhp) sl.hp = Math.min(sl.maxhp, sl.hp + sl.maxhp * CFG.FLOOR_REST_HEAL); if (sl.sealed > 0) sl.sealed--; }
    for (const m of st.megas) { if (m.hp < m.maxhp) m.hp = Math.min(m.maxhp, m.hp + m.maxhp * CFG.FLOOR_REST_HEAL); if (m.sealed > 0) m.sealed--; }
  }
}

// ---------- 챕터 환경 (2~5챕터 매일 08:00 한국 시간 랜덤 변경) ----------
// 하루에 한 번: 약화 속성 1개(표시) + 강화 속성 1개(표시 안 함). 같은 날이면 모든 기기에서 같은 결과
export const ENV_DAILY = { 2: { down: 0.75, up: 1.25 }, 3: { down: 0.75, up: 1.25 }, 4: { down: 0.85, up: 1.25 }, 5: { down: 0.8, up: 1.15 } };
const KST_8AM_SHIFT = 60 * 60 * 1000;                         // UTC+9 기준 08:00 = UTC 23:00 → +1시간 밀어 하루 경계
export const envDay = (now = Date.now()) => Math.floor((now + KST_8AM_SHIFT) / 86400000);
export const nextEnvChange = (now = Date.now()) => (envDay(now) + 1) * 86400000 - KST_8AM_SHIFT;
export function chapterBoost(ch, now = Date.now()) {
  const cfg = ENV_DAILY[ch?.id]; if (!cfg) return { ...(ch?.boost || {}) };
  const st = { rs: (envDay(now) * 2654435761 + ch.id * 40503) | 0 }, r = makeRng(st), at = Object.keys(ATTRS);
  r(); r();                                                    // 초기 상태 섞기
  const down = at[Math.floor(r() * at.length)]; let up = down;
  while (up === down) up = at[Math.floor(r() * at.length)];
  return { [up]: cfg.up, [down]: cfg.down };
}

// ---------- 전투 중 상점 (골드 소모) ----------
// 3가지 옵션, 가격은 각각 따로 · 같은 판에서 살 때마다 x1.5 (판이 바뀌면 초기화)
export const SHOP = {
  cat: { icon: '🧪', name: '촉매 +1', base: 2000, desc: '조합·메가에 쓰는 촉매 1개' },
  repair: { icon: '🏰', name: '거점 수리', base: 5000, desc: '거점 체력 최대치의 20% 회복' },
  slime: { icon: '🫧', name: '슬라임 지급', base: 5000, baseChapter: 5000, desc: '덱 슬라임 Lv5 1마리를 빈칸에 즉시 지급 (탑: 💰5,000 × 층/10)' },
};
export const SHOP_GROWTH = 1.5, SHOP_REPAIR = 0.2;
// v2.31.2: 슬라임은 챕터 · 탑 모두 Lv5 · 탑 가격은 층에 비례 (💰5,000 × 층/10, 최소 💰5,000)
export const shopBase = (s, k) => (k === 'slime' ? (s.tower ? Math.max(SHOP.slime.baseChapter, Math.round(SHOP.slime.baseChapter * s.round / 10)) : SHOP.slime.baseChapter) : SHOP[k].base);
export const shopPrice = (s, k) => s.intro ? 0 : Math.round(shopBase(s, k) * Math.pow(SHOP_GROWTH, (s.shop && s.shop[k]) || 0));   // 챕터 Lv5 슬라임은 💰5,000부터 (v2.24.1)
// 살 수 있는지 (골드 제외): { ok, msg }
export function shopCheck(s, k) {
  if (!SHOP[k]) return err('없는 상품입니다.');
  if (s.phase === 'over' || s.phase === 'won') return err('게임이 끝났습니다.');
  if (k === 'repair' && s.baseHp >= s.mods.baseHp) return err('거점 체력이 가득 차 있습니다.');
  if (k === 'slime' && !shopLv5Cell(s)) return err(`필드가 가득 차(${CFG.CAP}/${CFG.CAP}) Lv5 슬라임을 놓을 자리가 없습니다.`);   // v2.31.2: 탑도 빈칸 필수
  return { ok: true };
}
// 챕터 상점 Lv5 슬라임 자리: 보스가 없는 빈칸 중 경로 가장 앞쪽
function shopLv5Cell(s) {
  if (slimeCount(s) >= CFG.CAP) return null;
  const boss = new Set(s.goblins.filter(g => !g.dead && PATH[g.idx] && BOSS_INFO[g.type]).map(g => g.idx));
  for (const [i, [x, y]] of PATH.entries()) if (!s.cells[0][y][x] && !boss.has(i)) return [x, y];
  return null;
}
// 효과 적용 (골드 차감은 호출하는 쪽에서). 성공하면 구매 횟수 +1 → 다음 가격 상승
// v2.85.0 입문 코스: 단계 목표 달성 (레벨업 · 조합 · 메가 횟수) → 모두 채우면 즉시 클리어
export const introDoneSteps = s => (s.intro ? s.ch.goal : []).filter(([k, n]) => (s.ip?.[k] || 0) >= n).length;
function ipBump(s, k) {
  if (!s.intro || !s.ip) return;
  s.ip[k] = (s.ip[k] || 0) + 1;
  if (s.phase !== 'won' && s.phase !== 'over' && introDoneSteps(s) >= s.ch.goal.length) {
    s.spawnList = []; s.goblins = []; s.phase = 'won'; say(s, `🎉 ${s.ch.name} 목표 달성!`);
  }
}
export function shopApply(s, k) {
  const c = shopCheck(s, k); if (!c.ok) return c;
  if (k === 'cat') s.catalysts += 1;
  if (k === 'repair') { const add = Math.max(1, Math.ceil(s.mods.baseHp * SHOP_REPAIR)); s.baseHp = Math.min(s.mods.baseHp, s.baseHp + add); }
  if (k === 'slime') {                                       // 챕터 · 탑(v2.31.2): Lv5 슬라임을 빈칸에 즉시 배치
    const [x, y] = shopLv5Cell(s), e = dropElement(s), sl = makeElement(s, e.sym);
    sl.lv = CFG.MAX_LV; recalc(sl); s.cells[0][y][x] = sl; s.fx.push({ k: 'drop', x, y }); computeCounts(s);
  }
  s.shop = { ...(s.shop || {}), [k]: ((s.shop && s.shop[k]) || 0) + 1 };
  say(s, `🛒 ${SHOP[k].name} 구매`);
  return ok(`🛒 ${SHOP[k].icon} ${SHOP[k].name}!`);
}

// ---------- 저장 · 복원 (일시정지) ----------
export const SAVE_VER = 2;   // v2: 다층 전장 (floor·floorStore)
export function serializeGame(s) {
  const { rng, ch, autoRounds, fx, ...rest } = s;
  return JSON.stringify({ v: SAVE_VER, ...rest, autoRounds: [...autoRounds], fx: [] });
}
export function restoreGame(json) {
  const d = typeof json === 'string' ? JSON.parse(json) : json;
  if (!d || (d.v !== SAVE_VER && d.v !== 1) || !Array.isArray(d.cells)) throw new Error('저장 데이터 형식이 맞지 않습니다.');
  const { v, ...rest } = d;
  const ch = rest.intro && INTRO_STAGES[rest.intro - 1] ? INTRO_STAGES[rest.intro - 1] : rest.tower ? TOWER : CHAPTERS[Math.min(CHAPTERS.length, Math.max(1, rest.chapter || 1)) - 1];
  setPath(ch.path);
  const s = { ...rest, ch, autoRounds: new Set(rest.autoRounds || []), fx: [] };
  if (v === 1 || !Array.isArray(s.floorStore)) { s.floor = 0; s.floorCd = 0; s.floorStore = emptyStore(); s.floorsOpen = floorsOpenFor(s.tower ? 1 : 0, s.chapter); }   // v1 저장 = 1F만
  s.rng = makeRng(s);
  if (!s.ult) s.ult = { cnt: 0, used: {}, t: {} };   // v2.82.0 이전 저장
  for (const m of allMegas(s)) if (!('fx' in m)) megaBackfill(m);   // v2.66.0 이전 저장 메가: 특수 능력 채우기
  return s;
}
// v2.66.0 메가 특수 능력 원본 (저장 이전 버전 복원용)
function megaBackfill(m) {
  const k = m.combo ? m.artKey : m.key.replace(/M$/, '');
  const src = m.combo ? (JOKES.find(j => j.key === k) || RECIPES.find(r => r.key === k) || FUSIONS.find(f => f.key === k)) : EL[k];
  m.fx = src?.fx ? { ...src.fx } : null;
  if (m.combo) m.healAura = src?.healAura || 0;
}

function say(s, msg) { s.log.push(msg); if (s.log.length > 40) s.log.shift(); }
const err = msg => ({ ok: false, msg });
const ok = (msg = '') => ({ ok: true, msg });

// ---------- 슬라임 생성/능력치 ----------
// 슬라임 능력치 (s = 슬라임). modAtk·modHp = 강화·연구 보정
function recalc(s) {
  const m = lvMult(s.lv);
  s.maxhp = Math.max(1, Math.round(s.base.hp * m * s.kindMul * (s.modHp || 1)));
  s.atk = s.base.atk * m * s.kindMul * (s.modAtk || 1);
  s.def = s.base.def * (1 + 0.25 * (s.lv - 1));
  s.hp = s.maxhp;
}

const trN = (s, key) => (s.mods?.slimeTr?.[key] | 0);   // v2.73.0 이 슬라임의 고유 특성 강화 횟수
function makeElement(s, sym, lv = 1) {
  const e = EL[sym];
  const sl = {
    id: s.nextId++, kind: 'element', key: sym, label: e.label || sym, name: e.name, els: [sym], attrs: [e.attr], lv,
    base: { hp: e.hp, atk: e.atk, def: e.def }, status: boostStatus([e.st], trN(s, sym)), kindMul: 1,
    color: e.color, color2: null, cd: 0, sealed: 0, ...(e.fx ? { fx: boostFx(e.fx, trN(s, sym)) } : {}),
  };
  applySlimeMods(s, sl); recalc(sl); return sl;
}

// v2.173.0 탑 시즌: 버프 받는 종류의 배율 · 이 원소가 이번 시즌에 메가가 될 수 있는지
// v2.180.0 화학 · 속성 조합 배율: 어디서나 COMBO_BUFF배, 시즌 탑의 추천 조합 4종은 sb배 (곱하지 않고 바꿈)
export const tseBuff = (s, kind, key = '') => (kind !== 'compound' && kind !== 'fusion' ? 1 : kind === 'compound' && s.tse?.star?.includes(key) ? s.tse.sb : s.comboBuff ?? CFG.COMBO_BUFF);
export const tseMegaOk = (s, sym) => !s.tse || s.tse.five.includes(sym);
// v2.183.0 시즌 5종이 아닌 원소의 메가: 만들 수 있지만 공격 · 체력 om배(0.8)
export const tseMegaMul = (s, sym) => (!s.tse ? 1 : tseMegaOk(s, sym) ? s.tse.sm || 1 : s.tse.om || 0.8);   // v2.184.0 시즌 5종은 sm배
function makeCompound(s, rec, lv) {
  const sl = {
    id: s.nextId++, kind: 'compound', key: rec.key, label: rec.label, name: rec.name, els: Object.keys(rec.need),
    attrs: rec.attr ? [rec.attr] : [...new Set(Object.keys(rec.need).map(k => EL[k].attr))], lv,
    base: { hp: rec.hp, atk: rec.atk, def: rec.def }, status: boostStatus(Array.isArray(rec.st) ? rec.st : [rec.st], trN(s, rec.key)), kindMul: CFG.COMPOUND_MUL * tseBuff(s, 'compound', rec.key),
    color: rec.color, color2: null, cd: 0, sealed: 0, ...(rec.fx ? { fx: boostFx(rec.fx, trN(s, rec.key)) } : {}),
  };
  applySlimeMods(s, sl); recalc(sl); return sl;
}

function makeMixture(s, counts, lv) {
  const syms = Object.keys(counts).sort();
  let n = 0; const base = { hp: 0, atk: 0, def: 0 };
  for (const sym of syms) {
    const c = counts[sym]; n += c;
    base.hp += EL[sym].hp * c; base.atk += EL[sym].atk * c; base.def += EL[sym].def * c;
  }
  base.hp /= n; base.atk /= n; base.def /= n;
  const top = [...syms].sort((a, b) => counts[b] - counts[a] || a.localeCompare(b)).slice(0, 2);
  const sl = {
    id: s.nextId++, kind: 'mixture', key: 'MIX:' + syms.join(','), label: syms.map(k => EL[k].label || k).join('+'), name: '혼합물', els: syms,
    attrs: [...new Set(syms.map(k => EL[k].attr))], lv,
    base, status: top.map(t => EL[t].st), kindMul: CFG.MIXTURE_MUL,
    color: EL[top[0]].color, color2: EL[top[top.length - 1]].color, cd: 0, sealed: 0,
  };
  applySlimeMods(s, sl); recalc(sl); return sl;
}

function makeFusion(s, fu, lv) {
  const sl = {
    id: s.nextId++, kind: 'fusion', key: fu.key, label: fu.label, name: fu.label, els: [], attrs: [...fu.pair], lv,
    base: { hp: fu.hp, atk: fu.atk, def: fu.def }, status: boostStatus(fu.st, trN(s, fu.key)), kindMul: CFG.FUSION_MUL * tseBuff(s, 'fusion'),
    pierce: !!fu.pierce, decay: !!fu.decay, color: fu.color, color2: ATTRS[fu.pair[1]].color, cd: 0, sealed: 0,
    ...(fu.fx ? { fx: boostFx(fu.fx, trN(s, fu.key)) } : {}),   // v2.78.0 속성 합성 특수 효과 (기포 넉백 · 서리 반사)
  };
  applySlimeMods(s, sl); recalc(sl); return sl;
}
function makeJoke(s, j, lv) {
  const syms = Object.keys(j.need);
  const sl = {
    id: s.nextId++, kind: 'joke', key: j.key, label: j.label, name: j.name, els: syms,
    attrs: [...new Set(syms.map(k => EL[k].attr))], lv,
    base: { hp: j.hp, atk: j.atk * CFG.JOKE_ATK_BUFF, def: j.def * CFG.JOKE_DEF_BUFF }, status: boostStatus(j.st, trN(s, j.key)), kindMul: CFG.JOKE_MUL,
    healAura: boostHeal(j.healAura || 0, trN(s, j.key)), color: j.color, color2: null, cd: 0, sealed: 0,
    ...(j.fx ? { fx: boostFx(j.fx, trN(s, j.key)) } : {}), ...(j.pierce ? { pierce: true } : {}), ...(j.decay ? { decay: true } : {}),   // v2.39.0 신규 비밀 족보 특수 효과
  };
  applySlimeMods(s, sl); recalc(sl); return sl;
}
// 도감용 슬라임 (v2.27.0): 게임 밖에서 강화(mods)를 반영한 능력치 계산. kind = element | compound | fusion | joke
export function codexSlime(kind, key, mods = {}, lv = 1) {
  const s = { mods: { ...DEFAULT_MODS, ...mods }, nextId: 1 };
  if (kind === 'element') return EL[key] ? makeElement(s, key, lv) : null;
  if (kind === 'compound') { const r = RECIPES.find(x => x.key === key); return r ? makeCompound(s, r, lv) : null; }
  if (kind === 'fusion') { const f = FUSIONS.find(x => x.key === key); return f ? makeFusion(s, f, lv) : null; }
  if (kind === 'joke') { const j = JOKES.find(x => x.key === key); return j ? makeJoke(s, j, lv) : null; }
  return null;
}
const sameCounts = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); for (const x of k) if ((a[x] || 0) !== (b[x] || 0)) return false; return true; };

// v2.63.0 라듐 전용 합성(needEl): 재료 중 하나가 그 원소일 때 우선. 그 외에는 일반 속성 합성만 (needEl 제외)
const pairIs = (p, a, b) => p && ((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));
const fusionOf = (a, b, keys = []) => FUSIONS.find(f => f.needEl && keys.includes(f.needEl) && (pairIs(f.pair, a, b) || pairIs(f.alt, a, b)))
  || FUSIONS.find(f => !f.needEl && pairIs(f.pair, a, b)) || null;
// 조합 재료 키: 원소 슬라임은 자기 기호, 물 역할 화합물(H₂O)은 'WATER'로 취급. 그 외(조합·혼합물)는 재료 불가
const ACTS_AS = Object.fromEntries(RECIPES.filter(r => r.actsAs).map(r => [r.key, r.actsAs]));
export const ingKey = c => (!c ? null : c.kind === 'element' ? c.key : c.kind === 'compound' && ACTS_AS[c.key] ? ACTS_AS[c.key] : null);
const ingAttr = c => { const k = ingKey(c); return k ? EL[k].attr : null; };

// 강화(공격·체력) + 속성 연구(슬라임 속성들의 평균 배율)
export const DEFAULT_MODS = { atk: 1, hp: 1, atkUp: 1, stoneAtk: 1, twin: 0, jokeAuto: 0, attrAtk: {}, dropEvery: CFG.DROP_EVERY, catPerRound: 1, baseHp: CFG.BASE_HP, startSlimes: CFG.START_SLIMES, goldMul: 1, diffHp: 1, diffAtk: 1, diffGold: 1, diffBase: 1 };
const grMul = (mods, key) => mods?.slimeGr?.[key] || 1;   // v2.166.0 비밀 슬라임 등급 배율 (공격 · 체력 · 그 슬라임의 메가에도 적용)
function applySlimeMods(s, sl) {
  const at = sl.attrs.length ? sl.attrs.reduce((a, k) => a + (s.mods.attrAtk[k] || 1), 0) / sl.attrs.length : 1;
  const gr = grMul(s.mods, sl.key); sl.modAtk = s.mods.atk * at * gr; sl.modHp = s.mods.hp * gr;
}
// 게임 중 강화를 사면 즉시 반영 (필드 슬라임 재계산·회복, 거점 체력 증가분 추가)
// 메가 공격 배율 = 강화 공격(골드×환생) × 속성 연구(메가 속성 평균) · 체력 배율 = 강화 체력
export const megaAtkMul = (mods, attrs) => (mods.atk || 1) * (mods.megaMul || 1) * (attrs.length ? attrs.reduce((a, k) => a + ((mods.attrAtk || {})[k] || 1), 0) / attrs.length : 1);   // v2.36.0 에메랄드 포함
export function allMegas(s) {
  const out = [...s.megas];
  for (const st of s.floorStore || []) if (st) out.push(...st.megas);
  return out;
}
export function setMods(s, mods) {
  const oldMods = s.mods;
  const prevBase = s.mods.baseHp, keep = { diffHp: s.mods.diffHp, diffAtk: s.mods.diffAtk, diffGold: s.mods.diffGold, diffBase: s.mods.diffBase };
  s.mods = { ...DEFAULT_MODS, ...keep, ...mods };   // 적응형 난이도는 게임 시작 시 고정 (게임 중 강화로 바뀌지 않음)
  for (const k of Object.keys(keep)) if (mods[k] === undefined) s.mods[k] = keep[k];
  s.mods = applyDebuff(s.mods, s.chd);               // v2.37.0 챕터 디버프 유지
  if (s.ev && s.ev.base !== 1) s.mods.baseHp = Math.max(1, Math.round(s.mods.baseHp * s.ev.base));   // v2.187.0 이변 카드의 거점 감소 유지
  for (const sl of allSlimes(s)) { applySlimeMods(s, sl); recalc(sl); }
  // v2.26.9: 이미 만든 메가(쉬는 층 포함)에도 강화 반영. 이전 배율로 나눠 기본값을 구한 뒤 새 배율을 곱함
  // 체력은 받은 피해를 유지한 채 최대 체력 증가분만큼 더함 (줄어들면 현재 체력은 최대치로 제한)
  for (const m of allMegas(s)) {
    const og = grMul(oldMods, m.artKey), ng = grMul(s.mods, m.artKey);
    const oa = megaAtkMul(oldMods, m.attrs) * og, na = megaAtkMul(s.mods, m.attrs) * ng, oh = (oldMods.hp || 1) * (oldMods.megaMul || 1) * og, nh = (s.mods.hp || 1) * (s.mods.megaMul || 1) * ng;
    if (oa !== na) m.atk = m.atk / oa * na;
    if (oh !== nh) { const mx = Math.max(1, Math.round(m.maxhp / oh * nh)); m.hp = Math.max(1, Math.min(mx, m.hp + (mx - m.maxhp))); m.maxhp = mx; }
  }
  if (s.mods.baseHp > prevBase && s.phase !== 'over') s.baseHp += s.mods.baseHp - prevBase;   // v2.9.2: 거점 배율(범핑) 없음
}

// ---------- 지급 큐 ----------
// 슬라임 지급: 필드에 빈칸이 있으면 빈칸에 랜덤 배치. 필드가 가득 차면 덱에 쌓지 않고 (v2.9.1)
// 같은 원소 슬라임(Lv5 미만, 경로 앞쪽 우선)에 자동으로 겹치고, 겹칠 곳도 없으면 지급되지 않는다
// 지급할 원소 1종 (덱 편성 반영)
function dropElement(s) {
  let pool = ELEMENTS.filter(e => !e.noDrop && (s.ch.unlockAll || CFG.DROP_UNIFORM || e.unlock <= s.round));   // v2.42.1 DROP_UNIFORM: 챕터 1도 처음부터 덱 8종 균등
  if (s.deck && s.deck.length) { const d = pool.filter(e => s.deck.includes(e.sym)); if (d.length) pool = d; } // 덱 편성
  return pool[Math.floor(s.rng() * pool.length)];
}
export const __dropForTest = s => dropElement(s);   // 테스트용
// v2.154.0 지급 레벨 각성 (무한의 탑에서만): 새로 나오는 슬라임의 시작 레벨
const dropLv = s => (s.tower && !s.raid ? Math.max(1, Math.min(CFG.MAX_LV, s.mods.genLv | 0 || 1)) : 1);
// 지급 레벨이 2 이상이면 합이 Lv5를 넘는 겹치기를 허용하고 넘친 레벨은 원래 칸에 남긴다 (Lv3 + Lv3 → Lv5 · Lv1)
const cantStack = (s, a, b) => a + b > CFG.MAX_LV && !(dropLv(s) > 1 && a < CFG.MAX_LV && b < CFG.MAX_LV);
// v2.161.0 각성 칸: 탑에서 각성했을 때만 원소와 같은 확률로 비밀 · 화학 슬라임을 각성 레벨로 지급 (칸 수는 meta spDeckOf에서 제한)
const spMake = (s, key) => { const j = JOKES.find(v => v.key === key), r = j ? null : RECIPES.find(v => v.key === key); return j ? makeJoke(s, j, dropLv(s)) : r ? makeCompound(s, r, dropLv(s)) : null; };
function spPick(s) {
  const sp = dropLv(s) > 1 && s.autoField && Array.isArray(s.spDeck) ? s.spDeck : []; if (!sp.length) return null;
  const n = (s.deck?.length || 8) + sp.length, i = Math.floor(s.rng() * n);
  return i < sp.length ? sp[i] : null;
}
function freeCells(s) {
  if (slimeCount(s) >= CFG.CAP) return [];
  const gobAt = new Set(s.goblins.filter(g => !g.dead && PATH[g.idx] && BOSS_INFO[g.type]).map(g => `${PATH[g.idx][0]},${PATH[g.idx][1]}`)), empty = [];
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) if (onPath(x, y) && !s.cells[0][y][x] && !gobAt.has(`${x},${y}`)) empty.push([x, y]);
  return empty;
}
function addQueue(s) {
  const e = dropElement(s), sp = spPick(s);
  if (s.autoField) {
    // 보스(고블린 왕·오우거·폭식)가 있는 칸에는 새 슬라임을 넣지 않는다: 보스가 같은 칸에서 새 슬라임과 끝없이 싸우며 멈추는 문제 (v2.15.5)
    // 일반 고블린 칸에는 그대로 떨어진다 (v2.15.6: 고블린이 필드를 덮으면 놓을 곳이 없어지는 문제 방지)
    const empty = freeCells(s);
    if (empty.length) {
      const [x, y] = empty[Math.floor(s.rng() * empty.length)];
      s.cells[0][y][x] = (sp && spMake(s, sp)) || makeElement(s, e.sym, dropLv(s));
      s.fx.push({ k: 'drop', x, y });
      computeCounts(s);
      return true;
    }
    if (!s.autoMode && dropToOtherFloor(s, e.sym)) return true;   // v2.26.0: 보이는 층이 가득 → 2F·3F 빈칸 (자동 모드는 1개 층만 운용 → 기존처럼 겹치기)
    for (const [x, y] of PATH) {
      const c = s.cells[0][y][x];
      if (c && c.kind === 'element' && c.key === e.sym && c.lv < CFG.MAX_LV) { c.lv = Math.min(CFG.MAX_LV, c.lv + dropLv(s)); recalc(c); s.fx.push({ k: 'drop', x, y }); computeCounts(s); return true; }
    }
    s.lost++; return false;
  }
  if (s.queue.length >= CFG.QUEUE_MAX) { s.lost++; return false; }
  s.queue.push({ id: s.nextId++, sym: e.sym });
  return true;
}

// ---------- 그리드 헬퍼 ----------
export const slimeCount = s => s.cells.flat(2).filter(Boolean).length;
export const getCell = (s, x, y, z) => s.cells[z]?.[y]?.[x] ?? null;

export function columnSlimes(s, x, y) {
  const out = [];
  for (let z = 0; z < CFG.D; z++) { const c = s.cells[z][y][x]; if (c) out.push(c); }
  return out;
}
export const megaAt = (s, x, y) => s.megas.find(m => x >= m.zx && x < m.zx + 3 && y >= m.zy && y < m.zy + 3) || null;
// v2.66.0 메가 오라 범위: 3×3 구역 + 바깥 테두리 상하좌우 1칸 (구역 가장자리에 맞닿은 칸)
export const nearMega = (m, x, y) => {
  if (x == null) return false;
  const dx = x < m.zx ? m.zx - x : x > m.zx + 2 ? x - m.zx - 2 : 0, dy = y < m.zy ? m.zy - y : y > m.zy + 2 ? y - m.zy - 2 : 0;
  return dx + dy <= 1;
};
// v2.79.0 메가 버프(공격 · 받는 피해 · 비밀 족보 · 효과 주기) 범위 = 메가 구역 3×3 안 (테두리 제외)
export const inMegaZone = (m, x, y) => x != null && x >= m.zx && x < m.zx + 3 && y >= m.zy && y < m.zy + 3;
// v2.182.0 비밀 슬라임 메가: 3×3 구역의 상하좌우로 1칸 더 (모서리 제외 · 동시 공격 수는 그대로)
export const inMegaRim = (m, x, y) => { const ix = x >= m.zx && x < m.zx + 3, iy = y >= m.zy && y < m.zy + 3; return (ix && (y === m.zy - 1 || y === m.zy + 3)) || (iy && (x === m.zx - 1 || x === m.zx + 3)); };
export const isWideMega = (s, m) => !!m.combo && !s.wideOff && !!wideOf(m.artKey);
const megasNear = (s, x, y) => s.megas.filter(m => m.fx && inMegaZone(m, x, y));
const trapAt = (s, x, y) => columnSlimes(s, x, y).length > 0 || !!megaAt(s, x, y);

// v2.101.0 위치 찾기 · 방벽 효과 공통
function posOfSlime(s, t) {
  for (let z = 0; z < CFG.D; z++) for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) if (s.cells[z][y][x] === t) return { x, y };
  return null;
}
// v2.103.0 방벽 효과의 메가 계승: 메가 구역(3×3) 안에서 같은 효과가 구역 전체에 적용된다
const megaFxAt = (s, x, y, key) => s.megas.find(m => m.fx?.[key] && !(m.sealed > 0) && inMegaZone(m, x, y)) || null;
// 메가 체력이 0 이하일 때: 비상 격벽 메가는 체력 1로 한 번 버팀 → 실제로 파괴했으면 true
function megaDown(s, m) {
  if (m.hp > 0) return false;
  if (m.fx?.lastStand && (m.lsAt || 0) <= s.tick) { m.lsAt = s.tick + m.fx.lastStand; m.hp = 1; say(s, `🛡 ${m.name} 비상 격벽이 스스로를 지켰습니다! (재사용 ${m.fx.lastStand}초)`); return false; }
  s.megas = s.megas.filter(o => o !== m); say(s, m.combo ? `${m.name}이(가) 파괴되었습니다. 다시 만들 수 있습니다.` : '메가 슬라임이 파괴되었습니다.');
  return true;
}
// 비상 격벽(BULK): 자신과 주변(상하좌우) 슬라임이 쓰러질 때 체력 1로 한 번 버팀 (격벽마다 재사용 대기 lastStand초)
function lastStandSave(s, t) {
  const pos = posOfSlime(s, t); if (!pos) return false;
  const near = [...columnSlimes(s, pos.x, pos.y), ...helpersOf(s, pos.x, pos.y)];
  const b = near.find(o => o.fx?.lastStand && o.hp > 0 && (o.lsAt || 0) <= s.tick) || s.megas.find(m => m.fx?.lastStand && m.hp > 0 && !(m.sealed > 0) && (m.lsAt || 0) <= s.tick && inMegaZone(m, pos.x, pos.y));
  if (!b) return false;
  b.lsAt = s.tick + b.fx.lastStand; t.hp = 1; t.sealed = 0;
  s.fx.push({ k: 'block', idx: PATH_IDX_OF(pos.x, pos.y) });
  say(s, `🛡 ${b.label} 비상 격벽이 ${t.label} 슬라임을 지켰습니다! (재사용 ${b.fx.lastStand}초)`);
  return true;
}
const PATH_IDX_OF = (x, y) => PATH.findIndex(q => q[0] === x && q[1] === y);
// 슬라임 제거. 체력이 0 이하이면 비상 격벽이 먼저 막을 수 있다 → 실제로 제거했으면 true
function removeSlime(s, sl) {
  if (sl.hp <= 0 && lastStandSave(s, sl)) return false;
  if (sl.hp <= 0 && evHas(s, 'burst') && evCls(sl) !== 'e') {   // v2.187.0 이변 카드 '잔류 반응'
    const p = posOfSlime(s, sl), prev = s.atkBy; s.atkBy = /^[\w+-]{1,16}$/.test(sl.key) ? sl.key : null;
    if (p) for (const g of s.goblins) if (!g.dead && PATH[g.idx] && PATH[g.idx][0] === p.x && PATH[g.idx][1] === p.y) hurt(s, g, sl.atk * EV.burst);
    s.atkBy = prev;
  }
  for (let z = 0; z < CFG.D; z++) for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++)
    if (s.cells[z][y][x] === sl) s.cells[z][y][x] = null;
  return true;
}

// 속성별 배치 수 (슬라임 하나가 여러 속성이면 각각 1씩)
function computeCounts(s) {
  const c = {};
  for (const sl of s.cells.flat(2)) if (sl) for (const a of sl.attrs) c[a] = (c[a] || 0) + 1;
  s.counts = c; return c;
}
const sameAttr = (a, b) => a.attrs.some(x => b.attrs.includes(x));

// v2.39.0 상하좌우 칸(모든 층)의 슬라임 목록
const NB4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function neighborSlimes(s, x, y) { const out = []; if (x == null) return out; for (const [dx, dy] of NB4) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < CFG.W && ny < CFG.H) out.push(...columnSlimes(s, nx, ny)); } return out; }
// v2.182.0 비밀 슬라임 범위 확장 (data.js WIDE_CFG). 레이드는 진행 중인 주가 끝난 뒤부터 (s.wideOff)
const isAura = (s, o) => o.kind === 'joke' && !s.wideOff && wideOf(o.key) === 'aura', isCross = (s, o) => o.kind === 'joke' && !s.wideOff && wideOf(o.key) === 'cross';
const NB_DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const diagSlimes = (s, x, y) => { const out = []; if (x == null) return out; for (const [dx, dy] of NB_DIAG) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < CFG.W && ny < CFG.H) out.push(...columnSlimes(s, nx, ny)); } return out; };
const helpersOf = (s, x, y) => [...neighborSlimes(s, x, y), ...diagSlimes(s, x, y).filter(o => isAura(s, o))];   // 이 칸을 도와주는 슬라임
const helpedBy = (s, src, x, y) => (isAura(s, src) ? [...neighborSlimes(s, x, y), ...diagSlimes(s, x, y)] : neighborSlimes(s, x, y));   // 이 슬라임이 도와주는 슬라임
const crossGoblins = (s, by, x, y) => s.goblins.filter(o => !o.dead && Math.abs(PATH[o.idx][0] - x) + Math.abs(PATH[o.idx][1] - y) === 1 && !ignores(o, by));
function distinctKeys(s) { if (s._dkTick !== s.tick) { s._dkTick = s.tick; s._dk = new Set(allSlimes(s).map(c => c.key)).size; } return s._dk; }
function bonus(s, sl, col, x, y) {
  let atk = 1, take = 1;
  // v2.39.0 비밀 족보 오라: 카페 · 셰프(공격) · 치약(받는 피해) · 오호(비밀 족보끼리) · 유니온(종류 수)
  const nb = helpersOf(s, x, y);
  // v2.82.0 증폭 필살기: 발동한 슬라임의 오라 ×2 · v2.182.0 같은 버프는 센 것부터 WIDE_CFG.stack개까지
  const top = key => { const v = []; for (const o of nb) if (o.fx?.[key]) v.push(o.fx[key] * (o.ampT > 0 ? ULT_CFG.ampMul : 1)); return v.length > WIDE_CFG.stack ? v.sort((a, b) => b - a).slice(0, WIDE_CFG.stack) : v; };
  for (const v of top('auraAtk')) atk *= 1 + v;
  for (const v of top('auraDef')) take *= 1 - Math.min(0.9, v);
  if (sl.kind === 'joke') for (const v of top('auraJoke')) atk *= 1 + v;
  for (const m of megasNear(s, x, y)) {   // v2.66.0 메가 오라: 구역 안 + 테두리 1칸 슬라임
    const k = m.ampT > 0 ? ULT_CFG.ampMul : 1;
    if (m.fx.auraAtk) atk *= 1 + m.fx.auraAtk * k;
    if (m.fx.auraDef) take *= 1 - Math.min(0.9, m.fx.auraDef * k);
    if (m.fx.auraJoke && sl.kind === 'joke') atk *= 1 + m.fx.auraJoke * k;
  }
  const sk = sl.ampT > 0 ? ULT_CFG.ampMul : 1;
  if (sl.fx?.auraJoke && helpedBy(s, sl, x, y).some(o => o.kind === 'joke')) atk *= 1 + sl.fx.auraJoke * sk;
  if (sl.fx?.union) atk *= 1 + sl.fx.union * sk * distinctKeys(s);
  if (s.ev) atk *= evAtk(s, sl);
  const env = s.envBoost || s.ch.boost || {};
  for (const a of sl.attrs) atk *= env[a] || 1; // 챕터 환경 효과 (2~5챕터는 매일 08:00 랜덤)
  if (dbf(s, 'attrDown') && sl.attrs.includes(s.debuff.attr)) atk *= CFG.DEBUFF_ATTR;   // 탑 디버프: 속성 약화
  const cnt = Math.max(0, ...sl.attrs.map(a => s.counts[a] || 0));
  if (cnt >= 3) atk *= CFG.GROUP3_ATK;
  if (cnt >= 2) take *= CFG.GROUP2_TAKEN;
  if (col.filter(c => sameAttr(c, sl)).length >= 3) atk *= CFG.COLUMN_ATK; // col = 같은 가로줄 슬라임
  return { atk, take };
}

// 속성 상성: 고블린 약점 속성이면 x1.5, 내성 속성이면 x0.5 (약점 우선)
export function affinity(sl, g) {
  if (sl.attrs.some(a => g.weak.includes(a))) return CFG.WEAK_MUL;
  if (sl.attrs.some(a => g.resist.includes(a))) return CFG.RESIST_MUL;
  return 1;
}

// ---------- 플레이어 행동 ----------
export function placeFromQueue(s, qi, x, y, z) {
  const q = s.queue[qi];
  if (!q) return err('대기 슬라임이 없습니다.');
  if (!onPath(x, y)) return err('길 위의 칸에만 놓을 수 있습니다.');
  const cur = getCell(s, x, y, z);
  if (cur) {
    if (cur.kind !== 'element' || cur.key !== q.sym) return err('같은 슬라임에만 겹칠 수 있습니다.');
    if (cur.lv >= CFG.MAX_LV) return err('이미 최대 레벨입니다.');
    cur.lv += 1; recalc(cur); s.queue.splice(qi, 1); s.fx.push({ k: 'merge', x, y, lv: cur.lv }); ipBump(s, 'merge'); if (cur.lv >= CFG.MAX_LV) ipBump(s, 'maxlv');
    return ok(`${cur.label} Lv${cur.lv}`);
  }
  if (slimeCount(s) >= CFG.CAP) return err(`배치 상한(${CFG.CAP})입니다.`);
  s.cells[z][y][x] = makeElement(s, q.sym); s.queue.splice(qi, 1);
  computeCounts(s);
  return ok(`${EL[q.sym].label || q.sym} 배치`);
}

export function moveSlime(s, a, b) {
  if (a.x === b.x && a.y === b.y && a.z === b.z) return err('같은 칸입니다.');
  const A = getCell(s, a.x, a.y, a.z); if (!A) return err('이동할 슬라임이 없습니다.');
  if (!onPath(b.x, b.y)) return err('길 위의 칸으로만 옮길 수 있습니다.');
  const B = getCell(s, b.x, b.y, b.z);
  if (!B) { s.cells[b.z][b.y][b.x] = A; s.cells[a.z][a.y][a.x] = null; return ok('이동'); }
  const stackable = A.key === B.key && (A.kind === 'element' || A.kind === 'compound' || A.kind === 'fusion' || A.kind === 'joke');
  if (stackable) {
    if (cantStack(s, A.lv, B.lv)) return err('합치면 Lv5를 초과합니다.');
    const sum = A.lv + B.lv, rest = Math.max(0, sum - CFG.MAX_LV);
    B.lv = sum - rest; recalc(B); if (rest) { A.lv = rest; recalc(A); } else s.cells[a.z][a.y][a.x] = null; computeCounts(s); s.fx.push({ k: 'merge', x: b.x, y: b.y, lv: B.lv, from: { x: a.x, y: a.y } }); ipBump(s, 'merge'); if (B.lv >= CFG.MAX_LV) ipBump(s, 'maxlv');
    return ok(`${B.label} Lv${B.lv}${rest ? ` · 남은 Lv${rest}` : ''}`);
  }
  s.cells[b.z][b.y][b.x] = A; s.cells[a.z][a.y][a.x] = B; return ok('위치 교환');
}

// 수동 더블탭: 이 칸의 슬라임이 가장 가까운 같은 슬라임을 찾아가 겹치기 (합쳐서 Lv5 이하인 것만, v2.23.0)
// 거리 = 가로+세로 칸 수, 같으면 레벨 높은 쪽 → 경로 앞쪽
export function mergeToNearest(s, pos) {
  const A = getCell(s, pos.x, pos.y, pos.z || 0);
  if (!A) return err('슬라임이 없습니다.');
  if (!['element', 'compound', 'fusion', 'joke'].includes(A.kind)) return err('겹칠 수 없는 슬라임입니다.');
  let best = null;
  for (const [i, [x, y]] of PATH.entries()) {
    if (x === pos.x && y === pos.y) continue;
    const B = getCell(s, x, y, 0);
    if (!B || B.key !== A.key || B.kind !== A.kind || cantStack(s, A.lv, B.lv)) continue;
    const d = Math.abs(x - pos.x) + Math.abs(y - pos.y);
    if (!best || d < best.d || (d === best.d && (B.lv > best.lv || (B.lv === best.lv && i < best.i)))) best = { x, y, d, lv: B.lv, i };
  }
  if (!best) return err(`합칠 수 있는 ${A.label} 슬라임이 없습니다.`);
  const r = moveSlime(s, { x: pos.x, y: pos.y, z: pos.z || 0 }, { x: best.x, y: best.y, z: 0 });
  return r.ok ? { ...r, to: { x: best.x, y: best.y } } : r;
}

// v2.38.0 비밀 레시피 보유: knownJokes가 배열이면 그 레시피만 만들 수 있음 (null = 제한 없음: 테스트 · 시뮬레이션)
export const jokeKnown = (s, key) => !Array.isArray(s.knownJokes) || s.knownJokes.includes(key);
export function recipeHint(s, list) {
  const sl = list.map(p => getCell(s, p.x, p.y, p.z)).filter(Boolean);
  if (sl.length < 2) return { state: 'none', text: '슬라임 2개 이상을 선택하세요.' };
  if (sl.some(c => !ingKey(c))) return { state: 'bad', text: '원소·속성 슬라임(과 물 역할 H₂O)만 조합할 수 있습니다.' };
  const cnt = {}; sl.forEach(c => { const k = ingKey(c); cnt[k] = (cnt[k] || 0) + 1; });
  // 0) 비밀 족보 (말장난 화학식) - 정확히 일치하면 최우선. 이름은 만들기 전까지 숨김
  const joke = JOKES.find(j => sameCounts(j.need, cnt) && jokeKnown(s, j.key));   // v2.38.0 레시피를 가진 비밀 족보만 (없으면 일반 규칙 → 혼합물 등)
  if (joke) return { state: 'joke', joke, text: '✨ 뭔가 특별한 반응이 일어날 것 같다...' };
  if (Object.keys(cnt).length < 2) return { state: 'bad', text: '같은 슬라임은 겹치기로 성장합니다.' };
  // 1) 화학 족보 정확히 일치 -> 화합물 150%
  let best = null;
  for (const r of RECIPES) {
    const keys = new Set([...Object.keys(cnt), ...Object.keys(r.need)]);
    let diff = 0; for (const k of keys) diff += Math.abs((cnt[k] || 0) - (r.need[k] || 0));
    if (!best || diff < best.diff) best = { r, diff };
  }
  if (best.diff === 0) return { state: 'match', recipe: best.r, text: `${best.r.label} ${best.r.name} (화학 족보 ${Math.round(CFG.COMPOUND_MUL * tseBuff(s, 'compound', best.r.key) * 100)}%)` };
  // 2) 서로 다른 속성 슬라임 2마리 -> 속성 합성
  if (sl.length === 2 && ingAttr(sl[0]) !== ingAttr(sl[1])) {
    const fu = fusionOf(ingAttr(sl[0]), ingAttr(sl[1]), sl.map(ingKey));
    if (fu) return { state: 'fusion', fusion: fu, text: `${ATTRS[fu.pair[0]].label} + ${ATTRS[fu.pair[1]].label} = ${fu.label} (속성 합성 ${Math.round(CFG.FUSION_MUL * tseBuff(s, 'fusion') * 100)}%)` };
  }
  // 3) 그 외 -> 혼합물 70%
  const fmt = r => Object.entries(r.need).map(([k, v]) => v > 1 ? `${k}×${v}` : k).join(' + ');
  if (best.diff <= 2) return { state: 'near', text: `혼합물(70%) · ${best.r.label} 거의 맞음: ${fmt(best.r)}` };
  return { state: 'mix', text: '혼합물(70%) 생성 · 속성 합성은 서로 다른 속성 2마리' };
}

// 추천 조합 (v2.42.2): 지금 필드에서 바로 할 수 있는 행동
//   type: 'joke'(보유 레시피 비밀 족보) · 'mega'(Lv5 같은 슬라임 ×3) · 'compound'(화학 족보)
//   순서: 비밀 족보(강한 순) → 메가 · 화학 족보(강한 순). 재료는 레벨 높은 것부터 골라 결과 레벨을 최대로
//   list[0]은 경로 가장 앞쪽 재료 = 결과가 놓이는 자리 (메가는 3x3 구역 기준)
// v2.139.0 즐겨찾기 칩의 '부족 개수' 계산용: 필드(1층)의 재료 종류별 보유 수
export function fieldCounts(s) {
  const cnt = {};
  for (const [x, y] of PATH) { const k = ingKey(getCell(s, x, y, 0)); if (k) cnt[k] = (cnt[k] || 0) + 1; }
  return cnt;
}
// v2.173.0 탑 시즌: 버프를 받는 속성 합성도 추천에 넣는다 (강한 순 3개, 같은 재료의 족보가 있으면 제외)
const TSE_FUSION_TIPS = 3;
// v2.193.0 이 재료들로 만들 수 있는 속성 합성: { 키: [[재료, 재료], …] } (같은 재료의 화학 · 비밀 족보가 있으면 그 조합이 되므로 제외). known: 가진 비밀 레시피 (null = 전부)
export function fusionWays(keys, known = null) {
  const out = {}, ks = [...new Set(keys)].filter(k => EL[k]);
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    const [a, b] = [ks[i], ks[j]], A = EL[a].attr, B = EL[b].attr; if (A === B) continue;
    const need = { [a]: 1, [b]: 1 }; if (RECIPES.some(r => sameCounts(r.need, need)) || JOKES.some(r => sameCounts(r.need, need) && (!known || known.includes(r.key)))) continue;
    const fu = fusionOf(A, B, [a, b]); if (fu) (out[fu.key] ||= []).push([a, b]);
  }
  return out;
}
// 덱에서 나오는 조합 재료: 원소 + (물 원소가 없으면) 수소 · 산소로 만드는 H₂O
export const deckIngs = deck => (!deck.includes('WATER') && deck.includes('H') && deck.includes('O') ? [...deck, 'WATER'] : deck.slice());
// 지금 필드에서 만들 수 있는 속성 합성 (종류마다 가장 센 재료 한 쌍)
export function fusionCraft(s) {
  const pool = {};
  for (const [i, [x, y]] of PATH.entries()) { const c = getCell(s, x, y, 0), k = c && ingKey(c); if (k) (pool[k] ||= []).push({ x, y, z: 0, idx: i, lv: c.lv }); }
  for (const k in pool) pool[k].sort((a, b) => b.lv - a.lv || a.idx - b.idx);
  return bestFusions(s, pool);
}
const seasonFusions = (s, pool) => bestFusions(s, pool).slice(0, TSE_FUSION_TIPS);
function bestFusions(s, pool) {
  const ks = Object.keys(pool), best = {};
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    const a = pool[ks[i]][0], b = pool[ks[j]][0], A = ingAttr(getCell(s, a.x, a.y, 0)), B = ingAttr(getCell(s, b.x, b.y, 0)); if (A === B) continue;
    const need = { [ks[i]]: 1, [ks[j]]: 1 }; if (RECIPES.some(r => sameCounts(r.need, need)) || JOKES.some(r => sameCounts(r.need, need) && jokeKnown(s, r.key))) continue;
    const fu = fusionOf(A, B, [ks[i], ks[j]]); if (!fu) continue;
    const lv = Math.min(CFG.MAX_LV, Math.ceil((a.lv + b.lv) / 2)), power = fu.atk * CFG.FUSION_MUL * lvMult(lv);
    if (!best[fu.key] || power > best[fu.key].power) best[fu.key] = { type: 'fusion', recipe: { key: fu.key, label: fu.label, name: fu.label, need, pair: fu.pair }, lv, power, list: [a, b].sort((p, q) => p.idx - q.idx).map(({ x, y, z }) => ({ x, y, z })) };
  }
  return Object.values(best).sort((a, b) => b.power - a.power);
}
export function craftable(s) {
  const pool = {}, lv5 = {};
  for (const [i, [x, y]] of PATH.entries()) {
    const c = getCell(s, x, y, 0); if (!c) continue;
    const k = ingKey(c); if (k) (pool[k] ||= []).push({ x, y, z: 0, idx: i, lv: c.lv });
    if (c.lv === CFG.MAX_LV && (c.kind === 'element' || isComboMegaable(c))) (lv5[c.key] ||= []).push({ x, y, z: 0, idx: i, sl: c });
  }
  for (const k in pool) pool[k].sort((a, b) => b.lv - a.lv || a.idx - b.idx);   // 레벨 높은 재료 우선
  const pick = need => {
    if (!Object.entries(need).every(([k, n]) => (pool[k]?.length || 0) >= n)) return null;
    const list = Object.entries(need).flatMap(([k, n]) => pool[k].slice(0, n));
    const lv = Math.min(CFG.MAX_LV, Math.ceil(list.reduce((a, c) => a + c.lv, 0) / list.length));
    return { lv, list: list.sort((a, b) => a.idx - b.idx).map(({ x, y, z }) => ({ x, y, z })) };
  };
  const out = [];
  for (const j of JOKES) {
    if (!jokeKnown(s, j.key)) continue;
    const p = pick(j.need); if (!p) continue;
    out.push({ type: 'joke', recipe: j, list: p.list, lv: p.lv, power: j.atk * CFG.JOKE_ATK_BUFF * CFG.JOKE_MUL * lvMult(p.lv) });
  }
  for (const r of RECIPES) {
    if (JOKES.some(j => sameCounts(j.need, r.need) && jokeKnown(s, j.key))) continue;   // 보유한 비밀 족보가 우선 (같은 재료면 비밀 족보가 됨)
    const p = pick(r.need); if (!p) continue;
    out.push({ type: 'compound', recipe: r, list: p.list, lv: p.lv, power: r.atk * CFG.COMPOUND_MUL * lvMult(p.lv) });
  }
  for (const [k, arr] of Object.entries(lv5)) {
    const sl = arr[0].sl, combo = sl.kind !== 'element', mn = megaNeed(s, sl.kind);
    if (arr.length < mn) continue;
    if (!megaAllowed(s, k, combo)) continue;
    const same = s.megas.find(m => m.key === k + 'M');
    const list = arr.slice(0, mn).sort((a, b) => a.idx - b.idx).map(({ x, y, z }) => ({ x, y, z }));
    out.push({ type: 'mega', recipe: { key: k + 'M', label: sl.label, name: sl.name }, star: same ? (same.star || 1) + 1 : 1, combo, list,
      power: sl.atk * (combo ? comboMegaAtk(s) : CFG.MEGA_ATK) * 3 * (same ? 1.5 : 1) * (combo ? 1 : tseMegaMul(s, k)), ...(combo || tseMegaOk(s, k) ? {} : { weak: true }) });
  }
  if (s.tse) out.push(...seasonFusions(s, pool));
  const top = comboPair(s), rank = v => (v.weak ? 2 : top && v.type === 'mega' ? -1 : s.tse && tseBuff(s, v.type, v.recipe.key) > CFG.COMBO_BUFF ? -0.6 : s.tse && tseBuff(s, v.type) > 1 ? -0.5 : v.type === 'joke' ? 0 : 1);   // v2.171.0 2마리 메가 모드: 메가를 맨 앞에
  const pw = v => v.power * tseBuff(s, v.type, v.recipe.key);   // 배율까지 넣은 힘으로 비교
  return out.sort((a, b) => rank(a) - rank(b) || pw(b) - pw(a));
}
export function combine(s, list) {
  if (s.catalysts < 1) return err('촉매가 없습니다.');
  const h = recipeHint(s, list);
  if (h.state === 'none' || h.state === 'bad') return err(h.text);
  const sl = list.map(p => getCell(s, p.x, p.y, p.z));
  const cnt = {}; sl.forEach(c => { const k = ingKey(c); cnt[k] = (cnt[k] || 0) + 1; });
  const lv = Math.min(CFG.MAX_LV, Math.ceil(sl.reduce((a, c) => a + c.lv, 0) / sl.length));
  const res = h.state === 'joke' ? makeJoke(s, h.joke, lv)
    : h.state === 'match' ? makeCompound(s, h.recipe, lv)
    : h.state === 'fusion' ? makeFusion(s, h.fusion, lv) : makeMixture(s, cnt, lv);
  // 비밀 족보의 '만드는 순간' 효과
  const oc = h.state === 'joke' ? h.joke.onCreate : null;
  if (oc?.baseHp) { s.baseHp += oc.baseHp; say(s, `${res.name}: 거점 +${oc.baseHp}`); }
  if (oc?.catalysts) { s.catalysts += oc.catalysts; say(s, `${res.name}: 선물로 촉매 +${oc.catalysts}`); }
  list.forEach(p => { s.cells[p.z][p.y][p.x] = null; });
  if (res.kind !== 'mixture') tallyMade(s, res.key);
  const p0 = list[0]; s.cells[p0.z][p0.y][p0.x] = res;
  let twice = '';
  if (s.ev && res.kind !== 'mixture') {   // v2.187.0 이변 카드 '이중 합성' · '재료 회수'
    const free = evHas(s, 'dup') && s.rng() < EV.dup ? freeCells(s) : [];
    if (free.length) {
      const [x, y] = free[Math.floor(s.rng() * free.length)];
      s.cells[0][y][x] = h.state === 'joke' ? makeJoke(s, h.joke, lv) : h.state === 'match' ? makeCompound(s, h.recipe, lv) : makeFusion(s, h.fusion, lv);
      tallyMade(s, res.key); s.fx.push({ k: 'drop', x, y }); twice = ' 🎁 하나 더!';
    }
    if (evHas(s, 'recyc')) addQueue(s);
  }
  s.catalysts--; computeCounts(s); s.fx.push({ k: 'combo', x: p0.x, y: p0.y, list: list.map(({ x, y }) => ({ x, y })), joke: h.state === 'joke' }); ipBump(s, 'combo');
  if (h.state === 'joke') return { ok: true, msg: `🎉 비밀 족보 발견! ${res.label} ${res.name}${twice}`, joke: h.joke.key };
  return ok(h.state === 'match' ? `${res.label} 합성 성공!${twice}` : h.state === 'fusion' ? `속성 합성: ${res.label}!${twice}` : `혼합물 ${res.label} 생성`);
}

// v2.98.0 판 안에서 만든 슬라임 집계 (운영자 사용 현황용): 조합 결과(혼합물 제외)와 메가를 만들 때마다 +1
// v2.114.1 칭호 미션: 판 안 카운터 (s.cs.ct) — 저장되는 이름은 titlemissions.js 의 CT_KEYS 만
const ctAdd = (s, k, n = 1) => { const c = (s.cs ||= { kk: {}, ek: {}, gk: {} }); (c.ct ||= {})[k] = (c.ct[k] || 0) + n; };
export const tallyMade = (s, key) => { if (!key) return; s.made = s.made || {}; s.made[key] = (s.made[key] || 0) + 1; };
const COMBO_KINDS = ['compound', 'fusion', 'joke'];
export const isComboMegaable = sl => !!sl && COMBO_KINDS.includes(sl.kind);
export const starMul = n => 1 + CFG.MEGA_STAR_STEP * (Math.max(1, n) - 1);   // ★n 배율
export const comboMegaCount = s => s.megas.filter(m => m.combo).length;
// v2.171.0 조합 슬라임 2마리 메가 (CFG.COMBO_PAIR에서 켠 모드만 · 레이드와 입문은 제외)
export const comboPair = s => !s.raid && !s.intro && !!(s.tower ? CFG.COMBO_PAIR.tower : CFG.COMBO_PAIR.chapter);
export const megaNeed = (s, kind) => (kind !== 'element' && comboPair(s) ? 2 : 3);
const comboMegaAtk = s => (comboPair(s) ? CFG.COMBO_PAIR_ATK : CFG.COMBO_MEGA_ATK), comboMegaHp = s => (comboPair(s) ? CFG.COMBO_PAIR_HP : CFG.COMBO_MEGA_HP);
// 이 슬라임으로 메가를 만들(또는 ★ 올릴) 수 있는지 (자동 모드 후보 판정)
export function megaAllowed(s, key, combo) {
  const same = s.megas.find(m => m.key === key + 'M');
  if (same) return true;                                     // v2.31.2: ★ 상한 없음
  return !combo || comboMegaCount(s) < CFG.COMBO_MEGA_MAX;
}

// 메가 슬라임: Lv5 같은 슬라임 3개(조합 슬라임은 megaNeed 마리) -> 3x3 구역
//  - 원소(순수 속성 포함): 제한 없음
//  - 조합(화학 족보·비밀 족보·속성 합성): 동시에 COMBO_MEGA_MAX마리까지, 파괴되면 다시 만들 수 있음
// v2.187.0 이변 카드 '별의 축복': 메가를 만들거나 별을 올릴 때마다 모든 슬라임 회복
const evHeal = s => { if (evHas(s, 'mheal')) for (const o of [...s.cells.flat(2), ...s.megas]) if (o) o.hp = Math.min(o.maxhp, o.hp + o.maxhp * EV.heal); };
export function makeMega(s, list) {
  if (s.round < CFG.MEGA_ROUND && !s.tower && !s.intro) return err(`메가 슬라임은 ${CFG.MEGA_ROUND}라운드부터 사용 가능합니다.`);
  const need = megaNeed(s, getCell(s, list[0]?.x, list[0]?.y, list[0]?.z)?.kind || 'element');
  if (list.length !== 3 && list.length !== need) return err(`Lv5 같은 슬라임 ${need}개를 선택하세요.`);
  const sl = list.map(p => getCell(s, p.x, p.y, p.z));
  if (sl.some(c => !c || (c.kind !== 'element' && !isComboMegaable(c)))) return err('원소 또는 조합 슬라임만 메가가 됩니다 (혼합물 불가).');
  if (sl.some(c => c.lv < CFG.MAX_LV)) return err('Lv5 슬라임만 가능합니다.');
  if (!sl.every(c => c.key === sl[0].key)) return err(`같은 슬라임 ${need}개여야 합니다.`);
  if (list.length > need) list = list.slice(0, need);   // 3마리를 골라도 2마리만 쓰고 1마리는 남긴다
  const combo = sl[0].kind !== 'element';
  // v2.31.0: 같은 메가가 이미 있으면 새 구역 대신 ★ 단계 상승 (★3까지)
  // v2.87.0 같은 메가: 새 구역(3×3)이 기존 구역과 6칸 이상 겹치면 ★ 합체, 적게 겹치면 새 구역 (같은 종류 최대 2구역 · 꽉 차면 가장 많이 겹치는 쪽에 합체)
  const nzx = s.tank ? CFG.RAID_TANK_ZX : Math.min(Math.max(list[0].x - 1, 0), CFG.W - 3), nzy = s.tank ? CFG.RAID_TANK_ZY : Math.min(Math.max(list[0].y - 1, 0), CFG.H - 3);
  const overlapOf = m => Math.max(0, 3 - Math.abs(nzx - m.zx)) * Math.max(0, 3 - Math.abs(nzy - m.zy));
  const sames = s.megas.filter(m => m.key === sl[0].key + 'M');
  let same = null, ov = 0;
  for (const m of sames) { const o = overlapOf(m); if (!same || o > ov) { same = m; ov = o; } }
  if (same && ov < CFG.MEGA_MERGE_OVERLAP && sames.length < CFG.MEGA_SAME_MAX) same = null;
  if (same) {
    const star = same.star || 1;
    const r = starMul(star + 1) / starMul(star), mx = Math.round(same.maxhp * r);
    same.atk *= r; same.hp = Math.min(mx, same.hp + (mx - same.maxhp)); same.maxhp = mx; same.star = star + 1;
    if (CFG.MEGA_STACK_HEAL) same.hp = Math.min(mx, same.hp + (mx - same.hp) * CFG.MEGA_STACK_HEAL * ov / 9);   // v2.87.0 회복은 겹친 칸 수에 비례   // v2.67.0 겹치기 회복: 잃은 체력의 일부
    list.forEach(p => { s.cells[p.z][p.y][p.x] = null; });
    tallyMade(s, same.key); evHeal(s);
    computeCounts(s); s.fx.push({ k: 'mega', x: same.zx + 1, y: same.zy + 1, zx: same.zx, zy: same.zy, up: true }); ipBump(s, 'mega');
    say(s, `${same.name} ★${same.star}! (공격·체력 ×${starMul(same.star).toFixed(1)}${CFG.MEGA_STACK_HEAL && ov ? ` · 잃은 체력 ${Math.round(CFG.MEGA_STACK_HEAL * ov / 9 * 100)}% 회복 (겹침 ${ov}/9)` : ''})`);
    return ok(`${same.name} ★${same.star}`);
  }
  if (combo && comboMegaCount(s) >= CFG.COMBO_MEGA_MAX) return err(`조합 메가는 동시에 ${CFG.COMBO_MEGA_MAX}마리만 가능합니다. 파괴되면 다시 만들 수 있습니다.`);
  const m = lvMult(CFG.MAX_LV), src = sl[0];
  const zx = s.tank ? CFG.RAID_TANK_ZX : Math.min(Math.max(list[0].x - 1, 0), CFG.W - 3), zy = s.tank ? CFG.RAID_TANK_ZY : Math.min(Math.max(list[0].y - 1, 0), CFG.H - 3);   // 탱커 레이드: 메가는 항상 3×3 전장
  let mega;
  if (!combo) {
    const e = EL[src.key], om = tseMegaMul(s, src.key);
    mega = {
      id: s.nextId++, kind: 'mega', key: src.key + 'M', label: e.label || src.key, name: `메가 ${e.name}`, els: [src.key], attrs: [e.attr], lv: 6,
      maxhp: Math.round(3 * e.hp * m * CFG.MEGA_MUL * 2 * s.mods.hp * (s.mods.megaMul || 1) * om), atk: om * e.atk * m * CFG.MEGA_ATK * s.mods.atk * (s.mods.attrAtk[e.attr] || 1) * (s.mods.megaMul || 1),
      def: e.def * (1 + 0.25 * (CFG.MAX_LV - 1)) * 1.5, status: boostStatus([e.st], trN(s, src.key)), color: e.color, zx, zy, cd: 0, sealed: 0,
      fx: e.fx ? { ...boostFx(e.fx, trN(s, src.key)) } : null,   // v2.66.0 원소 고유 효과 (티타늄 피해 감소 등) 계승
    };
  } else {
    const b = src.base, km = src.kindMul || 1;
    const research = src.attrs.reduce((a, at) => a + (s.mods.attrAtk[at] || 1), 0) / src.attrs.length;
    mega = {
      id: s.nextId++, kind: 'mega', combo: true, artKey: src.key, key: src.key + 'M', label: src.label, name: `메가 ${src.name}`, els: src.els, attrs: src.attrs, lv: 6,
      maxhp: Math.round(3 * b.hp * km * m * CFG.MEGA_MUL * 2 * comboMegaHp(s) * s.mods.hp * (s.mods.megaMul || 1) * grMul(s.mods, src.key)), atk: b.atk * km * m * comboMegaAtk(s) * s.mods.atk * research * (s.mods.megaMul || 1) * grMul(s.mods, src.key),
      def: b.def * (1 + 0.25 * (CFG.MAX_LV - 1)) * 1.5, status: src.status, pierce: !!src.pierce, color: src.color, zx, zy, cd: 0, sealed: 0,
      fx: src.fx ? { ...src.fx } : null, healAura: src.healAura || 0,   // v2.66.0 특수 능력 전부 계승 (자해 패널티는 제외)
    };
  }
  mega.hp = mega.maxhp;
  list.forEach(p => { s.cells[p.z][p.y][p.x] = null; });
  s.megas.push(mega); evHeal(s); tallyMade(s, mega.key); computeCounts(s); s.fx.push({ k: 'mega', x: zx + 1, y: zy + 1, zx, zy }); ipBump(s, 'mega');
  say(s, `${mega.name} 슬라임 가동! (구역 ${zx + 1},${zy + 1} 기준 3×3)`);
  return ok(combo ? `조합 메가 생성: ${mega.name}` : tseMegaOk(s, src.key) ? '메가 슬라임 생성' : `${mega.name} 생성 (시즌 원소가 아니라 공격 · 체력 −${Math.round((1 - tseMegaMul(s, src.key)) * 100)}%)`);
}

// =====================================================================
// 자동 조합 (방치형): 필드·덱 전체에서 '가장 이득이 큰 행동'을 골라 실행
//  - 슬라임 가치 = 공격력 x 지금 라운드 고블린 상성 평균 x 효과 보너스 + 체력·방어 보정
//  - 경로 앞쪽 칸(먼저 부딪히는 자리)일수록 가중치가 높다
//  - 후보 행동: 덱 카드 배치/겹치기, 필드 겹치기, 조합(비밀 족보·화학 족보·속성 합성), 메가
// =====================================================================
const pathIdxOf = (x, y) => PATH.findIndex(p => p[0] === x && p[1] === y);
const posW = idx => 1.6 - (idx / Math.max(1, PATH.length - 1)) * 1.1;      // 앞 1.6 -> 뒤 0.5
function roundFoes(s) {                                                     // 이번(또는 다음) 라운드 고블린 구성
  const r = s.ch.rounds[Math.min(s.intro ? s.ch.rounds.length : CFG.ROUNDS, s.round) - 1] || [];
  return r.map(([type, n]) => ({ n, weak: GOBLINS[type].weak || [], resist: GOBLINS[type].resist || [] }));
}
function slimeValue(s, sl, foes) {
  let aff = 1;
  if (foes.length) { let w = 0, sum = 0; for (const f of foes) { sum += affinity(sl, f) * f.n; w += f.n; } aff = sum / w; }
  const fx = 1 + 0.15 * sl.status.length + (sl.pierce ? 0.3 : 0) + (sl.healAura ? 0.4 : 0) - (sl.decay ? 0.15 : 0) + (sl.fx && sl.kind !== 'element' ? 0.35 : 0)
    + sl.status.reduce((a, st) => a + (st.aoe ? 0.2 : 0) + (STATUS[st.name].kind === 'explode' ? 0.25 : 0), 0);
  return sl.atk * aff * fx + sl.maxhp * 0.06 + sl.def * 0.6;
}
// 비어 있는 칸은 곧 랜덤 슬라임으로 채워지므로 그 기대 가치를 더해준다
const refillValue = s => (s.autoField ? 3.2 : 0);

// v2.148.0 자동 조합: 즐겨찾기(s.autoFav)를 Lv5로 먼저 만든다
//  1) 결과가 Lv5인 즐겨찾기가 있으면 다른 행동보다 먼저 조합 (여러 개면 필드에 적은 것부터, 같으면 등록한 순서)
//  2) 아직 없으면 즐겨찾기 재료끼리 먼저 겹쳐 레벨을 올린다
const favRecipe = (s, k) => { const j = JOKES.find(x => x.key === k); return j ? (jokeKnown(s, k) ? j : null) : RECIPES.find(x => x.key === k) || FUSIONS.find(x => x.key === k) || null; };   // v2.193.0 속성 합성도 즐겨찾기
// v2.149.0 쓸 수 있는 즐겨찾기가 하나라도 있으면 자동 조합은 즐겨찾기(Lv5)만 만든다. 없으면 기존 자동 조합 그대로
const favOnly = s => !s.autoNoCombo && Array.isArray(s.autoFav) && s.autoFav.some(k => favRecipe(s, k));
// v2.155.0 탑 자동 조합: 결과가 Lv5인 조합만 만들고(낮은 레벨 조합 슬라임이 판을 막지 않게) 도핑용 촉매는 남긴다. 직접 하는 조합 · 즐겨찾기 · 챕터 · 레이드는 그대로
const towerAuto = s => !!s.tower && !s.raid;
// v2.192.0 자동 조합이 남겨 둘 촉매: 풀오토가 정한 값(s.autoKeep) 우선, 없으면 예전 그대로 (탑 = 도핑용 15개, 즐겨찾기 · 그 밖에는 0)
const keepCat = (s, fav) => s.autoKeep ?? (!fav && towerAuto(s) ? CFG.DOPE_COST : 0);
function favMats(s) {   // 즐겨찾기에 필요한 원소 (자동 조합이 꺼졌거나 촉매가 없으면 비움)
  const mats = new Set(); let ways = null;
  if (s.catalysts > keepCat(s, true) && !s.autoNoCombo && Array.isArray(s.autoFav)) for (const k of s.autoFav) { const r = favRecipe(s, k); if (!r) continue;
    for (const e of r.need ? Object.keys(r.need) : (ways ||= fusionWays(deckIngs(s.deck || []), s.knownJokes))[k]?.flat() || []) mats.add(e); }
  if (mats.has('WATER') && s.deck && !s.deck.includes('WATER')) { mats.add('H'); mats.add('O'); }   // 물 재료는 H₂O를 만들어서 씀
  return mats;
}
function favAction(s, filled, mats) {
  if (!mats.size) return null;
  const on = {}; for (const c of filled) on[c.sl.key] = (on[c.sl.key] || 0) + 1;
  const made = craftable(s).filter(c => c.type !== 'mega' && c.type !== 'fusion'), fus = s.autoFav.some(k => FUSIONS.some(f => f.key === k)) ? fusionCraft(s) : [];
  const can = [...made, ...fus].filter(c => c.lv >= CFG.MAX_LV && s.autoFav.includes(c.recipe.key))
    .sort((a, b) => (on[a.recipe.key] || 0) - (on[b.recipe.key] || 0) || s.autoFav.indexOf(a.recipe.key) - s.autoFav.indexOf(b.recipe.key));
  if (can.length) return { gain: 1e9, run: () => combine(s, can[0].list), msg: `즐겨찾기 조합: ${can[0].recipe.label}`, cat: true };
  if (mats.has('WATER') && s.deck && !s.deck.includes('WATER') && !filled.some(c => ingKey(c.sl) === 'WATER')) {   // v2.193.0 물이 드는 즐겨찾기: 필드에 물이 없으면 H₂O를 먼저
    const w = made.find(c => c.recipe.key === 'H2O' && c.lv >= CFG.MAX_LV); if (w) return { gain: 1e9, run: () => combine(s, w.list), msg: '즐겨찾기 재료: H₂O', cat: true };
  }
  let best = null;   // 겹쳐서 가장 높은 레벨이 되는 재료 쌍부터 (뒤쪽 슬라임을 앞쪽으로)
  for (const a of filled) for (const b of filled) {
    const lv = Math.min(CFG.MAX_LV, a.sl.lv + b.sl.lv);
    if (a.idx >= b.idx || a.sl.key !== b.sl.key || cantStack(s, a.sl.lv, b.sl.lv) || !mats.has(ingKey(a.sl))) continue;
    if (!best || lv > best.lv) best = { lv, a, b };
  }
  return best ? { gain: 1e8, run: () => moveSlime(s, best.b, best.a), msg: `⭐재료 ${best.a.sl.label} 겹치기 Lv${best.lv}` } : null;
}
function bestAutoAction(s) {
  const foes = roundFoes(s), V = (sl, idx) => slimeValue(s, sl, foes) * posW(idx);
  const cells = [];
  for (const [i, [x, y]] of PATH.entries()) { const sl = s.cells[0][y][x]; cells.push({ x, y, z: 0, idx: i, sl }); }
  const filled = cells.filter(c => c.sl), empty = cells.filter(c => !c.sl);
  const mats = favMats(s), noCombo = s.autoNoCombo || favOnly(s);   // v2.185.0 탑 시즌도 즐겨찾기만 (v2.173.0에는 나머지 조합도 만들었음)
  { const f = favAction(s, filled, mats); if (f) return f; }
  let best = null;
  const offer = (gain, run, msg, cat = false) => { if (gain > 0.5 && (!best || gain > best.gain)) best = { gain, run, msg, cat }; };   // cat: 촉매를 쓰는 행동
  const levelUp = (sl, add) => { const c = { ...sl, lv: Math.min(CFG.MAX_LV, sl.lv + add), maxhp: 0 }; recalc(c); return c; };

  // 1) 덱 카드: 같은 슬라임 위에 겹치기(가장 앞쪽 우선) 또는 빈칸 중 가장 앞쪽에 배치
  s.queue.forEach((q, qi) => {
    for (const c of filled) if (c.sl.kind === 'element' && c.sl.key === q.sym && c.sl.lv < CFG.MAX_LV)
      offer(V(levelUp(c.sl, 1), c.idx) - V(c.sl, c.idx) + 0.3, () => placeFromQueue(s, s.queue.findIndex(v => v.id === q.id), c.x, c.y, 0), `덱 ${q.sym} → 겹치기`);
    if (empty.length && slimeCount(s) < CFG.CAP) { const c = empty[0]; const tmp = makeElement(s, q.sym);
      offer(V(tmp, c.idx), () => placeFromQueue(s, s.queue.findIndex(v => v.id === q.id), c.x, c.y, 0), `덱 ${q.sym} 배치`); }
  });
  // 2) 필드 겹치기: 뒤쪽 슬라임을 앞쪽 같은 슬라임 위로
  for (const a of filled) for (const b of filled) {
    if (a === b || a.idx > b.idx || a.sl.key !== b.sl.key || cantStack(s, a.sl.lv, b.sl.lv)) continue;
    if (!['element', 'compound', 'fusion', 'joke'].includes(a.sl.kind)) continue;
    const g0 = V(levelUp(a.sl, b.sl.lv), a.idx) - V(a.sl, a.idx) - V(b.sl, b.idx) + refillValue(s) * posW(b.idx);
    const mergeFirst = s.autoMergeOnly || s.autoNoMega || noCombo;   // v2.77.0 메가 · 조합 중 하나라도 끄면 겹치기 최우선
    offer(mergeFirst ? Math.max(g0, 1) : g0,   // v2.42.3 겹치기 전용: 같은 슬라임은 항상 겹침
      () => moveSlime(s, b, a), `${a.sl.label} 겹치기 Lv${Math.min(CFG.MAX_LV, a.sl.lv + b.sl.lv)}`);
  }
  if (s.autoMergeOnly || (s.autoNoMega && noCombo)) return best;   // 겹치기만: 배치 · 같은 슬라임 겹치기만 (조합 · 메가는 직접)
  if ((s.autoNoMega || noCombo) && best) return best;   // v2.77.0 메가만 / 조합만: 배치 · 겹치기를 먼저 끝낸 뒤
  // 3) 조합 (촉매 1개): 결과 가치 - 재료 가치 + 빈칸 재충전. 결과는 재료 중 가장 앞쪽 칸에 생긴다
  if (s.catalysts > keepCat(s, false) && !noCombo) {   // v2.77.0 자동 설정: 조합 끔이면 건너뜀
    const els = filled.filter(c => ingKey(c.sl) && !(s.megaFirst && c.sl.kind === 'element' && c.sl.lv >= CFG.MAX_LV));   // 메가 우선: Lv5 원소는 조합 재료로 쓰지 않음
    const tryList = list => {
      list.sort((p, q) => p.idx - q.idx);
      const h = recipeHint(s, list); if (!['joke', 'match', 'fusion'].includes(h.state)) return;
      const lv = Math.min(CFG.MAX_LV, Math.ceil(list.reduce((a, c) => a + c.sl.lv, 0) / list.length));
      if (towerAuto(s) && lv < CFG.MAX_LV) return;
      const res = h.state === 'joke' ? makeJoke(s, h.joke, lv) : h.state === 'match' ? makeCompound(s, h.recipe, lv) : makeFusion(s, h.fusion, lv);
      let gain = V(res, list[0].idx) - list.reduce((a, c) => a + V(c.sl, c.idx), 0) + refillValue(s) * list.slice(1).reduce((a, c) => a + posW(c.idx), 0);
      if (h.state === 'joke' && h.joke.onCreate) gain += (h.joke.onCreate.baseHp || 0) * 2 + (h.joke.onCreate.catalysts || 0) * 3;
      const label = res.label;
      offer(gain, () => combine(s, list.map(({ x, y, z }) => ({ x, y, z }))), `자동 조합: ${label}`, true);
    };
    // 3-1) 정해진 재료가 있는 족보(비밀·화학): 원소별로 레벨 높은 순 후보에서 필요 수만큼
    for (const r of [...JOKES.filter(j => jokeKnown(s, j.key)), ...RECIPES]) {   // v2.38.0 보유한 비밀 레시피만
      const pick = []; let okAll = true;
      for (const [k, n] of Object.entries(r.need)) {
        const cand = els.filter(c => ingKey(c.sl) === k && !pick.includes(c)).sort((p, q) => q.sl.lv - p.sl.lv || p.idx - q.idx);
        if (cand.length < n) { okAll = false; break; } pick.push(...cand.slice(0, n));
      }
      if (!okAll) continue;
      tryList(pick);
    }
    // 3-2) 속성 합성: 서로 다른 속성 2마리의 모든 쌍
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++)
      if (ingAttr(els[i].sl) !== ingAttr(els[j].sl)) tryList([els[i], els[j]]);
  }
  // 4) 메가: Lv5 같은 원소 3개 (가장 앞쪽 3개), 조합 슬라임은 동시에 1마리까지
  //    메가 우선(s.megaFirst): 만들 수 있으면 다른 행동보다 먼저
  if ((s.round >= CFG.MEGA_ROUND || s.tower) && !s.autoNoMega) {   // v2.77.0 자동 설정: 메가 끔이면 건너뜀
    if (s.megaFirst) { const m = megaCandidate(s, filled); if (m) return { gain: 1e9, run: () => makeMega(s, m.list), msg: `메가 우선: ${m.key}` }; }
    const by = {};
    for (const c of filled) if (c.sl.lv === CFG.MAX_LV && (c.sl.kind === 'element' || isComboMegaable(c.sl)) && megaAllowed(s, c.sl.key, c.sl.kind !== 'element')) (by[c.sl.key] ||= []).push(c);
    for (const k in by) if (by[k].length >= megaNeed(s, by[k][0].sl.kind)) {
      const three = by[k].slice(0, megaNeed(s, by[k][0].sl.kind));
      offer(three.reduce((a, c) => a + V(c.sl, c.idx), 0) * 0.8 + refillValue(s) * three.length, () => makeMega(s, three.map(({ x, y, z }) => ({ x, y, z }))), `메가 ${k}`);
    }
  }
  return best;
}

// 메가 후보: Lv5 같은 슬라임 3개 (원소, 또는 조합 메가 가능 슬라임 · 조합 메가는 동시에 1마리까지)
function megaCandidate(s, filled) {
  const by = {};
  for (const c of filled) if (c.sl.lv === CFG.MAX_LV && (c.sl.kind === 'element' || isComboMegaable(c.sl)) && megaAllowed(s, c.sl.key, c.sl.kind !== 'element')) (by[c.sl.key] ||= []).push(c);
  for (const k in by) if (by[k].length >= megaNeed(s, by[k][0].sl.kind)) return { key: k, list: by[k].slice(0, megaNeed(s, by[k][0].sl.kind)).map(({ x, y, z }) => ({ x, y, z })) };
  return null;
}
// 한 번 호출에 최대 maxActions번, 이득이 있는 행동이 없을 때까지 실행. 실행한 행동 결과 목록 반환
// 탱커 레이드 자동: 필드 슬라임 중 강한 것부터 3×3 전장의 빈칸으로 올림 (전장이 가득 차면 가장 약한 것과 교체)
function tankArrange(s) {
  const pw = sl => sl.atk * (sl.lv + 1) + sl.maxhp * 0.05;
  const arena = [], shop = [];
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) { const c = s.cells[0][y][x]; (inArena(x, y) ? arena : shop).push({ x, y, z: 0, sl: c }); }
  let moved = 0;
  for (let k = 0; k < 9; k++) {
    const empty = arena.find(c => !c.sl), src = shop.filter(c => c.sl).sort((a, b) => pw(b.sl) - pw(a.sl))[0];
    if (!src) break;
    const weak = arena.filter(c => c.sl).sort((a, b) => pw(a.sl) - pw(b.sl))[0];
    const dst = empty || (weak && pw(src.sl) > pw(weak.sl) * 1.3 ? weak : null); if (!dst) break;
    const r = moveSlime(s, src, dst); if (!r.ok) break;
    const t = dst.sl; dst.sl = src.sl; src.sl = t; moved++;
  }
  return moved;
}
// v2.91.0 플레이어의 탱커 레이드 초당 딜량 (자동 플레이 기준): 3분 동안 준 피해 ÷ 시간. 시즌 2부터 다른 보스 체력 = 이 값 × 목표 시간 × 보스별 보정
export function tankDps(mods, deck, seed = 4242) {
  const s = createGame(seed, { chapter: 5, raid: 'shield', mods, deck });
  let n = 0; while (s.phase !== 'over' && s.phase !== 'won' && n++ < 6000) { autoPlay(s); step(s); }
  return Math.max(1, s.tank.dmg / CFG.RAID_TIME);
}
export function autoPlay(s, maxActions = 4) {
  const done = [];
  if (s.tank && s.phase !== 'over' && s.phase !== 'won' && tankArrange(s)) done.push({ msg: '전장 배치', joke: null });
  s.autoMode = true;                                          // 자동 모드: 보이는 층만 운용
  if (s.phase === 'over' || s.phase === 'won') return done;
  for (let k = 0; k < maxActions; k++) {
    const a = bestAutoAction(s); if (!a) break;
    const r = a.run(); if (!r || !r.ok) break;
    done.push({ msg: r.msg || a.msg, joke: r.joke || null });
    s.autoRounds.add(s.round);
  }
  return done;
}

// v2.191.0 풀오토 상점: 촉매가 없어서 다음 자동 조합을 못 하고 있는지 (판은 바꾸지 않음)
export function autoWantsCat(s) {
  const keep = keepCat(s, favOnly(s)); if (s.catalysts !== keep || s.autoNoCombo || s.phase === 'over' || s.phase === 'won') return false;   // 도핑용으로 모으는 중(keep보다 적음)에는 사지 않음
  const c = s.catalysts, id = s.nextId; s.catalysts = keep + 1;
  try { return !!bestAutoAction(s)?.cat; } finally { s.catalysts = c; s.nextId = id; }
}

export function skipPrep(s) {
  if (s.phase === 'prep') { const r = s.rest; s.prepLeft = 0; return ok(r ? '🏕 쉼터를 마치고 출발!' : '라운드 시작'); }
  return err('이미 진행 중입니다.');
}

// 골드: 기준값 x 라운드(층) 성장 x 챕터 배율 x 현자의 돌
function goldFor(s, base) {
  const prog = s.tower ? 1 + 0.2 * (CFG.ROUNDS - 1) : 1 + 0.2 * (s.round - 1);
  const chMul = s.tower ? s.ch.goldMul * Math.pow(CFG.TOWER_GOLD_GROWTH, s.round - 1) : s.ch.goldMul;
  return Math.round(base * prog * chMul * s.mods.goldMul * (s.tower ? 1 : (s.mods.diffGold || 1) * (s.mods.burnMul || 1)) * CFG.GOLD_SCALE);   // 챕터: 적응형 x 골드 버닝
}
// 무한의 탑 층별 편성: 모든 종류 섞임, 층이 오를수록 수·오우거 증가
export const TOWER_GIANT_EVERY = 4;
export function towerRound(floor) {
  const total = Math.min(60, 34 + floor), giants = Math.min(GIANT_MAX, Math.ceil(floor / TOWER_GIANT_EVERY));   // 오우거: 4층마다 1마리씩 늘어 최대 5
  const types = Object.keys(GOBLINS).filter(k => k !== 'giant' && !GOBLINS[k].boss && !GOBLINS[k].special), each = Math.floor((total - giants) / types.length);
  const row = types.map(k => [k, each]); row[0][1] += total - giants - each * types.length;
  row.push(['giant', giants]);
  return row;
}

// ---------- 고블린 ----------
// 챕터 (v2.10.0): 1~9라운드는 기본 (1초 1마리 · 칸당 1마리 · 오우거·폭식 없음 · 물량 x1)
//   X-5: 중간 보스 고블린 왕 · X-10: 오우거 / 폭식 / 군단 / 물량 2배 중 하나가 랜덤 이벤트로 등장
// 무한의 탑: 10층마다 한 단계씩 (1~10층 기본 · 11층~ 군단 · 41층~ 물량 x2)
// 보스는 해당 라운드(층)에만 1마리: 중간 보스 = 고블린 왕, 보스 = 오우거·폭식
//   챕터 X-5 고블린 왕 · X-10 이벤트가 오우거/폭식이면 그 보스 1마리 · 탑 10층 왕 → 20층 오우거 → 30층 폭식 → 40층 왕 … 반복
export const STAGE_MAX = 4, MID_BOSS_ROUND = 5;
export const TOWER_STAGE_FLOORS = 10;
export const towerStage = floor => Math.min(STAGE_MAX, Math.floor((floor - 1) / TOWER_STAGE_FLOORS));
export const EVENTS = ['ogre', 'glutton', 'shield', 'horde', 'double'];   // v2.134.0 철벽 방패 이벤트 추가
export const BOSS_INFO = {
  king: { icon: '👑', name: '고블린 왕', rank: '중간 보스' },
  giant: { icon: '🪓', name: '오우거', rank: '보스' },
  glutton: { icon: '😋', name: '폭식 고블린', rank: '보스' },
  shield: { icon: '🛡', name: '철벽 방패 고블린', rank: '보스' },   // v2.88.0 레이드 · v2.132.0 탑 40·80…층
};
export const TOWER_BOSSES = ['king', 'shield', 'giant', 'glutton'];   // v2.134.0 10 왕 · 20 철벽 방패 · 30 오우거 · 40 폭식 순환
// 무한의 탑 랜덤 필드 효과: 5층 단위로 바뀜 (1~4층 · 5~9층 · 10~14층 …), 바뀌는 층(1·5·10·15…)에서만 알림
//  shown: 플레이어 쪽 약화(−)만 알림·표시 · 고블린 쪽 강화(+)는 알리지 않음 (몰래 적용)
export const TOWER_DEBUFFS = {
  attrDown: { icon: '🌀', name: '속성 약화', shown: true, desc: a => `${ATTRS[a].icon}${ATTRS[a].label} 슬라임 공격 −40%` },
  slowDrop: { icon: '⏳', name: '보급 지연', shown: true, desc: () => '슬라임 지급 간격 1.5배' },
  gobHp: { icon: '❤', name: '고블린 강인함', shown: false, desc: () => '고블린 체력 +30%' },
  gobAtk: { icon: '🗡', name: '고블린 광폭화', shown: false, desc: () => '고블린 공격 +30%' },
  gobDef: { icon: '🛡', name: '고블린 철갑', shown: false, desc: () => '고블린 방어 +3' },
};
export const DEBUFF_FLOORS = 5;
export const debuffBlock = floor => (floor < DEBUFF_FLOORS ? 0 : Math.floor(floor / DEBUFF_FLOORS));
export const debuffShown = d => !!(d && TOWER_DEBUFFS[d.k]?.shown);
// 플레이어에게 보여 줄 문구 (고블린 강화는 빈 문자열)
export const debuffText = d => (debuffShown(d) ? `${TOWER_DEBUFFS[d.k].icon} ${TOWER_DEBUFFS[d.k].name}: ${TOWER_DEBUFFS[d.k].desc(d.attr)}` : '');
const dbf = (s, k) => !!(s.tower && s.debuff && s.debuff.k === k);
export const towerBossOf = floor => (floor % TOWER_STAGE_FLOORS === 0 ? TOWER_BOSSES[(floor / TOWER_STAGE_FLOORS - 1) % TOWER_BOSSES.length] : null);
export const EVENT_INFO = {
  ogre: { icon: '🪓', name: '오우거', msg: '오우거 등장! 모든 슬라임과 싸우는 거인' },
  glutton: { icon: '😋', name: '폭식 고블린', msg: '폭식 고블린 등장! Lv2 이하 슬라임을 먹어 치웁니다' },
  shield: { icon: '🛡', name: '철벽 방패 고블린', msg: '철벽 방패 고블린 등장! 방어가 매우 높은 보스' },
  horde: { icon: '⚔', name: '군단', msg: '군단! 1초에 3마리, 한 칸에 3마리씩 몰려옵니다' },
  double: { icon: '📈', name: '물량 2배', msg: '물량 2배! 이번 라운드 고블린 수가 2배' },
};
// 이번 라운드(층)에 켜진 특수 요소
export function feat(s) {
  if (s.tower) { const st = towerStage(s.round); return { horde: st >= 1, double: st >= 4 }; }
  const e = s.round === CFG.ROUNDS ? s.event : null;
  return { horde: e === 'horde', double: e === 'double' };
}
export const surfaceCap = s => (feat(s).horde ? CFG.SURFACE_CAP : 1);
const spawnPerTick = s => (feat(s).horde ? CFG.SPAWN_PER_TICK : 1);
function buildSpawn(s, round) {
  if (s.raid) return [s.raid];                        // 레이드: 보스 1마리만
  const f = feat(s), base = s.tower ? towerRound(round) : s.ch.rounds[(s.intro ? Math.min(round, s.ch.rounds.length) : round) - 1];
  // 편성표의 오우거는 빼고 폭식은 같은 수의 일반 고블린으로 (보스는 아래에서 해당 라운드에만 1마리)
  const table = base.filter(([t]) => t !== 'giant').map(([t, n]) => [t === 'glutton' ? 'normal' : t, n]);
  // 보스(고블린 왕·오우거·폭식)나 군단이 나오는 라운드는 미니언(일반 무리)을 절반으로 (v2.16.0: 동시에 몰리면 막을 수 없음)
  const heavy = (s.bossRound === round && !!s.boss) || (!s.tower && round === CFG.ROUNDS && s.event === 'horde');
  const mul = (f.double ? CFG.SPAWN_COUNT_MUL : 1) * (heavy ? CFG.BOSS_MINION_MUL : 1);   // 물량 배율 (보스 제외)
  const groups = table.map(([t, n]) => Array(n > 0 ? Math.max(1, Math.round(n * mul)) : 0).fill(t));
  const out = []; let more = true;
  while (more) { more = false; for (const g of groups) if (g.length) { out.push(g.shift()); more = true; } }
  // 보스·중간 보스: 준비 단계에서 정한 1마리를 무리 한가운데에
  if (s.bossRound === round && s.boss && s.tower && BOSS_INFO[s.boss].rank === '보스') return [s.boss];   // 탑 보스 층(오우거·폭식)은 보스 혼자
  // 공성 고블린 (탑 40층부터): 필드의 메가 수만큼 무리 사이에 섞여 등장 (메가를 쌓을수록 많이 옴)
  if (s.tower && round >= CFG.SIEGE_FROM) {
    const n = Math.min(CFG.SIEGE_MAX, Math.round(s.megas.filter(m => m.hp > 0).length * (heavy ? CFG.BOSS_MINION_MUL : 1)));
    for (let i = 0; i < n; i++) out.splice(Math.floor(((i + 1) * out.length) / (n + 1)), 0, 'siege');
  }
  if (s.bossRound === round && s.boss) {
    out.splice(Math.floor(out.length / 2), 0, s.boss);
  }
  return out;
}

export const __putJokeForTest = (s, key, x, y, lv = CFG.MAX_LV) => { const j = JOKES.find(q => q.key === key); if (!j || s.cells[0][y][x]) return null; const sl = makeJoke(s, j, lv); s.cells[0][y][x] = sl; return sl; };   // 테스트 · 측정용
export const __putAnyForTest = (s, key, x, y, lv = CFG.MAX_LV) => {   // 측정용 (tools/trait_sim.mjs): 원소 · 화학 · 속성 합성 · 비밀 족보 어느 슬라임이든 한 칸에 놓는다
  if (s.cells[0][y][x]) return null;
  const el = ELEMENTS.find(e => e.sym === key), rc = RECIPES.find(r => r.key === key), fu = FUSIONS.find(f => f.key === key), jk = JOKES.find(j => j.key === key);
  const sl = el ? makeElement(s, el.sym, lv) : rc ? makeCompound(s, rc, lv) : fu ? makeFusion(s, fu, lv) : jk ? makeJoke(s, jk, lv) : null;
  if (sl) s.cells[0][y][x] = sl; return sl;
};
export const __removeSlimeForTest = (s, sl) => removeSlime(s, sl);   // 테스트용
export const __megaDownForTest = (s, m) => megaDown(s, m);   // 테스트용
export const __pitCellsForTest = s => pitMegaCells(s);   // 테스트용
export const __makeElementForTest = (s, sym, lv = 1) => { const sl = makeElement(s, sym); sl.lv = lv; recalc(sl); return sl; };   // 테스트용
export const __makeGoblinForTest = (s, type) => makeGoblin(s, type);   // 테스트용
// v2.189.0 레이드 보스 체력 (시즌 2~): 탱커 레이드 1등 기준. 딜이 낮으면 체력도 줄지만 딜보다 덜 줄어, 강한 순서대로 빨리 잡는다
export function raidTopHp(type, dps) {
  const T = CFG.RAID_TOP, d = Math.max(1, +dps || 1);
  return Math.max(1, Math.round(T.hp[type] * Math.pow(Math.max(d, T.low) / T.dps, T.exp) * Math.min(1, d / T.low)));
}
function makeGoblin(s, type) {
  const d = GOBLINS[type], r = s.tower ? CFG.ROUNDS - 1 : s.round - 1;
  // 챕터 배율은 라운드가 갈수록 커진다: 1라운드 30% 적용 -> 10라운드 100% (초반 붕괴 방지)
  const ramp = 0.3 + 0.7 * (r / (CFG.ROUNDS - 1));
  const towerMul = s.tower ? Math.pow(CFG.TOWER_GROWTH, Math.min(s.round, CFG.TOWER_STEEP_FROM) - 1) * Math.pow(CFG.TOWER_GROWTH_STEEP, Math.max(0, s.round - CFG.TOWER_STEEP_FROM)) : 1; // 무한의 탑: 층마다 성장 (100층 이후 더 가파름)
  let hpMul = (1 + (s.ch.hpMul - 1) * ramp) * towerMul, atkMul = (1 + (s.ch.atkMul - 1) * ramp) * Math.pow(towerMul, CFG.TOWER_ATK_EXP ?? 0.5);
  // 오우거(chAnchor): 챕터 1 배율을 기준점으로 나눈다 -> 챕터 1에서는 항상 기본 능력치(Lv5 약 5마리로 막힘),
  // 챕터 2~5는 챕터 1 대비 배율만큼만 강해진다. 챕터 밸런스를 다시 맞춰도 오우거 세기가 흔들리지 않음
  if (d.chAnchor && !s.tower && !s.ch.floorEq) { hpMul = 1; atkMul = 1; }   // 챕터 6~10(floorEq)에서는 오우거도 챕터 배율 적용   // v2.9.2: 오우거는 챕터 배율 없이 고정 능력치 (라운드 성장·적응형만)
  if (!s.tower) { hpMul *= s.mods.diffHp || 1; atkMul *= s.mods.diffAtk || 1; } // 적응형 난이도 (플레이어 전투력 비례)
  if (s.tower && TOWER_BOSSES.includes(type) && s.round > CFG.TOWER_BOSS_LATE_FROM) hpMul *= 1 + (s.round - CFG.TOWER_BOSS_LATE_FROM) / CFG.TOWER_BOSS_LATE_STEP;   // v2.135.0 후반 탑 보스 체력 증가
  if (s.tower && type === 'king') { hpMul *= CFG.TOWER_KING_HP; atkMul *= CFG.TOWER_KING_ATK; }   // 탑 중간 보스 강화
  if (s.tower && CFG.TOWER_BOSS_HP[type]) hpMul *= CFG.TOWER_BOSS_HP[type];
  if (s.raid && type === s.raid) hpMul *= (CFG.RAID_HP_MUL[type] || 3) * (s.raidHp || 1);   // 레이드 보스 체력 ×3 × 전투력 보정   // 탑 보스(오우거·폭식) 체력 보정: 처치율 약 30% (v2.22.0)
  if (s.chd?.comp && !s.tower && !s.raid && !(d.chAnchor && !s.ch.floorEq)) hpMul *= s.chd.comp;   // 오우거 고정 능력치 규칙은 유지   // v2.37.0 챕터 디버프 보정 (고블린 체력, 표시 안 함): 1~5챕터 승률 유지용
  if (s.ev) hpMul *= s.ev.gob;
  if (dbf(s, 'gobHp')) hpMul *= CFG.DEBUFF_GOB; if (dbf(s, 'gobAtk')) atkMul *= CFG.DEBUFF_GOB;      // 탑 디버프
  let hp = Math.round(d.hp * Math.pow(CFG.HP_GROWTH, r) * hpMul);
  if (s.raid && type === s.raid && s.raidDps > 0 && CFG.RAID_TOP.hp[type]) hp = raidTopHp(type, s.raidDps);
  return {
    id: s.nextId++, type, name: d.name, ch: d.ch, color: d.color, hp, maxhp: hp,
    atk: d.atk * (1 + CFG.ATK_GROWTH * r) * atkMul * (d.chAnchor ? 1 : CFG.GOBLIN_ATK_MUL), def: d.def + Math.floor(r / 3) + (dbf(s, 'gobDef') ? CFG.DEBUFF_DEF : 0), spd: d.spd, leak: d.leak,
    multi: d.multi || 1, range: d.range || 0, aura: !!d.aura, evade: d.evade || 0, cleanse: !!d.cleanse,
    weak: d.weak || [], resist: d.resist || [], immune: d.immune || [], heal: d.heal || 0, feast: d.feast || 0, lv5Only: !!d.lv5Only, megaStomp: !!d.megaStomp, megaMul: d.megaMul || 0, eatLv: d.eatLv || 0, stRes: d.stRes || null, atkBuff: 1,
    idx: 0, pit: false, st: {}, fights: 0, dead: false,
    atkSpd: s.raid && type === s.raid ? (s.raidSpd || 1) : 1,
    ...(s.raid && type === s.raid && type === 'glutton' ? { eatLv: CFG.RAID_GLUTTON_EAT } : {}),
    ...(s.raid && type === s.raid && type === 'king' ? { heal: CFG.RAID_KING_REGEN } : {}),   // 레이드 왕: 자체 회복을 낮추고 체력 보정이 의미 있게
    ...(s.raid && type === s.raid ? { fatigue: Math.min(d.fatigue ?? 1, CFG.RAID_FATIGUE), hold: CFG.RAID_HOLD || 0 } : {}),   // v2.33.0 레이드 보스 포획 피로 내성 (체력 보정이 의미 있도록)
  };
}

// 지표면(걷는 고블린)과 구덩이(빠진 고블린)를 따로 점유한다.
// 구덩이는 칸마다 1마리만 빠지고, 뒤따르는 고블린은 그 위를 지나 다음 칸으로 진행한다.
// 지표면 점유: 한 칸에 SURFACE_CAP마리까지 나란히 걸을 수 있다 (2칸 크기 고블린은 칸 하나를 다 차지)
const laneW = (s, g) => ((GOBLINS[g.type].size || 1) > 1 ? surfaceCap(s) : 1);
const surfaceOcc = (s, idx, add = 1) => s.goblins.reduce((n, g) => n + (!g.dead && !g.pit && g.idx === idx ? laneW(s, g) : 0), 0) + add > surfaceCap(s);
// v2.99.0 구덩이 두 층: 슬라임층(칸마다 PIT_CAP마리, 기본 1) + 메가층(메가 구역 칸 중 경로 입구에서 pitMega칸 안, 1마리).
//  메가층에 빠진 고블린(g.pl === 'm')은 칸의 슬라임이 아닌 메가만 상대한다 (메가 버프·공격 규칙은 그대로). 기본 0 = 꺼짐(기존과 동일)
const pitMegaCells = s => (s.raid ? 0 : Math.max(0, Math.floor(s.mods?.pitMega ?? CFG.PIT_MEGA ?? 0)));   // 레이드는 구덩이 확장 제외
const megaLayerOpen = (s, idx) => idx < pitMegaCells(s) && !!PATH[idx] && !!megaAt(s, PATH[idx][0], PATH[idx][1]);
function pitSlot(s, idx, self = null) {
  const dm = s.dopeOn ? CFG.DOPE_PIT : 1, cap = (CFG.PIT_CAP || 1) * dm; let sn = 0, mn = 0;
  for (const g of s.goblins) if (!g.dead && g.pit && g.idx === idx && g !== self) { if (g.pl === 'm') mn++; else sn++; }
  if (sn < cap) return 's';
  return mn < dm && megaLayerOpen(s, idx) ? 'm' : null;
}

// 준비 단계 시작 시 이번 라운드(층)의 보스·이벤트를 미리 정하고 경고 메시지
export function rollRound(s) {
  const r = s.round;
  if (s.tower) s.ult = { cnt: 0, used: {}, t: {} };   // v2.82.0 탑은 층마다 필살기 다시 사용 가능
  if (s.intro) { s.event = null; s.boss = null; s.bossRound = 0; s.bossNear = false; s.debuff = null; return; }   // v2.83.0 입문: 보스 · 이벤트 없음
  if (s.raid) { s.event = null; s.boss = s.raid; s.bossRound = r; s.bossNear = false; s.fx.push({ k: 'boss', t: 'prep', b: s.raid }); return; }
  s.event = s.tower ? null : r === CFG.ROUNDS ? EVENTS[Math.floor(s.rng() * EVENTS.length)] : s.event;
  const boss = s.tower ? towerBossOf(r) : r === MID_BOSS_ROUND ? 'king'
    : r === CFG.ROUNDS && s.event === 'ogre' ? 'giant' : r === CFG.ROUNDS && s.event === 'glutton' ? 'glutton' : r === CFG.ROUNDS && s.event === 'shield' ? 'shield' : null;
  s.boss = boss; s.bossRound = boss ? r : 0; s.bossNear = false;
  if (s.tower) {
    const blk = debuffBlock(r);
    s.debuffNew = false;
    if (!s.debuff || s.debuffBlock !== blk) {
      const keys = Object.keys(TOWER_DEBUFFS), k = keys[Math.floor(s.rng() * keys.length)], at = Object.keys(ATTRS);
      s.debuff = { k, attr: k === 'attrDown' ? at[Math.floor(s.rng() * at.length)] : null }; s.debuffBlock = blk;
      if (debuffShown(s.debuff)) {                                  // 플레이어 약화만 알림 (고블린 강화는 조용히)
        s.debuffNew = true; say(s, `탑 ${r}층부터 필드 디버프 — ${debuffText(s.debuff)}`);
        if (!boss) s.fx.push({ k: 'debuff' });
      }
    }
  } else s.debuff = null;
  const unit = s.tower ? '층' : '라운드';
  if (!s.tower && r === CFG.ROUNDS) { const e = EVENT_INFO[s.event]; say(s, `${e.icon} ${r}라운드 이벤트: ${e.msg}`); s.fx.push({ k: 'event', e: s.event }); }
  else if (boss) { const b = BOSS_INFO[boss]; say(s, `${b.icon} 경고! 이번 ${unit}에 ${b.rank} ${b.name}이(가) 나타납니다`); s.fx.push({ k: 'boss', t: 'prep', b: boss }); }
}
export const rollBoss = rollRound;
function startRound(s) {
  s.rest = false;
  for (const sl of [...allSlimes(s), ...allMegas(s)]) if (sl.rageN) sl.rageN = 0;   // v2.63.0 RAGE: 분노 누적은 라운드마다 초기화
  if (s.raid) s.raidStart = s.tick;
  s.phase = 'run'; s.evRun = s.tick; s.spawnList = buildSpawn(s, s.round);
  say(s, `라운드 ${s.round} 시작! 고블린 ${s.spawnList.length}마리`);
}

// 오우거(lv5Only): Lv1~4 슬라임에게서는 어떤 피해·효과도 받지 않는다 (메가는 예외)
// 폭식(eatLv): Lv(eatLv) 이하 슬라임에게서는 어떤 피해·효과도 받지 않는다
export const ignores = (g, sl) => !!(sl && sl.kind !== 'mega' && !sl.fx?.seeAll && ((g.lv5Only && (sl.lv || 0) < CFG.MAX_LV) || (g.eatLv && (sl.lv || 0) <= g.eatLv)));
// ↑ 폭식 고블린(eatLv): 먹을 수 있는 레벨(Lv2 이하) 슬라임의 피해·효과도 전부 무시
const stResOf = (g, name) => (g.stRes && g.stRes[name] !== undefined ? g.stRes[name] : 1); // 상태 피해 내성 (오우거 피폭 50%)

// v2.146.0 고블린 회복은 모두 여기로: 재생 차단(브로민)이 걸려 있으면 회복량이 줄어든다. 실제 회복량을 돌려준다
function gobHeal(g, v) { const amt = v * (hasSt(g, 'healcut') ? 1 - CFG.HEALCUT : 1); g.hp = Math.min(g.maxhp, g.hp + amt); return amt; }
const PLATE_DUR_KINDS = new Set(['dot', 'pct', 'slow', 'atkdown', 'defdown', 'healcut']);   // 은도금: 행동 불가(빙결 · 기절)와 부양 · 붕괴는 제외
// v2.146.0 은도금: 상하좌우 은 계열 중 가장 강한 1개만 적용 (중첩 없음)
const plateAt = (s, x, y) => (x == null ? 0 : Math.max(0, ...helpersOf(s, x, y).map(o => (o.sealed > 0 ? 0 : o.fx?.plate || 0)), ...megasNear(s, x, y).map(o => o.fx?.plate || 0)));
function plated(st, p) {
  const k = STATUS[st.name]?.kind; if (!(p > 0) || !PLATE_DUR_KINDS.has(k)) return st;
  return { ...st, dur: (st.dur || 1) + CFG.PLATE_DUR, ...(k === 'dot' ? { mul: (st.mul || 0.5) * (1 + p) } : k === 'pct' ? { pct: (st.pct || 0.01) * (1 + p) } : {}) };
}
// v2.146.0 감마 관통(코발트): GAMMA_EVERY번째 공격마다 뒤쪽(입구 방향) range칸의 고블린에게 공격력 × gamma 피해
function gammaRay(s, by, idx, range, atk, skip) {
  by.gmN = (by.gmN || 0) + 1; if (by.gmN % CFG.GAMMA_EVERY !== 0) return;
  const hit = s.goblins.filter(o => !o.dead && !skip.includes(o) && o.idx < idx && o.idx >= idx - range && !ignores(o, by));
  for (const o of hit) hurt(s, o, Math.max(1, Math.round(atk * by.fx.gamma)));
  if (hit.length) s.fx.push({ k: 'rail', idx });
}
function applyStatus(g, st, owner) {
  const def = STATUS[st.name]; if (!def) return;
  if (g.immune && g.immune.includes(st.name)) return; // 방독: 독·질식 면역
  const e = g.st[st.name] || (g.st[st.name] = { t: 0, v: 0, fresh: false });
  const m = lvMult(owner.lv > CFG.MAX_LV ? CFG.MAX_LV : owner.lv);
  let dur = st.dur || 1;
  if (st.durMul > 1) { e.c = (e.c || 0) + dur * (st.durMul - 1); const add = Math.floor(e.c + 1e-9); e.c -= add; dur += add; }   // v2.73.2 특성 강화: 지속 시간 소수점 누적
  if (def.kind !== 'decay') { e.t = Math.max(e.t, dur); e.fresh = true; }
  if (def.kind === 'dot') { e.v = Math.max(e.v, owner.atk * (st.mul || 0.5) * stResOf(g, st.name)); if (st.name === 'burn' && owner.fx?.ignite) e.ign = true; }   // v2.137.0 인(발화): 독이 걸린 고블린의 화상 추가 피해
  else if (def.kind === 'pct') { e.v = Math.max(e.v, st.pct || 0.01); e.cap = Math.max(e.cap || 0, owner.atk * CFG.PCT_CAP); }   // v2.137.0 수은: 최대 체력 비율 피해 (1틱 상한 = 공격 × PCT_CAP)
  else if (def.kind === 'decay') {
    // v2.63.0 라듐 붕괴: 표식(n)이 쌓이고, 첫 표식 후 dur초 뒤 터진다 (다시 맞아도 시간은 갱신되지 않음)
    if (!(e.n > 0)) { e.t = st.dur || 3; e.fresh = true; }
    e.n = Math.min(st.cap || 5, (e.n || 0) + 1);
    e.v = Math.max(e.v, owner.atk * (st.mul || 0.6) * (owner.rageMul || 1) * stResOf(g, st.name));
  }
  else if (def.kind === 'defdown') e.v = Math.min(st.cap || 8, e.v + (st.val || 1) * m);
}

const hasSt = (g, n) => g.st[n] && g.st[n].t > 0;
const locked = (s, g) => hasSt(g, 'freeze') || hasSt(g, 'stun') || (hasSt(g, 'slow') && s.tick % 2 === 1);

function auraOf(s, g) {
  let atk = 1, def = 0;
  for (const o of s.goblins) if (!o.dead && o.aura && o !== g && Math.abs(o.idx - g.idx) <= 2) { atk = 1.25; def = 2; break; }
  return { atk, def };
}
function effDef(s, g) {
  if (hasSt(g, 'float')) return 0;
  const a = auraOf(s, g);
  return Math.max(0, g.def + a.def - (hasSt(g, 'defdown') ? g.st.defdown.v : 0));
}

const ELITE_GOB = new Set(['captain', 'armored', 'shaman', 'siege', 'cook', 'smart']);   // v2.63.0 RARE 추가 피해 대상
const isBossGob = (s, g) => !!(g.boss || g.type === 'giant' || g.type === 'glutton' || g.type === 'king' || (s.raid && g.type === s.raid));
// v2.127.0 속성 이펙트: 슬라임 · 메가가 때릴 때 가장 앞 속성을 피해 이벤트(fx.a)에 실어 화면이 속성 이펙트를 그린다
function hurtA(s, g, dmg, aff, by) { s.atkAttr = by?.attrs?.[0] || null; hurt(s, g, dmg, aff); s.atkAttr = null; }
function hurt(s, g, dmg, aff = 1) {
  if (g.dead) return;
  if (s.ev) dmg = evHit(s, dmg, aff, isBossGob(s, g));
  if (s.ult?.t?.weaken > 0) dmg *= ULT_CFG.weakenMul;   // v2.82.0 약화 필살기
  if (g.exposeT >= s.tick) dmg *= 1 + (g.exposeAmt || 0);   // v2.102.0 노출(방파제): 슬라임 · 메가 모든 피해 증가
  g.hp -= dmg; s.fx.push({ k: 'dmg', idx: g.idx, v: Math.round(dmg), who: 'g', aff, ...(s.quiet ? { q: 1 } : {}), ...(s.atkAttr ? { a: s.atkAttr } : {}) });
  if (g.hp <= 0) {
    g.dead = true; s.kills++; s.fx.push({ k: 'kill', idx: g.idx, type: g.type });
    if (s.atkBy) { const c = (s.cs ||= { kk: {}, ek: {}, gk: {} }), k = s.atkBy; c.kk[k] = (c.kk[k] || 0) + 1; if (isBossGob(s, g) || ELITE_GOB.has(g.type)) c.ek[k] = (c.ek[k] || 0) + 1; if (g.type === 'glutton') c.gk[k] = (c.gk[k] || 0) + 1; }
    if (isBossGob(s, g) && g.idx >= PATH.length - 1) ctAdd(s, 'lastCell');   // v2.114.0 칭호 미션: 슬라임별 처치 기록
    s.gold += goldFor(s, (g.leak + 1) * (s.ult?.t?.gold > 0 ? ULT_CFG.goldMul : 1));   // v2.82.0 보너스 필살기
    if (g.type === 'giant' || g.type === 'glutton' || (g.type === 'shield' && !s.tank)) {                  // 보스 처치 보상 (v2.22.0): 골드 x20 + 💎1
      s.gold += goldFor(s, (g.leak + 1) * (CFG.BOSS_BOUNTY - 1)); s.crystals += 1;
      say(s, `🏆 ${g.name} 처치! 보상 골드 + 원소 결정 +1`); s.fx.push({ k: 'bounty', idx: g.idx });
    }
    if (g.feast) { // 요리사: 쓰러지면서 앞뒤 2칸 고블린에게 음식 -> 회복 + 공격 +20%
      for (const o of s.goblins) if (!o.dead && Math.abs(o.idx - g.idx) <= 2) {
        const v = gobHeal(o, o.maxhp * g.feast); o.atkBuff = 1.2;
        s.fx.push({ k: 'heal', idx: o.idx, v: Math.round(v) });
      }
    }
  }
}

function slimeStatus(s, sl, g, x, y, aff = 1) {
  sl.cd = (sl.cd || 0) + 1;
  const m = lvMult(Math.min(sl.lv, CFG.MAX_LV));
  const haste = x != null && (helpersOf(s, x, y).some(o => o.fx?.auraHaste) || megasNear(s, x, y).some(m => m.fx.auraHaste)) ? 1 : 0;   // v2.64.0 틱틱 시계: 효과 주기 -1 (v2.66.0 메가 포함)
  const plate = plateAt(s, x, y);
  for (let st of sl.status) {
    if (sl.cd % Math.max(1, (st.every || 1) - haste) !== 0) continue;
    const kind = STATUS[st.name].kind;
    if (kind === 'explode') {
      const crowd = sl.fx?.crowd, near = crowd ? s.goblins.filter(o => !o.dead && Math.abs(PATH[o.idx][0] - x) + Math.abs(PATH[o.idx][1] - y) <= 1).length : 0;
      const cm = crowd && near >= crowd.min ? crowd.mul : 1;   // v2.39.0 화약통: 주변에 고블린이 몰리면 폭발 피해 ×2
      st = cm > 1 ? { ...st, mul: (st.mul || 1) * cm } : st;
      if (st.name === 'chain' && x != null) { const cb = Math.min(CFG.CONDUCT_MAX, helpersOf(s, x, y).reduce((a, o) => a + (o.fx?.conduct || 0), 0) + megasNear(s, x, y).reduce((a, o) => a + (o.fx?.conduct || 0), 0)); if (cb > 0) st = { ...st, mul: (st.mul || 1) * (1 + cb) }; }   // v2.137.0 구리 전도 증폭: 이웃 구리 계열이 있으면 연쇄 위력 증가
      if (cm > 1 && sl.key === 'POWDER') ctAdd(s, 'powder3');
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = PATH.findIndex(p => p[0] === x + dx && p[1] === y + dy);
        if (ni < 0) continue;
        s.goblins.filter(o => !o.dead && o.idx === ni && !ignores(o, sl)).forEach(o => hurt(s, o, sl.atk * (st.mul || 1)));
      }
      if (!ignores(g, sl)) hurt(s, g, sl.atk * (st.mul || 1) * aff, aff);
    } else {
      if (!ignores(g, sl)) { applyStatus(g, plated(st, plate), aff === 1 ? sl : { lv: sl.lv, atk: sl.atk * aff, fx: sl.fx }); if (st.name === 'burn' && sl.key === 'TIPAN') ctAdd(s, 'panBurn'); }
      if (x != null && isCross(s, sl)) for (const o of crossGoblins(s, sl, x, y)) {   // v2.182.0 상태 효과도 상하좌우로 (정지 계열은 보스 제외 · 같은 고블린은 lockGap초에 1번)
        if (kind === 'lock' || kind === 'float') { if (isBossGob(s, o) || s.tick - (o.wlT ?? -99) < WIDE_CFG.lockGap) continue; o.wlT = s.tick; }
        applyStatus(o, plated(st, plate), sl);
      }
      if (st.aoe) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ni = PATH.findIndex(p => p[0] === x + dx && p[1] === y + dy);
          if (ni < 0) continue;
          s.goblins.filter(o => !o.dead && o.idx === ni && !ignores(o, sl)).forEach(o => hurt(s, o, sl.atk * st.aoe * stResOf(o, st.name)));
        }
      }
    }
  }
  void m;
}

// v2.33.0 레이드 패턴: 분노(체력 50% · 25% 이하 이동 · 공격 속도 ×1.5씩) + 보스별 고유 패턴
function raidPattern(s) {
  const g = s.goblins.find(o => !o.dead && o.type === s.raid); if (!g) return;
  g.spd0 ??= g.spd; g.atkSpd0 ??= g.atkSpd || 1; g.rage ??= 0;
  const lv = g.hp <= g.maxhp * CFG.RAID_RAGE[1] ? 2 : g.hp <= g.maxhp * CFG.RAID_RAGE[0] ? 1 : 0;
  if (lv > g.rage) {
    g.rage = lv; const m = Math.pow(CFG.RAID_RAGE_MUL, lv); g.spd = g.spd0 * m; g.atkSpd = g.atkSpd0 * m;
    s.fx.push({ k: 'rage', idx: g.idx, lv }); say(s, `😡 ${g.name} 분노 ${lv}단계! 이동 · 공격 속도 ×${m.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}`);
  }
  g.patT = (g.patT || 0) + 1;
  if (g.type === 'king' && g.patT % CFG.RAID_KING_EVERY === 0) {          // 호위병 소환 + 회복
    for (let i = 0; i < CFG.RAID_KING_GUARDS; i++) s.spawnList.push(CFG.RAID_KING_GUARD);
    const v = gobHeal(g, g.maxhp * CFG.RAID_KING_HEAL);
    s.fx.push({ k: 'heal', idx: g.idx, v: Math.round(v) }); say(s, `📯 고블린 왕이 호위병 ${CFG.RAID_KING_GUARDS}마리를 부르고 체력을 회복합니다!`);
  }
  if (g.type === 'giant' && g.patT % CFG.RAID_OGRE_EVERY === 0) {          // 3×3 지진: 피해 + 기절
    const [px, py] = PATH[Math.max(0, Math.min(PATH.length - 1, g.idx))];
    const gatk = g.atk * auraOf(s, g).atk * g.atkBuff; let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = px + dx, y = py + dy; if (x < 0 || y < 0 || x >= CFG.W || y >= CFG.H) continue;
      for (const t of columnSlimes(s, x, y)) {
        const d = Math.max(1, Math.round(gatk * CFG.RAID_OGRE_SPLASH - t.def)); t.hp -= d; n++;
        s.fx.push({ k: 'slimeHit', x, y, v: d });
        if (t.hp <= 0) removeSlime(s, t); else t.sealed = Math.max(t.sealed || 0, CFG.RAID_OGRE_SEAL);
      }
    }
    computeCounts(s); s.fx.push({ k: 'stomp', idx: g.idx }); say(s, `🌋 오우거 지진! 주변 3×3 슬라임 ${n}마리 ${CFG.RAID_OGRE_SEAL}초 기절`);
  }
}

// 거점 체력 = 강화 거점 체력 그대로 (v2.9.2)
function leak(s, g) {
  let d = g.leak;
  if (s.tower && !s.raid && (CFG.TOWER_BOSS_LEAK_PCT || 0) > 0 && TOWER_BOSSES.includes(g.type)) d = Math.max(d, Math.ceil(s.mods.baseHp * CFG.TOWER_BOSS_LEAK_PCT));   // v2.135.0 탑 보스를 못 잡고 거점에 닿으면 최대 거점 체력의 일정 비율 피해
  if (s.raid && g.type === s.raid) {                 // 레이드 보스는 거점에 피해를 주고 입구로 돌아가 계속 걷는다
    s.baseHp -= d; g.rev = true; g.pit = false; g.broke = {};
    s.fx.push({ k: 'leak', idx: PATH.length - 1, v: d }); say(s, `${g.name}이(가) 거점을 치고 경로를 거꾸로 되돌아갑니다! 거점 -${d}`); return;
  }
  if (s.ult?.t?.barrier > 0) { g.dead = true; s.fx.push({ k: 'block', idx: PATH.length - 1 }); return; }   // v2.82.0 방벽 필살기: 거점 피해 무효
  g.dead = true; s.baseHp -= d;
  s.fx.push({ k: 'leak', idx: PATH.length - 1, v: d });
  say(s, `${g.name} 고블린이 거점에 도달! 거점 -${d}`);
}

// v2.101.0 차단기(GATE): 주변 3×3칸을 걷는 고블린의 이동 속도 감소 (여러 개여도 가장 큰 값 하나만 · 보스 제외)
function gateSlow(s, g) {
  if (isBossGob(s, g)) return 0;
  const [px, py] = PATH[g.idx] || []; if (px == null) return 0;
  let best = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const nx = px + dx, ny = py + dy; if (nx < 0 || ny < 0 || nx >= CFG.W || ny >= CFG.H) continue;
    for (const o of columnSlimes(s, nx, ny)) if (o.fx?.gate && !(o.sealed > 0) && o.fx.gate > best) best = o.fx.gate;
  }
  for (const m of s.megas) if (m.fx?.gate && !(m.sealed > 0) && inMegaZone(m, px, py) && m.fx.gate > best) best = m.fx.gate;   // v2.103.0 메가 계승
  return Math.min(0.9, best);
}
function moveGoblin(s, g) {
  if (locked(s, g)) return;
  // 소수 속도 지원: 누적치가 1 이상일 때만 칸 이동 (초대형 0.5 = 2틱에 1칸)
  g.mv = (g.mv || 0) + g.spd * (1 - gateSlow(s, g));
  let steps = Math.floor(g.mv);
  g.mv -= steps;
  while (steps-- > 0) {
    // v2.31.1 레이드: 거점에 닿은 보스는 경로를 거꾸로 되돌아가고(g.rev), 입구에 닿으면 다시 거점 방향으로
    if (g.rev && g.idx <= 0) { g.rev = false; g.broke = {}; }   // 방향이 바뀌면 다시 붙잡힐 수 있음
    const ni = g.idx + (g.rev ? -1 : 1);
    if (ni >= PATH.length) { leak(s, g); return; }
    if (surfaceOcc(s, ni, laneW(s, g))) break;
    g.idx = ni;
    const [x, y] = PATH[ni];
    const slot = trapAt(s, x, y) && !g.broke?.[ni] ? pitSlot(s, ni, g) : null;
    if (slot) {
      if (g.evade > 0 && !columnSlimes(s, x, y).some(c => c.fx?.seeAll)) { g.evade--; continue; }   // 스스슥: 회피 무시
      if (g.eatLv) { const top = columnSlimes(s, x, y)[0]; if (top && (top.lv || 0) <= g.eatLv) { eatSlime(s, g, top); if (!trapAt(s, x, y)) continue; } }
      if (g.lv5Only && !megaAt(s, x, y) && (columnSlimes(s, x, y)[0]?.lv || 0) < CFG.MAX_LV) { stompBy(s, g, x, y); if (g.dead) return; continue; }
      g.pit = true; g.pl = slot; s.fx.push({ k: 'fall', idx: ni }); break;
    }
  }
}

// 폭식 고블린: Lv(eatLv) 이하 슬라임을 통째로 먹고 체력을 회복한 뒤 계속 걷는다 (메가는 먹지 않음)
function eatSlime(s, g, sl) {
  removeSlime(s, sl); computeCounts(s);
  // 먹을 때마다 최대 체력 +10% (기본 체력의 최대 +50%까지), 그다음 회복
  g.base0 ??= g.maxhp;
  const grow = Math.min(g.base0 * CFG.GLUTTON_GROW_MAX, g.base0 * CFG.GLUTTON_GROW), room = g.base0 * (1 + CFG.GLUTTON_GROW_MAX) - g.maxhp;
  if (room > 0) { const add = Math.min(grow, room); g.maxhp += add; g.hp += add; }
  const heal = gobHeal(g, g.maxhp * (s.raid ? CFG.RAID_GLUTTON_HEAL : CFG.GLUTTON_HEAL));
  s.fx.push({ k: 'eat', idx: g.idx }, { k: 'heal', idx: g.idx, v: Math.round(heal) });
  if (!g.ateSaid) { g.ateSaid = true; say(s, `😋 폭식 고블린이 ${sl.label} 슬라임(Lv${sl.lv})을 먹어 치웠습니다!`); }
}

// 오우거: Lv1~4 슬라임 칸은 갇히지 않고 밟고 지나간다. 슬라임이 한 번 공격하고, 오우거는 툭 치고(GIANT_TAP) 계속 걷는다
function stompBy(s, g, x, y) {
  // 오우거: Lv1~4 슬라임 칸은 갇히지 않고 밟고 지나간다. 슬라임은 오우거에게 피해를 주지 못하고, 오우거는 툭 치고(GIANT_TAP) 계속 걷는다
  const top = columnSlimes(s, x, y)[0]; if (!top) return;
  const d = Math.max(1, Math.round(g.atk * CFG.GIANT_TAP * auraOf(s, g).atk * g.atkBuff - top.def));
  top.hp -= d; s.fx.push({ k: 'dmg', idx: g.idx, v: d, who: 's' }, { k: 'stomp', idx: g.idx });
  if (top.hp <= 0) { removeSlime(s, top); say(s, `${top.label} 슬라임이 오우거에게 밟혔습니다.`); }
  computeCounts(s);
}

const hitsOf = (s, fx) => (fx.hits || 1) * Math.max(s.ult?.t?.haste > 0 ? ULT_CFG.hasteMul : 1, s.dopeOn ? CFG.DOPE_HITS : 1);   // v2.147.0 도핑과 가속은 큰 쪽만 적용   // v2.82.0 가속 필살기
// v2.64.0 티타늄 방어 효과: 슬라임이 받는 피해 (무적 · 회피 · 피해 감소 · 반사). 0 = 막음
const fieldHasBoth = (s, a, b) => { let ha = false, hb = false; for (const sl of s.cells.flat(2)) { if (!sl) continue; if (sl.key === a) ha = true; else if (sl.key === b) hb = true; } return ha && hb; };
// v2.182.0 조합(화학 · 속성 합성, 메가 포함)은 받는 피해 감소 · 비밀 슬라임이 자신을 지키는 효과는 상하좌우 슬라임에게 WIDE_CFG.def배로 (가장 센 것 하나, 메가 제외)
const isComboSl = o => o.kind === 'compound' || o.kind === 'fusion' || (o.kind === 'mega' && !!o.combo && !wideOf(o.artKey));
const sharedDef = (s, x, y, key) => { let v = 0; for (const o of neighborSlimes(s, x, y)) if (o.kind === 'joke' && !(o.sealed > 0) && o.fx?.[key] > v) v = o.fx[key]; return v * WIDE_CFG.def; };
function hitSlime(s, g, t, raw, ranged = false) {
  if (!s.wideOff && isComboSl(t)) raw *= 1 - CFG.COMBO_GUARD;
  if (s.ev) raw *= evTaken(s, t);
  const at = t.kind !== 'mega' && !s.wideOff ? posOfSlime(s, t) : null;
  const f = t.fx || {};
  if (f.invuln && s.tick % f.invuln.every < f.invuln.dur) { s.fx.push({ k: 'block', idx: g.idx }); if (t.key === 'TINCAN' && isBossGob(s, g)) ctAdd(s, 'canBoss'); return 0; }
  if (f.dodge && s.rng() < f.dodge) { s.fx.push({ k: 'block', idx: g.idx }); return 0; }
  const th = Math.max((ranged && f.thornsRanged) || f.thorns || 0, at ? sharedDef(s, at.x, at.y, 'thorns') : 0);
  if (th && !g.dead) {
    if (t.key === 'TIFOIL' && ranged && f.thornsRanged) ctAdd(s, 'foilRanged');
    if ((t.key === 'TIFOIL' || t.key === 'TIPAN') && fieldHasBoth(s, 'TIFOIL', 'TIPAN')) ctAdd(s, 'reflectBoth');
    const prev = s.atkBy; s.atkBy = typeof t.key === 'string' && /^[\w+-]{1,14}$/.test(t.key) ? 'R_' + t.key : null;   // 반사로 잡은 적은 R_키 로 기록
    hurt(s, g, raw * th); s.atkBy = prev;
  }
  let dmg = Math.max(1, Math.round(raw * (1 - Math.max(f.guard || 0, at ? sharedDef(s, at.x, at.y, 'guard') : 0)) - t.def));
  if (f.purify && dmg > 1) {   // v2.96.0 세정(오존수): 받는 피해의 일부를 치유로 변환 → 주변(상하좌우) 슬라임에게 분배
    let pos = null; for (let z = 0; z < CFG.D && !pos; z++) for (let y = 0; y < CFG.H && !pos; y++) for (let x = 0; x < CFG.W; x++) if (s.cells[z][y][x] === t) { pos = { x, y }; break; }
    if (pos) {
      const conv = Math.floor(dmg * f.purify), near = helpedBy(s, t, pos.x, pos.y).filter(o => o !== t && o.hp < o.maxhp);
      if (conv > 0) { dmg -= conv; if (near.length) { const each = conv / near.length; for (const o of near) o.hp = Math.min(o.maxhp, o.hp + each); } }
    }
  }
  if (dmg > 1 && !f.share) {   // v2.101.0 분담(콘크리트): 주변(상하좌우) 콘크리트가 받는 피해의 일부를 대신 받는다
    const pos = posOfSlime(s, t);
    const sh = pos && t.kind !== 'mega' ? (helpersOf(s, pos.x, pos.y).find(o => o !== t && o.fx?.share && o.hp > 0) || megaFxAt(s, pos.x, pos.y, 'share')) : null;
    if (sh) {
      const part = Math.min(dmg - 1, Math.floor(dmg * sh.fx.share));
      if (part > 0) { dmg -= part; sh.hp -= part; if (sh.hp <= 0) { if (sh.kind === 'mega') megaDown(s, sh); else if (removeSlime(s, sh)) say(s, `${sh.label} 슬라임이 쓰러졌습니다.`); } }
    }
  }
  if (dmg > 0) s.hitRd = true;
  return dmg;
}
const rowSlimes = (s, y) => { const out = []; for (let z = 0; z < CFG.D; z++) for (let x = 0; x < CFG.W; x++) if (s.cells[z][y][x]) out.push(s.cells[z][y][x]); return out; };

// v2.182.0 비밀 슬라임 범위 공격: 기본 공격의 mul배가 상하좌우 칸의 고블린에게도 들어간다 (방어 · 상성은 맞는 고블린 기준, 피해 숫자는 띄우지 않음)
function crossHit(s, by, atk, x, y) {
  s.quiet = true; s.atkAttr = by.attrs?.[0] || null;
  for (const o of crossGoblins(s, by, x, y)) hurt(s, o, Math.max(1, Math.round((atk * affinity(by, o) - (by.pierce ? 0 : effDef(s, o))) * WIDE_CFG.mul)));
  s.quiet = false; s.atkAttr = null;
}
function fight(s, g, x, y) {
  const col = columnSlimes(s, x, y);
  const row = rowSlimes(s, y);
  const mega = megaAt(s, x, y);
  g.fights++;
  // 포획 피로: 갇힌 지 TRAP_FATIGUE_AFTER초가 지나면 매초 최대 체력의 1%, 2%, 3%...씩 고정 피해
  // (회복·내성·빙결이 겹쳐 아무도 죽지 않는 교착 상태 방지)
  g.trapT = (g.trapT || 0) + 1;
  // 초대형은 피로 내성(fatigue 배율)이 있어 슬라임 화력으로 직접 잡아야 한다
  if (g.trapT > CFG.TRAP_FATIGUE_AFTER) {
    hurt(s, g, g.maxhp * CFG.TRAP_FATIGUE_STEP * (g.trapT - CFG.TRAP_FATIGUE_AFTER) * (g.fatigue ?? GOBLINS[g.type].fatigue ?? 1));
    if (g.dead) { computeCounts(s); return; }
  }
  { const ex = [...col, ...helpersOf(s, x, y)].find(o => o.fx?.expose && !(o.sealed > 0)) || megaFxAt(s, x, y, 'expose'); if (ex) { g.exposeT = s.tick + 1; g.exposeAmt = ex.fx.expose; } }   // v2.102.0 방파제: 자기 칸과 주변 칸에 갇힌 고블린 노출
  const mLayer = g.pl === 'm' && !!mega && !CFG.PIT_M_SHARE;   // v2.99.0 메가층 고블린은 칸의 슬라임과 싸우지 않고 메가만 상대
  const top = mLayer ? null : (col[0] || null);
  // v2.99.1 PIT_SPLIT: 한 칸에 고블린 2마리가 함께 있으면 슬라임의 공격과 고블린의 반격을 각각 반반으로 나눔
  const sp = CFG.PIT_SPLIT && col.length && s.goblins.reduce((n, o) => n + (!o.dead && o.pit && o.idx === g.idx ? 1 : 0), 0) > 1 ? 0.5 : 1;
  // 슬라임(함정)이 먼저 공격
  if (top && !(top.sealed > 0) && !ignores(g, top)) {
    const b = bonus(s, top, row, x, y), aff = affinity(top, g), fx = top.fx || {};
    s.atkBy = typeof top.key === 'string' && /^[\w+-]{1,16}$/.test(top.key) ? top.key : null;
    for (let h = 0; h < hitsOf(s, fx) && !g.dead; h++) {
      let mul = 1;
      if (fx.gamble) { const gm = [0.5, 0.5, 1, 1, 1.5, 2, 4][Math.floor(s.rng() * 7)]; mul *= gm; if (top.key === 'COIN') { ctAdd(s, 'coinRoll'); if (gm === 4) ctAdd(s, 'coin4'); } }   // 코인: 떡상 · 떡락
      if (fx.focus) { if (top.focusId === g.id) top.focusN = Math.min(10, (top.focusN || 0) + 1); else { top.focusId = g.id; top.focusN = 0; } mul *= 1 + fx.focus * top.focusN; }
      if (fx.eliteDmg && (isBossGob(s, g) || ELITE_GOB.has(g.type))) mul *= 1 + fx.eliteDmg;   // v2.63.0 RARE: 정예 · 보스 추가 피해
      if (fx.rage) { const rMax = Math.round(fx.rage.max / fx.rage.step), rBefore = top.rageN || 0; top.rageN = Math.min(rMax, rBefore + 1); if (rBefore < rMax && top.rageN >= rMax && top.key === 'RAGE') ctAdd(s, 'rageMax'); top.rageMul = 1 + fx.rage.step * top.rageN; mul *= top.rageMul; }   // v2.63.0 RAGE
      const dmg = Math.max(1, Math.round((top.atk * b.atk * aff * mul - (top.pierce ? 0 : effDef(s, g))) * (s.dopeOn ? 1 : sp)));   // v2.147.0 도핑 중에는 여러 마리를 나누지 않고 온전히 공격
      hurtA(s, g, dmg, aff, top);
      if (isCross(s, top)) crossHit(s, top, top.atk * b.atk * mul * (s.dopeOn ? 1 : sp), x, y);
      if (fx.rail) {   // v2.63.0 RAIL: 경로 뒤쪽(입구 방향) 고블린 rail마리에게 관통 피해 + 붕괴 표식
        const behind = s.goblins.filter(o => !o.dead && o !== g && o.idx < g.idx && !ignores(o, top)).sort((p, q) => q.idx - p.idx).slice(0, fx.rail);
        for (const o of behind) { hurt(s, o, Math.max(1, Math.round(top.atk * b.atk * fx.railMul))); if (!o.dead) for (const st of top.status) if (st.name === 'decay') applyStatus(o, st, top); }
        if (behind.length) s.fx.push({ k: 'rail', idx: g.idx });
        if (behind.length + 1 >= 4 && top.key === 'RAIL') ctAdd(s, 'rail4');
      }
      if (!g.dead && fx.execute && !isBossGob(s, g) && g.hp / g.maxhp <= fx.execute) { hurt(s, g, g.hp + 1); ctAdd(s, 'exec'); say(s, `🎬 ${top.name}: ${g.name} 강제 종료!`); }
      if (fx.gamma) gammaRay(s, top, g.idx, CFG.GAMMA_RANGE, top.atk * b.atk * (s.dopeOn ? 1 : sp), [g]);
      if (g.dead && fx.killGold) s.gold += goldFor(s, fx.killGold);   // 코인: 처치 시 추가 골드
      if (!g.dead) slimeStatus(s, top, g, x, y, aff);
      if (!g.dead && fx.stopFast && (g.spd > 1 || g.type === 'rider')) { applyStatus(g, { name: 'stun', dur: fx.stopFast }, { lv: top.lv, atk: top.atk }); if (top.key === 'UHUH') ctAdd(s, 'stop'); }
      if (!g.dead && fx.knock && top.cd % fx.knock === 0 && !isBossGob(s, g)) { g.pit = false; g.trapT = 0; g.idx = Math.max(0, g.idx - 1); s.fx.push({ k: 'knock', idx: g.idx }); }
    }
    s.atkBy = null;
    if (top.key === 'LEAK') ctAdd(s, 'leakSelf', Math.ceil(top.maxhp * 0.05));
    if (top.key === 'U' || top.decay) top.hp -= Math.ceil(top.maxhp * 0.05);
  }
  // 고블린 반격 (일반 고블린은 공격 불가) · 레이드 보스는 공격 속도(atkSpd)만큼 여러 번 (소수점은 확률)
  const hits = (g.atkSpd || 1) > 1 ? Math.floor(g.atkSpd) + (s.rng() < g.atkSpd % 1 ? 1 : 0) : 1;
  for (let hit = 0; hit < hits; hit++)
  if (!g.dead && g.atk > 0 && !locked(s, g)) {
    const aura = auraOf(s, g).atk;
    const gatk = g.atk * aura * g.atkBuff * (hasSt(g, 'suffocate') ? 0.5 : 1) * (s.dopeOn ? CFG.DOPE_GUARD : 1);
    if (mega && g.megaStomp) {
      // 오우거 짓밟기: 메가 구역에서는 칸의 슬라임을 무시하고 메가를 직접 강타 (피해 x GIANT_STOMP_MUL)
      // 공성 고블린(megaMul): 메가 전용 공격 (충격파 없음)
      const d = hitSlime(s, g, mega, gatk * (g.megaMul || CFG.GIANT_STOMP_MUL));   // v2.66.0 메가도 방어 효과(무적·회피·감소·반사) 적용
      if (d) mega.hp -= d; s.fx.push({ k: 'dmg', idx: g.idx, v: d, who: 's' }, { k: 'stomp', idx: g.idx });
      if (!g.stompSaid) { g.stompSaid = true; say(s, g.megaMul ? `🛡 공성 고블린이 ${mega.name}을(를) 공격합니다!` : `🦶 오우거가 ${mega.name}을(를) 짓밟습니다!`); }
      // 짓밟기 충격파: 서 있는 칸 + 상하좌우의 슬라임 전부 (레벨 무관) 오우거 공격력 x GIANT_STOMP_SPLASH
      if (!g.megaMul) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const sx = x + dx, sy = y + dy; if (sx < 0 || sy < 0 || sx >= CFG.W || sy >= CFG.H) continue;
        for (const t of columnSlimes(s, sx, sy)) {
          const d2 = Math.max(1, Math.round(gatk * CFG.GIANT_STOMP_SPLASH - t.def));
          t.hp -= d2; s.fx.push({ k: 'slimeHit', x: sx, y: sy, v: d2 });
          if (t.hp <= 0 && (dx || dy)) { if (removeSlime(s, t)) say(s, `${t.label} 슬라임이 짓밟기 충격파에 쓰러졌습니다.`); } // 가운데 칸은 아래 공통 처리
        }
      }
    } else if (col.length && !mLayer) {
      const b = bonus(s, col[0], row, x, y);
      for (const t of col.slice(0, g.multi)) {
        const d0 = hitSlime(s, g, t, gatk * b.take), d = d0 && sp < 1 ? Math.max(1, Math.round(d0 * sp)) : d0;
        if (d) { t.hp -= d; s.fx.push({ k: 'dmg', idx: g.idx, v: d, who: 's' }); }
      }
      if (g.type === 'mage' && g.fights % 3 === 0) col[0].sealed = 2;
    } else if (mega) {
      const d = hitSlime(s, g, mega, gatk);
      if (d) { mega.hp -= d; s.fx.push({ k: 'dmg', idx: g.idx, v: d, who: 's' }); }
    }
  }
  for (const t of col) if (t.hp <= 0) { if (removeSlime(s, t)) say(s, `${t.label} 슬라임이 쓰러졌습니다.`); }
  if (mega && mega.hp <= 0) megaDown(s, mega);
  computeCounts(s);
}

// v2.89.0 탱커 레이드: 3×3 전장(arena)의 슬라임 · 메가가 보스를 공격, 보스는 죽지 않고 4초마다 전장 전체를 강타. 점수 = 준 피해 (hp 감소분을 매 틱 합산하고 되채움)
const inArena = (x, y) => x >= CFG.RAID_TANK_ZX && x < CFG.RAID_TANK_ZX + 3 && y >= CFG.RAID_TANK_ZY && y < CFG.RAID_TANK_ZY + 3;
function tankAct(s, g) {
  if (s.tick % CFG.RAID_TANK_MOVE_EVERY === 0 && !locked(s, g)) {   // 보스는 3×3 전장 안에서만 돌아다니며, 도착한 칸을 내려찍음
    const [cx, cy] = PATH[g.idx], opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy]).filter(([x, y]) => inArena(x, y));
    if (opts.length) {
      const [nx, ny] = opts[Math.floor(s.rng() * opts.length)]; g.idx = PATH.findIndex(p => p[0] === nx && p[1] === ny);
      const gatk = g.atk * g.atkBuff * (g.atkSpd || 1) * CFG.RAID_TANK_STOMP;
      if (CFG.RAID_TANK_HARM) for (const t of columnSlimes(s, nx, ny)) { const d = hitSlime(s, g, t, gatk); if (d) { t.hp -= d; s.fx.push({ k: 'slimeHit', x: nx, y: ny, v: d }); } if (t.hp <= 0) { removeSlime(s, t); say(s, `${t.label} 슬라임이 짓밟혔습니다.`); } }
      if (CFG.RAID_TANK_HARM) s.fx.push({ k: 'stomp', idx: g.idx }); computeCounts(s);
    }
  }
  for (let y = CFG.RAID_TANK_ZY; y < CFG.RAID_TANK_ZY + 3; y++) for (let x = CFG.RAID_TANK_ZX; x < CFG.RAID_TANK_ZX + 3; x++) {
    const top = columnSlimes(s, x, y)[0]; if (!top || top.sealed > 0 || ignores(g, top)) continue;
    { const [bx, by] = PATH[g.idx], dist = Math.abs(x - bx) + Math.abs(y - by);   // 공격 범위: all(전장 전체) · cross(보스 칸 + 상하좌우) · cell(보스가 선 칸만)
      if ((CFG.RAID_TANK_RANGE === 'cell' && dist > 0) || (CFG.RAID_TANK_RANGE === 'cross' && dist > 1)) continue; }
    const row = rowSlimes(s, y), b = bonus(s, top, row, x, y), aff = affinity(top, g), fx = top.fx || {};
    for (let h = 0; h < hitsOf(s, fx); h++) {
      let mul = 1;
      if (fx.gamble) mul *= [0.5, 0.5, 1, 1, 1.5, 2, 4][Math.floor(s.rng() * 7)];
      if (fx.focus) { if (top.focusId === g.id) top.focusN = Math.min(10, (top.focusN || 0) + 1); else { top.focusId = g.id; top.focusN = 0; } mul *= 1 + fx.focus * top.focusN; }
      if (fx.eliteDmg) mul *= 1 + fx.eliteDmg;
      if (fx.rage) { const rMax = Math.round(fx.rage.max / fx.rage.step), rBefore = top.rageN || 0; top.rageN = Math.min(rMax, rBefore + 1); if (rBefore < rMax && top.rageN >= rMax && top.key === 'RAGE') ctAdd(s, 'rageMax'); top.rageMul = 1 + fx.rage.step * top.rageN; mul *= top.rageMul; }
      hurtA(s, g, Math.max(1, Math.round(top.atk * b.atk * aff * mul - (top.pierce ? 0 : effDef(s, g)))), aff, top);
      slimeStatus(s, top, g, x, y, aff);
    }
    if (CFG.RAID_TANK_HARM && (top.key === 'U' || top.decay)) top.hp -= Math.ceil(top.maxhp * 0.05);   // 방사성 슬라임 자해: 탱커 레이드(공격 없음)에서는 없음
  }
  if (CFG.RAID_TANK_HARM && s.tick % CFG.RAID_TANK_SLAM_EVERY === 0 && !locked(s, g)) {   // 전장 강타: 슬라임 · 메가 모두 (방어 · 무적 · 회피 적용)
    const gatk = g.atk * g.atkBuff * (g.atkSpd || 1) * CFG.RAID_TANK_SLAM;
    for (let y = CFG.RAID_TANK_ZY; y < CFG.RAID_TANK_ZY + 3; y++) for (let x = CFG.RAID_TANK_ZX; x < CFG.RAID_TANK_ZX + 3; x++)
      for (const t of columnSlimes(s, x, y)) { const d = hitSlime(s, g, t, gatk); if (d) { t.hp -= d; s.fx.push({ k: 'slimeHit', x, y, v: d }); } if (t.hp <= 0) { removeSlime(s, t); say(s, `${t.label} 슬라임이 강타에 쓰러졌습니다.`); } }
    for (const m of s.megas) { const d = hitSlime(s, g, m, gatk); if (d) m.hp -= d; }
    s.megas = s.megas.filter(m => { if (m.hp > 0) return true; say(s, `${m.name}이(가) 파괴되었습니다. 다시 만들 수 있습니다.`); return false; });
    s.fx.push({ k: 'stomp', idx: g.idx });
    computeCounts(s);
  }
}
function actGoblin(s, g) {
  if (s.tank && g.type === s.raid) { tankAct(s, g); return; }
  if (g.cleanse && s.tick % 2 === 0) g.st = {};
  if (g.heal && s.tick % 2 === 0 && !locked(s, g)) { // 주술사: 앞뒤 2칸(자신 포함) 고블린 회복
    for (const o of s.goblins) if (!o.dead && o.hp < o.maxhp && Math.abs(o.idx - g.idx) <= 2) {
      const v = gobHeal(o, o.maxhp * g.heal);
      s.fx.push({ k: 'heal', idx: o.idx, v: Math.round(v) });
    }
  }
  const [x, y] = PATH[g.idx];
  if (g.pit) {
    if (!trapAt(s, x, y) || (g.pl === 'm' && !megaAt(s, x, y))) { g.pit = false; g.trapT = 0; g.pl = 's'; moveGoblin(s, g); }   // 메가가 사라진 칸의 메가층 고블린은 풀려나 계속 걷는다
    else { fight(s, g, x, y); if (!g.dead && g.hold && (g.holdT = (g.holdT || 0) + 1) >= g.hold) breakOut(s, g); }
  } else moveGoblin(s, g);
  // 궁수: 이동 후 앞 range칸의 슬라임 저격
  if (!g.dead && g.range && !g.pit) {
    for (let k = 1; k <= g.range; k++) {
      const p = PATH[g.idx + k]; if (!p) break;
      const col = columnSlimes(s, p[0], p[1]);
      if (col.length) {
        const d = hitSlime(s, g, col[0], g.atk, true);
        if (d) { col[0].hp -= d; s.fx.push({ k: 'dmg', idx: g.idx + k, v: d, who: 's' }); }
        if (col[0].hp <= 0) { if (removeSlime(s, col[0])) say(s, `${col[0].label} 슬라임이 저격당했습니다.`); }
        break;
      }
    }
  }
}

// v2.35.0 레이드 돌파: 붙잡힌 지 hold초가 지나면 빠져나와 다음 칸으로. 같은 칸은 방향이 바뀔 때까지 다시 붙잡히지 않음
function breakOut(s, g) {
  g.pit = false; g.trapT = 0; g.holdT = 0; (g.broke ||= {})[g.idx] = 1;
  s.fx.push({ k: 'break', idx: g.idx });
  if (!g.breakSaid) { g.breakSaid = true; say(s, `💨 ${g.name}이(가) 슬라임을 뿌리치고 돌파합니다! (칸마다 최대 ${g.hold}초)`); }
}

// v2.66.0 메가 특수 능력 계승: 비밀 족보 효과를 3×3 구역용으로 재설계
//  - 공격 효과(연타·도박·집중·정예·분노·처형·처치 골드·저지)는 구역 안 대상마다 적용 (분노·관통·넉백은 틱당 1회, 넉백은 선두 1마리)
//  - 폭발·연쇄 상태: 대상마다 추가 폭발 피해 (MEGA_BLAST 배율, 화약통 군집 보너스 포함)
function actMega(s, m) {
  const targets = s.goblins
    .filter(g => !g.dead && g.pit)
    .filter(g => { const [x, y] = PATH[g.idx]; return inMegaZone(m, x, y) || (isWideMega(s, m) && inMegaRim(m, x, y)); })
    .sort((a, b) => b.idx - a.idx).slice(0, CFG.MEGA_MAX_TARGETS * (s.dopeOn ? CFG.DOPE_PIT : 1));
  if (!targets.length || m.sealed > 0) return;
  m.cd++;
  const fx = m.fx || {};
  let base = 1;
  if (s.ev) base *= evAtk(s, m);
  if (fx.union) base *= 1 + fx.union * distinctKeys(s);
  if (fx.auraJoke && megaJokeNear(s, m)) base *= 1 + fx.auraJoke;
  if (fx.rage) { m.rageN = Math.min(Math.round(fx.rage.max / fx.rage.step), (m.rageN || 0) + 1); m.rageMul = 1 + fx.rage.step * m.rageN; base *= m.rageMul; }
  const haste = fx.auraHaste ? 1 : 0;
  const cm = fx.crowd && targets.length >= fx.crowd.min ? fx.crowd.mul : 1;
  if (fx.focus) { const f = {}; for (const g of targets) f[g.id] = Math.min(10, ((m.focus || {})[g.id] ?? -1) + 1); m.focus = f; }
  for (const g of targets) {
    if (g.dead) continue;
    const aff = affinity(m, g);
    for (let h = 0; h < hitsOf(s, fx) && !g.dead; h++) {
      let mul = base;
      if (fx.gamble) mul *= [0.5, 0.5, 1, 1, 1.5, 2, 4][Math.floor(s.rng() * 7)];
      if (fx.focus) mul *= 1 + fx.focus * m.focus[g.id];
      if (fx.eliteDmg && (isBossGob(s, g) || ELITE_GOB.has(g.type))) mul *= 1 + fx.eliteDmg;
      hurtA(s, g, Math.max(1, Math.round(m.atk * aff * mul - (m.pierce ? 0 : effDef(s, g)))), aff, m);
      if (!g.dead && fx.execute && !isBossGob(s, g) && g.hp / g.maxhp <= fx.execute) hurt(s, g, g.hp + 1);
      if (g.dead && fx.killGold) s.gold += goldFor(s, fx.killGold);
    }
    if (g.dead) continue;
    for (const st of m.status) {
      if (m.cd % Math.max(1, (st.every || 1) - haste) !== 0) continue;
      if (STATUS[st.name].kind === 'explode') hurt(s, g, m.atk * (st.mul || 1) * CFG.MEGA_BLAST * cm * aff, aff);
      else applyStatus(g, plated(st, fx.plate || 0), { lv: CFG.MAX_LV, atk: m.atk, fx });
      if (g.dead) break;
    }
    if (!g.dead && fx.stopFast && (g.spd > 1 || g.type === 'rider')) applyStatus(g, { name: 'stun', dur: fx.stopFast }, { lv: CFG.MAX_LV, atk: m.atk });
  }
  { const g = targets[0];   // 넉백: 구역 선두 1마리만 (구역 전체 밀어내기 방지)
    if (fx.knock && !g.dead && m.cd % fx.knock === 0 && !isBossGob(s, g)) { g.pit = false; g.trapT = 0; g.idx = Math.max(0, g.idx - 1); s.fx.push({ k: 'knock', idx: g.idx }); } }
  if (fx.gamma) gammaRay(s, m, targets[0].idx, CFG.GAMMA_RANGE + 2, m.atk * base, targets);
  if (fx.rail) {   // 관통: 구역 선두 대상 뒤쪽(입구 방향) rail마리
    const lead = targets[0];
    const behind = s.goblins.filter(o => !o.dead && !targets.includes(o) && o.idx < lead.idx).sort((p, q) => q.idx - p.idx).slice(0, fx.rail);
    for (const o of behind) { hurt(s, o, Math.max(1, Math.round(m.atk * base * fx.railMul))); if (!o.dead) for (const st of m.status) if (st.name === 'decay') applyStatus(o, st, { lv: CFG.MAX_LV, atk: m.atk }); }
    if (behind.length) s.fx.push({ k: 'rail', idx: lead.idx });
  }
}
// 메가 구역 안에 비밀 족보 슬라임이 있는지 (오호 등 auraJoke) · v2.79.0 구역 3×3 안만
function megaJokeNear(s, m) {
  for (let y = m.zy; y < m.zy + 3; y++) for (let x = m.zx; x < m.zx + 3; x++)
    if (columnSlimes(s, x, y).some(o => o.kind === 'joke')) return true;
  return false;
}
// v2.66.0 메가 보조 능력: 정화 · 플래시 · 회복 오라 · 자가 회복 (매 틱)
function megaSupport(s) {
  for (const m of s.megas) {
    const fx = m.fx || {};
    const ring = [];
    // v2.80.0 회복 오라 · 정화 범위 = 메가 구역 3×3 안 (버프와 같음)
    if (fx.cleanse || m.healAura) for (let y = m.zy; y < m.zy + 3; y++) for (let x = m.zx; x < m.zx + 3; x++) ring.push(...columnSlimes(s, x, y));
    if (fx.cleanse) { m.sealed = 0; for (const o of ring) if (o.sealed > 0) o.sealed = 0; }
    const fl = fx.flash;
    if (fl && s.phase === 'run' && !(m.sealed > 0) && (m.flashT = (m.flashT || 0) + 1) % fl.every === 0) {
      const cx = m.zx + 1, cy = m.zy + 1; let n = 0;
      for (const g of s.goblins) if (!g.dead && Math.abs(PATH[g.idx][0] - cx) + Math.abs(PATH[g.idx][1] - cy) <= fl.range + 1) { applyStatus(g, { name: 'stun', dur: fl.dur }, { lv: CFG.MAX_LV, atk: m.atk }); n++; }
      if (n) s.fx.push({ k: 'flash', x: cx, y: cy });
    }
    if (m.healAura) {
      for (const o of ring) if (o.hp < o.maxhp) o.hp = Math.min(o.maxhp, o.hp + o.maxhp * m.healAura * CFG.MEGA_HEAL_RING);
      if (m.hp < m.maxhp) m.hp = Math.min(m.maxhp, m.hp + m.maxhp * m.healAura * CFG.MEGA_SELF_HEAL);
    }
    if (fx.regen && m.hp < m.maxhp) m.hp = Math.min(m.maxhp, m.hp + m.maxhp * fx.regen * CFG.MEGA_SELF_HEAL);
  }
}

// ---------- v2.82.0 히든 슬라임 필살기 ----------
// 조건이 맞으면 매초 ULT_CFG.chance 확률로 자동 발동 (시드 난수 s.rng 사용 → 저장 · 시뮬레이션 재현). 레이드에서는 쓰지 않는다.
export const ultOf = sl => (sl && sl.kind === 'joke' ? ULT_ASSIGN[sl.key] || null : sl && sl.kind === 'mega' && sl.combo ? ULT_ASSIGN[sl.artKey] || null : null);   // v2.150.0 비밀 슬라임 메가는 도핑 일제 발동에서만 쓴다
export function ultReady(s, sl) { const u = s.ult; return !!(u && ultOf(sl) && !u.used[sl.id] && u.cnt < ULT_CFG.perRun && !s.raid); }
const nearBase = (g, n) => PATH.length - 1 - g.idx <= n;
function crowdAt(s, live, g) { return live.filter(o => Math.abs(o.idx - g.idx) <= ULT_CFG.blastRange); }
function crowdCenter(s, live) {
  let best = null, bn = 0;
  for (const g of live) { const n = crowdAt(s, live, g).length; if (n > bn) { bn = n; best = g; } }
  return best ? { g: best, n: bn } : null;
}
function ultCond(s, type, live) {
  switch (type) {
    case 'retreat': return live.some(g => !isBossGob(s, g) && nearBase(g, 2));
    case 'confuse': return live.filter(g => !isBossGob(s, g)).length >= 4;
    case 'freeze': return live.length >= 1;   // v2.126.0 거점 체력 조건 없음 (고블린이 있으면 발동)
    case 'blast': { const c = crowdCenter(s, live); return !!c && c.n >= ULT_CFG.blastMin; }
    case 'rescue': return live.length >= 1;
    case 'haste': case 'amp': return live.length >= 4;
    case 'barrier': return live.length >= 1;
    case 'weaken': return live.some(g => isBossGob(s, g) || ELITE_GOB.has(g.type));
    case 'bonus': return !s.spawnList.length;
    default: return false;
  }
}
function fireUlt(s, sl, type, live, x, y, vol = null) {   // vol = 도핑 일제 발동 묶음 (알림은 한 줄로 모음)
  const C = ULT_CFG, u = s.ult, targets = [];
  if (type === 'retreat') {
    const t = live.filter(g => !isBossGob(s, g)).sort((a, b) => b.idx - a.idx).slice(0, C.retreatN);
    for (const g of t) { targets.push(g.idx); g.idx = Math.max(0, g.idx - C.retreatBack); g.pit = false; g.trapT = 0; targets.push(g.idx); }
  } else if (type === 'confuse') {
    for (const g of live) if (!isBossGob(s, g)) { g.confuse = C.confuseSec; targets.push(g.idx); }
  } else if (type === 'freeze') {
    for (const g of live) { applyStatus(g, { name: 'freeze', dur: isBossGob(s, g) ? Math.max(1, Math.floor(C.freezeSec / 2)) : C.freezeSec }, { lv: CFG.MAX_LV, atk: 0 }); targets.push(g.idx); }
  } else if (type === 'blast') {
    const c = crowdCenter(s, live);
    for (const g of crowdAt(s, live, c.g)) { targets.push(g.idx); hurt(s, g, g.maxhp * C.blastDmg * (isBossGob(s, g) ? 0.5 : 1)); }
    targets.unshift(c.g.idx);
  } else if (type === 'rescue') {
    for (const o of [...allSlimes(s), ...allMegas(s)]) { o.hp = Math.min(o.maxhp, o.hp + o.maxhp * C.rescueHeal); o.sealed = 0; }
  } else if (type === 'haste') u.t.haste = C.hasteSec;
  else if (type === 'barrier') u.t.barrier = C.barrierSec;
  else if (type === 'weaken') u.t.weaken = C.weakenSec;
  else if (type === 'amp') sl.ampT = C.ampSec;
  else if (type === 'bonus') u.t.gold = C.goldSec;
  const T = ULT_TYPES[type];
  s.fx.push({ k: 'ult', t: type, key: sl.key, name: sl.name, x, y, idx: targets, vol });
  if (vol) vol.push(type); else say(s, `${T.icon} ${sl.name} 필살기 · ${T.name}: ${T.text}`);
}
// 필살기를 쓸 수 있는 슬라임 · 메가와 그 위치 (메가는 구역 가운데 칸)
function ultSources(s) {
  const out = [];
  for (const m of s.megas) if (ultOf(m)) out.push({ sl: m, x: m.zx + 1, y: m.zy + 1 });
  for (let z = 0; z < CFG.D; z++) for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) if (ultOf(s.cells[z][y][x])) out.push({ sl: s.cells[z][y][x], x, y });
  return out;
}
// v2.150.0 도핑 중 dopeEvery초마다 일제 발동: 확률 · 층당 횟수 제한 없이, 유형별로 하나씩, 발동 조건은 그대로
// (가속은 도핑의 공격 3배에 가려 효과가 없으므로 건너뛴다)
function dopeVolley(s) {
  if (!s.dopeOn || (CFG.DOPE_SEC - 1 - s.dopeT) % ULT_CFG.dopeEvery !== 0) return;
  const vol = [];
  for (const { sl, x, y } of ultSources(s)) {
    const type = ultOf(sl), live = s.goblins.filter(g => !g.dead);
    if (!live.length) break;
    if (type === 'haste' || vol.includes(type) || !(sl.hp > 0) || sl.sealed > 0 || !ultCond(s, type, live)) continue;
    fireUlt(s, sl, type, live, x, y, vol);
  }
  if (vol.length) say(s, `⚡ 도핑 필살기: ${vol.map(t => `${ULT_TYPES[t].icon}${ULT_TYPES[t].name}`).join(' ')}`);
}
function ultTick(s) {
  const u = s.ult || (s.ult = { cnt: 0, used: {}, t: {} });
  for (const g of s.goblins) if (!g.dead && g.confuse > 0) {   // 혼란: 가까운 고블린끼리 서로 피해 (보스는 맞지 않음)
    const o = s.goblins.filter(h => h !== g && !h.dead && !isBossGob(s, h) && Math.abs(h.idx - g.idx) <= 1).sort((a, b) => Math.abs(a.idx - g.idx) - Math.abs(b.idx - g.idx) || a.id - b.id)[0];
    if (o) hurt(s, o, o.maxhp * ULT_CFG.confuseDmg);
    g.confuse--;
  }
  if (s.phase !== 'run' || u.cnt >= ULT_CFG.perRun) return;
  const live = s.goblins.filter(g => !g.dead); if (!live.length) return;
  for (const { sl, x, y } of ultSources(s)) {
    const type = ultOf(sl);
    if (sl.kind === 'mega' || u.cnt >= ULT_CFG.perRun || u.used[sl.id] || !(sl.hp > 0) || sl.sealed > 0) continue;
    if (!ultCond(s, type, live.filter(g => !g.dead)) || s.rng() >= ULT_CFG.chance) continue;
    u.used[sl.id] = 1; u.cnt++;
    fireUlt(s, sl, type, live.filter(g => !g.dead), x, y);
  }
}
// v2.147.0 ⚡ 촉매 도핑 (탑 전투 중에만). 준비 시간에는 남은 시간이 줄지 않는다
export const dopeBaseCost = s => Math.max(1, Math.ceil(s.mods.baseHp * CFG.DOPE_BASE_PCT));   // v2.153.0 도핑 대가: 거점 체력
export function dopeCheck(s) {
  if (!s.tower) return err('도핑은 무한의 탑에서만 쓸 수 있습니다.');
  if (s.dopeT > 0) return err(`이미 도핑 중입니다. (${s.dopeT}초 남음)`);
  if (s.phase !== 'run') return err('도핑은 전투 중에만 쓸 수 있습니다.');
  if (s.catalysts < CFG.DOPE_COST) return err(`촉매가 부족합니다. (${CFG.DOPE_COST}개 필요)`);
  if (s.baseHp <= dopeBaseCost(s)) return err(`거점 체력이 부족해 도핑할 수 없습니다. (${dopeBaseCost(s)} 초과 필요)`);
  return ok('');
}
export function useDope(s) {
  const c = dopeCheck(s); if (!c.ok) return c;
  const hp = dopeBaseCost(s); s.baseHp -= hp;
  s.catalysts -= CFG.DOPE_COST; s.dopeT = CFG.DOPE_SEC; s.dopeN = (s.dopeN || 0) + 1;
  const m = `⚡ 도핑! 거점 −${hp} · 공격 ×${CFG.DOPE_HITS} · 상대 고블린 ×${CFG.DOPE_PIT}`; say(s, m);
  return { ...ok(m), hp };
}
function ultDecay(s) {
  const t = s.ult?.t; if (t) for (const k of Object.keys(t)) if (t[k] > 0) t[k]--;
  for (const sl of [...s.cells.flat(2), ...s.megas]) if (sl && sl.ampT > 0) sl.ampT--;
}

// ---------- 틱 ----------
export function step(s) {
  if (s.phase === 'over' || s.phase === 'won') return;
  s.fx = []; s.tick++;
  restFloors(s);
  s.dropAcc += 1; // 지급 속도 강화: 간격이 소수(2.5초 등)여도 누적으로 처리
  const dropEvery = s.mods.dropEvery * (s.ev?.drop || 1) * (dbf(s, 'slowDrop') ? CFG.DEBUFF_DROP : 1);   // 탑 디버프: 보급 지연
  while (s.dropAcc >= dropEvery) {
    s.dropAcc -= dropEvery; if (!addQueue(s)) say(s, '필드가 가득 차고 겹칠 슬라임이 없어 지급되지 않았습니다.');
    if (s.mods.twin > 0 && s.rng() < s.mods.twin) { addQueue(s); s.fx.push({ k: 'twin' }); }   // v2.30.0: 쌍둥이 소환
  }
  if (s.phase === 'prep') {
    s.prepLeft--; if (s.prepLeft <= 0) startRound(s);
    return;
  }
  s.dopeOn = s.dopeT > 0; if (s.dopeOn) s.dopeT--;   // v2.147.0 도핑
  computeCounts(s);
  // 스폰
  { const ki = s.boss ? s.spawnList.indexOf(s.boss) : -1; if (ki >= 0 && ki <= 6 && !s.bossNear) { s.bossNear = true; s.fx.push({ k: 'boss', t: 'near', b: s.boss }); say(s, `${BOSS_INFO[s.boss].icon} ${BOSS_INFO[s.boss].rank}가 곧 들어옵니다!`); } }
  for (let k = 0, per = spawnPerTick(s); k < per && s.spawnList.length; k++) {   // 1초 입장 수 (군단 단계면 SPAWN_PER_TICK)
    const type = s.spawnList[0], w = (GOBLINS[type].size || 1) > 1 ? surfaceCap(s) : 1;
    if (surfaceOcc(s, 0, w)) break;
    const g = makeGoblin(s, s.spawnList.shift());
    if (s.boss && g.type === s.boss && s.bossRound === s.round) { const b = BOSS_INFO[s.boss]; s.fx.push({ k: 'boss', t: 'enter', b: s.boss }); say(s, `${b.icon} ${b.rank} ${b.name} 입장!`); }
    if (trapAt(s, PATH[0][0], PATH[0][1])) { const slot0 = pitSlot(s, 0); if (slot0) { g.pit = true; g.pl = slot0; } }
    if (s.tank && g.type === s.raid) { g.idx = PATH.findIndex(p => p[0] === CFG.RAID_TANK_ZX + 1 && p[1] === CFG.RAID_TANK_ZY + 1); g.pit = true; g.hp = g.maxhp = CFG.RAID_TANK_HP; g.fatigue = 0; g.atk *= s.raidHp || 1; }   // 전장 중앙에 고정
    s.goblins.push(g);
  }
  if (s.raid) raidPattern(s); else { ultTick(s); dopeVolley(s); }   // v2.82.0 히든 슬라임 필살기
  // 지속 피해
  for (const g of s.goblins) {
    if (g.dead) continue;
    for (const [n, e] of Object.entries(g.st)) {
      if (e.t <= 0) continue;
      const kd = STATUS[n].kind;
      if (kd === 'dot') hurt(s, g, e.v);
      else if (kd === 'pct') hurt(s, g, Math.min(g.maxhp * e.v * (isBossGob(s, g) ? CFG.PCT_BOSS : 1), e.cap || Infinity));   // v2.137.0 수은 비율 피해 (방어 무시)
    }
    if (!g.dead && g.st.burn?.t > 0 && g.st.burn.ign && g.st.poison?.t > 0) hurt(s, g, g.st.burn.v * CFG.IGNITE_MUL);   // v2.137.0 인: 독 + 화상 → 발화
  }
  // v2.63.0 라듐 붕괴 폭발: 표식 시간이 다 되면 자신 + 앞뒤 1칸 고블린에게 폭발 피해 (표식 1개당 +25%)
  for (const g of s.goblins) {
    const e = g.st.decay;
    if (g.dead || !e || !(e.n > 0) || e.fresh || e.t !== 1) continue;
    const dmg = e.v * (1 + CFG.DECAY_STACK * (e.n - 1)), at = g.idx;
    if (e.n >= 6) ctAdd(s, 'decayMax');
    ctAdd(s, 'decayBurst');
    e.n = 0; e.v = 0; e.t = 0;
    for (const o of s.goblins) if (!o.dead && Math.abs(o.idx - at) <= 1) hurt(s, o, o === g ? dmg : dmg * CFG.DECAY_SPLASH);
    s.fx.push({ k: 'decay', idx: at });
  }
  // 행동 (선두부터)
  for (const g of [...s.goblins].sort((a, b) => b.idx - a.idx)) if (!g.dead) actGoblin(s, g);
  for (const m of s.megas) actMega(s, m);
  // 상태 정리
  for (const g of s.goblins) for (const e of Object.values(g.st)) { if (e.fresh) e.fresh = false; else if (e.t > 0) e.t--; }
  for (const sl of s.cells.flat(2)) if (sl && sl.sealed > 0) sl.sealed--;
  ultDecay(s);
  // v2.39.0 정화(셰프 · 온천 · 치약): 자신과 상하좌우 봉인 해제 · 플래시(찰칵): 주기마다 주변 고블린 기절
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) for (const src of columnSlimes(s, x, y)) {
    if (src.fx?.cleanse) for (const o of [src, ...helpedBy(s, src, x, y)]) if (o.sealed > 0) { o.sealed = 0; ctAdd(s, 'unseal'); if (src.key === 'ONSEN') ctAdd(s, 'unsealOnsen'); else if (src.key === 'PASTE') ctAdd(s, 'unsealPaste'); }
    const fl = src.fx?.flash;
    if (fl && s.phase === 'run' && (src.flashT = (src.flashT || 0) + 1) % fl.every === 0) {
      let n = 0;
      for (const g of s.goblins) if (!g.dead && Math.abs(PATH[g.idx][0] - x) + Math.abs(PATH[g.idx][1] - y) <= fl.range) { applyStatus(g, { name: 'stun', dur: fl.dur }, { lv: src.lv, atk: src.atk }); n++; }
      if (n) s.fx.push({ k: 'flash', x, y });
      if (n >= 5 && src.key === 'CLCL') ctAdd(s, 'flash5');
    }
  }
  // 회복 오라(전기밥솥): 상하좌우 슬라임과 자신을 최대 체력 비율만큼 회복
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) {
    const src = s.cells[0][y][x]; if (!src || !src.healAura) continue;
    for (const [dx, dy] of [[0, 0], ...NB4, ...(isAura(s, src) ? NB_DIAG : [])]) {
      const o = s.cells[0][y + dy]?.[x + dx]; if (o && o.hp < o.maxhp) o.hp = Math.min(o.maxhp, o.hp + o.maxhp * src.healAura * (src.ampT > 0 ? ULT_CFG.ampMul : 1));
    }
  }
  if (!s.wideOff) for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) for (const o of columnSlimes(s, x, y)) if (!o.fx?.regen && o.hp > 0 && o.hp < o.maxhp) { const v = sharedDef(s, x, y, 'regen'); if (v) o.hp = Math.min(o.maxhp, o.hp + o.maxhp * v); }   // v2.182.0 회복 나눔
  for (const sl of s.cells.flat(2)) if (sl?.fx?.regen && sl.hp < sl.maxhp) { const before = sl.hp; sl.hp = Math.min(sl.maxhp, sl.hp + sl.maxhp * sl.fx.regen); if (sl.key === 'TITOOTH') ctAdd(s, 'healTooth', Math.round(sl.hp - before)); }   // v2.64.0 임플란트: 자가 회복
  megaSupport(s);
  for (const m of s.megas) if (m.sealed > 0) m.sealed--;
  s.goblins = s.goblins.filter(g => !g.dead);
  computeCounts(s);

  if (s.baseHp <= 0) { s.baseHp = 0; s.phase = 'over'; say(s, '거점이 함락되었습니다…'); return; }
  if (s.raid) {                                       // 레이드: 처치하면 승리(기록 = 걸린 시간), 시간이 다 되면 실패
    s.raidLeft = Math.max(0, CFG.RAID_TIME - (s.tick - (s.raidStart ?? s.tick)));
    if (s.tank) {   // v2.89.0 탱커 레이드: 보스는 죽지 않음 · 이번 틱에 깎인 체력을 피해로 합산하고 되채움 · 시간이 끝나면 종료
      const b = s.goblins.find(g => g.type === s.raid);
      if (b) { const d = b.maxhp - b.hp; if (d > 0) { s.tank.dmg += d; b.hp = b.maxhp; } }
      s.raidPct = Math.min(100, Math.floor(100 * s.tank.dmg / CFG.RAID_TANK_REF));
      if (s.phase === 'run' && s.raidLeft <= 0) { s.spawnList = []; s.goblins = []; s.phase = 'won'; s.raidTime = CFG.RAID_TIME; say(s, `⏱ 종료! 총 피해 ${Math.round(s.tank.dmg).toLocaleString()}`); }
      return;
    }
    { const b = s.goblins.find(g => g.type === s.raid && !g.dead); if (b) s.raidPct = Math.max(s.raidPct || 0, Math.min(99, Math.floor(100 * (1 - b.hp / b.maxhp)))); }   // v2.35.0 깎은 체력 % (가장 많이 깎았던 값)
    // v2.33.0: 보스가 쓰러지면 바로 승리 (남은 호위병은 퇴각)
    if (s.phase === 'run' && !s.spawnList.includes(s.raid) && !s.goblins.some(g => g.type === s.raid)) {
      s.spawnList = []; s.goblins = []; s.raidTime = s.tick - s.raidStart; s.raidPct = 100; s.phase = 'won'; say(s, `🏆 레이드 클리어! ${s.raidTime}초`); return;
    }
    if (s.phase === 'run' && s.raidLeft <= 0) { s.raidTimeout = true; s.phase = 'over'; say(s, '⏱ 시간 초과!'); return; }
    return;
  }
  if (!s.spawnList.length && !s.goblins.length) {
    // 라운드 보상: 골드, 보스(10라운드)를 자동 없이 직접 깨면 1.5배
    const boss = !s.tower && !s.intro && s.round >= CFG.ROUNDS, manual = boss && !s.intro && !s.autoRounds.has(s.round);
    const g0 = Math.round(goldFor(s, 6 * s.round) * (manual ? 1.5 : 1));
    s.gold += g0;
    { const rg = [...allSlimes(s), ...allMegas(s)].reduce((a, c) => a + (c.fx?.roundGold || 0), 0); if (rg) { const v = goldFor(s, rg); s.gold += v; say(s, `🧪 연금술 실패작: 의문의 황금 💰${v}`); const ra = allSlimes(s).reduce((a, c) => a + (c.key === 'ALCH' ? (c.fx?.roundGold || 0) : 0), 0); if (ra) ctAdd(s, 'alchGold', goldFor(s, ra)); } }   // v2.39.0
    { const al = allSlimes(s);   // v2.115.2 칭호 미션: 라운드 클리어 시 필드 상태
      if (!s.intro && s.round >= 3 && al.length <= 2) ctAdd(s, 'few2');
      if (!s.hitRd && al.some(c => c.key === 'TITOOTH')) ctAdd(s, 'toothClean');
      if (al.some(c => c.key === 'LEAK' && c.hp > 0 && c.hp <= c.maxhp * 0.1)) ctAdd(s, 'leakLow'); s.hitRd = false; }
    if (s.tower) {
      if (s.round % 5 === 0) {
        if (s.gemBest < 0) { s.crystals += 1; say(s, `탑 ${s.round}층 돌파! 원소 결정 +1`); }   // 기록 정보 없이 만든 판(시뮬 · 테스트)은 기존 방식
        else {
          const r = towerGemAt(s.round, s.gemBest, s.gemLeft - s.gemRep);
          if (r.gem) { s.crystals += r.gem; s.gemRep += r.rep; say(s, `탑 ${s.round}층 돌파! 원소 결정 +${r.gem}${r.rep ? ' (이미 도달한 층)' : ' (신기록)'}`); }
          else say(s, `탑 ${s.round}층 돌파!`);
        }
      }
    } else if (boss) {
      const c = s.intro ? 0 : s.chapter * (manual ? 1.5 : 1);
      s.crystals += Math.round(c);
      s.phase = 'won'; say(s, `챕터 ${s.chapter} ${s.ch.name} 클리어! 골드 +${g0}, 원소 결정 +${Math.round(c)}${manual ? ' (직접 지휘 1.5배)' : ''}`); return;
    }
    s.fx.push({ k: 'round' });
    s.round++; s.phase = 'prep'; rollRound(s); s.prepLeft = s.tower ? CFG.TOWER_PREP : CFG.PREP_TICKS; s.catalysts += s.mods.catPerRound + (s.ev?.cat || 0);
    // v2.31.0: 탑 20층마다 쉼터 — 고블린 없이 최대 60초(슬라임 지급은 계속), 거점 30% 회복, [시작]으로 바로 출발
    s.rest = !!(s.tower && (s.round - 1) % CFG.TOWER_REST_EVERY === 0);
    if (s.rest) {
      s.prepLeft = CFG.TOWER_REST_TICKS;
      const heal = Math.ceil(s.mods.baseHp * CFG.TOWER_REST_HEAL); s.baseHp = Math.min(s.mods.baseHp, s.baseHp + heal);
      s.fx.push({ k: 'rest', heal }); say(s, `🏕 ${s.round - 1}층 쉼터: 고블린이 오지 않습니다. 준비가 끝나면 [시작]으로 바로 출발!`);
    }
    for (let i = 0; i < CFG.ROUND_BONUS_SLIMES; i++) addQueue(s);
    say(s, `${s.tower ? `탑 ${s.round - 1}층` : `라운드 ${s.round - 1}`} 클리어! 골드 +${g0}, 촉매 +${s.mods.catPerRound + (s.ev?.cat || 0)}`);
    evDeal(s);   // v2.187.0 쉼터마다 이변 카드 3장 (탑 시즌 규칙에 ev가 있을 때만)
  }
}
