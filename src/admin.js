// 운영자 페이지 스크립트 (CSP: 인라인 스크립트 금지 → 별도 파일, v2.60.0)
import { signIn, isAdmin, listCodes, saveCode, deleteCode, randomCode, validCode, rewardText, rewardOf, COUPON_BOX_MAX, ACCOUNT_KEY, listPlayers, hideFromRanking,
  fetchRaidRanking, resetRaid, RAID_BOSSES, fetchRaidReset, resetRaidCount, fetchConfig, saveNotice, saveBurn, clearBurn, sendGrant,
  fetchActivity, countSaves, fetchTowerAll, deleteRankEntry, fetchSeason, fetchSeasonResult, deleteSeasonEntry, saveRaidGold, clearRaidGold, saveBoxGold, clearBoxGold, saveMergePass, clearMergePass, saveStoneHp, clearStoneHp, saveAwaken, saveFullauto, saveTseason, fetchTsRank, deleteTsEntry, adminDeletePlayer, fetchPresence, presenceState } from './online.js';
import { seasonId, seasonLabel, seasonStart, seasonClose, raidOpen, nextOpen, settleTarget, goldBase, GOLD_DEFAULT, validGoldCfg, PART_MUL, RANK_DIA } from './season.js';
import { envDay } from './engine.js';
import { chapterRewards, towerRewards, raidRewards } from './rewards.js';
import { JOKES, RECIPES, FUSIONS, ELEMENTS, CFG } from './data.js';
import { codexRows, CODEX_CATS } from './codexdata.js';
import { BOX_TABLE } from './season.js';
import { faMode } from './fullauto.js';
import { TS_FIRST, tsNo, tsStart, tsEnd, tsFive, tsDeck, tsStars, TS_STAR_BUFF, TS_OFF_MEGA, TS_ON_MEGA, validTsConf } from './tseason.js';
import { BURN_BONUS_EVENT, BURN_BONUS_NORMAL, BURN_EVENT_END, BURN_UNIT, MERGE_PASS_DEFAULT, validMergePass, STONE_HP_DEFAULT, STONE_HP_MAX, STONE_ATK, validStoneHp, GEN_MISSION, genSlots, validAwaken, FIXED_TITLES, titleName, parseUse, GRADES, gradeInfo, parseGrades } from './meta.js';
import { fetchTitles, fetchNames, parseTitleCode, fetchSaveAdmin } from './online.js';

const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => (v === undefined || v === null ? '-' : Number(v).toLocaleString());
const msg = (id, t, ok = false) => { $(id).textContent = t || ''; $(id).classList.toggle('ok', ok); };
const show = (id, on) => $(id).classList.toggle('hidden', !on);
const pad = n => String(n).padStart(2, '0');
const fmtDate = ms => { if (!ms) return '기한 없음'; const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fmtTime = ms => { if (!ms) return '-'; const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const since = ms => { const m = Math.max(0, Math.round((Date.now() - ms) / 60000)); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`; };
const toLocalInput = ms => { if (!ms) return ''; const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fromLocalInput = v => (v ? new Date(v).getTime() : 0);
const mins = sec => (sec >= 3600 ? `${(sec / 3600).toFixed(1)}시간` : `${Math.round(sec / 60)}분`);
// 두 번 눌러 확정 (3초 안에)
function confirmTwice(b, label) {
  clearTimeout(b.confirmTimer);   // v2.178.0 앞선 시도의 타이머가 새 확인 상태를 지우지 않게
  if (b.dataset.confirm === '1') { b.dataset.confirm = ''; return true; }
  b.dataset.confirm = '1'; const t0 = b.dataset.label || b.textContent; b.dataset.label = t0; b.textContent = label;
  b.confirmTimer = setTimeout(() => { if (b.isConnected && b.dataset.confirm === '1') { b.dataset.confirm = ''; b.textContent = t0; } }, 3000);
  return false;
}
const restore = b => { if (b.dataset.label) b.textContent = b.dataset.label; b.dataset.confirm = ''; b.disabled = false; };

// ---------- 세션 (게임 로그인과 분리된 키) ----------
const ADMIN_KEY = 'esd.adminAccount';
const store = { getItem: k => { try { return localStorage.getItem(k === ACCOUNT_KEY ? ADMIN_KEY : k); } catch { return null; } },
                setItem: (k, v) => { try { localStorage.setItem(k === ACCOUNT_KEY ? ADMIN_KEY : k, v); } catch { /* 무시 */ } } };
let acc = null; try { acc = JSON.parse(store.getItem(ACCOUNT_KEY) || 'null'); } catch { acc = null; }
const keep = a => { if (a) { acc = a; store.setItem(ACCOUNT_KEY, JSON.stringify(a)); } };
function logout() { acc = null; try { localStorage.removeItem(ADMIN_KEY); } catch { /* 무시 */ } location.reload(); }

// ---------- 탭 ----------
const loaded = {};
const LOADERS = { dash: () => loadDash(), players: () => loadPlayers(), rank: () => loadRank(), raid: () => { loadRaid(); loadRaidCount(); loadGold(); loadBoxGold(); }, reward: () => loadRewards(), codex: () => loadCodex(), usage: () => loadUsage(), ops: () => { loadOps(); loadFullauto(); loadTseason(); loadMergePass(); loadStoneHp(); loadAwaken(); }, coupon: () => refresh() };
function openTab(tab) {
  if (!LOADERS[tab]) tab = 'dash';
  document.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === `v-${tab}`));
  if (location.hash !== `#${tab}`) history.replaceState(null, '', `#${tab}`);
  if (!loaded[tab]) { loaded[tab] = true; LOADERS[tab](); }
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) openTab(b.dataset.tab); });

async function enter() {
  const r = await isAdmin(acc);
  if (r.account) keep(r.account);
  if (!r.ok) { show('loginCard', true); msg('lMsg', r.msg); return; }
  show('loginCard', false);
  $('who').innerHTML = `👤 <b>${esc(acc.nick)}</b> · <a href="#" id="out2" style="color:var(--sub)">로그아웃</a>`;
  show('who', true); $('out2').onclick = e => { e.preventDefault(); logout(); };
  if (!r.admin) { $('myUid').textContent = acc.uid; show('notAdmin', true); return; }
  show('tabs', true);
  $('fCode').value = randomCode();
  openTab(location.hash.slice(1));
  hideFromRanking(acc).then(h => { if (h.account) keep(h.account); });   // 운영자 기록은 모든 랭킹에서 비공개
}
$('loginForm').addEventListener('submit', async e => {
  e.preventDefault(); $('lBtn').disabled = true; msg('lMsg', '로그인 중…', true);
  const r = await signIn($('lNick').value, $('lPw').value);
  $('lBtn').disabled = false;
  if (!r.ok) return msg('lMsg', r.msg);
  keep(r.account); msg('lMsg', ''); enter();
});
$('out1').onclick = logout;
$('copyUid').onclick = async () => { try { await navigator.clipboard.writeText(acc.uid); $('copyUid').textContent = '복사됨'; } catch { $('copyUid').textContent = '길게 눌러 복사하세요'; } };

// ---------- 플레이어 데이터 (대시보드 · 플레이어 탭 공용) ----------
let players = [], playersAt = 0;
async function getPlayers(force = false) {
  if (!force && players.length && Date.now() - playersAt < 60000) return { ok: true };
  const [r, nm] = await Promise.all([listPlayers(acc), fetchNames(force).catch(() => ({ byUid: {} }))]); if (r.account) keep(r.account);
  if (r.ok) { players = r.list.filter(p => p.uid !== acc.uid).map(p => ({ ...p, dname: nm.byUid[p.uid] || '' }));   // v2.163.0 표시용 닉네임
    playersAt = Date.now(); markFlags(); }
  return r;
}
// 재화 이상치: 가입 후 하루 평균 보유량이 중앙값의 10배 초과 + 기준량 이상
const FLAG_RULES = [['gold', '💰 골드', 1e7], ['crystals', '💎 다이아', 500], ['stones', '🔮 현자의 돌', 50], ['towerBest', '🗼 탑', 100]];
function markFlags() {
  const days = p => Math.max(1, (Date.now() - (p.joined || Date.now())) / 86400000);
  const withStats = players.filter(p => p.stats);
  const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  for (const p of players) p.flags = [];
  for (const [k, label, floor] of FLAG_RULES) {
    const m = median(withStats.map(p => (+p.stats[k] || 0) / days(p)));
    for (const p of withStats) {
      const v = +p.stats[k] || 0, rate = v / days(p);
      if (v >= floor && rate > Math.max(m * 10, 1e-9)) p.flags.push(`${label} ${num(Math.round(v))} · 하루 평균 ${num(Math.round(rate))}${m > 0 ? ` (중앙값의 ${Math.round(rate / m)}배)` : ''}`);
    }
  }
}

