// v2.35.0 보스 레이드 주간 시즌 · 단계 보상 (순수 함수: 앱 · 운영자 페이지 · 주간 정산 스크립트 공용)
// - 시즌: 매주 월요일 05:00 ~ 토요일 17:00 (한국 시간) 열림, 토 17:00 ~ 월 05:00 닫힘
// - 판 점수: 깎은 보스 체력 %(최대 100) + 처치 보너스(남은 시간 3초마다 +1, 최대 60)
// - 판 보상: 30·60·90%·처치 단계별 💰 기본×1~4 (+처치 속도 보너스), 💎 하루 최대 4개
//   (60% 이상: 하루 첫 달성 💎1 · 90% 이상 또는 처치: 판마다 💎1)
// - 주간: 보스별 점수 1·2·3위 💎3·2·1, 그 주 3일 이상 도전하면 참가상 💰 기본×10
// - 💰 기본 = unit × (1 + 누적 접속일 ÷ div), 최대 ×max  (운영자 페이지에서 config/raidGold 로 변경)

export const DAY = 86400000, WEEK = 7 * DAY;
// v2.50.1 화면에 보이는 시즌 번호는 1부터: 첫 시즌(내부 번호 2969) = 시즌 1. 서버 저장 경로 · 정산 기록은 내부 번호(sid)를 그대로 쓴다
export const SEASON_NO_OFFSET = 2968;
// v2.56.0 한 시즌 = 보스 3마리를 주마다 한 번씩 모두 만나는 3주. 주차 번호(weekNo)는 1부터, 시즌 번호는 3주마다 +1
// v2.88.0 4번째 보스(철벽 방패)가 생겨 시즌 2부터는 4주 (시즌 1은 3보스 · 3주 그대로)
export const SEASON1_WEEKS = 3, WEEKS_PER_SEASON = 4;
export const weekNo = sid => Math.max(1, sid - SEASON_NO_OFFSET);
export const sidOfNo = n => n + SEASON_NO_OFFSET;   // 주차 번호 → 내부 번호
const seasonIdx = w => (w <= SEASON1_WEEKS ? 0 : 1 + Math.floor((w - SEASON1_WEEKS - 1) / WEEKS_PER_SEASON));   // 0 = 시즌 1
export const seasonNo = sid => seasonIdx(weekNo(sid)) + 1;
export const weekInSeason = sid => { const w = weekNo(sid); return w <= SEASON1_WEEKS ? w : (w - SEASON1_WEEKS - 1) % WEEKS_PER_SEASON + 1; };
export const seasonLen = sid => (weekNo(sid) <= SEASON1_WEEKS ? SEASON1_WEEKS : WEEKS_PER_SEASON);
export const seasonLabel = sid => `시즌 ${seasonNo(sid)} · ${weekInSeason(sid)}주차`;
// 기준점: 1970-01-04(일) 20:00 UTC = 1970-01-05(월) 05:00 KST
export const SEASON_EPOCH = 3 * DAY + 20 * 3600000;
export const SEASON_OPEN_MS = 5 * DAY + 12 * 3600000;   // 월 05:00 → 토 17:00 = 5일 12시간
export const seasonId = (now = Date.now()) => Math.floor((now - SEASON_EPOCH) / WEEK);
export const seasonStart = sid => SEASON_EPOCH + sid * WEEK;
export const seasonClose = sid => seasonStart(sid) + SEASON_OPEN_MS;
export const raidOpen = (now = Date.now()) => now < seasonClose(seasonId(now));
export const nextOpen = (now = Date.now()) => (raidOpen(now) ? now : seasonStart(seasonId(now) + 1));
// 정산할 시즌: 마감 이후면 이번 시즌, 열려 있는 동안이면 지난 시즌
export const settleTarget = (now = Date.now()) => (raidOpen(now) ? seasonId(now) - 1 : seasonId(now));
// v2.189.1 레이드 하루 (도전 횟수 · 하루 💎): 매일 05:00 KST에 바뀜 = 주간 시작 시각과 같음 → 누구나 한 주 최대 6일 × 3회
// 번호는 08:00 이후 engine.envDay 와 같아서, 예전 버전이 저장한 오늘 횟수가 그대로 이어진다
export const raidDay = (now = Date.now()) => Math.floor((now + 4 * 3600000) / DAY);
// 시즌 안 요일 비트 (월=0 … 토=5)
export const seasonDayBit = (now = Date.now()) => 1 << Math.min(6, Math.floor((now - seasonStart(seasonId(now))) / DAY));
export const bitCount = n => { let c = 0; for (let v = n >>> 0; v; v >>>= 1) c += v & 1; return c; };

