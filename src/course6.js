import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';
import {
  createSharedAssets,
  createCanopyTree,
  createFlowerTurntable,
  createSweeperBar,
  createBouncePad,
  createCheckpointGate,
  createGoalArch
} from './world.js';

/**
 * 夜空＆星空グラデーション・スカイドーム（#0d152b 深夜トワイライト）
 */
function createNightSkyDome() {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(290, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#050916') },
      uMidColor: { value: new THREE.Color('#0d152b') },
      uBottomColor: { value: new THREE.Color('#182a4f') }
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
        vec3 col = mix(uBottomColor, uMidColor, smoothstep(-0.06, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.82, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  group.add(new THREE.Mesh(geo, mat));

  // 夜空に煌めく星々（軽量 Points）
  const starCount = 220;
  const positions = new Float32Array(starCount * 3);
  let s = 9191;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = 0.12 + rand() * (Math.PI * 0.44);
    const r = 260;
    positions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    positions[i * 3 + 1] = Math.sin(phi) * r;
    positions[i * 3 + 2] = -90 + Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe8f6ff,
    size: 2.2,
    sizeAttenuation: true
  });
  group.add(new THREE.Points(starGeo, starMat));

  return group;
}

/**
 * ネオン発光トリムで縁取られた「ライトロード」足場
 */
function createLightRoadPlatform(parent, shared, boxPlatforms, cfg) {
  const { cx, cz, w, h = 1.3, d, topY, neonMat = shared.cyanNeonMat } = cfg;
  const group = new THREE.Group();
  group.position.set(cx, topY - h * 0.5, cz);

  const base = createToonMesh(new THREE.BoxGeometry(w, h, d), shared.nightDeckMat, {
    outline: 0.06
  });
  group.add(base);

  // 左右の発光ネオンエッジレール
  const railGeoZ = new THREE.BoxGeometry(0.28, 0.22, d + 0.14);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(railGeoZ, neonMat);
    rail.position.set(side * (w * 0.5 - 0.06), h * 0.5 + 0.03, 0);
    group.add(rail);
  }

  // 前後の発光ネオンエッジ
  const railGeoX = new THREE.BoxGeometry(w + 0.14, 0.2, 0.26);
  for (const side of [-1, 1]) {
    const cap = new THREE.Mesh(railGeoX, shared.emeraldNeonMat);
    cap.position.set(0, h * 0.5 + 0.02, side * (d * 0.5 - 0.06));
    group.add(cap);
  }

  // 中央ガイドライン
  const centerLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.05, d * 0.78),
    shared.emeraldNeonMat
  );
  centerLine.position.set(0, h * 0.5 + 0.03, 0);
  group.add(centerLine);

  parent.add(group);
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
 * ~2.5秒リズムで点滅・一時消失する「発光キノコ足場」（予告パルス付き）
 */
function createBlinkingGlowMushroom(parent, shared, dynamicPlatforms, cfg) {
  const { cx, cz, topY, radius = 3.55, phaseOffset = 0, isCyan = true } = cfg;
  const group = new THREE.Group();
  group.position.set(cx, topY, cz);

  // 個別に透明度＆発光強度をパルスさせるため軽量クローン
  const capMat = createToonMaterial(isCyan ? 0x1ee8ff : 0xff42d6, {
    emissive: isCyan ? 0x0088aa : 0x991177,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 1.0
  });

  const capMesh = createToonMesh(shared.mushCapGeo, capMat, { outline: 0.055 });
  capMesh.scale.set(radius / 3.5, 1, radius / 3.5);
  capMesh.position.y = -0.34;
  group.add(capMesh);

  const stemMesh = createToonMesh(shared.mushStemGeo, shared.stemMat, {
    outline: 0.04,
    castShadow: false
  });
  stemMesh.position.y = -1.65;
  group.add(stemMesh);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spot = new THREE.Mesh(
      shared.spotGeo,
      isCyan ? shared.emeraldNeonMat : shared.goldNeonMat
    );
    spot.position.set(Math.cos(a) * radius * 0.68, 0.03, Math.sin(a) * radius * 0.68);
    spot.scale.set(1.2, 0.3, 1.2);
    group.add(spot);
  }

  parent.add(group);

  const plat = {
    kind: 'blink-mushroom',
    shape: 'disc',
    active: true,
    group,
    capMat,
    stemMesh,
    cx,
    cz,
    topY,
    radius,
    phaseOffset,
    cyclePeriod: 5.0, // A群(0s) と B群(2.5s) が 2.5秒リズムで交互に切り替わり、受け渡し区間は両方点灯！
    solidDuration: 3.35, // 0..2.45s 安定点灯 -> 2.45..3.35s 警告点滅パルス -> 3.35..5.0s 一時消失
    dx: 0,
    dy: 0,
    dz: 0
  };
  dynamicPlatforms.push(plat);
  return plat;
}

