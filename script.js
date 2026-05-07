// ─── CURSOR ───
const cursor = document.getElementById('cursor');
const ring = document.getElementById('cursor-ring');
let mx = 0, my = 0, rx = 0, ry = 0;

document.addEventListener('mousemove', e => {
  mx = e.clientX; my = e.clientY;
  cursor.style.left = mx + 'px';
  cursor.style.top = my + 'px';
});

function animRing() {
  rx += (mx - rx) * 0.12;
  ry += (my - ry) * 0.12;
  ring.style.left = rx + 'px';
  ring.style.top = ry + 'px';
  requestAnimationFrame(animRing);
}
animRing();

document.querySelectorAll('a, button, .skill-card, .project-card').forEach(el => {
  el.addEventListener('mouseenter', () => {
    cursor.style.width = '20px';
    cursor.style.height = '20px';
    ring.style.width = '56px';
    ring.style.height = '56px';
    ring.style.borderColor = 'rgba(249,115,22,0.8)';
  });
  el.addEventListener('mouseleave', () => {
    cursor.style.width = '12px';
    cursor.style.height = '12px';
    ring.style.width = '36px';
    ring.style.height = '36px';
    ring.style.borderColor = 'rgba(249,115,22,0.5)';
  });
});

// ─── CANVAS BACKGROUND ───
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');
let W, H, nodes = [], frameCount = 0;

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', () => { resize(); buildNodes(); });

function buildNodes() {
  nodes = [];
  const count = Math.floor((W * H) / 14000);
  for (let i = 0; i < count; i++) {
    nodes.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.5 + 0.5
    });
  }
}
buildNodes();

function drawCanvas() {
  ctx.clearRect(0, 0, W, H);
  frameCount++;

  // Move nodes
  for (const n of nodes) {
    n.x += n.vx;
    n.y += n.vy;
    if (n.x < 0 || n.x > W) n.vx *= -1;
    if (n.y < 0 || n.y > H) n.vy *= -1;
  }

  // Draw connections
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 140) {
        const alpha = (1 - dist / 140) * 0.25;
        ctx.beginPath();
        ctx.moveTo(nodes[i].x, nodes[i].y);
        ctx.lineTo(nodes[j].x, nodes[j].y);
        ctx.strokeStyle = `rgba(249,115,22,${alpha})`;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }
  }

  // Draw nodes
  for (const n of nodes) {
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(249,115,22,0.6)';
    ctx.fill();
  }

  // Hex grid overlay (sparse, subtle)
  if (frameCount % 3 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.015;
    const size = 80;
    const col = Math.ceil(W / size) + 2;
    const row = Math.ceil(H / (size * 0.866)) + 2;
    const t = frameCount * 0.004;
    for (let r = -1; r < row; r++) {
      for (let c = -1; c < col; c++) {
        const cx = c * size + (r % 2 === 0 ? 0 : size / 2) + Math.sin(t + r * 0.5) * 3;
        const cy = r * size * 0.866 + Math.cos(t + c * 0.4) * 3;
        drawHex(ctx, cx, cy, size * 0.44);
      }
    }
    ctx.restore();
  }

  requestAnimationFrame(drawCanvas);
}

function drawHex(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(249,115,22,1)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
}

drawCanvas();

// ─── SCROLL ANIMATIONS ───
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');

      // Animate skill bars
      const bar = entry.target.querySelector('.skill-bar');
      if (bar) {
        setTimeout(() => {
          bar.style.width = bar.dataset.width + '%';
        }, 100);
      }
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.skill-card, .project-card').forEach((el, i) => {
  el.style.animationDelay = (i * 0.1) + 's';
  observer.observe(el);
});

// ─── BLACKBOX-STYLE DECODE ENGINE ───
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&!?';
function rChar() { return CHARS[Math.floor(Math.random() * CHARS.length)]; }

