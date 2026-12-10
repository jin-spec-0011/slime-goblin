// 효과음 (v2.25.0): 파일 없이 Web Audio로 8비트 소리를 즉석 합성
// - 모바일은 첫 터치 이후에만 소리가 나므로, 첫 입력에서 AudioContext를 깨운다
// - 같은 소리는 짧은 간격으로 한 번만 (3배속에서 처치음이 겹쳐 시끄럽지 않게)
// - 설정(켜기/음량)은 기기에 저장: esd.sound = { on, vol }

const KEY = 'esd.sound';
let ctx = null, master = null, noiseBuf = null;
const last = {};
let cfg = { on: true, vol: 0.5 };
try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v.on === 'boolean') cfg = { on: v.on, vol: Math.min(1, Math.max(0, +v.vol || 0)) }; } catch { /* 저장 불가 환경 */ }

export const soundOn = () => cfg.on;
export const soundVol = () => cfg.vol;
function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* 무시 */ } }
export function setSound(on, vol = cfg.vol) {
  cfg = { on: !!on, vol: Math.min(1, Math.max(0, +vol)) }; save();
  if (master) master.gain.value = cfg.on ? cfg.vol * 0.6 : 0;
}

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return !!ctx; }
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return false;
  try {
    ctx = new AC(); master = ctx.createGain(); master.gain.value = cfg.on ? cfg.vol * 0.6 : 0; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ctx = null; return false; }
  return true;
}
// 첫 터치·키 입력에서 오디오 깨우기 (iOS·안드로이드 정책)
if (typeof window !== 'undefined') {
  const wake = () => { ensure(); };
  window.addEventListener('pointerdown', wake, { passive: true });
  window.addEventListener('keydown', wake);
}

// 음 하나: 파형, 시작·끝 주파수, 길이, 시작 지연, 음량
function tone(type, f0, f1, dur, delay = 0, vol = 0.3) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, delay = 0, vol = 0.25, freq = 1800) {
  const t = ctx.currentTime + delay, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + dur + 0.02);
}
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);         // MIDI 번호 → 주파수

// 소리 정의: [최소 간격(ms), 재생 함수]
const SFX = {
  click: [40, () => tone('square', 1200, 1200, 0.03, 0, 0.08)],
  merge: [60, lv => { const k = 1 + (Math.min(5, Math.max(1, +lv || 1)) - 1) * 0.12; tone('triangle', 330 * k, 660 * k, 0.09, 0, 0.3); tone('square', 880 * k, 880 * k, 0.04, 0.07, 0.08); }],   // v2.81.0 레벨이 높을수록 높은 음
  combo: [120, () => [72, 76, 79, 84].forEach((n, i) => tone('square', NOTE(n), NOTE(n), 0.07, i * 0.055, 0.14))],
  mega: [300, () => { tone('sine', 140, 45, 0.35, 0, 0.5); noise(0.18, 0, 0.18, 400); [84, 88, 91, 96].forEach((n, i) => tone('triangle', NOTE(n), NOTE(n), 0.08, 0.12 + i * 0.05, 0.12)); }],
  ult: [500, () => { tone('sawtooth', 220, 880, 0.18, 0, 0.18); [79, 83, 86, 91].forEach((n, i) => tone('square', NOTE(n), NOTE(n), 0.07, 0.12 + i * 0.05, 0.12)); noise(0.12, 0.1, 0.1, 3000); }],   // v2.82.0 필살기
  kill: [70, () => { noise(0.05, 0, 0.12, 2200); tone('square', 220, 110, 0.05, 0, 0.06); }],
  bounty: [150, () => { tone('square', 988, 988, 0.06, 0, 0.14); tone('square', 1319, 1319, 0.18, 0.06, 0.14); }],
  boss: [600, () => { tone('sawtooth', 196, 185, 0.22, 0, 0.2); tone('sawtooth', 147, 139, 0.32, 0.26, 0.22); }],
  round: [400, () => [67, 71, 74, 79].forEach((n, i) => tone('square', NOTE(n), NOTE(n), 0.08, i * 0.07, 0.12))],
  win: [800, () => [72, 76, 79, 84, 79, 84].forEach((n, i) => tone('square', NOTE(n), NOTE(n), i === 5 ? 0.35 : 0.11, i * 0.11, 0.14))],
  lose: [800, () => [67, 63, 60, 55].forEach((n, i) => tone('triangle', NOTE(n), NOTE(n) * 0.98, 0.2, i * 0.17, 0.2))],
  buy: [120, () => { tone('square', 784, 784, 0.05, 0, 0.12); tone('square', 1175, 1175, 0.1, 0.05, 0.12); }],
  error: [200, () => tone('square', 180, 150, 0.12, 0, 0.12)],
};
export const SOUND_NAMES = Object.keys(SFX);

export function sfx(name, arg) {
  if (!cfg.on || !SFX[name] || !ensure()) return;
  const now = performance.now(), [gap, fn] = SFX[name];
  if (now - (last[name] || 0) < gap) return;
  last[name] = now;
  try { fn(arg); } catch { /* 오디오 오류는 게임에 영향 없이 무시 */ }
}
