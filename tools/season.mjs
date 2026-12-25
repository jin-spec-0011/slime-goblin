// v2.35.0 보스 레이드 주간 정산 (GitHub Actions: 매주 토요일 17:00 KST 자동 · 수동 실행 가능)
//   node tools/season.mjs [--sid N] [--dry]   (N = 화면의 시즌 번호. 첫 시즌 = 1)
//   환경 변수: ADMIN_NICK, ADMIN_PW (GitHub 저장소 Secrets) — 운영자 계정으로 로그인해 🎁 개별 지급을 보낸다
//              FB_SERVER_KEY (Secrets) — 정산 전용 Firebase API 키. 게임의 웹 키는 사이트에서만 쓰도록 제한될 수 있어 따로 둔다
// 순서: 시즌 기록 읽기 → 보스별 1·2·3위 💎3·2·1 + 3일 이상 참가상 💰 계산 → seasonResult/{sid} 에 먼저 기록(중복 지급 방지)
//       → 플레이어마다 users/{uid}/grant 지급 → 보낸 사람 표시 → 완료 표시
// 같은 시즌을 다시 실행하면: 완료면 건너뛰고, 중간에 실패했으면 못 보낸 사람에게만 다시 보낸다
import { FB, signIn, isAdmin, fetchConfig, sendGrant, fetchSeasonAll, fetchActivity, fetchSeasonResult, saveSeasonResult } from '../src/online.js';
import { settle, settleTarget, raidOpen, seasonId, seasonStart, seasonClose, seasonLabel, sidOfNo, raidBossOfSeason, isSeasonLastWeek, seasonAttDays, seasonAttReward, seasonAttCount, GOLD_DEFAULT, validGoldCfg } from '../src/season.js';