// Core decode: cycles each character rapidly before snapping to the real one
// Mimics the BlackboxAI login screen — each char flickers N times then locks
function blackboxDecode(el, text, { charCycles = 8, stepDelay = 35, charDelay = 60, onDone } = {}) {
  // Build spans — preserves layout width always
  el.innerHTML = text.split('').map(c =>
    c === ' ' ? '<span class="decode-space"> </span>'
              : `<span class="decode-char" data-final="${c}">${rChar()}</span>`
  ).join('');

  const spans = [...el.querySelectorAll('.decode-char')];
  let charIndex = 0;

  function revealNext() {
    if (charIndex >= spans.length) {
      if (onDone) onDone();
      return;
    }
    const span = spans[charIndex++];
    let cycles = 0;

    // Rapid flicker before lock
    const flicker = setInterval(() => {
      span.textContent = rChar();
      span.style.color = 'rgba(249,115,22,0.7)';
      if (++cycles >= charCycles) {
        clearInterval(flicker);
        span.textContent = span.dataset.final;
        span.style.color = '';
        span.style.transition = 'color 0.15s';
      }
    }, stepDelay);

    setTimeout(revealNext, charDelay);
  }

  revealNext();
}

// ── NAME (hero) — loops forever ──
const scrambleEl = document.getElementById('scramble-name');
const NAME = 'Leslie Kekane';

function runNameDecode() {
  blackboxDecode(scrambleEl, NAME, {
    charCycles: 10,
    stepDelay: 30,
    charDelay: 80,
    onDone: () => setTimeout(runNameDecode, 6000)
  });
}
runNameDecode();

// ── SECTION TITLES — fire on scroll into view, then repeat every 30s ──
function runTitleDecode(el) {
  blackboxDecode(el, el.dataset.decode, {
    charCycles: 7,
    stepDelay: 28,
    charDelay: 55,
    onDone: () => setTimeout(() => runTitleDecode(el), 30000)
  });
}

const decodeObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && !entry.target.dataset.decoded) {
      entry.target.dataset.decoded = '1';
      runTitleDecode(entry.target);
    }
  });
}, { threshold: 0.4 });

document.querySelectorAll('[data-decode]').forEach(el => {
  el.textContent = el.dataset.decode.replace(/[^ ]/g, '-');
  decodeObserver.observe(el);
});

// ─── SMOOTH SCROLL NAV ───
function easedScrollTo(targetY, duration = 1100) {
  const startY = window.scrollY;
  const diff = targetY - startY;
  let start = null;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function step(timestamp) {
    if (!start) start = timestamp;
    const elapsed = timestamp - start;
    const progress = Math.min(elapsed / duration, 1);
    window.scrollTo(0, startY + diff * easeInOutCubic(progress));
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const target = document.getElementById(link.dataset.target);
    if (!target) return;
    const navH = document.querySelector('nav').offsetHeight;
    const targetY = target.getBoundingClientRect().top + window.scrollY - navH - 20;
    easedScrollTo(targetY, 1100);
  });
});

// Logo scrolls back to top
document.getElementById('nav-home').addEventListener('click', e => {
  e.preventDefault();
  easedScrollTo(0, 1000);
});

// Highlight active section on scroll
const sections = ['hero', 'skills', 'projects', 'contact'];
window.addEventListener('scroll', () => {
  const navH = document.querySelector('nav').offsetHeight;
  let current = 'hero';
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && window.scrollY >= el.offsetTop - navH - 60) current = id;
  });
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.target === current);
  });
});

