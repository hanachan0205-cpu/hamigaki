import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';
import {
  createSharedAssets,
  createSkyDome,
  createCanopyTree,
  createBoxPlatform,
  createBouncePad,
  createSwingingAcorn,
  createCheckpointGate,
  createGoalArch,
  createLauncherPickup
} from './world.js';

const TILE_SIZE = 2.2;
const TILE_PITCH = 2.5;
const TILE_THICKNESS = 0.52;
const INNER_HIT_HALF = TILE_SIZE * 0.5 * 0.7; // 内側70%判定（斜め角の誤踏み防止）

// =========================================================================
// 数学的に検証済みの3ステージ一筆書き（ハミルトン経路）レイアウト定義
// col: 左(0)→右, row: 南(+Z, 0)→北(-Z)
// =========================================================================
const STAGE_DEFS = [
  {
    id: 1,
    name: '入門・12マス',
    zoneIndex: 1,
    cols: 3,
    rows: 5,
    topY: 0,
    row0Z: -3.0,
    entryRespawn: new THREE.Vector3(0, 0.08, 0.6),
    pillars: [
      [0, 2],
      [1, 2],
      [2, 4]
    ],
    // 12タイル完全直交パス（開始 [2,0] → 終了 [1,4]）
    solution: [
      [2, 0],
      [1, 0],
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 2],
      [2, 3],
      [1, 3],
      [0, 3],
      [0, 4],
      [1, 4]
    ],
    thinkCorners: new Set([2, 5, 8, 10])
  },
  {
    id: 2,
    name: '中級・18マス',
    zoneIndex: 2,
    cols: 4,
    rows: 5,
    topY: 0,
    row0Z: -43.0,
    entryRespawn: new THREE.Vector3(0, 0.08, -38.8),
    pillars: [
      [1, 2],
      [1, 3]
    ],
    // 18タイル完全直交パス（開始 [0,0] → 終了 [3,4]）
    solution: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [3, 1],
      [2, 1],
      [1, 1],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 4],
      [2, 4],
      [2, 3],
      [2, 2],
      [3, 2],
      [3, 3],
      [3, 4]
    ],
    thinkCorners: new Set([3, 7, 10, 12, 15])
  },
  {
    id: 3,
    name: '上級・24マス',
    zoneIndex: 3,
    cols: 5,
    rows: 5,
    topY: 3.8,
    row0Z: -82.0,
    entryRespawn: new THREE.Vector3(0, 3.88, -77.6),
    pillars: [[2, 2]],
    // 24タイル中央柱ぐるっとラップアラウンド（開始 [1,0] → 終了 [2,4]）
    solution: [
      [1, 0],
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 4],
      [1, 3],
      [1, 2],
      [1, 1],
      [2, 1],
      [2, 0],
      [3, 0],
      [4, 0],
      [4, 1],
      [3, 1],
      [3, 2],
      [4, 2],
      [4, 3],
      [4, 4],
      [3, 4],
      [3, 3],
      [2, 3],
      [2, 4]
    ],
    thinkCorners: new Set([1, 5, 6, 9, 13, 16, 19, 21])
  }
];

function gridToWorld(def, col, row) {
  const x = (col - (def.cols - 1) * 0.5) * TILE_PITCH;
  const z = def.row0Z - row * TILE_PITCH;
  return { x, z };
}

/**
 * ゲート上部に掲げる進捗カウンター看板（CanvasTexture）
 */
