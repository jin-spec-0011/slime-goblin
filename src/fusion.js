// v2.194.0 속성 합성 규칙 (순수 함수: 엔진 · 탑 시즌 공용)
import { ELEMENTS, RECIPES, FUSIONS, JOKES } from './data.js';
const ATTR = Object.fromEntries(ELEMENTS.map(e => [e.sym, e.attr]));
export const sameCounts = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); for (const x of k) if ((a[x] || 0) !== (b[x] || 0)) return false; return true; };
// v2.63.0 라듐 전용 합성(needEl): 재료 중 하나가 그 원소일 때 우선. 그 외에는 일반 속성 합성만 (needEl 제외)
const pairIs = (p, a, b) => p && ((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));
export const fusionOf = (a, b, keys = []) => FUSIONS.find(f => f.needEl && keys.includes(f.needEl) && (pairIs(f.pair, a, b) || pairIs(f.alt, a, b)))
  || FUSIONS.find(f => !f.needEl && pairIs(f.pair, a, b)) || null;
// v2.193.0 이 재료들로 만들 수 있는 속성 합성: { 키: [[재료, 재료], …] } (같은 재료의 화학 · 비밀 족보가 있으면 그 조합이 되므로 제외). known: 가진 비밀 레시피 (null = 전부)
export function fusionWays(keys, known = null) {
  const out = {}, ks = [...new Set(keys)].filter(k => ATTR[k]);
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    const [a, b] = [ks[i], ks[j]], A = ATTR[a], B = ATTR[b]; if (A === B) continue;
    const need = { [a]: 1, [b]: 1 }; if (RECIPES.some(r => sameCounts(r.need, need)) || JOKES.some(r => sameCounts(r.need, need) && (!known || known.includes(r.key)))) continue;
    const fu = fusionOf(A, B, [a, b]); if (fu) (out[fu.key] ||= []).push([a, b]);
  }
  return out;
}
