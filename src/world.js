import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';

/**
 * 鮮やかな黄緑＋芝の濃淡テクスチャをプロシージャル生成
 */
function createGrassTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#68d43b';
  ctx.fillRect(0, 0, size, size);

  const patches = [
    { color: '#7ee64a', count: 36, rMin: 12, rMax: 34 },
    { color: '#54bc2e', count: 32, rMin: 10, rMax: 30 },
    { color: '#94f05c', count: 16, rMin: 6, rMax: 18 }
  ];
  for (const p of patches) {
    ctx.fillStyle = p.color;
    for (let i = 0; i < p.count; i++) {
      ctx.beginPath();
      ctx.arc(
        Math.random() * size,
        Math.random() * size,
        p.rMin + Math.random() * (p.rMax - p.rMin),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 爽やかな青空と森のミストが溶け合うスカイドーム
 */
export function createSkyDome() {
  const geo = new THREE.SphereGeometry(290, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#3db0ff') },
      uMidColor: { value: new THREE.Color('#8be4ff') },
      uBottomColor: { value: new THREE.Color('#b6f0cf') }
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
        vec3 col = mix(uBottomColor, uMidColor, smoothstep(-0.08, 0.24, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * 共有ジオメトリ＆マテリアル群（ロード高速化＆高フレームレート維持）
 */
export function createSharedAssets() {
  const grassTex = createGrassTexture();
  const gradientMap = createToonMaterial(0xffffff).gradientMap;

  return {
    geo: {
      trunk: new THREE.CylinderGeometry(0.65, 1.05, 9.5, 8),
      puffBig: new THREE.SphereGeometry(3.2, 10, 8),
      puffMid: new THREE.SphereGeometry(2.3, 10, 8),
      pineCone1: new THREE.ConeGeometry(3.4, 4.4, 9),
      pineCone2: new THREE.ConeGeometry(2.6, 3.8, 9),
      pineCone3: new THREE.ConeGeometry(1.8, 3.2, 9),
      cloudBlob: new THREE.SphereGeometry(2.1, 10, 8),
      flowerPetal: new THREE.SphereGeometry(1.0, 10, 8),
      smallFlowerHead: new THREE.SphereGeometry(0.24, 8, 6),
      smallFlowerCenter: new THREE.SphereGeometry(0.11, 6, 6),
      floatingLeaf: new THREE.ConeGeometry(0.26, 0.55, 4),
      padSpot: new THREE.SphereGeometry(0.26, 8, 6),
      vineCoil: new THREE.TorusGeometry(0.75, 0.14, 7, 16),
      acornBody: new THREE.SphereGeometry(1.15, 12, 10),
      acornCap: new THREE.SphereGeometry(1.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48),
      ropeCyl: new THREE.CylinderGeometry(0.12, 0.12, 1, 7),
      gatePillar: new THREE.CylinderGeometry(0.38, 0.48, 5.2, 10),
      cpRing: new THREE.TorusGeometry(2.6, 0.18, 8, 22)
    },
    mat: {
      grassTop: new THREE.MeshToonMaterial({ map: grassTex, color: 0xffffff, gradientMap }),
      wood: createToonMaterial(0x9a623c),
      woodDark: createToonMaterial(0x744628),
      moss: createToonMaterial(0x52c738),
      mossLight: createToonMaterial(0x7de64c),
      trunk: createToonMaterial(0x7c4f32),
      leafPalette: [
        createToonMaterial(0x32ad46),
        createToonMaterial(0x47c741),
        createToonMaterial(0x289147),
        createToonMaterial(0x5fd63e)
      ],
      cloud: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      yellow: createToonMaterial(0xffde3b),
      gold: createToonMaterial(0xffc928),
      orange: createToonMaterial(0xff842b),
      white: createToonMaterial(0xffffff),
      pink: createToonMaterial(0xff67a6),
      skyBlue: createToonMaterial(0x4ecbff),
      redCap: createToonMaterial(0xf53d4f),
      magentaCap: createToonMaterial(0xe848b8),
      vine: createToonMaterial(0x38b33c),
      vineDark: createToonMaterial(0x278734),
      acornNut: createToonMaterial(0xb87439),
      acornCap: createToonMaterial(0x633b22),
      cpIdle: createToonMaterial(0xffa45b, { emissive: 0x3b1808, emissiveIntensity: 0.25 }),
      cpActive: createToonMaterial(0x2ef5a3),
      floatingLeafMats: [
        createToonMaterial(0x6be044),
        createToonMaterial(0xa4f04d),
        createToonMaterial(0xffe154),
        createToonMaterial(0xff85b8)
      ]
    }
  };
}

/**
 * 共有アセットで軽量な遠景ツリーを生成
 */
export function createCanopyTree(assets, isPine, scale, paletteIdx) {
  const g = new THREE.Group();
  const leafMat = assets.mat.leafPalette[paletteIdx % assets.mat.leafPalette.length];

  const trunk = new THREE.Mesh(assets.geo.trunk, assets.mat.trunk);
  trunk.position.y = 4.75;
  g.add(trunk);

  if (isPine) {
    const c1 = createToonMesh(assets.geo.pineCone1, leafMat, { outline: 0.08, castShadow: false, receiveShadow: false });
    c1.position.y = 8.4;
    const c2 = createToonMesh(assets.geo.pineCone2, leafMat, { outline: 0.08, castShadow: false, receiveShadow: false });
    c2.position.y = 11.1;
    const c3 = createToonMesh(assets.geo.pineCone3, leafMat, { outline: 0.07, castShadow: false, receiveShadow: false });
    c3.position.y = 13.4;
    g.add(c1, c2, c3);
  } else {
    const p1 = createToonMesh(assets.geo.puffBig, leafMat, { outline: 0.09, castShadow: false, receiveShadow: false });
    p1.position.set(0, 10.2, 0);
    const p2 = createToonMesh(assets.geo.puffMid, leafMat, { outline: 0.08, castShadow: false, receiveShadow: false });
    p2.position.set(-2.2, 9.2, 0.9);
    const p3 = createToonMesh(assets.geo.puffMid, leafMat, { outline: 0.08, castShadow: false, receiveShadow: false });
    p3.position.set(2.1, 9.3, -0.8);
    g.add(p1, p2, p3);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * 木製＋苔の浮島プラットフォームを生成
 */
export function createBoxPlatform(scene, assets, boxPlatforms, cfg) {
  const { cx, cz, w, h, d, topY, isWooden = true } = cfg;
  const group = new THREE.Group();
  group.position.set(cx, topY - h * 0.5, cz);

  const baseGeo = new THREE.BoxGeometry(w, h, d);
  const baseMesh = createToonMesh(baseGeo, isWooden ? assets.mat.wood : assets.mat.woodDark, {
    outline: 0.065
  });
  group.add(baseMesh);

  // 上面の鮮やかな苔・芝トッププレート
  const topGeo = new THREE.BoxGeometry(w + 0.16, 0.24, d + 0.16);
  const topMesh = createToonMesh(topGeo, assets.mat.grassTop, {
    outline: 0.05
  });
  topMesh.position.y = h * 0.5 - 0.08;
  group.add(topMesh);

  // 側面の装飾用小さな花
  const flowerMats = [assets.mat.pink, assets.mat.yellow, assets.mat.white, assets.mat.skyBlue];
  const cornerOffsets = [
    [-w * 0.44, d * 0.44],
    [w * 0.44, d * 0.44],
    [-w * 0.44, -d * 0.44],
    [w * 0.44, -d * 0.44]
  ];
  cornerOffsets.forEach(([fx, fz], idx) => {
    const fHead = createToonMesh(assets.geo.smallFlowerHead, flowerMats[idx % flowerMats.length], {
      outline: 0.025,
      castShadow: false
    });
    fHead.position.set(fx, h * 0.5 + 0.12, fz);
    fHead.scale.set(1.2, 0.55, 1.2);
    group.add(fHead);

    const fCenter = new THREE.Mesh(assets.geo.smallFlowerCenter, assets.mat.yellow);
    fCenter.position.set(fx, h * 0.5 + 0.2, fz);
    group.add(fCenter);
  });

  scene.add(group);
  boxPlatforms.push({
    cx,
    cz,
    halfW: w * 0.5,
    halfD: d * 0.5,
    topY,
    bottomY: topY - h
  });
  return group;
}

/**
 * 巨大回転フラワー・ターンテーブル（Spin Race ギミック）
 */
export function createFlowerTurntable(scene, assets, turntables, cfg) {
  const { cx, cz, topY, radius, omega, petalMat, centerMat, petalCount = 10 } = cfg;
  const group = new THREE.Group();
  group.position.set(cx, topY, cz);

  // メインの円盤（踏み面）
  const discH = 0.85;
  const discGeo = new THREE.CylinderGeometry(radius, radius * 0.94, discH, 24);
  const discMesh = createToonMesh(discGeo, centerMat, { outline: 0.065 });
  discMesh.position.y = -discH * 0.5;
  group.add(discMesh);

  // 中央の花粉クッション
  const coreGeo = new THREE.CylinderGeometry(radius * 0.36, radius * 0.4, 0.18, 16);
  const coreMesh = createToonMesh(coreGeo, assets.mat.yellow, { outline: 0.04, castShadow: false });
  coreMesh.position.y = 0.04;
  group.add(coreMesh);

  // 回転方向が直感的に分かる放射状ペタル＆模様
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2;
    const petal = createToonMesh(assets.geo.flowerPetal, petalMat, {
      outline: 0.055,
      castShadow: false
    });
    const petalDist = radius * 0.88;
    petal.position.set(Math.cos(a) * petalDist, -0.22, Math.sin(a) * petalDist);
    petal.scale.set(radius * 0.28, 0.34, radius * 0.28);
    group.add(petal);

    // 2枚おきに上面の回転インジケーター（白い小花びらライン）
    if (i % 2 === 0) {
      const strip = new THREE.Mesh(
        assets.geo.smallFlowerHead,
        i % 4 === 0 ? assets.mat.white : assets.mat.mossLight
      );
      strip.position.set(Math.cos(a) * (radius * 0.62), 0.03, Math.sin(a) * (radius * 0.62));
      strip.scale.set(1.6, 0.22, 1.6);
      group.add(strip);
    }
  }

  // 下部の茎ベース
  const stemGeo = new THREE.CylinderGeometry(radius * 0.22, radius * 0.14, 3.2, 10);
  const stem = createToonMesh(stemGeo, assets.mat.vineDark, { outline: 0.05, castShadow: false });
  stem.position.y = -discH - 1.5;
  group.add(stem);

  scene.add(group);
  const data = {
    group,
    cx,
    cz,
    topY,
    radius,
    omega,
    angle: 0
  };
  turntables.push(data);
  return data;
}

/**
 * 回転する蔓＆丸太のスイーパーバー
 */
export function createSweeperBar(scene, assets, sweepers, cfg) {
  const { cx, cz, y, halfLen, radius = 0.42, omega = -1.35 } = cfg;
  const pivot = new THREE.Group();
  pivot.position.set(cx, y, cz);

  // 中央ハブ
  const hubGeo = new THREE.CylinderGeometry(0.68, 0.78, 1.3, 12);
  const hub = createToonMesh(hubGeo, assets.mat.woodDark, { outline: 0.05 });
  pivot.add(hub);

  // 横長の丸太バー（ローカルX軸に沿う）
  const barGeo = new THREE.CylinderGeometry(radius, radius, halfLen * 2, 10);
  barGeo.rotateZ(Math.PI / 2);
  const bar = createToonMesh(barGeo, assets.mat.wood, { outline: 0.05 });
  pivot.add(bar);

  // 巻き付いた蔓リングと両端のアクセント
  for (const xOff of [-halfLen * 0.68, -halfLen * 0.3, halfLen * 0.3, halfLen * 0.68]) {
    const ring = createToonMesh(assets.geo.vineCoil, assets.mat.vine, {
      outline: 0.03,
      castShadow: false
    });
    ring.position.x = xOff;
    ring.rotation.y = Math.PI / 2;
    ring.scale.setScalar(radius * 1.45);
    pivot.add(ring);
  }

  scene.add(pivot);
  const data = { pivot, cx, cz, y, halfLen, radius, omega, angle: 0 };
  sweepers.push(data);
  return data;
}

/**
 * 蔓バネ・キノコトランポリン（Lily Leapers ギミック）
 */
export function createBouncePad(scene, assets, bouncePads, cfg) {
  const {
    x,
    y,
    z,
    radius = 3.2,
    bounceVy = 17.0,
    boostX = 0,
    boostZ = -6.0,
    tiltX = 0,
    tiltZ = 0,
    capMat = assets.mat.redCap,
    parentDisc = null,
    localRadius = 0,
    localAngle = 0
  } = cfg;

  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.rotation.set(tiltX, 0, tiltZ);

  // スカッシュ＆ストレッチ用サブグループ
  const visualGroup = new THREE.Group();
  root.add(visualGroup);

  // コイル状の蔓スプリング（3段）
  for (let i = 0; i < 3; i++) {
    const coil = createToonMesh(assets.geo.vineCoil, assets.mat.vine, {
      outline: 0.04,
      castShadow: false
    });
    coil.rotation.x = Math.PI / 2;
    coil.position.y = -0.55 - i * 0.42;
    coil.scale.setScalar(radius * (0.46 - i * 0.04));
    visualGroup.add(coil);
  }

  // バウンドドラム本体（キノコ傘クッション）
  const capGeo = new THREE.CylinderGeometry(radius, radius * 0.86, 0.72, 20);
  const cap = createToonMesh(capGeo, capMat, { outline: 0.06 });
  cap.position.y = -0.34;
  visualGroup.add(cap);

  // 中央のバウンド標的リング
  const ringGeo = new THREE.CylinderGeometry(radius * 0.52, radius * 0.55, 0.14, 16);
  const ring = createToonMesh(ringGeo, assets.mat.yellow, { outline: 0.035, castShadow: false });
  ring.position.y = 0.04;
  visualGroup.add(ring);

  // 白い水玉模様
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spot = new THREE.Mesh(assets.geo.padSpot, assets.mat.white);
    spot.position.set(Math.cos(a) * radius * 0.76, 0.05, Math.sin(a) * radius * 0.76);
    spot.scale.set(1.3, 0.35, 1.3);
    visualGroup.add(spot);
  }

  scene.add(root);

  const data = {
    root,
    visualGroup,
    x,
    y,
    z,
    radius,
    bounceVy,
    boostX,
    boostZ,
    tiltX,
    tiltZ,
    squashTimer: 0,
    parentDisc,
    localRadius,
    localAngle
  };
  bouncePads.push(data);
  return data;
}

/**
 * 吊り下げ巨大ドングリ振り子（Zone 3 ギミック）
 */
export function createSwingingAcorn(scene, assets, pendulums, cfg) {
  const { pivotX, pivotY, pivotZ, length = 7.4, amp = 0.68, speed = 2.1, phase = 0, rotY = 0 } = cfg;

  // 吊り下げ用の蔓アーチ支柱
  const archGroup = new THREE.Group();
  archGroup.position.set(pivotX, pivotY, pivotZ);
  archGroup.rotation.y = rotY;
  const beamGeo = new THREE.CylinderGeometry(0.32, 0.32, 9.6, 8);
  beamGeo.rotateZ(Math.PI / 2);
  const beam = createToonMesh(beamGeo, assets.mat.woodDark, { outline: 0.045, castShadow: false });
  archGroup.add(beam);
  scene.add(archGroup);

  const pivot = new THREE.Group();
  pivot.position.set(pivotX, pivotY, pivotZ);
  pivot.rotation.y = rotY;

  const rope = createToonMesh(assets.geo.ropeCyl, assets.mat.vine, {
    outline: 0.03,
    castShadow: false
  });
  rope.scale.set(1, length, 1);
  rope.position.y = -length * 0.5;
  pivot.add(rope);

  const bob = new THREE.Group();
  bob.position.y = -length;

  const nut = createToonMesh(assets.geo.acornBody, assets.mat.acornNut, { outline: 0.06 });
  nut.scale.set(1.0, 1.18, 1.0);
  bob.add(nut);

  const cap = createToonMesh(assets.geo.acornCap, assets.mat.acornCap, { outline: 0.06 });
  cap.position.y = 0.35;
  bob.add(cap);

  pivot.add(bob);
  scene.add(pivot);

  const data = {
    pivot,
    bob,
    pivotX,
    pivotY,
    pivotZ,
    length,
    amp,
    speed,
    phase,
    rotY,
    bobRadius: 1.25,
    worldPos: new THREE.Vector3(pivotX, pivotY - length, pivotZ),
    worldVel: new THREE.Vector3()
  };
  pendulums.push(data);
  return data;
}

/**
 * 発光フラワー・チェックポイントゲート
 */
export function createCheckpointGate(scene, assets, checkpoints, cfg) {
  const { id, zoneIndex, x, y, z, rotY = 0, respawnOffset = [0, 0.15, 0.8] } = cfg;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  for (const side of [-1, 1]) {
    const pillar = createToonMesh(assets.geo.gatePillar, assets.mat.wood, { outline: 0.05 });
    pillar.position.set(side * 3.1, 2.5, 0);
    group.add(pillar);

    const flower = createToonMesh(assets.geo.smallFlowerHead, assets.mat.pink, {
      outline: 0.04,
      castShadow: false
    });
    flower.position.set(side * 3.1, 5.2, 0);
    flower.scale.set(2.4, 2.4, 2.4);
    group.add(flower);
  }

  // 発光リング（通過で色が変化）
  const ringMat = assets.mat.cpIdle.clone();
  const glowRing = createToonMesh(assets.geo.cpRing, ringMat, {
    outline: 0.045,
    castShadow: false
  });
  glowRing.position.set(0, 2.8, 0);
  group.add(glowRing);

  scene.add(group);
  const cp = {
    id,
    zoneIndex,
    x,
    y,
    z,
    respawnPos: new THREE.Vector3(
      x + respawnOffset[0],
      y + respawnOffset[1],
      z + respawnOffset[2]
    ),
    activated: false,
    glowRing,
    ringMat
  };
  checkpoints.push(cp);
  return cp;
}

/**
 * Zone 4: 森のクラウン・ゴールアーチ＆黄金のニンジンクラウン
 */
export function createGoalArch(scene, assets, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  // 両サイドの太い木柱
  for (const side of [-1, 1]) {
    const pillarGeo = new THREE.CylinderGeometry(0.55, 0.72, 7.6, 10);
    const pillar = createToonMesh(pillarGeo, assets.mat.wood, { outline: 0.06 });
    pillar.position.set(side * 4.8, 3.8, 0);
    group.add(pillar);
  }

  // 上部の木製アーチ梁
  const topBeamGeo = new THREE.BoxGeometry(11.4, 1.1, 1.2);
  const topBeam = createToonMesh(topBeamGeo, assets.mat.wood, { outline: 0.065 });
  topBeam.position.set(0, 7.4, 0);
  group.add(topBeam);

  // アーチを彩るカラフルな花飾り
  const flowerMats = [assets.mat.pink, assets.mat.yellow, assets.mat.skyBlue, assets.mat.orange, assets.mat.white];
  for (let i = -4; i <= 4; i++) {
    const f = createToonMesh(assets.geo.smallFlowerHead, flowerMats[Math.abs(i) % flowerMats.length], {
      outline: 0.035,
      castShadow: false
    });
    f.position.set(i * 1.15, 8.1 + Math.cos(i * 0.4) * 0.25, 0.55);
    f.scale.set(2.1, 2.1, 1.1);
    group.add(f);
  }

  // ゴール奥に浮かぶ黄金のニンジン＆王冠トロフィー
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 3.2, -2.5);

  const carrotGeo = new THREE.ConeGeometry(0.75, 2.5, 10);
  carrotGeo.rotateX(Math.PI);
  const carrot = createToonMesh(carrotGeo, assets.mat.gold, { outline: 0.06 });
  crownGroup.add(carrot);

  // 王冠バンド＆尖り
  const crownBand = createToonMesh(new THREE.TorusGeometry(0.85, 0.2, 8, 16), assets.mat.yellow, {
    outline: 0.05
  });
  crownBand.rotation.x = Math.PI / 2;
  crownBand.position.y = 1.25;
  crownGroup.add(crownBand);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = createToonMesh(new THREE.ConeGeometry(0.24, 0.65, 6), assets.mat.gold, {
      outline: 0.035
    });
    spike.position.set(Math.cos(a) * 0.78, 1.65, Math.sin(a) * 0.78);
    crownGroup.add(spike);
  }

  // 葉っぱトップ
  const leafTop = createToonMesh(new THREE.ConeGeometry(0.42, 0.9, 6), assets.mat.mossLight, {
    outline: 0.04
  });
  leafTop.position.y = 1.85;
  crownGroup.add(leafTop);

  group.add(crownGroup);
  scene.add(group);

  return {
    x,
    y,
    z,
    triggerZ: z + 0.6,
    crownGroup
  };
}

/**
 * コース上のバブルランチャー・アイテムボックス（浮遊＋虹色バブルオーブ）
 */
export function createLauncherPickup(parent, assets, pickups, cfg) {
  const { x, y, z, id = pickups.length } = cfg;
  const root = new THREE.Group();
  root.position.set(x, y, z);

  // 台座リング
  const baseRing = createToonMesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.22, 16),
    assets.mat.skyBlue,
    { outline: 0.04, castShadow: false }
  );
  baseRing.position.y = 0.11;
  root.add(baseRing);

  const glowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.82, 16),
    new THREE.MeshBasicMaterial({
      color: 0x8ef5ff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    })
  );
  glowDisc.rotation.x = -Math.PI / 2;
  glowDisc.position.y = 0.24;
  root.add(glowDisc);

  // 浮遊するバブルオーブ＋ミニ・バブルランチャー
  const floatGroup = new THREE.Group();
  floatGroup.position.y = 1.35;
  root.add(floatGroup);

  const orbMat = createToonMaterial(0x88f2ff, {
    transparent: true,
    opacity: 0.38,
    depthWrite: false
  });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 14), orbMat);
  floatGroup.add(orb);

  const orbHi = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
  );
  orbHi.position.set(-0.36, 0.38, 0.52);
  floatGroup.add(orbHi);

  // ミニチュア・バブルランチャー本体
  const gunGroup = new THREE.Group();
  gunGroup.rotation.z = 0.2;
  const body = createToonMesh(
    new THREE.CapsuleGeometry(0.22, 0.45, 6, 10),
    assets.mat.skyBlue,
    { outline: 0.03, castShadow: false }
  );
  body.rotation.x = Math.PI / 2;
  gunGroup.add(body);

  const nozzle = createToonMesh(
    new THREE.TorusGeometry(0.2, 0.055, 6, 14),
    assets.mat.yellow,
    { outline: 0.025, castShadow: false }
  );
  nozzle.position.z = 0.38;
  gunGroup.add(nozzle);

  const tank = createToonMesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    assets.mat.pink,
    { outline: 0.025, castShadow: false }
  );
  tank.position.set(0, 0.25, -0.05);
  gunGroup.add(tank);

  floatGroup.add(gunGroup);
  parent.add(root);

  const item = {
    id,
    x,
    y,
    z,
    root,
    floatGroup,
    gunGroup,
    active: true,
    respawnTimer: 0,
    phase: id * 1.3
  };
  pickups.push(item);
  return item;
}

