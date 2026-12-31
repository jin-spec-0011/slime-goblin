// UI · 렌더링 · 입력 (Canvas 2D)
import { MISSIONS, HOW, statValue, missionLv, recordBoxes, isSecretHidden, mergeCombat, recordWin, recordTry, checkTitleMissions, sanitizeSt } from './titlemissions.js';
import { boostedStatusInfo, traitEffect, TRAIT_KIND } from './slimetrait.js';
import { codexRows } from './codexdata.js';
import { CFG, towerGemAt, STATUS, RECIPES, ELEMENTS, GOBLINS, ATTRS, FUSIONS, CHAPTERS, JOKES, CORE_CHAPTERS, CHAPTER_DEBUFF, ULT_TYPES, ULT_ASSIGN, ULT_CFG, WIDE_CFG, wideOf, SELF_DEF, INTRO_STAGES, INTRO_ROUNDS } from './data.js';
import { drawSlimeArt, drawGoblinArt, loadAssets, walkFrames, walkFrameMs, clearArtCache } from './sprites.js';
import {
  gradeString, GROW, growRate, growPieces, growToday, addGrow, growDrop, loadProfile, saveProfile, addMail, modsOf, UPGRADES, upgradeCost, isMaxed, upgradeLocked, upgradeBulk, buyUpgradeN, planUpgrades, buyUpgradeAll, sanitizeDeckSlots, saveDeckSlot, DECK_SLOTS, DECK_SLOT_NAME_MAX, toggleCxFav, sanitizeCxFav, buyResearch, researchBulk, buyResearchN, researchRate, SWEEP, towerGemLeft, sweepCost, sweepLeft, sweepExpect, estimateClear, recordClear, doSweep, RESEARCH_PROB, researchCost, RESEARCH_PER, setMergePassConfig, mergePassConfig, mergePassLeft, buyMergePass, PIT_UP, pitLv, pitCells, pitNext, buyPit, MEGA_UP, megaUpLv, megaUpBonus, megaUpRate, GRADES, GRADE, gradeStep, gradeInfo, gradeOwned, gradeLeft, buyGrade, growPoolFor, megaSure, megaBulk, megaTarget, megaNeedPick, setGradeTarget, claimMegaTraits, buyMegaUpN, FX_UP, fxLv, fxOpen, fxBulk, buyFx, fxMaxOf, setSlimeTarget,
  TRAIT_FROM, traitName, SLIME_TR_STEP, TRAIT_POOL, traitPoolFor, EMERALD_STEP,
  powerOf, tallyUse, useString, planMods, PLAN_LV, STONE_GOLD, STONE_ATK, STONE_HP, setStoneHpConfig, BURN_MULS, BURN_MAX, burnLevel, burnAfter, burnBonus, burnEventOn, burnBonusPerFloor, BURN_EVENT_END, setBurnConfig, burnConfig, burnEventTimes, emeraldBonus, EMERALD_MAX, TITLES, FIXED_TITLES, RANDOM_TITLES, setTitleLv, titleCnt, MISSION_TITLES, EM_REFUND_DIA, TITLE_MAX_LV, grantTitle, titleLv, titleCount, titleEffCount, TITLE_EFF_MAX, titleName, fragsOf, addFrags,
  GEN_MAX, GEN_MISSION, genGoals, genReady, genSlots, awaken, setAwakenConfig, genLv, stonesLeft, genOpen, restoreGen, SP_SLOTS, spOpen, spDeckOf, DECK_POOL, DECK_MIN, DECK_MAX, toggleDeck, deckReady, adaptiveDiff, stoneGain, recordGain, chanceGain, prestige, recipeDrop, recipeDropRate, RECIPE_DROP_BY_CH, RECIPE_DROP, RECIPE_PIECES, piecesTotal, PRESTIGE_MIN_FLOOR, offlineReward, fmt, dropEvery, OFFLINE_RATE, OFFLINE_MAX_SEC, OFFLINE_MAX_GOLD,
  QUEST, questState, questProgress, questForceClear, SPEED_FREE, setAdminMode, ADMIN_GOLD, ADMIN_CRYSTALS, SPEED_TIERS, SPEED_LEGACY, SPEED_ALL, speedUntil, SPEED_PASS_PRICE, allowedSpeeds, clampSpeed, buySpeedPass, speedLeftMs, speedMaxTier, TOWER_BOX, towerBoxRoll, codexMark, CODEX_STEP, CODEX_BOX, blankProgress, cloudAhead,
} from './meta.js';
import { loadAccount, saveAccount, clearAccount, signUp, signIn, sendPresence, PRESENCE_MS, isDeleted, deleteMyAccount, changePassword, DELETED_NOTICE, submitFloor, fetchRanking, syncTitle, fetchTitles, fetchNames, nameFree, setName, syncCard, fetchCard, NAME_PRICE, titleCode, parseTitleCode, validNick, NICK_MIN, NICK_MAX, PW_MIN, redeemCode, rewardText, CODE_MAX, isAdmin, syncStats, hideFromRanking, submitStones, submitRaid, fetchRaidRanking, RAID_BOSSES, saveCloud, loadCloud, fetchConfig, fetchGrant, clearGrant, syncActivity, submitSeason, fetchSeason, fetchSeasonResult, submitTs, fetchTsRank } from './online.js';
import { tsLive, tsUpcoming, tsFive, tsDeck, tsRules, tsStart, tsEnd, tsWeek, tsDaysLeft, tsGet, tsOpen, tsRecord, setTsConfig, chemOf, tsStars, starRec, TS_STAR_BUFF, TS_FIRST, TS_FLOORS, TS_RANKS, TS_GROW, TS_OFF_MEGA, TS_ON_MEGA, tsClaim, tsGrowRoll, tsHasCards, tsLocked, tsWeeks, tsTryNo, tsTryFloor } from './tseason.js';   // v2.173.0 탑 시즌
import { FA_RUNS, FA_KEEP_G, FA_KEEP_D, FA_LIMIT, FA_LOSE, FA_QUEST_CAP, FA_REPAIR_AT, faMode, faOpenFor, faClean, faShopPick, FA_DOPE, faDopeNow, faUpgrade, faMerge, faNew, faTower, faRecord, faNext, faTotal } from './fullauto.js';   // v2.191.0 풀오토
import { makeRaidQueue } from './raidq.js';   // v2.189.2 레이드 점수 등록 대기열
import { raidDay, seasonId, seasonNo, seasonClose, raidOpen, nextOpen, seasonDayBit, runReward, goldBase, TIERS, DIA_PER_DAY, RANK_DIA, PART_DAYS, PART_MUL, GOLD_DEFAULT, seasonAttTiers, seasonAttCount, seasonLen, validGoldCfg, raidBossOfSeason, tankScore, seasonLabel, BOX_TABLE, SMALL_BOX_TABLE, rollBox } from './season.js';
import { NOTES, LATEST_NOTE, noteHtml } from './notes.js';
import { TCARDS, EV_GROUPS, EV_AUTO_SEC, EV_MAX, evPick, evFit, evBest, evOwed } from './tcards.js';   // v2.187.0 탑 이변 카드
import { climbOptions, climbDia, climbNew, climbTick, climbBack, climbRestore, climbLand, CLIMB_BOX, climbFreeBoxes, climbBoxLeft, climbBoxTake } from './climb.js';   // v2.197.0 ⏩ 빠른 등반
import { showStory } from './story.js';
import { sfx, soundOn, soundVol, setSound } from './sound.js';
import { playMegaEffect } from './megafx.js';
import { playChestBatch } from './chestfx.js';   // v2.54.0 퀘스트 박스 열기 연출   // v2.49.0 메가 강화 성공 · 실패 연출
import {
  introDoneSteps, tankDps, autoPlay, autoWantsCat, ultReady, setMods, createGame, step, placeFromQueue, envDay, moveSlime, combine, makeMega, isComboMegaable, comboMegaCount, recipeHint, skipPrep,
  jokeKnown, getCell, slimeCount, PATH, megaAt, disableFloors, codexSlime, switchFloor, moveToFloor, floorGrid, floorCount, lvMult, craftable, tseBuff, tseMegaOk, comboPair, megaNeed, fieldCounts, fusionWays, deckIngs, fusionCraft, mergeToNearest, chapterBoost, nextEnvChange, serializeGame, restoreGame, SHOP, shopPrice, shopCheck, shopApply, EVENT_INFO, MID_BOSS_ROUND, BOSS_INFO, towerBossOf, debuffText, allSlimes, useDope, dopeCheck } from './engine.js';

const $ = id => document.getElementById(id);
// 다층 전장 기능 플래그 (v2.26.10: 운영 기본 꺼짐). 주소에 ?floors=1 → 이 기기에서 켜짐 유지, ?floors=0 → 끔
const FLOORS_ON = (() => {
  try {
    const q = new URLSearchParams(location.search).get('floors');
    if (q === '1') localStorage.setItem('esd.floors', '1');
    if (q === '0') localStorage.removeItem('esd.floors');
    return localStorage.getItem('esd.floors') === '1';
  } catch { return false; }
})();
const EL = Object.fromEntries(ELEMENTS.map(e => [e.sym, e]));
// v2.49.0 운영자 계정 확인 캐시 (맨 위에 두어 어디서든 쓸 수 있게). 운영자는 챕터 10까지 · 레이드 횟수 · 탑 500층 제한 없음
let adminCache = null;                                // { uid, ok } 세션 동안 1회만 확인
const isAdminNow = () => { try { return !!(ACC && adminCache && adminCache.uid === ACC.uid && adminCache.ok); } catch { return false; } };   // (ACC 선언 전 호출돼도 안전)
const ADMIN_TOWER_MAX = 500;
const LS_BEST = 'esd.bestRound';
const LS_UNLOCK = 'esd.unlockedChapter'; // 열린 최고 챕터 번호
const lsBest = n => `esd.best.${n}`;     // 챕터별 최고 기록 (라운드 수, 11 = 클리어)
const unlocked = () => (isAdminNow() ? CHAPTERS.length : Math.min(CHAPTERS.length + 1, Math.max(1, +(lsGet(LS_UNLOCK) || 1)))); // 열린 다음 챕터 번호. CORE_CHAPTERS(5) 클리어(6 이상) = 무한의 탑 · 레이드 열림 (v2.36.0 챕터 6~10)
const TOWER_UNLOCK_CH = 3;
const towerUnlocked = () => unlocked() > TOWER_UNLOCK_CH;   // v2.105.0 무한의 탑: 챕터 3 클리어 (이전 챕터 5)
const RAID_UNLOCK_CH = 3;
const raidUnlocked = () => unlocked() > RAID_UNLOCK_CH;   // v2.54.0 보스 레이드: 챕터 3 클리어 (순위는 잠겨 있어도 볼 수 있음)
// v2.37.0 챕터 디버프 문구 (플레이어 쪽 약화만 · 고블린 보정은 표시 안 함)
const pctTxt = (m, up) => `${up ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`;
function chDebuffText(id) {
  const d = CHAPTER_DEBUFF[id]; if (!d) return '';
  return [d.drop > 1 && `⏳ 지급 ${pctTxt(d.drop, true)} 느림`, d.slimeHp < 1 && `💔 슬라임 체력 ${pctTxt(d.slimeHp)}`, d.baseHp < 1 && `🏰 거점 ${pctTxt(d.baseHp)}`, d.atk < 1 && `🗡 슬라임 공격 ${pctTxt(d.atk)}`].filter(Boolean).join(' · ');
}
// v2.68.0 👑 칭호 (에메랄드 대체): 칭호 1단계 = 메가 공격 · 체력 +2% (v2.72.0, 중복 제한 없음 · 합산 최대 +30%)
const myTitleCode = () => titleCode(PROF.titleOn, titleLv(PROF, PROF.titleOn));
// v2.70.0 👑 랭킹 칭호: titles/{uid} → 없으면 기록에 함께 저장된 칭호 · 내 줄은 지금 장착한 칭호
let TTLS = { byUid: {}, byNick: {} };
// v2.163.0 표시용 닉네임: 서버 값이 기준, 내 이름은 계정 정보(ACC.dname)에도 두어 오프라인에서도 표시
let NAMES = { byUid: {}, ok: false };
async function loadNames(force = false) {
  try { const r = await fetchNames(force); if (r.ok) { NAMES = r; if (ACC && (ACC.dname || '') !== (r.byUid[ACC.uid] || '')) setAcc({ ...ACC, dname: r.byUid[ACC.uid] || '' }); } return r; } catch { return { ok: false, byUid: {} }; }
}
const loadTitles = async () => { try { [TTLS] = await Promise.all([fetchTitles(), loadNames()]); } catch { /* 칭호 없이 표시 */ } return TTLS; };
const nameOf = e => (e.uid && NAMES.byUid[e.uid]) || e.nick;              // 랭킹에 보이는 이름 (없으면 로그인 아이디)
const myName = () => (ACC ? NAMES.byUid[ACC.uid] || ACC.dname || ACC.nick : '게스트');
const pcAttr = e => (e.uid ? ` data-pc="${escHtml(e.uid)}" data-pn="${escHtml(e.nick)}" role="button" tabindex="0"` : '');
function rankTtl(e) {
  const code = ACC && e.uid === ACC.uid ? myTitleCode() : (e.uid && TTLS.byUid[e.uid]) || TTLS.byNick[e.nick] || e.ttl, t = parseTitleCode(code);
  const nm = t ? titleName(t.id, t.lv) : ''; return nm ? `<span class="ttl rk">${escHtml(nm)}</span>` : '';
}
const titleTag = () => (PROF.titleOn && titleLv(PROF, PROF.titleOn) ? `<span class="ttl">${escHtml(titleName(PROF.titleOn, titleLv(PROF, PROF.titleOn)))}</span>` : '');
const TOWER_ID = CHAPTERS.length + 1;
// ---------- 성장 프로필 (골드·결정·현자의 돌·강화·연구·덱) ----------
const STORE = { getItem: k => lsGet(k), setItem: (k, v) => lsSet(k, v) };
const PROF = loadProfile(STORE);
let lastSave = 0;
// v2.121.0 운영자 계정: 골드 · 다이아 사실상 무제한 (바닥 이하로 내려가면 채움) + 배속 ×100
function applyAdminPerks() {
  let on = false; try { on = isAdminNow(); } catch { on = false; }
  setAdminMode(on);
  if (on && PROF) { if ((PROF.gold || 0) < ADMIN_GOLD) PROF.gold = ADMIN_GOLD; if ((PROF.crystals || 0) < ADMIN_CRYSTALS) PROF.crystals = ADMIN_CRYSTALS; restoreGen(PROF); }   // v2.162.0 각성 보류 중에도 운영자 각성은 복원
  return on;
}
function saveProf(force = false) {
  applyAdminPerks();
  const now = performance.now();
  if (!force && now - lastSave < 2000) return;
  lastSave = now; PROF.lastSeen = Date.now(); saveProfile(STORE, PROF);
}
// 게임에서 번 골드·결정을 프로필에 반영 (변화분만), 분당 골드 기록 (오프라인 보상 계산용)
function commitEarnings(realDt) {
  if (ui.g?.trial) return;   // v2.188.0 시즌 맛보기: 골드 · 다이아를 저장하지 않음
  const g = ui.g, dg = g.gold - ui.commitGold, dc = g.crystals - ui.commitCrys;
  if (dg > 0) { PROF.gold += dg; PROF.totalGold += dg; ui.commitGold = g.gold; ui.sessionGold += dg; }
  if (dc > 0) { PROF.crystals += dc; ui.commitCrys = g.crystals; }
  if (g.tower && g.gemBest >= 0 && g.gemRep > (ui.commitRep | 0)) {   // v2.125.0 이미 도달한 층 💎 하루 사용량 반영
    const day = String(envDay()), used = PROF.towerGem && PROF.towerGem.d === day ? PROF.towerGem.n | 0 : 0;
    PROF.towerGem = { d: day, n: used + g.gemRep - (ui.commitRep | 0) }; ui.commitRep = g.gemRep;
  }
  if (realDt) ui.sessionSec += realDt / 1000;
  if (ui.sessionSec > 60) PROF.goldRate = (ui.sessionGold / ui.sessionSec) * 60;
  saveProf();
}
export const APP_VERSION = 'v2.199.0'; // sw.js VERSION과 함께 올린다

const ui = {
  g: null, speed: 1, paused: false, acc: 0, last: 0,
  sel: null,            // {t:'q', id} | {t:'c', x,y,z}
  combo: false, comboList: [],
  floats: [],           // 데미지 숫자 표시
  hits: [],             // v2.127.0 속성 이펙트 (맞은 칸 · 속성 · 시작 시각)
  mfx: [], pops: new Map(), shake: null, chain: { n: 0, t: 0 },   // v2.81.0 합체·조합 이펙트: 효과 목록 · 칸 팝(찌그러짐) · 흔들림 · 연속 조합
  anim: new Map(),      // 고블린 id -> {from, to, t0, flip} 칸 이동 보간
  hpPrev: new Map(),    // 고블린 id -> 직전 HP (피격 번쩍임 판정)
  hitUntil: new Map(),  // 고블린 id -> 번쩍임 끝 시각
  puffs: [],            // 처치 먼지 효과
  drag: null,           // 드래그 상태
  msg: '',
};

// ---------- 저장 ----------
function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장 불가 환경 무시 */ } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { /* 저장 불가 환경 무시 */ } }

// ---------- 캔버스 (통합 전장 1장) ----------
const boardCv = $('boardCv');
const bctx = boardCv.getContext('2d');
// 판 위 여백: 2칸 크기 오우거가 맨 윗줄에 있어도 머리가 잘리지 않도록 (칸 높이 기준 배수)
const BOARD_PAD = 1.3;   // v2.26.15: 판 위 3줄(메가·약화·보스 알림) + 고블린 진입 자리 (이전 1.1)
const BOARD_ASPECT = (CFG.H + BOARD_PAD) / CFG.W;
const MEGA_ALPHA = 0.25; // 메가 슬라임 겹침 표시 불투명도 (이전 0.6)

function fitCanvas(cv, aspect) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const w = cv.clientWidth || 300;
  cv.style.height = Math.round(w * aspect) + 'px';
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * aspect * dpr);
  cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
}
// 화면 높이에 맞춰 판을 축소 (최소 높이 보장)
// v2.130.1 내용 높이 − 화면 높이 (전투 중 스크롤을 잠가 문서 높이가 화면과 같아지므로 #app 의 실제 내용 높이로 잰다)
function pageOver() {
  const app = $('app'); if (!app) return document.documentElement.scrollHeight - window.innerHeight;
  const m = app.style.minHeight; app.style.minHeight = '0'; const h = app.offsetHeight; app.style.minHeight = m;
  return h - window.innerHeight;
}
// v2.164.0 화면 배치 3가지: 기본(세로) · tight(짧은 화면: 즐겨찾기와 추천을 한 줄로) · side(폴드 펼침 · 가로: 전장 왼쪽, 정보 · 버튼 오른쪽)
const BOARD_MIN = 260, TIGHT_MIN = 180, SIDE_MIN_W = 600, SIDE_RATIO = 0.8, SIDE_PANEL = 220;
function fitHeight(min) {
  fitCanvas(boardCv, BOARD_ASPECT);
  const over = pageOver(); if (over <= 0) return 0;
  const h0 = boardCv.clientHeight; fitCanvas(boardCv, BOARD_ASPECT * Math.max(Math.min(h0, min), h0 - over) / h0);
  return pageOver();
}
let tightAt = '';   // 짧은 화면 배치로 바뀐 화면 크기: 추천 카드가 나타났다 사라져도 전투 중에 배치가 오가지 않게 같은 크기에서는 유지
function resize() {
  const W = window.innerWidth, H = window.innerHeight, app = $('app'), cl = document.body.classList;
  const side = W >= SIDE_MIN_W && W >= H * SIDE_RATIO;
  const size = `${W}x${H}`, keep = !side && tightAt === size; if (!keep) tightAt = '';
  cl.toggle('tight', keep); cl.toggle('side', side);
  if (side) {
    const cs = getComputedStyle(app), px = k => parseFloat(cs[k]) || 0, inner = Math.min(W, 1100) - px('paddingLeft') - px('paddingRight') - 8, availH = H - px('paddingTop') - px('paddingBottom') - 16;
    const bw = Math.floor(Math.max(200, Math.min(availH / BOARD_ASPECT, inner - SIDE_PANEL - 16)));
    app.style.setProperty('--bw', `${bw + 16}px`); cl.toggle('sidewide', inner - bw - 16 >= 380);
    fitCanvas(boardCv, Math.min(BOARD_ASPECT * 1.12, availH / bw)); return;
  }
  if (keep) { fitHeight(TIGHT_MIN); return; }
  if (fitHeight(BOARD_MIN) > 0) { cl.add('tight'); tightAt = size; fitHeight(TIGHT_MIN); }
}
window.addEventListener('resize', resize);
// v2.169.1 최소화 · 배경화면에서 돌아오면 안드로이드가 그림판의 배율과 미리 그린 그림을 지울 수 있다 → 다시 만들고 크기를 맞춘다
function restoreArt() {
  clearArtCache(); for (const e of bgImgs.values()) e.cache = null;
  $('queue').dataset.ids = ''; resize(); ui.fitOver = pageOver();
}
boardCv.addEventListener('contextrestored', restoreArt);
window.addEventListener('pageshow', e => { if (e.persisted) restoreArt(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) restoreArt(); });

const dims = cv => {
  const w = cv.clientWidth, h = cv.clientHeight, ch = h / (CFG.H + BOARD_PAD);
  return { w, h, cw: w / CFG.W, ch, pad: ch * BOARD_PAD };
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// 도트 슬라임: 셀 크기에 맞는 최대 정수배로 그림
function pixelText(ctx, text, x, y, size, fill, align = 'center') {
  ctx.font = `bold ${size}px "Courier New", monospace`; ctx.textAlign = align;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(16,21,31,.85)'; ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y);
}

function hpBar(ctx, x, y, w, ratio, col) {
  ctx.fillStyle = '#2e251d'; ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = col; ctx.fillRect(x, y, Math.max(0, Math.min(1, ratio)) * w, 4);
}

// v2.100.0 한 칸에 고블린 2마리: 체력바 하나를 반으로 잘라 왼쪽 = 슬라임층 · 오른쪽 = 메가층
function hpBarSplit(ctx, x, y, w, rl, rr, col) {
  const h = w / 2;
  ctx.fillStyle = '#2e251d'; ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = col; ctx.fillRect(x, y, Math.max(0, Math.min(1, rl)) * (h - 1), 4); ctx.fillRect(x + h + 1, y, Math.max(0, Math.min(1, rr)) * (h - 1), 4);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(x + h - 0.5, y - 1, 1, 6);
}
// v2.147.0 도핑 중 한 칸에 3~4마리: cols열로 작게 나눠 그리고 각자 체력바를 붙인다
function drawPack(ctx, list, x, y, w, h, cols, motion) {
  const rows = Math.ceil(list.length / cols), cw = w / cols, ch = h / rows;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  list.forEach((o, i) => {
    const cx = x + cw * (i % cols) + cw / 2, by = y + ch * (Math.floor(i / cols) + 1), mo = motion(o, 'trapped');
    drawGoblinArt(ctx, o.type, !!(o.st.freeze && o.st.freeze.t > 0), cx, by - 5, Math.min(cw * 1.05, ch - 5), { ...mo, tilt: (mo.tilt || 0) * 0.4, dx: (mo.dx || 0) * 0.4 });
    ctx.fillStyle = '#2e251d'; ctx.fillRect(cx - cw * 0.4, by - 4, cw * 0.8, 3);
    ctx.fillStyle = '#ff5a5a'; ctx.fillRect(cx - cw * 0.4, by - 4, cw * 0.8 * Math.max(0, Math.min(1, o.hp / o.maxhp)), 3);
  });
  ctx.restore();
}
const pitPair = list => list.length > 1 ? [list.find(o => o.pl !== 'm') || list[0], list.find(o => o.pl === 'm') || list[1]] : null;

// ---------- 전장 ----------
// 경로가 챕터마다 바뀌므로 새 게임마다 다시 만든다
let PATH_IDX = new Map();
const rebuildPathIdx = () => { PATH_IDX = new Map(PATH.map(([x, y], i) => [`${x},${y}`, i])); };

// 원소 배지: 고블린이 갇혀 슬라임 그림의 원소 글자가 가려질 때 칸 오른쪽 위에 표시
function elemBadge(ctx, sl, X, Y, cw) {
  const txt = sl.label, fs = txt.length > 3 ? 10 : 12;
  ctx.font = `bold ${fs}px sans-serif`;
  const bw = Math.max(22, ctx.measureText(txt).width + 10), bh = fs + 8;
  const bx = X + cw - bw - 4, by = Y + 4;
  ctx.fillStyle = sl.color; ctx.strokeStyle = '#1e1711'; ctx.lineWidth = 2;
  roundRect(ctx, bx, by, bw, bh, 6); ctx.fill(); ctx.stroke();
  pixelText(ctx, txt, bx + bw / 2, by + bh - 5, fs, '#ffffff');
}

// 속성 아이콘: 칸 오른쪽 위 (합성 슬라임은 2개). 고블린이 갇히면 원소 배지가 이 자리를 덮는다
function attrIcons(ctx, sl, X, Y, cw) {
  ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
  const n = Math.min(2, sl.attrs.length);
  sl.attrs.slice(0, 2).forEach((a, i) => {
    const cx = X + cw - 12 - (n - 1 - i) * 17;
    ctx.fillStyle = 'rgba(16,21,31,.75)'; ctx.beginPath(); ctx.arc(cx, Y + 12, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(ATTRS[a].icon, cx, Y + 16);
  });
}

function lvTag(ctx, sl, X, Y) {
  const txt = `Lv${sl.lv}${sl.kind === 'compound' ? '★' : sl.kind === 'fusion' ? '✦' : sl.kind === 'joke' ? '♪' : sl.kind === 'mixture' ? '◇' : ''}`;
  ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(16,21,31,.85)'; ctx.strokeText(txt, X + 5, Y + 14);
  ctx.fillStyle = sl.lv >= 5 ? '#ffb347' : sl.kind === 'compound' ? '#ffd34d' : sl.kind === 'fusion' ? '#ff9de2' : sl.kind === 'mixture' ? '#c9b6ff' : '#f5eee8';
  ctx.fillText(txt, X + 5, Y + 14);
}

function goblinStatus(ctx, gb, x, y) {
  let k = 0;
  for (const [n, e] of Object.entries(gb.st)) if (e.t > 0) {
    ctx.fillStyle = STATUS[n].color; ctx.fillRect(Math.round(x), Math.round(y + k * 6), 5, 5); k++;
  }
}

// 고블린 그림 크기 (1 = 한 칸): 일반 고블린·군단 0.5 · 고블린 왕 1.2 · 오우거·폭식 1.5 (GOBLINS[].size)
const GOBLIN_DRAW = 0.5;
// v2.93.0 전투판 배경 그림 (밝은 테마). 챕터 · 탑 · 입문 단계별로 assets/bg_*.webp, 로딩 전 · 실패 시에는 기존 단색
const BOARD_BG = { 1: 'forest', 2: 'volcano', 3: 'snow', 4: 'swamp', 5: 'castle', 6: 'desert', 7: 'plateau', 8: 'sea', 9: 'ruins', 10: 'emperor' };
const INTRO_BG = ['grass', 'meadow', 'sakura'];
const bgKeyOf = g => (g.intro ? INTRO_BG[(g.intro - 1) % INTRO_BG.length] : g.tower ? 'tower' : BOARD_BG[g.raid ? CORE_CHAPTERS : g.chapter] || null);
const bgImgs = new Map();   // key → { img, ok, bar(헤더 띠 색) }
function bgOf(key) {
  if (!key) return null;
  let e = bgImgs.get(key);
  if (!e) {
    e = { img: new Image(), ok: false, bar: '#47382b', cache: null };
    e.img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(e.img, 0, 0, 1, 1); const [r, g2, b] = x.getImageData(0, 0, 1, 1).data; e.bar = `rgb(${Math.round(r * 0.3 + 26)},${Math.round(g2 * 0.3 + 32)},${Math.round(b * 0.3 + 46)})`; } catch { /* 색 추출 실패 시 기본 띠 색 */ } e.ok = true; };
    e.img.onerror = () => { e.ok = false; };
    e.img.src = `assets/bg_${key}.webp`; bgImgs.set(key, e);
  }
  return e.ok ? e : null;
}
function drawBoard() {
  const g = ui.g, ctx = bctx, { w, h, cw, ch, pad } = dims(boardCv);
  if (w && h) ctx.setTransform(boardCv.width / w, 0, 0, boardCv.height / h, 0, 0);   // v2.169.1 배율을 매번 지정 (앱 복귀 때 초기화되면 판이 축소되던 문제)
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = g.ch.color; ctx.fillRect(0, 0, w, h); // 챕터별 바탕색 (그림이 없을 때)
  const bg = bgOf(bgKeyOf(g)), boardH = ch * CFG.H;
  if (bg) {   // v2.93.0 밝은 배경 그림: 판(5×5) 영역에 꽉 채우고, 위 정보 띠는 그림 평균색을 어둡게 섞은 색
    if (!bg.cache || bg.cache.width !== Math.round(w) || bg.cache.height !== Math.round(boardH)) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(boardH); c.getContext('2d').drawImage(bg.img, 0, 0, c.width, c.height); bg.cache = c; }
    ctx.fillStyle = bg.bar; ctx.fillRect(0, 0, w, pad); ctx.drawImage(bg.cache, 0, pad);
  } else { ctx.fillStyle = '#47382b'; ctx.fillRect(0, 0, w, pad); }
  // 입구가 맨 윗줄이면 그 칸 위에 진입 표시 (맨 아래 입구는 칸 안 '입구' 표시만)
  if (PATH[0][1] === 0) pixelText(ctx, '▼ 고블린 진입', Math.min(w - 64, Math.max(64, PATH[0][0] * cw + cw / 2)), pad - 6, 14, '#9fe08a');   // v2.26.12: 크게
  pixelText(ctx, g.tower ? `${g.tse ? `🌀 시즌 ${g.tse.no}` : '♾ 무한의 탑'} ${g.round}층` : g.intro ? `🌱 ${g.ch.name}` : `${g.chapter}. ${g.ch.name}`, w - 6, 16, 12, '#ffd34d', 'right');
  // 필드 약화(−)만 판 위에 표시 (v2.26.12: 위쪽 안내줄 대신). 탑은 공개 디버프, 챕터는 환경 약화
  { const env = g.tower ? debuffText(g.debuff) : Object.entries(g.envBoost || g.ch.boost || {}).filter(([, m]) => m < 1).map(([a, m]) => `${attrTxt(a)} -${Math.round((1 - m) * 100)}%`).join(' ');
    if (env) pixelText(ctx, env, w - 6, 34, 12, '#ff7b7b', 'right');
    // v2.26.15: 보스 미리 알림 (보스·이벤트 라운드면 깜빡이는 빨강)
    // 골드 버닝 (챕터 연속 승리 보너스): 판 위 첫 줄 가운데
    { const bl = burnLevel(PROF); if (bl && !g.tower && !g.raid) pixelText(ctx, `🔥골드 ×${BURN_MULS[bl]}`, 6, 52, 12, '#ff9a3c', 'left'); }   // 셋째 줄 왼쪽 (메가 목록과 겹치지 않게)
    const bs = bossSched(g), blink = bs.alert && Math.sin(performance.now() / 260) > -0.2;
    pixelText(ctx, bs.text, w - 6, 52, 12, bs.alert ? (blink ? '#ff5a5a' : '#ffb0b0') : '#ffd34d', 'right'); }
  // 메가 보유 현황 (원소 메가는 제한 없음, 조합 메가는 동시 COMBO_MEGA_MAX마리)
  // v2.31.1: 메가 이름 · ★ · 체력은 판 위 칸이 아니라 위쪽 정보줄에 (칸 글자와 겹치지 않게). 2줄까지, 나머지는 +n
  { const ms = g.megas;
    if (!ms.length) pixelText(ctx, '메가 없음', 6, 16, 12, '#cdbbac', 'left');
    if (ms.length <= 2) ms.forEach((m, i) => pixelText(ctx, `${m.name.replace('메가 ', '메가')}${m.star > 1 ? '★' + m.star : ''} ${Math.max(0, Math.round(m.hp))}/${m.maxhp}`, 6, 16 + i * 18, 12, m.color || '#ffd34d', 'left'));
    else ms.slice(0, 8).forEach((m, i) => {          // v2.31.2: 3개 이상이면 작은 칩(속성 아이콘 + ★ + 체력 막대), 한 줄에 4개 × 2줄
      const x = 6 + (i % 4) * 44, y = 15 + Math.floor(i / 4) * 19, nm = String(m.label || '').slice(0, 3);   // 원소 이름(불·전기·O·Fe…) + ★단계
      pixelText(ctx, `${nm}${m.star > 1 ? '★' + m.star : ''}`, x, y, 11, m.color || '#ffd34d', 'left');
      ctx.fillStyle = '#2e251d'; ctx.fillRect(x, y + 3, 38, 3);
      ctx.fillStyle = m.hp / m.maxhp > 0.3 ? '#6be08a' : '#ff6a5a'; ctx.fillRect(x, y + 3, 38 * Math.max(0, Math.min(1, m.hp / m.maxhp)), 3);
      if (i === 7 && ms.length > 8) pixelText(ctx, `+${ms.length - 8}`, x + 40, y, 11, '#cdbbac', 'left');
    }); }
  ctx.save(); ctx.translate(0, pad); // 이하 좌표는 판(5x5) 기준
  { const sk = ui.shake, nowS = performance.now(); if (sk && nowS - sk.t0 < sk.dur) { const k = 1 - (nowS - sk.t0) / sk.dur; ctx.translate(Math.sin(nowS / 16) * sk.amp * k, Math.cos(nowS / 13) * sk.amp * k * 0.7); } else if (sk) ui.shake = null; }   // v2.81.0 화려: 짧은 흔들림
  // 칸 이동 보간: 틱마다 바뀐 경로 위치(idx)를 짧은 시간 동안 부드럽게 이동
  // 일반: 틱의 60% 동안 이동. 느린 고블린(spd<1, 초대형): 다음 이동까지 쉬지 않고 천천히 걷도록 1/spd 틱에 걸쳐 이동
  const now = performance.now(), tickMs = CFG.TICK_MS / ui.speed;
  const moveMsOf = gb => (gb.spd < 1 ? (tickMs / gb.spd) * 0.95 : Math.min(900, tickMs * 0.6));
  const isBig = gb => (GOBLINS[gb.type].size || 1) > 1;
  const bigs = []; // 2칸 크기 고블린은 다른 칸에 가려지지 않도록 마지막에 그림
  const badges = []; // 원소 배지는 모든 고블린 위에 그림
  const live = new Set();
  const inside = new Map(), walking = [];
  for (const gb of g.goblins) {
    live.add(gb.id);
    const prev = ui.hpPrev.get(gb.id);
    if (prev !== undefined && gb.hp < prev - 0.01) ui.hitUntil.set(gb.id, now + 140);
    ui.hpPrev.set(gb.id, gb.hp);
    let a = ui.anim.get(gb.id);
    if (!a) { a = { from: gb.idx, to: gb.idx, t0: 0, flip: false }; ui.anim.set(gb.id, a); }
    if (a.to !== gb.idx) { a.from = a.to; a.to = gb.idx; a.t0 = now; }
    const p = a.t0 ? Math.min(1, (now - a.t0) / moveMsOf(gb)) : 1;
    const tankBoss = !!g.tank && gb.type === g.raid;   // v2.90.1 철벽 방패: 경로 번호가 아닌 칸 좌표로 이동 → 3×3 전장 밖 칸을 스치지 않음
    const pos = a.from + (a.to - a.from) * p;
    const i0 = tankBoss ? a.from : Math.floor(pos), i1 = tankBoss ? a.to : Math.min(PATH.length - 1, Math.ceil(pos)), f = tankBoss ? p : pos - i0;
    const [x0, y0] = PATH[i0], [x1, y1] = PATH[i1];
    if (x1 !== x0) a.flip = x1 < x0;
    const moving = p < 1;
    if (gb.pit && !moving) {
      if (!inside.has(gb.idx)) inside.set(gb.idx, []);
      inside.get(gb.idx).push(gb);
    } else {
      walking.push({ gb, fx: x0 + (x1 - x0) * f, fy: y0 + (y1 - y0) * f, moving, flip: a.flip });
    }
  }
  for (const id of ui.anim.keys()) if (!live.has(id)) { ui.anim.delete(id); ui.hpPrev.delete(id); ui.hitUntil.delete(id); }
  // 걷기 프레임: 배속에 맞춰 재생 속도도 빨라짐. 느린 고블린은 이동 시간이 길어 자연스럽게 천천히 걷는다
  // 절차적 움직임 (걷기 프레임이 없는 고블린): 걷기=통통 튐+기울기+착지 찌그러짐, 정지=숨쉬기, 갇힘=버둥거림
  const motion = (gb, state) => {
    const frozen = !!(gb.st.freeze && gb.st.freeze.t > 0);
    const hit = (ui.hitUntil.get(gb.id) || 0) > now;
    if (frozen) return { hit };
    const seed = (gb.id % 7) * 0.9;
    if (state === 'trapped') return { tilt: Math.sin(now / 85 + seed) * 0.13, dx: Math.sin(now / 55 + seed) * 1.2, hit };
    if (walkFrames(gb.type)) return { hit };
    if (state === 'walk') {
      const ph = (now * ui.speed * Math.min(1, gb.spd)) / 115 + seed, s1 = Math.abs(Math.sin(ph));
      return { bob: s1 * 5, tilt: Math.sin(ph) * 0.09, squash: (1 - s1) * 0.07, hit };
    }
    return { squash: (Math.sin(now / 480 + seed) + 1) * 0.018, hit };
  };
  const frameOf = (gb, moving) => (moving && walkFrames(gb.type) ? Math.floor((now * ui.speed * Math.min(1, gb.spd * 1.6)) / walkFrameMs(gb.type)) % walkFrames(gb.type) : 0);

  // 칸 바닥
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) {
    const X = x * cw, Y = y * ch, i = PATH_IDX.get(`${x},${y}`);
    if (g.intro && i === undefined) continue;   // v2.83.0 입문 판: 쓰지 않는 칸은 그리지 않음
    if (bg) {   // 밝은 배경 위: 반투명 흰 칸 + 옅은 테두리
      ctx.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.22)'; roundRect(ctx, X + 2, Y + 2, cw - 4, ch - 4, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(40,52,78,.28)'; ctx.lineWidth = 1.5; roundRect(ctx, X + 2.5, Y + 2.5, cw - 5, ch - 5, 7); ctx.stroke();
    } else { ctx.fillStyle = (x + y) % 2 ? '#6f5e4e' : '#786555'; roundRect(ctx, X + 2, Y + 2, cw - 4, ch - 4, 7); ctx.fill(); }
    ctx.fillStyle = bg ? 'rgba(40,52,78,.55)' : 'rgba(255,255,255,.28)'; ctx.font = '9px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(`${x + 1},${y + 1}`, X + cw - 5, Y + ch - 5);
    if (i === 0) { ctx.fillStyle = bg ? '#1f7a3a' : '#9fe08a'; ctx.font = 'bold 10px sans-serif'; ctx.fillText('입구', X + cw - 5, Y + 13); }
    if (i === PATH.length - 1) {                       // v2.26.12: 거점 칸 테두리 하이라이트 (피해를 받으면 잠깐 밝게)
      const hurt = (ui.baseHitUntil || 0) > now, a = hurt ? 1 : 0.55 + 0.25 * Math.sin(now / 400);
      ctx.save(); ctx.strokeStyle = `rgba(255,90,90,${a})`; ctx.lineWidth = hurt ? 4 : 3; ctx.shadowColor = '#ff4040'; ctx.shadowBlur = hurt ? 12 : 6;
      roundRect(ctx, X + 3, Y + 3, cw - 6, ch - 6, 7); ctx.stroke(); ctx.restore();
      ctx.fillStyle = bg ? '#c0262d' : '#ff8a8a'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('🏰거점', X + cw - 5, Y + 15);
    }
  }
  // ㄹ자 경로선
  ctx.strokeStyle = bg ? 'rgba(196,120,10,.6)' : 'rgba(255,211,77,.3)'; ctx.lineWidth = 3; ctx.setLineDash([5, 6]);
  ctx.beginPath();
  PATH.forEach(([x, y], i) => { const px = x * cw + cw / 2, py = y * ch + ch / 2; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  ctx.stroke(); ctx.setLineDash([]);
  drawWide(ctx, g, cw, ch);   // v2.182.0 선택한 비밀 슬라임의 범위
  // 메가 슬라임 (3x3 구역)
  for (const m of g.megas) {
    // 구역 안 슬라임이 잘 보이도록 메가 그림은 연하게(MEGA_ALPHA), 구역은 노란 테두리로 표시
    // v2.31.0: 점선 테두리 + 옅은 색(메가 색) + 가운데 그림 하나 · ★ 단계 표시
    const mc = m.color || '#ffd34d';
    ctx.save(); ctx.globalAlpha = 0.06; ctx.fillStyle = mc; ctx.fillRect(m.zx * cw, m.zy * ch, cw * 3, ch * 3); ctx.restore();
    ctx.globalAlpha = 0.28;   // v2.31.2: 더 투명하게 (0.55 → 0.28)
    drawSlimeArt(ctx, m, (m.zx + 1.5) * cw, (m.zy + 2.2) * ch, cw * 1.7, ch * 1.5);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = mc; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.strokeRect(m.zx * cw + 2, m.zy * ch + 2, cw * 3 - 4, ch * 3 - 4); ctx.setLineDash([]);
    // (v2.31.1: 구역 위 이름·체력 글자는 칸 글자와 겹쳐서 제거 → 위쪽 정보줄에 표시)
  }
  // 슬라임 + 슬라임 안에 갇힌 고블린
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) {
    const X = x * cw, Y = y * ch, sl = getCell(g, x, y, 0);
    const trapped = inside.get(PATH_IDX.get(`${x},${y}`)) || [];
    const isSel = ui.sel?.t === 'c' && ui.sel.x === x && ui.sel.y === y;
    const inCombo = ui.comboList.some(p => p.x === x && p.y === y);
    if (sl && trapped.length) {
      // C. 칸 분할: 위 띠 = 갇힌 고블린(아이콘·이름·체력바), 아래 = 슬라임 (서로 가리지 않음)
      const pair = pitPair(trapped), gb = pair ? pair[0] : trapped[0], stripH = Math.round(ch * 0.3), sx = X + 4, sy = Y + 4, sw = cw - 8;
      const art = drawSlimeArt(ctx, sl, X + cw / 2, Y + ch - 8, cw * 0.96, ch - stripH - 8);
      if (art.label) pixelText(ctx, art.label, X + cw / 2, art.rect.y + art.rect.h * 0.86, Math.round(Math.min(cw, ch) * (art.label.length > 3 ? 0.14 : art.label.length > 2 ? 0.16 : 0.19)), '#ffffff');
      lvTag(ctx, sl, X, Y + stripH + 2);
      if (sl.sealed > 0) pixelText(ctx, '봉인', X + cw - 6, Y + stripH + 16, 10, '#c27bff', 'right');
      hpBar(ctx, X + 8, Y + ch - 8, cw - 16, sl.hp / sl.maxhp, '#6be08a');
      ctx.fillStyle = 'rgba(58,36,46,0.95)'; roundRect(ctx, sx, sy, sw, stripH, 6); ctx.fill();
      if (trapped.length > 2) drawPack(ctx, trapped.slice(0, 4), sx + 2, sy, sw - 4, stripH, Math.min(4, trapped.length), motion);
      else if (pair) {   // v2.100.0 두 마리: 아이콘을 좌우로 나눠 겹치지 않게 · 체력바 하나를 반으로 (왼쪽 슬라임층, 오른쪽 메가층)
        const iconSize = Math.round(stripH * 0.62), halfW = sw / 2;
        ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, sw, stripH); ctx.clip();
        pair.forEach((o, i) => { const mo2 = motion(o, 'trapped'), fr = !!(o.st.freeze && o.st.freeze.t > 0);
          drawGoblinArt(ctx, o.type, fr, sx + halfW * i + halfW / 2, sy + stripH * 0.8, iconSize, { ...mo2, tilt: (mo2.tilt || 0) * 0.4, dx: (mo2.dx || 0) * 0.4 }); });
        ctx.restore();
        hpBarSplit(ctx, sx + 4, sy + stripH - 7, sw - 8, pair[0].hp / pair[0].maxhp, pair[1].hp / pair[1].maxhp, '#ff5a5a');
        goblinStatus(ctx, pair[0], sx + halfW - 4, sy + 2); goblinStatus(ctx, pair[1], sx + sw - 7, sy + 2);
      } else {
      const frozen = !!(gb.st.freeze && gb.st.freeze.t > 0), mo = motion(gb, 'trapped');
      const iconSize = stripH - 2;
      ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, sw, stripH); ctx.clip(); // 아이콘이 띠 밖으로 나가지 않게
      drawGoblinArt(ctx, gb.type, frozen, sx + iconSize / 2 + 2, sy + stripH, iconSize, { ...mo, tilt: (mo.tilt || 0) * 0.5, dx: (mo.dx || 0) * 0.5 });
      ctx.restore();
      const tx = sx + iconSize + 5, tw = sw - iconSize - 9;
      ctx.font = `bold ${Math.max(9, Math.round(stripH * 0.36))}px sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd6d6';
      ctx.fillText(GOBLINS[gb.type].name + (trapped.length > 1 ? ` +${trapped.length - 1}` : ''), tx, sy + stripH * 0.45);
      hpBar(ctx, tx, sy + stripH * 0.62, tw, gb.hp / gb.maxhp, '#ff5a5a');
      goblinStatus(ctx, gb, sx + sw - 7, sy + 2);
      }
      ctx.strokeStyle = '#ff4040'; ctx.lineWidth = 2.5; roundRect(ctx, X + 2, Y + 2, cw - 4, ch - 4, 7); ctx.stroke();
    } else if (sl) {
      const pk = popScale(x, y, now);
      if (pk !== 1) { ctx.save(); ctx.translate(X + cw / 2, Y + ch - 8); ctx.scale(1 / pk, pk); ctx.translate(-(X + cw / 2), -(Y + ch - 8)); }   // v2.81.0 합체 팝: 아래를 고정하고 늘어났다 찌그러짐
      const art = drawSlimeArt(ctx, sl, X + cw / 2, Y + ch - 10, cw * 0.94, ch - 18);
      if (art.label) pixelText(ctx, art.label, X + cw / 2, art.rect.y + art.rect.h * 0.86, Math.round(Math.min(cw, ch) * (art.label.length > 3 ? 0.15 : art.label.length > 2 ? 0.17 : 0.21)), '#ffffff');
      lvTag(ctx, sl, X, Y);
      attrIcons(ctx, sl, X, Y, cw);
      if (g.tse) {   // v2.173.0 탑 시즌: 🌀 시즌 메가 원소 · 버프 받는 조합 슬라임
        if (sl.kind === 'element') { if (tseMegaOk(g, sl.key)) pixelText(ctx, '🌀', X + cw - 6, Y + 33, 14, '#d9a8ff', 'right'); }
        else { const bf = tseBuff(g, sl.kind, sl.key); if (bf > CFG.COMBO_BUFF) pixelText(ctx, `▲${bf}배`, X + cw - 5, Y + 33, 11, '#ffd34d', 'right'); }   // v2.179.1 기본 배율은 표시하지 않고 추천 조합 2배만
      }
      if (ultReady(g, sl)) pixelText(ctx, '⚡', X + cw - 10, Y + ch - 14, 13, '#ffd34d', 'center');   // v2.82.0 필살기 사용 가능
      if (sl.sealed > 0) pixelText(ctx, '봉인', X + cw - 6, Y + 14, 10, '#c27bff', 'right');
      hpBar(ctx, X + 8, Y + ch - 8, cw - 16, sl.hp / sl.maxhp, '#6be08a');
      if (pk !== 1) ctx.restore();
      if (sl.kind === 'joke') { const gi = gradeInfo(gradeStep(PROF, sl.key)); if (gi.i > 0) { ctx.strokeStyle = gi.color; ctx.lineWidth = 2.5; roundRect(ctx, X + 2, Y + 2, cw - 4, ch - 4, 7); ctx.stroke(); } }   // v2.166.0 등급 색 테두리 (S부터)
    } else if (trapped.length) {
      // 메가 구역 안에 갇힌 고블린
      const pair = trapped.every(o => !isBig(o)) ? pitPair(trapped) : null;
      if (pair && trapped.length > 2) {
        drawPack(ctx, trapped.slice(0, 4), X + 4, Y + 4, cw - 8, ch - 8, 2, motion);
        ctx.strokeStyle = '#ff4040'; ctx.lineWidth = 2.5; roundRect(ctx, X + 2, Y + 2, cw - 4, ch - 4, 7); ctx.stroke();
      } else if (pair) {   // v2.100.0 두 마리: 좌우로 나눠 그리고 체력바를 반으로
        pair.forEach((gb, i) => drawGoblinArt(ctx, gb.type, false, X + cw * (i ? 0.73 : 0.27), Y + ch - 8, Math.min(cw, ch) * GOBLIN_DRAW * 0.72 * (GOBLINS[gb.type].scale || 1), motion(gb, 'trapped')));
        hpBarSplit(ctx, X + 8, Y + 18, cw - 16, pair[0].hp / pair[0].maxhp, pair[1].hp / pair[1].maxhp, '#ff5a5a');
        ctx.strokeStyle = '#ff4040'; ctx.lineWidth = 2.5; roundRect(ctx, X + 2, Y + 2, cw - 4, ch - 4, 7); ctx.stroke();
      } else for (const gb of trapped) {
        if (isBig(gb)) { bigs.push({ gb, trappedIn: null, x, y, moving: false, flip: ui.anim.get(gb.id)?.flip }); continue; }
        drawGoblinArt(ctx, gb.type, false, X + cw / 2, Y + ch - 8, Math.min(cw, ch) * GOBLIN_DRAW * (GOBLINS[gb.type].scale || 1), motion(gb, 'trapped'));
        hpBar(ctx, X + 8, Y + 18, cw - 16, gb.hp / gb.maxhp, '#ff5a5a');
        ctx.strokeStyle = '#ff4040'; ctx.lineWidth = 2.5; roundRect(ctx, X + 2, Y + 2, cw - 4, ch - 4, 7); ctx.stroke();
      }
    }
    if (isSel || inCombo) { ctx.strokeStyle = inCombo ? '#6be08a' : '#ffd34d'; ctx.lineWidth = 3; roundRect(ctx, X + 3, Y + 3, cw - 6, ch - 6, 7); ctx.stroke(); }
  }
  // 걷는 고블린 (도착한 칸에 슬라임이 있으면 칸 오른쪽 위로 비켜서 지나감)
  // 같은 칸을 나란히 걷는 고블린은 좌우로 살짝 벌려 그린다
  const laneOf = new Map(), laneCnt = new Map();
  for (const wk of walking) { if (isBig(wk.gb)) continue; const k = `${Math.round(wk.fx)},${Math.round(wk.fy)}`; const n = laneCnt.get(k) || 0; laneOf.set(wk.gb.id, n); laneCnt.set(k, n + 1); }
  for (const wk of walking) {
    const { gb } = wk;
    if (isBig(gb)) { bigs.push({ gb, trappedIn: null, x: wk.fx, y: wk.fy, moving: wk.moving, flip: wk.flip }); continue; }
    const lanes = laneCnt.get(`${Math.round(wk.fx)},${Math.round(wk.fy)}`) || 1, laneDx = lanes > 1 ? ((laneOf.get(gb.id) || 0) - (lanes - 1) / 2) * (lanes > 2 ? 0.24 : 0.4) * cw : 0;
    const cx0 = Math.round(wk.fx), cy0 = Math.round(wk.fy);
    const idxHere = PATH_IDX.get(`${cx0},${cy0}`);
    const occupied = !wk.moving && (!!getCell(g, cx0, cy0, 0) || inside.has(idxHere));
    const frozen = !!(gb.st.freeze && gb.st.freeze.t > 0);
    const size = Math.min(cw, ch) * (occupied ? GOBLIN_DRAW * 0.8 : GOBLIN_DRAW) * (GOBLINS[gb.type].scale || 1);   // 공성 고블린 0.7칸
    const cx = wk.fx * cw + (occupied ? cw * 0.72 : cw / 2) + (occupied ? 0 : laneDx), bottom = wk.fy * ch + (occupied ? ch * 0.62 : ch - 8) - ((laneOf.get(gb.id) || 0) % 2 ? 4 : 0);
    const rc = drawGoblinArt(ctx, gb.type, frozen, cx, bottom, size, { frame: frameOf(gb, wk.moving), flip: wk.flip, ...motion(gb, wk.moving ? 'walk' : 'idle') });
    hpBar(ctx, cx - size * 0.4, Math.max(wk.fy * ch + 3, rc.y - 6), size * 0.8, gb.hp / gb.maxhp, '#ff5a5a');
    goblinStatus(ctx, gb, cx + size * 0.42, rc.y);
  }
  // 큰 고블린 (오우거·폭식 1.5칸, 고블린 왕 1.2칸): 발은 현재 칸 바닥, 몸은 위 칸까지. 맨 윗줄에서는 판 밖으로 잘리지 않게 아래로 보정
  for (const bg of bigs) {
    const { gb } = bg, cells = GOBLINS[gb.type].size || 2;
    const size = Math.min(cw, ch) * cells;
    const frozen = !!(gb.st.freeze && gb.st.freeze.t > 0);
    let cx = bg.x * cw + cw / 2; const bottom = bg.y * ch + ch - 4;
    const rc = drawGoblinArt(ctx, gb.type, frozen, cx, bottom, size, { frame: frameOf(gb, bg.moving), flip: !!bg.flip, clampW: w, ...motion(gb, bg.moving ? 'walk' : 'idle') });
    cx = rc.x + rc.w / 2; // 판 가장자리 보정된 몸 위치 기준으로 체력바 정렬
    hpBar(ctx, cx - size * 0.3, Math.max(2 - pad, rc.y - 6), size * 0.6, gb.hp / gb.maxhp, '#ff5a5a');
    goblinStatus(ctx, gb, cx + size * 0.32, Math.max(2 - pad, rc.y));
  }
  // 처치 먼지 효과: 회색 원이 퍼지며 사라짐
  ui.puffs = ui.puffs.filter(p => now - p.t0 < 450);
  for (const p of ui.puffs) {
    const [px, py] = PATH[Math.min(p.idx, PATH.length - 1)], a = (now - p.t0) / 450;
    ctx.globalAlpha = 1 - a; ctx.fillStyle = '#e7e0d9';
    for (let k = 0; k < 6; k++) {
      const ang = k * Math.PI / 3 + p.seed, r = 4 + a * cw * 0.35;
      ctx.beginPath(); ctx.arc(px * cw + cw / 2 + Math.cos(ang) * r, py * ch + ch * 0.6 + Math.sin(ang) * r * 0.6, 3.5 * (1 - a) + 1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  for (const [sl, X, Y] of badges) elemBadge(ctx, sl, X, Y, cw);
  drawMergeFx(ctx, cw, ch, now); drawVolley(ctx, cw, ch, now);
  if (g.tank) {   // v2.89.0 탱커 레이드: 3×3 전장 표시 (바깥 16칸은 슬라임 · 메가 준비 구역)
    const ax = CFG.RAID_TANK_ZX * cw, ay = CFG.RAID_TANK_ZY * ch;
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,170,60,0.9)'; ctx.setLineDash([8, 5]); roundRect(ctx, ax + 2, ay + 2, cw * 3 - 4, ch * 3 - 4, 10); ctx.stroke(); ctx.setLineDash([]);
    pixelText(ctx, '⚔ 전장 3×3', ax + cw * 1.5, ay - 4, 12, '#ffb04d'); ctx.restore();
  }
  if (g.intro && ui.coach?.cells?.length && g.phase !== 'won' && g.phase !== 'over') {   // v2.85.1 입문: 지금 눌러야 할 칸 깜빡임
    const a = 0.45 + 0.4 * Math.sin(now / 160);
    ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,214,77,${a})`; ctx.fillStyle = `rgba(255,214,77,${a * 0.2})`;
    for (const c of ui.coach.cells) { roundRect(ctx, c.x * cw + 3, c.y * ch + 3, cw - 6, ch - 6, 8); ctx.fill(); ctx.stroke(); }
    if (ui.coach.cells.length === 2) { const [p, q] = ui.coach.cells; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(p.x * cw + cw / 2, p.y * ch + ch / 2); ctx.lineTo(q.x * cw + cw / 2, q.y * ch + ch / 2); ctx.stroke(); }
    ctx.restore();
  }
  drawHits(ctx, cw, ch);
  drawFloats(ctx, cw, ch);
  ctx.restore();
}

// v2.127.0 속성 이펙트: 맞은 고블린 칸에 속성별 이미지를 칸 크기에 맞춰 잠깐 그린다 (밝게 겹쳐 고블린이 비쳐 보임)
const FX_ATTRS = ['fire', 'water', 'elec', 'ice', 'wind', 'earth', 'poison', 'rad'];
// 설정 ✨ 연출 > 전투 이펙트: 없음 / 중간(기본) / 화려 (v2.129.0)
const HIT_FX_MODES = [['off', '없음'], ['mid', '중간'], ['fancy', '화려']];
const HIT_FX = { off: null, mid: { ms: 400, max: 10, speed: 5, size: 0.92, alpha: 0.85, pass: 1 }, fancy: { ms: 600, max: 24, speed: 20, size: 1.45, alpha: 1, pass: 1, color: true } };   // color: 속성 색 번짐 + 원색 그대로 그림 (밝게 겹치기만 하면 연한 바닥 위에서 색이 하얗게 날아감)
const hitFxMode = () => { const v = lsGet('esd.hitFx'); return HIT_FX_MODES.some(m => m[0] === v) ? v : 'mid'; };
const hitFxCfg = () => HIT_FX[hitFxMode()];
const FX_IMG = {};
function fxImg(a) {
  if (!FX_ATTRS.includes(a)) return null;
  if (!FX_IMG[a]) { const im = new Image(); im.src = `assets/fx_${a}.png`; FX_IMG[a] = im; }
  const im = FX_IMG[a]; return im.complete && im.naturalWidth > 0 ? im : null;
}
function drawHits(ctx, cw, ch) {
  const now = performance.now();
  const hc = hitFxCfg(); if (!hc) { ui.hits = []; return; }
  ui.hits = ui.hits.filter(h => now - h.t0 < hc.ms);
  if (!ui.hits.length) return;
  ctx.save(); ctx.globalCompositeOperation = hc.color ? 'source-over' : 'lighter';
  for (const h of ui.hits) {
    const im = fxImg(h.a); if (!im) continue;
    const p = PATH[Math.min(h.idx, PATH.length - 1)]; if (!p) continue;
    const k = (now - h.t0) / hc.ms, w = Math.min(cw * hc.size, ch * hc.size * im.naturalWidth / im.naturalHeight) * (0.75 + 0.35 * k), hh = w * im.naturalHeight / im.naturalWidth;
    const cx = p[0] * cw + cw / 2, cy = p[1] * ch + ch / 2, fade = 1 - k;
    if (hc.color) {   // 화려: 속성 색 번짐(바닥) → 원색 이미지 → 밝은 덧칠
      const col = ATTRS[h.a]?.color || '#fff', gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.62);
      gr.addColorStop(0, col + 'cc'); gr.addColorStop(0.55, col + '66'); gr.addColorStop(1, col + '00');
      ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = gr; ctx.fillRect(cx - w * 0.62, cy - w * 0.62, w * 1.24, w * 1.24);
      ctx.globalAlpha = fade; ctx.drawImage(im, cx - w / 2, cy - hh / 2, w, hh);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 * fade; ctx.drawImage(im, cx - w / 2, cy - hh / 2, w, hh); ctx.globalCompositeOperation = 'source-over';
      continue;
    }
    ctx.globalAlpha = hc.alpha * fade;
    for (let i = 0; i < hc.pass; i++) ctx.drawImage(im, cx - w / 2, cy - hh / 2, w, hh);
  }
  ctx.restore();
}

// v2.143.0 떠오르는 피해 · 회복 숫자 정리: ① 같은 칸 · 같은 종류의 숫자는 0.3초 안에 하나로 합산 ② 화면 전체 14개 제한
//   ③ 최근 큰 피해의 1% 미만인 작은 피해는 (이미 떠 있는 숫자에 합쳐질 때를 빼고) 새 숫자를 만들지 않음
const NUM_MERGE_MS = 300, NUM_MAX = 14, NUM_SMALL = 0.01;
function pushNum(idx, v, pre, suf, col, dmg) {
  const now = performance.now();
  if (dmg) ui.dmgRef = Math.max((ui.dmgRef || 0) * 0.995, v);
  const key = `${idx}|${pre}|${col}`;
  const hit = ui.floats.find(f => f.num === key && now - f.t0 < NUM_MERGE_MS);
  if (hit) { hit.sum += v; hit.text = pre + fmt(hit.sum) + suf; return; }
  if (dmg && v < (ui.dmgRef || 0) * NUM_SMALL) return;
  const nums = ui.floats.filter(f => f.num);
  if (nums.length >= NUM_MAX) ui.floats.splice(ui.floats.indexOf(nums[0]), 1);
  ui.floats.push({ idx, text: pre + fmt(v) + suf, num: key, sum: v, col, t0: now, dx: (Math.random() - 0.5) * 18 });
}
function drawFloats(ctx, cw, ch) {
  const now = performance.now();
  ui.floats = ui.floats.filter(f => now - f.t0 < 900);
  for (const f of ui.floats) {
    const [x, y] = PATH[Math.min(f.idx, PATH.length - 1)];
    const a = (now - f.t0) / 900;
    ctx.globalAlpha = 1 - a;
    pixelText(ctx, f.text, x * cw + cw / 2 + f.dx, y * ch + ch * 0.5 - a * 18, 14, f.col);
  }
  ctx.globalAlpha = 1;
}

// ---------- HUD / 큐 ----------
function paintCardArt(cv, sym) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3), w = 46, h = 36;
  cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const e = EL[sym];
  drawSlimeArt(c, { kind: 'element', key: sym, els: [sym], color: e.color, color2: null, label: e.label || sym }, w / 2, h, w, h);
}

function renderQueue() {
  const box = $('queue'); const g = ui.g;
  $('qCount').textContent = `${g.queue.length}/${CFG.QUEUE_MAX}`;
  const ids = g.queue.map(q => q.id).join(',');
  if (box.dataset.ids !== ids) {
    box.dataset.ids = ids; box.textContent = '';
    for (const q of g.queue) {
      const c = document.createElement('div');
      c.className = 'card'; c.dataset.id = q.id; c.style.borderColor = EL[q.sym].color;
      c.setAttribute('role', 'button'); c.setAttribute('aria-label', `${EL[q.sym].name} 슬라임 카드`);
      // 덱 카드도 필드와 같은 그리기 함수(drawSlimeArt)로 그려 두 그림이 항상 같게 한다
      const art = document.createElement('canvas'); art.className = 'cardart';
      paintCardArt(art, q.sym);
      const sp = document.createElement('span'); sp.textContent = EL[q.sym].name;
      const ic = document.createElement('b'); ic.className = 'attr'; ic.textContent = ATTRS[EL[q.sym].attr].icon;
      c.append(art, sp, ic);
      c.addEventListener('pointerdown', e => beginDrag(e, { t: 'q', id: q.id }));
      box.appendChild(c);
    }
  }
  for (const c of box.children) c.classList.toggle('sel', ui.sel?.t === 'q' && ui.sel.id === +c.dataset.id);
}

// v2.37.1 보스 레이드 진행 막대: 깎은 체력(보상 기준 = 가장 많이 깎았던 값) · 30 / 60 / 90% · 처치 구간 표시
function renderRaidBar(g) {
  const on = !!g.raid, bar = $('raidBar'), meta = document.querySelector('.metabar');
  if (bar.hidden === on) { bar.hidden = !on; if (meta) meta.hidden = on; }
  if (!on) return;
  const pct = g.phase === 'won' ? 100 : Math.max(0, Math.min(100, g.raidPct || 0)), b = g.goblins.find(o => o.type === g.raid);
  const now = b ? Math.max(0, Math.round(100 * b.hp / b.maxhp)) : g.phase === 'won' ? 0 : 100;
  const tier = pct >= 100 ? 4 : pct >= 90 ? 3 : pct >= 60 ? 2 : pct >= 30 ? 1 : 0, next = [30, 60, 90, 100][tier];
  $('rbName').textContent = `${BOSS_INFO[g.raid].icon} ${BOSS_INFO[g.raid].name}`;
  $('rbInfo').innerHTML = g.tank ? `총 피해 <b>${Math.round(g.tank.dmg).toLocaleString()}</b> · 보상 단계 ${pct}%${next && next < 100 ? ` · 다음 <b>${next}%</b>` : ' · 🏆 최고 단계'}`
    : `깎은 체력 <b>${pct}%</b> · 남은 체력 ${now}%${next ? ` · 다음 <b>${next === 100 ? '처치' : next + '%'}</b>` : ' · 🏆 처치!'}`;
  $('rbFill').style.width = `${pct}%`;
  for (let i = 0; i < 4; i++) $(`rbT${i}`).classList.toggle('got', tier > i);
}
// v2.128.0 고블린 진행 막대: 초록 = 이번 라운드 처치, 빨강 = 필드 위, 나머지 = 입장 대기
function renderWave(g) {
  const k = $('hWaveKill'), f = $('hWaveField');
  if (g.phase !== 'run' || g.raid) { k.style.width = '0%'; f.style.width = '0%'; ui.wave = null; return null; }
  const live = g.goblins.filter(o => !o.dead).length, waiting = g.spawnList.length, key = `${g.tower ? 'T' : g.chapter}-${g.round}`;
  if (!ui.wave || ui.wave.key !== key) ui.wave = { key, total: waiting + live, k0: g.kills || 0 };
  const killed = Math.max(0, (g.kills || 0) - ui.wave.k0); ui.wave.total = Math.max(ui.wave.total, waiting + live + killed);
  const tot = Math.max(1, ui.wave.total);
  k.style.width = `${Math.round((killed / tot) * 100)}%`; f.style.width = `${Math.round((live / tot) * 100)}%`;
  return killed;
}
// v2.128.1 화면 높이에 다시 맞추기: 전투 중 HUD 높이가 바뀌어도 페이지가 화면보다 길어지지 않게 한다 (0.5초마다 넘침 값이 바뀐 때만)
function refit(now) {
  if (now - (ui.fitAt || 0) < 500) return; ui.fitAt = now;
  const over = pageOver();
  const cw = boardCv.clientWidth, sharp = !cw || Math.abs(boardCv.width - Math.round(cw * Math.min(window.devicePixelRatio || 1, 3))) <= 1;   // v2.169.1 그림판 해상도가 화면과 어긋나도 다시 맞춤
  if (over === ui.fitOver && sharp) return;
  resize(); ui.fitOver = pageOver();
}
function renderHud() {
  const g = ui.g;
  $('hRound').textContent = g.raid ? '레이드' : g.tower ? `탑${g.round}` : g.intro ? `입문${g.round}` : `${g.chapter}-${g.round}`;
  { const bl = burnLevel(PROF), el = $('mBurn'); el.hidden = true; /* v2.28.3: 버닝은 판 위 정보줄에 표시 (위쪽 버튼 줄에서는 숨김) */ el.textContent = `🔥×${BURN_MULS[bl]}`; el.title = `골드 버닝 ${bl}단계: 챕터 골드 ×${BURN_MULS[bl]} (챕터 승리 +1 · 패배 -1)`; }
  $('mGold').textContent = fmt(PROF.gold); $('mCrys').textContent = fmt(PROF.crystals); $('mStone').textContent = fmt(stonesLeft(PROF));
  renderRaidBar(g);                                   // v2.37.1 레이드: 위쪽 버튼 줄 자리에 보스 체력 구간 막대
  $('hBase').textContent = Math.max(0, Math.ceil(g.baseHp));   // 거점 피해가 소수일 수 있어 올림 표시
  $('hBase').style.color = g.baseHp <= 5 ? 'var(--danger)' : '';
  { const mx = Math.max(1, g.mods?.baseHp || g.baseHp || 1), r = Math.max(0, Math.min(1, g.baseHp / mx)), gg = $('hBaseBar'); gg.style.width = `${Math.round(r * 100)}%`; gg.parentElement.className = `gauge${r <= 0.3 ? ' low' : r <= 0.7 ? ' mid' : ''}`;
    const cap = g.intro ? PATH.length : CFG.CAP; $('hCountBar').style.width = `${Math.min(100, Math.round((slimeCount(g) / Math.max(1, cap)) * 100))}%`;
    const hit = performance.now() < (ui.baseHitUntil || 0); if (hit !== !!ui.hitOn) { ui.hitOn = hit; document.body.classList.toggle('basehit', hit); } }
  const waveKilled = renderWave(g);
  refit(performance.now());
  $('hCount').textContent = `${slimeCount(g)}/${g.intro ? PATH.length : CFG.CAP}`;
  renderDope(g); evBadge(g);
  $('bStart').classList.toggle('restgo', !!(g.rest && g.phase === 'prep'));
  $('hPhase').textContent = g.raid && g.phase === 'run' ? `⏱ 남은 ${g.raidLeft ?? CFG.RAID_TIME}초` : g.phase === 'prep' ? (g.rest ? `🏕 쉼터 ${g.prepLeft}` : `준비 ${g.prepLeft}`) : g.phase === 'run' ? `전투 ${g.spawnList.length + g.goblins.length}${waveKilled != null ? ` · 처치 ${waveKilled}` : ''}` : '종료';
  { const de = (g.mods?.dropEvery || CFG.DROP_EVERY) * (g.ev?.drop || 1); $('hTick').style.width = `${Math.min(100, (((g.dropAcc || 0) + ui.acc / CFG.TICK_MS) / de) * 100)}%`; }
  $('bStart').disabled = g.phase !== 'prep';
  $('bShop').disabled = g.phase === 'over' || g.phase === 'won' || !!g.trial;
  $('bUpg').disabled = $('bDeck').disabled = !!g.trial;   // v2.188.0 맛보기 중에는 골드 · 덱 저장이 바뀌는 버튼을 막음
  $('rbShop').disabled = g.phase === 'over' || g.phase === 'won';   // v2.62.0 레이드 중 상점
  // v2.46.0 조합 버튼 하나로 조합 · 메가 (메가는 Lv5 같은 슬라임 3개 선택 시 자동 판별)
  $('bCombo').textContent = ui.combo ? '조합 실행' : '조합';
  $('bCombo').classList.toggle('on', ui.combo);
  $('bSpeed').textContent = `×${ui.speed}`;
  $('bPause').textContent = ui.paused ? '재개' : '정지';
  $('bPause').classList.toggle('on', ui.paused);
  $('bAuto').classList.toggle('on', !!ui.auto); $('bAuto').classList.toggle('merge', !!ui.auto && !ui.autoCfg.mega && !ui.autoCfg.combo); $('bAuto').setAttribute('aria-pressed', String(!!ui.auto));
  $('bAuto').classList.toggle('fa', !!ui.fa);
  $('bAuto').textContent = ui.fa ? faLabel() : autoLabel();   // v2.77.0 자동 · 자동·메가 · 자동·조합 · 자동·겹치기
}

function setInfo(html, op = 1) {
  const el = $('info'); if (el.innerHTML !== html) el.innerHTML = html; el.hidden = !html;
  const o = String(Math.max(0, Math.min(1, op))); if (el.style.opacity !== o) el.style.opacity = o;   // v2.131.0 알림은 마지막 1초 동안 서서히 투명
  // v2.33.1: 화면 가장 아래(버튼 줄 밑)에 고정 표시 — 자리를 미리 비워 두어 판 · 버튼을 가리지 않음
}

// 배율 → 퍼센트 글자 (도감 강화 버프 표시)
const pct = m => `+${Math.round((m - 1) * 100)}%`;

function refreshInfo() {
  const g = ui.g;
  if (ui.combo) {
    const h = recipeHint(g, ui.comboList), mk = megaOfList(g, ui.comboList);
    if (mk) setInfo(`<b>조합 모드</b> · 🌀 <b>메가 ${escHtml(mk.name)}</b> 가능 (Lv5 ×${mk.n})${mk.weak ? ` · 시즌 원소가 아니라 <b>공격 · 체력 ${offTxt}</b>` : ''}${h.state === 'joke' ? ` · <b>${escHtml(h.joke.label)}</b> 조합도 가능 → 실행하면 선택` : ' · 실행하면 메가 생성 (촉매 불필요)'} · 조합 메가 ${comboMegaCount(g)}마리`);
    else setInfo(`<b>조합 모드</b> (촉매 ${g.catalysts}) · 선택 ${ui.comboList.length}개 · ${h.text}${ui.comboList.length === 3 ? ' · Lv5 같은 슬라임 3개면 메가' : ui.comboList.length === 2 && comboPair(g) ? ' · Lv5 같은 조합 슬라임 2개면 메가' : ''}`);
    return;
  }
  // v2.27.0: 슬라임·메가 정보는 판 아래에 표시하지 않음 → 📚 도감에서 확인
  if (ui.sel?.t === 'q') { const q = g.queue.find(v => v.id === ui.sel.id); if (q) { setInfo(`<b>${EL[q.sym].name}(${q.sym})</b> 선택됨 · 판의 칸을 탭해 배치 (같은 원소 위 = 겹치기)`); return; } }
  if (ui.msg !== ui.lastMsg) { ui.lastMsg = ui.msg; ui.msgAt = performance.now(); }
  { const age = performance.now() - (ui.msgAt || 0); setInfo(ui.msg || '', ui.msg ? (age < 1500 ? 1 : 1 - (age - 1500) / 1000) : 1); }   // 평소에는 표시 없음 · 알림은 2.5초 중 마지막 1초 동안 투명해짐 (모드 안내는 그대로 유지)
}

// ---------- 입력 ----------
function cellAt(cv, clientX, clientY) {
  const r = cv.getBoundingClientRect(), { cw, ch, pad } = dims(cv);
  const x = Math.floor((clientX - r.left) / cw), y = Math.floor((clientY - r.top - pad) / ch);
  if (x < 0 || y < 0 || x >= CFG.W || y >= CFG.H) return null;
  if (ui.g?.intro && !PATH_IDX.has(`${x},${y}`)) return null;   // v2.83.0 입문 판: 길이 아닌 칸은 누를 수 없음
  return { x, y, z: 0 };
}

function flash(res) { ui.msg = res.msg; if (!res.ok) sfx('error'); if (!res.ok && navigator.vibrate) { try { navigator.vibrate(30); } catch { /* 미지원 */ } } }

function applyDrop(src, cell) {
  const g = ui.g;
  if (src.t === 'q') {
    const qi = g.queue.findIndex(q => q.id === src.id);
    if (qi < 0) return { ok: false, msg: '이미 사용된 슬라임입니다.' };
    return placeFromQueue(g, qi, cell.x, cell.y, cell.z);
  }
  return moveSlime(g, src, cell);
}

// 수동 모드 더블탭: 그 슬라임이 가장 가까운 같은 슬라임에게 찾아가 겹쳐짐
const DOUBLE_TAP_MS = 350;
function tapCell(cell) {
  const g = ui.g, now = performance.now(), lt = ui.lastTap;
  const dbl = lt && now - lt.t < DOUBLE_TAP_MS && lt.x === cell.x && lt.y === cell.y && lt.z === cell.z;
  ui.lastTap = dbl ? null : { ...cell, t: now };
  if (dbl && !ui.combo && getCell(g, cell.x, cell.y, cell.z)) {   // v2.47.1 자동 모드에서도 더블탭 합치기
    const r = mergeToNearest(g, cell); flash(r); ui.sel = null;
    if (r.ok && r.to) { const i = PATH_IDX.get(`${r.to.x},${r.to.y}`); if (i !== undefined) ui.floats.push({ idx: i, text: '⬆Lv', col: '#6be08a', t0: now, dx: 0 }); }
    return;
  }
  if (ui.combo) {
    if (!getCell(g, cell.x, cell.y, cell.z)) return;
    const i = ui.comboList.findIndex(p => p.x === cell.x && p.y === cell.y && p.z === cell.z);
    if (i >= 0) ui.comboList.splice(i, 1); else ui.comboList.push(cell);
    return;
  }
  if (ui.sel) {
    const same = ui.sel.t === 'c' && ui.sel.x === cell.x && ui.sel.y === cell.y && ui.sel.z === cell.z;
    if (same) { ui.sel = null; return; }
    const res = applyDrop(ui.sel, cell); flash(res);
    if (res.ok) ui.sel = null;
    else if (getCell(g, cell.x, cell.y, cell.z)) ui.sel = { t: 'c', ...cell };
    return;
  }
  if (getCell(g, cell.x, cell.y, cell.z)) ui.sel = { t: 'c', ...cell };
}

function beginDrag(e, src) {
  if (ui.combo && src.t === 'q') return;
  e.preventDefault();
  ui.drag = { src, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, pid: e.pointerId };
  try { e.target.setPointerCapture(e.pointerId); } catch { /* 일부 브라우저 미지원 */ }
}

function onMove(e) {
  const d = ui.drag; if (!d || e.pointerId !== d.pid) return;
  if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 10) {
    d.moved = true;
    const sym = d.src.t === 'q' ? ui.g.queue.find(q => q.id === d.src.id)?.sym : getCell(ui.g, d.src.x, d.src.y, d.src.z)?.label;
    if (!sym) { ui.drag = null; return; }
    const gh = document.createElement('div'); gh.className = 'card ghost';
    const key = d.src.t === 'q' ? sym : getCell(ui.g, d.src.x, d.src.y, d.src.z).key;
    const im = document.createElement('img'); im.src = `assets/slime_${key}.png`; im.alt = '';
    im.onerror = () => { im.remove(); gh.textContent = sym; };
    gh.appendChild(im); document.body.appendChild(gh); d.ghost = gh;
  }
  if (d.ghost) {
    d.ghost.style.left = e.clientX + 'px'; d.ghost.style.top = e.clientY + 'px';
    const side = d.src.t === 'c' ? arrowAt(e.clientX, e.clientY) : null;
    $('flL').classList.toggle('hot', side === 'L'); $('flR').classList.toggle('hot', side === 'R');
  }
}

function onUp(e) {
  const d = ui.drag; if (!d || e.pointerId !== d.pid) return;
  ui.drag = null;
  if (d.ghost) d.ghost.remove();
  if (!d.moved) {
    if (d.src.t === 'q') ui.sel = ui.sel?.t === 'q' && ui.sel.id === d.src.id ? null : d.src;
    else tapCell(d.src);
  } else {
    $('flL').classList.remove('hot'); $('flR').classList.remove('hot');
    const side = d.src.t === 'c' ? arrowAt(e.clientX, e.clientY) : null;
    if (side) { const r = moveToFloor(ui.g, d.src.x, d.src.y, flSides()[side]); flash(r); if (r.ok) { ui.sel = null; sfx('click'); } render(); return; }
    const cell = cellAt(boardCv, e.clientX, e.clientY);
    if (cell) { const res = applyDrop(d.src, cell); flash(res); if (res.ok) ui.sel = null; }
  }
  render();
}

boardCv.addEventListener('pointerdown', e => {
  const cell = cellAt(boardCv, e.clientX, e.clientY); if (!cell) return;
  if (ui.combo) { e.preventDefault(); tapCell(cell); render(); return; }
  if (getCell(ui.g, cell.x, cell.y, cell.z)) beginDrag(e, { t: 'c', ...cell });
  else { e.preventDefault(); tapCell(cell); render(); }
});
window.addEventListener('pointermove', onMove, { passive: false });
window.addEventListener('pointerup', onUp);
window.addEventListener('pointercancel', e => { if (ui.drag?.ghost) ui.drag.ghost.remove(); ui.drag = null; $('flL').classList.remove('hot'); $('flR').classList.remove('hot'); void e; });

// ---------- 버튼 ----------
// v2.147.0 ⚡ 촉매 도핑: 탑에서는 촉매 칸이 버튼이 된다. 배속은 바꾸지 않는다 (v2.147.1)
function renderDope(g) {
  const on = g.dopeT > 0, bt = $('hDope'), can = !!g.tower && dopeCheck(g).ok;
  $('hDopeK').textContent = !g.tower ? '촉매' : on ? `⚡ 도핑 ${g.dopeT}초` : `⚡ 도핑 −${CFG.DOPE_COST}`;
  $('hCat').textContent = g.catalysts;
  bt.classList.toggle('tw', !!g.tower); bt.classList.toggle('can', can); bt.classList.toggle('on', on); bt.tabIndex = g.tower ? 0 : -1;
  $('hDopeG').hidden = !on; $('hDopeBar').style.width = `${Math.round((g.dopeT || 0) / CFG.DOPE_SEC * 100)}%`;
  $('boardCv').classList.toggle('doped', on);
}
$('hDope').onclick = () => {
  const g = ui.g; if (!g?.tower) return;
  const r = useDope(g), now = performance.now(); flash(r); ui.msgAt = now;
  if (r.ok) { sfx('ult'); ui.baseHitUntil = now + 600; ui.floats.push({ idx: PATH.length - 1, text: `🏰−${r.hp}`, col: '#ff8a6a', t0: now, dx: 0 }); }   // v2.153.0 거점 체력 대가 표시
  render();
};
$('bStart').onclick = () => { flash(skipPrep(ui.g)); ui.acc = CFG.TICK_MS; render(); };
// v2.106.0 ⏩ 배속 이용권: ×1 · ×2 · ×3 무료 · ×5 / ×10 은 1일 · 7일 이용권(골드). 보유한 가장 높은 등급까지 순환하고, 쓰던 배속은 기억한다.
const MAX_TICKS_PER_FRAME = 12;   // ×10에서도 한 프레임에 돌리는 틱 상한 (저사양 기기 보호)
function setSpeed(v, remember = true) {
  ui.speed = v;
  if (remember && !ui.g?.intro) lsSet('esd.lastSpeed', String(v));
}
function checkSpeedPass() {   // 이용권이 끝나면 ×3으로 (쓸 수 있는 가장 높은 무료/등급 배속)
  if (ui.g?.intro || ui.speed <= 3) return;
  if (allowedSpeeds(PROF).includes(ui.speed)) return;
  setSpeed(clampSpeed(PROF, ui.speed));
  ui.msg = `⏩ 배속 이용권이 끝나 ×${ui.speed}로 낮췄습니다.`; ui.msgAt = performance.now(); sfx('error');
}
const speedLeftTxt = ms => { const m = Math.ceil(ms / 60000); if (m >= 1440) return `${Math.floor(m / 1440)}일 ${Math.floor((m % 1440) / 60)}시간`; if (m >= 60) return `${Math.floor(m / 60)}시간 ${m % 60}분`; return `${Math.max(1, m)}분`; };
$('bSpeed').onclick = () => {
  if (spdLong) { spdLong = false; return; }
  if (ui.g?.intro) { setSpeed(ui.speed === 1 ? 2 : ui.speed === 2 ? 3 : 1, false); render(); return; }
  const list = allowedSpeeds(PROF), i = list.indexOf(ui.speed);
  setSpeed(list[(i + 1) % list.length]);
  render();
};
// 길게 누르면 배속 선택창
let spdLong = false;
{
  let tm = null; const cancel = () => { if (tm) { clearTimeout(tm); tm = null; } };
  $('bSpeed').addEventListener('pointerdown', () => { spdLong = false; cancel(); tm = setTimeout(() => { spdLong = true; tm = null; sfx('click'); if (!ui.g?.intro) showSpeedPicker(); }, 500); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('bSpeed').addEventListener(ev, cancel);
  $('bSpeed').addEventListener('contextmenu', e => e.preventDefault());
}
function showSpeedPicker() {
  const allowed = allowedSpeeds(PROF), all = [...SPEED_FREE, ...SPEED_ALL.filter(t => SPEED_TIERS.includes(t) || allowed.includes(t))];
  showModal('⏩ 배속 선택', `<div class="setchips" id="spdPick">${all.map(v => `<button class="btn sm ${v === ui.speed ? 'on' : ''}" data-v="${v}" ${allowed.includes(v) ? '' : 'disabled'}>×${v}${allowed.includes(v) ? '' : ' 🔒'}</button>`).join('')}</div>
    <p style="color:var(--sub);font-size:12px;margin:8px 0 0">×1 · ×2 · ×3은 무료입니다. ×5 이상은 🎟 이용권이 있어야 쓸 수 있고, 버튼을 누르면 보유한 배속을 차례로 순환합니다.</p>
    <div class="sndrow" style="margin-top:10px"><button class="btn sm" id="spdShop">🎟 이용권 구매</button></div>`, { okText: '닫기', onOk: () => {} });
  document.querySelectorAll('#spdPick button').forEach(b => { b.onclick = () => { if (b.disabled) return; setSpeed(+b.dataset.v); closeModal(); render(); }; });
  $('spdShop').onclick = () => { sfx('click'); showSpeedShop(() => closeModal()); };
}
function showSpeedShop(after = () => {}) {
  const now = Date.now(), mx = speedMaxTier(PROF, now);
  const kindTxt = { day: '1일', week: '7일' };
  const tiers = SPEED_TIERS.map(tr => {
    const left = speedLeftMs(PROF, tr, now), has = left > 0, incl = !has && tr <= mx;
    const inc = [...SPEED_FREE, ...SPEED_TIERS.filter(x => x <= tr)].map(x => `×${x}`).join(' · ');
    const btn = k => `<button class="btn sm" data-buy="${tr}:${k}">${kindTxt[k]}${k === 'week' ? ' <small>−29%</small>' : ''}<br><b>💰 ${fmt(SPEED_PASS_PRICE[tr][k])}</b></button>`;
    return `<div class="tier${has ? ' has' : ''}"><div class="th"><b>×${tr}${has ? ` <span class="tag">보유 · ${speedLeftTxt(left)}</span>` : incl ? ' <span class="tag">상위 등급에 포함</span>' : ''}</b><small>×${tr}까지</small></div><div class="inc">${inc}</div><div class="row">${btn('day')}${btn('week')}</div></div>`;
  }).join('');
  const legacy = SPEED_LEGACY.filter(tr => speedLeftMs(PROF, tr, now) > 0).map(tr => `<div class="tier has"><div class="th"><b>×${tr} <span class="tag">보유 · ${speedLeftTxt(speedLeftMs(PROF, tr, now))}</span></b><small>판매 종료 · 만료일까지 그대로 사용</small></div></div>`).join('');
  showModal('🎟 배속 이용권', `<div class="wallet"><span>💰 ${fmt(PROF.gold)}</span><span>무료 ×1 · ×2 · ×3</span></div>${legacy}${tiers}
    <p style="color:var(--sub);font-size:12px;margin:8px 0 0">같은 등급을 다시 사면 남은 기간 뒤로 이어서 늘어납니다. 기간이 끝나면 자동으로 ×3으로 내려갑니다.</p><p class="astat" id="spdMsg"></p>`, { okText: '닫기', onOk: after });
  let armed = '', armTm = null;
  document.querySelectorAll('[data-buy]').forEach(b => { b.onclick = () => {
    const key = b.dataset.buy, [tr, k] = key.split(':');
    if (armed !== key) { armed = key; document.querySelectorAll('[data-buy]').forEach(x => x.classList.remove('arm')); b.classList.add('arm'); $('spdMsg').textContent = `한 번 더 누르면 ×${tr} ${kindTxt[k]} 이용권을 💰 ${SPEED_PASS_PRICE[tr][k].toLocaleString()}에 구매합니다.`; $('spdMsg').classList.remove('ok'); clearTimeout(armTm); armTm = setTimeout(() => { armed = ''; b.classList.remove('arm'); if ($('spdMsg')) $('spdMsg').textContent = ''; }, 4000); return; }
    const r = buySpeedPass(PROF, +tr, k);
    if (!r.ok) { $('spdMsg').textContent = r.msg; $('spdMsg').classList.remove('ok'); sfx('error'); return; }
    saveProf(true); pushCloud(true); sfx('win');
    showSpeedShop(after);
    $('spdMsg').textContent = `✅ ×${tr} ${kindTxt[k]} 이용권을 구매했습니다.`; $('spdMsg').classList.add('ok');
  }; });
}
// v2.87.0 안드로이드 뒤로 가기 (TWA = 브라우저 기록): 게임 중 첫 번째 = 일시정지, 일시정지 창에서 한 번 더 = 홈
let backArmed = false;
function armBack() { if (backArmed) return; try { history.pushState({ esd: 1 }, ''); backArmed = true; } catch { /* 미지원 */ } }
window.addEventListener('popstate', () => {
  backArmed = false;
  if (ui.climb) { armBack(); climbStop(); return; }   // v2.197.0 뒤로 가기 = 등반 취소
  const g = ui.g;
  if (!ui.inGame || !g || g.phase === 'over' || g.phase === 'won') return;
  const open = !$('modal').classList.contains('hidden');
  if (ui.paused && open && $('mTitle').textContent === '⏸ 일시정지') { $('mAlt').click(); return; }   // 2번째 = 🏠 홈
  armBack();
  if (document.getElementById('pSheet')) { closeSheet(); return; }   // v2.168.0 고르기 창만 닫기
  if (open && $('mBody').querySelector('[data-tc]')) { pauseGame(); return; }   // v2.187.0 이변 카드 고르기: 닫지 않고 일시정지
  if (open) { closeModal(); return; }   // 상점 등 열린 창은 먼저 닫기
  if (!ui.paused) pauseGame();
});
// 일시정지: 무료 · 그 상태를 기기에 저장 → 재개(무료) 또는 홈 → 홈에서 ▶ 이어하기 할 때 💰1,000
const PAUSE_COST = 1000, LS_SAVE = 'esd.savedGame';
function savedInfo() { try { const d = JSON.parse(lsGet(LS_SAVE) || 'null'); return d && d.v && Array.isArray(d.cells) ? d : null; } catch { return null; } }
const saveLabel = d => (d.tower ? `무한의 탑 ${d.round}층` : d.intro ? `입문 코스 ${d.intro}` : `챕터 ${d.chapter}-${d.round}`);
const clearSave = () => lsSet(LS_SAVE, '');
function pauseGame() {
  if (ui.climb) return;
  const g = ui.g;
  if (g.phase === 'over' || g.phase === 'won') return;
  commitEarnings(0); saveProf(true);
  ui.paused = true; ui.combo = false; ui.megaMode = false; ui.comboList = []; ui.sel = null;
  if (g.intro) {   // v2.83.0 입문 코스: 저장 · 이어하기 비용 없이 재개 또는 홈
    render();
    showModal('⏸ 일시정지', `<p><b>${escHtml(g.ch.name)}</b> · 입문 코스는 저장되지 않습니다.</p>`, { okText: '▶ 재개', onOk: () => { ui.paused = false; ui.acc = 0; render(); }, altText: '🏠 홈', onAlt: showHome });
    return;
  }
  if (g.trial) {   // v2.188.0 시즌 맛보기: 저장하지 않음 (일시정지해 둔 다른 판은 그대로 남음)
    render();
    showModal('⏸ 일시정지', `<p><b>🧪 시즌 ${g.trial} 맛보기 ${g.round}층</b></p><p>맛보기는 저장되지 않습니다. 홈으로 나가면 이 판은 끝납니다.</p>`, { okText: '▶ 재개', onOk: () => { ui.paused = false; ui.acc = 0; render(); }, altText: '🏠 홈', onAlt: showHome });
    return;
  }
  // v2.39.1 탑 조각: 저장본에는 이번 판 적립분을 넣지 않음 → ▶ 재개하면 그대로, 🏠 홈으로 나가거나 앱이 꺼지면 소멸
  const pend = g.tower ? fragsOf(g.fragFrom ?? g.round + 1, g.round) : 0, keepFrom = g.fragFrom;
  if (g.tower) g.fragFrom = g.round + 1;
  try { localStorage.setItem(LS_SAVE, serializeGame(g)); } catch { ui.msg = '저장 공간이 부족해 일시정지 상태를 저장하지 못했습니다.'; }
  if (g.tower) g.fragFrom = keepFrom;
  render();
  const fragWarn = g.tower ? `<p class="fragline">🧩 이번 판 조각 <b>+${pend}</b>개 적립 예정 (보관 ${PROF.frag | 0}/10) · 판이 끝나면(패배) 바로 지급됩니다.<br><b style="color:var(--danger)">🏠 홈으로 나가면 절반(${Math.floor(pend / 2)}개)만 받고, 앱을 끄면 이 조각은 사라집니다.</b></p>` : '';
  showModal('⏸ 일시정지', `<p><b>${saveLabel(g)}</b> · 거점 ${Math.max(0, Math.ceil(g.baseHp))} · 슬라임 ${slimeCount(g)}마리</p>${fragWarn}
    <p>지금 상태를 저장했습니다. <b>▶ 재개</b>는 무료이고, 홈으로 가면 나중에 <b>▶ 이어하기</b>로 이 상태부터 계속할 수 있습니다.</p>
    <p style="color:var(--sub)">이어하기 비용 💰${PAUSE_COST.toLocaleString()} · 보유 💰${fmt(PROF.gold)}</p>`,
    { okText: '▶ 재개', onOk: () => { clearSave(); ui.paused = false; ui.acc = 0; render(); }, altText: g.tower && pend ? `🏠 홈 (조각 ${Math.floor(pend / 2)}/${pend}개 지급)` : '🏠 홈', onAlt: () => {
      if (g.tower) {   // v2.87.0 탑 중간에 홈으로 나가면 이번 판 조각의 절반(내림)만 지급 · 10층은 0개
        const half = Math.floor(pend / 2), ch = half ? addFrags(PROF, half) : 0; g.fragFrom = g.round + 1;
        if (half) { saveProf(true); pushCloud(true); ui.msg = `🧩 탑 조각 +${half}${ch ? ` → 환생 기회 +${ch}` : ''} (절반 지급)`; ui.msgAt = performance.now(); }
      }
      showHome(); } });
}
// v2.26.6 이전에 저장한 판은 mods에 출처별 배율(atkUp·stoneAtk)이 없어 슬라임 정보에 골드 공격 +0%로 보이던 문제 (v2.26.11)
// 저장된 공격 배율(atk = 골드 × 환생)과 현재 현자의 돌 수로 나눠 채운다. 슬라임 능력치 자체는 바꾸지 않음
function fillModsBreakdown(g) {
  const m = g.mods || (g.mods = {});
  if (m.atkUp !== undefined && m.stoneAtk !== undefined) return;
  const stone = 1 + STONE_ATK * stonesLeft(PROF);
  m.stoneAtk = stone; m.atkUp = Math.max(1, (m.atk || 1) / stone);
}
function resumeSaved() {
  let g;
  try { g = restoreGame(lsGet(LS_SAVE)); } catch { clearSave(); ui.msg = '저장된 게임을 불러오지 못했습니다.'; showHome(); return; }
  if (!FLOORS_ON) disableFloors(g);                               // 다층 전장 꺼짐: 1F로 되돌림
  fillModsBreakdown(g);                                           // v2.26.6 이전 저장 판: 버프 출처 값 채우기
  if (g.tower && towerLocked()) { showTowerLock(showHome); return; }   // v2.190.0 저장본과 골드는 그대로
  if (PROF.gold < PAUSE_COST) {                       // 이어하기 비용 부족: 저장본은 그대로 두고 홈으로
    showModal('골드가 부족합니다', `<p>이어하기에는 💰${PAUSE_COST.toLocaleString()}이 필요합니다. (보유 💰${fmt(PROF.gold)})</p><p style="color:var(--sub)">저장된 상태는 그대로 남아 있습니다.</p>`, { okText: '◀ 홈', onOk: showHome });
    return;
  }
  PROF.gold -= PAUSE_COST; saveProf(true);
  if (!genOpen()) { if (g.mods) g.mods.genLv = 1; g.spDeck = []; }   // 각성 꺼짐: 저장된 판도 새 슬라임은 Lv1부터
  clearSave();
  ui.g = g; ui.commitGold = g.gold; ui.commitCrys = g.crystals;
  resetUi(); ui.msg = `▶ ${saveLabel(g)}부터 이어서 진행합니다. (💰${PAUSE_COST.toLocaleString()} 차감)`; applyPlayDefaults(); render();
}
$('bPause').onclick = () => { if (!ui.paused) pauseGame(); else { if (!ui.g.trial) clearSave(); ui.paused = false; render(); } };
// 선택한 슬라임으로 메가를 만들 수 있는지 (Lv5 같은 슬라임 3개 · 조합 슬라임은 2개, 레이드는 3개): { key, name, label, n } 또는 null
function megaOfList(g, list) {
  const sl = list.map(p => getCell(g, p.x, p.y, p.z)), n = megaNeed(g, sl[0]?.kind || 'element');   // v2.171.0 조합 슬라임은 2개 (레이드 제외) (3개를 골라도 2개만 사용)
  if (list.length !== 3 && list.length !== n) return null;
  if (sl.some(c => !c || c.lv < CFG.MAX_LV || (c.kind !== 'element' && !isComboMegaable(c)))) return null;
  if (!sl.every(c => c.key === sl[0].key)) return null;
  return { key: sl[0].key, name: sl[0].name, label: sl[0].label, n, weak: sl[0].kind === 'element' && !tseMegaOk(g, sl[0].key) };   // v2.183.0 weak: 탑 시즌 5종이 아닌 원소 (공격 · 체력 TS_OFF_MEGA배)
}
$('bCombo').onclick = () => {
  // v2.77.0 조합 버튼은 자동 중에도 원래 조합 기능 (메가 우선은 🤖 자동 설정으로 옮김)
  if (!ui.combo) { ui.combo = true; ui.comboList = []; ui.sel = null; ui.msg = ''; render(); return; }
  const list = ui.comboList.slice(), finish = () => { ui.combo = false; ui.comboList = []; ui.megaMode = false; render(); };
  if (!list.length) { finish(); return; }
  const mk = megaOfList(ui.g, list), h = recipeHint(ui.g, list);
  const doMega = () => { flash(makeMega(ui.g, list)); finish(); };
  const doCombine = () => { const r = combine(ui.g, list); flash(r); if (r.joke) discoverJoke(r.joke); finish(); };
  if (mk && h.state === 'joke') {   // 예: Lv5 Fe ×3 = 메가 Fe 또는 FEFEFE (레시피 보유 시) → 선택
    showModal('무엇을 만들까요?', `<p>선택한 슬라임으로 두 가지를 만들 수 있습니다.</p>
      <div class="rw-card" style="grid-template-columns:1fr 1fr"><div class="rw-tile gold"><div class="rw-ic">🌀</div><b>메가 ${escHtml(mk.label)}</b><small>${mk.weak ? `시즌 원소 아님 · 공격 · 체력 ${offTxt}` : '3×3 구역을 공격 · 촉매 불필요'}</small></div>
      <div class="rw-tile"><div class="rw-ic"><img src="assets/slime_${h.joke.key}.png" alt=""></div><b>${escHtml(h.joke.label)}</b><small>${escHtml(h.joke.name)} · 촉매 1개</small></div></div>`,
      { okText: `🌀 메가 ${mk.label}`, onOk: doMega, altText: `${h.joke.label} 조합`, onAlt: doCombine });
    return;
  }
  if (mk) doMega(); else doCombine();
};
// ---------- 자동 조합 모드 (방치형): 끄기 전까지 매 틱 최적 행동 실행 ----------
// v2.77.0 🤖 자동 세부 설정: ui.auto 0 끔 · 1 켬 / ui.autoCfg { mega, combo } (배치 · 겹치기는 항상)
//   둘 다 켬 = 예전 자동(전부) · 하나만 켬 = 겹치기 최우선 + 그것만 · 둘 다 끔 = 겹치기만 (예전 💎 겹치기 이용권 기능, 이제 무료)
const AUTO_CFG_KEY = 'esd.autocfg';
const loadAutoCfg = () => { try { const c = JSON.parse(lsGet(AUTO_CFG_KEY) || 'null'); if (c && typeof c === 'object') return { mega: c.mega !== false, combo: c.combo !== false }; } catch { /* 무시 */ } return { mega: true, combo: true }; };
ui.autoCfg = loadAutoCfg();
{ const a0 = lsGet('esd.auto'); if (a0 === '2') { ui.autoCfg = { mega: false, combo: false }; lsSet(AUTO_CFG_KEY, JSON.stringify(ui.autoCfg)); lsSet('esd.auto', '1'); } }   // 예전 겹치기 전용 → 겹치기만 설정
ui.auto = lsGet('esd.auto') === '1' ? 1 : 0;
const fullAuto = () => ui.auto === 1 && ui.autoCfg.mega && ui.autoCfg.combo;
const autoName = (c = ui.autoCfg) => (c.mega && c.combo ? '전부' : c.mega ? '메가' : c.combo ? '조합' : '겹치기');
const autoLabel = () => (ui.auto ? (ui.autoCfg.mega && ui.autoCfg.combo ? '자동' : `자동·${autoName()}`) : '자동');
function applyAutoCfg(g = ui.g) {
  if (!g) return;
  g.megaFirst = false; g.autoNoMega = !ui.autoCfg.mega; g.autoNoCombo = !ui.autoCfg.combo; g.autoMergeOnly = !ui.autoCfg.mega && !ui.autoCfg.combo;
  g.autoFav = Array.isArray(PROF.cxFav) ? PROF.cxFav.slice() : [];   // v2.148.0 자동 조합은 즐겨찾기를 Lv5로 먼저
  g.autoKeep = ui.fa && ui.fa.g === g ? faKeep(g) : null;   // v2.192.0 풀오토만 남길 촉매를 직접 정함 (null = 예전 그대로)
}
// v2.47.0 ⚙ 설정: 기본 배속(×1~×3) · 기본 자동 모드(유지 / 끔 / 켬) — 새 판을 시작하거나 이어할 때 적용
const SPEED_CHOICES = [1, 2, 3, 'keep'], AUTO_CHOICES = [['keep', '유지'], ['0', '끔'], ['1', '켬']];
const autoChoices = () => AUTO_CHOICES;
const fxFancy = () => lsGet('esd.fxMode') === 'fancy' && ui.speed < 3 && !ui.auto;   // v2.81.0 ⚙ 화려 이펙트 (기본 꺼짐 · ×3 배속 · 자동 모드에서는 보통으로)
const fxModeTxt = () => (lsGet('esd.fxMode') === 'fancy' ? '✨ 합체 이펙트: 화려' : '🙂 합체 이펙트: 보통');
const skipFx = () => lsGet('esd.skipFx') === '1';   // v2.49.0 ⚙ 설정: 이펙트 넘기기
const defSpeed = () => { const raw = lsGet('esd.defSpeed'); if (raw === null || raw === 'keep' || raw === '') return 'keep'; const v = +raw; return SPEED_CHOICES.includes(v) ? v : 'keep'; };   // v2.106.0 기본값 = 마지막에 쓴 배속 기억
const defAuto = () => { const v = lsGet('esd.defAuto') === '2' ? '1' : lsGet('esd.defAuto'); return autoChoices().some(([k]) => k === v) ? v : 'keep'; };
function applyPlayDefaults() {
  { const d = defSpeed(); ui.speed = clampSpeed(PROF, d === 'keep' ? (+lsGet('esd.lastSpeed') || 1) : d); }
  applyAutoCfg();
  const da = defAuto(); if (da === 'keep') return;                    // 유지: 마지막으로 쓴 자동 상태 그대로
  ui.auto = +da; if (!ui.auto && ui.g) ui.g.autoMode = false;
}
function runAuto() {
  applyAutoCfg();
  const done = autoPlay(ui.g);
  for (const d of done) {   // v2.161.0 자동 행동(배치 · 겹치기 · 조합 · 메가)은 알림을 띄우지 않음: 메가 목록 · 층 정보를 계속 가리던 문제
    if (d.joke) discoverJoke(d.joke, true); // 자동 모드에서는 팝업 없이 기록만
  }
  return done.length;
}
const autoDesc = (c = ui.autoCfg) => (c.mega && c.combo ? '배치 · 겹치기 · 조합 · 메가를 모두 자동으로 (⭐즐겨찾기가 있으면 즐겨찾기만 Lv5로 조합)' : c.mega ? '겹치기 먼저 → 메가 (조합은 직접)' : c.combo ? '겹치기 먼저 → 조합 (메가는 직접 · ⭐즐겨찾기가 있으면 즐겨찾기만 Lv5로 조합)' : '배치 · 겹치기만 (조합 · 메가는 직접)');
function setAuto(on) {
  ui.auto = on ? 1 : 0; lsSet('esd.auto', String(ui.auto));
  applyAutoCfg(); if (!ui.auto && ui.g) ui.g.autoMode = false;
  ui.combo = false; ui.megaMode = false; ui.comboList = []; ui.sel = null;
  ui.msg = ui.auto ? `🤖 자동 ON (${autoName()}): ${autoDesc()} · 버튼을 길게 누르면 자동 설정` : '자동 OFF · 버튼을 길게 누르면 자동 설정';
  if (ui.auto) runAuto();
  render();
}
// v2.77.0 🤖 자동 설정 창: 메가 · 조합 켜고 끄기 (배치 · 겹치기는 항상)
function showAutoSettings(after = null) {
  const c = { ...ui.autoCfg };
  const row = (k, ic, name, desc) => `<button type="button" class="aopt${c[k] ? ' on' : ''}" data-ak="${k}"><span class="ck">${c[k] ? '✓' : ''}</span><span class="ic">${ic}</span><span><b>${name}</b><small>${desc}</small></span></button>`;
  const body = () => `<p class="asec">항상 켜짐</p>
    <div class="aopt fix"><span class="ck">✓</span><span class="ic">🫧</span><span><b>배치 · 겹치기</b><small>최우선 · 같은 슬라임은 먼저 겹쳐 레벨업</small></span></div>
    <p class="asec">선택 (자동이 직접 할 일)</p>
    ${row('mega', '🌀', '메가', 'Lv5 같은 슬라임 3개 → 메가 (조합 슬라임은 2개 · 레이드는 3개) · 같은 메가 겹치기(★)')}
    ${row('combo', '⚗', '조합', '⭐즐겨찾기가 있으면 그것만 Lv5로 · 없으면 모든 조합 (탑은 Lv5 조합만, 도핑용 촉매 15개 남김)')}
    <div class="ares">현재 설정: <b>${autoName(c) === '전부' ? '🫧 겹치기 · 🌀 메가 · ⚗ 조합 (전부)' : `🫧 겹치기${c.mega ? ' → 🌀 메가' : ''}${c.combo ? ' → ⚗ 조합' : ''}`}</b><br>${autoDesc(c)}${c.mega && !c.combo ? '<br>Lv5 슬라임은 메가 재료로 남겨 둡니다.' : ''}</div>
    <p class="anote">💡 게임 화면의 <b>[자동]</b> 버튼을 <b>길게 누르면</b> 이 창이 열립니다. 비밀 족보를 자동으로 처음 만들면 💎 1개 (직접 만들면 2개).</p>`;
  const draw = () => {
    showModal('🤖 자동 설정', body(), { okText: '저장 · 자동 ON', onOk: () => { ui.autoCfg = { ...c }; lsSet(AUTO_CFG_KEY, JSON.stringify(ui.autoCfg)); setAuto(true); if (after) after(); },
      altText: '닫기', onAlt: after || null });
    document.querySelectorAll('[data-ak]').forEach(b => { b.onclick = () => { c[b.dataset.ak] = !c[b.dataset.ak]; sfx('click'); draw(); }; });
  };
  draw();
}
// 자동 버튼: 누르면 켜기/끄기 · 길게 누르면(0.5초) 자동 설정
{ let t = null, long = false;
  const cancel = () => { clearTimeout(t); t = null; };
  $('bAuto').addEventListener('pointerdown', () => { long = false; cancel(); t = setTimeout(() => { long = true; t = null; sfx('click'); if (ui.fa) showFaStop(); else showAutoSettings(); }, 500); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('bAuto').addEventListener(ev, cancel);
  $('bAuto').addEventListener('contextmenu', e => e.preventDefault());
  $('bAuto').onclick = () => { if (long) { long = false; return; } if (ui.fa) { showFaStop(); return; } setAuto(!ui.auto); };
}
// 팝업 버튼은 열 때마다 동작을 지정한다 (ok: 확인 버튼, alt: 보조 버튼)
let modalOk = null, modalAlt = null;
const closeModal = () => { closeSheet(); $('modal').classList.add('hidden'); };
let lastModalFire = 0;
function bindModalBtn(id, take) {
  const fire = e => {
    if (e) e.preventDefault();
    if (performance.now() - lastModalFire < 350 || $('modal').classList.contains('hidden') || $(id).disabled) return; // pointerup+click 중복 방지 · 비활성 버튼 무시
    lastModalFire = performance.now();
    closeModal(); const f = take(); if (f) f();
  };
  $(id).addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') fire(e); });
  $(id).addEventListener('click', () => fire());
}
// 유령 클릭 방지: 팝업 버튼이 손 뗄 때 실행된 직후, 휴대폰이 같은 자리에 보내는 click이
// 새로 열린 팝업의 다른 버튼(예: 챕터 선택)을 누르지 않도록 잠깐 모든 click을 막는다
// v2.60.0 CSP(인라인 이벤트 금지): 이미지 로드 실패 시 숨김 — 위임 리스너 (error 이벤트는 버블링이 없어 캡처 단계에서 받음)
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.hasAttribute('data-hide-on-error')) t.style.visibility = 'hidden'; }, true);
document.addEventListener('click', e => {
  if (performance.now() - lastModalFire < 450) { e.stopPropagation(); e.preventDefault(); }
}, true);
bindModalBtn('mOk', () => { const f = modalOk; modalOk = null; return f; });
bindModalBtn('mAlt', () => { const f = modalAlt; modalAlt = null; return f; });

function showModal(title, html, opts = {}) {
  const same = $('mTitle').textContent === title;   // v2.75.1 (닫았다 바로 다시 그려도 같은 제목이면 유지) 같은 화면 다시 그리기(구매 등)만 스크롤 유지
  $('mTitle').textContent = title; $('mBody').innerHTML = html;
  $('mOk').textContent = opts.okText || '확인';
  $('mAlt').textContent = opts.altText || '';
  $('mOk').classList.toggle('hidden', opts.noOk === true);
  $('mOk').disabled = opts.okDisabled === true;
  $('mAlt').classList.toggle('hidden', !opts.altText);
  document.querySelector('#modal .mbtns').classList.toggle('hidden', opts.noOk === true && !opts.altText); // 버튼이 없으면 하단 줄도 숨김
  modalOk = opts.onOk || null; modalAlt = opts.onAlt || null;
  $('modal').classList.remove('hubmode');
  $('modal').classList.toggle('full', opts.full === true);   // v2.104.0 홈 화면은 꽉 찬 화면
  $('modal').classList.toggle('pg', opts.full !== true && !ui.inGame);   // v2.108.0 홈에서 연 페이지는 뒷배경(전투 화면)이 비치지 않게 · 전투 중에는 전투 화면 그대로
  $('modal').classList.remove('hidden');
  if (!same) $('mBody').scrollTop = 0;   // 다른 화면을 열면 항상 맨 위부터 (보이게 한 뒤에 적용: 숨김 상태에서는 무시됨)
}

// ---------- 강화 화면 (강화 / 연구 / 환생) ----------
// v2.165.0 강화 · 연구 화면 개편
let upN = [1, 10, Infinity].includes(+lsGet('esd.upN')) ? +lsGet('esd.upN') : 1, resSel = '', resNote = '', resTab = 'mega';   // 골드 강화 단위 · 고른 속성 · 마지막 연구 결과 한 줄
const xMul = v => (v < 100 ? `×${+v.toFixed(1)}` : `×${fmt(v)}`);
const gauge = (n, max) => `<div class="sureg"><span>확정 게이지 <b>${n}/${max}</b></span><u><i style="width:${Math.min(100, n / max * 100)}%"></i></u></div>`;
const btn2 = (attr, on, main, sub, pri = false) => `<button class="btn ${pri ? 'pri' : ''} ${on ? '' : 'cant'}" ${attr}>${main}<small>${sub}</small></button>`;
// v2.166.0 🎖 비밀 슬라임 등급 표시
const gradeBadge = n => { const g = gradeInfo(n); return `<em class="gb g${g.i}">${g.name}</em>`; };
const gradeStars = n => { const k = gradeInfo(n).star; return `<span class="gstar">${'★'.repeat(k)}${'☆'.repeat(GRADE.stars - k)}</span>`; };
const gradeTxt = n => { const g = gradeInfo(n); return `${g.name}★${g.star}`; };
const isJokeKey = k => JOKES.some(j => j.key === k);
const fxName = key => traitName(key).replace(/\(.*\)$/, '');
// v2.168.0 👆 슬라임 바로 고르기: 화면을 옮기지 않고 가로 목록(한 번 터치)이나 전체 창(두 번 터치)에서 선택
//   mode: 'mega' 메가 특성 받을 슬라임 · 'fx' 특성 · 'gr' 육성(등급). mega와 fx는 같은 대상(p.slimeTarget)을 쓴다
const stripX = {};
const pickCur = mode => (mode === 'gr' ? PROF.gradeTarget : PROF.slimeTarget) || '';
const pickPool = mode => (mode === 'gr' ? growPoolFor(PROF).filter(t => t.kind === 'joke') : traitPoolFor(PROF));
const pickRank = (mode, k) => (mode === 'gr' ? gradeStep(PROF, k) : fxLv(PROF, k));
const pickFull = (mode, k) => (mode === 'gr' ? !gradeInfo(gradeStep(PROF, k)).cost : fxLv(PROF, k) >= fxMaxOf(k));
const pickVal = (mode, k) => (mode === 'gr' ? `★${gradeInfo(gradeStep(PROF, k)).star}` : `+${Math.round(fxLv(PROF, k) * SLIME_TR_STEP * 100)}%`);
function pickCell(mode, k, attr) {
  const gi = mode === 'gr' ? gradeInfo(gradeStep(PROF, k)).i : -1, full = pickFull(mode, k);
  return `<button class="${gi >= 0 ? `g${gi} ` : ''}${k === pickCur(mode) ? 'on' : ''}${full && mode === 'mega' ? ' full' : ''}" ${attr}="${escHtml(k)}">${gi >= 0 ? gradeBadge(gradeStep(PROF, k)) : ''}<img src="assets/slime_${escHtml(k)}.png" alt="" loading="lazy" data-hide-on-error><b>${escHtml(fxName(k))}</b><i>${full ? '최대' : pickVal(mode, k)}</i></button>`;
}
function pickOrder(mode) {   // 올린 슬라임 → 내 덱 → 즐겨찾기 → 나머지 (메가: 최대 레벨은 맨 뒤)
  const deck = new Set(PROF.deck || []), fav = new Set(PROF.cxFav || []), w = k => (mode === 'mega' && pickFull(mode, k) ? -1 : pickRank(mode, k) ? 3 : deck.has(k) ? 2 : fav.has(k) ? 1 : 0);
  return pickPool(mode).map(t => t.key).sort((a, b) => w(b) - w(a) || pickRank(mode, b) - pickRank(mode, a));
}
function pickStrip(mode) {
  const cur = pickCur(mode), all = pickOrder(mode); let top = all.slice(0, 12); if (cur && !top.includes(cur)) top = [cur, ...top.slice(0, 11)];
  return `<div class="pstrip"><button class="pall" data-sheet="${mode}"><span>🔍</span><b>전체</b><i>${all.length}종</i></button><div class="pscroll fxg" data-ps="${mode}">${top.map(k => pickCell(mode, k, 'data-pk')).join('')}</div></div>`;
}
function setPick(mode, k) {
  if (mode === 'mega' && pickFull('fx', k)) { sfx('lose'); return `⚠ ${traitName(k)} 특성이 최대 레벨입니다. 다른 슬라임을 고르세요.`; }
  const r = (mode === 'gr' ? setGradeTarget : setSlimeTarget)(PROF, k); if (r.ok) { saveProf(true); pushStats(true); } sfx('click'); return r.ok ? '' : `⚠ ${r.msg}`;
}
function closeSheet() { document.getElementById('pSheet')?.remove(); }
function openSheet(mode, onPick, hint = '') {
  closeSheet(); ensureRecipes(); sanitizeCxFav(PROF);
  const pool = new Map(pickPool(mode).map(t => [t.key, t])), order = pickOrder(mode), deck = new Set(PROF.deck || []), fav = new Set(PROF.cxFav);
  const chips = [['all', '전체'], ['up', mode === 'gr' ? '육성 중' : '올린 것'], ['deck', '내 덱'], ['fav', '⭐'], ['element', '원소'], ['compound', '화학'], ['fusion', '합성'], ['joke', '비밀']].filter(([c]) => mode !== 'gr' || ['all', 'up', 'fav'].includes(c));
  const has = (c, k) => c === 'all' || (c === 'up' ? pickRank(mode, k) > 0 : c === 'deck' ? deck.has(k) : c === 'fav' ? fav.has(k) : pool.get(k).kind === c);
  const el = document.createElement('div'); el.id = 'pSheet'; el.className = 'psheet';
  el.innerHTML = `<div class="pbox"><div class="phead"><b>${mode === 'gr' ? '🎖 육성할 슬라임' : mode === 'mega' ? '🎯 메가 특성을 받을 슬라임' : '🎯 특성을 올릴 슬라임'}</b><button class="btn" data-px="1" aria-label="닫기">✕</button></div>${hint ? `<p class="phint">${hint}</p>` : ''}
    <input type="search" id="pQ" placeholder="이름 · 효과 검색"><div class="pchips">${chips.map(([c, l]) => `<button data-pc="${c}">${l}</button>`).join('')}</div><div class="pgrid fxg"></div></div>`;
  let chip = 'all'; const grid = el.querySelector('.pgrid'), qi = el.querySelector('#pQ');
  const draw = () => {
    const q = qi.value.trim().toLowerCase(), list = order.filter(k => has(chip, k) && (!q || pool.get(k).name.toLowerCase().includes(q) || (traitEffect(k) || '').includes(q)));
    grid.innerHTML = list.map(k => pickCell(mode, k, 'data-pg')).join('') || `<p>${chip === 'fav' ? '즐겨찾기한 슬라임이 없습니다. 도감에서 추가할 수 있습니다.' : '해당하는 슬라임이 없습니다.'}</p>`;
    for (const b of el.querySelectorAll('[data-pc]')) b.classList.toggle('on', b.dataset.pc === chip);
  };
  qi.oninput = draw;
  el.onclick = e => {
    const b = e.target.closest('button'); if (e.target === el || b?.dataset.px) { sfx('click'); closeSheet(); return; }
    if (b?.dataset.pc) { chip = b.dataset.pc; grid.scrollTop = 0; draw(); return; }
    if (b?.dataset.pg) { const msg = setPick(mode, b.dataset.pg); if (msg) { let h = el.querySelector('.phint'); if (!h) { h = document.createElement('p'); h.className = 'phint'; el.querySelector('.phead').after(h); } h.textContent = msg; return; } closeSheet(); onPick(); }
  };
  draw(); $('modal').appendChild(el);
}
function upTabHtml() {
  const m = modsOf(PROF), plan = planUpgrades(PROF), keys = Object.keys(UPGRADES), done = keys.filter(k => isMaxed(k, PROF.upgrades[k]));
  const addTxt = keys.filter(k => plan.add[k]).map(k => `${UPGRADES[k].name.replace('슬라임 ', '')} +${plan.add[k]}`).join(' · ');
  const row = k => {
    const u = UPGRADES[k], lv = PROF.upgrades[k], lk = upgradeLocked(PROF, k), b = upgradeBulk(PROF, k, upN), n = Math.max(1, b.n), cost = b.n ? b.cost : upgradeCost(k, lv);
    return `<div class="uprow ${lk ? 'locked' : ''}"><span class="ic">${u.icon}</span><span class="tx"><b>${u.name} Lv${lv}${u.max !== undefined ? `/${u.max}` : ''}${lk ? '' : ` <em>→ ${lv + n}</em>`}</b><span>${lk ? `🔒 ${UPGRADES[lk[0]].name} Lv${lk[1]} 이후 열림` : `현재 ${u.desc(lv)} → ${u.desc(lv + n)}`}</span></span>
      <button class="btn ${lk || PROF.gold < cost ? 'cant' : ''}" data-buy="${k}">${lk ? '🔒' : `💰 ${fmt(cost)}`}</button></div>`;
  };
  return `<div class="ghead"><span>💰 ${fmt(PROF.gold)} 보유</span><small>진행 중인 게임에도 바로 적용</small></div>
    <div class="gsum"><div><small>⚔ 공격 합계</small><b>${xMul(m.atk)}</b></div><div><small>❤ 체력 합계</small><b>${xMul(m.hp)}</b></div><div><small>🏰 거점 체력</small><b>${m.baseHp.toLocaleString()}</b></div></div>
    <button class="btn upall ${plan.n ? '' : 'cant'}" id="upAll">⚡ 한 번에 강화<small>${plan.n ? `${addTxt} · 💰 ${fmt(plan.cost)}` : '골드가 부족합니다'}</small></button>
    <div class="upseg">${[[1, '×1'], [10, '×10'], [Infinity, '최대']].map(([v, l]) => `<button class="btn ${v === upN ? 'on' : ''}" data-upn="${v}">${l}</button>`).join('')}</div>
    ${keys.filter(k => !done.includes(k)).map(row).join('')}
    ${done.length ? `<div class="updone">✅ <b>강화 완료 ${done.length}종</b><small>${done.map(k => `${UPGRADES[k].icon} ${UPGRADES[k].name}: ${UPGRADES[k].desc(PROF.upgrades[k])}`).join('<br>')}</small></div>` : ''}`;
}
// v2.166.1 메가 강화 성공 시 함께 오르는 효과 안내
function megaGift(lv) {
  const up = `+${Math.round(SLIME_TR_STEP * 100)}%`;
  if (lv + 1 < TRAIT_FROM) return `🎯 Lv${TRAIT_FROM}부터는 지정한 슬라임 특성도 함께 ${up}`;
  const { key, why } = megaTarget(PROF);
  return key ? `🎯 <b>${escHtml(traitName(key))}</b> 특성도 함께 <b>${up}</b>` : why === 'all' ? '🎯 모든 슬라임 특성이 최대 레벨입니다' : `🎯 <b>${NEED_TXT(why)}</b>`;
}
// v2.166.3 특성을 받을 슬라임을 골라야 하는 이유
const NEED_TXT = why => { const nm = escHtml(traitName(PROF.slimeTarget)); return why === 'max' ? `${nm} 특성이 최대 레벨입니다. 다른 슬라임을 고르세요` : why === 'none' ? `${nm}에는 강화할 고유 효과가 없습니다. 다른 슬라임을 고르세요` : '특성을 받을 슬라임을 고르세요'; };
function resTabHtml() {
  ensureRecipes();
  const cry = PROF.crystals | 0, pct = v => Math.round(v * 100), rateTxt = r => `${+(r * 100).toFixed(1)}%`;
  // 🌀 메가 강화
  const lv = megaUpLv(PROF), rate = megaUpRate(PROF), sure = megaSure(lv), mb = megaBulk(PROF), em = emeraldBonus(PROF);
  const mega = `<div class="rcard"><h4><span>🌀 메가 강화 Lv${lv}</span><em>+${pct(megaUpBonus(PROF))}%</em></h4>
    <p>성공하면 메가 공격 · 체력 <b>+${pct(megaUpBonus(PROF) + MEGA_UP.step)}%</b>${em ? ` <small>(👑 칭호 +${pct(em)}% 별도)</small>` : ''}<br>성공률 <b>${rateTxt(rate)}</b></p>
    ${sure ? gauge(PROF.megaFail | 0, sure) : ''}
    <div class="pwho"><p>${megaGift(lv)}</p>${lv + 1 >= TRAIT_FROM && megaTarget(PROF).why !== 'all' ? pickStrip('mega') : ''}</div>
    <div class="r2">${btn2('data-mega="1"', cry >= MEGA_UP.cost, '1회 도전', `💎 ${MEGA_UP.cost}`)}${btn2('data-mega="10"', mb.n > 0, `연속 ${mb.n || 10}회`, `성공 시 멈춤 · 최대 💎${(mb.n || 10) * MEGA_UP.cost}`, true)}</div></div>`;
  const step = pct(SLIME_TR_STEP);
  // 🎁 받지 못한 메가 강화 효과 (한 번)
  const owe = PROF.megaTrOwe | 0, mt = owe ? megaTarget(PROF) : null;
  const gift = !owe || mt.why === 'all' ? '' : `<div class="rcard"><h4><span>🎁 받을 특성 ${owe}레벨</span></h4><p>메가 강화에 성공했지만 받지 못했던 특성입니다.<br>${mt.key ? `받은 뒤에는 다른 슬라임으로 <b>옮길 수 없습니다.</b>` : `<b>${NEED_TXT(mt.why)}.</b>`}</p>
      <div class="r2">${btn2('id="oweBtn"', true, mt.key ? `${escHtml(fxName(mt.key))}에 받기` : '슬라임 고르기', mt.key ? `특성 +${Math.min(owe, fxMaxOf(mt.key) - fxLv(PROF, mt.key)) * step}%` : `특성 ${owe}레벨`, true)}</div></div>`;
  // 🎯 특성: 💎으로 고유 특성 강화 · 메가 강화 특성도 여기서 지정한 슬라임이 받음
  const gold = k => /^(COIN|ALCH|RARE|SISOL|COPPERCOIN)$/.test(k), fxPool = new Set(traitPoolFor(PROF).map(t => t.key)), fs = fxPool.has(PROF.slimeTarget) ? PROF.slimeTarget : '';
  const fxBody = () => {
    const n = fxLv(PROF, fs), max = fxMaxOf(fs), full = n >= max, one = fxBulk(PROF, fs, 1), five = fxBulk(PROF, fs, 5);
    return `<div class="shead"><img src="assets/slime_${escHtml(fs)}.png" alt="" data-hide-on-error><p><b class="sn">${escHtml(traitName(fs))} Lv${n}${full ? ' (최대)' : ` → ${n + 1}`}</b><br>${escHtml(traitEffect(fs) || '고유 능력')} +${n * step}%${full ? '' : ` → <b>+${(n + 1) * step}%</b>`}${gold(fs) ? ' <small>(골드 효과는 절반)</small>' : ''} · 성공률 <b>100%</b> <small>(최대 Lv${Math.max(max, n)})</small></p></div>
      ${full ? '' : `<div class="r2">${btn2(`data-fx="${escHtml(fs)}"`, cry >= one.cost, '1회 강화', `💎 ${one.cost}`)}${btn2('id="fx5"', cry >= five.cost, `+${five.n} 강화`, `+${(n + five.n) * step}%까지 · 💎${fmt(five.cost)}`, true)}</div>`}`;
  };
  const fx = `<div class="rcard"><h4><span>🎯 특성 강화</span><small>고유 효과 · 모든 슬라임</small></h4>
      ${fxOpen(PROF) ? `${pickStrip('fx')}${fs ? fxBody() : '<p><b>👆 특성을 올릴 슬라임을 누르세요.</b></p>'}` : `<p>🔒 메가 강화 Lv${TRAIT_FROM}부터 열립니다.</p>`}</div>`;
  // 🎖 육성: 📜 조각으로 비밀 슬라임 등급
  const gs = gradeOwned(PROF, PROF.gradeTarget) ? PROF.gradeTarget : '';
  const grBody = () => {
    const g = gradeInfo(gradeStep(PROF, gs)), nx = g.cost ? gradeInfo(g.n + 1) : null, have = growPieces(PROF), nm = escHtml(fxName(gs)), can = nx && have >= g.cost;
    const td = growToday(PROF, envDay()), way = `<div class="mast"><div class="mdots">오늘 챕터에서 받은 ⭐ ${Array.from({ length: GROW.perDay }, (_, i) => `<i class="${i < td ? 'on' : ''}">${i < td ? '✓' : ''}</i>`).join('')}<small>${td >= GROW.perDay ? '오늘은 다 받았습니다 · 08:00에 초기화' : `챕터 승리 시 ${Math.round(growRate(1) * 100)}~${Math.round(growRate(10) * 100)}% · 📦 박스에서도 나옵니다`}</small></div></div>`;
    return `<div class="shead"><img src="assets/slime_${escHtml(gs)}.png" alt="" data-hide-on-error><p><b class="sn">${escHtml(traitName(gs))}</b> ${gradeBadge(g.n)} ${gradeStars(g.n)}<br>공격 · 체력 +${g.pct}%${nx ? ` → <b>+${nx.pct}%</b><br>성공률 <b>${Math.round(g.rate * 100)}%</b>${g.rate < 1 ? ' · 실패하면 조각만 소모' : ''}` : ' <b>(최대 등급)</b>'}</p></div>
      ${nx ? `<div class="sureg"><span>⭐ 육성 조각 <b>${have}/${g.cost}</b></span><u><i style="width:${Math.min(100, have / g.cost * 100)}%"></i></u></div><div class="r2">${btn2(`data-gr="${escHtml(gs)}"`, can, nx.i > g.i ? `${nx.name}로 승급` : `★${nx.star}로 올리기`, can ? `⭐ 육성 조각 ${g.cost}` : `육성 조각 ${g.cost - have}개 더 필요`, true)}</div>` : ''}${way}`;
  };
  const grow = `<div class="rcard"><h4><span>🎖 슬라임 육성</span><small>⭐ 육성 조각 <b>${growPieces(PROF)}</b>개 보유</small></h4>
      ${PROF.recipes.length ? `${pickStrip('gr')}${gs ? grBody() : '<p><b>👆 등급을 올릴 비밀 슬라임을 누르세요.</b></p>'}` : '<p>🔒 비밀 슬라임 <b>레시피</b>를 하나 완성하면 열립니다. 레시피 조각은 챕터 승리와 박스에서 얻습니다.</p>'}</div>`;
  // ⚔ 속성 연구
  const use = {}; for (const s of PROF.deck || []) { const a = ELEMENTS.find(e => e.sym === s)?.attr; if (a) use[a] = (use[a] || 0) + 1; }
  if (!ATTRS[resSel]) resSel = Object.keys(ATTRS).sort((a, b) => (use[b] || 0) - (use[a] || 0))[0];
  const a = resSel, at = ATTRS[a], rl = PROF.research[a], rr = researchRate(PROF, a), rc = researchCost(rl), rb = researchBulk(PROF, a), prob = rl >= RESEARCH_PROB.from, per = pct(RESEARCH_PER);
  const res = `<div class="rcard"><h4><span>⚔ 속성 연구</span><small>★ = 지금 덱에서 쓰는 수</small></h4>
    <div class="rgrid">${Object.entries(ATTRS).map(([k, v]) => `<button class="${k === a ? 'on' : ''} ${use[k] ? '' : 'off'}" data-rs="${k}">${v.icon} ${v.label}<b>Lv${PROF.research[k]}</b><span>+${PROF.research[k] * per}%</span><i>${'★'.repeat(Math.min(5, use[k] || 0)) || '&nbsp;'}</i></button>`).join('')}</div>
    <p>${at.icon} <b>${at.label} Lv${rl} → ${rl + 1}</b> · 공격 +${rl * per}% → <b>+${(rl + 1) * per}%</b><br>성공률 <b>${rateTxt(rr)}</b></p>
    ${prob ? gauge(PROF.resFail?.[a] | 0, RESEARCH_PROB.sure) : ''}
    <div class="r2">${btn2(`data-res="${a}"`, cry >= rc, '1회 연구', `💎 ${rc}`)}${btn2('id="resN"', rb.n > 0, prob ? `연속 ${Math.max(1, rb.n)}회` : `+${Math.max(1, rb.n)} 연구`, prob ? `성공 시 멈춤 · 최대 💎${fmt(rb.n ? rb.cost : rc)}` : `Lv${rl + Math.max(1, rb.n)}까지 · 💎${fmt(rb.n ? rb.cost : rc)}`, true)}</div></div>`;
  // 🕳 구덩이 확장
  const pl = pitLv(PROF), nx = pitNext(PROF, chapterCleared), chName = id => CHAPTERS.find(c => c.id === id)?.name || `챕터 ${id}`;
  const pit = !nx ? `<div class="rslim"><span>🕳 구덩이 확장 Lv${pl}</span><span>✅ 완료 · ${pitCells(PROF)}칸</span></div>`
    : `<div class="rcard"><h4><span>🕳 구덩이 확장 Lv${pl}</span><em>${pitCells(PROF)}칸</em></h4><p>입구에서 <b>${nx.cells}칸</b>까지 고블린이 한 마리 더 빠집니다.${nx.locked ? `<br>🔒 ${escHtml(chName(nx.chapter))}(챕터 ${nx.chapter}) 클리어 필요` : ' · 성공률 <b>100%</b>'}</p>
      <div class="r2">${nx.locked ? btn2('data-pit="1"', false, `🔒 챕터 ${nx.chapter}`, `💎 ${fmt(nx.cost)}`) : btn2('data-pit="1"', cry >= nx.cost, `Lv${nx.lv}로 확장`, `💎 ${fmt(nx.cost)}`, true)}</div></div>`;
  return `<div class="ghead"><span>💎 ${fmt(PROF.crystals)} 보유</span><button class="lnk" id="resHelp">❓ 도움말</button></div>${resNote ? `<p class="rnote ${/^(💥|⚠)/u.test(resNote) ? 'bad' : ''}">${escHtml(resNote)}</p>` : ''}<div class="upseg rtabs">${[['mega', '🌀 메가'], ['fx', '🎯 특성'], ['grow', '🎖 육성'], ['attr', '⚔ 속성']].map(([k, l]) => `<button class="btn ${k === resTab ? 'on' : ''}" data-rt="${k}">${l}${k === 'fx' && gift ? '<i></i>' : ''}</button>`).join('')}</div>${resTab === 'fx' ? gift + fx : resTab === 'grow' ? grow : resTab === 'attr' ? res : mega + pit}`;
}
function showResHelp(back) {
  const attrs = Object.values(ATTRS).map(v => v.icon + v.label).join(' ');
  showModal('❓ 연구 도움말', `<ul class="resdesc"><li>💎 원소 결정은 챕터 클리어, 탑 5층마다, 비밀 족보 첫 발견으로 얻습니다. 연구는 환생해도 유지됩니다.</li></ul>
    <h4 class="ressec">🌀 메가 강화</h4><ul class="resdesc"><li>💎 ${MEGA_UP.cost}개로 도전 · 성공하면 <b>메가 공격 · 체력 +${Math.round(MEGA_UP.step * 100)}%</b> · 실패해도 레벨은 내려가지 않습니다.</li>
      <li>Lv${TRAIT_FROM}부터는 성공할 때마다 <b>🎯 특성에서 지정한 슬라임의 고유 효과 +${Math.round(SLIME_TR_STEP * 100)}%</b>를 함께 받습니다. 🎖 육성에서 고른 슬라임과는 따로입니다.</li>
      <li>Lv${MEGA_UP.rates.length}부터 실패할 때마다 성공률이 조금씩 오르고, <b>확정 게이지</b>가 가득 차는 도전은 반드시 성공합니다. (Lv${MEGA_UP.pityHiFrom - 1}까지 ${MEGA_UP.sure}번째, 그 뒤는 ${MEGA_UP.sureHi}번째)</li></ul>
    <h4 class="ressec">🎖 비밀 슬라임 등급</h4><ul class="resdesc"><li>레시피를 가진 비밀 슬라임은 <b>A★1</b>에서 시작합니다. ★5 다음은 다음 등급의 ★1입니다. (${GRADES.map(g => g.name).join(' → ')})</li>
      <li>한 단계마다 <b>공격 · 체력 +${Math.round(GRADE.step * 100)}%</b>, UR★5는 +${gradeInfo(GRADE.max).pct}%입니다. 그 슬라임과 그 슬라임의 메가에 적용됩니다.</li>
      <li>성공률: ${GRADES.map(g => `${g.name} <b>${Math.round(g.rate * 100)}%</b>`).join(' · ')} (도전할 때의 등급 기준)</li>
      <li>실패하면 육성 조각만 소모되고 <b>등급과 별은 내려가지 않습니다.</b></li>
      <li>1회 도전에 드는 ⭐ 육성 조각: ${GRADES.map(g => `${g.name} ${g.cost}개`).join(' · ')}</li>
      <li>⭐ 육성 조각은 레시피를 가진 <b>어떤 비밀 슬라임에든</b> 쓸 수 있습니다. 챕터 승리 시 ${Math.round(growRate(1) * 100)}~${Math.round(growRate(10) * 100)}% 확률(하루 최대 ${GROW.perDay}개)과 📦 박스에서 얻습니다.</li>
      <li>완성한 레시피는 등급을 올려도 사라지지 않습니다.</li></ul>
    <h4 class="ressec">🎯 특성 강화</h4><ul class="resdesc"><li>고른 슬라임 1종의 고유 효과가 1레벨에 <b>+${Math.round(SLIME_TR_STEP * 100)}%</b> · 성공률 100% · 비용 💎 ${FX_UP.base} + 레벨 × ${FX_UP.step}</li>
      <li>화상 · 독 · 연쇄 · 폭발 → <b>피해</b> · 감속 · 질식 · 빙결 · 기절 → <b>지속 시간</b> · 방깎 → <b>효과량</b> · 회피 · 피해 감소 · 회복 등 → <b>특수 능력</b></li>
      <li>그 슬라임과 그 슬라임의 메가에 적용됩니다. (재료 슬라임에는 적용 안 됨 · 골드 효과는 절반)</li>
      <li>최대 Lv${fxMaxOf('FIRE')} · 주변 공격을 올리는 슬라임은 최대 Lv${fxMaxOf('CAFE')}</li></ul>
    <h4 class="ressec">⚔ 속성 연구</h4><ul class="resdesc"><li>1레벨당 그 속성 슬라임 <b>공격 +${Math.round(RESEARCH_PER * 100)}%</b> · 비용 💎 레벨 + 1</li>
      <li>속성 8종: ${attrs} · 조합 슬라임은 가진 속성들의 <b>평균</b>이 적용됩니다.</li>
      <li>Lv${RESEARCH_PROB.from}부터 확률로 진행하며 ${RESEARCH_PROB.sure}번째 도전은 반드시 성공합니다. 실패해도 레벨은 유지됩니다.</li></ul>
    <h4 class="ressec">🕳 구덩이 확장</h4><ul class="resdesc"><li>메가 구역 안의 칸에 고블린이 <b>한 마리 더</b> 빠집니다. (칸당 최대 2마리) 열린 칸은 입구에서 ${PIT_UP.cells[1]}칸씩 늘어납니다.</li>
      <li>칸에 갇힌 두 고블린은 슬라임의 공격과 반격 피해를 <b>반반</b>씩 나눠 받고, 메가는 둘 다 공격합니다.</li>
      <li>챕터 6~10을 차례로 클리어하면 Lv1~5가 열립니다.</li></ul>`, { okText: '돌아가기', onOk: back });
}
function showUpgrades(tab = 'up', after = null) {
  const tabs = `<div class="tabs">${[['up', '⬆ 강화'], ['res', '💎 연구'], ['pre', '🔮 환생'], ['gen', '🫧 각성']].map(([k, l]) => `<button class="btn ${k === tab ? 'on' : ''}" data-tab="${k}">${l}${k === 'gen' && genOpen() && genReady(PROF) ? '<i class="gmdot"></i>' : ''}</button>`).join('')}</div>`;
  let body = '';
  if (tab === 'up') {
    body = upTabHtml();
  } else if (tab === 'res') {
    body = resTabHtml();
  } else if (tab === 'gen') {   // v2.170.0 🫧 각성 미션 (켜기/끄기: 운영자 페이지)
    const lv = genLv(PROF), max = lv >= GEN_MAX, goals = genGoals(PROF), done = goals.filter(g => g.ok).length, open = genOpen(), ready = open && genReady(PROF);
    const steps = Array.from({ length: GEN_MAX }, (_, i) => `<span class="${i + 1 < lv ? 'done' : i + 1 === lv ? 'on' : ''}">Lv${i + 1}${genSlots(i + 1) > genSlots(i) ? '<small>칸 +1</small>' : ''}</span>`).join('<i>›</i>');
    const go = { tower: '탑 가기', mega: '연구', rcp: '도감' };
    const rows = goals.map(g => `<div class="gmrow ${g.ok ? 'ok' : ''}"><span class="ic">${g.icon}</span><div class="tx"><div><b>${g.name}</b><span>${g.cur.toLocaleString()} / ${g.need.toLocaleString()}${g.unit}</span></div><div class="gmbar"><i style="width:${Math.min(100, g.cur / g.need * 100)}%"></i></div></div>${g.ok ? '<em>✓</em>' : `<button class="btn" data-ggo="${g.id}">${go[g.id]}</button>`}</div>`).join('');
    const rw = to => `탑 시작 레벨 <b>Lv${to}</b>${genSlots(to) > genSlots(to - 1) ? ` · 각성 칸 <b>${genSlots(to)}개</b>` : ''}`;
    body = `${open ? '' : '<p class="genhold">🔒 <b>각성 준비 중</b><small>미션과 내 진행도를 미리 볼 수 있습니다. 조건은 열리기 전에 바뀔 수 있습니다.</small></p>'}<div class="gensteps">${steps}</div>
      <div class="gmnow"><small>지금 효과</small><b>탑에서 새 슬라임이 Lv${lv}로 나옵니다${genSlots(lv) ? ` · 각성 칸 ${genSlots(lv)}개` : ''}</b></div>
      ${max ? '<p class="genok">✨ 최고 각성 단계입니다.</p>' : `<div class="gmcard ${ready ? 'ready' : ''}"><h4>🫧 Lv${lv + 1} 각성 미션 <em>${done}/${goals.length}</em></h4>${rows}
      <p class="gmrw">🎁 ${rw(lv + 1)}</p><button class="btn gmgo" id="gmGo" ${ready ? '' : 'disabled'}>${ready ? `✨ Lv${lv + 1}로 각성하기` : open ? `미션 ${goals.length - done}개 남음` : '🔒 준비 중'}</button></div>`}
      <details class="gmall"><summary>전체 단계 보기</summary><table><tr><th>각성</th><th>🗼 탑</th><th>🌀 메가</th><th>📜 레시피</th><th>추가</th></tr>${Object.entries(GEN_MISSION).map(([k, m]) => `<tr class="${+k <= lv ? 'dn' : +k === lv + 1 ? 'nx' : ''}"><td>Lv${k}</td><td>${m.tower}층</td><td>Lv${m.mega}</td><td>${m.rcp}종</td><td>${genSlots(+k) > genSlots(k - 1) ? '칸 +1' : '-'}</td></tr>`).join('')}</table></details>
      <p class="gennote">골드 · 다이아 · 돌을 쓰지 않으며, 환생해도 각성은 그대로입니다. 무한의 탑에서만 적용됩니다.</p>`;
  } else {
    const gain = stoneGain(PROF);
    body = `<p>환생하면 <b>골드와 골드 강화가 초기화</b>되고, 영구적으로 강해지는 <b>🔮 현자의 돌</b>을 받습니다.</p>
      ${gain ? `<p style="color:var(--danger)">⚠ 보유 골드가 사라집니다. 먼저 쓰세요.</p>` : ''}
      <div class="chancebox"><b>🧩 탑 조각 환생 기회 ${chanceGain(PROF)}회</b><span>환생하면 기회 1회당 🔮 +1 · 탑 기록을 못 넘겨도 환생 가능</span><small>🧩 조각 <b>${PROF.frag | 0}/10</b> · 탑 10층마다 조각 1개 → 조각 10개 = 기회 1회 (남은 조각은 다음 판으로 이어짐)</small></div>
      ${stoneGain(PROF) ? `<p style="font-size:13px;color:var(--sub)">받을 🔮: 탑 기록 <b>+${recordGain(PROF)}</b> · 환생 기회 <b>+${chanceGain(PROF)}</b></p>` : ''}
      <p style="font-size:16px">🔮 보유 돌 ${stonesLeft(PROF).toLocaleString()}개 · 지금 환생하면 <b>+${gain}</b> ${gain ? '' : `<span style="color:var(--sub)">(${PROF.towerBest < PRESTIGE_MIN_FLOOR ? `탑 ${PRESTIGE_MIN_FLOOR}층 필요` : '탑 기록을 더 올려야 함'})</span>`}</p>
      <div class="stonebonus"><span>현재 보너스</span><b>⚔ 공격 +${Math.round(STONE_ATK * 100 * stonesLeft(PROF))}%</b><b>❤ 체력 +${Math.round(STONE_HP.v * 100 * stonesLeft(PROF))}%</b><b>💰 골드 +${Math.round(STONE_GOLD * 100 * stonesLeft(PROF))}%</b>${gain ? `<span>환생 후</span><b class="up">⚔ 공격 +${Math.round(STONE_ATK * 100 * (stonesLeft(PROF) + gain))}%</b><b class="up">❤ 체력 +${Math.round(STONE_HP.v * 100 * (stonesLeft(PROF) + gain))}%</b><b class="up">💰 골드 +${Math.round(STONE_GOLD * 100 * (stonesLeft(PROF) + gain))}%</b>` : ''}</div>
      <button class="btn ${gain ? '' : 'cant'}" id="doPrestige" style="width:100%;min-height:48px">🔮 환생하기</button>`;
  }
  showModal('성장', tabs + body, { okText: '닫기', onOk: after });
  for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => { resNote = ''; closeModal(); showUpgrades(b.dataset.tab, after); };
  const reopen = (r, t2) => { ui.msg = r.msg; if (r.ok) { saveProf(true); setMods(ui.g, modsOf(PROF)); } closeModal(); showUpgrades(t2, after); };
  const redraw = t2 => { closeModal(); showUpgrades(t2, after); };
  for (const b of document.querySelectorAll('[data-buy]')) b.onclick = () => reopen(buyUpgradeN(PROF, b.dataset.buy, upN), 'up');
  for (const b of document.querySelectorAll('[data-upn]')) b.onclick = () => { upN = +b.dataset.upn; lsSet('esd.upN', String(upN)); sfx('click'); redraw('up'); };
  if ($('upAll')) $('upAll').onclick = () => { const r = buyUpgradeAll(PROF); sfx(r.ok ? 'buy' : 'lose'); reopen(r, 'up'); };
  if (tab === 'res') {
    if ($('resHelp')) $('resHelp').onclick = () => { closeModal(); showResHelp(() => showUpgrades('res', after)); };
    for (const b of document.querySelectorAll('[data-rs]')) b.onclick = () => { resSel = b.dataset.rs; resNote = ''; redraw('res'); };
    const resDone = r => { resNote = !r.ok ? `⚠ ${r.msg}` : r.tries > 1 ? (r.success ? `✨ ${ATTRS[resSel].label} 연구 Lv${r.from} → Lv${r.to} · ${r.tries}회 · 💎${fmt(r.spent)} 사용` : `💥 ${r.tries}회 실패 (Lv${r.to} 유지) · 💎${fmt(r.spent)} 사용`) : `${r.success ? '✨ ' : ''}${r.msg}`; reopen(r, 'res'); };
    for (const b of document.querySelectorAll('[data-res]')) b.onclick = () => resDone(buyResearch(PROF, b.dataset.res));
    if ($('resN')) $('resN').onclick = () => { const r = buyResearchN(PROF, resSel); sfx(r.ok && r.success ? 'win' : 'lose'); resDone(r); };
    for (const b of document.querySelectorAll('[data-pit]')) b.onclick = () => { const r = buyPit(PROF, chapterCleared); resNote = r.ok ? `✨ ${r.msg}` : `⚠ ${r.msg}`; reopen(r, 'res'); };   // v2.100.0
    // 🎯 특성 강화 (💎 직접 강화 · 메가 강화 성공 시에도 +1)
    for (const d of document.querySelectorAll('[data-ps]')) { const m = d.dataset.ps; d.scrollLeft = stripX[m] || 0; d.onscroll = () => { stripX[m] = d.scrollLeft; }; for (const b of d.querySelectorAll('[data-pk]')) b.onclick = () => { resNote = setPick(m, b.dataset.pk); redraw('res'); }; }
    for (const b of document.querySelectorAll('[data-sheet]')) b.onclick = () => { sfx('click'); openSheet(b.dataset.sheet, () => { resNote = ''; stripX[b.dataset.sheet] = 0; redraw('res'); }); };
    for (const b of document.querySelectorAll('[data-rt]')) b.onclick = () => { resTab = b.dataset.rt; resNote = ''; sfx('click'); redraw('res'); };
    const fxDone = r => { resNote = r.ok ? `✨ ${traitName(r.key)} 특성 +${r.pct}% (Lv${r.lv})` : `⚠ ${r.msg}`; if (r.ok) setSlimeTarget(PROF, r.key); sfx(r.ok ? 'buy' : 'lose'); reopen(r, 'res'); };
    for (const b of document.querySelectorAll('[data-fx]')) b.onclick = () => fxDone(buyFx(PROF, b.dataset.fx));
    // 🎖 v2.166.0 등급: 별은 한 줄 안내, 등급이 오르면 결과 창
    for (const b of document.querySelectorAll('[data-gr]')) b.onclick = () => {
      const r = buyGrade(PROF, b.dataset.gr); sfx(r.success ? (r.up ? 'win' : 'buy') : 'lose');
      if (!r.ok || !r.up) { resNote = r.ok && !r.success ? `💥 ${traitName(r.key)} 실패 · 육성 조각 ${r.from.cost}개 사용 (${gradeTxt(r.from.n)} 유지)` : r.ok ? `✨ ${traitName(r.key)} ${gradeTxt(r.to.n)} · 공격 · 체력 +${r.to.pct}%` : `⚠ ${r.msg}`; reopen(r, 'res'); return; }
      resNote = ''; reopen(r, 'res'); closeModal();
      showModal('✨ 등급 상승!', `<div class="mures gup"><div class="gart g${r.to.i}">${gradeBadge(r.to.n)}<img src="assets/slime_${escHtml(r.key)}.png" alt="" data-hide-on-error><b>${escHtml(traitName(r.key))}</b></div>
        <p class="lv">${gradeBadge(r.from.n)} ★${r.from.star} → ${gradeBadge(r.to.n)} <b>★${r.to.star}</b></p><p>⚔ 공격 · ❤ 체력 <b>+${r.from.pct}% → +${r.to.pct}%</b></p></div>`, { okText: '확인', onOk: () => showUpgrades('res', after) });
    };
    if ($('fx5')) $('fx5').onclick = () => fxDone(buyFx(PROF, document.querySelector('[data-fx]').dataset.fx, 5));
    // 🌀 메가 강화: v2.49.0 결과는 먼저 확정 · 저장하고, 연출을 보여 준 뒤 화면을 갱신 (설정 '이펙트 넘기기'로 생략 가능)
    if ($('oweBtn')) $('oweBtn').onclick = () => {   // 🎁 v2.166.3
      if (!megaTarget(PROF).key) { openSheet('mega', () => { resNote = ''; redraw('res'); }); return; }
      const r = claimMegaTraits(PROF); resNote = r.ok ? `🎁 ${traitName(r.key)} 특성 +${r.pct}%${r.left ? ` · 남은 ${r.left}레벨은 다른 슬라임에 받을 수 있습니다` : ''}` : `⚠ ${r.msg}`;
      sfx(r.ok ? 'win' : 'lose'); if (r.ok) { pushCloud(true); pushStats(true); } reopen(r, 'res');
    };
    let busy = false;
    for (const mub of document.querySelectorAll('[data-mega]')) mub.onclick = async () => {
      if (busy) return;
      const need = (PROF.crystals | 0) >= MEGA_UP.cost ? megaNeedPick(PROF) : ''; if (need) { openSheet('mega', () => { resNote = ''; redraw('res'); }, `${NEED_TXT(need)}. 아직 💎은 사용하지 않았습니다.`); return; }
      busy = true;
      const r = buyMegaUpN(PROF, +mub.dataset.mega), snd = () => sfx(r.ok && r.success ? 'win' : 'lose');
      if (r.ok) { saveProf(true); setMods(ui.g, modsOf(PROF)); }
      if (r.ok && !skipFx()) { try { await playMegaEffect(r.success, { level: megaUpLv(PROF), onReveal: snd }); } catch { snd(); } } else snd();
      if (r.ok && r.success) {
        const t = r.trait, pctOf = v => Math.round(v * 100); resNote = ''; closeModal();
        showModal('✨ 메가 강화 성공!', `<div class="mures"><p class="lv">Lv${r.fromLv} → <b>Lv${r.toLv}</b></p>
          <p>🌀 메가 공격 · 체력 <b>+${pctOf(r.from)}% → +${pctOf(r.to)}%</b> <em>(+${pctOf(r.to - r.from)}%p)</em></p>
          ${t ? `<div class="mutr"><img src="assets/slime_${escHtml(t.key)}.png" alt="" data-hide-on-error><div><small>🎯 특성 강화 · ${escHtml(t.kindName)}</small><b>${escHtml(t.name)}</b><span>${escHtml(t.effect || '고유 능력')} <b>+${t.beforePct}% → +${t.pct}%</b></span><small>지정한 슬라임</small></div></div>` : ''}
          <p class="sub">${r.tries}회 도전 · 💎${fmt(r.spent)} 사용${r.toLv === TRAIT_FROM ? '<br>🎯 특성 강화가 열렸습니다!' : ''}</p></div>`, { okText: '확인', onOk: () => showUpgrades('res', after) });
        return;
      }
      resNote = r.ok ? `💥 메가 강화 ${r.tries}회 실패 (Lv${megaUpLv(PROF)} 유지) · 💎${fmt(r.spent)} 사용` : `⚠ ${r.msg}`;
      reopen(r, 'res');
    };
  }
  for (const b of document.querySelectorAll('[data-ggo]')) b.onclick = () => { closeModal(); const k = b.dataset.ggo; if (k === 'mega') showUpgrades('res', after); else if (k === 'rcp') showCodex(() => showUpgrades('gen', after)); else showHome(); };
  const gg = document.getElementById('gmGo');
  if (gg) gg.onclick = () => {
    const r = awaken(PROF); if (!r.ok) return; saveProf(true); setMods(ui.g, modsOf(PROF)); sfx('win'); closeModal();
    const slot = genSlots(r.to) > genSlots(r.from);
    showModal('✨ 각성 성공!', `<div class="gmwin"><div class="orb">Lv${r.from}<i>→</i><b>Lv${r.to}</b></div><p>무한의 탑에서 새 슬라임이 <b>Lv${r.to}</b>로 나옵니다.</p>${slot ? `<p class="slot">🫧 덱에 <b>각성 칸 ${genSlots(r.to)}개</b>가 열렸습니다.<small>비밀 · 화학 슬라임을 넣어 보세요.</small></p>` : ''}</div>`, { okText: slot ? '덱에서 칸 채우기' : '확인', onOk: () => (slot ? showDeck({}) : showUpgrades('gen', after)), ...(slot ? { altText: '나중에', onAlt: () => showUpgrades('gen', after) } : {}) });
  };
  const pb = document.getElementById('doPrestige');
  if (pb) pb.onclick = () => {
    const r = prestige(PROF); ui.msg = r.msg;
    if (r.ok) { saveProf(true); syncFloor(); closeModal(); showModal('🔮 환생 완료', `<p>현자의 돌 <b>+${r.gain}</b> (보유 ${stonesLeft(PROF).toLocaleString()}개)</p><p>더 강해졌습니다. 다시 성장해 보세요!</p>`, { okText: '새로 시작', onOk: () => { newGame(1); showHome(); } }); }
  };
}

// ---------- 덱 편성 ----------
// 덱 편성: 초안(draft)을 고치고, 8~10종일 때만 저장·입장할 수 있다
// opts: { draft, okText, onConfirm, cancelText, onCancel, note }
// v2.161.0 각성 칸에 넣을 슬라임 정보 · 고르기 창
function spInfo(key) {
  const j = JOKES.find(v => v.key === key), r = j || RECIPES.find(v => v.key === key); if (!r) return null;
  return { key, name: j ? r.name : `${r.name} ${r.label}`, kind: j ? 'joke' : 'compound', kindName: j ? '비밀' : '화학', atk: r.atk, hp: r.hp, eff: traitEffect(key) || '고유 능력' };
}
function showSpPicker(sp, i, back, tab = 'joke', q = '') {
  sanitizeCxFav(PROF); const fav = new Set(PROF.cxFav), own = [...playRecipes(), ...RECIPES.map(r => r.key)].map(spInfo).filter(Boolean);
  const inTab = (v, t) => t === 'fav' ? fav.has(v.key) : v.kind === t, qq = q.trim().toLowerCase();
  const list = own.filter(v => inTab(v, tab) && (!qq || v.name.toLowerCase().includes(qq) || v.eff.includes(qq))).sort((a, b) => b.atk - a.atk || b.hp - a.hp);
  const tabs = [['joke', '🤫 비밀'], ['compound', '⚗ 화학'], ['fav', '⭐ 즐겨찾기']].map(([k, n]) => `<button class="btn ${k === tab ? 'on' : ''}" data-st="${k}">${n} ${own.filter(v => inTab(v, k)).length}</button>`).join('');
  const rows = list.map(v => { const at = sp.indexOf(v.key), here = at === i, other = at >= 0 && !here;
    return `<div class="uprow mtrow ${here ? 'sel' : ''}"><img src="assets/slime_${escHtml(v.key)}.png" alt="" class="mtimg" data-hide-on-error><span class="tx"><b>${escHtml(v.name)}</b><span>⚔${v.atk} ❤${v.hp} · ${escHtml(v.eff)}</span></span><button class="btn ${here || other ? 'cant' : ''}" data-pick="${escHtml(v.key)}" ${here || other ? 'disabled' : ''}>${here ? '선택됨' : other ? '다른 칸' : '선택'}</button></div>`; }).join('')
    || `<p style="color:var(--sub)">${tab === 'fav' ? '도감에서 즐겨찾기한 비밀 · 화학 슬라임이 없습니다.' : tab === 'joke' && !qq ? '레시피를 얻은 비밀 슬라임만 넣을 수 있습니다.' : '검색 결과가 없습니다.'}</p>`;
  showModal(`🫧 각성 칸 ${i + 1}`, `<div class="tabs">${tabs}</div><input id="spQ" type="search" placeholder="슬라임 · 효과 검색" value="${escHtml(q)}" style="width:100%;margin:6px 0;min-height:40px;box-sizing:border-box"><p style="font-size:12px;color:var(--sub);margin:0 0 6px">공격력 높은 순 · 비밀 슬라임은 레시피를 얻은 것만 나옵니다.</p><div class="mtlist">${rows}</div>`, { okText: '돌아가기', onOk: () => back(sp) });
  for (const b of document.querySelectorAll('[data-st]')) b.onclick = () => { closeModal(); showSpPicker(sp, i, back, b.dataset.st, ''); };
  const qi = $('spQ'); if (qi) qi.onchange = () => { closeModal(); showSpPicker(sp, i, back, tab, qi.value); };
  for (const b of document.querySelectorAll('[data-pick]')) b.onclick = () => { const n = sp.slice(); n[Math.min(i, n.length)] = b.dataset.pick; sfx('buy'); closeModal(); back(n); };
}
// ---------- v2.163.0 🪪 플레이어 카드 · 표시용 닉네임 ----------
const cInt = v => Math.max(0, Math.floor(+v || 0)), pctOf = v => Math.round(v * 100).toLocaleString();
const deckChips = d => (Array.isArray(d) ? d : []).slice(0, DECK_MAX).map(k => ELEMENTS.find(e => e.sym === k)).filter(Boolean).map(e => `<span class="dchip"><img src="assets/slime_${e.sym}.png" alt="" data-hide-on-error><small>${escHtml(e.label || e.name)}</small></span>`).join('');
const slimeNameOf = k => { const e = ELEMENTS.find(x => x.sym === k); return e ? e.label || e.name : JOKES.find(j => j.key === k)?.name || RECIPES.find(r => r.key === k)?.name || ''; };
const secretKey = k => JOKES.some(j => j.key === k) && !playRecipes().includes(k);   // 보는 사람에게 레시피가 없는 비밀 슬라임은 가린다
const myHero = () => [PROF.hero, PROF.slimeTarget, PROF.deck?.[0], 'FIRE'].find(k => k && slimeNameOf(k));
function cardOf(p) {
  const ss = seasonState();
  return { v: 1, hero: myHero(), up: { ...p.upgrades }, res: { ...p.research }, mega: megaUpLv(p), pit: pitLv(p), tr: Object.entries(p.slimeTr || {}).sort((a, b) => b[1] - a[1]).slice(0, 3),
    gr: Object.entries(p.grade || {}).sort((a, b) => b[1] - a[1]).slice(0, 3), hg: gradeStep(p, myHero()),
    pre: p.prestiges | 0, st: stonesLeft(p), deck: (p.deck || []).slice(0, DECK_MAX), tower: p.towerBest | 0, ch: chaptersCleared(), codex: titleCtx().codexPct, rcp: (ensureRecipes() || []).length,
    raid: { sid: ss.sid, s: { ...ss.score }, best: { ...(raidState().best || {}) } } };
}
const accHead = () => (ACC
  ? `<div class="acchead"><div><b>👤 ${escHtml(myName())}</b> ${titleTag()}<small>로그인 아이디: ${escHtml(ACC.nick)}</small></div><div class="accbtns"><button class="btn sm" id="tName">✏ 닉네임 변경</button><button class="btn sm" id="tCard">🪪 내 카드</button></div></div>`
  : `<div class="acchead"><div><b>👤 게스트</b> ${titleTag()}<small>로그인하면 닉네임을 정하고 랭킹에 참여할 수 있습니다</small></div><div class="accbtns"><button class="btn sm" id="tCard">🪪 내 카드</button></div></div>`);
function cardHtml(c, name, ttl, rank, mine) {   // mine: 비교할 내 카드 (내 카드를 볼 때는 null)
  const diff = (a, b) => { if (!mine) return ''; const d = cInt(a) - cInt(b); return `<em class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '+' : d < 0 ? '−' : '='}${d ? Math.abs(d).toLocaleString() : ''}</em>`; };
  const cell = (label, a, b) => `<div><span>${label}</span><b>Lv ${cInt(a).toLocaleString()}${diff(a, b)}</b></div>`;
  const up = Object.entries(UPGRADES).map(([k, u]) => cell(`${u.icon} ${u.name.replace(/^슬라임 /, '')}`, c.up?.[k], mine?.up?.[k])).join('');
  const res = Object.entries(ATTRS).map(([a, at]) => cell(`${at.icon} ${at.label}`, c.res?.[a], mine?.res?.[a])).join('');
  const hide = k => !!mine && secretKey(k), img = (k, cls = '') => (hide(k) ? `<i class="qm ${cls}">❓</i>` : `<img class="${cls}" src="assets/slime_${escHtml(k)}.png" alt="" data-hide-on-error>`), nm = k => (hide(k) ? '비밀 슬라임' : escHtml(slimeNameOf(k)));
  const tr = (Array.isArray(c.tr) ? c.tr : []).slice(0, 3).filter(v => Array.isArray(v) && slimeNameOf(v[0])).map(([k, m]) => `<span class="trchip">${img(k)}${nm(k)} <b>+${Math.round(SLIME_TR_STEP * cInt(m) * 100)}%</b></span>`).join('');
  const gr = (Array.isArray(c.gr) ? c.gr : []).slice(0, 3).filter(v => Array.isArray(v) && isJokeKey(v[0])).map(([k, m]) => `<span class="trchip">${img(k)}${nm(k)} ${gradeBadge(cInt(m))} <b>★${gradeInfo(cInt(m)).star}</b></span>`).join('');
  const hero = slimeNameOf(c.hero) ? c.hero : 'FIRE', st = cInt(c.st), wb = weeklyBoss(), wk = c.raid?.sid === seasonId() ? cInt(c.raid?.s?.[wb]) : 0;
  const best = RAID_BOSSES.filter(b => cInt(c.raid?.best?.[b])).map(b => `${BOSS_INFO[b].icon} ${cInt(c.raid.best[b])}초`).join(' · ');
  return `<div class="pchead">${img(hero, 'pchero')}<div class="pcid"><b>${escHtml(name)}</b>${ttl}<small>대표 ${nm(hero)}${isJokeKey(hero) ? ` ${gradeBadge(cInt(c.hg))} ★${gradeInfo(cInt(c.hg)).star}` : ''}</small><div class="pcstat">${rank ? `<span>🏆 탑 ${rank}위</span>` : ''}<span>♾ ${cInt(c.tower)}층</span><span>🗺 챕터 ${Math.min(CHAPTERS.length, cInt(c.ch))}/${CHAPTERS.length}</span></div></div></div>
    ${mine ? '' : '<button class="btn sm pcpick" id="pcHero">대표 슬라임 변경</button>'}
    <div class="pcrows"><div><span>⚔ 이번 주 레이드</span><b>${wk ? `${wk.toLocaleString()}점` : '기록 없음'}</b></div>${best ? `<div><span>⏱ 최단 처치</span><b>${best}</b></div>` : ''}<div><span>📚 도감 완성도</span><b>${Math.min(100, cInt(c.codex))}% <small>레시피 ${cInt(c.rcp)}개</small></b></div></div>
    <h4>🃏 슬라임 덱</h4><div class="mydeck">${deckChips(c.deck)}</div>
    ${mine ? '<p class="pclegend"><em class="up">+</em> 나보다 높음 · <em class="dn">−</em> 나보다 낮음</p>' : ''}
    <h4>💰 골드 강화</h4><div class="pcgrid">${up}</div>
    <h4>💎 속성 강화</h4><div class="pcgrid">${res}</div>
    <h4>🌀 메가 강화</h4><div class="pcwide"><b>Lv ${cInt(c.mega)}${diff(c.mega, mine?.mega)}</b><span>메가 공격 · 체력 +${pctOf(MEGA_UP.step * cInt(c.mega))}%<br>🕳 구덩이 확장 Lv ${cInt(c.pit)}</span></div>${tr ? `<div class="trs">${tr}</div>` : ''}
    ${gr ? `<h4>🎖 비밀 슬라임 등급</h4><div class="trs">${gr}</div>` : ''}
    <h4>🔮 환생</h4><div class="pcwide"><b>${cInt(c.pre).toLocaleString()}회${diff(c.pre, mine?.pre)}</b><span>현자의 돌 ${st.toLocaleString()}개<br>⚔ +${pctOf(STONE_ATK * st)}% · ❤ +${pctOf(STONE_HP.v * st)}% · 💰 +${pctOf(STONE_GOLD * st)}%</span></div>`;
}
const closeCard = () => document.getElementById('pcOv')?.remove();
function overlay(html) {   // 랭킹 창 위에 겹쳐 띄움: 닫으면 보던 순위가 그대로
  closeCard(); const o = document.createElement('div'); o.id = 'pcOv'; o.className = 'pcov'; o.innerHTML = `<div class="pcbox" role="dialog" aria-modal="true">${html}</div>`;
  o.onclick = e => { if (e.target === o) closeCard(); }; document.body.append(o); $('pcClose').onclick = closeCard; return o.firstChild;
}
async function openCard(uid, nick) {
  const me = !uid || !!(ACC && uid === ACC.uid), e = { uid, nick };
  const box = overlay('<div class="pcbody"><p class="tnote">카드를 불러오는 중…</p></div><button class="btn" id="pcClose">닫기</button>');
  const [r, rk] = await Promise.all([me ? { ok: true, card: cardOf(PROF) } : fetchCard(uid), fetchRanking(STORE)]); if (!box.isConnected) return;
  const i = rk.ok && uid && !(me && isAdminNow()) ? rk.list.findIndex(v => v.uid === uid) : -1, row = i >= 0 ? rk.list[i] : null, name = me ? myName() : nameOf(e);
  if (r.ok && r.card) { box.firstChild.innerHTML = cardHtml(r.card, name, me ? titleTag() : rankTtl(e), i + 1, me ? null : cardOf(PROF)); if ($('pcHero')) $('pcHero').onclick = () => pickHero(() => openCard(uid, nick)); return; }
  box.firstChild.innerHTML = `<div class="pchead"><div class="pcid"><b>${escHtml(name)}</b>${rankTtl(e)}<div class="pcstat">${row ? `<span>🏆 탑 ${i + 1}위</span><span>♾ ${row.floor}층</span>${row.stones ? `<span>🔮 ${row.stones}</span>` : ''}` : ''}</div></div></div><p class="tnote">${r.ok ? '아직 공개된 카드가 없습니다. 이 플레이어가 새 버전으로 접속하면 볼 수 있습니다.' : `카드를 불러오지 못했습니다. ${escHtml(r.msg || '')}`}</p>`;
}
function pickHero(done, tab = 'el') {
  const seen = new Set(PROF.codex || []), own = playRecipes(), pool = { el: DECK_POOL, joke: JOKES.map(j => j.key).filter(k => own.includes(k)), chem: RECIPES.map(r => r.key).filter(k => seen.has(k)) }, cur = myHero();
  overlay(`<div class="pcbody"><h3>대표 슬라임</h3><div class="tabs">${[['el', '원소'], ['joke', '🤫 비밀'], ['chem', '⚗ 화학']].map(([k, l]) => `<button class="btn ${k === tab ? 'on' : ''}" data-ht="${k}">${l} ${pool[k].length}</button>`).join('')}</div>
    <div class="mydeck">${pool[tab].map(k => `<button type="button" class="dchip${k === cur ? ' on' : ''}" data-hk="${escHtml(k)}"><img src="assets/slime_${escHtml(k)}.png" alt="" data-hide-on-error><small>${escHtml(slimeNameOf(k))}</small></button>`).join('')}</div>${pool[tab].length ? '' : '<p class="tnote">아직 고를 수 있는 슬라임이 없습니다. 만들어 본 화학 슬라임과 레시피를 얻은 비밀 슬라임이 나옵니다.</p>'}</div><button class="btn" id="pcClose">돌아가기</button>`);
  $('pcClose').onclick = done;
  for (const b of document.querySelectorAll('[data-ht]')) b.onclick = () => pickHero(done, b.dataset.ht);
  for (const b of document.querySelectorAll('[data-hk]')) b.onclick = () => { PROF.hero = b.dataset.hk; saveProf(true); sfx('click'); pushCard(); done(); };
}
document.addEventListener('click', e => { const el = e.target.closest?.('[data-pc]'); if (el && !e.target.closest('button')) openCard(el.dataset.pc, el.dataset.pn); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCard(); else if (e.key === 'Enter' && e.target.matches?.('[data-pc]')) openCard(e.target.dataset.pc, e.target.dataset.pn); });
function pushCard() {   // 운영자는 랭킹 비공개라 카드도 올리지 않는다
  if (!ACC) return; checkAdmin().then(adm => (adm || !ACC ? null : syncCard(ACC, cardOf(PROF)))).then(r => { if (r?.account && ACC && r.account.uid === ACC.uid) setAcc({ ...ACC, ...r.account }); }).catch(() => {});
}
async function showNameForm(done) {
  const box = overlay('<div class="pcbody"><p class="tnote">닉네임 정보를 확인하는 중…</p></div><button class="btn" id="pcClose">취소</button>');
  const nm = await loadNames(true); if (!box.isConnected || !ACC) return;
  if (!nm.ok) { box.firstChild.innerHTML = '<h3>✏ 닉네임 변경</h3><p class="tnote">지금은 닉네임을 바꿀 수 없습니다. 인터넷 연결을 확인하거나 잠시 후 다시 시도해 주세요.</p>'; return; }
  const paid = !!NAMES.byUid[ACC.uid], cur = myName();
  box.firstChild.innerHTML = `<h3>✏ 닉네임 변경</h3><p class="tnote">지금 닉네임 <b>${escHtml(cur)}</b><br>로그인할 때는 지금처럼 아이디 <b>${escHtml(ACC.nick)}</b>을(를) 씁니다.</p>
    <form id="nForm" class="aform"><label>새 닉네임 <small>${NICK_MIN}~${NICK_MAX}자 · 한글·영문·숫자</small><input id="nNew" maxlength="${NICK_MAX}" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><p class="astat" id="nMsg"></p>
    <p class="nprice">${paid ? `🎫 닉네임 변경권 <b>💎 ${NAME_PRICE}</b> <small>보유 💎 ${fmt(PROF.crystals)}</small>` : `🎁 <b>첫 변경 무료</b> <small>다음부터 변경권 💎 ${NAME_PRICE}</small>`}</p>
    <button class="btn go" id="nGo" type="submit">${paid ? `💎 ${NAME_PRICE} 쓰고 변경` : '무료로 변경'}</button></form>`;
  const msg = (x, ok) => { if ($('nMsg')) { $('nMsg').textContent = x; $('nMsg').classList.toggle('ok', !!ok); } }; let busy = false, chk = 0;   // chk: 늦게 온 중복 확인 결과가 다른 안내를 덮지 않게
  $('nNew').onchange = async () => { const v = $('nNew').value; if (!v || busy) return; const id = ++chk, r = await nameFree(ACC, v); if (id === chk && $('nNew')?.value === v) msg(r.ok ? '✅ 사용할 수 있는 닉네임입니다.' : r.msg, r.ok); };
  $('nForm').onsubmit = async ev => {
    ev.preventDefault(); if (busy) return; chk++; const v = $('nNew').value.normalize('NFC').trim();
    if (v === cur) return msg('지금 닉네임과 같습니다.'); if (paid && PROF.crystals < NAME_PRICE) return msg(`원소 결정이 부족합니다. (💎${NAME_PRICE} 필요)`);
    busy = true; $('nGo').disabled = true; msg('변경 중…', true); const r = await setName(ACC, v, paid); busy = false; if (r.account && ACC && r.account.uid === ACC.uid) setAcc({ ...ACC, ...r.account });
    if (!r.ok) { if (r.needPay && box.isConnected) { showNameForm(done); return; } if ($('nGo')) $('nGo').disabled = false; msg(r.msg); return; }
    if (r.paid) PROF.crystals = Math.max(0, PROF.crystals - NAME_PRICE);
    NAMES.byUid[ACC.uid] = r.name; saveProf(true); sfx('buy'); if (box.isConnected) { closeCard(); closeModal(); done(); }
  };
}
// ---------- v2.187.0 탑 이변 카드 ----------
const evCard = (k, tag = '', attr = '') => { const c = TCARDS[k], b = attr ? 'button' : 'div'; return `<${b}${attr ? ' type="button" ' + attr : ''} class="tcard"><span class="ic">${c.icon}</span><span class="tx"><b>${c.name}${tag}</b><small class="up">▲ ${c.up}</small></span></${b}>`; };
const evAllCards = () => EV_GROUPS.map((n, i) => `<p class="tcg">${n}</p>${Object.keys(TCARDS).filter(k => TCARDS[k].g === i).map(k => evCard(k)).join('')}`).join('');
const tsCardBox = no => (tsHasCards(no) ? `<div class="seab evb"><div class="seah"><b>🃏 이변 카드</b><span>${CFG.TOWER_REST_EVERY}층마다 1장</span></div><p class="seap">${CFG.TOWER_REST_EVERY}층마다 쉼터에서 카드 3장 중 <b>1장을 골라</b> 그 판이 끝날 때까지 씁니다. 불이익은 없습니다. 같은 카드는 한 번만 나오고, 한 판에 최대 ${EV_MAX}장입니다. 빠른 등반으로 지나온 쉼터의 카드는 도착해서 한꺼번에 고릅니다.</p><details class="searw"><summary>카드 ${Object.keys(TCARDS).length}장 모두 보기</summary>${evAllCards()}</details></div>` : '');
let cardTimer = null;
function showCards() {
  const g = ui.g, list = g.offer, n = evFit(g), few = n.sum < 6, best = evBest(g), done = (g.cards || []).length, left = evOwed(g) - done;
  const title = left > 1 ? `🃏 이변 카드 · ${left}장 고르기` : `🃏 ${Math.floor((g.round - 1) / CFG.TOWER_REST_EVERY) * CFG.TOWER_REST_EVERY}층 쉼터 · 이변 카드`;
  let sel = best, sec = ui.auto ? EV_AUTO_SEC : 0; const pct = x => Math.round(n[x] / n.sum * 100), seg = (x, name) => (n[x] ? `<i class="${x}" style="flex:${n[x]}">${pct(x) >= 18 ? `${name} ${pct(x)}%` : ''}</i>` : '');
  showModal(title, `<p class="tcp">고른 카드는 <b>이번 판이 끝날 때까지</b> 유지됩니다.${sec ? '<br><b id="tcSec"></b>' : ''}</p>${few ? '' : `<div class="tcbar">${seg('e', '원소')}${seg('c', '화학 · 속성')}${seg('j', '비밀')}</div>`}
    ${list.map(k => evCard(k, k === best && !few ? '<em>내 전장 추천</em>' : '', `data-tc="${k}"`)).join('')}
    <p class="tch">지금까지 고른 카드: ${(g.cards || []).map(k => `${TCARDS[k].icon} ${TCARDS[k].name}`).join(' · ') || '없음'}</p>`, { okText: '이 카드 선택', onOk: () => take() });
  const stop = () => { clearInterval(cardTimer); cardTimer = null; };
  const take = () => { stop(); if (ui.g !== g || !evPick(g, sel)) return; sfx('buy'); ui.msg = `🃏 ${TCARDS[sel].name}: ${TCARDS[sel].up}`; ui.msgAt = performance.now(); render(); };
  const btns = [...$('mBody').querySelectorAll('[data-tc]')], paint = () => { btns.forEach(b => { b.classList.toggle('on', b.dataset.tc === sel); b.setAttribute('aria-pressed', String(b.dataset.tc === sel)); }); if ($('tcSec')) $('tcSec').textContent = sec ? `🤖 ${sec}초 뒤 자동 진행` : '🤖 자동 진행을 멈췄습니다'; };
  btns.forEach(b => { b.onclick = () => { sel = b.dataset.tc; sec = 0; stop(); sfx('click'); paint(); }; });   // 직접 고르면 자동 진행을 멈춘다
  paint(); stop();
  if (sec) cardTimer = setInterval(() => {
    if (!btns[0].isConnected || $('modal').classList.contains('hidden')) { stop(); return; }
    if (document.hidden) return;
    if (--sec > 0) { paint(); return; }
    closeModal(); take();
  }, 1000);
}
// 전투 줄 오른쪽 🃏 장수 · 누르면 이번 판에 고른 카드
function evBadge(g) {
  const b = $('evBadge'), n = (g.cards || []).length, sig = `${g.trial ? 't' : ''}${n}`; if (b.dataset.n === sig) return;
  b.dataset.n = sig; b.hidden = !n && !g.trial; b.classList.toggle('trybg', !!g.trial); b.textContent = `${g.trial ? `🧪 맛보기${n ? ' · ' : ''}` : ''}${n ? `🃏 ${n}` : ''}`;
}
$('evBadge').onclick = () => { const L = ui.g?.cards || []; if (L.length) showModal('🃏 이번 판 이변 카드', L.map(k => evCard(k)).join(''), { okText: '닫기' }); };
// ---------- v2.188.0 🧪 시즌 맛보기: 시작 전에 새 규칙을 미리 해 보기 (기록 · 보상 · 저장 없음) ----------
const starCan = d => { const w = fusionWays(d); return r => (r.need ? Object.keys(r.need).every(x => d.includes(x)) : !!w[r.key]); };   // v2.194.0 추천 조합에 속성 조합 포함
const tsCanStars = (no, d) => tsStars(no).map(starRec).filter(starCan(d)).length;   // 이 덱으로 만들 수 있는 추천 조합 수
function showTry(no) {
  const floor = tsTryFloor(PROF.towerBest), decks = { rec: tsDeck(no), mine: PROF.deck.slice() }, ready = deckReady(decks.mine), total = tsStars(no).length; let pick = 'rec';
  const card = (k, name, sub, off = false) => `<button type="button" class="tryd" data-try="${k}"${off ? ' disabled' : ''}><b>${name}</b><span>${decks[k].map(x => `<img src="assets/slime_${x}.png" alt="">`).join('')}</span><small>${sub}</small></button>`;
  const can = d => { const n = tsCanStars(no, d); return n === total ? `추천 조합 ${total}종을 모두 만들 수 있습니다` : n ? `추천 조합 ${total}종 중 ${n}종을 만들 수 있습니다` : '만들 수 있는 추천 조합이 없습니다'; };
  showModal(`🧪 시즌 ${no} 맛보기`, `<p class="tcp">시즌 규칙으로 탑을 미리 올라가 봅니다. 몇 번이든 할 수 있습니다.</p>
    <div class="tryno"><b>기록과 보상은 남지 않습니다</b><small>순위 · 최고 층 · 골드 · 다이아 · 조각 · 박스 · 칭호 · 도감 모두 제외</small></div>
    <p class="tcg">덱 고르기</p>${card('rec', '⭐ 추천 덱', can(decks.rec))}${card('mine', '내 덱', ready ? can(decks.mine) : `${DECK_MIN}종 이상을 골라야 쓸 수 있습니다`, !ready)}
    <div class="tryst"><span>시작 층<small>${floor > 1 ? `내 최고 ${PROF.towerBest | 0}층의 절반 · 무료` : '무료'}</small></span><b>${floor}층</b></div>${floor > 20 && tsHasCards(no) ? '<p class="tnote">시작하면 지나온 쉼터의 이변 카드부터 고릅니다</p>' : ''}`,
    { okText: '🧪 맛보기 시작', onOk: () => { if (tsTryNo() !== no) { showTower(); return; } newGame(TOWER_ID, floor, null, { no, deck: decks[pick] }); render(); }, altText: '◀ 뒤로', onAlt: () => showTower() });
  const btns = [...$('mBody').querySelectorAll('[data-try]')], paint = () => btns.forEach(b => { b.classList.toggle('on', b.dataset.try === pick); b.setAttribute('aria-pressed', String(b.dataset.try === pick)); });
  btns.forEach(b => { b.onclick = () => { pick = b.dataset.try; paint(); }; }); paint();
}
function tryEnd(g) {   // 맛보기 결과: 저장 · 통계 · 서버 전송을 하지 않는다
  const no = g.trial, made = g.made || {}, stars = [...tsStars(no)].sort((a, b) => (made[b] || 0) - (made[a] || 0));
  const save = !tsLive() && !(tsGet(PROF, no).deck || PROF.deck).every(k => tsDeck(no).includes(k));   // 진행 중인 시즌 기록을 덮어쓰지 않도록 시즌이 없을 때만
  showModal(`🧪 시즌 ${no} 맛보기 끝`, `<div class="tryres"><div class="on"><small>시즌 ${no} 규칙</small><b>${g.round}층</b></div><div><small>내 최고 기록</small><b>${PROF.towerBest | 0}층</b></div></div>
    ${g.fragFrom > 1 ? '<p class="tnote">중간 층에서 시작해 1층부터 할 때보다 조금 낮게 나올 수 있습니다</p>' : ''}
    <p class="tcg">이번에 만든 시즌 추천 조합</p><div class="chs">${stars.map(k => `<div${made[k] ? '' : ' class="off"'}><img src="assets/slime_${k}.png" alt=""><b>${escHtml(starRec(k).label)}</b><small>${made[k] || 0}마리</small></div>`).join('')}</div>
    ${g.cards?.length ? `<p class="tnote">🃏 ${g.cards.map(k => TCARDS[k].icon).join(' ')}</p>` : ''}
    <div class="tryno"><b>맛보기라 기록과 보상은 없습니다</b><small>${tsNoStarted(no) ? `시즌 ${no}이 시작되었습니다. 무한의 탑에서 도전해 보세요` : `진짜 시즌은 ${tsWhen(tsStart(no))}에 시작합니다`}</small></div>${save ? '<button type="button" class="btn seago" id="trySave">⭐ 추천 덱을 시즌 덱으로 저장</button>' : ''}`,
    { ...(tsTryNo() === no ? { okText: '🧪 다시 맛보기', onOk: () => showTry(no), altText: '◀ 무한의 탑', onAlt: () => showTower() } : { okText: '◀ 무한의 탑', onOk: () => showTower() }) });
  if ($('trySave')) $('trySave').onclick = () => { if (tsLive()) return; tsOpen(PROF, no).deck = tsDeck(no); saveProf(true); sfx('buy'); $('trySave').disabled = true; $('trySave').textContent = '✅ 시즌 덱으로 저장했습니다'; };
}
// v2.190.0 첫 시즌 준비 시간: 새 입장 · 이어하기 · 맛보기를 막음 (운영자는 확인용으로 입장 가능)
const towerLocked = () => tsLocked() && !isAdminNow();
const lockTxt = '<b>새벽 3시 ~ 5시</b>에는 시즌 3 준비로 무한의 탑에 들어갈 수 없습니다';
function showTowerLock(back = () => showTower()) {
  showModal('🔒 시즌 준비 중', `<p>${lockTxt}.</p><p><b>${tsWhen(tsStart(TS_FIRST))}</b>에 시즌 ${TS_FIRST}으로 열립니다.</p><p style="color:var(--sub)">챕터와 보스 레이드는 할 수 있습니다. 일시정지해 둔 탑 판은 그대로 남아 있습니다.</p>`, { okText: '확인', onOk: back });
}
const tsNoStarted = no => Date.now() >= tsStart(no);
// ---------- v2.173.0 무한의 탑 시즌 ----------
const TS_PREVIEW_UI = false;   // v2.190.1 운영자 시즌 미리 해보기 숨김 (켜 둔 값도 무시). 다시 쓰려면 true
const tsPreview = () => (TS_PREVIEW_UI && isAdminNow() ? Math.max(0, Math.floor(+lsGet('esd.tsPreview')) || 0) : 0);   // 운영자 미리 해보기: 0 = 끔 · 시즌 번호 (예전 값 1 = 시즌 3)
const liveTs = () => tsLive(Date.now(), tsPreview());                              // 지금 적용할 시즌 (0 = 시즌 규칙 없음)
const seasonDeck = no => (tsGet(PROF, no).deck || PROF.deck).slice();              // 시즌 덱은 따로 저장 → 챕터 · 레이드 덱은 그대로
const tsElName = k => ELEMENTS.find(e => e.sym === k)?.name || k;
const tsWhen = ms => { const d = new Date(ms + 9 * 3600000); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 05시`; };
const tsFiveCard = (no, title, sub, cls = '', tail = '') => `<div class="seab ${cls}"><div class="seah"><b>${title}</b><span>${sub}</span></div><div class="se5s">${tsFive(no).map(k => `<div class="se5"><img src="assets/slime_${k}.png" alt=""><small>${escHtml(tsElName(k))}</small></div>`).join('')}</div>${tail}</div>`;
// v2.179.0 시즌 추천 조합 4종: deck을 주면 그 덱으로 못 만드는 조합은 흐리게
const tsStarRow = (no, deck = null) => { const can = deck && starCan(deck); return `<div class="sth"><b>🌟 시즌 추천 조합</b><span>▲ ${TS_STAR_BUFF}배</span></div><div class="chs">${tsStars(no).map(starRec).map(r => { const no2 = can && !can(r); return `<div${no2 ? ' class="off"' : ''}><img src="assets/slime_${r.key}.png" alt=""><b>${escHtml(r.label)}</b><small>${no2 ? '재료 없음' : r.need ? escHtml(needTxt(r)) : fuTxt(r)}</small></div>`; }).join('')}</div>`; };
const tsBuffCard = (no, tail = '') => `<div class="seab buf"><div class="seah"><b>⚗ 화학 · 속성 조합</b><span class="up">▲ ${CFG.COMBO_BUFF}배</span></div><p class="seap">화학 · 속성 조합은 어디서나 <b>${CFG.COMBO_BUFF}배</b>, 시즌 탑에서는 추천 조합 4종과 그 메가가 <b>${TS_STAR_BUFF}배</b>입니다. (공격 · 체력) 레시피 없이 누구나 만들 수 있습니다.</p>${tsStarRow(no)}${tail}</div>`;
const offTxt = `−${Math.round((1 - TS_OFF_MEGA) * 100)}%`;   // v2.183.0 시즌 5종이 아닌 원소 메가의 공격 · 체력
const onTxt = `+${Math.round((TS_ON_MEGA - 1) * 100)}%`;   // v2.184.0 시즌 5종 메가의 공격 · 체력
const tsHow = '<div class="seahow"><div><i>1</i>5종 메가는 <b>공격 · 체력 ' + onTxt + '</b></div><div><i>2</i>다른 원소 메가는 <b>공격 · 체력 ' + offTxt + '</b></div><div><i>3</i>조합 슬라임은 <b>2마리로 메가</b></div></div>';
const tsNextCard = () => { const n = tsUpcoming(); return n ? tsFiveCard(n, `🔜 시즌 ${n} 메가 원소`, `${tsWhen(tsStart(n))} 시작`, 'next', `<p class="seap">메가의 공격 · 체력이 이 5종은 <b>${onTxt}</b>, 다른 원소는 <b>${offTxt}</b>입니다. 추천 조합 4종은 <b>${TS_STAR_BUFF}배</b> 강해집니다.</p>${n === TS_FIRST && !tsLocked() ? `<p class="seap">🔒 시작 전 ${lockTxt}.</p>` : ''}${tsStarRow(n)}${tsHasCards(n) ? `<p class="seap">🃏 <b>이변 카드</b>: ${CFG.TOWER_REST_EVERY}층마다 카드 3장 중 1장을 고릅니다.</p>` : ''}${tsTryNo() === n && towerUnlocked() ? '<div class="trybtns"><button class="btn try" id="tsTry">🧪 맛보기<small>기록 · 보상 없음</small></button><button class="btn" id="tsNextInfo">📜 규칙 · 보상<small>자세히 보기</small></button></div>' : '<button class="btn seago" id="tsNextInfo">📜 시즌 규칙 · 보상 보기</button>'}`) : ''; };
// v2.174.0 시즌 보상: 층 보상(단계마다 시즌에 1번) · 순위 보상(시즌이 끝나면 우편)
const tsRewTxt = r => [r.dia ? `💎 ${r.dia}` : '', r.box ? `${CHEST_IMG} ${r.box}` : ''].filter(Boolean).join(' ');
const tsRewCard = st => { const next = TS_FLOORS.find(x => x.f > (st.got | 0)); return `<div class="searew"><div class="seah"><b>🎁 시즌 층 보상</b><span>시즌마다 1회씩</span></div>
    <div class="sfl">${TS_FLOORS.map(x => { const got = x.f <= (st.got | 0); return `<div class="${got ? 'got' : x === next ? 'next' : ''}"><b>${x.f}층</b><span>${tsRewTxt(x)}</span><small>${got ? '✅ 받음' : x === next ? '다음 목표' : '&nbsp;'}</small></div>`; }).join('')}</div>
    <p class="tnote">그 층에 도달한 판이 끝나면 바로 받습니다</p>
    <div class="sgp"><span>⭐ 육성 조각<small>층을 넘길 때마다 ${Math.round(TS_GROW.p * 100)}% 확률</small></span><b>${st.gp | 0} / ${TS_GROW.max}${(st.gp | 0) >= TS_GROW.max ? ' ✅' : ''}</b></div></div>`; };
const tsRankRew = () => `<div class="srk">${TS_RANKS.map((r, i) => `<div><b>${i ? (TS_RANKS[i - 1].to + 1 === r.to ? '' : `${TS_RANKS[i - 1].to + 1}~`) : ''}${r.to}위</b><span>${tsRewTxt(r)}</span></div>`).join('')}</div>`;
// 판이 끝났을 때: 새로 도달한 층 보상을 바로 지급 (운영자 미리 해보기는 지급하지 않음)
function grantTsFloors(no) {
  if (tsLive() !== no) return null;
  const c = tsClaim(PROF, no); if (!c) return null;
  PROF.crystals += c.dia; if (c.box) questState(PROF, envDay()).boxes += c.box;
  return c;
}
async function showTsLast(no) {   // 지난 시즌 결과 (정산 명단)
  showModal(`🏁 시즌 ${no} 결과`, '<p id="tsLast">불러오는 중…</p>', { okText: '◀ 무한의 탑', onOk: () => showTower() });
  const [r] = await Promise.all([fetchSeasonResult(`t${no}`), loadTitles()]), el = $('tsLast'); if (!el) return;
  const L = Object.entries(r.result?.grants || {}).map(([uid, v]) => ({ uid, ...v })).sort((a, b) => a.rank - b.rank);
  el.outerHTML = !r.ok ? `<p>결과를 불러오지 못했습니다. ${escHtml(r.msg)}</p>` : !L.length ? '<p>아직 정산 전입니다. 시즌이 끝난 월요일 아침에 결과가 나옵니다.</p>'
    : `<p class="tnote">참가 ${r.result.players | 0}명 · 순위 보상은 우체통으로 보냈습니다</p><ol class="rank">${L.map((v, i) => `<li class="${ACC && v.uid === ACC.uid ? 'me' : ''}${i ? '' : ' r1'}"${pcAttr(v)}><span class="n">${i ? v.rank : '👑'}</span><span class="nm">${escHtml(nameOf(v))}</span><span class="f">${v.floor | 0}F · ${tsRewTxt({ dia: v.dia | 0, box: v.box | 0 })}</span></li>`).join('')}</ol>`;
}
const tsIntroBody = no => `<p class="seap first">${tsWhen(tsEnd(no))}까지 약 ${tsWeeks(no)}주 동안 새 규칙으로 겨룹니다. <b>최고 기록과 강화는 그대로</b>이고, 시즌 기록만 새로 시작합니다.</p>${tsFiveCard(no, '🌀 메가 원소 5종', `${tsWhen(tsEnd(no))}까지`)}${tsBuffCard(no)}${tsHow}${tsCardBox(no)}<p class="seap">🎁 <b>${TS_FLOORS.map(x => x.f).join(' · ')}층</b>에 도달할 때마다 보상을 받고, 탑을 오르는 동안 ⭐ <b>육성 조각이 시즌에 최대 ${TS_GROW.max}개</b> 나옵니다. 시즌이 끝나면 <b>${TS_RANKS[TS_RANKS.length - 1].to}위까지</b> 순위 보상을 우체통으로 보냅니다.</p>`;
function showTsNext(no) {   // v2.183.0 시작 전 미리 보기
  showModal(`🔜 무한의 탑 시즌 ${no}`, `<p class="seap first"><b>${tsWhen(tsStart(no))}</b>에 시작합니다. 그 전까지 탑은 지금 규칙 그대로입니다.</p>${tsIntroBody(no)}<div class="seah" style="margin-top:12px"><b>🏆 순위 보상</b></div>${tsRankRew()}`, { okText: '◀ 무한의 탑', onOk: () => showTower() });
}
function showTsIntro(no) {   // 시즌에 처음 들어올 때 한 번
  tsOpen(PROF, no).seen = true; saveProf(true);
  showModal(`🎉 무한의 탑 시즌 ${no}`, tsIntroBody(no),
    { okText: '추천 덱으로 시작', onOk: () => applyTsDeck(no), altText: '둘러보기', onAlt: () => showTower() });
}
function applyTsDeck(no) { tsOpen(PROF, no).deck = tsDeck(no); saveProf(true); startGame(TOWER_ID, showTower); }
// 시즌 순위 등록 (신기록일 때 · 운영자 제외). 서버 규칙을 게시하기 전이면 조용히 넘어가고 다음에 다시 시도
async function syncTs() {
  const no = tsLive(); if (!no || !ACC || await checkAdmin()) return null;
  const s = tsGet(PROF, no); if (!(s.best >= 1) || s.best <= s.sent) return null;
  const r = await submitTs(ACC, no, s.best, myTitleCode());
  if (r.account && ACC && r.account.uid === ACC.uid) setAcc({ ...ACC, ...r.account });
  if (r.ok && PROF.ts?.no === no) { PROF.ts.sent = Math.max(PROF.ts.sent, r.floor | 0); saveProf(true); }
  return r;
}
function showDeck(opts = {}) {
  const sno = opts.season | 0, s5 = sno ? tsFive(sno) : [];   // v2.173.0 탑 시즌 덱 (0 = 일반 덱)
  // v2.28.2: 슬라임을 누를 때 창을 닫았다 다시 열지 않고 내용만 바꿈 (창 크기가 작아졌다 커지던 문제)
  let draft = opts.draft ? opts.draft.slice() : sno ? seasonDeck(sno) : PROF.deck.slice();
  const pool = sno ? [...DECK_POOL].sort((a, b) => draft.includes(b) - draft.includes(a) || s5.includes(b) - s5.includes(a)) : DECK_POOL;
  const cardsHtml = () => pool.map(sym => {
    const e = ELEMENTS.find(x => x.sym === sym), on = draft.includes(sym);
    return `<button class="deckcard ${on ? 'on' : ''}" data-sym="${sym}"><img src="assets/slime_${sym}.png" alt="">${e.label || e.name}<small>${ATTRS[e.attr].icon}${ATTRS[e.attr].label}</small>${sno ? `<i class="stag ${s5.includes(sym) ? 'mg' : ''}">${s5.includes(sym) ? '🌀 메가' : '재료'}</i>` : ''}</button>`;
  }).join('');
  const stateHtml = () => deckReady(draft) ? `<p class="dstate ok">✅ ${draft.length}종 · 지급 확률 각 ${+(100 / draft.length).toFixed(1)}%${sp.length ? ` (탑은 각성 칸 포함 ${+(100 / (draft.length + sp.length)).toFixed(1)}%)` : ''}${draft.length < DECK_MAX ? ` · ${DECK_MAX - draft.length}종 더 가능` : ''}${(() => { const i = (PROF.deckSlots || []).findIndex(v => v && v.d.length === draft.length && v.d.every(x => draft.includes(x))); return i >= 0 ? ` · ⭐${i + 1} '${escHtml(PROF.deckSlots[i].n)}'과 같음` : ''; })()}</p>`
    : `<p class="dstate">⚠ ${DECK_MIN}~${DECK_MAX}종을 골라야 입장할 수 있습니다. (지금 ${draft.length}종 · ${DECK_MIN - draft.length}종 더 필요)</p>`;
  const okTxt = () => deckReady(draft) ? (opts.okText || '저장') : `${DECK_MIN - draft.length}종 더 필요`;
  // v2.77.0 ⭐ 덱 즐겨찾기 슬롯 1~5: 누르면 불러오기 · 💾 저장으로 지금 덱을 그 슬롯에
  sanitizeDeckSlots(PROF);
  let slot = Math.min(DECK_SLOTS - 1, Math.max(0, +(lsGet('esd.deckSlot') || 0) | 0));
  const sameDeck = (a, b) => !!a && !!b && a.length === b.length && a.every(x => b.includes(x));
  const tsBox = () => {   // 시즌 추천 덱 카드
    if (!sno) return '';
    const rec = tsDeck(sno), on = sameDeck(rec, draft), L = chemOf(draft);
    return `<div class="seab buf"><div class="seah"><b>🧪 시즌 추천 덱</b>${on ? '<span class="up">적용됨</span>' : ''}</div><p class="seap first">아래 4종은 시즌 탑에서 <b>${TS_STAR_BUFF}배</b>입니다. (다른 화학 · 속성 조합은 ${CFG.COMBO_BUFF}배) 지금 덱으로 화학 조합 <b>${L.length}종</b>을 만들 수 있습니다.</p>
      ${tsStarRow(sno, draft)}
      <div class="two"><button type="button" class="btn sm" data-ts="auto">🤖 자동 조합 ${ui.autoCfg.combo ? '켜짐' : '꺼짐 · 켜기'}</button>${on ? (sameDeck(rec, PROF.deck) ? '' : '<button type="button" class="btn sm" data-ts="mine">↩ 원래 덱</button>') : '<button type="button" class="btn sm go" data-ts="rec">추천 덱 적용</button>'}</div></div>`;
  };
  const bindTs = () => { for (const b of document.querySelectorAll('#dTs [data-ts]')) b.onclick = () => {
    if (b.dataset.ts === 'auto') { if (ui.autoCfg.combo) return; ui.autoCfg.combo = true; lsSet(AUTO_CFG_KEY, JSON.stringify(ui.autoCfg)); applyAutoCfg(); }
    else draft = (b.dataset.ts === 'rec' ? tsDeck(sno) : PROF.deck).slice();
    refresh();
  }; };
  const slotsHtml = () => PROF.deckSlots.map((v, i) => `<button type="button" class="dslot${i === slot ? ' on' : ''}${v ? '' : ' empty'}${v && sameDeck(v.d, draft) ? ' same' : ''}" data-slot="${i}"><b>${i + 1}</b><span>${v ? escHtml(v.n) : '비어 있음'}</span></button>`).join('');
  const slotInfo = () => { const v = PROF.deckSlots[slot]; return `<span class="dsn">⭐${slot + 1}</span><input id="dName" maxlength="${DECK_SLOT_NAME_MAX}" placeholder="덱 ${slot + 1}" value="${escHtml(v ? v.n : '')}" aria-label="슬롯 이름"><button type="button" class="btn sm" id="dSave">💾 저장</button>`; };
  // v2.161.0 각성 칸 (Lv4 1개 · Lv5 2개): 비밀 · 화학 슬라임, 탑에서만 지급
  const canSp = k => RECIPES.some(r => r.key === k) || playRecipes().includes(k);
  const sp = (opts.sp || spDeckOf(PROF, canSp)).filter(canSp);
  const spHtml = () => {
    if (sno && !genOpen()) return '';   // v2.173.0 시즌 덱 화면은 추천 덱이 먼저 보이게
    if (!genOpen()) return `<div class="spbox lock"><b>🔒 각성 칸 ${SP_SLOTS}개</b><small>각성 준비 중에는 사용할 수 없습니다.</small></div>`;   // v2.162.1 각성 보류
    if (!spOpen(PROF)) return `<div class="spbox lock"><b>🔒 각성 칸 ${SP_SLOTS}개</b><small>각성 Lv4에 1개, Lv5에 2개가 열립니다. (지금 Lv${genLv(PROF)})</small></div>`;
    const open = genSlots(genLv(PROF)), cell = i => { if (i >= open) return '<div class="spcell lk"><span class="plus">🔒</span><small>각성 Lv5에 열림</small></div>'; const v = sp[i] && spInfo(sp[i]); return v ? `<div class="spcell on"><button type="button" class="spmain" data-sp="${i}"><img src="assets/slime_${escHtml(v.key)}.png" alt="" data-hide-on-error><span><b>${escHtml(v.name)}</b><small>${v.kindName} · ⚔${v.atk} ❤${v.hp}</small></span></button><button type="button" class="spx" data-spx="${i}" aria-label="빼기">✕</button></div>`
      : `<button type="button" class="spcell" data-sp="${i}"><span class="plus">＋</span><small>비밀 · 화학 선택</small></button>`; };
    return `<div class="spbox"><b>🫧 각성 칸 ${sp.length}/${open}</b><small>무한의 탑에서만 Lv${genLv(PROF)}로 나옵니다 (촉매 불필요)</small><div class="sprow">${Array.from({ length: SP_SLOTS }, (_, i) => cell(i)).join('')}</div></div>`;
  };
  const bindSp = () => {
    const again = next => showDeck({ ...opts, draft, sp: next });
    for (const b of document.querySelectorAll('[data-sp]')) b.onclick = () => { closeModal(); showSpPicker(sp, +b.dataset.sp, again); };
    for (const b of document.querySelectorAll('[data-spx]')) b.onclick = () => { sp.splice(+b.dataset.spx, 1); sfx('click'); $('dSp').innerHTML = spHtml(); bindSp(); };
  };
  showModal(`🃏 덱 편성 (${draft.length}/${DECK_MAX})`, `${opts.note && !sno ? `<p class="dnote">${opts.note}</p>` : ''}${opts.rew ? `<p class="dnote">${opts.rew}</p>` : ''}${sno ? `<div id="dTs">${tsBox()}</div>` : ''}<p class="dslh">⭐ 즐겨찾기 덱 <small>슬롯을 누르면 불러오기 · 💾 저장 = 지금 고른 덱을 이 슬롯에</small></p><div class="dslots" id="dSlots">${slotsHtml()}</div><div class="dsinfo" id="dSInfo">${slotInfo()}</div>${sno ? '<p style="color:var(--sub);margin:6px 0;font-size:13px">이 덱은 <b>시즌 탑에서만</b> 씁니다. 챕터와 레이드 덱은 바뀌지 않습니다.</p>' : `<p style="color:var(--sub);margin:6px 0">지급받을 슬라임을 <b>${DECK_MIN}~${DECK_MAX}종</b> 고르세요. 많으면 조합이 다양하고, 적으면 같은 슬라임이 자주 나옵니다. 챕터 고블린의 약점 속성을 노리면 유리합니다. 물은 H₂O(H×2+O)로 만듭니다.</p>`}<div id="dSp">${spHtml()}</div><div id="dState">${stateHtml()}</div><button type="button" class="btn defav" id="dFav"></button><div class="deckgrid" id="dGrid">${cardsHtml()}</div>`,
    { okText: okTxt(), okDisabled: !deckReady(draft),
      onOk: () => {
        if (!sno) PROF.deck = draft.slice(); else if (liveTs() === sno) tsOpen(PROF, sno).deck = sameDeck(draft, PROF.deck) ? null : draft.slice();
        if (spOpen(PROF)) PROF.spDeck = sp.slice(); saveProf(true);
        if (ui.g && (ui.g.tse?.no | 0) === sno) { ui.g.deck = draft.slice(); ui.g.spDeck = spDeckOf(PROF, canSp); } if (opts.onConfirm) opts.onConfirm(); },
      altText: opts.cancelText || '취소', onAlt: opts.onCancel || null });
  const refresh = () => {
    $('mTitle').textContent = `🃏 덱 편성 (${draft.length}/${DECK_MAX})`;
    if (sno) { $('dTs').innerHTML = tsBox(); bindTs(); }
    $('dState').innerHTML = stateHtml(); $('dSp').innerHTML = spHtml(); bindSp();
    for (const b of document.querySelectorAll('#dGrid [data-sym]')) b.classList.toggle('on', draft.includes(b.dataset.sym));
    $('mOk').textContent = okTxt(); $('mOk').disabled = !deckReady(draft); favBtn();
    $('dSlots').innerHTML = slotsHtml(); bindSlots();
  };
  const favBtn = () => { const L = favEditList(draft, sno, []).flatMap(g => g[1]), n = L.filter(r => PROF.cxFav.includes(r.key)).length; $('dFav').innerHTML = `⭐ 자동 조합 고르기 <small>${n ? `${n}종 선택` : '선택 없음 = 모든 조합'} · 가능 ${L.length}종</small>`; };
  $('dFav').onclick = () => { closeModal(); showFavEdit({ deck: draft, season: sno, back: () => showDeck({ ...opts, draft, sp }) }); }; favBtn();
  const bindSlots = () => document.querySelectorAll('#dSlots [data-slot]').forEach(b => { b.onclick = () => {
    slot = +b.dataset.slot; lsSet('esd.deckSlot', String(slot)); sfx('click');
    const v = PROF.deckSlots[slot]; if (v) draft = v.d.filter(x => DECK_POOL.includes(x));
    $('dSInfo').innerHTML = slotInfo(); bindSave(); refresh();
    if (v) $('mTitle').textContent = `⭐${slot + 1} '${v.n}' 덱을 불러왔습니다`;
  }; });
  const bindSave = () => { $('dSave').onclick = () => {
    const r = saveDeckSlot(PROF, slot, draft, $('dName').value); $('mTitle').textContent = r.msg;
    if (r.ok) { saveProf(true); sfx('buy'); $('dSlots').innerHTML = slotsHtml(); bindSlots(); }
  }; };
  bindSlots(); bindSave(); bindSp(); if (sno) bindTs();
  for (const b of document.querySelectorAll('#dGrid [data-sym]')) b.onclick = () => {
    const tmp = { deck: draft.slice() }, r = toggleDeck(tmp, b.dataset.sym);
    if (!r.ok) { $('mTitle').textContent = r.msg; return; }
    draft = tmp.deck; refresh();
  };
}
// 게임 입장: 챕터·무한의 탑 모두 덱 확인(8~10종) 후 시작
// 프롤로그: 챕터 1을 처음 시작할 때 한 번 자동 재생 (이미 1챕터를 해 본 플레이어는 홈의 📖 스토리로만)
function startGame(ch, back = showHome, fresh = false, start = { floor: 1 }) {   // start: { floor, dia, climb: 빠른 등반 } · 운영자는 climb 없이 그 층에서 바로 시작
  if (ch >= TOWER_ID && towerLocked()) { showTowerLock(); return; }
  const sv = savedInfo();
  if (sv && !fresh) {
    showModal('저장된 게임이 있습니다', `<p><b>${saveLabel(sv)}</b> 일시정지 상태가 저장되어 있습니다.</p><p style="color:var(--sub)">새로 시작하면 저장된 상태는 사라집니다.</p>`,
      { okText: `▶ 이어하기 (💰${PAUSE_COST.toLocaleString()})`, onOk: resumeSaved, altText: '새로 시작', onAlt: () => { clearSave(); startGame(ch, back, true, start); } });
    return;
  }
  if (ch === 1 && !lsGet('esd.storySeen')) {
    lsSet('esd.storySeen', '1');
    if (!lsGet(lsBest(1))) { showStory(() => startGame(1, back)); return; }
  }
  const tower = ch >= TOWER_ID;
  const skip = tower && start.floor > 1;
  const enter = () => {
    if (tower && towerLocked()) { showTowerLock(); return; }   // 덱 화면을 연 채로 3시가 된 경우
    if (start.climb) { climbGo(start); return; }        // v2.197.0 ⏩ 빠른 등반 (💎은 도착할 때 차감)
    newGame(ch, start.floor);
    if (ui.g.tse) ui.msg = `🌀 시즌 ${ui.g.tse.no} 메가 원소: ${ui.g.tse.five.map(tsElName).join(' · ')}`;
    if (skip) ui.msg = `♾ ${start.floor}층부터 시작합니다.`;
  };
  showDeck({ season: tower ? liveTs() : 0, okText: tower ? (start.climb ? `⏩ ${start.floor}층까지 빠른 등반 (${climbCost(start.dia)})` : skip ? `♾ ${start.floor}층부터 입장` : '♾ 무한의 탑 입장') : `⚔ 챕터 ${ch} 입장`, onConfirm: enter, cancelText: '◀ 뒤로', onCancel: back, rew: start.climb ? climbRewNote(start.floor) : '',
    note: tower ? `♾ <b>무한의 탑${skip && !start.climb ? ` ${start.floor}층부터` : ''}</b> 입장 전 덱을 확인하세요.` : `⚔ <b>챕터 ${ch}. ${CHAPTERS[ch - 1].name}</b> 입장 전 덱을 확인하세요.` });
}
// ---------- v2.197.0 ⏩ 빠른 등반: 1층부터 목표 층까지 자동 전투를 화면 없이 계산하고 전장을 넘겨받는다 (규칙: climb.js) ----------
// 덱 화면에 미리 보여 주는 도착 보상
function climbRewNote(floor) {
  const due = climbFreeBoxes(climbBest(), floor), n = Math.min(due, Math.max(0, climbBoxLeft(PROF, envDay())));
  return `🎁 도착 보상: 💰 지나온 층 골드${n ? ` · 📦 작은 박스 <b>${n}개</b>` : due ? ' · 📦 오늘 박스는 모두 받음' : ''}`;
}
const climbCost = dia => (dia ? `💎${dia}` : '무료');
const climbBest = () => { const n = liveTs(); return n ? tsGet(PROF, n).best | 0 : PROF.towerBest | 0; };   // 시즌 중에는 시즌 기록 기준
function climbNoDia(floor, dia) { showModal('💎이 부족합니다', `<p>${floor}층까지 빠른 등반에는 💎${dia}이 필요합니다. (보유 💎${fmt(PROF.crystals)})</p>`, { okText: '◀ 무한의 탑', onOk: () => showTower() }); }
function climbGo({ floor, dia = 0 }) {
  if (PROF.crystals < dia) { climbNoDia(floor, dia); return; }
  newGame(TOWER_ID, 1);
  const g = ui.g, all = !ui.autoCfg.mega && !ui.autoCfg.combo;
  applyAutoCfg(g); if (all) { g.autoNoMega = g.autoNoCombo = g.autoMergeOnly = false; }   // 자동 설정이 겹치기만이면 올라가는 동안은 메가 · 조합도 만듦
  const c = ui.climb = { ...climbNew(g, floor), dia, best: climbBest() };
  showModal('⏩ 빠른 등반', `<div class="climb"><b class="clf"><span id="clF">1</span>층 <i>→ ${floor}층</i></b><u><i id="clB"></i></u><p>자동 전투로 슬라임 · 메가 · 촉매를 쌓으며 올라가고 있습니다.</p><small>${dia ? `💎${dia}은 도착하면 차감됩니다. ` : ''}취소하면 아무것도 쓰지 않습니다.</small></div>`,
    { noOk: true, altText: '취소', onAlt: climbStop });
  const run = () => {
    if (ui.climb !== c) return;
    const end = performance.now() + (document.hidden ? 300 : 28); let r = '';
    try { while (!r && performance.now() < end) r = climbTick(c); } catch (e) { console.error(e); r = 'err'; }
    if (r === 'done') { climbEnd(c, c.g, floor, dia); return; }
    if (r) { climbFail(c, r); return; }
    if ($('clF')) { $('clF').textContent = c.floor; $('clB').style.width = `${Math.min(100, Math.round((c.floor - 1) / (floor - 1) * 100))}%`; }
    setTimeout(run, 0);
  };
  setTimeout(run, 30);
}
function climbIdle() { ui.climb = null; newGame(Math.min(unlocked(), 1)); ui.inGame = false; document.body.classList.remove('ingame'); ui.paused = true; }   // 계산하던 판을 버림 (홈 뒤의 빈 판으로 되돌림)
function climbStop() { if (!ui.climb) return; climbIdle(); showTower(); }
function climbBoxOpen(best, floor) {   // v2.198.0 📦 작은 박스: 도착하면 바로 열고 결과를 돌려줌 { n 연 개수, agg 합계, list 문장 } (받을 것이 없으면 '')
  const due = climbFreeBoxes(best, floor); if (!due) return '';
  const n = climbBoxTake(PROF, envDay(), due); if (!n) return { n: 0, agg: null, list: [] };
  const base = goldBase(PROF.att, boxGoldCfg()), agg = { gold: 0, frag: 0, grow: 0, rpiece: 0 };
  for (let i = 0; i < n; i++) { const b = rollBox(secureRnd, base, SMALL_BOX_TABLE); for (const k of Object.keys(agg)) agg[k] += b[k]; }
  return { n, agg, list: applyBoxReward(agg) };
}
function climbEnd(c, g, floor, dia) {   // 도착: 이때 💎 차감 · 지나온 층의 골드 지급
  if (towerLocked()) { climbIdle(); showTowerLock(); return; }
  if (PROF.crystals < dia) { climbIdle(); climbNoDia(floor, dia); return; }
  climbLand(g); ui.g = g; ui.climb = null; resetUi();
  PROF.crystals -= dia; PROF.gold += g.gold; PROF.totalGold += g.gold;
  ui.commitGold = g.gold; ui.commitCrys = 0; ui.commitRep = 0;   // 분당 골드(오프라인 보상) 계산에는 넣지 않음
  for (const k of c.jokes) discoverJoke(k, true);
  const box = floor === c.to ? climbBoxOpen(c.best, floor) : '';   // 막혀서 아래층부터 시작하면 도착이 아니므로 없음
  applyPlayDefaults(); g.autoMode = !!ui.auto; saveProf(true);
  if (box?.n) { pushCloud(true); pushStats(true); }   // 결과를 바로 저장 (새로고침으로 다시 뽑을 수 없게)
  sfx('win'); ui.msg = ''; render(); showClimbDone(g, floor, dia, box);
}
// v2.199.0 도착 창: 전투(이변 카드 고르기) 전에 받은 보상 · 쌓인 전장 · 이제부터 나올 보상을 보여 준다. 열려 있는 동안 시간은 멈춘다
function showClimbDone(g, floor, dia, box) {
  const tile = (icon, val, sub, cls = '') => `<div class="rw-tile ${cls}"><div class="rw-ic">${icon}</div><b>${val}</b><small>${sub}</small></div>`;
  const a = box?.agg, cards = g.offer ? evOwed(g) - (g.cards || []).length : 0, combos = allSlimes(g).filter(c => c.kind !== 'element' && c.kind !== 'mixture').length;
  const got = [tile('💰', `+${fmt(g.gold)}`, '지나온 층 골드', 'gold'), dia ? tile('💎', `−${dia}`, '등반 비용') : ''].join('');
  const bx = a ? [a.gold ? tile('💰', `+${fmt(a.gold)}`, '골드', 'gold') : '', a.frag ? tile('🧩', `+${a.frag}`, '탑 조각', 'gold') : '', a.grow ? tile('⭐', `+${a.grow}`, '육성 조각', 'gold') : '', a.rpiece ? tile('📜', `+${a.rpiece}`, '레시피 조각', 'gold') : ''].join('') : '';
  const top = {}; for (const m of g.megas) { const n = m.label || m.key; top[n] = Math.max(top[n] || 0, m.star || 1); }
  const megas = Object.entries(top).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([n, s]) => `${escHtml(n)}${s > 1 ? `★${s}` : ''}`).join(' · ');   // 종류마다 가장 높은 ★
  const more = (box?.list || []).filter(l => !/^(💰|⭐|📜 레시피 조각 \+\d+$)/.test(l));   // 조각 보관 수 · 환생 기회 · 받은 레시피 이름
  const left = towerGemLeft(PROF, envDay()); let gem = 0; for (let r = floor; r < floor + 60 && !gem; r++) if (towerGemAt(r, PROF.towerBest | 0, left).gem) gem = r;
  showModal(`⏩ ${floor}층 도착`, `<p class="cdh">🎁 받은 보상</p><div class="rw-card">${got}</div>
    ${box ? `<p class="cdh">📦 작은 박스 ${box.n ? `${box.n}개 <small>오늘 ${CLIMB_BOX.perDay - climbBoxLeft(PROF, envDay())}/${CLIMB_BOX.perDay}</small>` : `<small>오늘 ${CLIMB_BOX.perDay}개를 모두 받았습니다</small>`}</p>${bx ? `<div class="rw-card">${bx}</div>` : ''}${more.length ? `<p class="cdl">${more.join('<br>')}</p>` : ''}` : ''}
    <p class="cdh">⚔ 쌓인 전장</p><p class="cdl">🌀 메가 <b>${megas || '없음'}</b><br>⚗ 조합 <b>${combos}</b> · 🧪 촉매 <b>${g.catalysts}</b></p>
    <p class="cdh">이제부터 나오는 보상</p><p class="cdl">🧩 조각 <b>${Math.ceil(floor / 10) * 10}층</b>${gem ? ` · 💎 <b>${gem}층</b>` : ''} · 📦 층마다 ${Math.round(TOWER_BOX.p * 100)}%</p>`,
    { okText: cards > 0 ? `🃏 이변 카드 ${cards}장 고르기` : `▶ ${floor}층부터 시작`, onOk: () => { ui.acc = 0; } });
}
function climbFail(c, why) {
  const s = climbBack(c), at = c.floor, dia = s ? Math.min(c.dia, climbDia(c.best, s[0])) : 0; climbIdle();
  showModal('⏩ 빠른 등반 중단', `<p><b>${at}층</b>에서 ${why === 'over' ? '거점이 무너졌습니다' : '전투가 끝나지 않았습니다'}.</p><p>💎은 쓰지 않았고 기록도 그대로입니다.${s ? ` 올라오며 쌓은 전장으로 <b>${s[0]}층</b>부터 시작할 수 있습니다.` : ' 덱이나 강화를 바꿔 다시 도전해 보세요.'}</p>`,
    { okText: s ? `${s[0]}층부터 시작 (${climbCost(dia)})` : '1층부터 도전', onOk: () => { if (!s) { startGame(TOWER_ID, showTower); return; } let g = null; try { g = climbRestore(s); } catch { /* 아래에서 처리 */ } if (!g) { showTower(); return; } climbEnd(c, g, s[0], dia); }, altText: '◀ 무한의 탑', onAlt: () => showTower() });
}
// ---------- v2.191.0 🤖 풀오토: 챕터 · 탑을 이어서 하고, 전투 상점과 강화를 정한 한도 안에서 대신 한다 (규칙: fullauto.js) ----------
const FA_KEY = 'esd.fullauto';
const faOpen = () => faOpenFor(CONF?.fullauto, isAdminNow());
const faLoad = () => { let c = null; try { c = JSON.parse(lsGet(FA_KEY) || 'null'); } catch { /* 손상된 설정은 기본값 */ } return faClean(c, isAdminNow()); };
const faSave = c => lsSet(FA_KEY, JSON.stringify(c));
const faQuestLeft = () => { const q = questState(PROF, envDay()); return q.done ? 0 : Math.max(0, QUEST.chap - q.chap); };
const faChapters = () => CHAPTERS.filter(c => c.id <= unlocked() && (isAdminNow() || sweepCleared(c.id)));   // 플레이어는 클리어한 챕터만
const faEntry = () => (faOpen() ? `<button type="button" class="btn faentry" id="faGo"><b>🤖 풀오토</b><small>정한 판 수만큼 이어서 자동으로 진행${isAdminNow() && faMode(CONF?.fullauto) === 'admin' ? ' · 운영자 전용' : ''}</small></button>` : '');
const faBind = (where, back) => { if ($('faGo')) $('faGo').onclick = () => { closeModal(); showFullAuto(where, back); }; };
let faLock = null;   // 화면 꺼짐 방지 (지원하지 않는 기기는 그대로)
async function faWake(on) {
  try {
    if (!on) { const l = faLock; faLock = null; if (l) await l.release(); return; }
    if (faLock && !faLock.released) return;
    if (navigator.wakeLock && !document.hidden) { const l = await navigator.wakeLock.request('screen'); if (ui.fa) faLock = l; else await l.release(); }
  } catch { faLock = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && ui.fa) faWake(true); });
function faClear() {   // 풀오토 끝: 자동 버튼은 풀오토 전 상태로
  const s = ui.fa; ui.fa = null; clearInterval(faTimer); faTimer = null; faWake(false);
  if (s) ui.auto = s.prevAuto;
  return s;
}
let faTimer = null;
const faSw = (path, on) => `<button type="button" class="fasw${on ? ' on' : ''}" data-fsw="${path}" role="switch" aria-checked="${on}" aria-label="켜기 · 끄기"></button>`;
const faStep = (path, txt) => `<span class="fastep"><button type="button" data-fst="${path}:-1" aria-label="줄이기">−</button><b>${txt}</b><button type="button" data-fst="${path}:1" aria-label="늘리기">＋</button></span>`;
const faShort = n => (n ? fmt(n) : '0');
const FA_REW_WHY = { dia: '남겨 둘 💎에 닿아 멈춤', pick: '강화할 대상을 고르지 않음', max: '최대 단계라서 멈춤', lock: `메가 강화 Lv${TRAIT_FROM}부터 가능`, pc: '육성 조각 부족', to: '정한 등급까지 올림' };
const FA_END_WHY = { done: '정한 판을 모두 마쳤습니다', stop: '직접 멈췄습니다', lose: `${FA_LOSE}번 연속으로 져서 멈췄습니다`, cap: `퀘스트를 채우지 못해 ${FA_QUEST_CAP}판에서 멈췄습니다`, lock: '무한의 탑 입장 제한 시간이라 멈췄습니다', deck: `덱이 ${DECK_MIN}~${DECK_MAX}종이 아니라서 멈췄습니다`, off: '풀오토가 꺼져 멈췄습니다' };
function faBindCtl(c, redraw) {   // 스위치 · 숫자 버튼 공용
  const at = path => { const k = path.split('.'), last = k.pop(); return [k.reduce((o, x) => o[x], c), last, k.at(-1)]; };
  for (const b of document.querySelectorAll('[data-fsw]')) b.onclick = () => { const [o, k] = at(b.dataset.fsw); o[k] = !o[k]; faSave(c); redraw(); };
  for (const b of document.querySelectorAll('[data-fst]')) b.onclick = () => {
    const [path, d] = b.dataset.fst.split(':'), [o, k, item] = at(path), list = path === 'keepG' ? FA_KEEP_G : path === 'keepD' ? FA_KEEP_D : null;
    o[k] = list ? list[Math.max(0, Math.min(list.length - 1, list.indexOf(o[k]) + +d))] : Math.max(1, Math.min(FA_LIMIT[item], o[k] + +d));
    faSave(c); redraw();
  };
}
const faUpTxt = u => { const L = [u.mega.on && '메가', u.fx.on && '특성', u.res.on && '연구', u.grade.on && '육성'].filter(Boolean); return !u.on ? '꺼짐 · 켜면 판과 판 사이에 자동으로 강화' : L.length ? L.join(' · ') : '켤 항목을 골라 주세요'; };
const faShopTxt = s => { const L = [s.cat.on && `촉매 ${s.cat.n}회`, s.repair.on && `거점 수리 ${s.repair.n}회`, s.slime.on && `Lv5 슬라임 ${s.slime.n}회`].filter(Boolean); return !s.on ? '꺼짐' : L.join(' · ') || '켤 상품을 골라 주세요'; };
function showFullAuto(where = '', back = showHome) {
  if (!faOpen()) { back(); return; }
  const c = faLoad(), adm = isAdminNow(), chs = faChapters(); if (where) c.where = where;
  if (c.where === 'tower' && !towerUnlocked()) c.where = 'ch';
  if (!chs.some(x => x.id === c.ch)) c.ch = chs.length ? chs.at(-1).id : 0;
  const tower = c.where === 'tower', qLeft = faQuestLeft(); if (c.runs.ch === 'quest' && !qLeft) c.runs.ch = 1;
  faSave(c);
  const redraw = () => showFullAuto('', back), sno = tower ? liveTs() : 0, deck = sno ? seasonDeck(sno) : PROF.deck, favs = (PROF.cxFav || []).length;
  const block = tower ? (towerLocked() ? '지금은 무한의 탑에 들어갈 수 없습니다.' : '') : chs.length ? '' : '챕터를 한 번 클리어하면 풀오토를 쓸 수 있습니다.';
  const ch = CHAPTERS[c.ch - 1], i = chs.findIndex(x => x.id === c.ch);
  showModal('🤖 풀오토', `<div class="fabox"><b>어디서 할까요</b><div class="fach"><button type="button" class="${tower ? '' : 'on'}" data-fw="ch">🗺 챕터</button><button type="button" class="${tower ? 'on' : ''}" data-fw="tower" ${towerUnlocked() ? '' : 'disabled'}>♾ 무한의 탑</button></div>
      ${tower ? `<p class="fasub">${sno ? `시즌 ${sno} · ` : ''}1층부터 시작하고, 거점이 무너지면 한 판이 끝납니다.</p>` : ch ? `<div class="farow"><span class="tx"><b>챕터 ${ch.id} · ${escHtml(ch.name)}</b><small>${adm ? '열린 챕터 중에서 고릅니다' : '클리어한 챕터 중에서 고릅니다'}</small></span><span class="fastep"><button type="button" data-fc="${chs[i - 1]?.id || ''}" ${i > 0 ? '' : 'disabled'} aria-label="이전 챕터">◀</button><button type="button" data-fc="${chs[i + 1]?.id || ''}" ${i < chs.length - 1 ? '' : 'disabled'} aria-label="다음 챕터">▶</button></span></div>` : ''}</div>
    <div class="fabox"><b>몇 판 할까요</b><div class="fach">${FA_RUNS[c.where][adm ? 'admin' : 'user'].map(n => `<button type="button" class="${c.runs[c.where] === n ? 'on' : ''}" data-fr="${n}" ${n === 'quest' && !qLeft ? 'disabled' : ''}>${n === 'quest' ? `퀘스트<small>${qLeft ? `${qLeft}판 남음` : '오늘 완료'}</small>` : `${n}판`}</button>`).join('')}</div>${tower ? '' : `<p class="fasub">${FA_LOSE}번 연속으로 지면 멈춥니다</p>`}</div>
    <div class="fabox list"><div class="farow"><span class="ic">🃏</span><span class="tx"><b>덱 ${deck.length}종</b><small>자동 ${autoName()} · ⭐즐겨찾기 ${favs ? `${favs}종만 조합` : '없음 = 모든 조합'}</small></span><button type="button" class="btn sm" id="faDeck">변경</button></div>
      ${tower ? `<div class="farow"><span class="ic">⚡</span><span class="tx"><b>도핑</b><small>${c.dope ? `거점 앞에 고블린이 ${FA_DOPE.foes}마리 이상 몰렸을 때` : '꺼짐 · 촉매를 모두 조합에 사용'}</small></span>${faSw('dope', c.dope)}</div>` : ''}
      <div class="farow"><span class="ic">🛒</span><span class="tx"><b>전투 상점</b><small>${faShopTxt(c.shop)}</small></span>${faSw('shop.on', c.shop.on)}<button type="button" class="btn sm" id="faShop">설정</button></div>
      <div class="farow"><span class="ic">⬆</span><span class="tx"><b>강화</b><small>${faUpTxt(c.up)}</small></span>${faSw('up.on', c.up.on)}<button type="button" class="btn sm" id="faUp">설정</button></div></div>
    <div class="fabox list"><b class="fahd">남겨 둘 재화 <small>이 아래로는 쓰지 않습니다</small></b><div class="farow"><span class="tx"><b>💰 골드</b></span>${faStep('keepG', faShort(c.keepG))}</div><div class="farow"><span class="tx"><b>💎 다이아</b></span>${faStep('keepD', faShort(c.keepD))}</div></div>
    ${block ? `<p class="fawarn">${block}</p>` : '<p class="fasub">앱을 내리거나 화면이 꺼지면 잠시 멈추고, 돌아오면 이어집니다. 보스 레이드에는 쓸 수 없습니다.</p>'}`,
    { okText: '▶ 시작', okDisabled: !!block, onOk: () => faStart(back), altText: '◀ 뒤로', onAlt: back });
  for (const b of document.querySelectorAll('[data-fw]')) b.onclick = () => { c.where = b.dataset.fw; faSave(c); redraw(); };
  for (const b of document.querySelectorAll('[data-fr]')) b.onclick = () => { c.runs[c.where] = b.dataset.fr === 'quest' ? 'quest' : +b.dataset.fr; faSave(c); redraw(); };
  for (const b of document.querySelectorAll('[data-fc]')) b.onclick = () => { if (+b.dataset.fc) { c.ch = +b.dataset.fc; faSave(c); redraw(); } };
  faBindCtl(c, redraw);
  $('faDeck').onclick = () => { closeModal(); showDeck({ season: sno, okText: '저장', onConfirm: redraw, cancelText: '취소', onCancel: redraw }); };
  $('faShop').onclick = () => { closeModal(); faShopPage(redraw); };
  $('faUp').onclick = () => { closeModal(); faUpPage(redraw); };
}
function faShopPage(back) {
  const c = faLoad(), s = c.shop, sum = (k, n) => { let t = 0; for (let i = 0; i < n; i++) t += Math.round((k === 'slime' ? SHOP.slime.baseChapter : SHOP[k].base) * Math.pow(1.5, i)); return t; }, tower = c.where === 'tower';
  const item = (k, desc) => `<div class="fabox list"><div class="farow"><span class="ic">${SHOP[k].icon}</span><span class="tx"><b>${k === 'slime' ? 'Lv5 슬라임' : SHOP[k].name}</b><small>${desc}</small></span>${faSw(`shop.${k}.on`, s[k].on)}</div>
    <div class="farow${s[k].on ? '' : ' dim'}"><span class="tx"><small>한 판에 최대 · ${k === 'slime' && tower ? '탑은 층이 오를수록 비쌉니다' : `모두 사면 💰${fmt(sum(k, s[k].n))}`}</small></span>${faStep(`shop.${k}.n`, `${s[k].n}회`)}</div></div>`;
  showModal('🛒 풀오토 · 전투 상점', `<p class="fasub">같은 판에서 살 때마다 가격이 1.5배가 됩니다. 정한 횟수까지만 삽니다.</p>
    ${item('cat', '조합할 재료는 있는데 촉매가 없을 때')}${item('repair', `거점 체력이 ${Math.round(FA_REPAIR_AT * 100)}% 아래로 내려갔을 때`)}${item('slime', '빈칸이 있을 때')}
    ${s.on ? `<p class="fawarn">남겨 둘 골드 <b>${faShort(c.keepG)}</b> 아래로는 사지 않습니다</p>` : '<p class="fawarn">전투 상점이 꺼져 있습니다. 앞 화면에서 켜야 삽니다.</p>'}`, { okText: '저장', onOk: back });
  faBindCtl(c, () => faShopPage(back));
}
function faUpPage(back) {
  const c = faLoad(), u = c.up, redraw = () => faUpPage(back), st = PROF.slimeTarget || '', gt = gradeOwned(PROF, PROF.gradeTarget) ? PROF.gradeTarget : '';
  if (!u.res.attr) { u.res.attr = Object.keys(ATTRS)[0]; faSave(c); }
  const a = u.res.attr, pic = k => (k ? `<img src="assets/slime_${escHtml(k)}.png" alt="" data-hide-on-error>` : '<span class="ic">❔</span>'), pick = m => `<button type="button" class="btn sm" data-fp="${m}">고르기</button>`;
  const top = (k, img, name, desc) => `<div class="farow">${img}<span class="tx"><b>${name}</b><small>${desc}</small></span>${faSw(`up.${k}.on`, u[k].on)}</div>`, num = (k, extra = '') => `<div class="farow${u[k].on ? '' : ' dim'}"><span class="tx"><small>한 판마다 최대</small></span>${extra}${faStep(`up.${k}.n`, `${u[k].n}회`)}</div>`;
  const gi = gt ? gradeInfo(gradeStep(PROF, gt)) : null, rl = PROF.research[a] | 0;
  showModal('⬆ 풀오토 · 강화', `<p class="fasub">한 판이 끝날 때마다 고른 대상만 강화합니다. 대상이 없거나 최대 단계면 다른 슬라임으로 넘어가지 않고 쉽니다.</p>
    <div class="fabox list">${top('mega', '<span class="ic">🌀</span>', `메가 강화 Lv${megaUpLv(PROF)}`, `1회 💎${MEGA_UP.cost} · 지금 성공 ${+(megaUpRate(PROF) * 100).toFixed(1)}%${megaUpLv(PROF) + 1 >= TRAIT_FROM ? ` · 성공하면 ${st ? `${escHtml(fxName(st))} 특성 +1` : '특성 +1 (대상 고르기 필요)'}` : ''}`)}${num('mega')}</div>
    <div class="fabox list">${top('fx', pic(st), `특성 · ${st ? escHtml(fxName(st)) : '고르지 않음'}`, st ? (fxLv(PROF, st) >= fxMaxOf(st) ? `Lv${fxLv(PROF, st)} · 최대 단계` : `Lv${fxLv(PROF, st)} · 다음 💎${FX_UP.base + FX_UP.step * fxLv(PROF, st)} · 성공 100%`) : '올릴 슬라임을 골라 주세요')}${num('fx', pick('fx'))}</div>
    <div class="fabox list">${top('res', '<span class="ic">🔬</span>', `속성 연구 · ${ATTRS[a].icon}${ATTRS[a].label}`, `Lv${rl} · 다음 💎${researchCost(rl)} · 성공 ${+(researchRate(PROF, a) * 100).toFixed(1)}%`)}<div class="fach attr${u.res.on ? '' : ' dim'}">${Object.keys(ATTRS).map(k => `<button type="button" class="${k === a ? 'on' : ''}" data-fa="${k}">${ATTRS[k].icon}<small>${ATTRS[k].label}</small></button>`).join('')}</div>${num('res')}</div>
    <div class="fabox list">${top('grade', pic(gt), `육성 · ${gt ? escHtml(fxName(gt)) : '고르지 않음'}`, gi ? `지금 ${gradeTxt(gi.n)} · ${gi.cost ? `성공 ${Math.round(gi.rate * 100)}% · 1회 조각 ${gi.cost}개 (보유 ${growPieces(PROF)})` : '최대 등급'}` : '레시피를 가진 비밀 슬라임만 고를 수 있습니다')}<div class="farow${u.grade.on ? '' : ' dim'}"><span class="tx"><small>고른 등급의 ★5까지 · 실패해도 조각을 씁니다</small></span>${pick('gr')}</div><div class="fach${u.grade.on ? '' : ' dim'}">${GRADES.map((g, i) => `<button type="button" class="${i === u.grade.to ? 'on' : ''}" data-fg="${i}">${g.name}</button>`).join('')}</div></div>
    ${u.on ? `<p class="fawarn">남겨 둘 다이아 <b>${faShort(c.keepD)}</b> 아래로는 쓰지 않습니다. 오른 강화 단계는 되돌릴 수 없습니다.</p>` : '<p class="fawarn">강화가 꺼져 있습니다. 앞 화면에서 켜야 강화합니다.</p>'}`, { okText: '저장', onOk: back });
  faBindCtl(c, redraw);
  for (const b of document.querySelectorAll('[data-fa]')) b.onclick = () => { u.res.attr = b.dataset.fa; faSave(c); redraw(); };
  for (const b of document.querySelectorAll('[data-fg]')) b.onclick = () => { u.grade.to = +b.dataset.fg; faSave(c); redraw(); };
  for (const b of document.querySelectorAll('[data-fp]')) b.onclick = () => openSheet(b.dataset.fp, () => { saveProf(true); redraw(); });
}
function faStart(back = showHome, fresh = false) {
  const cfg = faLoad(); if (!faOpen()) { back(); return; }
  if (cfg.where === 'ch' && (!faChapters().some(x => x.id === cfg.ch) || (cfg.runs.ch === 'quest' && !faQuestLeft()))) { showFullAuto('', back); return; }
  if (cfg.where === 'tower' && towerLocked()) { showTowerLock(back); return; }
  const deck = cfg.where === 'tower' && liveTs() ? seasonDeck(liveTs()) : PROF.deck, sv = savedInfo();
  if (!deckReady(deck)) { showDeck({ season: cfg.where === 'tower' ? liveTs() : 0, okText: '▶ 풀오토 시작', onConfirm: () => faStart(back, fresh), cancelText: '◀ 뒤로', onCancel: () => showFullAuto('', back) }); return; }
  if (sv && !fresh) {
    showModal('저장된 게임이 있습니다', `<p><b>${saveLabel(sv)}</b> 일시정지 상태가 저장되어 있습니다.</p><p style="color:var(--sub)">풀오토를 시작하면 저장된 상태는 사라집니다.</p>`, { okText: '▶ 풀오토 시작', onOk: () => faStart(back, true), altText: '취소', onAlt: () => showFullAuto('', back) });
    return;
  }
  clearSave(); const s = faNew(cfg, questState(PROF, envDay()).boxes); s.prevAuto = ui.auto; faRun(s); faWake(true);
}
function faRun(s) {   // 한 판 시작
  s.bought = { cat: 0, repair: 0, slime: 0 }; ui.fa = null;
  newGame(faTower(s) ? TOWER_ID : s.cfg.ch); s.g = ui.g; ui.fa = s; ui.auto = 1; applyAutoCfg();
  closeModal(); render();
}
const faOn = g => !!(ui.fa && g && ui.fa.g === g);
const faLabel = () => `풀오토\n${ui.fa.done + 1}/${faTotal(ui.fa, faTower(ui.fa) ? 0 : faQuestLeft())}판`;
// v2.192.0 ⚡ 도핑: 탑에서만. 켜면 촉매 15개를 남기고, 끄면 모두 조합에 쓴다
const faKeep = g => (g.tower && ui.fa.cfg.dope ? CFG.DOPE_COST : 0);
function faDope(g) {
  const s = ui.fa; if (!g.tower || !s.cfg.dope || !dopeCheck(g).ok) return;
  if (!faDopeNow({ foes: g.goblins.filter(o => !o.dead && o.idx >= PATH.length - FA_DOPE.cells).length, baseHp: g.baseHp, baseMax: g.mods.baseHp })) return;
  const r = useDope(g); if (!r.ok) return;
  s.dopeN++; sfx('ult'); ui.msg = r.msg; ui.msgAt = performance.now();
}
function faTick(g) {   // 자동 행동 뒤에 도핑 · 상점 이용 (상점은 한 틱에 1개)
  const s = ui.fa; if (!faOn(g) || g.phase === 'over' || g.phase === 'won') return;
  faDope(g);
  const k = faShopPick(s.cfg, { bought: s.bought, gold: PROF.gold, baseHp: g.baseHp, baseMax: g.mods.baseHp, price: x => shopPrice(g, x), can: x => shopCheck(g, x).ok, wantCat: () => autoWantsCat(g) });
  if (!k) return;
  const price = shopPrice(g, k); if (!shopApply(g, k).ok) return;
  PROF.gold -= price; s.spentG += price; s.bought[k]++; s.buy[k]++; saveProf(true);
}
// 판이 끝났을 때: 기록 → 강화 → 다음 판 또는 결과
function faRunEnd(r) {
  const s = ui.fa, tower = faTower(s); faRecord(s, r);
  if (s.cfg.up.on) { faMerge(s.log, faUpgrade(PROF, s.cfg, secureRnd)); saveProf(true); }
  const n = faNext(s, faQuestLeft());
  if (n.go) n.why = !faOpen() ? 'off' : tower && towerLocked() ? 'lock' : !deckReady(tower && liveTs() ? seasonDeck(liveTs()) : PROF.deck) ? 'deck' : '';
  if (n.why) { faFinish(n.why); return; }
  let sec = 3; const total = faTotal(s, faQuestLeft());
  const go = () => { clearInterval(faTimer); faTimer = null; if (ui.fa === s) faRun(s); };
  showModal('🤖 풀오토 진행 중', `<p class="faend ${r.won ? 'win' : ''}">${tower ? `♾ <b>${r.floor}층</b>에서 끝` : `챕터 ${s.cfg.ch} <b>${r.won ? '클리어' : '실패'}</b>`}</p><p class="faend sm">💰 +${fmt(r.gold)}${r.dia ? ` · 💎 +${r.dia}` : ''}${r.rcp ? ' · 📜 레시피 조각 +1' : ''}${r.grow ? ` · ⭐ 육성 조각 +${r.grow}` : ''}</p>
    <p class="faend sm"><b id="faSec"></b></p>`, { okText: '▶ 바로 시작', onOk: go, altText: '■ 그만하기', onAlt: () => faFinish('stop') });
  const paint = () => { if ($('faSec')) $('faSec').textContent = `${sec}초 뒤 다음 판 (${s.done + 1}/${total})`; };
  paint(); clearInterval(faTimer);
  faTimer = setInterval(() => { if (ui.fa !== s || !$('faSec')) { clearInterval(faTimer); faTimer = null; return; } if (document.hidden) return; if (--sec > 0) { paint(); return; } closeModal(); go(); }, 1000);
}
function faUpRows(log) {
  const nm = e => (e.k === 'mega' ? '🌀 메가 강화' : e.k === 'fx' ? `🎯 특성 · ${e.key ? escHtml(fxName(e.key)) : '대상 없음'}` : e.k === 'res' ? `🔬 연구 · ${ATTRS[e.key]?.label || '대상 없음'}` : `⭐ 육성 · ${e.key ? escHtml(fxName(e.key)) : '대상 없음'}`), lv = (e, v) => (e.k === 'grade' ? gradeTxt(v) : `Lv${v}`);
  return log.map(e => `<div class="farow"><span class="tx"><b>${nm(e)}</b><small>${e.n ? `${e.n}회 도전 · ${e.win}회 성공 · ${e.k === 'grade' ? `조각 ${e.spent}개` : `💎${fmt(e.spent)}`}` : '강화하지 않음'}${e.why ? ` · ${FA_REW_WHY[e.why]}` : ''}</small></span><b class="${e.to > e.from ? 'up' : ''}">${e.to > e.from ? `${lv(e, e.from)} → ${lv(e, e.to)}` : '-'}</b></div>`).join('');
}
function faFinish(why, live = false) {   // live: 진행 중인 판은 계속 직접 함
  const s = faClear(); if (!s) return; if (live) ui.auto = 1;
  saveProf(true); pushCloud(true); pushStats(true);
  const tower = faTower(s), box = Math.max(0, questState(PROF, envDay()).boxes - s.box0), bn = Object.values(s.buy).reduce((a, v) => a + v, 0), dia = s.log.filter(e => e.k !== 'grade').reduce((a, e) => a + e.spent, 0);
  const tile = (n, v, up = true) => `<div>${n}<b class="${up ? 'up' : ''}">${v}</b></div>`;
  showModal('🤖 풀오토 결과', `<p class="fasub">${live ? '풀오토를 껐습니다. 진행 중인 판은 계속할 수 있습니다' : FA_END_WHY[why]}.</p>
    <div class="fabox"><div class="fahead"><b>${tower ? '♾ 무한의 탑' : `🗺 챕터 ${s.cfg.ch}`}</b><span>${tower ? `${s.done}판 · 최고 ${s.best}층` : `${s.done}판 · ${s.win}승 ${s.lose}패`}</span></div><div class="fagrid">${tile('💰 골드', `+${fmt(s.gold)}`, s.gold)}${tile('💎 다이아', `+${fmt(s.dia)}`, s.dia)}${tile('📦 박스', `+${box}`, box)}${tower ? tile('🧩 탑 조각', `+${s.frag}`, s.frag) : tile('📜 레시피 조각', `+${s.rcp}`, s.rcp)}${tile('⭐ 육성 조각', `+${s.grow}`, s.grow)}${tower ? tile('🏆 최고 기록', `${PROF.towerBest}층`, false) : tile('🎯 퀘스트', faQuestLeft() ? `${QUEST.chap - faQuestLeft()}/${QUEST.chap}` : '완료', false)}</div>${s.full.length ? `<p class="fasub">📜 레시피 완성: <b>${s.full.map(escHtml).join(' · ')}</b></p>` : ''}${s.dopeN ? `<p class="fasub">⚡ 도핑 ${s.dopeN}회</p>` : ''}</div>
    ${s.cfg.shop.on ? `<div class="fabox"><div class="fahead"><b>🛒 상점에서 쓴 골드</b><span>${s.spentG ? `−${fmt(s.spentG)}` : '0'}</span></div>${bn ? `<p class="fasub">${Object.keys(s.buy).filter(k => s.buy[k]).map(k => `${SHOP[k].icon} ${{ cat: '촉매', repair: '거점 수리', slime: 'Lv5 슬라임' }[k]} ${s.buy[k]}회`).join(' · ')}</p>` : ''}</div>` : ''}
    ${s.log.length ? `<div class="fabox list"><div class="fahead"><b>⬆ 강화에 쓴 다이아</b><span>${dia ? `−${fmt(dia)}` : '0'}</span></div>${faUpRows(s.log)}</div>` : ''}`,
    live ? { okText: '이 판 계속하기' } : { okText: '🔁 한 번 더', onOk: () => faStart(showHome), altText: '🏠 홈', onAlt: showHome });
}
function showFaStop() {   // 풀오토 중 자동 버튼
  const s = ui.fa; if (!s) return;
  showModal('🤖 풀오토', `<p class="fasub">${ui.fa.done + 1}번째 판을 진행하고 있습니다.${s.stop ? ' <b>이 판이 끝나면 멈춥니다.</b>' : ''}</p><button type="button" class="btn fawide" id="faLast">${s.stop ? '↩ 계속 이어서 하기' : '이 판까지만 하고 멈추기'}</button><button type="button" class="btn fawide" id="faOff">풀오토 끄고 직접 하기</button>`, { okText: '▶ 계속' });
  $('faLast').onclick = () => { s.stop = !s.stop; closeModal(); ui.msg = s.stop ? '🤖 이 판이 끝나면 풀오토를 멈춥니다' : '🤖 풀오토를 계속합니다'; ui.msgAt = performance.now(); };
  $('faOff').onclick = () => { closeModal(); if (s.done) faFinish('stop', true); else { faClear(); ui.auto = 1; ui.msg = '🤖 풀오토를 껐습니다. 자동은 켜져 있습니다'; ui.msgAt = performance.now(); } };
}

$('bUpg').onclick = () => showUpgrades('up');
// ---------- 전투 중 상점: 3가지 옵션, 가격 따로, 같은 판에서 살 때마다 x1.5 ----------
function startRaidCountdown() {   // v2.49.0 레이드 상점을 닫으면 준비 시간을 5초로 줄여 곧바로 시작
  ui.raidPre = false;
  if (ui.g?.raid && ui.g.phase === 'prep') { ui.g.prepLeft = Math.min(ui.g.prepLeft, 5); ui.msg = '⏱ 5초 뒤 레이드가 시작됩니다'; }
  render();
}
// v2.75.0 ⏩ 꾹 누르면 연속 구매: 강화(data-buy) · 속성 연구(data-res) · 특성 강화(data-fx) · 상점(data-shop)
//   0.4초 누르고 있으면 반복 시작 → 점점 빨라짐(최소 0.06초 간격) · 손을 떼거나 살 수 없게 되면 멈춤
//   화면을 다시 그려도 같은 항목 버튼을 다시 찾아 누름 · 반복 뒤 손을 뗄 때 생기는 클릭 1번은 무시(중복 구매 방지)
const HOLD_SEL = '[data-buy],[data-res],[data-fx],[data-shop]';
let holdRun = null, holdEat = 0;   // holdEat: 반복이 끝난 시각 (0.4초 안의 실제 클릭 1번만 무시)
const holdStop = () => { if (holdRun) { clearTimeout(holdRun.t); if (holdRun.fired) holdEat = performance.now(); holdRun = null; } };
function holdStep() {
  if (!holdRun) return;
  const b = document.querySelector(`#modal [data-${holdRun.attr}="${holdRun.val}"]`);
  if (!b || b.disabled || b.classList.contains('cant')) { holdStop(); return; }
  holdRun.fired = true; holdRun.n++; b.click();
  holdRun.t = setTimeout(holdStep, Math.max(60, 180 - holdRun.n * 12));
}
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest(HOLD_SEL); if (!b || !$('modal').contains(b) || b.disabled || b.classList.contains('cant')) return;
  holdStop(); holdEat = 0;
  const attr = ['buy', 'res', 'fx', 'shop'].find(a => b.dataset[a] !== undefined);
  holdRun = { attr, val: b.dataset[attr], n: 0, fired: false, t: setTimeout(holdStep, 400) };
});
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, holdStop);
window.addEventListener('blur', holdStop);
document.addEventListener('click', e => { if (holdEat && e.isTrusted && performance.now() - holdEat < 400) { holdEat = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest(HOLD_SEL)) e.preventDefault(); });

function showShop(note = '') {
  const g = ui.g; commitEarnings(0);
  const state = { cat: `보유 촉매 ${g.catalysts}개`, repair: `거점 ${Math.max(0, Math.ceil(g.baseHp))} / ${g.mods.baseHp}`, slime: `필드 ${slimeCount(g)} / ${CFG.CAP}` };
  const rows = Object.entries(SHOP).map(([k, it]) => {
    const price = shopPrice(g, k), chk = shopCheck(g, k), can = chk.ok && (g.intro || PROF.gold >= price), bought = (g.shop && g.shop[k]) || 0;
    const why = !chk.ok ? chk.msg : !g.intro && PROF.gold < price ? '골드 부족' : '';
    return `<div class="uprow"><span class="ic">${it.icon}</span><span class="tx"><b>${it.name}</b><span>${it.desc} · ${state[k]}${bought ? ` · 이번 판 ${bought}회 구매` : ''}</span>${why ? `<span class="why">${why}</span>` : ''}</span>
      <button class="btn ${can ? '' : 'cant'}" data-shop="${k}" ${can ? '' : 'disabled'}>${g.intro ? '🆓 무료' : `💰 ${fmt(price)}`}</button></div>`;
  }).join('');
  if (ACC && !(adminCache && adminCache.uid === ACC.uid)) checkAdmin().then(ok => { if (ok && $('mTitle').textContent === '🛒 상점') showShop(note); }).catch(() => {});
  const passRow = '';   // v2.77.0 🫧 겹치기 이용권 폐지: 겹치기만 자동은 🤖 자동 설정에서 무료
  const pre = !!ui.raidPre;   // 레이드 시작 전 상점: 닫으면 5초 뒤 시작
  const live = !!(g.raid && !pre && g.phase !== 'prep');   // v2.62.0 레이드 진행 중 상점: 시간이 멈추지 않음 (일시정지 악용 방지)
  ui.liveShop = live;
  showModal('🛒 상점', `${live ? '<p class="shopnote live">⏱ 레이드 중에는 상점을 열어도 <b>시간이 멈추지 않습니다</b></p>' : ''}${note ? `<p class="shopnote">${note}</p>` : ''}<p style="color:var(--sub)">💰 ${fmt(PROF.gold)} 보유 · 같은 판에서 살 때마다 가격 ×1.5 (다음 판 초기화)${live ? '' : ' · 상점이 열려 있는 동안 시간이 멈춥니다.'}</p>${rows}${passRow}`, pre ? { okText: '▶ 닫고 5초 뒤 시작', onOk: startRaidCountdown } : { okText: '닫기' });
  for (const b of document.querySelectorAll('[data-shop]')) b.onclick = () => {
    const k = b.dataset.shop, price = shopPrice(ui.g, k);
    if (!ui.g.intro && PROF.gold < price) { showShop('골드가 부족합니다.'); return; }
    const r = shopApply(ui.g, k);
    if (r.ok) { if (!ui.g.intro) { PROF.gold -= price; saveProf(true); } sfx('buy'); }
    render(); showShop(r.ok ? `${r.msg} (💰${fmt(price)})` : r.msg);
  };
}
$('bShop').onclick = () => { if (ui.g.phase === 'over' || ui.g.phase === 'won') return; showShop(); };
$('rbShop').onclick = () => { if (ui.g.phase === 'over' || ui.g.phase === 'won' || ui.raidPre) return; showShop(); };   // v2.62.0 레이드 중 상점
$('bDeck').onclick = () => showDeck({ okText: '저장', cancelText: '취소', ...(ui.g?.tse ? { season: ui.g.tse.no, draft: ui.g.deck } : {}) });
$('bCodex').onclick = () => showCodex();

// ---------- 📚 도감 (v2.27.0): 슬라임별 기본 능력치 + 내 강화 버프 적용 수치 ----------
// 원소 · 속성 합성 · 화학 족보 · 비밀 족보(발견한 것만). Lv1/Lv5 전환. 강화 출처: 💰골드 · 💎다이아 연구 · 🔮환생
const CODEX_TABS = [['slime', '🧪 슬라임'], ['fav', '⭐ 즐겨찾기'], ['recipe', '📜 레시피'], ['help', '❓ 도움말']];   // v2.74.0 원소 · 화학 · 합성 · 비밀을 한 화면으로 (분류 색상 · 검색)
const CX_CATS = [['element', '원소'], ['compound', '화학 족보'], ['fusion', '속성 합성'], ['joke', '비밀 족보']];
const CX_COLOR = { element: '#6fc3ff', compound: '#ffd34d', fusion: '#ff9de2', joke: '#9be36a' };
const CX_FKEY = 'esd.cxFilter';   // v2.140.0 도감 정렬 · 필터 저장
const CX_SORTS = [['atk', '⚔ 공격'], ['def', '🛡 방어'], ['hp', '❤ HP'], ['cnt', '재료수'], ['grade', '🎖 등급']];
const cxSt = (() => {
  const st = { on: new Set(CX_CATS.map(c => c[0])), q: '', sort: null, dir: -1, attrs: new Set(), sts: new Set(), grs: new Set(), pierce: false, mine: false, panel: null };
  try {
    const o = JSON.parse(lsGet(CX_FKEY) || 'null');
    if (o && typeof o === 'object') {
      if (CX_SORTS.some(x => x[0] === o.sort)) st.sort = o.sort;
      st.dir = o.dir === 1 ? 1 : -1;
      st.attrs = new Set((Array.isArray(o.attrs) ? o.attrs : []).filter(a => ATTRS[a]));
      st.sts = new Set((Array.isArray(o.sts) ? o.sts : []).filter(x => typeof x === 'string').slice(0, 40));
      st.grs = new Set((Array.isArray(o.grs) ? o.grs : []).filter(x => GRADES.some(g => g.name === x)));   // v2.168.0 등급 조회
      st.pierce = o.pierce === true; st.mine = o.mine === true;
    }
  } catch { /* 저장값이 깨졌으면 기본값 */ }
  return st;
})();
const cxSave = () => lsSet(CX_FKEY, JSON.stringify({ sort: cxSt.sort, dir: cxSt.dir, attrs: [...cxSt.attrs], sts: [...cxSt.sts], grs: [...cxSt.grs], pierce: cxSt.pierce, mine: cxSt.mine }));   // 도감 필터 상태 (화면을 다시 그려도 유지)
function codexList(kind) {
  if (kind === 'element') return ELEMENTS.filter(e => !e.noDrop).map(e => e.sym);   // 물은 H₂O(화학 족보)로 대체
  if (kind === 'fusion') return FUSIONS.map(f => f.key);
  if (kind === 'compound') return RECIPES.map(r => r.key);
  return JOKES.map(j => j.key);
}
function showCodex(after, tab = 'slime', lv = 1) {
  if (CX_COLOR[tab]) { cxSt.on = new Set([tab]); tab = 'slime'; }   // 예전 탭 이름(원소 등)으로 열면 그 분류만
  const mods = modsOf(PROF), found = foundJokes(), owned = ownedJokes();   // v2.38.0 보유 레시피 = 받은 레시피 + 직접 만든 족보
  // 운영자 계정(김진세 등 admins 등록 계정)은 비밀 족보 전체 공개 + 조합법 표시 (v2.27.3). 확인 전이면 확인 후 다시 그림
  const adminAll = !!(ACC && adminCache && adminCache.uid === ACC.uid && adminCache.ok);
  if (ACC && !(adminCache && adminCache.uid === ACC.uid)) checkAdmin().then(ok => { if (ok && $('mTitle').textContent === '📚 도감') showCodex(after, tab, lv); }).catch(() => {});
  const gAtk = mods.atkUp || 1, hpMul = mods.hp || 1, stone = mods.stoneAtk || 1;
  const res = Object.entries(mods.attrAtk || {}).filter(([, m]) => m > 1).map(([a, m]) => `${attrTxt(a)} ${pct(m)}`).join(' · ');
  const made = new Set(PROF.codex || []), cxAll = CODEX_KEYS(), cxN = [...cxAll].filter(k => made.has(k)).length, cxPct = Math.floor(cxN / cxAll.size * 1000) / 10;
  const nextT = Math.min(100, (Math.floor(cxPct / CODEX_STEP) + 1) * CODEX_STEP);
  const prog = `<div class="cx-prog"><div class="cx-ptop"><b>📚 도감 완성도 ${cxPct}%</b><span>${cxN} / ${cxAll.size}종</span></div>
    <div class="cx-bar"><i style="width:${cxPct}%"></i>${[1, 2, 3, 4].map(i => `<s style="left:${i * CODEX_STEP}%"></s>`).join('')}</div>
    <small>${cxPct >= 100 ? '🎉 도감 완성! 보상을 모두 받았습니다.' : `다음 보상: <b>${nextT}%</b> 달성 시 📦 박스 ${CODEX_BOX}개 · 받은 보상 ${(PROF.codexTier | 0) * CODEX_BOX}개 / ${100 / CODEX_STEP * CODEX_BOX}개`} · 실제 판에서 필드에 나오면 기록</small></div>`;
  const head = prog + `<div class="cx-buff"><b>내 강화 버프</b> 💰골드 공격 ${pct(gAtk)} · HP ${pct(hpMul)} · 🔮환생 공격 ${pct(stone)}<br>💎다이아 연구 ${res || '없음'}</div>`;
  const allKeys = CX_CATS.flatMap(([k]) => codexList(k));
  sanitizeCxFav(PROF); const fav = new Set(PROF.cxFav);   // v2.77.0 ⭐ 도감 즐겨찾기
  const tabCnt = k => (k === 'slime' ? ` <small>${allKeys.filter(x => made.has(x)).length}/${allKeys.length}</small>` : k === 'fav' ? ` <small id="cxFavN">${fav.size}</small>` : '');
  const tabs = `<div class="cx-tabs">${CODEX_TABS.map(([k, n]) => `<button class="btn sm ${k === tab ? 'on' : ''}" data-cx="${k}">${n}${tabCnt(k)}</button>`).join('')}
    ${tab === 'recipe' || tab === 'help' ? '' : `<span class="cx-lv">${[1, 5].map(v => `<button class="btn sm ${v === lv ? 'on' : ''}" data-cxlv="${v}">Lv${v}</button>`).join('')}</span>`}</div>`;
  if (tab === 'help') {   // v2.46.0 ❓ 도움말 (필드의 ? 버튼을 옮김)
    const back = () => showCodex(after, 'help', lv);
    showModal('📚 도감', head + tabs + `<p style="margin:10px 0 6px"><b>기본 규칙</b></p>
      <ul class="helpul"><li>같은 슬라임을 겹치면 레벨이 오릅니다 (최대 Lv5). 슬라임을 두 번 탭하면 가장 가까운 같은 슬라임에 겹칩니다.</li>
      <li><b>조합</b> 버튼: 서로 다른 슬라임을 골라 조합하고(촉매 1개), <b>Lv5 같은 슬라임 3개</b>(조합 슬라임은 <b>2개</b>, 레이드는 3개)를 고르면 <b>메가</b>를 만듭니다. 추천 조합 버튼으로 바로 만들 수도 있습니다.</li>
      <li><b>자동</b> 버튼: 누르면 켜기/끄기, <b>길게 누르면 자동 설정</b>(메가 · 조합 각각 켜고 끄기 · 둘 다 끄면 겹치기만). 어떤 설정이든 겹치기가 먼저입니다. 자동 중에도 슬라임을 두 번 탭하면 같은 슬라임에 겹칩니다.</li></ul>
      <div class="hrow" style="margin-top:10px"><button class="btn" id="hpComic">📖 6컷 만화로 보기</button><button class="btn" id="hpGuide">📋 자세한 설명 · 표</button></div>`, { okText: '닫기', onOk: after || null });
    document.querySelectorAll('[data-cx]').forEach(el => { el.onclick = () => showCodex(after, el.dataset.cx, lv); });
    $('hpComic').onclick = () => showComic(back, '◀ 도감');
    $('hpGuide').onclick = () => { closeModal(); showHelp(back, '◀ 도감'); };
    return;
  }
  if (tab === 'recipe') {   // v2.38.1 📜 레시피 · 🧩 조각 한눈에 보기
    const pc = k => (owned.has(k) ? 100 : ((PROF.rpieces || {})[k] | 0));
    const rows = [...JOKES].sort((a, b) => pc(b.key) - pc(a.key)).map(j => owned.has(j.key)   // 보유 → 조각 많은 순
      ? `<li class="rc-own"><img src="assets/slime_${j.key}.png" alt="" data-hide-on-error><b>${escHtml(j.label)}</b><span>${escHtml(j.name)}</span><em>${needTxt(j)}${j.effect ? `<br><small class="rc-eff">${escHtml(j.effect)}</small>` : ''}</em><small>${found.has(j.key) ? '✅ 만들어 봄' : '🆕 아직 안 만듦'}</small></li>`
      : `<li class="rc-lock${(PROF.rpieces || {})[j.key] ? ' rc-part' : ''}"><img src="${hintArt(j.key)}" alt="" data-hide-on-error><b>${escHtml(j.label)}</b><span>${escHtml(j.name)} · 레시피 미보유</span><em>🧩 조각 ${(PROF.rpieces || {})[j.key] | 0}/${RECIPE_PIECES}</em><small>완성하면 재료 · 효과 공개</small></li>`).join('');   // v2.41.0 미보유 = 이름 · 그림 공개 (재료 숨김)
    const pieces = `<div class="rc-piece"><b>📜 레시피 조각 ${piecesTotal(PROF)}개 · ${Object.keys(PROF.rpieces || {}).length}종</b><small>챕터 승리 시 확률로 조각 1개 · 조각의 절반은 <b>가장 많이 모은 레시피</b>로, 나머지는 무작위로 들어갑니다 · <b>같은 레시피 조각 ${RECIPE_PIECES}개</b>면 완성</small></div>`;
    showModal('📚 도감', head + tabs + pieces + `<p class="cx-note">📜 비밀 레시피 <b>${owned.size}/${JOKES.length}</b> 보유</p><ul class="rc-list">${rows}</ul>`, { okText: '닫기', onOk: after || null });
    document.querySelectorAll('[data-cx]').forEach(el => { el.onclick = () => showCodex(after, el.dataset.cx, lv); });
    document.querySelectorAll('[data-cxlv]').forEach(el => { el.onclick = () => showCodex(after, 'slime', +el.dataset.cxlv); });
    return;
  }
  // v2.74.0 🧪 슬라임 도감: 분류 색상 막대(누르면 필터) · 검색 · 내 강화 반영 수치 · 미보유 비밀 족보는 실루엣
  const rowMap = new Map(codexRows().map(r => [r.key, r]));
  const items = CX_CATS.flatMap(([cat]) => codexList(cat).map(key => {
    const r = rowMap.get(key), secret = cat === 'joke' && !owned.has(key), lock = secret && !adminAll, j = cat === 'joke' ? JOKES.find(x => x.key === key) : null;
    if (lock) return { cat, key, lock, text: `${j?.label || ''} ${j?.name || ''}`.toLowerCase(),
      html: () => `<article class="cxc cx-lock" style="--c:${CX_COLOR[cat]}"><img src="${hintArt(key)}" alt="" loading="lazy" data-hide-on-error><div class="t"><b>${escHtml(j?.label || '???')}</b><span>${escHtml(j?.name || '')}</span></div><div class="a">🔒 레시피 미보유</div><div class="r">🧩 조각 ${(PROF.rpieces || {})[key] | 0}/${RECIPE_PIECES} · 완성하면 재료 · 효과 공개</div></article>` };
    const b = codexSlime(cat, key, {}, lv), sl = codexSlime(cat, key, mods, lv); if (!b || !sl || !r) return null;
    const fu = cat === 'fusion' ? FUSIONS.find(f => f.key === key) : null;
    const at = fu?.needEl ? `${ATTRS[ELEMENTS.find(e => e.sym === fu.needEl)?.attr]?.icon || ''}${ELEMENTS.find(e => e.sym === fu.needEl)?.name || ''}(${fu.needEl})+${attrTxt(fu.pair[1])}${fu.alt ? '/' + attrTxt(fu.alt[1]) : ''}` : sl.attrs.map(attrTxt).join(' ');
    const sts = (sl.status || []).filter(Boolean).map(x => STATUS[x.name]?.label).filter(Boolean).join(', ') || '-';
    const eff = j?.effect ? j.effect : `${sts}${sl.pierce ? ' · 방어 관통' : ''}${sl.fx ? defFxTxt(sl.fx) : ''}`;
    const recipe = cat === 'joke' ? `${adminAll && secret ? '🛠 ' : '📜 '}${needTxt(j)}${secret ? ' · 미보유' : found.has(key) ? '' : ' · 아직 안 만듦'}` : r.recipe;
    const stat = (n, a, c, d = 0, id = '', hi = '') => { const f = v => (d ? v.toFixed(d) : String(Math.round(v))); return `<div${id && id === hi ? ' class="hi"' : ''}>${n}<b>${f(c)}</b>${c > a + 1e-9 ? `<em>+${f(c - a)}</em>` : ''}</div>`; };
    const trN = (PROF.slimeTr || {})[key] | 0;
    const tr = trN ? `<div class="tr">🎰 특성 강화 +${Math.round(SLIME_TR_STEP * 100 * trN)}% · ${[...boostedStatusInfo(sl.status).map(i => `${i.label} ${i.what}`), ...(sl.fx || sl.healAura ? ['특수 능력'] : [])].join(' · ') || '고유 능력'}</div>` : '';
    const grd = cat === 'joke' && !secret ? `<div class="tr">🎖 등급 ${gradeBadge(gradeStep(PROF, key))} ★${gradeInfo(gradeStep(PROF, key)).star} · 공격 · 체력 +${gradeInfo(gradeStep(PROF, key)).pct}%</div>` : '';
    const isMade = made.has(key), grade = cat === 'joke' && !secret ? gradeStep(PROF, key) : -1;   // -1 = 등급 없음 (원소 · 화학 · 합성 · 레시피 미보유)
    const need = cat === 'joke' ? j.need : cat === 'compound' ? RECIPES.find(x => x.key === key)?.need : null;
    const attrKeys = fu?.needEl ? [ELEMENTS.find(e => e.sym === fu.needEl)?.attr, fu.pair[1], fu.alt?.[1]].filter(Boolean) : (sl.attrs || []);
    const stLabels = [...new Set((sl.status || []).filter(Boolean).map(x => STATUS[x.name]?.label).filter(Boolean))];
    return { cat, key, lock: false, grade, atk: sl.atk, def: sl.def, hp: sl.maxhp, guard: sl.fx?.guard || 0, cnt: need ? Object.values(need).reduce((a, n) => a + n, 0) : 1, attrKeys, stLabels, pierce: !!sl.pierce, made: isMade, text: [key, sl.label, sl.name, at, recipe, eff, trN ? '특성 강화 특성' : ''].join(' ').toLowerCase(),
      html: (rk, hi) => `<article class="cxc${isMade ? '' : ' cx-new'}" style="--c:${CX_COLOR[cat]}"><button type="button" class="cxfav${fav.has(key) ? ' on' : ''}" data-fav="${key}" aria-label="즐겨찾기">${fav.has(key) ? '⭐' : '☆'}</button><img src="assets/slime_${key}.png" alt="" loading="lazy" data-hide-on-error>
        <div class="t">${rk ? `<i class="rk">${rk}</i>` : ''}<b>${escHtml(sl.label)}</b><span>${grade >= 0 ? `${gradeBadge(grade)}★${gradeInfo(grade).star} ` : ''}${escHtml(sl.name)}</span><i class="bd${isMade ? ' ok' : ''}">${isMade ? '✅ 획득' : '미획득'}</i></div><div class="a">${escHtml(at)}</div><div class="r">${escHtml(recipe)}</div>
        <div class="s">${stat('❤ HP', b.maxhp, sl.maxhp, 0, 'hp', hi)}${stat('⚔ 공격', b.atk, sl.atk, 1, 'atk', hi)}${stat('🛡 방어', b.def, sl.def, 1, 'def', hi)}</div>
        <div class="e">효과: ${escHtml(eff)}${sl.fx?.guard ? ` · 받는 피해 −${Math.round(sl.fx.guard * 100)}%` : ''}</div>${wideTxt(cat, key, sl.fx)}${ultTxt(cat, key)}${grd}${tr}</article>` };
  })).filter(Boolean);
  const madeIn = cat => codexList(cat).filter(k => made.has(k)).length;
  const strip = `<div class="cxstrip" id="cxCats">${CX_CATS.map(([k, n]) => `<button data-k="${k}" style="flex:${codexList(k).length} 1 0;background:${CX_COLOR[k]}">${n}<small>${madeIn(k)}/${codexList(k).length}</small></button>`).join('')}</div>`;
  const ctl = `<div class="cxctl"><input id="cxQ" type="search" placeholder="이름 · 기호 · 속성 · 재료 · 효과 검색 (예: 화상, Fe, 감속)" aria-label="도감 검색" value="${escHtml(cxSt.q)}"><span class="cxcnt" id="cxCnt"></span></div>`;
  const allAttrs = [...new Set(items.flatMap(it => it.attrKeys || []))].filter(a => ATTRS[a]);
  const allSts = [...new Set(items.flatMap(it => it.stLabels || []))].sort((a, b) => a.localeCompare(b, 'ko'));
  const jokeNote = `<p class="cx-note">📜 비밀 레시피 ${owned.size}/${JOKES.length} 보유 · ${adminAll ? '🛠 운영자 계정: 전체 공개 (조합법 표시)' : '레시피가 없는 비밀 족보는 실루엣으로 보입니다 (📜 레시피 탭에서 조각 확인)'}</p>`;
  const favNote = `<p class="cx-note">⭐ 카드 오른쪽 위 ☆를 누르면 즐겨찾기에 추가 · 다시 누르면 제외 (레시피 없는 실루엣은 추가 불가)</p>`;
  showModal('📚 도감', head + tabs + strip + ctl + '<div id="cxFilt" class="cxfilt"></div>' + (tab === 'fav' ? favNote : jokeNote) + '<div class="cxgrid" id="cxGrid"></div>', { okText: '닫기', onOk: after || null });
  const chip = (on, attr, label) => `<button type="button" class="cxchip${on ? ' on' : ''}" ${attr}>${label}</button>`;
  const renderFilt = () => {
    const sortChips = [chip(!cxSt.sort, 'data-sort=""', '기본'), ...CX_SORTS.map(([k, n]) => chip(cxSt.sort === k, `data-sort="${k}"`, `${n}${cxSt.sort === k ? (cxSt.dir < 0 ? ' ▼' : ' ▲') : ''}`))].join('');
    const fl = [chip(cxSt.attrs.size, 'data-pn="attr"', `🔎 속성${cxSt.attrs.size ? ' ' + cxSt.attrs.size : ''} ${cxSt.panel === 'attr' ? '▴' : '▾'}`),
      chip(cxSt.sts.size, 'data-pn="st"', `상태이상${cxSt.sts.size ? ' ' + cxSt.sts.size : ''} ${cxSt.panel === 'st' ? '▴' : '▾'}`),
      chip(cxSt.grs.size, 'data-pn="gr"', `🎖 등급${cxSt.grs.size ? ' ' + [...cxSt.grs].join('·') : ''} ${cxSt.panel === 'gr' ? '▴' : '▾'}`),
      chip(cxSt.pierce, 'data-tg="pierce"', '방어 관통'), chip(cxSt.mine, 'data-tg="mine"', '내가 만든 것'),
      cxSt.sort || cxSt.attrs.size || cxSt.sts.size || cxSt.grs.size || cxSt.pierce || cxSt.mine ? chip(false, 'data-reset="1"', '↺ 초기화') : ''].join('');
    const pn = cxSt.panel === 'attr' ? `<div class="cxpanel">${allAttrs.map(a => chip(cxSt.attrs.has(a), `data-fa="${a}"`, attrTxt(a))).join('')}</div>`
      : cxSt.panel === 'st' ? `<div class="cxpanel">${allSts.map(x => chip(cxSt.sts.has(x), `data-fs2="${escHtml(x)}"`, escHtml(x))).join('')}</div>`
      : cxSt.panel === 'gr' ? `<div class="cxpanel">${GRADES.map(g => chip(cxSt.grs.has(g.name), `data-fg="${g.name}"`, `${g.name} <small>${items.filter(it => it.grade >= 0 && gradeInfo(it.grade).name === g.name).length}</small>`)).join('')}<small class="cxhint">레시피를 가진 비밀 슬라임만 등급이 있습니다</small></div>` : '';
    $('cxFilt').innerHTML = `<div class="cxrow"><span class="cxlab">정렬</span>${sortChips}</div><div class="cxrow">${fl}</div>${pn}`;
  };
  const render = () => {
    for (const bt of $('cxCats').children) bt.classList.toggle('off', !cxSt.on.has(bt.dataset.k));
    renderFilt();
    const q = cxSt.q.trim().toLowerCase();
    const attrOn = cxSt.attrs.size, stOn = cxSt.sts.size;
    let list = items.filter(it => cxSt.on.has(it.cat) && (!q || it.text.includes(q)) && (tab !== 'fav' || (!it.lock && fav.has(it.key)))
      && (!attrOn || (!it.lock && it.attrKeys.some(a => cxSt.attrs.has(a)))) && (!stOn || (!it.lock && it.stLabels.some(x => cxSt.sts.has(x))))
      && (!cxSt.grs.size || (it.grade >= 0 && cxSt.grs.has(gradeInfo(it.grade).name)))
      && (!cxSt.pierce || (!it.lock && it.pierce)) && (!cxSt.mine || (!it.lock && it.made)));
    if (cxSt.sort) {   // 미발견 비밀 족보(수치 비공개)는 항상 맨 뒤
      const k = cxSt.sort, d = cxSt.dir;
      const v = it => (k === 'cnt' ? it.cnt : it[k]);
      list = list.map((it, i) => ({ it, i })).sort((a, b) => (a.it.lock - b.it.lock) || (k === 'grade' ? (b.it.grade >= 0) - (a.it.grade >= 0) : 0) || (a.it.lock ? 0 : (v(a.it) - v(b.it)) * d
        || (k === 'def' ? (a.it.guard - b.it.guard) * d : 0) || (b.it.atk - a.it.atk)) || (a.i - b.i)).map(o => o.it);
    }
    let rk = 0;
    $('cxGrid').innerHTML = list.length ? list.map(it => it.lock ? it.html() : it.html(cxSt.sort && (cxSt.sort !== 'grade' || it.grade >= 0) ? ++rk : 0, cxSt.sort || '')).join('') : `<div class="cx-empty">${tab === 'fav' && !fav.size ? '즐겨찾기한 슬라임이 없습니다. 🧪 슬라임 탭에서 카드의 ☆를 눌러 추가하세요.' : '조건에 맞는 슬라임이 없습니다.'}</div>`;
    $('cxCnt').textContent = `${list.length}종 표시${cxSt.sort === 'grade' ? ` · 등급 ${cxSt.dir < 0 ? '높은' : '낮은'} 순` : cxSt.sort ? ' · 내 강화 반영 수치 기준' : ''}`;
  };
  $('cxFilt').onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.sort !== undefined) { const k = t.dataset.sort; if (!k) cxSt.sort = null; else if (cxSt.sort === k) cxSt.dir = -cxSt.dir; else { cxSt.sort = k; cxSt.dir = -1; if (k === 'grade') cxSt.on.add('joke'); } }
    else if (t.dataset.pn) cxSt.panel = cxSt.panel === t.dataset.pn ? null : t.dataset.pn;
    else if (t.dataset.fa) { cxSt.attrs.has(t.dataset.fa) ? cxSt.attrs.delete(t.dataset.fa) : cxSt.attrs.add(t.dataset.fa); }
    else if (t.dataset.fs2) { cxSt.sts.has(t.dataset.fs2) ? cxSt.sts.delete(t.dataset.fs2) : cxSt.sts.add(t.dataset.fs2); }
    else if (t.dataset.fg) { cxSt.grs.has(t.dataset.fg) ? cxSt.grs.delete(t.dataset.fg) : cxSt.grs.add(t.dataset.fg); if (cxSt.grs.size) cxSt.on.add('joke'); }   // 비밀 분류가 꺼져 있으면 함께 켬
    else if (t.dataset.tg) cxSt[t.dataset.tg] = !cxSt[t.dataset.tg];
    else if (t.dataset.reset) { cxSt.sort = null; cxSt.dir = -1; cxSt.attrs.clear(); cxSt.sts.clear(); cxSt.grs.clear(); cxSt.pierce = false; cxSt.mine = false; cxSt.panel = null; }
    else return;
    cxSave(); sfx('click'); render();
  };
  // 분류 막대: 전체 상태에서 누르면 그 분류만 · 하나만 켜진 것을 다시 누르면 전체 · 그 외에는 켜고 끄기 (운영자 도감과 같음)
  $('cxCats').onclick = e => { const bt = e.target.closest('button[data-k]'); if (!bt) return; const k = bt.dataset.k, all = CX_CATS.length;
    if (cxSt.on.size === all) cxSt.on = new Set([k]); else if (cxSt.on.has(k) && cxSt.on.size === 1) cxSt.on = new Set(CX_CATS.map(c => c[0])); else if (cxSt.on.has(k)) cxSt.on.delete(k); else cxSt.on.add(k);
    render(); };
  $('cxQ').oninput = e => { cxSt.q = e.target.value; render(); };
  // ⭐ 즐겨찾기 추가/제외: 스크롤 유지 (슬라임 탭은 별만 바꾸고, 즐겨찾기 탭은 목록을 다시 그림)
  $('cxGrid').onclick = e => { const bt = e.target.closest('[data-fav]'); if (!bt) return; e.stopPropagation();
    const k = bt.dataset.fav, on = toggleCxFav(PROF, k); if (on) fav.add(k); else fav.delete(k); saveProf(true); sfx('click');
    if ($('cxFavN')) $('cxFavN').textContent = fav.size;
    if (tab === 'fav') render(); else { bt.classList.toggle('on', on); bt.textContent = on ? '⭐' : '☆'; } };
  render();
  document.querySelectorAll('[data-cx]').forEach(el => { el.onclick = () => showCodex(after, el.dataset.cx, lv); });
  document.querySelectorAll('[data-cxlv]').forEach(el => { el.onclick = () => showCodex(after, tab, +el.dataset.cxlv); });
}

// ---------- 홈 · 챕터 · 무한의 탑 · 계정 ----------
// v2.45.1 레시피가 없는 히든 슬라임은 원래 그림 대신 대체 그림(assets/hint)으로 표시
const ultTxt = (cat, key) => { const T = cat === 'joke' ? ULT_TYPES[ULT_ASSIGN[key]] : null; return T ? `<div class="e ult">⚡ 필살기 · ${escHtml(T.name)}: ${escHtml(T.text)} <small>(조건: ${escHtml(T.cond)} · 한 판 1회${ULT_ASSIGN[key] === 'haste' ? '' : ` · 탑 도핑 중에는 메가도 함께 ${ULT_CFG.dopeEvery}초마다`})</small></div>` : ''; };   // v2.82.0
// v2.182.0 비밀 슬라임 범위 설명
const wideTxt = (cat, key, fx) => {
  if (cat === 'compound' || cat === 'fusion') return `<div class="e wide">🛡 조합 강화: 공격 · 체력 <b>${CFG.COMBO_BUFF}배</b> · 받는 피해 <b>−${Math.round(CFG.COMBO_GUARD * 100)}%</b></div>`;
  const w = cat === 'joke' ? wideOf(key) : null; if (!w) return '';
  const df = Object.keys(SELF_DEF).filter(k => fx?.[k]).map(k => SELF_DEF[k]).join(' · ');
  return `<div class="e wide">${w === 'aura' ? '🟢 범위: 주변 슬라임을 돕는 효과가 <b>주변 8칸</b>까지' : `🟠 범위: 공격(${Math.round(WIDE_CFG.mul * 100)}%)과 상태 효과가 <b>상하좌우 칸</b>까지`}${df ? ` · ${df} 효과의 ${Math.round(WIDE_CFG.def * 100)}%를 <b>상하좌우 슬라임</b>에게도` : ''} · 메가는 구역 밖 상하좌우 1칸까지 공격</div>`;
};
const hintArt = k => `assets/hint/slime_${k}.png`;
const escHtml = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let ACC = loadAccount(STORE);                       // 로그인 정보 (없으면 게스트)
const setAcc = a => { ACC = a; if (a) { saveAccount(STORE, a); setTimeout(presenceBeat, 800); } else clearAccount(STORE); };
// v2.52.0 접속 신호: 로그인 상태에서 화면이 보이는 동안 1분마다 서버에 접속 시각만 기록 (운영자 페이지의 🟢 접속 중 표시용)
let presenceAt = 0;
async function presenceBeat() {
  if (!ACC || document.hidden) return;
  const now = Date.now(); if (now - presenceAt < PRESENCE_MS - 3000) return;
  presenceAt = now;
  try { const r = await sendPresence(ACC); if (r?.account) setAcc({ ...ACC, ...r.account }); } catch { /* 오프라인: 다음 신호 때 */ }
}
setInterval(presenceBeat, PRESENCE_MS); setTimeout(presenceBeat, 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) presenceBeat(); });
// 진행 단계 해금: 10라운드에 도달한(= X-9 클리어) 가장 높은 챕터
const unlockedStage = () => CHAPTERS.reduce((m, c) => (+(lsGet(lsBest(c.id)) || 0) >= CFG.ROUNDS ? c.id : m), 0);
const chapterCleared = id => +(lsGet(lsBest(id)) || 0) > CFG.ROUNDS;
const chaptersCleared = () => CHAPTERS.filter(c => +(lsGet(lsBest(c.id)) || 0) > CFG.ROUNDS).length;

// 탑 최고 기록을 랭킹에 올림 (서버 기록보다 높을 때만, 실패해도 게임은 계속)
// 운영자 계정은 랭킹에 올리지 않고, 남아 있는 기록도 내린다 (세션당 1회)
let adminHidden = false;
async function syncFloor(force = false) {
  if (!ACC) return null;
  if (await checkAdmin()) {
    if (adminHidden !== ACC.uid) { const uid = ACC.uid, h = await hideFromRanking(ACC); if (h.account) setAcc({ ...ACC, ...h.account }); if (h.ok) adminHidden = uid; }
    return null;
  }
  if (!(PROF.towerBest >= 1) || (!force && PROF.towerBest <= (ACC.submitted || 0))) {
    // 기록은 그대로지만 현자의 돌이 바뀌었으면(환생 등) 랭킹의 🔮만 갱신
    if (cloudChecked && PROF.stones !== ACC.stonesSent) { const st = await submitStones(ACC, PROF.stones); if (st.account) setAcc({ ...ACC, ...st.account }); }
    return null;
  }
  const r = await submitFloor(ACC, PROF.towerBest, PROF.stones, myTitleCode());
  if (r.account) setAcc(r.account);
  if (r.expired) setAcc(null);
  if (r.msg && !r.skipped) { ui.msg = r.ok ? r.msg : `랭킹 등록 실패: ${r.msg}`; }
  return r;
}

// 보유 현황(골드·다이아·현자의 돌·탑 최고) 서버 동기화: 운영자 페이지에서 조회 (로그인 플레이어만, 실패해도 게임은 계속)
// v2.40.0 운영자 페이지에 보일 진행 현황 (챕터 · 레시피 · 에메랄드 · 환생 · 조각 · 접속일 · 강화 합계 · 버닝 · ☁ 저장 시각)
function statsExtra() {
  const adm = (() => { try { return isAdminNow(); } catch { return false; } })();   // v2.124.2 운영자 계정은 무제한 잔고(1e24/1e9)를 통계에 올리지 않는다 (운영자 페이지 합계 · 이상 징후 오염 방지)
  return { ...PROF, ...(adm ? { gold: 0, crystals: 0 } : {}), megaUp: megaUpLv(PROF), pitLv: pitLv(PROF), rpiece: piecesTotal(PROF), chCleared: chaptersCleared(), chOpen: Math.min(CHAPTERS.length, unlocked()), recipes: ensureRecipes(),
    upSum: Object.values(PROF.upgrades || {}).reduce((a, v) => a + (v | 0), 0), burn: burnLevel(PROF),
    deckStr: (PROF.deck || []).join(','), useStr: useString(PROF), useRuns: PROF.useRuns | 0,
    trStr: Object.entries(PROF.slimeTr || {}).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k}:${n}`).join(','), trTot: Object.values(PROF.slimeTr || {}).reduce((a, v) => a + (v | 0), 0), trTarget: PROF.slimeTarget || '', gradeStr: gradeString(PROF) };   // v2.98.0 덱 · 슬라임 사용 현황
}
async function pushStats(force = false) {
  if (!ACC) return;
  pushCloud(force);                                    // v2.32.0: 진행 데이터도 계정에 저장
  syncActivity(ACC, actState(), force).then(r => { if (r?.account) setAcc({ ...ACC, ...r.account }); }).catch(() => {});   // v2.34.0 이용 지표
  if (!cloudChecked) return;                           // v2.189.3 ☁ 비교 전에는 공개 카드 · 칭호 · 보유 현황을 올리지 않음 (새 기기의 빈 진행이 올라가지 않게)
  pushCard();                                          // v2.163.0 공개 플레이어 카드
  syncTitle(ACC, myTitleCode()).then(r => { if (r?.account) setAcc({ ...ACC, ...r.account }); }).catch(() => {});   // v2.70.0 👑 랭킹 칭호
  try { const r = await syncStats(ACC, statsExtra(), force); if (r.account) setAcc({ ...ACC, ...r.account }); if (r.expired) setAcc(null); } catch { /* 무시 */ }
}
// ---------- ☁ 클라우드 저장 (v2.32.0) ----------
// 저장: 프로필(골드·다이아·돌·강화·연구·덱·버닝·탑·레이드) + 챕터 해금/기록 + 비밀 족보 발견. 일시정지 판·기기 설정은 제외
// PROF.cloudAt = 이 기기가 마지막으로 서버와 맞춘 시각. 서버 저장 시각이 이보다 새로우면(다른 기기에서 플레이) 불러오기 확인 창
const CLOUD_GAP_MS = 30000; let cloudLast = 0, cloudBusy = false, cloudChecked = false;
function cloudPayload() {
  const best = {}; for (const c of CHAPTERS) best[c.id] = lsGet(lsBest(c.id)) || '';
  const { cloudAt, ...prof } = PROF; void cloudAt;
  return { v: 1, prof, unlocked: lsGet(LS_UNLOCK) || '1', best, bestRound: lsGet(LS_BEST) || '', jokes: [...foundJokes()] };
}
function applyCloud(d, at) {
  const p = loadProfile({ getItem: () => JSON.stringify({ ...d.prof, v: 1 }) });
  for (const k of Object.keys(PROF)) delete PROF[k];
  Object.assign(PROF, p, { cloudAt: at, lastSeen: Date.now() });
  lsSet(LS_UNLOCK, String(d.unlocked || '1'));
  for (const c of CHAPTERS) { const v = d.best?.[c.id]; if (v) lsSet(lsBest(c.id), String(v)); else lsDel(lsBest(c.id)); }
  if (d.bestRound) lsSet(LS_BEST, String(d.bestRound));
  lsSet(LS_JOKES, JSON.stringify(Array.isArray(d.jokes) ? d.jokes : []));
  ensureRecipes();                                   // v2.38.0 예전 ☁ 저장도 발견한 족보 = 레시피
  migratePieces();                                   // v2.40.2 예전 ☁ 저장의 공용 조각도 레시피별로
  codexGain([...foundJokes()]);                     // v2.65.0 도감 완성도 (불러온 비밀 족보 발견 반영)
  saveProf(true);
}
async function pushCloud(force = false) {
  if (!ACC || cloudBusy || !cloudChecked) return;               // 처음 확인(불러오기 비교)을 마치기 전에는 올리지 않음 (덮어쓰기 사고 방지)
  const now = Date.now(); if (!force && now - cloudLast < CLOUD_GAP_MS) return;
  cloudBusy = true; cloudLast = now;
  try { const r = await saveCloud(ACC, cloudPayload()); if (r.account) setAcc({ ...ACC, ...r.account }); if (r.ok) { PROF.cloudAt = r.at; saveProf(true); } if (r.expired) setAcc(null); } catch { /* 무시 */ }
  cloudBusy = false;
}
const progressText = p => `💰 ${fmt(p?.gold || 0)} · 💎 ${p?.crystals || 0} · 🔮 ${p ? stonesLeft(p) : 0} · 🗼 ${p?.towerBest || 0}층`;
const timeText = ms => { if (!ms) return '-'; const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
// v2.189.3 진행이 더 많은 계정 저장을 덮어쓰기 전에 한 번 더 확인
function showLoseCloud(r, go, back) {
  showModal('⚠ 계정 진행이 사라집니다', `<p>계정에 저장된 진행이 이 기기보다 <b>더 많습니다.</b> 이 기기 진행으로 덮어쓰면 <b>되돌릴 수 없습니다.</b></p>
    <div class="cloudcmp"><div class="rec"><b>☁ 사라질 진행</b><span>${progressText(r.data?.prof)}</span><small>저장 ${timeText(r.at)}</small></div><div><b>📱 남을 진행</b><span>${progressText(PROF)}</span><small>이 기기</small></div></div>`,
    { okText: '◀ 다시 고르기', onOk: back, altText: '덮어쓰기', onAlt: go });
}
// 로그인 직후 · 앱 시작 시 한 번: 서버와 이 기기 비교
async function checkCloud(after = showHome, tries = 0) {
  if (!ACC) return;
  if ($('modal').classList.contains('hidden') ? !!ui.g : $('mTitle').textContent !== 'Element Slime Defense') {   // 다른 팝업(만화·업데이트 노트 등)·게임 중이면 잠시 뒤 다시 (홈 화면은 기다리지 않음)
    if (tries < 600) setTimeout(() => checkCloud(after, tries + 1), 1000); return;
  }
  let r; try { r = await loadCloud(ACC); } catch { return; }
  if (r.account) setAcc({ ...ACC, ...r.account });
  // v2.45.0 운영자가 삭제한 계정: 로그아웃하고 안내 (삭제된 계정이 ☁ 저장을 다시 만드는 것도 막음)
  try { if (await isDeleted(ACC)) { setAcc(null); PROF.cloudAt = 0; cloudChecked = false; saveProf(true); showModal('삭제된 계정', `<p>${DELETED_NOTICE}</p><p style="color:var(--sub)">이 기기의 게임 진행은 그대로 남아 있습니다. 새 닉네임으로 가입할 수 있습니다.</p>`, { okText: '확인', onOk: showHome }); return; } } catch { /* 확인 실패: 그대로 진행 */ }
  if (!r.ok) return;                                             // 규칙 게시 전·오프라인: 아무것도 안 함 (나중에 다시)
  const ok = () => { cloudChecked = true; }, sync = () => { pushStats(true); syncFloor().catch(() => {}); };
  if (r.empty) { ok(); sync(); return; }                     // 서버에 없음 → 이 기기 진행을 올림
  if (PROF.cloudAt && r.at <= PROF.cloudAt) { ok(); sync(); return; }   // 이 기기가 마지막으로 맞춘 뒤 바뀐 것 없음
  // v2.189.3 추천: 계정 진행이 더 많으면 시각과 관계없이 계정. 이 기기의 진행이 비어 있으면 '이 기기 유지'를 아예 보여 주지 않음
  const localAt = PROF.lastSeen || 0, ahead = cloudAhead(PROF, r.data?.prof), blank = ahead && blankProgress(PROF), cloudNewer = ahead || r.at >= localAt, why = ahead ? '진행이 더 많음' : '더 최근';
  const useCloud = () => { ok(); applyCloud(r.data, r.at); ui.msg = '☁ 계정 진행을 불러왔습니다.'; sync(); after(); }, keep = () => { ok(); sync(); after(); };
  const ask = () => showModal('☁ 계정 진행 불러오기', `<p>계정에 저장된 진행이 있습니다. 어느 쪽으로 할까요?</p>
    <div class="cloudcmp"><div class="${cloudNewer ? 'rec' : ''}"><b>☁ 계정</b><span>${progressText(r.data?.prof)}</span><small>저장 ${timeText(r.at)}${cloudNewer ? ` · <b>👍 추천</b> (${why})` : ''}</small></div>
    <div class="${cloudNewer ? '' : 'rec'}"><b>📱 이 기기</b><span>${blank ? '플레이 기록 없음' : progressText(PROF)}</span><small>${blank ? '새 기기' : `마지막 ${timeText(localAt)}`}${cloudNewer ? '' : ' · <b>👍 추천</b> (더 최근)'}</small></div></div>
    <p style="color:var(--sub);font-size:12px">${blank ? '이 기기에는 아직 플레이 기록이 없습니다. 계정 진행을 불러오면 이어서 할 수 있습니다.' : '고르지 않은 쪽의 진행은 사라집니다. 일시정지한 판은 이 기기에만 남습니다.'}</p>`,
    { okText: '☁ 계정 불러오기', onOk: useCloud,
      ...(blank ? { altText: '나중에', onAlt: after } : { altText: '📱 이 기기 유지', onAlt: ahead ? () => showLoseCloud(r, keep, ask) : keep }) });   // 창을 그냥 닫으면 아무 쪽도 덮어쓰지 않음 (다음 실행 때 다시 물음)
  ask();
}
// v2.34.0 운영자 개별 지급: users/{uid}/grant 를 받아 적용하고 지운다. ☁ 비교(불러오기)가 끝난 뒤에만 적용 → 불러오기로 덮어써지지 않게
// v2.104.0 📮 우체통: 운영자가 보낸 지급 한 건 = 우편 한 통. 받기를 누르면 그때 적용 (받기 전에는 계정에 저장되어 기기를 바꿔도 남음)
function mailItems(m) {
  const out = [];
  if (+m.gold > 0) out.push(`💰 ${(+m.gold).toLocaleString()}`);
  if (+m.crystals > 0) out.push(`💎 ${+m.crystals}`);
  if (+m.stones > 0) out.push(`🔮 ${+m.stones}`);
  if (+m.boxes > 0) out.push(`${CHEST_IMG} 박스 ${+m.boxes}`);
  if (+m.grow > 0) out.push(`⭐ 육성 조각 ${+m.grow}`);   // v2.176.0
  if (+m.rpiece > 0) out.push(`📜 레시피 조각 ${+m.rpiece}`);   // v2.178.0
  if (m.raid) out.push('⚔ 오늘 레이드 도전 3회 다시 채움');
  if (m.quest) out.push('🎯 오늘의 퀘스트 클리어 처리');
  if (m.recipes && typeof m.recipes === 'object') for (const j of JOKES) if (m.recipes[j.key]) out.push(`🧪 비밀 슬라임 ${escHtml(j.label)} ${escHtml(j.name)} 레시피`);
  return out;
}
// 우편 한 통을 계정에 적용하고 받은 내용 목록을 돌려준다
function applyMail(g) {
  const gold = Math.max(0, +g.gold || 0), crys = Math.max(0, +g.crystals || 0), stones = Math.max(0, +g.stones || 0);
  PROF.gold += gold; PROF.crystals = (PROF.crystals || 0) + crys; PROF.stones = (PROF.stones || 0) + stones;
  const boxes = Math.max(0, Math.min(9999, Math.floor(+g.boxes || 0)));
  if (boxes) questState(PROF, envDay()).boxes += boxes;
  const grow = Math.max(0, Math.min(1000, Math.floor(+g.grow || 0))); if (grow) addGrow(PROF, grow);
  if (g.raid) { const st = raidState(); st.ts = []; st.n = 0; }
  const qGot = [];
  if (g.quest) { const r = questForceClear(PROF, envDay()); qGot.push(r.already ? '🎯 오늘의 퀘스트는 이미 완료 상태입니다' : r.box ? `🎯 오늘의 퀘스트 클리어 · ⭐ 이번 주 ${r.q.stamps}/${QUEST.stamps} · ${CHEST_IMG} 박스 1개` : `🎯 오늘의 퀘스트 클리어 (이번 주 별 ${QUEST.stamps}/${QUEST.stamps} 상한이라 박스는 없음)`); }
  const tGot = [];
  if (g.recipes && typeof g.recipes === 'object') {
    const have = ensureRecipes();
    for (const j of JOKES) if (g.recipes[j.key]) { if (!have.includes(j.key)) { PROF.recipes.push(j.key); if (PROF.rpieces) delete PROF.rpieces[j.key]; tGot.push(`🧪 비밀 슬라임 ${escHtml(j.label)} ${escHtml(j.name)} 레시피 (${escHtml(needText(j.need))})`); } else tGot.push(`🧪 ${escHtml(j.label)} 레시피 (이미 알고 있음)`); }
  }
  const rp = Math.max(0, Math.min(400, Math.floor(+g.rpiece || 0))); if (rp) tGot.push(...giveRecipePieces(rp).lines);
  return [gold && `💰 ${gold.toLocaleString()}`, crys && `💎 ${crys}`, stones && `🔮 ${stones}`, boxes && `${CHEST_IMG} 박스 ${boxes} (홈 오른쪽 퀘스트 버튼에서 열기)`, grow && `⭐ 육성 조각 ${grow} (연구 → 육성에서 사용)`, g.raid && '⚔ 오늘 레이드 도전 3회 다시 채움', ...qGot, ...tGot].filter(Boolean);
}
const mailDate = at => { const d = new Date(+at || 0); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function claimMails(ids) {
  const got = [];
  for (const id of ids) {
    const i = (PROF.mail || []).findIndex(m => m.id === id); if (i < 0) continue;
    const m = PROF.mail[i]; got.push(...applyMail(m)); PROF.mail.splice(i, 1);
  }
  if (got.length) { saveProf(true); setMods(ui.g, modsOf(PROF)); pushCloud(true); pushStats(true); }
  return got;
}
function showMail(after = showHome) {
  const list = PROF.mail || [];
  const cards = list.map(m => `<article class="mailc"><div class="mh"><b>📮 운영자 선물</b><small>${mailDate(m.at)}</small></div><p class="grantlist"><b>${mailItems(m).join('<br>') || '—'}</b></p>${m.memo ? `<p class="mm">${escHtml(m.memo)}</p>` : ''}<button class="btn" data-mail="${escHtml(m.id)}">받기</button></article>`).join('');
  showModal('📮 우체통', list.length ? `<p style="color:var(--sub)">운영자가 보낸 선물 ${list.length}통 · 받기를 눌러야 적용됩니다. 받기 전에는 계정에 남아 있습니다.</p>${cards}` : `<p style="color:var(--sub);text-align:center;padding:30px 0">📭 우체통이 비어 있습니다.</p>`,
    list.length ? { okText: `모두 받기 (${list.length})`, onOk: () => { const got = claimMails(list.map(m => m.id)); showModal('🎁 받았습니다', `<p class="grantlist"><b>${got.join('<br>') || '—'}</b></p>`, { okText: '확인', onOk: () => showMail(after) }); }, altText: '닫기', onAlt: after } : { okText: '닫기', onOk: after });
  for (const b of document.querySelectorAll('[data-mail]')) b.onclick = () => { const got = claimMails([b.dataset.mail]); showModal('🎁 받았습니다', `<p class="grantlist"><b>${got.join('<br>') || '—'}</b></p>`, { okText: '확인', onOk: () => showMail(after) }); };
}
let grantBusy = false;
async function checkGrant(tries = 0) {
  if (!ACC || grantBusy) return;
  const idle = !$('modal').classList.contains('hidden') && $('mTitle').textContent === 'Element Slime Defense';   // 홈 화면에서만 (게임 중 방해 안 함)
  if (!cloudChecked || !idle) { if (tries < 300) setTimeout(() => checkGrant(tries + 1), 2000); return; }
  grantBusy = true;
  try {
    const r = await fetchGrant(ACC); if (r.account) setAcc({ ...ACC, ...r.account });
    const g = r.ok ? r.grant : null;
    if (g && +g.at > (PROF.grantAt || 0)) {   // v2.104.0 📮 운영자 지급은 팝업 대신 우체통에 쌓이고, 받기를 눌러야 적용됨
      addMail(PROF, g); PROF.grantAt = +g.at; saveProf(true);   // 먼저 저장한 뒤 서버 지급 표시를 지움 (중간에 끊겨도 중복 · 유실 없음)
      pushCloud(true); pushStats(true);
      if (!$('modal').classList.contains('hidden') && $('mTitle').textContent === 'Element Slime Defense') showHome();   // 홈이면 우체통 배지만 갱신
    }
    if (g) await clearGrant(ACC);
  } catch { /* 오프라인: 다음 실행 때 */ }
  grantBusy = false;
}
async function checkAdmin() {
  if (!ACC) return false;
  if (adminCache && adminCache.uid === ACC.uid) return adminCache.ok;
  const r = await isAdmin(ACC); if (r.account) setAcc({ ...ACC, ...r.account });
  adminCache = { uid: ACC.uid, ok: !!(r.ok && r.admin) }; applyAdminPerks(); if (adminCache.ok) saveProf(true); return adminCache.ok;
}
// v2.46.0 ⚙ 설정: 소리 켜기/끄기 · 음량 (홈의 소리 줄을 옮김)
function showSettings(after = showHome) {
  showModal('⚙ 설정', `    ${ACC ? `<h4 style="margin:0 0 8px">👤 계정</h4>
    <div class="sndrow"><button class="btn sm" id="sPw">🔑 비밀번호 변경</button><button class="btn sm" id="sDelAcc">🗑 계정 삭제</button></div>
    <p style="color:var(--sub);font-size:12px;margin:4px 0 0"><b>${escHtml(ACC.nick)}</b> 계정과 서버 기록(닉네임 · 랭킹 · ☁ 저장 · 레이드 · 시즌 · 접속 기록)을 지웁니다.</p>` : ''}
    <h4 style="margin:16px 0 8px">🔊 소리</h4>
    <div class="sndrow"><button class="btn sm" id="sSnd">${soundOn() ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'}</button><input type="range" id="sVol" min="0" max="100" step="5" value="${Math.round(soundVol() * 100)}" aria-label="음량" ${soundOn() ? '' : 'disabled'}></div>
    <p style="color:var(--sub);font-size:12px;margin:4px 0 0">음량 슬라이더를 움직이면 바로 적용됩니다.</p>
    <h4 style="margin:16px 0 8px">✨ 연출</h4>
    <div class="sndrow"><button class="btn sm" id="sFx">${skipFx() ? '⏭ 이펙트 넘기기: 켜짐' : '🎬 이펙트 넘기기: 꺼짐'}</button></div>
    <p style="color:var(--sub);font-size:12px;margin:4px 0 0">켜면 🌀 메가 강화의 성공 · 실패 연출을 건너뛰고 결과만 바로 보여 줍니다.</p>
    <div class="sndrow" style="margin-top:8px"><button class="btn sm" id="sFxMode">${fxModeTxt()}</button></div>
    <p style="color:var(--sub);font-size:12px;margin:4px 0 0">합체 · 조합 이펙트의 강도입니다. <b>화려</b>는 입자 · 번쩍임 · 흔들림이 더해지며, ×3 배속과 자동 모드에서는 자동으로 보통이 됩니다.</p>
    <div class="setchips" id="sHitFx" style="margin-top:8px">${HIT_FX_MODES.map(([k, n]) => `<button class="btn sm ${k === hitFxMode() ? 'on' : ''}" data-v="${k}">⚔ 전투 이펙트: ${n}</button>`).join('')}</div>
    <p style="color:var(--sub);font-size:12px;margin:4px 0 0">슬라임이 공격할 때 속성 이펙트가 고블린 칸에 나타납니다. <b>중간</b>은 ×5 배속까지, <b>화려</b>는 더 크고 오래 보이며 ×20 배속까지 표시합니다. 판이 느려지면 <b>없음</b>으로 바꾸세요.</p>
    <h4 style="margin:16px 0 8px">⏩ 기본 배속</h4>
    <div class="sndrow" style="margin:8px 0 4px"><button class="btn sm" id="sSpeedShop">🎟 배속 이용권 (×5 · ×10)</button></div>
    <p style="color:var(--sub);font-size:12px;margin:0 0 6px">×1 · ×2 · ×3은 무료입니다. 전투 화면의 ×버튼을 누르면 보유한 배속을 차례로 순환하고, <b>길게 누르면</b> 배속을 고를 수 있습니다. <b>유지(기억)</b>를 고르면 마지막에 쓴 배속으로 시작합니다.</p>
    <div class="setchips" id="sSpeed">${SPEED_CHOICES.map(v => `<button class="btn sm ${v === defSpeed() ? 'on' : ''}" data-v="${v}">${v === 'keep' ? '유지(기억)' : `×${v}`}</button>`).join('')}</div>
    <h4 style="margin:16px 0 8px">🤖 기본 자동 모드</h4>
    <div class="setchips" id="sAuto">${autoChoices().map(([k, n]) => `<button class="btn sm ${k === defAuto() ? 'on' : ''}" data-v="${k}">${n}</button>`).join('')}</div>
    <p style="color:var(--sub);font-size:12px;margin:6px 0 0"><b>새 판을 시작하거나 이어할 때</b> 적용됩니다. <b>유지</b>는 마지막에 쓴 자동 상태 그대로 시작합니다.</p>
    <div class="sndrow" style="margin-top:6px"><button class="btn sm" id="sAutoCfg">🤖 자동 세부 설정 (지금: ${autoName()})</button></div>
    <p style="color:var(--sub);font-size:12px;margin:4px 0 0">메가 · 조합을 자동이 할지 고릅니다. 게임 화면의 [자동] 버튼을 길게 눌러도 열립니다.</p>
    <h4 style="margin:16px 0 8px">📖 도움말</h4>
    <div class="setchips" id="sHelp"><button class="btn sm" id="sBox">📊 박스 확률 · 규칙</button><button class="btn sm" id="sGuide">📋 자세한 설명 · 표</button><button class="btn sm" id="sComic">📖 6컷 만화</button></div>
`, { okText: '◀ 홈', onOk: after });
  const sBack = () => showSettings(after);
  $('sBox').onclick = () => { sfx('click'); showBoxInfo(sBack); };
  $('sGuide').onclick = () => { sfx('click'); closeModal(); showHelp(sBack, '◀ 설정'); };
  $('sComic').onclick = () => { sfx('click'); showComic(sBack, '◀ 설정'); };
  if ($('sDelAcc')) $('sDelAcc').onclick = () => { sfx('click'); showDeleteAccount(after); };
  if ($('sPw')) $('sPw').onclick = () => { sfx('click'); showChangePassword(after); };
  const chips = (id, key, fn) => document.querySelectorAll(`#${id} button`).forEach(b => { b.onclick = () => { lsSet(key, b.dataset.v); document.querySelectorAll(`#${id} button`).forEach(x => x.classList.toggle('on', x === b)); sfx('click'); if (fn) fn(); }; });
  $('sFxMode').onclick = () => { lsSet('esd.fxMode', lsGet('esd.fxMode') === 'fancy' ? 'normal' : 'fancy'); $('sFxMode').textContent = fxModeTxt(); sfx('click'); };
  $('sFx').onclick = () => { lsSet('esd.skipFx', skipFx() ? '0' : '1'); $('sFx').textContent = skipFx() ? '⏭ 이펙트 넘기기: 켜짐' : '🎬 이펙트 넘기기: 꺼짐'; sfx('click'); };
  $('sSpeedShop').onclick = () => { sfx('click'); showSpeedShop(() => showSettings(after)); };
  chips('sHitFx', 'esd.hitFx');
  chips('sSpeed', 'esd.defSpeed');
  chips('sAuto', 'esd.defAuto');
  $('sAutoCfg').onclick = () => { sfx('click'); showAutoSettings(() => showSettings(after)); };
  $('sSnd').onclick = () => { setSound(!soundOn()); $('sSnd').textContent = soundOn() ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'; $('sVol').disabled = !soundOn(); sfx('click'); };
  $('sVol').oninput = () => setSound(true, +$('sVol').value / 100);
  $('sVol').onchange = () => sfx('merge');
}
// v2.105.2 🔑 비밀번호 변경: 현재 비밀번호 확인 + 새 비밀번호 두 번 입력
function showChangePassword(after = showHome) {
  if (!ACC) { showSettings(after); return; }
  showModal('🔑 비밀번호 변경', `<form id="pwForm" class="aform" autocomplete="off">
      <p class="tnote" style="margin:0"><b>${escHtml(ACC.nick)}</b> 계정의 비밀번호를 바꿉니다. 진행 · 기록은 그대로 유지됩니다.</p>
      <label>현재 비밀번호<input id="pwOld" type="password" autocomplete="current-password" required></label>
      <label>새 비밀번호 <small>6자 이상</small><input id="pwNew" type="password" autocomplete="new-password" minlength="6" maxlength="128" required></label>
      <label>새 비밀번호 확인<input id="pwNew2" type="password" autocomplete="new-password" minlength="6" maxlength="128" required></label>
      <p class="astat" id="pwMsg"></p>
      <button class="btn go" id="pwSubmit" type="submit">비밀번호 변경</button>
    </form>`, { noOk: true, altText: '취소', onAlt: () => showSettings(after) });
  const msg = (t, ok = false) => { $('pwMsg').textContent = t; $('pwMsg').classList.toggle('ok', ok); };
  let busy = false;
  $('pwForm').addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    const o = $('pwOld').value, n = $('pwNew').value, n2 = $('pwNew2').value;
    if (!o) return msg('현재 비밀번호를 입력하세요.');
    if (n.length < 6) return msg('새 비밀번호는 6자 이상이어야 합니다.');
    if (n !== n2) return msg('새 비밀번호 확인이 일치하지 않습니다.');
    busy = true; $('pwSubmit').disabled = true; msg('변경 중…', true);
    let r;
    try { r = await changePassword(ACC, o, n); } catch { r = { ok: false, msg: '알 수 없는 오류가 발생했습니다. 다시 시도해 주세요.' }; }
    busy = false; if ($('pwSubmit')) $('pwSubmit').disabled = false;
    if (!r.ok) return msg(r.msg);
    setAcc(r.account);
    showModal('🔑 비밀번호 변경 완료', `<p>비밀번호를 바꿨습니다. 다음 로그인부터 새 비밀번호를 사용하세요.</p>`, { okText: '확인', onOk: () => showSettings(after) });
  });
  setTimeout(() => { try { $('pwOld').focus({ preventScroll: true }); } catch { /* 무시 */ } }, 50);
}
// v2.52.0 🗑 계정 삭제 (Google Play 정책: 앱 안에서 계정 · 데이터 삭제) — 비밀번호 재확인 + '삭제' 입력
function showDeleteAccount(after = showHome) {
  if (!ACC) { showSettings(after); return; }
  const nick = ACC.nick;
  showModal('🗑 계정 삭제', `<form id="dForm" class="aform" autocomplete="off">
      <p class="tnote warn" style="margin:0">⚠ <b>${escHtml(nick)}</b> 계정을 <b>영구 삭제</b>합니다. 되돌릴 수 없습니다.</p>
      <p class="tnote" style="margin:0">서버에서 지우는 것: 로그인 계정 · 닉네임 · 🏆 탑 랭킹 · ☁ 계정 저장 · ⚔ 레이드 · 시즌 기록 · 접속 기록<br>남는 것: 이 기기의 게임 진행(게스트로 계속 플레이 가능) · 쿠폰 사용 여부(중복 사용 방지용, 닉네임 없음)</p>
      <label>비밀번호 <small>본인 확인</small>
        <input id="dPw" type="password" autocomplete="current-password" minlength="1" required></label>
      <label>확인 문구 <small>삭제 라고 입력하세요</small>
        <input id="dCfm" autocomplete="off" maxlength="4" required></label>
      <p class="astat" id="dMsg"></p>
      <button class="btn go" id="dSubmit" type="submit" style="background:var(--danger)">계정 영구 삭제</button>
    </form>`, { noOk: true, altText: '취소', onAlt: () => showSettings(after) });
  const msg = (t, ok = false) => { $('dMsg').textContent = t; $('dMsg').classList.toggle('ok', ok); };
  let busy = false;
  $('dForm').addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    if ($('dCfm').value.trim() !== '삭제') return msg("확인 문구에 '삭제'를 입력하세요.");
    if (!$('dPw').value) return msg('비밀번호를 입력하세요.');
    busy = true; $('dSubmit').disabled = true; msg('삭제 중… 창을 닫지 마세요.', true);
    let r;
    try { r = await deleteMyAccount(ACC, $('dPw').value, envDay, seasonId); } catch { r = { ok: false, msg: '알 수 없는 오류가 발생했습니다. 다시 시도해 주세요.' }; }
    busy = false; if ($('dSubmit')) $('dSubmit').disabled = false;
    if (!r.ok && !r.partial) return msg(r.msg);
    setAcc(null); PROF.cloudAt = 0; cloudChecked = false; adminCache = null; setAdminMode(false); saveProf(true);   // 부분 실패여도 이 기기에선 로그아웃 (다시 로그인해 재시도)
    showModal(r.ok ? '삭제 완료' : '일부만 삭제됨', `<p>${escHtml(r.msg)}</p><p style="color:var(--sub)">이 기기의 게임 진행은 남아 있어 게스트로 계속할 수 있습니다.${r.ok ? ' 같은 닉네임으로 다시 가입할 수도 있습니다.' : ''}</p>`, { okText: '확인', onOk: showHome });
  });
  setTimeout(() => { try { $('dPw').focus({ preventScroll: true }); } catch { /* 무시 */ } }, 50);
}
const CHEST_IMG = '<img class="chesticon" src="assets/chest.svg" alt="박스">';   // v2.61.0 보물상자 그림 통일 (슬라임 박스)
// ---------- v2.51.0 🎯 일일 퀘스트 · 📦 박스 ----------
// 하루(envDay)마다 ⚔ 레이드 3회 도전 + 🗺 챕터 3회 클리어(반복 가능) → 출석 도장 1개 · 도장 5개 = 📦 박스 1개 (홈에서 열기)
const secureRnd = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; } catch { return Math.random(); } };
function questTick(kind) {   // 진행 +1 → 화면에 보여 줄 안내 문장 (없으면 '')
  const r = questProgress(PROF, envDay(), kind, false), q = r.q;
  if (r.box) { PROF.st = sanitizeSt(PROF.st); PROF.st.qBox++; }   // v2.113.0 칭호 미션: 받은 퀘스트 박스 수
  saveProf(true); pushStats(true);
  const prog = `🎯 오늘의 퀘스트 · 🗺 챕터 ${q.chap}/${QUEST.chap}`;
  if (r.box) return `${prog}<br>🎉 오늘의 퀘스트 완료! ⭐ 이번 주 <b>${q.stamps}/${QUEST.stamps}</b> · <b>${CHEST_IMG} 박스 1개 획득</b> (홈에서 열 수 있어요)`;
  if (r.capped) return `${prog}<br>🎉 오늘의 퀘스트 완료! 이번 주 박스 ${QUEST.stamps}개를 모두 받았어요 (월요일 08:00에 초기화)`;
  return prog;
}
// 레시피 조각 n개를 하나씩 적용 (절반은 가장 많이 모은 레시피, 나머지는 무작위) · 모든 레시피를 보유했으면 육성 조각으로 (박스 · 운영자 선물 공용)
function giveRecipePieces(n) {
  const lines = [], done = []; let got = 0;
  for (let i = 0; i < n; i++) { const un = JOKES.map(j => j.key).filter(k => !ensureRecipes().includes(k)); if (!un.length) break; const rd = recipeDrop(PROF, 0, un, 0, Math.random()); got++; if (rd.complete) { PROF.recipes.push(rd.key); const j = JOKES.find(x => x.key === rd.key); done.push(`${j.label} ${j.name}`); } }
  if (got) lines.push(`📜 레시피 조각 +${got}${done.length ? ` → <b>${done.map(escHtml).join(', ')} 레시피 완성!</b>` : ''}`);
  if (got < n) { addGrow(PROF, n - got); lines.push(`📜 모든 레시피를 보유해 ⭐ 육성 조각 +${n - got}로 바뀌었습니다`); }
  return { lines, got };
}
function applyBoxReward(b) {   // 상자 보상 적용 → 안내 줄 목록
  const lines = [];
  if (b.gold) { PROF.gold += b.gold; PROF.totalGold = (PROF.totalGold || 0) + b.gold; lines.push(`💰 ${b.gold.toLocaleString()}`); }
  if (b.crystals) { PROF.crystals = (PROF.crystals || 0) + b.crystals; lines.push(`💎 다이아 ${b.crystals}`); }
  if (b.frag) { const ch = addFrags(PROF, b.frag); lines.push(`🧩 탑 조각 +${b.frag}${ch ? ` → <b>환생 기회 +${ch}</b>` : ` (${PROF.frag | 0}/10)`}`); }
  if (b.grow) lines.push(`⭐ 육성 조각 +${b.grow} (보유 ${addGrow(PROF, b.grow)})`);
  if (b.rpiece) { const r = giveRecipePieces(b.rpiece); lines.got = r.got; lines.push(...r.lines); }
  return lines;
}
// v2.62.0 박스 열기 통일: 하나 열기 · 모두 열기 모두 같은 카드 연출, 맨 아래 안내는 아이템별 합계(골드 · 다이아 · 탑 조각 · 레시피 조각)
const BOX_BATCH_MAX = 100;
const BOX_SYM = { gold: '💰', frag: '🧩', grow: '⭐', rpiece: '📜', crystals: '💎' };
async function openBoxes(want = 1) {
  const q = questState(PROF, envDay()), n = Math.min(BOX_BATCH_MAX, want, q.boxes | 0); if (n < 1) { showHome(); return; }
  q.boxes -= n;
  const base = goldBase(PROF.att, boxGoldCfg()), rolls = Array.from({ length: n }, () => rollBox(secureRnd, base));
  const agg = { gold: 0, crystals: 0, frag: 0, grow: 0, rpiece: 0 };
  for (const b of rolls) for (const k of Object.keys(agg)) agg[k] += +b[k] || 0;
  const g0 = PROF.gold, c0 = PROF.crystals || 0, lines = applyBoxReward(agg);
  recordBoxes(PROF, n, { day: envDay(), bulk: want > 1 && n > 1, gold: agg.gold, rp: lines.got | 0, legend: rolls.filter(b => (BOX_TABLE.find(r => r.id === b.id)?.w ?? 20) <= 1).length, kinds: rolls.map(b => { const r = BOX_TABLE.find(x => x.id === b.id); return { kind: r?.kind, w: r?.w ?? 20 }; }), hour: new Date(Date.now() + 9 * 36e5).getUTCHours(), pre: n + (q.boxes | 0) });   // v2.113.0 칭호 미션 기록
  saveProf(true); pushCloud(true); pushStats(true);   // 결과를 먼저 저장 (새로고침으로 다시 뽑을 수 없게)
  const extra = lines.filter(l => l.includes('→') || l.includes('바뀌었습니다'));   // 👑 칭호 줄 포함   // 환생 기회 · 레시피 완성 · 레시피 모두 보유
  const total = `💰 골드 <b>${(PROF.gold - g0).toLocaleString()}</b> · 💎 다이아 <b>${(PROF.crystals || 0) - c0}</b> · 🧩 탑 조각 <b>${agg.frag}</b>개 · ⭐ 육성 조각 <b>${agg.grow}</b>개 · 📜 레시피 조각 <b>${lines.got | 0}</b>개`;
  const summary = `박스 ${n}개 합계<br>${total}${extra.length ? `<br><small>${extra.join('<br>')}</small>` : ''}`;
  const items = rolls.map(b => { const row = BOX_TABLE.find(r => r.id === b.id); return { symbol: BOX_SYM[row?.kind] || '🎁', label: b.label.replace(/^[^\s]+\s/, ''), w: row?.w ?? 20 }; });
  if (skipFx()) {   // ⚙ 설정 '이펙트 넘기기': 연출 없이 합계만
    sfx('win'); const more = questState(PROF, envDay()).boxes;
    showModal(`박스 ${n}개 열기`, `<p class="grantlist boxsum">${summary}</p>${more ? `<p style="color:var(--sub)">남은 박스 ${more}개</p>` : ''}`, { okText: '확인', onOk: showHome });
    return;
  }
  let rang = 0; try { await playChestBatch(items, { summary, onReveal: () => { if (rang++ < 12) sfx('win'); } }); PROF.st = sanitizeSt(PROF.st); PROF.st.boxWatch += n; saveProf(true); } catch { sfx('win'); }   // v2.115.2 칭호 미션: 연출을 끝까지 본 횟수
  showHome();
}
// v2.130.0 📦 박스 열기 화면: 홈 오른쪽 위 퀘스트 버튼 → 1개 · 10개 · 모두 열기 (한 번에 최대 BOX_BATCH_MAX개)
function showBoxOpen() {
  const q = questState(PROF, envDay()), n = q.boxes | 0, all = Math.min(BOX_BATCH_MAX, n);
  const btns = n > 0 ? `<div class="boxopen">
      <button class="btn" id="bxOne">1개 열기</button>
      ${n >= 10 ? '<button class="btn" id="bxTen">10개 열기</button>' : ''}
      ${n > 1 ? `<button class="btn primary" id="bxAll">모두 열기 (${all}개)</button>` : ''}
    </div>${n > BOX_BATCH_MAX ? `<p style="color:var(--sub);font-size:12px;text-align:center">한 번에 최대 ${BOX_BATCH_MAX}개까지 열 수 있습니다.</p>` : ''}`
    : `<p style="text-align:center;color:var(--sub)">열 수 있는 박스가 없습니다.<br>챕터를 하루 ${QUEST.chap}회 클리어하면 ⭐ 1개 = 박스 1개를 받습니다.</p>`;
  showModal('📦 박스 열기', `<div class="boxhead"><span class="bi">${CHEST_IMG}</span><b>보유 박스 ${n}개</b><small>⭐ 이번 주 별 ${q.stamps}/${QUEST.stamps}</small></div>${btns}`, { okText: '◀ 홈', onOk: showHome });
  const go = k => { closeModal(); openBoxes(k); };
  if ($('bxOne')) $('bxOne').onclick = () => go(1);
  if ($('bxTen')) $('bxTen').onclick = () => go(10);
  if ($('bxAll')) $('bxAll').onclick = () => go(BOX_BATCH_MAX);
}
// 박스 확률표: 종류(묶음) · 내용 · 확률 — 열을 맞춘 표
function boxOddsHtml() {
  const KIND = { gold: ['💰', '골드'], frag: ['🧩', '탑 조각'], grow: ['⭐', '육성 조각'], rpiece: ['📜', '레시피 조각'], crystals: ['💎', '다이아'] };
  const detail = r => (r.kind === 'gold' ? `${r.mul === 5 ? '소' : r.mul === 10 ? '중' : '대박'} · 기본 ×${r.mul}` : `+${r.n}${r.kind === 'frag' && r.n >= 10 ? ' (환생 기회 1회)' : ''}`);
  const groups = [...new Set(BOX_TABLE.map(r => r.kind))];
  const rows = groups.map(k => { const rs = BOX_TABLE.filter(r => r.kind === k), sum = rs.reduce((a, r) => a + r.w, 0);
    return rs.map((r, i) => `<tr${i === 0 ? ' class="g1"' : ''}>${i === 0 ? `<th rowspan="${rs.length}" scope="rowgroup"><span>${KIND[k][0]}</span> ${KIND[k][1]}<small>합계 ${sum}%</small></th>` : ''}<td>${detail(r)}</td><td class="p">${r.w}%</td></tr>`).join(''); }).join('');
  return `<table class="odds"><thead><tr><th>종류</th><th>내용</th><th class="p">확률</th></tr></thead><tbody>${rows}</tbody></table>`;
}
// v2.108.0 박스 확률 · 규칙 (⚙ 설정 → 도움말)
function showBoxInfo(after = showHome) {
  const small = SMALL_BOX_TABLE.map(r => `${r.kind === 'gold' ? `${r.label} (기본 ×${r.mul})` : r.label} ${r.w}%`).join(' · ');
  showModal('📊 박스 확률 · 규칙', `${boxOddsHtml()}
    <p class="boxnote"><b>📦 작은 박스</b> (⏩ 빠른 등반 도착 시 무료 구간 ${CLIMB_BOX.every}층마다 1개, 하루 ${CLIMB_BOX.perDay}개 · 바로 열림): ${small}</p>
    <p class="boxnote">챕터를 하루 ${QUEST.chap}회 클리어(같은 챕터 반복 가능)하면 하루 별 1개 = 박스 1개 (한 주에 최대 ${QUEST.stamps}개, 별은 월요일 08:00에 초기화되고 받은 박스는 열 때까지 유지). 🧩 탑 조각 10개 = 환생 기회 1회 · 📜 레시피 조각의 절반은 가장 많이 모은 레시피, 나머지는 무작위 · ⭐ 육성 조각은 어떤 비밀 슬라임이든 등급을 올릴 때 사용</p>`, { okText: '◀ 설정', onOk: after });
}
// v2.108.0 📅 이달의 출석 카드 (오늘의 퀘스트 위) → 누르면 출석 페이지
function attCardHtml() {
  const a = attMonth(), dt = attDateOf(envDay()), last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate(), can = attClaimable().length;
  return `<button class="attcard${can ? ' can' : ''}" id="hAtt"><b>📅 이달의 출석</b><span>${a.days.length}/${last}일${can ? ` · 🎁 받을 보상 ${can}개` : ''}</span><em>›</em></button>`;
}
function questCardHtml() {
  const q = questState(PROF, envDay());
  const stamps = Array.from({ length: QUEST.stamps }, (_, i) => `<i class="${i < q.stamps ? 'on' : ''}">${i < q.stamps ? '★' : '☆'}</i>`).join('');
  return `<div class="questcard"><div class="qhead"><b>🎯 오늘의 퀘스트</b><span class="${q.done ? 'ok' : ''}">${q.done ? '✅ 오늘 완료' : '진행 중'}</span></div>
    <div class="qrow"><span class="${q.chap >= QUEST.chap ? 'ok' : ''}">🗺 챕터 클리어 <b>${q.chap}/${QUEST.chap}</b></span></div>
    <div class="qstamps">${stamps}</div></div>`;   // v2.130.0 안내문 · 열기 버튼 제거 (박스는 홈 오른쪽 위 📦 퀘스트 버튼에서 연다)
}
function titleCtx() {
  let pct = 0; try { const n = CODEX_KEYS().size; pct = n ? Math.floor(((PROF.codex || []).length / n) * 100) : 0; } catch { /* 도감 미준비 */ }
  return { chapters: chaptersCleared(), codexPct: pct, qTotal: questState(PROF, envDay()).total | 0 };
}
// v2.113.0 칭호 미션 달성 검사 → 새 칭호는 홈에서 한 번 안내
function runTitleCheck() {
  let r = []; try { r = checkTitleMissions(PROF, titleCtx(), titleLv, setTitleLv); } catch { return; }
  if (!r.length) return;
  PROF.titleNew = [...(Array.isArray(PROF.titleNew) ? PROF.titleNew : []), ...r.map(x => ({ id: x.id, lv: x.lv, up: x.prev > 0 }))].slice(-40);
  saveProf(true); pushCloud(true); pushStats(true);
}
function showHome() {
  if (ui.fa) faClear();   // v2.191.0 홈으로 나가면 풀오토 끝
  ui.inGame = false; document.body.classList.remove('ingame');
  runTitleCheck();
  if ((PROF.emRefund | 0) > 0) {   // v2.113.0 에메랄드 → 💎 환급 안내 (한 번)
    const n = PROF.emRefund | 0; PROF.emRefund = 0; saveProf(true); pushCloud(true); pushStats(true);
    showModal('💚 에메랄드 환급', `<p>에메랄드 칭호 뽑기가 종료되어 보유하던 에메랄드 <b>${n}개</b>를 <b>💎 다이아 ${n * EM_REFUND_DIA}</b>로 바꿔 드렸습니다.</p><p style="color:var(--sub)">칭호는 이제 칭호 이름에 맞는 미션을 달성하면 얻습니다. (계정 → 칭호 보관함)</p>`, { okText: '확인', onOk: showHome });
    return;
  }
  if (Array.isArray(PROF.titleNew) && PROF.titleNew.length) {   // v2.113.0 칭호 획득 안내
    const list = PROF.titleNew; PROF.titleNew = []; saveProf(true); pushStats(true); sfx('win');
    showModal('👑 칭호 획득', `<p class="grantlist"><b>${list.slice(0, 8).map(x => `${escHtml(titleName(x.id, x.lv))}${x.up ? ' 단계 상승' : ''}`).join('<br>')}</b>${list.length > 8 ? `<br>외 ${list.length - 8}개` : ''}</p><p style="color:var(--sub)">메가 슬라임 공격 · 체력 +${Math.round(EMERALD_STEP * 100)}% (칭호 1단계당 · 합계 최대 +${Math.round(EMERALD_MAX * 100)}%) · 계정 → 칭호 보관함에서 장착</p>`, { okText: '확인', onOk: showHome });
    return;
  }
  if (Array.isArray(PROF.slimeTrNew) && PROF.slimeTrNew.length) {   // v2.73.0 🎰 슬라임 특성 소급 안내 (한 번)
    const got = PROF.slimeTrNew; delete PROF.slimeTrNew; saveProf(true); pushStats(true);
    showModal('🎰 슬라임 특성 강화', `<p>메가 강화 <b>Lv${TRAIT_FROM} 이상</b>에 성공했던 단계만큼 슬라임 고유 특성을 강화했습니다.</p><p class="grantlist"><b>${got.map(g => `${escHtml(g.name)} 고유 능력 +${Math.round(SLIME_TR_STEP * 100)}%`).join('<br>')}</b></p><p style="color:var(--sub)">⬆ 강화 → 연구 탭 특성 강화에서 확인할 수 있습니다.</p>`, { okText: '확인', onOk: showHome });
    return;
  }
  if (Array.isArray(PROF.megaTrFixNew) && PROF.megaTrFixNew.length) {   // v2.166.2 🎁 메가 강화 효과 소급 안내 (한 번)
    const got = PROF.megaTrFixNew; delete PROF.megaTrFixNew; saveProf(true); pushCloud(true); pushStats(true); sfx('win');
    showModal('🎁 메가 강화 효과 지급', `<p>메가 강화에 성공했지만 받지 못했던 <b>슬라임 고유 효과</b>를 드립니다.</p>${got.slice(0, 6).map(g => `<div class="mutr"><img src="assets/slime_${escHtml(g.key)}.png" alt="" data-hide-on-error><div><b>${escHtml(g.name)}</b><span>${escHtml(g.effect || '고유 능력')} <b>+${g.from | 0}% → +${g.to | 0}%</b></span></div></div>`).join('')}${got.length > 6 ? `<p>외 ${got.length - 6}종</p>` : ''}<p style="color:var(--sub)">강화 → 연구 → 🎯 특성에서 확인할 수 있습니다.</p>`, { okText: '받기', onOk: showHome });
    return;
  }
  if ((PROF.megaTrOwe | 0) > 0 && !ui.oweSeen && megaTarget(PROF).why !== 'all') {   // v2.166.3 🎁 접속마다 한 번 안내, 받는 곳은 연구 탭
    ui.oweSeen = true;
    showModal('🎁 받을 특성이 있습니다', `<p>메가 강화에 성공했지만 받지 못했던 <b>슬라임 고유 효과 ${PROF.megaTrOwe | 0}레벨</b>을 드립니다.</p><p>강화 → 연구 → 🎯 특성에서 <b>원하는 슬라임을 고른 뒤</b> 받을 수 있습니다.</p>`, { okText: '받으러 가기', onOk: () => { resTab = 'fx'; showUpgrades('res', showHome); }, altText: '나중에', onAlt: showHome });
    return;
  }
  if (PROF.t50Retro > 0 && !PROF.t50RetroSeen) {   // v2.70.1 소급 지급 안내 (한 번)
    PROF.t50RetroSeen = true; saveProf(true); pushStats(true);
    showModal('👑 칭호 지급', `<p>무한의 탑 <b>50층 이상</b> 기록을 가진 플레이어에게 칭호를 드립니다.</p><p class="grantlist"><b>🗼 탑 50층 돌파자</b></p><p style="color:var(--sub)">메가 슬라임 공격 · 체력 +${Math.round(EMERALD_STEP * 100)}% (칭호 합계 최대 +30%) · 홈 아이디를 누르면 칭호 보관함</p>`, { okText: '받기', onOk: showHome });
    return;
  }
  const open = unlocked(), towerOpen = towerUnlocked(), raidOn = raidUnlocked(), cleared = chaptersCleared();
  const sv = savedInfo();
  const resume = sv ? `<button class="bigbtn resume" id="hResume"><b>▶ 이어하기</b><span>${saveLabel(sv)} · 일시정지 저장 상태 · 💰${PAUSE_COST.toLocaleString()}</span></button>` : '';
  const num = v => (v >= 1e7 ? fmt(v) : Math.floor(v).toLocaleString());
  const wallet = `<div class="wallet"><span title="골드">💰 <b>${num(PROF.gold)}</b></span><span title="원소 결정 · 누르면 연구" id="wCrys" class="tap">💎 <b>${fmt(PROF.crystals)}</b></span><span id="wStone" class="tap" title="현자의 돌 보유 ${stonesLeft(PROF)}개 (누르면 환생): 슬라임 공격 +${Math.round(STONE_ATK * 100 * stonesLeft(PROF))}% · 체력 +${Math.round(STONE_HP.v * 100 * stonesLeft(PROF))}% · 골드 획득 +${Math.round(STONE_GOLD * 100 * stonesLeft(PROF))}%">🔮 <b>${fmt(stonesLeft(PROF))}</b>${PROF.preChance ? `<small class="frag" title="탑 조각 환생 기회">🧩${PROF.preChance}</small>` : ''}</span></div>`;
  const notice = noticeOn() ? `<div class="notice">📢 ${escHtml(CONF.notice.text)}</div>` : '';   // v2.34.0 운영 공지
  // v2.116.0 🏠 홈 개편(A안): 대표 슬라임 허브 — 버튼 id · 동작은 그대로
  const who = ACC
    ? `<button class="who" id="hTitles" title="계정 · 칭호">👤 <b>${escHtml(myName())}</b>${titleTag() || '<small>👑 칭호</small>'}</button><button class="lnk" id="hLogout">로그아웃</button>`
    : `<button class="who" id="hTitles" title="계정 · 칭호">👤 게스트${titleTag() || ''}</button><button class="lnk" id="hLogin">로그인 · 가입</button>`;
  const q = questState(PROF, envDay()), canAtt = attClaimable().length, mailN = (PROF.mail || []).length;
  const tg = PROF.slimeTarget, trN = tg ? (PROF.slimeTr || {})[tg] | 0 : 0; ensureRecipes();
  const heroKey = tg || (PROF.deck && PROF.deck[0]) || 'FIRE';
  const chNow = CHAPTERS[Math.max(0, Math.min(CHAPTERS.length, open) - 1)];
  const raidTag = raidOn ? (raidOpenFor() ? `${raidLeftText()}/${isAdminNow() ? '∞' : CFG.RAID_PER_DAY}` : '🌙') : '🔒';
  showModal('Element Slime Defense', `<div class="hub">
    <div class="hubtop"><div class="hwho">${who}</div>${wallet}</div>${notice}
    <div class="hubmid">
      <div class="hside">
        <button class="hib" id="hAtt"><span class="ic">📅</span><small>출석</small>${canAtt ? `<i>${canAtt}</i>` : ''}</button>
        <button class="hib" id="hQBtn"><span class="ic">${CHEST_IMG}</span><small>퀘스트</small>${q.boxes ? `<i>${q.boxes}</i>` : ''}</button>
        <button class="hib" id="hMail"><span class="ic">📮</span><small>우체통</small>${mailN ? `<i>${mailN}</i>` : ''}</button>
      </div>
      <button class="hhero" id="hHero" aria-label="육성할 슬라임 선택"><img src="assets/slime_${escHtml(heroKey)}.png" alt="" data-hide-on-error>
        <span class="plate"><b>${tg ? `${escHtml(traitName(tg))} <em>${isJokeKey(tg) ? `${gradeTxt(gradeStep(PROF, tg))} · ` : ''}고유 능력 +${Math.round(SLIME_TR_STEP * 100 * trN)}%</em>` : '육성 중인 슬라임 없음'}</b><span>${tg ? '🎯 특성 대상 · 누르면 변경' : '🎯 누르면 키울 슬라임을 고를 수 있어요'} · 🌀 메가 Lv${megaUpLv(PROF)}</span></span></button>
    </div>
    ${resume}
    <div class="hdock">
      <button class="hcta" id="hChap"><b>▶ 챕터 도전</b><small>${chNow ? `챕터 ${chNow.id} · ${escHtml(chNow.name)}` : ''} · ${cleared}/${CHAPTERS.length} 클리어</small></button>
      <div class="hgates">
        <button class="hgate" id="hTower"><span class="ic">♾</span><b>무한의 탑</b><small>${towerOpen && towerLocked() ? '🔒 05시 시즌 시작' : towerOpen ? (liveTs() ? `시즌 ${tsGet(PROF, liveTs()).best}F` : `${PROF.towerBest}F`) : '🔒 챕터 ' + TOWER_UNLOCK_CH}</small></button>
        <button class="hgate" id="hRaid"><span class="ic">⚔</span><b>보스 레이드</b><small>${raidTag}</small></button>
        <button class="hgate" id="hIntro"><span class="ic">🌱</span><b>입문 코스</b><small>${introDone()}/${INTRO_STAGES.length}</small></button>
      </div>
      <div class="htabs"><button id="hUpg">⬆ 강화</button><button id="hCodex">📚 도감</button><button id="hSet">⚙ 설정</button></div>
    </div>
    <div class="hmore">
      ${burnEventOn() ? `<div class="evtbanner">🔥 <b>버닝 보너스 ${burnEventTimes()}배 이벤트</b> · 챕터 승리 시 탑 최고 층 × 💰${burnBonusPerFloor().toLocaleString()} × 버닝 단계 <small>~ ${fmtWhen(burnConfig().end)}</small></div>` : ''}
      <div class="hrow"><button class="btn" id="hStory">📖 스토리</button><button class="btn" id="hCoupon">🎁 쿠폰</button><button class="btn" id="hNotes">📢 업데이트 <small>${LATEST_NOTE}</small></button></div>
    </div></div>`, { noOk: true, full: true });
  $('modal').classList.add('hubmode');   // 홈 전용 배경 (showModal 이 다른 화면을 열 때 지움)
  $('hQBtn').onclick = () => { closeModal(); showBoxOpen(); };
  $('hHero').onclick = () => openSheet('fx', () => { closeModal(); showHome(); });
  $('hAtt').onclick = () => { closeModal(); showAttendance(showHome); };   // v2.108.0
  $('hMail').onclick = () => { closeModal(); showMail(showHome); };
  $('hIntro').onclick = () => { closeModal(); showIntro(); };
  $('hChap').onclick = () => { closeModal(); showChapterSelect(); };
    $('wCrys').onclick = () => { closeModal(); showUpgrades('res', showHome); };   // v2.38.0 💎 → 강화 · 연구
  $('wStone').onclick = () => { closeModal(); showUpgrades('pre', showHome); };  // v2.38.0 🔮 → 강화 · 환생
  $('hTower').onclick = () => { closeModal(); showTower(); };
  $('hRaid').onclick = () => { closeModal(); showRaid(); };   // 잠겨 있어도 순위는 볼 수 있음 (도전은 챕터 3 클리어 후)
  if ($('hResume')) $('hResume').onclick = () => { closeModal(); resumeSaved(); };
  $('hUpg').onclick = () => { closeModal(); showUpgrades('up', showHome); };
  $('hSet').onclick = () => { closeModal(); showSettings(showHome); };   // v2.46.0 ⚙ 설정 (소리)
  $('hStory').onclick = () => { closeModal(); showStory(showHome); };
  $('hCodex').onclick = () => { closeModal(); showCodex(showHome); };
  $('hCoupon').onclick = () => { closeModal(); showCoupon(); };
  $('hNotes').onclick = () => { closeModal(); showNotes(showHome); };
  // 관리자 계정이면 관리자 페이지(쿠폰 관리) 링크 표시
  if (ACC) checkAdmin().then(ok => {
    if (!ok || !$('hNotes') || $('hAdmin')) return;
    const a = document.createElement('a'); a.id = 'hAdmin'; a.className = 'btn adminbtn'; a.href = 'admin.html'; a.textContent = '🛠 운영자 페이지';
    $('hNotes').parentElement.after(a);
  });
  $('hTitles').onclick = () => { closeModal(); showTitles(showHome); };
  if ($('hLogin')) $('hLogin').onclick = () => { closeModal(); showAccount('login', showHome); };
  if ($('hLogout')) $('hLogout').onclick = () => { closeModal(); showModal('로그아웃', `<p><b>${escHtml(ACC.nick)}</b> 계정에서 로그아웃할까요?</p><p style="color:var(--sub)">게임 진행 데이터는 이 기기와 계정(☁)에 모두 남습니다.</p>`, { okText: '로그아웃', onOk: () => { setAcc(null); PROF.cloudAt = 0; cloudChecked = false; saveProf(true); ui.msg = '로그아웃했습니다.'; showHome(); }, altText: '취소', onAlt: showHome }); };
}

// v2.68.0 👑 칭호 보관함: 모은 칭호 · 얻는 방법 · 대표 칭호 장착 (효과는 장착과 무관하게 모은 단계 합계)
// v2.86.0 📅 월간 출석: 접속한 날 기준 (레이드와 무관) · 5일마다 보상 · 매달 1일 초기화
const ATT_REWARDS = { 5: { gold: 10 }, 10: { gold: 20, boxes: 1 }, 15: { boxes: 1, dia: 2 }, 20: { boxes: 2, dia: 3 }, 25: { boxes: 2, dia: 4 }, 30: { boxes: 3, dia: 6 } };
const attDateOf = d => new Date(d * 86400000);
const attMonthKey = d => attDateOf(d).getUTCFullYear() * 100 + attDateOf(d).getUTCMonth() + 1;
function attMonth() { const m = attMonthKey(envDay()); if (!PROF.attM || PROF.attM.m !== m) PROF.attM = { m, days: [], claimed: [] }; return PROF.attM; }
function markAtt() { const a = attMonth(), d = envDay(); if (!a.days.includes(d)) { a.days.push(d); saveProf(true); } }
const attGold = r => (r.gold ? r.gold * goldBase(PROF.att, boxGoldCfg()) : 0);
const attRewardTxt = r => [r.gold ? `💰 ${attGold(r).toLocaleString()}` : '', r.boxes ? `${CHEST_IMG} ${r.boxes}` : '', r.dia ? `💎 ${r.dia}` : ''].filter(Boolean).join(' · ');
const attClaimable = () => { const a = attMonth(); return Object.keys(ATT_REWARDS).map(Number).filter(n => a.days.length >= n && !a.claimed.includes(n)); };
function claimAtt(n) {
  const a = attMonth(), r = ATT_REWARDS[n];
  if (!r || a.days.length < n || a.claimed.includes(n)) return false;
  a.claimed.push(n);
  if (r.gold) PROF.gold += attGold(r);
  if (r.boxes) questState(PROF, envDay()).boxes += r.boxes;
  if (r.dia) PROF.crystals += r.dia;
  saveProf(true); pushCloud(true); sfx('win'); return true;
}
function attHtml() {
  const a = attMonth(), today = envDay(), dt = attDateOf(today), dom = dt.getUTCDate(), first = today - (dom - 1);
  const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = []; for (let i = 0; i < last; i++) { const d = first + i, on = a.days.includes(d);
    cells.push(`<div class="att ${on ? 'on' : d > today ? 'fut' : d === today ? 'today' : 'miss'}${d === today ? ' now' : ''}"><small>${i + 1}</small><b>${on ? '✅' : d > today ? '·' : d === today ? '⏳' : '–'}</b></div>`); }
  const chips = Object.keys(ATT_REWARDS).map(Number).map(n => { const r = ATT_REWARDS[n], done = a.claimed.includes(n), can = a.days.length >= n && !done;
    return `<button type="button" class="attchip${done ? ' done' : can ? ' can' : ''}" data-attclaim="${n}"${can ? '' : ' disabled'}><b>${n}일</b><small>${attRewardTxt(r)}</small><span>${done ? '✔ 받음' : can ? '받기' : `${n - a.days.length}일 남음`}</span></button>`; }).join('');
  return `<div class="attbox"><h4 class="ttlh">📅 이번 달 출석 <small>${a.days.length}/${last}일 · 5일마다 보상 · 매달 1일 초기화</small></h4><div class="attgrid">${cells.join('')}</div><div class="attchips">${chips}</div></div>`;
}
// v2.109.0 📅 이달의 출석 전용 페이지 (계정 · 칭호 페이지에서 분리)
function showAttendance(after = showHome) {
  showModal('📅 이달의 출석', attHtml(), { okText: '닫기', onOk: after });
  document.querySelectorAll('[data-attclaim]').forEach(b => { b.onclick = () => { const n = +b.dataset.attclaim; if (claimAtt(n)) { ui.msg = `📅 ${n}일 출석 보상: ${attRewardTxt(ATT_REWARDS[n])}`; ui.msgAt = performance.now(); closeModal(); showAttendance(after); } }; });
}
// v2.110.0 ☁ 계정 동기화: 수동 저장 · 불러오기 (먼저 서버와 이 기기를 비교해 보여 주고, 확인해야 덮어씀)
async function showCloudManual(kind, after) {
  if (!ACC) return;
  ui.msg = '☁ 계정 확인 중…'; ui.msgAt = performance.now();
  let r; try { r = await loadCloud(ACC); } catch { r = { ok: false, msg: '네트워크 오류' }; }
  if (r.account) setAcc({ ...ACC, ...r.account });
  const back = () => showTitles(after);
  if (!r.ok) { showModal('☁ 계정 동기화', `<p>서버에 연결하지 못했습니다.</p><p style="color:var(--sub)">${escHtml(r.msg || '잠시 뒤 다시 시도해 주세요.')}</p>`, { okText: '확인', onOk: back }); return; }
  const cmp = `<div class="cloudcmp"><div><b>☁ 계정</b><span>${r.empty ? '저장된 진행 없음' : progressText(r.data?.prof)}</span><small>${r.empty ? '-' : `저장 ${timeText(r.at)}`}</small></div>
    <div><b>📱 이 기기</b><span>${progressText(PROF)}</span><small>마지막 ${timeText(PROF.lastSeen || 0)}</small></div></div>`;
  if (kind === 'load') {
    if (r.empty) { showModal('☁ 불러오기', '<p>계정에 저장된 진행이 아직 없습니다. 먼저 저장해 주세요.</p>', { okText: '확인', onOk: back }); return; }
    showModal('☁ 계정 → 이 기기 불러오기', `${cmp}<p style="color:var(--sub);font-size:12px">이 기기의 진행이 계정 진행으로 <b>바뀝니다</b>. 일시정지한 판은 이 기기에만 남습니다.</p>`,
      { okText: '⬇ 불러오기', onOk: () => { cloudChecked = true; applyCloud(r.data, r.at); ui.msg = '☁ 계정 진행을 불러왔습니다.'; showTitles(after); }, altText: '취소', onAlt: back });
    return;
  }
  const ahead = !r.empty && cloudAhead(PROF, r.data?.prof);
  if (ahead && blankProgress(PROF)) { showModal('☁ 이 기기 → 계정 저장', `${cmp}<p>이 기기에는 아직 플레이 기록이 없어 저장할 수 없습니다. <b>⬇ 불러오기</b>로 계정 진행을 가져오세요.</p>`, { okText: '확인', onOk: back }); return; }
  const save = async () => { cloudChecked = true; const before = PROF.cloudAt | 0; await pushCloud(true); ui.msg = (PROF.cloudAt | 0) !== before ? `☁ 저장했습니다 (${timeText(PROF.cloudAt)})` : '☁ 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'; ui.msgAt = performance.now(); showTitles(after); };
  showModal('☁ 이 기기 → 계정 저장', `${cmp}<p style="color:var(--sub);font-size:12px">${r.empty ? '' : '계정에 저장된 진행이 이 기기 진행으로 <b>덮어써집니다</b>. 다른 기기에서 더 진행했다면 먼저 불러오기를 하세요.'}</p>`,
    { okText: '⬆ 저장', onOk: ahead ? () => showLoseCloud(r, save, back) : save, altText: '취소', onAlt: back });
}
function showTitles(after = showHome, got = null) {
  const cnt = titleEffCount(PROF), bonus = Math.round(emeraldBonus(PROF) * 100), cap = Math.round(EMERALD_MAX * 100), ctx = titleCtx();
  const row = t => {
    const lv = titleLv(PROF, t.id), on = PROF.titleOn === t.id, m = MISSIONS[t.id], c = titleCnt(PROF, t.id);
    let sub = escHtml(t.how);
    if (t.cycle && c) sub += ` · 누적 <b>${c}</b>회`;
    if (m) { const v = statValue(PROF, m.stat, ctx), nx = m.goals[lv]; sub += nx ? ` · 진행 <b>${v.toLocaleString()}</b> / ${nx.toLocaleString()}${m.unit}` : ' · 최고 단계 달성'; }
    return `<div class="ttlrow${lv ? '' : ' lock'}${on ? ' on' : ''}${got && got.id === t.id ? ' new' : ''}"><span class="ic">${lv ? t.icon : '🔒'}</span><span class="tx"><b>${escHtml(lv ? titleName(t.id, lv) : t.name)}</b><small>${sub}</small></span>${lv ? (on ? '<span class="eq">장착 중</span>' : `<button class="btn sm" data-ttl="${t.id}">장착</button>`) : ''}</div>`;
  };
  const owned = TITLES.filter(t => titleLv(PROF, t.id)), rcp = ensureRecipes() || [], pend = MISSION_TITLES.filter(t => titleLv(PROF, t.id) < TITLE_MAX_LV && !owned.includes(t));
  const hid = pend.filter(t => isSecretHidden(t.id, rcp)), todo = pend.filter(t => !hid.includes(t));   // 레시피를 모르는 비밀 슬라임 미션은 숨김
  const wait = RANDOM_TITLES.filter(t => !t.hidden && !MISSIONS[t.id] && !titleLv(PROF, t.id)).length;
  const gotLine = got ? `<p class="ttlgot">🎉 <b>${escHtml(got.name)}</b> ${got.first ? '획득!' : '단계 상승!'}</p>` : '';
  const recN = (ensureRecipes() || []).length, cl = chaptersCleared();
  const prog = `<div class="progbox"><div><small>🗺 챕터 클리어</small><b>${cl}/${CHAPTERS.length}</b></div><div><small>♾ 탑 최고</small><b>${PROF.towerBest | 0}층</b></div><div><small>🔮 환생</small><b>${PROF.prestiges | 0}회</b></div><div><small>🌀 메가 강화</small><b>Lv${megaUpLv(PROF)}</b></div><div><small>🧪 보유 레시피</small><b>${recN}개</b></div></div>`;
  const sync = ACC
    ? `<h4 class="ttlh">☁ 계정 동기화</h4><p class="ttlsum">마지막 동기화 <b>${timeText(PROF.cloudAt)}</b> <small>(진행은 자동으로도 저장됩니다)</small></p><div class="sndrow"><button class="btn sm" id="tCloudSave">⬆ 지금 저장</button><button class="btn sm" id="tCloudLoad">⬇ 불러오기</button></div>`
    : `<h4 class="ttlh">☁ 계정 동기화</h4><p class="ttlsum">로그인하면 기기를 바꿔도 진행을 이어서 할 수 있어요.</p><div class="sndrow"><button class="btn sm" id="tLogin">로그인 · 가입</button></div>`;
  showModal('👑 계정', `${accHead()}<h4 class="ttlh">🃏 내 슬라임 덱 <small>${(PROF.deck || []).length}종</small></h4><div class="mydeck">${deckChips(PROF.deck)}<button class="btn sm" id="tDeck">덱 변경</button></div><h4 class="ttlh">📈 진행 현황</h4>${prog}${sync}${gotLine}<details class="ttlfold"${got ? ' open' : ''}><summary>👑 칭호 보관함 <small>효과 ${cnt}단계 · 공격·체력 +${bonus}%</small></summary><p class="ttlsum">효과 칭호 <b>${cnt}</b>단계 · 메가 슬라임 공격 · 체력 <b>+${bonus}%</b> <small>(1단계당 +${Math.round(EMERALD_STEP * 100)}% · 같은 칭호는 Ⅲ(+${Math.round(EMERALD_STEP * 300)}%)까지 · 합계 최대 +${cap}%)</small></p>
    <h4 class="ttlh">보유 칭호 <small>${owned.length}</small></h4>
    <div class="ttllist">${owned.length ? owned.map(row).join('') : '<p style="color:var(--sub);font-size:13px;margin:0">아직 칭호가 없습니다. 아래 미션을 달성해 보세요.</p>'}</div>
    <h4 class="ttlh">도전 중인 미션 <small>${todo.length}</small></h4>
    <div class="ttllist">${todo.map(row).join('')}${hid.length ? `<div class="ttlrow lock"><span class="ic">🔒</span><span class="tx"><b>비밀 미션 ${hid.length}종</b><small>비밀 슬라임의 레시피를 얻으면 미션이 공개됩니다</small></span></div>` : ''}</div>
    <p style="color:var(--sub);font-size:12px">${wait ? `🔒 준비 중인 칭호 ${wait}종은 이후 업데이트에서 미션이 열립니다. ` : ''}칭호는 미션을 달성하면 자동으로 받고, 미션 수치를 더 채우면 Ⅱ · Ⅲ 단계로 오릅니다. 챕터 10 · 탑 50층 · 100층 칭호는 환생 회차마다 누적 1회씩 쌓이며 3회째에 Ⅲ이 됩니다. 장착한 칭호는 홈 아이디 옆에 표시되고, 효과는 장착과 관계없이 모은 단계 합계로 적용됩니다.</p></details>`, { okText: '닫기', onOk: after });
  if ($('tName')) $('tName').onclick = () => showNameForm(() => showTitles(after));
  if ($('tCard')) $('tCard').onclick = () => openCard(ACC ? ACC.uid : '', ACC?.nick || '게스트');
  if ($('tDeck')) $('tDeck').onclick = () => { closeModal(); showDeck({ okText: '저장', onConfirm: () => showTitles(after), cancelText: '◀ 계정', onCancel: () => showTitles(after) }); };
  if ($('tCloudSave')) $('tCloudSave').onclick = () => showCloudManual('save', after);
  if ($('tCloudLoad')) $('tCloudLoad').onclick = () => showCloudManual('load', after);
  if ($('tLogin')) $('tLogin').onclick = () => { closeModal(); showAccount('login', showHome); };
  document.querySelectorAll('[data-ttl]').forEach(b => { b.onclick = () => { PROF.titleOn = b.dataset.ttl; saveProf(true); pushStats(true); closeModal(); showTitles(after); }; });
}

// 쿠폰: 관리자가 만든 코드를 입력하면 보상 지급 (계정당 1회)
function showCoupon() {
  if (!ACC) {
    showModal('🎁 쿠폰', '<p>쿠폰은 계정당 한 번씩 받을 수 있어 <b>로그인</b>이 필요합니다.</p>', { okText: '로그인 · 가입', onOk: () => showAccount('login', showCoupon), altText: '◀ 홈', onAlt: showHome });
    return;
  }
  showModal('🎁 쿠폰', `<form id="cForm" class="aform">
      <label>쿠폰 코드 <small>영문·숫자, 대소문자 구분 없음</small>
        <input id="cCode" maxlength="${CODE_MAX + 4}" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>
      <p class="astat" id="cMsg"></p>
      <button class="btn go" id="cSubmit" type="submit">보상 받기</button>
    </form>`, { noOk: true, altText: '◀ 홈', onAlt: showHome });
  let busy = false;
  $('cForm').addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    busy = true; $('cSubmit').disabled = true; $('cMsg').classList.add('ok'); $('cMsg').textContent = '확인 중…';
    const r = await redeemCode(ACC, $('cCode').value);
    busy = false; if ($('cSubmit')) $('cSubmit').disabled = false;
    if (r.account) setAcc({ ...ACC, ...r.account });
    if (r.expired) setAcc(null);
    if (!r.ok) { if ($('cMsg')) { $('cMsg').classList.remove('ok'); $('cMsg').textContent = r.msg; } return; }
    PROF.gold += r.reward.gold; PROF.totalGold += r.reward.gold; PROF.crystals += r.reward.crystals; PROF.stones += r.reward.stones;
    if (r.reward.boxes) questState(PROF, envDay()).boxes += r.reward.boxes;   // v2.56.0 📦 박스: 홈의 퀘스트 박스에 더함 (홈에서 열기)
    saveProf(true); setMods(ui.g, modsOf(PROF));
    closeModal();
    showModal('🎉 쿠폰 보상', `<p>코드 <b>${escHtml(r.code)}</b></p><p style="font-size:18px">${escHtml(rewardText(r.reward))}</p>${r.reward.boxes ? '<p style="color:var(--sub)">📦 박스는 홈 화면 오른쪽 퀘스트 버튼에서 열 수 있어요.</p>' : ''}`, { okText: '확인', onOk: showHome });
  });
  setTimeout(() => { try { $('cCode').focus({ preventScroll: true }); } catch { /* 무시 */ } }, 50);
}

// 업데이트 노트
function showNotes(after = showHome) {
  lsSet('esd.notesSeen', LATEST_NOTE);
  const html = NOTES.map((n, i) => noteHtml(n, i === 0)).join('');
  showModal('📢 업데이트 노트', html, { okText: '확인', onOk: after });
}

// ---------- v2.83.0 🌱 입문 코스 (작은 판 3단계 · 기본 능력치 · 골드 · 기록 영향 없음) ----------
const introDone = () => Math.min(INTRO_STAGES.length, Math.max(0, +(lsGet('esd.introDone') || 0)));
function showIntro(after = showHome) {
  const done = introDone();
  const rows = INTRO_STAGES.map(c => `<button class="bigbtn introrow${c.n <= done ? ' ok' : ''}" data-intro="${c.n}"><span class="tag">${c.n <= done ? '✅' : c.n === done + 1 ? '▶ 추천' : ''}</span><b>${escHtml(c.name)}</b><span>${escHtml(c.pathLabel)} · 목표 ${escHtml(c.goalText.join(' · '))}</span><span class="sub">${escHtml(c.learn)}</span></button>`).join('');
  showModal('🌱 입문 코스', `<p style="color:var(--sub)">5×5 판의 일부만 쓰는 연습 판입니다. 골드 · 촉매는 <b>무제한 무료</b>이며 챕터 기록에는 영향이 없습니다. 3단계를 클리어하면 <b>히든 슬라임</b>을 드립니다.</p>${rows}`, { okText: '◀ 홈', onOk: after });
  document.querySelectorAll('[data-intro]').forEach(b => { b.onclick = () => { closeModal(); newIntro(+b.dataset.intro); }; });
}
// v2.92.0 입문 코스 단계 팝업: 예시 상황을 애니메이션으로 보여주고 3단계로 따라 하게 함
const introImg = k => `<img src="assets/slime_${k}.png" alt="">`;
function introDemo(n) {
  const cells5 = '<div class="idgrid r5"><i></i><i></i><i></i><i></i><i></i></div>';
  if (n === 1) return { title: '같은 슬라임 두 마리를 합쳐요', html: `<div class="idemo s5 d1">${cells5}<div class="ids a">${introImg('H')}<i class="lv lv1">Lv1/5</i><i class="lv lv2">Lv2/5</i></div><div class="ids b">${introImg('H')}<i class="lv">Lv1/5</i></div><span class="hand">👆</span></div>`,
    steps: ['<b>같은 슬라임</b> 두 마리를 찾아요 (깜빡이는 슬라임)', '한 마리를 <b>두 번 연속 탭(더블탭)</b> → 가까운 같은 슬라임과 합쳐져요', '<b>Lv5</b>가 될 때까지 반복해요 (최대 Lv5 · Lv5 하나면 클리어)'] };
  if (n === 2) return { title: '촉매로 다른 슬라임을 조합해요', html: `<div class="idemo s5 d2">${cells5}<div class="ids p">${introImg('H')}</div><div class="ids q">${introImg('H')}</div><div class="ids r">${introImg('O')}</div><div class="ids res">${introImg('H2O')}</div><span class="tag">예시 · 🧪 촉매 -1</span></div>`,
    steps: ['판에 있는 슬라임을 봐요 — <b>나오는 슬라임은 판마다 달라요</b>', '아래 <b>[추천 조합]</b>에 뜬 조합 버튼을 눌러요 (그림은 예시: H + H + O)', '새 슬라임이 생겨요 (2번 하면 클리어)'] };
  return { title: 'Lv5 슬라임 3마리로 메가를 2번 만들어요', html: `<div class="idemo s3 d3"><div class="idgrid r3"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="zone"></div><div class="ids m1">${introImg('Fe')}<i class="lv">Lv5/5</i></div><div class="ids m2">${introImg('Fe')}<i class="lv">Lv5/5</i></div><div class="ids m3">${introImg('Fe')}<i class="lv">Lv5/5</i></div><div class="ids mega">${introImg('Fe')}</div></div>`,
    steps: ['<b>🛒 상점</b>에서 Lv5 슬라임을 3번 받아요 (무료)', '<b>[조합]</b> → 3마리를 차례로 탭 → 다시 <b>[조합]</b>', '<b>3×3 구역</b>을 지키는 메가로 변신! <b>2마리</b> 만들면 클리어'] };
}
function showIntroStage(n, onGo) {
  const c = INTRO_STAGES[n - 1], d = introDemo(n);
  showModal(`🌱 ${c.name}`, `<p style="margin:2px 0 0"><b>${d.title}</b></p>${d.html}<div class="maxlv">⭐ 슬라임 <b>최대 레벨은 Lv5</b>입니다. ${n === 1 ? 'Lv5가 되면 더 합쳐지지 않아요.' : n === 2 ? '조합으로 만든 슬라임도 최대 Lv5까지 키울 수 있어요.' : 'Lv5끼리 3마리를 모으면 메가가 됩니다.'}</div><ol class="idcaps">${d.steps.map(s => `<li>${s}</li>`).join('')}</ol><p style="color:var(--sub);font-size:12px;margin:4px 0 0">목표: ${escHtml(c.goalText.join(' · '))} · 위 예시가 반복 재생됩니다.</p>`,
    { okText: '시작! 따라 해볼게요', onOk: () => { closeModal(); if (onGo) onGo(); } });
}
function newIntro(n, retry = false) {
  ui.g = createGame((Date.now() ^ (Math.random() * 1e9)) >>> 0, { intro: n, mods: {}, knownJokes: [] });
  ui.commitGold = 0; ui.commitCrys = 0; ui.commitRep = 0;
  resetUi(); applyPlayDefaults(); ui.auto = 0; ui.g.autoMode = false; ui.speed = 1;   // 입문은 직접 조작
  ui.msg = `🌱 ${ui.g.ch.name}: ${ui.g.ch.learn}`; ui.msgAt = performance.now();
  render();
  if (!retry) showIntroStage(n);   // v2.92.0 단계 시작 팝업 (같은 단계 재도전은 생략)
}
function introEnd(g) {
  const won = g.phase === 'won', n = g.intro, nxt = INTRO_STAGES[n];
  if (won && introDone() < n) lsSet('esd.introDone', String(n));
  let rewardHtml = '';
  if (won && n === INTRO_STAGES.length && !PROF.introReward) {   // v2.85.0 3단계 클리어: 히든 슬라임 (계정당 1회)
    const j = grantRecipe('HEHE');   // v2.111.0 입문 보상은 HeHe 고정 (He×2 · 가장 쉬운 비밀 족보)
    PROF.introReward = j ? j.key : 'none'; saveProf(true);
    rewardHtml = j ? `<div class="rw-card"><div class="rw-tile gold"><div class="rw-ic"><img src="assets/slime_${j.key}.png" alt=""></div><b>🎁 히든 슬라임 ${escHtml(j.label)}</b><small>${escHtml(j.name)} · 도감에 등록되었습니다</small></div></div>` : '<p>🎁 이미 모든 히든 슬라임을 보유하고 있습니다.</p>';
  } else if (won && n === INTRO_STAGES.length && PROF.introReward && PROF.introReward !== 'none') rewardHtml = '<p style="color:var(--sub)">🎁 히든 슬라임 보상은 이미 받았습니다.</p>';
  const mg = g.megas[0], megaShow = won && g.ch.goal[0][0] === 'mega' && mg ? `<div class="megashow"><img src="assets/slime_${escHtml(mg.artKey || mg.els?.[0] || 'Fe')}.png" alt="" data-hide-on-error><b>🌀 ${escHtml(mg.name || '메가 슬라임')}</b><small>3×3 구역을 지키는 메가 슬라임으로 변신!</small></div>` : '';
  const body = won ? `${megaShow}<p>🎉 <b>${escHtml(g.ch.name)}</b> 클리어! 처치 <b>${g.kills}</b> · 남은 거점 <b>${Math.max(0, Math.ceil(g.baseHp))}</b></p>${rewardHtml}${nxt ? `<p style="color:var(--sub)">다음: ${escHtml(nxt.name)} — ${escHtml(nxt.learn)}</p>` : '<p>입문 코스를 모두 마쳤습니다. 이제 ⚔ 챕터에 도전해 보세요!</p>'}`
    : `<p>거점이 함락되었습니다. 입문 코스는 몇 번이든 다시 해도 괜찮아요.</p><p style="color:var(--sub)">${escHtml(g.ch.learn)}</p>`;
  showModal(won ? '입문 클리어!' : '다시 해볼까요?', body,
    { okText: won && nxt ? `다음 · ${nxt.name}` : won ? '🏠 홈' : '🔁 다시 시도', onOk: () => { if (won && nxt) newIntro(n + 1); else if (won) showHome(); else newIntro(n, true); }, altText: won ? '🔁 다시 하기' : '🏠 홈', onAlt: () => { if (won) newIntro(n, true); else showHome(); } });
}
function showChapterSelect() {
  const open = unlocked();
  // 환경 표시는 약화(−)만 (강화 요소는 표시하지 않음)
  const atl = b => Object.entries(b).filter(([, v]) => v < 1).map(([a, v]) => `${ATTRS[a].icon}${ATTRS[a].label} ${Math.round((v - 1) * 100)}%`).join(' · ') || '없음';
  const rows = CHAPTERS.map(c => {
    const best = +(lsGet(lsBest(c.id)) || 0), locked = c.id > open;
    const rec = best > CFG.ROUNDS ? '✅ 클리어' : best ? `최고 ${best}라운드` : '기록 없음';
    const sw = !locked && best > CFG.ROUNDS ? `<button class="sweepbtn" data-sw="${c.id}">⚡ 빠른 클리어 · 💎${sweepCost(c.id)} <small>(오늘 ${isAdminNow() ? '∞' : sweepLeft(PROF, envDay()) + '/' + SWEEP.perDay})</small></button>` : '';
    return `<div class="chwrap"><button class="chbtn" data-ch="${c.id}" ${locked ? 'disabled' : ''} style="border-color:${c.color}">
      <b>${locked ? '🔒' : c.id}. ${c.name}</b><span>${c.pathLabel} · 환경 ${atl(chapterBoost(c))}</span>${chDebuffText(c.id) ? `<span class="chdbf">⚠ ${chDebuffText(c.id)}</span>` : ''}<span class="chrcp">📜 레시피 조각 ${Math.round(recipeDropRate(c.id) * 100)}%</span><span>${locked ? `챕터 ${c.id - 1} 클리어 시 열림` : rec}</span></button>${sw}</div>`;
  }).join('');
  const left = Math.max(0, nextEnvChange() - Date.now()), lh = Math.floor(left / 3600000), lm = Math.floor((left % 3600000) / 60000);
  showModal('⚔ 챕터 선택', `${questCardHtml()}${faEntry()}<p class="envnote">🔄 2~5챕터 환경은 <b>매일 08:00</b>에 바뀝니다 · 다음 변경까지 ${lh}시간 ${lm}분</p><div class="chlist">${rows}</div>`, { noOk: true, altText: '◀ 홈', onAlt: showHome });
  for (const b of document.querySelectorAll('.chbtn')) b.onclick = () => { closeModal(); startGame(+b.dataset.ch, showChapterSelect); };
  for (const b of document.querySelectorAll('.sweepbtn')) b.onclick = () => showSweepConfirm(+b.dataset.sw);
  faBind('ch', showChapterSelect);
}
// v2.124.0 ⚡ 빠른 클리어: 확인 창(예상 보상) → 결과 창
function sweepCleared(ch) { return +(lsGet(lsBest(ch)) || 0) > CFG.ROUNDS; }
function showSweepConfirm(ch) {
  const c = CHAPTERS[ch - 1], adm = isAdminNow(), ex = sweepExpect(PROF, ch) || estimateClear(PROF, ch, modsOf(PROF), PROF.deck), cost = adm ? 0 : sweepCost(ch), left = adm ? SWEEP.perDay : sweepLeft(PROF, envDay());
  const bonus = burnBonus(PROF.towerBest, burnLevel(PROF), ch);
  const why = left <= 0 ? `오늘 ${SWEEP.perDay}회를 모두 사용했습니다. (매일 08:00 초기화)` : PROF.crystals < cost ? `다이아가 부족합니다. (💎${cost} 필요 · 보유 💎${fmt(PROF.crystals)})` : '';
  showModal('⚡ 빠른 클리어', `<p>챕터 ${ch} <b>${escHtml(c.name)}</b>을(를) 바로 클리어합니다.</p>
    <div class="rw-card">
      <div class="rw-tile"><div class="rw-ic">💰</div><b>${ex ? fmt(ex.gold + bonus) : '-'}</b><small>${ex ? `예상 골드${bonus ? ` (🔥 ${fmt(bonus)} 포함)` : ''}` : '골드'}</small></div>
      <div class="rw-tile ${ex && ex.crys ? '' : 'none'}"><div class="rw-ic">💎</div><b>${ex ? ex.crys : '-'}</b><small>예상 다이아</small></div>
      <div class="rw-tile"><div class="rw-ic">📜</div><b>${Math.round(recipeDropRate(ch) * 100)}%</b><small>레시피 조각</small></div>
      <div class="rw-tile ${growToday(PROF, envDay()) >= GROW.perDay ? 'none' : ''}"><div class="rw-ic">⭐</div><b>${growToday(PROF, envDay()) >= GROW.perDay ? '-' : `${Math.round(growRate(ch) * 100)}%`}</b><small>육성 조각 (오늘 ${growToday(PROF, envDay())}/${GROW.perDay})</small></div></div>
    <p style="color:var(--sub);font-size:12px">비용 <b>💎${cost}</b> · 오늘 남은 횟수 <b>${left}/${SWEEP.perDay}</b>${ex.est ? ' · 클리어 기록이 없어 <b>추정 보상</b>(보수적)' : ` · 최근 ${ex.n}회 클리어 평균 기준`}<br>퀘스트 · 칭호 미션 · 기록 · 버닝 단계에는 반영되지 않습니다.</p>${why ? `<p class="err">${why}</p>` : ''}`,
    { okText: `⚡ 💎${cost} 사용`, onOk: () => runSweep(ch), altText: '취소', onAlt: showChapterSelect, ...(why ? { noOk: true } : {}) });
}
function runSweep(ch) {
  const r = doSweep(PROF, ch, String(envDay()), { cleared: sweepCleared(ch), unowned: JOKES.map(j => j.key).filter(k => !ensureRecipes().includes(k)), admin: isAdminNow(), est: estimateClear(PROF, ch, modsOf(PROF), PROF.deck) });
  if (!r.ok) { showModal('⚡ 빠른 클리어', `<p class="err">${escHtml(r.msg)}</p>`, { okText: '확인', onOk: showChapterSelect }); return; }
  saveProf(true); pushStats(true); sfx('win');
  const rj = r.rd.key ? JOKES.find(j => j.key === r.rd.key) : null;
  const rc = r.rd.complete ? `<p class="burnbonus">📜 <b>${escHtml(rj.label)} ${escHtml(rj.name)} 레시피 완성!</b></p>` : r.rd.piece ? `<p class="burnbonus">📜 <b>${escHtml(rj.label)} ${escHtml(rj.name)}</b> 레시피 조각 +1 (${r.rd.n}/${RECIPE_PIECES})</p>` : '';
  showModal(`⚡ 챕터 ${ch} 빠른 클리어 완료`, `<div class="rw-card">
      <div class="rw-tile"><div class="rw-ic">💰</div><b>${fmt(r.gold)}</b><small>${r.bonus ? `기본 ${fmt(r.base)} + 🔥 ${fmt(r.bonus)}` : '골드'}</small></div>
      <div class="rw-tile ${r.crys ? '' : 'none'}"><div class="rw-ic">💎</div><b>${r.crys}</b><small>다이아 (사용 💎${r.cost})</small></div>
      <div class="rw-tile ${r.rd.piece ? 'gold' : 'none'}"><div class="rw-ic">📜</div><b>${r.rd.piece ? '+1' : '-'}</b><small>레시피 조각</small></div>${growTile(r.gd)}</div>${rc}
    <p style="color:var(--sub);font-size:12px">오늘 남은 빠른 클리어 ${isAdminNow() ? '∞' : r.left + '/' + SWEEP.perDay}</p>`,
    { okText: r.left > 0 || isAdminNow() ? '⚡ 한 번 더' : '확인', onOk: () => (r.left > 0 || isAdminNow() ? showSweepConfirm(ch) : showChapterSelect()), altText: '챕터 선택', onAlt: showChapterSelect });
}

let towerView = 0;                                   // 비동기 응답이 다른 화면을 덮지 않도록 화면 번호로 확인
// v2.49.0 운영자: 탑 시작 층을 500층까지 무료로 고를 수 있음 (11 · 21 · 31 · 41 · 51 · 75 · 100 · 150 … 500)
const adminTowerOptions = () => [1, 11, 21, 31, 41, 51, 75, 100, 150, 200, 250, 300, 350, 400, 450, ADMIN_TOWER_MAX].slice(1);
// v2.197.0 ⏩ 빠른 등반 고르기 (기록이 모자라면 조건 안내)
function climbCard(sn) {
  const best = climbBest(), l = climbOptions(best);
  return `<div class="tstart"><b>⏩ 빠른 등반</b> <small>${l.length ? `슬라임 · 메가를 쌓으며 그 층까지 바로 올라갑니다 (${sn ? '시즌' : '최고'} 기록 ${best}층 기준)` : `${sn ? '시즌' : '최고'} 기록이 15층을 넘으면 열립니다`}</small>${l.length ? `<div class="tsbtns">${l.map(o => `<button class="btn ${o.dia ? '' : 'pri'} ${PROF.crystals < o.dia ? 'cant' : ''}" data-climb="${o.floor}" data-dia="${o.dia}">${o.floor}층까지<small>${climbCost(o.dia)}</small></button>`).join('')}</div><small>지나온 층의 골드는 받고, 층 클리어 보상(조각 · 박스 · 💎)은 나오지 않습니다.</small><small>📦 도착하면 무료 구간 ${CLIMB_BOX.every}층마다 작은 박스 1개를 바로 엽니다 (오늘 ${Math.max(0, climbBoxLeft(PROF, envDay()))}/${CLIMB_BOX.perDay}개 남음).</small>` : ''}</div>`;
}
let towerTab = 'season';
function showTower(force = false) {
  const view = ++towerView, open = towerUnlocked(), sn = liveTs(), st = sn ? tsGet(PROF, sn) : null, sTab = !!sn && towerTab === 'season';
  if (sn && open && !st.seen) { showTsIntro(sn); return; }
  const wasAdm = isAdminNow(), lock = towerLocked(), canGo = open && !lock;
  if (lock) setTimeout(() => { if ($('mTitle').textContent === '♾ 무한의 탑' && !$('modal').classList.contains('hidden') && view === towerView) showTower(true); }, tsStart(TS_FIRST) - Date.now() + 500);   // 5시가 되면 바로 시즌 화면으로
  const upcoming = tsNextCard(), prevRow = TS_PREVIEW_UI && isAdminNow() ? `<div class="tsprev" id="tPrev"><span>🛠 미리 해보기</span>${[0, ...(tsLive() ? [tsLive() + 1] : [TS_FIRST, TS_FIRST + 1])].map(n => `<button class="btn sm${(tsPreview() && sn !== tsLive() ? sn : 0) === n ? ' on' : ''}" data-pv="${n}">${n ? `시즌 ${n}` : '끔'}</button>`).join('')}</div>` : '';
  const mine = ACC
    ? `<div class="mine"><span class="cup">🏆</span><div><b>${escHtml(myName())}</b><span id="tMyRank">순위 확인 중…</span></div><span class="fl">${PROF.towerBest}F</span></div>`
    : `<div class="mine guest"><span class="cup">🏆</span><div><b>내 최고 ${PROF.towerBest}층</b><span>로그인하면 랭킹에 등록됩니다</span></div><button class="lnk" id="tLogin">로그인 · 가입</button></div>`;
  const tbLeft = TOWER_BOX.perDay - (PROF.tbox?.day === envDay() ? PROF.tbox.n | 0 : 0);
  const towerRew = `<div class="towrew"><b>🎁 탑 진행 보상</b><div class="twchips">
    <div>💰 층 클리어 골드<small>층마다 ×1.1씩 증가</small></div><div>💎 5층마다 +1<small>5 · 10 · 15층…</small></div>
    <div>🧩 10층마다 조각 1<small>10개 = 환생 기회 1회</small></div><div>🔮 10층부터 기록 보상<small>환생할 때 현자의 돌</small></div>
    <div>🏕 20층마다 쉼터<small>거점 30% 회복</small></div><div>${CHEST_IMG} 층마다 ${Math.round(TOWER_BOX.p * 100)}% 확률<small>박스 · 오늘 ${Math.max(0, tbLeft)}/${TOWER_BOX.perDay}개 남음</small></div></div></div>`;
  const seaTop = sn ? `${tsFiveCard(sn, `🌀 시즌 ${sn} 메가 원소`, `${tsLive() === sn ? `${tsWeek()}주차 · ${tsDaysLeft(sn)}일 남음` : '미리 해보기'}`)}${tsBuffCard(sn, open ? '<button class="btn seago" id="tsApply">🧪 시즌 추천 덱으로 시작</button>' : '')}
    <div class="searec"><div class="on"><small>시즌 기록</small><b>${st.best}F</b><span id="tMyRank">${ACC ? '순위 확인 중…' : '로그인하면 순위 등록'}</span></div><div><small>최고 기록 (유지)</small><b>${PROF.towerBest}F</b><span>환생 · 칭호에 사용</span></div></div>${ACC ? '' : '<p class="tnote"><button class="lnk" id="tLogin">로그인 · 가입</button></p>'}` : '';
  const seaCard = sn ? tsCardBox(sn) : '';
  const seaMore = sn ? `<details class="searw"><summary>🏆 시즌 순위 보상 보기</summary>${tsRankRew()}<p class="tnote">시즌이 끝난 월요일(${tsWhen(tsEnd(sn))} 이후)에 우체통으로 받습니다.</p></details>${sn > TS_FIRST ? `<p class="tnote"><button class="lnk" id="tsLastBtn">🏁 시즌 ${sn - 1} 결과 보기</button></p>` : ''}` : '';
  showModal('♾ 무한의 탑', `${prevRow}${lock ? `<div class="tryno lockno"><b>🔒 시즌 준비 중</b><small>${lockTxt}</small></div>` : ''}${upcoming}${canGo ? faEntry() : ''}${sn ? seaTop + (canGo ? climbCard(sn) : '') + seaCard + tsRewCard(st) : (canGo ? climbCard(0) : '') + towerRew + mine}
    ${open ? '' : `<p class="tnote">🔒 챕터 ${TOWER_UNLOCK_CH}을 클리어하면 도전할 수 있습니다. 랭킹은 지금도 볼 수 있어요.</p>`}
    ${sn ? `<div class="seatab"><button data-tt="season" class="${sTab ? 'on' : ''}">🏆 시즌 순위</button><button data-tt="best" class="${sTab ? '' : 'on'}">👑 최고 기록 순위</button></div>` : ''}
    <div class="rhead"><b>${sTab ? `시즌 ${sn} 순위` : '전체 랭킹'} TOP 100</b><button class="lnk" id="tRefresh">↻ 새로고침</button></div>
    <ol class="rank" id="tRank"><li class="empty">불러오는 중…</li></ol>
    <p class="tnote">👆 플레이어를 누르면 카드를 볼 수 있습니다</p><p class="tnote" id="tInfo">같은 층이면 먼저 도달한 사람이 위 · 60초마다 갱신</p>${sn ? `${seaMore}<details class="searw"><summary>🎁 탑 진행 보상 보기</summary>${towerRew}</details>` : ''}
    ${canGo && isAdminNow() ? `<div class="tstart"><b>🛠 운영자: 그 층에서 바로 시작</b><div class="tsbtns">${adminTowerOptions().map(o => `<button class="btn" data-start="${o}">${o}층</button>`).join('')}</div></div>` : ''}`,
    canGo ? { okText: '1층부터 도전', onOk: () => startGame(TOWER_ID, showTower), altText: '◀ 홈', onAlt: showHome } : { noOk: true, altText: '◀ 홈', onAlt: showHome });
  if ($('tLogin')) $('tLogin').onclick = () => { closeModal(); showAccount('signup', () => showTower(true)); };
  $('tRefresh').onclick = () => showTower(true);
  faBind('tower', showTower);
  if ($('tsApply')) $('tsApply').onclick = () => { closeModal(); applyTsDeck(sn); };
  if ($('tsTry')) $('tsTry').onclick = () => showTry(tsTryNo());
  if ($('tsNextInfo')) $('tsNextInfo').onclick = () => showTsNext(tsUpcoming() || TS_FIRST);
  if ($('tsLastBtn')) $('tsLastBtn').onclick = () => showTsLast(sn - 1);
  for (const b of document.querySelectorAll('[data-pv]')) b.onclick = () => { lsSet('esd.tsPreview', +b.dataset.pv ? b.dataset.pv : ''); showTower(); };
  for (const b of document.querySelectorAll('[data-tt]')) b.onclick = () => { towerTab = b.dataset.tt; showTower(); };
  for (const b of document.querySelectorAll('[data-start]')) b.onclick = () => { closeModal(); startGame(TOWER_ID, showTower, false, { floor: +b.dataset.start }); };
  for (const b of document.querySelectorAll('[data-climb]')) b.onclick = () => { const floor = +b.dataset.climb, dia = +b.dataset.dia; if (PROF.crystals < dia) { climbNoDia(floor, dia); return; } closeModal(); startGame(TOWER_ID, showTower, false, { floor, dia, climb: true }); };
  (async () => {
    const adm = ACC ? await checkAdmin() : false;      // 운영자: 랭킹 비공개 (기록을 내리고 목록에서도 제외)
    if (adm && !wasAdm && isAdminNow() && view === towerView && $('tRank')) { showTower(force); return; }   // 운영자 확인이 늦게 끝난 경우: 운영자용 화면으로 다시 그림
    if (sTab && ACC && !adm) await syncTs().catch(() => null);
    if (adm || (ACC && (PROF.towerBest > (ACC.submitted || 0) || PROF.stones !== ACC.stonesSent))) await syncFloor();
    const [r0] = await Promise.all([sTab ? fetchTsRank(sn, force) : fetchRanking(STORE, force || adm), loadTitles()]), r = r0.ok && adm ? { ...r0, list: r0.list.filter(e => e.uid !== ACC.uid) } : r0;
    if (view !== towerView || $('modal').classList.contains('hidden') || !$('tRank')) return;
    if (!r.ok) { $('tRank').innerHTML = `<li class="empty">랭킹을 불러오지 못했습니다. ${escHtml(r.msg)}</li>`; if ($('tMyRank')) $('tMyRank').textContent = '순위 확인 실패'; return; }
    $('tRank').innerHTML = r.list.length
      ? r.list.map((e, i) => `<li class="${ACC && e.uid === ACC.uid ? 'me' : ''}${i === 0 ? ' r1' : ''}"${pcAttr(e)}><span class="n">${i === 0 ? '👑' : i + 1}</span><span class="nm">${escHtml(nameOf(e))}${rankTtl(e)}${e.stones ? `<i class="stn" title="현자의 돌">🔮${e.stones}</i>` : ''}${ACC && e.uid === ACC.uid ? '<small>나</small>' : ''}</span><span class="f">${e.floor}F</span></li>`).join('')
      : '<li class="empty">아직 등록된 기록이 없습니다. 첫 번째 주인공이 되어 보세요!</li>';
    if ($('tMyRank')) {
      const i = ACC ? r.list.findIndex(e => e.uid === ACC.uid) : -1;
      $('tMyRank').textContent = adm ? '🛠 운영자 계정 · 랭킹 비공개' : i >= 0 ? `${sn && !sTab ? '최고 기록 ' : sn ? '' : '전체 '}${i + 1}위` : (sn ? st.best : PROF.towerBest) ? `TOP ${r.list.length} 밖` : '아직 기록 없음';
    }
    const sec = Math.round((Date.now() - r.at) / 1000);
    $('tInfo').textContent = `같은 층이면 먼저 도달한 사람이 위 · ${sec < 5 ? '방금' : `${sec}초 전`} 갱신`;
  })();
}

function showAccount(mode = 'signup', after = showHome) {
  const signup = mode === 'signup';
  showModal(signup ? '계정 만들기' : '로그인', `<form id="aForm" class="aform" autocomplete="on">
      <label>닉네임 <small>${NICK_MIN}~${NICK_MAX}자 · 한글·영문·숫자</small>
        <input id="aNick" name="username" autocomplete="username" maxlength="${NICK_MAX}" required></label>
      <p class="astat" id="aNickMsg"></p>
      <label>비밀번호 <small>${PW_MIN}자 이상</small>
        <input id="aPw" type="password" name="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="${PW_MIN}" required></label>
      ${signup ? `<label>비밀번호 확인<input id="aPw2" type="password" autocomplete="new-password" minlength="${PW_MIN}" required></label>` : ''}
      ${signup ? '<p class="tnote warn">⚠ 이메일 없이 닉네임으로 가입하므로 <b>비밀번호를 잊으면 복구할 수 없습니다.</b> 게임 진행 데이터는 지금처럼 이 기기에 저장되고, 계정은 닉네임과 탑 랭킹에만 쓰입니다.</p>' : ''}
      <p class="astat" id="aMsg"></p>
      <button class="btn go" id="aSubmit" type="submit">${signup ? '가입하고 시작' : '로그인'}</button>
      <button class="lnk" id="aSwitch" type="button">${signup ? '이미 계정이 있어요 · 로그인' : '처음이에요 · 계정 만들기'}</button>
    </form>`, { noOk: true, altText: '게스트로 하기', onAlt: after });
  const msg = (id, t, ok = false) => { $(id).textContent = t; $(id).classList.toggle('ok', ok); };
  $('aSwitch').onclick = () => showAccount(signup ? 'login' : 'signup', after);
  if (signup) $('aNick').addEventListener('input', () => { const v = validNick($('aNick').value); msg('aNickMsg', $('aNick').value && !v.ok ? v.msg : ''); });
  let busy = false;
  $('aForm').addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    const nick = $('aNick').value, pw = $('aPw').value;
    if (signup) {
      const v = validNick(nick); if (!v.ok) return msg('aMsg', v.msg);
      if (pw.length < PW_MIN) return msg('aMsg', `비밀번호는 ${PW_MIN}자 이상이어야 합니다.`);
      if (pw !== $('aPw2').value) return msg('aMsg', '비밀번호 확인이 일치하지 않습니다.');
    }
    busy = true; $('aSubmit').disabled = true; msg('aMsg', signup ? '가입 중…' : '로그인 중…', true);
    const r = signup ? await signUp(nick, pw) : await signIn(nick, pw);
    busy = false; if ($('aSubmit')) $('aSubmit').disabled = false;
    if (!r.ok) return msg('aMsg', r.msg);
    setAcc(r.account); ui.msg = r.msg; await loadNames(true);   // v2.163.0 표시용 닉네임
    closeModal(); after(); cloudChecked = false; checkCloud(after); checkGrant();   // v2.32.0: 계정 진행과 비교 · v2.34.0 개별 지급
    syncFloor();                                      // 이 기기의 탑 기록을 바로 등록
    pushStats(true);                                  // 보유 현황 동기화
  });
  setTimeout(() => { try { $('aNick').focus({ preventScroll: true }); } catch { /* 무시 */ } }, 50);
}

// ---------- 비밀 족보 발견 기록 ----------
const LS_JOKES = 'esd.jokes';
const foundJokes = () => { try { return new Set(JSON.parse(lsGet(LS_JOKES) || '[]')); } catch { return new Set(); } };
// v2.38.0 비밀 레시피 보유: 챕터를 클리어할 때마다 아직 없는 레시피 1개를 무작위로 받음. 레시피가 없으면 그 조합은 혼합물 등 일반 규칙으로 처리
//  이전 버전에서 이미 만들어 본(발견한) 비밀 족보는 보유한 것으로 이어 받음
// 기존에 발견한 족보는 언제든(기기 변경 · 예전 ☁ 저장 불러오기 포함) 레시피로 합쳐 계속 사용
// v2.43.1 운영자 계정은 비밀 레시피 전체 사용 (저장 데이터는 바꾸지 않음 · 랭킹 제외 계정)
const playRecipes = () => (adminCache?.ok && ACC && adminCache.uid === ACC.uid ? JOKES.map(j => j.key) : ensureRecipes());
function ensureRecipes() {
  const before = Array.isArray(PROF.recipes) ? PROF.recipes.length : -1;
  PROF.recipes = [...new Set([...(Array.isArray(PROF.recipes) ? PROF.recipes : []), ...foundJokes()])].filter(k => JOKES.some(j => j.key === k));
  if (PROF.recipes.length !== before) saveProf(true);
  return PROF.recipes;
}
ensureRecipes();
// v2.40.1 예전 공용 조각(rpiece)은 아직 없는 레시피 하나의 조각으로 옮김 · 보유 레시피 조각은 정리
function migratePieces() { const un = JOKES.map(j => j.key).filter(k => !PROF.recipes.includes(k)); let ch = false;
  if ((PROF.rpiece | 0) > 0 && un.length) { const k = un[Math.floor(Math.random() * un.length)]; PROF.rpieces = { ...(PROF.rpieces || {}), [k]: Math.min(RECIPE_PIECES - 1, ((PROF.rpieces || {})[k] | 0) + (PROF.rpiece | 0)) }; ch = true; }
  if ('rpiece' in PROF) { delete PROF.rpiece; ch = true; }
  for (const k of Object.keys(PROF.rpieces || {})) if (PROF.recipes.includes(k)) { delete PROF.rpieces[k]; ch = true; }
  for (const k of Object.keys(PROF.rpieces || {})) PROF.rpieces[k] = Math.min(RECIPE_PIECES - 1, Math.max(0, PROF.rpieces[k] | 0)) || delete PROF.rpieces[k];
  if (ch) saveProf(true); }
migratePieces();
markAtt();   // v2.86.0 월간 출석
codexGain([...foundJokes()]);   // v2.65.0 예전에 만든 비밀 족보를 도감 완성도에 반영
const ownedJokes = () => new Set(ensureRecipes());
function grantRecipe(prefer = '') {   // v2.111.0 prefer: 아직 없으면 이 레시피를 먼저 지급 (입문 보상 = HeHe)
  const left = JOKES.filter(j => !ensureRecipes().includes(j.key)); if (!left.length) return null;
  const j = left.find(x => x.key === prefer) || left[Math.floor(Math.random() * left.length)]; PROF.recipes.push(j.key); saveProf(true); return j;
}
function discoverJoke(key, quiet = false) {
  if (ui.g?.trial) return;   // v2.188.0 맛보기: 발견 기록 · 보상 없음
  const found = foundJokes(), j = JOKES.find(x => x.key === key); if (!j) return;
  const isNew = !found.has(key); found.add(key); lsSet(LS_JOKES, JSON.stringify([...found]));
  if (isNew) { PROF.crystals += quiet ? 1 : 2; saveProf(true); } // 첫 발견 보상: 직접 2, 자동 1
  if (!isNew) return;
  if (quiet) { ui.msg = `🎉 비밀 족보 발견! ${j.label} ${j.name} (${found.size}/${JOKES.length})`; return; }
  const fx = j.onCreate?.baseHp ? `<p>🛟 거점 체력 +${j.onCreate.baseHp}!</p>` : j.onCreate?.catalysts ? `<p>🎁 선물: 촉매 +${j.onCreate.catalysts}!</p>` : '';
  showModal('🎉 비밀 족보 발견!', `<div style="text-align:center"><img src="assets/slime_${j.key}.png" alt="" style="width:132px;image-rendering:pixelated">
    <p style="font-size:20px;margin:6px 0"><b>${j.label}</b> · ${j.name}</p><p>${needText(j.need)}</p>
    <p>효과: ${j.st.map(s => STATUS[s.name].label).join('·')}${j.healAura ? '·주변 슬라임 회복' : ''}</p>${fx}
    <p style="color:var(--sub)">발견한 비밀 족보 ${found.size} / ${JOKES.length}</p></div>`, { okText: '좋아!' });
}
const symLabel = k => ELEMENTS.find(e => e.sym === k)?.label || k;
const needText = need => Object.entries(need).map(([k, v]) => (v > 1 ? `${symLabel(k)}×${v}` : symLabel(k))).join(' + ');

// 게임 시작 전 6컷 만화 (처음 실행 시 1번, 도감 ❓ 도움말 탭에서 다시 보기)
const COMIC_CAPTIONS = ['고블린이 경로를 따라 몰려와요', '슬라임 2마리 + 촉매 = 조합!', '보스 오우거를 막아라', '같은 슬라임 Lv5 ×3 = 메가 슬라임', '중간 보스 고블린 왕과 대결', '무한의 탑에 도전!'];
function showComic(after = null, backLabel = null) {
  showModal('슬라임 디펜스 한눈에 보기', `<img class="comic" src="assets/intro_comic.jpg" alt="6컷 만화: ${COMIC_CAPTIONS.map((c, i) => `${i + 1}. ${c}`).join(' ')}">
    <ol class="comiccap">${COMIC_CAPTIONS.map(c => `<li>${c}</li>`).join('')}</ol>`,
    { okText: backLabel || (after ? '시작하기' : '닫기'), onOk: after || null, altText: '📖 자세한 설명', onAlt: () => showHelp(after, backLabel) });
}
// v2.65.0 효과가 1개(객체) 또는 여러 개(배열)인 족보 모두 표시 (염화라듐 · 사염화티타늄 등 배열 → 도움말 표 오류 수정)
const stLabels = st => [].concat(st || []).map(x => STATUS[x?.name]?.label).filter(Boolean).join('·') || '-';
function showHelp(after = null, backLabel = null) {
  const rec = RECIPES.map(r => `<tr><td>${r.label} ${r.name}</td><td>${Object.entries(r.need).map(([k, v]) => v > 1 ? `${k}×${v}` : k).join(' + ')}</td><td>${stLabels(r.st)}</td></tr>`).join('');
  const els = ELEMENTS.map(e => `<tr><td>${e.label || e.sym} ${e.label ? '' : e.name}</td><td>${ATTRS[e.attr].icon} ${ATTRS[e.attr].label}</td><td>${stLabels(e.st)}</td><td>${e.noDrop ? 'H₂O로만' : '덱'}</td></tr>`).join('');
  const fj = ownedJokes();
  const jokeRows = () => JOKES.map(j => fj.has(j.key)
    ? `<tr><td><b>${j.label}</b> ${j.name}</td><td>${needText(j.need)}</td><td>${j.effect ? j.effect : `${j.st.map(s => STATUS[s.name].label).join('·')}${j.onCreate?.baseHp ? '·거점+' + j.onCreate.baseHp : ''}${j.onCreate?.catalysts ? '·촉매+' + j.onCreate.catalysts : ''}${j.healAura ? '·회복' : ''}`}</td></tr>`
    : `<tr><td>???</td><td>???</td><td>💡 ${j.hint}</td></tr>`).join('');
  const fus = FUSIONS.map(f => `<tr><td>${f.needEl ? `${ELEMENTS.find(e => e.sym === f.needEl)?.name || ''}(${f.needEl}) + ${ATTRS[f.pair[1]].icon}${ATTRS[f.pair[1]].label}${f.alt ? `/${ATTRS[f.alt[1]].icon}${ATTRS[f.alt[1]].label}` : ''}` : `${ATTRS[f.pair[0]].icon}${ATTRS[f.pair[0]].label} + ${ATTRS[f.pair[1]].icon}${ATTRS[f.pair[1]].label}`}</td><td><b>${f.label}</b></td><td>${f.st.map(s => STATUS[s.name].label).join('·')}${f.pierce ? '·관통' : ''}</td></tr>`).join('');
  const atl = arr => arr.map(a => ATTRS[a].icon + ATTRS[a].label).join(' ') || '-';
  const gbs = Object.entries(GOBLINS).map(([k, d]) => `<tr><td><img class="gimg" src="assets/goblin_${k}.png" alt=""> ${d.name}<br><small>${d.desc || ''}</small></td><td>${atl(d.weak || [])}</td><td>${atl(d.resist || [])}</td><td>-${d.leak}</td></tr>`).join('');
  showModal(`게임 방법 · ${APP_VERSION}`, `
    <p>고블린은 전장의 <b>점선 경로</b>를 따라 이동합니다(챕터마다 모양이 다름). 슬라임이 있는 칸에 들어가면 <b>슬라임 안에 갇혀</b> 대결하고, 슬라임이 없으면 통과합니다. 한 슬라임에는 고블린 1마리만 갇히고, 뒤 고블린은 지나갑니다.</p>
    <p>고블린은 <b>1초에 1칸</b> 이동하고 1초마다 1마리씩 출발합니다(초대형은 2초에 1칸). <b>챕터</b>: 5라운드에 중간 보스 고블린 왕 1마리, 10라운드에 보스 오우거 1마리·보스 폭식 고블린 1마리·군단(1초 3마리·칸당 3마리)·물량 2배 중 하나가 랜덤 이벤트로 나옵니다. 보스·군단이 나오는 라운드는 일반 고블린이 절반입니다. <b>무한의 탑</b>은 10층 고블린 왕(강화, 무리와 함께) → 20층 오우거 → 30층 폭식 고블린(보스 혼자) 순으로 10층마다 보스가 나오고(반복), 11층부터 군단, 41층부터 물량 2배입니다. 40층부터는 필드의 메가 수만큼 <b>공성 고블린</b>(메가를 직접 공격)이 섞여 나옵니다. <b>5층마다 필드 디버프</b>가 바뀌고(1·5·10·15…층에 알림), 속성 약화나 보급 지연이 걸릴 수 있습니다. 물 슬라임은 지급되지 않으며 <b>H₂O(H×2+O)</b>가 물 역할을 합니다. 슬라임은 <b>${CFG.DROP_EVERY}초마다 1마리</b>(지급 속도 강화 시 최대 ${dropEvery(UPGRADES.drop.max)}초) 지급되며, 처음에는 <b>필드 빈칸에 랜덤 배치</b>됩니다. 필드 25칸이 모두 차면 덱에 쌓지 않고 <b>같은 원소 슬라임에 자동으로 겹치며</b>(경로 앞쪽 우선), 겹칠 곳이 없으면 지급되지 않습니다. 아래 <b>추천 조합</b> 버튼은 지금 필드에서 만들 수 있는 화학 족보를 보여 줍니다. 필드의 슬라임은 끌어서 옮기거나, 같은 슬라임 위에 놓아 겹칠 수 있습니다(Lv+1, 최대 5).</p>
    <p><b>속성</b>: 모든 슬라임은 8속성 중 하나입니다(🔥불 💧물 ⚡전기 ❄얼음 🌪바람 ⛰대지 ☠독 ☢방사). 고블린마다 <b>약점 속성(피해 ×${CFG.WEAK_MUL}, 주황 숫자)</b>과 <b>내성 속성(×${CFG.RESIST_MUL}, 회색 숫자)</b>이 있습니다.</p>
    <p><b>조합</b>(촉매 1개): ① 화학 족보 정확히 일치 → 화합물 ${Math.round(CFG.COMPOUND_MUL * CFG.COMBO_BUFF * 100)}% ② <b>서로 다른 속성 2마리 → 속성 합성 ${Math.round(CFG.FUSION_MUL * CFG.COMBO_BUFF * 100)}%</b> ③ 그 외 → 혼합물 70%. 화학 · 속성 조합과 그 메가는 <b>받는 피해도 −${Math.round(CFG.COMBO_GUARD * 100)}%</b>입니다.</p>
    <p><b>메가</b>: ${CFG.MEGA_ROUND}라운드부터 사용 가능. <b>조합 버튼</b>에서 Lv5 같은 슬라임 3개를 고르면 → 3×3 구역, 최대 ${CFG.MEGA_MAX_TARGETS}마리 동시 공격. 구역은 겹쳐도 되고, 같은 메가를 또 만들면 <b>★ 단계</b>가 올라 강해지고(★마다 +0.6배, 상한 없음) <b>잃은 체력의 ${Math.round(CFG.MEGA_STACK_HEAL * 100)}%를 회복</b>합니다. <b>조합 메가</b>(화학 족보·비밀 족보·속성 합성 Lv5 <b>×2</b>, 레이드는 ×3)도 <b>개수 제한 없이</b> 만들 수 있습니다(혼합물 불가). <b>특수 능력 계승</b>: 메가는 원래 슬라임의 특수 능력을 모두 이어받습니다 — 연타·도박·집중·정예 추가 피해·처형 등 공격 효과는 구역 안 대상마다, 폭발·연쇄는 대상마다 추가 피해(×${CFG.MEGA_BLAST}), 넉백은 선두 1마리, 오라·회복·정화는 <b>구역 + 바깥 1칸</b> 슬라임에게(회복량은 범위만큼 줄어듦), 무적·회피·피해 감소·반사는 메가 자신에게 적용됩니다.</p>
    <p>보너스: 같은 <b>속성</b> 2개↑ 받는 피해 -10%, 3개↑ 공격 +20%, 같은 가로줄에 같은 속성 3개 공격 +20%.</p>
    <table><tr><th>속성 합성</th><th>결과</th><th>효과</th></tr>${fus}</table>
    <p><b>비밀 족보</b> (레시피 ${ownedJokes().size}/${JOKES.length} 보유): 말도 안 되지만 위트 있는 '화학식'. <b>챕터 승리 시 챕터별 확률(4~26%)로 무작위 레시피의 조각</b>을 받아 같은 레시피 4개를 모으면 완성하고, 레시피가 있는 족보만 만들 수 있습니다(없으면 혼합물). 조합 모드에서 정확히 맞추면 다른 규칙보다 우선합니다.</p>
    <p><b>비밀 슬라임 범위</b>: 주변 슬라임을 돕는 비밀 슬라임은 효과가 <b>주변 8칸</b>까지 닿고(같은 버프는 4개까지 중첩), 나머지는 공격(${Math.round(WIDE_CFG.mul * 100)}%)과 상태 효과가 <b>상하좌우 칸</b>의 고블린에게도 닿습니다. 자신을 지키는 효과(피해 감소 · 반사 · 회복)는 ${Math.round(WIDE_CFG.def * 100)}%를 상하좌우 슬라임에게 나눠 줍니다. 비밀 슬라임 메가는 3×3 구역의 상하좌우로 1칸 더 공격합니다. 판에서 비밀 슬라임을 누르면 닿는 칸이 색으로 보입니다.</p>
    <table><tr><th>비밀 족보</th><th>재료</th><th>힌트·효과</th></tr>${jokeRows()}</table>
    <table><tr><th>슬라임</th><th>속성</th><th>효과</th><th>해금</th></tr>${els}</table>
    <table><tr><th>화합물</th><th>족보</th><th>효과</th></tr>${rec}</table>
    <p><b>👆 더블탭 겹치기</b>: 자동이 꺼져 있을 때 슬라임을 두 번 빠르게 누르면 가장 가까운 같은 슬라임에게 찾아가 겹쳐집니다(합쳐서 Lv5 이하).</p>
    <p><b>🤖 자동</b>: 켜 두면 끌 때까지 매초 필드·덱 전체를 분석해 가장 이득이 큰 행동(겹치기, 카드 배치, 비밀 족보·화학 족보·속성 합성, 메가)을 자동으로 합니다. 이번 라운드 고블린의 약점·내성과 경로 앞쪽 칸을 우선 고려합니다. 자동 중에 <b>메가</b> 버튼을 누르면 <b>메가 우선</b>이 켜져, Lv5 같은 슬라임 3개(조합 슬라임은 2개)가 모이면 조합보다 메가를 먼저 만듭니다.</p>
    <p><b>🔮 환생</b>: 무한의 탑에서 막히면 환생하세요. 골드·골드 강화가 초기화되는 대신 영구적으로 강해지는 현자의 돌을 받습니다.</p>
    <p><b>⏩ 빠른 등반</b>: 무한의 탑 화면에서 고르면 자동 전투로 슬라임 · 메가 · 촉매를 쌓으며 그 층까지 바로 올라갑니다. ${liveTs() ? '시즌' : '최고'} 기록의 절반까지는 무료, 70%까지는 💎(1개부터 10층마다 1개씩 증가)입니다. 지나온 층의 골드는 받고, 조각 · 박스 · 💎은 나오지 않습니다.</p>${liveTs() ? `
    <p><b>🌀 탑 시즌 ${liveTs()}</b>: 원소 메가는 <b>${tsFive(liveTs()).map(tsElName).join(' · ')}</b>이 공격 · 체력 ${onTxt}, 다른 원소는 ${offTxt}입니다. 추천 조합 <b>${tsStars(liveTs()).map(k => starRec(k).label).join(' · ')}</b>는 공격 · 체력이 ${TS_STAR_BUFF}배입니다. 최고 기록은 그대로 남고 시즌 기록만 시즌마다 새로 시작합니다.${tsHasCards(liveTs()) ? ` 이번 시즌에는 ${CFG.TOWER_REST_EVERY}층마다 쉼터에서 <b>이변 카드</b> 3장 중 1장을 고릅니다. 카드는 그 판이 끝날 때까지 유지됩니다.` : ''}</p>` : ''}
    <p><b>🔥 골드 버닝</b>: 챕터를 이기면 1단계 오르고 지면 1단계 내려갑니다(최대 5단계). 단계에 따라 챕터에서 얻는 골드가 최대 ×3까지 늘어나고, 챕터를 이길 때마다 <b>버닝 보너스</b>(탑 최고 층 × 💰${burnBonusPerFloor().toLocaleString()} × 버닝 단계 × 챕터/5${burnEventOn() ? `, ${fmtWhen(burnConfig().end)}까지 ${burnEventTimes()}배 이벤트` : ''})를 추가로 받습니다.</p>
    <p><b>🛒 상점</b>: 게임 도중 골드로 촉매 +1(💰2,000) · 거점 수리 20%(💰5,000) · 슬라임 즉시 지급(탑 💰1,500 Lv1 · 챕터 💰5,000 Lv5)을 살 수 있습니다. 같은 판에서 살 때마다 가격 ×1.5.</p>
    <p><b>⬆ 성장</b>: 고블린을 잡으면 💰골드, 챕터 클리어·탑 5층마다 💎원소 결정을 얻습니다. 골드로 <b>강화</b>(공격·체력·지급 속도·촉매·거점·시작 슬라임), 결정으로 <b>속성 연구</b>를 하세요. <b>덱</b>에서 지급받을 슬라임 8~10종을 고릅니다. 챕터 5를 깨면 <b>무한의 탑</b>이 열리고, 탑 ${PRESTIGE_MIN_FLOOR}층부터 <b>환생</b>으로 🔮현자의 돌(영구 배율)을 받을 수 있습니다. 앱을 닫아 둔 시간만큼 <b>오프라인 보상</b>이 쌓입니다(최근 분당 골드의 ${Math.round(OFFLINE_RATE * 100)}%, 최대 ${OFFLINE_MAX_SEC / 3600}시간, 상한은 탑 최고 층 × 💰1만 · 최소 5만 · 최대 ${OFFLINE_MAX_GOLD.toLocaleString()}). 보스 라운드를 자동 없이 직접 깨면 보상 1.5배.</p>
    <p><b>챕터</b>: 5개 챕터 × 10라운드. 챕터마다 경로 모양, 환경 효과(속성 약화, 2~5챕터는 매일 08:00 변경), 주력 고블린이 다릅니다. 챕터를 클리어하면 다음 챕터가 열립니다. 상단의 <b>챕터-라운드</b>를 누르면 챕터를 고를 수 있습니다.</p>
    <table><tr><th>고블린</th><th>약점</th><th>내성</th><th>거점</th></tr>${gbs}</table>`, { onOk: after, ...(backLabel ? { okText: backLabel } : {}) });
}

// ---------- 루프 ----------
// 보스 경고 배너: 준비 단계 시작(이번 라운드 보스) · 입장 직전 · 입장
function bossBanner(t, ev, bt) {
  const g = ui.g, unit = g.tower ? '층' : '라운드', e = EVENT_INFO[ev], b = BOSS_INFO[bt] || BOSS_INFO.king;
  const dtxt = g.tower && g.debuffNew ? debuffText(g.debuff) : '';
  const text = { prep: `${b.icon} 경고! 이번 ${unit}에 ${b.rank} <b>${b.name}</b> 등장${dtxt ? `<br><small>필드 디버프 · ${dtxt}</small>` : ''}`, near: `${b.icon} ${b.rank}가 곧 들어옵니다!`, enter: `${b.icon} ${b.rank} <b>${b.name}</b> 입장!`, event: e ? `${e.icon} ${CFG.ROUNDS}라운드 이벤트: <b>${e.name}</b><br><small>${e.msg}</small>` : '',
    debuff: dtxt ? `탑 ${g.round}층부터 필드 디버프<br><small>${dtxt}</small>` : '',
    rest: `🏕 <b>${g.round - 1}층 쉼터</b> · 최대 ${CFG.TOWER_REST_TICKS}초<br><small>고블린이 오지 않습니다 · 🏰 거점 회복 · 🛒 상점 이용<br>준비가 끝나면 <b>[시작]</b> 버튼으로 바로 출발!</small>` }[t];
  if (!text) return;
  let el = $('bossBanner');
  if (!el) { el = document.createElement('div'); el.id = 'bossBanner'; el.className = 'bossbanner'; el.setAttribute('role', 'alert'); (document.querySelector('.stage') || $('app')).appendChild(el); }
  const dur = t === 'rest' ? 5000 : t === 'prep' || t === 'event' ? 3500 : t === 'debuff' ? 2200 : 2500;   // v2.131.0 판 위쪽 한 줄 크기 · 마지막 1초 투명
  el.innerHTML = text; el.classList.remove('show', 'fade'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(ui.bossTimer); clearTimeout(ui.bossFade);
  ui.bossFade = setTimeout(() => el.classList.add('fade'), Math.max(0, dur - 1000));
  ui.bossTimer = setTimeout(() => el.classList.remove('show', 'fade'), dur);
  if (navigator.vibrate) { try { navigator.vibrate(t === 'enter' ? [60, 40, 60] : 40); } catch { /* 미지원 */ } }
}
// ---------- v2.81.0 합체 · 조합 이펙트 (그리기만 담당 · 엔진 상태는 건드리지 않음) ----------
const MFX_COL = ['#cfe9ff', '#8fe3ff', '#ffe27a', '#ffb066', '#ff7bd5'];
const MFX_MAX = 24;   // 동시에 그리는 효과 수 상한 (저사양 · 자동 연속 합체 보호)
function mergeFx(f, now) {
  if (skipFx() && f.k !== 'mega') { ui.pops.set(`${f.x},${f.y}`, now); return; }
  const fancy = fxFancy(), lite = ui.auto || ui.speed >= 3;
  if (ui.mfx.length >= MFX_MAX) ui.mfx.shift();
  const col = f.k === 'merge' ? MFX_COL[Math.min(MFX_COL.length - 1, Math.max(0, (f.lv || 1) - 1))] : f.joke ? '#ffd34d' : f.k === 'mega' ? '#ffb347' : '#8affc8';
  ui.mfx.push({ k: f.k, x: f.x, y: f.y, from: lite ? null : f.from, list: lite ? null : f.list, zx: f.zx, zy: f.zy, joke: !!f.joke, up: !!f.up, col, fancy, t0: now, seed: Math.random() * 6 });
  ui.pops.set(`${f.x},${f.y}`, now + (f.k === 'combo' && !lite ? 220 : 0));
  if (f.k === 'combo') {
    ui.chain = now - ui.chain.t < 4000 ? { n: ui.chain.n + 1, t: now } : { n: 1, t: now };
    const i = PATH_IDX.get(`${f.x},${f.y}`);
    if (ui.chain.n >= 2 && i !== undefined) ui.floats.push({ idx: i, text: `콤보 ×${ui.chain.n}`, col: '#ffd34d', t0: now, dx: 0 });
    if (f.joke && i !== undefined) ui.floats.push({ idx: i, text: '🎉 족보!', col: '#ffe27a', t0: now, dx: 0 });
  }
  if (fancy && (f.k !== 'merge' || (f.lv || 1) >= 4)) ui.shake = { t0: now, dur: f.k === 'mega' ? 380 : 260, amp: f.k === 'mega' ? 5 : 3 };
}
// v2.182.0 비밀 슬라임을 선택하면 닿는 칸을 바닥에 색으로 표시 (주변 8칸 = 초록 · 상하좌우 = 주황)
function drawWide(ctx, g, cw, ch) {
  const c = ui.sel?.t === 'c' ? getCell(g, ui.sel.x, ui.sel.y, ui.sel.z || 0) : null, w = c?.kind === 'joke' && !g.wideOff ? wideOf(c.key) : null; if (!w) return;
  ctx.save(); ctx.fillStyle = ctx.strokeStyle = w === 'aura' ? '#4fd97a' : '#ff9a4a'; ctx.lineWidth = 3;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = ui.sel.x + dx, y = ui.sel.y + dy; if ((!dx && !dy) || (w === 'cross' && dx && dy) || x < 0 || y < 0 || x >= CFG.W || y >= CFG.H) continue;
    ctx.globalAlpha = 0.3; roundRect(ctx, x * cw + 3, y * ch + 3, cw - 6, ch - 6, 7); ctx.fill(); ctx.globalAlpha = 0.95; ctx.stroke();
  }
  ctx.restore();
}
// v2.82.0 필살기 연출: 상단 배너(1.2초) + 발동 슬라임 칸 번쩍임 + 대상 고블린 작은 표시. 화려는 입자 · 흔들림 · 색 번쩍임이 더해진다
const ULT_MARK = { retreat: '✨', confuse: '❓', freeze: '❄', blast: '💥' };
function ultFx(f, now) {
  const T = ULT_TYPES[f.t]; if (!T) return;
  const fancy = fxFancy(), lite = ui.auto || ui.speed >= 3;
  let el = $('ultBanner');
  if (!el) { el = document.createElement('div'); el.id = 'ultBanner'; el.className = 'ultbanner'; el.setAttribute('role', 'status'); $('app').appendChild(el); }
  el.innerHTML = f.vol ? `⚡ <b>도핑 필살기</b> ${f.vol.map(t => ULT_TYPES[t].icon + (f.vol.length > 4 ? '' : escHtml(ULT_TYPES[t].name))).join(' ')}` : `${T.icon} <b>${escHtml(f.name)}</b> 필살기 · ${escHtml(T.name)}`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(ui.ultTimer); ui.ultTimer = setTimeout(() => el.classList.remove('show'), 1200);
  const big = volleyFx(f, now);
  if (!big && ui.mfx.length >= MFX_MAX) ui.mfx.shift();
  if (!big) ui.mfx.push({ k: 'ult', x: f.x, y: f.y, t: f.t, col: '#ffd34d', fancy: fancy && !lite, t0: now, seed: Math.random() * 6 });
  const mark = ULT_MARK[f.t];
  if (mark && !lite && !big) for (const i of [...new Set(f.idx || [])].slice(0, 6)) ui.floats.push({ idx: Math.min(PATH.length - 1, Math.max(0, i)), text: mark, col: '#ffe27a', t0: now, dx: 0 });
  const ci = PATH_IDX.get(`${f.x},${f.y}`);
  if (ci !== undefined) ui.floats.push({ idx: ci, text: `⚡${T.name}!`, col: '#ffd34d', t0: now, dx: 0 });
  if (fancy && !lite) ui.shake = { t0: now, dur: 300, amp: 3 };
}
// v2.152.0 도핑 필살기 전체 화면 이펙트: 길이 1초(실제 시간) · 자동 · 배속에서도 나옴 · VFX_GAP 안에 다시 발동하면 칸 이펙트만
const VFX_MS = 1000, VFX_GAP = 1500, VFX_COL = { freeze: '#8fd8ff', blast: '#ff8a3a', rescue: '#6dff92', retreat: '#6affe4', confuse: '#ff7bd0', barrier: '#ffd34d', weaken: '#ff5c5c', amp: '#c79bff', bonus: '#ffe04a' };
const calmFx = () => skipFx() || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;   // 번쩍임 · 흔들림 끄기
// 같은 묶음(f.vol)의 필살기를 하나의 이펙트로 모은다. 전체 화면 이펙트에 들어가면 true
function volleyFx(f, now) {
  if (!f.vol) return false;
  if (ui.vfx?.vol !== f.vol) {
    if (now - (ui.vfxAt ?? -1e9) < VFX_GAP) return false;
    ui.vfxAt = now; ui.vfx = { t0: now, vol: f.vol, list: [], flash: !calmFx() };
    if (!calmFx() && ui.speed < 5) ui.shake = { t0: now, dur: 260, amp: 3 };
  }
  if (ui.vfx.list.length >= 4) return false;   // 한 번에 4종까지만 크게 (나머지는 칸 이펙트)
  ui.vfx.list.push({ t: f.t, x: f.x, y: f.y, idx: f.idx || [] }); return true;
}
function drawVolley(ctx, cw, ch, now) {
  const v = ui.vfx; if (!v) return;
  const T = now - v.t0; if (T >= VFX_MS) { ui.vfx = null; return; }
  const W = cw * CFG.W, H = ch * CFG.H, R = Math.min(cw, ch), at = i => { const [x, y] = PATH[Math.min(PATH.length - 1, Math.max(0, i))]; return [(x + 0.5) * cw, (y + 0.5) * ch]; };
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  // 공통: 도핑 섬광 + 발동 슬라임에서 필드 끝까지 퍼지는 파동
  if (v.flash && T < 260) { ctx.globalAlpha = 0.30 * (1 - T / 260); ctx.fillStyle = '#ffb347'; ctx.fillRect(0, 0, W, H); }
  v.list.forEach((e, n) => {
    const t = T - n * 90; if (t < 0) return;
    const a = Math.min(1, t / 620), col = VFX_COL[e.t] || '#ffd34d', cx = (e.x + 0.5) * cw, cy = (e.y + 0.5) * ch, fade = 1 - a, ease = 1 - (1 - a) * (1 - a);
    ctx.globalAlpha = fade * 0.85; ctx.strokeStyle = col; ctx.lineWidth = 9 * fade + 2; ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(1, W * 0.75 * ease), Math.max(1, W * 0.62 * ease), 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = fade * 0.5; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, R * 0.55 * (1 - a * 0.4), 0, Math.PI * 2); ctx.fill();
    const tg = [...new Set(e.idx)].slice(0, 8);
    if (e.t === 'blast' && tg.length) {   // 몰린 고블린 가운데에서 폭발
      const [x, y] = at(tg[0]), r = R * (0.4 + 1.5 * ease), g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, '#fff6d0'); g.addColorStop(0.35, '#ffb040'); g.addColorStop(0.75, 'rgba(255,90,30,.75)'); g.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.globalAlpha = fade; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 5 * fade + 1; for (let k = 0; k < 10; k++) { const q = k / 10 * 6.283 + 0.3; ctx.beginPath(); ctx.moveTo(x + Math.cos(q) * r * 0.55, y + Math.sin(q) * r * 0.55); ctx.lineTo(x + Math.cos(q) * r * 1.1, y + Math.sin(q) * r * 1.1); ctx.stroke(); }
    } else if (e.t === 'freeze') {   // 가장자리부터 어는 서리
      const g = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.75); g.addColorStop(0, 'rgba(160,225,255,.10)'); g.addColorStop(1, 'rgba(120,205,255,.85)');
      ctx.globalAlpha = fade; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (e.t === 'rescue') {   // 회복 십자가 떠오름
      ctx.fillStyle = col; ctx.globalAlpha = fade; for (let k = 0; k < 14; k++) { const x = ((k * 0.37 + 0.08) % 1) * W, y = ((k * 0.61 + 0.2) % 1) * H - ease * ch * 0.7, z = R * 0.10; ctx.fillRect(x - z * 1.4, y - z * 0.5, z * 2.8, z); ctx.fillRect(x - z * 0.5, y - z * 1.4, z, z * 2.8); }
    } else if (e.t === 'barrier') {   // 거점 앞 보호막
      const [x, y] = at(PATH.length - 1), r = R * (0.45 + 0.35 * ease), g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r); g.addColorStop(0, 'rgba(255,225,120,.1)'); g.addColorStop(1, 'rgba(255,205,60,.8)');
      ctx.globalAlpha = fade; ctx.fillStyle = g; ctx.strokeStyle = '#fff0b0'; ctx.lineWidth = 4; ctx.beginPath(); for (let k = 0; k < 6; k++) { const q = k / 6 * 6.283 + 0.52; ctx.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {   // 대상 고블린 위 표시: 혼란 소용돌이 · 약화 조준점 · 후퇴 화살표 등
      const list = tg.length ? tg : [...new Set(ui.g.goblins.filter(g => !g.dead).map(g => g.idx))].slice(0, 8);
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.globalAlpha = Math.min(1, fade * 1.6);
      for (const i of list) { const [x, y0] = at(i), y = y0 - ch * 0.12, r = R * 0.26;
        ctx.beginPath();
        if (e.t === 'confuse') for (let k = 0; k <= 26; k++) { const q = k / 26 * 11 + t / 90, rr = r * k / 26; ctx.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); }
        else if (e.t === 'weaken') { const z = r * (1.6 - 0.6 * ease); ctx.arc(x, y, z, 0, 6.283); for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + p * z * 0.5, y + q * z * 0.5); ctx.lineTo(x + p * z * 1.4, y + q * z * 1.4); } }
        else if (e.t === 'retreat') for (let k = 0; k < 3; k++) { const xx = x + r * (0.8 - k * 0.7) - ease * r; ctx.moveTo(xx, y - r * 0.6); ctx.lineTo(xx - r * 0.6, y); ctx.lineTo(xx, y + r * 0.6); }
        else ctx.arc(x, y, r * (0.4 + 0.6 * ease), 0, 6.283);
        ctx.stroke(); }
    }
  });
  ctx.restore(); ctx.globalAlpha = 1;
}
function popScale(x, y, now) {
  const t0 = ui.pops.get(`${x},${y}`); if (t0 === undefined) return 1;
  const p = (now - t0) / 280;
  if (p < 0) return 1;
  if (p >= 1) { ui.pops.delete(`${x},${y}`); return 1; }
  return 1 + 0.2 * Math.sin(p * Math.PI * 2) * (1 - p);   // 늘어났다 찌그러졌다 제자리 (뿌요 느낌)
}
function sparkles(ctx, cx, cy, r, n, col, a, seed, size) {
  ctx.fillStyle = col; ctx.globalAlpha = Math.max(0, 1 - a);
  for (let k = 0; k < n; k++) {
    const ang = (k / n) * Math.PI * 2 + seed, rr = r * (0.55 + 0.45 * a), sz = size * (1 - a * 0.7);
    const px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr * 0.8;
    ctx.beginPath(); ctx.moveTo(px, py - sz); ctx.lineTo(px + sz * 0.4, py); ctx.lineTo(px, py + sz); ctx.lineTo(px - sz * 0.4, py); ctx.closePath(); ctx.fill();   // ✦ 모양
  }
  ctx.globalAlpha = 1;
}
function ring(ctx, cx, cy, r, col, a, lw = 3) {
  ctx.globalAlpha = Math.max(0, 1 - a); ctx.strokeStyle = col; ctx.lineWidth = lw * (1 - a * 0.6);
  ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.8, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
}
function drawMergeFx(ctx, cw, ch, now) {
  ui.mfx = ui.mfx.filter(e => now - e.t0 < (e.k === 'ult' ? 900 : e.k === 'mega' ? 700 : e.k === 'combo' ? 650 : 420));
  for (const e of ui.mfx) {
    const t = now - e.t0, cx = e.x * cw + cw / 2, cy = e.y * ch + ch * 0.58, R = Math.min(cw, ch);
    if (e.k === 'merge') {
      if (e.from && t < 160) {   // 끌려오는 잔상 선
        const fx = e.from.x * cw + cw / 2, fy = e.from.y * ch + ch * 0.58, p = t / 160;
        ctx.globalAlpha = 1 - p; ctx.strokeStyle = e.col; ctx.lineWidth = 5 * (1 - p); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(fx + (cx - fx) * p * 0.6, fy + (cy - fy) * p * 0.6); ctx.lineTo(cx, cy); ctx.stroke(); ctx.globalAlpha = 1;
      }
      const a = t / 420;
      ring(ctx, cx, cy, R * (0.25 + 0.4 * a), e.col, a);
      sparkles(ctx, cx, cy, R * 0.5, e.fancy ? 12 : 5, e.col, a, e.seed, e.fancy ? 6 : 5);
      if (e.fancy && t < 120) { ctx.globalAlpha = 0.35 * (1 - t / 120); ctx.fillStyle = '#fff'; ctx.fillRect(e.x * cw + 2, e.y * ch + 2, cw - 4, ch - 4); ctx.globalAlpha = 1; }
    } else if (e.k === 'combo') {
      if (e.list && t < 240) {   // 재료 칸 → 결과 칸 연결선 + 빛 알갱이
        const p = t / 240;
        for (const q of e.list) {
          const fx = q.x * cw + cw / 2, fy = q.y * ch + ch * 0.58;
          ctx.globalAlpha = 0.8 * (1 - p * 0.5); ctx.strokeStyle = e.col; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(cx, cy); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fx + (cx - fx) * p, fy + (cy - fy) * p, 4, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        }
      }
      const tb = Math.max(0, t - (e.list ? 220 : 0)), a = Math.min(1, tb / 420);
      if (tb > 0) {
        ring(ctx, cx, cy, R * (0.3 + 0.6 * a), e.col, a, 4);
        sparkles(ctx, cx, cy, R * 0.6, (e.joke ? 10 : 7) + (e.fancy ? 8 : 0), e.col, a, e.seed, e.joke ? 7 : 6);
        if (e.fancy) { ring(ctx, cx, cy, R * (0.15 + 1.0 * a), '#fff', a, 2); if (tb < 140) { ctx.globalAlpha = 0.4 * (1 - tb / 140); ctx.fillStyle = e.col; ctx.fillRect(e.x * cw + 2, e.y * ch + 2, cw - 4, ch - 4); ctx.globalAlpha = 1; } }
      }
    } else if (e.k === 'ult') {   // 예고(칸이 두 번 번쩍) → 퍼지는 링
      const a = Math.min(1, t / 900), pulse = 0.5 + 0.5 * Math.sin(t / 55);
      ctx.globalAlpha = Math.max(0, 1 - a) * (0.55 + 0.45 * pulse); ctx.strokeStyle = e.col; ctx.lineWidth = 4; roundRect(ctx, e.x * cw + 3, e.y * ch + 3, cw - 6, ch - 6, 7); ctx.stroke(); ctx.globalAlpha = 1;
      ring(ctx, cx, cy, R * (0.3 + 0.9 * a), e.col, a, 4);
      sparkles(ctx, cx, cy, R * 0.7, e.fancy ? 14 : 6, e.col, a, e.seed, e.fancy ? 7 : 5);
      if (e.fancy) {   // 필드 전체를 은은하게 물들이는 색 (유형별)
        const tint = { freeze: '#8fd8ff', blast: '#ff9a4a', rescue: '#7dff9a', retreat: '#8affe9', confuse: '#ff8ac8' }[e.t];
        if (tint && t < 500) { ctx.globalAlpha = 0.16 * (1 - t / 500); ctx.fillStyle = tint; ctx.fillRect(0, 0, cw * CFG.W, ch * CFG.H); ctx.globalAlpha = 1; }
      }
    } else if (e.k === 'mega') {
      const a = Math.min(1, t / 700), zx = e.zx * cw, zy = e.zy * ch;
      ctx.globalAlpha = Math.max(0, 1 - a); ctx.strokeStyle = e.col; ctx.lineWidth = 6 * (1 - a * 0.5);
      ctx.strokeRect(zx + 2, zy + 2, cw * 3 - 4, ch * 3 - 4); ctx.globalAlpha = 1;
      ring(ctx, cx, cy, R * (0.4 + 1.6 * a), e.col, a, 5);
      sparkles(ctx, cx, cy, R * 1.0, e.fancy ? 18 : 8, e.col, a, e.seed, e.fancy ? 8 : 6);
      if (e.fancy) { ring(ctx, cx, cy, R * (0.2 + 2.2 * a), '#fff', a, 3); if (t < 150) { ctx.globalAlpha = 0.3 * (1 - t / 150); ctx.fillStyle = '#fff'; ctx.fillRect(zx, zy, cw * 3, ch * 3); ctx.globalAlpha = 1; } }
    }
  }
}
function flushFx() { if (ui.g && ui.g.fx.length) { collectFx(); ui.g.fx = []; } }
function collectFx() {
  const now = performance.now();
  for (const f of ui.g.fx) {
    if (f.k === 'boss') { bossBanner(f.t, null, f.b); if (f.t !== 'near') sfx('boss'); }
    if (f.k === 'kill') sfx('kill');
    if (f.k === 'merge') { sfx('merge', f.lv); mergeFx(f, now); }
    if (f.k === 'combo') { sfx('combo'); mergeFx(f, now); }
    if (f.k === 'mega') { sfx('mega'); mergeFx(f, now); if (ui.g.intro && ui.g.ch.goal[0][0] === 'mega' && (ui.g.ip?.mega || 0) < ui.g.ch.goal[0][1]) { ui.msg = `🌀 메가로 변신! 하나 더 만들어 볼까요? (${ui.g.ip?.mega || 0}/${ui.g.ch.goal[0][1]})`; ui.msgAt = now; } }
    if (f.k === 'ult') { if (!f.vol || f.vol[0] === f.t) sfx('ult'); ultFx(f, now); }
    if (f.k === 'bounty') sfx('bounty');
    if (f.k === 'round') sfx('round');
    if (f.k === 'event') { bossBanner('event', f.e); sfx('boss'); }
    if (f.k === 'debuff') bossBanner('debuff');
    if (f.k === 'rest') { bossBanner('rest'); sfx('round'); }
    if (f.k === 'dmg') {
      { const hc = hitFxCfg(); if (hc && f.a && f.who === 'g' && ui.speed <= hc.speed && ui.hits.length < hc.max) ui.hits.push({ idx: f.idx, a: f.a, t0: now }); }
      if (f.q) continue;   // v2.182.0 비밀 슬라임 범위 공격: 타격 효과만, 숫자는 없음
      const weak = f.who === 'g' && f.aff > 1, resist = f.who === 'g' && f.aff < 1;
      pushNum(f.idx, +f.v || 0, f.who === 'g' ? '-' : '▼', weak ? '!' : '', f.who !== 'g' ? '#ff7b7b' : weak ? '#ff8a1e' : resist ? '#b6a89c' : '#ffd34d', true);   // v2.143.0 합산 · 개수 제한
    }
    if (f.k === 'kill') ui.puffs.push({ idx: f.idx, t0: now, seed: Math.random() * 6 });
    if (f.k === 'heal') pushNum(f.idx, +f.v || 0, '+', '', '#7dff9a', false);
    if (f.k === 'leak') ui.baseHitUntil = now + 600;
    if (f.k === 'leak') ui.floats.push({ idx: f.idx, text: `거점 -${f.v}`, col: '#ff4040', t0: now, dx: 0 });
    if (f.k === 'eat') ui.floats.push({ idx: f.idx, text: '냠!', col: '#9be36a', t0: now, dx: 12 });
    if (f.k === 'stomp') ui.floats.push({ idx: f.idx, text: '쿵!', col: '#e0b07a', t0: now, dx: -14 });
    if (f.k === 'decay') { ui.floats.push({ idx: f.idx, text: '☢붕괴!', col: '#b6ff3a', t0: now, dx: 10 }); ui.puffs.push({ idx: f.idx, t0: now, seed: Math.random() * 6 }); }
    if (f.k === 'block') ui.floats.push({ idx: f.idx, text: '🛡막음', col: '#c9d4f0', t0: now, dx: 8 });
    if (f.k === 'rail') ui.floats.push({ idx: f.idx, text: '⇢관통', col: '#d8f0ff', t0: now, dx: -10 });
    if (f.k === 'slimeHit') { const i = PATH_IDX.get(`${f.x},${f.y}`); if (i !== undefined) ui.floats.push({ idx: i, text: '▼' + f.v, col: '#ff9a5a', t0: now, dx: (Math.random() - 0.5) * 14 }); }
  }
}

// 탑에서 막혔을 때(이번 판 신기록 실패) 환생 안내: 받을 돌이 있으면 효과와 함께 바로가기 버튼
function prestigeTip(record) {
  const gain = stoneGain(PROF);
  if (PROF.towerBest < PRESTIGE_MIN_FLOOR) return '<p style="color:var(--sub)">강화로 더 높이 오르세요.</p>';
  if (!gain) return '<p style="color:var(--sub)">강화로 더 높이 오르세요.</p>';
  if (record) return '<p style="color:var(--sub)">신기록!</p>';
  return `<div class="pretip"><b>🔮 막혔다면 환생해 보세요</b>
    <span>현자의 돌 <b>+${gain}</b> · 영구적으로 강해집니다</span>
    <button class="btn" id="ePre" type="button">🔮 환생 보기</button></div>`;
}

// ---------- ⚔ 보스 레이드 (v2.31.0) ----------
// 하루 RAID_PER_DAY회 (매일 05:00 한국 시간 초기화 · v2.189.1) · 보스 체력 ×3 · 제한 RAID_TIME초 · 기록 = 처치 시간
const RAID_INFO = { king: { img: 'goblin_king', name: '고블린 왕', note: `${CFG.RAID_KING_EVERY}초마다 호위병 ${CFG.RAID_KING_GUARDS}마리 소환 + 회복` }, giant: { img: 'goblin_giant', name: '오우거', note: `${CFG.RAID_OGRE_EVERY}초마다 3×3 지진 (슬라임 ${CFG.RAID_OGRE_SEAL}초 기절)` }, glutton: { img: 'goblin_glutton', name: '폭식', note: `Lv${CFG.RAID_GLUTTON_EAT} 이하 슬라임을 먹음` }, shield: { img: 'goblin_shield', name: '철벽 방패 고블린', note: `죽지 않는 탱커 · 3×3 전장에서 ${CFG.RAID_TIME}초 동안 준 피해가 점수 (메가 · 조합은 바깥 칸에서 만들어 올리기)` } };
// v2.33.3: 오늘 도전 시각(ts)을 남기고, 운영자가 횟수를 초기화하면(RAID_RESET = 서버 시각) 그 이전 도전은 세지 않는다
let RAID_RESET = 0;
// v2.34.0 이용 지표: 오늘(08:00 기준) 플레이 시간 · 레이드 도전 수 — 로그인 시 activity/{day}/{uid} 로 보냄
function actState() { const day = envDay(); if (!PROF.act || PROF.act.day !== day) PROF.act = { day, sec: 0, raid: 0, ms: 0 }; return PROF.act; }
function actTick(dt) { markAtt(); const a = actState(); a.ms = (a.ms || 0) + dt; if (a.ms >= 1000) { a.sec += Math.floor(a.ms / 1000); a.ms %= 1000; } }
function raidState() {
  const day = raidDay(); if (!PROF.raid || PROF.raid.day !== day) PROF.raid = { day, n: 0, ts: [], best: PROF.raid?.best || {} };
  const st = PROF.raid; st.best ||= {}; st.ts ||= []; st.dia |= 0; st.got60 = !!st.got60;   // v2.35.0 오늘 받은 💎 · 60% 💎 받음
  if (RAID_RESET > (st.resetAt || 0)) { st.resetAt = RAID_RESET; st.ts = st.ts.filter(t => t > RAID_RESET); st.n = st.ts.length; saveProf(true); }
  return st;
}
// v2.34.0 운영 설정 (config): 공지 · 버닝 이벤트 · 레이드 횟수 초기화. 마지막 값을 기기에 두고 시작 즉시 적용 → 서버 값으로 갱신
const LS_CONF = 'esd.config';
let CONF = null;
function applyConfig(c) {
  CONF = c && typeof c === 'object' ? c : null;
  setBurnConfig(CONF?.burn || null);
  setMergePassConfig(CONF?.mergePass || null);   // v2.43.0 🫧 겹치기 이용권 가격 · 시간
  setStoneHpConfig(CONF?.stoneHp);   // v2.67.0 현자의 돌 체력 보너스 (다음 판부터 적용)
  setTsConfig(CONF?.tseason);   // v2.173.0 탑 시즌 켜기/끄기 (값이 없으면 시즌 3부터 자동)
  setAwakenConfig(CONF?.awaken);   // v2.170.0 🫧 각성 켜기/끄기 (기본 꺼짐)
  const rr = +CONF?.raidReset || 0; if (rr > RAID_RESET) { RAID_RESET = rr; if (PROF.raid) raidState(); }
}
try { applyConfig(JSON.parse(lsGet(LS_CONF) || 'null')); } catch { /* 손상 무시 */ }
async function syncConfig() {
  try {
    const c = await fetchConfig(); if (!c) return false;
    const before = JSON.stringify(CONF); lsSet(LS_CONF, JSON.stringify(c)); applyConfig(c);
    return before !== JSON.stringify(CONF);
  } catch { return false; }   // 오프라인: 마지막 값 유지
}
const syncRaidReset = syncConfig;
const noticeOn = () => { const n = CONF?.notice; return !!(n && n.on && n.text && (!n.until || Date.now() < n.until)); };
const fmtWhen = ms => { const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()}(${'일월화수목금토'[d.getDay()]}) ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const raidLeftToday = () => (isAdminNow() ? 999 : Math.max(0, CFG.RAID_PER_DAY - raidState().n));   // v2.49.0 운영자는 횟수 제한 없음
const raidLeftText = () => (isAdminNow() ? '∞' : String(raidLeftToday()));
const weeklyBoss = () => raidBossOfSeason(seasonId());   // v2.50.0 이번 주 레이드 보스
const raidBossesNow = () => (isAdminNow() ? RAID_BOSSES : [weeklyBoss()]);   // 운영자는 3보스 모두
const raidOpenFor = () => isAdminNow() || raidOpen();
// v2.35.0 누적 접속일 (앱을 연 날 수, 08:00 기준) → 레이드 💰 기본값
function attTick() { const d = envDay(); if (PROF.attDay !== d) { PROF.att = (PROF.att | 0) + 1; PROF.attDay = d; saveProf(true); } return PROF.att | 0; }
const goldCfg = () => (validGoldCfg(CONF?.raidGold) ? CONF.raidGold : GOLD_DEFAULT);
const boxGoldCfg = () => (validGoldCfg(CONF?.boxGold) ? CONF.boxGold : goldCfg());   // v2.61.0 📦 박스 💰 기본: 운영자 페이지 설정(config/boxGold), 없으면 레이드 💰 기본과 같음
// 이번 시즌 내 기록 (기기): { sid, score:{boss}, days }
function seasonState() { const sid = seasonId(); if (!PROF.season || PROF.season.sid !== sid) PROF.season = { sid, score: {}, days: 0 }; PROF.season.score ||= {}; return PROF.season; }
const leftTime = ms => { const m = Math.max(0, Math.round(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m % 60}분` : `${m % 60}분`; };
// v2.31.1: 고블린 왕 · 오우거는 플레이어 전투력(챕터 5 기준 대비)에 따라 체력 · 공격 속도 증가. 폭식은 고정
function raidScale(boss, mods, deck) {
  const e = CFG.RAID_SCALE_HP[boss] || 0; if (!e) return { hp: 1, spd: 1 };
  const r = Math.max(1, powerOf(mods, deck) / powerOf(planMods(PLAN_LV[CORE_CHAPTERS]), null));
  const sc = { hp: Math.pow(r, e), spd: Math.min(CFG.RAID_SPD_MAX, Math.pow(r, CFG.RAID_SCALE_SPD)) };
  if (seasonNo(seasonId()) >= 2 && CFG.RAID_TOP.hp[boss]) { try { sc.dps = tankDpsCached(mods, deck); } catch { /* 계산 실패 시 기존 방식 */ } }   // v2.91.0 시즌 2~: 탱커 딜량으로 체력 결정 (v2.189.0 탱커 1등 기준)
  return sc;
}
let tdKey = '', tdVal = 0;
function tankDpsCached(mods, deck) { const k = JSON.stringify([mods, deck]); if (k !== tdKey) { tdVal = tankDps(mods, deck); tdKey = k; } return tdVal; }
const wb0 = () => weeklyBoss();
function showRaid(after = showHome) {
  syncRaidReset().then(ch => { if (ch && $('mTitle').textContent === '⚔ 보스 레이드' && !$('modal').classList.contains('hidden')) showRaid(after); });   // 운영자 횟수 초기화 · 설정 반영
  attTick();
  const st = raidState(), left = raidLeftToday(), open = raidOpenFor(), ss = seasonState(), base = goldBase(PROF.att, goldCfg());
  const head = raidOpen()
    ? `<div class="season on">🗓 <b>${seasonLabel(ss.sid)}</b> 진행 중 · 토 17:00 마감까지 <b>${leftTime(seasonClose(ss.sid) - Date.now())}</b><br>이번 주 보스: <b>${BOSS_INFO[wb0()].icon} ${RAID_INFO[wb0()].name}</b> <small>(다음 주 보스는 월요일 05:00에 정해집니다)</small><br><small>🎁 시즌 보상: ${seasonLen(ss.sid)}주 출석 ${seasonAttTiers(ss.sid).map(t => `${t.days}일 💰${t.dia ? `+💎${t.dia}` : ''}${t.boxes ? `+${CHEST_IMG}` : ''}`).join(' · ')} (${seasonLen(ss.sid)}주차 정산 때 지급)</small></div>`
    : `<div class="season off">🌙 <b>레이드 휴식</b> · 다음 시즌 <b>월요일 05:00</b> 시작 (${leftTime(nextOpen() - Date.now())} 남음)</div>`;
  const wb = weeklyBoss(), lockedRaid = !raidUnlocked();
  const cards = raidBossesNow().map(b => { const r = RAID_INFO[b], best = st.best[b];
    return `<div class="raidcard"><img src="assets/${r.img}.png" alt=""><div class="rinfo"><b>${BOSS_INFO[b].icon} ${r.name}</b><small>${r.note} · 😡 50%·25%에서 분노 · 💨 칸마다 ${CFG.RAID_HOLD}초 뒤 돌파</small>
      <small class="best">📊 이번 주 <b>${(ss.score[b] || 0).toLocaleString()}점</b> · <span id="rtop-${b}">순위 …</span>${best ? ` · ⏱ 최단 ${best}초` : ''}</small></div>
      <div class="rbtns"><button class="btn ${left && open && !lockedRaid ? '' : 'cant'}" data-raid="${b}">${lockedRaid ? '🔒 챕터 3' : '⚔ 도전'}</button><button class="btn sm" data-rrank="${b}">순위</button></div></div>`; }).join('');
  // v2.62.0 📖 더보기: 점수 산정 · 체력별 골드 · 다이아 지급표 · 시즌 보상 (탭)
  const moreTabs = [
    ['score', '점수 산정', `<ul class="rmlist"><li>점수 = 그 판에 <b>깎은 체력 %</b> (최대 100)</li><li><b>처치</b> 시 100 + 남은 시간 3초마다 +1 (최대 +60)</li><li>이번 주 보스의 점수가 한 주 동안 <b>쌓여</b> 순위를 정합니다</li></ul><p class="tiernote">예) 90초 만에 처치 → 100 + 30 = 130점</p>`],
    ['gold', '체력별 골드', `<table class="tiers"><tr><th>그 판에 깎은 체력</th><th>💰</th></tr>
      <tr><td>${TIERS[0]}% 이상</td><td>${base.toLocaleString()}</td></tr><tr><td>${TIERS[1]}% 이상</td><td>${(base * 2).toLocaleString()}</td></tr>
      <tr><td>${TIERS[2]}% 이상</td><td>${(base * 3).toLocaleString()}</td></tr><tr><td>처치</td><td>${(base * 4).toLocaleString()} + 속도 최대 ${(base * 4).toLocaleString()}</td></tr></table>
      <p class="tiernote">💰 기본 = 누적 접속 ${PROF.att | 0}일 기준 ${base.toLocaleString()}</p>`],
    ['dia', '다이아', `<table class="tiers"><tr><th>조건</th><th>💎</th></tr>
      <tr><td>${TIERS[1]}% 이상 (하루 첫 달성)</td><td>1</td></tr><tr><td>${TIERS[2]}% 이상 · 처치 (판마다)</td><td>1</td></tr>
      <tr><td>하루 최대</td><td>${DIA_PER_DAY} (오늘 ${st.dia}/${DIA_PER_DAY})</td></tr><tr><td>주간 순위 1·2·3위 (토 17:00)</td><td>${RANK_DIA.join(' · ')}</td></tr>
      <tr><td>참가상 (${PART_DAYS}일 이상 도전)</td><td>💰 ${(base * PART_MUL).toLocaleString()}</td></tr></table>`],
    ['season', '시즌 보상', `<table class="tiers"><tr><th>${seasonLen(ss.sid)}주 출석 (${seasonAttCount(ss.sid)}일 중)</th><th>보상</th></tr>
      ${seasonAttTiers(ss.sid).map(t => `<tr><td>${t.days}일</td><td>💰 ${(base * t.mul).toLocaleString()}${t.dia ? ` · 💎${t.dia}` : ''}${t.boxes ? ` · ${CHEST_IMG} ${t.boxes}` : ''}</td></tr>`).join('')}</table>
      <p class="tiernote">레이드 참여와 무관 · ${seasonLen(ss.sid)}주차 토 17:00 정산 때 지급</p>`],
  ];
  const tiers = `<details class="raidmore"><summary>📖 더보기 · 점수 · 보상표</summary><div class="rmtabs">${moreTabs.map(([k, l], i) => `<button type="button" class="${i ? '' : 'on'}" data-rmt="${k}">${l}</button>`).join('')}</div>
    ${moreTabs.map(([k, , h], i) => `<div class="rmpane" data-rmp="${k}"${i ? ' hidden' : ''}>${h}</div>`).join('')}</details>`;
  // v2.50.2 순서: 시즌 안내 → 이번 주 순위 → 점수 방법 안내 → 도전
  const rankBox = `<div class="rtopbox"><b>🏆 이번 주 ${BOSS_INFO[wb].icon} ${RAID_INFO[wb].name} 순위</b><div class="rwd">${RANK_DIA.map((d, i) => `<span><em>${['🥇', '🥈', '🥉'][i]}</em> ${i + 1}위 <b>💎${d}</b></span>`).join('')}</div><small class="rsub">토 17:00 정산 · 이번 주 보스 점수 기준</small><div id="raidTop"><p class="empty">순위 불러오는 중…</p></div></div>`;
  showModal('⚔ 보스 레이드', `${head}${rankBox}
    ${lockedRaid ? `<p class="tnote">🔒 챕터 ${RAID_UNLOCK_CH}을 클리어하면 도전할 수 있습니다. 순위는 지금도 볼 수 있어요.</p>` : ''}<p class="raidleft">오늘 남은 도전 <b>${open ? raidLeftText() : 0}/${isAdminNow() ? '∞' : CFG.RAID_PER_DAY}</b>회 <small>(매일 05:00 충전 · 월 05:00 ~ 토 17:00)</small></p><p class="tnote" id="raidWait" hidden></p>${cards}${tiers}
    ${ACC ? '' : '<p style="color:var(--sub);font-size:12px">로그인해야 주간 순위와 순위 보상에 참여할 수 있습니다.</p>'}`, { okText: '◀ 홈', onOk: after });
  document.querySelectorAll('[data-raid]').forEach(el => { el.onclick = () => startRaid(el.dataset.raid, after); });
  document.querySelectorAll('[data-rmt]').forEach(el => { el.onclick = () => { document.querySelectorAll('[data-rmt]').forEach(b => b.classList.toggle('on', b === el)); document.querySelectorAll('[data-rmp]').forEach(p => { p.hidden = p.dataset.rmp !== el.dataset.rmt; }); }; });
  document.querySelectorAll('[data-rrank]').forEach(el => { el.onclick = () => showRaidRank(el.dataset.rrank, after); });
  flushRaidQ().catch(() => ({})).then(() => { const e = $('raidWait'), n = ACC ? RAIDQ.count(ACC.uid) : 0; if (e) { e.hidden = !n; e.textContent = `⏳ 등록을 기다리는 점수 ${n}판 · 인터넷이 연결되면 자동으로 등록합니다`; } return Promise.all([fetchSeason(ss.sid, wb, 100), loadTitles()]); }).then(([r]) => { const el = $('raidTop'); if (!el) return;
    if (!r.ok) { el.innerHTML = '<p class="empty">순위를 불러오지 못했습니다.</p>'; return; }
    const list = r.list.filter(v => !(ACC && isAdminNow() && v.uid === ACC.uid)), medal = ['🥇', '🥈', '🥉'];
    const mine = v => (ACC && v.uid === ACC.uid ? ' me' : ''), myIdx = ACC ? list.findIndex(v => v.uid === ACC.uid) : -1;
    const hero = v => `<div class="hero1${mine(v)}"${pcAttr(v)}><span class="crown">👑</span><div class="hn"><b>${escHtml(nameOf(v))}</b>${rankTtl(v)}<small>🥇 1위 · ${(+v.score).toLocaleString()}점</small></div><span class="hrw">💎${RANK_DIA[0]}</span></div>`;
    const row = (v, i) => `<div class="rrow${mine(v)}"${pcAttr(v)}><span class="n">${medal[i] || i + 1}</span><span class="nm">${escHtml(nameOf(v))}${rankTtl(v)}</span><span class="sc">${(+v.score).toLocaleString()}점</span><span class="rw">${i < RANK_DIA.length ? `💎${RANK_DIA[i]}` : ''}</span></div>`;
    el.innerHTML = list.length ? `${hero(list[0])}${list.slice(1, 5).map((v, i) => row(v, i + 1)).join('')}${myIdx >= 5 ? `<p class="mine">내 순위 ${myIdx + 1}위 / ${list.length}명</p>` : ''}` : '<p class="empty">아직 기록이 없습니다. 첫 기록의 주인공이 되어 보세요!</p>';
  }).catch(() => {});
  for (const b of raidBossesNow()) fetchSeason(ss.sid, b, 100).then(r => { const e = $(`rtop-${b}`); if (!e) return;
    if (!r.ok) { e.textContent = '순위 -'; return; }
    const i = ACC ? r.list.findIndex(v => v.uid === ACC.uid) : -1;
    e.textContent = i >= 0 ? `현재 ${i + 1}위 / ${r.list.length}명` : r.list.length ? `1위 ${r.list[0].score.toLocaleString()}점` : '아직 기록 없음'; }).catch(() => {});
}
// v2.189.2 등록하지 못한 레이드 점수 다시 보내기: 레이드 화면 · 판이 끝날 때 · 앱을 켤 때 · 인터넷이 다시 연결될 때
const RAIDQ = makeRaidQueue({ get: () => lsGet('esd.raidQ'), set: v => lsSet('esd.raidQ', v) }, async (x, onTry) => {
  if (!ACC || ACC.uid !== x.uid) return { ok: false, msg: '로그인이 필요합니다.' };
  const r = await submitSeason(ACC, x.sid, x.boss, x, myTitleCode(), onTry);
  if (r.account && ACC?.uid === r.account.uid) setAcc({ ...ACC, ...r.account });
  if (r.ok && x.killed) submitRaid(ACC, x.boss, x.sec, myTitleCode()).catch(() => {});
  return r;
});
async function flushRaidQ() {
  if (!ACC || !RAIDQ.count(ACC.uid)) return;
  if (await checkAdmin()) { RAIDQ.clear(ACC.uid); return; }
  await RAIDQ.flush(ACC.uid);
}
window.addEventListener('online', () => { flushRaidQ().catch(() => {}); });
setTimeout(() => { flushRaidQ().catch(() => {}); }, 4000);
async function showRaidRank(boss, after, tab = 'week') {
  const title = `🏆 ${RAID_INFO[boss].name} 순위`;
  const tabs = `<div class="tabs">${[['week', '📊 이번 주 점수'], ['last', '🗓 지난 시즌'], ['best', '⏱ 최단 기록']].map(([k, l]) => `<button class="btn ${k === tab ? 'on' : ''}" data-rt="${k}">${l}</button>`).join('')}</div>`;
  showModal(title, `${tabs}<p>불러오는 중…</p>`, { okText: '◀ 레이드', onOk: () => showRaid(after) });
  document.querySelectorAll('[data-rt]').forEach(el => { el.onclick = () => showRaidRank(boss, after, el.dataset.rt); });
  const [adm] = await Promise.all([checkAdmin(), loadTitles()]), hideMe = l => (adm && ACC ? l.filter(v => v.uid !== ACC.uid) : l);
  const rcls = (v, i) => { const c = [ACC && v.uid === ACC.uid ? 'me' : '', i === 0 ? 'r1' : ''].filter(Boolean).join(' '); return c ? ` class="${c}"` : ''; };   // 내 줄 · 1위 줄
  let html = '';
  if (tab === 'best') {
    const r = await fetchRaidRanking(boss, 20);
    html = !r.ok ? `<p>순위를 불러오지 못했습니다. ${escHtml(r.msg || '')}</p>` : !hideMe(r.list).length ? '<p>아직 기록이 없습니다.</p>'
      : `<table class="rank"><tr><th>순위</th><th>닉네임</th><th>처치 시간</th></tr>${hideMe(r.list).map((v, i) => `<tr${rcls(v, i)}${pcAttr(v)}><td>${i === 0 ? '👑' : i + 1}</td><td>${escHtml(nameOf(v))}${rankTtl(v)}</td><td>${v.sec}초</td></tr>`).join('')}</table><p style="color:var(--sub);font-size:12px">명예 기록 (보상 없음)</p>`;
  } else if (tab === 'last') {
    const sid = seasonId() - (raidOpen() ? 1 : 0), r = await fetchSeasonResult(sid);
    const w = r.ok && r.result?.winners?.[boss];
    html = w && w.length ? `<p>${seasonLabel(sid)} 결과 (토 17:00 정산)</p><table class="rank"><tr><th>순위</th><th>닉네임</th><th>점수</th><th>보상</th></tr>${w.map((v, i) => `<tr${rcls(v, i)}${pcAttr(v)}><td>${i === 0 ? '👑' : v.rank}</td><td>${escHtml(nameOf(v))}${rankTtl(v)}</td><td>${(+v.score).toLocaleString()}</td><td>💎${v.dia}</td></tr>`).join('')}</table>`
      : `<p>${seasonLabel(sid)} 결과가 아직 없습니다.</p>`;
  } else {
    const r = await fetchSeason(seasonId(), boss, 50), list = r.ok ? hideMe(r.list) : [];
    html = !r.ok ? `<p>순위를 불러오지 못했습니다. ${escHtml(r.msg || '')}</p>` : !list.length ? '<p>이번 주 기록이 아직 없습니다. 첫 점수에 도전해 보세요!</p>'
      : `<table class="rank"><tr><th>순위</th><th>닉네임</th><th>점수</th><th>판</th><th>보상</th></tr>${list.map((v, i) => `<tr${rcls(v, i)}${pcAttr(v)}><td>${i === 0 ? '👑' : i + 1}</td><td>${escHtml(nameOf(v))}${rankTtl(v)}</td><td>${v.score.toLocaleString()}</td><td>${v.n}</td><td>${i < RANK_DIA.length ? `💎${RANK_DIA[i]}` : ''}</td></tr>`).join('')}</table>`;
  }
  if ($('mTitle').textContent !== title) return;
  $('mBody').innerHTML = tabs + html;
  document.querySelectorAll('[data-rt]').forEach(el => { el.onclick = () => showRaidRank(boss, after, el.dataset.rt); });
}
function startRaid(boss, after) {
  if (!raidUnlocked()) { showModal('⚔ 보스 레이드', `<p>챕터 ${RAID_UNLOCK_CH}을(를) 클리어하면 도전할 수 있습니다.</p>`, { okText: '◀ 레이드', onOk: () => showRaid(after) }); return; }
  if (!isAdminNow() && boss !== weeklyBoss()) { showModal('⚔ 보스 레이드', `<p>이번 주 보스는 <b>${BOSS_INFO[weeklyBoss()].icon} ${RAID_INFO[weeklyBoss()].name}</b>입니다. 다른 보스는 도전할 수 없습니다.</p>`, { okText: '◀ 레이드', onOk: () => showRaid(after) }); return; }   // v2.50.0 주간 보스
  if (!raidOpenFor()) { showModal('⚔ 보스 레이드', `<p>🌙 지금은 레이드 휴식 시간입니다 (토 17:00 ~ 월 05:00). 다음 시즌은 <b>월요일 05:00</b>에 시작합니다.</p>`, { okText: '◀ 레이드', onOk: () => showRaid(after) }); return; }
  if (!raidLeftToday()) { showModal('⚔ 보스 레이드', `<p>오늘 도전 횟수(${CFG.RAID_PER_DAY}회)를 모두 썼습니다. 매일 05:00(한국 시간)에 다시 채워집니다.</p>`, { okText: '◀ 레이드', onOk: () => showRaid(after) }); return; }
  showDeck({ okText: `⚔ ${RAID_INFO[boss].name} 레이드 시작 (남은 ${raidLeftText()}회)`, cancelText: '◀ 레이드', onCancel: () => showRaid(after),
    onConfirm: () => { const st = raidState(); st.n += 1; st.ts.push(Date.now()); actState().raid += 1; saveProf(true); clearSave(); newGame(CORE_CHAPTERS, 1, boss); } });   // v2.105.0 레이드는 오늘의 퀘스트에서 제외
}
// v2.35.0 레이드 결과: 깎은 체력 % → 단계 보상 · 주간 점수 (처치는 최단 기록도 등록)
function raidEnd(g) {
  const tank = !!g.tank, dmg = tank ? Math.round(g.tank.dmg) : 0;   // v2.89.0 탱커 레이드: 처치가 아니라 3분 동안 준 피해가 점수
  const killed = !tank && g.phase === 'won', sec = g.raidTime || CFG.RAID_TIME, pct = killed ? 100 : (g.raidPct || 0), st = raidState(), b = RAID_INFO[g.raid];
  const rw = runReward({ pct, killed, sec, att: attTick(), cfg: goldCfg(), day: { dia: st.dia, got60: st.got60 } });
  if (tank) rw.score = tankScore(dmg);   // v2.141.0 제곱근 곡선
  st.dia = rw.day.dia; st.got60 = rw.day.got60;
  if (killed && CFG.RAID_TIME - sec <= 3) { PROF.st = sanitizeSt(PROF.st); PROF.st.raid3++; }   // v2.115.2 칭호 미션: 남은 시간 3초 이내 처치
  PROF.gold += rw.gold; PROF.totalGold = (PROF.totalGold || 0) + rw.gold; PROF.crystals = (PROF.crystals || 0) + rw.dia;
  const prev = st.best[g.raid], rec = killed && (!prev || sec < prev); if (rec) st.best[g.raid] = sec;
  const ss = seasonState(), sameSeason = raidOpen(); if (sameSeason) { ss.score[g.raid] = (ss.score[g.raid] || 0) + rw.score; ss.days |= seasonDayBit(); }
  saveProf(true);
  const tierName = ['30% 미만', `${TIERS[0]}% 단계`, `${TIERS[1]}% 단계`, `${TIERS[2]}% 단계`, '처치'][rw.tier];
  let body = tank ? `<p>${BOSS_INFO[g.raid].icon} <b>${b.name}</b> · ⏱ 3분 종료</p>
    <p class="raidtime">총 피해 <b>${dmg.toLocaleString()}</b> → +<b>${rw.score.toLocaleString()}</b>점 <small>(${tierName})</small> · 이번 주 ${(ss.score[g.raid] || 0).toLocaleString()}점</p>
    <p>보상: 💰 ${rw.gold.toLocaleString()}${rw.dia ? ` · 💎 ${rw.dia}` : ''} <small>(오늘 💎 ${st.dia}/${DIA_PER_DAY})</small></p>`
    : `<p>${BOSS_INFO[g.raid].icon} <b>${b.name}</b> · ${killed ? `⏱ <b>${sec}초</b> 처치${rec ? ' <span class="evt">최단 기록!</span>' : ''}` : g.raidTimeout ? '⏱ 3분 종료' : '🏰 거점 함락'}</p>
    <div class="raidpct"><div class="bar"><i style="width:${pct}%"></i></div><b>${pct}%</b></div>
    <p class="raidtime">+<b>${rw.score}</b>점 <small>(${tierName})</small> · 이번 주 ${(ss.score[g.raid] || 0).toLocaleString()}점</p>
    <p>보상: 💰 ${rw.gold.toLocaleString()}${rw.dia ? ` · 💎 ${rw.dia}` : ''} <small>(오늘 💎 ${st.dia}/${DIA_PER_DAY})</small></p>`;
  body += ACC ? '<p id="raidRankMsg" style="color:var(--sub)">주간 점수 등록 중…</p>' : '<p style="color:var(--sub)">로그인하면 주간 순위에 참여할 수 있습니다.</p>';
  const rqItem = ACC && sameSeason ? { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, uid: ACC.uid, sid: seasonId(), boss: g.raid, score: rw.score, killed, sec, dayBit: seasonDayBit(), att: PROF.att | 0 } : null;
  if (rqItem) RAIDQ.add(rqItem);   // v2.189.2 먼저 기기에 보관한 뒤 등록 → 인터넷이 끊기거나 앱을 꺼도 사라지지 않음
  if (rqItem) checkAdmin().then(async adm => {
    if (adm) { RAIDQ.clear(rqItem.uid); return { ok: true, msg: '🛠 운영자 계정은 순위에 등록되지 않습니다.' }; }
    await flushRaidQ(); const r = RAIDQ.result(rqItem.id) || { ok: false, msg: '' };
    const l = r.ok ? await fetchSeason(seasonId(), g.raid, 100) : null, i = l?.ok ? l.list.findIndex(v => v.uid === ACC.uid) : -1;
    return { ...r, msg: r.ok ? `📊 주간 ${r.entry.score.toLocaleString()}점${i >= 0 ? ` · 현재 ${i + 1}위` : ''}` : r.msg };
  }).then(r => { if (r.account) setAcc({ ...ACC, ...r.account }); const e = $('raidRankMsg'); if (e) e.textContent = r.ok ? r.msg : `⏳ 점수를 아직 등록하지 못했습니다. 보관해 두었다가 자동으로 다시 등록합니다. ${r.msg || ''}`; }).catch(() => {});
  showModal(killed ? '🏆 레이드 처치!' : '⚔ 레이드 종료', body, { okText: '⚔ 레이드 목록', onOk: () => showRaid(), altText: '🏠 홈', onAlt: showHome });
}

// v2.41.0 챕터 종료 보상 카드: 💰 골드(버닝 보너스 포함) · 💎 다이아 · 📜 레시피 조각(실루엣 · n/4) · 에메랄드
// ⭐ 육성 조각 칸: 판 결과 · 빠른 클리어 결과 공용
const growTile = d => `<div class="rw-tile ${d?.got ? 'gold' : 'none'}"><div class="rw-ic">⭐</div><b>${d?.got ? `+${d.got}` : '-'}</b><small>육성 조각<br>오늘 ${d ? d.today : growToday(PROF, envDay())}/${GROW.perDay}</small></div>`;
function rewardCard(g, bonus, rd, rj, emGot, gd) {
  const tile = (icon, val, sub, cls = '') => `<div class="rw-tile ${cls}"><div class="rw-ic">${icon}</div><b>${val}</b><small>${sub}</small></div>`;
  const tiles = [
    tile('💰', fmt((g.gold | 0) + (bonus | 0)), bonus ? `판 ${fmt(g.gold | 0)} + 🔥 ${fmt(bonus)}` : '골드'),
    tile('💎', g.crystals | 0, '다이아', g.crystals ? '' : 'none'),
    rd?.complete ? tile(`<img src="assets/slime_${rj.key}.png" alt="">`, `${escHtml(rj.label)}`, `📜 완성!`, 'gold')
      : rd?.piece ? tile(`<img src="${hintArt(rj.key)}" alt="">`, `+1 <small>(${rd.n}/${RECIPE_PIECES})</small>`, `📜 ${escHtml(rj.label)} 조각`, 'gold')
      : tile('📜', '-', '레시피 조각', 'none'),
    growTile(gd),
  ];
  if (emGot) tiles.push(tile('👑', escHtml(emGot), '칭호', 'gold'));
  return `<div class="rw-card">${tiles.join('')}</div>`;
}
function checkEnd() {
  const g = ui.g; if (ui.endShown) return;
  if (g.phase === 'over' || g.phase === 'won') {
    ui.endShown = true;
    if (g.intro) { sfx(g.phase === 'won' ? 'win' : 'lose'); if (g.phase === 'won' && g.ch.goal[0][0] === 'mega') { ui.msg = '🌀 메가 슬라임으로 변신했어요!'; ui.msgAt = performance.now(); setTimeout(() => introEnd(g), 2200); } else introEnd(g); return; }   // v2.95.0 메가 단계: 변신한 모습을 잠깐 보여준 뒤 클리어   // v2.83.0 입문: 저장 · 통계 · 기록을 건드리지 않음 (일시정지 저장본도 그대로)
    if (g.trial) { sfx('lose'); tryEnd(g); return; }   // v2.188.0 시즌 맛보기: 저장 · 통계 · 기록을 건드리지 않음
    tallyUse(PROF, g.made);   // v2.98.0 이 판에서 만든 슬라임 집계 (입문 판은 위에서 이미 반환)
    try { mergeCombat(PROF, g.cs); if (g.phase === 'won' && !g.tower && !g.raid) { recordWin(PROF, g.cells, g.baseHp, g.mods?.baseHp || 0, g.chapter | 0); } if (!g.tower && !g.raid && !g.intro) recordTry(PROF, g.phase === 'won', [...(g.deck || [])].sort().join(',').split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1000000007, 7)); } catch { /* 기록 실패는 무시 */ }   // v2.114.0 칭호 미션
    commitEarnings(0); saveProf(true); pushStats(); clearSave();
    sfx(g.phase === 'won' ? 'win' : 'lose');
    if (g.raid) { raidEnd(g); return; }                 // v2.31.0 보스 레이드 결과
    const earned = `<p>획득: 💰 ${fmt(g.gold)} · 💎 ${g.crystals}</p>`;
    if (g.tower) {
      const prev = PROF.towerBest; PROF.towerBest = Math.max(PROF.towerBest, g.round);
      const tr = g.tse && g.tse.no === liveTs() ? tsRecord(PROF, g.tse.no, g.round) : null;   // v2.173.0 시즌 기록 (시즌이 끝난 뒤 이어 한 판은 제외)
      const tc = tr ? grantTsFloors(g.tse.no) : null;   // v2.174.0 층 보상
      const fr = fragsOf(g.fragFrom ?? g.round + 1, g.round), gotStone = addFrags(PROF, fr); saveProf(true);   // v2.36.0 판 조각 (정상 종료 시에만)
      const fragLine = fr ? `<p class="burnbonus">🧩 조각 <b>+${fr}</b>${gotStone ? ` → <b>환생 기회 +${gotStone}</b>` : ''} <small>(조각 ${PROF.frag | 0}/10 보관 · 보유 환생 기회 ${PROF.preChance | 0}회)</small></p>` : `<p style="color:var(--sub)">🧩 탑 10층마다(10·20·30…) 조각 1개. 조각 10개 = 환생 기회 1회 (환생할 때 🔮 1개)</p>`;
      if (tr) syncTs().catch(() => {});
      if (tc) { pushCloud(true); pushStats(true); }
      if (g.round > prev) syncFloor();                 // 신기록이면 랭킹 등록 (로그인 시)
      if (faOn(g)) { faRunEnd({ won: false, gold: Math.floor(g.gold || 0), dia: (g.crystals | 0) + (tc?.dia | 0), frag: fr, floor: g.round, grow: ui.tbGame === g ? ui.tsGp | 0 : 0 }); return; }   // v2.191.0
      const rankLine = ACC ? `<p>🏆 ${g.round > prev ? '랭킹에 새 기록을 등록합니다.' : '랭킹 기록은 최고 층 기준입니다.'} <button class="lnk" id="eRank">랭킹 보기</button></p>`
        : `<p style="color:var(--sub)">🏆 로그인하면 이 기록이 전체 랭킹에 올라갑니다. <button class="lnk" id="eRank">로그인 · 랭킹</button></p>`;
      showModal(`무한의 탑 ${g.round}층`, `<p>도달 <b>${g.round}층</b> · 최고 기록 <b>${PROF.towerBest}층</b>${g.round > prev ? ' (신기록!)' : ''}</p>${tr ? `<p class="seaend">🌀 시즌 ${g.tse.no} 기록 <b>${tr.best}층</b>${tr.isNew ? ' (신기록!)' : ''}</p>${g.cards?.length ? `<p class="tnote">🃏 ${g.cards.map(k => TCARDS[k].icon).join(' ')}</p>` : ''}${tc ? `<p class="burnbonus">🎁 시즌 ${tc.floors.join(' · ')}층 보상 <b>${tsRewTxt(tc)}</b>${tc.box ? ' <small>(박스는 홈 퀘스트에서 열기)</small>' : ''}</p>` : ''}${ui.tbGame === g && ui.tsGp ? `<p class="burnbonus">⭐ 이번 판 육성 조각 <b>+${ui.tsGp}</b> <small>(시즌 ${PROF.ts?.gp | 0}/${TS_GROW.max})</small></p>` : ''}` : g.tse ? '<p class="tnote">이 판을 시작한 시즌이 끝나 시즌 기록에는 반영되지 않습니다.</p>' : ''}${earned}${fragLine}${rankLine}
        ${prestigeTip(g.round > prev)}`,
        { okText: '다시 도전', onOk: () => startGame(TOWER_ID, showHome), altText: '🏠 홈', onAlt: showHome });
      $('eRank').onclick = () => { closeModal(); if (ACC) showTower(true); else showAccount('signup', () => showTower(true)); };
      if ($('ePre')) $('ePre').onclick = () => { closeModal(); showUpgrades('pre', showHome); };
      return;
    }
    const won = g.phase === 'won', n = g.chapter;
    const questLine = won ? `<p class="burnbonus">${questTick('chap')}</p>` : '';   // v2.51.0 일일 퀘스트: 챕터 클리어 +1
    const bn = burnAfter(PROF, won);                                 // 골드 버닝: 승리 +1 · 패배 -1
    const bonus = won ? burnBonus(PROF.towerBest, bn.to, n) : 0;       // v2.29.0: 버닝 보너스 (승리 시 확정 지급)
    if (bonus) PROF.gold += bonus;
    if (won) recordClear(PROF, n, g.gold, g.crystals);   // v2.124.0 ⚡ 빠른 클리어 보상 기준
    saveProf(true);
    const bonusLine = bonus ? `<p class="burnbonus">🔥 버닝 보너스${burnEventOn() ? ` <span class="evt">${burnEventTimes()}배 이벤트</span>` : ''} <b>💰${bonus.toLocaleString()}</b> <small>(탑 ${PROF.towerBest}층 × ${bn.to}단계${n < 5 ? ` × 챕터 ${n}/5` : ''})</small></p>` : '';
    const burnLine = bn.from === bn.to ? (bn.to ? `<p class="burnline">🔥 골드 버닝 ${bn.to}단계 유지 (×${BURN_MULS[bn.to]})</p>` : '')
      : `<p class="burnline ${bn.to > bn.from ? 'up' : 'down'}">🔥 골드 버닝 ${bn.from} → <b>${bn.to}단계</b> (챕터 골드 ×${BURN_MULS[bn.to]})${bn.to === BURN_MAX ? ' MAX' : ''}</p>`;
    const best = Math.max(+(lsGet(lsBest(n)) || 0), won ? CFG.ROUNDS + 1 : g.round);
    lsSet(lsBest(n), String(best));
    const next = won ? n + 1 : 0, last = n >= CHAPTERS.length, tw = won && n === TOWER_UNLOCK_CH, rw = won && n === RAID_UNLOCK_CH;   // v2.54.0: 챕터 3 클리어 = 보스 레이드 · 챕터 5 클리어 = 무한의 탑 + 챕터 6 열림
    if (next && unlocked() < next) lsSet(LS_UNLOCK, String(next));
    // v2.36.0 에메랄드 → v2.68.0 👑 칭호 '챕터 10 정복자': 챕터 10 클리어 시 환생 회차마다 1단계 (환생해도 유지 · 메가 공격 · 체력 +5%씩, 최대 +30%)
    // v2.39.2 챕터 승리 시 RECIPE_DROP(5%) 확률로 📜 레시피 조각 1개 · 4개 모이면 레시피 1개
    // v2.40.1 챕터별 확률로 📜 레시피 조각 1개 (아직 없는 레시피에만) · 같은 레시피 4개면 완성
    const gd = won ? growDrop(PROF, n, envDay()) : null;
    const rd = won ? recipeDrop(PROF, Math.random(), JOKES.map(j => j.key).filter(k => !ensureRecipes().includes(k)), n) : { piece: false };
    const rj = rd.key ? JOKES.find(j => j.key === rd.key) : null;
    if (rd.complete) { PROF.recipes.push(rd.key); } if (rd.piece) saveProf(true);
    const rcpLine = rd.complete ? `<p class="burnbonus">📜 <b>${rj.label} ${rj.name} 레시피 완성!</b> (조각 ${RECIPE_PIECES}/${RECIPE_PIECES}) = <b>${needText(rj.need)}</b> <small>(보유 ${PROF.recipes.length}/${JOKES.length})</small></p>`
      : rd.piece ? `<p class="burnbonus"><img class="rc-mini" src="${hintArt(rj.key)}" alt=""> 📜 <b>${escHtml(rj.label)} ${escHtml(rj.name)}</b> 레시피 조각 +1 (<b>${rd.n}/${RECIPE_PIECES}</b>) <small>· 같은 레시피 ${RECIPE_PIECES}개면 완성</small></p>` : '';
    let emLine = '', emGot = '';
    if (won && last && !PROF.emeraldCycle) { const tr = grantTitle(PROF, 'ch10'); PROF.emeraldCycle = true; saveProf(true); pushCloud(true); emGot = tr ? tr.name : ''; emLine = `<p class="burnbonus">👑 칭호 <b>${escHtml(emGot)}</b> 획득! (메가 슬라임 +${Math.round(emeraldBonus(PROF) * 100)}% · 홈 아이디를 누르면 칭호 보관함)</p>`; }
    else if (won && last) emLine = `<p style="color:var(--sub)">👑 이번 회차 칭호는 이미 받았습니다. 환생하면 다시 받을 수 있어요.</p>`;
    if (faOn(g)) { faRunEnd({ won, gold: Math.floor((g.gold || 0) + (bonus || 0)), dia: g.crystals | 0, rcp: rd.piece ? 1 : 0, full: rd.complete ? rj.label : '', grow: gd?.got | 0 }); return; }   // v2.191.0
    const body = `<p>챕터 ${n} <b>${g.ch.name}</b> · 도달 라운드 <b>${g.round}</b> · 처치 <b>${g.kills}</b> · 남은 거점 <b>${Math.max(0, Math.ceil(g.baseHp))}</b></p>
      <p>최고 기록: ${best > CFG.ROUNDS ? '클리어' : `라운드 ${best}`}</p>
      ${rewardCard(g, bonus, rd, rj, emGot, gd)}${burnLine}${bonusLine}${rcpLine}${emLine}${questLine}${tw ? '<p>🔓 <b>무한의 탑</b>이 열렸습니다!</p>' : ''}${rw ? '<p>🔓 <b>보스 레이드</b>가 열렸습니다!</p>' : ''}${next && !last ? `<p>🔓 챕터 ${next} <b>${CHAPTERS[next - 1].name}</b>이(가) 열렸습니다!${next > CORE_CHAPTERS ? ' <small>(고난도 · 탑 고층 수준)</small>' : ''}</p>` : ''}`;
    // v2.41.1 클리어 화면: 본문 아래 🔁 다시 시도 · 🏠 홈 버튼 줄 (하단은 다음 진행 버튼)
    const endRow = `<div class="mbtns endbtns"><button class="btn" id="eRetry">🔁 다시 시도</button><button class="btn" id="eHome">🏠 홈</button></div>`;
    if (won) {
      showModal(`챕터 ${n} 클리어!`, body + endRow, last ? { okText: '🏠 홈', onOk: showHome } : { okText: tw ? '무한의 탑 도전' : `챕터 ${next} 시작`, onOk: () => startGame(tw ? CHAPTERS.length + 1 : next, showHome), ...(tw ? { altText: `챕터 ${next} 시작`, onAlt: () => startGame(next, showHome) } : {}) });
      $('eRetry').onclick = () => { closeModal(); startGame(n, showHome); };
      $('eHome').onclick = () => { closeModal(); showHome(); };
    } else showModal('거점 함락', body + '<p style="color:var(--sub)">번 골드로 강화하고 다시 도전하세요. (홈 화면 ⬆ 강화)</p>', { okText: '🔁 다시 시도', onOk: () => startGame(n, showHome), altText: '🏠 홈', onAlt: showHome });
  }
}

// ---------- 튜토리얼 (무한의 탑 10층 전까지): 상성 표기 · 챕터별 조합 설명 · 추천 조합 ----------
// 상단: 이번 필드(챕터)의 특성 · 하단: 지금 만들 수 있는 화학 족보 추천 (비밀 족보 제외)
// v2.64.0 티타늄 방어 효과 설명 (원소 · 화학 족보 도감)
const defFxTxt = f => [f.dodge && `공격 회피 ${Math.round(f.dodge * 100)}%`, f.thorns && `받은 공격 ${Math.round(f.thorns * 100)}% 반사`,
  f.auraDef && `상하좌우 슬라임 받는 피해 -${Math.round(f.auraDef * 100)}%`, f.cleanse && '봉인 해제', f.knock && `${f.knock}번에 1번 넉백 (보스 제외)`,
  f.conduct && `주변 연쇄 위력 +${Math.round(f.conduct * 100)}%`, f.ignite && '발화(독 걸린 적 화상 강화)', f.plate && `은도금(주변 지속 효과 +1초 · 지속 피해 +${Math.round(f.plate * 100)}%)`, f.gamma && `3번에 1번 뒤 2칸 관통 ${Math.round(f.gamma * 100)}%`].filter(Boolean).map(x => ' · ' + x).join('');
const attrTxt = a => `${ATTRS[a].icon}${ATTRS[a].label}`;
// 보스 미리 알림 (판 위 표시용 글자): { text, alert(이번 라운드가 보스·이벤트) }
function bossSched(g) {
  if (g.intro) return { text: `🌱 목표 ${introDoneSteps(g)}/${g.ch.goal.length}`, alert: false };   // v2.83.0
  if (g.raid) { const left = g.raidLeft ?? CFG.RAID_TIME, b = BOSS_INFO[g.raid]; const rage = g.goblins.find(o => o.type === g.raid)?.rage || 0; return { text: `⚔ 레이드: ${b.name}${rage ? ` 😡${'!'.repeat(rage)} 분노 ${rage}단계` : (g.tank ? ` · 총 피해 ${Math.round(g.tank.dmg).toLocaleString()}` : ` · 깎은 체력 ${g.raidPct || 0}%`)} · ⏱ ${left}초`, alert: g.phase === 'run' && left <= 30 }; }
  const nextBoss = Math.ceil(g.round / 10) * 10, ev = EVENT_INFO[g.event], tb = BOSS_INFO[towerBossOf(nextBoss)];
  if (g.tower) { const fr = fragsOf(g.fragFrom ?? g.round + 1, g.round), ft = fr && !g.trial ? ` · 🔮조각 +${fr}` : '';   // v2.36.0 이번 판 적립 예정 조각
    return g.round % 10 === 0 ? { text: `${tb.icon} ${tb.rank} 층: ${tb.name}${ft}`, alert: true } : { text: `다음 ${tb.rank} ${nextBoss}층 ${tb.name}${ft}`, alert: false }; }
  if (g.round === MID_BOSS_ROUND) return { text: '👑 중간 보스: 고블린 왕', alert: true };
  if (g.round === CFG.ROUNDS && ev) return { text: `${ev.icon} 이벤트: ${ev.name}`, alert: true };
  return { text: g.round < MID_BOSS_ROUND ? `${MID_BOSS_ROUND}R 중간 보스 · ${CFG.ROUNDS}R 랜덤 이벤트` : `${CFG.ROUNDS}R 랜덤 이벤트`, alert: false };
}
function fieldLine(g) {
  const boost = Object.entries(g.envBoost || g.ch.boost || {}).filter(([, m]) => m < 1).map(([a, m]) => `<span class="tr">${attrTxt(a)} −${Math.round((1 - m) * 100)}%</span>`).join(' ');   // 약화(−)만 표시
  const nextBoss = Math.ceil(g.round / 10) * 10, ev = EVENT_INFO[g.event];
  const tb = BOSS_INFO[towerBossOf(nextBoss)];
  const sched = g.tower ? (g.round % 10 === 0 ? `<span class="tr">${tb.icon} ${tb.rank} 층: ${tb.name}</span>` : `다음 ${tb.rank} ${nextBoss}층 ${tb.name}`)
    : g.round === MID_BOSS_ROUND ? '<span class="tr">👑 중간 보스 라운드: 고블린 왕</span>'
    : g.round === CFG.ROUNDS && ev ? `<span class="tr">${ev.icon} 이벤트: ${ev.name}</span>`
    : g.round < MID_BOSS_ROUND ? `${MID_BOSS_ROUND}R 중간 보스 · ${CFG.ROUNDS}R 랜덤 이벤트` : `${CFG.ROUNDS}R 랜덤 이벤트`;
  return `<b>${g.tower ? '♾ 무한의 탑' : g.intro ? `🌱 ${g.ch.name}` : `${g.chapter}. ${g.ch.name}`}</b> · 경로 ${g.ch.pathLabel} · ${sched} · ${g.tower && debuffText(g.debuff) ? `<span class="tr">${debuffText(g.debuff)}</span>` : boost ? `환경 ${boost}` : '환경 보정 없음'}`;
}
const recAttrs = r => (r.attr ? [r.attr] : [...new Set(Object.keys(r.need).map(k => EL[k]?.attr).filter(Boolean))]);
const needTxt = r => Object.entries(r.need).map(([k, n]) => `${k === 'WATER' ? 'H₂O' : k}${n > 1 ? '×' + n : ''}`).join('+');
// v2.85.1 입문 코치: 지금 해야 할 동작 한 가지만 짧게 + 깜빡이는 칸/버튼으로 보여줌
function introCoach(g) {
  const ch = g.ch, k = ch.goal[0][0], need = ch.goal[0][1], have = Math.min(need, g.ip[k] || 0), cells = [], all = [];
  for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) { const c = getCell(g, x, y, 0); if (c) all.push({ x, y, c }); }
  let text = '', btn = '';
  if (k === 'maxlv') {   // v2.95.0 입문 1: 더블탭으로 합쳐 Lv5까지
    const top = all.reduce((a, o) => Math.max(a, o.c.lv || 1), 0), pairs = [];
    for (const a of all) for (const b of all) if (a !== b && a.c.key === b.c.key && a.c.kind === 'element' && a.c.lv + b.c.lv <= CFG.MAX_LV) pairs.push([a, b, a.c.lv + b.c.lv, Math.abs(a.x - b.x) + Math.abs(a.y - b.y)]);
    pairs.sort((p, q) => q[2] - p[2] || p[3] - q[3]);
    const best = pairs[0];
    if (best) { cells.push({ x: best[0].x, y: best[0].y }, { x: best[1].x, y: best[1].y }); text = `👆 깜빡이는 슬라임을 두 번 연속 탭(더블탭)하세요 → 가까운 같은 슬라임과 합쳐져 Lv${best[2]}! (최대 Lv5)`; }
    else text = '⏳ 같은 슬라임이 더 나올 때까지 잠깐 기다리세요';
    return { title: `${ch.name} · ${ch.goalText[0]} (현재 최고 Lv${Math.min(top, CFG.MAX_LV)}/${CFG.MAX_LV})`, pct: Math.round(Math.min(top, CFG.MAX_LV) / CFG.MAX_LV * 100), text, cells, btn };
  }
  if (k === 'merge') {
    let best = null;
    for (const a of all) for (const b of all) if (a !== b && a.c.key === b.c.key && a.c.lv === b.c.lv && a.c.kind === 'element' && (!best || Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < best[2])) best = [a, b, Math.abs(a.x - b.x) + Math.abs(a.y - b.y)];
    if (best) { cells.push({ x: best[0].x, y: best[0].y }, { x: best[1].x, y: best[1].y }); text = '👆 깜빡이는 한 마리를 끌어 다른 한 마리 위에 놓으세요 (두 번 탭도 OK · 최대 Lv5)'; }
    else text = '⏳ 같은 슬라임 두 마리가 나올 때까지 잠깐 기다리세요';
  } else if (k === 'combo') {
    const L = craftable(g).filter(c => c.type !== 'mega');
    if (g.catalysts < 1) { text = '🛒 상점을 눌러 촉매를 받으세요 (무료)'; btn = 'bShop'; }
    else if (L.length) { text = `🧪 깜빡이는 슬라임이 재료입니다 · 아래 추천 조합 "${L[0].recipe.label}" 버튼을 누르세요`; L[0].list.forEach(p => cells.push({ x: p.x, y: p.y })); btn = 'recos'; }
    else text = '⏳ 서로 다른 슬라임이 모이면 추천 조합이 나타납니다';
  } else {
    const l5 = all.filter(a => a.c.lv >= CFG.MAX_LV && a.c.kind === 'element');
    if (l5.length < 3) { text = `🛒 상점에서 Lv5 슬라임을 사세요 (${l5.length}/3 · 무료)`; btn = 'bShop'; }
    else if (!ui.combo) { text = '🌀 [조합] 버튼을 누르세요'; btn = 'bCombo'; }
    else if (ui.comboList.length < 3) { text = `👆 깜빡이는 Lv5 슬라임을 탭하세요 (${ui.comboList.length}/3)`; l5.filter(a => !ui.comboList.some(p => p.x === a.x && p.y === a.y)).forEach(a => cells.push({ x: a.x, y: a.y })); }
    else { text = '🌀 [조합] 버튼을 다시 누르면 메가 완성!'; btn = 'bCombo'; }
  }
  return { title: `${ch.name} · ${ch.goalText[0]} (${have}/${need})`, pct: Math.round(have / need * 100), text, cells, btn };
}
function introGuide(g) {
  const c = ui.coach = introCoach(g);
  for (const id of ['bShop', 'bCombo', 'recos']) $(id)?.classList.toggle('coachbtn', c.btn === id);
  return `<div class="iguide"><b>🎯 ${escHtml(c.title)}</b><div class="ibar"><i style="width:${c.pct}%"></i></div><div class="istep">${escHtml(c.text)}</div></div>`;
}
function renderTut() {
  const g = ui.g, html = g.intro ? introGuide(g) : `<div class="aff">${fieldLine(g)}</div>`;
  if (!g.intro && ui.coach) { ui.coach = null; for (const id of ['bShop', 'bCombo', 'recos']) $(id)?.classList.remove('coachbtn'); }
  if (ui.tutSig !== html) { $('tut').innerHTML = html; ui.tutSig = html; }   // (v2.26.12: 화면에서는 숨김, 판 위에 약화만 표시)
  sanitizeCxFav(PROF); $('bFav').hidden = !!g.intro;
  const fset = new Set(PROF.cxFav);
  const all = craftable(g), noCat = g.catalysts < 1, over = g.phase === 'over' || g.phase === 'won';
  renderFavs(all, fset, noCat, over);
  renderRecos(all.filter(c => c.type === 'mega' || !fset.has(c.recipe.key)), noCat, over);   // 즐겨찾기는 위 바에서 보여주므로 중복 제외
}
// v2.138.2 추천 조합 흔들림 방지: 버튼을 지우고 다시 만들지 않고 같은 조합의 버튼을 유지한다
//  · 변경 감지는 '어떤 조합이 가능한지'(종류 · 레벨)만 본다 (재료 칸 좌표는 제외 → 겹치기 리젠으로 좌표만 바뀌어도 버튼이 그대로)
//  · 누를 때는 그 시점의 최신 재료 좌표를 쓴다
//  · 새 조합은 기존 순서를 해치지 않고 강한 순서 위치에 끼워 넣는다
// v2.179.2 시즌 추천 조합만 표시: 기본 배율은 표시하지 않음 (추천 목록 · 즐겨찾기 공용)
const starTag = (kind, key) => { const g = ui.g, b = g?.tse ? tseBuff(g, kind, key) : 1; return g?.tse && b > CFG.COMBO_BUFF ? `<span class="ra"><em class="sbuf top">▲ 시즌 ${b}배</em></span>` : ''; };
// v2.139.0 ⭐ 즐겨찾기 조합 바 (도감 ⭐와 같은 목록). 시그니처에 좌표를 넣지 않아 겹치기 리젠에도 흔들리지 않음
function renderFavs(all, fset, noCat, over) {
  const have = fieldCounts(ui.g), isFu = k => FUSIONS.find(x => x.key === k), hasFu = PROF.cxFav.some(isFu);   // v2.193.0 속성 합성 포함
  const cur = new Map([...all.filter(c => c.type !== 'mega'), ...(hasFu ? fusionCraft(ui.g) : [])].map(c => [c.recipe.key, c])), ways = hasFu ? fusionWays(deckIngs(ui.g.deck || PROF.deck), ui.g.knownJokes) : {};
  const items = [];
  for (const k of PROF.cxFav) {
    const j = JOKES.find(x => x.key === k), r = j ? null : RECIPES.find(x => x.key === k);
    const fu = j || r ? null : isFu(k), rc = j || r || fu; if (!rc) continue;
    if (j && !jokeKnown(ui.g, j.key)) continue;
    const miss = fu ? Math.min(2, ...(ways[k] || []).map(w => w.filter(e => !have[e]).length)) : Object.entries(rc.need).reduce((a, [e, n]) => a + Math.max(0, n - (have[e] || 0)), 0);
    items.push({ k, rc, miss, ready: cur.has(k) });
  }
  items.sort((a, b) => (b.ready - a.ready) || (a.miss - b.miss));
  const sig = items.map(o => `${o.k}:${o.ready ? 'r' : o.miss}`).join('|') + `#${noCat}${over}`;
  if (sig === ui.favSig) return;
  ui.favSig = sig;
  $('favHead').hidden = $('favs').hidden = !items.length;
  $('favs').innerHTML = items.map(o => {
    const cls = o.ready ? (noCat ? 'nocat' : 'ready') : 'lack', sub = o.ready ? (noCat ? '🧪 촉매 없음' : `${needTxt(cur.get(o.k).recipe)} · Lv${cur.get(o.k).lv}`) : `재료 ${o.miss}개 부족`;
    return `<button class="fav ${cls}" data-fk="${o.k}"${over ? ' disabled' : ''} title="${escHtml(o.rc.name || o.rc.label)}"><b>${escHtml(o.rc.label)}</b><small>${escHtml(sub)}</small>${starTag(JOKES.some(x => x.key === o.k) ? 'joke' : isFu(o.k) ? 'fusion' : 'compound', o.k)}</button>`;
  }).join('');
}
$('favs').addEventListener('click', e => {
  const b = e.target.closest('[data-fk]'); if (!b || !ui.g) return;
  const c = [...craftable(ui.g), ...fusionCraft(ui.g)].find(x => x.type !== 'mega' && x.recipe.key === b.dataset.fk);   // 누르는 시점의 최신 재료 좌표
  if (!c) { flash({ ok: false, msg: '재료가 부족합니다.' }); return; }
  ui.combo = false; ui.megaMode = false; ui.comboList = []; ui.sel = null;
  const r = combine(ui.g, c.list); flash(r);
  if (r.ok && r.joke) discoverJoke(r.joke);
  ui.favSig = ''; ui.recoSig = ''; render();
});
// v2.186.0 ⭐ 즐겨찾기 편집: 움직이는 추천 버튼의 작은 별 대신, 전투가 멈춘 창에서 이 덱으로 만들 수 있는 조합을 크게 보고 고른다 (전투 중 · 덱 편성 공용)
function favEditList(deck, season, fav) {
  const has = k => deck.includes(k) || (k === 'WATER' && deck.includes('H') && deck.includes('O')), ways = fusionWays(deckIngs(deck), [...playRecipes()]), can = r => (r.need ? Object.keys(r.need).every(has) : !!ways[r.key]), star = season ? tsStars(season) : [];
  const known = new Set(playRecipes()), own = k => RECIPES.some(r => r.key === k) || FUSIONS.some(r => r.key === k) || known.has(k), by = (a, b) => b.atk - a.atk;
  const chem = RECIPES.filter(can).sort(by), joke = JOKES.filter(j => known.has(j.key) && can(j)).sort(by), fus = FUSIONS.filter(can).sort(by), all = [...RECIPES, ...JOKES, ...FUSIONS];
  return [['🌟 시즌 추천 조합', star.map(k => chem.find(r => r.key === k) || fus.find(r => r.key === k)).filter(Boolean), `▲ ${TS_STAR_BUFF}배`], ['⚗ 화학 조합', chem.filter(r => !star.includes(r.key)), ''], ['🌈 속성 조합', fus.filter(r => !star.includes(r.key)), ''], ['✨ 비밀 조합', joke, ''],
    ['⚠ 이 덱에 재료가 없는 즐겨찾기', fav.map(k => all.find(r => r.key === k)).filter(r => r && own(r.key) && !can(r)), '']].filter(g => g[1].length);
}
// 속성 조합 재료: 전용 합성은 원소 이름, 나머지는 속성 두 가지
const fuTxt = f => { const at = a => `<em>${ATTRS[a].icon}${ATTRS[a].label}</em>`; return f.needEl ? `${f.needEl} + ${[f.pair[1], f.alt?.[1]].filter(Boolean).map(at).join('/')}` : f.pair.map(at).join(' + '); };
function showFavEdit({ deck, season = 0, back = null, where = '이 덱' }) {
  sanitizeCxFav(PROF); const groups = favEditList(deck, season, PROF.cxFav), usable = groups.filter(g => !g[0].startsWith('⚠')).flatMap(g => g[1].map(r => r.key)), star = season ? tsStars(season).filter(k => usable.includes(k)) : [];
  const tile = r => `<button type="button" class="fe" data-fe="${r.key}" aria-pressed="false"><img src="assets/slime_${r.key}.png" alt="" loading="lazy" data-hide-on-error><span><b>${escHtml(r.label)}</b><small>${r.need ? needTxt(r) : fuTxt(r)}</small></span><i></i></button>`;
  const paint = () => { const f = new Set(PROF.cxFav), n = usable.filter(k => f.has(k)).length;
    for (const b of document.querySelectorAll('#mBody [data-fe]')) { const on = f.has(b.dataset.fe); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.querySelector('i').textContent = on ? '⭐' : '☆'; }
    $('feN').innerHTML = n ? `자동 조합은 <b>고른 ${n}종만</b> Lv5로 만듭니다.` : PROF.cxFav.length ? '고른 조합이 모두 이 덱에 재료가 없어 <b>자동 조합이 나오지 않습니다.</b>' : '고른 조합이 없으면 자동 조합은 <b>모든 조합</b>을 만듭니다.'; };
  const set = list => { PROF.cxFav = list; saveProf(true); sfx('click'); paint(); };
  showModal('⭐ 즐겨찾기 편집', `<p class="fetop" id="feN"></p><div class="febtns">${star.length ? '<button type="button" class="btn sm" data-feb="star">🌟 추천 조합 넣기</button>' : ''}<button type="button" class="btn sm" data-feb="none">모두 해제</button></div>
    ${groups.map(([t, L, tag]) => `<div class="sth"><b>${t} ${L.length}</b><span>${tag}</span></div><div class="fegrid">${L.map(tile).join('')}</div>`).join('') || `<p class="empty">${where}으로 만들 수 있는 조합이 없습니다.</p>`}`,
    { okText: ui.g && ui.inGame && !back ? '▶ 전투로 돌아가기' : '◀ 덱으로 돌아가기', onOk: () => { ui.favSig = ''; ui.recoSig = ''; if (back) back(); else render(); } });
  for (const b of document.querySelectorAll('#mBody [data-fe]')) b.onclick = () => { toggleCxFav(PROF, b.dataset.fe); set(PROF.cxFav); };
  for (const b of document.querySelectorAll('#mBody [data-feb]')) b.onclick = () => set(b.dataset.feb === 'none' ? [] : [...new Set([...star, ...PROF.cxFav])]);
  paint();
}
$('bFav').onclick = () => { const g = ui.g; if (!g || g.intro) return; showFavEdit({ deck: g.deck || PROF.deck, season: g.tse?.no | 0 }); };
const recoKey = (c, i, seen) => { let k = `${c.type}:${c.recipe.key}${c.star > 1 ? '*' + c.star : ''}${c.combo ? 'c' : ''}`; if (seen.has(k)) k += '#' + i; seen.add(k); return k; };
function recoLabel(c) {
  const mega = c.type === 'mega', joke = c.type === 'joke';
  return (mega ? `<b>🌀 메가 ${escHtml(c.recipe.label)}${c.star > 1 ? ` ★${c.star}` : ''}</b><small>Lv5 ×${c.list.length}${c.combo ? ' · 조합' : ''}${c.weak ? ` · ${offTxt}` : ''}</small>`
    : `<b>${joke ? '✨ ' : ''}${escHtml(c.recipe.label)}</b><small>${needTxt(c.recipe)} · Lv${c.lv}</small>${joke ? '<span class="ra">비밀 족보</span>' : starTag(c.type, c.recipe.key) || `<span class="ra">${recAttrs(c.recipe).map(attrTxt).join(' ')}</span>`}`);
}
function renderRecos(list, noCat, over) {
  const seen = new Set(), items = list.map((c, i) => ({ k: recoKey(c, i, seen), c }));
  ui.recoData = new Map(items.map(o => [o.k, o.c]));   // 누를 때 쓰는 최신 데이터 (좌표 포함)
  const sig = items.map(o => `${o.k}@${o.c.lv}`).join('|') + `#${noCat}${over}`;
  if (sig === ui.recoSig) return;
  ui.recoSig = sig;
  const box = $('recos'); ui.recoBtns ||= new Map();
  const rank = new Map(items.map((o, i) => [o.k, i]));
  for (const [k, b] of [...ui.recoBtns]) if (!rank.has(k)) { b.remove(); ui.recoBtns.delete(k); }   // 사라진 조합만 제거
  let order = [...ui.recoBtns.keys()];
  for (const o of items) {
    if (ui.recoBtns.has(o.k)) continue;
    const mega = o.c.type === 'mega', b = document.createElement('button'), key = o.k;
    b.className = `reco ${o.c.type === 'fusion' ? 'compound' : o.c.type}`;
    b.onclick = () => {
      // v2.121.1 자동·조합 중에도 추천 조합을 직접 누를 수 있다 (엔진은 한 틱씩 동기 처리라 충돌 없음)
      const cur = ui.recoData && ui.recoData.get(key);
      if (!cur) { flash({ ok: false, msg: '재료가 바뀌어 조합할 수 없습니다.' }); return; }
      ui.combo = false; ui.megaMode = false; ui.comboList = []; ui.sel = null;
      const r = mega ? makeMega(ui.g, cur.list) : combine(ui.g, cur.list); flash(r);
      if (r.ok && r.joke) discoverJoke(r.joke);
      ui.recoSig = ''; render();
    };
    ui.recoBtns.set(o.k, b);
    const at = order.findIndex(x => (rank.get(x) ?? 1e9) > rank.get(o.k));   // 강한 순서 위치에 끼워 넣기
    if (at < 0) order.push(o.k); else order.splice(at, 0, o.k);
  }
  const none = box.querySelector('.none'); if (none) none.remove();
  if (!items.length) { box.innerHTML = '<span class="none">💡 필드에 재료가 모이면 여기에 추천 조합(비밀 족보 · 메가 · 화학 족보)이 강한 순으로 나타납니다.</span>'; return; }
  for (const o of items) {   // 글자 · 활성 상태만 갱신
    const b = ui.recoBtns.get(o.k), mega = o.c.type === 'mega', html = recoLabel(o.c);
    if (b.dataset.h !== html) { b.innerHTML = html; b.dataset.h = html; }
    b.disabled = over || (!mega && noCat);
    b.title = mega ? `${o.c.recipe.name} 메가 만들기 (Lv5 ×${o.c.list.length})` : `${o.c.recipe.name} 만들기 (촉매 1개)`;
  }
  let prev = null;   // DOM 순서가 다를 때만 최소한으로 옮김
  for (const k of order) { const b = ui.recoBtns.get(k); if (!b) continue; const want = prev ? prev.nextElementSibling : box.firstElementChild; if (b !== want) box.insertBefore(b, want); prev = b; }
  let nc = box.querySelector('.nocat');
  if (noCat) { if (!nc) { nc = document.createElement('span'); nc.className = 'none nocat'; nc.textContent = '촉매가 없어 조합할 수 없습니다.'; } box.appendChild(nc); }
  else if (nc) nc.remove();
}

// ---------- 다층 전장 (v2.26.0): 좌 = 아래층(1F에서는 3F), 우 = 위층(3F에서는 1F) ----------
const flSides = () => { const f = ui.g.floor || 0, n = CFG.FLOORS; return { L: (f + n - 1) % n, R: (f + 1) % n }; };
function renderFloors() {
  const g = ui.g; if (!g) return;
  if (!FLOORS_ON) return;
  const open = g.floorsOpen || 1, sides = flSides();
  $('flBadge').textContent = `${(g.floor || 0) + 1}F 전투 중`;
  for (const [id, side, ar] of [['flL', 'L', '◀'], ['flR', 'R', '▶']]) {
    const el = $(id), f = sides[side], lock = f >= open;
    el.dataset.f = f; el.classList.toggle('lock', lock);
    el.setAttribute('aria-label', lock ? `${f + 1}F 잠김 (챕터 ${f + 1}부터)` : `${f + 1}F로 전환 · 슬라임을 끌어다 놓으면 ${f + 1}F로 이동`);
    let sig;
    if (lock) sig = `L${f}`;
    else { const grid = floorGrid(g, f), cnt = floorCount(g, f); sig = `${f}|${grid.flat().map(c => c ? 1 : 0).join('')}|${g.floorCd || 0}`;
      if (el.dataset.sig !== sig) el.innerHTML = `<span class="ar">${ar}</span><span class="fl">${f + 1}F</span><span class="cnt">${cnt}/${CFG.CAP}</span>
        <span class="mini">${grid.flat().map(c => `<i class="${c ? 'on' : ''}"></i>`).join('')}</span>${cnt >= CFG.CAP ? '<span class="full">가득</span>' : ''}${g.floorCd > 0 ? `<span class="cd">${g.floorCd}s</span>` : ''}`; }
    if (lock && el.dataset.sig !== sig) el.innerHTML = `<span class="ar">${ar}</span><span class="fl">${f + 1}F</span><span class="cnt">🔒</span><span class="cnt">챕터${f + 1}</span>`;
    el.dataset.sig = sig;
  }
}
function tapFloor(side) {
  const g = ui.g; if (!g || ui.paused || !FLOORS_ON) return;
  const f = flSides()[side];
  const r = switchFloor(g, f); flash(r);
  if (r.ok) { ui.sel = null; ui.comboList = []; ui.lastTap = null; sfx('round'); }
  render();
}
if (!FLOORS_ON) { document.querySelector('.stage')?.classList.add('single'); $('flBadge').hidden = true; document.querySelector('#flBadge')?.closest('.ptitle')?.setAttribute('hidden', ''); }   // 화살표·층 표시 숨김
$('flL').addEventListener('click', () => tapFloor('L'));
$('flR').addEventListener('click', () => tapFloor('R'));
// 드래그 중 화살표 위에 있으면 그 쪽 (L/R)
function arrowAt(x, y) {
  if (!FLOORS_ON) return null;
  for (const id of ['flL', 'flR']) { const r = $(id).getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return id === 'flL' ? 'L' : 'R'; }
  return null;
}
function render() { renderHud(); renderQueue(); renderTut(); renderFloors(); drawBoard(); refreshInfo(); }

function frame(t) {
  const dt = Math.min(250, t - (ui.last || t)); ui.last = t;
  if (ui.climb) { requestAnimationFrame(frame); return; }   // v2.197.0 빠른 등반 계산 중: 골드 · 기록 · 화면을 건드리지 않음
  const g = ui.g;
  flushFx();   // v2.81.0 플레이어 행동(겹치기 · 조합 · 메가)의 이벤트는 틱을 기다리지 않고 바로 연출 (step이 fx를 비우므로 이전엔 소리 · 연출이 빠졌음)
  const anyModal = !$('modal').classList.contains('hidden');
  if (g?.offer && !anyModal && !ui.paused && ui.inGame && g.phase !== 'over') { showCards(); requestAnimationFrame(frame); return; }   // v2.187.0 쉼터 이변 카드: 고를 때까지 시간 정지
  if (!anyModal || $('mTitle').textContent !== '🛒 상점') ui.liveShop = false;
  // v2.65.0 박스 열기 · 메가 강화 연출 · 스토리 화면도 팝업처럼 시간 정지 (홈에서 열었을 때 뒤에서 판이 돌던 문제)
  const overlay = !!document.getElementById('storyView') || [$('chestFx'), $('megaFx')].some(el => el && !el.hidden);
  const modalOpen = (anyModal && !(ui.liveShop && g.raid)) || overlay;   // 팝업이 열려 있으면 시간 정지 (v2.62.0 레이드 진행 중 상점은 예외)
  if (!ui.paused && !modalOpen && g.phase !== 'over' && g.phase !== 'won' && !document.hidden) {
    actTick(dt);                                       // v2.34.0 오늘 플레이 시간 (이용 지표)
    checkSpeedPass();                                  // v2.106.0 이용권 만료 시 ×3으로
    ui.acc = Math.min(ui.acc + dt * ui.speed, CFG.TICK_MS * MAX_TICKS_PER_FRAME);
    while (ui.acc >= CFG.TICK_MS) {
      ui.acc -= CFG.TICK_MS; step(g); flushFx(); if (performance.now() - (ui.msgAt || 0) > 2500) ui.msg = '';   // 알림은 2.5초 유지
      if (ui.auto && !ui.combo) { runAuto(); if (ui.fa) faTick(g); }   // v2.77.0 직접 조합을 고르는 동안은 자동 잠시 멈춤
      if (ui.sel?.t === 'q' && !g.queue.some(q => q.id === ui.sel.id)) ui.sel = null;
      if (ui.sel?.t === 'c' && !getCell(g, ui.sel.x, ui.sel.y, ui.sel.z)) ui.sel = null;
      ui.comboList = ui.comboList.filter(p => getCell(g, p.x, p.y, p.z));
    }
    if (!g.intro && !g.trial) { towerBoxCheck(g); codexCheck(g); }   // v2.83.0 입문 · v2.188.0 맛보기는 도감 · 박스 기록 제외
  }
  commitEarnings(!ui.paused && !modalOpen && !document.hidden ? dt : 0);
  render(); checkEnd();
  requestAnimationFrame(frame);
}

// v2.62.0 무한의 탑: 층을 클리어할 때마다 3% 확률로 박스 (하루 최대 3개) — 입장한 층부터만 (빠른 등반으로 지나온 층은 제외)
// v2.65.0 도감 완성도: 실제 플레이 중 필드에 나온 원소 · 화학 족보 · 속성 합성 · 비밀 족보를 기록. 20%마다 박스 10개
function CODEX_KEYS() { return (ui.codexKeys ||= new Set(['element', 'compound', 'fusion', 'joke'].flatMap(codexList))); }   // 함수 선언: 시작 시 미리 호출됨
function codexCheck(g) {
  if (ui.cxTick === g.tick) return; ui.cxTick = g.tick;
  if (g.tick % 2) return;                                   // 2초마다 한 번이면 충분
  const keys = CODEX_KEYS(), seen = allSlimes(g).map(c => c.key).filter(k => keys.has(k) && !(PROF.codex || []).includes(k));
  if (!seen.length) return;
  codexGain(seen);
}
function codexGain(seen) {
  const keys = CODEX_KEYS(), r = codexMark(PROF, seen, keys.size);
  if (r.boxes) {
    questState(PROF, envDay()).boxes += r.boxes; sfx('win');
    ui.msg = `📚 도감 완성도 ${r.tier * CODEX_STEP}% 달성! 박스 +${r.boxes} (홈 오른쪽 퀘스트 버튼에서 열기)`; ui.msgAt = performance.now();
  }
  if (r.added) { saveProf(true); if (r.boxes) { pushCloud(true); pushStats(true); } }
  return r;
}
function towerBoxCheck(g) {
  if (!g.tower || g.round == null) return;
  if (ui.tbFloor == null || ui.tbGame !== g) { ui.tbFloor = g.round; ui.tbGame = g; ui.tsGp = 0; return; }
  let got = 0, gp = 0; const sea = g.tse && tsLive() === g.tse.no ? g.tse.no : 0;   // v2.174.1 시즌 중에만 육성 조각 (운영자 미리 해보기 제외)
  while (g.round > ui.tbFloor) { ui.tbFloor++; if (towerBoxRoll(PROF, envDay(), secureRnd())) got++; if (sea && tsGrowRoll(PROF, sea, secureRnd())) gp++; }
  if (gp) { addGrow(PROF, gp); ui.tsGp = (ui.tsGp | 0) + gp; }
  if (got || gp) { saveProf(true); sfx('win'); ui.msg = gp ? `⭐ ${ui.tbFloor - 1}층 클리어: 육성 조각 +${gp} (시즌 ${PROF.ts.gp}/${TS_GROW.max})${got ? ` · 박스 +${got}` : ''}` : `🎁 ${ui.tbFloor - 1}층 클리어 보너스: 박스 +${got}! (홈 오른쪽 퀘스트 버튼에서 열기)`; ui.msgAt = performance.now(); }
  towerTitleCheck(g);
}
// v2.68.0 👑 탑 50층 · 100층 첫 도달: 환생 회차마다 1단계씩
function towerTitleCheck(g) {
  if (!g.tower || g.raid) return;
  for (const [fl, id, key] of [[50, 't50', 't50Cycle'], [100, 't100', 't100Cycle']]) {
    if (g.round >= fl && !PROF[key]) {
      const r = grantTitle(PROF, id); PROF[key] = true; saveProf(true); pushCloud(true); sfx('win');
      if (r) { ui.msg = `👑 ${fl}층 도달! 칭호 ${r.name} 획득 (홈 아이디 → 칭호 보관함)`; ui.msgAt = performance.now(); }
    }
  }
}
function newGame(chapter = ui.g?.chapter || 1, towerStart = 1, raid = null, trial = null) {   // trial: 시즌 맛보기 { no, deck }
  if (ui.fa) faClear();   // 풀오토가 시작한 판이 아니면 풀오토 끝 (faRun이 다시 이어 붙임)
  if (raid) {                                          // v2.31.0 보스 레이드: 내 강화 그대로, 적응형 난이도 없음 (기록 경쟁)
    const mods = modsOf(PROF), deck = PROF.deck.slice();
    ui.g = createGame((Date.now() ^ (Math.random() * 1e9)) >>> 0, { chapter: CORE_CHAPTERS, raid, mods: { ...mods, pitMega: 0 }, deck, raidScale: raidScale(raid, mods, deck), knownJokes: playRecipes() });
    ui.commitGold = 0; ui.commitCrys = 0; ui.commitRep = 0; resetUi(); ui.msg = ''; applyPlayDefaults();
    ui.raidPre = true; showShop('⚔ 레이드 시작 전 상점입니다. 필요한 걸 사고 닫으면 <b>5초 뒤</b> 레이드가 시작됩니다.');   // v2.49.0 모든 플레이어: 상점 → 닫으면 5초 카운트
    return;
  }
  const tower = chapter >= TOWER_ID;
  const sno = trial ? trial.no : tower ? liveTs() : 0, mods = modsOf(PROF), deck = trial ? trial.deck.slice() : sno ? seasonDeck(sno) : PROF.deck.slice();
  const diff = tower ? {} : adaptiveDiff(mods, chapter, deck);           // 챕터: 플레이어 전투력에 맞춘 난이도 (탑은 고정)
  ui.g = createGame((Date.now() ^ (Math.random() * 1e9)) >>> 0, { chapter: tower ? 1 : chapter, tower: tower ? Math.max(1, towerStart) : 0, unlocked: unlockedStage(), mods: { ...mods, ...diff }, deck, spDeck: tower ? spDeckOf(PROF, k => RECIPES.some(r => r.key === k) || playRecipes().includes(k)) : [], floors: FLOORS_ON, towerGem: trial ? { best: 9999, left: 0 } : tower ? { best: PROF.towerBest | 0, left: towerGemLeft(PROF, envDay()) } : null, knownJokes: playRecipes(), tse: tsRules(sno) });
  if (tower) ui.g.fragFrom = ui.g.round;
  if (trial) ui.g.trial = trial.no;
  ui.commitGold = 0; ui.commitCrys = 0; ui.commitRep = 0;
  resetUi(); ui.msg = !tower && chDebuffText(chapter) ? `⚠ 챕터 ${chapter} 디버프: ${chDebuffText(chapter)}` : '';   // v2.37.0 시작 안내 (안내창)
  applyPlayDefaults();   // v2.47.0 기본 배속 · 기본 자동 모드
}
function resetUi() {
  ui.inGame = true; document.body.classList.add('ingame'); ui.fitOver = null; armBack();   // v2.87.0 안드로이드 뒤로 가기: 1번 = 일시정지 · 2번 = 홈
  rebuildPathIdx(); ui.anim.clear(); ui.hpPrev.clear(); ui.hitUntil.clear(); ui.puffs = []; ui.mfx = []; ui.vfx = null; ui.pops.clear(); ui.shake = null; ui.chain = { n: 0, t: 0 };
  $('queue').dataset.ids = '';
  ui.sel = null; ui.combo = false; ui.megaMode = false; ui.comboList = []; ui.tutSig = ''; ui.recoSig = ''; ui.recoBtns = new Map(); ui.recoData = null; ui.favSig = ''; ui.recoSig = ''; if ($('recos')) $('recos').innerHTML = ''; ui.acc = 0; ui.endShown = false; ui.floats = []; ui.paused = false; ui.raidPre = false;
}

// 버튼 누름 소리 (게임·팝업 버튼)
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('button')) sfx('click'); }, { passive: true });

// 디버그/테스트용 접근점
window.__esd = { ui, lvMult, showHome, showIntro };

// 예전 단일 챕터 기록(esd.bestRound)은 챕터 1 기록으로 이어받는다
if (lsGet(LS_BEST) && !lsGet(lsBest(1))) lsSet(lsBest(1), lsGet(LS_BEST));
newGame(Math.min(unlocked(), 1)); resize();
loadAssets().then(() => { $('queue').dataset.ids = ''; render(); });
ui.sessionGold = 0; ui.sessionSec = 0;
const off = offlineReward(PROF);
const afterIntro = () => {
  if (off.gold > 0) {
    PROF.gold += off.gold; saveProf(true);
    showModal('💤 오프라인 보상', `<p>자리를 비운 <b>${Math.floor(off.sec / 3600)}시간 ${Math.floor((off.sec % 3600) / 60)}분</b> 동안 슬라임들이 일했습니다.</p><p style="font-size:20px">💰 +${fmt(off.gold)}</p><p style="color:var(--sub)">최근 분당 골드의 ${Math.round(OFFLINE_RATE * 100)}% · 최대 ${OFFLINE_MAX_SEC / 3600}시간 · 지금 상한 💰${off.cap.toLocaleString()}${off.capped ? ' (상한 도달)' : ''}</p><p style="color:var(--sub);font-size:12px">상한은 탑 최고 층에 따라 커집니다 (5층 5만 · 10층 10만 · 20층부터 최대 20만)</p>`, { okText: '받기', onOk: firstScreen });
  } else firstScreen();
};
// 첫 실행이면 계정 만들기를 한 번 권하고, 이후에는 홈 화면
function firstScreen() {
  const seen = lsGet('esd.notesSeen'), returning = PROF.totalGold > 0 || PROF.towerBest > 0 || !!lsGet(lsBest(1));
  if (seen !== LATEST_NOTE && returning) showNotes(firstScreen);          // 기존 플레이어: 새 버전 노트 한 번 표시
  else {
    if (!seen) lsSet('esd.notesSeen', LATEST_NOTE);                         // 신규 플레이어는 생략
    if (!ACC && !lsGet('esd.accountAsked')) { lsSet('esd.accountAsked', '1'); showAccount('signup', showHome); }
    else showHome();
  }
  syncFloor(); pushStats(true);
  if (ACC) loadNames().then(() => { const b = document.querySelector('#hTitles b'); if (b && ACC) b.textContent = myName(); });   // v2.163.0 표시용 닉네임
  checkCloud(showHome);                               // v2.32.0: 다른 기기에서 진행했는지 확인
  checkGrant();                                       // v2.34.0 운영자 개별 지급
  attTick();                                          // v2.35.0 누적 접속일
  if (PROF.jsenseRefund) { ui.msg = `🤫 비밀 조합 감각이 폐지되어 💰${PROF.jsenseRefund.toLocaleString()}을 돌려드렸습니다.`; delete PROF.jsenseRefund; saveProf(true); }   // v2.38.0
  syncRaidReset().then(ch => { if (ch && $('mTitle').textContent === 'Element Slime Defense' && !$('modal').classList.contains('hidden')) showHome(); });   // v2.33.3 레이드 횟수 초기화
}
if (!lsGet('esd.seenComic')) { lsSet('esd.seenComic', '1'); lsSet('esd.seenHelp', '1'); showComic(afterIntro); }
else afterIntro();
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveProf(true); pushStats(true); } });
window.addEventListener('pagehide', () => saveProf(true));
// HUD의 챕터-라운드를 누르면 홈 (진행 중이면 포기 확인)
$('hRound').parentElement.style.cursor = 'pointer';
$('hRound').parentElement.onclick = () => {
  const g = ui.g;
  if (g.phase === 'run' || g.round > 1) showModal('홈으로', '<p>진행 중인 게임을 포기하고 홈으로 갈까요?</p>', { okText: '계속하기', altText: '홈으로', onAlt: showHome });
  else showHome();
};
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW 등록 실패', err)));
}
