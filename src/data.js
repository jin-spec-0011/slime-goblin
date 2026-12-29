// 모든 밸런스 수치는 이 파일에서만 조정한다.
export const CFG = {
  W: 5, H: 5, D: 1,            // 판 가로·세로, 층 수(판 통합으로 1층)
  CAP: 25,                      // 배치 상한 (판 칸 수, 층마다)
  FLOORS: 3,                    // 다층 전장 (v2.26.0): 1F·2F·3F, 보이는 층만 전투
  FLOOR_CD: 3,                  // 층 전환 쿨타임(틱 = 초)
  FLOOR_REST_HEAL: 0.05,        // 쉬는 층 슬라임·메가 초당 최대 체력 회복 비율
  TICK_MS: 1000,                // 1틱 = 1초: 고블린 1칸 이동 / 1마리 출발
  DROP_EVERY: 4,                // 슬라임 카드 지급 주기(틱) = 4초 (지급 속도 강화로 최대 1초, v2.144.0)
  QUEUE_MAX: 10,                // 덱(손패) 최대 장수
  BASE_HP: 20,
  MAX_LV: 5,
  LV_STEP: 0.6,                 // 능력치 = 기본 x (1 + 0.6 x (Lv-1))
  ROUNDS: 10,
  FIRST_PREP: 24,               // 게임 시작 준비 틱(초)
  PREP_TICKS: 12,               // 라운드 사이 준비 틱(초)
  START_SLIMES: 6,
  AUTO_FIELD: true,             // 지급 슬라임을 필드 빈칸에 랜덤 배치, 필드가 가득 차면 같은 원소에 자동 겹치기 (덱에 쌓지 않음)
  ROUND_BONUS_SLIMES: 3,
  CATALYST_START: 2,
  HP_GROWTH: 1.03,              // 라운드별 고블린 HP 성장
  ATK_GROWTH: 0.08,
  COMPOUND_MUL: 1.5,
  COMBO_BUFF: 2,                // v2.182.0 화학 · 속성 조합(과 그 메가) 공격 · 체력 추가 배율 (v2.180.0 1.5): 챕터 · 레이드 · 탑 공통
  COMBO_GUARD: 0.25,            // v2.182.0 화학 · 속성 조합(과 그 메가)이 받는 피해 감소
  COMBO_BUFF_RAID_AT: Date.parse('2026-12-28T05:00:00+09:00'),   // 레이드는 다음 주차부터 (진행 중인 주의 순위 공정성)
  MIXTURE_MUL: 0.7,
  FUSION_MUL: 1.3,
  DECAY_STACK: 0.25,            // v2.63.0 라듐 붕괴: 표식 1개당 폭발 피해 +25%
  DECAY_SPLASH: 0.6,            // v2.63.0 붕괴 폭발: 앞뒤 1칸 고블린에게 60%
  JOKE_MUL: 1.4,                // 비밀 족보(말장난) 슬라임 능력치 배율              // 속성 합성 슬라임 능력치 배율
  WEAK_MUL: 1.5,                // 고블린 약점 속성 피해 배율
  RESIST_MUL: 0.5,              // 고블린 내성 속성 피해 배율
  TRAP_FATIGUE_AFTER: 30,       // 포획 피로 시작(갇힌 초): 교착 해소용이므로 늦게
  TRAP_FATIGUE_STEP: 0.005,     // 포획 피로: 매초 최대 체력의 0.5%씩 누적 증가
  MEGA_ROUND: 1,                // 메가 가능 라운드 (v2.20.0: 5 → 1, 챕터 1라운드부터)
  TOWER_GROWTH: 1.14,           // 무한의 탑: 층마다 고블린 체력 x1.14
  TOWER_GEM_REPEAT_EVERY: 25,   // v2.125.0 이미 도달한 층의 💎: 이 층수마다 1개 (신기록 층은 5층마다 1개 그대로)
  TOWER_GEM_REPEAT_DAILY: 20,   // v2.125.0 이미 도달한 층에서 받는 💎 하루 한도
  TOWER_STEEP_FROM: 100,        // v2.122.0 100층 이후 더 가파르게: 101층부터 층마다 x1.16
  TOWER_GROWTH_STEEP: 1.16,
  TOWER_ATK_EXP: 0.42,          // v2.42.0 탑 고블린 공격 성장 = 체력 성장^0.42 (기존 0.5 → 50층 이상 슬라임이 한 대에 녹던 문제 완화)
  TOWER_GOLD_GROWTH: 1.1,       // 무한의 탑: 층마다 골드 x1.1
  TOWER_PREP: 6,
  TOWER_REST_EVERY: 20,         // v2.31.0: 무한의 탑 20층마다 쉼터 (고블린 없음)
  TOWER_REST_TICKS: 60,         // 쉼터 시간(게임 초) · [시작]으로 바로 출발
  TOWER_REST_HEAL: 0.3,
  RAID_HP_MUL: { king: 0.35, giant: 5, glutton: 0.13, shield: 0.4 },   // 보스 레이드 체력 배율 (v2.35.0 돌파 방식에 맞춰 재조정: 포획 피로 없이 화력으로 깎음)
  RAID_TANK_HARM: false, RAID_TANK_RANGE: 'all', RAID_TANK_HP: 1e12, RAID_TANK_MOVE_EVERY: 2, RAID_TANK_STOMP: 1.2, RAID_TANK_SLAM_EVERY: 6, RAID_TANK_SLAM: 3, RAID_TANK_ZX: 1, RAID_TANK_ZY: 1,   // v2.89.0 탱커 레이드: 3×3 전장 (1,1)~(3,3) · 죽지 않는 보스 · 4초마다 전장 전체 강타
  // v2.189.0 레이드 보스 체력 = 탱커 레이드 1등 기준: hp[보스] × (내 탱커 딜 ÷ 1등 탱커 딜)^exp. 1등이 약 60초에 잡고, 딜이 낮을수록 체력이 덜 줄어 강한 순서대로 점수가 높다
  // low 아래(초보)는 딜에 비례해 더 줄어 누구나 비슷한 비율까지 깎을 수 있다 · dps = 1등 강화의 자동 플레이 탱커 딜(초당) · hp = 실제 1등이 자동 플레이보다 1.5배 강한 것을 반영 (2026-12-21 주차, 판당 6,353점). 탱커 주간이 끝나면 새 1등 점수로 다시 맞춘다
  RAID_TOP: { dps: 3272000, exp: 0.7, low: 34000, hp: { king: 20700000, giant: 28700000, glutton: 21000000 } },
  HEALCUT: 0.5, PLATE_DUR: 1, GAMMA_EVERY: 3, GAMMA_RANGE: 2,   // v2.146.0 재생 차단 회복 −50% · 은도금 지속 +1초(중첩 없음) · 감마 관통 3번째 공격마다 뒤 2칸
  PCT_BOSS: 0.25, PCT_CAP: 12, IGNITE_MUL: 1.5, CONDUCT_MAX: 1.5,   // v2.137.0 수은 비율 피해(보스 ×0.25 · 틱 상한 공격×12) · 인 발화(독+화상 시 화상 피해 ×1.5 추가) · 구리 전도 증폭(이웃 연쇄 위력 상한 +150%)
  RAID_TANK_REF: 650000, RAID_TANK_DIV: 1000,   // (v2.141.0부터 점수는 season.js tankScore: √피해 ÷ 5. 이 값은 쓰지 않음)
  RAID_TIME: 180,               // 제한 시간(게임 초)
  RAID_PER_DAY: 3,              // 하루 도전 횟수 (매일 05:00 한국 시간 초기화 · season.js raidDay)
  RAID_SCALE_HP: { king: 0.8, giant: 0.75, glutton: 0.6, shield: 0.7 },   // v2.33.0 보스별: 플레이어 전투력 비율^지수 만큼 체력 증가 (v2.31.1 왕 · 오우거 0.6)
  RAID_SCALE_SPD: 0.25,         // 전투력 비율^0.25 만큼 공격 속도 증가 (최대 RAID_SPD_MAX배)
  RAID_SPD_MAX: 2.5,
  RAID_RAGE: [0.5, 0.25],       // v2.33.0 분노: 체력 50% · 25% 이하에서 이동 · 공격 속도 단계 상승
  RAID_RAGE_MUL: 1.5,           // 분노 1단계마다 ×1.5
  RAID_HOLD: 3,                 // v2.35.0 레이드 보스 돌파: 슬라임 칸에 최대 3초만 붙잡힌 뒤 빠져나감 (0 = 예전처럼 계속 갇힘)
  RAID_FATIGUE: 0.2,            // 레이드 보스 포획 피로 배율 (고블린 왕 1 → 0.2, 오우거 · 폭식과 같음)
  RAID_KING_REGEN: 0.01,        // 레이드 고블린 왕 2초마다 회복 8% → 1% (회복이 화력을 이기면 체력 보정이 무의미)
  RAID_KING_EVERY: 25, RAID_KING_GUARDS: 3, RAID_KING_GUARD: 'normal', RAID_KING_HEAL: 0.05,   // 왕: 25초마다 호위병 3마리 + 체력 5% 회복
  RAID_OGRE_EVERY: 15, RAID_OGRE_SEAL: 3, RAID_OGRE_SPLASH: 0.5,   // 오우거: 15초마다 3×3 지진 (공격력 ×0.5 피해 + 3초 기절)
  RAID_GLUTTON_EAT: 2, RAID_GLUTTON_HEAL: 0.02,                    // 폭식: Lv2 이하를 먹음, 한 입마다 체력 2% 회복 (v2.35.0 돌파로 칸을 더 많이 지나가므로 하향)
  GOLD_SCALE: 0.3,              // 골드 획득 전체 배율 (성장 속도 조절)                // 무한의 탑: 층 사이 준비(초)                // 메가 슬라임 조합 가능 라운드 (이 라운드부터)
  MEGA_MUL: 1.2,
  MEGA_ATK: 2.4,
  SPAWN_PER_TICK: 3,            // 1초에 입장하는 고블린 수 (v2.7.0: 1 -> 3)
  PIT_SPLIT: true,              // v2.100.0 한 칸에 고블린 2마리가 있으면 슬라임 공격 · 고블린 반격을 반반으로 나눔
  PIT_M_SHARE: true,           // 측정용: true면 메가층 고블린도 칸의 슬라임과 싸움 (기본 false = 메가만 상대)
  PIT_MEGA: 0,                  // v2.99.0 구덩이 메가층: 메가 구역 칸 중 입구에서 N칸까지 추가로 1마리씩 더 붙잡음 (0 = 꺼짐)
  // v2.147.0 ⚡ 촉매 도핑 (탑 전용): 촉매를 써서 SEC초 동안 공격 횟수 ×HITS · 칸당 구덩이 ×PIT · 메가 대상 ×PIT · 고블린 반격 ×GUARD
  DOPE_COST: 15, DOPE_SEC: 20, DOPE_HITS: 3, DOPE_PIT: 2, DOPE_GUARD: 0.5, DOPE_BASE_PCT: 0.05,   // DOPE_BASE_PCT: v2.153.0 도핑 1회당 줄어드는 최대 거점 체력 비율
 
  PIT_CAP: 1,                   // 한 칸 구덩이에 동시에 빠질 수 있는 고블린 수 (기본 1 · 구덩이 고도화 측정용)
  SURFACE_CAP: 3,               // 한 칸에 나란히 걸을 수 있는 고블린 수 (2칸 크기는 칸 하나를 다 차지)
  SPAWN_COUNT_MUL: 2,           // 라운드 고블린 물량 배율 (오우거·보스 제외, 진행 단계 4부터)
  TOWER_KING_HP: 5, TOWER_KING_ATK: 2,   // 무한의 탑 중간 보스(고블린 왕) 추가 배율 (v2.10.3)
  DEBUFF_ATTR: 0.6, DEBUFF_GOB: 1.3, DEBUFF_DEF: 3, DEBUFF_DROP: 1.5,   // 무한의 탑 층별 필드 디버프 세기
  SIEGE_FROM: 40, SIEGE_MAX: 20, // 공성 고블린: 무한의 탑 40층부터, 메가 수만큼 (최대 20)
  BOSS_MINION_MUL: 0.5,         // 보스·중간 보스·군단 라운드의 미니언 물량 배율 (v2.16.0)
  JOKE_ATK_BUFF: 1.3, JOKE_DEF_BUFF: 1.3,   // 비밀 족보 슬라임 공격·방어 추가 배율 (v2.9.0)
  GLUTTON_HEAL: 0.3,            // 폭식 고블린: 슬라임 한 마리 먹을 때마다 최대 체력의 30% 회복 (v2.22.0: 20 → 30%)
  GLUTTON_GROW: 0.1, GLUTTON_GROW_MAX: 0.5,   // 먹을 때마다 최대 체력 +10% (최대 +50%)
  TOWER_BOSS_LEAK_PCT: 0.25, TOWER_BOSS_LATE_FROM: 30, TOWER_BOSS_LATE_STEP: 30,   // v2.135.0 탑 보스가 거점에 닿으면 최대 거점 체력의 25% 피해 · 30층 이후 보스 체력 +(층-30)/30배 (60층 ×2 · 90층 ×3)
  TOWER_BOSS_HP: { giant: 0.23, glutton: 0.5, shield: 0.3 },  // 탑 보스 체력 배율 (처치율 약 30% 목표, v2.22.0)
  BOSS_BOUNTY: 20,              // 오우거·폭식 처치 보상: 일반 처치 골드의 20배 + 💎1
  GOBLIN_ATK_MUL: 1.3,          // 오우거를 제외한 고블린 공격력 배율 (v2.5.2 +30%)
  GIANT_STOMP_SPLASH: 0.5,      // 짓밟기 충격파: + 모양 5칸 슬라임에 오우거 공격력 x 0.5 (레벨 무관)
  GIANT_STOMP_MUL: 2,           // 오우거 짓밟기: 메가 구역에서 메가를 직접 공격할 때 피해 배율
  GIANT_TAP: 0.3,               // 오우거가 Lv1~4 슬라임을 밟고 지나갈 때 주는 피해 (공격력 배율)
  COMBO_MEGA_ATK: 1.0,          // 조합 메가(화학·비밀 족보·속성 합성 Lv5 x3) 공격 배율 · 동시에 1마리만
  COMBO_MEGA_HP: 0.15,          // 조합 메가 체력 배율 (원소 메가 공식 대비)
  // v2.171.0 조합 슬라임 2마리 메가: 켠 모드에서는 조합 슬라임(화학 · 비밀 족보 · 속성 합성) Lv5 2마리면 메가, 배율도 아래 값을 쓴다. 원소 메가 · 레이드 · 입문은 항상 3마리
  COMBO_PAIR: { chapter: true, tower: true },   // v2.171.0 챕터 · v2.172.0 탑 (되돌릴 때는 false)
  COMBO_PAIR_ATK: 2, COMBO_PAIR_HP: 0.45,
  COMBO_MEGA_MAX: 99,           // v2.42.1 조합 메가 동시 개수 제한 해제 (기존 1)
  DROP_UNIFORM: true,           // v2.42.1 챕터 1도 처음부터 덱 8종 균등 지급 (원소 해금 라운드 폐지)
  MEGA_STAR_STEP: 0.6,          // v2.31.2: ★ 단계마다 +0.6 (★2 ×1.6 · ★3 ×2.2 · ★4 ×2.8 …), 상한 없음
  MEGA_MAX_TARGETS: 5,
  MEGA_MERGE_OVERLAP: 6, MEGA_SAME_MAX: 2,   // v2.87.0 같은 메가: 구역이 6칸 이상 겹치면 ★ 합체 · 그보다 적게 겹치면 새 구역 (같은 종류 최대 2구역)
  MEGA_STACK_HEAL: 0.5,  // v2.68.1 같은 메가를 겹칠 때(★ 상승) 잃은 체력의 50% 회복
  MEGA_BLAST: 0.5,       // v2.66.0 메가 폭발·연쇄: 대상마다 공격력 × 배율 × 0.5 추가 피해
  MEGA_SELF_HEAL: 0.5,   // v2.66.0 메가 자신 회복(회복 오라 · 자가 회복)은 절반
  MEGA_HEAL_RING: 0.1,   // v2.66.0 메가 회복 오라: 구역 안 슬라임 회복량 ×0.1 (v2.80.0 범위 = 구역 3×3)
  GROUP2_TAKEN: 0.9,            // 동일 원소 2개 이상: 받는 피해 -10%
  GROUP3_ATK: 1.2,              // 동일 원소 3개 이상: 공격 +20%
  COLUMN_ATK: 1.2,              // 같은 가로줄 동일 원소 3개: 공격 +20%
};