/**
 * 先端が妖しく光るシャドウドングリ振り子
 */
function createShadowAcornPendulum(parent, assets, shared, pendulums, cfg) {
  const { pivotX, pivotY, pivotZ, length = 7.3, amp = 0.68, speed = 2.1, phase = 0 } = cfg;

  const archBeam = createToonMesh(shared.archBeamGeo, shared.nightDeckMat, {
    outline: 0.045,
    castShadow: false
  });
  archBeam.position.set(pivotX, pivotY, pivotZ);
  parent.add(archBeam);

  const pivot = new THREE.Group();
  pivot.position.set(pivotX, pivotY, pivotZ);

  const rope = new THREE.Mesh(assets.geo.ropeCyl, shared.cyanNeonMat);
  rope.scale.set(0.85, length, 0.85);
  rope.position.y = -length * 0.5;
  pivot.add(rope);

  const bob = new THREE.Group();
  bob.position.y = -length;

  const nut = createToonMesh(assets.geo.acornBody, shared.shadowNutMat, { outline: 0.06 });
  nut.scale.set(1.0, 1.18, 1.0);
  bob.add(nut);

  const cap = createToonMesh(assets.geo.acornCap, shared.nightDeckMat, { outline: 0.055 });
  cap.position.y = 0.35;
  bob.add(cap);

  // 暗闇でも軌跡がはっきり見える発光ティップ
  const glowTip = new THREE.Mesh(shared.glowTipGeo, shared.goldNeonMat);
  glowTip.position.y = -1.15;
  bob.add(glowTip);

  pivot.add(bob);
  parent.add(pivot);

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
    rotY: 0,
    bobRadius: 1.25,
    worldPos: new THREE.Vector3(pivotX, pivotY - length, pivotZ),
    worldVel: new THREE.Vector3()
  };
  pendulums.push(data);
  return data;
}

export const COURSE6_WAYPOINTS = [
  // Section 1: ライトロード＆発光ロータス回転盤
  { x: 0, y: 0, z: -2.0, narrow: false },
  { x: 0, y: 0.2, z: -11.0, narrow: false },
  { x: -2.5, y: 0.4, z: -23.0, narrow: false },
  { x: 2.5, y: 0.6, z: -36.0, narrow: false },
  { x: 0, y: 0.8, z: -50.0, narrow: false },
  // Section 2: 点滅発光キノコ足場（CPUも点灯タイミングを待つか素早くジャンプ連鎖）
  { x: 0, y: 0.8, z: -53.8, narrow: true, jumpAt: true },
  { x: -2.2, y: 1.0, z: -60.5, narrow: true, jumpAt: true },
  { x: 2.2, y: 1.2, z: -68.5, narrow: true, jumpAt: true },
  { x: -2.0, y: 1.4, z: -76.5, narrow: true, jumpAt: true },
  { x: 0, y: 1.6, z: -85.0, narrow: false },
  { x: 2.2, y: 1.8, z: -94.0, narrow: true, jumpAt: true },
  { x: -2.2, y: 2.1, z: -103.0, narrow: true, jumpAt: true },
  { x: 0, y: 2.4, z: -113.5, narrow: false },
  // Section 3: シャドウドングリ振り子＆蛍の光の道＆ゴール
  { x: 0, y: 2.4, z: -128.0, narrow: true },
  { x: 0, y: 2.4, z: -138.2, narrow: true, jumpAt: true },
  { x: 0, y: 2.6, z: -143.5, narrow: true, isPad: true },
  { x: 0, y: 4.4, z: -156.5, narrow: false },
  { x: 0, y: 4.6, z: -168.0, narrow: true },
  { x: 0, y: 4.8, z: -183.5, narrow: false }
];

