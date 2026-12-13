import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';
import {
  createSharedAssets,
  createSkyDome,
  createCanopyTree,
  createBoxPlatform,
  createSweeperBar,
  createBouncePad,
  createSwingingAcorn,
  createCheckpointGate,
  createGoalArch
} from './world.js';

/**
 * 噛み合って逆回転する巨大木製ギア・ターンテーブル（Section 1：真の回転物理継承対応）
 */
function createWoodenGearTurntable(parent, shared, turntables, cfg) {
  const { cx, cz, topY, radius = 6.0, omega = 1.15, isBrassRim = false, toothCount = 12 } = cfg;
  const group = new THREE.Group();
  group.position.set(cx, topY, cz);

  const discH = 0.86;
  const discGeo = new THREE.CylinderGeometry(radius, radius * 0.96, discH, 24);
  const discMesh = createToonMesh(
    discGeo,
    isBrassRim ? shared.woodLightMat : shared.woodGearMat,
    { outline: 0.065 }
  );
  discMesh.position.y = -discH * 0.5;
  group.add(discMesh);

  // 中央の真鍮ゼンマイハブ
  const hubMesh = createToonMesh(shared.gearHubGeo, shared.brassMat, {
    outline: 0.045,
    castShadow: false
  });
  hubMesh.position.y = 0.05;
  group.add(hubMesh);

  // 内側の回転方向インジケーター目盛り
  for (let i = 0; i < toothCount; i++) {
    const a = (i / toothCount) * Math.PI * 2;
    const tooth = createToonMesh(
      shared.gearToothGeo,
      isBrassRim ? shared.brassMat : shared.woodDarkMat,
      { outline: 0.045, castShadow: false }
    );
    const rPos = radius + 0.35;
    tooth.position.set(Math.cos(a) * rPos, -0.35, Math.sin(a) * rPos);
    tooth.rotation.y = -a;
    group.add(tooth);

    if (i % 3 === 0) {
      const spoke = new THREE.Mesh(shared.gearSpokeGeo, shared.brassDarkMat);
      spoke.position.set(Math.cos(a) * (radius * 0.52), 0.03, Math.sin(a) * (radius * 0.52));
      spoke.rotation.y = -a;
      group.add(spoke);
    }
  }

  parent.add(group);
  const data = {
    group,
    cx,
    cz,
    topY,
    radius: radius + 0.35,
    omega,
    angle: 0
  };
  turntables.push(data);
  return data;
}

/**
 * 上下交互に動く蔓＆木製エレベーターリフト（Section 2）
 */
function createVerticalVineLift(parent, shared, dynamicPlatforms, cfg) {
  const { cx, cz, baseY, amp = 1.65, speed = 1.65, phase = 0 } = cfg;

  // 吊り下げガイド柱フレーム
  for (const side of [-1, 1]) {
    const guide = createToonMesh(shared.liftGuideGeo, shared.vineDarkMat, {
      outline: 0.04,
      castShadow: false
    });
    guide.position.set(cx + side * 3.55, baseY + 1.0, cz);
    parent.add(guide);
  }

  const group = new THREE.Group();
  group.position.set(cx, baseY - 0.35, cz);

  const deck = createToonMesh(shared.liftDeckGeo, shared.woodGearMat, { outline: 0.055 });
  group.add(deck);

  const rim = createToonMesh(shared.liftTopGeo, shared.mossTopMat, { outline: 0.04 });
  rim.position.y = 0.32;
  group.add(rim);

  parent.add(group);

  const plat = {
    kind: 'vine-lift',
    shape: 'box',
    active: true,
    group,
    cx,
    cz,
    baseY,
    amp,
    speed,
    phase,
    topY: baseY,
    halfW: 3.25,
    halfD: 3.25,
    dx: 0,
    dy: 0,
    dz: 0
  };
  dynamicPlatforms.push(plat);
  return plat;
}