// ---------- 📊 대시보드 ----------
async function loadDash() {
  msg('dMsg', '');
  const today = envDay(), from = today - 13;
  const [pr, ar, sr] = await Promise.all([getPlayers(true), fetchActivity(acc, from), countSaves(acc)]);
  if (ar.account) keep(ar.account);
  if (pr.ok) {
    const day0 = new Date(); day0.setHours(0, 0, 0, 0); const week = Date.now() - 7 * 86400000;
    $('kTotal').innerHTML = `${players.length.toLocaleString()}<small> 명</small>`;
    $('kToday').innerHTML = `${players.filter(p => (p.joined || 0) >= day0.getTime()).length}<small> 명</small>`;
    $('kActive').innerHTML = `${players.filter(p => (p.stats?.at || 0) >= week).length}<small> 명</small>`;
    const nf = players.filter(p => p.flags.length).length;
    $('kFlag').innerHTML = `${nf}<small> 명</small>`; $('kFlagBox').classList.toggle('alert', nf > 0);
  } else msg('dMsg', `플레이어 목록을 불러오지 못했습니다. ${pr.msg || ''}`);
  $('kSaves').innerHTML = sr.ok ? `${sr.n}<small> 명</small>` : '-';
  if (!ar.ok) { $('dTable').innerHTML = `<tr><td colspan="5" class="empty">이용 지표를 불러오지 못했습니다. ${esc(ar.msg)}<br><small>보안 규칙(v2.34.0)을 게시했는지 확인하세요.</small></td></tr>`; ['kDau', 'kAvg', 'kRaid'].forEach(id => { $(id).textContent = '-'; }); $('chart').innerHTML = ''; $('chartX').innerHTML = ''; return; }
  const rows = [];
  for (let d = from; d <= today; d++) {
    const users = Object.entries(ar.days[d] || {}).filter(([uid]) => uid !== acc.uid).map(([, v]) => v);
    const sec = users.reduce((s, v) => s + (+v?.sec || 0), 0), raid = users.reduce((s, v) => s + (+v?.raid || 0), 0);
    const label = new Date(Date.now() - (today - d) * 86400000);
    rows.push({ d, n: users.length, sec, raid, avg: users.length ? sec / users.length : 0, label: `${label.getMonth() + 1}/${label.getDate()}`, short: `${label.getDate()}` });
  }
  const t = rows[rows.length - 1];
  $('kDau').innerHTML = `${t.n}<small> 명</small>`; $('kAvg').textContent = t.n ? mins(t.avg) : '-'; $('kRaid').innerHTML = `${t.raid}<small> 회</small>`;
  const max = Math.max(1, ...rows.map(r => r.n));
  $('chart').innerHTML = rows.map(r => `<div class="col${r.d === today ? ' today' : ''}"><span class="v">${r.n || ''}</span><div class="bar" style="height:${Math.round(r.n / max * 100)}%" title="${r.label} ${r.n}명"></div></div>`).join('');
  $('chartX').innerHTML = rows.map(r => `<span>${r.short}</span>`).join('');   // 폰 폭에서 겹치지 않게 일(日)만
  $('dTable').innerHTML = rows.slice().reverse().map(r => `<tr><td>${r.label}${r.d === today ? ' <span class="pill exp">오늘</span>' : ''}</td><td class="num">${r.n}</td><td class="num">${r.sec ? mins(r.sec) : '-'}</td><td class="num">${r.n ? mins(r.avg) : '-'}</td><td class="num">${r.raid}</td></tr>`).join('');
}
$('dReload').onclick = loadDash;