/**
 * コース6：ライトロード（夜の蛍と発光キノコの幻想フィナーレコース）
 */
export function buildCourse6World(scene) {
  const courseRoot = new THREE.Group();
  scene.add(courseRoot);

  // 深夜インディゴフォグ (#0d152b) ＋ 夜空ドーム
  // ※ コース1〜5へ戻る際は courseRoot が破棄され、各コースの昼の青空＆緑フォグが即座に復元される！
  scene.fog = new THREE.FogExp2(0x0d152b, 0.0052);
  courseRoot.add(createNightSkyDome());

  // 月明かり＋幻想エメラルド環境光（うさぎの白毛と黒アウトラインが夜でもくっきり映える光量）
  const hemiLight = new THREE.HemisphereLight(0x8bb8ff, 0x183a4a, 1.05);
  hemiLight.position.set(0, 60, 0);
  courseRoot.add(hemiLight);

  const moonLight = new THREE.DirectionalLight(0xd8ecff, 1.45);
  moonLight.position.set(20, 42, 18);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.near = 4;
  moonLight.shadow.camera.far = 125;
  const d = 35;
  moonLight.shadow.camera.left = -d;
  moonLight.shadow.camera.right = d;
  moonLight.shadow.camera.top = d;
  moonLight.shadow.camera.bottom = -d;
  moonLight.shadow.bias = -0.0005;
  courseRoot.add(moonLight);
  courseRoot.add(moonLight.target);

  const assets = createSharedAssets();

  const shared = {
    mushCapGeo: new THREE.CylinderGeometry(3.5, 3.0, 0.68, 20),
    mushStemGeo: new THREE.CylinderGeometry(0.95, 1.2, 2.4, 10),
    spotGeo: assets.geo.padSpot,
    archBeamGeo: (() => {
      const g = new THREE.CylinderGeometry(0.32, 0.32, 9.6, 8);
      g.rotateZ(Math.PI / 2);
      return g;
    })(),
    glowTipGeo: new THREE.SphereGeometry(0.34, 10, 8),
    fireflyGeo: new THREE.SphereGeometry(0.16, 6, 6),
    nightDeckMat: createToonMaterial(0x1f2b4d),
    shadowNutMat: createToonMaterial(0x2d2252),
    stemMat: createToonMaterial(0x394b78),
    cyanNeonMat: new THREE.MeshBasicMaterial({ color: 0x26f7ff }),
    emeraldNeonMat: new THREE.MeshBasicMaterial({ color: 0x3dffb5 }),
    magentaNeonMat: new THREE.MeshBasicMaterial({ color: 0xff54e8 }),
    goldNeonMat: new THREE.MeshBasicMaterial({ color: 0xffe95c }),
    fireflyMat: new THREE.MeshBasicMaterial({ color: 0xd4ff59 })
  };

  // 夜の深い森キャノピー底面
  const nightGround = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 440),
    createToonMaterial(0x0b1730)
  );
  nightGround.rotation.x = -Math.PI / 2;
  nightGround.position.set(0, -24, -100);
  courseRoot.add(nightGround);

  let seed = 6606;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 56; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = side * (22 + rand() * 44);
    const tz = 22 - (i / 56) * 230;
    const tree = createCanopyTree(assets, i % 2 === 0, 1.55 + rand() * 1.35, i);
    tree.position.set(tx, -24, tz);
    courseRoot.add(tree);
  }

  // コース全体を舞う黄緑色のホタル粒子群（共有ジオメトリ＆BasicMaterialで超軽量）
  const fireflies = [];
  for (let i = 0; i < 84; i++) {
    const mesh = new THREE.Mesh(
      shared.fireflyGeo,
      i % 4 === 0 ? shared.cyanNeonMat : shared.fireflyMat
    );
    const fx = (rand() - 0.5) * 24;
    const fy = 0.5 + rand() * 7.5;
    const fz = 8 - (i / 84) * 200;
    mesh.position.set(fx, fy, fz);
    courseRoot.add(mesh);
    fireflies.push({
      mesh,
      baseX: fx,
      baseY: fy,
      baseZ: fz,
      phase: rand() * Math.PI * 2,
      speed: 1.1 + rand() * 1.4
    });
  }

  const boxPlatforms = [];
  const turntables = [];
  const sweepers = [];
  const bouncePads = [];
  const pendulums = [];
  const dynamicPlatforms = [];
  const checkpoints = [];
  const pickups = [];

  // =========================================================================
  // SECTION 1: Luminous Light Road & Bioluminescent Lotus Turntables
  // =========================================================================
  createLightRoadPlatform(courseRoot, shared, boxPlatforms, {
    cx: 0,
    cz: 5.0,
    w: 13,
    d: 12,
    topY: 0,
    neonMat: shared.cyanNeonMat
  });
  for (const side of [-1, 1]) {
    const post = createToonMesh(assets.geo.gatePillar, shared.nightDeckMat, { outline: 0.05 });
    post.position.set(side * 4.6, 2.5, -0.5);
    courseRoot.add(post);
  }
  const startBanner = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.65, 0.65), shared.cyanNeonMat);
  startBanner.position.set(0, 5.15, -0.5);
  courseRoot.add(startBanner);

  createLightRoadPlatform(courseRoot, shared, boxPlatforms, {
    cx: 0,
    cz: -9.5,
    w: 7.5,
    d: 13,
    topY: 0.2,
    neonMat: shared.emeraldNeonMat
  });

  // 発光ロータス回転ターンテーブル 1 & 2
  const neonCyanToon = createToonMaterial(0x28e8ff, {
    emissive: 0x006688,
    emissiveIntensity: 0.5
  });
  const neonPinkToon = createToonMaterial(0xff4ad8, {
    emissive: 0x771166,
    emissiveIntensity: 0.5
  });
  createFlowerTurntable(courseRoot, assets, turntables, {
    cx: -2.4,
    cz: -23.0,
    topY: 0.4,
    radius: 6.1,
    omega: 1.05,
    petalMat: neonCyanToon,
    centerMat: shared.nightDeckMat
  });

  createFlowerTurntable(courseRoot, assets, turntables, {
    cx: 2.4,
    cz: -36.5,
    topY: 0.6,
    radius: 6.1,
    omega: -1.15,
    petalMat: neonPinkToon,
    centerMat: shared.nightDeckMat
  });
  createSweeperBar(courseRoot, assets, sweepers, {
    cx: 2.4,
    cz: -36.5,
    y: 1.5,
    halfLen: 5.2,
    radius: 0.4,
    omega: 1.25
  });

  // Checkpoint 1 + ピックアップ
  createLightRoadPlatform(courseRoot, shared, boxPlatforms, {
    cx: 0,
    cz: -50.0,
    w: 11,
    d: 8.5,
    topY: 0.8,
    neonMat: shared.cyanNeonMat
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 1,
    zoneIndex: 2,
    x: 0,
    y: 0.8,
    z: -49.8
  });

  // =========================================================================
  // SECTION 2: Blinking Glow-Mushroom Platforms (~2.5s Rhythmic Alternating Cycle)
  // =========================================================================
  createBlinkingGlowMushroom(courseRoot, shared, dynamicPlatforms, {
    cx: -2.2,
    cz: -60.5,
    topY: 1.0,
    phaseOffset: 0,
    isCyan: true
  });
  createBlinkingGlowMushroom(courseRoot, shared, dynamicPlatforms, {
    cx: 2.2,
    cz: -68.5,
    topY: 1.2,
    phaseOffset: 2.5,
    isCyan: false
  });
  createBlinkingGlowMushroom(courseRoot, shared, dynamicPlatforms, {
    cx: -2.0,
    cz: -76.5,
    topY: 1.4,
    phaseOffset: 0,
    isCyan: true
  });

  // 中間セーフネオン島 + ピックアップ
  createLightRoadPlatform(courseRoot, shared, boxPlatforms, {
    cx: 0,
    cz: -85.0,
    w: 9.5,
    d: 7.5,
    topY: 1.6,
    neonMat: shared.magentaNeonMat
  });

  createBlinkingGlowMushroom(courseRoot, shared, dynamicPlatforms, {
    cx: 2.2,
    cz: -94.0,
    topY: 1.85,
    phaseOffset: 2.5,
    isCyan: false
  });
  createBlinkingGlowMushroom(courseRoot, shared, dynamicPlatforms, {
    cx: -2.2,
    cz: -103.0,
    topY: 2.15,
    phaseOffset: 0,
    isCyan: true
  });

  // Checkpoint 2 (Zone 2 -> 3)
  createLightRoadPlatform(courseRoot, shared, boxPlatforms, {
    cx: 0,
    cz: -113.5,
    w: 11,
    d: 8.5,
    topY: 2.4,
    neonMat: shared.cyanNeonMat
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 2,
    zoneIndex: 3,
    x: 0,
    y: 2.4,
    z: -113.2
  });

  // =========================================================================
  // SECTION 3: Shadow Acorn Pendulums, Firefly Rapids & Radiant Goal Arch
  // =========================================================================
  createLightRoadPlatform(courseRoot, shared, boxPlatforms, {
    cx: 0,
    cz: -128.0,
    w: 5.6,
    d: 19,
    topY: 2.4,
    neonMat: shared.emeraldNeonMat
  });
  createShadowAcornPendulum(courseRoot, assets, shared, pendulums, {
    pivotX: 0,
    pivotY: 11.2,
    pivotZ: -124.2,
    length: 7.3,
    amp: 0.66,
    speed: 2.1,
    phase: 0
  });
  createShadowAcornPendulum(courseRoot, assets, shared, pendulums, {
    pivotX: 0,
    pivotY: 11.2,
    pivotZ: -132.0,
    length: 7.3,
    amp: 0.66,
    speed: 2.2,
    phase: Math.PI
  });

  // 発光蔓バネ大ジャンプパッド
  createBouncePad(courseRoot, assets, bouncePads, {
    x: 0,
    y: 2.6,
    z: -143.5,
    radius: 3.6,
    bounceVy: 16.8,
    boostZ: -9.6,
    tiltX: 0.22,
    capMat: neonPinkToon
  });

  // Checkpoint 3 + ピックアップ
  createLightRoadPlatform(courseRoot, shared, boxPlatforms, {
    cx: 0,
    cz: -156.5,
    w: 10.5,
    d: 8,
    topY: 4.4,
    neonMat: shared.cyanNeonMat
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 3,
    zoneIndex: 4,
    x: 0,
    y: 4.4,
    z: -156.2
  });

  // ファイナル・ライトロード回廊 + シャドウドングリ
  createLightRoadPlatform(courseRoot, shared, boxPlatforms, {
    cx: 0,
    cz: -168.0,
    w: 5.5,
    d: 13.5,
    topY: 4.6,
    neonMat: shared.goldNeonMat
  });
  createShadowAcornPendulum(courseRoot, assets, shared, pendulums, {
    pivotX: 0,
    pivotY: 13.4,
    pivotZ: -168.0,
    length: 7.3,
    amp: 0.72,
    speed: 2.35,
    phase: 0.5
  });

  // Radiant Illuminated Goal Platform
  createLightRoadPlatform(courseRoot, shared, boxPlatforms, {
    cx: 0,
    cz: -183.5,
    w: 15,
    d: 16,
    topY: 4.8,
    neonMat: shared.cyanNeonMat
  });
  const goal = createGoalArch(courseRoot, assets, 0, 4.8, -182.0);

  // ゴール周りの光輪モニュメント
  const goalHalo = new THREE.Mesh(
    new THREE.TorusGeometry(6.2, 0.22, 8, 28),
    shared.cyanNeonMat
  );
  goalHalo.position.set(0, 9.2, -182.5);
  courseRoot.add(goalHalo);

  const startSpawn = new THREE.Vector3(0, 0.05, 7.0);

  return {
    id: 'course6',
    name: 'コース6：ライトロード',
    startSpawn,
    boxPlatforms,
    ramps: [],
    turntables,
    sweepers,
    bouncePads,
    pendulums,
    dynamicPlatforms,
    speedRings: [],
    windZones: [],
    bumpers: [],
    rollers: [],
    pushers: [],
    slime: null,
    checkpoints,
    pickups,
    waypoints: COURSE6_WAYPOINTS,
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
        moonLight.position.set(playerPos.x + 20, playerPos.y + 38, playerPos.z + 18);
        moonLight.target.position.set(playerPos.x, playerPos.y, playerPos.z - 6);
        moonLight.target.updateMatrixWorld();
      }

      for (const disc of turntables) {
        disc.angle += disc.omega * dt;
        disc.group.rotation.y = disc.angle;
      }

      for (const sw of sweepers) {
        sw.angle += sw.omega * dt;
        sw.pivot.rotation.y = sw.angle;
      }

      // 点滅発光キノコ足場（2.5秒リズムの交互フェード＆消失予告パルス）
      for (const plat of dynamicPlatforms) {
        if (plat.kind === 'blink-mushroom') {
          const tInCycle = (time + plat.phaseOffset) % plat.cyclePeriod;
          if (tInCycle < 2.45) {
            plat.active = true;
            plat.group.visible = true;
            plat.capMat.opacity = 1.0;
            plat.capMat.emissiveIntensity = 0.55;
            plat.group.scale.set(1, 1, 1);
          } else if (tInCycle < plat.solidDuration) {
            // 消える直前の予告点滅パルス（まだ乗れる！）
            plat.active = true;
            plat.group.visible = true;
            const blink = 0.55 + Math.sin((tInCycle - 2.45) * 28) * 0.4;
            plat.capMat.opacity = blink;
            plat.capMat.emissiveIntensity = 0.95;
          } else {
            // 一時フェードアウト消失
            plat.active = false;
            plat.capMat.opacity = 0.14;
            plat.capMat.emissiveIntensity = 0.1;
          }
        }
      }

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

      for (const pen of pendulums) {
        const arg = time * pen.speed + pen.phase;
        const swing = Math.sin(arg) * pen.amp;
        const swingDot = Math.cos(arg) * pen.amp * pen.speed;
        pen.pivot.rotation.z = swing;
        pen.worldPos.set(
          pen.pivotX + Math.sin(swing) * pen.length,
          pen.pivotY - Math.cos(swing) * pen.length,
          pen.pivotZ
        );
        pen.worldVel.set(
          Math.cos(swing) * pen.length * swingDot,
          Math.sin(swing) * pen.length * swingDot,
          0
        );
      }

      // ホタルのふわふわ浮遊
      for (const ff of fireflies) {
        ff.mesh.position.x = ff.baseX + Math.sin(time * ff.speed + ff.phase) * 1.6;
        ff.mesh.position.y = ff.baseY + Math.cos(time * ff.speed * 0.85 + ff.phase) * 0.95;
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
