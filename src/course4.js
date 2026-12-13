import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';
import {
  createSharedAssets,
  createSkyDome,
  createCanopyTree,
  createBoxPlatform,
  createSweeperBar,
  createCheckpointGate,
  createGoalArch
} from './world.js';

/**
 * スクロールする発光シェブロン矢印つきの「ダッシュ床テクスチャ」をプロシージャル生成
 */
function createDashBeltTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // 鮮やかなターコイズブルーのダッシュベルト地
  ctx.fillStyle = '#12b8ff';
  ctx.fillRect(0, 0, size, size);

  // 両サイドのチェッカーライン
  ctx.fillStyle = '#18151f';
  ctx.fillRect(0, 0, 22, size);
  ctx.fillRect(size - 22, 0, 22, size);
  ctx.fillStyle = '#ffe63b';
  for (let y = 0; y < size; y += 64) {
    ctx.fillRect(4, y, 14, 32);
    ctx.fillRect(size - 18, y, 14, 32);
  }

  // 前方（上向き＝-Z進行方向）を指す太黒枠つきの巨大スピード矢印シェブロン 2段
  const drawChevron = (cy, fillHex) => {
    ctx.beginPath();
    ctx.moveTo(size * 0.5, cy - 46);
    ctx.lineTo(size - 38, cy + 16);
    ctx.lineTo(size - 38, cy + 52);
    ctx.lineTo(size * 0.5, cy - 8);
    ctx.lineTo(38, cy + 52);
    ctx.lineTo(38, cy + 16);
    ctx.closePath();
    ctx.fillStyle = fillHex;
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#18151f';
    ctx.stroke();
  };

  drawChevron(72, '#fff14d');
  drawChevron(196, '#ff962e');

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * ダッシュ床スロープ（Section 1：乗るだけで高速自動ダッシュする矢印コンベア坂道）
 */
function createLogSlideRamp(parent, assets, ramps, cfg) {
  const {
    cx,
    cz,
    w,
    d,
    yStart,
    yEnd,
    isDashFloor = false,
    dashTex = null,
    dashSpeedZ = -19.5,
    slideAccelZ = -13.5
  } = cfg;
  const dy = yEnd - yStart; // 負（下り）
  const slopeLen = Math.hypot(d, dy);
  const slopeAngle = Math.atan2(dy, d); // 負角
  const midY = (yStart + yEnd) * 0.5;
  const thickness = 1.1;

  const group = new THREE.Group();
  group.position.set(cx, midY - thickness * 0.5, cz);
  group.rotation.x = slopeAngle;

  const baseMesh = createToonMesh(
    new THREE.BoxGeometry(w, thickness, slopeLen),
    assets.mat.wood,
    { outline: 0.06 }
  );
  group.add(baseMesh);

  if (isDashFloor && dashTex) {
    // 矢印が高速スクロールする発光ダッシュ床パネル
    const beltMat = new THREE.MeshBasicMaterial({ map: dashTex });
    const beltSurface = createToonMesh(
      new THREE.BoxGeometry(w - 0.7, 0.24, slopeLen + 0.1),
      beltMat,
      { outline: 0.045, castShadow: false }
    );
    beltSurface.position.y = thickness * 0.5 - 0.03;
    group.add(beltSurface);

    // 発光イエローのサイドガードレール
    const railGeo = new THREE.CylinderGeometry(0.36, 0.36, slopeLen, 10);
    railGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1]) {
      const rail = createToonMesh(railGeo, assets.mat.yellow, { outline: 0.045 });
      rail.position.set(side * (w * 0.5 - 0.24), thickness * 0.5 + 0.18, 0);
      group.add(rail);
    }
  } else {
    const slideMat = createToonMaterial(0x5ef068);
    const slideSurface = createToonMesh(
      new THREE.BoxGeometry(w - 0.8, 0.22, slopeLen + 0.1),
      slideMat,
      { outline: 0.04 }
    );
    slideSurface.position.y = thickness * 0.5 - 0.04;
    group.add(slideSurface);

    const railGeo = new THREE.CylinderGeometry(0.38, 0.38, slopeLen, 10);
    railGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1]) {
      const rail = createToonMesh(railGeo, assets.mat.woodDark, { outline: 0.045 });
      rail.position.set(side * (w * 0.5 - 0.25), thickness * 0.5 + 0.18, 0);
      group.add(rail);
    }

    for (let i = -2; i <= 2; i++) {
      const arrow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.44, 0.07, 0.65), assets.mat.yellow);
      arrow.position.set(0, thickness * 0.5 + 0.09, i * (slopeLen * 0.18));
      group.add(arrow);
    }
  }

  parent.add(group);

  const rampData = {
    cx,
    cz,
    halfW: w * 0.5,
    halfD: d * 0.5,
    yStart,
    yEnd,
    axis: 'z',
    dir: -1,
    isSlide: true,
    isDashFloor,
    dashSpeedZ,
    slideAccelZ,
    getHeightAt(x, z) {
      const t = THREE.MathUtils.clamp((cz + d * 0.5 - z) / d, 0, 1);
      return yStart + (yEnd - yStart) * t;
    }
  };
  ramps.push(rampData);
  return rampData;
}