// ─── MOON MAN ───
const moonMan = document.createElement('div');
moonMan.id = 'moonman';
moonMan.innerHTML = `
<svg width="48" height="68" viewBox="0 0 52 72" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="26" cy="22" r="18" fill="#1a1a2e" stroke="#f97316" stroke-width="2"/>
  <ellipse cx="26" cy="22" rx="13" ry="13" fill="#0f0f1a"/>
  <ellipse cx="20" cy="16" rx="4" ry="2.5" fill="rgba(249,115,22,0.15)" transform="rotate(-20 20 16)"/>
  <circle cx="20" cy="20" r="2.5" fill="#f97316" id="mm-eye-l"/>
  <circle cx="32" cy="20" r="2.5" fill="#f97316" id="mm-eye-r"/>
  <path id="mm-mouth" d="M20 28 Q26 33 32 28" stroke="#f97316" stroke-width="1.8" stroke-linecap="round" fill="none"/>
  <circle cx="26" cy="22" r="18" fill="none" stroke="rgba(249,115,22,0.25)" stroke-width="1" stroke-dasharray="4 3"/>
  <rect x="14" y="38" width="24" height="20" rx="6" fill="#1a1a2e" stroke="#f97316" stroke-width="1.5"/>
  <rect x="20" y="43" width="12" height="7" rx="2" fill="rgba(249,115,22,0.15)" stroke="rgba(249,115,22,0.4)" stroke-width="1"/>
  <circle cx="26" cy="46.5" r="1.5" fill="#f97316"/>
  <rect id="mm-arm-l" x="4" y="39" width="10" height="5" rx="2.5" fill="#1a1a2e" stroke="#f97316" stroke-width="1.5" transform-origin="14 41.5"/>
  <rect id="mm-arm-r" x="38" y="39" width="10" height="5" rx="2.5" fill="#1a1a2e" stroke="#f97316" stroke-width="1.5" transform-origin="38 41.5"/>
  <rect id="mm-leg-l" x="16" y="56" width="8" height="14" rx="4" fill="#1a1a2e" stroke="#f97316" stroke-width="1.5" transform-origin="20 56"/>
  <rect id="mm-leg-r" x="28" y="56" width="8" height="14" rx="4" fill="#1a1a2e" stroke="#f97316" stroke-width="1.5" transform-origin="32 56"/>
  <line x1="26" y1="4" x2="26" y2="10" stroke="#f97316" stroke-width="1.5"/>
  <circle cx="26" cy="3" r="2" fill="#f97316"/>
  <circle cx="26" cy="3" r="4" fill="rgba(249,115,22,0.2)" id="mm-blink"/>
</svg>`;

moonMan.style.cssText = `
  position: fixed;
  z-index: 9990;
  pointer-events: none;
  width: 48px;
  height: 68px;
  filter: drop-shadow(0 0 10px rgba(249,115,22,0.35));
  opacity: 0.85;
`;
document.body.appendChild(moonMan);

let mmX = window.innerWidth * 0.8;
let mmY = window.innerHeight * 0.6;
let mmVX = 0.22, mmVY = -0.15;
let mmStep = 0;
let mmFlipX = 1;

// Trick state machine
// modes: 'float' | 'backflip' | 'jetpack'
let mmMode = 'float';
let mmTrickTimer = 0;
let mmNextTrick = 400 + Math.floor(Math.random() * 300);
let mmSpinAngle = 0;
let mmJetPhase = 0;

const mmMouth  = moonMan.querySelector('#mm-mouth');
const mmEyeL   = moonMan.querySelector('#mm-eye-l');
const mmEyeR   = moonMan.querySelector('#mm-eye-r');
const mmArmL   = moonMan.querySelector('#mm-arm-l');
const mmArmR   = moonMan.querySelector('#mm-arm-r');
const mmLegL   = moonMan.querySelector('#mm-leg-l');
const mmLegR   = moonMan.querySelector('#mm-leg-r');
const mmBlink  = moonMan.querySelector('#mm-blink');

// Jetpack flame element
const jetpack = document.createElement('div');
jetpack.id = 'mm-jetpack';
jetpack.style.cssText = `
  position:fixed; pointer-events:none; z-index:9989;
  width:18px; font-size:18px; text-align:center;
  opacity:0; transition:opacity 0.3s;
  filter:drop-shadow(0 0 6px rgba(249,115,22,0.8));
`;
jetpack.textContent = '🔥';
document.body.appendChild(jetpack);

function startTrick() {
  const tricks = ['backflip', 'backflip', 'jetpack'];
  mmMode = tricks[Math.floor(Math.random() * tricks.length)];
  mmTrickTimer = 0;
  if (mmMode === 'jetpack') {
    jetpack.style.opacity = '1';
  }
}