// ㄹ자 경로 (최상단 5x5): (0,0)->(4,0) ↓ (4,1)->(0,1) ↓ ...
// 경로 모양 (5x5 전 칸을 한 번씩 지나는 한붓그리기)
//  rows: 가로 ㄹ자 / cols: 세로 ㄹ자 / spiral: 바깥->가운데 나선 / rowsRev: 아래->위 가로 ㄹ자 / colsRev: 오른쪽->왼쪽 세로 ㄹ자
export function buildPath(kind = 'rows') {
  const p = [], W = CFG.W, H = CFG.H;
  if (kind === 'cols' || kind === 'colsRev') {
    for (let i = 0; i < W; i++) {
      const x = kind === 'cols' ? i : W - 1 - i;
      for (let j = 0; j < H; j++) p.push([x, i % 2 === 0 ? j : H - 1 - j]);
    }
  } else if (kind === 'spiral') {
    let x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1;
    while (x0 <= x1 && y0 <= y1) {
      for (let x = x0; x <= x1; x++) p.push([x, y0]);
      for (let y = y0 + 1; y <= y1; y++) p.push([x1, y]);
      if (y0 < y1) for (let x = x1 - 1; x >= x0; x--) p.push([x, y1]);
      if (x0 < x1) for (let y = y1 - 1; y > y0; y--) p.push([x0, y]);
      x0++; y0++; x1--; y1--;
    }
  } else if (kind === 'in1') {   // v2.83.0 입문 1: ㅡ자 5칸
    for (let x = 0; x < 5; x++) p.push([x, 2]);
  } else if (kind === 'in2') {   // 입문 2: ㄷ자 7칸 (위 → 오른쪽 아래 → 아래)
    p.push([0, 1], [1, 1], [2, 1], [2, 2], [2, 3], [1, 3], [0, 3]);
  } else if (kind === 'in3') {   // 입문 3: 작은 ㄹ자 12칸 (4칸 × 3줄)
    for (let y = 1; y <= 3; y++) for (let i = 0; i < 4; i++) p.push([y % 2 === 1 ? i : 3 - i, y]);
  } else {
    for (let j = 0; j < H; j++) {
      const y = kind === 'rowsRev' ? H - 1 - j : j;
      for (let i = 0; i < W; i++) p.push([j % 2 === 0 ? i : W - 1 - i, y]);
    }
  }
  return p;
}

// 상태이상 정의
export const STATUS = {
  burn:     { label: '화상', kind: 'dot',  color: '#ff6a3d' },
  poison:   { label: '독',   kind: 'dot',  color: '#8fd14f' },
  corrode:  { label: '부식', kind: 'dot',  color: '#f2d21b' },
  radiate:  { label: '피폭', kind: 'dot',  color: '#c27bff' },
  freeze:   { label: '빙결', kind: 'lock', color: '#7fe3ff' },
  stun:     { label: '기절', kind: 'lock', color: '#aaa' },
  slow:     { label: '감속', kind: 'slow', color: '#5aa8ff' },
  suffocate:{ label: '질식', kind: 'atkdown', color: '#9cb8d9' },
  defdown:  { label: '방깎', kind: 'defdown', color: '#d98a4a' },
  float:    { label: '부양', kind: 'float', color: '#ffe9a8' },
  explode:  { label: '폭발', kind: 'explode', color: '#ff9d2e' },
  chain:    { label: '연쇄', kind: 'explode', color: '#ffe14d' }, // 전기: 옆 칸 고블린에게도 피해
  mercury:  { label: '수은', kind: 'pct', color: '#c9d1d9' },   // v2.137.0 수은: 방어 무시 · 고블린 최대 체력의 일정 %를 매 틱 깎음 (보스는 ×PCT_BOSS · 1틱 상한 = 슬라임 공격 × PCT_CAP)
  healcut:  { label: '재생 차단', kind: 'healcut', color: '#c0563f' },   // v2.146.0 브로민: 걸린 고블린이 받는 회복량 ×(1 − HEALCUT)
  decay:    { label: '붕괴', kind: 'decay', color: '#b6ff3a' },   // v2.63.0 라듐: 맞을 때마다 표식이 쌓이고 dur초 뒤 주변(앞뒤 1칸)까지 폭발 (표식 1개당 +25%)
};

// 속성 8종 (초기 컨셉: 원소를 모티브로 한 속성 슬라임)
export const ATTRS = {
  fire:   { label: '불',   icon: '🔥', color: '#ff6a3d' },
  water:  { label: '물',   icon: '💧', color: '#3aa0ff' },
  elec:   { label: '전기', icon: '⚡', color: '#ffd84d' },
  ice:    { label: '얼음', icon: '❄', color: '#7fe3ff' },
  wind:   { label: '바람', icon: '🌪', color: '#bfe6d0' },
  earth:  { label: '대지', icon: '⛰', color: '#b5893d' },
  poison: { label: '독',   icon: '☠', color: '#8fd14f' },
  rad:    { label: '방사', icon: '☢', color: '#c27bff' },
};

// 원소·속성 슬라임. attr = 소속 속성. FIRE/WATER/ELEC는 원소가 아닌 순수 속성 슬라임
// noDrop: 지급되지 않음. 물(WATER)은 v2.4.0부터 H₂O 화학 족보로만 얻고, H₂O가 물 슬라임 역할을 대신한다
export const ELEMENTS = [
  { sym: 'FIRE',  label: '불',   name: '불',   attr: 'fire',  color: '#ff6a3d', hp: 26, atk: 6, def: 0, unlock: 1, st: { name: 'burn', every: 1, dur: 3, mul: 0.7 } },
  { sym: 'WATER', label: '물',   name: '물',   attr: 'water', color: '#3aa0ff', hp: 34, atk: 4, def: 1, unlock: 1, noDrop: true, st: { name: 'slow', every: 1, dur: 2 } },
  { sym: 'ELEC',  label: '전기', name: '전기', attr: 'elec',  color: '#ffd84d', hp: 24, atk: 5, def: 0, unlock: 1, st: { name: 'chain', every: 1, mul: 0.5 } },
  { sym: 'O',  attr: 'wind', name: '산소',   color: '#4fa3ff', hp: 30, atk: 4, def: 1, unlock: 1, st: { name: 'suffocate', every: 1, dur: 2 } },
  { sym: 'H',  attr: 'fire', name: '수소',   color: '#bfe6ff', hp: 25, atk: 6, def: 0, unlock: 1, st: { name: 'burn', every: 1, dur: 3, mul: 0.6 } },
  { sym: 'C',  attr: 'earth', name: '탄소',   color: '#5b6070', hp: 40, atk: 5, def: 2, unlock: 1, st: { name: 'stun', every: 3, dur: 1 } },
  { sym: 'N',  attr: 'ice', name: '질소',   color: '#5fd4ff', hp: 28, atk: 3, def: 1, unlock: 1, st: { name: 'freeze', every: 2, dur: 1 } },
  { sym: 'Fe', attr: 'earth', name: '철',     color: '#b5651d', hp: 60, atk: 3, def: 4, unlock: 1, st: { name: 'defdown', every: 1, dur: 3, val: 1.5, cap: 8 } },
  { sym: 'He', attr: 'wind', name: '헬륨',   color: '#ffe9a8', hp: 20, atk: 4, def: 0, unlock: 3, st: { name: 'float', every: 2, dur: 2 } },
  { sym: 'Na', attr: 'elec', name: '나트륨', color: '#ff9d2e', hp: 22, atk: 5, def: 1, unlock: 3, st: { name: 'explode', every: 3, mul: 1.2 } },
  { sym: 'Cl', attr: 'poison', name: '염소',   color: '#8fd14f', hp: 30, atk: 4, def: 1, unlock: 5, st: { name: 'poison', every: 1, dur: 4, mul: 0.5 } },
  { sym: 'S',  attr: 'fire', name: '황',     color: '#f2d21b', hp: 35, atk: 4, def: 2, unlock: 5, st: { name: 'corrode', every: 1, dur: 3, mul: 0.5 } },
  { sym: 'U',  attr: 'rad', name: '우라늄', color: '#a64dff', hp: 40, atk: 8, def: 2, unlock: 7, st: { name: 'radiate', every: 1, dur: 3, mul: 0.5, aoe: 0.3 } },
  // ---- v2.28.0 신규 원소 4종 (덱에 넣어야 지급됨) ----
  { sym: 'Li', attr: 'elec', name: '리튬',     color: '#d8d6f0', hp: 22, atk: 6, def: 0, unlock: 5, st: { name: 'chain', every: 1, mul: 0.7 } },
  { sym: 'F',  attr: 'poison', name: '플루오린', color: '#8ad44a', hp: 26, atk: 6, def: 0, unlock: 5, st: { name: 'corrode', every: 1, dur: 3, mul: 0.8 } },
  { sym: 'Ca', attr: 'earth', name: '칼슘',     color: '#c8c8c8', hp: 52, atk: 3, def: 3, unlock: 7, st: { name: 'stun', every: 3, dur: 1 } },
  { sym: 'I',  attr: 'ice', name: '아이오딘',   color: '#9a7ae0', hp: 28, atk: 4, def: 1, unlock: 7, st: { name: 'slow', every: 1, dur: 3 } },
  // ---- v2.63.0 신규 원소: 라듐 (방사 · 붕괴 폭발) ----
  // ---- v2.64.0 신규 원소: 티타늄 (대지 · 경량 장갑: 받는 피해 -20%) ----
  { sym: 'Ti', attr: 'earth', name: '티타늄', color: '#a9b3cf', hp: 55, atk: 3, def: 4, unlock: 5, st: { name: 'slow', every: 3, dur: 1 }, fx: { guard: 0.2 } },
  { sym: 'Ra', attr: 'rad', name: '라듐', color: '#b6ff3a', hp: 30, atk: 6, def: 1, unlock: 7, st: { name: 'decay', every: 1, dur: 3, mul: 0.6, cap: 5 } },
  // ---- v2.76.0 신규 원소: 규소 (반도체 · 연쇄) ----
  { sym: 'Si', attr: 'earth', name: '규소', color: '#819faf', hp: 42, atk: 5, def: 3, unlock: 5, st: { name: 'chain', every: 2, mul: 0.4 } },
  // ---- v2.78.0 신규 원소: 마그네슘 (경량 장갑 · 백색 섬광) ----
  { sym: 'Mg', attr: 'earth', name: '마그네슘', color: '#c9d3df', hp: 38, atk: 4, def: 2, unlock: 5, st: { name: 'burn', every: 3, dur: 2, mul: 0.4 }, fx: { guard: 0.1 } },
  // ---- v2.137.0 신규 원소: 구리 (대지 · 전도 증폭) · 수은 (물 · 비율 피해) · 인 (독 · 발화 연계) ----
  { sym: 'Cu', attr: 'earth', name: '구리', color: '#c8763a', hp: 46, atk: 4, def: 2, unlock: 5, st: { name: 'chain', every: 2, mul: 0.5 }, fx: { conduct: 0.3 } },
  { sym: 'Hg', attr: 'water', name: '수은', color: '#c9d1d9', hp: 36, atk: 5, def: 2, unlock: 7, st: { name: 'mercury', every: 1, dur: 3, pct: 0.015 } },
  { sym: 'P',  attr: 'poison', name: '인', color: '#e6c84a', hp: 30, atk: 6, def: 0, unlock: 7, st: { name: 'burn', every: 1, dur: 3, mul: 0.7 }, fx: { ignite: 1 } },
  // v2.146.0 은(은도금) · 브로민(재생 차단) · 코발트(감마 관통)
  { sym: 'Ag', attr: 'ice', name: '은', color: '#aab2c0', hp: 40, atk: 4, def: 2, unlock: 5, st: { name: 'freeze', every: 3, dur: 1 }, fx: { plate: 0.15 } },
  { sym: 'Br', attr: 'water', name: '브로민', color: '#b5483a', hp: 32, atk: 5, def: 1, unlock: 7, st: { name: 'healcut', every: 1, dur: 3 } },
  { sym: 'Co', attr: 'rad', name: '코발트', color: '#3f5fe0', hp: 34, atk: 6, def: 1, unlock: 7, st: { name: 'radiate', every: 1, dur: 3, mul: 0.4 }, fx: { gamma: 0.6 } },
];

