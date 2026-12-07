// v2.49.0 메가 강화 연출 (성공 · 실패) · v2.49.1 연출 v7: 슬라임 105종이 3겹 고리로 모여 빛나다가 → 성공이면 5곳에서 폭죽처럼 터지고 / 실패면 가로로 흩어져 떨어진다
//   playMegaEffect(success, { level, onReveal }) → 확인 버튼을 누르면 resolve. 화면을 누르면 결과 순간으로 건너뜀.
//   그림: assets/megafx/m000~m104.png (슬라임 105종, 96px 이하 팔레트 PNG). 설정에서 '이펙트 넘기기'를 켜면 호출하지 않는다.
const COUNT = 105, SRC = i => `assets/megafx/m${String(i).padStart(3, '0')}.png`;
let sprites = null, stage = null, canvas = null, ctx = null, resultEl = null, closeBtn = null, skipBtn = null, busy = false;

function loadSprites() {
  if (sprites) return sprites;
  sprites = Promise.all(Array.from({ length: COUNT }, (_, i) => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = SRC(i); })))
    .then(list => list.filter(Boolean));
  return sprites;
}
function ensureStage() {
  if (stage) return;
  stage = document.createElement('div'); stage.id = 'megaFx'; stage.hidden = true; stage.setAttribute('role', 'dialog'); stage.setAttribute('aria-modal', 'true'); stage.setAttribute('aria-label', '메가 강화 결과');
  canvas = document.createElement('canvas'); ctx = canvas.getContext('2d');
  resultEl = document.createElement('div'); resultEl.id = 'megaFxResult'; resultEl.setAttribute('role', 'status'); resultEl.setAttribute('aria-live', 'polite');
  closeBtn = document.createElement('button'); closeBtn.id = 'megaFxClose'; closeBtn.className = 'btn'; closeBtn.type = 'button'; closeBtn.textContent = '확인'; closeBtn.hidden = true;
  skipBtn = document.createElement('button'); skipBtn.id = 'megaFxSkip'; skipBtn.className = 'btn'; skipBtn.type = 'button'; skipBtn.textContent = '⏭ Skip';   // v2.61.0 즉시 건너뛰기
  stage.append(canvas, resultEl, skipBtn, closeBtn); document.body.appendChild(stage);
}

