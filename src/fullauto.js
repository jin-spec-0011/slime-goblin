// v2.191.0 🤖 풀오토 (순수 함수): 챕터 · 탑을 정한 판 수만큼 이어서 하고, 전투 상점과 강화를 정한 한도 안에서 대신 한다
// 공개 범위: config/fullauto.mode = 'off' 아무도 · 'admin' 운영자만(기본) · 'all' 모두. 보스 레이드 · 맛보기 · 입문에서는 쓰지 않음
import { ATTRS } from './data.js';
import { MEGA_UP, megaUpLv, megaNeedPick, buyMegaUp, fxOpen, fxLv, fxMaxOf, fxCost, buyFx, researchCost, buyResearch, gradeStep, gradeInfo, gradeOwned, growPieces, buyGrade, GRADE, GRADES } from './meta.js';

export const FA_MODES = ['off', 'admin', 'all'];
export const validFaConf = c => !!c && typeof c === 'object' && FA_MODES.includes(c.mode);
export const faMode = c => (validFaConf(c) ? c.mode : 'admin');
export const faOpenFor = (c, admin) => { const m = faMode(c); return m === 'all' || (m === 'admin' && !!admin); };

// 고를 수 있는 판 수 ('quest' = 오늘의 퀘스트가 끝날 때까지)
export const FA_RUNS = { ch: { user: [1, 3, 'quest'], admin: [1, 5, 10, 30, 'quest'] }, tower: { user: [1, 3, 5], admin: [1, 5, 10, 30] } };
export const FA_QUEST_CAP = 10;                                       // 퀘스트까지: 계속 져도 최대 10판
export const FA_LOSE = 2;                                             // 챕터에서 연속으로 이만큼 지면 멈춤
export const FA_LIMIT = { cat: 10, repair: 5, slime: 5, mega: 10, fx: 5, res: 5 };   // 한 판에 고를 수 있는 최대 횟수
export const FA_KEEP_G = [0, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12], FA_KEEP_D = [0, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000];
export const FA_REPAIR_AT = 0.5;                                      // 거점 체력이 이 비율보다 낮으면 수리
export const FA_DEFAULT = {   // ch 0 = 아직 안 고름 (화면에서 가장 높은 챕터로)
  where: 'ch', ch: 0, runs: { ch: 'quest', tower: 1 }, keepG: 1e6, keepD: 500, dope: true,
  shop: { on: true, cat: { on: true, n: 5 }, repair: { on: true, n: 3 }, slime: { on: false, n: 3 } },
  up: { on: false, mega: { on: false, n: 5 }, fx: { on: false, n: 1 }, res: { on: false, n: 1, attr: '' }, grade: { on: false, to: 2 } },
};
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const near = (list, v, d) => (list.includes(v) ? v : d);
// 저장된 설정 정리: 모르는 값은 기본값, 횟수는 한도 안으로
export function faClean(raw, admin = false) {
  const c = obj(raw), D = FA_DEFAULT, who = admin ? 'admin' : 'user', sh = obj(c.shop), up = obj(c.up), rn = obj(c.runs);
  const item = (src, def, k) => { const v = obj(src[k]), n = Math.floor(+v.n); return { on: typeof v.on === 'boolean' ? v.on : def[k].on, n: n >= 1 ? Math.min(FA_LIMIT[k], n) : def[k].n }; };
  const runs = w => near(FA_RUNS[w][who], rn[w], D.runs[w]);
  return {
    where: c.where === 'tower' ? 'tower' : 'ch', ch: Math.max(0, Math.floor(+c.ch) || 0), runs: { ch: runs('ch'), tower: runs('tower') },
    keepG: near(FA_KEEP_G, c.keepG, D.keepG), keepD: near(FA_KEEP_D, c.keepD, D.keepD), dope: typeof c.dope === 'boolean' ? c.dope : D.dope,
    shop: { on: typeof sh.on === 'boolean' ? sh.on : D.shop.on, cat: item(sh, D.shop, 'cat'), repair: item(sh, D.shop, 'repair'), slime: item(sh, D.shop, 'slime') },
    up: { on: up.on === true, mega: item(up, D.up, 'mega'), fx: item(up, D.up, 'fx'), res: { ...item(up, D.up, 'res'), attr: ATTRS[obj(up.res).attr] ? up.res.attr : '' },
      grade: { on: obj(up.grade).on === true, to: Math.max(0, Math.min(GRADES.length - 1, Number.isFinite(+obj(up.grade).to) && obj(up.grade).to !== null && obj(up.grade).to !== undefined ? Math.floor(+up.grade.to) : D.up.grade.to)) } },
  };
}