export const COURSE5_WAYPOINTS = [
  // Section 1: 逆回転木製ギア群
  { x: 0, y: 0, z: -1.5, narrow: false, jumpAt: true },
  { x: 0, y: 0.1, z: -10.5, narrow: false },
  { x: -3.2, y: 0.4, z: -23.0, narrow: false },
  { x: 3.2, y: 0.7, z: -35.5, narrow: false },
  { x: 0, y: 1.0, z: -48.0, narrow: false },
  { x: 0, y: 1.2, z: -60.0, narrow: false },
  // Section 2: 上下昇降リフト＆振り子時計ブリッジ
  { x: 0, y: 2.5, z: -70.0, narrow: false, jumpAt: true },
  { x: 0, y: 3.8, z: -83.5, narrow: true },
  { x: 0, y: 5.0, z: -96.5, narrow: false, jumpAt: true },
  { x: 0, y: 6.2, z: -108.5, narrow: true },
  { x: 0, y: 6.5, z: -120.0, narrow: false },
  // Section 3: 3連蔓バネ・ダイブ上昇
  { x: 0, y: 6.5, z: -124.2, narrow: true, jumpAt: true },
  { x: 0, y: 6.8, z: -131.0, narrow: true, isPad: true },
  { x: -3.4, y: 9.8, z: -146.5, narrow: true, isPad: true },
  { x: 3.4, y: 12.6, z: -162.0, narrow: true, isPad: true },
  { x: 0, y: 15.2, z: -175.5, narrow: false },
  { x: 0, y: 15.5, z: -189.0, narrow: false }
];

/**
 * コース5：ぐるぐるタイム（古代森のぜんまい時計遺跡コース）
 */
