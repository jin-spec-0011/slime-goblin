// v2.35.0 보스 레이드 주간 정산 (GitHub Actions: 매주 토요일 17:00 KST 자동 · 수동 실행 가능)
//   node tools/season.mjs [--sid N] [--dry]   (N = 화면의 시즌 번호. 첫 시즌 = 1)
//   환경 변수: ADMIN_NICK, ADMIN_PW (GitHub 저장소 Secrets) — 운영자 계정으로 로그인해 🎁 개별 지급을 보낸다
// 순서: 시즌 기록 읽기 → 보스별 1·2·3위 💎3·2·1 + 3일 이상 참가상 💰 계산 → seasonResult/{sid} 에 먼저 기록(중복 지급 방지)
//       → 플레이어마다 users/{uid}/grant 지급 → 보낸 사람 표시 → 완료 표시
// 같은 시즌을 다시 실행하면: 완료면 건너뛰고, 중간에 실패했으면 못 보낸 사람에게만 다시 보낸다
import { signIn, isAdmin, fetchConfig, sendGrant, fetchSeasonAll, fetchSeasonResult, saveSeasonResult } from '../src/online.js';
import { randomBytes } from 'node:crypto';
import { settle, settleTarget, raidOpen, seasonId, seasonStart, seasonClose, seasonNo, sidOfNo, raidBossOfSeason, GOLD_DEFAULT, validGoldCfg } from '../src/season.js';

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
  // --sid 는 화면의 시즌 번호(1, 2, 3…)로 넣는다. 1000 이상이면 내부 번호로 본다 (호환)
  const sidArg = opt('--sid') !== undefined ? Math.floor(+opt('--sid')) : null;
  const sid = sidArg !== null ? (sidArg >= 1000 ? sidArg : sidOfNo(sidArg)) : settleTarget(now);
  if (!(sid > 0)) throw new Error('시즌 번호가 올바르지 않습니다.');
  if (sid === seasonId(now) && raidOpen(now)) throw new Error(`시즌 ${seasonNo(sid)}은(는) 아직 진행 중입니다 (마감 ${kst(seasonClose(sid))}).`);
  log(`시즌 ${seasonNo(sid)} (내부 번호 ${sid}) · 주간 보스 ${raidBossOfSeason(sid)}: ${kst(seasonStart(sid))} ~ ${kst(seasonClose(sid))}${DRY ? ' (시험 실행: 지급 안 함)' : ''}`);

  const nick = process.env.ADMIN_NICK, pw = process.env.ADMIN_PW;
  if (!nick || !pw) throw new Error('ADMIN_NICK / ADMIN_PW 가 없습니다. GitHub 저장소 Settings → Secrets and variables → Actions 에 등록하세요.');
  const li = await signIn(nick, pw); if (!li.ok) throw new Error(`운영자 로그인 실패: ${li.msg}`);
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
    const rng = () => randomBytes(4).readUInt32LE() / 2 ** 32;   // 📦 출석 박스는 서버(정산)에서 암호학적 난수로 한 번만 뽑아 기록 → 재실행해도 그대로
    const s = settle(all.entries, cfg, new Set([acc.uid]), raidBossOfSeason(sid), rng);   // 주간 보스 순위에만 💎 순위 보상
    const grants = Object.fromEntries(Object.entries(s.grants).map(([uid, g]) => [uid, { nick: g.nick, gold: g.gold, crystals: g.crystals, rpiece: g.rpiece || 0, frag: g.frag || 0, why: g.why.join(' · ').slice(0, 200), sent: false }]));
    result = { sid, at: Date.now(), winners: s.winners, participants: s.participants, grants, done: false };
    for (const [boss, w] of Object.entries(s.winners)) log(`${boss}: ${w.map(v => `${v.rank}위 ${v.nick} ${v.score}점 💎${v.dia}`).join(' / ') || '기록 없음'}`);
    log(`참가상 ${s.participants}명 · 📦 출석 박스 ${s.boxes}명 · 지급 대상 ${Object.keys(grants).length}명`);
    if (DRY) { log('시험 실행이라 기록 · 지급하지 않았습니다.'); return; }
    const w = await saveSeasonResult(acc, sid, { ...result, at: { '.sv': 'timestamp' } }); if (w.account) acc = w.account;
    if (!w.ok) throw new Error(`정산 결과 저장 실패: ${w.msg}`);
  } else log('지난 실행이 중간에 멈췄습니다. 못 보낸 사람에게만 다시 보냅니다.');
  if (DRY) return;

  let sent = 0, fail = 0;
  for (const [uid, g] of Object.entries(result.grants || {})) {
    if (g.sent) continue;
    const r = await sendGrant(acc, uid, { gold: g.gold, crystals: g.crystals, stones: 0, rpiece: g.rpiece || 0, frag: g.frag || 0, raid: false, memo: `⚔ 시즌 ${seasonNo(sid)} 레이드 보상${/📦/.test(g.why || '') ? ' · 📦 출석 박스 포함' : ''}` });
    if (r.account) acc = r.account;
    if (r.ok) { sent++; await saveSeasonResult(acc, `${sid}/grants/${uid}/sent`, true); }
    else { fail++; log(`지급 실패: ${g.nick} (${r.msg})`); }
  }
  log(`지급 ${sent}명${fail ? ` · 실패 ${fail}명 (다시 실행하면 실패한 사람만 재지급)` : ''}`);
  if (!fail) { await saveSeasonResult(acc, `${sid}/done`, true); await saveSeasonResult(acc, `${sid}/doneAt`, { '.sv': 'timestamp' }); log('정산 완료'); }
  else process.exitCode = 1;
}
main().catch(e => { log(`❌ ${e.message}`); process.exitCode = 1; }).finally(writeSummary);