function createCounterSign(label, total) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (count, status = 'normal') => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // カートゥーン角丸ボード
    const pad = 12;
    const w = canvas.width - pad * 2;
    const h = canvas.height - pad * 2;
    const r = 28;
    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.lineTo(pad + w - r, pad);
    ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r);
    ctx.lineTo(pad + w, pad + h - r);
    ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h);
    ctx.lineTo(pad + r, pad + h);
    ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r);
    ctx.lineTo(pad, pad + r);
    ctx.quadraticCurveTo(pad, pad, pad + r, pad);
    ctx.closePath();

    if (status === 'clear') {
      ctx.fillStyle = '#ffe13b';
    } else if (status === 'error') {
      ctx.fillStyle = '#ff5268';
    } else {
      ctx.fillStyle = '#1b3556';
    }
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#18151f';
    ctx.stroke();

    // 上段ステージ名
    ctx.font = 'bold 34px "Fredoka", "M PLUS Rounded 1c", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = status === 'clear' ? '#18151f' : '#9cf8ff';
    ctx.fillText(label, canvas.width / 2, 54);

    // 下段カウント
    const text = status === 'clear' ? `★ ${count} / ${total} CLEAR! ★` : `${count} / ${total}`;
    ctx.font = 'bold 64px "Fredoka", "M PLUS Rounded 1c", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#18151f';
    ctx.strokeText(text, canvas.width / 2, 114);
    ctx.fillStyle = status === 'clear' ? '#fff7cf' : '#ffffff';
    ctx.fillText(text, canvas.width / 2, 114);

    tex.needsUpdate = true;
  };

  draw(0, 'normal');

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.92), mat);
  return { mesh: plane, texture: tex, draw };
}

/**
 * 遺跡の石柱（グリッド内の障害物＆外枠装飾用）
 */
function createRuinPillar(parent, shared, x, baseY, z, height = 2.6, isTall = false) {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);

  const h = isTall ? 4.2 : height;
  const plinth = createToonMesh(shared.pillarPlinthGeo, shared.stoneDarkMat, { outline: 0.045 });
  plinth.position.y = 0.22;
  g.add(plinth);

  const shaft = createToonMesh(
    new THREE.BoxGeometry(1.55, h, 1.55),
    shared.stonePillarMat,
    { outline: 0.055 }
  );
  shaft.position.y = 0.4 + h * 0.5;
  g.add(shaft);

  const cap = createToonMesh(shared.pillarCapGeo, shared.mossTopMat, { outline: 0.045 });
  cap.position.y = 0.4 + h + 0.14;
  g.add(cap);

  // 小さな発光ルーン結晶（上部のアクセント）
  const crystal = createToonMesh(shared.crystalGeo, shared.cyanGlowMat, {
    outline: 0.03,
    castShadow: false
  });
  crystal.position.y = 0.4 + h + 0.58;
  g.add(crystal);

  parent.add(g);
  return crystal;
}

/**
 * タイルグリッド1ステージ分を構築
 */
