import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';
import { soundFX } from './audio.js';

let sharedLjAssets = null;

/**
 * 共有 BufferGeometry & MeshToonMaterial インスタンス（一度だけ生成して再利用）
 */
function getSharedLjAssets() {
  if (sharedLjAssets) return sharedLjAssets;

  sharedLjAssets = {
    geo: {
      skyDome: new THREE.SphereGeometry(260, 20, 14),
      grassGround: new THREE.PlaneGeometry(340, 160),
      trackSlab: new THREE.BoxGeometry(36, 0.36, 6.2),
      trackLaneLine: new THREE.PlaneGeometry(35.2, 0.14),
      runwayChevron: new THREE.ConeGeometry(0.45, 1.0, 3),
      startBlock: new THREE.BoxGeometry(0.75, 0.32, 0.55),
      takeoffBoard: new THREE.BoxGeometry(1.15, 0.4, 6.45),
      takeoffStripe: new THREE.BoxGeometry(0.38, 0.43, 6.5),
      foulLineBar: new THREE.BoxGeometry(0.26, 0.44, 6.55),
      sandpitBed: new THREE.BoxGeometry(62, 0.34, 6.8),
      sandpitRim: new THREE.BoxGeometry(62.8, 0.42, 0.46),
      cloudPitBed: new THREE.BoxGeometry(82, 0.38, 7.6),
      cloudPuff: new THREE.SphereGeometry(2.1, 10, 8),
      hillDome: new THREE.SphereGeometry(14, 14, 10),
      treeTrunk: new THREE.CylinderGeometry(0.42, 0.56, 3.2, 7),
      treeCrown: new THREE.SphereGeometry(1.9, 10, 8),
      bleacherStep: new THREE.BoxGeometry(22, 0.9, 1.4),
      flagPole: new THREE.CylinderGeometry(0.08, 0.1, 3.8, 6),
      flagCloth: new THREE.PlaneGeometry(1.45, 0.85),
      markerBoardPost: new THREE.CylinderGeometry(0.09, 0.11, 2.5, 6),
      markerStripe: new THREE.PlaneGeometry(0.28, 6.5),
      landingFlagPole: new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6),
      landingFlagCloth: new THREE.ConeGeometry(0.65, 1.4, 3),
      dustSphere: new THREE.SphereGeometry(0.32, 7, 6),
      sparkBox: new THREE.BoxGeometry(0.22, 0.22, 0.58),
      trailRing: new THREE.TorusGeometry(0.45, 0.11, 6, 12)
    },
    mat: {
      grass: createToonMaterial(0x69d84b),
      grassDark: createToonMaterial(0x4fc040),
      trackRed: createToonMaterial(0xe86842),
      trackStripe: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      chevronGold: new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.85 }),
      startBlockBlue: createToonMaterial(0x3a8fff),
      takeoffWhite: createToonMaterial(0xffffff),
      takeoffGold: createToonMaterial(0xffd23f),
      foulRed: createToonMaterial(0xff4258),
      sandGold: createToonMaterial(0xf8d97c),
      sandRimWood: createToonMaterial(0xc88b4b),
      cloudWhite: createToonMaterial(0xffffff),
      cloudMint: createToonMaterial(0xc8f6ff),
      cloudPink: createToonMaterial(0xffd4eb),
      hillFar: createToonMaterial(0x52c46a),
      hillNear: createToonMaterial(0x42b058),
      trunk: createToonMaterial(0x9b653c),
      leafA: createToonMaterial(0x46c246),
      leafB: createToonMaterial(0x7be052),
      bleacherA: createToonMaterial(0xfff6e0),
      bleacherB: createToonMaterial(0xffb866),
      poleWhite: createToonMaterial(0xffffff),
      flagColors: [
        createToonMaterial(0xff5e8c),
        createToonMaterial(0xffc933),
        createToonMaterial(0x3fc1ff),
        createToonMaterial(0x70e045)
      ],
      playerFlag: createToonMaterial(0xffd426),
      rivalFlag: createToonMaterial(0xff6aa8),
      dustWhite: createToonMaterial(0xfff8ea),
      sandSplash: createToonMaterial(0xf5cf6e),
      sparkGold: new THREE.MeshBasicMaterial({ color: 0xffe852 }),
      sparkWhite: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      sparkRainbow: [
        new THREE.MeshBasicMaterial({ color: 0xff5e99 }),
        new THREE.MeshBasicMaterial({ color: 0xffd23f }),
        new THREE.MeshBasicMaterial({ color: 0x45e0ff }),
        new THREE.MeshBasicMaterial({ color: 0x7bff6b })
      ],
      stripeGold: new THREE.MeshBasicMaterial({ color: 0xffe04a })
    }
  };

  return sharedLjAssets;
}

/**
 * 距離標識看板テクスチャ（10m / 20m / 30m / 50m / 80m / 100m / 120m）
 */
