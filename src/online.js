// 온라인 기능: 닉네임 계정 + 무한의 탑 랭킹 (Firebase Auth / Realtime Database REST)
// - SDK 없이 fetch만 사용 (PWA 용량 증가 없음)
// - 진행 데이터(골드·강화 등)는 업로드하지 않는다. 클라우드에는 닉네임·탑 최고 층만 저장
// - 네트워크 실패는 예외 대신 { ok:false, msg } 로 돌려준다 (게임은 오프라인으로 계속)
// DOM 의존 없음: Node 테스트에서 순수 함수 검증 가능

import { TS_FIRST, tsNo } from './tseason.js';
import { rqApplied } from './raidq.js';
import { JOKES } from './data.js';   // v2.97.0 비밀 슬라임 지급 검증   // v2.68.0 👑 칭호 지급 검증
export const FB = {
  apiKey: 'AIzaSyCPAiwt_cj8lEqmv-CTDSUIDkcMD8JvsLs',          // 웹용 공개 키 (보안은 DB 규칙이 담당)
  authDomain: 'slime-goblin.firebaseapp.com',
  databaseURL: 'https://slime-goblin-default-rtdb.asia-southeast1.firebasedatabase.app',
};
export const ACCOUNT_KEY = 'esd.account';
export const RANK_CACHE_KEY = 'esd.rankCache';
export const RANK_LIMIT = 100;          // 랭킹 TOP N
export const RANK_CACHE_MS = 60 * 1000; // 랭킹 캐시 60초 (무료 다운로드 한도 절약)
export const NICK_MIN = 2, NICK_MAX = 12, PW_MIN = 6;
const TIMEOUT_MS = 10000;
const BANNED = ['admin', 'administrator', '관리자', '운영자', '운영진', 'gm', '시발', '씨발', 'ㅅㅂ', '병신', '개새', '좆', '존나', 'fuck', 'shit', 'bitch'];

// ---------- 닉네임 ----------
export function validNick(raw) {
  const n = String(raw ?? '').normalize('NFC').trim();
  if (n.length < NICK_MIN || n.length > NICK_MAX) return { ok: false, msg: `닉네임은 ${NICK_MIN}~${NICK_MAX}자입니다.` };
  if (!/^[A-Za-z0-9가-힣]+$/.test(n)) return { ok: false, msg: '닉네임은 한글(완성형)·영문·숫자만 쓸 수 있습니다.' };
  const low = n.toLowerCase();
  if (BANNED.some(w => low.includes(w))) return { ok: false, msg: '사용할 수 없는 단어가 포함되어 있습니다.' };
  return { ok: true, nick: n };
}
export const nickKey = nick => String(nick).normalize('NFC').trim().toLowerCase();

// 닉네임 -> 내부 이메일 (메일은 발송되지 않음). UTF-8 바이트를 base32로 인코딩해 대소문자 구분 없이 1:1 대응
// 한글 12자 = 36바이트 -> base32 58자 + 접두사 1자 = 59자 (이메일 아이디 64자 제한 이내)
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
export function base32(bytes) {
  let out = '', bits = 0, val = 0;
  for (const b of bytes) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
export const nickEmail = nick => `n${base32(new TextEncoder().encode(nickKey(nick)))}@${FB.authDomain}`;

// 랭킹 정렬 점수: 층 우선, 같은 층이면 먼저 달성한 사람이 위
// score = floor x 1e10 + (9999999999 - 달성 초)  (999층이어도 2^53 이내)
export const rankScore = (floor, atMs) => floor * 1e10 + (9999999999 - Math.floor(atMs / 1000));

// 서버 응답(객체) -> 점수 내림차순 배열
export function parseRanking(obj) {
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj)
    .filter(([, v]) => v && typeof v.floor === 'number' && typeof v.nick === 'string')
    .map(([uid, v]) => ({ uid, nick: v.nick, ttl: TITLE_CODE_RE.test(v.ttl || '') ? v.ttl : '', floor: v.floor, at: v.at || 0, stones: typeof v.stones === 'number' && v.stones > 0 ? Math.floor(v.stones) : 0, score: typeof v.score === 'number' ? v.score : rankScore(v.floor, v.at || 0) }))
    .sort((a, b) => b.score - a.score);
}

// ---------- 저장 (localStorage 래퍼를 호출측이 넘김) ----------
export function loadAccount(storage) {
  try { const a = JSON.parse(storage?.getItem(ACCOUNT_KEY) || 'null'); return a && a.uid && a.refreshToken ? a : null; } catch { return null; }
}
export function saveAccount(storage, a) { try { storage?.setItem(ACCOUNT_KEY, JSON.stringify(a)); } catch { /* 저장 불가 환경 무시 */ } }
export function clearAccount(storage) { try { storage?.setItem(ACCOUNT_KEY, ''); } catch { /* 무시 */ } }

// ---------- HTTP ----------
async function req(url, opts = {}) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), TIMEOUT_MS) : null;
  try {
    const res = await fetch(url, { ...opts, signal: ctl?.signal });
    let body = null; try { body = await res.json(); } catch { body = null; }
    return { status: res.status, ok: res.ok, body };
  } catch {
    return { status: 0, ok: false, body: null };
  } finally { if (timer) clearTimeout(timer); }
}
const json = (method, data) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
const authUrl = op => `https://identitytoolkit.googleapis.com/v1/accounts:${op}?key=${FB.apiKey}`;
const dbUrl = (path, token, query = '') => `${FB.databaseURL}/${path}.json?${token ? `auth=${encodeURIComponent(token)}&` : ''}${query}`;

const AUTH_MSG = {
  EMAIL_EXISTS: '이미 사용 중인 닉네임입니다.',
  INVALID_LOGIN_CREDENTIALS: '닉네임 또는 비밀번호가 틀렸습니다.',
  INVALID_PASSWORD: '닉네임 또는 비밀번호가 틀렸습니다.',
  EMAIL_NOT_FOUND: '닉네임 또는 비밀번호가 틀렸습니다.',
  USER_DISABLED: '사용이 정지된 계정입니다.',
  TOO_MANY_ATTEMPTS_TRY_LATER: '시도가 너무 많습니다. 잠시 후 다시 해주세요.',
  OPERATION_NOT_ALLOWED: '서버에서 가입이 꺼져 있습니다. (Firebase 이메일/비밀번호 로그인 설정 확인)',
};
function authErr(r) {
  if (r.status === 0) return '인터넷 연결을 확인해 주세요.';
  const code = String(r.body?.error?.message || '').split(' ')[0].split(':')[0];
  if (code.startsWith('WEAK_PASSWORD')) return `비밀번호는 ${PW_MIN}자 이상이어야 합니다.`;
  return AUTH_MSG[code] || `서버 오류 (${code || r.status})`;
}
const dbErr = r => (r.status === 0 ? '인터넷 연결을 확인해 주세요.' : r.status === 401 || r.status === 403 ? '권한이 없습니다. (DB 보안 규칙 확인)' : `서버 오류 (${r.status})`);
const session = (uid, nick, d) => ({ uid, nick, idToken: d.idToken, refreshToken: d.refreshToken, exp: Date.now() + (+d.expiresIn || 3600) * 1000 - 60000, submitted: 0 });

// ---------- 계정 ----------
export async function nickTaken(nick) {
  const r = await req(dbUrl(`nicknames/${encodeURIComponent(nickKey(nick))}`));
  if (!r.ok) return { ok: false, msg: dbErr(r) };
  return { ok: true, taken: r.body !== null };
}

export async function signUp(rawNick, pw) {
  const v = validNick(rawNick); if (!v.ok) return v;
  if (String(pw).length < PW_MIN) return { ok: false, msg: `비밀번호는 ${PW_MIN}자 이상이어야 합니다.` };
  const t = await nickTaken(v.nick); if (!t.ok) return t;
  if (t.taken) return { ok: false, msg: '이미 사용 중인 닉네임입니다.' };
  const a = await req(authUrl('signUp'), json('POST', { email: nickEmail(v.nick), password: String(pw), returnSecureToken: true }));
  if (!a.ok) return { ok: false, msg: authErr(a) };
  const uid = a.body.localId, acc = session(uid, v.nick, a.body);
  // 닉네임 등록 + 유저 정보를 한 번에 (규칙: 닉네임이 비어 있을 때만 성공)
  const w = await req(dbUrl('', acc.idToken), json('PATCH', {
    [`nicknames/${nickKey(v.nick)}`]: uid,
    [`users/${uid}`]: { nick: v.nick, joined: { '.sv': 'timestamp' } },
  }));
  if (!w.ok) {
    await req(authUrl('delete'), json('POST', { idToken: acc.idToken })); // 동시에 같은 닉네임 가입 등: 계정 되돌리기
    return { ok: false, msg: w.status === 401 || w.status === 403 ? '이미 사용 중인 닉네임입니다.' : dbErr(w) };
  }
  return { ok: true, account: acc, msg: `${v.nick}님, 가입 완료!` };
}

