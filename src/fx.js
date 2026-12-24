// Glass, light sweep, torch, tilt, tap ripple and scroll reveal. Imported once from main.js.
const css = `
.card,.blk{background:linear-gradient(135deg,#ff1a2e1f,#ffffff08 45%,#06020c80);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%)}
.card{position:relative;overflow:hidden;box-shadow:inset 0 0 0 1px #ff6a7566,inset 0 1px 0 #ffffff40;transition:transform .18s ease-out,box-shadow .4s,opacity .8s,translate .8s,scale .8s}
#hud{-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.card::before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(260px circle at var(--gx,50%) var(--gy,50%),#ff8a9440,transparent 70%);opacity:0;transition:opacity .3s}
.card.live{transform:perspective(900px) rotateX(var(--rx)) rotateY(var(--ry)) scale(1.02)}
.card.live::before{opacity:1}
.card.wait{opacity:0;translate:0 60px;scale:.94}
.card::after,.dl::after,#enter::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,#ffffff33 50%,transparent 60%);translate:-120% 0;animation:shine 6s ease-in-out infinite}
.dl,#enter{position:relative;overflow:hidden}
.card.live::after,.dl:hover::after,#enter:hover::after{animation-duration:1.3s}
@keyframes shine{0%,55%{translate:-120% 0}100%{translate:120% 0}}
#home h1{background:linear-gradient(110deg,#fff 40%,#ff4652 50%,#fff 60%) 0 0/300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;animation:sweep 5s linear infinite;
filter:drop-shadow(calc(var(--px,0)*-5px) calc(var(--py,0)*-5px) 0 #b0001a) drop-shadow(calc(var(--px,0)*-7px) calc(var(--py,0)*-7px) 0 #4a000b) drop-shadow(0 0 22px #ff1a2e99)}
#torch{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(circle min(260px,45vw) at var(--mx,50%) var(--my,50%),#ff1a2e14,#0000 35%,#000d 100%)}
#torch.on{opacity:1}
#torchbtn{position:fixed;left:16px;bottom:64px;z-index:50;padding:8px 12px}
.ping{position:fixed;z-index:40;width:16px;height:16px;margin:-8px;border:2px solid #ff4652;border-radius:50%;pointer-events:none;animation:ping .6s ease-out forwards}
@keyframes ping{to{scale:7;opacity:0}}
@media(prefers-reduced-motion:reduce){.card::after,.dl::after,#enter::after,.ping{display:none}#home h1{animation:none}}
`;

function init() {
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  const root = document.documentElement.style;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const torch = Object.assign(document.createElement('div'), { id: 'torch' });
  const btn = Object.assign(document.createElement('button'), { id: 'torchbtn', type: 'button', textContent: 'TORCH ON' });
  document.body.append(torch, btn);
  let enabled = true, live = null;
  btn.onclick = () => {
    enabled = !enabled;
    btn.textContent = enabled ? 'TORCH ON' : 'TORCH OFF';
    torch.classList.toggle('on', enabled);
  };

  const drop = () => { live?.classList.remove('live'); live = null; };
  function move(x, y, target) {
    root.setProperty('--mx', `${x}px`);
    root.setProperty('--my', `${y}px`);
    torch.classList.toggle('on', enabled);
    if (still) return;
    root.setProperty('--px', (x / innerWidth) * 2 - 1);
    root.setProperty('--py', (y / innerHeight) * 2 - 1);
    const card = target?.closest?.('.card') ?? null;
    if (card !== live) { drop(); live = card; card?.classList.add('live'); }
    if (!card) return;
    const r = card.getBoundingClientRect();
    const u = (x - r.left) / r.width, v = (y - r.top) / r.height;
    card.style.setProperty('--gx', `${u * 100}%`);
    card.style.setProperty('--gy', `${v * 100}%`);
    card.style.setProperty('--rx', `${(0.5 - v) * 10}deg`);
    card.style.setProperty('--ry', `${(u - 0.5) * 12}deg`);
  }
  const release = () => { torch.classList.remove('on'); drop(); };

  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY, e.target); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', release);
  const touch = (e) => { const t = e.touches[0]; move(t.clientX, t.clientY, e.target); };
  addEventListener('touchstart', touch, { passive: true });
  addEventListener('touchmove', touch, { passive: true });
  addEventListener('touchend', release, { passive: true });
  addEventListener('touchcancel', release, { passive: true });
  addEventListener('pointerdown', (e) => {
    if (still) return;
    const ping = Object.assign(document.createElement('i'), { className: 'ping' });
    ping.style.left = `${e.clientX}px`;
    ping.style.top = `${e.clientY}px`;
    document.body.append(ping);
    setTimeout(() => ping.remove(), 700);
  });

  if (still) return;
  const io = new IntersectionObserver((list) => list.forEach((en) => en.target.classList.toggle('wait', !en.isIntersecting)), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.card').forEach((c) => { c.classList.add('wait'); io.observe(c); });
}