// 전투 상점: 지금 살 상품 하나 ('' = 없음). bought = 이번 판에 풀오토가 산 횟수 · price(k) · can(k) 살 수 있는 상태인지 · wantCat() 촉매가 없어 조합을 못 하는지
export function faShopPick(cfg, { bought, gold, baseHp, baseMax, price, can, wantCat }) {
  const s = cfg.shop; if (!s.on) return '';
  const ok = k => s[k].on && (bought[k] | 0) < s[k].n && gold - price(k) >= cfg.keepG && can(k);
  if (baseHp > 0 && baseHp < baseMax * FA_REPAIR_AT && ok('repair')) return 'repair';
  if (ok('cat') && wantCat()) return 'cat';
  return ok('slime') ? 'slime' : '';
}

// ⚡ 도핑 (무한의 탑, v2.192.0): 거점 앞 cells칸에 고블린이 foes마리 이상 몰렸을 때. 거점이 min 아래면 쉼 (도핑하면 거점이 더 줄어듦)
//   켜면 촉매 15개를 남기고 조합, 끄면 모두 조합에 사용. 보스 층에 맞춰 쓰는 방식보다 층수가 높아 이 방식을 고름
export const FA_DOPE = { cells: 4, foes: 3, min: 0.2 };
export const faDopeNow = ({ foes, baseHp, baseMax }) => foes >= FA_DOPE.foes && baseHp >= baseMax * FA_DOPE.min;

