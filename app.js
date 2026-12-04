/* ============================================================
   No.001 — 交互逻辑
   ------------------------------------------------------------
   可调项都在下面的 CONFIG 里
   ============================================================ */

const CONFIG = {
  // 倒计时目标时间（续费会在它之上叠加）
  unlockAt: '2027-06-01T00:00:00+08:00',

  // 存储 key：换后缀可以让统计重新归零
  keyCollected: 'nfc001.collected',
  keyWishSeen: 'nfc001.wishSeen',
  keyExtra: 'nfc001.extra',
  keyRenew: 'nfc001.renewCount',
};

const DAY = 86400000;

/* ---------------- 安全存储 ---------------- */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};

const $ = (s) => document.querySelector(s);
const pad = (n, len = 2) => String(n).padStart(len, '0');

function fmtDate(d) {
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}
function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/* ---------------- ① 首次收集 ---------------- */
let firstAt = store.get(CONFIG.keyCollected);
if (!firstAt) {
  firstAt = new Date().toISOString();
  store.set(CONFIG.keyCollected, firstAt);
}
const firstDate = new Date(firstAt);
$('#firstDate').textContent = fmtDate(firstDate);

/* ---------------- ② 天数 ---------------- */
const daysEl = $('#days');
function renderDays() {
  const diff = Math.round(
    (startOfDay(new Date()) - startOfDay(firstDate)) / DAY
  );
  daysEl.textContent = Math.max(1, diff + 1);
}
renderDays();
setInterval(renderDays, 60000);

/* ---------------- ③ 卡片翻转 ---------------- */
const card = $('#card3d');
const stageEl = document.querySelector('.card-stage');

function setFlipped(v) {
  card.classList.toggle('flipped', v);
  if (stageEl) stageEl.classList.toggle('is-flipped', v);
}
const flip = () => setFlipped(!card.classList.contains('flipped'));

card.addEventListener('click', flip);
card.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    flip();
  }
});

const isFirstVisit = !store.get(CONFIG.keyWishSeen);
let pendingFlip = isFirstVisit;

window.addEventListener('load', () => {
  // 首访会被祝福弹层盖住，等关掉弹层再翻
  if (isFirstVisit) return;
  setTimeout(() => setFlipped(true), 1100);
  setTimeout(() => setFlipped(false), 3300);
});

/* ---- 队徽热区：弹 1966 ---- */
const badgeHit = $('#badgeHit');
const champEl = $('#champ');
let champTimer = null;

function showChamp() {
  if (card.classList.contains('flipped')) return;
  champEl.classList.add('show');
  clearTimeout(champTimer);
  champTimer = setTimeout(() => champEl.classList.remove('show'), 2200);
}

badgeHit.addEventListener('click', (e) => {
  e.stopPropagation();
  showChamp();
});
badgeHit.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showChamp();
  }
});

/* ---------------- ④ 生日弹层 ---------------- */
const overlay = $('#overlay');
let confettiStop = null;

function openWish(withConfetti = true) {
  overlay.classList.add('show');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  if (withConfetti && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    confettiStop = runConfetti($('#confetti'), 4200);
  }
}

function closeWish() {
  overlay.classList.remove('show');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (confettiStop) { confettiStop(); confettiStop = null; }

  if (pendingFlip) {
    // 收下祝福 → 卡片翻一圈 → 高光徽章
    pendingFlip = false;
    setTimeout(() => setFlipped(true), 200);
    setTimeout(() => setFlipped(false), 1500);
    setTimeout(celebrate, 1600);
  } else {
    celebrate();
  }
}

/* ---- 收集成就高光 ---- */
const shineEl = document.getElementById('shine');
const achEl = document.getElementById('ach');
let achTimer = null;

function celebrate() {
  if (!shineEl || !achEl) return;

  shineEl.classList.remove('play');
  void shineEl.offsetWidth;          // 强制重排，重启动画
  shineEl.classList.add('play');

  achEl.classList.add('show');
  if (stageEl) stageEl.classList.add('achieved');

  clearTimeout(achTimer);
  achTimer = setTimeout(() => achEl.classList.remove('show'), 2400);
}

$('#closeOv').addEventListener('click', closeWish);

// 标题点一下重播（暗号，不做说明）
const replayBtn = $('#replayWish');
replayBtn.addEventListener('click', () => {
  replayBtn.classList.add('spin');
  setTimeout(() => replayBtn.classList.remove('spin'), 420);
  openWish(true);
});

// 只有第一次进来才自动弹
if (isFirstVisit) {
  store.set(CONFIG.keyWishSeen, '1');
  setTimeout(() => openWish(true), 380);
}

/* ---------------- ⑤ 撒花 ---------------- */
function runConfetti(canvas, duration) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w, h;

  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const colors = ['#FFFFFF', '#FFD9DC', '#FFB3B8', '#111111', '#F7F2EA'];
  const parts = [];
  for (let i = 0; i < 110; i++) {
    parts.push({
      x: Math.random() * w,
      y: -Math.random() * h * 0.8,
      w: 4 + Math.random() * 6,
      h: 8 + Math.random() * 10,
      vy: 1.6 + Math.random() * 3.2,
      vx: (Math.random() - 0.5) * 1.4,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.16,
      color: colors[(Math.random() * colors.length) | 0],
    });
  }

  let raf = 0;
  const t0 = performance.now();

  function frame(t) {
    const elapsed = t - t0;
    ctx.clearRect(0, 0, w, h);

    for (const p of parts) {
      p.y += p.vy;
      p.x += p.vx + Math.sin((p.y + p.rot * 40) / 42) * 0.9;
      p.rot += p.vr;
      if (p.y > h + 30) { p.y = -20; p.x = Math.random() * w; }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = elapsed > duration - 900
        ? Math.max(0, (duration - elapsed) / 900)
        : 1;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (elapsed < duration) raf = requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, w, h);
  }
  raf = requestAnimationFrame(frame);

  return function stop() {
    cancelAnimationFrame(raf);
    ctx.clearRect(0, 0, w, h);
    window.removeEventListener('resize', resize);
  };
}