// 화합물 족보 (재료는 원소 슬라임 개수 기준)
export const RECIPES = [
  { key: 'H2O',   label: 'H₂O',   name: '물',     attr: 'water', actsAs: 'WATER', need: { H: 2, O: 1 },        hp: 40, atk: 6, def: 2, color: '#3aa0ff', st: { name: 'slow', every: 1, dur: 2 } },
  { key: 'CO2',   label: 'CO₂',   name: '이산화탄소', need: { C: 1, O: 2 },     hp: 38, atk: 6, def: 2, color: '#8a93a8', st: { name: 'suffocate', every: 1, dur: 3 } },
  { key: 'NaCl',  label: 'NaCl',  name: '소금',   need: { Na: 1, Cl: 1 },      hp: 45, atk: 6, def: 3, color: '#e9eef5', st: { name: 'slow', every: 1, dur: 3 } },
  { key: 'NH3',   label: 'NH₃',   name: '암모니아', need: { N: 1, H: 3 },      hp: 40, atk: 7, def: 1, color: '#4fd1b0', st: { name: 'poison', every: 1, dur: 4, mul: 0.6 } },
  { key: 'Fe2O3', label: 'Fe₂O₃', name: '녹',     need: { Fe: 2, O: 3 },       hp: 70, atk: 6, def: 5, color: '#a8452a', st: { name: 'defdown', every: 1, dur: 4, val: 2.5, cap: 10 } },
  { key: 'H2SO4', label: 'H₂SO₄', name: '황산',   need: { H: 2, S: 1, O: 4 },  hp: 55, atk: 10, def: 3, color: '#e6c800', st: { name: 'corrode', every: 1, dur: 4, mul: 0.8 } },
  // ---- 확장 8종 ----
  { key: 'HCl',   label: 'HCl',   name: '염산',     need: { H: 1, Cl: 1 },       hp: 36, atk: 9, def: 1, color: '#c8f04a', st: { name: 'corrode', every: 1, dur: 3, mul: 0.7 } },
  { key: 'CH4',   label: 'CH₄',   name: '메탄',     need: { C: 1, H: 4 },        hp: 38, atk: 8, def: 1, color: '#9cc8ff', st: { name: 'explode', every: 2, mul: 1.0 } },
  { key: 'NO2',   label: 'NO₂',   name: '이산화질소', need: { N: 1, O: 2 },       hp: 38, atk: 7, def: 1, color: '#c8763a', st: { name: 'poison', every: 1, dur: 3, mul: 0.6, aoe: 0.3 } },
  { key: 'SO2',   label: 'SO₂',   name: '이산화황', need: { S: 1, O: 2 },        hp: 38, atk: 7, def: 1, color: '#e8dc6a', st: { name: 'suffocate', every: 1, dur: 3 } },
  { key: 'FeS',   label: 'FeS',   name: '황화철',   need: { Fe: 1, S: 1 },       hp: 66, atk: 6, def: 5, color: '#c8a838', st: { name: 'defdown', every: 1, dur: 3, val: 2, cap: 10 } },
  { key: 'UO2',   label: 'UO₂',   name: '이산화우라늄', need: { U: 1, O: 2 },    hp: 50, atk: 11, def: 3, color: '#4a5a3a', st: { name: 'radiate', every: 1, dur: 3, mul: 0.8, aoe: 0.4 } },
  { key: 'NaOH',  label: 'NaOH',  name: '가성소다', need: { Na: 1, O: 1, H: 1 }, hp: 44, atk: 9, def: 2, color: '#eef0ff', st: { name: 'corrode', every: 1, dur: 4, mul: 0.7 } },
  { key: 'H2O2',  label: 'H₂O₂',  name: '과산화수소', need: { H: 2, O: 2 },      hp: 40, atk: 8, def: 1, color: '#bfe8ff', st: { name: 'burn', every: 1, dur: 3, mul: 0.6 } },
  // ---- v2.28.0 신규 원소 화학 족보 5종 ----
  { key: 'LiOH',  label: 'LiOH',  name: '수산화리튬', need: { Li: 1, O: 1, H: 1 }, hp: 42, atk: 9, def: 2, color: '#cfe6ff', st: { name: 'chain', every: 1, mul: 0.8 } },
  { key: 'HF',    label: 'HF',    name: '플루오린화수소', need: { H: 1, F: 1 },    hp: 36, atk: 10, def: 1, color: '#bfe6b0', st: { name: 'corrode', every: 1, dur: 3, mul: 0.8 } },
  { key: 'CaO',   label: 'CaO',   name: '산화칼슘',   need: { Ca: 1, O: 1 },       hp: 60, atk: 5, def: 4, color: '#eeeeee', st: { name: 'burn', every: 1, dur: 3, mul: 0.6 } },
  { key: 'CaCO3', label: 'CaCO₃', name: '탄산칼슘',   need: { Ca: 1, C: 1, O: 3 }, hp: 75, atk: 6, def: 6, color: '#f4f4f4', st: { name: 'stun', every: 3, dur: 1 } },
  { key: 'HI',    label: 'HI',    name: '아이오딘화수소', need: { H: 1, I: 1 },    hp: 38, atk: 8, def: 1, color: '#9a7ae0', st: { name: 'corrode', every: 1, dur: 3, mul: 0.6 } },
  // ---- v2.64.0 티타늄 족보 8종 (fx = 방어 특수 효과: guard 받는 피해 감소 · dodge 회피 · thorns 반사 · auraDef 주변 보호 · cleanse 봉인 해제) ----
  { key: 'TiO2',    label: 'TiO₂',  name: '이산화티타늄', need: { Ti: 1, O: 2 },  hp: 58, atk: 5, def: 4, color: '#eef0f6', st: { name: 'slow', every: 2, dur: 1 }, fx: { dodge: 0.25 } },
  { key: 'TiN',     label: 'TiN',   name: '질화티타늄',   need: { Ti: 1, N: 1 },  hp: 62, atk: 6, def: 6, color: '#e0b43a', st: { name: 'defdown', every: 1, dur: 3, val: 1.5, cap: 8 }, fx: { guard: 0.25 } },
  { key: 'TiC',     label: 'TiC',   name: '탄화티타늄',   need: { Ti: 1, C: 1 },  hp: 66, atk: 7, def: 4, color: '#4a4e5a', st: { name: 'stun', every: 3, dur: 1 }, fx: { guard: 0.25 } },
  { key: 'TiH2',    label: 'TiH₂',  name: '수소화티타늄', need: { Ti: 1, H: 2 },  hp: 54, atk: 6, def: 4, color: '#8fd0ff', st: { name: 'burn', every: 1, dur: 2, mul: 0.4 }, fx: { thorns: 0.5 } },
  { key: 'TiCl4',   label: 'TiCl₄', name: '사염화티타늄', need: { Ti: 1, Cl: 4 }, hp: 56, atk: 8, def: 3, color: '#b6e65a', st: [{ name: 'slow', every: 1, dur: 2, aoe: 0.3 }, { name: 'poison', every: 1, dur: 3, mul: 0.4 }], fx: { dodge: 0.15 } },
  { key: 'TiF4',    label: 'TiF₄',  name: '사플루오린화티타늄', need: { Ti: 1, F: 4 }, hp: 54, atk: 9, def: 3, color: '#9ee6f0', st: [{ name: 'defdown', every: 1, dur: 3, val: 2, cap: 10 }, { name: 'corrode', every: 1, dur: 3, mul: 0.5 }], fx: { cleanse: true } },
  { key: 'TIALLOY', label: '합금',  name: '티타늄 합금',  need: { Ti: 1, Fe: 1 }, attr: 'earth', hp: 78, atk: 5, def: 6, color: '#9a8a7a', st: { name: 'defdown', every: 1, dur: 3, val: 1.5, cap: 8 }, fx: { guard: 0.2, thorns: 0.3 } },
  { key: 'TIARMOR', label: '방사장갑', name: '방사 장갑', need: { Ti: 1, U: 1 },  hp: 64, atk: 7, def: 5, color: '#9cff3a', st: { name: 'radiate', every: 1, dur: 3, mul: 0.5 }, fx: { auraDef: 0.15 } },
  // ---- v2.63.0 라듐 화학 족보 (st 배열 = 효과 2개) ----
  { key: 'RaCl2', label: 'RaCl₂', name: '염화라듐', need: { Ra: 1, Cl: 2 },        hp: 48, atk: 9, def: 2, color: '#b6ff3a', st: [{ name: 'decay', every: 1, dur: 3, mul: 0.7, cap: 6 }, { name: 'corrode', every: 1, dur: 3, mul: 0.5 }] },
  // ---- v2.76.0 규소 화학 족보 ----
  { key: 'SiO2',  label: 'SiO₂',  name: '이산화규소', need: { Si: 1, O: 2 },  hp: 58, atk: 7,  def: 4, color: '#bcdce5', st: [{ name: 'slow', every: 2, dur: 1 }], fx: { thorns: 0.25 } },
  { key: 'SiC',   label: 'SiC',   name: '탄화규소',   need: { Si: 1, C: 1 },  hp: 55, atk: 10, def: 3, color: '#4e6376', st: [{ name: 'defdown', every: 1, dur: 3, val: 2, cap: 10 }] },
  { key: 'Si3N4', label: 'Si₃N₄', name: '질화규소',   need: { Si: 3, N: 4 },  hp: 95, atk: 6,  def: 6, color: '#e4f5f9', st: [{ name: 'stun', every: 3, dur: 1 }], fx: { guard: 0.25 } },
  // ---- v2.78.0 마그네슘 화학 족보 ----
  { key: 'MgO',   label: 'MgO',   name: '산화마그네슘', need: { Mg: 1, O: 1 },  hp: 45, atk: 9,  def: 3, color: '#e8ecef', st: [{ name: 'burn', every: 2, dur: 2, mul: 0.5 }], fx: { guard: 0.2 } },
  { key: 'MgCl2', label: 'MgCl₂', name: '염화마그네슘', need: { Mg: 1, Cl: 2 }, hp: 43, atk: 10, def: 2, color: '#b8e6a0', st: [{ name: 'corrode', every: 1, dur: 3, mul: 0.5 }, { name: 'slow', every: 2, dur: 1 }] },
  { key: 'MgS',   label: 'MgS',   name: '황화마그네슘', need: { Mg: 1, S: 1 },  hp: 44, atk: 10, def: 2, color: '#f2d21b', st: [{ name: 'burn', every: 3, dur: 3, mul: 0.8, aoe: 0.4 }, { name: 'defdown', every: 1, dur: 3, val: 2, cap: 10 }] },
  // ---- v2.137.0 구리 · 수은 · 인 화합물 ----
  { key: 'CuO',   label: 'CuO',   name: '산화구리(II)', need: { Cu: 1, O: 1 },  hp: 46, atk: 9,  def: 3, color: '#3a3a3a', fx: { conduct: 0.4 }, st: [{ name: 'chain', every: 2, mul: 0.6 }] },
  { key: 'CuCl2', label: 'CuCl₂', name: '염화구리(II)', need: { Cu: 1, Cl: 2 }, hp: 42, atk: 10, def: 2, color: '#3fc59a', st: [{ name: 'poison', every: 1, dur: 3, mul: 0.6 }, { name: 'chain', every: 3, mul: 0.5 }] },
  { key: 'CuS',   label: 'CuS',   name: '황화구리(II)', need: { Cu: 1, S: 1 },  hp: 44, atk: 10, def: 2, color: '#2a3a4a', st: [{ name: 'corrode', every: 1, dur: 3, mul: 0.7 }, { name: 'chain', every: 3, mul: 0.5 }] },
  { key: 'HgS',   label: 'HgS',   name: '황화수은(II)', need: { Hg: 1, S: 1 },  hp: 50, atk: 8,  def: 3, color: '#c0392b', st: [{ name: 'mercury', every: 1, dur: 3, pct: 0.02 }] },
  { key: 'HgO',   label: 'HgO',   name: '산화수은(II)', need: { Hg: 1, O: 1 },  hp: 46, atk: 9,  def: 2, color: '#e0512c', st: [{ name: 'mercury', every: 1, dur: 3, pct: 0.03 }] },
  { key: 'HgCl2', label: 'HgCl₂', name: '염화수은(II)', need: { Hg: 1, Cl: 2 }, hp: 40, atk: 10, def: 1, color: '#dfe6ee', st: [{ name: 'mercury', every: 1, dur: 3, pct: 0.04 }, { name: 'poison', every: 1, dur: 3, mul: 0.5 }] },
  { key: 'P4O10', label: 'P₄O₁₀', name: '오산화인',     need: { P: 2, O: 5 },   hp: 55, atk: 9,  def: 3, color: '#f4f0e0', fx: { ignite: 1 }, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.8, aoe: 0.3 }] },
  { key: 'PCl3',  label: 'PCl₃',  name: '삼염화인',     need: { P: 1, Cl: 3 },  hp: 38, atk: 11, def: 1, color: '#d4e86a', fx: { ignite: 1 }, st: [{ name: 'poison', every: 1, dur: 4, mul: 0.6 }, { name: 'burn', every: 2, dur: 3, mul: 0.7 }] },
  { key: 'PH3',   label: 'PH₃',   name: '포스핀',       need: { P: 1, H: 3 },   hp: 36, atk: 12, def: 0, color: '#9fe86a', fx: { ignite: 1 }, st: [{ name: 'poison', every: 1, dur: 4, mul: 0.6, aoe: 0.4 }] },
  // ---- v2.146.0 은 · 브로민 · 코발트 화합물 ----
  { key: 'AgCl', label: 'AgCl', name: '염화은', need: { Ag: 1, Cl: 1 }, hp: 46, atk: 9, def: 3, color: '#e6e6f5', fx: { plate: 0.2 }, st: [{ name: 'poison', every: 1, dur: 3, mul: 0.6 }, { name: 'slow', every: 2, dur: 1 }] },
  { key: 'AgI', label: 'AgI', name: '아이오딘화은', need: { Ag: 1, I: 1 }, hp: 44, atk: 9, def: 2, color: '#f2cf2e', fx: { plate: 0.2 }, st: [{ name: 'slow', every: 1, dur: 2, aoe: 0.4 }, { name: 'freeze', every: 3, dur: 1 }] },
  { key: 'Ag2S', label: 'Ag₂S', name: '황화은', need: { Ag: 2, S: 1 }, hp: 62, atk: 8, def: 4, color: '#5b5f63', fx: { plate: 0.2, guard: 0.15 }, st: [{ name: 'corrode', every: 1, dur: 3, mul: 0.7 }] },
  { key: 'HBr', label: 'HBr', name: '브로민화수소', need: { H: 1, Br: 1 }, hp: 38, atk: 11, def: 1, color: '#a9a6f0', st: [{ name: 'corrode', every: 1, dur: 3, mul: 0.7 }, { name: 'healcut', every: 1, dur: 3 }] },
  { key: 'NaBr', label: 'NaBr', name: '브로민화나트륨', need: { Na: 1, Br: 1 }, hp: 50, atk: 9, def: 3, color: '#d9d3ea', st: [{ name: 'slow', every: 1, dur: 2 }, { name: 'healcut', every: 1, dur: 3 }] },
  { key: 'AgBr', label: 'AgBr', name: '브로민화은', need: { Ag: 1, Br: 1 }, hp: 46, atk: 9, def: 2, color: '#b58ae0', fx: { plate: 0.2 }, st: [{ name: 'defdown', every: 1, dur: 3, val: 2, cap: 10 }, { name: 'healcut', every: 1, dur: 3 }] },
  { key: 'CoO', label: 'CoO', name: '산화코발트(II)', need: { Co: 1, O: 1 }, hp: 46, atk: 9, def: 3, color: '#6a4a50', fx: { gamma: 0.8 }, st: [{ name: 'radiate', every: 1, dur: 3, mul: 0.5 }] },
  { key: 'CoCl2', label: 'CoCl₂', name: '염화코발트(II)', need: { Co: 1, Cl: 2 }, hp: 42, atk: 10, def: 2, color: '#6f7be0', fx: { gamma: 0.7 }, st: [{ name: 'poison', every: 1, dur: 3, mul: 0.6 }, { name: 'slow', every: 2, dur: 1 }] },
  { key: 'CoS', label: 'CoS', name: '황화코발트(II)', need: { Co: 1, S: 1 }, hp: 44, atk: 10, def: 2, color: '#c9a227', fx: { gamma: 0.7 }, st: [{ name: 'corrode', every: 1, dur: 3, mul: 0.6 }, { name: 'defdown', every: 1, dur: 3, val: 1.5, cap: 8 }] },
];

