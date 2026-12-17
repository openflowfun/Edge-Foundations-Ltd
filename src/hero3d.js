// 3D hero: a waffle-pod raft slab that assembles and pours as you scroll.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => 1 - Math.pow(1 - t, 3);
const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function noiseTexture(size, base, spread, specks) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const n = base + (Math.random() - .5) * spread;
    const s = Math.random() < specks ? -40 : 0;
    img.data[i * 4] = n + s; img.data[i * 4 + 1] = n - 2 + s; img.data[i * 4 + 2] = n - 6 + s; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // soft blotches
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = 20 + Math.random() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    const a = Math.random() * .08;
    grd.addColorStop(0, `rgba(${Math.random() < .5 ? '0,0,0' : '255,250,240'},${a})`);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createHero(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, innerWidth < 700 ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = innerWidth < 700 ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const bg = new THREE.Color('#0b0b0a');
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 30, 75);

  const camera = new THREE.PerspectiveCamera(34, 1, .1, 120);

  // lights
  scene.add(new THREE.HemisphereLight('#f3e9d6', '#2a2620', 1.1));
  const sun = new THREE.DirectionalLight('#ffe7c2', 2.6);
  sun.position.set(-9, 14, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 });
  sun.shadow.bias = -.0006;
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#b39352', 1.6);
  rim.position.set(10, 4, -10);
  scene.add(rim);

  // footprint: an L-shaped house slab, 12 x 8 with a notch
  const W = 12, D = 8;
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, -D / 2);
  shape.lineTo(W / 2, -D / 2);
  shape.lineTo(W / 2, D / 2 - 3);
  shape.lineTo(W / 2 - 4, D / 2 - 3);
  shape.lineTo(W / 2 - 4, D / 2);
  shape.lineTo(-W / 2, D / 2);
  shape.closePath();
  const inside = (x, z) => !(x > W / 2 - 4 && z > D / 2 - 3) && Math.abs(x) < W / 2 && Math.abs(z) < D / 2;

  const root = new THREE.Group();
  scene.add(root);

  // ground
  const groundTex = noiseTexture(256, 34, 26, .04);
  groundTex.repeat.set(10, 10);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshStandardMaterial({ color: '#2a2722', map: groundTex, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.02;
  ground.receiveShadow = true;
  root.add(ground);

  // compacted basecourse pad under the slab
  const padGeo = new THREE.ExtrudeGeometry(shape, { depth: .12, bevelEnabled: false });
  padGeo.rotateX(Math.PI / 2);
  padGeo.translate(0, .1, 0);
  const pad = new THREE.Mesh(padGeo, new THREE.MeshStandardMaterial({ color: '#4a463e', map: noiseTexture(256, 70, 50, .2), roughness: 1 }));
  pad.scale.set(1.04, 1, 1.04);
  pad.receiveShadow = true;
  root.add(pad);

  // string lines + pegs (set out)
  const lineMat = new THREE.LineBasicMaterial({ color: '#d8bd7e', transparent: true, opacity: 0 });
  const pts = shape.getPoints().map(p => new THREE.Vector3(p.x * 1.08, .45, p.y * 1.08));
  pts.push(pts[0].clone());
  const setout = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat);
  root.add(setout);
  const pegGeo = new THREE.BoxGeometry(.08, .9, .08);
  const pegMat = new THREE.MeshStandardMaterial({ color: '#8a6b3c', roughness: .9 });
  const pegs = pts.slice(0, -1).map(p => {
    const m = new THREE.Mesh(pegGeo, pegMat);
    m.position.set(p.x, .45, p.z);
    m.castShadow = true;
    root.add(m);
    return m;
  });

  // boxing (formwork) around perimeter
  const boxMat = new THREE.MeshStandardMaterial({ color: '#b88f5a', roughness: .85, map: noiseTexture(128, 150, 40, 0) });
  const boards = [];
  const sp = shape.getPoints();
  for (let i = 0; i < sp.length; i++) {
    const a = sp[i], b = sp[(i + 1) % sp.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len + .1, .5, .06), boxMat);
    m.position.set((a.x + b.x) / 2, .25, (a.y + b.y) / 2);
    m.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x);
    // push outward slightly
    const nx = -(b.y - a.y) / len, nz = (b.x - a.x) / len;
    m.position.x -= nx * .04; m.position.z -= nz * .04;
    m.castShadow = true; m.receiveShadow = true;
    m.userData.y = .25;
    root.add(m);
    boards.push(m);
  }

  // waffle pods (instanced)
  const podSize = 1.08, rib = .12, podH = .3;
  const podCells = [];
  for (let x = -W / 2 + .35 + podSize / 2; x < W / 2 - .3; x += podSize + rib) {
    for (let z = -D / 2 + .35 + podSize / 2; z < D / 2 - .3; z += podSize + rib) {
      if (inside(x + podSize / 2, z + podSize / 2) && inside(x - podSize / 2, z - podSize / 2) && inside(x + podSize / 2, z - podSize / 2) && inside(x - podSize / 2, z + podSize / 2)) podCells.push([x, z]);
    }
  }
  const podGeo = new THREE.BoxGeometry(podSize, podH, podSize);
  const podMat = new THREE.MeshStandardMaterial({ color: '#f1efe9', roughness: .75 });
  const pods = new THREE.InstancedMesh(podGeo, podMat, podCells.length);
  pods.castShadow = true; pods.receiveShadow = true;
  root.add(pods);
  const podSeed = podCells.map(([x, z]) => ((x + W / 2) / W) * .6 + Math.random() * .4);

  // reinforcing steel: bars along ribs + mesh on top (instanced cylinders)
  const barXs = [...new Set(podCells.map(c => +(c[0] + podSize / 2 + rib / 2).toFixed(3)))];
  const barZs = [...new Set(podCells.map(c => +(c[1] + podSize / 2 + rib / 2).toFixed(3)))];
  const bars = [];
  barXs.forEach(x => bars.push({ a: 'z', at: x, from: -D / 2 + .15, to: D / 2 - .15 }));
  barZs.forEach(z => bars.push({ a: 'x', at: z, from: -W / 2 + .15, to: W / 2 - .15 }));
  for (let x = -W / 2 + .3; x < W / 2; x += .5) bars.push({ a: 'z', at: x, from: -D / 2 + .1, to: D / 2 - .1, top: true });
  for (let z = -D / 2 + .3; z < D / 2; z += .5) bars.push({ a: 'x', at: z, from: -W / 2 + .1, to: W / 2 - .1, top: true });
  const barGeo = new THREE.CylinderGeometry(.018, .018, 1, 5);
  barGeo.rotateZ(Math.PI / 2);
  const steelMat = new THREE.MeshStandardMaterial({ color: '#8b5a3a', metalness: .6, roughness: .45 });
  const steel = new THREE.InstancedMesh(barGeo, steelMat, bars.length);
  steel.castShadow = true;
  root.add(steel);
  const barSeed = bars.map(() => Math.random());

  // concrete slab
  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 });
  slabGeo.rotateX(Math.PI / 2);
  slabGeo.translate(0, 1, 0);
  const concTex = noiseTexture(512, 196, 22, .015);
  concTex.repeat.set(.08, .08);
  const concMat = new THREE.MeshStandardMaterial({ color: '#7c7870', map: concTex, roughness: .25, metalness: 0 });
  const slab = new THREE.Mesh(slabGeo, concMat);
  slab.castShadow = true; slab.receiveShadow = true;
  slab.position.y = .1;
  slab.scale.y = .001;
  slab.visible = false;
  root.add(slab);

  // laser level sweep
  const laser = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.3, .015), new THREE.MeshBasicMaterial({ color: '#ffd38a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  laser.rotation.x = -Math.PI / 2;
  root.add(laser);

  // dust motes
  const dustN = 260;
  const dustGeo = new THREE.BufferGeometry();
  const dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = (Math.random() - .5) * 30; dp[i * 3 + 1] = Math.random() * 8; dp[i * 3 + 2] = (Math.random() - .5) * 24; }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#e9d7b0', size: .035, transparent: true, opacity: .55, depthWrite: false }));
  scene.add(dust);

  // state
  let far = 1, progress = 0, intro = 0, mx = 0, my = 0, tmx = 0, tmy = 0, running = true, raf = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const camFrom = new THREE.Vector3(), camTo = new THREE.Vector3(), look = new THREE.Vector3();
  const wetColor = new THREE.Color('#5f5b54'), curedColor = new THREE.Color('#c9c4ba');

  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < .8 ? 44 : 34;
    far = w / h < .8 ? 1.75 : w / h < 1.2 ? 1.3 : 1;
    camera.updateProjectionMatrix();
  }

  function update(t) {
    const p = progress;
    // phases
    const pSet = ease(clamp(intro));             // set-out on load
    const pPods = seg(p, .02, .32);
    const pSteel = seg(p, .26, .52);
    const pPour = seg(p, .5, .82);
    const pCure = seg(p, .8, 1);

    lineMat.opacity = .9 * pSet * (1 - pPour);
    pegs.forEach((m, i) => { const k = ease(clamp(pSet * 1.4 - i * .05)); m.scale.y = Math.max(.001, k); m.position.y = .45 * k; });
    boards.forEach((m, i) => { const k = ease(clamp(pSet * 1.6 - .3 - i * .06)); m.scale.y = Math.max(.001, k); m.position.y = m.userData.y * k + .1 * k; });

    for (let i = 0; i < podCells.length; i++) {
      const k = easeIO(clamp(pPods * 1.8 - podSeed[i] * .8));
      const [x, z] = podCells[i];
      v.set(x, .1 + podH / 2 + (1 - k) * 4, z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (1 - k) * .6 * (podSeed[i] - .5));
      s.setScalar(Math.max(.001, k));
      pods.setMatrixAt(i, m4.compose(v, q, s));
    }
    pods.instanceMatrix.needsUpdate = true;

    q.identity();
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      const k = ease(clamp(pSteel * 1.7 - barSeed[i] * .7 - (b.top ? .2 : 0)));
      const len = (b.to - b.from) * k;
      const y = b.top ? .1 + podH + .06 : .1 + .12;
      const mid = b.from + len / 2;
      if (b.a === 'x') { v.set(mid, y, b.at); q.identity(); }
      else { v.set(b.at, y, mid); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2); }
      s.set(Math.max(.001, len), k > 0 ? 1 : .001, k > 0 ? 1 : .001);
      steel.setMatrixAt(i, m4.compose(v, q, s));
    }
    steel.instanceMatrix.needsUpdate = true;

    slab.visible = pPour > 0;
    const pourK = easeIO(pPour);
    slab.scale.y = Math.max(.001, pourK * (podH + .16));
    concMat.color.copy(wetColor).lerp(curedColor, ease(pCure));
    concMat.roughness = .18 + .72 * ease(pCure);
    boards.forEach(m => { m.visible = pCure < .9; });

    laser.material.opacity = pCure > 0 && pCure < 1 ? Math.sin(pCure * Math.PI) * .9 : 0;
    laser.position.set(0, .1 + podH + .17, -D / 2 + D * pCure);

    // camera: low three-quarter → high plan view
    const lift = easeIO(seg(p, .0, 1));
    camFrom.set(15 * far, 6.2 * far, 15 * far);
    camTo.set(.01, 22 * far, 6.5 * far);
    camera.position.lerpVectors(camFrom, camTo, lift);
    // orbit slowly with time before scroll
    const orbit = (1 - lift) * Math.sin(t * .00012) * .25;
    camera.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), orbit + mx * .12 * (1 - lift * .6));
    camera.position.y += my * .8;
    look.set(0, .2, 0);
    camera.lookAt(look);

    // dust drift
    const arr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustN; i++) { arr[i * 3 + 1] += .0025; arr[i * 3] += Math.sin(t * .0003 + i) * .0015; if (arr[i * 3 + 1] > 8) arr[i * 3 + 1] = 0; }
    dustGeo.attributes.position.needsUpdate = true;
  }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (!running) return;
    mx += (tmx - mx) * .05; my += (tmy - my) * .05;
    update(t);
    renderer.render(scene, camera);
  }

  const onMove = e => { tmx = (e.clientX / innerWidth - .5) * 2; tmy = (e.clientY / innerHeight - .5) * 2; };
  addEventListener('pointermove', onMove, { passive: true });
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);
  layout();
  raf = requestAnimationFrame(loop);

  return {
    setProgress(p) { progress = p; },
    setIntro(p) { intro = p; },
    setRunning(r) { running = r; },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', onMove); renderer.dispose(); }
  };
}
