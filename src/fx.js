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