export const COURSE1_WAYPOINTS = [
  { x: 0, y: 0, z: -1.5, narrow: false, jumpAt: true },
  { x: 0, y: 0, z: -10.5, narrow: false },
  { x: -3.0, y: 0.2, z: -23.2, narrow: false },
  { x: 3.0, y: 0.4, z: -35.5, narrow: false },
  { x: 0, y: 0.6, z: -47.8, narrow: false },
  { x: 0, y: 0.8, z: -58.5, narrow: false },
  { x: 0, y: 0.8, z: -62.2, narrow: true, jumpAt: true },
  { x: 0, y: 0.6, z: -69.5, narrow: true, isPad: true },
  { x: -4.2, y: 1.2, z: -81.5, narrow: true, isPad: true },
  { x: 4.2, y: 1.8, z: -93.5, narrow: true, isPad: true },
  { x: 0, y: 2.2, z: -106.0, narrow: true, isPad: true },
  { x: 0, y: 2.8, z: -119.5, narrow: true, isPad: true },
  { x: 0, y: 3.4, z: -130.0, narrow: false },
  { x: 0, y: 3.4, z: -140.0, narrow: true },
  { x: 0, y: 3.4, z: -150.2, narrow: true, jumpAt: true },
  { x: 0, y: 3.6, z: -159.5, narrow: false },
  { x: 0, y: 4.2, z: -174.5, narrow: false },
  { x: 0, y: 4.8, z: -184.8, narrow: true },
  { x: 0, y: 5.0, z: -193.2, narrow: true },
  { x: 0, y: 5.2, z: -206.5, narrow: false }
];