export async function signIn(rawNick, pw) {
  const n = String(rawNick ?? '').normalize('NFC').trim();
  if (!n || !pw) return { ok: false, msg: '닉네임과 비밀번호를 입력하세요.' };
  const a = await req(authUrl('signInWithPassword'), json('POST', { email: nickEmail(n), password: String(pw), returnSecureToken: true }));
  if (!a.ok) return { ok: false, msg: authErr(a) };
  const uid = a.body.localId, acc = session(uid, n, a.body);
  const u = await req(dbUrl(`users/${uid}`, acc.idToken));             // 가입 때 입력한 표기(대소문자) 그대로
  if (u.ok && u.body?.nick) acc.nick = u.body.nick;
  if (await isDeleted(acc)) return { ok: false, msg: DELETED_NOTICE };      // v2.45.0 운영자가 삭제한 계정
  const rk = await req(dbUrl(`ranking/${uid}`));                         // 다른 기기에서 올린 기록
  if (rk.ok && typeof rk.body?.floor === 'number') acc.submitted = rk.body.floor;
  return { ok: true, account: acc, msg: `${acc.nick}님, 환영합니다!` };
}

// 토큰 갱신 (1시간 만료). 성공 시 acc를 갱신해 돌려준다
export async function freshToken(acc) {
  if (!acc) return { ok: false, msg: '로그인이 필요합니다.' };
  if (acc.idToken && acc.exp > Date.now()) return { ok: true, account: acc };
  const r = await req(`https://securetoken.googleapis.com/v1/token?key=${FB.apiKey}`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(acc.refreshToken)}`,
  });
  if (!r.ok) return { ok: false, msg: r.status === 0 ? '인터넷 연결을 확인해 주세요.' : '로그인이 만료되었습니다. 다시 로그인해 주세요.', expired: r.status >= 400 };
  return { ok: true, account: { ...acc, idToken: r.body.id_token, refreshToken: r.body.refresh_token, exp: Date.now() + (+r.body.expires_in || 3600) * 1000 - 60000 } };
}

// 탑 최고 층 등록 (서버 기록보다 높을 때만) · 현자의 돌 개수도 함께 (v2.19.0)
const stonesOk = v => Math.max(0, Math.min(999, Math.floor(+v || 0)));
export async function submitFloor(acc, floor, stones = 0, ttl = '') {
  if (!acc || !(floor >= 1)) return { ok: false, msg: '등록할 기록이 없습니다.' };
  if (floor <= (acc.submitted || 0)) return { ok: true, account: acc, skipped: true };
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account;
  const cur = await req(dbUrl(`ranking/${a.uid}`));
  if (cur.ok && typeof cur.body?.floor === 'number' && cur.body.floor >= floor) return { ok: true, account: { ...a, submitted: cur.body.floor }, skipped: true };
  const body = { nick: a.nick, floor: Math.floor(floor), at: { '.sv': 'timestamp' }, score: rankScore(Math.floor(floor), Date.now()) };
  if (TITLE_CODE_RE.test(ttl)) body.ttl = ttl;   // v2.70.0 칭호 (titles/ 규칙 게시 전 대비)
  let w = await req(dbUrl(`ranking/${a.uid}`, a.idToken), json('PUT', { ...body, stones: stonesOk(stones) }));
  if (!w.ok && w.status !== 0) w = await req(dbUrl(`ranking/${a.uid}`, a.idToken), json('PUT', body));   // 규칙 게시 전 안전장치: 돌 없이 재시도
  if (!w.ok) return { ok: false, msg: dbErr(w), account: a };
  rankMem = null;                                   // 내 기록이 바뀌었으니 캐시 무효화
  return { ok: true, account: { ...a, submitted: Math.floor(floor), stonesSent: stonesOk(stones) }, msg: `🏆 랭킹 등록: ${Math.floor(floor)}층` };
}
// 현자의 돌 개수만 갱신 (환생 직후 등, 랭킹에 내 기록이 있을 때만)
export async function submitStones(acc, stones) {
  if (!acc) return { ok: false };
  const n = stonesOk(stones); if (acc.stonesSent === n) return { ok: true, account: acc, skipped: true };
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account, cur = await req(dbUrl(`ranking/${a.uid}`));
  if (!cur.ok || !cur.body || typeof cur.body.floor !== 'number') return { ok: true, account: a, skipped: true };   // 랭킹 기록 없음
  const w = await req(dbUrl(`ranking/${a.uid}`, a.idToken), json('PATCH', { stones: n }));
  if (!w.ok) return { ok: false, msg: dbErr(w), account: a };
  rankMem = null;
  return { ok: true, account: { ...a, stonesSent: n } };
}

// v2.173.0 탑 시즌 순위: tseason/{시즌 번호}/{uid} = { nick, floor, at, score, ttl? } (최고 기록 랭킹과 같은 규칙, 시즌마다 새 경로)
let tsMem = null;
export async function submitTs(acc, no, floor, ttl = '') {
  if (!acc || !(no >= TS_FIRST) || !(floor >= 1)) return { ok: false, msg: '등록할 기록이 없습니다.' };
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account, path = `tseason/${no}/${a.uid}`, f = Math.min(999, Math.floor(floor)), cur = await req(dbUrl(path));
  if (cur.ok && typeof cur.body?.floor === 'number' && cur.body.floor >= f) return { ok: true, account: a, floor: cur.body.floor, skipped: true };
  const body = { nick: a.nick, floor: f, at: { '.sv': 'timestamp' }, score: rankScore(f, Date.now()) };
  if (TITLE_CODE_RE.test(ttl)) body.ttl = ttl;
  const w = await req(dbUrl(path, a.idToken), json('PUT', body));
  if (w.ok) tsMem = null;
  return { ok: w.ok, account: a, floor: w.ok ? f : 0, msg: w.ok ? `🏆 시즌 순위 등록: ${f}층` : dbErr(w) };
}
export async function fetchTsRank(no, force = false, limit = RANK_LIMIT) {
  const now = Date.now(); if (!force && tsMem && tsMem.no === no && now - tsMem.at < RANK_CACHE_MS) return { ok: true, list: tsMem.list, at: tsMem.at };
  const r = await req(dbUrl(`tseason/${no}`, null, `orderBy=${encodeURIComponent('"score"')}&limitToLast=${limit}`));
  if (!r.ok) return { ok: false, msg: dbErr(r) };
  tsMem = { no, at: now, list: parseRanking(r.body) };
  return { ok: true, list: tsMem.list, at: now };
}
export async function fetchTsAll(no) {   // 정산용: 시즌 순위 전체
  const r = await req(dbUrl(`tseason/${no}`)); return { ok: r.ok, entries: r.ok ? (r.body || {}) : {}, msg: r.ok ? '' : dbErr(r) };
}
export const deleteTsEntry = (acc, no, uid) => adminPut(acc, `tseason/${no}/${uid}`, null, 'DELETE');
// 계정 삭제: 시즌 순위 기록도 삭제. 시즌이 시작되기 전이거나 규칙 게시 전(거절)이면 지울 것이 없으므로 넘어간다
export async function dropTs(tok, uid, now = Date.now()) {
  for (let no = TS_FIRST; no <= tsNo(now); no++) { const w = await req(dbUrl(`tseason/${no}/${uid}`, tok), { method: 'DELETE' }); if (!w.ok && !denied(w)) return { ok: false, msg: dbErr(w) }; }
  tsMem = null; return { ok: true };
}

// 랭킹 TOP 100 (60초 캐시: 메모리 + storage)
let rankMem = null;
export async function fetchRanking(storage, force = false) {
  const now = Date.now();
  if (!force) {
    if (rankMem && now - rankMem.at < RANK_CACHE_MS) return { ok: true, list: rankMem.list, cached: true, at: rankMem.at };
    try { const c = JSON.parse(storage?.getItem(RANK_CACHE_KEY) || 'null'); if (c && now - c.at < RANK_CACHE_MS && Array.isArray(c.list)) { rankMem = c; return { ok: true, list: c.list, cached: true, at: c.at }; } } catch { /* 캐시 손상 무시 */ }
  }
  const r = await req(dbUrl('ranking', null, `orderBy=${encodeURIComponent('"score"')}&limitToLast=${RANK_LIMIT}`));
  if (!r.ok) return { ok: false, msg: dbErr(r) };
  rankMem = { at: now, list: parseRanking(r.body) };
  try { storage?.setItem(RANK_CACHE_KEY, JSON.stringify(rankMem)); } catch { /* 무시 */ }
  return { ok: true, list: rankMem.list, cached: false, at: now };
}

// ---------- ☁ 클라우드 저장 (v2.32.0) ----------
// 서버 구조: saves/{uid} = { v: 1, at: 저장 시각(ms), json: 진행 데이터 JSON 문자열(최대 30,000자) } · 본인만 읽기/쓰기
// v2.34.0: users/{uid}/save → saves/{uid} 로 이동 (운영자 플레이어 목록이 저장 데이터까지 내려받지 않도록). 예전 위치는 불러오기만 하고 새 위치에 저장하면 지운다
export const CLOUD_MAX = 30000;
let legacyCleared = false;
export async function saveCloud(acc, payload) {
  if (!acc) return { ok: false, msg: '로그인이 필요합니다.' };
  const body = JSON.stringify(payload); if (body.length > CLOUD_MAX) return { ok: false, msg: '저장 데이터가 너무 큽니다.' };
  const t = await freshToken(acc); if (!t.ok) return t;
  const at = Date.now();
  const w = await req(dbUrl(`saves/${t.account.uid}`, t.account.idToken), json('PUT', { v: 1, at, json: body }));
  if (w.ok && !legacyCleared) { legacyCleared = true; req(dbUrl(`users/${t.account.uid}/save`, t.account.idToken), { method: 'DELETE' }).catch(() => {}); }
  return { ok: w.ok, at, account: t.account, msg: w.ok ? '' : dbErr(w) };
}
export async function loadCloud(acc) {
  if (!acc) return { ok: false, msg: '로그인이 필요합니다.' };
  const t = await freshToken(acc); if (!t.ok) return t;
  let r = await req(dbUrl(`saves/${t.account.uid}`, t.account.idToken));
  if (r.ok && !r.body) r = await req(dbUrl(`users/${t.account.uid}/save`, t.account.idToken));   // 예전 위치
  if (!r.ok) return { ok: false, msg: dbErr(r), account: t.account };
  if (!r.body || typeof r.body.json !== 'string') return { ok: true, empty: true, account: t.account };
  try { return { ok: true, at: +r.body.at || 0, data: JSON.parse(r.body.json), account: t.account }; } catch { return { ok: false, msg: '저장 데이터가 손상되었습니다.', account: t.account }; }
}

// v2.105.1 운영자: 플레이어의 ☁ 저장 읽기 전용 확인 (saves/{uid} 는 운영자 읽기 허용). 쓰기 · 삭제는 하지 않는다
export async function fetchSaveAdmin(acc, uid) {
  const t = await freshToken(acc); if (!t.ok) return t;
  let r = await req(dbUrl(`saves/${uid}`, t.account.idToken)), legacy = false;
  if (r.ok && !r.body) { r = await req(dbUrl(`users/${uid}/save`, t.account.idToken)); legacy = true; }
  if (!r.ok) return { ok: false, msg: dbErr(r), account: t.account };
  if (!r.body || typeof r.body.json !== 'string') return { ok: true, empty: true, account: t.account };
  try { return { ok: true, at: +r.body.at || 0, size: r.body.json.length, raw: r.body.json, data: JSON.parse(r.body.json), legacy, account: t.account }; } catch { return { ok: false, msg: '저장 데이터가 손상되었습니다.', size: r.body.json.length, raw: r.body.json, account: t.account }; }
}

// ---------- 보스 레이드 랭킹 (v2.31.0) ----------
// 서버 구조: raid/{king|giant|glutton}/{uid} = { nick, sec(처치 시간 1~180초, 더 빠를 때만 갱신), at }
export const RAID_BOSSES = ['king', 'giant', 'glutton', 'shield'];
export const DELETED_NOTICE = '운영자에 의해 삭제된 계정입니다.';
export async function submitRaid(acc, boss, sec, ttl = '') {
  if (!acc || !RAID_BOSSES.includes(boss) || !(sec >= 1 && sec <= 180)) return { ok: false, msg: '등록할 기록이 없습니다.' };
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account, path = `raid/${boss}/${a.uid}`;
  const cur = await req(dbUrl(path));
  if (cur.ok && typeof cur.body?.sec === 'number' && cur.body.sec <= sec) return { ok: true, account: a, skipped: true };
  const w = await req(dbUrl(path, a.idToken), json('PUT', { nick: a.nick, sec: Math.round(sec), at: { '.sv': 'timestamp' }, ...(TITLE_CODE_RE.test(ttl) ? { ttl } : {}) }));
  return { ok: w.ok, account: a, msg: w.ok ? `🏆 레이드 랭킹 등록: ${Math.round(sec)}초` : dbErr(w) };
}
export async function fetchRaidRanking(boss, limit = 20) {
  if (!RAID_BOSSES.includes(boss)) return { ok: false, msg: '없는 보스입니다.' };
  const r = await req(dbUrl(`raid/${boss}`, null, `orderBy=${encodeURIComponent('"sec"')}&limitToFirst=${limit}`));
  if (!r.ok) return { ok: false, msg: dbErr(r) };
  const list = Object.entries(r.body || {}).map(([uid, v]) => ({ uid, nick: String(v?.nick || '?').slice(0, 12), ttl: TITLE_CODE_RE.test(v?.ttl || '') ? v.ttl : '', sec: +v?.sec || 999 }))
    .filter(v => v.sec >= 1 && v.sec <= 180).sort((a, b) => a.sec - b.sec);
  return { ok: true, list };
}

// v2.33.3 레이드 도전 횟수 초기화: config/raidReset = 서버 시각(ms). 앱은 이 시각 이전에 쓴 오늘 도전 횟수를 지운다 (누구나 읽기 · 운영자만 쓰기)
export async function fetchRaidReset() {
  const r = await req(dbUrl('config/raidReset'));
  return r.ok && typeof r.body === 'number' ? r.body : 0;
}
export async function resetRaidCount(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl('config/raidReset', t.account.idToken), json('PUT', { '.sv': 'timestamp' }));
  return { ok: w.ok, account: t.account, at: w.ok && typeof w.body === 'number' ? w.body : 0, msg: w.ok ? '' : dbErr(w) };
}

// ---------- v2.34.0 운영 설정 · 개별 지원 · 이용 지표 ----------
// config/notice = { text(1~200자), on, until(ms, 0=무기한), at } · config/burn = { event, normal(층당 💰), end(ms) } — 누구나 읽기 · 운영자만 쓰기
export const NOTICE_MAX = 200;
export async function fetchConfig() {
  const r = await req(dbUrl('config'));
  return r.ok && r.body && typeof r.body === 'object' ? r.body : null;
}
async function adminPut(acc, path, data, method = 'PUT') {
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl(path, t.account.idToken), method === 'DELETE' ? { method } : json(method, data));
  return { ok: w.ok, account: t.account, body: w.body, msg: w.ok ? '' : dbErr(w) };
}
export function validNotice(n) {
  const text = String(n?.text || '').trim().slice(0, NOTICE_MAX);
  if (n?.on && !text) return { ok: false, msg: '공지 내용을 입력하세요.' };
  return { ok: true, notice: { text, on: !!n?.on, until: Math.max(0, Math.floor(+n?.until || 0)), at: { '.sv': 'timestamp' } } };
}
export const saveNotice = (acc, n) => { const v = validNotice(n); return v.ok ? adminPut(acc, 'config/notice', v.notice) : Promise.resolve(v); };
export const BURN_LIMITS = { per: [0, 200000] };
export function validBurn(b) {
  const event = Math.floor(+b?.event), normal = Math.floor(+b?.normal), end = Math.floor(+b?.end || 0);
  const [lo, hi] = BURN_LIMITS.per;
  if (!(event >= lo && event <= hi) || !(normal >= lo && normal <= hi)) return { ok: false, msg: `층당 보너스는 ${lo}~${hi.toLocaleString()} 사이여야 합니다.` };
  if (!(end >= 0)) return { ok: false, msg: '종료 시각이 올바르지 않습니다.' };
  return { ok: true, burn: { event, normal, end } };
}
export const saveBurn = (acc, b) => { const v = validBurn(b); return v.ok ? adminPut(acc, 'config/burn', v.burn) : Promise.resolve(v); };
export const clearBurn = acc => adminPut(acc, 'config/burn', null, 'DELETE');

// 개별 지원: users/{uid}/grant = { gold, crystals, stones, boxes(📦 박스, v2.57.0), grow(⭐ 육성 조각, v2.176.0), rpiece(📜 레시피 조각, v2.178.0), raid(true면 오늘 레이드 횟수 초기화), memo, at } · 운영자 쓰기, 본인은 받은 뒤 삭제만
export const BOX_GIFT_MAX = 9999;   // v2.61.0 운영자 지원 · 쿠폰 📦 박스 50개 제한 해제 (입력 실수 방지용 상한만)
export const GRANT_MAX = { gold: 1e9, crystals: 10000, stones: 1000, boxes: BOX_GIFT_MAX, grow: 1000, rpiece: 400 };
const GRANT_NAME = { gold: '💰 골드', crystals: '💎 다이아', stones: '🔮 돌', boxes: '📦 박스', grow: '⭐ 육성 조각', rpiece: '📜 레시피 조각' };
export function validGrant(g) {
  const out = { gold: Math.floor(+g?.gold || 0), crystals: Math.floor(+g?.crystals || 0), stones: Math.floor(+g?.stones || 0), boxes: Math.floor(+g?.boxes || 0), grow: Math.floor(+g?.grow || 0), rpiece: Math.floor(+g?.rpiece || 0), raid: !!g?.raid, quest: !!g?.quest, memo: String(g?.memo || '').trim().slice(0, 60) };
  for (const k of Object.keys(GRANT_NAME)) if (!(out[k] >= 0 && out[k] <= GRANT_MAX[k])) return { ok: false, msg: `${GRANT_NAME[k]} 값은 0~${GRANT_MAX[k].toLocaleString()} 사이여야 합니다.` };
  const rcp = {};   // v2.97.0 🧪 비밀 슬라임 레시피 { KEY: true }
  if (g?.recipes && typeof g.recipes === 'object') for (const [k, v] of Object.entries(g.recipes)) {
    if (!v) continue;
    if (!JOKES.some(j => j.key === k)) return { ok: false, msg: `알 수 없는 비밀 슬라임입니다: ${k}` };
    rcp[k] = true;
  }
  if (Object.keys(rcp).length) out.recipes = rcp;
  if (!out.gold && !out.crystals && !out.stones && !out.boxes && !out.grow && !out.rpiece && !out.raid && !out.quest && !out.recipes) return { ok: false, msg: '지급할 항목을 하나 이상 고르세요.' };
  return { ok: true, grant: out };
}
// 받기 전에 또 보내면 합산 (레이드 초기화는 OR)
export async function sendGrant(acc, uid, g) {
  const v = validGrant(g); if (!v.ok) return v;
  const t = await freshToken(acc); if (!t.ok) return t;
  const cur = await req(dbUrl(`users/${uid}/grant`, t.account.idToken)), c = cur.ok && cur.body ? cur.body : {};
  const n = v.grant, merged = { gold: Math.min(GRANT_MAX.gold, (+c.gold || 0) + n.gold), crystals: Math.min(GRANT_MAX.crystals, (+c.crystals || 0) + n.crystals), stones: Math.min(GRANT_MAX.stones, (+c.stones || 0) + n.stones), raid: !!c.raid || n.raid, quest: !!c.quest || n.quest, memo: n.memo || String(c.memo || ''), at: { '.sv': 'timestamp' } };
  const bx = Math.min(GRANT_MAX.boxes, (+c.boxes || 0) + n.boxes); if (bx > 0) merged.boxes = bx;   // 0이면 항목 자체를 안 씀
  for (const k of ['grow', 'rpiece']) { const v2 = Math.min(GRANT_MAX[k], (+c[k] || 0) + n[k]); if (v2 > 0) merged[k] = v2; }
  const rc = {}; for (const j of JOKES) if (c.recipes?.[j.key] || n.recipes?.[j.key]) rc[j.key] = true;   // v2.97.0 받기 전 지급과 합산
  if (Object.keys(rc).length) merged.recipes = rc;
  const w = await req(dbUrl(`users/${uid}/grant`, t.account.idToken), json('PUT', merged));
  return { ok: w.ok, account: t.account, merged: !!cur.body, msg: w.ok ? '' : dbErr(w) };
}
export async function fetchGrant(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const r = await req(dbUrl(`users/${t.account.uid}/grant`, t.account.idToken));
  return { ok: r.ok, account: t.account, grant: r.ok && r.body && typeof r.body === 'object' ? r.body : null };
}
export async function clearGrant(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl(`users/${t.account.uid}/grant`, t.account.idToken), { method: 'DELETE' });
  return { ok: w.ok, account: t.account };
}

// 이용 지표: activity/{day}/{uid} = { sec(오늘 플레이 초), raid(오늘 레이드 도전 수), at } · 본인만 쓰기 · 운영자만 읽기
let lastAct = { key: '', at: 0 };
export async function syncActivity(acc, act, force = false) {
  if (!acc || !act || !(act.day > 0)) return { ok: false };
  const sec = Math.max(0, Math.min(86400, Math.floor(+act.sec || 0))), raid = Math.max(0, Math.min(100, act.raid | 0));
  const key = `${act.day}:${Math.floor(sec / 60)}:${raid}`, now = Date.now();
  if (!force && (key === lastAct.key || now - lastAct.at < 60000)) return { ok: true, skipped: true, account: acc };
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl(`activity/${act.day}/${t.account.uid}`, t.account.idToken), json('PUT', { sec, raid, at: { '.sv': 'timestamp' } }));
  if (w.ok) lastAct = { key, at: now };
  return { ok: w.ok, account: t.account };
}
export async function fetchActivity(acc, fromDay) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const r = await req(dbUrl('activity', t.account.idToken, `orderBy=${encodeURIComponent('"$key"')}&startAt=${encodeURIComponent(`"${fromDay}"`)}`));
  return { ok: r.ok, account: t.account, days: r.ok ? (r.body || {}) : {}, msg: r.ok ? '' : dbErr(r) };
}
// ☁ 저장 사용자 수 (shallow: 키만 받음)
export async function countSaves(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const r = await req(dbUrl('saves', t.account.idToken, 'shallow=true'));
  return { ok: r.ok, account: t.account, n: r.ok && r.body ? Object.keys(r.body).length : 0 };
}
// 랭킹 전체 (운영자 화면용) · 개별 기록 삭제
export async function fetchTowerAll() {
  const r = await req(dbUrl('ranking', null, `orderBy=${encodeURIComponent('"score"')}&limitToLast=500`));
  if (!r.ok) return { ok: false, msg: dbErr(r) };
  const list = Object.entries(r.body || {}).map(([uid, v]) => ({ uid, nick: String(v?.nick || '?').slice(0, 12), ttl: TITLE_CODE_RE.test(v?.ttl || '') ? v.ttl : '', floor: +v?.floor || 0, stones: +v?.stones || 0, at: +v?.at || 0, score: +v?.score || 0 })).sort((a, b) => b.score - a.score);
  return { ok: true, list };
}
export const deleteRankEntry = (acc, kind, uid) => adminPut(acc, kind === 'tower' ? `ranking/${uid}` : `raid/${kind}/${uid}`, null, 'DELETE');

// ---------- v2.35.0 레이드 주간 시즌 ----------
// season/{sid}/{boss}/{uid} = { nick, score(주간 누적), n(판 수), days(요일 비트), best(최단 처치 초, 0=없음), att(누적 접속일), at }
//   규칙: 본인만 · 판마다 n +1 · 점수 증가는 판당 160 이하 · 운영자는 삭제만
// seasonResult/{sid} = 정산 결과 (누구나 읽기 · 운영자만 쓰기)
// v2.189.2 run.n0 · run.exp: 이 판을 전에 보냈을 때의 값 (응답이 끊겼지만 등록된 판은 다시 더하지 않음) · onTry: 보내기 직전에 그 값을 저장
export async function submitSeason(acc, sid, boss, run, ttl = '', onTry = null) {
  if (!acc || !RAID_BOSSES.includes(boss) || !(sid > 0)) return { ok: false, msg: '등록할 수 없습니다.' };
  const add = Math.max(0, Math.min(boss === 'shield' ? 100000 : 160, Math.round(+run.score || 0)));   // 탱커 레이드(철벽 방패)는 피해 기반 점수
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account, path = `season/${sid}/${boss}/${a.uid}`;
  const cur = await req(dbUrl(path)); if (!cur.ok) return { ok: false, account: a, msg: dbErr(cur) };
  const c = cur.body || {}; if (rqApplied(run, cur.body)) return { ok: true, account: a, entry: c, msg: '' };
  const best = run.killed ? (c.best ? Math.min(+c.best, Math.round(run.sec)) : Math.round(run.sec)) : (+c.best || 0);
  const next = { nick: a.nick, score: (+c.score || 0) + add, n: (+c.n || 0) + 1, days: ((+c.days || 0) | (run.dayBit || 0)) & 127, best, att: Math.max(0, Math.min(100000, run.att | 0)), at: { '.sv': 'timestamp' } };
  if (TITLE_CODE_RE.test(ttl)) next.ttl = ttl;
  onTry?.({ n0: next.n - 1, exp: next.score });
  const w = await req(dbUrl(path, a.idToken), json('PUT', next));
  return { ok: w.ok, account: a, entry: next, msg: w.ok ? '' : dbErr(w) };
}
export async function fetchSeason(sid, boss, limit = 50) {
  if (!RAID_BOSSES.includes(boss)) return { ok: false, msg: '없는 보스입니다.' };
  const r = await req(dbUrl(`season/${sid}/${boss}`, null, `orderBy=${encodeURIComponent('"score"')}&limitToLast=${limit}`));
  if (!r.ok) return { ok: false, msg: dbErr(r) };
  const list = Object.entries(r.body || {}).map(([uid, v]) => ({ uid, nick: String(v?.nick || '?').slice(0, 12), ttl: TITLE_CODE_RE.test(v?.ttl || '') ? v.ttl : '', score: +v?.score || 0, n: +v?.n || 0, best: +v?.best || 0, days: +v?.days || 0, at: +v?.at || 0 }))
    .sort((a, b) => b.score - a.score || a.at - b.at);
  return { ok: true, list };
}
export async function fetchSeasonResult(sid) {
  const r = await req(dbUrl(`seasonResult/${sid}`));
  return { ok: r.ok, result: r.ok ? r.body : null, msg: r.ok ? '' : dbErr(r) };
}
export const saveSeasonResult = (acc, sid, data, method = 'PUT') => adminPut(acc, `seasonResult/${sid}`, data, method);
export async function fetchSeasonAll(sid) {
  const r = await req(dbUrl(`season/${sid}`));
  return { ok: r.ok, entries: r.ok ? (r.body || {}) : {}, msg: r.ok ? '' : dbErr(r) };
}
export const deleteSeasonEntry = (acc, sid, boss, uid) => adminPut(acc, `season/${sid}/${boss}/${uid}`, null, 'DELETE');
export const saveRaidGold = (acc, c) => adminPut(acc, 'config/raidGold', { unit: Math.floor(+c.unit), div: Math.floor(+c.div), max: +(+c.max).toFixed(2) });
export const clearRaidGold = acc => adminPut(acc, 'config/raidGold', null, 'DELETE');
// v2.61.0 📦 박스 💰 기본 (레이드와 같은 형식 · 없으면 레이드 설정을 따름)
export const saveBoxGold = (acc, c) => adminPut(acc, 'config/boxGold', { unit: Math.floor(+c.unit), div: Math.floor(+c.div), max: +(+c.max).toFixed(2) });
export const clearBoxGold = acc => adminPut(acc, 'config/boxGold', null, 'DELETE');
// v2.43.0 🫧 겹치기 이용권 가격 · 시간
export const saveMergePass = (acc, c) => adminPut(acc, 'config/mergePass', { price: Math.floor(+c.price), minutes: Math.floor(+c.minutes) });
export const clearMergePass = acc => adminPut(acc, 'config/mergePass', null, 'DELETE');
// v2.67.0 현자의 돌 체력 보너스 (1개당 비율, 0~0.1)
export const saveStoneHp = (acc, v) => adminPut(acc, 'config/stoneHp', Math.round(+v * 10000) / 10000);
export const clearStoneHp = acc => adminPut(acc, 'config/stoneHp', null, 'DELETE');
// v2.170.0 🫧 각성 켜기/끄기 (기본 꺼짐)
// v2.173.0 탑 시즌 켜기/끄기 (값이 없으면 시즌 3부터 자동으로 켜짐)
export const saveTseason = (acc, on, ev = true) => adminPut(acc, 'config/tseason', { on: !!on, ev: !!ev, at: { '.sv': 'timestamp' } });   // ev: 이변 카드 (v2.188.0)
// v2.191.0 🤖 풀오토 공개 범위: 'off' · 'admin'(기본) · 'all'
export const saveFullauto = (acc, mode) => adminPut(acc, 'config/fullauto', { mode, at: { '.sv': 'timestamp' } });
export const saveAwaken = (acc, on) => adminPut(acc, 'config/awaken', { on: !!on, at: { '.sv': 'timestamp' } });

// v2.33.2 운영자: 보스별 레이드 랭킹 초기화 (raid/{boss} 통째로 삭제 · 규칙상 운영자만 · 삭제만 가능)
export async function resetRaid(acc, boss) {
  if (!RAID_BOSSES.includes(boss)) return { ok: false, msg: '없는 보스입니다.' };
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl(`raid/${boss}`, t.account.idToken), { method: 'DELETE' });
  return { ok: w.ok, account: t.account, msg: w.ok ? '' : dbErr(w) };
}

// ---------- 보상 코드 (쿠폰) ----------
// 서버 구조: codes/{CODE} = { gold, crystals, stones, boxes(📦 박스, v2.56.0), maxUses(0=무제한), used, expires(ms, 0=없음), active, memo, created }
//           redeemed/{uid}/{CODE} = 사용 시각   (계정당 1회)
//           admins/{uid} = true                  (Firebase 콘솔에서 직접 지정)
export const CODE_MIN = 4, CODE_MAX = 20;
export const normCode = raw => String(raw ?? '').toUpperCase().replace(/[\s-]/g, '');
export function validCode(raw) {
  const c = normCode(raw);
  if (c.length < CODE_MIN || c.length > CODE_MAX) return { ok: false, msg: `코드는 ${CODE_MIN}~${CODE_MAX}자입니다.` };
  if (!/^[A-Z0-9]+$/.test(c)) return { ok: false, msg: '코드는 영문·숫자만 쓸 수 있습니다.' };
  return { ok: true, code: c };
}
// 쿠폰 상태 판정 (순수 함수, 테스트용)
export function codeState(c, now = Date.now()) {
  if (!c || typeof c !== 'object') return { ok: false, msg: '존재하지 않는 코드입니다.' };
  if (c.active !== true) return { ok: false, msg: '사용이 중지된 코드입니다.' };
  if (c.expires && c.expires <= now) return { ok: false, msg: '기간이 만료된 코드입니다.' };
  if (c.maxUses && (c.used || 0) >= c.maxUses) return { ok: false, msg: '선착순 수량이 모두 소진된 코드입니다.' };
  return { ok: true };
}
export const COUPON_BOX_MAX = BOX_GIFT_MAX;   // v2.56.0 쿠폰 1장당 📦 박스 최대 개수 (v2.61.0 50 → 제한 해제)
export const rewardOf = c => ({ gold: Math.max(0, Math.floor(+c?.gold || 0)), crystals: Math.max(0, Math.floor(+c?.crystals || 0)), stones: Math.max(0, Math.floor(+c?.stones || 0)), boxes: Math.max(0, Math.min(COUPON_BOX_MAX, Math.floor(+c?.boxes || 0))) });
export const rewardText = r => [r.gold ? `💰 골드 ${r.gold.toLocaleString()}` : '', r.crystals ? `💎 원소 결정 ${r.crystals}` : '', r.stones ? `🔮 현자의 돌 ${r.stones}` : '', r.boxes ? `📦 박스 ${r.boxes}` : ''].filter(Boolean).join(' · ') || '보상 없음';

export async function redeemCode(acc, raw) {
  const v = validCode(raw); if (!v.ok) return v;
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account, code = v.code;
  for (let attempt = 0; attempt < 3; attempt++) {
    const done = await req(dbUrl(`redeemed/${a.uid}/${code}`, a.idToken));
    if (done.ok && done.body !== null) return { ok: false, msg: '이미 사용한 코드입니다.', account: a };
    const c = await req(dbUrl(`codes/${code}`, a.idToken));
    if (!c.ok) return { ok: false, msg: dbErr(c), account: a };
    const st = codeState(c.body); if (!st.ok) return { ...st, account: a };
    // 사용 기록 + 사용 횟수 +1 을 한 번에 (규칙이 정확히 +1, 계정당 1회, 수량·기간을 검사)
    const w = await req(dbUrl('', a.idToken), json('PATCH', {
      [`redeemed/${a.uid}/${code}`]: { '.sv': 'timestamp' },
      [`codes/${code}/used`]: (c.body.used || 0) + 1,
    }));
    if (w.ok) { const reward = rewardOf(c.body); return { ok: true, reward, code, msg: `🎁 ${rewardText(reward)}`, account: a }; }
    if (w.status === 0) return { ok: false, msg: '인터넷 연결을 확인해 주세요.', account: a };
    // 거부: 다른 사람이 동시에 사용했거나(사용 횟수 변경) 조건 불충족 -> 다시 읽고 재시도
  }
  return { ok: false, msg: '잠시 후 다시 시도해 주세요. (동시 사용자 많음)', account: acc };
}

// ---------- 관리자 ----------
export async function isAdmin(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const r = await req(dbUrl(`admins/${t.account.uid}`, t.account.idToken));
  if (!r.ok) return { ok: false, msg: dbErr(r), account: t.account };
  return { ok: true, admin: r.body === true, account: t.account };
}
export async function listCodes(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const r = await req(dbUrl('codes', t.account.idToken));
  if (!r.ok) return { ok: false, msg: dbErr(r), account: t.account };
  const list = Object.entries(r.body || {}).map(([code, c]) => ({ code, ...c })).sort((x, y) => (y.created || 0) - (x.created || 0));
  return { ok: true, list, account: t.account };
}
// 새 코드 생성 또는 수정 (수정 시 사용 횟수 유지)
export async function saveCode(acc, raw, data, isNew) {
  const v = validCode(raw); if (!v.ok) return v;
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account, rw = rewardOf(data);
  const body = {
    ...rw, maxUses: Math.max(0, Math.floor(+data.maxUses || 0)), expires: Math.max(0, Math.floor(+data.expires || 0)),
    active: data.active !== false, memo: String(data.memo || '').slice(0, 60),
  };
  if (isNew) {
    const ex = await req(dbUrl(`codes/${v.code}`, a.idToken));
    if (ex.ok && ex.body !== null) return { ok: false, msg: '이미 있는 코드입니다.', account: a };
    body.used = 0; body.created = { '.sv': 'timestamp' };
  }
  const w = await req(dbUrl(`codes/${v.code}`, a.idToken), json(isNew ? 'PUT' : 'PATCH', body));
  if (!w.ok) return { ok: false, msg: dbErr(w), account: a };
  return { ok: true, code: v.code, account: a, msg: isNew ? `코드 ${v.code} 생성` : `코드 ${v.code} 수정` };
}
export async function deleteCode(acc, raw) {
  const v = validCode(raw); if (!v.ok) return v;
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl(`codes/${v.code}`, t.account.idToken), { method: 'DELETE' });
  if (!w.ok) return { ok: false, msg: dbErr(w), account: t.account };
  return { ok: true, account: t.account, msg: `코드 ${v.code} 삭제` };
}
export function randomCode(len = 10) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0/O, 1/I 제외
  const buf = new Uint32Array(len); (globalThis.crypto || { getRandomValues: b => b.map(() => Math.random() * 2 ** 32) }).getRandomValues(buf);
  return Array.from(buf, n => A[n % A.length]).join('');
}

// ---------- 플레이어 보유 현황 (운영자 조회용) ----------
// users/{uid}/stats = { gold, crystals, stones, towerBest, at } · 본인만 쓰기, 운영자(admins)만 전체 읽기
export const STATS_MIN_MS = 60 * 1000;          // 같은 내용이면 보내지 않고, 최소 1분 간격 (무료 한도 절약)
let lastStats = { key: '', at: 0 };
const nn = v => Math.max(0, Math.floor(+v || 0));
export const statsOf = p => ({
  gold: nn(p?.gold), crystals: nn(p?.crystals), stones: nn(p?.stones), towerBest: nn(p?.towerBest),
  // v2.40.0 운영자 페이지용 진행 현황 (main.js statsExtra에서 채움)
  chCleared: nn(p?.chCleared), chOpen: nn(p?.chOpen), recipes: nn(Array.isArray(p?.recipes) ? p.recipes.length : p?.recipes), rpiece: nn(p?.rpiece),
  emerald: nn(p?.emerald), emStock: nn(p?.emStock), megaUp: nn(p?.megaUp), pitLv: nn(p?.pitLv), prestiges: nn(p?.prestiges), preChance: nn(p?.preChance), frag: nn(p?.frag), att: nn(p?.att),
  upSum: nn(p?.upSum), burn: nn(p?.burn), cloudAt: nn(p?.cloudAt),
  // v2.98.0 덱(원소 8종) · 슬라임 사용 현황 (문자열 하나씩, 길이 제한)
  deck: String(p?.deckStr || '').slice(0, 80), use: String(p?.useStr || '').slice(0, 600), useRuns: nn(p?.useRuns),
  // v2.107.0 🎯 효과 강화 분포: 상위 12종 'KEY:횟수' · 총 횟수 · 지정 대상
  trStr: String(p?.trStr || '').slice(0, 160), trTot: nn(p?.trTot), trTarget: String(p?.trTarget || '').slice(0, 24),
  // v2.178.0 🎖 육성 현황: 보유 육성 조각 · 올린 비밀 슬라임 'KEY:단계'
  growPc: nn(p?.growPc), gradeStr: String(p?.gradeStr || '').slice(0, 1200),
  // v2.54.0 오늘의 퀘스트 진척 (운영자 페이지)
  qDay: nn(p?.quest?.day), qRaid: nn(p?.quest?.raid), qChap: nn(p?.quest?.chap), qDone: p?.quest?.done ? 1 : 0, qStamps: nn(p?.quest?.stamps), qBoxes: nn(p?.quest?.boxes),
});
export async function syncStats(acc, profile, force = false) {
  if (!acc) return { ok: false, msg: '로그인이 필요합니다.' };
  const st = statsOf(profile), key = JSON.stringify(st), now = Date.now();
  if (!force && (key === lastStats.key || now - lastStats.at < STATS_MIN_MS)) return { ok: true, skipped: true, account: acc };
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl(`users/${t.account.uid}/stats`, t.account.idToken), json('PUT', { ...st, at: { '.sv': 'timestamp' } }));
  if (w.ok) lastStats = { key, at: now };
  return { ok: w.ok, account: t.account, msg: w.ok ? '' : dbErr(w) };
}
// v2.52.0 접속 신호(presence): 앱이 열려 있고 화면이 보이는 동안 1분마다 서버 시각만 기록 → 운영자 페이지에서 🟢 접속 중 표시
export const PRESENCE_MS = 60 * 1000;
export const PRESENCE_ON_MS = 2 * 60 * 1000, PRESENCE_RECENT_MS = 10 * 60 * 1000;   // 🟢 2분 이내 · 🟡 10분 이내
export async function sendPresence(acc) {
  if (!acc) return { ok: false };
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl(`presence/${t.account.uid}`, t.account.idToken), json('PUT', { '.sv': 'timestamp' }));
  return { ok: w.ok, account: t.account };
}
export async function fetchPresence(acc) {   // 운영자: { uid: 마지막 신호 시각(ms) }
  const t = await freshToken(acc); if (!t.ok) return { ok: false, map: {}, account: acc };
  const r = await req(dbUrl('presence', t.account.idToken));
  const map = {}; if (r.ok && r.body && typeof r.body === 'object') for (const [uid, v] of Object.entries(r.body)) if (typeof v === 'number') map[uid] = v;
  return { ok: r.ok, map, account: t.account };
}
export const presenceState = (at, now = Date.now()) => (!at ? 'off' : now - at <= PRESENCE_ON_MS ? 'on' : now - at <= PRESENCE_RECENT_MS ? 'recent' : 'off');
// 운영자: 전체 플레이어 목록 (닉네임·가입일·보유 현황)
export async function listPlayers(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const r = await req(dbUrl('users', t.account.idToken));
  if (!r.ok) return { ok: false, msg: dbErr(r), account: t.account };
  const list = Object.entries(r.body || {}).map(([uid, u]) => ({ uid, nick: u?.nick || '?', joined: u?.joined || 0, stats: u?.stats || null, grant: u?.grant || null }));
  return { ok: true, list, account: t.account };
}
// v2.70.0 👑 랭킹 칭호: titles/{uid} = { t: '칭호id:단계', nick } · 누구나 읽기 · 본인만 쓰기 (모든 랭킹판 아이디 옆 표시)
export const TITLE_CODE_RE = /^[a-z0-9]{1,6}:[0-9]{1,2}$/;
export const titleCode = (id, lv) => (id && lv > 0 ? `${id}:${Math.min(99, lv | 0)}` : '');
export function parseTitleCode(c) { if (typeof c !== 'string' || !TITLE_CODE_RE.test(c)) return null; const [id, lv] = c.split(':'); return +lv > 0 ? { id, lv: +lv } : null; }
export async function syncTitle(acc, code) {
  if (!acc) return { ok: false };
  if (acc.ttlSent === code) return { ok: true, account: acc, skipped: true };
  if (code && !TITLE_CODE_RE.test(code)) return { ok: false, msg: 'bad title' };
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account, w = await req(dbUrl(`titles/${a.uid}`, a.idToken), code ? json('PUT', { t: code, nick: a.nick }) : { method: 'DELETE' });
  if (w.ok) titleMem = null;
  return { ok: w.ok, account: w.ok ? { ...a, ttlSent: code } : a };
}
let titleMem = null;   // 60초 캐시
export async function fetchTitles(force = false) {
  if (!force && titleMem && Date.now() - titleMem.at < RANK_CACHE_MS) return titleMem;
  const r = await req(dbUrl('titles'));
  const byUid = {}, byNick = {};
  if (r.ok && r.body && typeof r.body === 'object') for (const [uid, v] of Object.entries(r.body)) { if (!v || !TITLE_CODE_RE.test(v.t || '')) continue; byUid[uid] = v.t; if (typeof v.nick === 'string') byNick[v.nick] = v.t; }
  titleMem = { at: Date.now(), ok: r.ok, byUid, byNick };
  return titleMem;
}

// v2.45.0 플레이어 삭제 (운영자): 계정 정보 · ☁ 저장 · 닉네임 · 랭킹 · 레이드 · 시즌 기록 · 접속 기록을 한 번에 지우고 삭제 표시(deleted)를 남김
//   ※ Firebase 로그인 계정(Authentication) 자체는 브라우저에서 지울 수 없어서, 삭제 표시로 로그인을 막는다.
export function deletePathsOf(uid, nick, sids = [], days = []) {
  const m = { [`users/${uid}`]: null, [`presence/${uid}`]: null, [`saves/${uid}`]: null, [`nicknames/${nickKey(nick)}`]: null, [`ranking/${uid}`]: null, [`titles/${uid}`]: null };
  for (const b of RAID_BOSSES) { m[`raid/${b}/${uid}`] = null; for (const sid of sids) m[`season/${sid}/${b}/${uid}`] = null; }
  for (const d of days) m[`activity/${d}/${uid}`] = null;
  m[`deleted/${uid}`] = { at: { '.sv': 'timestamp' }, nick: String(nick).slice(0, 12) };
  return m;
}
export async function adminDeletePlayer(acc, uid, nick, sids = []) {
  if (!uid || uid === acc.uid) return { ok: false, msg: '내 계정은 삭제할 수 없습니다.' };
  const t = await freshToken(acc); if (!t.ok) return t;
  const days = Object.entries((await fetchActivity(t.account, 0)).days || {}).filter(([, v]) => v && v[uid]).map(([d]) => d);   // 접속 기록이 있는 날만
  const pub = await dropPublic(t.account.idToken, uid); if (!pub.ok) return { ok: false, account: t.account, msg: pub.msg };   // v2.163.0 표시 이름 · 카드
  { const d = await dropTs(t.account.idToken, uid); if (!d.ok) return { ok: false, account: t.account, msg: d.msg }; }   // v2.173.0 탑 시즌 순위
  const w = await req(dbUrl('', t.account.idToken), json('PATCH', deletePathsOf(uid, nick, sids, days)));
  rankMem = null;
  return { ok: w.ok, account: t.account, msg: w.ok ? '' : (w.status === 401 || w.status === 403 ? '권한 오류: Firebase 규칙(삭제 허용)을 먼저 게시하세요.' : dbErr(w)) };
}
// v2.52.0 플레이어 본인 계정 삭제 (Google Play 정책: 앱 안에서 계정 삭제)
//   비밀번호 재확인 → 서버 기록 일괄 삭제(본인 권한, 규칙 변경 불필요) → Firebase 로그인 계정 삭제
//   ※ 쿠폰 사용 기록(redeemed)은 재사용 방지를 위해 남김 (uid · 코드만, 닉네임 없음)
export const SELF_DELETE_MAX_DAYS = 730;
export function selfDeletePaths(uid, nick, sids = [], days = []) {
  const m = deletePathsOf(uid, nick, sids, days);
  delete m[`deleted/${uid}`];                       // 삭제 표시는 운영자만 쓸 수 있음
  return m;
}
// 가입 시각 → 지울 시즌 번호 · 접속 기록 날짜 범위 (가입 정보가 없으면 최근 2년)
export function selfDeleteRanges(joined, now, dayOf, sidOf) {
  const from = Math.max(+joined > 0 ? +joined - 86400000 : 0, now - SELF_DELETE_MAX_DAYS * 86400000);
  const days = [], sids = [];
  for (let d = dayOf(from), e = dayOf(now); d <= e; d++) days.push(d);
  for (let s = Math.max(0, sidOf(from)), e = sidOf(now); s <= e; s++) sids.push(s);
  return { days, sids };
}
export async function deleteMyAccount(acc, pw, dayOf, sidOf, now = Date.now()) {
  if (!acc?.uid || !acc.nick) return { ok: false, msg: '로그인이 필요합니다.' };
  if (!pw) return { ok: false, msg: '비밀번호를 입력하세요.' };
  const a = await req(authUrl('signInWithPassword'), json('POST', { email: nickEmail(acc.nick), password: String(pw), returnSecureToken: true }));
  if (!a.ok) return { ok: false, msg: authErr(a) };
  if (!a.body?.idToken || a.body.localId !== acc.uid) return { ok: false, msg: '로그인 정보가 맞지 않습니다. 다시 로그인해 주세요.' };
  const tok = a.body.idToken, uid = acc.uid;
  const ad = await req(dbUrl(`admins/${uid}`, tok));
  if (!ad.ok) return { ok: false, msg: dbErr(ad) };
  if (ad.body === true) return { ok: false, msg: '운영자 계정은 여기서 삭제할 수 없습니다.' };
  const u = await req(dbUrl(`users/${uid}`, tok));
  if (!u.ok && u.status === 0) return { ok: false, msg: dbErr(u) };
  const nick = u.body?.nick || acc.nick;
  const { days, sids } = selfDeleteRanges(u.body?.joined, now, dayOf, sidOf);
  const pub = await dropPublic(tok, uid); if (!pub.ok) return { ok: false, msg: pub.msg };   // v2.163.0 표시 이름 · 카드
  { const d = await dropTs(tok, uid, now); if (!d.ok) return { ok: false, msg: d.msg }; }   // v2.173.0 탑 시즌 순위
  const w = await req(dbUrl('', tok), json('PATCH', selfDeletePaths(uid, nick, sids, days)));
  if (!w.ok) return { ok: false, msg: dbErr(w) };
  rankMem = null;
  const d = await req(authUrl('delete'), json('POST', { idToken: tok }));
  if (!d.ok) return { ok: false, partial: true, msg: `게임 기록은 삭제됐지만 로그인 계정 삭제에 실패했습니다 (${authErr(d)}). 다시 로그인해 한 번 더 삭제해 주세요.` };
  return { ok: true, msg: '계정과 서버 기록을 모두 삭제했습니다.' };
}
// v2.105.2 🔑 비밀번호 변경: 현재 비밀번호로 다시 로그인해 본인 확인 → 새 비밀번호로 갱신 (uid · 서버 기록은 그대로). 새 토큰을 돌려준다
export async function changePassword(acc, oldPw, newPw) {
  if (!acc?.uid || !acc.nick) return { ok: false, msg: '로그인이 필요합니다.' };
  if (!oldPw) return { ok: false, msg: '현재 비밀번호를 입력하세요.' };
  if (String(newPw).length < PW_MIN) return { ok: false, msg: `새 비밀번호는 ${PW_MIN}자 이상이어야 합니다.` };
  if (String(newPw).length > 128) return { ok: false, msg: '새 비밀번호가 너무 깁니다.' };
  if (String(newPw) === String(oldPw)) return { ok: false, msg: '현재 비밀번호와 다른 비밀번호를 입력하세요.' };
  const a = await req(authUrl('signInWithPassword'), json('POST', { email: nickEmail(acc.nick), password: String(oldPw), returnSecureToken: true }));
  if (!a.ok) return { ok: false, msg: a.body?.error?.message ? '현재 비밀번호가 틀렸습니다.' : authErr(a) };
  if (!a.body?.idToken || a.body.localId !== acc.uid) return { ok: false, msg: '로그인 정보가 맞지 않습니다. 다시 로그인해 주세요.' };
  const u = await req(authUrl('update'), json('POST', { idToken: a.body.idToken, password: String(newPw), returnSecureToken: true }));
  if (!u.ok) return { ok: false, msg: authErr(u) };
  const d = u.body?.idToken ? u.body : a.body;
  return { ok: true, account: { ...acc, idToken: d.idToken, refreshToken: d.refreshToken || acc.refreshToken, exp: Date.now() + (+d.expiresIn || 3600) * 1000 - 60000 }, msg: '비밀번호를 바꿨습니다.' };
}
// 이 계정이 삭제 표시되었는지 (로그인 · 앱 시작 시 확인)
export async function isDeleted(acc) {
  const r = await req(dbUrl(`deleted/${acc.uid}`, acc.idToken));
  return r.ok && !!r.body;
}
// 운영자 계정: 랭킹에서 내 기록 내리기 (운영자 기록은 다른 플레이어에게 보이지 않음)
export async function hideFromRanking(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl(`ranking/${t.account.uid}`, t.account.idToken), { method: 'DELETE' });
  if (w.ok) rankMem = null;
  for (const b of RAID_BOSSES) await req(dbUrl(`raid/${b}/${t.account.uid}`, t.account.idToken), { method: 'DELETE' });   // v2.33.1 운영자는 레이드 랭킹에서도 제외
  return { ok: w.ok, account: t.account, msg: w.ok ? '' : dbErr(w) };
}

// ---------- v2.163.0 표시용 닉네임 · 플레이어 카드 ----------
// 로그인 아이디(users/{uid}/nick)는 그대로 두고, 화면에 보이는 이름만 따로 둔다
//   names/{uid} = { n, at } (누구나 읽기 · 본인만 쓰기) · nameKeys/{소문자 이름} = uid (중복 방지)
//   cards/{uid} = { json, at } (누구나 1명씩 읽기 · 본인만 쓰기 · 항목이 늘어도 규칙 변경 없음)
// 규칙(database.rules.json)을 게시하기 전에는 401 → 이름은 로그인 아이디로 보이고 나머지 기능은 그대로 동작
export const NAME_PRICE = 100, CARD_MAX = 3000, CARD_MIN_MS = 60 * 1000;   // 첫 변경 무료, 이후 변경권 💎
const denied = r => r.status === 401 || r.status === 403;
const NOT_READY = '닉네임 기능을 준비 중입니다. 잠시 후 다시 시도해 주세요.';
let nameMem = null;
export async function fetchNames(force = false) {
  if (!force && nameMem && Date.now() - nameMem.at < RANK_CACHE_MS) return nameMem;
  const r = await req(dbUrl('names')), byUid = {};
  if (r.ok && r.body && typeof r.body === 'object') for (const [uid, v] of Object.entries(r.body)) if (typeof v?.n === 'string' && /^[A-Za-z0-9가-힣]{2,12}$/.test(v.n)) byUid[uid] = v.n;
  nameMem = { at: Date.now(), ok: r.ok, byUid }; return nameMem;
}
export async function nameFree(acc, raw) {
  const v = validNick(raw); if (!v.ok) return v;
  const k = encodeURIComponent(nickKey(v.nick)), [a, b] = await Promise.all([req(dbUrl(`nameKeys/${k}`)), req(dbUrl(`nicknames/${k}`))]);
  if (!a.ok || !b.ok) { const bad = a.ok ? b : a; return { ok: false, msg: denied(bad) ? NOT_READY : dbErr(bad) }; }
  if ((a.body && a.body !== acc.uid) || (b.body && b.body !== acc.uid)) return { ok: false, msg: '이미 사용 중인 닉네임입니다.' };
  return { ok: true, nick: v.nick };
}
// allowPaid: 화면에서 유료라고 안내했는지. 서버에 이름이 이미 있는데 무료로 안내했다면 바꾸지 않고 알려 준다
export async function setName(acc, raw, allowPaid = false) {
  const f = await nameFree(acc, raw); if (!f.ok) return f;
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account, cur = await req(dbUrl(`names/${a.uid}`)); if (!cur.ok) return { ok: false, msg: denied(cur) ? NOT_READY : dbErr(cur), account: a };
  const old = typeof cur.body?.n === 'string' ? cur.body.n : '';
  if (old && !allowPaid) return { ok: false, needPay: true, old, msg: '이미 닉네임을 바꾼 적이 있어 변경권이 필요합니다.', account: a };
  if (old === f.nick) return { ok: false, msg: '지금 닉네임과 같습니다.', account: a };
  const body = { [`nameKeys/${nickKey(f.nick)}`]: a.uid, [`names/${a.uid}`]: { n: f.nick, at: { '.sv': 'timestamp' } } };
  if (old && nickKey(old) !== nickKey(f.nick)) body[`nameKeys/${nickKey(old)}`] = null;
  const w = await req(dbUrl('', a.idToken), json('PATCH', body));
  if (!w.ok) return { ok: false, msg: denied(w) ? '이미 사용 중인 닉네임입니다.' : dbErr(w), account: a };
  if (nameMem) nameMem.byUid[a.uid] = f.nick;
  return { ok: true, name: f.nick, paid: !!old, account: { ...a, dname: f.nick } };
}
let lastCard = { key: '', at: 0, off: false };
export async function syncCard(acc, card) {
  if (!acc || lastCard.off) return { ok: false, skipped: true };
  const txt = JSON.stringify(card), key = acc.uid + txt, now = Date.now();
  if (txt.length > CARD_MAX || key === lastCard.key || now - lastCard.at < CARD_MIN_MS) return { ok: true, skipped: true, account: acc };
  lastCard.at = now;
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl(`cards/${t.account.uid}`, t.account.idToken), json('PUT', { json: txt, at: { '.sv': 'timestamp' } }));
  if (w.ok) lastCard.key = key; else if (denied(w)) lastCard.off = true;   // 규칙 게시 전: 이번 접속 동안은 다시 보내지 않음
  return { ok: w.ok, account: t.account };
}
export async function fetchCard(uid) {
  const r = await req(dbUrl(`cards/${encodeURIComponent(uid)}`)); if (!r.ok) return denied(r) ? { ok: true, card: null, at: 0 } : { ok: false, msg: dbErr(r) };
  try { const c = r.body ? JSON.parse(r.body.json) : null; return { ok: true, card: c && typeof c === 'object' ? c : null, at: r.body?.at || 0 }; } catch { return { ok: true, card: null, at: 0 }; }
}
// 계정 삭제 때 공개 정보(이름 · 카드)도 삭제. 규칙 게시 전(거절)이면 지울 것이 없으므로 넘어간다
export async function dropPublic(tok, uid) {
  const n = await req(dbUrl(`names/${uid}`)); if (denied(n)) return { ok: true }; if (!n.ok) return { ok: false, msg: dbErr(n) };
  const m = { [`names/${uid}`]: null, [`cards/${uid}`]: null }; if (typeof n.body?.n === 'string') m[`nameKeys/${nickKey(n.body.n)}`] = null;
  const w = await req(dbUrl('', tok), json('PATCH', m)); if (w.ok) nameMem = null;
  return { ok: w.ok, msg: w.ok ? '' : dbErr(w) };
}
