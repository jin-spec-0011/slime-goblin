// v2.113.0 👑 칭호 미션 — 칭호 이름에 맞는 미션을 달성하면 칭호를 얻는다 (에메랄드 뽑기는 폐지)
//   HOW: 100종 전체의 미션 문구 · MISSIONS: 지금 측정할 수 있는 미션 (1차) — goals = [Ⅰ, Ⅱ, Ⅲ 단계 달성 수치]
//   나머지는 '준비 중' (전투 중 세부 기록이 필요해 이후 업데이트에서 추가)
export const HOW = {
  r1: "누적 슬라임 박스 오픈 500회 달성",
  r2: "단일 박스 오픈에서 최고 등급 보상 획득",
  r3: "희귀 이상 등급 보상이 20회 연속 미출현",
  r4: "일반 등급 박스만 연속 10회 오픈 후 고급 이상 첫 획득",
  r5: "오늘의 퀘스트 누적 보상 상자 30회 수령",
  r6: "COIN 슬라임의 랜덤 피해 배율(× 0.5) 10회 연속 발동",
  r7: "소지한 박스 일괄 열기에서 전설 등급 보상 2개 이상 동시 획득",
  r8: "누적 박스 오픈 1,000회 달성",
  r9: "박스 오픈 누적 골드 획득량 100,000 달성",
  r10: "박스 일괄 열기 기능 누적 50회 사용",
  r11: "하루 동안 박스 50회 이상 오픈",
  r12: "연속 3회 희귀 등급 이상 보상 획득",
  r13: "누적 슬라임 박스 오픈 300회 달성",
  r14: "박스 오픈 시 레시피 조각 누적 100개 획득",
  r15: "전설 등급 박스 보상 누적 10회 획득",
  r16: "COIN 슬라임의 최대 배율(× 4) 크리티컬 누적 30회 발동",
  r17: "비밀 레시피 조각이 포함된 박스 누적 20회 오픈",
  r18: "전설 등급 슬라임 보물상자 누적 15회 오픈",
  r19: "랜덤 뽑기/박스에서 모든 종류의 보상(골드·탑 조각·레시피 조각·다이아) 각각 10회 이상 획득",
  r20: "이펙트 Skip 없이 박스 오픈 연출 끝까지 100회 감상",
  r21: "첫 박스 오픈에서 희귀 이상 등급 획득",
  r22: "일주일 동안 매일 전설 또는 희귀 등급 보상 1회 이상 획득",
  r23: "무한의 탑 보상으로 획득한 박스 누적 50회 오픈",
  r24: "1회 전투에서 COIN 슬라임만으로 보스 처치",
  r25: "박스 일괄 열기 10회 오픈 시 절반 이상 희귀 등급 이상 출현",
  r26: "온천 슬라임 조합 성공 및 봉인 해제 효과 30회 발동",
  r27: "누전 슬라임 조합 후 연쇄 감전으로 적 200마리 처치",
  r28: "연금술 실패작(U+Fe+C) 누적 30회 조합",
  r29: "화약통의 대폭발(주변 고블린 3마리 이상 2배 피해) 50회 발동",
  r30: "프라이팬 슬라임의 반사 피해로 적 50마리 처치",
  r31: "임플란트 슬라임 배치 상태에서 피해 없이 웨이브 클리어 10회",
  r32: "RAD 슬라임으로 붕괴 표식 최대치(6개) 폭발 30회 달성",
  r33: "RARE(Ra+Fe) 슬라임으로 보스 및 특수 적 50마리 처치",
  r34: "RAGE 슬라임 공격력 버프 최대치(+100%) 도달 20회",
  r35: "RAIL 슬라임의 관통 공격으로 한 번에 고블린 4마리 타격 50회",
  r36: "야광시계 슬라임으로 폭식 고블린 누적 30마리 처치",
  r37: "치약 슬라임의 상쾌한 코팅(받는 피해 -20% 및 봉인 해제) 40회 발동",
  r38: "연금술 실패작으로 라운드 클리어 추가 골드 누적 10,000 획득",
  r39: "ClCl(찰칵) 슬라임의 플래시로 한 번에 고블린 5마리 이상 기절 20회",
  r40: "SS(스스슥) 슬라임의 독 피해로 회피·무시 보유 적 30마리 처치",
  r41: "화약통 슬라임 누적 50회 조합",
  r42: "온천·치약·셰프 슬라임으로 아군 봉인 상태 누적 100회 해제",
  r43: "단일 전투에서 방사 속성 슬라임들로 붕괴 폭발 20회 이상 발동",
  r44: "RAIL 슬라임 누적 30회 조합",
  r45: "은박지 모자 슬라임으로 궁수 저격 반사(120%) 30회 성공",
  r46: "임플란트 슬라임으로 누적 체력 50,000 회복",
  r47: "한 판에 연금술 실패작 3마리 이상 동시 배치 후 클리어",
  r48: "누전 슬라임이 자해 피해로 체력 10% 이하가 된 상태로 라운드 승리 5회",
  r49: "비밀 레시피 도감 내 히든 조합 슬라임 15종 이상 발견",
  r50: "야광시계 슬라임의 주변 버프(공격 +20%)를 4방향 아군에게 모두 적용 10회",
  r51: "누전 슬라임 자해 누적 피해량 10,000 달성",
  r52: "아군 거점 체력 10% 이하 상태에서 보스 라운드 역전 클리어",
  r53: "거점 체력 1 남기고 챕터 최종 웨이브 클리어",
  r54: "한 덱에 COIN·연금술 실패작·누전 슬라임을 모두 편성해 승리",
  r55: "제한 시간 3초 이내를 남기고 보스 레이드 클리어",
  r56: "TiN 통조림의 무적 타이밍으로 보스 필살기 20회 방어",
  r57: "필드 위 슬라임 2마리 이하만 생존한 상태로 웨이브 돌파 10회",
  r58: "무한의 탑 10층 이상 연동 상향 난이도 챕터 5회 클리어",
  r59: "서로 다른 비밀 조합 슬라임 6종 이상을 한 필드에 배치 후 승리",
  r60: "매 라운드 슬라임 배치를 변경하며 챕터 노데스 클리어",
  r61: "FIN(엔딩) 슬라임의 체력 20% 이하 즉시 처형 100회 발동",
  r62: "무한의 탑 고층(30층 이상)에서 아군 전멸 직전 웨이브 클리어",
  r63: "화약통과 RAGE 슬라임을 인접 배치해 한 전투에서 폭발 30회 유발",
  r64: "방어력 0 슬라임(SONIC·누전·RAGE)만으로 챕터 클리어",
  r65: "주간 보스 레이드 마감 1시간 전 순위 상승 달성",
  r66: "OHOH(오호) 슬라임의 비밀 족보 인접 버프(+40%)를 4방향 동시 발동",
  r67: "UHUH(어허) 슬라임으로 빠른 고블린(기마 등) 돌진 50회 정지",
  r68: "3연패 후 덱 변경 없이 다음 도전에서 챕터 클리어",
  r69: "단일 속성 슬라임만 사용해 챕터 5 클리어",
  r70: "무강화 상태로 1~5챕터 전체 클리어 달성",
  r71: "보스가 거점 도달 직전(마지막 칸)에 처치 10회 달성",
  r72: "무한의 탑 50층 돌파 달성",
  r73: "탱커/방어형 슬라임 없이 공격형 슬라임만으로 보스 클리어",
  r74: "메가 강화 실패 또는 재도전 후 최종 강화 단계 도달",
  r75: "하루 퀘스트 100% 완료 및 누적 보상 상자 연속 7일 오픈",
  r76: "물 원소와 전기 원소 조합(누전 등) 누적 50회 실행",
  r77: "연금술 실패작(U+Fe+C) 첫 조합 성공",
  r78: "프라이팬 슬라임(Ti+불) 첫 조합 및 화상 100회 부여",
  r79: "임플란트(Ti+Ca)와 치약(F+Ca+O) 슬라임 동시 배치 10회",
  r80: "야광시계 슬라임(Ra+Ca) 첫 조합 성공",
  r81: "치약 슬라임 누적 33회 조합",
  r82: "RAGE 슬라임(Ra+불)으로 적 300마리 처치",
  r83: "ClCl(찰칵) 슬라임(Cl× 2) 누적 30회 조합",
  r84: "화약통(C+S+N+O) 첫 조합 성공",
  r85: "온천 슬라임(불+물+S) 첫 조합 성공",
  r86: "소지 박스가 0개인 상태에서 상점/퀘스트 화면 10회 방문",
  r87: "박스 오픈 후 골드만 연속 15회 획득",
  r88: "한 필드에 COIN 슬라임 4마리 이상 배치 후 클리어",
  r89: "RARE 슬라임(Ra+Fe) 첫 조합 성공",
  r90: "연금술 실패작이 공격으로 막타(적 처치) 10회 기록",
  r91: "누전 슬라임 3마리 이상 동시 배치 후 감전 연쇄 발동",
  r92: "은박지 모자와 프라이팬 슬라임 동시 배치로 반사 100회 달성",
  r93: "RAIL 슬라임 3마리를 일렬로 배치 후 라운드 클리어",
  r94: "챕터 3 클리어(보스 레이드 해금) 및 챕터 5 클리어(무한의 탑 해금) 달성",
  r95: "자정(00:00~02:00) 시간대에 슬라임 박스 오픈 10회",
  r96: "오늘의 퀘스트 누적 100개 완료",
  r97: "소지한 박스 10개 이상 모아 한 번에 일괄 열기 10회 실행",
  r98: "전체 슬라임 도감 수집률 80% 이상 달성",
  r99: "모든 랜덤 발동 효과(COIN·박스·크리티컬 등) 누적 1,000회 발동",
  r100: "박스 뽑기·비밀 레시피·무한의 탑·주간 레이드 주요 업적 모두 달성",
};
// stat: 'st.키' = 프로필 누적 기록 · 'use.키' = 슬라임 만든 횟수 · 그 밖의 이름은 statValue 의 파생 값
const M = (stat, goals, unit = '회') => ({ stat, goals, unit });
const FIRST = [1, 5, 10];
export const MISSIONS = {
  r1: M('st.boxes', [500, 1000, 1500]), r13: M('st.boxes', [300, 600, 900]), r8: M('st.boxes', [1000, 2000, 3000]),
  r5: M('st.qBox', [30, 60, 90]), r9: M('st.boxGold', [100000, 1000000, 10000000], '골드'),
  r10: M('st.boxBulk', [50, 100, 150]), r11: M('st.boxDayBest', [50, 75, 100]), r14: M('st.boxRp', [100, 200, 300], '개'),
  r15: M('st.boxLeg', [10, 20, 30]), r18: M('st.boxLeg', [15, 30, 45]),
  // v2.114.0 2차: 박스 연속 기록 · 슬라임별 처치 · 클리어 시 필드 구성
  r2: M('st.boxLeg', [1, 5, 10]), r7: M('st.legMax', [2, 3, 4], '개'), r12: M('st.rareRunBest', [3, 4, 5], '연속'), r3: M('st.dryBest', [20, 30, 40], '연속'),
  r87: M('st.goldRunBest', [15, 20, 25], '연속'), r19: M('kindMin', [10, 20, 30]), r95: M('st.boxNight', [10, 20, 30]), r97: M('st.bulk10', [10, 20, 30]),
  r82: M('kk.RAGE', [300, 600, 900], '마리'), r27: M('kk.LEAK', [200, 400, 600], '마리'), r90: M('kk.ALCH', [10, 30, 50], '마리'),
  r33: M('ek.RARE', [50, 100, 150], '마리'), r36: M('gk.GLOW', [30, 60, 90], '마리'), r40: M('kk.SS', [30, 60, 90], '마리'),
  r47: M('st.winAlch3', FIRST), r54: M('st.winTrio', FIRST), r59: M('st.winJoke6', FIRST), r88: M('st.winCoin4', FIRST),
  r79: M('st.winDent', [10, 20, 30]), r53: M('st.winEdge', [1, 3, 5]),
  // v2.114.1 3차: 전투 중 효과 발동 카운터
  r29: M('ct.powder3', [50, 100, 150]), r61: M('ct.exec', [100, 200, 300]), r67: M('ct.stop', [50, 100, 150]), r51: M('ct.leakSelf', [10000, 30000, 60000], '피해'),
  r56: M('ct.canBoss', [20, 40, 60]), r45: M('ct.foilRanged', [30, 60, 90]), r26: M('ct.unsealOnsen', [30, 60, 90]), r37: M('ct.unsealPaste', [40, 80, 120]),
  r42: M('ct.unseal', [100, 200, 300]), r39: M('ct.flash5', [20, 40, 60]), r46: M('ct.healTooth', [50000, 100000, 150000], '회복'),
  r71: M('ct.lastCell', [10, 20, 30]), r30: M('kk.R_TIPAN', [50, 100, 150], '마리'),
  // v2.115.2 4차
  r17: M('st.kRp', [20, 40, 60]), r4: M('st.norm10', [1, 3, 5]), r25: M('st.bulkRare', [1, 5, 10]), r20: M('st.boxWatch', [100, 200, 300]),
  r16: M('ct.coin4', [30, 60, 90]), r99: M('randomTotal', [1000, 2000, 3000]), r34: M('ct.rageMax', [20, 40, 60]), r35: M('ct.rail4', [50, 100, 150]),
  r78: M('ct.panBurn', [100, 200, 300]), r32: M('ct.decayMax', [30, 60, 90]), r43: M('ct.decay20', [1, 3, 5], '판'), r38: M('ct.alchGold', [10000, 30000, 60000], '골드'),
  r57: M('ct.few2', [10, 20, 30]), r31: M('ct.toothClean', [10, 20, 30]), r48: M('ct.leakLow', [5, 10, 15]), r55: M('st.raid3', [1, 3, 5]),
  // v2.118.0 5차
  r22: M('st.rareDaysBest', [7, 14, 21], '일'), r24: M('st.winCoinOnly', FIRST), r68: M('st.revenge', [1, 3, 5]), r69: M('st.winMono5', FIRST), r92: M('ct.reflectBoth', [100, 200, 300]),
  r52: M('st.winLow', [1, 3, 5]), r64: M('st.winDef0', [1, 3, 5]), r91: M('st.winLeak3', [1, 5, 10]), r93: M('st.winRail3', [1, 5, 10]),
  r28: M('use.ALCH', [30, 60, 90]), r41: M('use.POWDER', [50, 100, 150]), r44: M('use.RAIL', [30, 60, 90]),
  r81: M('use.PASTE', [33, 66, 99]), r83: M('use.CLCL', [30, 60, 90]), r76: M('use.LEAK', [50, 100, 150]),
  r77: M('use.ALCH', FIRST), r80: M('use.GLOW', FIRST), r84: M('use.POWDER', FIRST), r85: M('use.ONSEN', FIRST), r89: M('use.RARE', FIRST),
  r72: M('tower', [50, 75, 100], '층'), r94: M('chapters', [5, 8, 10], '개'), r98: M('codexPct', [80, 90, 100], '%'),
  r49: M('recipes', [15, 20, 25], '종'), r74: M('megaUp', [6, 8, 10], '단계'), r96: M('qTotal', [100, 200, 300], '개'),
};
// 환생 회차마다 +1 누적하는 칭호 (챕터 10 · 탑 50층 · 탑 100층): 단계 = min(3, 누적 횟수)
export const CYCLE_TITLES = ['ch10', 't50', 't100'];
export const ST_KEYS = ['boxes', 'boxBulk', 'boxGold', 'boxRp', 'boxLeg', 'qBox', 'boxDayBest',
  'legMax', 'rareRun', 'rareRunBest', 'dry', 'dryBest', 'goldRun', 'goldRunBest', 'kGold', 'kFrag', 'kRp', 'kDia', 'boxNight', 'bulk10',
  'winAlch3', 'winTrio', 'winJoke6', 'winCoin4', 'winDent', 'winEdge',
  'norm', 'norm10', 'bulkRare', 'boxWatch', 'raid3', 'winLow', 'winDef0', 'winLeak3', 'winRail3',
  'rareDayLast', 'rareDays', 'rareDaysBest', 'winCoinOnly', 'winMono5', 'lossRun', 'lossSig', 'revenge'];