// 비밀 족보: 말도 안 되지만 위트 있는 '화학식'. 정확히 일치하면 화학 족보·속성 합성보다 우선
// 같은 원소끼리도 가능(HeHe 등). onCreate: 만드는 순간 효과, healAura: 주변 슬라임 회복
export const JOKES = [
  { key: 'HEHE',   label: 'HeHe',   name: '헤헤',       need: { He: 2 },               hint: '웃음소리가 나는 기체 둘',     color: '#fff1a8', hp: 36, atk: 6,  def: 1, st: [{ name: 'stun', every: 2, dur: 1 }, { name: 'suffocate', every: 1, dur: 2 }] },
  { key: 'NANA',   label: 'NaNa',   name: '바나나',     need: { Na: 2 },               hint: '나... 나...?',               color: '#ffe14a', hp: 38, atk: 7,  def: 1, st: [{ name: 'stun', every: 2, dur: 1 }, { name: 'slow', every: 1, dur: 2 }] },
  { key: 'SUN',    label: 'SUN',    name: '태양',       need: { S: 1, U: 1, N: 1 },    hint: '하늘에 떠 있는 세 글자',       color: '#ffb020', hp: 44, atk: 12, def: 1, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.7, aoe: 0.4 }, { name: 'radiate', every: 1, dur: 2, mul: 0.4 }] },
  { key: 'SOS',    label: 'SOS',    name: '구조 신호',  need: { S: 2, O: 1 },          hint: '살려주세요!',                  color: '#ff5a5a', hp: 60, atk: 4,  def: 4, onCreate: { baseHp: 3 }, st: [{ name: 'slow', every: 1, dur: 2 }] },
  { key: 'HOHOHO', label: 'HOHOHO', name: '산타',       need: { H: 3, O: 3 },          hint: '빨간 옷 할아버지의 웃음',      color: '#e03a3a', hp: 48, atk: 7,  def: 2, onCreate: { catalysts: 2 }, st: [{ name: 'freeze', every: 2, dur: 1 }] },
  { key: 'CHUU',   label: 'CHUU',   name: '츄',         need: { C: 1, H: 1, U: 2 },    hint: '쪽!',                          color: '#ff8ac8', hp: 40, atk: 8,  def: 1, st: [{ name: 'suffocate', every: 1, dur: 3 }, { name: 'stun', every: 4, dur: 1 }] },
  { key: 'CON',    label: 'CON',    name: '팝콘',       need: { C: 1, O: 1, N: 1 },    hint: '영화관 간식의 재료',           color: '#fff6d8', hp: 36, atk: 9,  def: 1, st: [{ name: 'explode', every: 2, mul: 1.0 }] },
  { key: 'HUSH',   label: 'HUSH',   name: '쉿',         need: { H: 2, U: 1, S: 1 },    hint: '도서관에서는 조용히',          color: '#3a4a8a', hp: 42, atk: 7,  def: 2, st: [{ name: 'stun', every: 2, dur: 1 }] },
  { key: 'COOKER', label: '전기밥솥', name: '전기밥솥', need: { FIRE: 1, WATER: 1, ELEC: 1 }, hint: '불·물·전기로 밥을 짓는 기계', color: '#e8eef8', hp: 70, atk: 4, def: 4, healAura: 0.04, st: [{ name: 'slow', every: 2, dur: 1 }] },
  { key: 'NADIVE', label: 'Na+물×2',  name: '나트륨 다이빙', need: { Na: 1, WATER: 2 },   hint: '절대 물에 넣지 마시오',        color: '#4aa8ff', hp: 30, atk: 10, def: 0, st: [{ name: 'explode', every: 2, mul: 2.0 }] },
  { key: 'FEFEFE', label: 'FeFeFe', name: '철벽',       need: { Fe: 3 },               hint: '철철철',                       color: '#6a7080', hp: 110, atk: 4, def: 9, st: [{ name: 'defdown', every: 1, dur: 3, val: 2, cap: 10 }] },
  // ---- v2.28.0 신규 비밀 족보 8종 ----
  { key: 'NACHO',  label: 'NaCHO',  name: '나초',       need: { Na: 1, C: 1, H: 1, O: 1 }, hint: '바삭한 멕시코 과자',       color: '#f2c24a', hp: 40, atk: 10, def: 1, st: [{ name: 'explode', every: 2, mul: 1.2 }, { name: 'burn', every: 1, dur: 2, mul: 0.5 }] },
  { key: 'CHOCO',  label: 'CHOCO',  name: '초코',       need: { C: 2, H: 1, O: 2 },    hint: '달콤한 갈색 간식',             color: '#7a4a2a', hp: 60, atk: 5,  def: 2, healAura: 0.03, st: [{ name: 'slow', every: 1, dur: 2 }] },
  { key: 'NOON',   label: 'NOON',   name: '정오',       need: { N: 2, O: 2 },          hint: '해가 가장 높은 시간',          color: '#ffd23a', hp: 46, atk: 10, def: 1, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.7, aoe: 0.3 }] },
  { key: 'COCO',   label: 'COCO',   name: '코코',       need: { C: 2, O: 2 },          hint: '단단한 열대 열매',             color: '#8a5a3a', hp: 90, atk: 4,  def: 7, st: [{ name: 'stun', every: 3, dur: 1 }] },
  { key: 'LION',   label: 'LiON',   name: '라이온',     need: { Li: 1, O: 1, N: 1 },   hint: '초원의 왕',                    color: '#f0a83a', hp: 50, atk: 13, def: 2, st: [{ name: 'chain', every: 1, mul: 0.6 }, { name: 'stun', every: 4, dur: 1 }] },
  { key: 'UFO',    label: 'UFO',    name: '유에프오',   need: { U: 1, F: 1, O: 1 },    hint: '하늘의 미확인 비행 물체',      color: '#a89ae8', hp: 44, atk: 11, def: 1, st: [{ name: 'float', every: 2, dur: 2 }, { name: 'radiate', every: 1, dur: 2, mul: 0.5 }] },
  { key: 'CAN',    label: 'CAN',    name: '캔',         need: { Ca: 1, N: 2 },         hint: '따는 뚜껑이 달린 통',          color: '#e8e8e8', hp: 95, atk: 4,  def: 8, st: [{ name: 'slow', every: 1, dur: 2 }] },
  { key: 'HIHI',   label: 'HIHI',   name: '하이',       need: { H: 2, I: 2 },          hint: '반갑게 두 번 인사',            color: '#f0f0ff', hp: 40, atk: 6,  def: 2, healAura: 0.03, st: [{ name: 'freeze', every: 2, dur: 1 }] },
  // ---------- v2.39.0 신규 비밀 족보 20종 (fx: 특수 효과 · effect: 도감 설명) ----------
  // 1) 원소 기호 영단어
  { key: 'CAFE',   label: 'CaFe',   name: '카페',       need: { Ca: 1, Fe: 1 },                 hint: '잠을 확 깨우는 쌉싸름한 한 잔',       color: '#a8704a', hp: 40, atk: 8,  def: 1, st: [], fx: { auraAtk: 0.25 }, effect: '카페인 각성: 주변 8칸 슬라임 공격 +25%' },
  { key: 'COIN',   label: 'COIN',   name: '코인',       need: { C: 1, O: 1, I: 1, N: 1 },       hint: '가즈아를 외치게 만드는 황금 동전',     color: '#f3c23a', hp: 40, atk: 11, def: 1, st: [], fx: { gamble: true, killGold: 4 }, effect: '떡상/떡락: 공격마다 ×0.5~×4 랜덤 피해 · 처치 시 추가 골드' },
  { key: 'FISH',   label: 'FISH',   name: '물고기',     need: { F: 1, I: 1, S: 1, H: 1 },       hint: '바닷속을 헤엄치는 지느러미 친구',     color: '#5aa8ff', hp: 44, atk: 10, def: 1, st: [{ name: 'slow', every: 1, dur: 2, mul: 0.5, aoe: 0.4 }], effect: '물보라: 주변 칸 광역 피해 + 감속' },
  { key: 'CHEF',   label: 'CHeF',   name: '셰프',       need: { C: 1, He: 1, F: 1 },            hint: '맛있는 요리로 사기를 높이는 요리사',   color: '#f4f0ea', hp: 48, atk: 7,  def: 2, st: [], fx: { auraAtk: 0.2, cleanse: true }, effect: '특제 요리: 주변 8칸 슬라임 공격 +20% · 봉인 해제' },
  { key: 'ONION',  label: 'ONION',  name: '양파',       need: { O: 2, N: 2, I: 1 },             hint: '까도 까도 끝이 없는 매운 채소',       color: '#b48ad8', hp: 46, atk: 9,  def: 1, st: [{ name: 'slow', every: 1, dur: 2, mul: 0.5, aoe: 0.3 }, { name: 'stun', every: 3, dur: 1 }], effect: '매운맛 최루: 주변 감속 · 3번마다 기절(눈물)' },
  { key: 'SUSHI',  label: 'SUSHI',  name: '초밥',       need: { S: 2, U: 1, H: 1, I: 1 },       hint: '신선한 생선과 밥의 환상적인 조화',     color: '#ff8a5a', hp: 42, atk: 14, def: 1, st: [], pierce: true, healAura: 0.03, effect: '장인의 한 점: 방어 관통 고밀도 피해 + 주변 8칸 아군 회복' },
  { key: 'SONIC',  label: 'SONIC',  name: '소닉',       need: { S: 1, O: 1, N: 1, I: 1, C: 1 }, hint: '소리보다 빠르게 달리는 파란 고슴도치', color: '#2f6cff', hp: 36, atk: 7,  def: 0, st: [], fx: { hits: 2, knock: 4 }, effect: '음속 돌파: 1초에 2번 공격 · 4번째 공격마다 넉백 (보스 제외)' },
  { key: 'FOCUS',  label: 'FOCUS',  name: '초점',       need: { F: 1, O: 1, C: 1, U: 1, S: 1 }, hint: '한 놈만 노리는 집요한 시선',          color: '#ff4a4a', hp: 40, atk: 10, def: 1, st: [], fx: { focus: 0.15 }, effect: '약점 조준: 같은 고블린을 연속 공격할 때마다 피해 +15% (최대 +150%)' },
  { key: 'FIN',    label: 'FIN',    name: '엔딩',       need: { F: 1, I: 1, N: 1 },             hint: '모든 이야기의 마지막 글자',           color: '#3a3f4a', hp: 40, atk: 9,  def: 1, st: [], fx: { execute: 0.2 }, effect: '강제 종료: 체력 20% 이하 일반 고블린 즉시 처형 (보스 제외)' },
  { key: 'UNION',  label: 'UNION',  name: '유니온',     need: { U: 1, N: 2, I: 1, O: 1 },       hint: '뭉치면 강해지는 원소 연합',           color: '#4a8cff', hp: 46, atk: 8,  def: 1, st: [], fx: { union: 0.04 }, effect: '단결의 힘: 필드의 서로 다른 슬라임 종류마다 공격 +4%' },
  // 2) 의성어 · 밈
  { key: 'UHUH',   label: 'UHUH',   name: '어허',       need: { U: 2, H: 2 },                   hint: '선 넘지 말라고 엄격하게 경고하는 소리', color: '#e0b070', hp: 50, atk: 9,  def: 2, st: [], fx: { stopFast: 3 }, effect: '단속 경고: 빠른 고블린(기마 등)을 3초 정지' },
  { key: 'OHOH',   label: 'OHOH',   name: '오호',       need: { O: 2, H: 3 },                   hint: '신기한 걸 발견했을 때 나오는 감탄사',   color: '#ffd23a', hp: 44, atk: 9,  def: 1, st: [], fx: { auraJoke: 0.4 }, effect: '감탄 버프: 주변 8칸에 비밀 족보가 있으면 서로 공격 +40%' },
  { key: 'LILI',   label: 'LiLi',   name: '릴리',       need: { Li: 2 },                        hint: '두 번 겹쳐 피어난 하얀 꽃',           color: '#f4f2ff', hp: 40, atk: 8,  def: 1, st: [{ name: 'suffocate', every: 1, dur: 3 }, { name: 'stun', every: 5, dur: 2 }], effect: '백합 향기: 고블린 공격 −50% · 5번마다 매혹(2초 정지)' },
  { key: 'CLCL',   label: 'ClCl',   name: '찰칵',       need: { Cl: 2 },                        hint: '기념사진을 찍을 때 나는 카메라 소리',   color: '#7ac84a', hp: 40, atk: 8,  def: 1, st: [], fx: { flash: { every: 6, range: 2, dur: 1 } }, effect: '플래시: 6초마다 주변 2칸 고블린 기절' },
  { key: 'SS',     label: 'SS',     name: '스스슥',     need: { S: 2 },                         hint: '풀숲에서 뱀이 기어가는 소리',         color: '#5ab84a', hp: 40, atk: 10, def: 1, st: [{ name: 'poison', every: 1, dur: 4, mul: 0.6 }], fx: { seeAll: true }, effect: '뱀의 독기: 회피 · 무시 효과를 꿰뚫고 지속 독' },
  // 3) 속성 · 과학 개그
  { key: 'ONSEN',  label: '온천',   name: '온천 슬라임', need: { FIRE: 1, WATER: 1, S: 1 },      hint: '뜨겁고 차가운 물이 만나 피어오른 유황 김',   color: '#ffb0b8', hp: 56, atk: 6,  def: 2, st: [], healAura: 0.05, fx: { cleanse: true }, effect: '피로 회복: 주변 8칸 아군 회복 + 봉인 해제' },
  { key: 'LEAK',   label: '누전',   name: '누전 슬라임', need: { WATER: 1, ELEC: 1, Li: 1 },      hint: '젖은 손으로 배터리를 만지면 큰일 나요', color: '#4aa8ff', hp: 40, atk: 12, def: 0, st: [{ name: 'chain', every: 1, mul: 0.8 }], decay: true, effect: '감전 주의: 강력한 연쇄 감전 · 공격할 때마다 자신도 체력 −5%' },
  { key: 'ALCH',   label: '연금',   name: '연금술 실패작', need: { U: 1, Fe: 1, C: 1 },           hint: '철로 금을 만들려다 탄생한 수상한 덩어리', color: '#d8b040', hp: 50, atk: 5,  def: 3, st: [], fx: { roundGold: 4 }, effect: '의문의 황금: 공격은 약하지만 라운드(층)를 넘길 때마다 골드' },
  { key: 'POWDER', label: '화약',   name: '화약통',     need: { C: 1, S: 1, N: 1, O: 1 },       hint: '불꽃만 튀면 걷잡을 수 없는 검은 가루',   color: '#d04a3a', hp: 40, atk: 10, def: 1, st: [{ name: 'explode', every: 3, mul: 1.6 }], fx: { crowd: { min: 3, mul: 2 } }, effect: '대폭발: 3번마다 폭발 · 주변에 고블린 3마리 이상이면 폭발 피해 ×2' },
  // 5) v2.64.0 티타늄 비밀 족보 8종 (invuln 주기 무적 · auraHaste 주변 효과 주기 -1 · regen 매초 회복 · thornsRanged 궁수 저격 반사)
  { key: 'TINCAN',  label: '통조림',  name: 'TiN 통조림',  need: { Ti: 1, N: 2 },          hint: '뚜껑을 따기 전까지는 아무도 못 건드린다',  color: '#3a6fc0', hp: 60, atk: 5, def: 5, st: [{ name: 'slow', every: 2, dur: 1 }], fx: { invuln: { every: 8, dur: 3 } }, effect: '8초마다 3초간 무적 (피해를 받지 않음)' },
  { key: 'TICTIC',  label: '틱틱',    name: 'TiC TIC 시계', need: { Ti: 2, C: 2 },          hint: '둘씩 짝지어 똑딱거리는 소리',            color: '#e8e8f0', hp: 52, atk: 6, def: 3, st: [{ name: 'stun', every: 3, dur: 1 }], fx: { auraHaste: 1, auraAtk: 0.1 }, effect: '주변 8칸 슬라임 효과 발동 주기 -1 · 공격 +10%' },
  { key: 'TITAN',   label: 'TITAN',   name: '타이탄',      need: { Ti: 2, Fe: 1, N: 1 },   hint: '신화 속 거인의 이름을 닮은 갑옷',        color: '#c9cfe0', hp: 110, atk: 8, def: 5, st: [{ name: 'stun', every: 3, dur: 1 }], fx: { guard: 0.25 }, effect: '거대한 체력 · 받는 피해 -25%' },
  { key: 'TIRE',    label: 'TiRE',    name: '타이어',      need: { Ti: 1, C: 2 },          hint: '둥글게 굴러가는 검은 고무',              color: '#3a3c44', hp: 70, atk: 9, def: 4, st: [{ name: 'stun', every: 3, dur: 1 }], fx: { knock: 3 }, effect: '3번에 1번 고블린을 한 칸 뒤로 밀어냄 (보스 제외)' },
  { key: 'TIFOIL',  label: '은박지',  name: '은박지 모자', need: { Ti: 1, F: 1 },          hint: '전파를 막는다는 반짝이 모자',            color: '#d8dbe6', hp: 56, atk: 6, def: 4, st: [{ name: 'corrode', every: 1, dur: 3, mul: 0.5 }], fx: { thorns: 0.3, thornsRanged: 1.2 }, effect: '받은 공격 30% 반사 · 궁수 저격은 120% 반사' },
  { key: 'TIPHONE', label: '티폰',    name: 'TiPhone',     need: { Ti: 1, ELEC: 1, Li: 1 }, hint: '손 안에서 빛나는 작은 전기 상자',       color: '#8ad8ff', hp: 46, atk: 9, def: 2, st: [{ name: 'chain', every: 1, mul: 0.6 }], fx: { auraAtk: 0.15 }, effect: '연쇄 감전 · 주변 8칸 슬라임 공격 +15%' },
  { key: 'TIPAN',   label: '프라이팬', name: '프라이팬',   need: { Ti: 1, FIRE: 1 },       hint: '달걀이 지글지글 익는 납작한 무언가',     color: '#5a5d68', hp: 60, atk: 8, def: 5, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.6 }], fx: { thorns: 0.5 }, effect: '받은 공격 50% 반사 · 화상' },
  { key: 'TITOOTH', label: '임플란트', name: '임플란트',   need: { Ti: 1, Ca: 1 },         hint: '치과에서 심는 튼튼한 뿌리',              color: '#f2f2f8', hp: 72, atk: 5, def: 5, st: [{ name: 'stun', every: 4, dur: 1 }], fx: { regen: 0.02 }, effect: '매초 최대 체력 2% 회복 · 높은 방어' },
  // 4) v2.63.0 라듐 히든 조합 5종
  { key: 'RAD',    label: 'RAD',    name: '래드',       need: { Ra: 1, U: 1 },                  hint: '이름부터 빛나는 위험 신호',            color: '#7aff3a', hp: 44, atk: 12, def: 1, st: [{ name: 'decay', every: 1, dur: 3, mul: 0.9, cap: 6 }, { name: 'radiate', every: 1, dur: 3, mul: 0.6, aoe: 0.4 }], effect: '광역 피폭 + 강한 붕괴 폭발 (표식 최대 6개)' },
  { key: 'RARE',   label: 'RARE',   name: '레어',       need: { Ra: 1, Fe: 1 },                 hint: '쉽게 볼 수 없는 희귀한 조합',          color: '#f3c23a', hp: 60, atk: 10, def: 4, st: [{ name: 'decay', every: 1, dur: 3, mul: 0.6, cap: 5 }], fx: { eliteDmg: 0.6, killGold: 3 }, effect: '대장 · 중갑 · 주술사 · 공성 · 요리사 · 보스에게 피해 +60% · 처치 시 추가 골드 · 붕괴' },
  { key: 'RAGE',   label: 'RAGE',   name: '분노',       need: { Ra: 1, FIRE: 1 },               hint: '참지 못하고 폭발하는 붉은 분노',        color: '#ff4a2a', hp: 40, atk: 9,  def: 0, st: [{ name: 'decay', every: 1, dur: 3, mul: 0.7, cap: 5 }, { name: 'burn', every: 1, dur: 2, mul: 0.4 }], fx: { rage: { step: 0.08, max: 1.0 } }, effect: '때릴수록 공격 · 붕괴 폭발이 강해짐 (최대 +100%, 라운드마다 초기화)' },
  { key: 'RAIL',   label: 'RAIL',   name: '레일',       need: { Ra: 1, Li: 1, I: 1 },           hint: '직선으로 쭉 뻗어나가는 궤도',          color: '#d8f0ff', hp: 40, atk: 11, def: 1, pierce: true, st: [{ name: 'decay', every: 1, dur: 3, mul: 0.6, cap: 5 }], fx: { rail: 3, railMul: 0.4 }, effect: '관통 · 뒤따르는 고블린 3마리까지 40% 피해 + 붕괴 표식' },
  { key: 'GLOW',   label: '야광시계', name: '야광 시계', need: { Ra: 1, Ca: 1 },                 hint: '불 꺼진 방에서도 혼자 빛나는 바늘',      color: '#c8ff5a', hp: 56, atk: 7,  def: 3, st: [{ name: 'decay', every: 1, dur: 3, mul: 0.5, cap: 5 }], fx: { auraAtk: 0.2, auraDef: 0.1, seeAll: true }, effect: '주변 8칸 슬라임 공격 +20% · 받는 피해 -10% · 폭식 고블린에게도 공격 · 붕괴' },
  { key: 'BARB',   label: '철조망', name: '철조망 슬라임', need: { Fe: 2, Na: 1 },            hint: '두르면 아무도 못 다가오는 가시 울타리',   color: '#878393', hp: 70, atk: 6,  def: 4, st: [{ name: 'defdown', every: 1, dur: 3, val: 1, cap: 6 }], fx: { thorns: 0.4 }, effect: '반격 방벽: 받은 공격의 40% 반사 · 공격할 때마다 고블린 방어 깎기' },
  { key: 'CONC',   label: '콘크리트', name: '콘크리트 슬라임', need: { Ca: 1, Si: 1, WATER: 1 }, hint: '물에 개어 굳히면 무엇보다 단단한 덩어리',   color: '#979293', hp: 130, atk: 3, def: 7, st: [], fx: { share: 0.25 }, effect: '흡수 방벽: 주변 8칸 슬라임이 받는 피해의 25%를 대신 받음' },
  { key: 'BULK',   label: '격벽',   name: '비상 격벽 슬라임', need: { Ti: 1, Fe: 1, Mg: 1 },  hint: '위험하면 자동으로 닫히는 노란 줄무늬 문',  color: '#77767d', hp: 90, atk: 5,  def: 6, st: [], fx: { lastStand: 30 }, effect: '생존 방벽: 자신과 주변 8칸 슬라임이 쓰러질 피해를 받으면 체력 1로 버팀 (재사용 30초)' },
  { key: 'BWALL',  label: '방파제', name: '방파제 슬라임', need: { WATER: 1, Ca: 1, Ti: 1 },  hint: '파도를 부수는 삐죽한 콘크리트 블록',       color: '#6eadbf', hp: 80, atk: 4,  def: 5, st: [{ name: 'slow', every: 1, dur: 2 }], fx: { expose: 0.25 }, effect: '노출 방벽: 자신과 주변 8칸 칸에 갇힌 고블린이 받는 모든 피해(슬라임·메가) +25% · 둔화' },
  { key: 'GATE',   label: '차단기', name: '차단기 슬라임', need: { Fe: 1, ELEC: 1, S: 1 },    hint: '경광등이 번쩍이는 건널목 막대',            color: '#736b79', hp: 75, atk: 5,  def: 4, st: [], fx: { gate: 0.3 }, effect: '감속 방벽: 주변 3×3칸을 걷는 고블린의 이동 속도 -30% · 보스 제외' },
  { key: 'OZONE',  label: '오존수', name: '오존수 슬라임', need: { WATER: 1, ELEC: 1, O: 2, N: 1 }, hint: '공기에 번개가 치면 생기는 상쾌한 냄새의 물',   color: '#8a6fe0', hp: 56, atk: 5,  def: 2, st: [], fx: { purify: 0.4 }, effect: '세정: 받는 피해의 40%를 치유로 바꿔 주변 8칸 슬라임에게 나눠 줍니다' },
  { key: 'PASTE',  label: '치약',   name: '치약 슬라임', need: { F: 1, Ca: 1, O: 1 },            hint: '식후 3분 이내에 꼭 필요한 하얀 거품',   color: '#cfe8ff', hp: 50, atk: 6,  def: 3, st: [], fx: { auraDef: 0.2, cleanse: true }, effect: '상쾌한 코팅: 주변 8칸 슬라임 받는 피해 −20% · 봉인 해제' },
  // 5) v2.76.0 규소 히든 조합 3종
  { key: 'SIPU',     label: 'SiPU',     name: '반도체 칩',     need: { Si: 2, ELEC: 1 },              hint: '컴퓨터의 두뇌가 되는 작고 납작한 칩',   color: '#4e6376', hp: 46, atk: 10, def: 2, st: [{ name: 'chain', every: 1, mul: 0.7 }], fx: { auraAtk: 0.15 }, effect: '연산 가속: 강한 연쇄 감전 · 주변 8칸 슬라임 공격 +15%' },
  { key: 'SISOL',    label: 'SiSOL',    name: '태양전지',      need: { Si: 1, FIRE: 1, ELEC: 1 },     hint: '햇빛을 받아 전기를 만드는 파란 판',     color: '#3a6ad8', hp: 50, atk: 7,  def: 3, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.5 }], fx: { roundGold: 3 }, effect: '태양광 발전: 화상 · 라운드(층)를 넘길 때마다 골드' },
  { key: 'SILICONE', label: 'SiLICONE', name: '실리콘 흡착판', need: { Si: 1, O: 1, C: 1, H: 1 },     hint: '말랑말랑 어디든 착 달라붙는 분홍 고무',  color: '#f5a8d8', hp: 80, atk: 5,  def: 4, st: [{ name: 'slow', every: 1, dur: 3 }], fx: { guard: 0.2 }, effect: '찰싹 흡착: 강한 감속 · 받는 피해 −20%' },
  // 6) v2.78.0 마그네슘 히든 조합 3종
  { key: 'MGSHUT',  label: 'Mg셔터',  name: '마그네슘 셔터', need: { Mg: 1, FIRE: 1, ELEC: 1 },        hint: '찰칵 순간 눈부신 빛을 터뜨리는 렌즈',   color: '#cfd6de', hp: 44, atk: 10, def: 1, st: [{ name: 'burn', every: 2, dur: 2, mul: 0.5 }], fx: { flash: { every: 5, range: 2, dur: 1 } }, effect: '플래시 셔터: 5초마다 주변 2칸 고블린 기절 · 화상' },
  { key: 'MGBIKE',  label: 'Mg바이크', name: '마그네슘 바이크', need: { Mg: 1, Ti: 1, He: 1 },          hint: '깃털처럼 가볍게 달리는 두 바퀴',        color: '#9fd6e0', hp: 54, atk: 8,  def: 3, st: [{ name: 'slow', every: 2, dur: 1 }], fx: { auraHaste: 1, auraAtk: 0.1 }, effect: '초경량 프레임: 주변 8칸 슬라임 효과 발동 주기 -1 · 공격 +10%' },
  { key: 'MGTORCH', label: 'Mg횃불',  name: '마그네슘 횃불', need: { Mg: 1, FIRE: 1, U: 1 },          hint: '어둠을 걷어내는 눈부신 구조 신호',      color: '#ff9d2e', hp: 46, atk: 11, def: 1, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.7, aoe: 0.3 }], fx: { seeAll: true }, effect: '조명탄 신호: 회피 · 무시 효과를 꿰뚫고 범위 화상' },
  // 6) v2.138.0 구리 · 수은 · 인 비밀 족보 9종 (전부 3마리 이상: 속성 합성 · 화합물과 겹치지 않도록)
  { key: 'COIL',       label: 'COIL',    name: '코일',     need: { Cu: 2, ELEC: 1 },         hint: '감을수록 전기가 흐르는 구리 줄',       color: '#d2691e', hp: 48, atk: 9,  def: 2, st: [{ name: 'chain', every: 2, mul: 0.6 }], fx: { conduct: 0.6 }, effect: '전자기 유도: 연쇄 감전 · 주변 8칸 연쇄 슬라임 위력 +60%' },
  { key: 'LAMP',       label: 'LAMP',    name: '형광등',   need: { Hg: 1, ELEC: 1, He: 1 },   hint: '켜질 때 깜빡이는 긴 유리관',           color: '#cfeff5', hp: 44, atk: 9,  def: 1, st: [{ name: 'mercury', every: 2, dur: 3, pct: 0.02 }], fx: { auraAtk: 0.15 }, effect: '수은등: 최대 체력 비율 피해 · 주변 8칸 슬라임 공격 +15%' },
  { key: 'MATCH',      label: 'MATCH',   name: '성냥',     need: { P: 1, S: 1, O: 1 },        hint: '그으면 불이 붙는 작은 막대',           color: '#e04a3a', hp: 38, atk: 11, def: 0, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.9, aoe: 0.3 }], fx: { ignite: 1 }, effect: '마찰 발화: 화상 · 독에 걸린 고블린에게 추가 피해' },
  { key: 'EMAGNET',    label: 'EMAG',    name: '전자석',   need: { Cu: 1, Fe: 1, ELEC: 1 },   hint: '전기를 흘리면 달라붙는 쇳덩이',         color: '#b0642d', hp: 62, atk: 8,  def: 4, st: [{ name: 'stun', every: 2, dur: 1 }, { name: 'defdown', every: 1, dur: 3, val: 1.5, cap: 8 }], fx: { conduct: 0.3 }, effect: '전자기력: 기절 · 방어 깎기 · 연쇄 위력 +30%' },
  { key: 'THERMO',     label: 'THERMO',  name: '온도계',   need: { Hg: 1, FIRE: 1, C: 1 },    hint: '열이 오를수록 올라가는 은색 줄',       color: '#e6ecf2', hp: 46, atk: 8,  def: 2, st: [{ name: 'mercury', every: 1, dur: 3, pct: 0.03 }], effect: '온도 감지: 고블린 최대 체력의 3%씩 방어 무시 피해' },
  { key: 'AMALGAM',    label: 'AMALGAM', name: '아말감',   need: { Hg: 2, Ca: 1 },            hint: '이를 메울 때 쓰는 은빛 합금',           color: '#b8c2cc', hp: 72, atk: 7,  def: 5, st: [{ name: 'mercury', every: 1, dur: 3, pct: 0.02 }], fx: { guard: 0.2 }, effect: '단단한 충전재: 받는 피해 −20% · 비율 피해' },
  { key: 'FERTILIZER', label: 'FERT',    name: '비료',     need: { P: 1, N: 1, Ca: 1 },       hint: '뿌리면 새싹이 돋는 자루',               color: '#c8b27a', hp: 60, atk: 6,  def: 3, st: [], fx: { regen: 0.03, auraAtk: 0.1 }, effect: '성장 촉진: 매초 최대 체력 3% 회복 · 주변 8칸 슬라임 공격 +10%' },
  { key: 'GLOWSTICK',  label: 'GLOWST',  name: '야광봉',   need: { P: 1, O: 1, ELEC: 1 },     hint: '꺾으면 밤새 빛나는 막대',               color: '#b6ff3a', hp: 50, atk: 7,  def: 2, st: [{ name: 'slow', every: 2, dur: 1 }], fx: { auraDef: 0.15, seeAll: true }, effect: '야광 신호: 주변 8칸 받는 피해 −15% · 폭식 고블린에게도 공격 · 감속' },
  { key: 'COPPERCOIN', label: 'CUCOIN',  name: '구리 동전', need: { Cu: 1, C: 1, O: 1 },       hint: '짤랑, 주머니 속 갈색 동전',             color: '#c8763a', hp: 46, atk: 10, def: 2, st: [], fx: { killGold: 3 }, effect: '구리 동전: 처치 시 추가 골드 · 높은 공격' },
  // v2.146.0 은 · 브로민 · 코발트 비밀 족보 6종
  { key: 'MIRROR', label: 'MIRROR', name: '거울', need: { Ag: 1, Si: 1, O: 1 }, hint: '왼손을 들면 오른손을 드는 친구', color: '#a9c8e8', hp: 58, atk: 7, def: 4, st: [], fx: { thorns: 0.5, thornsRanged: 1, plate: 0.2 }, effect: '비추기: 받은 공격 50% 반사 · 궁수 저격은 100% 반사 · 은도금' },
  { key: 'SILVERSPOON', label: '은수저', name: '은수저', need: { Ag: 2, Fe: 1 }, hint: '물고 태어나면 부럽다는 식기', color: '#c9c6d6', hp: 60, atk: 8, def: 3, st: [{ name: 'defdown', every: 1, dur: 3, val: 1.5, cap: 8 }], fx: { cleanse: true, plate: 0.3 }, effect: '독 감별: 봉인 해제 · 은도금(지속 피해 +30%) · 방어 깎기' },
  { key: 'CAMERA', label: 'CAMERA', name: '카메라', need: { Ag: 1, Br: 1, ELEC: 1 }, hint: '필름에 순간을 담는 상자', color: '#8d8f98', hp: 48, atk: 9, def: 2, st: [{ name: 'healcut', every: 1, dur: 3 }], fx: { flash: { every: 6, range: 2, dur: 1 } }, effect: '셔터: 6초마다 주변 2칸 고블린 기절 · 재생 차단' },
  { key: 'EXTINGUISHER', label: '소화기', name: '소화기', need: { Br: 1, C: 1, F: 1 }, hint: '안전핀을 뽑고 불을 향해', color: '#e0453a', hp: 56, atk: 9, def: 2, st: [{ name: 'healcut', every: 1, dur: 3 }, { name: 'suffocate', every: 1, dur: 2, aoe: 0.5 }], fx: { knock: 4 }, effect: '분사: 주변 피해 · 질식 · 재생 차단 · 4번에 1번 넉백 (보스 제외)' },
  { key: 'BATTERY', label: 'BATTERY', name: '배터리', need: { Li: 1, Co: 1, O: 1 }, hint: '다 쓰면 충전해서 또 쓰는 힘', color: '#2f7bf0', hp: 44, atk: 9, def: 2, st: [{ name: 'chain', every: 1, mul: 0.5 }], fx: { auraAtk: 0.25 }, effect: '전력 공급: 주변 8칸 슬라임 공격 +25% · 연쇄' },
  { key: 'BLUEGLASS', label: '파란유리', name: '파란 유리', need: { Co: 1, Si: 1, O: 1 }, hint: '성당 창문을 물들인 바닷빛', color: '#1f8cf0', hp: 50, atk: 10, def: 3, st: [{ name: 'radiate', every: 1, dur: 3, mul: 0.6 }], fx: { gamma: 1.2 }, effect: '푸른 광선: 3번에 1번 뒤쪽 2칸까지 공격력 120% 관통' },
];