function buildPuzzleStage(courseRoot, assets, shared, def) {
  const pillarSet = new Set(def.pillars.map(([c, r]) => `${c},${r}`));
  const tiles = [];
  const crystals = [];

  // タイル下部の暗い石フレーム床（落下の境界が分かりやすいよう少しだけ小さめ）
  const gridMinZ = def.row0Z - (def.rows - 1) * TILE_PITCH;
  const gridCenterZ = (def.row0Z + gridMinZ) * 0.5;
  const gridW = def.cols * TILE_PITCH;
  const gridD = def.rows * TILE_PITCH;

  const baseRim = createToonMesh(
    new THREE.BoxGeometry(gridW + 0.5, 0.32, gridD + 0.5),
    shared.stoneDarkMat,
    { outline: 0.05, castShadow: false }
  );
  baseRim.position.set(0, def.topY - 1.15, gridCenterZ);
  courseRoot.add(baseRim);

  // 各マス（歩行タイル or 遺跡の石柱）
  for (let r = 0; r < def.rows; r++) {
    for (let c = 0; c < def.cols; c++) {
      const { x, z } = gridToWorld(def, c, r);
      const key = `${c},${r}`;
      if (pillarSet.has(key)) {
        crystals.push(createRuinPillar(courseRoot, shared, x, def.topY - 0.1, z, 2.35));
        continue;
      }

      const tileGroup = new THREE.Group();
      tileGroup.position.set(x, def.topY, z);

      // 個別発光ステートのためマテリアルをタイル単位で持つ（ジオメトリは完全共有）
      const topMat = new THREE.MeshToonMaterial({
        color: 0x909b94,
        gradientMap: shared.toonGrad,
        emissive: 0x000000,
        emissiveIntensity: 0
      });

      const baseMesh = createToonMesh(shared.tileBaseGeo, shared.stoneDarkMat, {
        outline: 0.04,
        castShadow: true
      });
      baseMesh.position.y = -TILE_THICKNESS * 0.5 - 0.06;
      tileGroup.add(baseMesh);

      const topMesh = createToonMesh(shared.tileTopGeo, topMat, {
        outline: 0.035,
        castShadow: false
      });
      topMesh.position.y = -0.05;
      tileGroup.add(topMesh);

      const rimMat = new THREE.MeshBasicMaterial({ color: 0x62736d });
      const rimMesh = new THREE.Mesh(shared.tileRimGeo, rimMat);
      rimMesh.position.y = 0.015;
      tileGroup.add(rimMesh);

      courseRoot.add(tileGroup);

      tiles.push({
        id: `${def.id}-${c}-${r}`,
        col: c,
        row: r,
        cx: x,
        cz: z,
        topY: def.topY,
        halfHit: INNER_HIT_HALF,
        group: tileGroup,
        topMat,
        rimMat,
        lit: false,
        locked: false,
        pulse: 0
      });
    }
  }

  // 開始マスの入口マーカー（光るシアン三角シェブロン）
  const startCoord = def.solution[0];
  const startPos = gridToWorld(def, startCoord[0], startCoord[1]);
  const startMarker = createToonMesh(shared.startArrowGeo, shared.cyanGlowMat, {
    outline: 0.03,
    castShadow: false
  });
  startMarker.position.set(startPos.x, def.topY + 0.09, startPos.z + TILE_SIZE * 0.44);
  startMarker.rotation.x = -Math.PI / 2;
  courseRoot.add(startMarker);

  // 北側出口ゲート＆進捗看板
  const gateZ = gridMinZ - TILE_PITCH * 0.5 - 0.75;
  const gatePostOffsetX = Math.min(gridW * 0.5 + 0.55, 6.2);

  for (const side of [-1, 1]) {
    const post = createToonMesh(shared.gatePostGeo, shared.stonePillarMat, { outline: 0.05 });
    post.position.set(side * gatePostOffsetX, def.topY + 2.6, gateZ);
    courseRoot.add(post);
  }
  const beam = createToonMesh(
    new THREE.BoxGeometry(gatePostOffsetX * 2 + 1.2, 0.72, 0.9),
    shared.stoneDarkMat,
    { outline: 0.05 }
  );
  beam.position.set(0, def.topY + 5.2, gateZ);
  courseRoot.add(beam);

  // 進捗看板
  const sign = createCounterSign(`STAGE ${def.id}: ${def.name}`, def.solution.length);
  sign.mesh.position.set(0, def.topY + 6.4, gateZ + 0.35);
  courseRoot.add(sign.mesh);

  // 蔦（つた）バリアゲート（クリアすると地面に沈んで開通！）
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, def.topY, gateZ);
  const barrierW = gatePostOffsetX * 2 - 0.8;
  const barrierPanel = createToonMesh(
    new THREE.BoxGeometry(barrierW, 3.8, 0.48),
    shared.vineBarrierMat,
    { outline: 0.05 }
  );
  barrierPanel.position.y = 1.9;
  gateGroup.add(barrierPanel);

  for (let i = -2; i <= 2; i++) {
    const bx = i * (barrierW / 5.4);
    const bar = createToonMesh(shared.vinePostGeo, assets.mat.woodDark, { outline: 0.03 });
    bar.position.set(bx, 1.95, 0.02);
    gateGroup.add(bar);
  }
  courseRoot.add(gateGroup);

  const stage = {
    id: def.id,
    name: def.name,
    zoneIndex: def.zoneIndex,
    totalTiles: def.solution.length,
    topY: def.topY,
    zMax: def.row0Z + TILE_PITCH * 0.55,
    zMin: gridMinZ - TILE_PITCH * 0.55,
    halfX: gridW * 0.5 + 1.2,
    gateZ,
    gateHalfW: gatePostOffsetX,
    gateOpenProgress: 0,
    gateGroup,
    entryRespawn: def.entryRespawn.clone(),
    tiles,
    crystals,
    startMarker,
    sign,
    litCount: 0,
    currentTileId: null,
    cleared: false,
    errorFlashTimer: 0,
    pendingReset: false,

    setTileVisual(tile, state) {
      if (state === 'unlit') {
        tile.topMat.color.setHex(0x909b94);
        tile.topMat.emissive.setHex(0x000000);
        tile.topMat.emissiveIntensity = 0;
        tile.rimMat.color.setHex(0x62736d);
        tile.group.position.y = tile.topY;
      } else if (state === 'lit') {
        tile.topMat.color.setHex(0x2ef2ff);
        tile.topMat.emissive.setHex(0x0ca6d8);
        tile.topMat.emissiveIntensity = 0.52;
        tile.rimMat.color.setHex(0xfff066);
      } else if (state === 'gold') {
        tile.topMat.color.setHex(0xffda3d);
        tile.topMat.emissive.setHex(0xd98400);
        tile.topMat.emissiveIntensity = 0.55;
        tile.rimMat.color.setHex(0xffffff);
        tile.group.position.y = tile.topY;
      } else if (state === 'error') {
        tile.topMat.color.setHex(0xff3e54);
        tile.topMat.emissive.setHex(0xb80e24);
        tile.topMat.emissiveIntensity = 0.72;
        tile.rimMat.color.setHex(0xffc9cf);
      }
    },

    resetTiles(keepFlash = false) {
      stage.litCount = 0;
      stage.currentTileId = null;
      stage.pendingReset = false;
      for (const t of stage.tiles) {
        t.lit = false;
        t.locked = false;
        t.pulse = 0;
        if (!keepFlash) {
          stage.setTileVisual(t, 'unlit');
        }
      }
      if (!keepFlash) {
        stage.errorFlashTimer = 0;
        stage.sign.draw(0, 'normal');
      }
    },

    fullReset() {
      stage.cleared = false;
      stage.gateOpenProgress = 0;
      stage.gateGroup.position.y = stage.topY;
      stage.gateGroup.visible = true;
      stage.resetTiles(false);
    }
  };

  return stage;
}