const MAP_KEYS = ['kk', 'ek', 'gk', 'ct'], MAP_MAX = 80;
const CT_KEYS = new Set(['lastCell', 'powder3', 'exec', 'stop', 'leakSelf', 'canBoss', 'foilRanged', 'unseal', 'unsealOnsen', 'unsealPaste', 'flash5', 'healTooth',
  'coinRoll', 'coin4', 'rageMax', 'rail4', 'panBurn', 'decayMax', 'decay20', 'alchGold', 'few2', 'toothClean', 'leakLow', 'reflectBoth']);
const KILL_KEYS = new Set(['RAGE', 'LEAK', 'ALCH', 'RARE', 'GLOW', 'SS', 'R_TIPAN']);   // 미션에 쓰는 슬라임만 저장 (저장 용량 절약)
const cleanMap = m => { const o = {}; if (m && typeof m === 'object' && !Array.isArray(m)) for (const [k, v] of Object.entries(m)) { const n = Math.floor(+v); if (/^[\w+-]{1,16}$/.test(k) && n > 0 && Object.keys(o).length < MAP_MAX) o[k] = Math.min(1e9, n); } return o; };
export function sanitizeSt(st) {
  const o = {}; if (st && typeof st === 'object') for (const k of ST_KEYS) o[k] = Math.max(0, Math.min(1e12, Math.floor(+st[k] || 0)));
  else for (const k of ST_KEYS) o[k] = 0;
  const d = st && typeof st === 'object' && st.day && typeof st.day === 'object' ? st.day : null;
  for (const k of MAP_KEYS) o[k] = cleanMap(st && st[k]);
  o.day = d ? { d: String(d.d || '').slice(0, 12), n: Math.max(0, Math.min(1e9, Math.floor(+d.n || 0))) } : { d: '', n: 0 };
  return o;
}
// 박스 n개를 열었을 때 기록 (day = envDay 문자열 · legend = 전설 등급 보상 수 · gold/rp = 얻은 양)
export function recordBoxes(p, n, { day = '', bulk = false, gold = 0, rp = 0, legend = 0, kinds = [], hour = 12, pre = 0 } = {}) {
  p.st = sanitizeSt(p.st); const s = p.st;
  s.boxes += n; if (bulk) s.boxBulk += 1; s.boxGold += Math.max(0, gold | 0); s.boxRp += Math.max(0, rp | 0); s.boxLeg += Math.max(0, legend | 0);
  if (s.day.d !== String(day)) s.day = { d: String(day), n: 0 };
  s.day.n += n; s.boxDayBest = Math.max(s.boxDayBest, s.day.n);
  // 2차: kinds = 열린 순서대로 { kind, w } — 연속 기록 · 종류별 횟수
  s.legMax = Math.max(s.legMax, legend | 0);
  for (const r of kinds) {
    const rare = r.w <= 5;   // 희귀 이상 = 확률 5% 이하 보상
    s.rareRun = rare ? s.rareRun + 1 : 0; s.rareRunBest = Math.max(s.rareRunBest, s.rareRun);
    s.dry = rare ? 0 : s.dry + 1; s.dryBest = Math.max(s.dryBest, s.dry);
    if (r.w > 12) s.norm++; else { if (s.norm >= 10) s.norm10++; s.norm = 0; }   // 일반 등급 연속 → 고급 이상 첫 획득
    s.goldRun = r.kind === 'gold' ? s.goldRun + 1 : 0; s.goldRunBest = Math.max(s.goldRunBest, s.goldRun);
    if (r.kind === 'gold') s.kGold++; else if (r.kind === 'frag') s.kFrag++; else if (r.kind === 'rpiece') s.kRp++; else if (r.kind === 'crystals') s.kDia++;
  }
  if (kinds.length >= 10 && kinds.filter(r => r.w <= 5).length * 2 >= kinds.length) s.bulkRare += 1;
  if (hour >= 0 && hour < 2) s.boxNight += n;
  // 5차: 희귀 이상 보상을 받은 날이 연속 며칠인지 (envDay 기준)
  const dn = Math.floor(+day);
  if (dn > 0 && kinds.some(r => r.w <= 5) && s.rareDayLast !== dn) { s.rareDays = s.rareDayLast === dn - 1 ? s.rareDays + 1 : 1; s.rareDayLast = dn; s.rareDaysBest = Math.max(s.rareDaysBest, s.rareDays); }
  if (bulk && pre >= 10) s.bulk10 += 1;
}
// 판 끝에 슬라임별 처치 기록(g.cs)을 합산
export function mergeCombat(p, cs) {
  if (!cs || typeof cs !== 'object') return;
  p.st = sanitizeSt(p.st);
  cs = { ...cs, ct: { ...(cs.ct || {}), decay20: (cs.ct && cs.ct.decayBurst >= 20) ? 1 : 0 } };   // 한 판에 붕괴 폭발 20회 이상
  for (const k of MAP_KEYS) { const add = cleanMap(cs[k]); for (const key of Object.keys(add)) if (!(k === 'ct' ? CT_KEYS : KILL_KEYS).has(key)) delete add[key]; for (const [key, v] of Object.entries(add)) { if (!(key in p.st[k]) && Object.keys(p.st[k]).length >= MAP_MAX) continue; p.st[k][key] = Math.min(1e9, (p.st[k][key] || 0) + v); } }
}
// 챕터 도전 결과 기록 (연패 → 같은 덱으로 재도전 승리). sig = 덱 구성 해시
export function recordTry(p, won, sig = 0) {
  p.st = sanitizeSt(p.st); const s = p.st, h = Math.floor(+sig) || 0;
  if (!won) { if (s.lossSig === h && s.lossRun > 0) s.lossRun++; else { s.lossSig = h; s.lossRun = 1; } return; }
  if (s.lossRun >= 3 && s.lossSig === h) s.revenge++;
  s.lossRun = 0; s.lossSig = 0;
}
// 챕터 클리어 시 필드 구성 기록: cells = 3차원 배열(g.cells), baseHp = 남은 거점 체력
export function recordWin(p, cells, baseHp, baseMax = 0, chapter = 0) {
  p.st = sanitizeSt(p.st); const s = p.st, cnt = {}, jokes = new Set();
  for (const f of cells || []) for (const row of f || []) for (const c of row || []) if (c && c.key) { cnt[c.key] = (cnt[c.key] || 0) + 1; if (c.kind === 'joke') jokes.add(c.key); }
  if ((cnt.ALCH | 0) >= 3) s.winAlch3++;
  if (cnt.COIN && cnt.ALCH && cnt.LEAK) s.winTrio++;
  if (jokes.size >= 6) s.winJoke6++;
  if ((cnt.COIN | 0) >= 4) s.winCoin4++;
  if (cnt.TITOOTH && cnt.PASTE) s.winDent++;
  if (baseHp > 0 && Math.ceil(baseHp) <= 1) s.winEdge++;
  if (baseHp > 0 && baseMax > 0 && baseHp <= baseMax * 0.1) s.winLow++;
  const keys = Object.keys(cnt); if (keys.length && keys.every(k => k === 'SONIC' || k === 'LEAK' || k === 'RAGE')) s.winDef0++;
  if ((cnt.LEAK | 0) >= 3) s.winLeak3++;
  if (keys.length && keys.every(k => k === 'COIN')) s.winCoinOnly++;
  if (chapter === 5) { const at = new Set(); let multi = false, any = false; for (const f of cells || []) for (const row of f || []) for (const c of row || []) if (c && c.key) { any = true; if ((c.attrs || []).length !== 1) multi = true; else at.add(c.attrs[0]); } if (any && !multi && at.size === 1) s.winMono5++; }
  for (const f of cells || []) for (const row of f || []) for (let x = 0; x + 2 < (row || []).length; x++) if (row[x]?.key === 'RAIL' && row[x + 1]?.key === 'RAIL' && row[x + 2]?.key === 'RAIL') { s.winRail3++; return; }
}
export function statValue(p, stat, ctx = {}) {
  if (stat.startsWith('st.')) return (sanitizeSt(p.st)[stat.slice(3)]) | 0;
  if (/^(kk|ek|gk|ct)\./.test(stat)) return (sanitizeSt(p.st)[stat.slice(0, 2)][stat.slice(3)]) | 0;
  if (stat.startsWith('use.')) return (p.use && p.use[stat.slice(4)]) | 0;
  switch (stat) {
    case 'randomTotal': { const t = sanitizeSt(p.st); return (t.ct.coinRoll | 0) + t.boxes; }
    case 'kindMin': { const t = sanitizeSt(p.st); return Math.min(t.kGold, t.kFrag, t.kRp, t.kDia); }
    case 'tower': return p.towerBest | 0;
    case 'chapters': return ctx.chapters | 0;
    case 'codexPct': return ctx.codexPct | 0;
    case 'recipes': return Array.isArray(p.recipes) ? p.recipes.length : 0;
    case 'megaUp': return p.megaUp | 0;
    case 'qTotal': return ctx.qTotal | 0;
    default: return 0;
  }
}
export const missionLv = (m, v) => m.goals.reduce((a, g) => a + (v >= g ? 1 : 0), 0);
// 미션 달성 검사 → 새로 얻거나 오른 칭호 목록 [{ id, lv, prev }] (단계는 내려가지 않음)
export function checkTitleMissions(p, ctx, titleLv, setLv) {
  const out = [];
  for (const [id, m] of Object.entries(MISSIONS)) {
    const lv = missionLv(m, statValue(p, m.stat, ctx)), prev = titleLv(p, id);
    if (lv > prev) { setLv(p, id, lv); out.push({ id, lv, prev }); }
  }
  return out;
}

