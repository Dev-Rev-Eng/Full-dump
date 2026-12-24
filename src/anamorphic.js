import * as THREE from 'three';

// Off-axis ("window") projection: the screen is a fixed pane D units ahead, only the eye moves.
const D = 6;
const MP = '0.10.14';

export function createAnamorphic(scene, reduced) {
  const eye = { x: 0, y: 0 }, goal = { x: 0, y: 0 };
  let source = 'pointer', W = 1, H = 1, built = '';
  const rig = new THREE.Group();
  scene.add(rig);
  const lineMat = new THREE.LineBasicMaterial({ color: 0xff1a2e, transparent: true, opacity: 0.35 });
  const shardMat = new THREE.MeshBasicMaterial({ color: 0xff3848, wireframe: true });
  const shards = [[-0.8, 0.65, 0.3], [0.85, -0.55, 0.45], [0.7, 0.75, 0.2]].map(([x, y, depth]) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), shardMat);
    m.userData = { x, y, depth };
    rig.add(m);
    return m;
  });
  const room = new THREE.LineSegments(new THREE.BufferGeometry(), lineMat);
  rig.add(room);

  // Grid box that starts at the screen edges and recedes behind the pane.
  function build() {
    const p = [], far = -D - 12;
    const line = (a, b, c, d, e, f) => p.push(a, b, c, d, e, f);
    for (let z = -D; z >= far; z -= 2) {
      line(-W, -H, z, W, -H, z); line(W, -H, z, W, H, z);
      line(W, H, z, -W, H, z); line(-W, H, z, -W, -H, z);
    }
    for (let i = 0; i <= 6; i++) {
      const x = -W + (i * W) / 3, y = -H + (i * H) / 3;
      line(x, -H, -D, x, -H, far); line(x, H, -D, x, H, far);
      line(-W, y, -D, -W, y, far); line(W, y, -D, W, y, far);
    }
    room.geometry.dispose();
    room.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  }

  const set = (x, y) => { goal.x = THREE.MathUtils.clamp(x, -1, 1); goal.y = THREE.MathUtils.clamp(y, -1, 1); };
  addEventListener('pointermove', (e) => {
    if (source === 'pointer') set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  }, { passive: true });

  let base = null;
  function onTilt(e) {
    if (e.gamma == null) return;
    base ??= { g: e.gamma, b: e.beta };
    set((e.gamma - base.g) / 20, (e.beta - base.b) / 20);
  }

  async function startFace() {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' } });
    try {
      const video = Object.assign(document.createElement('video'), { srcObject: stream, muted: true, playsInline: true });
      await video.play();
      const url = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP}`;
      const { FaceDetector, FilesetResolver } = await import(/* @vite-ignore */ `${url}/vision_bundle.mjs`);
      const detector = await FaceDetector.createFromOptions(await FilesetResolver.forVisionTasks(`${url}/wasm`), {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' },
        runningMode: 'VIDEO',
      });
      source = 'face';
      let last = -1;
      const tick = () => {
        if (video.currentTime !== last) {
          last = video.currentTime;
          const k = detector.detectForVideo(video, performance.now()).detections[0]?.keypoints;
          // Keypoints 0 and 1 are the eyes; the image is unmirrored, so x is inverted.
          if (k) set((0.5 - (k[0].x + k[1].x) / 2) * 3, (0.5 - (k[0].y + k[1].y) / 2) * 3);
        }
        requestAnimationFrame(tick);
      };
      tick();
    } catch (e) {
      stream.getTracks().forEach((t) => t.stop());
      throw e;
    }
  }

  if (!reduced) {
    const btn = Object.assign(document.createElement('button'), { type: 'button', textContent: 'ENABLE 3D TRACKING' });
    btn.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:50;padding:8px 12px;background:#000c;color:#fff;border:1px solid #ff1a2e;font:600 13px Rajdhani,sans-serif;cursor:pointer';
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        if (matchMedia('(pointer:coarse)').matches) {
          const ask = window.DeviceOrientationEvent?.requestPermission;
          if (ask && (await ask.call(DeviceOrientationEvent)) !== 'granted') throw new Error('denied');
          source = 'tilt';
          addEventListener('deviceorientation', onTilt);
        } else await startFace();
        btn.textContent = '3D TRACKING ON';
      } catch (e) {
        console.warn('Tracking unavailable:', e);
        btn.textContent = 'TRACKING FAILED — RETRY';
        btn.disabled = false;
      }
    };
    document.body.append(btn);
  }

  return function render(renderer, cam, dt, active) {
    rig.visible = active;
    if (!active) { renderer.render(scene, cam); return; }
    H = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    W = H * cam.aspect;
    if (built !== `${W},${H}`) { built = `${W},${H}`; build(); }
    const a = reduced ? 0 : 1 - Math.exp(-dt * 10);
    eye.x += (goal.x - eye.x) * a;
    eye.y += (goal.y - eye.y) * a;
    rig.position.copy(cam.position);
    shards.forEach((s, i) => {
      const { x, y, depth } = s.userData, f = 1 - depth; // nearer than the pane = pops out
      s.position.set(x * W * f, y * H * f, -D * f);
      if (!reduced) s.rotation.y += dt * (0.5 + i * 0.2);
    });
    const ex = eye.x * W * 0.35, ey = eye.y * H * 0.35;
    const { x, y } = cam.position;
    cam.position.x += ex;
    cam.position.y += ey;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -ex / W;
    cam.projectionMatrix.elements[9] = -ey / H;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    renderer.render(scene, cam);
    cam.position.x = x;
    cam.position.y = y;
    cam.updateProjectionMatrix();
  };
}