function endTrick() {
  mmMode = 'float';
  mmSpinAngle = 0;
  jetpack.style.opacity = '0';
  mmMouth.setAttribute('d', 'M20 28 Q26 33 32 28');
  mmNextTrick = 500 + Math.floor(Math.random() * 400);
}

function animateMM() {
  mmStep++;
  mmTrickTimer++;

  // Schedule next trick
  if (mmMode === 'float' && mmTrickTimer >= mmNextTrick) {
    startTrick();
  }

  // ── BACKFLIP ──
  if (mmMode === 'backflip') {
    const flipDur = 90;
    if (mmTrickTimer <= flipDur) {
      mmSpinAngle = (mmTrickTimer / flipDur) * 360;
      // Arms & legs tuck in during flip
      mmArmL.setAttribute('transform', 'rotate(-80, 14, 41.5)');
      mmArmR.setAttribute('transform', 'rotate(80, 38, 41.5)');
      mmLegL.setAttribute('transform', 'rotate(-30, 20, 56)');
      mmLegR.setAttribute('transform', 'rotate(30, 32, 56)');
      mmMouth.setAttribute('d', 'M21 27 Q26 35 31 27'); // surprised/excited
      // Slight upward arc during flip
      mmY -= 0.5;
    } else {
      mmSpinAngle = 0;
      endTrick();
    }
  }

  // ── JETPACK BOOST ──
  if (mmMode === 'jetpack') {
    const jpDur = 120;
    mmJetPhase = mmTrickTimer;
    if (mmTrickTimer <= jpDur) {
      // Shoot upward then curve back
      const progress = mmTrickTimer / jpDur;
      const boost = progress < 0.5
        ? -progress * 4           // accelerate up
        : -(1 - progress) * 4;    // decelerate
      mmY += boost;
      mmVY = 0; // override normal drift while jetting
      // Arms back like flying
      mmArmL.setAttribute('transform', 'rotate(40, 14, 41.5)');
      mmArmR.setAttribute('transform', 'rotate(-40, 38, 41.5)');
      mmLegL.setAttribute('transform', 'rotate(20, 20, 56)');
      mmLegR.setAttribute('transform', 'rotate(-20, 32, 56)');
      mmMouth.setAttribute('d', 'M19 27 Q26 34 33 27');
      // Jetpack flame follows
      jetpack.style.left = (mmX + 18) + 'px';
      jetpack.style.top  = (mmY + 52) + 'px';
      // Flicker flame
      jetpack.style.transform = `scale(${0.8 + Math.random() * 0.4})`;
    } else {
      jetpack.style.opacity = '0';
      mmVY = 0.1; // soft settle
      endTrick();
    }
  }

  // ── FLOAT (default) ──
  if (mmMode === 'float') {
    // Very slow, gentle direction nudges
    if (mmStep % 200 === 0) {
      mmVX += (Math.random() - 0.5) * 0.18;
      mmVY += (Math.random() - 0.5) * 0.18;
      const spd = Math.sqrt(mmVX*mmVX + mmVY*mmVY);
      if (spd > 0.45)  { mmVX = mmVX/spd*0.45; mmVY = mmVY/spd*0.45; }
      if (spd < 0.1)   { mmVX *= 1.5; mmVY *= 1.5; }
    }
    // Gentle floating arms & legs
    const armFloat = Math.sin(mmStep * 0.05) * 8;
    const legDrift = Math.sin(mmStep * 0.04) * 6;
    mmArmR.setAttribute('transform', `rotate(${armFloat}, 38, 41.5)`);
    mmArmL.setAttribute('transform', `rotate(${-armFloat * 0.5}, 14, 41.5)`);
    mmLegL.setAttribute('transform', `rotate(${legDrift}, 20, 56)`);
    mmLegR.setAttribute('transform', `rotate(${-legDrift}, 32, 56)`);
    mmMouth.setAttribute('d', 'M20 28 Q26 33 32 28');
  }

  // Soft bounce off viewport edges
  const W = window.innerWidth, visH = window.innerHeight;
  if (mmX < 10)       { mmX = 10;       mmVX =  Math.abs(mmVX) * 0.8; }
  if (mmX > W - 60)   { mmX = W - 60;   mmVX = -Math.abs(mmVX) * 0.8; }
  if (mmY < 70)       { mmY = 70;       mmVY =  Math.abs(mmVY) * 0.8; }
  if (mmY > visH - 80){ mmY = visH - 80; mmVY = -Math.abs(mmVY) * 0.8; }

  mmX += mmVX;
  mmY += mmVY;

  if (mmVX > 0.02) mmFlipX = 1;
  if (mmVX < -0.02) mmFlipX = -1;

  const floatBob = Math.sin(mmStep * 0.04) * 2.5;
  const tilt = mmMode === 'float' ? Math.sin(mmStep * 0.03) * 3 : 0;

  moonMan.style.left      = mmX + 'px';
  moonMan.style.top       = (mmY + floatBob) + 'px';
  // Spin during backflip, normal flip for direction otherwise
  moonMan.style.transform = mmMode === 'backflip'
    ? `scaleX(${mmFlipX}) rotate(${mmSpinAngle}deg)`
    : `scaleX(${mmFlipX}) rotate(${tilt}deg)`;

  // Antenna pulse
  const blinkA = 0.1 + 0.3 * Math.abs(Math.sin(mmStep * 0.04));
  mmBlink.setAttribute('fill', `rgba(249,115,22,${blinkA})`);

  requestAnimationFrame(animateMM);
}

