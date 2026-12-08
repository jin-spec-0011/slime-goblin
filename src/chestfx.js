// v2.54.0 일일 퀘스트 보물상자 열기 연출: 슬라임 보물상자가 흔들리며 차징 → 젤리처럼 뚜껑이 열리고 → 등급별(일반 · 고급 · 희귀 · 전설) 광선 · 파티클로 보상 공개
//   playChestEffect({ symbol, label, w, onReveal }) → 확인 버튼을 누르면 resolve. 화면을 누르면 보상 공개 순간으로 건너뜀. (⚙ 설정 '이펙트 넘기기'는 호출하는 쪽에서 처리)
//   w = 그 보상의 확률(%): 1% → 전설 · 5% → 희귀 · 12% 이하 → 고급 · 그 외 일반
const SVG = `<svg class="cf-chest" viewBox="0 0 180 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="cfJelly" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff5a2"/><stop offset=".48" stop-color="#ffd744"/><stop offset="1" stop-color="#ed9b18"/></linearGradient><linearGradient id="cfCap" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fffbd0"/><stop offset=".55" stop-color="#ffe36b"/><stop offset="1" stop-color="#ffb91e"/></linearGradient><linearGradient id="cfGem" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e5ffff"/><stop offset=".5" stop-color="#64dfff"/><stop offset="1" stop-color="#3480dc"/></linearGradient></defs><ellipse cx="90" cy="127" rx="76" ry="8" fill="#0005"/><path d="M15 65 Q9 83 13 103 Q16 125 90 125 Q164 125 167 103 Q171 83 165 65Z" fill="url(#cfJelly)" stroke="#382044" stroke-width="5" stroke-linejoin="round"/><path d="M20 93 Q18 117 90 119 Q162 117 160 93 Q145 110 90 110 Q35 110 20 93" fill="#dc861c" opacity=".25"/><ellipse cx="90" cy="66" rx="73" ry="13" fill="#58304d" stroke="#382044" stroke-width="4"/><ellipse cx="90" cy="65" rx="61" ry="8" fill="#ffcf57" opacity=".8"/><path d="M28 84 Q26 94 33 99" fill="none" stroke="#fff8ba" stroke-width="5" stroke-linecap="round" opacity=".65"/><g class="cf-lid"><path d="M13 65 Q10 50 25 37 Q43 20 63 19 Q77 18 90 6 Q103 18 117 19 Q137 20 155 37 Q170 50 167 65 Q151 80 90 78 Q29 80 13 65Z" fill="url(#cfCap)" stroke="#382044" stroke-width="5" stroke-linejoin="round"/><path d="M21 61 Q42 70 90 69 Q138 70 159 61" fill="none" stroke="#ed9d22" stroke-width="5" stroke-linecap="round"/><path d="M31 43 Q47 27 69 28" fill="none" stroke="#fffde2" stroke-width="8" stroke-linecap="round" opacity=".85"/><ellipse cx="79" cy="24" rx="5" ry="3" fill="#fffde2" opacity=".8"/><path d="M90 54 L107 66 L102 82 L90 94 L78 82 L73 66Z" fill="#f5b73c" stroke="#382044" stroke-width="4" stroke-linejoin="round"/><path d="M90 59 L102 68 L98 79 L90 87 L82 79 L78 68Z" fill="url(#cfGem)" stroke="#51335e" stroke-width="2"/><path d="M78 68H102M90 59L85 68L90 87L95 68Z" fill="none" stroke="#e4ffff" stroke-width="1.3" opacity=".8"/></g></svg>`;
let root = null, stage = null, canvas = null, ctx = null, rewardEl = null, closeBtn = null, skipBtn = null, batchEl = null, sumEl = null, busy = false;
function ensure() {
  if (root) return;
  root = document.createElement('div'); root.id = 'chestFx'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', '박스 열기');
  stage = document.createElement('div'); stage.className = 'cf-stage';
  canvas = document.createElement('canvas'); ctx = canvas.getContext('2d');
  rewardEl = document.createElement('div'); rewardEl.className = 'cf-reward'; rewardEl.setAttribute('aria-live', 'polite');
  stage.append(canvas, rewardEl); stage.insertAdjacentHTML('beforeend', SVG);
  closeBtn = document.createElement('button'); closeBtn.type = 'button'; closeBtn.className = 'btn cf-close'; closeBtn.textContent = '확인'; closeBtn.hidden = true;
  skipBtn = document.createElement('button'); skipBtn.type = 'button'; skipBtn.className = 'btn cf-skip'; skipBtn.textContent = '⏭ Skip';   // v2.61.0 연출 즉시 건너뛰기
  batchEl = document.createElement('div'); batchEl.className = 'cf-batch'; batchEl.hidden = true;
  sumEl = document.createElement('p'); sumEl.className = 'cf-sum'; sumEl.hidden = true; sumEl.setAttribute('aria-live', 'polite');
  root.append(skipBtn, stage, batchEl, sumEl, closeBtn); document.body.appendChild(root);
}
export const chestTier = w => (w <= 1 ? 3 : w <= 5 ? 2 : w <= 12 ? 1 : 0);

