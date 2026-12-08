(() => {
'use strict';
const $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(pointer: coarse)').matches;
const weak = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4;

/* ================= music ================= */
const song = $('#song'), player = $('#player'), playBtn = $('#play'), volume = $('#volume');
let userPaused = false;
song.volume = +volume.value;

function play() {
  if (!song.paused) return;
  // if the file was missing earlier (or the network dropped), try loading it again
  if (song.error || song.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) song.load();
  const p = song.play();
  if (p) p.catch(() => {});          // blocked or missing: stay silent, never break the page
}
function syncPlayer() {
  const on = !song.paused && !song.error;
  player.classList.toggle('playing', on);
  playBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
}
for (const e of ['playing', 'pause', 'error', 'emptied']) song.addEventListener(e, syncPlayer);
playBtn.addEventListener('click', () => {
  if (song.paused) { userPaused = false; play(); } else { userPaused = true; song.pause(); }
});
volume.addEventListener('input', () => { song.volume = +volume.value; });

play();                                // autoplay attempt; browsers may refuse
function firstTouch(e) {
  if (!userPaused && !player.contains(e.target)) play();
  if (!song.paused) ['pointerup', 'click', 'keydown'].forEach(n => removeEventListener(n, firstTouch, true));
}
['pointerup', 'click', 'keydown'].forEach(n => addEventListener(n, firstTouch, true));

/* ================= decorative petals ================= */
document.querySelectorAll('.petals').forEach(box => {
  if (reduced) return;
  const n = Math.round(+box.dataset.count * (weak ? .5 : 1));
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'), d = 11 + Math.random() * 10;
    p.style.cssText = `--x:${(i + Math.random()) / n * 100}%;--s:${8 + Math.random() * 9}px;--d:${d}s;` +
      `--delay:${-Math.random() * d}s;--sway:${(Math.random() - .5) * 120}px`;
    box.appendChild(p);
  }
});

/* ================= letter flowers (drawn here, no image files) ================= */
function sprig() {
  const flower = (x, y, r, fill) =>
    `<g transform="translate(${x} ${y})">` +
    [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="${-r}" rx="${r * .62}" ry="${r}" fill="${fill}" opacity=".9" transform="rotate(${a})"/>`).join('') +
    `<circle r="${r * .5}" fill="#f4c453"/></g>`;
  const leaf = (x, y, a) => `<path d="M0 0C8-9 22-9 30 0C22 9 8 9 0 0Z" fill="#8fae83" transform="translate(${x} ${y}) rotate(${a})"/>`;
  return '<path d="M8 22Q62 20 82 52T108 112" fill="none" stroke="#7d9c72" stroke-width="2.5" stroke-linecap="round"/>' +
    leaf(50, 28, 55) + leaf(80, 50, -28) + leaf(92, 76, 140) + leaf(40, 24, -52) +
    flower(74, 40, 12, '#f3a6c6') + flower(36, 20, 8, '#c4ade8') + flower(96, 84, 7, '#c4ade8') + flower(108, 110, 5, '#f3a6c6');
}
document.querySelectorAll('.sprig').forEach(s => { s.innerHTML = sprig(); });
document.querySelectorAll('.letter p').forEach((p, i) => p.style.setProperty('--i', i));

/* ================= the garden flowers: one canvas, one loop ================= */
const garden = $('#garden'), cv = $('#flowers');
let gl = null, lily = null, lotus = null, raf = 0, running = true;
let t = reduced ? 20 : 0, last = 0, slow = 0, minGap = 15;
let scale = Math.min(devicePixelRatio || 1, weak ? 1 : phone ? 1.4 : 1.6);
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
let L = null;                           // layout, in canvas pixels

function layout() {
  const w = cv.clientWidth, h = cv.clientHeight;
  cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
  const introEnd = $('#open').offsetTop + $('.intro').offsetTop + $('#open').offsetHeight;
  const wide = w > h;
  let lilyBox, lotusBox;                // centre x/y and size, in CSS pixels
  if (wide) {
    const lh = Math.min(h * .82, w * .4);
    lilyBox = { x: Math.max(lh * .36, w * .17), y: h - lh * .5, s: lh };
    const ls = Math.min(w * .27, h * .55);
    lotusBox = { x: w * .8, y: h - ls * .42, s: ls };
  } else {
    const free = h - introEnd;          // space under the button
    const lh = Math.max(220, Math.min(free * 1.02, w * 1.05));
    lilyBox = { x: w * .37, y: h - lh * .5, s: lh };
    const ls = Math.min(w * .52, free * .7, 380);
    lotusBox = { x: w * .72, y: h - ls * .46 - 18, s: ls };
  }
  const clip = b => ({ x: b.x / w * 2 - 1, y: 1 - b.y / h * 2 });
  L = {
    lily: { ...clip(lilyBox), h: lilyBox.s * scale, W: cv.width, H: cv.height, mx: 0, my: 0 },
    lotus: { ...clip(lotusBox), w: lotusBox.s * scale, W: cv.width, H: cv.height },
  };
}

function draw() {
  if (!gl || !lily) return;
  gl.viewport(0, 0, cv.width, cv.height);
  gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  L.lily.mx = mouse.x; L.lily.my = mouse.y;
  lily.render(t, L.lily);
  lotus.render(t, L.lotus);
}

function loop(now) {
  raf = requestAnimationFrame(loop);
  const gap = now - last;
  if (gap < minGap) return;             // cap at ~60 fps on 90/120 Hz phones
  last = now;
  t += Math.min(.1, gap / 1000);
  mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
  // struggling device: lower resolution first, then settle at 30 fps
  slow = gap > 30 && gap < 500 && minGap < 20 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 40) {
    slow = 0;
    if (scale > .75) { scale = Math.max(.75, scale - .25); layout(); } else minGap = 31;
  }
  draw();
}
function start() {
  cancelAnimationFrame(raf);
  if (!running || document.hidden || !lily) return;
  if (reduced) { draw(); return; }
  last = performance.now(); raf = requestAnimationFrame(loop);
}
const stop = () => cancelAnimationFrame(raf);

function build() {
  try {
    lily = window.createLily(gl, weak ? .2 : phone ? .32 : .6);
    lotus = window.createBlueLotus(gl, weak || phone);
  } catch (err) {                       // the garden image still works without the 3D flowers
    console.warn('3D flowers unavailable:', err.message);
    lily = lotus = null; $('.hint').hidden = true; return;
  }
  layout(); cv.classList.add('ready'); start();
}
gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: !weak, powerPreference: 'low-power', preserveDrawingBuffer: reduced });
if (gl) setTimeout(build, 60);          // let the text paint first
else $('.hint').hidden = true;

cv.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); lily = lotus = null; });
cv.addEventListener('webglcontextrestored', () => { if (running) build(); });

let resizeTimer;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (running && lily) { layout(); draw(); } }, 120);
});
document.addEventListener('visibilitychange', () => {
  document.body.classList.toggle('paused', document.hidden);
  document.hidden ? stop() : start();
});
if (document.fonts) document.fonts.ready.then(() => { if (running && lily) { layout(); draw(); } });

/* touch: drag turns the lotus, tap makes a ripple, any movement tilts the lily */
let down = null;
const toClip = e => [e.clientX / cv.clientWidth * 2 - 1, 1 - e.clientY / cv.clientHeight * 2];
garden.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  down = { x: e.clientX, y: e.clientY, px: e.clientX };
});
garden.addEventListener('pointermove', e => {
  mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1;
  if (down && lotus) { lotus.drag(e.clientX - down.px); down.px = e.clientX; if (reduced) draw(); }
});
garden.addEventListener('pointerup', e => {
  if (down && lotus && !reduced && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10) lotus.tap(...toClip(e), t);
  down = null;
});
garden.addEventListener('pointercancel', () => { down = null; });

/* ================= phase 1 -> phase 2 ================= */
$('#open').addEventListener('click', () => {
  const btn = $('#open');
  if (btn.disabled) return;
  btn.disabled = true;
  if (!userPaused) play();
  const veil = $('#veil'), next = $('#surprise');
  new Image().src = 'images/bouquet.webp';
  garden.classList.add('leaving');
  veil.classList.add('on');
  setTimeout(() => {
    running = false; stop();
    if (lily) { lily.dispose(); lotus.dispose(); lily = lotus = null; }
    garden.remove();
    next.hidden = false;
    document.documentElement.classList.add('light');
    scrollTo(0, 0);
    veil.classList.remove('on');
    next.querySelector('h2').focus({ preventScroll: true });
    watchLetter();
  }, reduced ? 250 : 1650);
});

function watchLetter() {
  const letter = $('#letter');
  if (!('IntersectionObserver' in window)) { letter.classList.add('open'); return; }
  const io = new IntersectionObserver(([en]) => {
    if (en.isIntersecting) { letter.classList.add('open'); io.disconnect(); $('.scroll-cue').style.visibility = 'hidden'; }
  }, { rootMargin: '0px 0px -12% 0px' });
  io.observe(letter);
}
})();
