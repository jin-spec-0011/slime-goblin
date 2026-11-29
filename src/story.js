// 프롤로그 스토리 컷 (챕터 1-1 시작 전): 기존 캐릭터 그림 + 그라데이션 배경 + 말풍선으로 그리는 만화 컷
// showStory(onDone): 전체 화면으로 재생, 화면을 누르면 다음 컷, 건너뛰기는 마지막(타이틀) 컷으로, 마지막 컷 버튼 → onDone

const BG = {
  forest: 'linear-gradient(#8fd3ff 0%, #c9efff 38%, #9fd6a0 38.2%, #5fae5a 60%, #3f8a3d 100%)',
  shrine: 'radial-gradient(circle at 50% 46%, rgba(127,216,255,.55) 0, rgba(127,216,255,0) 34%), linear-gradient(#20305a, #3b4d7a 55%, #2f5a3a 55.2%, #244a2c)',
  edge: 'linear-gradient(#ffb36b 0%, #ff7b54 36%, #6c8f4e 36.2%, #4a6e36 100%)',
  throne: 'radial-gradient(circle at 50% 30%, rgba(255,90,90,.35), rgba(0,0,0,0) 45%), linear-gradient(#2a1424, #4b1f33 60%, #3a2a2a 60.2%, #2a1e1e)',
  title: 'radial-gradient(circle at 50% 45%, #3c4f8a 0, #1a2140 70%)',
};
const TREES = 'repeating-linear-gradient(90deg, rgba(20,70,30,.55) 0 18px, rgba(0,0,0,0) 18px 46px)';
const IMG = k => `assets/${k}.png`;

// chars: [그림, x%, 아래%, 폭%, 옵션] · bubbles: [화자, 대사, x%, y%, 꼬리 방향(tl/tr), 외침]
export const PROLOGUE = [
  { bg: 'forest', trees: true, caption: '원소가 생명을 얻은 세계. <b>원소의 숲</b>에는 슬라임들이 평화롭게 살고 있었다.',
    chars: [['slime_FIRE', 8, 20, 26, { tag: '불', anim: 'st-pop st-bob' }], ['slime_H2O', 38, 22, 26, { tag: 'H₂O', anim: 'st-pop st-bob', delay: 0.15 }], ['slime_ELEC', 67, 20, 26, { tag: '전기', anim: 'st-pop st-bob', delay: 0.3 }]],
    bubbles: [['불 슬라임', '오늘도 따뜻하다~', 6, 20, 'tl']] },
  { bg: 'shrine', caption: '숲 한가운데에는 모든 원소의 근원, <b>원소 결정 💎</b>이 빛나고 있었다.',
    fx: [['💎', 50, 30, 30, 'st-zoom st-glow']],
    chars: [['slime_H', 10, 18, 22, { tag: 'H', anim: 'st-left' }], ['slime_O', 68, 18, 22, { tag: 'O', anim: 'st-right', flip: true }]],
    bubbles: [['O 슬라임', '결정이 있는 한 우리는 안전해!', 36, 46, 'tr']] },
  { bg: 'edge', trees: true, shake: true, caption: '그러던 어느 날, 숲 가장자리에서 <b>고블린 무리</b>가 나타났다.',
    chars: [['goblin_normal', 4, 20, 22, { anim: 'st-right' }], ['goblin_fighter', 26, 18, 24, { anim: 'st-right', delay: 0.15 }], ['goblin_archer', 52, 20, 22, { anim: 'st-right', delay: 0.3 }], ['goblin_rider', 72, 19, 26, { anim: 'st-right', delay: 0.45 }]],
    bubbles: [['고블린', '반짝이는 돌이다! 전부 가져가자!', 10, 16, 'tl', true]] },
  { bg: 'throne', flash: true, caption: '무리의 뒤에서 <b>고블린 왕</b>이 모습을 드러냈다.',
    chars: [['goblin_king', 24, 16, 52, { anim: 'st-zoom' }], ['goblin_captain', 2, 16, 24, { anim: 'st-left', delay: 0.3 }], ['goblin_mage', 76, 16, 22, { anim: 'st-right', delay: 0.3, flip: true }]],
    bubbles: [['고블린 왕', '원소 결정은 이제 고블린 왕국의 것이다!', 8, 6, 'tl', true]] },
  { bg: 'title', title: { small: 'PROLOGUE', big: '챕터 1. 고블린 숲', sub: '5라운드 중간 보스 · 10라운드 랜덤 이벤트', btn: '⚔ 전투 시작' },
    caption: '슬라임을 배치하고, 겹치고, 조합해서 <b>원소 결정</b>을 지켜내자!' },
];

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function cutHtml(c, i) {
  let h = `<div class="st-no">${i + 1}</div><div class="st-bg" style="background:${BG[c.bg]}"></div>`;
  if (c.trees) h += `<div class="st-bg" style="background:${TREES}; top:22%; bottom:62%; opacity:.6"></div>`;
  h += '<div class="st-ground"></div>';
  for (const [txt, x, y, size, anim] of c.fx || []) h += `<div class="st-fx ${anim}" style="left:${x - size / 2}%; top:${y}%; font-size:${size}vmin">${txt}</div>`;
  for (const [img, x, y, w, o = {}] of c.chars || []) {
    h += `<div class="st-chr ${o.flip ? 'flip' : ''} ${o.sil ? 'sil' : ''} ${o.anim || ''}" style="left:${x}%; bottom:${y}%; width:${w}%; animation-delay:${o.delay || 0}s">
      <img src="${IMG(img)}" alt="">${o.tag ? `<span class="st-tag">${esc(o.tag)}</span>` : ''}</div>`;
  }
  (c.bubbles || []).forEach(([who, text, x, y, tail, shout], k) => {
    h += `<div class="st-bubble ${tail} ${shout ? 'shout' : ''} st-pop" style="left:${x}%; top:${y}%; animation-delay:${0.35 + k * 0.45}s"><b>${esc(who)}</b>${esc(text)}</div>`;
  });
  if (c.title) h += `<div class="st-title st-zoom"><small>${esc(c.title.small)}</small><strong>${esc(c.title.big)}</strong><span>${esc(c.title.sub)}</span>
    <button class="st-go" type="button">${esc(c.title.btn)}</button></div>`;
  return h;
}