/**
 * スピードブーストリング（くぐると前方へ爽快ダッシュ！）
 */
function createSpeedRing(parent, assets, speedRings, ringGeo, cfg) {
  const { x, y, z, boostVz = -17.5 } = cfg;
  const ringMat = createToonMaterial(0x42f5ff, {
    emissive: 0x00a8cc,
    emissiveIntensity: 0.45
  });
  const mesh = createToonMesh(ringGeo, ringMat, { outline: 0.045, castShadow: false });
  mesh.position.set(x, y, z);
  parent.add(mesh);

  const ring = {
    mesh,
    x,
    y,
    z,
    radius: 2.3,
    boostVz
  };
  speedRings.push(ring);
  return ring;
}

/**
 * 巨大風車の水平回転パドル足場（Section 2：飛び乗って渡る回転ブレード）
 */
function createWindmillPaddles(parent, assets, dynamicPlatforms, paddleGeo, cfg) {
  const { cx, cz, topY, orbitRadius = 4.9, omega = 0.82, bladeCount = 4 } = cfg;

  // 中央の風車塔ピラー＆風車小屋屋根
  const tower = new THREE.Group();
  tower.position.set(cx, topY, cz);

  const body = createToonMesh(
    new THREE.CylinderGeometry(1.35, 1.85, 8.5, 12),
    assets.mat.wood,
    { outline: 0.06 }
  );
  body.position.y = -2.2;
  tower.add(body);

  const roof = createToonMesh(
    new THREE.ConeGeometry(1.9, 2.4, 12),
    assets.mat.redCap,
    { outline: 0.055 }
  );
  roof.position.y = 3.2;
  tower.add(roof);
  parent.add(tower);

  const paddles = [];
  for (let i = 0; i < bladeCount; i++) {
    const baseAngle = (i / bladeCount) * Math.PI * 2;
    const px = cx + Math.cos(baseAngle) * orbitRadius;
    const pz = cz + Math.sin(baseAngle) * orbitRadius;

    const pGroup = new THREE.Group();
    pGroup.position.set(px, topY - 0.25, pz);

    const bladeMesh = createToonMesh(
      paddleGeo,
      i % 2 === 0 ? assets.mat.yellow : assets.mat.cream || assets.mat.white,
      { outline: 0.05 }
    );
    pGroup.add(bladeMesh);

    // 中心塔と繋ぐ腕木スポーク
    const arm = createToonMesh(
      new THREE.BoxGeometry(0.42, 0.36, orbitRadius),
      assets.mat.woodDark,
      { outline: 0.035, castShadow: false }
    );
    arm.position.set(0, -0.1, -orbitRadius * 0.4);
    pGroup.add(arm);

    parent.add(pGroup);

    const plat = {
      kind: 'windmill',
      shape: 'box',
      active: true,
      group: pGroup,
      hubX: cx,
      hubZ: cz,
      orbitRadius,
      omega,
      angle: baseAngle,
      cx: px,
      cz: pz,
      topY,
      halfW: 2.35,
      halfD: 2.35,
      dx: 0,
      dy: 0,
      dz: 0
    };
    dynamicPlatforms.push(plat);
    paddles.push(plat);
  }
  return paddles;
}

/**
 * 踏むと1.5秒後に揺れて落下し、3秒後に復活する「消える紅葉リーフ足場」（Section 3）
 */
