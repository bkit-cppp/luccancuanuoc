/* =========================================================
   True 3D WebGL Physics Lab (Three.js + OrbitControls)
   Matches 100% Real-World Apparatus in Photo
   ========================================================= */
(() => {
  'use strict';

  const ASSEMBLY_LABELS = {
    rail: 'Đường ray đôi',
    cartLeft: 'Xe ròng rọc',
    cartRight: 'Xe lăn đen',
    plate: 'Tấm cản đen',
    scale: 'Lực kế xanh',
    motor: 'Trụ mô-tơ',
    ctrlBox: 'Hộp nút bấm',
    cord: 'Dây kéo'
  };

  // Correct 3D local positions (x, y, z) relative to the blue base center (0, 0, 0)
  // Blue base spans x = -5.5 .. +5.5, tank is on right half x = +0.2 .. +5.0
  const CORRECT_3D_TARGETS = {
    ctrlBox:   { x: -4.4, y: 0.34, z: 0.85, tolX: 1.6, tolY: 1.5, tolZ: 1.6 },
    motor:     { x: -5.0, y: 1.15, z: 0.0,  tolX: 1.5, tolY: 1.6, tolZ: 1.5 },
    rail:      { x: 0.0,  y: 2.02, z: 0.0,  tolX: 2.8, tolY: 1.4, tolZ: 1.5 },
    cartLeft:  { x: -3.5, y: 2.38, z: 0.0,  tolX: 1.8, tolY: 1.5, tolZ: 1.5 },
    cartRight: { x: 3.8,  y: 2.38, z: 0.0,  tolX: 2.2, tolY: 1.5, tolZ: 1.5 },
    plate:     { x: 3.8,  y: 1.35, z: 0.0,  tolX: 2.2, tolY: 1.6, tolZ: 1.5 },
    scale:     { x: 3.8,  y: 2.82, z: 0.0,  tolX: 2.2, tolY: 1.5, tolZ: 1.5 },
    cord:      { x: 0.0,  y: 2.82, z: 0.0,  tolX: 3.2, tolY: 1.5, tolZ: 1.5 }
  };

  const TOOL_THUMB_SVG = {
    rail: '<svg viewBox="0 0 96 36" fill="none"><rect x="6" y="10" width="84" height="5" rx="1.5" fill="#E2E8F0" stroke="#475569"></rect><rect x="6" y="21" width="84" height="5" rx="1.5" fill="#CBD5E1" stroke="#475569"></rect></svg>',
    cartLeft: '<svg viewBox="0 0 96 42" fill="none"><rect x="20" y="14" width="56" height="18" rx="3" fill="#1E293B"></rect><ellipse cx="48" cy="12" rx="12" ry="5" fill="#F8FAFC" stroke="#64748B"></ellipse></svg>',
    cartRight: '<svg viewBox="0 0 96 42" fill="none"><rect x="20" y="12" width="56" height="20" rx="3" fill="#1E293B"></rect><circle cx="32" cy="34" r="5.5" fill="#0F172A"></circle><circle cx="64" cy="34" r="5.5" fill="#0F172A"></circle></svg>',
    plate: '<svg viewBox="0 0 96 42" fill="none"><rect x="30" y="14" width="36" height="24" rx="2" fill="#1E293B"></rect></svg>',
    scale: '<svg viewBox="0 0 96 40" fill="none"><path d="M6 20 C6 15 12 15 14 20 C16 25 22 25 22 20" stroke="#94A3B8" stroke-width="2" fill="none"></path><rect x="22" y="13" width="6" height="14" rx="1.5" fill="#1D4ED8"></rect><rect x="28" y="14" width="44" height="12" rx="2" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.2"></rect><line x1="32" y1="20" x2="50" y2="20" stroke="#1D4ED8" stroke-width="3"></line><rect x="65" y="12" width="10" height="16" rx="2" fill="#1D4ED8"></rect><path d="M75 15 C84 15 84 25 75 25" stroke="#94A3B8" stroke-width="2" fill="none"></path></svg>',
    motor: '<svg viewBox="0 0 96 42" fill="none"><rect x="38" y="10" width="8" height="28" fill="#CBD5E1"></rect><circle cx="48" cy="18" r="11" fill="#1E293B"></circle></svg>',
    ctrlBox: '<svg viewBox="0 0 96 40" fill="none"><rect x="20" y="12" width="56" height="20" rx="3" fill="#1E293B"></rect><rect x="28" y="17" width="10" height="8" fill="#FACC15"></rect><rect x="43" y="17" width="10" height="8" fill="#EF4444"></rect><rect x="58" y="17" width="10" height="8" fill="#22C55E"></rect></svg>',
    cord: '<svg viewBox="0 0 96 36" fill="none"><line x1="12" y1="18" x2="84" y2="18" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round"></line></svg>'
  };

  function formatForce(f) {
    return `${Number(f).toFixed(2)} N`;
  }

  function getS1Config(waterTarget) {
    const w = Math.min(1, Math.max(0, waterTarget));
    const force = Number((0.25 + 1.25 * w).toFixed(2));
    const duration = 2.5 + 1.6 * w;
    const shortLabel = w === 0 ? 'Không nước (0%)' : `Mực nước ${Math.round(w * 100)}%`;
    return { shortLabel, force, duration };
  }

  const S2A_CONFIG = {
    small: { label: 'Nhỏ', area: 20, force: 0.90, duration: 2.4, scaleY: 0.65 },
    medium: { label: 'Vừa', area: 45, force: 1.50, duration: 3.8, scaleY: 1.0 },
    large: { label: 'Lớn', area: 80, force: 2.20, duration: 5.5, scaleY: 1.45 }
  };

  const S2B_CONFIG = {
    flat: { label: 'Mặt dẹt (Bắp Cải)', force: 1.85, duration: 4.8 },
    streamlined: { label: 'Thuôn gọn (Tia Chớp)', force: 0.65, duration: 2.1 },
    race: { label: 'Đua song song 3D' }
  };

  const S1_ANSWERS = {
    ch1: { correct: 'lon_hon', ok: 'Đúng! Lực kế khi ngập nước đầy bể (1.50 N) lớn hơn không nước (0.25 N).', err: 'Chưa đúng. Hãy so sánh 1.50 N với 0.25 N.' },
    ch2: { correct: 'manh_hon', ok: 'Đúng! Cần lực kéo mạnh hơn trong nước.', err: 'Chưa đúng. Lực kế chỉ lớn hơn → cần lực mạnh hơn.' },
    ch3: { correct: 'can_tro', ok: 'Đúng! Nước gây ra lực cản trở chuyển động của vật.', err: 'Chưa đúng. Nước cản trở chuyển động của vật.' },
    ch4: { correct: 'B', ok: 'Đúng! Hình B: lực cản ngược chiều bơi (hướng sang trái).', err: 'Chưa đúng. Lực cản luôn ngược chiều hướng bơi → Hình B.' }
  };

  const S2_ANSWERS = {
    s2q1: { correct: 'lon', ok: 'Đúng! Diện tích mặt cản càng lớn thì lực cản càng lớn.', err: 'Chưa đúng. Kiểm tra lại bảng Nhỏ → Vừa → Lớn.' },
    s2q2: { correct: 'nho_hon', ok: 'Đúng! Hình dạng thuôn gọn chịu lực cản nhỏ hơn.', err: 'Chưa đúng. Vật thuôn gọn về đích nhanh hơn vì lực cản nhỏ hơn.' },
    s2q3: { correct: 'thu_gon', ok: 'Tuyệt vời! Bắp Cải cần thu gọn cơ thể và tạo dáng thuôn gọn.', err: 'Chưa đúng. Cần giảm diện tích mặt cản và tạo dáng thuôn gọn.' }
  };

  function createInitialState() {
    return {
      activeView: '1a',
      assemblyUnlocked: false,
      station1Done: false,
      station2ADone: false,
      station2Done: false,
      assembly: { placed: {}, selectedItem: null },
      s1: { env: 'air', waterTarget: 0, waterLevel: 0, progress: 0, isRunning: false, showVectors: true, currentForce: 0, recorded: { air: null, water: null } },
      s2a: { areaKey: 'small', progress: 0, isRunning: false, elapsed: 0, currentForce: 0, recorded: { small: null, medium: null, large: null } },
      s2b: { mode: 'flat', isRunning: false, elapsed: 0, progressFlat: 0, progressStream: 0, currentForce: 0, recorded: { flat: null, streamlined: null } }
    };
  }

  let state = createInitialState();
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function showToast(type, text) {
    const el = $('#lab-toast');
    el.className = `lab-toast is-${type}`;
    $('#lab-toast-text').textContent = text;
  }

  function updateProgressUI() {
    const count = (state.station1Done ? 1 : 0) + (state.station2Done ? 1 : 0);
    $('#progress-count').textContent = `${count}/2`;
    $('#progress-badge').classList.toggle('is-done', count === 2);
  }

  function isViewUnlocked(viewId) {
    if (viewId === '1a') return true;
    if (viewId === '1b') return state.assemblyUnlocked;
    if (viewId === '2a') return state.assemblyUnlocked && state.station1Done;
    if (viewId === '2b') return state.assemblyUnlocked && state.station1Done && state.station2ADone;
    return false;
  }

  function updateNavLocks() {
    $$('.bar-tab').forEach((t) => {
      const v = t.dataset.view;
      if (v === '1a') return;
      const locked = !isViewUnlocked(v);
      t.classList.toggle('is-locked', locked);
      t.setAttribute('aria-disabled', String(locked));
    });
  }

  /* =========================================================
     THREE.JS 3D SCENE & REAL-APPARATUS BUILDER
     ========================================================= */
  const container = $('#three-container');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xDCE7F2);

  const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
  camera.position.set(1.6, 5.4, 10.8);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.target.set(0, 1.4, 0);
  controls.minDistance = 4.2;
  controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI * 0.48;

  // Lighting (Studio Physics Lab)
  scene.add(new THREE.AmbientLight(0xFFFFFF, 0.72));
  const dirLight = new THREE.DirectionalLight(0xFFFDF8, 0.92);
  dirLight.position.set(5, 11, 7);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.left = -8;
  dirLight.shadow.camera.right = 8;
  dirLight.shadow.camera.top = 6;
  dirLight.shadow.camera.bottom = -6;
  scene.add(dirLight);
  const fillLight = new THREE.DirectionalLight(0xBAE6FD, 0.35);
  fillLight.position.set(-7, 4, -5);
  scene.add(fillLight);

  // Light-wood Physics Lab Table & Lab Room Backdrop
  const tableGeo = new THREE.BoxGeometry(16, 0.5, 7.5);
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xE2C49A, roughness: 0.65, metalness: 0.05 });
  const tableMesh = new THREE.Mesh(tableGeo, tableMat);
  tableMesh.position.set(0, -0.25, 0);
  tableMesh.receiveShadow = true;
  scene.add(tableMesh);

  // Subtle table seam line like in the photo
  const seamGeo = new THREE.BoxGeometry(0.03, 0.01, 7.5);
  const seamMat = new THREE.MeshBasicMaterial({ color: 0xB8986E });
  const seam = new THREE.Mesh(seamGeo, seamMat);
  seam.position.set(1.8, 0.006, 0);
  scene.add(seam);

  // Back lab wall
  const wallGeo = new THREE.PlaneGeometry(34, 16);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xE7EEF5, roughness: 0.9 });
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.set(0, 6.5, -5.2);
  scene.add(wall);

  // Shared Materials
  const matBlueBase = new THREE.MeshStandardMaterial({ color: 0x1D4ED8, roughness: 0.38, metalness: 0.15 });
  const matBlack = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.45, metalness: 0.2 });
  const matMetal = new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.28, metalness: 0.78 });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: 0xE0F2FE, transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0.05, side: THREE.DoubleSide
  });
  const matWater = new THREE.MeshPhysicalMaterial({
    color: 0x38BDF8, transparent: true, opacity: 0.48, roughness: 0.12, metalness: 0.02
  });
  const matCord = new THREE.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.4 });
  const matCordBlack = new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.45 });
  const matGreen = new THREE.MeshStandardMaterial({ color: 0x16A34A, roughness: 0.35 });
  const matBlueCap = new THREE.MeshStandardMaterial({ color: 0x2563EB, roughness: 0.3 });

  /**
   * Generates a crisp high-res CanvasTexture for the transparent tubular dynamometer
   * matching the photo's dual N / g scale.
   */
  function createDynamometerScaleTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);

    // Subtle frosted print band on front of clear tube
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(40, 26, 432, 204);

    // Left = 4.0 N (bottom/hook end), Right = 0 N (spring end)
    // Wait: when mounted horizontally with hook on LEFT and spring on RIGHT,
    // 0 N is near the middle-right and 4.0 N is toward the LEFT cap!
    const xZero = 370;
    const xMax = 66;
    const span = xZero - xMax; // 304 px for 0..4.0 N

    ctx.strokeStyle = '#0F172A';
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Header labels "N" (top) & "g" (bottom)
    ctx.font = '800 18px "Be Vietnam Pro", sans-serif';
    ctx.fillText('N', xZero + 26, 62);
    ctx.fillText('g', xZero + 26, 194);

    // Draw 0 .. 2.5 N ticks (every 0.05 N sub-tick, major every 0.25 N -> 0..250 g)
    const steps = 50;
    for (let i = 0; i <= steps; i += 1) {
      const val = i * 0.05;
      const x = xZero - (val / 2.5) * span;
      const isMajor = i % 5 === 0;

      ctx.lineWidth = isMajor ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, isMajor ? 82 : 94);
      ctx.lineTo(x, isMajor ? 174 : 162);
      ctx.stroke();

      if (isMajor) {
        ctx.font = '700 13px "JetBrains Mono", monospace';
        const labelN = Number(val.toFixed(2)).toString();
        ctx.fillText(labelN, x, 62);
        ctx.fillText(String(Math.round(val * 100)), x, 194);
      }
    }

    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  function createForceBadgeSprite() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 96;
    const ctx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.25, 0.47, 1);

    function updateText(force) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      // Dark telemetry pill
      ctx.fillStyle = 'rgba(11, 25, 44, 0.92)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(12, 10, 232, 68, 22);
      } else {
        ctx.rect(12, 10, 232, 68);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38BDF8';
      ctx.font = '800 34px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatForce(force), 128, 44);
      tex.needsUpdate = true;
    }

    updateText(0);
    return { sprite, updateText };
  }

  const dynScaleTexture = createDynamometerScaleTexture();

  /**
   * Builds one complete 3D Apparatus matching the real photo 100%.
   */
  function createApparatusRig() {
    const root = new THREE.Group();

    // 1. Long Blue Base Plate (widened to fit wider tank)
    const base = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.24, 2.8), matBlueBase);
    base.position.set(0, 0.12, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    root.add(base);

    // 2. Clear Acrylic Water Tank on Right Half of Blue Base (widened & deeper)
    const tankGroup = new THREE.Group();
    const tankW = 5.8; const tankH = 1.72; const tankD = 2.45;
    const waterFullH = tankH * 0.94;
    tankGroup.position.set(2.45, 0.24 + tankH / 2, 0);
    const glassBox = new THREE.Mesh(new THREE.BoxGeometry(tankW, tankH, tankD), matGlass);
    tankGroup.add(glassBox);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(tankW, tankH, tankD)),
      new THREE.LineBasicMaterial({ color: 0x7DD3FC })
    );
    tankGroup.add(edges);

    // 3D Water volume inside tank (fills up to 94% height when full)
    const waterMesh = new THREE.Mesh(new THREE.BoxGeometry(tankW - 0.08, waterFullH, tankD - 0.08), matWater);
    waterMesh.position.y = -tankH / 2 + 0.03 + waterFullH / 2;
    tankGroup.add(waterMesh);
    root.add(tankGroup);

    // --- 8 Movable / Assembled Parts ---
    const parts = {};

    // (A) Twin Aluminum Rails + Black End Clamps + Blue Clips
    const railGroup = new THREE.Group();
    const rail1 = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.1, 0.1), matMetal);
    rail1.position.set(0, 0, 0.42);
    const rail2 = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.1, 0.1), matMetal);
    rail2.position.set(0, 0, -0.42);
    railGroup.add(rail1, rail2);
    [-5.25, -2.1, 5.25].forEach((cx) => {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.05), matBlack);
      clamp.position.set(cx, 0, 0);
      railGroup.add(clamp);
    });
    railGroup.position.set(0, 2.02, 0);
    root.add(railGroup);
    parts.rail = railGroup;

    // (B) Left Motor Post + Big Black Pulley Wheel
    const motorGroup = new THREE.Group();
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.16), matMetal);
    post.position.set(-0.2, 0.05, 0);
    const motorBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.52), matBlack);
    motorBox.position.set(0, 0.5, 0);
    const bigWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.14, 24), matBlack);
    bigWheel.rotation.x = Math.PI / 2;
    bigWheel.position.set(-0.08, 1.05, 0);
    motorGroup.add(post, motorBox, bigWheel);
    motorGroup.position.set(-5.0, 1.15, 0);
    root.add(motorGroup);
    parts.motor = motorGroup;

    // (C) Left 3-Button Control Box (Yellow = Water, Red = Stop/Reset, Green = Run Motor)
    const ctrlGroup = new THREE.Group();
    const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 0.65), matBlack);
    ctrlGroup.add(boxMesh);
    const ctrlButtons = {};
    [
      { key: 'yellow', x: -0.3, c: 0xFACC15 },
      { key: 'red',    x: 0.0,  c: 0xEF4444 },
      { key: 'green',  x: 0.3,  c: 0x22C55E }
    ].forEach((b) => {
      const btn = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.12, 0.26),
        new THREE.MeshStandardMaterial({ color: b.c, roughness: 0.3 })
      );
      btn.position.set(b.x, 0.15, 0);
      btn.userData.ctrlAction = b.key;
      ctrlGroup.add(btn);
      ctrlButtons[b.key] = btn;
    });
    ctrlGroup.position.set(-4.4, 0.34, 0.85);
    root.add(ctrlGroup);
    parts.ctrlBox = ctrlGroup;

    // (D) Left Black Cart with White Pulley/Spool on top
    const cartLeftGroup = new THREE.Group();
    const clBody = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.38, 0.88), matBlack);
    clBody.castShadow = true;
    cartLeftGroup.add(clBody);
    const whiteSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 20), matCord);
    whiteSpool.position.set(0, 0.26, 0);
    cartLeftGroup.add(whiteSpool);
    [[-0.4, 0.45], [0.4, 0.45], [-0.4, -0.45], [0.4, -0.45]].forEach(([wx, wz]) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16), matBlack);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, -0.18, wz);
      cartLeftGroup.add(wh);
    });
    cartLeftGroup.position.set(-3.5, 2.38, 0);
    root.add(cartLeftGroup);
    parts.cartLeft = cartLeftGroup;

    // (E) Right Black 4-Wheeled Cart
    const cartRightGroup = new THREE.Group();
    const crBody = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.38, 0.9), matBlack);
    crBody.castShadow = true;
    cartRightGroup.add(crBody);
    const crWheels = [];
    [[-0.42, 0.46], [0.42, 0.46], [-0.42, -0.46], [0.42, -0.46]].forEach(([wx, wz]) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 16), matBlack);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, -0.19, wz);
      cartRightGroup.add(wh);
      crWheels.push(wh);
    });
    cartRightGroup.position.set(3.8, 2.38, 0);
    root.add(cartRightGroup);
    parts.cartRight = cartRightGroup;

    // (F) Submerged Obstacle (Black Rectangular Plate / Streamlined / Flat)
    const plateGroup = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.08), matMetal);
    stem.position.set(0, 0.35, 0);
    const rectPlate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.95), matBlack);
    rectPlate.position.set(0, -0.25, 0);
    // Flat green block (Bắp Cải) & Streamlined blue body (Tia Chớp) for 2B
    const flatBlock = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.72), matGreen);
    flatBlock.position.set(0, -0.25, 0);
    flatBlock.visible = false;
    const streamBody = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 16), matBlueCap);
    streamBody.scale.set(1.5, 0.72, 0.72);
    streamBody.position.set(0, -0.25, 0);
    streamBody.visible = false;
    plateGroup.add(stem, rectPlate, flatBlock, streamBody);
    plateGroup.position.set(3.8, 1.35, 0);
    root.add(plateGroup);
    parts.plate = plateGroup;

    // (G) Blue-Capped Transparent Tubular Spring Dynamometer (100% matching photo)
    const scaleGroup = new THREE.Group();
    // Clear outer acrylic tube
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 1.56, 24),
      new THREE.MeshPhysicalMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.34, roughness: 0.08, side: THREE.DoubleSide })
    );
    tube.rotation.z = Math.PI / 2;

    // Graduated N / g scale label plane inside/on front of tube
    const scalePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.3),
      new THREE.MeshBasicMaterial({ map: dynScaleTexture, transparent: true, side: THREE.DoubleSide })
    );
    scalePlane.position.set(0, 0.01, 0.155);

    // Blue top cap (right) + grey zero-adjuster nut + metal D-ring loop
    const capR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 20), matBlueCap);
    capR.rotation.z = Math.PI / 2;
    capR.position.x = 0.78;
    const greyNut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0x94A3B8 }));
    greyNut.rotation.z = Math.PI / 2;
    greyNut.position.x = 0.92;
    const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 10, 20, Math.PI * 1.3), matMetal);
    dRing.position.x = 0.92;
    dRing.rotation.z = -Math.PI * 0.65;

    // Blue bottom cap (left) + chrome S-hook facing pull cord
    const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 20), matBlueCap);
    capL.rotation.z = Math.PI / 2;
    capL.position.x = -0.78;
    const sHook = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 10, 18, Math.PI * 1.4), matMetal);
    sHook.position.x = -0.94;
    sHook.rotation.z = Math.PI * 0.3;

    // Inner blue plunger rod + circular blue indicator disc (slides along N/g scale!)
    const innerRod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.78, 12), matBlueCap);
    innerRod.rotation.z = Math.PI / 2;
    innerRod.position.x = -0.26;

    const indicatorDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.035, 18), matBlueCap);
    indicatorDisc.rotation.z = Math.PI / 2;
    indicatorDisc.position.x = 0.3; // 0 N position

    // Metallic coiled spring inside right half
    const springGroup = new THREE.Group();
    for (let c = 0; c < 8; c += 1) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 8, 14), matMetal);
      coil.rotation.y = Math.PI / 2;
      coil.position.x = (c - 3.5) * 0.042;
      springGroup.add(coil);
    }
    springGroup.position.x = 0.5;

    // Live floating readout badge right above the dynamometer
    const forceBadge = createForceBadgeSprite();
    forceBadge.sprite.position.set(0, 0.58, 0);

    scaleGroup.add(tube, scalePlane, capR, greyNut, dRing, capL, sHook, innerRod, indicatorDisc, springGroup, forceBadge.sprite);
    scaleGroup.position.set(3.8, 2.82, 0);
    root.add(scaleGroup);
    parts.scale = scaleGroup;

    // (H) Thin Horizontal Cord (Black) from Left Pulley to Blue Dynamometer Hook
    const cordGroup = new THREE.Group();
    const cordMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 8), matCordBlack);
    cordMesh.rotation.z = Math.PI / 2;
    cordGroup.add(cordMesh);
    cordGroup.position.set(0, 2.82, 0);
    root.add(cordGroup);
    parts.cord = cordGroup;

    // (I) Connecting Cord between Left Motor Post & Left Cart + Curved Control Wire (matching photo)
    const motorLinkGroup = new THREE.Group();
    const linkCord = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.92, 8), matCordBlack);
    linkCord.rotation.z = Math.PI / 2;
    linkCord.position.set(-4.52, 2.38, 0);
    const leftHook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 14), matBlack);
    leftHook.position.set(-4.95, 2.38, 0);
    const rightHook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 14), matBlack);
    rightHook.position.set(-4.11, 2.38, 0);
    const wireCurve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.85, 1.5, 0.12),
      new THREE.Vector3(-4.72, 0.92, 0.38),
      new THREE.Vector3(-4.52, 0.44, 0.68)
    ]);
    const wire1 = new THREE.Mesh(new THREE.TubeGeometry(wireCurve1, 16, 0.02, 8, false), matCordBlack);
    const wireCurve2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.55, 2.18, 0.18),
      new THREE.Vector3(-3.75, 1.15, 0.46),
      new THREE.Vector3(-4.22, 0.44, 0.72)
    ]);
    const wire2 = new THREE.Mesh(new THREE.TubeGeometry(wireCurve2, 16, 0.02, 8, false), matCordBlack);
    motorLinkGroup.add(linkCord, leftHook, rightHook, wire1, wire2);
    root.add(motorLinkGroup);

    // 3D Force Vectors (Pull Arrow & Drag Arrow)
    const pullArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(2.8, 3.2, 0), 1.4, 0xD97706, 0.3, 0.2);
    const dragArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(4.0, 1.1, 0), 1.4, 0xE11D48, 0.3, 0.2);
    pullArrow.visible = false;
    dragArrow.visible = false;
    root.add(pullArrow, dragArrow);

    return {
      root, waterMesh, tankH, waterFullH, parts, ctrlButtons, bigWheel, whiteSpool, crWheels,
      rectPlate, flatBlock, streamBody, indicatorDisc, innerRod, springGroup, forceBadge,
      cordMesh, motorLinkGroup, pullArrow, dragArrow
    };
  }

  const mainRig = createApparatusRig();
  scene.add(mainRig.root);

  // Second Rig for 2B Side-by-Side 3D Race
  const raceRig = createApparatusRig();
  raceRig.root.position.set(0, 0, -3.2);
  raceRig.root.visible = false;
  scene.add(raceRig.root);

  /* ---------- Camera Presets ---------- */
  const CAM_PRESETS = {
    iso:   { pos: [1.6, 5.4, 10.8], target: [0, 1.4, 0] },
    front: { pos: [0.0, 2.4, 12.0], target: [0, 1.4, 0] },
    top:   { pos: [0.0, 11.2, 3.4], target: [0, 1.2, 0] },
    scale: { pos: [3.2, 4.1, 4.2],  target: [3.4, 2.5, 0] }
  };

  function setCameraPreset(key) {
    const p = CAM_PRESETS[key];
    if (!p) return;
    camera.position.set(...p.pos);
    controls.target.set(...p.target);
    controls.update();
    $$('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === key));
  }

  /* ---------- 1A: 3D Drag & Drop Raycasting + Submit Validation ---------- */
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // Z = 0 plane of apparatus
  const intersectPt = new THREE.Vector3();

  // Store 3D selection rings/highlights
  const wrongOutlineMeshes = new Map();

  function setPartTint(partGroup, mode) {
    partGroup.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      if (!obj.userData.origEmissive) {
        obj.userData.origEmissive = obj.material.emissive ? obj.material.emissive.clone() : new THREE.Color(0x000000);
      }
      if (obj.material.emissive) {
        if (mode === 'wrong') obj.material.emissive.setHex(0xB91C1C);
        else if (mode === 'ok') obj.material.emissive.setHex(0x047857);
        else obj.material.emissive.copy(obj.userData.origEmissive);
      }
    });
  }

  function render1AVisibility() {
    const is1A = state.activeView === '1a';
    Object.keys(mainRig.parts).forEach((key) => {
      const part = mainRig.parts[key];
      if (!is1A) {
        part.visible = true;
        const t = CORRECT_3D_TARGETS[key];
        part.position.set(t.x, t.y, t.z);
        setPartTint(part, null);
      } else {
        const info = state.assembly.placed[key];
        part.visible = Boolean(info);
        if (info) {
          part.position.set(info.x, info.y, info.z);
          setPartTint(part, info.status);
        }
      }
    });

    mainRig.motorLinkGroup.visible = !is1A || (Boolean(state.assembly.placed.motor) && Boolean(state.assembly.placed.cartLeft));

    // Update left toolbox cards
    $$('.tool-item').forEach((card) => {
      const k = card.dataset.item;
      const placed = Boolean(state.assembly.placed[k]);
      const sel = state.assembly.selectedItem === k;
      card.disabled = placed;
      card.classList.toggle('is-placed', placed);
      card.classList.toggle('is-selected', sel && !placed);
    });
    $('#assembly-counter').textContent = `${Object.keys(state.assembly.placed).length}/8`;
    updateNavLocks();
  }

  function clientTo3DPoint(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    raycaster.ray.intersectPlane(dragPlane, intersectPt);
    return {
      x: Math.min(5.4, Math.max(-5.4, intersectPt.x)),
      y: Math.min(3.8, Math.max(0.2, intersectPt.y)),
      z: 0
    };
  }

  const HINT_BOX_SIZES = {
    rail:      [10.4, 0.25, 1.0],
    cartLeft:  [1.35, 0.65, 0.95],
    cartRight: [1.35, 0.55, 0.95],
    plate:     [0.35, 1.45, 1.0],
    scale:     [1.9, 0.5, 0.5],
    motor:     [0.9, 1.8, 0.6],
    ctrlBox:   [1.25, 0.42, 0.72],
    cord:      [6.4, 0.16, 0.16]
  };

  const hintGroup = new THREE.Group();
  const hintMeshes = {};
  Object.keys(CORRECT_3D_TARGETS).forEach((k) => {
    const t = CORRECT_3D_TARGETS[k];
    const [bw, bh, bd] = HINT_BOX_SIZES[k];
    const geo = new THREE.BoxGeometry(bw, bh, bd);
    const box = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: 0x0EA5E9, transparent: true, opacity: 0.16, depthWrite: false })
    );
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0x0284C7 })
    );
    const grp = new THREE.Group();
    grp.add(box, edge);
    grp.position.set(t.x, t.y, t.z);
    hintGroup.add(grp);
    hintMeshes[k] = grp;
  });
  hintGroup.visible = false;
  scene.add(hintGroup);

  function evaluateSubmission1A() {
    const keys = Object.keys(CORRECT_3D_TARGETS);
    let allOk = true;
    keys.forEach((k) => {
      const placed = state.assembly.placed[k];
      if (!placed) { allOk = false; return; }
      const t = CORRECT_3D_TARGETS[k];
      const ok = Math.abs(placed.x - t.x) <= t.tolX && Math.abs(placed.y - t.y) <= t.tolY;
      placed.status = ok ? 'ok' : 'wrong';
      if (!ok) allOk = false;
    });

    if (allOk) {
      keys.forEach((k) => {
        const t = CORRECT_3D_TARGETS[k];
        state.assembly.placed[k] = { x: t.x, y: t.y, z: t.z, status: 'ok' };
      });
      state.assemblyUnlocked = true;
      hintGroup.visible = false;
      $('#btn-hint-1a').hidden = true;
      $('#btn-goto-s1-b').hidden = false;
      render1AVisibility();
      showToast('success', 'Chính xác! Đã lắp đúng cả 8 dụng cụ — Mở khóa 1B, 2A, 2B!');
    } else {
      state.assemblyUnlocked = false;
      $('#btn-goto-s1-b').hidden = true;
      $('#btn-hint-1a').hidden = false;
      render1AVisibility();
      showToast('error', 'Chưa Đặt Đúng Vị Trí — Bấm "Gợi ý lắp" nếu cần xem vị trí đúng!');
    }
  }

  function init1AAssembly() {
    let dragItem = null;
    let dragGhost = null;
    let startPos = { x: 0, y: 0 };
    let moved = false;

    $$('.tool-item').forEach((card) => {
      card.addEventListener('pointerdown', (e) => {
        if (card.disabled || e.button > 0) return;
        dragItem = card.dataset.item;
        startPos = { x: e.clientX, y: e.clientY };
        moved = false;
        card.setPointerCapture(e.pointerId);
      });
      card.addEventListener('pointermove', (e) => {
        if (!dragItem || dragItem !== card.dataset.item) return;
        if (!moved && Math.hypot(e.clientX - startPos.x, e.clientY - startPos.y) > 6) {
          moved = true;
          card.classList.add('is-dragging-source');
          dragGhost = document.createElement('div');
          dragGhost.className = 'drag-ghost-el';
          dragGhost.innerHTML = `${TOOL_THUMB_SVG[dragItem]}<span>${ASSEMBLY_LABELS[dragItem]}</span>`;
          document.body.appendChild(dragGhost);
        }
        if (dragGhost) {
          dragGhost.style.left = `${e.clientX}px`;
          dragGhost.style.top = `${e.clientY}px`;
        }
      });
      const endTool = (e) => {
        if (!dragItem || dragItem !== card.dataset.item) return;
        const item = dragItem;
        card.classList.remove('is-dragging-source');
        if (moved) {
          if (dragGhost) { dragGhost.remove(); dragGhost = null; }
          const pt = clientTo3DPoint(e.clientX, e.clientY);
          state.assembly.placed[item] = { x: pt.x, y: pt.y, z: pt.z, status: null };
          state.assembly.selectedItem = null;
          render1AVisibility();
          showToast('info', `Đã đặt ${ASSEMBLY_LABELS[item]} (${Object.keys(state.assembly.placed).length}/8) — kéo trực tiếp trên mô hình 3D để chỉnh.`);
        } else {
          state.assembly.selectedItem = state.assembly.selectedItem === item ? null : item;
          render1AVisibility();
          if (state.assembly.selectedItem) showToast('info', `Đang chọn ${ASSEMBLY_LABELS[item]} — bấm lên mô hình 3D để đặt.`);
        }
        dragItem = null;
        moved = false;
      };
      card.addEventListener('pointerup', endTool);
      card.addEventListener('pointercancel', endTool);
    });

    // Re-drag placed 3D parts directly on the Three.js canvas (while OrbitControls handles empty space!)
    let active3DPart = null;
    renderer.domElement.addEventListener('pointerdown', (e) => {
      if (state.activeView !== '1a') return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);

      const placedGroups = Object.keys(state.assembly.placed).map((k) => mainRig.parts[k]).filter((g) => g && g.visible);
      const hits = raycaster.intersectObjects(placedGroups, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj && !Object.values(mainRig.parts).includes(obj)) obj = obj.parent;
        const foundKey = Object.keys(mainRig.parts).find((k) => mainRig.parts[k] === obj);
        if (foundKey) {
          active3DPart = foundKey;
          controls.enabled = false;
          renderer.domElement.style.cursor = 'grabbing';
          return;
        }
      }
      if (state.assembly.selectedItem) {
        const pt = clientTo3DPoint(e.clientX, e.clientY);
        const item = state.assembly.selectedItem;
        state.assembly.placed[item] = { x: pt.x, y: pt.y, z: pt.z, status: null };
        state.assembly.selectedItem = null;
        render1AVisibility();
      }
    });

    renderer.domElement.addEventListener('pointermove', (e) => {
      if (!active3DPart || state.activeView !== '1a') return;
      const pt = clientTo3DPoint(e.clientX, e.clientY);
      state.assembly.placed[active3DPart] = { x: pt.x, y: pt.y, z: pt.z, status: null };
      mainRig.parts[active3DPart].position.set(pt.x, pt.y, pt.z);
      setPartTint(mainRig.parts[active3DPart], null);
    });

    const stop3DDrag = () => {
      if (active3DPart) {
        active3DPart = null;
        controls.enabled = true;
        renderer.domElement.style.cursor = 'grab';
      }
    };
    renderer.domElement.addEventListener('pointerup', stop3DDrag);
    renderer.domElement.addEventListener('pointercancel', stop3DDrag);

    $('#btn-submit-1a').addEventListener('click', evaluateSubmission1A);

    $('#btn-hint-1a').addEventListener('click', () => {
      hintGroup.visible = true;
      const needHint = [];
      Object.keys(CORRECT_3D_TARGETS).forEach((k) => {
        const p = state.assembly.placed[k];
        const ok = p && p.status === 'ok';
        hintMeshes[k].visible = !ok;
        if (!ok) needHint.push(ASSEMBLY_LABELS[k]);
      });
      if (needHint.length > 0) {
        showToast('info', `Gợi ý lắp (${needHint.length} món): Đưa vào khung xanh phát sáng — ${needHint.slice(0, 3).join(', ')}${needHint.length > 3 ? '...' : ''}`);
      }
    });

    const runTeacherQuickAssemble = () => {
      Object.keys(CORRECT_3D_TARGETS).forEach((k) => {
        const t = CORRECT_3D_TARGETS[k];
        state.assembly.placed[k] = { x: t.x, y: t.y, z: t.z, status: 'ok' };
      });
      state.assemblyUnlocked = true;
      $('#btn-goto-s1-b').hidden = false;
      render1AVisibility();
      switchView('1b');
    };

    $('#assembly-counter').addEventListener('dblclick', runTeacherQuickAssemble);

    $('#btn-goto-s1-b').addEventListener('click', () => switchView('1b'));
  }

  /* ---------- Update 3D Rig Kinematics ---------- */
  function updateRigKinematics(rig, progress, force, waterLevel, showVectors, obstacleMode = 'plate', plateScaleY = 1) {
    rig.waterMesh.visible = waterLevel > 0.02;
    rig.waterMesh.scale.y = Math.max(0.01, waterLevel);
    rig.waterMesh.position.y = -rig.tankH / 2 + 0.03 + (rig.waterFullH * waterLevel) / 2;

    // Cart travels right -> left across water tank (x = +3.8 down to +0.8)
    const cartX = 3.8 - progress * 2.9;
    rig.parts.cartRight.position.x = cartX;
    rig.parts.plate.position.x = cartX;
    rig.parts.scale.position.x = cartX;

    // Obstacle visual mode & scale
    rig.rectPlate.visible = obstacleMode === 'plate';
    rig.rectPlate.scale.y = plateScaleY;
    rig.flatBlock.visible = obstacleMode === 'flat';
    rig.streamBody.visible = obstacleMode === 'streamlined';

    // Dynamometer blue disc & metallic spring stretch proportionally along 0..2.5 N scale
    const ratio = Math.min(1, Math.max(0, force / 2.5));
    const discX = 0.3 - ratio * 0.78;
    rig.indicatorDisc.position.x = discX;
    rig.innerRod.position.x = discX - 0.38;
    rig.springGroup.scale.x = 1 + ratio * 1.45;
    rig.springGroup.position.x = 0.52 - ratio * 0.28;
    rig.forceBadge.updateText(force);

    // Black cord connects left pulley (-3.5) to dynamometer S-hook (cartX - 0.96)
    const leftEnd = -3.5;
    const rightEnd = cartX - 0.96;
    const len = Math.max(0.2, rightEnd - leftEnd);
    rig.parts.cord.position.x = (leftEnd + rightEnd) / 2;
    rig.cordMesh.scale.y = len;

    // Spin wheels & pulley
    const spin = progress * Math.PI * 10;
    rig.whiteSpool.rotation.y = spin;
    rig.bigWheel.rotation.y = spin;
    rig.crWheels.forEach((w) => { w.rotation.y = spin; });

    // 3D Force Vectors
    if (showVectors && force > 0.05) {
      rig.pullArrow.visible = true;
      rig.dragArrow.visible = true;
      rig.pullArrow.position.set(cartX - 0.7, 3.25, 0);
      rig.pullArrow.setLength(0.6 + force * 0.45, 0.25, 0.16);
      rig.dragArrow.position.set(cartX + 0.1, 1.1, 0);
      rig.dragArrow.setLength(0.6 + force * 0.45, 0.25, 0.16);
    } else {
      rig.pullArrow.visible = false;
      rig.dragArrow.visible = false;
    }
  }

  /* ---------- View Switching ---------- */
  function switchView(viewId) {
    if (!isViewUnlocked(viewId)) {
      const lockMsg = {
        '1b': 'Chưa hoàn thành 1A — Hãy lắp đúng 8 dụng cụ và bấm Nộp bài để mở khóa 1B!',
        '2a': 'Chưa hoàn thành 1B — Hãy đo và ghi số liệu cả Không nước và Ngập nước để mở khóa 2A!',
        '2b': 'Chưa hoàn thành 2A — Hãy đo và ghi đủ cả 3 tấm cản (Nhỏ, Vừa, To) để mở khóa 2B!'
      };
      showToast('error', lockMsg[viewId] || 'Hãy hoàn thành tab hiện tại trước!');
      return;
    }
    state.activeView = viewId;
    $$('.bar-tab').forEach((t) => {
      const act = t.dataset.view === viewId;
      t.classList.toggle('is-active', act);
      t.setAttribute('aria-selected', String(act));
    });
    ['1a', '1b', '2a', '2b'].forEach((v) => {
      $(`#overlay-${v}`).hidden = v !== viewId;
    });
    raceRig.root.visible = viewId === '2b' && state.s2b.mode === 'race';
    render1AVisibility();

    if (viewId === '1a') showToast('info', 'Kéo chuột để xoay 3D · Cuộn để phóng to/thu nhỏ · Lắp 8 dụng cụ rồi bấm Nộp bài');
    if (viewId === '1b') showToast('info', 'Bấm trực tiếp 3 nút trên hộp điều khiển 3D: Xanh = Chạy · Đỏ = Về đầu · Vàng = Đổ/Xả nước');
    if (viewId === '2a') showToast('info', 'Bấm hộp nút 3D: Vàng = Đổi tấm cản · Xanh = Chạy mô-tơ · Đỏ = Về đầu');
    if (viewId === '2b') showToast('info', 'Bấm hộp nút 3D: Vàng = Đổi vật cản / Đua 3D · Xanh = Chạy · Đỏ = Về đầu');
  }

  /* ---------- Station 1B, 2A & 2B (3D Control Box) ---------- */
  function press3DButton(key) {
    const btn = mainRig.ctrlButtons && mainRig.ctrlButtons[key];
    if (!btn) return;
    btn.position.y = 0.09;
    setTimeout(() => { btn.position.y = 0.15; }, 160);
  }

  function initStationControls() {
    function setS1WaterPercent(pct) {
      const w = Math.min(1, Math.max(0, pct / 100));
      state.s1.waterTarget = w;
      state.s1.env = w === 0 ? 'air' : 'water';
      state.s1.isRunning = false;
      state.s1.progress = 0;
      state.s1.currentForce = 0;
      $('#s1-water-slider').value = String(pct);
      $('#s1-water-pct').textContent = `${pct}%`;
      $('#s1-hud-force').textContent = '0.00 N';
      $('#btn-s1-record').disabled = true;
    }

    function resetS2A(areaKey) {
      state.s2a.areaKey = areaKey;
      state.s2a.progress = 0;
      state.s2a.elapsed = 0;
      state.s2a.isRunning = false;
      state.s2a.currentForce = 0;
      $$('[data-area]').forEach((b) => b.classList.toggle('is-active', b.dataset.area === areaKey));
      $('#s2a-hud-force').textContent = '0.00 N';
      $('#s2a-hud-time').textContent = '0.0 s';
      $('#btn-s2a-record').disabled = true;
    }

    function resetS2B(mode) {
      state.s2b.mode = mode;
      state.s2b.isRunning = false;
      state.s2b.elapsed = 0;
      state.s2b.progressFlat = 0;
      state.s2b.progressStream = 0;
      state.s2b.currentForce = 0;
      raceRig.root.visible = mode === 'race';
      $$('[data-shape]').forEach((b) => b.classList.toggle('is-active', b.dataset.shape === mode));
      $('#s2b-hud-force').textContent = mode === 'race' ? '—' : '0.00 N';
      $('#s2b-hud-time').textContent = '0.0 s';
      $('#btn-s2b-record').disabled = true;
    }

    function checkStation2Done() {
      const aDone = state.s2a.recorded.small !== null && state.s2a.recorded.medium !== null && state.s2a.recorded.large !== null;
      const bDone = state.s2b.recorded.flat !== null && state.s2b.recorded.streamlined !== null;
      if (aDone && !state.station2ADone) {
        state.station2ADone = true;
        updateNavLocks();
      }
      if (aDone && bDone) {
        state.station2Done = true;
        updateProgressUI();
      }
    }

    // Direct 3D Control Box Clicking across 1B, 2A, 2B
    renderer.domElement.addEventListener('pointerdown', (e) => {
      if (!['1b', '2a', '2b'].includes(state.activeView) || e.button > 0) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const btns = Object.values(mainRig.ctrlButtons);
      const hits = raycaster.intersectObjects(btns, false);
      if (hits.length === 0) return;

      const action = hits[0].object.userData.ctrlAction;
      press3DButton(action);

      if (state.activeView === '1b') {
        if (action === 'green') {
          if (state.s1.progress >= 0.99) state.s1.progress = 0;
          state.s1.isRunning = true;
          $('#btn-s1-record').disabled = true;
          showToast('info', 'Đã bấm nút Xanh: Mô-tơ đang kéo xe...');
        } else if (action === 'red') {
          state.s1.isRunning = false;
          state.s1.progress = 0;
          state.s1.currentForce = 0;
          $('#s1-hud-force').textContent = '0.00 N';
          $('#btn-s1-record').disabled = true;
          showToast('info', 'Đã bấm nút Đỏ: Đưa xe về vị trí ban đầu.');
        } else if (action === 'yellow') {
          const nextPct = state.s1.waterTarget === 0 ? 50 : (state.s1.waterTarget < 0.99 ? 100 : 0);
          setS1WaterPercent(nextPct);
          showToast('info', nextPct === 0 ? 'Nút Vàng: Xả hết nước (0%)' : `Nút Vàng: Mực nước ${nextPct}%`);
        }
      } else if (state.activeView === '2a') {
        if (action === 'green') {
          if (state.s2a.progress >= 0.99) { state.s2a.progress = 0; state.s2a.elapsed = 0; }
          state.s2a.isRunning = true;
          $('#btn-s2a-record').disabled = true;
          showToast('info', `Nút Xanh: Đang kéo tấm ${S2A_CONFIG[state.s2a.areaKey].label}...`);
        } else if (action === 'red') {
          resetS2A(state.s2a.areaKey);
          showToast('info', 'Nút Đỏ: Đưa xe về vị trí ban đầu.');
        } else if (action === 'yellow') {
          const order = ['small', 'medium', 'large'];
          const nextKey = order[(order.indexOf(state.s2a.areaKey) + 1) % order.length];
          resetS2A(nextKey);
          const cfg = S2A_CONFIG[nextKey];
          showToast('info', `Nút Vàng: Đổi sang tấm ${cfg.label} (${cfg.area} cm²)`);
        }
      } else if (state.activeView === '2b') {
        if (action === 'green') {
          if (state.s2b.progressFlat >= 0.99 || state.s2b.progressStream >= 0.99) {
            state.s2b.elapsed = 0; state.s2b.progressFlat = 0; state.s2b.progressStream = 0;
          }
          state.s2b.isRunning = true;
          $('#btn-s2b-record').disabled = true;
          showToast('info', state.s2b.mode === 'race' ? 'Nút Xanh: Xuất phát đua song song 3D!' : `Nút Xanh: Đang kéo ${S2B_CONFIG[state.s2b.mode].label}...`);
        } else if (action === 'red') {
          resetS2B(state.s2b.mode);
          showToast('info', 'Nút Đỏ: Đưa xe về vị trí ban đầu.');
        } else if (action === 'yellow') {
          const order = ['flat', 'streamlined', 'race'];
          const nextMode = order[(order.indexOf(state.s2b.mode) + 1) % order.length];
          resetS2B(nextMode);
          showToast('info', `Nút Vàng: Đổi sang ${S2B_CONFIG[nextMode].label}`);
        }
      }
    });

    $('#s1-water-slider').addEventListener('input', (e) => {
      setS1WaterPercent(Number(e.target.value));
    });

    $$('[data-area]').forEach((btn) => {
      btn.addEventListener('click', () => {
        resetS2A(btn.dataset.area);
        const cfg = S2A_CONFIG[btn.dataset.area];
        showToast('info', `Đã chọn tấm cản ${cfg.label} (${cfg.area} cm²) — Bấm nút Xanh trên hộp 3D để chạy`);
      });
    });

    $$('[data-shape]').forEach((btn) => {
      btn.addEventListener('click', () => {
        resetS2B(btn.dataset.shape);
        showToast('info', `Đã chọn ${S2B_CONFIG[btn.dataset.shape].label} — Bấm nút Xanh trên hộp 3D để chạy`);
      });
    });

    // Hover cursor feedback over 3D control box buttons in 1B, 2A, 2B
    renderer.domElement.addEventListener('pointermove', (e) => {
      if (!['1b', '2a', '2b'].includes(state.activeView)) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(Object.values(mainRig.ctrlButtons), false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    });

    $('#s1-show-vectors').addEventListener('change', (e) => { state.s1.showVectors = e.target.checked; });
    $('#btn-s1-record').addEventListener('click', () => {
      const cfg = getS1Config(state.s1.waterTarget);
      const slot = state.s1.waterTarget === 0 ? 'air' : 'water';
      state.s1.recorded[slot] = cfg.force;
      $(`#s1-data-${slot}`).textContent = formatForce(cfg.force);
      if (state.s1.recorded.air !== null && state.s1.recorded.water !== null) {
        state.station1Done = true;
        updateProgressUI();
        updateNavLocks();
        showToast('success', `Đã ghi ${cfg.shortLabel}: ${formatForce(cfg.force)} — Đã mở khóa Tab 2A!`);
      } else {
        showToast('success', `Đã ghi ${cfg.shortLabel}: ${formatForce(cfg.force)}`);
      }
    });

    // 2A Record
    $('#btn-s2a-record').addEventListener('click', () => {
      const k = state.s2a.areaKey; const cfg = S2A_CONFIG[k];
      state.s2a.recorded[k] = { force: cfg.force, time: cfg.duration };
      $(`#s2a-rec-${k}`).textContent = `${cfg.force.toFixed(2)}N · ${cfg.duration.toFixed(1)}s`;
      const wasDone = state.station2ADone;
      checkStation2Done();
      if (!wasDone && state.station2ADone) {
        showToast('success', `Đã lưu tấm ${cfg.label} — Đã mở khóa Tab 2B!`);
      } else {
        showToast('success', `Đã lưu tấm ${cfg.label}: ${formatForce(cfg.force)} / ${cfg.duration.toFixed(1)} s`);
      }
    });

    // 2B Record
    $('#btn-s2b-record').addEventListener('click', () => {
      if (state.s2b.mode === 'race') {
        state.s2b.recorded.flat = { force: 1.85, time: 4.8 };
        state.s2b.recorded.streamlined = { force: 0.65, time: 2.1 };
        $('#s2b-rec-flat').textContent = '1.85N · 4.8s'; $('#s2b-rec-streamlined').textContent = '0.65N · 2.1s';
      } else {
        const k = state.s2b.mode; const cfg = S2B_CONFIG[k];
        state.s2b.recorded[k] = { force: cfg.force, time: cfg.duration };
        $(`#s2b-rec-${k}`).textContent = `${cfg.force.toFixed(2)}N · ${cfg.duration.toFixed(1)}s`;
      }
      checkStation2Done();
      showToast('success', 'Đã lưu số liệu Trạm 2B!');
    });
  }

  /* ---------- Modals & Forms ---------- */
  function openModal(id) { $(`#${id}`).hidden = false; }
  function closeModal(id) { $(`#${id}`).hidden = true; }

  function openCertificateModal() {
    const fmtF = (v) => (v !== null ? formatForce(v) : '—');
    const fmtObj = (o) => (o ? `${o.force.toFixed(2)}N / ${o.time.toFixed(1)}s` : '—');
    $('#cert-summary-grid').innerHTML = `
      <div class="cert-stat"><div class="cert-stat-label">Trạm 1</div>Chưa nước: ${fmtF(state.s1.recorded.air)}<br>Đổ nước: ${fmtF(state.s1.recorded.water)}</div>
      <div class="cert-stat"><div class="cert-stat-label">Trạm 2A</div>Nhỏ: ${fmtObj(state.s2a.recorded.small)}<br>Vừa: ${fmtObj(state.s2a.recorded.medium)}<br>Lớn: ${fmtObj(state.s2a.recorded.large)}</div>
      <div class="cert-stat"><div class="cert-stat-label">Trạm 2B</div>Mặt dẹt: ${fmtObj(state.s2b.recorded.flat)}<br>Thuôn gọn: ${fmtObj(state.s2b.recorded.streamlined)}</div>
    `;
    openModal('certificate-modal');
  }

  function initModals() {
    $('#btn-reset-all').addEventListener('click', () => openModal('reset-modal'));
    $('#btn-print-cert').addEventListener('click', () => window.print());

    $$('[data-close-modal]').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.closeModal)));
    $$('.modal-backdrop').forEach((bd) => bd.addEventListener('click', (e) => { if (e.target === bd) bd.hidden = true; }));

    $('#btn-confirm-reset').addEventListener('click', () => {
      closeModal('reset-modal');
      state = createInitialState();
      hintGroup.visible = false;
      $('#btn-hint-1a').hidden = true;
      $('#btn-goto-s1-b').hidden = true;
      $('#s1-water-slider').value = '0'; $('#s1-water-pct').textContent = '0%';
      $('#s1-hud-force').textContent = '0.00 N';
      $$('[data-area]').forEach((b) => b.classList.toggle('is-active', b.dataset.area === 'small'));
      $('#s2a-hud-force').textContent = '0.00 N'; $('#s2a-hud-time').textContent = '0.0 s';
      $$('[data-shape]').forEach((b) => b.classList.toggle('is-active', b.dataset.shape === 'flat'));
      $('#s2b-hud-force').textContent = '0.00 N'; $('#s2b-hud-time').textContent = '0.0 s';
      $('#s1-data-air').textContent = '—'; $('#s1-data-water').textContent = '—';
      $('#s2a-rec-small').textContent = '—'; $('#s2a-rec-medium').textContent = '—'; $('#s2a-rec-large').textContent = '—';
      $('#s2b-rec-flat').textContent = '—'; $('#s2b-rec-streamlined').textContent = '—';
      updateProgressUI(); render1AVisibility(); switchView('1a');
    });
  }

  /* ---------- Main Render Loop ---------- */
  let lastT = performance.now();
  function animate(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (state.activeView === '1a') {
      mainRig.waterMesh.visible = false;
      mainRig.pullArrow.visible = false;
      mainRig.dragArrow.visible = false;
      const cPlaced = state.assembly.placed.cord;
      if (cPlaced) mainRig.cordMesh.scale.y = 6.5;
    } else if (state.activeView === '1b') {
      const targetW = state.s1.waterTarget;
      state.s1.waterLevel += (targetW - state.s1.waterLevel) * Math.min(1, dt * 4);
      if (state.s1.isRunning) {
        const cfg = getS1Config(targetW);
        state.s1.progress = Math.min(1, state.s1.progress + dt / cfg.duration);
        state.s1.currentForce = cfg.force + Math.sin(now * 0.015) * 0.015;
        $('#s1-hud-force').textContent = formatForce(state.s1.currentForce);
        if (state.s1.progress >= 1) {
          state.s1.isRunning = false; state.s1.currentForce = cfg.force;
          $('#s1-hud-force').textContent = formatForce(cfg.force);
          $('#btn-s1-record').disabled = false;
          showToast('success', `${cfg.shortLabel}: ${formatForce(cfg.force)} — bấm "Ghi số liệu"`);
        }
      }
      updateRigKinematics(mainRig, state.s1.progress, state.s1.currentForce, state.s1.waterLevel, state.s1.showVectors, 'plate', 1);
    } else if (state.activeView === '2a') {
      const cfg = S2A_CONFIG[state.s2a.areaKey];
      if (state.s2a.isRunning) {
        state.s2a.elapsed += dt;
        state.s2a.progress = Math.min(1, state.s2a.elapsed / cfg.duration);
        state.s2a.currentForce = cfg.force + Math.sin(now * 0.015) * 0.02;
        $('#s2a-hud-force').textContent = formatForce(state.s2a.currentForce);
        $('#s2a-hud-time').textContent = `${state.s2a.elapsed.toFixed(1)} s`;
        if (state.s2a.progress >= 1) {
          state.s2a.isRunning = false; state.s2a.elapsed = cfg.duration; state.s2a.currentForce = cfg.force;
          $('#s2a-hud-force').textContent = formatForce(cfg.force); $('#s2a-hud-time').textContent = `${cfg.duration.toFixed(1)} s`;
          $('#btn-s2a-record').disabled = false;
          showToast('success', `Tấm ${cfg.label}: ${formatForce(cfg.force)} · ${cfg.duration.toFixed(1)} s`);
        }
      }
      updateRigKinematics(mainRig, state.s2a.progress, state.s2a.currentForce, 1, true, 'plate', cfg.scaleY);
    } else if (state.activeView === '2b') {
      const mode = state.s2b.mode;
      if (state.s2b.isRunning) {
        state.s2b.elapsed += dt;
        if (mode === 'flat' || mode === 'race') state.s2b.progressFlat = Math.min(1, state.s2b.elapsed / 4.8);
        if (mode === 'streamlined' || mode === 'race') state.s2b.progressStream = Math.min(1, state.s2b.elapsed / 2.1);
        if (mode === 'flat') {
          state.s2b.currentForce = 1.85 + Math.sin(now * 0.015) * 0.02;
          if (state.s2b.progressFlat >= 1) {
            state.s2b.isRunning = false; state.s2b.elapsed = 4.8; state.s2b.currentForce = 1.85;
            $('#btn-s2b-record').disabled = false;
          }
        } else if (mode === 'streamlined') {
          state.s2b.currentForce = 0.65 + Math.sin(now * 0.015) * 0.015;
          if (state.s2b.progressStream >= 1) {
            state.s2b.isRunning = false; state.s2b.elapsed = 2.1; state.s2b.currentForce = 0.65;
            $('#btn-s2b-record').disabled = false;
          }
        } else if (mode === 'race' && state.s2b.progressFlat >= 1 && state.s2b.progressStream >= 1) {
          state.s2b.isRunning = false; state.s2b.elapsed = 4.8;
          $('#btn-s2b-record').disabled = false;
          showToast('success', 'Tia Chớp (2.1 s) về đích nhanh hơn hẳn Bắp Cải (4.8 s)!');
        }
        $('#s2b-hud-force').textContent = mode === 'race' ? '1.85 vs 0.65 N' : formatForce(state.s2b.currentForce);
        $('#s2b-hud-time').textContent = `${state.s2b.elapsed.toFixed(1)} s`;
      }
      if (mode === 'race') {
        updateRigKinematics(mainRig, state.s2b.progressFlat, state.s2b.progressFlat > 0 ? 1.85 : 0, 1, true, 'flat', 1);
        updateRigKinematics(raceRig, state.s2b.progressStream, state.s2b.progressStream > 0 ? 0.65 : 0, 1, true, 'streamlined', 1);
      } else {
        const isFlat = mode === 'flat';
        updateRigKinematics(mainRig, isFlat ? state.s2b.progressFlat : state.s2b.progressStream, state.s2b.currentForce, 1, true, isFlat ? 'flat' : 'streamlined', 1);
      }
    }

    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });

  function init() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    $$('.bar-tab').forEach((btn) => btn.addEventListener('click', () => switchView(btn.dataset.view)));
    $$('.cam-btn').forEach((btn) => btn.addEventListener('click', () => setCameraPreset(btn.dataset.cam)));

    init1AAssembly();
    initStationControls();
    initModals();
    render1AVisibility();
    updateProgressUI();
    switchView('1a');
    requestAnimationFrame(animate);
  }

  init();
})();