// 전체 화면 스토리 재생. 끝(마지막 컷 버튼)에서 onDone 호출
export function showStory(onDone, cuts = PROLOGUE) {
  document.getElementById('storyView')?.remove();
  const root = document.createElement('div');
  root.id = 'storyView'; root.className = 'story'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', '프롤로그');
  root.innerHTML = `<div class="st-top"><div class="st-dots">${cuts.map(() => '<i></i>').join('')}</div><button class="st-skip" type="button">건너뛰기 ⏭</button></div>
    <div class="st-panel" role="button" aria-label="다음 컷"></div><div class="st-cap"></div>`;
  document.body.appendChild(root);
  const panel = root.querySelector('.st-panel'), cap = root.querySelector('.st-cap'), skip = root.querySelector('.st-skip');
  let idx = 0, lock = 0, done = false;
  const finish = () => { if (done) return; done = true; root.remove(); if (onDone) onDone(); };
  const render = () => {
    const c = cuts[idx];
    panel.className = 'st-panel' + (c.shake ? ' st-shake' : '') + (c.flash ? ' st-flash' : '');
    void panel.offsetWidth;
    panel.innerHTML = cutHtml(c, idx);
    cap.innerHTML = `${c.caption}<span class="st-hint">${idx < cuts.length - 1 ? '화면을 누르면 다음 컷 ▶' : '버튼을 누르면 시작합니다'}</span>`;
    [...root.querySelectorAll('.st-dots i')].forEach((d, i) => d.classList.toggle('on', i === idx));
    skip.style.visibility = idx < cuts.length - 1 ? 'visible' : 'hidden';
    const go = panel.querySelector('.st-go'); if (go) go.addEventListener('click', e => { e.stopPropagation(); finish(); });
  };
  const next = () => { if (Date.now() < lock || idx >= cuts.length - 1) return; lock = Date.now() + 350; idx++; render(); };
  panel.addEventListener('click', next); cap.addEventListener('click', next);
  skip.addEventListener('click', e => { e.stopPropagation(); idx = cuts.length - 1; render(); });
  render();
}