// 속성 합성 (촉매 1개 + 서로 다른 속성 슬라임 2마리). pair 순서 무관
export const FUSIONS = [
  { key: 'STEAM',  label: '수증기',   pair: ['water', 'fire'],   color: '#d8e4ee', hp: 40, atk: 6,  def: 1, st: [{ name: 'slow', every: 1, dur: 2 }, { name: 'suffocate', every: 1, dur: 2 }] },
  { key: 'PLASMA', label: '플라즈마', pair: ['elec', 'fire'],    color: '#ff5fd2', hp: 34, atk: 11, def: 0, pierce: true, st: [{ name: 'burn', every: 1, dur: 2, mul: 0.5 }] },
  { key: 'SHOCK',  label: '감전수',   pair: ['water', 'elec'],   color: '#5fd4ff', hp: 38, atk: 7,  def: 1, st: [{ name: 'chain', every: 1, mul: 0.6 }, { name: 'slow', every: 2, dur: 1 }] },
  { key: 'FROST',  label: '서리',     pair: ['ice', 'water'],    color: '#c9f3ff', hp: 40, atk: 5,  def: 2, st: [{ name: 'freeze', every: 1, dur: 2 }] },
  { key: 'STORM',  label: '화염폭풍', pair: ['wind', 'fire'],    color: '#ff9d2e', hp: 34, atk: 8,  def: 0, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.6, aoe: 0.4 }] },
  { key: 'MUD',    label: '진흙',     pair: ['earth', 'water'],  color: '#8a6a3a', hp: 60, atk: 5,  def: 4, st: [{ name: 'slow', every: 1, dur: 3 }, { name: 'defdown', every: 1, dur: 3, val: 1.5, cap: 8 }] },
  { key: 'MIASMA', label: '독안개',   pair: ['poison', 'wind'],  color: '#9fd14f', hp: 34, atk: 6,  def: 1, st: [{ name: 'poison', every: 1, dur: 4, mul: 0.6, aoe: 0.4 }] },
  { key: 'FUSION', label: '핵융합',   pair: ['rad', 'fire'],     color: '#e05cff', hp: 45, atk: 14, def: 2, pierce: true, decay: true, st: [{ name: 'radiate', every: 1, dur: 3, mul: 0.7, aoe: 0.5 }] },
  // ---- 확장 20종: 8속성의 모든 두 속성 쌍(28쌍)이 결과를 갖도록 ----
  { key: 'FROSTFIRE', label: '얼음불꽃', pair: ['fire', 'ice'],     color: '#7fd8ff', hp: 36, atk: 9,  def: 1, st: [{ name: 'burn', every: 1, dur: 2, mul: 0.5 }, { name: 'freeze', every: 3, dur: 1 }] },
  { key: 'LAVA',      label: '용암',     pair: ['fire', 'earth'],   color: '#ff5a1f', hp: 62, atk: 8,  def: 4, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.6 }, { name: 'defdown', every: 1, dur: 3, val: 1.5, cap: 8 }] },
  { key: 'NAPALM',    label: '네이팜',   pair: ['fire', 'poison'],  color: '#ff7a2a', hp: 34, atk: 9,  def: 0, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.6, aoe: 0.3 }, { name: 'poison', every: 1, dur: 3, mul: 0.4 }] },
  { key: 'RAINSTORM', label: '폭풍우',   pair: ['water', 'wind'],   color: '#5a6f8f', hp: 40, atk: 6,  def: 1, st: [{ name: 'slow', every: 1, dur: 2 }, { name: 'suffocate', every: 2, dur: 2 }] },
  { key: 'ACIDRAIN',  label: '산성비',   pair: ['water', 'poison'], color: '#b8e04a', hp: 38, atk: 7,  def: 1, st: [{ name: 'corrode', every: 1, dur: 3, mul: 0.6, aoe: 0.3 }] },
  { key: 'HEAVYWATER',label: '중수',     pair: ['water', 'rad'],    color: '#3a5fd0', hp: 46, atk: 9,  def: 2, st: [{ name: 'radiate', every: 1, dur: 3, mul: 0.6 }, { name: 'slow', every: 2, dur: 1 }] },
  { key: 'AURORA',    label: '오로라',   pair: ['elec', 'ice'],     color: '#6fffd0', hp: 38, atk: 8,  def: 1, st: [{ name: 'chain', every: 1, mul: 0.5 }, { name: 'freeze', every: 2, dur: 1 }] },
  { key: 'THUNDER',   label: '뇌운',     pair: ['elec', 'wind'],    color: '#4a4f6a', hp: 36, atk: 10, def: 0, st: [{ name: 'chain', every: 1, mul: 0.8 }] },
  { key: 'MAGNET',    label: '자석',     pair: ['elec', 'earth'],   color: '#c94040', hp: 58, atk: 7,  def: 4, st: [{ name: 'stun', every: 2, dur: 1 }, { name: 'defdown', every: 1, dur: 3, val: 1.5, cap: 8 }] },
  { key: 'NEURO',     label: '신경독',   pair: ['elec', 'poison'],  color: '#c8ff4a', hp: 34, atk: 8,  def: 0, st: [{ name: 'stun', every: 3, dur: 1 }, { name: 'poison', every: 1, dur: 4, mul: 0.6 }] },
  { key: 'GAMMA',     label: '감마선',   pair: ['elec', 'rad'],     color: '#7aff5a', hp: 34, atk: 13, def: 0, pierce: true, st: [{ name: 'radiate', every: 1, dur: 2, mul: 0.5 }] },
  { key: 'BLIZZARD',  label: '눈보라',   pair: ['ice', 'wind'],     color: '#e6f6ff', hp: 40, atk: 6,  def: 1, st: [{ name: 'freeze', every: 2, dur: 1 }, { name: 'slow', every: 1, dur: 2 }] },
  { key: 'PERMAFROST',label: '영구동토', pair: ['ice', 'earth'],    color: '#a8c8d8', hp: 72, atk: 5,  def: 6, st: [{ name: 'freeze', every: 3, dur: 1 }, { name: 'defdown', every: 1, dur: 3, val: 1, cap: 6 }] },
  { key: 'TOXICICE',  label: '독고드름', pair: ['ice', 'poison'],   color: '#9fe89a', hp: 38, atk: 7,  def: 1, st: [{ name: 'poison', every: 1, dur: 4, mul: 0.6 }, { name: 'freeze', every: 3, dur: 1 }] },
  { key: 'CRYO',      label: '핵동결',   pair: ['ice', 'rad'],      color: '#c0f0ff', hp: 44, atk: 10, def: 2, st: [{ name: 'freeze', every: 2, dur: 1 }, { name: 'radiate', every: 1, dur: 2, mul: 0.5 }] },
  { key: 'SANDSTORM', label: '모래폭풍', pair: ['wind', 'earth'],   color: '#d8b46a', hp: 46, atk: 7,  def: 2, st: [{ name: 'stun', every: 3, dur: 1 }, { name: 'defdown', every: 1, dur: 2, val: 1, cap: 6 }] },
  { key: 'FALLOUT',   label: '낙진',     pair: ['wind', 'rad'],     color: '#8a8f6a', hp: 40, atk: 9,  def: 1, st: [{ name: 'radiate', every: 1, dur: 3, mul: 0.5, aoe: 0.5 }] },
  { key: 'SWAMP',     label: '독늪',     pair: ['earth', 'poison'], color: '#5f7a3a', hp: 56, atk: 6,  def: 3, st: [{ name: 'poison', every: 1, dur: 4, mul: 0.5 }, { name: 'slow', every: 1, dur: 2 }] },
  { key: 'ORE',       label: '우라늄광석', pair: ['earth', 'rad'],  color: '#5a5f6a', hp: 70, atk: 9,  def: 5, st: [{ name: 'radiate', every: 1, dur: 3, mul: 0.5 }] },
  // ---- v2.63.0 라듐 전용 속성 합성: 재료 중 하나가 라듐(Ra)일 때만 (needEl) 일반 방사 합성 대신 나온다. alt = 같은 결과가 나오는 다른 속성 쌍 ----
  { key: 'RAORE',  label: '라듐 광석', needEl: 'Ra', pair: ['rad', 'earth'], color: '#9ad43a', hp: 72, atk: 9,  def: 5, st: [{ name: 'decay', every: 1, dur: 3, mul: 0.6, cap: 5 }, { name: 'slow', every: 2, dur: 1 }] },
  { key: 'RAMIST', label: '라듐 안개', needEl: 'Ra', pair: ['rad', 'wind'],  color: '#bfe8c8', hp: 40, atk: 8,  def: 1, st: [{ name: 'decay', every: 1, dur: 3, mul: 0.5, cap: 5 }, { name: 'radiate', every: 1, dur: 3, mul: 0.4, aoe: 0.4 }] },
  { key: 'RAHEAT', label: '라듐 열선', needEl: 'Ra', pair: ['rad', 'fire'], alt: ['rad', 'elec'], color: '#ff9d2e', hp: 36, atk: 13, def: 0, pierce: true, st: [{ name: 'decay', every: 1, dur: 2, mul: 0.7, cap: 8 }] },
  // ---- v2.76.0 규소 전용 속성 합성: 재료 중 하나가 규소(Si)일 때만 (대지 + 불 / 전기 / 독) ----
  { key: 'Si_FIRE',   label: '용융 규소',   needEl: 'Si', pair: ['earth', 'fire'],   color: '#f2a03a', hp: 50, atk: 11, def: 2, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.8, aoe: 0.3 }, { name: 'slow', every: 2, dur: 1 }] },
  { key: 'Si_ELEC',   label: '활성 규소',   needEl: 'Si', pair: ['earth', 'elec'],   color: '#3aa8ff', hp: 44, atk: 10, def: 2, st: [{ name: 'chain', every: 1, mul: 0.6 }, { name: 'stun', every: 4, dur: 1 }] },
  { key: 'Si_POISON', label: '다공성 규소', needEl: 'Si', pair: ['earth', 'poison'], color: '#8fd14f', hp: 48, atk: 8,  def: 2, st: [{ name: 'poison', every: 1, dur: 4, mul: 0.6 }, { name: 'corrode', every: 2, dur: 3, mul: 0.4 }] },
  // ---- v2.78.0 마그네슘 전용 속성 합성: 재료 중 하나가 마그네슘(Mg)일 때만 (대지 + 불 / 물 / 얼음) ----
  { key: 'Mg_FIRE',  label: '백열 마그네슘', needEl: 'Mg', pair: ['earth', 'fire'],  color: '#fff1c8', hp: 46, atk: 12, def: 1, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.8, aoe: 0.4 }] },
  { key: 'Mg_WATER', label: '기포 마그네슘', needEl: 'Mg', pair: ['earth', 'water'], color: '#cfe3f2', hp: 57, atk: 9,  def: 2, st: [{ name: 'slow', every: 1, dur: 2 }], fx: { knock: 4 } },
  { key: 'Mg_ICE',   label: '서리 마그네슘', needEl: 'Mg', pair: ['earth', 'ice'],   color: '#9fe3ff', hp: 55, atk: 10, def: 3, st: [{ name: 'freeze', every: 3, dur: 1 }], fx: { thorns: 0.2 } },
  // ---- v2.137.0 구리 · 수은 · 인 전용 속성 합성 (needEl) ----
  { key: 'Cu_POISON', label: '부식동',   needEl: 'Cu', pair: ['earth', 'poison'], color: '#4fb8a0', hp: 52, atk: 8,  def: 3, st: [{ name: 'corrode', every: 1, dur: 3, mul: 0.7 }] },
  { key: 'Cu_FIRE',   label: '용융동',   needEl: 'Cu', pair: ['earth', 'fire'],   color: '#e0742a', hp: 50, atk: 12, def: 2, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.8, aoe: 0.3 }] },
  { key: 'Cu_ELEC',   label: '전도동',   needEl: 'Cu', pair: ['earth', 'elec'],   color: '#ffb347', hp: 44, atk: 11, def: 1, fx: { conduct: 0.5 }, st: [{ name: 'chain', every: 1, mul: 0.8 }] },
  { key: 'Hg_ICE',    label: '응고수은', needEl: 'Hg', pair: ['water', 'ice'],    color: '#dfe6ee', hp: 52, atk: 7,  def: 4, st: [{ name: 'freeze', every: 3, dur: 1 }, { name: 'mercury', every: 1, dur: 3, pct: 0.015 }] },
  { key: 'Hg_EARTH',  label: '수은광맥', needEl: 'Hg', pair: ['water', 'earth'],  color: '#b0b8c4', hp: 60, atk: 7,  def: 4, st: [{ name: 'mercury', every: 1, dur: 3, pct: 0.02 }, { name: 'slow', every: 2, dur: 1 }] },
  { key: 'Hg_FIRE',   label: '수은증기', needEl: 'Hg', pair: ['water', 'fire'],   color: '#e9eef2', hp: 38, atk: 12, def: 0, st: [{ name: 'mercury', every: 1, dur: 3, pct: 0.02, aoe: 0.5 }] },
  { key: 'P_EARTH',   label: '인회석',   needEl: 'P',  pair: ['poison', 'earth'], color: '#9a3a3a', hp: 62, atk: 7,  def: 4, st: [{ name: 'stun', every: 3, dur: 1 }, { name: 'poison', every: 1, dur: 4, mul: 0.5 }] },
  { key: 'P_FIRE',    label: '인광화염', needEl: 'P',  pair: ['poison', 'fire'],  color: '#ffa53a', hp: 40, atk: 13, def: 0, fx: { ignite: 1 }, st: [{ name: 'burn', every: 1, dur: 3, mul: 0.8, aoe: 0.4 }] },
  { key: 'P_WATER',   label: '인산',     needEl: 'P',  pair: ['poison', 'water'], color: '#b8e04a', hp: 50, atk: 8,  def: 2, st: [{ name: 'corrode', every: 1, dur: 3, mul: 0.6 }, { name: 'slow', every: 2, dur: 1 }] },
  { key: 'MUTAGEN',   label: '돌연변이', pair: ['poison', 'rad'],   color: '#a64dff', hp: 42, atk: 11, def: 1, decay: true, st: [{ name: 'poison', every: 1, dur: 3, mul: 0.6 }, { name: 'radiate', every: 1, dur: 3, mul: 0.6, aoe: 0.3 }] },
];