/**
 * コース8：ワンストローク・タイル（3段階の一筆書き光るタイルパズル遺跡コース）
 */
export function buildCourse8World(scene) {
  const courseRoot = new THREE.Group();
  courseRoot.name = 'course8-root';
  scene.add(courseRoot);

  scene.background = new THREE.Color('#80d9ff');
  scene.fog = new THREE.Fog('#c8f1ff', 68, 225);

  const sky = createSkyDome();
  courseRoot.add(sky);

  const hemiLight = new THREE.HemisphereLight('#f2fbff', '#5cb85c', 0.96);
  courseRoot.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff8e6', 1.45);
  sunLight.position.set(22, 42, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 130;
  const d = 38;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  courseRoot.add(sunLight);
  courseRoot.add(sunLight.target);

  const assets = createSharedAssets();

  // 共有ジオメトリ＆マテリアル（コース8専用）
  const shared = {
    toonGrad: assets.mat.wood.gradientMap,
    tileBaseGeo: new THREE.BoxGeometry(TILE_SIZE, TILE_THICKNESS, TILE_SIZE),
    tileTopGeo: new THREE.BoxGeometry(TILE_SIZE * 0.92, 0.16, TILE_SIZE * 0.92),
    tileRimGeo: new THREE.BoxGeometry(TILE_SIZE * 0.98, 0.04, TILE_SIZE * 0.98),
    pillarPlinthGeo: new THREE.BoxGeometry(1.9, 0.44, 1.9),
    pillarCapGeo: new THREE.BoxGeometry(1.96, 0.3, 1.96),
    crystalGeo: new THREE.OctahedronGeometry(0.36, 0),
    gatePostGeo: new THREE.CylinderGeometry(0.46, 0.56, 5.2, 10),
    vinePostGeo: new THREE.CylinderGeometry(0.14, 0.14, 3.9, 8),
    startArrowGeo: new THREE.ConeGeometry(0.42, 0.65, 3),
    stonePillarMat: createToonMaterial(0xb4bdb6),
    stoneDarkMat: createToonMaterial(0x52615c),
    mossTopMat: assets.mat.mossLight,
    cyanGlowMat: new THREE.MeshToonMaterial({
      color: 0x3ef5ff,
      emissive: 0x0ea7db,
      emissiveIntensity: 0.65,
      gradientMap: assets.mat.wood.gradientMap
    }),
    vineBarrierMat: createToonMaterial(0x3ad160)
  };

  // 下層の明るい森のキャノピー
  const canopyGround = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 320),
    createToonMaterial(0x3db046)
  );
  canopyGround.rotation.x = -Math.PI / 2;
  canopyGround.position.set(0, -20, -52);
  courseRoot.add(canopyGround);

  let seed = 8088;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 背景ツリー群
  for (let i = 0; i < 48; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = side * (22 + rand() * 36);
    const tz = 18 - (i / 48) * 145;
    const tree = createCanopyTree(assets, i % 3 === 0, 1.45 + rand() * 1.15, i);
    tree.position.set(tx, -20, tz);
    courseRoot.add(tree);
  }

  // 青空の雲
  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const cg = new THREE.Group();
    const offsets = [
      [0, 0, 0, 1.15],
      [-2.0, -0.3, 0.15, 0.82],
      [2.0, -0.2, -0.15, 0.88]
    ];
    for (const [ox, oy, oz, os] of offsets) {
      const m = new THREE.Mesh(assets.geo.cloudBlob, assets.mat.cloud);
      m.position.set(ox, oy, oz);
      m.scale.setScalar(os);
      cg.add(m);
    }
    const cx = (i % 2 === 0 ? -1 : 1) * (24 + rand() * 26);
    cg.position.set(cx, 18 + rand() * 10, 8 - i * 18);
    cg.scale.setScalar(1.4 + rand() * 0.9);
    courseRoot.add(cg);
    clouds.push({ mesh: cg, baseX: cx, phase: rand() * Math.PI * 2, speed: 0.12 + rand() * 0.08 });
  }

  const boxPlatforms = [];
  const turntables = [];
  const sweepers = [];
  const bouncePads = [];
  const pendulums = [];
  const checkpoints = [];
  const pickups = [];

  // =========================================================================
  // スタート足場 & Stage 1 (12マス)
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: 3.6,
    w: 11.5,
    h: 1.5,
    d: 10.6,
    topY: 0
  });
  for (const side of [-1, 1]) {
    const post = createToonMesh(assets.geo.gatePillar, assets.mat.skyBlue, { outline: 0.05 });
    post.position.set(side * 4.2, 2.5, 0.2);
    courseRoot.add(post);
  }
  const startBanner = createToonMesh(new THREE.BoxGeometry(9.6, 0.7, 0.7), assets.mat.yellow, {
    outline: 0.05
  });
  startBanner.position.set(0, 5.1, 0.2);
  courseRoot.add(startBanner);

  const stage1 = buildPuzzleStage(courseRoot, assets, shared, STAGE_DEFS[0]);

  // =========================================================================
  // Checkpoint 1 & どんぐり振り子ブリッジ (+ シャボンランチャー)
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -18.6,
    w: 10.0,
    h: 1.5,
    d: 7.4,
    topY: 0
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 'c8-cp1',
    x: 0,
    y: 0,
    z: -18.2,
    zoneIndex: 2
  });

  // 振り子どんぐり橋 (Z: -22.3 -> -36.2)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -29.25,
    w: 6.4,
    h: 1.2,
    d: 13.9,
    topY: 0
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: 0,
    pivotY: 9.2,
    pivotZ: -26.2,
    length: 7.5,
    amp: 0.58,
    speed: 1.65,
    phase: 0.2
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: 0,
    pivotY: 9.2,
    pivotZ: -32.4,
    length: 7.5,
    amp: 0.58,
    speed: 1.8,
    phase: Math.PI
  });
  createLauncherPickup(courseRoot, assets, pickups, {
    id: 'c8-pk1',
    x: 0,
    y: 0,
    z: -29.25
  });

  // Stage 2 入口テラス
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -39.0,
    w: 11.2,
    h: 1.5,
    d: 5.5,
    topY: 0
  });

  // =========================================================================
  // Stage 2 (18マス)
  // =========================================================================
  const stage2 = buildPuzzleStage(courseRoot, assets, shared, STAGE_DEFS[1]);

  // =========================================================================
  // Checkpoint 2 & 蔓バネジャンプ区間 (+ シャボンランチャー)
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -58.0,
    w: 10.6,
    h: 1.5,
    d: 6.8,
    topY: 0
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 'c8-cp2',
    x: 0,
    y: 0,
    z: -57.2,
    zoneIndex: 3
  });

  createBouncePad(courseRoot, assets, bouncePads, {
    x: 0,
    y: 0,
    z: -60.5,
    radius: 2.25,
    bounceVy: 13.8,
    boostZ: -11.8
  });

  // 中継石台
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -68.2,
    w: 8.6,
    h: 1.5,
    d: 6.8,
    topY: 2.2
  });
  createLauncherPickup(courseRoot, assets, pickups, {
    id: 'c8-pk2',
    x: 0,
    y: 2.2,
    z: -68.2
  });

  createBouncePad(courseRoot, assets, bouncePads, {
    x: 0,
    y: 2.2,
    z: -70.6,
    radius: 2.25,
    bounceVy: 13.2,
    boostZ: -10.8
  });

  // Stage 3 入口グランドテラス
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -77.6,
    w: 13.8,
    h: 1.8,
    d: 6.0,
    topY: 3.8
  });

  // =========================================================================
  // Stage 3 (24マス) & 外枠の対称中庭石柱
  // =========================================================================
  const stage3 = buildPuzzleStage(courseRoot, assets, shared, STAGE_DEFS[2]);
  for (const sx of [-1, 1]) {
    for (const sz of [-82.0, -92.0]) {
      createRuinPillar(courseRoot, shared, sx * 7.8, 3.6, sz, 4.2, true);
    }
  }

  // =========================================================================
  // ゴール台座 & 黄金ニンジン王冠ゴールアーチ
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -99.6,
    w: 14.0,
    h: 1.8,
    d: 10.8,
    topY: 3.8
  });
  const goalArch = createGoalArch(courseRoot, assets, 0, 3.8, -101.0);

  const puzzleStages = [stage1, stage2, stage3];

  // 各ステージのタイルを boxPlatforms と互換な形でも参照できるよう配列化（CPU判定・着地判定に利用）
  const allTileBoxes = [];
  for (const st of puzzleStages) {
    for (const t of st.tiles) {
      allTileBoxes.push({
        cx: t.cx,
        cz: t.cz,
        halfW: TILE_SIZE * 0.5,
        halfD: TILE_SIZE * 0.5,
        topY: t.topY,
        isPuzzleTile: true,
        stageId: st.id,
        tile: t
      });
    }
  }

  // CPUライバル用ウェイポイント（3ステージとも正しい一筆書き経路＋コーナーでの「思考」一時停止）
  const waypoints = [];
  const addStageWaypoints = (def) => {
    def.solution.forEach(([c, r], idx) => {
      const { x, z } = gridToWorld(def, c, r);
      const wp = { x, y: def.topY, z };
      if (def.thinkCorners.has(idx)) {
        wp.pauseSec = 0.28 + (idx % 2) * 0.14;
      }
      waypoints.push(wp);
    });
  };
  waypoints.push({ x: 0, y: 0, z: 0.4 });
  addStageWaypoints(STAGE_DEFS[0]);
  waypoints.push({ x: 0, y: 0, z: -18.2 });
  waypoints.push({ x: 0, y: 0, z: -29.2 });
  waypoints.push({ x: 0, y: 0, z: -38.8 });
  addStageWaypoints(STAGE_DEFS[1]);
  waypoints.push({ x: 0, y: 0, z: -57.2 });
  waypoints.push({ x: 0, y: 0, z: -60.5 });
  waypoints.push({ x: 0, y: 2.2, z: -68.2 });
  waypoints.push({ x: 0, y: 2.2, z: -70.6 });
  waypoints.push({ x: 0, y: 3.8, z: -77.6 });
  addStageWaypoints(STAGE_DEFS[2]);
  waypoints.push({ x: 0, y: 3.8, z: -96.5 });
  waypoints.push({ x: 0, y: 3.8, z: -102.0 });

  // 各ステージのゲートにプレイヤーが引っかかるための簡易当たり判定
  function clampAgainstGates(pos, radius) {
    for (const st of puzzleStages) {
      if (st.cleared && st.gateOpenProgress > 0.65) continue;
      if (Math.abs(pos.x) > st.gateHalfW + radius) continue;
      if (pos.y < st.topY - 0.5 || pos.y > st.topY + 4.4) continue;
      const barrierFrontZ = st.gateZ + 0.52 + radius;
      if (pos.z < barrierFrontZ && pos.z > st.gateZ - 0.85) {
        pos.z = barrierFrontZ;
      }
    }
  }

  /**
   * プレイヤーのタイル踏み判定（内側70%・同じマスでのジャンプ除外・二重踏みリセット）
   */
  function updatePuzzlePlayer(dt, elapsedTime, playerPos, isGrounded, isRacing, hooks = {}) {
    // ゲート開閉＆結晶ボブ演出
    for (const st of puzzleStages) {
      const targetOpen = st.cleared ? 1 : 0;
      st.gateOpenProgress = THREE.MathUtils.lerp(
        st.gateOpenProgress,
        targetOpen,
        1 - Math.exp(-5.0 * dt)
      );
      st.gateGroup.position.y = st.topY - st.gateOpenProgress * 4.25;
      st.gateGroup.visible = st.gateOpenProgress < 0.96;

      // 開始三角マーカー点滅上下
      st.startMarker.position.y = st.topY + 0.09 + Math.sin(elapsedTime * 5.0) * 0.06;
      st.startMarker.visible = !st.cleared && st.litCount === 0;

      // 遺跡クリスタル回転
      for (let i = 0; i < st.crystals.length; i++) {
        st.crystals[i].rotation.y = elapsedTime * 1.4 + i;
      }

      // タイル踏み込みアニメーション
      for (const t of st.tiles) {
        if (t.pulse > 0) {
          t.pulse = Math.max(0, t.pulse - dt * 5.0);
          t.group.position.y = t.topY - Math.sin(t.pulse * Math.PI) * 0.14;
        }
      }

      // エラーフラッシュ後の自動リセット復帰
      if (st.errorFlashTimer > 0) {
        st.errorFlashTimer -= dt;
        if (st.errorFlashTimer <= 0 && st.pendingReset) {
          st.resetTiles(false);
        }
      }
    }

    if (!isRacing || !playerPos) return;

    // プレイヤーがどのステージにいるか確認し、タイル進入＆落下リセット判定
    for (const st of puzzleStages) {
      if (st.cleared || st.pendingReset) continue;

      const inZBand = playerPos.z <= st.zMax && playerPos.z >= st.zMin;
      const inXBand = Math.abs(playerPos.x) <= st.halfX + 1.5;

      // グリッド範囲内で下に落下したら即リセット＆入口へ復帰
      if (inZBand && inXBand && playerPos.y < st.topY - 2.6) {
        triggerStageError(st, 'fall', hooks);
        return;
      }

      // タイルを踏んだか判定（高さは grounded または地表付近のみ）
      const nearFloor = isGrounded || Math.abs(playerPos.y - st.topY) < 0.38;
      if (!nearFloor || !inZBand) continue;

      for (const t of st.tiles) {
        const dx = Math.abs(playerPos.x - t.cx);
        const dz = Math.abs(playerPos.z - t.cz);
        if (dx <= t.halfHit && dz <= t.halfHit) {
          // 同じマスでのジャンプ・足踏みは無視
          if (t.id === st.currentTileId) return;

          if (t.lit) {
            // 既に光ったマスを踏んだ → 一筆書き失敗！
            triggerStageError(st, 'double', hooks);
            return;
          }

          // 新しいタイルを点灯！
          t.lit = true;
          t.pulse = 1.0;
          st.currentTileId = t.id;
          st.litCount += 1;
          st.setTileVisual(t, 'lit');
          st.sign.draw(st.litCount, 'normal');

          if (hooks.onTileLit) {
            hooks.onTileLit(st.litCount, st.totalTiles, new THREE.Vector3(t.cx, t.topY + 0.3, t.cz));
          }

          // 全マス点灯 → ステージクリア！
          if (st.litCount >= st.totalTiles) {
            st.cleared = true;
            for (const tile of st.tiles) {
              tile.locked = true;
              st.setTileVisual(tile, 'gold');
            }
            st.sign.draw(st.totalTiles, 'clear');
            if (hooks.onStageClear) {
              hooks.onStageClear(
                st.id,
                st.name,
                new THREE.Vector3(0, st.topY + 2.5, st.gateZ + 0.5)
              );
            }
          }
          return;
        }
      }
    }
  }

  function triggerStageError(st, reason, hooks) {
    st.errorFlashTimer = 0.45;
    st.pendingReset = true;
    for (const t of st.tiles) {
      st.setTileVisual(t, 'error');
    }
    st.sign.draw(0, 'error');
    if (hooks.onBuzz) {
      hooks.onBuzz(st, reason);
    }
    if (hooks.onTeleportTo) {
      hooks.onTeleportTo(st.entryRespawn.clone());
    }
  }

  function resetPuzzleState() {
    for (const st of puzzleStages) {
      st.fullReset();
    }
  }

  function update(dt, elapsedTime) {
    for (const c of clouds) {
      c.mesh.position.x = c.baseX + Math.sin(elapsedTime * c.speed + c.phase) * 3.0;
    }
    for (const sw of sweepers) {
      sw.angle += sw.omega * dt;
      sw.pivot.rotation.y = sw.angle;
    }
    for (const bp of bouncePads) {
      if (bp.squashTimer > 0) {
        bp.squashTimer = Math.max(0, bp.squashTimer - dt * 4.5);
        const s = 1 + Math.sin(bp.squashTimer * Math.PI) * 0.28;
        bp.visualGroup.scale.set(s, 1 / Math.sqrt(s), s);
      } else {
        bp.visualGroup.scale.set(1, 1, 1);
      }
    }
    for (const p of pendulums) {
      const prevX = p.worldPos.x;
      const prevY = p.worldPos.y;
      const angle = Math.sin(elapsedTime * p.speed + p.phase) * p.amp;
      p.pivot.rotation.z = angle;
      const sx = Math.sin(angle) * p.length;
      const sy = -Math.cos(angle) * p.length;
      p.worldPos.set(p.pivotX + sx, p.pivotY + sy, p.pivotZ);
      if (dt > 0.0001) {
        p.worldVel.set((p.worldPos.x - prevX) / dt, (p.worldPos.y - prevY) / dt, 0);
      }
    }
    for (const pk of pickups) {
      if (!pk.active) {
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) {
          pk.active = true;
          pk.floatGroup.visible = true;
        }
        continue;
      }
      pk.floatGroup.position.y = 1.35 + Math.sin(elapsedTime * 3.2 + pk.phase) * 0.22;
      pk.gunGroup.rotation.y += dt * 1.9;
    }
    if (goalArch.crownGroup) {
      goalArch.crownGroup.rotation.y += dt * 1.4;
      goalArch.crownGroup.position.y = 3.2 + Math.sin(elapsedTime * 2.5) * 0.22;
    }
  }

  function checkPickup(pos) {
    for (const pk of pickups) {
      if (!pk.active) continue;
      if (Math.hypot(pos.x - pk.x, pos.y - pk.y, pos.z - pk.z) <= 1.65) {
        pk.active = false;
        pk.respawnTimer = 8.0;
        pk.floatGroup.visible = false;
        return 5;
      }
    }
    return 0;
  }

  function dispose() {
    scene.remove(courseRoot);
    courseRoot.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  function reset() {
    resetPuzzleState();
    for (const cp of checkpoints) {
      cp.activated = false;
      cp.ringMat.color.setHex(0xffd94a);
      cp.ringMat.emissive.setHex(0x8a5b00);
      cp.ringMat.emissiveIntensity = 0.25;
    }
    for (const pk of pickups) {
      pk.active = true;
      pk.respawnTimer = 0;
      pk.floatGroup.visible = true;
    }
  }

  return {
    id: 'course8',
    name: 'コース8：ワンストローク・タイル',
    startSpawn: new THREE.Vector3(0, 0.08, 6.2),
    sunLight,
    boxPlatforms: [...boxPlatforms, ...allTileBoxes],
    turntables,
    sweepers,
    bouncePads,
    pendulums,
    checkpoints,
    pickups,
    goal: { x: 0, y: 3.8, z: -101.0, triggerZ: -99.8 },
    waypoints,
    puzzleStages,
    clampAgainstGates,
    updatePuzzlePlayer,
    resetPuzzleState,
    reset,
    slime: { enabled: false, riseEnabled: false, y: -999 },
    update,
    checkPickup,
    dispose
  };
}