export function playMegaEffect(success, { level = 1, onReveal = () => {} } = {}) {
  if (busy) return Promise.resolve(false);
  busy = true; ensureStage();
  return loadSprites().then(S => new Promise(resolve => {
    const sp = S.length ? S : [];
    const sprite = (im, x, y, size, squash = 1, alpha = 1) => {
      if (!im || !im.naturalWidth) return;
      const k = size / Math.max(im.naturalWidth, im.naturalHeight);
      ctx.save(); ctx.translate(x, y); ctx.scale(1 / squash, squash); ctx.globalAlpha = alpha;
      ctx.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); ctx.restore();
    };
    const cluster = (x, y, size, t, spread, alpha = 1) => { for (let i = 0; i < sp.length; i++) { const a = i * 2.399963 + t * .4, r = spread * Math.sqrt((i + 1) / sp.length); sprite(sp[i], x + Math.cos(a) * r, y + Math.sin(a) * r * .75, size * .52, 1 + Math.sin(t * 35 + i) * .07, alpha); } };
    const glow = (x, y, r, color, alpha) => { ctx.save(); ctx.globalAlpha = alpha; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'transparent'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); };
    stage.hidden = false; closeBtn.hidden = true; skipBtn.hidden = false; resultEl.textContent = '';
    const REVEAL_T = 2.2 + 1.65, END_T = 4.5;
    let start = null, revealed = false, finished = false, last = 0;
    const colors = ['#ff674b', '#45caff', '#ffe34b', '#a6f5ff', '#6ee7a0', '#c18aff'];
    const particles = Array.from({ length: 95 }, () => ({ a: Math.random() * Math.PI * 2, v: 45 + Math.random() * 240, r: 2 + Math.random() * 5, life: .4 + Math.random() * .8 }));
    const finish = () => { finished = true; skipBtn.hidden = true; closeBtn.hidden = false; closeBtn.focus(); };
    skipBtn.onclick = e => { e.stopPropagation(); if (start !== null && !finished) start -= (END_T - last + .05) * 1000; };   // ⏭ Skip: 결과까지 바로
    stage.onclick = e => { if (e.target === closeBtn || e.target === skipBtn) return; if (start !== null && !finished && last < REVEAL_T) start -= (REVEAL_T - last) * 1000; };   // 탭: 결과 순간으로 건너뛰기
    closeBtn.onclick = () => { stage.hidden = true; stage.onclick = null; busy = false; resolve(true); };

    function frame(now) {
      if (start === null) start = now;
      const t = (now - start) / 1000; last = t;
      const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
      ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
      const x = w / 2, y = h * .43, R = Math.min(w, h) * .31;
      const shake = t > 1.2 && t < 2.2 ? Math.sin(t * 95) * Math.min(12, (t - 1.2) * 13) : 0, cx = x + shake;
      if (t < 1.2) {                                                   // 1) 세 겹 고리로 모여들기 (안쪽 23% · 가운데 34% · 바깥 나머지)
        const p = Math.min(1, t / 1.2), n = sp.length, inner = Math.round(n * .23), middle = Math.round(n * .34), outerN = n - inner - middle;
        for (let i = 0; i < n; i++) {
          const ring = i < inner ? 0 : i < inner + middle ? 1 : 2, j = i - (ring === 0 ? 0 : ring === 1 ? inner : inner + middle), count = ring === 0 ? inner : ring === 1 ? middle : outerN;
          const a = j * Math.PI * 2 / count + t * (ring % 2 ? -1.5 : 1.5), dist = R * [.55, .98, 1.42][ring] * (1 - p * p);
          sprite(sp[i], x + Math.cos(a) * dist, y + Math.sin(a) * dist, Math.min(42, R * 1.42 * 2 * Math.PI / outerN * .88) * (1 - p * .2), 1 + Math.sin(t * 12 + i) * .13, 1);
        }
        glow(x, y, 70 + p * 50, '#9ddcff', p * .8);
      } else if (t < 2.2) {                                            // 2) 한 덩어리로 뭉쳐 진동
        const p = t - 1.2;
        glow(cx, y, 100 + p * 85, '#b4dfff', .5 + .4 * Math.sin(t * 18) ** 2);
        cluster(cx, y, 65 + p * 20, t, 22 - p * 12);
        glow(cx, y, 65 + p * 20, '#ffffff', .2 + .45 * Math.sin(t * 23) ** 2);
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx, y, 65 + ((t * 100 + i * 38) % 110), 0, Math.PI * 2); ctx.strokeStyle = `rgba(160,210,255,${.45 * (1 - ((t * 100 + i * 38) % 110) / 110)})`; ctx.lineWidth = 2; ctx.stroke(); }
      } else {                                                         // 3) 결과: 성공 = 황금 폭죽 / 실패 = 검게 흩어짐
        const q = t - 2.2, c = success ? '#ffd75a' : '#ff4d59';
        if (!revealed && q >= 1.65) {
          revealed = true; onReveal();
          resultEl.style.color = success ? '#ffe17b' : '#ff929b';
          resultEl.textContent = success ? `강화 성공!\nLv.${level}` : `강화 실패\nLv.${level} 유지`;
        }
        const burst = success ? Math.max(0, q - .32) : q;
        glow(x, y, Math.min(w, 400), c, Math.max(0, 1 - burst * 2));
        if (success && q < .32) { const p = q / .32; cluster(x, y, 85 + 65 * p, t, 12 + 10 * p); glow(x, y, 120 + p * 70, '#fff2a0', .4 + p * .5); }
        if (!success) for (let j = 0; j < 24; j++) { const a = j * 2.399963, u = q; glow(x + Math.cos(a) * R * u * .9, y + Math.sin(a) * R * u * .55 - 45 * u, 18 + 32 * u, '#30313b', Math.max(0, .85 - u * .45)); }
        if (burst < .55 && (!success || q >= .32)) { ctx.beginPath(); ctx.arc(x, y, 35 + burst * R * 3, 0, Math.PI * 2); ctx.strokeStyle = c; ctx.globalAlpha = 1 - burst / .55; ctx.lineWidth = 6; ctx.stroke(); ctx.globalAlpha = 1; }
        for (const p of particles) {
          if (success && burst === 0) continue;
          const qq = burst; if (qq > p.life) continue;
          const px = x + Math.cos(p.a) * p.v * qq, py = y + Math.sin(p.a) * p.v * qq + (success ? 35 * qq * qq : 120 * qq * qq);
          ctx.globalAlpha = 1 - qq / p.life; ctx.fillStyle = success ? (p.r > 5 ? '#fff4b0' : c) : (p.r > 4 ? '#4b4c59' : c);
          ctx.save(); ctx.translate(px, py); ctx.rotate(qq * 3 + p.a);
          if (success) { ctx.fillRect(-p.r, -1, p.r * 2, 2); ctx.fillRect(-1, -p.r, 2, p.r * 2); } else { ctx.beginPath(); ctx.arc(0, 0, p.r * (1 + qq * 3), 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        // V7: 마지막 흩어짐만 변경 — 성공: 시간차를 둔 5곳의 불꽃놀이 중심 · 3겹 깊이 / 실패: 가로 길을 따라 흩어지며 떨어짐
        const centers = [[.5, .43], [.23, .25], [.77, .25], [.25, .65], [.75, .65]];
        const firePos = (i, u) => {
          const group = i % 5, layer = Math.floor(i / 5) % 3, slot = Math.floor(i / 15), angle = slot * 2 * Math.PI / 7 + layer * .36 + group * .57, [fx, fy] = centers[group];
          const launch = group === 0 ? 0 : .20 + group * .045, travel = launch ? Math.min(1, u / launch) : 1, ease = 1 - (1 - travel) ** 2, age = Math.max(0, u - launch);
          const speed = R * [.62, 1.03, 1.48][layer], radius = speed * age * (1 - .18 * Math.min(age, 1.5));
          return { x: x + (w * fx - x) * ease + Math.cos(angle) * radius, y: y + (h * fy - y) * ease + Math.sin(angle) * radius + R * .16 * age * age, age, angle, layer, group, launch };
        };
        for (let layer = 0; layer < 3; layer++) for (let i = 0; i < sp.length; i++) {
          if (Math.floor(i / 5) % 3 !== layer) continue;
          const a = i * 2.399963, size = Math.min(44, w * .105);
          if (success) {
            if (burst === 0) continue;
            const qq = burst, p = firePos(i, qq), alpha = Math.max(0, 1 - Math.max(0, p.age - .65) / .95), scale = [.72, .92, 1.12][layer];
            glow(p.x, p.y, size * .85, colors[i % colors.length], alpha * .65);
            for (let j = 1; j <= 5; j++) { const prev = firePos(i, Math.max(0, qq - j * .035)); glow(prev.x, prev.y, size * (.28 - j * .025), colors[i % colors.length], alpha * (1 - j / 6) * .7); }
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.angle) * p.age * 2); sprite(sp[i], 0, 0, size * scale * (1 + .15 * Math.sin(qq * 12)), 1, alpha); ctx.restore();
          } else {
            const delay = (i % 9) * .035, u = Math.max(0, q - delay), lane = ((i * 37) % sp.length) / Math.max(1, sp.length - 1), target = (lane - .5) * Math.max(0, w - size * 1.2), spread = 1 - Math.exp(-5 * u);
            const px = x + Math.cos(a) * 8 * (1 - spread) + target * spread, py = y + Math.sin(a) * 12 + Math.sin(a) * R * 1.2 * u * Math.exp(-2 * u) + h * .85 * Math.max(0, u - .12) ** 2;
            ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(a) * u * 3); sprite(sp[i], 0, 0, size, 1 + .12 * Math.min(u, 1), 1); ctx.restore();
          }
        }
      }
      if (t < END_T) requestAnimationFrame(frame); else if (!finished) finish();
    }
    requestAnimationFrame(frame);
  }));
}