animateMM();

// ─── SECTION MOON MEN ───
// Shared SVG builder
function makeSectionMM(id) {
  const el = document.createElement('div');
  el.id = id;
  el.style.cssText = `position:absolute; pointer-events:none; z-index:50; filter:drop-shadow(0 0 8px rgba(249,115,22,0.4)); opacity:0.9;`;
  return el;
}
function mmSVG(extras = '') {
  return `<svg width="58" height="76" viewBox="0 0 58 80" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="29" cy="22" r="18" fill="#1a1a2e" stroke="#f97316" stroke-width="2"/>
  <ellipse cx="29" cy="22" rx="13" ry="13" fill="#0f0f1a"/>
  <ellipse cx="23" cy="16" rx="4" ry="2.5" fill="rgba(249,115,22,0.15)" transform="rotate(-20 23 16)"/>
  <circle cx="23" cy="21" r="2.2" fill="#f97316" class="s-eye-l"/>
  <circle cx="35" cy="21" r="2.2" fill="#f97316" class="s-eye-r"/>
  <path class="s-mouth" d="M23 29 Q29 34 35 29" stroke="#f97316" stroke-width="1.8" stroke-linecap="round" fill="none"/>
  <circle cx="29" cy="22" r="18" fill="none" stroke="rgba(249,115,22,0.2)" stroke-width="1" stroke-dasharray="4 3"/>
  <rect x="17" y="40" width="24" height="20" rx="6" fill="#1a1a2e" stroke="#f97316" stroke-width="1.5"/>
  <rect x="22" y="45" width="13" height="7" rx="2" fill="rgba(249,115,22,0.12)" stroke="rgba(249,115,22,0.35)" stroke-width="1"/>
  <circle cx="28.5" cy="48.5" r="1.4" fill="#f97316"/>
  <rect class="s-arm-l" x="5"  y="41" width="12" height="5" rx="2.5" fill="#1a1a2e" stroke="#f97316" stroke-width="1.5" transform-origin="17 43.5"/>
  <rect class="s-arm-r" x="41" y="41" width="12" height="5" rx="2.5" fill="#1a1a2e" stroke="#f97316" stroke-width="1.5" transform-origin="41 43.5"/>
  <rect class="s-leg-l" x="19" y="58" width="8"  height="14" rx="4" fill="#1a1a2e" stroke="#f97316" stroke-width="1.5" transform-origin="23 58"/>
  <rect class="s-leg-r" x="31" y="58" width="8"  height="14" rx="4" fill="#1a1a2e" stroke="#f97316" stroke-width="1.5" transform-origin="35 58"/>
  <line x1="29" y1="4" x2="29" y2="10" stroke="#f97316" stroke-width="1.5"/>
  <circle cx="29" cy="3" r="2" fill="#f97316"/>
  <circle cx="29" cy="3" r="4" fill="rgba(249,115,22,0.2)" class="s-blink"/>
  ${extras}
</svg>`;
}

