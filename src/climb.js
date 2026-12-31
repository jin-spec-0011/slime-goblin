// v2.197.0 ⏩ 빠른 등반: 1층부터 목표 층까지 화면 없이 자동 전투로 올라간 뒤, 쌓인 전장(슬라임 · 메가 · 촉매)을 그대로 넘겨준다
//  기록의 50%까지는 무료, 그 위 70%까지는 💎 (10층마다 1개씩 비싸짐). 건너뛴 층의 💎 · 조각 · 박스 · 육성 조각은 주지 않고 골드만 준다
//  v2.198.0 목표 층에 도착하면 무료 구간 10층마다 📦 작은 박스 1개 (하루 3개, 탑 박스 상한과 별도 · 💎 구간 제외)
import { step, autoPlay, serializeGame, restoreGame } from './engine.js';
import { evDeal } from './tcards.js';
import { CFG } from './data.js';
export const CLIMB = { every: 10, free: 5, paid: 7, stuck: 1200, back: 5 };   // free · paid: 기록의 10분의 몇 · stuck: 한 층에서 이만큼 지나면 멈춘 것으로 봄(틱) · back: 막힌 층보다 이만큼 아래의 전장부터 돌려줌
// 고를 수 있는 층: 무료로 갈 수 있는 가장 높은 층 1개 + 💎 층. best = 시즌 중에는 시즌 기록, 아니면 최고 기록
export function climbOptions(best) {
  const b = Math.max(0, best | 0), out = []; let free = 0;
  for (let up = CLIMB.every; up * 10 <= b * CLIMB.paid; up += CLIMB.every) { if (up * 10 <= b * CLIMB.free) free = up; else out.push({ floor: up + 1, dia: out.length + 1 }); }
  return free ? [{ floor: free + 1, dia: 0 }, ...out] : out;
}
export const climbDia = (best, floor) => (climbOptions(best).find(o => o.floor === floor)?.dia) || 0;   // 무료 구간의 아래층은 0
export const CLIMB_BOX = { every: 10, perDay: 3 };
// 도착 층까지 지나온 층 중 무료 구간만 10층마다 1개 (하루 상한 적용 전)
export function climbFreeBoxes(best, floor) {
  const free = climbOptions(best).find(o => !o.dia);
  return free ? Math.floor(Math.max(0, Math.min(free.floor, floor | 0) - 1) / CLIMB_BOX.every) : 0;
}
export const climbBoxLeft = (p, day) => CLIMB_BOX.perDay - (p.cbox?.day === day ? p.cbox.n | 0 : 0);
// 하루 상한 안에서 want개를 가져감 → 실제 받는 수
export function climbBoxTake(p, day, want) {
  const n = Math.max(0, Math.min(want | 0, climbBoxLeft(p, day)));
  if (n) p.cbox = { day, n: CLIMB_BOX.perDay - climbBoxLeft(p, day) + n };
  return n;
}
// 상태: { g, to, snaps, jokes, at(지금 층에 들어온 틱), n } — g는 1층에서 막 만든 판
export const climbNew = (g, to) => ({ g, to, snaps: [], jokes: new Set(), floor: g.round, n: 0 });
// 한 틱 진행 → '' 계속 · 'done' 도착 · 'over' 거점 함락 · 'stuck' 한 층에서 끝나지 않음
export function climbTick(c) {
  const g = c.g; g.offer = null;   // 이변 카드는 도착해서 한꺼번에 고름
  for (const d of autoPlay(g)) if (d.joke) c.jokes.add(d.joke);
  step(g);
  if (g.phase === 'over' || g.phase === 'won') return 'over';
  if (g.round !== c.floor) {
    c.floor = g.round; c.n = 0;
    if (g.round >= c.to) return 'done';
    if ((g.round - 1) % CLIMB.every === 0) c.snaps.push([g.round, serializeGame(g)]);
  } else if (++c.n > CLIMB.stuck) return 'stuck';
  return '';
}
// 막혔을 때 돌려줄 전장: 막힌 층보다 5층 이상 아래에서 가장 높은 10층 단위 (없으면 null)
export const climbBack = c => c.snaps.filter(([f]) => f <= c.floor - CLIMB.back).pop() || null;
export const climbRestore = snap => restoreGame(snap[1]);
// 도착: 건너뛴 층의 보상과 제작 · 전투 집계를 비우고(골드는 유지), 밀린 이변 카드를 꺼낸다
export function climbLand(g) {
  g.crystals = 0; g.gemRep = 0; g.made = {}; g.cs = undefined; g.fx = []; g.log = [];
  g.fragFrom = g.round;
  g.prepLeft = Math.max(g.prepLeft | 0, CFG.FIRST_PREP);   // 넘겨받은 전장을 볼 시간
  g.offer = null; evDeal(g);
  return g;
}