/* ---------------- ⑥ 底部信号 + 续费 ---------------- */
const sigTime = $('#sigTime');
const sigNote = $('#sigNote');
const renewBtn = $('#renew');

let extra = parseInt(store.get(CONFIG.keyExtra) || '0', 10) || 0;
let renewCount = parseInt(store.get(CONFIG.keyRenew) || '0', 10) || 0;

const baseTarget = new Date(CONFIG.unlockAt).getTime();
const targetMs = () => baseTarget + extra;

function fmtSignal(ms) {
  const sec = Math.floor(ms / 1000);
  const d = Math.floor(sec / 86400);
  const hh = Math.floor((sec % 86400) / 3600);
  const mm = Math.floor((sec % 3600) / 60);
  const ss = sec % 60;
  return `${d} 天 ${pad(hh)}:${pad(mm)}:${pad(ss)}`;
}

function tick() {
  const left = Math.max(0, targetMs() - Date.now());
  sigTime.textContent = fmtSignal(left);
}

let noteTimer = null;
function defaultNote() {
  return renewCount > 0 ? `已添火 ${renewCount} 次 · +${renewCount} 天` : '';
}
function setNote(text, hold = 2400) {
  sigNote.textContent = text;
  clearTimeout(noteTimer);
  if (hold) {
    noteTimer = setTimeout(() => { sigNote.textContent = defaultNote(); }, hold);
  }
}

function floatTip(text) {
  const r = renewBtn.getBoundingClientRect();
  const tip = document.createElement('div');
  tip.className = 'floattip';
  tip.textContent = text;
  tip.style.left = (r.left + r.width / 2) + 'px';
  tip.style.top = (r.top - 2) + 'px';
  document.body.appendChild(tip);
  setTimeout(() => tip.remove(), 1150);
}

let lastRenewAt = 0;

function renew() {
  const now = Date.now();
  if (now - lastRenewAt < 40) return;   // 防止一次触摸重复触发
  lastRenewAt = now;

  extra += DAY;
  renewCount += 1;
  store.set(CONFIG.keyExtra, String(extra));
  store.set(CONFIG.keyRenew, String(renewCount));

  renewBtn.classList.add('hit');
  setTimeout(() => renewBtn.classList.remove('hit'), 160);

  tick();
  floatTip('为友谊 +1 天');
  setNote(`已添火 ${renewCount} 次 · +${renewCount} 天`, 2400);
}

// 点一下 +1 天；按住不放持续增加
let holdStart = null;
let holdInterval = null;

renewBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  renew();
  clearTimeout(holdStart);
  clearInterval(holdInterval);
  holdStart = setTimeout(() => {
    holdInterval = setInterval(renew, 170);
  }, 460);
});

function stopHold() {
  clearTimeout(holdStart);
  clearInterval(holdInterval);
}
['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach((ev) =>
  renewBtn.addEventListener(ev, stopHold)
);

// 点时间，偷看解锁时刻
sigTime.addEventListener('click', () => {
  const t = new Date(targetMs());
  setNote(`解锁于 ${fmtDate(t)} ${pad(t.getHours())}:${pad(t.getMinutes())}`, 3200);
});

tick();
setInterval(tick, 1000);
sigNote.textContent = defaultNote();

/* ---------------- ⑦ 三狮块彩蛋 ---------------- */
const englandTile = $('#englandTile');
function toggleEngland() {
  englandTile.classList.toggle('on');
}
englandTile.addEventListener('click', toggleEngland);
englandTile.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    toggleEngland();
  }
});

/* ---------------- ⑧ 照片滚幕 ---------------- */
const SHOTS = Array.from({ length: 24 }, (_, i) =>
  `assets/shots/r${String(i + 1).padStart(2, '0')}.jpg`);

(function buildShots() {
  const tracks = document.querySelectorAll('.shot-track');
  if (!tracks.length) return;

  const half = Math.ceil(SHOTS.length / 2);
  const rows = [SHOTS.slice(0, half), SHOTS.slice(half)];

  tracks.forEach((track, i) => {
    const list = rows[i] || SHOTS;
    const frag = document.createDocumentFragment();

    // 每行放两份，translateX(-50%) 才能无缝衔接
    for (let k = 0; k < 2; k++) {
      for (const src of list) {
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        img.loading = 'eager';
        img.decoding = 'async';
        img.draggable = false;
        frag.appendChild(img);
      }
    }
    track.appendChild(frag);
  });
})();

/* ---------------- ⑨ 滚动驱动 ---------------- */
const outEls = [...document.querySelectorAll('[data-out]')];
const parEls = [...document.querySelectorAll('[data-parallax]')];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
let ticking = false;

function updateScroll() {
  const vh = window.innerHeight || 1;

  for (const el of outEls) {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--p', clamp(-r.top / vh, 0, 1).toFixed(4));
  }
  for (const el of parEls) {
    const r = el.getBoundingClientRect();
    const p = (vh - r.top) / (vh + r.height);
    el.style.setProperty('--p', clamp(p, 0, 1).toFixed(4));
  }
  ticking = false;
}

function onScroll() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(updateScroll);
  }
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
updateScroll();

/* ---------------- ⑨ 滚动显现 ---------------- */
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }
  },
  { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
);

document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