function createVanishingLeaf(parent, leafGeo, veinGeo, leafMat, veinMat, dynamicPlatforms, cfg) {
  const { cx, cz, topY } = cfg;
  const group = new THREE.Group();
  group.position.set(cx, topY - 0.18, cz);

  const mesh = createToonMesh(leafGeo, leafMat, { outline: 0.05 });
  group.add(mesh);

  const vein = new THREE.Mesh(veinGeo, veinMat);
  vein.position.y = 0.2;
  group.add(vein);

  parent.add(group);

  const plat = {
    kind: 'vanish-leaf',
    shape: 'box',
    active: true,
    group,
    cx,
    cz,
    baseY: topY - 0.18,
    topY,
    halfW: 2.35,
    halfD: 2.35,
    dx: 0,
    dy: 0,
    dz: 0,
    state: 'idle', // 'idle' | 'shaking' | 'gone'
    timer: 0,
    onStep() {
      if (this.state === 'idle') {
        this.state = 'shaking';
        this.timer = 1.5;
      }
    }
  };
  dynamicPlatforms.push(plat);
  return plat;
}

export const COURSE4_WAYPOINTS = [
  { x: 0, y: 0, z: -2.0, narrow: false },
  { x: 0, y: -2.6, z: -14.0, narrow: false },
  { x: 0, y: -5.2, z: -30.5, narrow: false },
  { x: 0, y: -7.4, z: -45.0, narrow: false },
  { x: 0, y: -9.5, z: -55.0, narrow: true, jumpAt: true },
  { x: 0, y: -9.0, z: -63.0, narrow: false },
  // Section 2: 風車パドル＆横風ブリッジ
  { x: 0, y: -9.0, z: -67.2, narrow: true, jumpAt: true },
  { x: 0, y: -8.8, z: -77.0, narrow: true, jumpAt: true },
  { x: 0, y: -8.4, z: -91.0, narrow: false },
  { x: 1.0, y: -8.2, z: -104.5, narrow: true },
  { x: 0, y: -8.0, z: -118.5, narrow: false },
  // Section 3: 消える紅葉ブリッジ
  { x: 0, y: -8.0, z: -122.8, narrow: true, jumpAt: true },
  { x: -2.2, y: -7.8, z: -128.5, narrow: true, jumpAt: true },
  { x: 2.2, y: -7.6, z: -136.0, narrow: true, jumpAt: true },
  { x: -2.0, y: -7.4, z: -143.5, narrow: true, jumpAt: true },
  { x: 0, y: -7.2, z: -152.0, narrow: false },
  { x: 2.2, y: -7.0, z: -160.5, narrow: true, jumpAt: true },
  { x: -2.2, y: -6.8, z: -168.0, narrow: true, jumpAt: true },
  { x: 0, y: -6.6, z: -175.5, narrow: true, jumpAt: true },
  { x: 0, y: -6.5, z: -187.0, narrow: false }
];

/**
 * コース4：スカイ・スライダー
 */
