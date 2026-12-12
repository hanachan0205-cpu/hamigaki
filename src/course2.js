import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';
import {
  createSharedAssets,
  createSkyDome,
  createCanopyTree,
  createBoxPlatform,
  createFlowerTurntable,
  createSweeperBar,
  createBouncePad,
  createSwingingAcorn,
  createCheckpointGate,
  createGoalArch,
  createLauncherPickup
} from './world.js';

/**
 * 毒々しくもポップな紫×黄緑のカートゥーン・スライムテクスチャ生成
 */
function createSlimeTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#7e2cff';
  ctx.fillRect(0, 0, size, size);

  const blobs = [
    { color: '#a54dff', count: 24, rMin: 16, rMax: 40 },
    { color: '#58eb44', count: 22, rMin: 10, rMax: 28 },
    { color: '#c4ff4d', count: 14, rMin: 5, rMax: 14 },
    { color: '#ff66d9', count: 10, rMin: 6, rMax: 16 }
  ];
  for (const b of blobs) {
    ctx.fillStyle = b.color;
    for (let i = 0; i < b.count; i++) {
      ctx.beginPath();
      ctx.arc(
        Math.random() * size,
        Math.random() * size,
        b.rMin + Math.random() * (b.rMax - b.rMin),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 登りスロープ（苔＆木製の傾斜足場）を生成
 * axis: 'z' (zStart -> zEnd で yStart -> yEnd) または 'x' (xStart -> xEnd で yStart -> yEnd)
 */
function createRampPlatform(parent, assets, ramps, cfg) {
  const { cx, cz, w, d, yStart, yEnd, axis = 'z', dir = -1, thickness = 1.2 } = cfg;
  const span = axis === 'z' ? d : w;
  const dy = yEnd - yStart;
  const slopeLen = Math.hypot(span, dy);
  const slopeAngle = Math.atan2(dy, span);
  const midY = (yStart + yEnd) * 0.5;

  const group = new THREE.Group();
  group.position.set(cx, midY - thickness * 0.5, cz);

  if (axis === 'z') {
    // dir === -1: +Z -> -Z に向かって上昇 -> X軸回転は +slopeAngle
    group.rotation.x = dir < 0 ? slopeAngle : -slopeAngle;
  } else {
    // dir === 1: -X -> +X に向かって上昇 -> Z軸回転は +slopeAngle
    group.rotation.z = dir > 0 ? slopeAngle : -slopeAngle;
  }

  const baseW = axis === 'x' ? slopeLen : w;
  const baseD = axis === 'z' ? slopeLen : d;

  const baseMesh = createToonMesh(
    new THREE.BoxGeometry(baseW, thickness, baseD),
    assets.mat.wood,
    { outline: 0.06 }
  );
  group.add(baseMesh);

  const topMesh = createToonMesh(
    new THREE.BoxGeometry(baseW + 0.14, 0.22, baseD + 0.14),
    assets.mat.grassTop,
    { outline: 0.045 }
  );
  topMesh.position.y = thickness * 0.5 - 0.06;
  group.add(topMesh);

  // 進行方向が分かりやすい黄色い矢印シェブロン模様
  for (let i = -1; i <= 1; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'z' ? w * 0.52 : 0.45, 0.06, axis === 'z' ? 0.45 : d * 0.52),
      assets.mat.yellow
    );
    stripe.position.set(
      axis === 'x' ? i * (slopeLen * 0.25) : 0,
      thickness * 0.5 + 0.07,
      axis === 'z' ? i * (slopeLen * 0.25) : 0
    );
    group.add(stripe);
  }

  parent.add(group);

  const rampData = {
    cx,
    cz,
    halfW: w * 0.5,
    halfD: d * 0.5,
    yStart,
    yEnd,
    axis,
    dir,
    getHeightAt(x, z) {
      let t = 0;
      if (axis === 'z') {
        // dir === -1: z = cz + halfD が t=0, z = cz - halfD が t=1
        t = dir < 0 ? (cz + d * 0.5 - z) / d : (z - (cz - d * 0.5)) / d;
      } else {
        // dir === 1: x = cx - halfW が t=0, x = cx + halfW が t=1
        t = dir > 0 ? (x - (cx - w * 0.5)) / w : (cx + w * 0.5 - x) / w;
      }
      t = THREE.MathUtils.clamp(t, 0, 1);
      return yStart + (yEnd - yStart) * t;
    }
  };
  ramps.push(rampData);
  return rampData;
}

/**
 * 弾き飛ばしキノコ・バンパー（Section 1 ギミック）
 */
function createMushroomBumper(parent, assets, bumpers, cfg) {
  const { x, y, z, radius = 1.15, bounceSpeed = 12.5 } = cfg;
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const stem = createToonMesh(
    new THREE.CylinderGeometry(radius * 0.45, radius * 0.55, 1.0, 10),
    assets.mat.white,
    { outline: 0.045 }
  );
  stem.position.y = 0.5;
  group.add(stem);

  const cap = createToonMesh(
    new THREE.SphereGeometry(radius, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    assets.mat.magentaCap,
    { outline: 0.055 }
  );
  cap.position.y = 0.85;
  group.add(cap);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const dot = new THREE.Mesh(assets.geo.padSpot, assets.mat.yellow);
    dot.position.set(Math.cos(a) * radius * 0.68, 1.32, Math.sin(a) * radius * 0.68);
    dot.scale.setScalar(0.85);
    group.add(dot);
  }

  parent.add(group);
  const data = { group, x, y: y + 0.9, z, radius, bounceSpeed, squashTimer: 0 };
  bumpers.push(data);
  return data;
}

/**
 * スロープを転がり落ちる回転丸太ローラー（Section 1 ギミック）
 */
function createLogRoller(parent, assets, rollers, cfg) {
  const { ramp, speed = 4.6, phase = 0, radius = 0.5, halfLen = 4.4 } = cfg;
  const meshGroup = new THREE.Group();

  const logGeo = new THREE.CylinderGeometry(radius, radius, halfLen * 2, 12);
  logGeo.rotateZ(Math.PI / 2);
  const logMesh = createToonMesh(logGeo, assets.mat.woodDark, { outline: 0.045 });
  meshGroup.add(logMesh);

  for (const xOff of [-halfLen * 0.65, 0, halfLen * 0.65]) {
    const vine = createToonMesh(assets.geo.vineCoil, assets.mat.vine, {
      outline: 0.03,
      castShadow: false
    });
    vine.position.x = xOff;
    vine.rotation.y = Math.PI / 2;
    vine.scale.setScalar(radius * 1.38);
    meshGroup.add(vine);
  }

  parent.add(meshGroup);
  const data = {
    meshGroup,
    ramp,
    speed,
    t: phase,
    radius,
    halfLen,
    x: ramp.cx,
    y: ramp.yEnd + radius,
    z: ramp.cz
  };
  rollers.push(data);
  return data;
}

/**
 * スライド式フラワー・プッシャー壁（Section 2 & 4 ギミック）
 */
function createFlowerPusher(parent, assets, pushers, cfg) {
  const { cx, cy, cz, w = 2.6, h = 2.2, d = 1.8, axis = 'z', amp = 3.1, speed = 2.1, phase = 0 } = cfg;
  const group = new THREE.Group();
  group.position.set(cx, cy, cz);

  const wall = createToonMesh(new THREE.BoxGeometry(w, h, d), assets.mat.orange, { outline: 0.055 });
  group.add(wall);

  const emblem = createToonMesh(assets.geo.smallFlowerHead, assets.mat.yellow, {
    outline: 0.035,
    castShadow: false
  });
  emblem.scale.set(2.4, 2.4, 1.2);
  emblem.position.set(0, 0, axis === 'z' ? d * 0.5 + 0.1 : 0);
  if (axis === 'x') {
    emblem.position.set(w * 0.5 + 0.1, 0, 0);
    emblem.rotation.y = Math.PI / 2;
  }
  group.add(emblem);

  parent.add(group);
  const data = {
    group,
    cx,
    cy,
    cz,
    halfW: w * 0.5,
    halfH: h * 0.5,
    halfD: d * 0.5,
    axis,
    amp,
    speed,
    phase,
    currentX: cx,
    currentZ: cz,
    velX: 0,
    velZ: 0
  };
  pushers.push(data);
  return data;
}

/**
 * コース2用ウェイポイント（4セクションのジグザグ登攀ルート）
 */
export const COURSE2_WAYPOINTS = [
  // Section 1: スロープ＆丸太ローラー
  { x: 0, y: 0, z: -1.0, narrow: false },
  { x: 0, y: 2.75, z: -10.0, narrow: false },
  { x: 0, y: 5.5, z: -22.5, narrow: false },
  { x: 12, y: 7.0, z: -24.0, narrow: false },
  { x: 24, y: 8.5, z: -24.0, narrow: false },
  // Section 2: 振り子ドングリ＆狭小ビーム＆プッシャー壁
  { x: 24, y: 8.5, z: -36.5, narrow: true },
  { x: 24, y: 8.8, z: -49.0, narrow: false },
  { x: 12, y: 11.4, z: -49.0, narrow: false },
  { x: 4, y: 14.0, z: -49.0, narrow: true },
  { x: -6, y: 14.0, z: -49.0, narrow: true },
  { x: -17, y: 15.25, z: -49.0, narrow: false },
  { x: -24, y: 16.5, z: -49.0, narrow: false },
  // Section 3: 蔓バネ垂直上昇＆回転花ディスク
  { x: -24, y: 16.5, z: -44.8, narrow: true, jumpAt: true },
  { x: -24, y: 16.8, z: -39.5, narrow: true, isPad: true },
  { x: -24, y: 20.0, z: -28.0, narrow: false },
  { x: -16.5, y: 20.2, z: -22.0, narrow: true, isPad: true },
  { x: -6.0, y: 23.5, z: -22.0, narrow: false },
  { x: 3.0, y: 23.8, z: -22.0, narrow: true, isPad: true },
  { x: 14.0, y: 26.5, z: -22.0, narrow: false },
  // Section 4: サミット・ガントレット＆黄金ニンジンクラウンゴール
  { x: 14.0, y: 28.0, z: -32.0, narrow: true },
  { x: 14.0, y: 29.8, z: -44.0, narrow: false },
  { x: 14.0, y: 31.6, z: -56.0, narrow: true },
  { x: 14.0, y: 33.5, z: -70.0, narrow: false }
];

/**
 * コース2：スライム・フォレスト・クライム（上昇スライム＆4段ジグザグ登攀コース）
 */
export function buildCourse2World(scene) {
  const courseRoot = new THREE.Group();
  scene.add(courseRoot);

  // 少しミステリアスで鮮やかな森の夕暮れエメラルドミスト
  scene.fog = new THREE.FogExp2(0x9be2d8, 0.0042);
  courseRoot.add(createSkyDome());

  const hemiLight = new THREE.HemisphereLight(0xd2f3ff, 0x5d4499, 1.12);
  hemiLight.position.set(0, 70, 0);
  courseRoot.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbe8, 1.65);
  sunLight.position.set(24, 52, 22);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 135;
  const d = 38;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  courseRoot.add(sunLight);
  courseRoot.add(sunLight.target);

  const assets = createSharedAssets();

  // 中央にそびえる巨大な古代樹の幹（コースが巻き付いて登るランドマーク）
  const giantTrunk = createToonMesh(
    new THREE.CylinderGeometry(8.5, 13.5, 62, 16),
    assets.mat.trunk,
    { outline: 0.14, castShadow: false }
  );
  giantTrunk.position.set(0, 12, -35);
  courseRoot.add(giantTrunk);

  const canopyTop = createToonMesh(
    new THREE.SphereGeometry(20, 16, 12),
    assets.mat.leafPalette[0],
    { outline: 0.18, castShadow: false }
  );
  canopyTop.scale.set(1.3, 0.72, 1.25);
  canopyTop.position.set(0, 48, -35);
  courseRoot.add(canopyTop);

  // 周囲を囲む遠景ツリー＆雲
  let seed = 8811;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 46; i++) {
    const ang = (i / 46) * Math.PI * 2;
    const dist = 46 + rand() * 34;
    const tree = createCanopyTree(assets, i % 2 === 0, 1.8 + rand() * 1.4, i);
    tree.position.set(Math.cos(ang) * dist, -18, -32 + Math.sin(ang) * dist);
    courseRoot.add(tree);
  }

  const clouds = [];
  for (let i = 0; i < 10; i++) {
    const cGroup = new THREE.Group();
    for (const [ox, oy, oz, os] of [
      [0, 0, 0, 1.2],
      [-2.2, -0.3, 0.2, 0.85],
      [2.2, -0.2, -0.2, 0.9]
    ]) {
      const m = new THREE.Mesh(assets.geo.cloudBlob, assets.mat.cloud);
      m.position.set(ox, oy, oz);
      m.scale.setScalar(os);
      cGroup.add(m);
    }
    const cx = (i % 2 === 0 ? -1 : 1) * (32 + rand() * 28);
    const cy = 28 + rand() * 26;
    const cz = 10 - i * 11;
    cGroup.position.set(cx, cy, cz);
    cGroup.scale.setScalar(1.6 + rand() * 1.0);
    courseRoot.add(cGroup);
    clouds.push({ mesh: cGroup, baseX: cx, phase: rand() * Math.PI * 2, speed: 0.14 + rand() * 0.08 });
  }

  // --- 上昇する紫×黄緑のカートゥーン・フォレストスライム ---
  const slimeGroup = new THREE.Group();
  const slimeTex = createSlimeTexture();
  const slimeMat = new THREE.MeshBasicMaterial({
    map: slimeTex,
    transparent: true,
    opacity: 0.92
  });
  const slimePlane = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), slimeMat);
  slimePlane.rotation.x = -Math.PI / 2;
  slimeGroup.add(slimePlane);

  // スライム表面でポコポコ膨らむ泡ドーム
  const slimeBubbles = [];
  const slimeBubbleGeo = new THREE.SphereGeometry(1, 10, 8);
  const slimeBubbleMats = [
    createToonMaterial(0xb4ff4d),
    createToonMaterial(0xc066ff),
    createToonMaterial(0x63f054)
  ];
  for (let i = 0; i < 28; i++) {
    const bMesh = createToonMesh(slimeBubbleGeo, slimeBubbleMats[i % slimeBubbleMats.length], {
      outline: 0.05,
      castShadow: false
    });
    const bx = (rand() - 0.5) * 76;
    const bz = 14 - rand() * 96;
    bMesh.position.set(bx, 0.1, bz);
    slimeGroup.add(bMesh);
    slimeBubbles.push({
      mesh: bMesh,
      phase: rand() * Math.PI * 2,
      speed: 1.4 + rand() * 1.6,
      maxR: 0.8 + rand() * 1.4
    });
  }
  const SLIME_START_Y = -3.8;
  const SLIME_MAX_Y = 33.0;
  slimeGroup.position.set(0, SLIME_START_Y, -32);
  courseRoot.add(slimeGroup);

  const slime = {
    enabled: true,
    riseEnabled: false, // 一時停止中（true に戻すとレース中にスライムが上昇）
    y: SLIME_START_Y,
    startY: SLIME_START_Y,
    maxY: SLIME_MAX_Y,
    riseSpeed: 0.56,
    group: slimeGroup,
    tex: slimeTex
  };

  const boxPlatforms = [];
  const ramps = [];
  const turntables = [];
  const sweepers = [];
  const bouncePads = [];
  const pendulums = [];
  const bumpers = [];
  const rollers = [];
  const pushers = [];
  const checkpoints = [];
  const pickups = [];

  // =========================================================================
  // START PLATFORM (Y = 0)
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: 5.5,
    w: 14,
    h: 1.6,
    d: 12,
    topY: 0
  });
  for (const side of [-1, 1]) {
    const post = createToonMesh(assets.geo.gatePillar, assets.mat.wood, { outline: 0.05 });
    post.position.set(side * 4.8, 2.5, -0.2);
    courseRoot.add(post);
  }
  const startBanner = createToonMesh(new THREE.BoxGeometry(10.8, 0.7, 0.7), assets.mat.pink, {
    outline: 0.05
  });
  startBanner.position.set(0, 5.1, -0.2);
  courseRoot.add(startBanner);

  // =========================================================================
  // SECTION 1: Slime Slopes, Rolling Log Rollers & Mushroom Bumpers (Y: 0 -> 8.5)
  // =========================================================================
  const ramp1 = createRampPlatform(courseRoot, assets, ramps, {
    cx: 0,
    cz: -10.5,
    w: 10.5,
    d: 20,
    yStart: 0,
    yEnd: 5.5,
    axis: 'z',
    dir: -1
  });
  createLogRoller(courseRoot, assets, rollers, { ramp: ramp1, speed: 0.24, phase: 0.15, halfLen: 4.7 });
  createLogRoller(courseRoot, assets, rollers, { ramp: ramp1, speed: 0.24, phase: 0.65, halfLen: 4.7 });

  createMushroomBumper(courseRoot, assets, bumpers, { x: -3.2, y: 1.6, z: -6.2, radius: 1.15 });
  createMushroomBumper(courseRoot, assets, bumpers, { x: 3.2, y: 3.1, z: -11.8, radius: 1.15 });
  createMushroomBumper(courseRoot, assets, bumpers, { x: -2.4, y: 4.4, z: -16.8, radius: 1.1 });

  // 踊り場1
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -24.0,
    w: 11.5,
    h: 1.5,
    d: 8.5,
    topY: 5.5
  });
  createLauncherPickup(courseRoot, assets, pickups, { x: -3.4, y: 5.5, z: -24.0 });

  // 右へ折り返す登りスロープ2 (X: 5.5 -> 19.5, Y: 5.5 -> 8.5)
  createRampPlatform(courseRoot, assets, ramps, {
    cx: 12.5,
    cz: -24.0,
    w: 14,
    d: 7.5,
    yStart: 5.5,
    yEnd: 8.5,
    axis: 'x',
    dir: 1
  });
  createMushroomBumper(courseRoot, assets, bumpers, { x: 12.5, y: 7.0, z: -22.2, radius: 1.1 });

  // Checkpoint 1 (Zone 1 -> 2)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 24.0,
    cz: -24.0,
    w: 10,
    h: 1.6,
    d: 10,
    topY: 8.5
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 1,
    zoneIndex: 2,
    x: 24.0,
    y: 8.5,
    z: -24.0,
    respawnOffset: [0, 0.15, 1.2]
  });

  // =========================================================================
  // SECTION 2: Pendulum Acorn Narrow Beams & Sliding Flower Pushers (Y: 8.5 -> 16.5)
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 24.0,
    cz: -37.0,
    w: 4.6,
    h: 1.2,
    d: 17,
    topY: 8.5,
    isWooden: false
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: 24.0,
    pivotY: 17.2,
    pivotZ: -33.8,
    length: 7.3,
    amp: 0.65,
    speed: 2.0,
    phase: 0
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: 24.0,
    pivotY: 17.2,
    pivotZ: -40.5,
    length: 7.3,
    amp: 0.65,
    speed: 2.15,
    phase: Math.PI
  });

  // 折り返し足場2
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 24.0,
    cz: -49.0,
    w: 9.5,
    h: 1.5,
    d: 8.5,
    topY: 8.8
  });

  // 左方向（-X）への登りスロープ3 + スライド・フラワープッシャー壁
  createRampPlatform(courseRoot, assets, ramps, {
    cx: 12.0,
    cz: -49.0,
    w: 16,
    d: 6.4,
    yStart: 8.8,
    yEnd: 14.0,
    axis: 'x',
    dir: -1
  });
  createFlowerPusher(courseRoot, assets, pushers, {
    cx: 15.2,
    cy: 11.4,
    cz: -49.0,
    w: 2.2,
    h: 2.2,
    d: 2.0,
    axis: 'z',
    amp: 3.1,
    speed: 2.2,
    phase: 0
  });
  createFlowerPusher(courseRoot, assets, pushers, {
    cx: 8.4,
    cy: 13.6,
    cz: -49.0,
    w: 2.2,
    h: 2.2,
    d: 2.0,
    axis: 'z',
    amp: 3.1,
    speed: 2.35,
    phase: Math.PI
  });

  // 狭小つるビーム2（-X方向）+ 振り子ドングリ（rotY = Math.PI / 2 でZ方向にスイング！）
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: -5.5,
    cz: -49.0,
    w: 19,
    h: 1.2,
    d: 4.5,
    topY: 14.0,
    isWooden: false
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: -5.5,
    pivotY: 22.8,
    pivotZ: -49.0,
    length: 7.3,
    amp: 0.65,
    speed: 2.1,
    phase: 0.4,
    rotY: Math.PI / 2
  });
  createLauncherPickup(courseRoot, assets, pickups, { x: 1.5, y: 14.0, z: -49.0 });

  // Checkpoint 2 への小スロープ (X: -15 -> -20, Y: 14.0 -> 16.5)
  createRampPlatform(courseRoot, assets, ramps, {
    cx: -17.5,
    cz: -49.0,
    w: 6,
    d: 6.5,
    yStart: 14.0,
    yEnd: 16.5,
    axis: 'x',
    dir: -1
  });

  // Checkpoint 2 (Zone 2 -> 3)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: -24.5,
    cz: -49.0,
    w: 10,
    h: 1.6,
    d: 10,
    topY: 16.5
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 2,
    zoneIndex: 3,
    x: -24.5,
    y: 16.5,
    z: -49.0,
    rotY: Math.PI / 2,
    respawnOffset: [0, 0.15, 0]
  });

  // =========================================================================
  // SECTION 3: Vine-Spring Vertical Ascent & Flower Turntables (Y: 16.5 -> 26.5)
  // =========================================================================
  createBouncePad(courseRoot, assets, bouncePads, {
    x: -24.0,
    y: 16.8,
    z: -39.5,
    radius: 3.5,
    bounceVy: 16.4,
    boostX: 0,
    boostZ: 6.8,
    capMat: assets.mat.redCap
  });

  createFlowerTurntable(courseRoot, assets, turntables, {
    cx: -24.0,
    cz: -28.0,
    topY: 20.0,
    radius: 6.2,
    omega: 0.95,
    petalMat: assets.mat.yellow,
    centerMat: assets.mat.mossLight
  });

  createBouncePad(courseRoot, assets, bouncePads, {
    x: -16.5,
    y: 20.2,
    z: -22.0,
    radius: 3.4,
    bounceVy: 16.4,
    boostX: 7.0,
    boostZ: 0,
    capMat: assets.mat.magentaCap
  });

  createFlowerTurntable(courseRoot, assets, turntables, {
    cx: -6.0,
    cz: -22.0,
    topY: 23.5,
    radius: 6.4,
    omega: -1.05,
    petalMat: assets.mat.pink,
    centerMat: assets.mat.skyBlue
  });
  createLauncherPickup(courseRoot, assets, pickups, { x: -6.0, y: 23.5, z: -22.0 });

  createBouncePad(courseRoot, assets, bouncePads, {
    x: 3.0,
    y: 23.8,
    z: -22.0,
    radius: 3.4,
    bounceVy: 16.4,
    boostX: 7.0,
    boostZ: 0,
    capMat: assets.mat.orange
  });

  // Checkpoint 3 (Zone 3 -> 4)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 14.0,
    cz: -22.0,
    w: 10,
    h: 1.6,
    d: 10,
    topY: 26.5
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 3,
    zoneIndex: 4,
    x: 14.0,
    y: 26.5,
    z: -22.0,
    respawnOffset: [0, 0.15, 0.8]
  });

  // =========================================================================
  // SECTION 4: Summit Gauntlet & Golden Carrot Crown Goal Arch (Y: 26.5 -> 33.5)
  // =========================================================================
  createRampPlatform(courseRoot, assets, ramps, {
    cx: 14.0,
    cz: -32.5,
    w: 5.8,
    d: 12,
    yStart: 26.5,
    yEnd: 29.8,
    axis: 'z',
    dir: -1
  });
  createSweeperBar(courseRoot, assets, sweepers, {
    cx: 14.0,
    cz: -32.5,
    y: 29.0,
    halfLen: 4.5,
    radius: 0.4,
    omega: 1.25
  });

  createFlowerTurntable(courseRoot, assets, turntables, {
    cx: 14.0,
    cz: -44.0,
    topY: 29.8,
    radius: 6.0,
    omega: 1.15,
    petalMat: assets.mat.white,
    centerMat: assets.mat.orange
  });
  createSweeperBar(courseRoot, assets, sweepers, {
    cx: 14.0,
    cz: -44.0,
    y: 30.75,
    halfLen: 5.4,
    radius: 0.42,
    omega: -1.45
  });

  // サミット最終登りスロープ
  createRampPlatform(courseRoot, assets, ramps, {
    cx: 14.0,
    cz: -56.0,
    w: 6.0,
    d: 13.5,
    yStart: 29.8,
    yEnd: 33.5,
    axis: 'z',
    dir: -1
  });
  createFlowerPusher(courseRoot, assets, pushers, {
    cx: 14.0,
    cy: 32.6,
    cz: -56.0,
    w: 2.2,
    h: 2.2,
    d: 2.0,
    axis: 'x',
    amp: 3.0,
    speed: 2.4,
    phase: 0.5
  });

  // 頂上ゴールプラットフォーム＆黄金ニンジンクラウンアーチ
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 14.0,
    cz: -70.0,
    w: 15,
    h: 1.8,
    d: 15,
    topY: 33.5
  });
  const goal = createGoalArch(courseRoot, assets, 14.0, 33.5, -69.5);
  const startSpawn = new THREE.Vector3(0, 0.05, 7.0);

  return {
    id: 'course2',
    name: 'コース2：スライム・フォレスト・クライム',
    startSpawn,
    boxPlatforms,
    ramps,
    turntables,
    sweepers,
    bouncePads,
    pendulums,
    bumpers,
    rollers,
    pushers,
    slime,
    checkpoints,
    pickups,
    waypoints: COURSE2_WAYPOINTS,
    goal,

    getProgress(pos, zone) {
      return zone * 1000 + pos.y * 22 - (zone === 4 ? pos.z * 2 : 0);
    },

    isGoalReached(pos) {
      return (
        pos.z <= goal.triggerZ &&
        Math.abs(pos.x - goal.x) < 7.5 &&
        pos.y >= goal.y - 1.5
      );
    },

    update(dt, time, playerPos, isRacing = false) {
      if (playerPos) {
        sunLight.position.set(playerPos.x + 22, playerPos.y + 38, playerPos.z + 20);
        sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z - 6);
        sunLight.target.updateMatrixWorld();
      }

      // 上昇スライム更新（riseEnabled が true の時のみレース開始後に上昇）
      if (slime.riseEnabled && isRacing && slime.y < slime.maxY) {
        slime.y = Math.min(slime.maxY, slime.y + slime.riseSpeed * dt);
      }
      slime.group.position.y = slime.y + Math.sin(time * 2.2) * 0.14;
      slime.tex.offset.x = (time * 0.04) % 1;
      slime.tex.offset.y = (time * 0.03) % 1;
      for (const b of slimeBubbles) {
        const s = 0.25 + Math.abs(Math.sin(time * b.speed + b.phase)) * b.maxR;
        b.mesh.scale.set(s, s * 0.65, s);
      }

      // 回転花ディスク
      for (const disc of turntables) {
        disc.angle += disc.omega * dt;
        disc.group.rotation.y = disc.angle;
      }

      // スイーパーバー
      for (const sw of sweepers) {
        sw.angle += sw.omega * dt;
        sw.pivot.rotation.y = sw.angle;
      }

      // 蔓バネパッド
      for (const pad of bouncePads) {
        if (pad.squashTimer > 0) {
          pad.squashTimer = Math.max(0, pad.squashTimer - dt);
          const p = 1 - pad.squashTimer / 0.42;
          const wave = Math.sin(p * Math.PI * 3.2) * Math.exp(-p * 3.8);
          pad.visualGroup.scale.set(1 - wave * 0.24, 1 + wave * 0.45, 1 - wave * 0.24);
        } else {
          pad.visualGroup.scale.set(1, 1, 1);
        }
      }

      // 弾き飛ばしキノコバンパーのスカッシュ復帰
      for (const bmp of bumpers) {
        if (bmp.squashTimer > 0) {
          bmp.squashTimer = Math.max(0, bmp.squashTimer - dt);
          const p = 1 - bmp.squashTimer / 0.3;
          const w = Math.sin(p * Math.PI * 3) * Math.exp(-p * 4);
          bmp.group.scale.set(1 + w * 0.28, 1 - w * 0.22, 1 + w * 0.28);
        } else {
          bmp.group.scale.set(1, 1, 1);
        }
      }

      // 転がる丸太ローラー更新（スロープ上から下へ転がりループ）
      for (const r of rollers) {
        r.t = (r.t + r.speed * dt) % 1;
        const fracFromTop = r.t; // 0 = top, 1 = bottom
        const z = r.ramp.cz - r.ramp.halfD + fracFromTop * (r.ramp.halfD * 2);
        const y = r.ramp.getHeightAt(r.ramp.cx, z) + r.radius;
        r.x = r.ramp.cx;
        r.y = y;
        r.z = z;
        r.meshGroup.position.set(r.x, r.y, r.z);
        r.meshGroup.rotation.x += dt * 5.2;
      }

      // スライド・フラワープッシャー壁
      for (const p of pushers) {
        const arg = time * p.speed + p.phase;
        const offset = Math.sin(arg) * p.amp;
        const vel = Math.cos(arg) * p.amp * p.speed;
        if (p.axis === 'z') {
          p.currentX = p.cx;
          p.currentZ = p.cz + offset;
          p.velX = 0;
          p.velZ = vel;
        } else {
          p.currentX = p.cx + offset;
          p.currentZ = p.cz;
          p.velX = vel;
          p.velZ = 0;
        }
        p.group.position.set(p.currentX, p.cy, p.currentZ);
      }

      // スイング巨大ドングリ
      for (const pen of pendulums) {
        const arg = time * pen.speed + pen.phase;
        const swing = Math.sin(arg) * pen.amp;
        const swingDot = Math.cos(arg) * pen.amp * pen.speed;
        pen.pivot.rotation.z = swing;
        const localX = Math.sin(swing) * pen.length;
        const localVx = Math.cos(swing) * pen.length * swingDot;
        const cosR = Math.cos(pen.rotY || 0);
        const sinR = Math.sin(pen.rotY || 0);
        pen.worldPos.set(
          pen.pivotX + localX * cosR,
          pen.pivotY - Math.cos(swing) * pen.length,
          pen.pivotZ - localX * sinR
        );
        pen.worldVel.set(
          localVx * cosR,
          Math.sin(swing) * pen.length * swingDot,
          -localVx * sinR
        );
      }

      // ピックアップ更新
      for (const p of pickups) {
        if (!p.active) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            p.active = true;
            p.floatGroup.visible = true;
          }
          continue;
        }
        p.phase += dt * 2.6;
        p.floatGroup.position.y = 1.35 + Math.sin(p.phase) * 0.24;
        p.gunGroup.rotation.y += dt * 1.8;
      }

      // ゴールクラウン＆雲
      goal.crownGroup.rotation.y = time * 1.4;
      goal.crownGroup.position.y = 3.2 + Math.sin(time * 2.8) * 0.35;
      for (const c of clouds) {
        c.mesh.position.x = c.baseX + Math.sin(time * c.speed + c.phase) * 4.5;
      }
    },

    reset() {
      slime.y = slime.startY;
      slime.group.position.y = slime.startY;
      for (const cp of checkpoints) {
        cp.activated = false;
        cp.ringMat.color.setHex(0xffa45b);
        cp.ringMat.emissive.setHex(0x3b1808);
        cp.ringMat.emissiveIntensity = 0.25;
      }
      for (const pad of bouncePads) {
        pad.squashTimer = 0;
        pad.visualGroup.scale.set(1, 1, 1);
      }
      for (const bmp of bumpers) {
        bmp.squashTimer = 0;
        bmp.group.scale.set(1, 1, 1);
      }
      for (const p of pickups) {
        p.active = true;
        p.respawnTimer = 0;
        p.floatGroup.visible = true;
      }
    },

    dispose() {
      scene.remove(courseRoot);
    }
  };
}
