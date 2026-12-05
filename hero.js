// MV の 3D：ロゴの「角形の波」を、立ち上がるバーの面として描く
// 3つのモード（Research / Design / Engineering）で波の形が切り替わる
(() => {
  const T = window.THREE;
  const cv = document.getElementById('gl');
  if (!T || !cv) return;
  const media = cv.closest('.mv-media');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { media.classList.add('no-gl'); return; }
  if (!renderer.getContext()) { media.classList.add('no-gl'); return; }

  const small = innerWidth < 768;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  
  const NAVY = 0x112045;
  const scene = new T.Scene();
  scene.fog = new T.Fog(NAVY, 16, 34);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;

  const camera = new T.PerspectiveCamera(30, 1, 0.1, 120);
  const target = new T.Vector3(1, 0.8, -3);

  scene.add(new T.HemisphereLight(0xdfe8ff, 0x0a1430, 0.55));
  const sun = new T.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-9, 16, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 16, bottom: -16, near: 1, far: 50 });
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  // バー：底を y=0 に置き、上面の頂点だけを持ち上げる（角丸を伸ばさない）
  const COLS = small ? 22 : 36, ROWS = small ? 26 : 26, N = COLS * ROWS, GAP = 1;
  const geo = new T.RoundedBoxGeometry(0.84, 1, 0.84, 3, 0.11);
  geo.translate(0, 0.5, 0);
  const hAttr = new T.InstancedBufferAttribute(new Float32Array(N), 1);
  geo.setAttribute('aH', hAttr);

  const lift = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += step(0.5, position.y) * aH;');
  };
  // 波の山（高いバー）だけをブランドの青にする
  const tint = sh => {
    lift(sh);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = aH;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vH;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.11, 0.66), smoothstep(1.7, 2.5, vH) * 0.92);');
  };
  const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.36, metalness: 0.08, envMapIntensity: 0.9 });
  mat.onBeforeCompile = tint;
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  depth.onBeforeCompile = lift;

  const mesh = new T.InstancedMesh(geo, mat, N);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);

  const dummy = new T.Object3D();
  const pos = [], cur = new Float32Array(N), seed = new Float32Array(N);
  const PALE = new T.Color(0xe4eaf4), BLUE = new T.Color(0x3d72e8), DEEP = new T.Color(0x3050a1);
  let i = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++, i++) {
    const x = (c - (COLS - 1) / 2) * GAP, z = (r - (ROWS - 1) / 2) * GAP;
    pos.push([x, z]);
    dummy.position.set(x, 0, z); dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    const h = Math.abs(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453) % 1;
    seed[i] = h;
    mesh.setColorAt(i, h < 0.025 ? BLUE : PALE);
    cur[i] = 0.2;
  }
  mesh.instanceColor.needsUpdate = true;

  // 波の形
  const sq = v => { const k = Math.max(-1, Math.min(1, v / 0.22)); return 0.5 + 0.5 * k; }; // なだらかな角形
  const MODES = [
    // Research：大きな段丘がゆっくり進む
    (x, z, t) => 0.18 + 2.5 * sq(Math.sin(x * 0.3 + z * 0.14 - t * 0.7)),
    // Design：4段の階段が斜めに流れる
    (x, z, t) => 0.18 + 0.8 * Math.round(3 * (0.5 + 0.5 * Math.sin(x * 0.2 - z * 0.2 - t * 0.55))),
    // Engineering：細かい角形が速く刻む
    (x, z, t) => 0.18 + 2.2 * sq(Math.sin(x * 0.85 - t * 1.8) * Math.sin(z * 0.7 + t * 0.4))
  ];
  let mode = 0, amp = 1;

  // ポインタ：床の面との交点のまわりを持ち上げる
  const ray = new T.Raycaster(), ndc = new T.Vector2(), floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const hit = new T.Vector3(999, 0, 999), pt = new T.Vector3(999, 0, 999);
  let pInf = 0, pTarget = 0;
  media.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(floor, hit)) pTarget = 1;
  });
  media.addEventListener('pointerleave', () => { pTarget = 0; });

  let scrollP = 0;
  const size = () => {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 縦長の画面では引いて全体を入れる
    camera.fov = camera.aspect < 1 ? 46 : 30;
    camera.updateProjectionMatrix();
  };

  let t = 0, last = performance.now(), visible = true, raf = 0;
  const frame = now => {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    t += dt;
    pInf += (pTarget - pInf) * (1 - Math.exp(-dt * 4));
    pt.lerp(hit, 1 - Math.exp(-dt * 8));
    const f = MODES[mode], k = reduce ? 1 : 1 - Math.exp(-dt * 5.5);
    const a = amp * (1 - scrollP * 0.75);
    for (let n = 0; n < N; n++) {
      const [x, z] = pos[n];
      let h = 0.18 + (f(x, z, t) - 0.18) * a;
      if (pInf > 0.001) { const dx = x - pt.x, dz = z - pt.z; h += 2.2 * pInf * Math.exp(-(dx * dx + dz * dz) / 5); }
      cur[n] = reduce ? h : cur[n] + (h - cur[n]) * Math.min(1, k * (0.8 + seed[n] * 0.4));
      hAttr.array[n] = cur[n];
    }
    hAttr.needsUpdate = true;
    // スクロールに合わせて、カメラが上から見下ろす位置へ
    const s = scrollP;
    const tall = camera.aspect < 1;
    camera.position.set(13 - s * 5, (tall ? 12 : 6.5) + s * 12, 17 - s * 6);
    target.set(1 - s * 1, tall ? -1 : 0.8, (tall ? 3 : -3) + s * 3);
    camera.lookAt(target);
    renderer.render(scene, camera);
    if (!reduce && visible) raf = requestAnimationFrame(frame);
  };

  const start = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !reduce) start(); }).observe(media);
  new ResizeObserver(() => { size(); if (reduce) frame(performance.now()); }).observe(cv);
  size();
  if (reduce) { t = 3; frame(performance.now()); } else start();
  media.classList.add('has-gl');

  window.NWHero = {
    setMode(m) { mode = m % MODES.length; },
    setScroll(p) { scrollP = Math.max(0, Math.min(1, p)); if (reduce) frame(performance.now()); }
  };
})();