// v2.50.0 주간 보스: 시즌(월 05:00 시작)마다 보스 1마리만 도전 가능. 첫 주(시즌 2969) = 오우거, 이후는 전주와 다른 보스를 시즌 번호로 무작위 선택
//   (시즌 번호만으로 정해지는 값이라 모든 기기 · 정산 스크립트가 같은 보스를 본다)
export const WEEKLY_BOSS_FIRST_SID = 2969, WEEKLY_BOSS_FIRST = 'giant', RAID_BOSS_LIST = ['king', 'giant', 'glutton', 'shield'], LEGACY_BOSS_LIST = ['king', 'giant', 'glutton'];
const hashSid = s => { let h = Math.imul(s ^ 0x9e3779b9, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return h >>> 0; };
// v2.56.0 한 시즌(3주) 동안 3보스가 한 번씩: 첫 시즌 1주차 = 오우거, 나머지 2주는 무작위 순서. 이후 시즌은 3보스 순열을 무작위로 (시즌 경계에서 같은 보스 연속 방지)
function bossOrderOfCycle(c, prevLast) {
  const list = c === 0 ? LEGACY_BOSS_LIST : RAID_BOSS_LIST;   // 시즌 1(c=0)은 3보스 · 이후는 4보스
  const pool = c === 0 ? list.filter(b => b !== WEEKLY_BOSS_FIRST) : list.slice();
  const out = c === 0 ? [WEEKLY_BOSS_FIRST] : [];
  let h = hashSid(hashSid(c * 31 + 12345));
  while (pool.length) {
    const cand = pool.filter(b => out.length || b !== prevLast);
    const from = cand.length ? cand : pool;
    const pick = from[h % from.length]; h = hashSid(h);
    pool.splice(pool.indexOf(pick), 1); out.push(pick);
  }
  return out;
}
export function raidBossOfSeason(sid) {
  const w = weekNo(sid), c = seasonIdx(w);
  let order = bossOrderOfCycle(0, null);
  for (let k = 1; k <= c; k++) order = bossOrderOfCycle(k, order[order.length - 1]);
  return order[weekInSeason(sid) - 1];
}

// v2.58.0 시즌 보상: 시즌(3주) 출석일수(접속 기록이 있는 날, 시작 월 05:00 ~ 마지막 토 17:00 = 20일)로 3주차 정산 때 한 번 지급 (레이드 참가 여부와 무관)
export const SEASON_ATT_DAYS = 20;   // 시즌 1(3주) 기준 · 시즌 2부터(4주)는 seasonAttCount(sid) = 27
export const SEASON_ATT_TIERS = [{ days: 7, mul: 20, dia: 0, boxes: 0 }, { days: 14, mul: 40, dia: 10, boxes: 0 }, { days: 20, mul: 60, dia: 20, boxes: 1 }];
export const isSeasonLastWeek = sid => weekInSeason(sid) === seasonLen(sid);
export const seasonFirstSid = sid => sid - (weekInSeason(sid) - 1);
// 출석 판정에 쓰는 날짜 키 (engine.envDay 와 같은 공식: 활동 기록 activity/{day} 의 day) — 이 시즌 20일치
export const seasonAttCount = sid => seasonLen(sid) * 7 - 1;
export const SEASON_ATT_TIERS4 = [{ days: 9, mul: 20, dia: 0, boxes: 0 }, { days: 18, mul: 40, dia: 10, boxes: 0 }, { days: 25, mul: 60, dia: 20, boxes: 1 }];   // 4주 시즌 · v2.187.2 마지막 단계 27 → 25일 (전체 27일 중 이틀까지 빠져도 받음)
export const seasonAttTiers = sid => (seasonLen(sid) === 3 ? SEASON_ATT_TIERS : SEASON_ATT_TIERS4);
export const seasonAttDays = sid => { const f = seasonFirstSid(sid), a = []; for (let k = 0; k < seasonAttCount(sid); k++) a.push(Math.floor((seasonStart(f) + k * DAY + 12 * 3600000 + 3600000) / DAY)); return a; };
export function seasonAttReward(count, att, cfg = GOLD_DEFAULT, sid = SEASON_NO_OFFSET + 1) {
  let t = null; for (const x of seasonAttTiers(sid)) if (count >= x.days) t = x;
  if (!t) return null;
  return { gold: goldBase(att, cfg) * t.mul, crystals: t.dia, boxes: t.boxes, tier: t.days };
}
export const TIERS = [30, 60, 90];                          // 단계 경계 (처치 = 4단계)
export const SCORE_MAX = 160, KILL_BONUS_MAX = 60, RAID_SEC = 180;
export const DIA_PER_DAY = 4;
export const RANK_DIA = [20, 5, 3];   // 주간 순위 보상: 1위 💎20 (v2.55.0 15→20) · 2위 💎5 · 3위 💎3 (이번 주 보스 기준)
export const PART_DAYS = 3, PART_MUL = 10;

// v2.51.0 📦 퀘스트 박스: 일일 퀘스트(레이드 3회 도전 + 챕터 3회 클리어)를 5번 완료할 때마다 1개 (앱 안에서 열기).
//   전투력과 무관한 확률이라 하위 플레이어도 큰 보상을 노릴 수 있고, 기대값은 작게 잡아 밸런스를 지킨다.
//   골드는 💰 기본(누적 접속일 반영)의 배수 · 탑 조각 10개 = 환생 기회 1회 · 레시피 조각은 아직 없는 레시피에 (절반은 가장 많이 모은 레시피) · 육성 조각은 비밀 슬라임 등급용
export const BOX_TABLE = [   // w = 확률(%) — 합계 100
  { id: 'gold1', w: 18, kind: 'gold', mul: 5, label: '💰 골드 소' },   // v2.113.0 에메랄드 0.25% 삭제 → 골드 소로 합침
  { id: 'gold2', w: 12, kind: 'gold', mul: 10, label: '💰 골드 중' },
  { id: 'gold3', w: 5, kind: 'gold', mul: 30, label: '💰 골드 대박' },
  { id: 'frag3', w: 6, kind: 'frag', n: 3, label: '🧩 탑 조각 +3' },
  { id: 'frag5', w: 5, kind: 'frag', n: 5, label: '🧩 탑 조각 +5' },
  { id: 'frag10', w: 3, kind: 'frag', n: 10, label: '🧩 탑 조각 +10 (환생 기회 1회)' },
  { id: 'gp1', w: 8, kind: 'grow', n: 1, label: '⭐ 육성 조각 +1' },
  { id: 'gp3', w: 3, kind: 'grow', n: 3, label: '⭐ 육성 조각 +3' },
  { id: 'rp1', w: 20, kind: 'rpiece', n: 1, label: '📜 레시피 조각 +1' },
  { id: 'rp2', w: 5, kind: 'rpiece', n: 2, label: '📜 레시피 조각 +2' },
  { id: 'dia5', w: 9, kind: 'crystals', n: 5, label: '💎 다이아 +5' },
  { id: 'dia10', w: 5, kind: 'crystals', n: 10, label: '💎 다이아 +10' },
  { id: 'dia20', w: 1, kind: 'crystals', n: 20, label: '💎 다이아 +20' },
];
// v2.198.0 📦 작은 박스: 빠른 등반 도착 보상 (도착하면 바로 열림 · 💎 없음). 개수 · 하루 상한은 climb.js
export const SMALL_BOX_TABLE = [   // w = 확률(%) — 합계 100
  { id: 'sgold3', w: 40, kind: 'gold', mul: 3, label: '💰 골드 소' },
  { id: 'sgold6', w: 15, kind: 'gold', mul: 6, label: '💰 골드 중' },
  { id: 'sfrag1', w: 20, kind: 'frag', n: 1, label: '🧩 탑 조각 +1' },
  { id: 'sfrag2', w: 5, kind: 'frag', n: 2, label: '🧩 탑 조각 +2' },
  { id: 'sgp1', w: 10, kind: 'grow', n: 1, label: '⭐ 육성 조각 +1' },
  { id: 'srp1', w: 10, kind: 'rpiece', n: 1, label: '📜 레시피 조각 +1' },
];
// rnd: 0~1 난수 함수 · base: 💰 기본 (goldBase) → { id, label, gold, crystals, rpiece, frag }
export function rollBox(rnd = Math.random, base = 10000, table = BOX_TABLE) {
  let x = rnd() * table.reduce((a, r) => a + r.w, 0), pick = table[table.length - 1];
  for (const r of table) { if (x < r.w) { pick = r; break; } x -= r.w; }
  const out = { id: pick.id, label: pick.label, gold: 0, crystals: 0, rpiece: 0, frag: 0, grow: 0 };
  if (pick.kind === 'gold') { out.gold = Math.round(base * pick.mul); out.label = `${pick.label} ${out.gold.toLocaleString()}`; }
  else out[pick.kind] = pick.n;
  return out;
}
export const GOLD_DEFAULT = { unit: 10000, div: 10, max: 5 };

// 판 결과 → 단계(0~4) · 점수
export function runTier(pct, killed) { if (killed) return 4; return pct >= 90 ? 3 : pct >= 60 ? 2 : pct >= 30 ? 1 : 0; }
export function runScore(pct, killed, sec) {
  const p = Math.max(0, Math.min(100, Math.round(killed ? 100 : pct)));
  const bonus = killed ? Math.max(0, Math.min(KILL_BONUS_MAX, Math.floor((RAID_SEC - sec) / 3))) : 0;
  return p + bonus;
}
// v2.141.0 탱커 레이드(철벽 방패) 점수: 제곱근 곡선 = √피해 ÷ 5, 한 판 100,000점 상한 (서버 규칙과 같은 상한)
//   예) 피해 1억 → 2,000점 · 213억 → 29,252점 · 상한은 피해 2,500억. 피해가 100배 늘면 점수는 10배
export const TANK_SCORE_DIV = 5, TANK_SCORE_MAX = 100000;
export const tankScore = dmg => Math.max(0, Math.min(TANK_SCORE_MAX, Math.round(Math.sqrt(Math.max(0, +dmg || 0)) / TANK_SCORE_DIV)));
export function goldBase(att, cfg = GOLD_DEFAULT) {
  const c = validGoldCfg(cfg) ? cfg : GOLD_DEFAULT;
  return Math.round(c.unit * Math.min(c.max, 1 + Math.max(0, att | 0) / c.div));
}
export const validGoldCfg = c => !!c && c.unit >= 0 && c.unit <= 1e6 && c.div >= 1 && c.div <= 1000 && c.max >= 1 && c.max <= 100;
// 판 보상: day = { dia(오늘 받은 💎), got60(오늘 60% 💎 받음) } — 반환값의 day 로 갱신
export function runReward({ pct, killed, sec, att, cfg, day }) {
  const tier = runTier(pct, killed), base = goldBase(att, cfg);
  let gold = tier * base; if (killed) gold += Math.round(base * 4 * Math.max(0, RAID_SEC - sec) / RAID_SEC);
  let dia = 0; const d = { dia: day?.dia | 0, got60: !!day?.got60 };
  if (tier >= 2 && !d.got60 && d.dia < DIA_PER_DAY) { dia++; d.got60 = true; d.dia++; }
  if (tier >= 3 && d.dia < DIA_PER_DAY) { dia++; d.dia++; }
  return { tier, gold, dia, day: d, score: runScore(pct, killed, sec) };
}
// 주간 정산: entries = { boss: { uid: { nick, score, days, att, at } } } → 지급 목록
// onlyBoss: 지정하면 그 보스의 순위에만 💎 순위 보상 (주간 보스제). 참가상(도전 일수)은 모든 보스 기록으로 계산
export function settle(entries, cfg = GOLD_DEFAULT, exclude = new Set(), onlyBoss = null) {
  const grants = {}, winners = {};
  const add = (uid, nick, k, v, why) => { const g = grants[uid] ||= { nick, gold: 0, crystals: 0, why: [] }; g[k] += v; g.why.push(why); };
  const days = {}, att = {}, nick = {};
  for (const [boss, list] of Object.entries(entries || {})) {
    const rows = Object.entries(list || {}).filter(([uid, v]) => !exclude.has(uid) && v && +v.score > 0)
      .map(([uid, v]) => ({ uid, nick: String(v.nick || '?').slice(0, 12), score: +v.score, at: +v.at || 0 }))
      .sort((a, b) => b.score - a.score || a.at - b.at);
    winners[boss] = onlyBoss && boss !== onlyBoss ? [] : rows.slice(0, RANK_DIA.length).map((r, i) => ({ ...r, rank: i + 1, dia: RANK_DIA[i] }));
    for (const w of winners[boss]) add(w.uid, w.nick, 'crystals', w.dia, `${boss} ${w.rank}위 💎${w.dia}`);
    for (const [uid, v] of Object.entries(list || {})) { if (exclude.has(uid) || !v) continue; days[uid] = (days[uid] | 0) | (+v.days | 0); att[uid] = Math.max(att[uid] | 0, +v.att | 0); nick[uid] = String(v.nick || '?').slice(0, 12); }
  }
  let participants = 0;
  for (const [uid, b] of Object.entries(days)) if (bitCount(b) >= PART_DAYS) { participants++; const g = goldBase(att[uid], cfg) * PART_MUL; add(uid, nick[uid], 'gold', g, `참가상 💰${g.toLocaleString()}`); }
  return { grants, winners, participants };
}