// v2.115.1 비밀 슬라임이 걸린 미션: 그 슬라임의 레시피를 알기 전에는 미션 내용(조합식 · 이름)을 숨긴다
export const SECRET_OF = {
  r28: 'ALCH', r77: 'ALCH', r90: 'ALCH', r47: 'ALCH', r41: 'POWDER', r84: 'POWDER', r29: 'POWDER', r44: 'RAIL', r81: 'PASTE', r37: 'PASTE',
  r42: 'ONSEN', r83: 'CLCL', r39: 'CLCL', r76: 'LEAK', r27: 'LEAK', r51: 'LEAK', r80: 'GLOW', r36: 'GLOW', r85: 'ONSEN', r26: 'ONSEN',
  r89: 'RARE', r33: 'RARE', r82: 'RAGE', r40: 'SS', r30: 'TIPAN', r45: 'TIFOIL', r46: 'TITOOTH', r79: 'TITOOTH', r56: 'TINCAN',
  r61: 'FIN', r67: 'UHUH', r88: 'COIN', r54: 'COIN', r16: 'COIN', r34: 'RAGE', r35: 'RAIL', r78: 'TIPAN', r32: 'RAD', r43: 'RAD', r38: 'ALCH', r31: 'TITOOTH', r48: 'LEAK', r91: 'LEAK', r93: 'RAIL', r64: 'RAGE',
};
export const isSecretHidden = (id, recipes) => { const k = SECRET_OF[id]; return !!k && Array.isArray(recipes) && !recipes.includes(k); };