function createDistanceSignTexture(label, accent = '#ff6b35') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 128);
  // 太黒枠カートゥーンプレート
  ctx.fillStyle = '#fffdf4';
  ctx.strokeStyle = '#18151f';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.roundRect(10, 14, 236, 100, 24);
  ctx.fill();
  ctx.stroke();

  // 上部アクセント帯
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(18, 22, 220, 22, 12);
  ctx.fill();

  // メイン数字テキスト
  ctx.font = '900 58px Fredoka, "M PLUS Rounded 1c", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 11;
  ctx.strokeStyle = '#18151f';
  ctx.strokeText(label, 128, 76);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 128, 76);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDome(geo) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#4ebeff') },
      uMidColor: { value: new THREE.Color('#bff0ff') },
      uBottomColor: { value: new THREE.Color('#fff5cf') }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(uBottomColor, uMidColor, smoothstep(-0.08, 0.25, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * シード付き乱数（オンライン1v1でベスト角度を公平に同期）
 */
function createSeededRng(seedInput = 12345) {
  let a = (Number(seedInput) || 12345) >>> 0;
  return function nextRand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * ベスト角度を 35°, 45°, 50° のいずれか ±2° でランダム決定
 */
function pickBestAngle(seedInput) {
  const rng = createSeededRng(seedInput);
  const bases = [35, 45, 50];
  const base = bases[Math.floor(rng() * bases.length)];
  const offset = Math.round((rng() * 4 - 2)); // -2 .. +2
  return THREE.MathUtils.clamp(base + offset, 33, 52);
}

// --- Web Audio API 専用効果音（src/audio.js 未改変） ---
function playFootTapSfx(isLeft, speedNorm) {
  if (soundFX.bgmMuted) return;
  soundFX.ensureContext();
  const ctx = soundFX.ctx;
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  const base = (isLeft ? 210 : 255) + speedNorm * 140;
  osc.frequency.setValueAtTime(base, now);
  osc.frequency.exponentialRampToValueAtTime(base * 0.55, now + 0.055);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.065);
}

function playStumbleSfx() {
  if (soundFX.bgmMuted) return;
  soundFX.ensureContext();
  const ctx = soundFX.ctx;
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.linearRampToValueAtTime(95, now + 0.14);
  gain.gain.setValueAtTime(0.13, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

function playTakeoffSfx(kind) {
  if (soundFX.bgmMuted) return;
  soundFX.ensureContext();
  const ctx = soundFX.ctx;
  if (!ctx) return;
  const now = ctx.currentTime;

  if (kind === 'foul') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(110, now + 0.28);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
    return;
  }

  const notes = kind === 'perfect' ? [523.25, 659.25, 783.99, 1046.5] : [440, 587.33];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const t = now + idx * 0.045;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.13, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  });
}

function playLaunchWhooshSfx(isBest, isBellyFlop) {
  if (soundFX.bgmMuted) return;
  soundFX.ensureContext();
  const ctx = soundFX.ctx;
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  if (isBellyFlop) {
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.25);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
    return;
  }
  osc.type = 'sine';
  osc.frequency.setValueAtTime(isBest ? 360 : 260, now);
  osc.frequency.exponentialRampToValueAtTime(isBest ? 1280 : 690, now + 0.34);
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.4);
}

function playLandingThudSfx(meters) {
  if (soundFX.bgmMuted) return;
  soundFX.ensureContext();
  const ctx = soundFX.ctx;
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
  gain.gain.setValueAtTime(0.24, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.24);

  if (meters >= 65) {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      const cOsc = ctx.createOscillator();
      const cGain = ctx.createGain();
      cOsc.type = 'triangle';
      const t = now + 0.08 + idx * 0.06;
      cOsc.frequency.setValueAtTime(f, t);
      cGain.gain.setValueAtTime(0.11, t);
      cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      cOsc.connect(cGain);
      cGain.connect(ctx.destination);
      cOsc.start(t);
      cOsc.stop(t + 0.45);
    });
  }
}

/**
 * コース11：スーパーうさぎ大ジャンプ（ビシバシ風 2.5D サイドビュー幅跳び）
 */