// ── 1. GAMER — Skills section ──
const gamer = makeSectionMM('mm-gamer');
gamer.style.bottom = '30px';
gamer.style.right  = '24px';
gamer.innerHTML = mmSVG(`
  <!-- Controller body -->
  <rect x="10" y="67" width="38" height="14" rx="7" fill="#1a1a2e" stroke="#f97316" stroke-width="1.3"/>
  <!-- D-pad left nub -->
  <rect x="14" y="71" width="5" height="3" rx="1" fill="#f97316" opacity="0.7"/>
  <!-- Buttons right -->
  <circle cx="43" cy="73" r="1.8" fill="#f97316" opacity="0.6"/>
  <circle cx="40" cy="76" r="1.8" fill="#f97316" opacity="0.6"/>
  <!-- Thumb nubs on arms -->
  <circle class="g-thumb-l" cx="11" cy="43.5" r="2.5" fill="#f97316" opacity="0.5"/>
  <circle class="g-thumb-r" cx="53" cy="43.5" r="2.5" fill="#f97316" opacity="0.5"/>
`);
const skillsSection = document.getElementById('skills');
skillsSection.style.position = 'relative';
skillsSection.appendChild(gamer);

// Gamer speech bubble
const gamerBubble = document.createElement('div');
gamerBubble.className = 'mm-bubble';
gamerBubble.innerHTML = `I'm still learning 🎮`;
gamerBubble.style.cssText = `
  position:absolute; bottom:108px; right:20px;
  background:#111; border:1px solid rgba(249,115,22,0.5);
  color:#e8e8e8; font-family:'Share Tech Mono',monospace; font-size:12px;
  padding:8px 12px; border-radius:10px 10px 2px 10px;
  white-space:nowrap; pointer-events:none; z-index:51;
  box-shadow:0 0 14px rgba(249,115,22,0.2);
  animation: bubblePop 0.4s cubic-bezier(0.34,1.56,0.64,1) both;
`;
skillsSection.appendChild(gamerBubble);

let gStep = 0;
function animateGamer() {
  gStep++;
  const gArmL = gamer.querySelector('.s-arm-l');
  const gArmR = gamer.querySelector('.s-arm-r');
  const gLegL = gamer.querySelector('.s-leg-l');
  const gLegR = gamer.querySelector('.s-leg-r');
  const gBlink = gamer.querySelector('.s-blink');
  const gThumbL = gamer.querySelector('.g-thumb-l');
  const gThumbR = gamer.querySelector('.g-thumb-r');

  // Arms angled down holding controller
  gArmL.setAttribute('transform', 'rotate(35, 17, 43.5)');
  gArmR.setAttribute('transform', 'rotate(-35, 41, 43.5)');

  // Legs crossed / sitting
  gLegL.setAttribute('transform', 'rotate(25, 23, 58)');
  gLegR.setAttribute('transform', 'rotate(-25, 35, 58)');

  // Thumb tapping — alternate
  const tapL = gStep % 18 < 9;
  const tapR = gStep % 14 < 7;
  if (gThumbL) gThumbL.setAttribute('cy', tapL ? '44.5' : '42.5');
  if (gThumbR) gThumbR.setAttribute('cy', tapR ? '44.5' : '42.5');

  // Smiling face while gaming
  gamer.querySelector('.s-mouth').setAttribute('d', 'M23 28 Q29 34 35 28');

  // Blink
  const ba = 0.1 + 0.25 * Math.abs(Math.sin(gStep * 0.05));
  gBlink.setAttribute('fill', `rgba(249,115,22,${ba})`);

  // Subtle body bob
  const bob = Math.sin(gStep * 0.06) * 1.5;
  gamer.style.transform = `translateY(${bob}px)`;

  requestAnimationFrame(animateGamer);
}
animateGamer();