// main.js builds the cards after its imports run, so start on the next tick.
setTimeout(init, 0);

/* ---------- Extra animations ---------- */
function extras() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const make = (tag, id) => document.body.appendChild(Object.assign(document.createElement(tag), { id }));
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
#prog{position:fixed;top:0;left:0;height:3px;width:100%;z-index:60;background:linear-gradient(90deg,#b0001a,#ff4652,#fff);transform-origin:left;box-shadow:0 0 12px #ff1a2e}
#trail{position:fixed;inset:0;width:100%;height:100%;z-index:40;pointer-events:none}
#scan{position:fixed;inset:0;z-index:3;pointer-events:none;background:linear-gradient(transparent 46%,#ff1a2e12 50%,transparent 54%) 0 0/100% 220px;animation:scan 7s linear infinite}
@keyframes scan{to{background-position:0 1100px}}
.blk{animation:glow 3.5s ease-in-out infinite}
.blk:nth-child(2){animation-delay:-1.2s}.blk:nth-child(3){animation-delay:-2.4s}
@keyframes glow{50%{box-shadow:-6px 0 26px #ff1a2e66;translate:0 -6px}}
.num{animation:num 2.8s ease-in-out infinite}
@keyframes num{50%{color:#ff1a2ecc;text-shadow:0 0 24px #ff1a2e}}
` }));
  const prog = make('div', 'prog');
  make('div', 'scan');

  // Cursor / finger spark trail
  const cv = make('canvas', 'trail');
  const g = cv.getContext('2d');
  let sparks = [];
  const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
  size();
  addEventListener('resize', size);
  const emit = (x, y, n, speed) => {
    for (let i = 0; i < n && sparks.length < 260; i++) {
      const a = Math.random() * Math.PI * 2, v = Math.random() * speed;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
    }
  };
  addEventListener('pointermove', (e) => emit(e.clientX, e.clientY, 2, 1.2), { passive: true });
  addEventListener('touchmove', (e) => emit(e.touches[0].clientX, e.touches[0].clientY, 3, 1.5), { passive: true });
  addEventListener('pointerdown', (e) => emit(e.clientX, e.clientY, 40, 6));
  (function draw() {
    g.clearRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'lighter';
    sparks = sparks.filter((p) => (p.life -= 0.025) > 0);
    for (const p of sparks) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05;
      g.fillStyle = `rgba(255,${Math.round(40 + p.life * 150)},70,${p.life})`;
      g.fillRect(p.x, p.y, 3 * p.life + 1, 3 * p.life + 1);
    }
    prog.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
    requestAnimationFrame(draw);
  })();

  // Decode / scramble text on reveal and hover
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&<>/';
  function scramble(el) {
    if (el.dataset.busy) return;
    el.dataset.busy = '1';
    const text = el.textContent;
    let n = 0;
    const timer = setInterval(() => {
      el.textContent = [...text].map((c, i) => (i < n || c === ' ' ? c : glyphs[(Math.random() * glyphs.length) | 0])).join('');
      n += 0.6;
      if (n > text.length + 1) {
        clearInterval(timer);
        el.textContent = text;
        delete el.dataset.busy;
      }
    }, 30);
  }
  const seen = new IntersectionObserver((list) => list.forEach((en) => { if (en.isIntersecting) scramble(en.target); }));
  document.querySelectorAll('#archive h2,#about h2,.card h3,.blk h3').forEach((el) => seen.observe(el));
  document.querySelectorAll('#hud nav a,.brand,.card h3').forEach((el) => el.addEventListener('pointerenter', () => scramble(el)));

  // Magnetic buttons
  document.querySelectorAll('#enter,.dl,footer button,#torchbtn').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.2}px ${(e.clientY - r.top - r.height / 2) * 0.35}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });

  // Periodic title glitch
  const title = document.querySelector('#home h1');
  setInterval(() => title.animate(
    [{ translate: '0', scale: 1 }, { translate: '-8px 2px', scale: 1.02 }, { translate: '9px -3px' }, { translate: '-3px 0' }, { translate: '0', scale: 1 }],
    { duration: 280, easing: 'steps(5)' },
  ), 4200);
}
setTimeout(extras, 0);
