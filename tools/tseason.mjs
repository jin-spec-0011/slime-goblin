// v2.174.0 무한의 탑 시즌 순위 보상 정산 (GitHub Actions: 매주 월요일 05:30 KST 자동 확인 · 수동 실행 가능)
//   node tools/tseason.mjs [--season N] [--dry]   (N = 끝난 시즌 번호, 비우면 직전 시즌)
//   환경 변수는 레이드 정산(tools/season.mjs)과 같음: ADMIN_NICK, ADMIN_PW, FB_SERVER_KEY
// 순서: tseason/{시즌} 읽기 → 1~10위 계산 → seasonResult/t{시즌} 에 먼저 기록(중복 지급 방지) → 우편 지급 → 보낸 사람 표시 → 완료 표시
// 다시 실행하면: 완료면 건너뛰고, 중간에 실패했으면 못 보낸 사람에게만 다시 보낸다
import { FB, signIn, isAdmin, sendGrant, fetchTsAll, fetchSeasonResult, saveSeasonResult } from '../src/online.js';
import { TS_FIRST, tsNo, tsStart, tsEnd, tsSettle } from '../src/tseason.js';

const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const DRY = args.includes('--dry'), kst = ms => new Date(ms + 9 * 3600e3).toISOString().replace('T', ' ').slice(0, 16) + ' KST';
const summary = [], log = s => { console.log(s); summary.push(s); };
async function writeSummary() {
  if (!process.env.GITHUB_STEP_SUMMARY) return;
  const { appendFileSync } = await import('node:fs');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## 🌀 탑 시즌 순위 보상\n\n\`\`\`\n${summary.join('\n')}\n\`\`\`\n`);
}
const must = (r, what) => { if (!r.ok) throw new Error(`${what} 실패: ${r.msg}`); return r; };
async function main() {
  const now = Date.now(), arg = opt('--season'), no = arg !== undefined ? Math.floor(+arg) : tsNo(now) - 1;
  if (arg === undefined && no < TS_FIRST) { log(`아직 끝난 탑 시즌이 없습니다. 첫 정산은 ${kst(tsEnd(TS_FIRST))} 이후입니다.`); return; }
  if (!(no >= TS_FIRST)) throw new Error(`시즌 번호는 ${TS_FIRST} 이상이어야 합니다.`);
  if (now < tsEnd(no)) { if (DRY) log('⚠ 아직 진행 중인 시즌입니다. 지금 순위로 계산만 합니다.'); else throw new Error(`시즌 ${no}은(는) 아직 진행 중입니다 (종료 ${kst(tsEnd(no))}).`); }
  const path = `t${no}`; log(`탑 시즌 ${no}: ${kst(tsStart(no))} ~ ${kst(tsEnd(no))}${DRY ? ' (시험 실행: 지급 안 함)' : ''}`);
  let result = must(await fetchSeasonResult(path), '정산 기록 조회').result;
  if (result?.done) { log('이미 지급을 마친 시즌입니다. 건너뜁니다.'); return; }

  const nick = process.env.ADMIN_NICK, pw = process.env.ADMIN_PW, key = String(process.env.FB_SERVER_KEY || '').trim();
  if (!nick || !pw) throw new Error('ADMIN_NICK / ADMIN_PW 가 없습니다. GitHub 저장소 Settings → Secrets and variables → Actions 에 등록하세요.');
  if (key) FB.apiKey = key;   // 이 프로세스에서만 바뀜
  let acc = must(await signIn(nick, pw), '운영자 로그인').account;
  const ad = await isAdmin(acc); if (ad.account) acc = ad.account;
  if (!ad.ok || !ad.admin) throw new Error('이 계정은 운영자(admins)가 아닙니다.');

  if (!result) {
    const s = tsSettle(must(await fetchTsAll(no), '시즌 순위 조회').entries, no, new Set([acc.uid]));
    log(`참가 ${s.players}명 · 지급 대상 ${s.top.length}명`);
    for (const v of s.top) log(`${v.rank}위 ${v.nick} ${v.floor}층 · 💎${v.dia}${v.box ? ` 📦${v.box}` : ''}`);
    if (DRY) { log('시험 실행이라 기록 · 지급하지 않았습니다.'); return; }
    result = { no, players: s.players, done: false, grants: Object.fromEntries(s.top.map(({ uid, ...v }) => [uid, { ...v, sent: false }])) };
    const w = must(await saveSeasonResult(acc, path, { ...result, at: { '.sv': 'timestamp' } }), '정산 결과 저장'); if (w.account) acc = w.account;
  } else { log(`지난 실행이 중간에 멈췄습니다. 못 보낸 ${Object.values(result.grants || {}).filter(g => !g.sent).length}명에게만 다시 보냅니다.`); if (DRY) return; }

  let sent = 0, fail = 0;
  for (const [uid, g] of Object.entries(result.grants || {})) {
    if (g.sent) continue;
    const r = await sendGrant(acc, uid, { gold: 0, crystals: g.dia, boxes: g.box, stones: 0, raid: false, memo: `🌀 탑 시즌 ${no} 순위 보상 (${g.rank}위 · ${g.floor}층)` });
    if (r.account) acc = r.account;
    const m = r.ok ? await saveSeasonResult(acc, `${path}/grants/${uid}/sent`, true) : r;
    if (r.ok) sent++;
    if (!m.ok) { fail++; log(`${r.ok ? '지급 표시' : '지급'} 실패: ${g.nick} (${m.msg})`); if (r.ok) throw new Error(`${g.nick}에게 보냈지만 표시를 남기지 못했습니다. 다시 실행하기 전에 이 사람의 sent 값을 true 로 바꾸세요.`); }
  }
  log(`지급 ${sent}명${fail ? ` · 실패 ${fail}명 (다시 실행하면 실패한 사람에게만 보냅니다)` : ''}`);
  if (fail) { process.exitCode = 1; return; }
  must(await saveSeasonResult(acc, `${path}/done`, true), '완료 표시'); log('정산 완료');
}
main().catch(e => { log(`❌ ${e.message}`); process.exitCode = 1; }).finally(writeSummary);