export function buildCourse5World(scene) {
  const courseRoot = new THREE.Group();
  scene.add(courseRoot);

  scene.fog = new THREE.FogExp2(0xb2ead0, 0.0046);
  courseRoot.add(createSkyDome());

  const hemiLight = new THREE.HemisphereLight(0xfff5d6, 0x4ca63b, 1.12);
  hemiLight.position.set(0, 60, 0);
  courseRoot.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff8e0, 1.65);
  sunLight.position.set(22, 42, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 125;
  const d = 35;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  courseRoot.add(sunLight);
  courseRoot.add(sunLight.target);

  const assets = createSharedAssets();

  // 共有ジオメトリ＆マテリアル
  const shared = {
    gearHubGeo: new THREE.CylinderGeometry(1.65, 1.8, 0.24, 16),
    gearToothGeo: new THREE.BoxGeometry(0.95, 0.62, 0.95),
    gearSpokeGeo: new THREE.BoxGeometry(2.8, 0.08, 0.36),
    liftDeckGeo: new THREE.BoxGeometry(6.5, 0.65, 6.5),
    liftTopGeo: new THREE.BoxGeometry(6.65, 0.16, 6.65),
    liftGuideGeo: new THREE.CylinderGeometry(0.22, 0.22, 8.2, 8),
    woodGearMat: createToonMaterial(0x9e6336),
    woodLightMat: createToonMaterial(0xc4824a),
    woodDarkMat: assets.mat.woodDark,
    brassMat: createToonMaterial(0xf5c238),
    brassDarkMat: createToonMaterial(0xc28e1e),
    mossTopMat: assets.mat.mossLight,
    vineDarkMat: assets.mat.vineDark
  };

  const canopyGround = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 420),
    createToonMaterial(0x3ba83f)
  );
  canopyGround.rotation.x = -Math.PI / 2;
  canopyGround.position.set(0, -24, -100);
  courseRoot.add(canopyGround);

  let seed = 5505;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 56; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = side * (23 + rand() * 42);
    const tz = 22 - (i / 56) * 235;
    const tree = createCanopyTree(assets, i % 3 === 0, 1.5 + rand() * 1.3, i);
    tree.position.set(tx, -24, tz);
    courseRoot.add(tree);
  }

  // 遠景でゆっくり回る巨大な装飾歯車リング
  const bgGears = [];
  const bgGearRingGeo = new THREE.TorusGeometry(9.5, 1.1, 8, 20);
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const gMesh = createToonMesh(
      bgGearRingGeo,
      i % 2 === 0 ? shared.brassMat : shared.woodGearMat,
      { outline: 0.1, castShadow: false }
    );
    gMesh.position.set(side * (24 + (i % 3) * 4), 8 + i * 2.5, -25 - i * 30);
    gMesh.rotation.y = side * 0.35;
    courseRoot.add(gMesh);
    bgGears.push({ mesh: gMesh, omega: (i % 2 === 0 ? 1 : -1) * 0.32 });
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
  // SECTION 1: Counter-Rotating Wooden Gears
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: 5.0,
    w: 13,
    h: 1.5,
    d: 12,
    topY: 0
  });
  for (const side of [-1, 1]) {
    const post = createToonMesh(assets.geo.gatePillar, shared.brassDarkMat, { outline: 0.05 });
    post.position.set(side * 4.6, 2.5, -0.5);
    courseRoot.add(post);
  }
  const startBanner = createToonMesh(new THREE.BoxGeometry(10.6, 0.72, 0.72), shared.brassMat, {
    outline: 0.05
  });
  startBanner.position.set(0, 5.15, -0.5);
  courseRoot.add(startBanner);

  // 交互に時計回り・反時計回りで噛み合う4連巨大ギア！
  createWoodenGearTurntable(courseRoot, shared, turntables, {
    cx: 0,
    cz: -10.5,
    topY: 0.1,
    radius: 5.8,
    omega: 1.15,
    isBrassRim: false
  });
  createWoodenGearTurntable(courseRoot, shared, turntables, {
    cx: -3.2,
    cz: -23.0,
    topY: 0.4,
    radius: 5.8,
    omega: -1.25,
    isBrassRim: true
  });
  createSweeperBar(courseRoot, assets, sweepers, {
    cx: -3.2,
    cz: -23.0,
    y: 1.32,
    halfLen: 5.1,
    radius: 0.4,
    omega: 1.35
  });

  createWoodenGearTurntable(courseRoot, shared, turntables, {
    cx: 3.2,
    cz: -35.5,
    topY: 0.7,
    radius: 5.8,
    omega: 1.3,
    isBrassRim: false
  });

  createWoodenGearTurntable(courseRoot, shared, turntables, {
    cx: 0,
    cz: -48.0,
    topY: 1.0,
    radius: 5.7,
    omega: -1.35,
    isBrassRim: true
  });

  // Checkpoint 1 (Zone 1 -> 2)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -60.0,
    w: 11,
    h: 1.5,
    d: 8,
    topY: 1.2
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 1,
    zoneIndex: 2,
    x: 0,
    y: 1.2,
    z: -59.8
  });

  // =========================================================================
  // SECTION 2: Moving Vine Lifts & Pendulum Clocks
  // =========================================================================
  createVerticalVineLift(courseRoot, shared, dynamicPlatforms, {
    cx: 0,
    cz: -70.0,
    baseY: 2.55,
    amp: 1.45,
    speed: 1.65,
    phase: 0
  });

  // 時計振り子ブリッジ 1 + ピックアップ
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -83.5,
    w: 6.4,
    h: 1.3,
    d: 14.5,
    topY: 3.8,
    isWooden: false
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: 0,
    pivotY: 12.5,
    pivotZ: -80.2,
    length: 7.3,
    amp: 0.66,
    speed: 2.1,
    phase: 0
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: 0,
    pivotY: 12.5,
    pivotZ: -86.8,
    length: 7.3,
    amp: 0.66,
    speed: 2.2,
    phase: Math.PI
  });

  // 逆位相で上下する昇降リフト 2
  createVerticalVineLift(courseRoot, shared, dynamicPlatforms, {
    cx: 0,
    cz: -96.5,
    baseY: 5.0,
    amp: 1.45,
    speed: 1.65,
    phase: Math.PI
  });

  // 時計振り子ブリッジ 2
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -108.5,
    w: 6.2,
    h: 1.3,
    d: 12,
    topY: 6.2,
    isWooden: false
  });
  createSwingingAcorn(courseRoot, assets, pendulums, {
    pivotX: 0,
    pivotY: 14.9,
    pivotZ: -108.5,
    length: 7.3,
    amp: 0.7,
    speed: 2.3,
    phase: 0.7
  });

  // Checkpoint 2 (Zone 2 -> 3)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -120.0,
    w: 11,
    h: 1.5,
    d: 8,
    topY: 6.5
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 2,
    zoneIndex: 3,
    x: 0,
    y: 6.5,
    z: -119.8
  });

  // =========================================================================
  // SECTION 3: 3-Chain Vine-Spring Ascent (Mid-Air Dive Chain!)
  // =========================================================================
  createBouncePad(courseRoot, assets, bouncePads, {
    x: 0,
    y: 6.8,
    z: -131.0,
    radius: 3.6,
    bounceVy: 17.6,
    boostX: -1.8,
    boostZ: -9.8,
    tiltX: 0.24,
    capMat: assets.mat.redCap
  });

  createBouncePad(courseRoot, assets, bouncePads, {
    x: -3.4,
    y: 9.8,
    z: -146.5,
    radius: 3.6,
    bounceVy: 17.8,
    boostX: 3.4,
    boostZ: -10.2,
    tiltX: 0.24,
    capMat: assets.mat.magentaCap
  });

  createBouncePad(courseRoot, assets, bouncePads, {
    x: 3.4,
    y: 12.6,
    z: -162.0,
    radius: 3.6,
    bounceVy: 17.8,
    boostX: -2.2,
    boostZ: -10.2,
    tiltX: 0.24,
    capMat: assets.mat.orange
  });

  // Checkpoint 3 (時計塔サミット手前 + ピックアップ)
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -175.5,
    w: 11,
    h: 1.5,
    d: 8,
    topY: 15.2
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 3,
    zoneIndex: 4,
    x: 0,
    y: 15.2,
    z: -175.2
  });

  // Clockwork Summit Goal Platform + 巨大時計盤モニュメント
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -189.0,
    w: 15,
    h: 1.8,
    d: 16,
    topY: 15.5
  });
  const goal = createGoalArch(courseRoot, assets, 0, 15.5, -187.5);

  const clockDial = createToonMesh(
    new THREE.TorusGeometry(6.5, 0.55, 8, 24),
    shared.brassMat,
    { outline: 0.08, castShadow: false }
  );
  clockDial.position.set(0, 21.5, -194.5);
  courseRoot.add(clockDial);

  const startSpawn = new THREE.Vector3(0, 0.05, 7.0);

  return {
    id: 'course5',
    name: 'コース5：ぐるぐるタイム',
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
    waypoints: COURSE5_WAYPOINTS,
    goal,

    getProgress(pos, zone) {
      return zone * 1000 - pos.z + pos.y * 8;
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
        sunLight.position.set(playerPos.x + 20, playerPos.y + 38, playerPos.z + 18);
        sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z - 6);
        sunLight.target.updateMatrixWorld();
      }

      for (const disc of turntables) {
        disc.angle += disc.omega * dt;
        disc.group.rotation.y = disc.angle;
      }

      for (const sw of sweepers) {
        sw.angle += sw.omega * dt;
        sw.pivot.rotation.y = sw.angle;
      }

      for (const bg of bgGears) {
        bg.mesh.rotation.z += bg.omega * dt;
      }
      clockDial.rotation.z = -time * 0.4;

      // 上下昇降リフト更新
      for (const plat of dynamicPlatforms) {
        if (plat.kind === 'vine-lift') {
          const prevY = plat.topY;
          plat.topY = plat.baseY + Math.sin(time * plat.speed + plat.phase) * plat.amp;
          plat.dy = plat.topY - prevY;
          plat.dx = 0;
          plat.dz = 0;
          plat.group.position.y = plat.topY - 0.35;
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