// ---------- 👥 플레이어 ----------
let act7 = {};   // v2.40.0 최근 7일 플레이 초 · 레이드 수 (uid별)
async function loadAct7() {
  const today = envDay(), r = await fetchActivity(acc, today - 6); if (r.account) keep(r.account); act7 = {};
  if (r.ok) for (const day of Object.values(r.days || {})) for (const [uid, v] of Object.entries(day || {})) { const a = act7[uid] ||= { sec: 0, raid: 0, days: 0 }; a.sec += +v?.sec || 0; a.raid += +v?.raid || 0; a.days++; }
}
let presence = {};   // v2.52.0 uid → 마지막 접속 신호 시각
const presLabel = at => { const st = presenceState(at); return { st, text: st === 'on' ? '🟢 접속 중' : at ? `${st === 'recent' ? '🟡' : '⚪'} ${since(at)}` : '⚪ 신호 없음' }; };
function updatePresence() {   // 목록을 다시 그리지 않고 점 · 접속 인원만 갱신 (열어 둔 지원 창 · 스크롤 유지)
  let on = 0;
  for (const card of document.querySelectorAll('#pList .pcard')) {
    const uid = card.dataset.uid, at = presence[uid], pl = presLabel(at), dot = card.querySelector('.pdot'), tx = card.querySelector('.pstate');
    if (pl.st === 'on') on++;
    if (dot) dot.className = `pdot ${pl.st}`; if (tx) { tx.textContent = pl.text; tx.className = `pstate ${pl.st}`; }
  }
  const c = $('pOnline'); if (c) c.textContent = `· 🟢 ${on}명 접속 중`;
}
setInterval(async () => {
  if (!acc || document.hidden || !$('v-players')?.classList.contains('on')) return;
  const pr = await fetchPresence(acc); if (pr?.account) keep(pr.account); if (pr?.ok) { presence = pr.map; updatePresence(); }
}, 30000);
async function loadPlayers(force = true) {
  msg('pMsg', ''); $('pList').innerHTML = '<p class="empty">불러오는 중…</p>';
  const [r, , pr] = await Promise.all([getPlayers(force), loadAct7(), fetchPresence(acc)]);
  if (pr?.account) keep(pr.account); presence = pr?.map || {};
  if (!r.ok) { $('pList').innerHTML = `<p class="empty">불러오지 못했습니다. ${esc(r.msg)}</p>`; return; }
  renderPlayers();
}
// v2.54.0 오늘의 퀘스트 진척 (레이드 3회 도전 + 챕터 3회 클리어 → 도장 5개 = 박스)
function questText(s, has) {
  if (!has || s.qDay === undefined) return '🎯 오늘 퀘스트 <b>-</b> <small>(새 버전 미접속)</small>';
  if (s.qDay !== envDay()) return `🎯 오늘 퀘스트 <b>미진행</b> <small>(🗺 0/5)</small> · ★ <b>${s.qStamps | 0}/5</b> · 📦 <b>${s.qBoxes | 0}</b>`;
  const mark = (v, n) => `<b${v >= n ? ' style="color:var(--ok)"' : ''}>${v}/${n}</b>`;
  return `🎯 오늘 퀘스트 ${s.qDone ? '<span class="pill on">✅ 완료</span>' : '<span class="pill exp">진행 중</span>'} 🗺 ${mark(s.qChap | 0, 5)} · ★ <b>${s.qStamps | 0}/5</b> · 📦 <b>${s.qBoxes | 0}</b>`;
}
// v2.178.0 🎖 육성 현황: 보유 육성 조각 · 등급별 슬라임 수 (한 번이라도 올린 비밀 슬라임만)
const gradePill = (i, txt) => `<i class="gpill" style="background:${GRADES[i].color}">${txt}</i>`;
const jokeName = k => JOKES.find(j => j.key === k)?.name || k;
const gradeTxt = n => { const g = gradeInfo(n); return `${g.name}★${g.star}`; };
function gradeText(s) {
  if (s.growPc === undefined) return '🎖 육성 <b>-</b> <small>(새 버전 미접속)</small>';
  const L = parseGrades(s.gradeStr), cnt = GRADES.map((_, i) => L.filter(x => gradeInfo(x.n).i === i).length);
  return `⭐ 육성 조각 <b>${num(s.growPc)}개</b> · 🎖 ${L.length ? `${cnt.map((n, i) => (n ? gradePill(i, `${GRADES[i].name} ${n}`) : '')).reverse().join('')} <small>최고 ${esc(jokeName(L[0].key))} ${gradeTxt(L[0].n)}</small>` : '<small>올린 슬라임 없음</small>'}`;
}
function renderGrow() {
  const P = players.filter(p => p.stats?.growPc !== undefined).map(p => ({ p, pc: +p.stats.growPc || 0, L: parseGrades(p.stats.gradeStr) })), el = $('pGrow'); if (!el) return;
  const all = P.flatMap(x => x.L), sum = P.reduce((a, x) => a + x.pc, 0), use = {}; for (const x of all) { const u = use[x.key] ||= { n: 0, top: 0 }; u.n++; u.top = Math.max(u.top, x.n); }
  const top = Object.entries(use).sort((a, b) => b[1].n - a[1].n || b[1].top - a[1].top).slice(0, 5);
  el.innerHTML = !P.length ? '<p class="empty">아직 집계된 플레이어가 없습니다. v2.178.0 이상으로 접속하면 표시됩니다.</p>' : `<p class="hint">집계 ${P.length} / ${players.length}명 (v2.178.0 이상으로 접속한 플레이어) · ⭐ 보유 합계 <b>${num(sum)}개</b> · 1인 평균 <b>${(sum / P.length).toFixed(1)}개</b></p>
    <div class="ggrid">${GRADES.map((g, i) => `<div>${gradePill(i, g.name)}<b>${all.filter(x => gradeInfo(x.n).i === i).length}마리</b><small>최고 등급 ${P.filter(x => x.L.length && gradeInfo(x.L[0].n).i === i).length}명</small></div>`).join('')}</div>
    <p class="hint">한 번이라도 올린 비밀 슬라임만 셉니다. 아직 올리지 않은 플레이어 ${P.filter(x => !x.L.length).length}명</p>
    ${top.length ? `<p class="hint">많이 키우는 슬라임: ${top.map(([k, u]) => `<b>${esc(jokeName(k))}</b> ${u.n}명 (최고 ${gradeTxt(u.top)})`).join(' · ')}</p>` : ''}`;
}
// v2.40.0 진행 현황 줄 (v2.40.0 이전 버전 플레이어는 '-')
function progressRows(p) {
  const s = p.stats || {}, has = s.recipes !== undefined || s.chCleared !== undefined, d = v => (has ? num(v || 0) : '-');
  const a = act7[p.uid], g = p.grant;
  const gtxt = g ? `🎁 미수령: ${[g.gold && `💰${num(g.gold)}`, g.crystals && `💎${g.crystals}`, g.stones && `🔮${g.stones}`, g.boxes && `📦${g.boxes}`, g.grow && `⭐${g.grow}`, g.rpiece && `📜조각${g.rpiece}`, g.recipes && `🧪${Object.keys(g.recipes).length}`, g.quest && '🎯미션', g.raid && '⚔횟수'].filter(Boolean).join(' ') || '있음'} (${since(g.at || Date.now())})` : '🎁 미수령 없음';
  return `<span>🗺 챕터 <b>${d(s.chCleared)}/10</b>${s.chOpen ? ` <small>(열림 ${s.chOpen})</small>` : ''}</span><span>📜 레시피 <b>${d(s.recipes)}/${JOKES.length}</b> <small>조각 ${d(s.rpiece)}개</small></span>
    <span>👑 칭호 <b>${d(s.emerald)}</b>단계 · 🌀 메가 <b>Lv${d(s.megaUp)}</b> · 🔁 환생 <b>${d(s.prestiges)}</b></span><span>🧩 기회 <b>${d(s.preChance)}</b> <small>조각 ${d(s.frag)}/10</small></span>
    <span>📅 접속 <b>${d(s.att)}일</b></span><span>⬆ 강화 <b>${d(s.upSum)}</b> · 🔥 <b>${d(s.burn)}</b></span>
    <span>⏱ 7일 <b>${a ? mins(a.sec) : '-'}</b> · ⚔ <b>${a ? a.raid : 0}회</b></span><span>☁ 저장 <b>${s.cloudAt ? fmtTime(s.cloudAt) : '-'}</b></span>
    <span class="full">${gradeText(s)}</span><span class="full">${questText(s, has)}</span><span class="full">${gtxt}</span>`;
}
// v2.104.2 오늘의 미션 상태: done(클리어) · going(진행 중) · none(미진행 / 새 버전 미접속)
function questState3(p) {
  const s = p.stats; if (!s || s.qDay !== envDay()) return 'none';
  return s.qDone ? 'done' : (s.qChap | 0) > 0 ? 'going' : 'none';
}
const questBadge = p => { const k = questState3(p); return k === 'done' ? '<span class="pill on" title="오늘의 미션 클리어">🎯 ✅ 클리어</span>' : k === 'going' ? '<span class="pill exp" title="오늘의 미션 진행 중">🎯 진행 중</span>' : '<span class="pill" style="background:var(--card2,#2a3347);color:var(--sub)" title="오늘의 미션 미진행">🎯 미진행</span>'; };
function renderPlayers() {
  const q = $('pSearch').value.trim().toLowerCase(), key = $('pSort').value, flagOnly = $('pFlagOnly').checked, qf = $('pQFilter')?.value || '';
  const val = p => (key === 'online' ? (presence[p.uid] || p.stats?.at || 0) : key === 'joined' ? p.joined : key === 'at' ? p.stats?.at : key === 'play7' ? act7[p.uid]?.sec : key === 'grade' ? parseGrades(p.stats?.gradeStr).reduce((a, x, i) => a + (i ? 0 : x.n * 1e4) + x.n, 0) : p.stats?.[key]) || 0;
  const list = players.filter(p => (!q || p.nick.toLowerCase().includes(q) || (p.dname || '').toLowerCase().includes(q)) && (!flagOnly || p.flags.length) && (!qf || questState3(p) === qf)).sort((a, b) => val(b) - val(a));
  $('pCount').textContent = `· ${list.length} / ${players.length}명`;
  queueMicrotask(updatePresence); renderGrow();
  { const td = envDay(), done = players.filter(p => p.stats?.qDay === td && p.stats?.qDone).length, going = players.filter(p => p.stats?.qDay === td && !p.stats?.qDone && (p.stats.qChap | 0) > 0).length; $('pQuest').textContent = ` · 🎯 오늘 완료 ${done}명 · 진행 중 ${going}명`; }
  $('pList').innerHTML = list.length ? list.map(p => {
    const s = p.stats;
    return `<div class="pcard${p.flags.length ? ' flag' : ''}" data-uid="${esc(p.uid)}">
      <div class="pc-id"><span class="pdot ${presenceState(presence[p.uid])}" title="접속 상태"></span><b>${esc(p.nick)}</b>${p.dname ? ` <small>(표시 ${esc(p.dname)})</small>` : ''}<span class="pstate ${presenceState(presence[p.uid])}">${presLabel(presence[p.uid]).text}</span>${questBadge(p)}${p.flags.length ? '<span class="pill off">⚠ 이상치</span>' : ''}${s ? '' : '<span class="pill exp">미동기화</span>'}</div>
      <div class="pc-stats"><span>💰 골드 <b>${num(s?.gold)}</b></span><span>🗼 탑 <b>${s ? `${s.towerBest}F` : '-'}</b></span><span>💎 다이아 <b>${num(s?.crystals)}</b></span><span>🔮 돌 <b>${num(s?.stones)}</b></span></div>
      <div class="pc-more">${progressRows(p)}</div>
      <div class="pc-time">🆕 가입 ${p.joined ? fmtDate(p.joined) : '-'} · 🕒 최종 접속 ${s?.at ? since(s.at) : '-'}</div>
      ${p.flags.length ? `<div class="reasons">${p.flags.map(esc).join('<br>')}</div>` : ''}
      <div class="row"><button class="sm" data-act="grant" type="button">🎁 지원</button><button class="sm" data-act="save" type="button">☁ 저장 확인</button><button class="sm warn" data-act="del" type="button">🗑 삭제</button></div>
      <div class="savebox hidden" data-save></div>
      <div class="gpanel hidden">
        <div class="g3"><label>💰 골드<input data-f="gold" type="number" min="0" step="1000" inputmode="numeric" placeholder="0"></label><label>💎 다이아<input data-f="crystals" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label><label>🔮 돌<input data-f="stones" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label><label>📦 박스<input data-f="boxes" type="number" min="0" max="9999" step="1" inputmode="numeric" placeholder="0"></label><label>⭐ 육성 조각<input data-f="grow" type="number" min="0" max="1000" step="1" inputmode="numeric" placeholder="0"></label><label>📜 레시피 조각<input data-f="rpiece" type="number" min="0" max="400" step="1" inputmode="numeric" placeholder="0"></label></div>
        <p class="hint" style="margin:0">📜 레시피 조각은 아직 없는 레시피에 무작위로 들어갑니다. 같은 레시피 4개면 완성되고, 79종을 모두 가진 플레이어에게는 ⭐ 육성 조각으로 바뀝니다.</p>
        <div class="g3 gt"><label>🧪 비밀 슬라임 레시피 <small>선택한 슬라임의 조합식을 바로 알려 줍니다</small><select data-f="recipe"><option value="">지급 안 함</option>${JOKES.map(j => `<option value="${j.key}">${esc(j.label)} · ${esc(j.name)}</option>`).join('')}</select></label></div>
        <label class="chk"><input data-f="raid" type="checkbox"> ⚔ 오늘 레이드 도전 3회 다시 채우기</label>
        <label class="chk"><input data-f="quest" type="checkbox"> 🎯 오늘의 미션 클리어 처리 <small>(별 1개 · 박스 1개, 받는 날 기준 · 이미 완료면 무시)</small></label>
        <label>메시지 <small>플레이어에게 표시 · 60자</small><input data-f="memo" maxlength="60" placeholder="예: 오류 보상입니다"></label>
        <div class="row"><button class="go sm" data-act="send" type="button">보내기</button><button class="sm" data-act="close" type="button">닫기</button></div>
        <p class="msg" data-msg></p>
      </div>
    </div>`;
  }).join('') : '<p class="empty">조건에 맞는 플레이어가 없습니다.</p>';
}
// v2.45.0 플레이어 삭제: 팝업에서 아이디(닉네임)를 똑같이 입력해야 삭제 버튼이 켜진다
function openDelete(p) {
  if (!p) return;
  if (p.uid === acc.uid) { msg('pMsg', '내 계정은 삭제할 수 없습니다.'); return; }
  const s = p.stats, el = document.createElement('div'); el.className = 'dlgback';
  el.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dTitle">
    <h3 id="dTitle">🗑 플레이어 삭제</h3>
    <div class="who2">삭제할 아이디<br><b>${esc(p.nick)}</b><br><small>${s ? `💰 ${num(s.gold)} · 💎 ${num(s.crystals)} · 🔮 ${num(s.stones)} · 🗼 ${s.towerBest}F` : '진행 정보 없음'} · 가입 ${p.joined ? fmtDate(p.joined) : '-'}</small></div>
    <ul><li>계정 정보 · ☁ 저장 · 랭킹 · 레이드 · 시즌 기록 · 접속 기록이 <b>모두 삭제되며 되돌릴 수 없습니다.</b></li><li>닉네임 사용이 풀리고, 이 계정으로는 더 이상 로그인할 수 없습니다.</li></ul>
    <label>확인을 위해 아이디를 똑같이 입력하세요<input id="dNick" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(p.nick)}"></label>
    <p class="msg" id="dMsg2"></p>
    <div class="row"><button class="danger" id="dGo" type="button" disabled>삭제하기</button><button id="dNo" type="button">취소</button></div></div>`;
  document.body.appendChild(el);
  const inp = el.querySelector('#dNick'), go = el.querySelector('#dGo'), out = el.querySelector('#dMsg2');
  const same = () => inp.value.normalize('NFC').trim() === String(p.nick).normalize('NFC').trim();
  const close = () => el.remove();
  inp.addEventListener('input', () => { go.disabled = !same(); out.textContent = ''; });
  el.querySelector('#dNo').onclick = close;
  el.addEventListener('click', ev => { if (ev.target === el) close(); });
  el.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); if (ev.key === 'Enter' && same()) go.click(); });
  go.onclick = async () => {
    if (!same()) return;
    go.disabled = true; go.textContent = '삭제 중…';
    const cur = seasonId(), sids = [...Array(14).keys()].map(i => cur - i).filter(v => v > 0);
    const r = await adminDeletePlayer(acc, p.uid, p.nick, sids); if (r.account) keep(r.account);
    if (!r.ok) { out.textContent = `삭제 실패: ${r.msg}`; go.disabled = false; go.textContent = '삭제하기'; return; }
    close(); players = players.filter(v => v.uid !== p.uid); renderPlayers();
    msg('pMsg', `🗑 ${p.nick} 계정 데이터를 삭제했습니다.`, true);
  };
  inp.focus();
}
// v2.105.1 ☁ 저장 확인: 플레이어의 클라우드 저장(saves/{uid})을 읽기 전용으로 보여 준다 (복구 가능 여부 판단 · 백업용 JSON 복사)
const savesRaw = {};
async function showSave(b, card) {
  const box = card.querySelector('[data-save]'), uid = card.dataset.uid;
  box.classList.remove('hidden'); box.innerHTML = '<p class="hint">불러오는 중…</p>'; b.disabled = true;
  let r; try { r = await fetchSaveAdmin(acc, uid); } catch (e) { r = { ok: false, msg: String(e?.message || e) }; }
  b.disabled = false; if (r.account) keep(r.account);
  if (!r.ok) { box.innerHTML = `<p class="empty">확인하지 못했습니다. ${esc(r.msg || '')}</p>`; return; }
  if (r.empty) { box.innerHTML = '<p class="empty">☁ 저장이 없습니다. (한 번도 저장하지 않았거나 이미 삭제됨 — 복구할 클라우드 데이터 없음)</p>'; return; }
  savesRaw[uid] = r.raw;
  const d = r.data || {}, p = d.prof || {}, best = d.best || {};
  const cleared = Object.values(best).filter(v => +v > CFG.ROUNDS).length;
  const rec = Array.isArray(p.recipes) ? p.recipes.length : 0;
  const when = new Date(r.at), ts = r.at ? `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}-${String(when.getDate()).padStart(2, '0')} ${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}` : '-';
  const up = p.upgrades && typeof p.upgrades === 'object' ? Object.values(p.upgrades).reduce((s, v) => s + (+v || 0), 0) : 0;
  box.innerHTML = `<div class="savesum"><b>☁ 저장 있음</b> · ${ts} (${since(r.at)}) · ${num(r.size)}자${r.legacy ? ' · 예전 위치' : ''}
    <div class="g3" style="margin-top:6px"><span>💰 <b>${num(p.gold || 0)}</b></span><span>💎 <b>${num(p.crystals || 0)}</b></span><span>🔮 <b>${num(p.stones || 0)}</b></span>
    <span>🗼 탑 <b>${num(p.towerBest || 0)}F</b></span><span>🗺 챕터 <b>${cleared}/10</b> <small>(열림 ${esc(String(d.unlocked || 1))})</small></span><span>📜 레시피 <b>${rec}</b></span><span>📜 레시피 조각 <b>${num(Object.values(p.rpieces || {}).reduce((a, v) => a + (+v || 0), 0))}</b></span><span>⭐ 육성 조각 <b>${num(p.growPc || 0)}</b></span>
    <span>⬆ 강화 <b>${up}</b></span><span>🔁 환생 <b>${num(p.prestiges || 0)}</b></span><span>📅 접속 <b>${Array.isArray(p.att?.days) ? p.att.days.length : (typeof p.att === 'number' ? p.att : '-')}일</b></span></div>
    <p class="hint" style="margin:6px 0">복구: 플레이어가 같은 계정으로 로그인 → "☁ 계정 진행 불러오기"에서 <b>☁ 계정 불러오기</b> 선택. 이 화면은 읽기 전용이며 아무것도 바꾸지 않습니다.</p>
    <button class="sm" data-act="savecopy" type="button">📋 백업 JSON 복사</button></div>`;
}
$('pList').addEventListener('click', async e => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const card = b.closest('.pcard'), panel = card.querySelector('.gpanel'), out = card.querySelector('[data-msg]');
  if (b.dataset.act === 'grant') { panel.classList.toggle('hidden'); return; }
  if (b.dataset.act === 'del') { openDelete(players.find(p => p.uid === card.dataset.uid)); return; }
  if (b.dataset.act === 'close') { panel.classList.add('hidden'); return; }
  if (b.dataset.act === 'save') { showSave(b, card); return; }
  if (b.dataset.act === 'savecopy') { const raw = savesRaw[card.dataset.uid]; if (!raw) return; try { await navigator.clipboard.writeText(raw); b.textContent = '✅ 복사됨'; } catch { b.textContent = '복사 실패 (브라우저 권한)'; } return; }
  const f = k => card.querySelector(`[data-f="${k}"]`);
  const g = { gold: +f('gold').value || 0, crystals: +f('crystals').value || 0, stones: +f('stones').value || 0, boxes: +f('boxes').value || 0, grow: +f('grow').value || 0, rpiece: +f('rpiece').value || 0, raid: f('raid').checked, quest: f('quest').checked, memo: f('memo').value };
  const rk = f('recipe').value; if (rk) g.recipes = { [rk]: true };   // v2.97.0 🧪 비밀 슬라임
  const nick = players.find(p => p.uid === card.dataset.uid)?.nick || '';
  if (!confirmTwice(b, `${nick}에게 보낼까요?`)) return;
  b.disabled = true; out.textContent = '보내는 중…'; out.classList.add('ok');
  const r = await sendGrant(acc, card.dataset.uid, g); if (r.account) keep(r.account); restore(b);
  out.classList.toggle('ok', !!r.ok);
  out.textContent = r.ok ? `보냈습니다${r.merged ? ' (받기 전 지급과 합산)' : ''}. 플레이어의 홈 화면 📮 우체통에 도착합니다.` : r.msg;
  if (r.ok) card.querySelectorAll('.gpanel input').forEach(i => { if (i.type === 'checkbox') i.checked = false; else i.value = ''; });   // 칭호 선택(select)은 유지
});
$('pReload').onclick = () => loadPlayers(true);
$('pSearch').addEventListener('input', renderPlayers);
$('pSort').addEventListener('change', renderPlayers);
$('pFlagOnly').addEventListener('change', renderPlayers);
$('pQFilter').addEventListener('change', renderPlayers);

// ---------- 🧬 슬라임 사용 현황 (v2.98.0) ----------
function slimeName(key) {
  const mega = key.endsWith('M') && key.length > 1 && !JOKES.some(j => j.key === key) ? key.slice(0, -1) : null;
  const base = mega || key;
  const f = JOKES.find(j => j.key === base) || RECIPES.find(r => r.key === base) || FUSIONS.find(v => v.key === base) || ELEMENTS.find(e => e.sym === base);
  const lb = f ? (f.label || f.sym || base) : base, nm = f ? `${lb}${f.name && f.name !== lb ? ' · ' + f.name : ''}` : base;
  return mega ? `🌀 메가 ${nm}` : nm;
}
// 취합에서 제외할 아이디 (운영자 본인 계정): 슬라임 사용 · 덱 채택률에 섞이지 않게 한다
const USAGE_EXCLUDE = ['김진세'].map(n => n.normalize('NFC').trim().toLowerCase());
const usageOk = p => !USAGE_EXCLUDE.includes(String(p?.nick || '').normalize('NFC').trim().toLowerCase());
async function loadUsage(force = true) {
  msg('usMsg', ''); $('usList').innerHTML = '<tr><td class="empty" colspan="5">불러오는 중…</td></tr>'; $('usDeck').innerHTML = '';
  const r = await getPlayers(force);
  if (!r.ok) { $('usList').innerHTML = `<tr><td class="empty" colspan="5">불러오지 못했습니다. ${esc(r.msg)}</td></tr>`; return; }
  const pool = players.filter(usageOk);   // 운영자 계정 제외
  const rows = pool.filter(p => p.stats && typeof p.stats.use === 'string' && p.stats.use);
  const sample = rows.length, all = pool.filter(p => p.stats).length;
  $('usTot').textContent = `집계 ${sample}명 / 전체 ${all}명 (운영자 계정 제외)`;
  if (!sample) { $('usList').innerHTML = '<tr><td class="empty" colspan="5">아직 집계된 플레이어가 없습니다. 새 버전으로 판을 끝낸 플레이어부터 쌓입니다.</td></tr>'; }
  const agg = {};
  for (const p of rows) for (const [k, n] of Object.entries(parseUse(p.stats.use))) { const a = agg[k] || (agg[k] = { users: 0, total: 0 }); a.users++; a.total += n; }
  const list = Object.entries(agg).sort((a, b) => b[1].total - a[1].total).slice(0, 60);
  if (sample) $('usList').innerHTML = list.map(([k, a], i) => `<tr><td class="num">${i + 1}</td><td>${esc(slimeName(k))}</td><td class="num">${a.users}명 <small>(${Math.round(a.users / sample * 100)}%)</small></td><td class="num">${a.total.toLocaleString()}</td><td class="num">${(a.total / a.users).toFixed(1)}</td></tr>`).join('');
  const dk = {}; let dn = 0;
  for (const p of pool) { const d = p.stats && typeof p.stats.deck === 'string' ? p.stats.deck.split(',').filter(Boolean) : null; if (!d || !d.length) continue; dn++; for (const k of new Set(d)) dk[k] = (dk[k] || 0) + 1; }
  $('usDeck').innerHTML = dn ? Object.entries(dk).sort((a, b) => b[1] - a[1]).map(([k, n]) => { const e = ELEMENTS.find(v => v.sym === k); return `<tr><td>${esc(e ? `${e.sym}${e.name ? ' · ' + e.name : ''}` : k)}</td><td class="num">${n}명</td><td class="num">${Math.round(n / dn * 100)}%</td></tr>`; }).join('') : '<tr><td class="empty" colspan="3">덱 정보가 있는 플레이어가 없습니다.</td></tr>';
{ const ta = {}, tg = {}; let tn = 0, tt = 0;
  for (const p of pool) { const st = p.stats; if (!st || typeof st.trStr !== 'string') continue; tn++; tt += st.trTot | 0;
    for (const kv of st.trStr.split(',').filter(Boolean)) { const [k, n] = kv.split(':'); const a = ta[k] || (ta[k] = { users: 0, total: 0 }); a.users++; a.total += +n || 0; }
    if (st.trTarget) tg[st.trTarget] = (tg[st.trTarget] || 0) + 1; }
  $('usTrTot').textContent = tn ? `집계 ${tn}명 · 총 강화 ${tt.toLocaleString()}회` : '아직 집계된 플레이어가 없습니다. (새 버전 접속 후 쌓임)';
  $('usTr').innerHTML = Object.entries(ta).sort((a, b) => b[1].total - a[1].total).slice(0, 30).map(([k, a]) => `<tr><td>${esc(slimeName(k))}</td><td class="num">${a.users}명</td><td class="num">${a.total}</td><td class="num">${tg[k] || 0}명</td></tr>`).join('') || '<tr><td class="empty" colspan="4">없음</td></tr>'; }
}
$('usReload').onclick = () => loadUsage(true);

// ---------- 🏆 랭킹 ----------
const RAID_NAME = { king: '👑 고블린 왕', giant: '🪓 오우거', glutton: '😋 폭식', shield: '🛡 철벽 방패' };
let rankKind = 'tower';
async function loadRank(keepMsg = false) {
  if (!keepMsg) msg('kMsg', ''); $('kList').innerHTML = '<tr><td class="empty">불러오는 중…</td></tr>';
  const sea = rankKind === 'tseason', tower = rankKind === 'tower' || sea, sno = Math.max(TS_FIRST, tsNo());
  $('kHead').innerHTML = tower ? '<tr><th>순위</th><th>닉네임</th><th class="num">최고 층</th><th class="num">🔮 돌</th><th>기록 시각</th><th></th></tr>' : '<tr><th>순위</th><th>닉네임</th><th class="num">처치 시간</th><th></th></tr>';
  show('kAllRow', !tower);
  const [r, tt] = await Promise.all([sea ? fetchTsRank(sno, true, 500) : tower ? fetchTowerAll() : fetchRaidRanking(rankKind, 1000), fetchTitles().catch(() => TT)]); TT = tt || TT;
  if (!r.ok) { $('kList').innerHTML = `<tr><td colspan="6" class="empty">불러오지 못했습니다. ${esc(r.msg)}</td></tr>`; return; }
  if (!r.list.length) { $('kList').innerHTML = '<tr><td colspan="6" class="empty">기록이 없습니다.</td></tr>'; $('kAll').disabled = true; return; }
  $('kAll').disabled = false;
  $('kList').innerHTML = r.list.map((v, i) => `<tr><td>${i + 1}</td><td>${esc(v.nick)}${ttlOf(v)}</td>${tower ? `<td class="num">${v.floor}F</td><td class="num">${v.stones || '-'}</td><td>${fmtTime(v.at)}</td>` : `<td class="num">${v.sec}초</td>`}<td><button class="sm warn" data-del="${esc(v.uid)}" data-nick="${esc(v.nick)}" type="button">삭제</button></td></tr>`).join('');
}
$('kSeg').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; rankKind = b.dataset.k; $('kSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('kAll').dataset.label = ''; $('kAll').textContent = `🗑 ${RAID_NAME[rankKind] || ''} 기록 전체 삭제`; loadRank(); });
$('kList').addEventListener('click', async e => {
  const b = e.target.closest('button[data-del]'); if (!b) return;
  if (!confirmTwice(b, '정말?')) return;
  b.disabled = true; const r = rankKind === 'tseason' ? await deleteTsEntry(acc, Math.max(TS_FIRST, tsNo()), b.dataset.del) : await deleteRankEntry(acc, rankKind, b.dataset.del); if (r.account) keep(r.account);
  msg('kMsg', r.ok ? `${b.dataset.nick} 기록을 삭제했습니다.` : `삭제 실패: ${r.msg}`, r.ok); loadRank(true);
});
$('kAll').onclick = async () => {
  const b = $('kAll'); if (rankKind === 'tower' || rankKind === 'tseason' || !confirmTwice(b, `정말 ${RAID_NAME[rankKind]} 기록을 모두 삭제?`)) return;
  b.disabled = true; const r = await resetRaid(acc, rankKind); if (r.account) keep(r.account); restore(b);
  msg('kMsg', r.ok ? `${RAID_NAME[rankKind]} 기록을 모두 삭제했습니다.` : `삭제 실패: ${r.msg}`, r.ok); loadRank(true);
};
$('kReload').onclick = () => loadRank();

// v2.70.0 👑 랭킹 칭호 (플레이어 화면과 같은 방식: titles/{uid} → 기록에 저장된 칭호)
let TT = { byUid: {}, byNick: {} };
const ttlOf = v => { const t = parseTitleCode((v.uid && TT.byUid[v.uid]) || TT.byNick[v.nick] || v.ttl); return t ? ` <small class="ttlrk">${esc(titleName(t.id, t.lv))}</small>` : ''; };
// ---------- ⚔ 레이드 ----------
async function loadRaid() {
  msg('sMsg', '');
  const sid = seasonId(), open = raidOpen(), left = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 1440 ? `${Math.floor(m / 1440)}일 ${Math.floor((m % 1440) / 60)}시간` : `${Math.floor(m / 60)}시간 ${m % 60}분`; };
  $('sHead').innerHTML = open ? `🗓 <b>${seasonLabel(sid)}</b> 진행 중 · ${fmtTime(seasonStart(sid))} ~ ${fmtTime(seasonClose(sid))} · 마감까지 <b>${left(seasonClose(sid) - Date.now())}</b>`
    : `🌙 휴식 중 · ${seasonLabel(sid)} 마감됨 · 다음 시즌 ${fmtTime(nextOpen())} 시작 (${left(nextOpen() - Date.now())} 남음)`;
  $('sBoards').innerHTML = '<p class="empty">불러오는 중…</p>';
  const [rows, tt] = await Promise.all([Promise.all(RAID_BOSSES.map(async b => ({ b, r: await fetchSeason(sid, b, 200) }))), fetchTitles().catch(() => TT)]); TT = tt || TT;
  $('sBoards').innerHTML = rows.map(({ b, r }) => {
    const list = r.ok ? r.list : [];
    return `<h3 style="font-size:14px;margin:12px 0 4px">${RAID_NAME[b]} <small style="color:var(--sub);font-weight:400">${r.ok ? `${list.length}명 참여` : esc(r.msg)}</small></h3>
      ${list.length ? `<div class="scroll"><table><thead><tr><th>순위</th><th>닉네임</th><th class="num">점수</th><th class="num">판</th><th class="num">도전 일수</th><th></th></tr></thead><tbody>${list.slice(0, 10).map((v, i) => `<tr><td>${i + 1}${i < RANK_DIA.length ? ` 💎${RANK_DIA[i]}` : ''}</td><td>${esc(v.nick)}${ttlOf(v)}</td><td class="num">${v.score.toLocaleString()}</td><td class="num">${v.n}</td><td class="num">${[0, 1, 2, 3, 4, 5].filter(k => v.days & (1 << k)).length}</td><td><button class="sm warn" data-sdel="${esc(v.uid)}" data-boss="${b}" data-nick="${esc(v.nick)}" type="button">삭제</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">아직 기록이 없습니다.</p>'}`;
  }).join('');
  // 지난 정산
  const ls = settleTarget(), res = await fetchSeasonResult(ls), R = res.result;
  $('sLast').innerHTML = !res.ok ? `<p class="empty">불러오지 못했습니다. ${esc(res.msg)}</p>` : !R ? `<p class="hint">${seasonLabel(ls)} 정산 기록이 아직 없습니다.${raidOpen() ? '' : ' (토 17:00 이후 자동 실행 · 늦으면 GitHub에서 수동 실행)'}</p>`
    : `<p><b>${seasonLabel(ls)}</b> ${R.done ? '<span class="pill on">완료</span>' : '<span class="pill exp">진행 중 · 실패분 재실행 필요</span>'} · ${fmtTime(R.at)} · 참가상 ${R.participants || 0}명 · 지급 ${Object.values(R.grants || {}).filter(g => g.sent).length}/${Object.keys(R.grants || {}).length}명</p>
       <div class="scroll"><table><thead><tr><th>보스</th><th>1위</th><th>2위</th><th>3위</th></tr></thead><tbody>${RAID_BOSSES.map(b => `<tr><td>${RAID_NAME[b]}</td>${[0, 1, 2].map(i => { const w = R.winners?.[b]?.[i]; return `<td>${w ? `${esc(w.nick)} <small>${(+w.score).toLocaleString()}</small>` : '-'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
$('sBoards').addEventListener('click', async e => {
  const b = e.target.closest('button[data-sdel]'); if (!b) return;
  if (!confirmTwice(b, '정말?')) return;
  b.disabled = true; const r = await deleteSeasonEntry(acc, seasonId(), b.dataset.boss, b.dataset.sdel); if (r.account) keep(r.account);
  await loadRaid(); msg('sMsg', r.ok ? `${b.dataset.nick}의 이번 주 ${RAID_NAME[b.dataset.boss]} 기록을 삭제했습니다.` : `삭제 실패: ${r.msg}`, r.ok);
});
// 💰 골드 공식
function goldPreview() {
  const c = { unit: +$('gUnit').value, div: +$('gDiv').value, max: +$('gMax').value }, ok = validGoldCfg(c);
  $('gPrev').innerHTML = [1, 10, 30, 40, 60].map(d => { const b = goldBase(d, ok ? c : GOLD_DEFAULT); return `<tr><td>${d}일</td><td class="num">${b.toLocaleString()}</td><td class="num">${(b * 4).toLocaleString()} + 속도</td><td class="num">${(b * PART_MUL).toLocaleString()}</td></tr>`; }).join('');
  $('gSave').disabled = !ok;
}
async function loadGold() {
  const c = (await fetchConfig())?.raidGold, v = validGoldCfg(c) ? c : GOLD_DEFAULT;
  $('gUnit').value = v.unit; $('gDiv').value = v.div; $('gMax').value = v.max; goldPreview();
  $('gState').textContent = validGoldCfg(c) ? '서버 설정' : '기본값'; $('gState').className = `pill ${validGoldCfg(c) ? 'on' : 'adm'}`;
}
['gUnit', 'gDiv', 'gMax'].forEach(id => $(id).addEventListener('input', goldPreview));
$('gSave').onclick = async () => {
  const b = $('gSave'); if (!confirmTwice(b, '모든 플레이어에게 적용할까요?')) return;
  b.disabled = true; const r = await saveRaidGold(acc, { unit: $('gUnit').value, div: $('gDiv').value, max: $('gMax').value }); restore(b); if (r.account) keep(r.account);
  msg('gMsg', r.ok ? '저장했습니다. 플레이어가 레이드 화면을 열 때 적용됩니다.' : r.msg, r.ok); if (r.ok) loadGold();
};
$('gReset').onclick = async () => {
  const b = $('gReset'); if (!confirmTwice(b, '기본값으로 되돌릴까요?')) return;
  b.disabled = true; const r = await clearRaidGold(acc); restore(b); if (r.account) keep(r.account);
  msg('gMsg', r.ok ? '기본값(💰10,000 · ÷10일 · 최대 ×5)으로 되돌렸습니다.' : r.msg, r.ok); if (r.ok) loadGold();
};
// v2.61.0 📦 박스 💰 기본 (config/boxGold · 없으면 레이드 💰 기본과 같음)
const boxExp = BOX_TABLE.filter(r => r.kind === 'gold').reduce((a, r) => a + r.w / 100 * r.mul, 0);
let raidCfgNow = GOLD_DEFAULT;
function boxGoldPreview() {
  const c = { unit: +$('bUnit').value, div: +$('bDiv').value, max: +$('bMax').value }, ok = validGoldCfg(c), gold = BOX_TABLE.filter(r => r.kind === 'gold');
  $('bPrev').innerHTML = [0, 10, 20, 30, 40, 60].map(d => { const b = goldBase(d, ok ? c : raidCfgNow); return `<tr><td>${d}일</td><td class="num">${b.toLocaleString()}</td>${gold.map(r => `<td class="num">${(b * r.mul).toLocaleString()}</td>`).join('')}<td class="num">${Math.round(b * boxExp).toLocaleString()}</td></tr>`; }).join('');
  $('bHead').innerHTML = `<th>누적 접속</th><th class="num">기본 💰</th>${gold.map(r => `<th class="num">×${r.mul} (${r.w}%)</th>`).join('')}<th class="num">박스 1개 기대값</th>`;
  $('bSave').disabled = !ok;
}
async function loadBoxGold() {
  const conf = await fetchConfig(), c = conf?.boxGold;
  raidCfgNow = validGoldCfg(conf?.raidGold) ? conf.raidGold : GOLD_DEFAULT;
  const v = validGoldCfg(c) ? c : raidCfgNow;
  $('bUnit').value = v.unit; $('bDiv').value = v.div; $('bMax').value = v.max; boxGoldPreview();
  $('bState').textContent = validGoldCfg(c) ? '박스 전용 설정' : '레이드와 같음'; $('bState').className = `pill ${validGoldCfg(c) ? 'on' : 'adm'}`;
}
['bUnit', 'bDiv', 'bMax'].forEach(id => $(id).addEventListener('input', boxGoldPreview));
$('bSave').onclick = async () => {
  const b = $('bSave'); if (!confirmTwice(b, '모든 플레이어 박스에 적용할까요?')) return;
  b.disabled = true; const r = await saveBoxGold(acc, { unit: $('bUnit').value, div: $('bDiv').value, max: $('bMax').value }); restore(b); if (r.account) keep(r.account);
  msg('bMsg', r.ok ? '저장했습니다. 플레이어가 앱을 다시 열면 적용됩니다.' : r.msg, r.ok); if (r.ok) loadBoxGold();
};
$('bReset').onclick = async () => {
  const b = $('bReset'); if (!confirmTwice(b, '레이드 공식과 같게 되돌릴까요?')) return;
  b.disabled = true; const r = await clearBoxGold(acc); restore(b); if (r.account) keep(r.account);
  msg('bMsg', r.ok ? '박스 전용 설정을 지웠습니다 (레이드 💰 기본과 같음).' : r.msg, r.ok); if (r.ok) loadBoxGold();
};
// v2.61.0 💰 보상 조회: 챕터 · 무한의 탑(층별) · 보스 레이드
// ---------- 📚 도감 (v2.64.2) ----------
const CX_COLOR = { element: '#6fc3ff', compound: '#ffd34d', fusion: '#ff9de2', joke: '#9be36a' };
function loadCodex() {
  const rows = codexRows(), st = { on: new Set(CODEX_CATS.map(c => c[0])), lv: 0, q: '' };
  $('cxTot').textContent = `${rows.length}종`;
  $('cxCats').innerHTML = CODEX_CATS.map(([k, n]) => { const m = rows.filter(r => r.cat === k).length; return `<button data-k="${k}" style="flex:${m} 1 0;background:${CX_COLOR[k]}">${n}<small>${m}종</small></button>`; }).join('');
  const card = r => { const L = st.lv;
    return `<article class="cxc" style="--c:${CX_COLOR[r.cat]}"><img src="assets/slime_${esc(r.key)}.png" alt="" loading="lazy">
      <div class="t"><b>${esc(r.label)}</b><span>${esc(r.name)}</span></div><div class="a">${esc(r.attrs)}</div><div class="r">${esc(r.recipe)}</div>
      <div class="s"><div>❤ HP<b>${Math.round(r.hp[L])}</b></div><div>⚔ 공격<b>${r.atk[L]}</b></div><div>🛡 방어<b>${r.def[L]}</b></div></div>
      <div class="e">${esc(r.eff)}</div>${r.hint ? `<div class="h">힌트 · ${esc(r.hint)}</div>` : ''}</article>`; };
  const render = () => {
    for (const b of $('cxCats').children) b.classList.toggle('off', !st.on.has(b.dataset.k));
    const q = st.q.trim().toLowerCase();
    const list = rows.filter(r => st.on.has(r.cat) && (!q || [r.key, r.label, r.name, r.attrs, r.recipe, r.eff, r.hint].join(' ').toLowerCase().includes(q)));
    $('cxGrid').innerHTML = list.length ? list.map(card).join('') : '<div class="empty">조건에 맞는 슬라임이 없습니다.</div>';
    $('cxCnt').textContent = `${list.length}종 표시 중`;
  };
  // 분류 막대: 전체 상태에서 누르면 그 분류만 · 하나만 켜진 것을 다시 누르면 전체 · 그 외에는 켜고 끄기
  $('cxCats').onclick = e => { const b = e.target.closest('button[data-k]'); if (!b) return; const k = b.dataset.k, all = CODEX_CATS.length;
    if (st.on.size === all) st.on = new Set([k]); else if (st.on.has(k) && st.on.size === 1) st.on = new Set(CODEX_CATS.map(c => c[0])); else if (st.on.has(k)) st.on.delete(k); else st.on.add(k);
    render(); };
  $('cxQ').oninput = e => { st.q = e.target.value; render(); };
  const setLv = v => { st.lv = v; $('cxLv1').classList.toggle('on', v === 0); $('cxLv5').classList.toggle('on', v === 1); render(); };
  $('cxLv1').onclick = () => setLv(0); $('cxLv5').onclick = () => setLv(1);
  render();
}
function loadRewards() { $('rwKind').onchange = () => { const k = $('rwKind').value; $('rwNumL').firstChild.textContent = k === 'chap' ? '챕터 (1~10) ' : k === 'tower' ? '시작 층 (1~500) ' : '누적 접속일 '; $('rwNum').value = k === 'chap' ? 1 : k === 'tower' ? 1 : 10; showRewards(); }; $('rwNum').oninput = showRewards; $('rwKind').onchange(); }
async function showRewards() {
  const k = $('rwKind').value, n = Math.max(0, Math.floor(+$('rwNum').value || 0)), out = $('rwOut');
  if (k === 'chap') {
    const c = chapterRewards(Math.min(10, Math.max(1, n))); if (!c) return;
    out.innerHTML = `<p><b>챕터 ${c.id} · ${esc(c.name)}</b> <small>(골드 배율 ×${c.goldMul})</small></p>
      <table><thead><tr><th>항목</th><th class="num">보상</th></tr></thead><tbody>
      <tr><td>라운드 클리어 💰 합계 (1~10R)</td><td class="num">${c.total.toLocaleString()}</td></tr>
      <tr><td>…보스 라운드 직접 지휘 시</td><td class="num">${c.totalManual.toLocaleString()}</td></tr>
      <tr><td>클리어 💎</td><td class="num">${c.crystals} (직접 지휘 ${c.crystalsManual})</td></tr>
      <tr><td>오우거 · 폭식 처치</td><td class="num">💎1씩 + 처치 💰×20</td></tr>
      <tr><td>📜 레시피 조각 (승리 시)</td><td class="num">${c.recipePct}%</td></tr>
      ${c.emerald ? `<tr><td>👑 칭호 '챕터 10 정복자' (환생 주기당 첫 클리어)</td><td class="num">메가 +${c.emerald.step * 100}% (최대 ${c.emerald.max * 100}%)</td></tr>` : ''}
      </tbody></table>
      <div class="scroll" style="margin-top:8px"><table><thead><tr><th>라운드</th>${c.rounds.map(r => `<th class="num">${r.round}</th>`).join('')}</tr></thead><tbody><tr><td>클리어 💰</td>${c.rounds.map(r => `<td class="num">${r.gold.toLocaleString()}</td>`).join('')}</tr></tbody></table></div>`;
  } else if (k === 'tower') {
    const rows = towerRewards(Math.min(500, Math.max(1, n)), 20);
    out.innerHTML = `<div class="scroll"><table><thead><tr><th>층</th><th class="num">클리어 💰</th><th class="num">💎</th><th class="num">🧩 조각</th><th class="num">🔮 기록 (누적)</th><th>비고</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${r.floor}F</td><td class="num">${r.gold.toLocaleString()}</td><td class="num">${r.crystals || ''}</td><td class="num">${r.frag || ''}</td><td class="num">${r.stones || ''}</td><td>${r.rest ? '🏕 다음 층 쉼터' : ''}</td></tr>`).join('')}</tbody></table></div>`;
  } else {
    const conf = await fetchConfig(), cfg = validGoldCfg(conf?.raidGold) ? conf.raidGold : GOLD_DEFAULT, r = raidRewards(n, cfg);
    out.innerHTML = `<p>누적 접속 <b>${n}일</b> · 💰 기본 <b>${r.base.toLocaleString()}</b></p>
      <table><thead><tr><th>판 결과</th><th class="num">💰</th></tr></thead><tbody>${r.tiers.map(t => `<tr><td>${t.label}</td><td class="num">${t.gold.toLocaleString()}</td></tr>`).join('')}
      <tr><td>💎 (60% 하루 첫 달성 +1 · 90%/처치 판마다 +1)</td><td class="num">하루 최대 ${r.diaPerDay}</td></tr>
      <tr><td>주간 순위 (그 주 보스)</td><td class="num">💎${r.rankDia.join(' · ')}</td></tr>
      <tr><td>참가상 (${r.partDays}일 이상 도전)</td><td class="num">${r.part.toLocaleString()}</td></tr>
      ${r.season.map(s => `<tr><td>시즌 출석 ${s.days}/${s.of}일</td><td class="num">💰${s.gold.toLocaleString()}${s.dia ? ` · 💎${s.dia}` : ''}${s.boxes ? ` · 📦${s.boxes}` : ''}</td></tr>`).join('')}</tbody></table>`;
  }
}
async function loadRaidCount() { $('rCountAt').textContent = `마지막 초기화: ${fmtTime(await fetchRaidReset())}`; }
$('rCount').onclick = async () => {
  const b = $('rCount'); if (!confirmTwice(b, '정말 모든 플레이어 횟수를 초기화할까요?')) return;
  b.disabled = true; const r = await resetRaidCount(acc); if (r.account) keep(r.account); restore(b);
  msg('rMsg', r.ok ? '모든 플레이어의 오늘 레이드 도전 횟수를 초기화했습니다.' : `횟수 초기화 실패: ${r.msg}`, r.ok); loadRaidCount();
};
$('rReload').onclick = () => { loadRaid(); loadRaidCount(); };

// ---------- 🫧 겹치기 이용권 (v2.43.0) ----------
function mpPreview() {
  const c = { price: +$('mpPrice').value, minutes: +$('mpMin').value }, ok = validMergePass(c) && Number.isInteger(c.price) && Number.isInteger(c.minutes);
  $('mpPrev').textContent = ok ? `플레이어 화면: “겹치기 이용권 ${c.minutes % 60 === 0 ? `${c.minutes / 60}시간` : `${c.minutes}분`} · 💎${c.price.toLocaleString()}”` : '⚠ 가격 0~1,000,000 · 시간 1~10080분 정수로 입력하세요.';
  $('mpSave').disabled = !ok;
}
async function loadMergePass() {
  const c = (await fetchConfig())?.mergePass, v = validMergePass(c) ? c : MERGE_PASS_DEFAULT;
  $('mpPrice').value = v.price; $('mpMin').value = v.minutes; mpPreview();
  $('mpState').textContent = validMergePass(c) ? '서버 설정' : '기본값'; $('mpState').className = `pill ${validMergePass(c) ? 'on' : 'adm'}`;
}
['mpPrice', 'mpMin'].forEach(id => $(id).addEventListener('input', mpPreview));
$('mpSave').onclick = async () => {
  const b = $('mpSave'); if (!confirmTwice(b, '모든 플레이어에게 적용할까요?')) return;
  b.disabled = true; const r = await saveMergePass(acc, { price: $('mpPrice').value, minutes: $('mpMin').value }); restore(b); if (r.account) keep(r.account);
  msg('mpMsg', r.ok ? '저장했습니다. 플레이어가 앱을 새로 열거나 설정을 다시 받을 때 적용됩니다.' : r.msg, r.ok); if (r.ok) loadMergePass();
};
$('mpReset').onclick = async () => {
  const b = $('mpReset'); if (!confirmTwice(b, '기본값으로 되돌릴까요?')) return;
  b.disabled = true; const r = await clearMergePass(acc); restore(b); if (r.account) keep(r.account);
  msg('mpMsg', r.ok ? '기본값(💎9,000 · 60분)으로 되돌렸습니다.' : r.msg, r.ok); if (r.ok) loadMergePass();
};

// ---------- 🔮 현자의 돌 체력 보너스 (v2.67.0, config/stoneHp) ----------
function shPreview() {
  const pct = +$('shPct').value, v = pct / 100, ok = $('shPct').value !== '' && validStoneHp(v);
  $('shPrev').innerHTML = [0, 10, 20, 50, 100].map(n => `<tr><td>${n}개</td><td class="num">+${Math.round(STONE_ATK * 100 * n)}%</td><td class="num">${ok ? `+${Math.round(v * 100 * n)}% (×${(1 + v * n).toFixed(2)})` : '-'}</td></tr>`).join('');
  $('shSave').disabled = !ok;
}
async function loadStoneHp() {
  const c = (await fetchConfig())?.stoneHp, v = validStoneHp(c) ? c : STONE_HP_DEFAULT;
  $('shPct').value = +(v * 100).toFixed(2); shPreview();
  $('shState').textContent = validStoneHp(c) ? '서버 설정' : '기본값'; $('shState').className = `pill ${validStoneHp(c) ? 'on' : 'adm'}`;
}
$('shPct').addEventListener('input', shPreview);
$('shSave').onclick = async () => {
  const b = $('shSave'); if (!confirmTwice(b, '모든 플레이어에게 적용할까요?')) return;
  b.disabled = true; const r = await saveStoneHp(acc, +$('shPct').value / 100); restore(b); if (r.account) keep(r.account);
  msg('shMsg', r.ok ? '저장했습니다. 플레이어가 앱을 새로 열거나 설정을 다시 받은 뒤 시작하는 판부터 적용됩니다.' : r.msg, r.ok); if (r.ok) loadStoneHp();
};
$('shReset').onclick = async () => {
  const b = $('shReset'); if (!confirmTwice(b, '기본값으로 되돌릴까요?')) return;
  b.disabled = true; const r = await clearStoneHp(acc); restore(b); if (r.account) keep(r.account);
  msg('shMsg', r.ok ? `기본값(1개당 ${STONE_HP_DEFAULT * 100}%)으로 되돌렸습니다.` : r.msg, r.ok); if (r.ok) loadStoneHp();
};

// ---------- 🫧 각성 켜기/끄기 (v2.170.0, config/awaken) ----------
let awOn = false;
async function loadAwaken() {
  $('awRows').innerHTML = Object.entries(GEN_MISSION).map(([lv, m]) => `<tr><td><b>Lv${lv}</b></td><td class="num">${m.tower}층</td><td class="num">Lv${m.mega}</td><td class="num">${m.rcp}종</td><td>${genSlots(+lv) ? `${genSlots(+lv)}개` : '-'}</td></tr>`).join('');
  const b = $('awToggle'), c = await fetchConfig();
  if (!c) { b.disabled = true; b.textContent = '상태를 불러오지 못함'; $('awState').textContent = '확인 실패'; $('awState').className = 'pill exp'; msg('awMsg', '설정을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.', false); return; }
  awOn = validAwaken(c.awaken) && c.awaken.on;
  $('awState').textContent = awOn ? '켜짐' : '꺼짐'; $('awState').className = `pill ${awOn ? 'on' : 'off'}`;
  b.dataset.label = ''; b.dataset.confirm = ''; b.disabled = false; b.textContent = awOn ? '각성 끄기' : '각성 켜기';
}
$('awToggle').onclick = async () => {
  const b = $('awToggle'), next = !awOn; if (!confirmTwice(b, next ? '모든 플레이어에게 켤까요?' : '모든 플레이어에게 끌까요?')) return;
  b.disabled = true; const r = await saveAwaken(acc, next); restore(b); if (r.account) keep(r.account);
  if (r.ok) { msg('awMsg', `각성을 ${next ? '켰습니다' : '껐습니다'}. 플레이어가 앱을 새로 열면 적용됩니다.`, true); await loadAwaken(); }
  else msg('awMsg', `저장하지 못했습니다: ${r.msg} · 처음 사용할 때는 Firebase 콘솔에 최신 보안 규칙(config/awaken)을 게시해야 합니다.`, false);
};

// ---------- 🤖 풀오토 공개 범위 (v2.191.0, config/fullauto · 값이 없으면 관리자만) ----------
const FA_TXT = { off: '꺼짐', admin: '관리자만', all: '모두에게 공개' };
async function loadFullauto() {
  const bs = [...document.querySelectorAll('[data-fam]')], c = await fetchConfig();
  if (!c) { bs.forEach(b => { b.disabled = true; }); $('faState').textContent = '확인 실패'; $('faState').className = 'pill exp'; msg('faMsg', '설정을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.', false); return; }
  const m = faMode(c.fullauto); $('faState').textContent = FA_TXT[m]; $('faState').className = `pill ${m === 'all' ? 'on' : m === 'admin' ? 'adm' : 'off'}`;
  bs.forEach(b => { restore(b); b.disabled = b.dataset.fam === m; b.classList.toggle('go', b.dataset.fam === m); });
}
for (const b of document.querySelectorAll('[data-fam]')) b.onclick = async () => {
  const m = b.dataset.fam; if (!confirmTwice(b, m === 'all' ? '모든 플레이어에게 공개할까요?' : m === 'off' ? '아무도 못 쓰게 끌까요?' : '관리자만 쓰게 할까요?')) return;
  b.disabled = true; const r = await saveFullauto(acc, m); restore(b); if (r.account) keep(r.account);
  if (r.ok) { msg('faMsg', `풀오토를 '${FA_TXT[m]}'(으)로 바꿨습니다. 앱을 새로 열면 적용됩니다.`, true); await loadFullauto(); }
  else msg('faMsg', `저장하지 못했습니다: ${r.msg} · 처음 사용할 때는 Firebase 콘솔에 최신 보안 규칙(config/fullauto)을 게시해야 합니다.`, false);
};

// ---------- 🌀 탑 시즌 켜기/끄기 (v2.173.0, config/tseason · 값이 없으면 시즌 3부터 자동) ----------
let tsOn = true, tsEv = true;   // tsEv: 이변 카드만 켜기/끄기 (v2.188.0)
const tsDay = ms => { const d = new Date(ms + 9 * 3600000); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`; };
async function loadTseason() {
  const cur = tsNo(), from = Math.max(TS_FIRST, cur), nm = k => ELEMENTS.find(e => e.sym === k)?.name || k;
  $('tsRows').innerHTML = [0, 1, 2].map(i => from + i).map(n => `<tr><td><b>시즌 ${n}</b>${n === cur ? ' <small>진행 중</small>' : ''}</td><td>${tsDay(tsStart(n))}</td><td>${tsFive(n).map(nm).join(' · ')}</td><td>${tsDeck(n).slice(5).map(nm).join(' · ')}</td><td>${tsStars(n).map(k => esc(RECIPES.find(r => r.key === k)?.label || k)).join(' · ')}</td></tr>`).join('');
  $('tsInfo').textContent = `메가 공격 · 체력: 시즌 5종 +${Math.round((TS_ON_MEGA - 1) * 100)}%, 다른 원소 −${Math.round((1 - TS_OFF_MEGA) * 100)}%, 추천 조합 4종은 공격 · 체력 ${TS_STAR_BUFF}배 (다른 화학 · 속성 조합은 어디서나 ${CFG.COMBO_BUFF}배). 시즌 ${from}: ${tsDay(tsStart(from))} 05:00 ~ ${tsDay(tsEnd(from))} 05:00`;
  const b = $('tsToggle'), e = $('tsEvToggle'), c = await fetchConfig();
  if (!c) { b.disabled = e.disabled = true; e.textContent = '이변 카드'; b.textContent = '상태를 불러오지 못함'; $('tsState').textContent = '확인 실패'; $('tsState').className = 'pill exp'; msg('tsMsg', '설정을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.', false); return; }
  tsOn = !(validTsConf(c.tseason) && !c.tseason.on); tsEv = !(validTsConf(c.tseason) && c.tseason.ev === false);
  $('tsState').textContent = !tsOn ? '꺼짐' : cur >= TS_FIRST ? '진행 중' : '시작 예약됨'; $('tsState').className = `pill ${tsOn ? 'on' : 'off'}`;
  b.dataset.label = ''; b.dataset.confirm = ''; b.disabled = false; b.textContent = tsOn ? '탑 시즌 끄기' : '탑 시즌 켜기';
  e.dataset.label = ''; e.dataset.confirm = ''; e.disabled = false; e.textContent = tsEv ? '🃏 이변 카드만 끄기 (지금 켜짐)' : '🃏 이변 카드 켜기 (지금 꺼짐)';
}
$('tsToggle').onclick = async () => {
  const b = $('tsToggle'), next = !tsOn; if (!confirmTwice(b, next ? '모든 플레이어에게 켤까요?' : '모든 플레이어에게 끌까요?')) return;
  b.disabled = true; const r = await saveTseason(acc, next, tsEv); restore(b); if (r.account) keep(r.account);
  if (r.ok) { msg('tsMsg', next ? '탑 시즌을 켰습니다. 시작일이 지났으면 앱을 새로 열 때 적용됩니다.' : '탑 시즌을 껐습니다. 앱을 새로 열면 예전 탑으로 돌아가고, 시즌 기록은 지워지지 않습니다.', true); await loadTseason(); }
  else msg('tsMsg', `저장하지 못했습니다: ${r.msg} · 처음 사용할 때는 Firebase 콘솔에 최신 보안 규칙(config/tseason)을 게시해야 합니다.`, false);
};

$('tsEvToggle').onclick = async () => {
  const b = $('tsEvToggle'), next = !tsEv; if (!confirmTwice(b, next ? '이변 카드를 켤까요?' : '이변 카드만 끌까요?')) return;
  b.disabled = true; const r = await saveTseason(acc, tsOn, next); restore(b); if (r.account) keep(r.account);
  if (r.ok) { msg('tsMsg', `이변 카드를 ${next ? '켰습니다' : '껐습니다'}. 앱을 새로 연 뒤 시작하는 판부터 적용되고, 진행 중인 판은 그대로입니다.`, true); await loadTseason(); }
  else msg('tsMsg', `저장하지 못했습니다: ${r.msg}`, false);
};

// ---------- 📢 운영 (공지 · 버닝) ----------
function previewNotice() {
  const t = $('nText').value.trim();
  $('nPrev').textContent = `📢 ${t || '(내용 없음)'}`;
}
function burnText(c) {
  const now = Date.now(), on = now < c.end && c.event !== c.normal;
  return on ? `지금 <b>${+(c.event / BURN_UNIT).toFixed(1)}배 이벤트</b> · 층당 💰${c.event.toLocaleString()} · ${fmtTime(c.end)}에 종료 → 이후 층당 💰${c.normal.toLocaleString()} (${+(c.normal / BURN_UNIT).toFixed(1)}배)`
    : `이벤트 없음 · 평상시 층당 💰${c.normal.toLocaleString()} (${+(c.normal / BURN_UNIT).toFixed(1)}배)`;
}
async function loadOps() {
  const c = await fetchConfig() || {};
  const n = c.notice || {};
  $('nText').value = n.text || ''; $('nOn').checked = !!n.on; $('nUntil').value = toLocalInput(n.until || 0); previewNotice();
  const live = n.on && n.text && (!n.until || Date.now() < n.until);
  $('nState').textContent = live ? '표시 중' : n.on ? '기간 종료' : '꺼짐'; $('nState').className = `pill ${live ? 'on' : 'off'}`;
  const def = { event: BURN_BONUS_EVENT, normal: BURN_BONUS_NORMAL, end: BURN_EVENT_END }, b = c.burn ? { ...def, ...c.burn } : def;
  $('bEvent').value = b.event; $('bNormal').value = b.normal; $('bEnd').value = toLocalInput(b.end);
  $('bNow').innerHTML = burnText(b); $('bState').textContent = c.burn ? '서버 설정' : '기본값'; $('bState').className = `pill ${c.burn ? 'on' : 'adm'}`;
}
$('nText').addEventListener('input', previewNotice);
$('nSave').onclick = async () => {
  const b = $('nSave'); b.disabled = true; msg('nMsg', '저장 중…', true);
  const r = await saveNotice(acc, { text: $('nText').value, on: $('nOn').checked, until: fromLocalInput($('nUntil').value) });
  b.disabled = false; if (r.account) keep(r.account);
  msg('nMsg', r.ok ? (($('nOn').checked) ? '공지를 저장했습니다. 플레이어가 앱을 열 때 표시됩니다.' : '공지를 껐습니다.') : r.msg, r.ok); if (r.ok) loadOps();
};
$('bSave').onclick = async () => {
  const b = $('bSave'); if (!confirmTwice(b, '모든 플레이어에게 적용할까요?')) return;
  b.disabled = true; msg('bMsg', '저장 중…', true);
  const r = await saveBurn(acc, { event: $('bEvent').value, normal: $('bNormal').value, end: fromLocalInput($('bEnd').value) });
  restore(b); if (r.account) keep(r.account);
  msg('bMsg', r.ok ? '버닝 설정을 저장했습니다. 플레이어가 앱을 열 때 적용됩니다.' : r.msg, r.ok); if (r.ok) loadOps();
};
$('bReset').onclick = async () => {
  const b = $('bReset'); if (!confirmTwice(b, '코드 기본값으로 되돌릴까요?')) return;
  b.disabled = true; const r = await clearBurn(acc); restore(b); if (r.account) keep(r.account);
  msg('bMsg', r.ok ? '서버 설정을 지웠습니다. 코드 기본값이 적용됩니다.' : r.msg, r.ok); if (r.ok) loadOps();
};

// ---------- 🎁 쿠폰 ----------
async function refresh() {
  msg('listMsg', '');
  const r = await listCodes(acc); if (r.account) keep(r.account);
  if (!r.ok) { $('list').innerHTML = `<tr><td colspan="6" class="empty">불러오지 못했습니다. ${esc(r.msg)}</td></tr>`; return; }
  if (!r.list.length) { $('list').innerHTML = '<tr><td colspan="6" class="empty">아직 만든 쿠폰이 없습니다.</td></tr>'; return; }
  const now = Date.now();
  $('list').innerHTML = r.list.map(c => {
    const expired = c.expires && c.expires <= now, soldOut = c.maxUses && c.used >= c.maxUses;
    const state = !c.active ? '<span class="pill off">중지</span>' : expired ? '<span class="pill exp">만료</span>' : soldOut ? '<span class="pill exp">소진</span>' : '<span class="pill on">사용 가능</span>';
    return `<tr><td class="c">${esc(c.code)}</td><td>${esc(rewardText(rewardOf(c)))}</td><td>${c.used || 0} / ${c.maxUses ? c.maxUses : '∞'}</td>
      <td>${state}<br><small style="color:var(--sub)">${esc(fmtDate(c.expires))}</small></td><td><small>${esc(c.memo || '')}</small></td>
      <td><div class="row" style="flex-wrap:nowrap"><button class="sm" data-act="toggle" data-code="${esc(c.code)}" data-on="${c.active ? 1 : 0}" type="button">${c.active ? '중지' : '재개'}</button><button class="sm warn" data-act="del" data-code="${esc(c.code)}" type="button">삭제</button></div></td></tr>`;
  }).join('');
  window.__codes = Object.fromEntries(r.list.map(c => [c.code, c]));
}
$('genBtn').onclick = () => { $('fCode').value = randomCode(); };
$('reload').onclick = refresh;
$('codeForm').addEventListener('submit', async e => {
  e.preventDefault();
  const v = validCode($('fCode').value); if (!v.ok) return msg('fMsg', v.msg);
  const gold = +$('fGold').value || 0, crystals = +$('fCrys').value || 0, stones = +$('fStone').value || 0, boxes = +$('fBox').value || 0;
  if (gold < 0 || crystals < 0 || stones < 0 || boxes < 0) return msg('fMsg', '보상은 0 이상이어야 합니다.');
  if (!Number.isInteger(boxes) || boxes > COUPON_BOX_MAX) return msg('fMsg', `📦 박스는 0~${COUPON_BOX_MAX}개 정수로 입력하세요.`);
  if (!gold && !crystals && !stones && !boxes) return msg('fMsg', '보상을 하나 이상 입력하세요.');
  let expires = 0;
  if ($('fExp').value) { const [y, m, d] = $('fExp').value.split('-').map(Number); expires = new Date(y, m - 1, d, 23, 59, 59).getTime(); if (expires <= Date.now()) return msg('fMsg', '만료일이 이미 지났습니다.'); }
  $('fBtn').disabled = true; msg('fMsg', '만드는 중…', true);
  const r = await saveCode(acc, v.code, { gold, crystals, stones, boxes, maxUses: +$('fMax').value || 0, expires, active: $('fActive').value === '1', memo: $('fMemo').value }, true);
  $('fBtn').disabled = false; if (r.account) keep(r.account);
  if (!r.ok) return msg('fMsg', r.msg);
  msg('fMsg', `${r.msg} · 플레이어는 홈 > 🎁 쿠폰에서 ${r.code} 입력`, true);
  $('fCode').value = randomCode(); $('fMemo').value = ''; refresh();
});
$('list').addEventListener('click', async e => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const code = b.dataset.code, c = (window.__codes || {})[code]; if (!c) return;
  if (b.dataset.act === 'del') {
    if (!confirmTwice(b, '정말 삭제?')) return;
    b.disabled = true; const r = await deleteCode(acc, code); if (r.account) keep(r.account); msg('listMsg', r.msg, r.ok); refresh(); return;
  }
  b.disabled = true;
  const r = await saveCode(acc, code, { ...rewardOf(c), maxUses: c.maxUses, expires: c.expires, memo: c.memo, active: b.dataset.on !== '1' }, false);
  if (r.account) keep(r.account); msg('listMsg', r.ok ? `${code} ${b.dataset.on === '1' ? '중지' : '재개'}` : r.msg, r.ok); refresh();
});

if (acc && acc.uid && acc.refreshToken) enter(); else show('loginCard', true);