// v2.69.0 이미지 기호(에메랄드 도트)는 고정 경로 <img>만 허용, 나머지는 글자
const setSym = (el, s) => { const m = /^<img class="emi" src="(assets\/[a-z0-9_]+\.png)"/.exec(s); if (m) { const im = document.createElement('img'); im.src = m[1]; im.alt = ''; im.className = 'cf-img'; el.appendChild(im); } else el.textContent = s; };
export function playChestEffect({ symbol = '🎁', label = '', w = 20, onReveal = () => {} } = {}) {
  if (busy) return Promise.resolve(false);
  busy = true; ensure();
  const tier = chestTier(w), colors = ['#fff1cc', '#69caff', '#d69aff', '#ffdb68'], color = colors[tier], duration = [3200, 3600, 4400, 5200][tier];
  root.hidden = false; closeBtn.hidden = true; stage.hidden = false; batchEl.hidden = true; sumEl.hidden = true; skipBtn.hidden = false; rewardEl.replaceChildren(); stage.className = 'cf-stage charge'; stage.style.setProperty('--glow', color); stage.style.transform = '';
  const cw = stage.clientWidth, ch = stage.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = cw * dpr; canvas.height = ch * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  let particles = [], opened = false, shown = false, bursts = 0, start = performance.now(), last = start, done = false;
  const burst = (x, y, count, scale) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = (35 + Math.random() * 150) * scale;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 + Math.random() * 1.4, age: 0, size: 1 + Math.random() * 3, c: tier === 3 ? `hsl(${Math.random() * 360},95%,72%)` : Math.random() < .35 ? '#fff4bf' : color });
    }
  };
  return new Promise(resolve => {
    stage.onclick = () => { if (!done) { const t = performance.now() - start; if (t < 1800) start -= 1800 - t; } };   // 탭: 보상 공개 순간으로
    skipBtn.onclick = e => { e.stopPropagation(); if (!done) start -= duration + 50; };   // ⏭ Skip: 결과 화면으로 바로
    closeBtn.onclick = () => { root.hidden = true; stage.onclick = null; skipBtn.onclick = null; busy = false; resolve(true); };
    function frame(now) {
      const t = now - start, dt = Math.min((now - last) / 1000, .04); last = now;
      ctx.clearRect(0, 0, cw, ch);
      const x = cw / 2, y = ch * .49;
      if (t < 1250) {                                                  // 1) 차징: 상자가 흔들리며 빛이 모임
        const p = t / 1250, g = ctx.createRadialGradient(x, y, 0, x, y, 40 + p * 100);
        g.addColorStop(0, `rgba(255,230,145,${.15 + p * .45})`); g.addColorStop(1, 'transparent'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      } else {                                                         // 2) 열림: 젤리 뚜껑 · 광선 · 파티클 · 보상 공개
        const q = (t - 1250) / 1000;
        if (!opened) { opened = true; stage.className = 'cf-stage open'; burst(x, y, [24, 50, 100, 160][tier], 1); }
        const glow = Math.max(0, 1 - q / 2.8); ctx.globalAlpha = glow;
        const g = ctx.createRadialGradient(x, y, 0, x, y, cw * .65); g.addColorStop(0, '#fff'); g.addColorStop(.2, color); g.addColorStop(1, 'transparent'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
        ctx.globalAlpha = glow * .55;
        const rays = 8 + tier * 5;
        for (let i = 0; i < rays; i++) { const a = i * Math.PI * 2 / rays + q * .25; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a - .035) * ch, y + Math.sin(a - .035) * ch); ctx.lineTo(x + Math.cos(a + .035) * ch, y + Math.sin(a + .035) * ch); ctx.fillStyle = color; ctx.fill(); }
        ctx.globalAlpha = 1;
        if (tier >= 2 && q > .35 + bursts * .3 && bursts < (tier === 3 ? 7 : 3)) { burst(cw * (.15 + Math.random() * .7), ch * (.15 + Math.random() * .45), tier === 3 ? 55 : 32, .65); bursts++; }
        if (!shown && q > .42) {
          shown = true; onReveal();
          const sym = document.createElement('div'); sym.className = 'cf-symbol'; setSym(sym, symbol);
          const b = document.createElement('b'); b.textContent = label;
          const g2 = document.createElement('span'); g2.style.color = color; g2.textContent = `${['보상 획득', '고급 보상', '희귀 보상', '전설 보상'][tier]} · ${w}%`;
          rewardEl.append(sym, b, g2); stage.classList.add('reveal');
        }
        stage.style.transform = tier === 3 && q < .35 ? `translate(${Math.sin(q * 90) * 4}px,${Math.cos(q * 70) * 3}px)` : '';
      }
      for (const p of particles) {
        p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 45 * dt;
        ctx.globalAlpha = Math.max(0, 1 - p.age / p.life); ctx.strokeStyle = ctx.fillStyle = p.c;
        if (tier >= 2) { ctx.beginPath(); ctx.moveTo(p.x - p.size * 2, p.y); ctx.lineTo(p.x + p.size * 2, p.y); ctx.moveTo(p.x, p.y - p.size * 2); ctx.lineTo(p.x, p.y + p.size * 2); ctx.stroke(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); }
      }
      particles = particles.filter(p => p.age < p.life); ctx.globalAlpha = 1;
      if (t < duration) requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, cw, ch); stage.style.transform = ''; done = true; skipBtn.hidden = true; closeBtn.hidden = false; closeBtn.focus(); }
    }
    requestAnimationFrame(frame);
  });
}