export const GOBLINS = {
  normal:  { name: '일반', desc: '슬라임을 공격하지 않음',   ch: '일', hp: 20,  atk: 0,  def: 0, spd: 1, leak: 1,  color: '#6cbf4b', weak: [], resist: [] },
  fighter: { name: '전투', desc: '높은 체력·방어',   ch: '전', hp: 45,  atk: 5,  def: 2, spd: 1, leak: 2,  color: '#c96a3a', weak: ['elec'], resist: ['earth'] },
  mage:    { name: '마법', desc: '3번에 1번 슬라임 봉인',   ch: '마', hp: 25,  atk: 3,  def: 0, spd: 1, leak: 2,  color: '#8f6bd6', weak: ['earth', 'ice'], resist: ['fire'] },
  rider:   { name: '기마', desc: '2칸씩 이동',   ch: '기', hp: 22,  atk: 4,  def: 1, spd: 2, leak: 2,  color: '#d6b13c', weak: ['water', 'ice'], resist: ['wind'] },
  archer:  { name: '궁수', desc: '앞 2칸 슬라임 저격',   ch: '궁', hp: 18,  atk: 4,  def: 0, spd: 1, leak: 2,  range: 2, color: '#4fb39a', weak: ['wind'], resist: ['water'] },
  captain: { name: '대장', desc: '주변 고블린 공격·방어 강화',   ch: '대', hp: 40,  atk: 5,  def: 2, spd: 1, leak: 3,  aura: true, color: '#d64a4a', weak: ['fire'], resist: ['elec'] },
  giant:   { name: '초대형', desc: '보스 · 챕터 X-10 이벤트 · 탑 30·70…층 · 1.5칸 크기, 모든 슬라임과 싸우고 모든 슬라임에게 피해를 받음, 메가 구역에서는 메가를 2배 피해로 짓밟고 + 모양 5칸 슬라임에 충격파, 속성 상성 없음, 빙결·기절 면역, 피폭 내성 50%, 느림', ch: '초', hp: 1200, atk: 20, def: 1, spd: 0.5, leak: 10, multi: 1, size: 1.5, fatigue: 0.2, megaStomp: true, chAnchor: true, stRes: { radiate: 0.5 }, immune: ['freeze', 'stun'], color: '#7a5a3a', weak: [], resist: [] }, // 속성 상성 없음 (v2.4.3) · 2틱에 1칸, 2칸 크기
  smart:   { name: '지능형', desc: '함정 1회 회피, 상태이상 정화', ch: '지', hp: 30,  atk: 4,  def: 1, spd: 1, leak: 3,  evade: 1, cleanse: true, color: '#3ab0d6', weak: ['water'], resist: ['poison'] },
  // ---- 개편 추가 4종 ----
  glutton: { name: '폭식', desc: '보스 · 챕터 X-10 이벤트 · 탑 40·80…층 · 1.5칸 크기, Lv2 이하 슬라임을 먹어 치우며 지나감 (한 입마다 최대 체력 +10%·최대 +50%, 체력 30% 회복, Lv2 이하의 피해 무시), Lv3 이상에서는 갇힘', ch: '폭', hp: 500, atk: 4, def: 4, spd: 1, leak: 3, eatLv: 2, size: 1.5, fatigue: 0.2, color: '#6d8a3a', weak: [], resist: ['water', 'rad'] }, // v2.6.0
  gasmask: { name: '방독', desc: '독·질식 면역', ch: '독', hp: 34,  atk: 4,  def: 1, spd: 1, leak: 2,  immune: ['poison', 'suffocate'], color: '#5f7a4a', weak: ['fire', 'elec'], resist: ['poison', 'wind'] }, // 독·질식 면역
  armored: { name: '중갑', desc: '방어 6 (관통 슬라임에 약함)', ch: '갑', hp: 70,  atk: 4,  def: 6, spd: 1, leak: 3,  color: '#8e96a3', weak: ['elec'], resist: ['earth', 'fire'] }, // 방어 6 (관통 슬라임에 약함)
  shaman:  { name: '주술사', desc: '2초마다 주변 고블린 8% 회복', ch: '주', hp: 26, atk: 2,  def: 0, spd: 1, leak: 2,  heal: 0.08, color: '#4b4f7a', weak: ['rad'], resist: ['ice'] }, // 2틱마다 앞뒤 2칸 고블린 최대HP 8% 회복
  siege:   { name: '공성', desc: '무한의 탑 40층부터 · 필드의 메가 수만큼 등장 · 메가 구역에서는 메가를 직접 공격 (공격 x4)', ch: '공', hp: 60, atk: 5, def: 3, spd: 1, leak: 3, megaStomp: true, megaMul: 4, special: true, scale: 1.4, color: '#c04848', weak: ['elec'], resist: ['earth'] }, // v2.21.0 메가 전용
  shield:  { name: '철벽 방패 고블린', desc: '레이드 보스 · 챕터 X-10 이벤트 · 탑 20·60…층(탑 · 챕터에서는 평범하게 쓰러지는 보스) · 죽지 않는 탱커: 3×3 전장에서 3분 동안 누가 더 많은 피해를 주는지 겨룸, 공격하지 않고 전장 안을 돌아다니며 방어만 함, 기절 · 빙결 면역', ch: '방', hp: 900, atk: 14, def: 12, spd: 1, leak: 10, size: 1.5, fatigue: 0.2, boss: true, immune: ['stun', 'freeze'], color: '#8e96a3', weak: ['elec'], resist: [] }, // v2.192.1 탑 · 챕터에서 오래 갇히면 체력 감소 (0이라 판이 끝나지 않던 문제 · 레이드는 engine.js에서 0으로 따로 지정) v2.88.0 4번째 레이드 보스
  king:    { name: '고블린 왕', desc: '중간 보스 · 챕터 X-5 · 탑 10·50·90…층 · 1.2칸 크기, 주변 고블린 공격·방어 강화 + 2초마다 8% 회복, 기절 면역', ch: '왕', hp: 500, atk: 6, def: 4, spd: 1, leak: 8, size: 1.2, aura: true, heal: 0.08, boss: true, immune: ['stun'], color: '#e0b030', weak: ['water', 'poison'], resist: ['elec', 'rad'] }, // v2.9.0 보스
  cook:    { name: '요리사', desc: '쓰러지면 주변 고블린 40% 회복 + 공격 +20%', ch: '요', hp: 38, atk: 3,  def: 1, spd: 1, leak: 2,  feast: 0.4, color: '#d9c2a0', weak: ['water'], resist: ['fire'] },  // 쓰러지면 앞뒤 2칸 고블린 40% 회복 + 공격 +20%
};