/**
 * Fall Guys 風・深い森の空中アスレチック4ゾーンを構築
 */
export function buildForestWorld(scene) {
  const courseRoot = new THREE.Group();
  scene.add(courseRoot);

  // 柔らかい森のグリーンミスト＋青空スカイドーム
  scene.fog = new THREE.FogExp2(0x9ee6cb, 0.0052);
  courseRoot.add(createSkyDome());

  // 明るい太陽光＋森の環境光
  const hemiLight = new THREE.HemisphereLight(0xc8f0ff, 0x4fb83a, 1.1);
  hemiLight.position.set(0, 50, 0);
  courseRoot.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbe8, 1.65);
  sunLight.position.set(22, 38, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 115;
  const d = 34;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  courseRoot.add(sunLight);
  courseRoot.add(sunLight.target);

  const assets = createSharedAssets();

  // 下層に広がる深い森のキャノピー地面
  const canopyGround = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 420),
    createToonMaterial(0x3ba83f)
  );
  canopyGround.rotation.x = -Math.PI / 2;
  canopyGround.position.set(0, -24, -100);
  courseRoot.add(canopyGround);

  // 擬似乱数（毎回美しいレイアウトを再現）
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // コース両脇＆下層の深い森ツリー群（共有ジオメトリ＆マテリアルで高速）
  for (let i = 0; i < 68; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (22 + rand() * 44);
    const z = 25 - (i / 68) * 265 + (rand() - 0.5) * 14;
    const scale = 1.45 + rand() * 1.35;
    const tree = createCanopyTree(assets, i % 3 === 0, scale, i);
    tree.position.set(x, -24, z);
    tree.rotation.y = rand() * Math.PI * 2;
    courseRoot.add(tree);
  }

  // 下層を漂う浮遊リーフ（コース下の空気感演出）
  const floatingLeaves = [];
  for (let i = 0; i < 42; i++) {
    const leaf = new THREE.Mesh(
      assets.geo.floatingLeaf,
      assets.mat.floatingLeafMats[i % assets.mat.floatingLeafMats.length]
    );
    const lx = (rand() - 0.5) * 44;
    const ly = -12 + rand() * 14;
    const lz = 10 - rand() * 230;
    leaf.position.set(lx, ly, lz);
    leaf.scale.setScalar(0.9 + rand() * 0.8);
    courseRoot.add(leaf);
    floatingLeaves.push({
      mesh: leaf,
      baseX: lx,
      baseY: ly,
      phase: rand() * Math.PI * 2,
      speed: 0.7 + rand() * 0.9
    });
  }

  // 青空のカートゥーン雲
  const clouds = [];
  for (let i = 0; i < 10; i++) {
    const cGroup = new THREE.Group();
    const offsets = [
      [0, 0, 0, 1.15],
      [-2.1, -0.35, 0.2, 0.82],
      [2.1, -0.25, -0.2, 0.88],
      [0.7, 0.85, 0.1, 0.72]
    ];
    for (const [ox, oy, oz, os] of offsets) {
      const m = new THREE.Mesh(assets.geo.cloudBlob, assets.mat.cloud);
      m.position.set(ox, oy, oz);
      m.scale.setScalar(os);
      cGroup.add(m);
    }
    const cx = (i % 2 === 0 ? -1 : 1) * (28 + rand() * 32);
    const cy = 22 + rand() * 12;
    const cz = 15 - i * 26;
    cGroup.position.set(cx, cy, cz);
    cGroup.scale.setScalar(1.5 + rand() * 1.1);
    courseRoot.add(cGroup);
    clouds.push({ mesh: cGroup, baseX: cx, phase: rand() * Math.PI * 2, speed: 0.12 + rand() * 0.1 });
  }

  const boxPlatforms = [];
  const turntables = [];
  const sweepers = [];
  const bouncePads = [];
  const pendulums = [];
  const checkpoints = [];
  const pickups = [];

  // =========================================================================
  // ZONE 1: Starting Gate & Flower Turntables ("Spin Race")
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: 4,
    w: 12,
    h: 1.5,
    d: 12,
    topY: 0
  });

  // スタートゲートアーチ
  for (const side of [-1, 1]) {
    const post = createToonMesh(assets.geo.gatePillar, assets.mat.wood, { outline: 0.05 });
    post.position.set(side * 4.5, 2.5, -0.8);
    courseRoot.add(post);
  }
  const startBanner = createToonMesh(new THREE.BoxGeometry(10.2, 0.7, 0.7), assets.mat.yellow, {
    outline: 0.05
  });
  startBanner.position.set(0, 5.1, -0.8);
  courseRoot.add(startBanner);

  // 回転花ディスク 1〜4
  createFlowerTurntable(courseRoot, assets, turntables, {
    cx: 0,
    cz: -10.5,
    topY: 0,
    radius: 6.2,
    omega: 0.95,
    petalMat: assets.mat.white,
    centerMat: assets.mat.mossLight
  });
  createSweeperBar(courseRoot, assets, sweepers, {
    cx: 0,
    cz: -10.5,
    y: 0.9,
    halfLen: 5.5,
    radius: 0.42,
    omega: -1.35
  });

  createFlowerTurntable(courseRoot, assets, turntables, {
    cx: -3.0,
    cz: -23.2,
    topY: 0.2,
    radius: 6.0,
    omega: -1.15,
    petalMat: assets.mat.yellow,
    centerMat: assets.mat.orange
  });

  createFlowerTurntable(courseRoot, assets, turntables, {
    cx: 3.0,
    cz: -35.5,
    topY: 0.4,
    radius: 6.0,
    omega: 1.3,
    petalMat: assets.mat.pink,
    centerMat: assets.mat.white
  });
  createSweeperBar(courseRoot, assets, sweepers, {
    cx: 3.0,
    cz: -35.5,
    y: 1.3,
    halfLen: 5.3,
    radius: 0.42,
    omega: -1.45
  });

  createFlowerTurntable(courseRoot, assets, turntables, {
    cx: 0,
    cz: -47.8,
    topY: 0.6,
    radius: 5.8,
    omega: -1.25,
    petalMat: assets.mat.skyBlue,
    centerMat: assets.mat.mossLight
  });

  // Checkpoint 1 プラットフォーム (Zone 1 -> Zone 2)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -59.0,
    w: 11,
    h: 1.5,
    d: 8,
    topY: 0.8
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 1,
    zoneIndex: 2,
    x: 0,
    y: 0.8,
    z: -58.5
  });
  // バブルランチャー・ピックアップ 1 (スタート直後の台座 & CP1)
  createLauncherPickup(courseRoot, assets, pickups, { x: 0, y: 0, z: 0.6 });
  createLauncherPickup(courseRoot, assets, pickups, { x: -3.6, y: 0.8, z: -59.8 });

  // =========================================================================
  // ZONE 2: Vine-Spring Bounce Pads ("Lily Leapers")
  // =========================================================================
  // 下段の安全ルート（大きめドラム）
  createBouncePad(courseRoot, assets, bouncePads, {
    x: 0,
    y: 0.6,
    z: -69.5,
    radius: 3.5,
    bounceVy: 16.5,
    boostZ: -5.5,
    capMat: assets.mat.redCap
  });
  createBouncePad(courseRoot, assets, bouncePads, {
    x: -4.2,
    y: 1.2,
    z: -81.5,
    radius: 3.4,
    bounceVy: 17.0,
    boostZ: -6.0,
    capMat: assets.mat.redCap
  });
  createBouncePad(courseRoot, assets, bouncePads, {
    x: 4.2,
    y: 1.8,
    z: -93.5,
    radius: 3.4,
    bounceVy: 17.0,
    boostZ: -6.0,
    capMat: assets.mat.redCap
  });
  // 斜め前方へ大ジャンプさせる角度付きバウンドパッド
  createBouncePad(courseRoot, assets, bouncePads, {
    x: 0,
    y: 2.2,
    z: -106.0,
    radius: 3.5,
    bounceVy: 16.5,
    boostZ: -11.2,
    tiltX: 0.28,
    capMat: assets.mat.orange
  });
  createBouncePad(courseRoot, assets, bouncePads, {
    x: 0,
    y: 2.8,
    z: -119.5,
    radius: 3.5,
    bounceVy: 15.5,
    boostZ: -5.5,
    capMat: assets.mat.redCap
  });

  // 上段の高速ハイ・ルート（角度付き斜めバウンドでショートカット）
  createBouncePad(courseRoot, assets, bouncePads, {
    x: 6.4,
    y: 2.6,
    z: -75.0,
    radius: 3.0,
    bounceVy: 17.8,
    boostX: -3.2,
    boostZ: -11.5,
    tiltX: 0.26,
    tiltZ: 0.14,
    capMat: assets.mat.magentaCap
  });
  createBouncePad(courseRoot, assets, bouncePads, {
    x: 0,
    y: 5.2,
    z: -91.5,
    radius: 3.1,
    bounceVy: 17.5,
    boostZ: -12.5,
    tiltX: 0.28,
    capMat: assets.mat.magentaCap
  });
  createBouncePad(courseRoot, assets, bouncePads, {
    x: -6.4,
    y: 4.5,
    z: -108.5,
    radius: 3.0,
    bounceVy: 16.5,
    boostX: 4.0,
    boostZ: -11.2,
    tiltX: 0.26,
    tiltZ: -0.16,
    capMat: assets.mat.magentaCap
  });

  // Checkpoint 2 プラットフォーム (Zone 2 -> Zone 3)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -130.5,
    w: 12,
    h: 1.5,
    d: 8,
    topY: 3.4
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 2,
    zoneIndex: 3,
    x: 0,
    y: 3.4,
    z: -130.0
  });
  createLauncherPickup(courseRoot, assets, pickups, { x: 3.8, y: 3.4, z: -131.2 });

  // =========================================================================
  // ZONE 3: Hybrid Gauntlet (Spinning Flowers + Mounted Springs + Swinging Acorns)
  // =========================================================================
  // 狭い苔ブリッジ1 + 2連スイング・巨大ドングリ
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -143.0,
    w: 5.6,
    h: 1.2,
    d: 17,
    topY: 3.4,
    isWooden: false
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: 0,
    pivotY: 12.2,
    pivotZ: -140.2,
    length: 7.3,
    amp: 0.66,
    speed: 2.05,
    phase: 0
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: 0,
    pivotY: 12.2,
    pivotZ: -146.5,
    length: 7.3,
    amp: 0.66,
    speed: 2.15,
    phase: Math.PI
  });

  // ハイブリッド回転花ディスク1（蔓バネパッド2基を搭載して公転！）
  const hybridDisc1 = createFlowerTurntable(courseRoot, assets, turntables, {
    cx: 0,
    cz: -159.5,
    topY: 3.6,
    radius: 6.8,
    omega: 0.9,
    petalMat: assets.mat.yellow,
    centerMat: assets.mat.mossLight
  });
  for (const ang of [0, Math.PI]) {
    createBouncePad(courseRoot, assets, bouncePads, {
      x: 0,
      y: 4.15,
      z: -159.5,
      radius: 2.1,
      bounceVy: 16.5,
      boostZ: -6.5,
      capMat: assets.mat.redCap,
      parentDisc: hybridDisc1,
      localRadius: 3.8,
      localAngle: ang
    });
  }

  // ハイブリッド回転花ディスク2（蔓バネパッド2基＋スイーパーバー）
  const hybridDisc2 = createFlowerTurntable(courseRoot, assets, turntables, {
    cx: 0,
    cz: -174.5,
    topY: 4.2,
    radius: 6.8,
    omega: -1.05,
    petalMat: assets.mat.pink,
    centerMat: assets.mat.skyBlue
  });
  for (const ang of [Math.PI * 0.5, Math.PI * 1.5]) {
    createBouncePad(courseRoot, assets, bouncePads, {
      x: 0,
      y: 4.75,
      z: -174.5,
      radius: 2.1,
      bounceVy: 16.5,
      boostZ: -7.5,
      capMat: assets.mat.magentaCap,
      parentDisc: hybridDisc2,
      localRadius: 3.8,
      localAngle: ang
    });
  }
  createSweeperBar(courseRoot, assets, sweepers, {
    cx: 0,
    cz: -174.5,
    y: 5.15,
    halfLen: 5.6,
    radius: 0.42,
    omega: 1.1
  });

  // Checkpoint 3 プラットフォーム (Zone 3 -> Zone 4 ファイナルブリッジ手前)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -185.0,
    w: 9.5,
    h: 1.4,
    d: 6.5,
    topY: 4.8
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 3,
    zoneIndex: 4,
    x: 0,
    y: 4.8,
    z: -184.8
  });
  createLauncherPickup(courseRoot, assets, pickups, { x: -3.2, y: 4.8, z: -185.4 });

  // ファイナル苔ブリッジ + スイングドングリ
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -193.2,
    w: 5.6,
    h: 1.2,
    d: 10.5,
    topY: 5.0,
    isWooden: false
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: 0,
    pivotY: 13.8,
    pivotZ: -193.2,
    length: 7.3,
    amp: 0.72,
    speed: 2.35,
    phase: 0.6
  });

  // =========================================================================
  // ZONE 4: Forest Crown Goal Arch
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -206.5,
    w: 14,
    h: 1.6,
    d: 16,
    topY: 5.2
  });
  const goal = createGoalArch(courseRoot, assets, 0, 5.2, -204.5);

  const startSpawn = new THREE.Vector3(0, 0.05, 7.0);

  return {
    id: 'course1',
    name: 'コース1：もりもりアスレチック',
    startSpawn,
    boxPlatforms,
    ramps: [],
    turntables,
    sweepers,
    bouncePads,
    pendulums,
    bumpers: [],
    rollers: [],
    pushers: [],
    slime: null,
    checkpoints,
    pickups,
    waypoints: COURSE1_WAYPOINTS,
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

    /**
     * プレイヤー位置に合わせて影カメラを追従させ、全ギミックをアニメーション更新
     */
    update(dt, time, playerPos) {
      // 太陽光シャドウをプレイヤー周辺へ追従
      if (playerPos) {
        sunLight.position.set(playerPos.x + 20, playerPos.y + 36, playerPos.z + 18);
        sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z - 6);
        sunLight.target.updateMatrixWorld();
      }

      // 1. 回転花ディスク更新
      for (const disc of turntables) {
        disc.angle += disc.omega * dt;
        disc.group.rotation.y = disc.angle;
      }

      // 2. スイーパーバー更新
      for (const sw of sweepers) {
        sw.angle += sw.omega * dt;
        sw.pivot.rotation.y = sw.angle;
      }

      // 3. 蔓バネパッド更新（回転ディスク搭載型の公転位置＋スカッシュ＆ストレッチ）
      for (const pad of bouncePads) {
        if (pad.parentDisc) {
          const totalAngle = pad.parentDisc.angle + pad.localAngle;
          // Three.js の rotation.y 回転規約に一致させる
          pad.x = pad.parentDisc.cx + Math.sin(totalAngle) * pad.localRadius;
          pad.z = pad.parentDisc.cz + Math.cos(totalAngle) * pad.localRadius;
          pad.root.position.set(pad.x, pad.y, pad.z);
        }

        if (pad.squashTimer > 0) {
          pad.squashTimer = Math.max(0, pad.squashTimer - dt);
          const p = 1 - pad.squashTimer / 0.42;
          const wave = Math.sin(p * Math.PI * 3.2) * Math.exp(-p * 3.8);
          const sy = 1 + wave * 0.45;
          const sxz = 1 - wave * 0.24;
          pad.visualGroup.scale.set(sxz, sy, sxz);
        } else {
          pad.visualGroup.scale.set(1, 1, 1);
        }
      }

      // 4. スイング巨大ドングリ更新（スイング速度ベクトルも計算）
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

      // 5. バブルランチャー・ピックアップの浮遊アニメーション＆再スポーン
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

      // 6. ゴール黄金ニンジンクラウン浮遊＆回転
      goal.crownGroup.rotation.y = time * 1.4;
      goal.crownGroup.position.y = 3.2 + Math.sin(time * 2.8) * 0.35;

      // 7. 浮遊リーフ＆雲のアニメーション
      for (const lf of floatingLeaves) {
        lf.mesh.position.x = lf.baseX + Math.sin(time * lf.speed + lf.phase) * 1.8;
        lf.mesh.position.y = lf.baseY + Math.cos(time * lf.speed * 0.8 + lf.phase) * 0.9;
        lf.mesh.rotation.y = time * lf.speed * 1.6;
        lf.mesh.rotation.z = Math.sin(time * lf.speed + lf.phase) * 0.6;
      }
      for (const c of clouds) {
        c.mesh.position.x = c.baseX + Math.sin(time * c.speed + c.phase) * 4.5;
      }
    },

    reset() {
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