export function buildCourse11World(scene) {
  const shared = getSharedLjAssets();
  const courseRoot = new THREE.Group();
  courseRoot.userData.ignoreCameraCollision = true;
  scene.add(courseRoot);

  scene.fog = new THREE.FogExp2(0xdff5ff, 0.0032);
  courseRoot.add(createSkyDome(shared.geo.skyDome));

  // 爽やかな屋外陸上スタジアムライティング
  const hemi = new THREE.HemisphereLight(0xf6fdff, 0x8be268, 1.25);
  hemi.position.set(0, 80, 0);
  courseRoot.add(hemi);

  const sun = new THREE.DirectionalLight(0xfffbe8, 1.55);
  sun.position.set(16, 38, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 180;
  sun.shadow.camera.left = -45;
  sun.shadow.camera.right = 125;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -20;
  sun.shadow.bias = -0.0005;
  courseRoot.add(sun);
  courseRoot.add(sun.target);

  // --- 芝生フィールド ---
  const grass = new THREE.Mesh(shared.geo.grassGround, shared.mat.grass);
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(52, -0.05, 0);
  grass.receiveShadow = true;
  courseRoot.add(grass);

  // --- 助走路（x: -36 .. 0.0） ---
  const track = createToonMesh(shared.geo.trackSlab, shared.mat.trackRed, {
    outline: 0.04,
    receiveShadow: true,
    castShadow: false
  });
  track.position.set(-18, -0.14, 0);
  courseRoot.add(track);

  for (const lz of [-2.55, 0, 2.55]) {
    const lane = new THREE.Mesh(shared.geo.trackLaneLine, shared.mat.trackStripe);
    lane.rotation.x = -Math.PI / 2;
    lane.position.set(-18, 0.055, lz);
    courseRoot.add(lane);
  }

  // 助走方向の矢印シェブロン（左→右）
  for (let cx = -21; cx <= -3; cx += 4.5) {
    const chev = new THREE.Mesh(shared.geo.runwayChevron, shared.mat.chevronGold);
    chev.rotation.z = -Math.PI / 2;
    chev.rotation.x = Math.PI / 2;
    chev.scale.set(1.2, 1.4, 0.25);
    chev.position.set(cx, 0.065, 0);
    courseRoot.add(chev);
  }

  // スターティングブロック
  const startBlock = createToonMesh(shared.geo.startBlock, shared.mat.startBlockBlue, {
    outline: 0.03,
    castShadow: false
  });
  startBlock.position.set(-25.1, 0.14, 0);
  courseRoot.add(startBlock);

  // --- 踏切ライン（x = 0.0） ---
  const takeoffGroup = new THREE.Group();
  const board = createToonMesh(shared.geo.takeoffBoard, shared.mat.takeoffWhite, {
    outline: 0.03,
    castShadow: false
  });
  board.position.set(0, -0.11, 0);
  takeoffGroup.add(board);

  const goldGlowStripe = new THREE.Mesh(shared.geo.takeoffStripe, shared.mat.takeoffGold);
  goldGlowStripe.position.set(-0.22, -0.09, 0);
  takeoffGroup.add(goldGlowStripe);

  const foulBar = new THREE.Mesh(shared.geo.foulLineBar, shared.mat.foulRed);
  foulBar.position.set(0.45, -0.08, 0);
  takeoffGroup.add(foulBar);

  // 踏切ラインのサイドフラッグ（一目で「ここが踏切線！」と分かる目印）
  for (const sideZ of [-3.55, 3.55]) {
    const post = createToonMesh(shared.geo.flagPole, shared.mat.poleWhite, {
      outline: 0.025,
      castShadow: false
    });
    post.position.set(0, 1.85, sideZ);
    takeoffGroup.add(post);

    const cloth = new THREE.Mesh(shared.geo.flagCloth, shared.mat.takeoffGold);
    cloth.position.set(0.75, 3.2, sideZ);
    cloth.material.side = THREE.DoubleSide;
    takeoffGroup.add(cloth);
  }
  courseRoot.add(takeoffGroup);

  // --- 巨大サンドピット（x: 0.6 .. 62.6） ---
  const sandpit = createToonMesh(shared.geo.sandpitBed, shared.mat.sandGold, {
    outline: 0.04,
    castShadow: false,
    receiveShadow: true
  });
  sandpit.position.set(31.6, -0.12, 0);
  courseRoot.add(sandpit);

  for (const rz of [-3.5, 3.5]) {
    const rim = createToonMesh(shared.geo.sandpitRim, shared.mat.sandRimWood, {
      outline: 0.03,
      castShadow: false
    });
    rim.position.set(31.6, -0.04, rz);
    courseRoot.add(rim);
  }

  // --- 雲のスーパー着地ゾーン（x: 62.5 .. 144.5） ---
  const cloudPit = createToonMesh(shared.geo.cloudPitBed, shared.mat.cloudWhite, {
    outline: 0.04,
    castShadow: false
  });
  cloudPit.position.set(103.5, -0.1, 0);
  courseRoot.add(cloudPit);

  const cloudMatCycle = [shared.mat.cloudWhite, shared.mat.cloudMint, shared.mat.cloudPink];
  for (let i = 0; i < 24; i++) {
    const puff = createToonMesh(shared.geo.cloudPuff, cloudMatCycle[i % 3], {
      outline: 0.05,
      castShadow: false
    });
    const cx = 63 + i * 3.45;
    const cz = (i % 2 === 0 ? -3.6 : 3.2) + (i % 3 === 0 ? -1.1 : 0.4);
    puff.position.set(cx, 0.05 + (i % 2) * 0.25, cz);
    puff.scale.set(1.1 + (i % 3) * 0.25, 0.52, 0.9);
    courseRoot.add(puff);
  }

  // --- 距離マーカー看板＆地面ライン（10m, 20m, 30m, 50m, 80m, 100m, 120m） ---
  const markers = [
    { dist: 10, accent: '#4db8ff' },
    { dist: 20, accent: '#4dd482' },
    { dist: 30, accent: '#ffc933' },
    { dist: 50, accent: '#ff8a33' },
    { dist: 80, accent: '#ff5290' },
    { dist: 100, accent: '#9d5cff' },
    { dist: 120, accent: '#ff3b5c' }
  ];
  const signTextures = [];
  markers.forEach(({ dist, accent }) => {
    // 地面の目盛り線
    const line = new THREE.Mesh(shared.geo.markerStripe, shared.mat.stripeGold);
    line.rotation.x = -Math.PI / 2;
    line.position.set(dist, 0.11, 0);
    courseRoot.add(line);

    // 後ろ側（奥 z = -4.2）に立つ大きなカートゥーン看板
    const post = createToonMesh(shared.geo.markerBoardPost, shared.mat.poleWhite, {
      outline: 0.025,
      castShadow: false
    });
    post.position.set(dist, 1.25, -4.35);
    courseRoot.add(post);

    const label = dist >= 100 ? `${dist}m+` : `${dist}m`;
    const tex = createDistanceSignTexture(label, accent);
    signTextures.push(tex);
    const signMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), signMat);
    sign.position.set(dist, 3.05, -4.35);
    courseRoot.add(sign);
  });

  // --- 背景の森の丘・木・観客スタンド・旗 ---
  for (let i = 0; i < 12; i++) {
    const hill = new THREE.Mesh(
      shared.geo.hillDome,
      i % 2 === 0 ? shared.mat.hillFar : shared.mat.hillNear
    );
    hill.position.set(-28 + i * 16, -5.5, -24 - (i % 3) * 6);
    hill.scale.set(1.4 + (i % 2) * 0.45, 0.65 + (i % 3) * 0.22, 0.75);
    courseRoot.add(hill);
  }

  for (let i = 0; i < 24; i++) {
    const tx = -30 + i * 7.2;
    const tz = -10.5 - (i % 3) * 2.8;
    const trunk = createToonMesh(shared.geo.treeTrunk, shared.mat.trunk, {
      outline: 0.04,
      castShadow: false
    });
    trunk.position.set(tx, 1.5, tz);
    courseRoot.add(trunk);

    const crown = createToonMesh(
      shared.geo.treeCrown,
      i % 2 === 0 ? shared.mat.leafA : shared.mat.leafB,
      { outline: 0.06, castShadow: false }
    );
    crown.position.set(tx, 4.1 + (i % 2) * 0.35, tz);
    crown.scale.setScalar(0.95 + (i % 3) * 0.22);
    courseRoot.add(crown);
  }

  // カラフル応援フラッグ
  const buntingFlags = [];
  for (let x = -22; x <= 122; x += 12) {
    const pole = createToonMesh(shared.geo.flagPole, shared.mat.poleWhite, {
      outline: 0.025,
      castShadow: false
    });
    pole.position.set(x, 1.8, -7.2);
    courseRoot.add(pole);

    const mat = shared.mat.flagColors[Math.abs(Math.round(x / 12)) % shared.mat.flagColors.length];
    const cloth = new THREE.Mesh(shared.geo.flagCloth, mat);
    cloth.position.set(x + 0.72, 3.25, -7.2);
    cloth.material.side = THREE.DoubleSide;
    courseRoot.add(cloth);
    buntingFlags.push({ mesh: cloth, phase: x * 0.31 });
  }

  // 踏切エリア後ろの観客スタンド
  for (let step = 0; step < 3; step++) {
    const bench = createToonMesh(
      shared.geo.bleacherStep,
      step % 2 === 0 ? shared.mat.bleacherA : shared.mat.bleacherB,
      { outline: 0.035, castShadow: false }
    );
    bench.position.set(-10, 0.45 + step * 0.9, -9.0 - step * 1.45);
    courseRoot.add(bench);
  }

  // --- 着地記録フラグ（プレイヤー用・ライバル用） ---
  const playerFlagGroup = new THREE.Group();
  const pPole = createToonMesh(shared.geo.landingFlagPole, shared.mat.poleWhite, {
    outline: 0.02,
    castShadow: false
  });
  pPole.position.set(0, 1.6, 0);
  playerFlagGroup.add(pPole);
  const pCloth = createToonMesh(shared.geo.landingFlagCloth, shared.mat.playerFlag, {
    outline: 0.02,
    castShadow: false
  });
  pCloth.rotation.z = -Math.PI / 2;
  pCloth.position.set(0.7, 2.75, 0);
  playerFlagGroup.add(pCloth);
  playerFlagGroup.visible = false;
  courseRoot.add(playerFlagGroup);

  const rivalFlagGroup = new THREE.Group();
  const rPole = createToonMesh(shared.geo.landingFlagPole, shared.mat.poleWhite, {
    outline: 0.02,
    castShadow: false
  });
  rPole.position.set(0, 1.6, 0);
  rivalFlagGroup.add(rPole);
  const rCloth = createToonMesh(shared.geo.landingFlagCloth, shared.mat.rivalFlag, {
    outline: 0.02,
    castShadow: false
  });
  rCloth.rotation.z = -Math.PI / 2;
  rCloth.position.set(0.7, 2.75, 0);
  rivalFlagGroup.add(rCloth);
  rivalFlagGroup.visible = false;
  courseRoot.add(rivalFlagGroup);

  // --- 軽量エフェクトプール（土煙・砂飛沫・金スパーク・BEST虹リング） ---
  const DUST_POOL = 28;
  const dusts = [];
  for (let i = 0; i < DUST_POOL; i++) {
    const mesh = new THREE.Mesh(shared.geo.dustSphere, shared.mat.dustWhite);
    mesh.visible = false;
    courseRoot.add(mesh);
    dusts.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 0.45 });
  }
  let dustIdx = 0;

  function spawnDustPuff(x, y, z, mat, count = 3, power = 1.0) {
    for (let i = 0; i < count; i++) {
      const d = dusts[dustIdx];
      dustIdx = (dustIdx + 1) % DUST_POOL;
      d.mesh.material = mat;
      d.mesh.visible = true;
      d.mesh.position.set(x + (Math.random() - 0.5) * 0.6, y + 0.12, z + (Math.random() - 0.5) * 0.6);
      d.mesh.scale.setScalar((0.75 + Math.random() * 0.55) * power);
      d.vel.set(
        (-1.4 - Math.random() * 2.2) * power,
        (1.0 + Math.random() * 2.4) * power,
        (Math.random() - 0.5) * 1.6 * power
      );
      d.life = 0;
      d.maxLife = 0.36 + Math.random() * 0.25;
    }
  }

  const SPARK_POOL = 26;
  const sparks = [];
  for (let i = 0; i < SPARK_POOL; i++) {
    const mesh = new THREE.Mesh(
      shared.geo.sparkBox,
      i % 2 === 0 ? shared.mat.sparkGold : shared.mat.sparkWhite
    );
    mesh.visible = false;
    courseRoot.add(mesh);
    sparks.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 0.5 });
  }
  let sparkIdx = 0;

  function spawnSparkBurst(x, y, count = 16) {
    for (let i = 0; i < count; i++) {
      const s = sparks[sparkIdx];
      sparkIdx = (sparkIdx + 1) % SPARK_POOL;
      s.mesh.visible = true;
      s.mesh.position.set(x, y + 0.35, 0);
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 4 + Math.random() * 7;
      s.vel.set(Math.cos(ang) * spd, Math.abs(Math.sin(ang)) * spd + 2.2, (Math.random() - 0.5) * 2.5);
      s.life = 0;
      s.maxLife = 0.38 + Math.random() * 0.26;
    }
  }

  const trailRings = [];
  for (let i = 0; i < 10; i++) {
    const mesh = new THREE.Mesh(
      shared.geo.trailRing,
      shared.mat.sparkRainbow[i % shared.mat.sparkRainbow.length]
    );
    mesh.visible = false;
    mesh.rotation.y = Math.PI / 2;
    courseRoot.add(mesh);
    trailRings.push({ mesh, life: 0, maxLife: 0.4 });
  }
  let trailIdx = 0;
  let trailTimer = 0;

  function spawnTrailRing(x, y) {
    const tr = trailRings[trailIdx];
    trailIdx = (trailIdx + 1) % trailRings.length;
    tr.mesh.visible = true;
    tr.mesh.position.set(x, y + 0.48, 0);
    tr.mesh.scale.setScalar(0.95);
    tr.life = 0;
    tr.maxLife = 0.42;
  }

  // --- 幅跳び状態 ---
  const START_X = -24.0;
  const TAKEOFF_X = 0.0;
  const FOUL_X = 0.95;
  const MAX_RUN_SPEED = 24.0;
  const BEST_ZONE_HALF_WIDTH = 4.5;
  const GRAVITY = 14.5;
  const NEEDLE_SPEED = 105; // deg/sec (0->90 ~0.86s, 90->0 ~0.86s)

  const ljState = {
    phase: 'run', // 'run' | 'angle' | 'flight' | 'landed'
    x: START_X,
    y: 0,
    vx: 0,
    vy: 0,
    runSpeed: 0,
    hasStartedRun: false,
    lastFoot: null, // 'left' | 'right' | null
    stumbleTimer: 0,
    legKickPhase: 0,
    jumpHeld: false,
    takeoffKind: null, // 'perfect' | 'good' | 'early' | 'foul'
    takeoffMult: 1.0,
    takeoffLabel: '',
    bestAngle: 45,
    angle: 0,
    angleDir: 1, // +1 (0->90), -1 (90->0)
    angleLocked: false,
    launchAngle: 0,
    angleDiff: 0,
    isBestAngleHit: false,
    isBellyFlop: false,
    flightTime: 0,
    peakHeight: 0,
    distanceMeters: 0,
    landed: false,
    calloutText: '',
    calloutKind: '', // 'perfect' | 'good' | 'foul' | 'stumble' | 'best' | 'record'
    calloutTimer: 0,
    rivalDistanceMeters: null,
    rivalFinished: false
  };

  let currentSeed = Date.now();

  function setCallout(text, kind = 'good', duration = 1.15) {
    ljState.calloutText = text;
    ljState.calloutKind = kind;
    ljState.calloutTimer = duration;
  }

  function enterAnglePhase(kind, mult, label, held) {
    ljState.phase = 'angle';
    ljState.x = Math.min(ljState.x, TAKEOFF_X + 0.12);
    ljState.y = 0;
    ljState.takeoffKind = kind;
    ljState.takeoffMult = mult;
    ljState.takeoffLabel = label;
    ljState.jumpHeld = held;
    ljState.angle = 0;
    ljState.angleDir = 1;
    ljState.angleLocked = false;
    playTakeoffSfx(kind);

    if (kind === 'perfect') {
      spawnSparkBurst(TAKEOFF_X, 0.25, 20);
      setCallout('PERFECT! ×1.25', 'perfect', 1.1);
    } else if (kind === 'foul') {
      spawnDustPuff(TAKEOFF_X + 0.35, 0, 0, shared.mat.dustWhite, 6, 1.2);
      setCallout('ファウル！ ×0.50', 'foul', 1.2);
    } else if (kind === 'good') {
      spawnSparkBurst(ljState.x, 0.2, 10);
      setCallout(`${label} ×${mult.toFixed(2)}`, 'good', 0.95);
    } else {
      setCallout(`EARLY! ×${mult.toFixed(2)}`, 'stumble', 0.95);
    }
  }

  function launchAtAngle(angleDeg, isTimeoutZero = false) {
    if (ljState.phase !== 'angle') return;
    ljState.phase = 'flight';
    ljState.angleLocked = true;
    ljState.launchAngle = THREE.MathUtils.clamp(Math.round(angleDeg), 0, 90);
    ljState.angleDiff = Math.abs(ljState.launchAngle - ljState.bestAngle);
    ljState.isBestAngleHit = ljState.angleDiff <= BEST_ZONE_HALF_WIDTH && !isTimeoutZero;
    ljState.isBellyFlop = isTimeoutZero || ljState.launchAngle <= 2;
    ljState.flightTime = 0;
    ljState.peakHeight = 0;

    playLaunchWhooshSfx(ljState.isBestAngleHit, ljState.isBellyFlop);

    if (ljState.isBellyFlop) {
      ljState.vx = Math.max(4.0, ljState.runSpeed * 0.32);
      ljState.vy = 2.0;
      setCallout('0° ズッコケ着地…！', 'foul', 1.15);
    } else {
      const speedNorm = THREE.MathUtils.clamp(ljState.runSpeed / MAX_RUN_SPEED, 0.22, 1.0);
      const baseV = (13.0 + speedNorm * 16.0) * ljState.takeoffMult;

      let rangeScale = 1.0;
      if (ljState.isBestAngleHit) {
        rangeScale = 1.3;
        spawnSparkBurst(ljState.x, 0.45, 22);
        setCallout(`BEST TIMING!! ×1.30 (${ljState.launchAngle}°)`, 'best', 1.35);
      } else {
        const excess = Math.max(0, ljState.angleDiff - BEST_ZONE_HALF_WIDTH);
        rangeScale = THREE.MathUtils.lerp(1.0, 0.48, THREE.MathUtils.clamp(excess / 42, 0, 1));
        setCallout(`${ljState.launchAngle}° ジャンプ！`, 'good', 0.9);
      }

      // 飛距離は角度(sin 2θ)ではなく「助走×踏切×ベストタイミング誤差」のみで公平に決定する。
      // 見た目の放物線の高さだけ発射角度に応じて変化させる（35°は低く鋭く、55°は高く滞空）。
      const targetRange = ((baseV * baseV) / GRAVITY) * rangeScale;
      const visualDeg = THREE.MathUtils.clamp(ljState.launchAngle, 22, 64);
      const visualRad = THREE.MathUtils.degToRad(visualDeg);
      const sin2 = Math.max(0.5, Math.sin(2 * visualRad));
      const vVisual = Math.sqrt((targetRange * GRAVITY) / sin2);
      ljState.vx = Math.max(2.0, vVisual * Math.cos(visualRad));
      ljState.vy = Math.max(2.0, vVisual * Math.sin(visualRad));
    }

    spawnDustPuff(ljState.x, 0.05, 0, shared.mat.dustWhite, 7, 1.35);
  }

  /**
   * 左右の足ボタン入力（交互連打で加速、同足連続押しで -15% つまずきペナルティ）
   */
  function pressFoot(side) {
    if (ljState.phase !== 'run') return { ok: false, reason: 'not-run' };
    ljState.hasStartedRun = true;

    if (ljState.lastFoot === side) {
      ljState.stumbleTimer = 0.28;
      ljState.runSpeed = Math.max(2.4, ljState.runSpeed * 0.85);
      playStumbleSfx();
      spawnDustPuff(ljState.x, 0.05, 0, shared.mat.dustWhite, 4, 0.9);
      setCallout('同足つまずき！ -15%', 'stumble', 0.6);
      return { ok: false, reason: 'stumble' };
    }

    ljState.lastFoot = side;
    ljState.runSpeed = Math.min(MAX_RUN_SPEED, ljState.runSpeed + 1.95);
    ljState.legKickPhase += Math.PI * 0.92;
    const speedNorm = ljState.runSpeed / MAX_RUN_SPEED;
    playFootTapSfx(side === 'left', speedNorm);
    spawnDustPuff(ljState.x - 0.5, 0.04, 0, shared.mat.dustWhite, 2, 0.65 + speedNorm * 0.45);
    return { ok: true, speed: ljState.runSpeed };
  }

  /**
   * ジャンプボタン押し下げ（踏切ライン判定 → 半円分度器フェーズへ）
   */
  function startJumpHold() {
    if (ljState.phase === 'angle') {
      // ファウル自動進入後などに押し直した場合も対応
      ljState.jumpHeld = true;
      return;
    }
    if (ljState.phase !== 'run') return;

    const distToLine = TAKEOFF_X - ljState.x;
    if (distToLine > 21.0) {
      setCallout('もっと走ってから飛ぼう！', 'stumble', 0.75);
      return;
    }

    let kind = 'early';
    let mult = 0.85;
    let label = 'EARLY!';
    if (Math.abs(distToLine) <= 1.45) {
      kind = 'perfect';
      mult = 1.25;
      label = 'PERFECT!';
    } else if (distToLine > 1.45 && distToLine <= 4.4) {
      kind = 'good';
      const t = 1 - (distToLine - 1.45) / (4.4 - 1.45);
      mult = 0.92 + t * 0.13;
      label = 'GOOD!';
    } else if (distToLine > 4.4) {
      kind = 'early';
      mult = 0.85;
      label = 'EARLY!';
    } else {
      kind = 'foul';
      mult = 0.5;
      label = 'ファウル！';
    }

    enterAnglePhase(kind, mult, label, true);
  }

  /**
   * ジャンプボタンを離す（分度器の現在角度で発射！）
   */
  function releaseJumpHold() {
    if (ljState.phase !== 'angle') {
      ljState.jumpHeld = false;
      return;
    }
    ljState.jumpHeld = false;
    launchAtAngle(ljState.angle, false);
  }

  function updateRivalFlag(meters) {
    if (meters == null || !Number.isFinite(meters)) {
      rivalFlagGroup.visible = false;
      return;
    }
    rivalFlagGroup.visible = true;
    rivalFlagGroup.position.set(Math.max(0.2, Math.min(136, meters)), 0.05, -2.05);
  }

  function resetWithSeed(seedVal = Date.now()) {
    currentSeed = seedVal;
    ljState.phase = 'run';
    ljState.x = START_X;
    ljState.y = 0;
    ljState.vx = 0;
    ljState.vy = 0;
    ljState.runSpeed = 0;
    ljState.hasStartedRun = false;
    ljState.lastFoot = null;
    ljState.stumbleTimer = 0;
    ljState.legKickPhase = 0;
    ljState.jumpHeld = false;
    ljState.takeoffKind = null;
    ljState.takeoffMult = 1.0;
    ljState.takeoffLabel = '';
    ljState.bestAngle = pickBestAngle(seedVal);
    ljState.angle = 0;
    ljState.angleDir = 1;
    ljState.angleLocked = false;
    ljState.launchAngle = 0;
    ljState.angleDiff = 0;
    ljState.isBestAngleHit = false;
    ljState.isBellyFlop = false;
    ljState.flightTime = 0;
    ljState.peakHeight = 0;
    ljState.distanceMeters = 0;
    ljState.landed = false;
    ljState.calloutText = '';
    ljState.calloutKind = '';
    ljState.calloutTimer = 0;
    ljState.rivalDistanceMeters = null;
    ljState.rivalFinished = false;

    playerFlagGroup.visible = false;
    rivalFlagGroup.visible = false;
    for (const d of dusts) d.mesh.visible = false;
    for (const s of sparks) s.mesh.visible = false;
    for (const tr of trailRings) tr.mesh.visible = false;
  }

  resetWithSeed(currentSeed);

  function updateLongJump(dt, elapsedTime, isRacing, callbacks = {}) {
    if (ljState.calloutTimer > 0) {
      ljState.calloutTimer = Math.max(0, ljState.calloutTimer - dt);
    }

    // フラッグはためき演出
    for (const bf of buntingFlags) {
      bf.mesh.rotation.y = Math.sin(elapsedTime * 3.8 + bf.phase) * 0.22;
    }

    // 踏切ラインの発光パルス
    const pulse = 0.85 + Math.sin(elapsedTime * 7.5) * 0.15;
    goldGlowStripe.scale.set(pulse, 1, 1);

    // エフェクトプール更新
    for (const d of dusts) {
      if (!d.mesh.visible) continue;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.mesh.visible = false;
        continue;
      }
      d.mesh.position.addScaledVector(d.vel, dt);
      d.vel.y -= 5.2 * dt;
      const ratio = 1 - d.life / d.maxLife;
      d.mesh.scale.setScalar(Math.max(0.01, ratio * 1.15));
    }

    for (const s of sparks) {
      if (!s.mesh.visible) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.mesh.visible = false;
        continue;
      }
      s.mesh.position.addScaledVector(s.vel, dt);
      s.vel.y -= 14 * dt;
      s.mesh.rotation.x += 10 * dt;
      s.mesh.rotation.z += 12 * dt;
      s.mesh.scale.setScalar(Math.max(0.01, 1 - s.life / s.maxLife));
    }

    for (const tr of trailRings) {
      if (!tr.mesh.visible) continue;
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        tr.mesh.visible = false;
        continue;
      }
      const r = tr.life / tr.maxLife;
      tr.mesh.scale.setScalar(0.85 + r * 1.35);
      tr.mesh.rotation.z += 6 * dt;
    }

    if (!isRacing) return;

    if (ljState.phase === 'run') {
      if (ljState.stumbleTimer > 0) {
        ljState.stumbleTimer = Math.max(0, ljState.stumbleTimer - dt);
      }

      if (ljState.hasStartedRun) {
        // 連打が止まったときの自然な減速（ただし最低ジョグ速度は維持して踏切線へ到達可能に）
        ljState.runSpeed = Math.max(3.4, ljState.runSpeed - 2.35 * dt);
        // 助走路を進む（テンポの良い 3〜5秒の助走）
        ljState.x += ljState.runSpeed * 0.44 * dt;
      }

      // 踏切線を越えてしまったら自動ファウル発動（×0.5で角度選択フェーズへ）
      if (ljState.x >= FOUL_X) {
        enterAnglePhase('foul', 0.5, 'ファウル！', false);
      }
    } else if (ljState.phase === 'angle') {
      // 0° -> 90° -> 0° 針スイープ（最後まで離さなければ 0° 強制発射）
      ljState.angle += ljState.angleDir * NEEDLE_SPEED * dt;
      if (ljState.angle >= 90) {
        ljState.angle = 90;
        ljState.angleDir = -1;
      } else if (ljState.angle <= 0 && ljState.angleDir === -1) {
        ljState.angle = 0;
        launchAtAngle(0, true);
      }
    } else if (ljState.phase === 'flight') {
      ljState.flightTime += dt;
      ljState.x += ljState.vx * dt;
      ljState.vy -= GRAVITY * dt;
      ljState.y += ljState.vy * dt;
      if (ljState.y > ljState.peakHeight) {
        ljState.peakHeight = ljState.y;
      }

      if (ljState.isBestAngleHit && ljState.y > 0.3) {
        trailTimer += dt;
        if (trailTimer >= 0.055) {
          trailTimer = 0;
          spawnTrailRing(ljState.x, ljState.y);
        }
      }

      if (ljState.y <= 0 && ljState.vy <= 0) {
        ljState.y = 0;
        ljState.vy = 0;
        ljState.vx = 0;
        ljState.phase = 'landed';
        ljState.landed = true;
        const clampedX = THREE.MathUtils.clamp(ljState.x, 0.2, 136);
        ljState.x = clampedX;
        ljState.distanceMeters = Math.round(clampedX * 10) / 10;

        playerFlagGroup.visible = true;
        playerFlagGroup.position.set(clampedX, 0.05, 1.85);
        spawnDustPuff(
          clampedX,
          0.1,
          0,
          clampedX >= 62.5 ? shared.mat.cloudWhite : shared.mat.sandSplash,
          12,
          1.45
        );
        if (ljState.distanceMeters >= 65) {
          spawnSparkBurst(clampedX, 0.8, 20);
        }
        playLandingThudSfx(ljState.distanceMeters);
        setCallout(`記録：${ljState.distanceMeters.toFixed(1)} m！`, 'record', 4.0);

        if (callbacks.onLanded) {
          callbacks.onLanded(ljState.distanceMeters);
        }
      }
    }
  }

  /**
   * 3D うさぎ本体を左→右 (+X) 向きで走・構え・飛翔・着地ポーズに更新
   */
  function applyBunnySidePose(player, elapsedTime) {
    player.guideRing.visible = false;
    player.root.position.set(ljState.x, ljState.y + 0.05, 0);
    // local +Z が正面なので yaw = +Math.PI/2 で右(+X)向き！
    player.root.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);

    if (ljState.phase === 'run') {
      const speedNorm = ljState.runSpeed / MAX_RUN_SPEED;
      const bounce = ljState.hasStartedRun
        ? Math.abs(Math.sin(ljState.legKickPhase)) * (0.08 + speedNorm * 0.14)
        : Math.sin(elapsedTime * 3.0) * 0.02;
      const stumbleTilt = ljState.stumbleTimer > 0 ? Math.sin(elapsedTime * 48) * 0.25 : 0;

      player.bodyPivot.position.set(0, 0.48 + bounce, 0);
      player.bodyPivot.rotation.set(0.08 + speedNorm * 0.2 + stumbleTilt, 0, stumbleTilt * 0.5);
      player.bodyPivot.scale.set(1, 1 - bounce * 0.25, 1 + speedNorm * 0.12);
      player.headGroup.rotation.set(-0.08 - speedNorm * 0.12, 0, 0);

      const swing = ljState.hasStartedRun ? Math.sin(ljState.legKickPhase) * (0.75 + speedNorm * 0.55) : 0;
      player.frontLeftLeg.rotation.x = swing;
      player.frontRightLeg.rotation.x = -swing;
      player.backLeftLeg.rotation.x = -swing;
      player.backRightLeg.rotation.x = swing;
      player.ears[0].rotation.x = -0.35 - speedNorm * 0.55;
      player.ears[1].rotation.x = -0.35 - speedNorm * 0.55;
    } else if (ljState.phase === 'angle') {
      // 踏切でグッと力を溜めるクラウチングポーズ！
      const squat = Math.sin(elapsedTime * 18) * 0.02;
      player.bodyPivot.position.set(0, 0.34 + squat, 0);
      player.bodyPivot.rotation.set(-0.22 - (ljState.angle / 90) * 0.35, 0, 0);
      player.bodyPivot.scale.set(1.08, 0.84, 1.06);
      player.headGroup.rotation.set(-0.25, 0, 0);
      player.frontLeftLeg.rotation.x = -0.65;
      player.frontRightLeg.rotation.x = -0.65;
      player.backLeftLeg.rotation.x = 0.72;
      player.backRightLeg.rotation.x = 0.72;
      player.ears[0].rotation.x = -0.15;
      player.ears[1].rotation.x = -0.15;
    } else if (ljState.phase === 'flight') {
      if (ljState.isBellyFlop) {
        player.bodyPivot.position.set(0, 0.42, 0);
        player.bodyPivot.rotation.set(0.65, 0, 0);
        player.bodyPivot.scale.set(0.95, 0.82, 1.25);
      } else {
        const pitch = THREE.MathUtils.clamp(-ljState.vy * 0.042, -0.58, 0.65);
        player.bodyPivot.position.set(0, 0.5, 0);
        player.bodyPivot.rotation.set(pitch, 0, 0);
        player.bodyPivot.scale.set(0.92, 0.9, 1.26);
      }
      player.headGroup.rotation.set(-0.18, 0, 0);
      player.frontLeftLeg.rotation.x = -1.25;
      player.frontRightLeg.rotation.x = -1.25;
      player.backLeftLeg.rotation.x = 1.2;
      player.backRightLeg.rotation.x = 1.2;
      player.ears[0].rotation.x = -0.85;
      player.ears[1].rotation.x = -0.85;
    } else {
      // 着地ポーズ（ズッコケ or 喜びぴょこぴょこ）
      if (ljState.isBellyFlop) {
        player.bodyPivot.position.set(0, 0.25, 0);
        player.bodyPivot.rotation.set(0.35, 0, 0);
        player.bodyPivot.scale.set(1.16, 0.65, 1.22);
      } else {
        const hop = Math.abs(Math.sin(elapsedTime * 7.5)) * 0.18;
        player.bodyPivot.position.set(0, 0.46 + hop, 0);
        player.bodyPivot.rotation.set(0, 0, 0);
        player.bodyPivot.scale.set(1, 1, 1);
      }
      player.headGroup.rotation.set(0, 0, 0);
      player.frontLeftLeg.rotation.x = -0.35;
      player.frontRightLeg.rotation.x = -0.35;
      player.backLeftLeg.rotation.x = 0.2;
      player.backRightLeg.rotation.x = 0.2;
      player.ears[0].rotation.x = 0.05;
      player.ears[1].rotation.x = 0.05;
    }
  }

  /**
   * 厳密な 2.5D サイドビューカメラ（左→右に走るうさぎを追従し、高跳躍時は自動でズームアウト）
   */
  function getSideCamera(aspect, outPos, outLook) {
    const safeAspect = aspect || 1.5;
    const portraitExtra =
      safeAspect < 1.0 ? THREE.MathUtils.clamp((1.0 - safeAspect) * 9.5, 0, 6.5) : 0;

    let camZ = 14.5 + portraitExtra;
    let camX = ljState.x + 3.2;
    let camY = 3.6;
    let lookY = 2.0;

    if (ljState.phase === 'angle') {
      camZ = 13.5 + portraitExtra;
      camX = ljState.x + 3.0;
      camY = 3.1;
      lookY = 1.9;
    } else if (ljState.phase === 'flight') {
      const zoomOut = THREE.MathUtils.clamp(ljState.y * 1.15 + ljState.peakHeight * 0.5, 0, 26);
      camZ = 16.0 + zoomOut + portraitExtra;
      camX = ljState.x + 3.8;
      camY = 3.8 + ljState.y * 0.58;
      lookY = 1.8 + ljState.y * 0.52;
    } else if (ljState.phase === 'landed') {
      camZ = 17.5 + portraitExtra;
      camX = ljState.x;
      camY = 4.2;
      lookY = 1.6;
    }

    outPos.set(camX, camY, camZ);
    outLook.set(camX, lookY, 0);
  }

  const startSpawn = new THREE.Vector3(START_X, 0.05, 0);

  return {
    id: 'course11',
    courseNumber: 11,
    name: 'コース11：スーパーうさぎ大ジャンプ',
    isLongJumpMinigame: true,
    ljState,
    BEST_ZONE_HALF_WIDTH,
    MAX_RUN_SPEED,
    startSpawn,
    boxPlatforms: [{ cx: 50, cz: 0, halfW: 110, halfD: 12, topY: 0, bottomY: -2 }],
    ramps: [],
    turntables: [],
    sweepers: [],
    bouncePads: [],
    pendulums: [],
    dynamicPlatforms: [],
    speedRings: [],
    windZones: [],
    bumpers: [],
    rollers: [],
    pushers: [],
    slime: null,
    checkpoints: [],
    pickups: [],
    waypoints: [],
    goal: { x: 100, y: 0, z: 0, triggerZ: -999 },

    setSeed(seedVal) {
      resetWithSeed(seedVal);
    },

    pressFoot,
    startJumpHold,
    releaseJumpHold,
    updateLongJump,
    applyBunnySidePose,
    getSideCamera,
    updateRivalFlag,

    getProgress() {
      return ljState.landed ? ljState.distanceMeters : Math.max(0, ljState.x - START_X);
    },

    isGoalReached() {
      return false;
    },

    update() {},

    reset() {
      resetWithSeed(Date.now());
    },

    dispose() {
      scene.remove(courseRoot);
      for (const tex of signTextures) {
        tex.dispose();
      }
    }
  };
}