// 로그인 거부 원문 보존: src/online.js 는 오류 문구의 첫 단어만 남기므로, 실패한 인증 응답을 여기서 따로 기록한다
let authDetail = '';
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  const res = await realFetch(url, opts);
  if (!res.ok && String(url).startsWith('https://identitytoolkit.googleapis.com/')) {
    const body = await res.clone().json().catch(() => null);
    authDetail = `HTTP ${res.status} ${body?.error?.status || ''} ${body?.error?.message || '(본문 없음)'}`
      .replace(/AIza[0-9A-Za-z_-]+/g, '<api-key>').replace(/\s+/g, ' ').trim();
  }
  return res;
};

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const DRY = args.includes('--dry');
const kst = ms => new Date(ms + 9 * 3600e3).toISOString().replace('T', ' ').slice(0, 16) + ' KST';
const summary = [];
const log = (...a) => { const s = a.join(' '); console.log(s); summary.push(s); };
async function writeSummary() {
  if (!process.env.GITHUB_STEP_SUMMARY) return;
  const { appendFileSync } = await import('node:fs');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ⚔ 레이드 주간 정산\n\n\`\`\`\n${summary.join('\n')}\n\`\`\`\n`);
}
async function main() {
  const now = Date.now();
  // --sid 는 주차 번호(1, 2, 3… · 3주 = 1시즌)로 넣는다. 1000 이상이면 내부 번호로 본다 (호환)
  const sidArg = opt('--sid') !== undefined ? Math.floor(+opt('--sid')) : null;
  const sid = sidArg !== null ? (sidArg >= 1000 ? sidArg : sidOfNo(sidArg)) : settleTarget(now);
  if (!(sid > 0)) throw new Error('시즌 번호가 올바르지 않습니다.');
  if (sid === seasonId(now) && raidOpen(now)) throw new Error(`${seasonLabel(sid)}은(는) 아직 진행 중입니다 (마감 ${kst(seasonClose(sid))}).`);
  log(`${seasonLabel(sid)} (내부 번호 ${sid}) · 주간 보스 ${raidBossOfSeason(sid)}: ${kst(seasonStart(sid))} ~ ${kst(seasonClose(sid))}${DRY ? ' (시험 실행: 지급 안 함)' : ''}`);

  const nick = process.env.ADMIN_NICK, pw = process.env.ADMIN_PW;
  if (!nick || !pw) throw new Error('ADMIN_NICK / ADMIN_PW 가 없습니다. GitHub 저장소 Settings → Secrets and variables → Actions 에 등록하세요.');
  const key = String(process.env.FB_SERVER_KEY || '').trim();
  if (key) FB.apiKey = key;   // 이 프로세스에서만 바뀜 (게임이 쓰는 웹 키는 그대로)
  log(`로그인 키: ${key ? '정산 전용 키 (FB_SERVER_KEY)' : '게임 웹 키 (FB_SERVER_KEY 없음)'}`);
  const li = await signIn(nick, pw);
  if (!li.ok) throw new Error(`운영자 로그인 실패: ${li.msg}${authDetail ? ` | 원문: ${authDetail}` : ''}${/서버 오류 \((Permission|Requests|API|403)/.test(li.msg) ? (key
    ? '\n   → FB_SERVER_KEY 를 확인하세요: 값이 맞는지, 애플리케이션 제한이 "없음"인지, API 제한에 Identity Toolkit API · Token Service API 가 있는지'
    : '\n   → 웹 키가 막혔습니다. 정산 전용 키를 만들어 GitHub Secrets 에 FB_SERVER_KEY 로 등록하세요.') : ''}`);
  let acc = li.account;
  const ad = await isAdmin(acc); if (ad.account) acc = ad.account;
  if (!ad.ok || !ad.admin) throw new Error('이 계정은 운영자(admins)가 아닙니다.');

  const prev = await fetchSeasonResult(sid);
  if (!prev.ok) throw new Error(`정산 기록 조회 실패: ${prev.msg}`);
  let result = prev.result;
  if (result?.done) { log(`이미 정산 완료 (${kst(result.doneAt || 0)}). 건너뜁니다.`); return; }

  if (!result) {
    const [all, conf] = await Promise.all([fetchSeasonAll(sid), fetchConfig()]);
    if (!all.ok) throw new Error(`시즌 기록 조회 실패: ${all.msg}`);
    const cfg = validGoldCfg(conf?.raidGold) ? conf.raidGold : GOLD_DEFAULT;
    const s = settle(all.entries, cfg, new Set([acc.uid]), raidBossOfSeason(sid));   // 주간 보스 순위에만 💎 순위 보상
    const grants = Object.fromEntries(Object.entries(s.grants).map(([uid, g]) => [uid, { nick: g.nick, gold: g.gold, crystals: g.crystals, boxes: g.boxes || 0, why: g.why.join(' · ').slice(0, 200), sent: false }]));
    if (isSeasonLastWeek(sid)) {   // v2.58.0 시즌 마지막 주: 3주 출석 보상 (레이드와 무관)
      const keys = seasonAttDays(sid), act = await fetchActivity(acc, keys[0]);
      if (!act.ok) throw new Error(`출석 기록 조회 실패: ${act.msg}`); if (act.account) acc = act.account;
      const cnt = {};
      for (const k of keys) for (const [uid, v] of Object.entries(act.days[k] || {})) if (v && uid !== acc.uid) cnt[uid] = (cnt[uid] || 0) + 1;
      let n = 0;
      for (const [uid, c] of Object.entries(cnt)) {
        const att = Math.max(c, ...Object.values(all.entries).map(l => +l?.[uid]?.att || 0));
        const r = seasonAttReward(c, att, cfg, sid); if (!r) continue;
        n++; const g = s.grants[uid] ||= { nick: Object.values(all.entries).map(l => l?.[uid]?.nick).find(Boolean) || '플레이어', gold: 0, crystals: 0, why: [] };
        g.gold += r.gold; g.crystals += r.crystals; g.boxes = (g.boxes || 0) + r.boxes; g.why.push(`출석 ${c}/${seasonAttCount(sid)}일 (${r.tier}일 단계) 💰${r.gold.toLocaleString()}${r.crystals ? ` 💎${r.crystals}` : ''}${r.boxes ? ` 📦${r.boxes}` : ''}`);
      }
      log(`시즌 출석 보상 ${n}명 (출석 기록 ${Object.keys(cnt).length}명)`);
    }
    result = { sid, at: Date.now(), winners: s.winners, participants: s.participants, grants, done: false };
    for (const [boss, w] of Object.entries(s.winners)) log(`${boss}: ${w.map(v => `${v.rank}위 ${v.nick} ${v.score}점 💎${v.dia}`).join(' / ') || '기록 없음'}`);
    log(`참가상 ${s.participants}명 · 지급 대상 ${Object.keys(grants).length}명`);
    if (DRY) { log('시험 실행이라 기록 · 지급하지 않았습니다.'); return; }
    const w = await saveSeasonResult(acc, sid, { ...result, at: { '.sv': 'timestamp' } }); if (w.account) acc = w.account;
    if (!w.ok) throw new Error(`정산 결과 저장 실패: ${w.msg}`);
  } else log('지난 실행이 중간에 멈췄습니다. 못 보낸 사람에게만 다시 보냅니다.');
  if (DRY) return;

  let sent = 0, fail = 0;
  for (const [uid, g] of Object.entries(result.grants || {})) {
    if (g.sent) continue;
    const r = await sendGrant(acc, uid, { gold: g.gold, crystals: g.crystals, boxes: g.boxes || 0, stones: 0, raid: false, memo: `⚔ ${seasonLabel(sid)} ${isSeasonLastWeek(sid) ? '레이드 · 출석 보상' : '레이드 보상'}` });
    if (r.account) acc = r.account;
    if (r.ok) { sent++; await saveSeasonResult(acc, `${sid}/grants/${uid}/sent`, true); }
    else { fail++; log(`지급 실패: ${g.nick} (${r.msg})`); }
  }
  log(`지급 ${sent}명${fail ? ` · 실패 ${fail}명 (다시 실행하면 실패한 사람만 재지급)` : ''}`);
  if (!fail) { await saveSeasonResult(acc, `${sid}/done`, true); await saveSeasonResult(acc, `${sid}/doneAt`, { '.sv': 'timestamp' }); log('정산 완료'); }
  else process.exitCode = 1;
}
main().catch(e => { log(`❌ ${e.message}`); process.exitCode = 1; }).finally(writeSummary);