// 라운드별 편성 [종류, 마릿수]. 목록을 번갈아 섞어 1초에 1마리씩 출발한다.
// 1~4라운드: 경로 한 바퀴(25칸 = 25초) 안에 전원 출발 (최대 25마리)
// 5~10라운드: 두 바퀴(50초) 동안 계속 출발 (26~50마리)
// 초대형(오우거): 편성표상 5라운드부터 1마리 (v2.10.0: 챕터는 X-10 오우거 이벤트에서만, 탑은 21층부터 등장)
export const GIANT_FROM = 5, GIANT_MAX = 1;
export const giantsFor = (chapter, round) => (round >= GIANT_FROM ? Math.min(GIANT_MAX, chapter) : 0);

export const ROUND_TABLE = [
  [['normal', 10]],                                                                                      // 10
  [['normal', 12], ['gasmask', 2]],                                                                      // 14
  [['normal', 10], ['fighter', 6], ['gasmask', 2]],                                                      // 18
  [['normal', 10], ['fighter', 8], ['armored', 2], ['cook', 2]],                                         // 22
  [['normal', 11], ['fighter', 6], ['rider', 8], ['shaman', 2], ['armored', 2], ['giant', 1]],           // 30 (두 바퀴 시작 · 오우거 등장)
  [['normal', 7], ['fighter', 8], ['archer', 8], ['rider', 4], ['cook', 3], ['gasmask', 3], ['glutton', 2], ['giant', 1]], // 36 (폭식 등장)
  [['fighter', 7], ['mage', 8], ['archer', 6], ['rider', 6], ['shaman', 4], ['armored', 6], ['glutton', 2], ['giant', 1]], // 40
  [['normal', 4], ['fighter', 10], ['archer', 6], ['mage', 6], ['captain', 4], ['cook', 4], ['armored', 6], ['glutton', 3], ['giant', 1]], // 44
  [['fighter', 6], ['rider', 8], ['mage', 6], ['captain', 4], ['smart', 8], ['shaman', 6], ['gasmask', 6], ['glutton', 3], ['giant', 1]], // 48
  [['normal', 11], ['fighter', 10], ['armored', 6], ['captain', 4], ['smart', 8], ['shaman', 4], ['cook', 2], ['glutton', 4], ['giant', 1]], // 50
];

// ---------- 챕터 (5개 x 10라운드) ----------
const ROUND_COUNTS = [10, 14, 18, 22, 30, 36, 40, 44, 48, 50];
// 고블린 첫 등장 라운드 (챕터가 올라갈수록 unlockShift만큼 앞당겨짐)
const FIRST_ROUND = { normal: 1, gasmask: 2, fighter: 3, armored: 4, cook: 4, rider: 5, shaman: 5, archer: 6, glutton: 6, mage: 7, captain: 8, smart: 9 };

// 주력(focus) 고블린은 가중치 3, 일반 고블린은 초반에만 많이. 큰 나머지 방식으로 정확히 ROUND_COUNTS를 맞춘다
function genRounds({ focus = [], chapter, unlockShift = 0 }) {
  return ROUND_COUNTS.map((total, i) => {
    const r = i + 1;
    const giantN = giantsFor(chapter, r);
    const types = Object.keys(FIRST_ROUND).filter(k => Math.max(1, FIRST_ROUND[k] - unlockShift) <= r);
    const w = types.map(k => (focus.includes(k) ? 3 : k === 'normal' ? Math.max(0.3, 2 - r * 0.25) : 1));
    const sum = w.reduce((a, b) => a + b, 0), n = total - giantN;
    const raw = w.map(x => (x / sum) * n), cnt = raw.map(Math.floor);
    let left = n - cnt.reduce((a, b) => a + b, 0);
    raw.map((x, k) => [x - Math.floor(x), k]).sort((a, b) => b[0] - a[0]).forEach(([, k]) => { if (left > 0) { cnt[k]++; left--; } });
    const row = types.map((k, j) => [k, cnt[j]]).filter(([, c]) => c > 0);
    if (giantN) row.push(['giant', giantN]);
    return row;
  });
}

// v2.36.0 챕터 6~10 (고난도 · 적응형 난이도 없음): 무한의 탑 floorEq층을 오를 수 있는 전투력에 맞춘 고정 난이도
//  체력 배율 = EXT_BASE.hp × 탑 층당 성장^(floorEq − EXT_BASE.floor), 공격 배율은 그 제곱근 비율 (탑과 같은 성장 규칙)
//  EXT_BASE = 자동 플레이 기준 '탑 floor층 도달 전투력'으로 챕터 승률 약 50%가 되는 배율 (tools 시뮬레이션으로 보정)
export const EXT_BASE = { floor: 41, hp: 580, atk: 11 };   // 시뮬레이션: 강화48 + 현자의 돌 60 (탑 약 41층) → 체력 ×580에서 승률 약 50%
export const EXT_FLOOR = { 6: 60, 7: 70, 8: 80, 9: 90, 10: 100 };
export const EXT_GROWTH = 1.15;   // v2.122.0 챕터 6 기준(탑 60층 상당)에서 챕터마다 더 가파르게 (기존 1.14): 챕터 10 체력 약 ×1.4
function EXT_CHAPTERS() {
  const mk = (id, name, path, pathLabel, boost, goldMul, color, focus) => {
    const k = Math.pow(1.14, EXT_FLOOR[6] - EXT_BASE.floor) * Math.pow(EXT_GROWTH, EXT_FLOOR[id] - EXT_FLOOR[6]);
    return { id, name, path, pathLabel, hpMul: +(EXT_BASE.hp * k).toFixed(1), atkMul: +(EXT_BASE.atk * Math.sqrt(k)).toFixed(2), boost, goldMul, unlockAll: true, color, floorEq: EXT_FLOOR[id], rounds: genRounds({ focus, chapter: id, unlockShift: 4 }) };
  };
  return [
    mk(6, '사막 유적', 'rows', 'ㄹ자 (가로)', { fire: 1.25, water: 0.8 }, 6, '#4f4128', ['armored', 'archer', 'rider']),
    mk(7, '번개 고원', 'cols', 'ㄹ자 (세로)', { elec: 1.25, earth: 0.8 }, 7.5, '#2c3a55', ['rider', 'smart', 'captain']),
    mk(8, '심해 신전', 'spiral', '나선 (바깥→가운데)', { water: 1.25, fire: 0.75 }, 9, '#1f3a4a', ['gasmask', 'shaman', 'armored']),
    mk(9, '방사능 폐허', 'rowsRev', 'ㄹ자 (아래→위)', { rad: 1.25, poison: 0.8 }, 11, '#33402a', ['mage', 'smart', 'shaman', 'captain']),
    mk(10, '고블린 황제의 탑', 'colsRev', 'ㄹ자 (오른쪽→왼쪽)', {}, 13, '#45263a', ['captain', 'armored', 'mage', 'rider', 'shaman']),
  ];
}
// v2.37.0 챕터 디버프: 챕터 1 → 10으로 갈수록 점점 강해지는 고정 약화 (플레이어 쪽만 · 챕터 화면과 판 위에 표시)
//  drop: 슬라임 지급 간격 배수 · slimeHp: 슬라임(메가 포함) 체력 배수 · baseHp: 거점 체력 배수 · atk: 슬라임(메가 포함) 공격 배수
//  comp: 1~5챕터 고블린 체력 보정 (표시 안 함) — 디버프를 넣어도 스펙별 승률 45~50% 유지 (시뮬레이션 보정값)
export const CHAPTER_DEBUFF = {
  1: { drop: 1.05, comp: 0.8 },
  2: { drop: 1.1, comp: 0.9 },
  3: { drop: 1.1, slimeHp: 0.95, comp: 0.69 },
  4: { drop: 1.15, slimeHp: 0.9, comp: 0.63 },
  5: { drop: 1.15, slimeHp: 0.9, baseHp: 0.9, comp: 0.76 },
  6: { drop: 1.2, slimeHp: 0.85, baseHp: 0.9 },
  7: { drop: 1.2, slimeHp: 0.85, baseHp: 0.85, atk: 0.9 },
  8: { drop: 1.25, slimeHp: 0.8, baseHp: 0.85, atk: 0.85 },
  9: { drop: 1.25, slimeHp: 0.8, baseHp: 0.8, atk: 0.8 },
  10: { drop: 1.3, slimeHp: 0.75, baseHp: 0.8, atk: 0.75 },
};
export const CORE_CHAPTERS = 5;   // 무한의 탑 · 보스 레이드는 챕터 5 클리어로 열림 (챕터 수와 분리)

