// v2.189.2 레이드 점수 등록 대기열: 등록에 실패한 판을 이 기기에 보관했다가 다시 보낸다
// - 기기에만 저장한다 (클라우드에 올리면 다른 기기가 같은 판을 또 등록할 수 있음)
// - 항목 = { id, uid, sid, boss, score, killed, sec, dayBit, att, n0?, exp? }  n0 · exp: 보내기 직전 서버의 판 수 · 보낸 뒤 점수 (응답만 끊긴 경우 구분)
import { seasonId, seasonClose } from './season.js';

export const RQ_MAX = 30, RQ_GRACE_MS = 5 * 60000;   // 마감 직전에 끝난 판은 5분까지 (첫 정산은 17:07 이후)
const num = v => typeof v === 'number' && Number.isFinite(v);
export const rqValid = x => !!x && typeof x === 'object' && typeof x.id === 'string' && typeof x.uid === 'string' && typeof x.boss === 'string' && num(x.sid) && num(x.score);
export const rqOpen = (x, now = Date.now()) => x.sid === seasonId(now) && now < seasonClose(x.sid) + RQ_GRACE_MS;   // 정산이 끝난 주의 점수는 보내지 않음
export function rqParse(raw, now = Date.now()) {
  let L = []; try { L = JSON.parse(raw || '[]'); } catch { /* 손상: 비움 */ }
  return (Array.isArray(L) ? L : []).filter(x => rqValid(x) && rqOpen(x, now)).slice(-RQ_MAX);
}
// 다시 보내기 전에 서버 기록(cur)과 비교해 이미 등록된 판인지 확인. n은 서버 규칙상 한 판에 정확히 1씩 늘어난다
export function rqApplied(x, cur) {
  if (!num(x.n0) || !cur) return false;                 // 보낸 적 없음 · 운영자가 기록을 지움
  const n = +cur.n || 0;
  if (n <= x.n0) return false;
  return n === x.n0 + 1 ? +cur.score === x.exp : true;  // 두 판 이상 늘었으면 두 번 등록하지 않는 쪽으로
}
// store = { get(): 문자열, set(문자열) } · send(item, onTry) → { ok, ... }. 한 판씩 순서대로, 실패하면 멈추고 남겨 둔다. 결과는 result(id)
export function makeRaidQueue(store, send) {
  let chain = Promise.resolve(); const last = {};      // last: 이번 실행에서 판마다 마지막 결과 (다른 화면이 먼저 보낸 경우에도 결과를 알 수 있게)
  const load = () => rqParse(store.get()), save = L => store.set(JSON.stringify(L));
  const patch = (id, o) => save(load().map(x => (x.id === id ? { ...x, ...o } : x)));
  const run = async uid => {
    for (const x of load().filter(v => v.uid === uid)) {
      let r; try { r = await send(x, o => patch(x.id, o)); } catch { r = { ok: false, msg: '' }; }
      last[x.id] = r; if (!r.ok) break;
      save(load().filter(v => v.id !== x.id));
    }
  };
  return {
    result: id => last[id] || null,
    add(x) { save([...load(), x].slice(-RQ_MAX)); },
    count: uid => load().filter(x => x.uid === uid).length,
    clear(uid) { save(load().filter(x => x.uid !== uid)); },
    flush(uid) { const p = chain.then(() => run(uid)); chain = p.catch(() => {}); return p; },
  };
}
