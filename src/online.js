// 온라인 기능: 닉네임 계정 + 무한의 탑 랭킹 (Firebase Auth / Realtime Database REST)
// - SDK 없이 fetch만 사용 (PWA 용량 증가 없음)
// - 진행 데이터(골드·강화 등)는 기본적으로 기기 저장. 클라우드 저장(v2.27.0)은 saves/{uid}에 본인만 읽기/쓰기
// - 네트워크 실패는 예외 대신 { ok:false, msg } 로 돌려준다 (게임은 오프라인으로 계속)
// DOM 의존 없음: Node 테스트에서 순수 함수 검증 가능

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
    .map(([uid, v]) => ({ uid, nick: v.nick, floor: v.floor, at: v.at || 0, stones: typeof v.stones === 'number' && v.stones > 0 ? Math.floor(v.stones) : 0, score: typeof v.score === 'number' ? v.score : rankScore(v.floor, v.at || 0) }))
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
export async function submitFloor(acc, floor, stones = 0) {
  if (!acc || !(floor >= 1)) return { ok: false, msg: '등록할 기록이 없습니다.' };
  if (floor <= (acc.submitted || 0)) return { ok: true, account: acc, skipped: true };
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account;
  const cur = await req(dbUrl(`ranking/${a.uid}`));
  if (cur.ok && typeof cur.body?.floor === 'number' && cur.body.floor >= floor) return { ok: true, account: { ...a, submitted: cur.body.floor }, skipped: true };
  const body = { nick: a.nick, floor: Math.floor(floor), at: { '.sv': 'timestamp' }, score: rankScore(Math.floor(floor), Date.now()) };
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

// ---------- 보상 코드 (쿠폰) ----------
// 서버 구조: codes/{CODE} = { gold, crystals, stones, maxUses(0=무제한), used, expires(ms, 0=없음), active, memo, created }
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
export const rewardOf = c => ({ gold: Math.max(0, Math.floor(+c?.gold || 0)), crystals: Math.max(0, Math.floor(+c?.crystals || 0)), stones: Math.max(0, Math.floor(+c?.stones || 0)) });
export const rewardText = r => [r.gold ? `💰 골드 ${r.gold.toLocaleString()}` : '', r.crystals ? `💎 원소 결정 ${r.crystals}` : '', r.stones ? `🔮 현자의 돌 ${r.stones}` : ''].filter(Boolean).join(' · ') || '보상 없음';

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
export const statsOf = p => ({
  gold: Math.max(0, Math.floor(+p?.gold || 0)), crystals: Math.max(0, Math.floor(+p?.crystals || 0)),
  stones: Math.max(0, Math.floor(+p?.stones || 0)), towerBest: Math.max(0, Math.floor(+p?.towerBest || 0)),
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
// 운영자: 전체 플레이어 목록 (닉네임·가입일·보유 현황)
export async function listPlayers(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const r = await req(dbUrl('users', t.account.idToken));
  if (!r.ok) return { ok: false, msg: dbErr(r), account: t.account };
  const list = Object.entries(r.body || {}).map(([uid, u]) => ({ uid, nick: u?.nick || '?', joined: u?.joined || 0, stats: u?.stats || null }));
  return { ok: true, list, account: t.account };
}
// 운영자 계정: 랭킹에서 내 기록 내리기 (운영자 기록은 다른 플레이어에게 보이지 않음)
export async function hideFromRanking(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const w = await req(dbUrl(`ranking/${t.account.uid}`, t.account.idToken), { method: 'DELETE' });
  if (w.ok) rankMem = null;
  return { ok: w.ok, account: t.account, msg: w.ok ? '' : dbErr(w) };
}

// ---------- 클라우드 저장 (v2.27.0) ----------
// saves/{uid} = { v:1, data:"<진행 키 JSON 문자열>", at(서버 시각), ver, sum:{gold,crystals,stones,towerBest,chapter} }
// 본인만 읽기/쓰기. data를 문자열로 저장하는 이유: Firebase 키 제약('.' 금지) 회피 + 규칙에서 길이 상한 검사
export const CLOUD_LINK_KEY = 'esd.cloudLink';      // 이 기기가 클라우드와 연결된 계정·마지막 동기화 시각 { uid, at }
export const CLOUD_MAX = 200000;                    // data 문자열 최대 길이 (규칙과 동일)
export const CLOUD_AUTO_MS = 5 * 60 * 1000;         // 자동 백업 최소 간격 5분 (무료 한도 절약)
const CLOUD_EXACT = ['esd.profile.v1', 'esd.unlockedChapter', 'esd.bestRound', 'esd.jokes', 'esd.savedGame', 'esd.storySeen'];
// 진행 데이터 키만 올린다 (계정·랭킹 캐시·소리·도움말 표시 여부 등 기기 설정은 제외)
export const cloudKeyOk = k => typeof k === 'string' && (CLOUD_EXACT.includes(k) || /^esd\.best\.\d{1,3}$/.test(k));
const num0 = v => Math.max(0, Math.floor(+v || 0));
export function saveSummary(profile, chapter) {
  return { gold: num0(profile?.gold), crystals: num0(profile?.crystals), stones: num0(profile?.stones), towerBest: num0(profile?.towerBest), chapter: num0(chapter) };
}
// 진행 키 묶기: 허용 키 + 비어 있지 않은 문자열만. 너무 크면 일시정지 저장본부터 뺀다
export function packSave(entries, sum, ver = '') {
  const keep = {};
  for (const [k, v] of Object.entries(entries || {})) if (cloudKeyOk(k) && typeof v === 'string' && v !== '') keep[k] = v;
  if (!keep['esd.profile.v1']) return { ok: false, msg: '저장할 진행 데이터가 없습니다.' };
  let data = JSON.stringify(keep), dropped = false;
  if (data.length > CLOUD_MAX && keep['esd.savedGame']) { delete keep['esd.savedGame']; data = JSON.stringify(keep); dropped = true; }
  if (data.length > CLOUD_MAX) return { ok: false, msg: '진행 데이터가 너무 커서 올릴 수 없습니다.' };
  return { ok: true, dropped, body: { v: 1, data, ver: String(ver).slice(0, 20), sum: saveSummary(sum, sum?.chapter) } };
}
// 서버 응답 -> { at, ver, sum, entries } (손상·형식 불일치면 null)
export function parseSave(body) {
  if (!body || typeof body !== 'object' || body.v !== 1 || typeof body.data !== 'string') return null;
  let raw; try { raw = JSON.parse(body.data); } catch { return null; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const entries = {};
  for (const [k, v] of Object.entries(raw)) if (cloudKeyOk(k) && typeof v === 'string') entries[k] = v;
  if (!entries['esd.profile.v1']) return null;
  try { const p = JSON.parse(entries['esd.profile.v1']); if (!p || p.v !== 1) return null; } catch { return null; }
  return { at: typeof body.at === 'number' ? body.at : 0, ver: typeof body.ver === 'string' ? body.ver : '', sum: saveSummary(body.sum, body.sum?.chapter), entries };
}
export function loadCloudLink(storage) {
  try { const l = JSON.parse(storage?.getItem(CLOUD_LINK_KEY) || 'null'); return l && typeof l.uid === 'string' && typeof l.at === 'number' ? l : null; } catch { return null; }
}
export function saveCloudLink(storage, uid, at) { try { storage?.setItem(CLOUD_LINK_KEY, JSON.stringify({ uid, at })); } catch { /* 무시 */ } }

// 클라우드 저장본 전체 (없으면 save: null)
export async function fetchSave(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const r = await req(dbUrl(`saves/${t.account.uid}`, t.account.idToken));
  if (!r.ok) return { ok: false, msg: dbErr(r), account: t.account };
  if (r.body === null) return { ok: true, save: null, account: t.account };
  const save = parseSave(r.body);
  if (!save) return { ok: false, msg: '클라우드 저장본이 손상되었습니다.', account: t.account, corrupt: true };
  return { ok: true, save, account: t.account };
}
// 저장 시각만 (자동 백업 전 다른 기기 저장 여부 확인용, 작은 요청)
export async function fetchSaveAt(acc) {
  const t = await freshToken(acc); if (!t.ok) return t;
  const r = await req(dbUrl(`saves/${t.account.uid}/at`, t.account.idToken));
  if (!r.ok) return { ok: false, msg: dbErr(r), account: t.account };
  return { ok: true, at: typeof r.body === 'number' ? r.body : 0, account: t.account };
}
// 업로드 (덮어쓰기). 성공 시 서버 시각 at을 돌려준다
export async function uploadSave(acc, entries, sum, ver) {
  const pk = packSave(entries, sum, ver); if (!pk.ok) return pk;
  const t = await freshToken(acc); if (!t.ok) return t;
  const a = t.account;
  const w = await req(dbUrl(`saves/${a.uid}`, a.idToken), json('PUT', { ...pk.body, at: { '.sv': 'timestamp' } }));
  if (!w.ok) return { ok: false, msg: dbErr(w), account: a };
  let at = typeof w.body?.at === 'number' ? w.body.at : 0;
  if (!at) { const r = await req(dbUrl(`saves/${a.uid}/at`, a.idToken)); at = typeof r.body === 'number' ? r.body : Date.now(); }
  return { ok: true, at, dropped: pk.dropped, account: a };
}