// 판과 판 사이 강화: 고른 대상만, 남겨 둘 💎 아래로는 쓰지 않음 → [{ k, key, n 도전, win 성공, spent, from, to, why }]
//   why: '' 정한 횟수를 다 함 · 'dia' 남겨 둘 💎 · 'pick' 대상 없음 · 'max' 최대 단계 · 'lock' 아직 안 열림 · 'pc' 조각 부족 · 'to' 정한 등급까지 올림
export const faGradeStop = to => Math.min(GRADE.max, to * GRADE.stars + GRADE.stars - 1);   // 고른 등급의 ★5
export function faUpgrade(p, cfg, rnd = Math.random) {
  const u = cfg.up, out = []; if (!u.on) return out;
  const can = c => Math.floor(+p.crystals || 0) - c >= cfg.keepD, start = (k, key, from) => { const e = { k, key, n: 0, win: 0, spent: 0, from, to: from, why: '' }; out.push(e); return e; };
  if (u.mega.on) {
    const e = start('mega', '', megaUpLv(p));
    while (e.n < u.mega.n) {
      if (!can(MEGA_UP.cost)) { e.why = 'dia'; break; }
      if (megaNeedPick(p)) { e.why = 'pick'; break; }
      const r = buyMegaUp(p, rnd()); if (!r.ok) { e.why = 'dia'; break; }
      e.n++; e.spent += MEGA_UP.cost; if (r.success) e.win++; e.to = megaUpLv(p);
    }
  }
  if (u.fx.on) {
    const key = p.slimeTarget || '', e = start('fx', key, fxLv(p, key));
    while (e.n < u.fx.n) {
      if (!fxOpen(p)) { e.why = 'lock'; break; } if (!key) { e.why = 'pick'; break; }
      if (fxLv(p, key) >= fxMaxOf(key)) { e.why = 'max'; break; }
      const c = fxCost(fxLv(p, key)); if (!can(c)) { e.why = 'dia'; break; }
      const r = buyFx(p, key); if (!r.ok) { e.why = 'pick'; break; }
      e.n++; e.win++; e.spent += c; e.to = fxLv(p, key);
    }
  }
  if (u.res.on) {
    const a = u.res.attr, lv = () => (p.research && p.research[a]) | 0, e = start('res', a, lv());
    while (e.n < u.res.n) {
      if (!a || !p.research || !(a in p.research)) { e.why = 'pick'; break; }
      const c = researchCost(lv()); if (!can(c)) { e.why = 'dia'; break; }
      const r = buyResearch(p, a, rnd()); if (!r.ok) { e.why = 'dia'; break; }
      e.n++; e.spent += c; if (r.success) e.win++; e.to = lv();
    }
  }
  if (u.grade.on) {
    const key = p.gradeTarget || '', e = start('grade', key, gradeStep(p, key)), stop = faGradeStop(u.grade.to);
    for (;;) {
      if (!gradeOwned(p, key)) { e.why = 'pick'; break; }
      const g = gradeInfo(gradeStep(p, key)); if (!g.cost) { e.why = 'max'; break; }
      if (g.n >= stop) { e.why = 'to'; break; } if (growPieces(p) < g.cost) { e.why = 'pc'; break; }
      const r = buyGrade(p, key, rnd()); if (!r.ok) { e.why = 'pc'; break; }
      e.n++; e.spent += g.cost; if (r.success) e.win++; e.to = gradeStep(p, key);
    }
  }
  return out;
}
// 여러 판의 강화 기록 합치기 (같은 종류 · 같은 대상끼리)
export function faMerge(log, list) {
  for (const e of list) { const o = log.find(x => x.k === e.k && x.key === e.key); if (o) { o.n += e.n; o.win += e.win; o.spent += e.spent; o.to = e.to; o.why = e.why; } else log.push({ ...e }); }
  return log;
}

// 진행 기록
export const faNew = (cfg, box0 = 0) => ({ cfg, done: 0, win: 0, lose: 0, streak: 0, stop: false, gold: 0, dia: 0, rcp: 0, full: [], grow: 0, frag: 0, best: 0, box0, spentG: 0, dopeN: 0, buy: { cat: 0, repair: 0, slime: 0 }, bought: { cat: 0, repair: 0, slime: 0 }, log: [], g: null, prevAuto: 0 });
export const faTower = s => s.cfg.where === 'tower';
export const faRunsOf = s => s.cfg.runs[s.cfg.where];
export function faRecord(s, r) {
  s.done++; if (r.won) { s.win++; s.streak = 0; } else { s.lose++; s.streak++; }
  s.gold += r.gold || 0; s.dia += r.dia || 0; s.rcp += r.rcp || 0; if (r.full) s.full.push(r.full); s.grow += r.grow || 0; s.frag += r.frag || 0; s.best = Math.max(s.best, r.floor || 0);
  return s;
}
// 다음 판을 할지: { go, why } · why: 'stop' 직접 멈춤 · 'lose' 연속 패배 · 'done' 다 함 · 'cap' 퀘스트 최대 판 수
export function faNext(s, questLeft = 0) {
  if (s.stop) return { go: false, why: 'stop' };
  const n = faRunsOf(s);
  if (n === 'quest' ? questLeft <= 0 : s.done >= n) return { go: false, why: 'done' };
  if (!faTower(s) && s.streak >= FA_LOSE) return { go: false, why: 'lose' };
  if (n === 'quest' && s.done >= FA_QUEST_CAP) return { go: false, why: 'cap' };
  return { go: true, why: '' };
}
export const faTotal = (s, questLeft = 0) => (faRunsOf(s) === 'quest' ? Math.min(FA_QUEST_CAP, s.done + Math.max(1, questLeft)) : faRunsOf(s));
