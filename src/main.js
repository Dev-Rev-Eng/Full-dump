import * as THREE from 'three';
import gsap from 'gsap';
import { buildSite } from './cards.js';
import { createAnamorphic } from './anamorphic.js';
import './fx.js';
import './styles.css';

const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'teamred.intro';
const LINES = ['ALL FILES ARE FOR EDUCATIONAL PURPOSES ONLY', 'NEVER MEANT TO BE SOLD', '- TEAM RED'];

buildSite();
$('#top').onclick = () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
$('#replay').onclick = () => { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } scrollTo(0, 0); location.reload(); };

function revealSite() {
  document.body.classList.remove('locked');
  $('#site').hidden = false;
  $('#hud').hidden = false;
}

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  console.warn('WebGL unavailable:', e);
}
if (renderer) initScene(); else { document.body.classList.add('nogl'); revealSite(); }

function initScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030203);
  scene.fog = new THREE.FogExp2(0x050103, 0.018);
  const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  cam.position.set(0, 0, 10);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const size = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  };
  size();
  addEventListener('resize', size);
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    renderer.setAnimationLoop(null);
    document.body.classList.add('nogl');
    revealSite();
  });

  const U = { uTime: { value: 0 } };
  const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const HASH = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}';

  // Background particle field (GPU-animated)
  const N = matchMedia('(pointer:coarse)').matches ? 1200 : 2600;
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos.set([(Math.random() - 0.5) * 44, (Math.random() - 0.5) * 26, 12 - Math.random() * 100], i * 3);
    seed[i] = Math.random();
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  fg.setAttribute('aS', new THREE.BufferAttribute(seed, 1));
  scene.add(new THREE.Points(fg, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uTime;attribute float aS;varying float vA;void main(){vec3 p=position;p.x+=sin(uTime*.3+aS*40.)*.6;p.y+=cos(uTime*.25+aS*70.)*.6;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((1.+aS*3.)*160./-m.z,1.,24.);vA=.3+.7*fract(aS*13.);}',
    fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(1.,.12,.18,smoothstep(.5,0.,d)*vA);}',
  })));

  // Portal: vortex disc, rotating rings, lightning
  const portal = new THREE.Group();
  portal.visible = false;
  scene.add(portal);
  const PU = { uTime: U.uTime, uOpen: { value: 0 } };
  portal.add(new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.ShaderMaterial({
    uniforms: PU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VS,
    fragmentShader: `uniform float uTime,uOpen;varying vec2 vUv;${HASH}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec2 p=vUv-.5;float r=length(p)*2.;float a=atan(p.y,p.x)+1.8/(r+.15)-uTime*.6;
float v=n(vec2(a*2.,r*6.-uTime*1.5))*.6+n(vec2(a*5.,r*12.-uTime*2.))*.4;
float edge=smoothstep(1.,.88,r),core=smoothstep(.05,.55,r);
vec3 c=vec3(1.,.08,.12)*v*2.4*core+vec3(1.,.55,.45)*smoothstep(.78,.95,r)*edge;
gl_FragColor=vec4(c*uOpen,edge*core*uOpen*(.35+v));}`,
  })));
  const rings = [2.5, 3.4, 4.3].map((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 12, 128), new THREE.MeshBasicMaterial({ color: 0xff1a2e, transparent: true, opacity: 0.9 }));
    m.rotation.x = i * 0.5;
    portal.add(m);
    return m;
  });
  const LN = 6, SEG = 10;
  const lp = new Float32Array(LN * SEG * 6);
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  portal.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xff6a6a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })));
  const zap = () => {
    let k = 0;
    for (let b = 0; b < LN; b++) {
      const a = Math.random() * 6.283;
      let x = Math.cos(a) * 4.3, y = Math.sin(a) * 4.3;
      for (let s = 0; s < SEG; s++) {
        const t = (s + 1) / SEG;
        const nx = x * (1 - t * 0.35) + (Math.random() - 0.5) * 0.7;
        const ny = y * (1 - t * 0.35) + (Math.random() - 0.5) * 0.7;
        lp.set([x, y, 0, nx, ny, 0], k); k += 6;
        x = nx; y = ny;
      }
    }
    lg.attributes.position.needsUpdate = true;
  };
  zap();

  // Tunnel flown through on ENTER
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 90, 48, 1, true).rotateX(Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, vertexShader: VS,
    fragmentShader: `uniform float uTime;varying vec2 vUv;${HASH}
void main(){float a=vUv.x*48.;float id=floor(a);float y=vUv.y*45.+uTime*(3.+h(vec2(id,1.))*6.);
float on=step(.72,h(vec2(id,floor(y))));float s=on*smoothstep(0.,.15,fract(y))*smoothstep(1.,.4,fract(y));
float l=smoothstep(.5,.2,abs(fract(a)-.5));float ring=smoothstep(.94,1.,sin(vUv.y*90.-uTime*10.))*.25;
gl_FragColor=vec4(vec3(1.,.1,.15)*(s*l*2.+ring+.04),1.);}`,
  }));
  tunnel.position.z = -45;
  tunnel.visible = false;
  scene.add(tunnel);

  // Main-site 3D backdrop: wireframe core and laser beams
  const world = new THREE.Group();
  world.visible = false;
  scene.add(world);
  const core = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.2, 1)), new THREE.LineBasicMaterial({ color: 0xff1a2e, transparent: true, opacity: 0.7 }));
  core.position.z = -4;
  world.add(core);
  const lasers = Array.from({ length: 6 }, (_, i) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 70), new THREE.MeshBasicMaterial({ color: 0xff1a2e, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending }));
    l.position.set((i % 2 ? 1 : -1) * (5 + i), (i - 3) * 1.6, -22 - i * 8);
    world.add(l);
    return l;
  });

  let state = 'load';
  let sy = 0, acc = 0;
  // ---------- Extra 3D animations ----------
  const red = (opacity) => new THREE.MeshBasicMaterial({ color: 0xff1a2e, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });

  // Gyroscope rings around the core
  const gyro = [3, 3.6, 4.2].map((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 8, 96), red(0.6));
    ring.position.z = -4;
    world.add(ring);
    return ring;
  });

  // Waving cube corridor along the scroll path
  const cubeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.6, 0.6, 0.6));
  const cubeMat = new THREE.LineBasicMaterial({ color: 0xff4652 });
  const cubes = Array.from({ length: 48 }, (_, i) => {
    const c = new THREE.LineSegments(cubeGeo, cubeMat);
    c.userData = { side: i % 2 ? 1 : -1, z: -6 - i * 1.5 };
    world.add(c);
    return c;
  });

  // Comets streaking toward the viewer
  const comets = Array.from({ length: 14 }, () => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 3), red(0.8));
    c.position.set(0, 0, 100);
    scene.add(c);
    return c;
  });

  // Click / tap shockwaves
  const waves = [];
  addEventListener('pointerdown', (e) => {
    if (reduced || state !== 'site' || waves.length > 5) return;
    const w = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.36, 48), red(1));
    w.position.set(cam.position.x + (e.clientX / innerWidth - 0.5) * 6 * cam.aspect, cam.position.y - (e.clientY / innerHeight - 0.5) * 6, cam.position.z - 6);
    scene.add(w);
    waves.push(w);
  });

  function animateExtras(dt, t) {
    if (reduced) return;
    gyro.forEach((r, i) => {
      r.rotation.x += dt * (0.5 + i * 0.25);
      r.rotation.y += dt * (0.3 + i * 0.2) * (i % 2 ? -1 : 1);
      r.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.05);
    });
    core.scale.setScalar(1 + Math.sin(t * 3) * 0.08);
    cubes.forEach((c, i) => {
      const { side, z } = c.userData;
      c.position.set(side * (6 + Math.sin(t + i * 0.4)), Math.sin(t * 1.5 + i * 0.5) * 3, z);
      c.rotation.x += dt;
      c.rotation.y += dt * 1.4;
    });
    comets.forEach((c) => {
      c.position.z += dt * 40;
      if (c.position.z > cam.position.z) c.position.set(cam.position.x + (Math.random() - 0.5) * 30, cam.position.y + (Math.random() - 0.5) * 18, cam.position.z - 40 - Math.random() * 50);
    });
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.scale.addScalar(dt * 12);
      w.material.opacity -= dt * 1.4;
      if (w.material.opacity <= 0) {
        scene.remove(w);
        w.geometry.dispose();
        w.material.dispose();
        waves.splice(i, 1);
      }
    }
  }

  const render = createAnamorphic(scene, reduced);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    U.uTime.value += dt * (reduced ? 0.3 : 1);
    if (portal.visible) {
      rings.forEach((r, i) => { r.rotation.z += dt * (0.4 + i * 0.3) * (i % 2 ? -1 : 1); });
      acc += dt;
      if (acc > 0.09) { acc = 0; zap(); }
    }
    if (world.visible) {
      core.rotation.y += dt * 0.2;
      core.rotation.x += dt * 0.1;
      lasers.forEach((l, i) => { l.rotation.z = Math.sin(U.uTime.value * 0.2 + i) * 0.5; });
    }
    if (state === 'site') {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      sy += (Math.min(1, scrollY / max) - sy) * (1 - Math.exp(-dt * (reduced ? 60 : 4)));
      cam.position.set(Math.sin(sy * 7) * 1.6, 0.4 - sy, 9 - sy * 70);
    }
    animateExtras(dt, U.uTime.value);
    render(renderer, cam, dt, state === 'site' || state === 'portal');
  });

  function showPortal() {
    portal.visible = true;
    PU.uOpen.value = 1;
    portal.scale.setScalar(1);
    state = 'portal';
    const ui = $('#portalui');
    ui.hidden = false;
    gsap.fromTo(ui, { opacity: 0 }, { opacity: 1, duration: 1 });
  }

  let introTl = null;
  function endIntro() {
    $('#intro').hidden = true;
    showPortal();
  }
  function playIntro() {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ }
    $('#intro').hidden = false;
    const ps = [...document.querySelectorAll('#lines p')];
    const total = LINES.join('').length;
    const o = { n: 0 };
    introTl = gsap.timeline({ onComplete: endIntro });
    introTl
      .to('.glow', { opacity: 1, duration: 1.8 })
      .to(o, {
        n: total, duration: total * 0.045, ease: 'none',
        onUpdate() { let n = Math.floor(o.n); ps.forEach((p, i) => { p.textContent = LINES[i].slice(0, Math.max(0, n)); n -= LINES[i].length; }); },
      })
      .add(() => $('#lines').classList.add('glitch'), '+=1')
      .to('#lines', { opacity: 0, duration: 0.5 }, '+=0.7')
      .fromTo('#rline', { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.8, ease: 'power3.out' })
      .add(() => { portal.visible = true; })
      .to(PU.uOpen, { value: 1, duration: 1.6 })
      .fromTo(portal.scale, { x: 0.01, y: 0.01, z: 0.01 }, { x: 1, y: 1, z: 1, duration: 1.6, ease: 'power2.out' }, '<')
      .to('#rline', { opacity: 0, duration: 0.4 }, '<');
  }
  $('#skip').onclick = () => { introTl?.kill(); endIntro(); };

  function commit() {
    portal.visible = false;
    tunnel.visible = false;
    world.visible = true;
    cam.fov = 55;
    cam.updateProjectionMatrix();
    cam.position.set(0, 0.4, 9);
    sy = 0;
    state = 'site';
    $('#portalui').hidden = true;
    revealSite();
    gsap.from('#home > *', { opacity: 0, y: 30, stagger: 0.15, duration: 1.1 });
  }
  $('#enter').onclick = () => {
    $('#enter').disabled = true;
    state = 'tunnel';
    gsap.to('#portalui', { opacity: 0, duration: 0.4 });
    if (reduced) { commit(); return; }
    tunnel.visible = true;
    gsap.timeline()
      .to(portal.scale, { x: 1.8, y: 1.8, z: 1.8, duration: 1.4, ease: 'power2.in' }, 0)
      .to(cam.position, { z: -1, duration: 1.4, ease: 'power2.in' }, 0)
      .to(cam, { fov: 95, duration: 2.6, ease: 'power1.in', onUpdate: () => cam.updateProjectionMatrix() }, 0.8)
      .to(cam.position, { z: -70, duration: 2.4, ease: 'power1.in' }, 1.4)
      .to('#flash', { opacity: 1, duration: 0.25 }, '>-0.25')
      .add(commit)
      .to('#flash', { opacity: 0, duration: 0.9 });
  };

  (async () => {
    try { await document.fonts.ready; } catch { /* ignore */ }
    await gsap.to('#loader i', { scaleX: 1, duration: reduced ? 0.2 : 1.2, ease: 'power1.inOut' });
    await gsap.to('#loader', { opacity: 0, duration: 0.5 });
    $('#loader').hidden = true;
    let seen = false;
    try { seen = !!sessionStorage.getItem(KEY); } catch { /* ignore */ }
    if (seen || reduced) showPortal(); else playIntro();
  })();
}