// v2.61.0 📦 일괄 열기: 보상마다 카드 한 장 · 카드가 차례로(시간차) 흔들리고 열리며 보상을 공개 → 모두 열리면 합계 + 확인
//   playChestBatch([{ symbol, label, w }], { onReveal }) → 확인을 누르면 resolve. ⏭ Skip = 모든 카드 즉시 공개
const TIER_COLOR = ['#fff1cc', '#69caff', '#d69aff', '#ffdb68'], TIER_NAME = ['보상 획득', '고급 보상', '희귀 보상', '전설 보상'];
export function playChestBatch(items = [], { onReveal = () => {}, summary = '' } = {}) {   // summary: 호출하는 쪽이 만든 합계 HTML (없으면 보상 이름별 개수)
  const list = (Array.isArray(items) ? items : []).filter(Boolean);
  if (busy || !list.length) return Promise.resolve(false);
  busy = true; ensure();
  root.hidden = false; stage.hidden = true; closeBtn.hidden = true; sumEl.hidden = true; skipBtn.hidden = false;
  batchEl.hidden = false; batchEl.replaceChildren(); batchEl.classList.toggle('one', list.length === 1);
  const gap = Math.min(380, 6000 / list.length), cards = list.map((it, i) => {
    const tier = chestTier(+it.w || 20), el = document.createElement('div');
    el.className = 'cf-card'; el.style.setProperty('--glow', TIER_COLOR[tier]);
    const img = document.createElement('img'); img.src = 'assets/chest.svg'; img.alt = ''; img.className = 'cf-cimg';
    const rw = document.createElement('div'); rw.className = 'cf-creward';
    const sym = document.createElement('div'); sym.className = 'cf-symbol'; setSym(sym, it.symbol || '🎁');
    const b = document.createElement('b'); b.textContent = it.label || '';
    const tg = document.createElement('span'); tg.style.color = TIER_COLOR[tier]; tg.textContent = `${TIER_NAME[tier]} · ${it.w}%`;
    rw.append(sym, b, tg); el.append(img, rw); batchEl.append(el);
    return { el, tier, at: i * gap, dur: [1500, 1800, 2300, 2800][tier], state: 0 };
  });
  return new Promise(resolve => {
    let start = performance.now(), finished = false;
    const end = () => {
      finished = true; skipBtn.hidden = true;
      const cnt = new Map(); for (const it of list) cnt.set(it.label, (cnt.get(it.label) || 0) + 1);
      if (summary) sumEl.innerHTML = summary;
      else sumEl.textContent = `개봉 완료 · ${list.length}개 | ${[...cnt].map(([k, v]) => `${k}${v > 1 ? ` ×${v}` : ''}`).join(' · ')}`;
      sumEl.hidden = false; closeBtn.hidden = false; closeBtn.focus();
    };
    const step = c => {   // 0 대기 → 1 흔들림 → 2 열림 → 3 공개
      const t = performance.now() - start - c.at;
      const want = t < 0 ? 0 : t < c.dur * .45 ? 1 : t < c.dur * .6 ? 2 : 3;
      if (want > c.state) {
        c.state = want; c.el.classList.toggle('charge', want === 1); c.el.classList.toggle('open', want >= 2);
        if (want === 1 && c.el.scrollIntoView && c.el.offsetTop > batchEl.scrollTop + batchEl.clientHeight - 60) c.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        if (want === 3) { c.el.classList.add('reveal', `t${c.tier}`); onReveal(c.tier); }
      }
    };
    skipBtn.onclick = e => { e.stopPropagation(); if (!finished) start -= 1e6; };
    closeBtn.onclick = () => { root.hidden = true; batchEl.hidden = true; batchEl.replaceChildren(); stage.hidden = false; sumEl.hidden = true; skipBtn.onclick = null; busy = false; resolve(true); };
    function frame() {
      if (finished) return;
      cards.forEach(step);
      if (cards.every(c => c.state === 3)) end(); else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}
