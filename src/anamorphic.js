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