// ── 2. BUILDER — Projects section ──
const builder = makeSectionMM('mm-builder');
builder.style.bottom = '30px';
builder.style.right  = '28px';
builder.innerHTML = mmSVG(`
  <!-- Stack of blocks -->
  <rect class="blk-3" x="4"  y="64" width="14" height="10" rx="2" fill="#1a1a2e" stroke="#f97316" stroke-width="1.2"/>
  <rect class="blk-2" x="4"  y="55" width="14" height="10" rx="2" fill="#1a1a2e" stroke="#f97316" stroke-width="1.2"/>
  <rect class="blk-1" x="4"  y="46" width="14" height="10" rx="2" fill="rgba(249,115,22,0.15)" stroke="#f97316" stroke-width="1.2"/>
  <!-- Block being placed (in hand) -->
  <rect class="blk-hand" x="38" y="38" width="14" height="10" rx="2" fill="rgba(249,115,22,0.2)" stroke="#f97316" stroke-width="1.2"/>
`);
const projSection = document.getElementById('projects');
projSection.style.position = 'relative';
projSection.appendChild(builder);

// Builder speech bubble
const builderBubble = document.createElement('div');
builderBubble.className = 'mm-bubble';
builderBubble.innerHTML = `I love building! 🧱`;
builderBubble.style.cssText = `
  position:absolute; bottom:108px; right:20px;
  background:#111; border:1px solid rgba(249,115,22,0.5);
  color:#e8e8e8; font-family:'Share Tech Mono',monospace; font-size:12px;
  padding:8px 12px; border-radius:10px 10px 2px 10px;
  white-space:nowrap; pointer-events:none; z-index:51;
  box-shadow:0 0 14px rgba(249,115,22,0.2);
  animation: bubblePop 0.4s cubic-bezier(0.34,1.56,0.64,1) 0.2s both;
`;
projSection.appendChild(builderBubble);

let bStep = 0, bPhase = 0, bPhaseT = 0;
function animateBuilder() {
  bStep++;
  bPhaseT++;
  const bArmL  = builder.querySelector('.s-arm-l');
  const bArmR  = builder.querySelector('.s-arm-r');
  const bLegL  = builder.querySelector('.s-leg-l');
  const bLegR  = builder.querySelector('.s-leg-r');
  const bBlink = builder.querySelector('.s-blink');
  const blkH   = builder.querySelector('.blk-hand');
  const mouth  = builder.querySelector('.s-mouth');

  // Phases: reach down → place → stand up → admire
  const phaseDur = [60, 40, 60, 80];
  if (bPhaseT >= phaseDur[bPhase]) { bPhaseT = 0; bPhase = (bPhase + 1) % 4; }
  const t = bPhaseT / phaseDur[bPhase];
  const ease = t < 0.5 ? 2*t*t : -1+(4-2*t)*t;

  if (bPhase === 0) {
    // Reach down with block
    const ang = -30 + ease * -40;
    bArmR.setAttribute('transform', `rotate(${ang}, 41, 43.5)`);
    bArmL.setAttribute('transform', 'rotate(15, 17, 43.5)');
    if (blkH) blkH.setAttribute('y', 38 + ease * 8);
    mouth.setAttribute('d', 'M24 29 Q29 32 34 29');
  } else if (bPhase === 1) {
    // Place block — arms down, happy
    bArmR.setAttribute('transform', 'rotate(-70, 41, 43.5)');
    bArmL.setAttribute('transform', 'rotate(15, 17, 43.5)');
    if (blkH) blkH.setAttribute('y', 46);
    mouth.setAttribute('d', 'M23 28 Q29 35 35 28');
  } else if (bPhase === 2) {
    // Stand back up
    const ang = -70 + ease * 70;
    bArmR.setAttribute('transform', `rotate(${ang}, 41, 43.5)`);
    bArmL.setAttribute('transform', 'rotate(15, 17, 43.5)');
    if (blkH) blkH.setAttribute('y', 38);
    mouth.setAttribute('d', 'M23 28 Q29 35 35 28');
  } else {
    // Admire — hands on hips, proud
    bArmR.setAttribute('transform', 'rotate(20, 41, 43.5)');
    bArmL.setAttribute('transform', 'rotate(-20, 17, 43.5)');
    mouth.setAttribute('d', 'M23 28 Q29 35 35 28');
  }

  // Legs stand still with tiny sway
  const sway = Math.sin(bStep * 0.04) * 3;
  bLegL.setAttribute('transform', `rotate(${sway}, 23, 58)`);
  bLegR.setAttribute('transform', `rotate(${-sway}, 35, 58)`);

  const ba = 0.1 + 0.25 * Math.abs(Math.sin(bStep * 0.05));
  bBlink.setAttribute('fill', `rgba(249,115,22,${ba})`);

  const bob = Math.sin(bStep * 0.05) * 1.5;
  builder.style.transform = `translateY(${bob}px)`;

  requestAnimationFrame(animateBuilder);
}
animateBuilder();