export function buildCourse4World(scene) {
  const courseRoot = new THREE.Group();
  scene.add(courseRoot);

  // 雲の上の澄み切ったスカイブルーミスト
  scene.fog = new THREE.FogExp2(0xb8ecff, 0.0038);
  courseRoot.add(createSkyDome());

  const hemiLight = new THREE.HemisphereLight(0xdff7ff, 0x6ad65c, 1.18);
  hemiLight.position.set(0, 65, 0);
  courseRoot.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffdf0, 1.65);
  sunLight.position.set(24, 46, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 130;
  const d = 36;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  courseRoot.add(sunLight);
  courseRoot.add(sunLight.target);

  const assets = createSharedAssets();

  // はるか眼下に広がる雲海＆梢（高高度スカイコース演出）
  const cloudSeaMat = createToonMaterial(0xeaf8ff);
  const cloudSea = new THREE.Mesh(new THREE.PlaneGeometry(380, 440), cloudSeaMat);
  cloudSea.rotation.x = -Math.PI / 2;
  cloudSea.position.set(0, -34, -100);
  courseRoot.add(cloudSea);

  let seed = 4404;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 雲海から顔を覗かせる巨大樹の梢と浮かぶ雲島
  for (let i = 0; i < 36; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = side * (22 + rand() * 44);
    const tz = 15 - (i / 36) * 220;
    const tree = createCanopyTree(assets, i % 2 === 0, 2.0 + rand() * 1.3, i);
    tree.position.set(tx, -34, tz);
    courseRoot.add(tree);
  }

  const clouds = [];
  for (let i = 0; i < 18; i++) {
    const cGroup = new THREE.Group();
    for (const [ox, oy, oz, os] of [
      [0, 0, 0, 1.35],
      [-2.3, -0.3, 0.2, 0.95],
      [2.3, -0.25, -0.2, 1.0],
      [0.6, 0.85, 0.1, 0.8]
    ]) {
      const m = new THREE.Mesh(assets.geo.cloudBlob, assets.mat.cloud);
      m.position.set(ox, oy, oz);
      m.scale.setScalar(os);
      cGroup.add(m);
    }
    const cx = (i % 2 === 0 ? -1 : 1) * (18 + rand() * 34);
    const cy = -12 + rand() * 26;
    const cz = 12 - i * 12;
    cGroup.position.set(cx, cy, cz);
    cGroup.scale.setScalar(1.6 + rand() * 1.2);
    courseRoot.add(cGroup);
    clouds.push({ mesh: cGroup, baseX: cx, phase: rand() * Math.PI * 2, speed: 0.16 + rand() * 0.12 });
  }

  // 共有ジオメトリ＆マテリアル（コース4固有ギミック用）
  const dashBeltTex = createDashBeltTexture();
  const speedRingGeo = new THREE.TorusGeometry(2.3, 0.22, 8, 22);
  const paddleGeo = new THREE.BoxGeometry(4.7, 0.46, 4.7);
  const leafPlatGeo = new THREE.BoxGeometry(4.7, 0.36, 4.7);
  const leafVeinGeo = new THREE.BoxGeometry(0.32, 0.05, 3.8);
  const autumnOrangeMat = createToonMaterial(0xff8c2b);
  const autumnGoldMat = createToonMaterial(0xffc830);
  const autumnVeinMat = createToonMaterial(0xffe97d);
  const windStreakGeo = new THREE.BoxGeometry(2.6, 0.09, 0.12);
  const windStreakMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72
  });

  const boxPlatforms = [];
  const ramps = [];
  const turntables = [];
  const sweepers = [];
  const bouncePads = [];
  const pendulums = [];
  const dynamicPlatforms = [];
  const speedRings = [];
  const windZones = [];
  const windStreaks = [];
  const checkpoints = [];
  const pickups = [];

  // =========================================================================
  // SECTION 1: Mossy Log Slide & Speed-Boost Rings
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: 5.0,
    w: 13,
    h: 1.6,
    d: 12,
    topY: 0
  });
  for (const side of [-1, 1]) {
    const post = createToonMesh(assets.geo.gatePillar, assets.mat.skyBlue, { outline: 0.05 });
    post.position.set(side * 4.6, 2.5, -0.5);
    courseRoot.add(post);
  }
  const startBanner = createToonMesh(new THREE.BoxGeometry(10.6, 0.72, 0.72), assets.mat.yellow, {
    outline: 0.05
  });
  startBanner.position.set(0, 5.15, -0.5);
  courseRoot.add(startBanner);

  // 最初の坂道：乗るだけで高速ダッシュする矢印ベルト「ダッシュ床」 (Z: -1 -> -27, Y: 0 -> -5.2)
  createLogSlideRamp(courseRoot, assets, ramps, {
    cx: 0,
    cz: -14.0,
    w: 8.8,
    d: 26,
    yStart: 0,
    yEnd: -5.2,
    isDashFloor: true,
    dashTex: dashBeltTex,
    dashSpeedZ: -19.5,
    slideAccelZ: -18.0
  });
  createSpeedRing(courseRoot, assets, speedRings, speedRingGeo, { x: 0, y: -0.3, z: -9.5 });
  createSpeedRing(courseRoot, assets, speedRings, speedRingGeo, { x: 0, y: -2.4, z: -20.5 });

  // 中継踊り場
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -30.5,
    w: 10.5,
    h: 1.5,
    d: 7.5,
    topY: -5.2
  });

  // 第2ダッシュ床スロープ (Z: -34 -> -56, Y: -5.2 -> -9.5)
  createLogSlideRamp(courseRoot, assets, ramps, {
    cx: 0,
    cz: -45.0,
    w: 8.4,
    d: 22,
    yStart: -5.2,
    yEnd: -9.5,
    isDashFloor: true,
    dashTex: dashBeltTex,
    dashSpeedZ: -19.5,
    slideAccelZ: -18.0
  });
  createSpeedRing(courseRoot, assets, speedRings, speedRingGeo, {
    x: 0,
    y: -7.1,
    z: -53.5,
    boostVz: -19.0
  });

  // Checkpoint 1 (Zone 1 -> 2)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -63.0,
    w: 11,
    h: 1.5,
    d: 8.5,
    topY: -9.0
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 1,
    zoneIndex: 2,
    x: 0,
    y: -9.0,
    z: -62.8
  });

  // =========================================================================
  // SECTION 2: Giant Windmill Blades & Crosswinds
  // =========================================================================
  createWindmillPaddles(courseRoot, assets, dynamicPlatforms, paddleGeo, {
    cx: 0,
    cz: -77.0,
    topY: -8.8,
    orbitRadius: 4.8,
    omega: 0.78,
    bladeCount: 4
  });
  // 中央にも小さな安全飛び石を配置してCPU・初心者も渡りやすくする
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -77.0,
    w: 4.2,
    h: 1.2,
    d: 4.2,
    topY: -8.75
  });

  // 風車エリアの横風ゾーン1 (+X方向)
  windZones.push({
    minX: -12,
    maxX: 12,
    minZ: -86,
    maxZ: -68,
    minY: -13,
    maxY: -3,
    forceX: 4.4,
    forceZ: 0
  });

  // 中継雲アイランド
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -91.0,
    w: 9.5,
    h: 1.5,
    d: 7.5,
    topY: -8.4
  });

  // 横風スカイブリッジ + 風車スイーパーブレード
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -104.5,
    w: 5.8,
    h: 1.2,
    d: 19,
    topY: -8.2,
    isWooden: true
  });
  createSweeperBar(courseRoot, assets, sweepers, {
    cx: 0,
    cz: -104.5,
    y: -7.3,
    halfLen: 5.0,
    radius: 0.4,
    omega: -1.2
  });
  windZones.push({
    minX: -12,
    maxX: 12,
    minZ: -114,
    maxZ: -95,
    minY: -12,
    maxY: -3,
    forceX: -5.4,
    forceZ: 0
  });

  // 横風の可視ストリーム粒子（風向きが一目でわかる白い風線）
  for (let i = 0; i < 28; i++) {
    const isZone1 = i < 14;
    const mesh = new THREE.Mesh(windStreakGeo, windStreakMat);
    const sx = (rand() - 0.5) * 18;
    const sy = -7.6 + rand() * 3.2;
    const sz = isZone1 ? -69 - rand() * 16 : -96 - rand() * 17;
    mesh.position.set(sx, sy, sz);
    courseRoot.add(mesh);
    windStreaks.push({
      mesh,
      dir: isZone1 ? 1 : -1,
      speed: 14 + rand() * 7,
      baseY: sy,
      z: sz
    });
  }

  // Checkpoint 2 (Zone 2 -> 3)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -118.5,
    w: 11,
    h: 1.5,
    d: 8,
    topY: -8.0
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 2,
    zoneIndex: 3,
    x: 0,
    y: -8.0,
    z: -118.2
  });

  // =========================================================================
  // SECTION 3: Vanishing Autumn Leaf Bridges (~1.5s wobble -> drop, ~3s regen)
  // =========================================================================
  const leafSpecs = [
    [-2.2, -128.5, -7.8, 0],
    [2.2, -136.0, -7.6, 1],
    [-2.0, -143.5, -7.4, 0],
    [2.2, -160.5, -7.0, 1],
    [-2.2, -168.0, -6.8, 0],
    [0, -175.5, -6.6, 1]
  ];
  for (const [lx, lz, ly, colorIdx] of leafSpecs) {
    createVanishingLeaf(
      courseRoot,
      leafPlatGeo,
      leafVeinGeo,
      colorIdx === 0 ? autumnOrangeMat : autumnGoldMat,
      autumnVeinMat,
      dynamicPlatforms,
      { cx: lx, cz: lz, topY: ly }
    );
  }

  // Checkpoint 3 (紅葉ブリッジ中間セーフ島 + ピックアップ)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -152.0,
    w: 10.5,
    h: 1.5,
    d: 7.5,
    topY: -7.2
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 3,
    zoneIndex: 4,
    x: 0,
    y: -7.2,
    z: -151.8
  });

  // Cloud-Top Goal Platform
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -187.0,
    w: 15,
    h: 1.8,
    d: 16,
    topY: -6.5
  });
  const goal = createGoalArch(courseRoot, assets, 0, -6.5, -185.5);

  const startSpawn = new THREE.Vector3(0, 0.05, 7.0);

  return {
    id: 'course4',
    name: 'コース4：スカイ・スライダー',
    startSpawn,
    boxPlatforms,
    ramps,
    turntables,
    sweepers,
    bouncePads,
    pendulums,
    dynamicPlatforms,
    speedRings,
    windZones,
    bumpers: [],
    rollers: [],
    pushers: [],
    slime: null,
    checkpoints,
    pickups,
    waypoints: COURSE4_WAYPOINTS,
    goal,

    getProgress(pos, zone) {
      return zone * 1000 - pos.z;
    },

    isGoalReached(pos) {
      return (
        pos.z <= goal.triggerZ &&
        Math.abs(pos.x - goal.x) < 7.5 &&
        pos.y >= goal.y - 1.5
      );
    },

    update(dt, time, playerPos) {
      if (playerPos) {
        sunLight.position.set(playerPos.x + 22, playerPos.y + 38, playerPos.z + 18);
        sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z - 6);
        sunLight.target.updateMatrixWorld();
      }

      for (const sw of sweepers) {
        sw.angle += sw.omega * dt;
        sw.pivot.rotation.y = sw.angle;
      }

      for (const sr of speedRings) {
        sr.mesh.rotation.z = time * 2.4;
      }

      // ダッシュ床のシェブロン矢印ベルトを前方へ高速スクロール
      dashBeltTex.offset.y = -(time * 3.2) % 1;

      // 風車パドル＆消える紅葉足場の更新
      for (const plat of dynamicPlatforms) {
        if (plat.kind === 'windmill') {
          const prevX = plat.cx;
          const prevZ = plat.cz;
          plat.angle += plat.omega * dt;
          plat.cx = plat.hubX + Math.cos(plat.angle) * plat.orbitRadius;
          plat.cz = plat.hubZ + Math.sin(plat.angle) * plat.orbitRadius;
          plat.dx = plat.cx - prevX;
          plat.dz = plat.cz - prevZ;
          plat.dy = 0;
          plat.group.position.set(plat.cx, plat.topY - 0.25, plat.cz);
          plat.group.rotation.y = -plat.angle + Math.PI * 0.5;
        } else if (plat.kind === 'vanish-leaf') {
          plat.dx = 0;
          plat.dy = 0;
          plat.dz = 0;
          if (plat.state === 'shaking') {
            plat.timer -= dt;
            plat.group.position.x = plat.cx + Math.sin(time * 38) * 0.14;
            plat.group.rotation.z = Math.cos(time * 34) * 0.08;
            if (plat.timer <= 0) {
              plat.state = 'gone';
              plat.active = false;
              plat.timer = 3.0;
              plat.group.visible = false;
            }
          } else if (plat.state === 'gone') {
            plat.timer -= dt;
            if (plat.timer <= 0) {
              plat.state = 'idle';
              plat.active = true;
              plat.group.visible = true;
              plat.group.position.set(plat.cx, plat.baseY, plat.cz);
              plat.group.rotation.set(0, 0, 0);
            }
          }
        }
      }

      // 横風ストリーム粒子のアニメーション
      for (const ws of windStreaks) {
        ws.mesh.position.x += ws.dir * ws.speed * dt;
        if (ws.dir > 0 && ws.mesh.position.x > 11) ws.mesh.position.x = -11;
        if (ws.dir < 0 && ws.mesh.position.x < -11) ws.mesh.position.x = 11;
      }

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

      goal.crownGroup.rotation.y = time * 1.4;
      goal.crownGroup.position.y = 3.2 + Math.sin(time * 2.8) * 0.35;
      for (const c of clouds) {
        c.mesh.position.x = c.baseX + Math.sin(time * c.speed + c.phase) * 5.0;
      }
    },

    reset() {
      for (const cp of checkpoints) {
        cp.activated = false;
        cp.ringMat.color.setHex(0xffa45b);
        cp.ringMat.emissive.setHex(0x3b1808);
        cp.ringMat.emissiveIntensity = 0.25;
      }
      for (const plat of dynamicPlatforms) {
        if (plat.kind === 'vanish-leaf') {
          plat.state = 'idle';
          plat.active = true;
          plat.timer = 0;
          plat.group.visible = true;
          plat.group.position.set(plat.cx, plat.baseY, plat.cz);
          plat.group.rotation.set(0, 0, 0);
        }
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