export const CHAPTERS = [
  { id: 1, name: '고블린 숲',   path: 'rows',    pathLabel: 'ㄹ자 (가로)',          hpMul: 3.4, atkMul: 1.62, boost: {},                         goldMul: 1.0, unlockAll: false, color: '#2f3a50', rounds: ROUND_TABLE },
  { id: 2, name: '화산 동굴',   path: 'cols',    pathLabel: 'ㄹ자 (세로)',          hpMul: 5.2, atkMul: 1.83, boost: { fire: 1.25, ice: 0.75 },    goldMul: 1.5, unlockAll: true,  color: '#4a2f2c', rounds: genRounds({ focus: ['armored', 'fighter', 'cook'], chapter: 2, unlockShift: 1 }) },
  { id: 3, name: '얼음 설원',   path: 'spiral',  pathLabel: '나선 (바깥→가운데)',   hpMul: 15.37, atkMul: 2.38, boost: { ice: 1.25, fire: 0.75 },     goldMul: 2.2, unlockAll: true,  color: '#2b4157', rounds: genRounds({ focus: ['rider', 'archer', 'smart'], chapter: 3, unlockShift: 2 }) },
  { id: 4, name: '독 늪',       path: 'rowsRev', pathLabel: 'ㄹ자 (아래→위)',       hpMul: 31.82, atkMul: 2.75, boost: { poison: 1.25, water: 0.85 }, goldMul: 3.2, unlockAll: true,  color: '#2d4030', rounds: genRounds({ focus: ['gasmask', 'shaman', 'mage'], chapter: 4, unlockShift: 3 }) },
  { id: 5, name: '고블린 왕성', path: 'colsRev', pathLabel: 'ㄹ자 (오른쪽→왼쪽)',   hpMul: 39, atkMul: 2.85, boost: { elec: 1.15, rad: 1.15 },     goldMul: 4.5, unlockAll: true,  color: '#3d2f4c', rounds: genRounds({ focus: ['captain', 'smart', 'armored', 'shaman'], chapter: 5, unlockShift: 4 }) },
  ...EXT_CHAPTERS(),
];

// 무한의 탑: 챕터 5 클리어 후 열림. 층마다 고블린이 강해지고 끝이 없다 (편성은 engine.towerRound)
export const TOWER = { id: 6, name: '무한의 탑', path: 'spiral', pathLabel: '나선 (층마다 강해짐)', hpMul: 1.05, atkMul: 1.01, boost: {}, goldMul: 4.2,   // v2.29.1: 탑 골드 -30% (6 → 4.2)
  unlockAll: true, color: '#3a2830', rounds: [] };

// v2.182.0 비밀 슬라임 범위 확장: 새 기술 없이 원래 효과가 닿는 칸을 넓힌다 (메가 제외)
//  · aura  = 주변 슬라임을 돕는 효과가 있는 슬라임: 상하좌우 4칸 → 주변 8칸 (구석에서도 3칸)
//  · cross = 나머지: 기본 공격(mul배)과 상태 효과가 상하좌우 칸의 고블린에게도 닿는다
export const WIDE_CFG = { mul: 0.5, lockGap: 5, stack: 4, def: 0.5 };   // def: 자신을 지키는 효과(피해 감소 · 반사 · 매초 회복)를 상하좌우 슬라임에게 나누는 비율 · stack: 같은 버프는 센 것부터 4개까지 중첩 (범위를 넓히기 전 상하좌우 4칸의 최대치) · lockGap: 옆 칸 고블린이 이 효과로 다시 멈추기까지 걸리는 시간 (초)
export const AURA_FX = ['auraAtk', 'auraDef', 'auraHaste', 'auraJoke', 'cleanse', 'conduct', 'plate', 'share', 'expose', 'purify', 'lastStand'];
const WIDE_MAP = new Map(JOKES.map(j => [j.key, j.healAura || AURA_FX.some(k => j.fx?.[k]) ? 'aura' : 'cross']));
export const wideOf = key => WIDE_MAP.get(key) || null;
export const SELF_DEF = { guard: '피해 감소', thorns: '반사', regen: '회복' };

// ---------- v2.82.0 히든 슬라임 필살기 ----------
// 히든(비밀 족보) 슬라임은 기본 능력에 더해 필살기 1개를 가진다. 조건이 맞으면 매초 chance 확률로 자동 발동.
//  · 한 슬라임당 1런 1회 (무한의 탑은 층마다 다시) · 한 런(탑은 한 층)에서 전체 perRun회까지 · 슬라임은 사라지지 않음
//  · 보스: 후퇴 · 혼란은 제외, 정지는 절반 시간, 폭발은 절반 피해 · 레이드(시간 기록)에서는 쓰지 않음
export const ULT_CFG = {
  chance: 0.35,          // 조건이 맞을 때 매초 발동 확률
  perRun: 2,             // 한 런(탑은 한 층)에서 발동 가능한 총 횟수
  retreatBack: 6,        // 후퇴: 선두 고블린을 입구 쪽으로 보내는 칸 수
  retreatN: 3,           // 후퇴: 대상 고블린 수
  confuseSec: 4,         // 혼란: 지속 시간 (초)
  confuseDmg: 0.15,      // 혼란: 서로에게 주는 피해 (최대 체력 비율, 초당)
  freezeSec: 2,          // 정지: 전체 고블린 정지 시간 (보스는 절반)
  blastDmg: 0.45,        // 폭발: 범위 안 고블린 최대 체력 비율 (보스는 절반)
  blastRange: 3,         // 폭발: 중심 고블린 앞뒤 칸 범위
  blastMin: 5,           // 폭발: 발동에 필요한 뭉친 고블린 수 (범위 안)
  rescueHeal: 0.5,       // 구조: 슬라임 · 메가 체력 회복 비율
  hasteSec: 3, hasteMul: 2,   // 가속: 공격 횟수 배율 · 시간
  barrierSec: 2,         // 방벽: 거점 피해 무효 시간
  weakenSec: 4, weakenMul: 1.3,   // 약화: 고블린이 받는 피해 배율 · 시간
  ampSec: 3, ampMul: 2,  // 증폭: 본인의 오라 효과 배율 · 시간
  goldSec: 3, goldMul: 2, // 보너스: 처치 골드 배율 · 시간
  dopeEvery: 5,          // v2.150.0 도핑 중 일제 발동 간격 (초) · 도핑 20초 = 4번
};
// 유형: cond = 발동 조건 설명, text = 배너 문구
export const ULT_TYPES = {
  retreat: { icon: '👽', name: '후퇴', cond: '고블린이 거점 2칸 이내', text: '선두 고블린 3마리를 입구 쪽으로 되돌립니다 (보스 제외)' },
  confuse: { icon: '🌀', name: '혼란', cond: '고블린 4마리 이상', text: '4초간 고블린끼리 공격합니다 (보스 제외)' },
  freeze:  { icon: '❄', name: '정지', cond: '고블린이 있을 때', text: '모든 고블린을 2초 정지시킵니다 (보스 1초)' },
  blast:   { icon: '💥', name: '폭발', cond: '5칸 안에 고블린 5마리 이상 뭉침', text: '뭉친 고블린에게 최대 체력 45% 피해 (보스 절반)' },
  rescue:  { icon: '🚑', name: '구조', cond: '고블린이 있을 때', text: '모든 슬라임 체력 50% 회복 · 봉인 해제' },
  haste:   { icon: '⚡', name: '가속', cond: '고블린 4마리 이상', text: '3초간 모든 슬라임 공격 횟수 ×2' },
  barrier: { icon: '🛡', name: '방벽', cond: '고블린이 있을 때', text: '2초간 거점이 피해를 받지 않습니다' },
  weaken:  { icon: '🎯', name: '약화', cond: '정예 · 보스 고블린 등장', text: '4초간 고블린이 받는 피해 +30%' },
  amp:     { icon: '📣', name: '증폭', cond: '고블린 4마리 이상', text: '3초간 이 슬라임의 오라 효과 ×2' },
  bonus:   { icon: '💰', name: '보너스', cond: '고블린이 모두 입장한 뒤', text: '3초간 처치 골드 ×2' },
};
// 배정: 히든 슬라임 key → 유형
export const ULT_ASSIGN = {
  UFO: 'retreat', TIRE: 'retreat', NANA: 'retreat', FISH: 'retreat',
  LILI: 'confuse', CHUU: 'confuse', HEHE: 'confuse', ONION: 'confuse', SS: 'confuse',
  HOHOHO: 'freeze', HIHI: 'freeze', UHUH: 'freeze', HUSH: 'freeze', CLCL: 'freeze', MGSHUT: 'freeze',
  POWDER: 'blast', CON: 'blast', NADIVE: 'blast', NACHO: 'blast', SUN: 'blast', NOON: 'blast', MGTORCH: 'blast',
  SOS: 'rescue', ONSEN: 'rescue', OZONE: 'rescue', COOKER: 'rescue', CHOCO: 'rescue', SUSHI: 'rescue', TITOOTH: 'rescue',
  SONIC: 'haste', TICTIC: 'haste', MGBIKE: 'haste', LION: 'haste', LEAK: 'haste',
  BARB: 'barrier', CONC: 'barrier', BULK: 'barrier', BWALL: 'barrier', GATE: 'weaken',
  FEFEFE: 'barrier', CAN: 'barrier', COCO: 'barrier', TINCAN: 'barrier', TITAN: 'barrier', SILICONE: 'barrier', TIFOIL: 'barrier', TIPAN: 'barrier',
  RAD: 'weaken', RARE: 'weaken', RAGE: 'weaken', RAIL: 'weaken', FOCUS: 'weaken', FIN: 'weaken',
  CAFE: 'amp', CHEF: 'amp', UNION: 'amp', OHOH: 'amp', TIPHONE: 'amp', SIPU: 'amp', PASTE: 'amp', GLOW: 'amp',
  COIN: 'bonus', ALCH: 'bonus', SISOL: 'bonus',
  COIL: 'amp', LAMP: 'amp', MATCH: 'blast', EMAGNET: 'freeze', THERMO: 'weaken', AMALGAM: 'barrier', FERTILIZER: 'rescue', GLOWSTICK: 'haste', COPPERCOIN: 'bonus',   // v2.138.0 구리 · 수은 · 인
  MIRROR: 'barrier', SILVERSPOON: 'rescue', CAMERA: 'freeze', EXTINGUISHER: 'retreat', BATTERY: 'amp', BLUEGLASS: 'weaken',   // v2.146.0
};

// ---------- v2.83.0 입문 코스 (작은 판 3단계) ----------
// 5×5 판의 일부 칸만 쓰는 연습 판. 보상 · 진행도 · 강화 효과 없이 기본 능력치로 진행 (챕터 · 탑 기록에 영향 없음)
export const INTRO_ROUNDS = 3;
export const INTRO_STAGES = [
  { n: 1, name: '입문 1 · 레벨업', pathLabel: 'ㅡ자 5칸', path: 'in1', learn: '같은 슬라임을 합쳐 Lv5까지 키웁니다 (더블탭으로 합치기 · 최대 Lv5)', catalysts: 0, deck: ['H'], goal: [['maxlv', 1]],
    goalText: ['⭐ 슬라임 Lv5 만들기'], how: ['판 위에서 <b>같은 슬라임 두 마리</b>(같은 그림 · 같은 글자)를 찾습니다. 슬라임은 자동으로 칸에 나옵니다.', '슬라임을 <b>두 번 연속 탭(더블탭)</b>하면 가장 가까운 같은 슬라임과 자동으로 합쳐져 <b>Lv이 오릅니다</b>. (끌어서 다른 슬라임 위에 놓아도 됩니다)', '<b>Lv5</b>가 될 때까지 반복해요. Lv5가 최대 레벨이라 더는 합쳐지지 않습니다.', '슬라임 하나를 <b>Lv5</b>로 만들면 클리어! 고블린이 와도 괜찮습니다 (거점은 튼튼하게 설정).'], rounds: [[['normal', 4]], [['normal', 6]], [['normal', 8]]] },
  { n: 2, name: '입문 2 · 조합', pathLabel: 'ㄷ자 7칸', path: 'in2', learn: '촉매로 서로 다른 슬라임을 조합합니다 (조합 2번, 촉매 무제한)', catalysts: 5, deck: ['H', 'O', 'C', 'Fe'], goal: [['combo', 2]],
    goalText: ['🧪 조합 2번'], how: ['아래쪽 <b>[추천 조합]</b> 칸에 지금 만들 수 있는 조합이 뜹니다. 누르면 바로 조합됩니다 (촉매 1개 사용).', '직접 만들려면 <b>[조합]</b> 버튼을 누르고 → 서로 다른 슬라임을 차례로 탭해 고른 뒤 → 다시 <b>[조합]</b> 버튼을 누릅니다. (나오는 슬라임은 판마다 달라서, 추천 조합에 뜬 것을 따라 하세요)', '촉매가 모자라면 <b>🛒 상점</b>에서 무료로 받으세요. 입문 코스에서는 골드 · 촉매가 무제한입니다.', '조합을 <b>2번</b> 하면 클리어!'], rounds: [[['normal', 6]], [['normal', 8], ['gasmask', 1]], [['normal', 8], ['fighter', 3]]] },
  { n: 3, name: '입문 3 · 메가', pathLabel: '작은 ㄹ자 12칸', path: 'in3', learn: 'Lv5 같은 슬라임 3마리로 메가 슬라임을 만듭니다 · 메가 2마리 (🛒 상점 Lv5 슬라임 무료)', catalysts: 0, deck: ['Fe'], goal: [['mega', 2]],
    goalText: ['🌀 메가 슬라임 2마리'], how: ['<b>🛒 상점</b>을 열어 <b>Lv5 슬라임</b>을 <b>3번</b> 구매합니다 (입문에서는 무료, 같은 슬라임 Fe가 나옵니다). 메가를 한 번 만들 때마다 3마리씩 필요해요.', '<b>[조합]</b> 버튼을 누르고 → Lv5 슬라임 <b>3마리를 차례로 탭</b>해 고른 뒤 → 다시 <b>[조합]</b> 버튼을 누르면 메가가 됩니다.', '메가 슬라임은 <b>3×3 구역</b>을 지키며 훨씬 강합니다. 아래 [추천 조합]의 🌀 버튼으로도 만들 수 있어요.', '메가를 <b>2마리</b> 만들면 클리어! 변신한 메가의 모습을 보여드리고, 클리어 보상으로 <b>히든 슬라임</b>을 드립니다.'], rounds: [[['normal', 8]], [['normal', 8], ['fighter', 4]], [['normal', 8], ['fighter', 6], ['gasmask', 2]]] },
].map(c => ({ ...c, id: 0, hpMul: 4, atkMul: 1.6, boost: {}, goldMul: 0, unlockAll: true, color: '#2f3a50', intro: true }));

// v2.125.0 탑 다이아: 5층 돌파마다 💎1은 신기록 층(시작 시점 최고 층 초과)에서만 그대로 · 이미 도달한 층은 25층마다 💎1, 하루 한도까지
export function towerGemAt(round, best, left) {
  const r = round | 0, b = Math.max(0, best | 0), l = Math.max(0, left | 0);
  if (r <= 0 || r % 5 !== 0) return { gem: 0, rep: 0 };
  if (r > b) return { gem: 1, rep: 0 };
  if (r % CFG.TOWER_GEM_REPEAT_EVERY === 0 && l > 0) return { gem: 1, rep: 1 };
  return { gem: 0, rep: 0 };
}