// ── 3. GOODBYE WAVER — Contact section ──
const waver = makeSectionMM('mm-waver');
waver.style.bottom = '30px';
waver.style.right  = '28px';
waver.innerHTML = mmSVG();
const contactSection = document.getElementById('contact');
contactSection.style.position = 'relative';
contactSection.appendChild(waver);

// Waver speech bubble
const waverBubble = document.createElement('div');
waverBubble.className = 'mm-bubble';
waverBubble.innerHTML = `Let's work — contact me! 👋`;
waverBubble.style.cssText = `
  position:absolute; bottom:108px; right:20px;
  background:#111; border:1px solid rgba(249,115,22,0.5);
  color:#e8e8e8; font-family:'Share Tech Mono',monospace; font-size:12px;
  padding:8px 12px; border-radius:10px 10px 2px 10px;
  white-space:nowrap; pointer-events:none; z-index:51;
  box-shadow:0 0 14px rgba(249,115,22,0.2);
  animation: bubblePop 0.4s cubic-bezier(0.34,1.56,0.64,1) 0.4s both;
`;
contactSection.appendChild(waverBubble);

let wStep = 0;
function animateWaver() {
  wStep++;
  const wArmL  = waver.querySelector('.s-arm-l');
  const wArmR  = waver.querySelector('.s-arm-r');
  const wLegL  = waver.querySelector('.s-leg-l');
  const wLegR  = waver.querySelector('.s-leg-r');
  const wBlink = waver.querySelector('.s-blink');
  const wMouth = waver.querySelector('.s-mouth');

  // Big warm wave — arm up, swinging side to side
  const waveAngle = -75 + Math.sin(wStep * 0.12) * 22;
  wArmR.setAttribute('transform', `rotate(${waveAngle}, 41, 43.5)`);
  wArmL.setAttribute('transform', 'rotate(10, 17, 43.5)');

  // Legs together, slight lean
  const lean = Math.sin(wStep * 0.05) * 4;
  wLegL.setAttribute('transform', `rotate(${lean - 3}, 23, 58)`);
  wLegR.setAttribute('transform', `rotate(${lean + 3}, 35, 58)`);

  // Big smile always
  wMouth.setAttribute('d', 'M22 27 Q29 36 36 27');

  const ba = 0.1 + 0.3 * Math.abs(Math.sin(wStep * 0.04));
  wBlink.setAttribute('fill', `rgba(249,115,22,${ba})`);

  // Whole body slight bounce with the wave
  const bounce = Math.sin(wStep * 0.12) * 2;
  waver.style.transform = `translateY(${bounce}px)`;

  requestAnimationFrame(animateWaver);
}
animateWaver();

