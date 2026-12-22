// v2.64.2 운영자 페이지 📚 도감: 게임 데이터(data.js)에서 슬라임 전체 목록을 바로 만든다 → 배포할 때마다 자동으로 최신
// 원소 · 화학 족보 · 속성 합성 · 비밀 족보(조합법 · 힌트 포함). 능력치는 강화 · 연구 · 환생이 없는 기본값
import { ELEMENTS, RECIPES, FUSIONS, JOKES, ATTRS, STATUS } from './data.js';
import { codexSlime } from './engine.js';

export const CODEX_CATS = [['element', '원소'], ['compound', '화학 족보'], ['fusion', '속성 합성'], ['joke', '비밀 족보']];
const EL = Object.fromEntries(ELEMENTS.map(e => [e.sym, e]));
const elName = k => EL[k]?.label || k;
const needTxt = n => Object.entries(n).map(([k, v]) => (v > 1 ? `${elName(k)}×${v}` : elName(k))).join(' + ');
const attrTxt = a => `${ATTRS[a].icon}${ATTRS[a].label}`;
const pct = v => Math.round(v * 100);
// 원소 · 화학 족보 · 속성 합성의 특수 효과 (비밀 족보는 effect 문구를 그대로 씀)
const fxTxt = f => (!f ? [] : [
  f.guard && `받는 피해 −${pct(f.guard)}%`, f.dodge && `회피 ${pct(f.dodge)}%`, f.thorns && `반사 ${pct(f.thorns)}%`,
  f.auraDef && `주변 받는 피해 −${pct(f.auraDef)}%`, f.auraAtk && `주변 공격 +${pct(f.auraAtk)}%`, f.conduct && `주변 연쇄 위력 +${pct(f.conduct)}%`, f.ignite && '발화(독 걸린 적 화상 강화)', f.plate && `은도금(주변 지속 효과 +1초 · 지속 피해 +${pct(f.plate)}%)`, f.gamma && `3번에 1번 뒤 2칸 관통 ${pct(f.gamma)}%`, f.cleanse && '봉인 해제', f.purify && `받는 피해 ${pct(f.purify)}%를 주변 치유로 변환`, f.expose && `갇힌 고블린 받는 피해 +${pct(f.expose)}%`, f.share && `주변 피해 ${pct(f.share)}% 대신 받기`, f.gate && `주변 고블린 이동 −${pct(f.gate)}%`, f.lastStand && `치명타 1회 버팀(${f.lastStand}초)`,
].filter(Boolean));
const r1 = v => Math.round(v * 10) / 10;

function row(cat, kind, key, recipe, extra = {}) {
  const a = codexSlime(kind, key, {}, 1), b = codexSlime(kind, key, {}, 5);
  if (!a || !b) return null;
  const sts = [...new Set((a.status || []).filter(Boolean).map(s => STATUS[s.name]?.label).filter(Boolean))];
  const eff = extra.effect ? [extra.effect] : [...sts, ...(a.pierce ? ['방어 관통'] : []), ...fxTxt(a.fx)];
  return {
    cat, key, label: a.label, name: a.name, recipe, hint: extra.hint || '',
    attrs: extra.attrs || a.attrs.map(attrTxt).join(' '),
    hp: [a.maxhp, b.maxhp], atk: [r1(a.atk), r1(b.atk)], def: [r1(a.def), r1(b.def)],
    guard: a.fx?.guard || 0, eff: eff.join(' · ') || '—',
  };
}

export function codexRows() {
  const out = [];
  for (const e of ELEMENTS) out.push(row('element', 'element', e.sym, e.noDrop ? 'H₂O(H×2 + O)로만 생성' : '덱 편성 시 1라운드부터 지급'));
  for (const r of RECIPES) out.push(row('compound', 'compound', r.key, needTxt(r.need)));
  for (const f of FUSIONS) {
    out.push(f.needEl
      ? row('fusion', 'fusion', f.key, `${elName(f.needEl)}(${f.needEl}) + ${attrTxt(f.pair[1])}${f.alt ? ` 또는 ${attrTxt(f.alt[1])}` : ''}`, { attrs: `${attrTxt(EL[f.needEl].attr)} ${attrTxt(f.pair[1])}` })
      : row('fusion', 'fusion', f.key, `${attrTxt(f.pair[0])} + ${attrTxt(f.pair[1])} 슬라임`));
  }
  for (const j of JOKES) out.push(row('joke', 'joke', j.key, needTxt(j.need), { effect: j.effect, hint: j.hint }));
  return out.filter(Boolean);
}
